/**
 * Calcul de la Prévision en fonctions pures (AD-11) : saisies validées → cibles, Résultat,
 * comparaison, futurs de l'aide. Ni Angular ni DOM (règle de lint du fichier) : testable sans
 * TestBed. `ForecastService` décide quand rappeler ces fonctions.
 */
import { ParsedVelocityHistory, ValidatedBacklog } from '../backlog-import';
import {
  MonteCarloOutput,
  chancesWithin,
  computeGauss,
  sampleFutures,
  simulateMonteCarlo,
} from '../engine';
import {
  DeliveryTarget,
  ForecastResult,
  ILLUSTRATIVE_FUTURES,
  MAX_SPRINTS,
  MIN_VELOCITY_SPRINTS,
  PrioritizationTechnique,
  SprintShare,
  TARGET_KINDS,
  TRIAL_COUNT,
  UserStory,
  comparisonTargetsFor,
  isInTarget,
  isSameTarget,
} from '../model';

/** Une cible proposée, avec ses points. */
export interface TargetOption {
  readonly target: DeliveryTarget;
  readonly points: number;
  readonly storyCount: number;
}

/** Résumé de la cible affichée. */
export interface TargetSummary {
  readonly points: number;
  readonly storyCount: number;
  readonly backlogPoints: number;
  readonly backlogStoryCount: number;
  /** Part des points du backlog, de 0 à 1. */
  readonly pointsShare: number;
  /** Numéros des US de la cible. */
  readonly storyNumbers: ReadonlySet<number>;
}

/** Une ligne de la comparaison des cibles. */
export interface TargetComparisonRow {
  readonly target: DeliveryTarget;
  readonly points: number;
  readonly storyCount: number;
  /** Cible affichée. */
  readonly active: boolean;
  /** Simulation Monte Carlo de la cible, ou `null` si elle ne contient aucun point. */
  readonly monteCarlo: {
    readonly p85: number;
    readonly chancesWithinDeadline: number;
    readonly cappedTrials: number;
  } | null;
  /**
   * Loi de Gauss de la cible (historique, points de la ligne, échéance ; ni run, ni feedback, ni
   * équipe : INV-2), ou `null` si elle ne contient aucun point.
   */
  readonly gauss: {
    readonly chancesWithinDeadline: number;
  } | null;
}

/** Ce qui manque pour calculer. */
export interface MissingInputs {
  readonly backlog: boolean;
  readonly target: boolean;
  readonly velocity: boolean;
}

/** Données ignorées par le calcul, annoncées au-dessus du résultat (INV-11). */
export interface IgnoredInputs {
  readonly userStories: number;
  readonly sprints: number;
}

/** Entrées des simulations : leur clé de mémoïsation, sans l'échéance (E02-REQ-18). */
export interface SimulationInputs {
  readonly velocities: readonly number[];
  readonly seed: number;
  /** Totaux de points distincts à simuler, triés. */
  readonly totals: readonly number[];
}

/** Cibles de la technique proposées à l'écran ; la cible Note hors cible affichée prend `noteMax`. */
export function targetOptionsFor(
  technique: PrioritizationTechnique,
  target: DeliveryTarget,
  noteMax: number,
  stories: readonly UserStory[],
): TargetOption[] {
  return TARGET_KINDS[technique].map((kind) => {
    const option: DeliveryTarget =
      kind === target.kind ? target : kind === 'notesUpTo' ? { kind, noteMax } : { kind };
    return withPoints(option, stories);
  });
}

/** Résumé de la cible affichée sur le backlog validé. */
export function summarizeTarget(
  target: DeliveryTarget,
  stories: readonly UserStory[],
): TargetSummary {
  const inTarget = stories.filter((story) => isInTarget(story, target));
  const points = sumPoints(inTarget);
  const backlogPoints = sumPoints(stories);
  return {
    points,
    storyCount: inTarget.length,
    backlogPoints,
    backlogStoryCount: stories.length,
    pointsShare: backlogPoints > 0 ? points / backlogPoints : 0,
    storyNumbers: new Set(inTarget.map((story) => story.number)),
  };
}

export function missingInputsFor(
  backlog: ValidatedBacklog,
  summary: TargetSummary,
  velocity: ParsedVelocityHistory,
): MissingInputs {
  return {
    backlog: backlog.userStories.length === 0,
    target: summary.points <= 0,
    velocity: velocity.velocities.length < MIN_VELOCITY_SPRINTS,
  };
}

export function ignoredInputsFor(
  backlog: ValidatedBacklog,
  velocity: ParsedVelocityHistory,
): IgnoredInputs {
  return { userStories: backlog.invalidNumbers.size, sprints: velocity.errors.length };
}

/** Cibles de la comparaison avec leurs US valides, dans l'ordre d'affichage. */
export function comparisonTargetsWithPoints(
  technique: PrioritizationTechnique,
  target: DeliveryTarget,
  typedNoteMax: number | null,
  stories: readonly UserStory[],
): TargetOption[] {
  return comparisonTargetsFor(technique, target, typedNoteMax).map((option) =>
    withPoints(option, stories),
  );
}

/** Entrées des simulations : un total par point de cible distinct non nul. */
export function simulationInputsFor(
  velocities: readonly number[],
  seed: number,
  targetPoints: readonly number[],
): SimulationInputs {
  const totals = new Set(targetPoints.filter((points) => points > 0));
  return { velocities, seed, totals: [...totals].sort((a, b) => a - b) };
}

/** Mêmes entrées : aucun tirage à refaire. */
export function sameSimulationInputs(a: SimulationInputs, b: SimulationInputs): boolean {
  return (
    a.seed === b.seed && sameNumbers(a.velocities, b.velocities) && sameNumbers(a.totals, b.totals)
  );
}

/**
 * Une simulation de 10 000 tirages par total de points distinct, avec la graine de la
 * Prévision : la cible affichée et sa ligne de la comparaison partagent la même.
 */
export function simulateTotals({
  velocities,
  seed,
  totals,
}: SimulationInputs): ReadonlyMap<number, MonteCarloOutput> {
  const outputs = new Map<number, MonteCarloOutput>();
  if (velocities.length < MIN_VELOCITY_SPRINTS) {
    return outputs;
  }
  for (const targetPoints of totals) {
    outputs.set(
      targetPoints,
      simulateMonteCarlo({
        velocities,
        targetPoints,
        trials: TRIAL_COUNT,
        maxSprints: MAX_SPRINTS,
        seed,
      }),
    );
  }
  return outputs;
}

/** Résultat de la cible affichée, lu sur sa simulation ; l'échéance ne change que les chances. */
export function buildResult(input: {
  readonly output: MonteCarloOutput;
  readonly velocities: readonly number[];
  readonly targetPoints: number;
  readonly deadline: number;
  readonly seed: number;
}): ForecastResult {
  const { output, velocities, targetPoints, deadline, seed } = input;
  const distribution: SprintShare[] = [];
  output.sprintCounts.forEach((count, sprints) => {
    if (count > 0) {
      distribution.push({ sprints, share: count / output.trials });
    }
  });
  return {
    targetPoints,
    deadline,
    seed,
    trials: output.trials,
    monteCarlo: {
      p50: output.p50,
      p85: output.p85,
      chancesWithinDeadline: chancesWithin(output, deadline),
      distribution,
      cappedTrials: output.cappedTrials,
    },
    gauss: computeGauss({ velocities, targetPoints, deadline, maxSprints: MAX_SPRINTS }),
  };
}

/** Comparaison des cibles, lue sur les simulations déjà tirées. */
export function buildComparison(input: {
  readonly targets: readonly TargetOption[];
  readonly current: DeliveryTarget;
  readonly deadline: number;
  readonly velocities: readonly number[];
  readonly outputs: ReadonlyMap<number, MonteCarloOutput>;
}): TargetComparisonRow[] {
  const { targets, current, deadline, velocities, outputs } = input;
  return targets.map((row) => {
    const output = outputs.get(row.points);
    // Mêmes entrées que la carte Gauss : la ligne affichée a les mêmes chances qu'elle.
    const gauss = output
      ? computeGauss({ velocities, targetPoints: row.points, deadline, maxSprints: MAX_SPRINTS })
      : null;
    return {
      ...row,
      active: isSameTarget(row.target, current),
      monteCarlo: output
        ? {
            p85: output.p85,
            chancesWithinDeadline: chancesWithin(output, deadline),
            cappedTrials: output.cappedTrials,
          }
        : null,
      gauss: gauss ? { chancesWithinDeadline: gauss.chancesWithinDeadline } : null,
    };
  });
}

/** Trois futurs tirés avec la graine du Résultat, pour l'aide. */
export function illustrativeFuturesFor(
  velocities: readonly number[],
  result: ForecastResult,
): readonly (readonly number[])[] {
  return sampleFutures({
    velocities,
    targetPoints: result.targetPoints,
    count: ILLUSTRATIVE_FUTURES,
    maxSprints: MAX_SPRINTS,
    seed: result.seed,
  });
}

function withPoints(target: DeliveryTarget, stories: readonly UserStory[]): TargetOption {
  const inTarget = stories.filter((story) => isInTarget(story, target));
  return { target, points: sumPoints(inTarget), storyCount: inTarget.length };
}

function sumPoints(stories: readonly { points: number }[]): number {
  return stories.reduce((sum, story) => sum + story.points, 0);
}

function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}
