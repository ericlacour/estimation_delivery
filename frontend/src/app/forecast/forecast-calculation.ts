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
  FEEDBACK_SIZES,
  Forecast,
  ForecastResult,
  ILLUSTRATIVE_FUTURES,
  MAX_SPRINTS,
  MIN_VELOCITY_SPRINTS,
  PrioritizationTechnique,
  RUN_CAP,
  RUN_VARIATION_MAX,
  RUN_VARIATION_MIN,
  SprintShare,
  TARGET_KINDS,
  TRIAL_COUNT,
  UserStory,
  comparisonTargetsFor,
  isInTarget,
  isSameTarget,
  poissonThreshold,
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
  /**
   * Simulation Monte Carlo de la cible, run et feedback compris avec sa propre part de feedback
   * (E03-REQ-12), ou `null` si elle ne contient aucun point.
   */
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

/** Run et feedback réglés par le PO (E03), tels que la Prévision les garde. */
export type Hazards = Pick<Forecast, 'runStartPercent' | 'runEndPercent' | 'feedbackPerReview'>;

/** Ni run ni feedback : les chiffres d'avant l'epic E03. */
export const NO_HAZARDS: Hazards = { runStartPercent: 0, runEndPercent: 0, feedbackPerReview: 0 };

/** Run et feedback seuls, lus dans une Prévision (ou des réglages). */
export function hazardsOf(source: Hazards): Hazards {
  const { runStartPercent, runEndPercent, feedbackPerReview } = source;
  return { runStartPercent, runEndPercent, feedbackPerReview };
}

/**
 * Une simulation à faire : les points de la cible et la part des US valides dans la cible, qui
 * classe les US de feedback (E03-REQ-09). La part vaut 0 sans feedback : elle ne change alors
 * rien, et deux cibles de mêmes points partagent leur simulation, comme avant l'epic E03.
 */
export interface SimulationTarget {
  readonly points: number;
  readonly feedbackShare: number;
}

/** Entrées des simulations : leur clé de mémoïsation, sans l'échéance (E02-REQ-18). */
export interface SimulationInputs {
  readonly velocities: readonly number[];
  readonly seed: number;
  readonly hazards: Hazards;
  /** Simulations distinctes à faire, triées par points puis par part. */
  readonly targets: readonly SimulationTarget[];
}

/** Simulations tirées, par clé de simulation (`simulationKey`). */
export type SimulationOutputs = ReadonlyMap<string, MonteCarloOutput>;

/**
 * Simulation d'une cible : ses points, et sa part de feedback, en nombre d'US valides comme
 * l'ébauche (E03-REQ-09) ; part ignorée (0) quand le feedback est nul.
 */
export function simulationTargetFor(
  target: { readonly points: number; readonly storyCount: number },
  backlogStoryCount: number,
  hazards: Hazards,
): SimulationTarget {
  const feedbackShare =
    hazards.feedbackPerReview > 0 && backlogStoryCount > 0
      ? target.storyCount / backlogStoryCount
      : 0;
  return { points: target.points, feedbackShare };
}

/** Clé d'une simulation : points et part de feedback. */
export function simulationKey(target: SimulationTarget): string {
  return `${target.points}|${target.feedbackShare}`;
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

/** Entrées des simulations : une simulation par cible distincte (points et part) non vide. */
export function simulationInputsFor(
  velocities: readonly number[],
  seed: number,
  hazards: Hazards,
  targets: readonly SimulationTarget[],
): SimulationInputs {
  const distinct = new Map<string, SimulationTarget>();
  for (const target of targets) {
    if (target.points > 0) {
      distinct.set(simulationKey(target), target);
    }
  }
  return {
    velocities,
    seed,
    hazards: hazardsOf(hazards),
    targets: [...distinct.values()].sort(
      (a, b) => a.points - b.points || a.feedbackShare - b.feedbackShare,
    ),
  };
}

/** Mêmes entrées : aucun tirage à refaire. */
export function sameSimulationInputs(a: SimulationInputs, b: SimulationInputs): boolean {
  return (
    a.seed === b.seed &&
    a.hazards.runStartPercent === b.hazards.runStartPercent &&
    a.hazards.runEndPercent === b.hazards.runEndPercent &&
    a.hazards.feedbackPerReview === b.hazards.feedbackPerReview &&
    sameNumbers(a.velocities, b.velocities) &&
    a.targets.length === b.targets.length &&
    a.targets.every((target, i) => simulationKey(target) === simulationKey(b.targets[i]))
  );
}

/**
 * Une simulation de 10 000 tirages par cible distincte, avec la graine de la Prévision, le run et
 * le feedback : la cible affichée et sa ligne de la comparaison partagent la même.
 */
export function simulateTargets({
  velocities,
  seed,
  hazards,
  targets,
}: SimulationInputs): SimulationOutputs {
  const outputs = new Map<string, MonteCarloOutput>();
  if (velocities.length < MIN_VELOCITY_SPRINTS) {
    return outputs;
  }
  const run = {
    start: hazards.runStartPercent / 100,
    end: hazards.runEndPercent / 100,
    variationMin: RUN_VARIATION_MIN,
    variationMax: RUN_VARIATION_MAX,
    cap: RUN_CAP,
  };
  const threshold = poissonThreshold(hazards.feedbackPerReview);
  for (const target of targets) {
    outputs.set(
      simulationKey(target),
      simulateMonteCarlo({
        velocities,
        targetPoints: target.points,
        trials: TRIAL_COUNT,
        maxSprints: MAX_SPRINTS,
        seed,
        run,
        feedback: {
          mean: hazards.feedbackPerReview,
          poissonThreshold: threshold,
          targetShare: target.feedbackShare,
          sizes: FEEDBACK_SIZES,
        },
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

/**
 * Comparaison des cibles, lue sur les simulations déjà tirées : chaque ligne avec le run, le
 * feedback et sa propre part de feedback (E03-REQ-12).
 */
export function buildComparison(input: {
  readonly targets: readonly TargetOption[];
  readonly current: DeliveryTarget;
  readonly deadline: number;
  readonly velocities: readonly number[];
  readonly backlogStoryCount: number;
  readonly hazards: Hazards;
  readonly outputs: SimulationOutputs;
}): TargetComparisonRow[] {
  const { targets, current, deadline, velocities, backlogStoryCount, hazards, outputs } = input;
  return targets.map((row) => {
    const output = outputs.get(simulationKey(simulationTargetFor(row, backlogStoryCount, hazards)));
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
