/**
 * Calcul de la Prévision en fonctions pures (AD-11) : saisies validées → cibles, Résultat,
 * comparaison, futurs de l'aide. Ni Angular ni DOM (règle de lint du fichier) : testable sans
 * TestBed. `ForecastService` décide quand rappeler ces fonctions.
 */
import { ParsedVelocityHistory, ValidatedBacklog } from '../backlog-import';
import {
  MonteCarloOutput,
  MonteCarloTeam,
  chancesWithin,
  computeGauss,
  sampleFutures,
  simulateMonteCarlo,
  teamCapacities,
} from '../engine';
import {
  DeliveryTarget,
  FEEDBACK_SIZES,
  ForecastHazards,
  ForecastResult,
  ILLUSTRATIVE_FUTURES,
  MAX_SPRINTS,
  MIN_VELOCITY_SPRINTS,
  NO_HAZARDS,
  PrioritizationTechnique,
  RUN_CAP,
  RUN_VARIATION_MAX,
  RUN_VARIATION_MIN,
  SprintShare,
  TARGET_KINDS,
  TEAM_CAPACITY_FLOOR,
  TEAM_EARLY_SPRINTS,
  TEAM_MENTORING,
  TEAM_RAMP,
  TEAM_SLACK,
  TEAM_UNCERTAINTY_EARLY,
  TEAM_UNCERTAINTY_LATE,
  TRIAL_COUNT,
  TeamComposition,
  UserStory,
  comparisonTargetsFor,
  isBeyondCap,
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
  /** La cible n'a aucun point : vide, ou seulement des US à 0 point. */
  readonly target: boolean;
  /** La cible compte des US, toutes à 0 point : distincte de la cible vide (E08-REQ-17). */
  readonly targetHasStories: boolean;
  readonly velocity: boolean;
}

/** Données ignorées par le calcul, annoncées au-dessus du résultat (INV-11). */
export interface IgnoredInputs {
  readonly userStories: number;
  readonly sprints: number;
}

/** Run et feedback réglés par le PO (E03), définis par `model`. */
export type Hazards = ForecastHazards;

/** Run et feedback seuls, lus dans une Prévision (ou des réglages). */
export function hazardsOf(source: Hazards): Hazards {
  const { runStartPercent, runEndPercent, feedbackPerReview } = source;
  return { runStartPercent, runEndPercent, feedbackPerReview };
}

/**
 * Changement d'équipe que Monte Carlo prend en compte : l'équipe saisie, ou `null` si l'équipe à
 * venir égale celle de l'historique. Le goulot et le sprint ne comptent alors pas : aucun tirage
 * de plus, mêmes chiffres, et aucun tirage à refaire quand ils changent (E04-REQ-05). Gauss ne
 * le lit jamais (INV-2).
 */
export function teamChangeOf(team: TeamComposition): TeamComposition | null {
  return team.developersAfter === team.developersBefore && team.testersAfter === team.testersBefore
    ? null
    : team;
}

/** Même changement d'équipe (ou aucun des deux) : aucun tirage à refaire. */
export function sameTeamChange(a: TeamComposition | null, b: TeamComposition | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return (
    a.developersBefore === b.developersBefore &&
    a.testersBefore === b.testersBefore &&
    a.developersAfter === b.developersAfter &&
    a.testersAfter === b.testersAfter &&
    a.bottleneck === b.bottleneck &&
    a.changeSprint === b.changeSprint
  );
}

/**
 * Changement d'équipe pour le moteur : capacités de `teamCapacities` avec les paramètres de
 * `model` (rampe, accompagnement, réserve, plancher, incertitude ; INV-4) ; `null` sans changement.
 */
function monteCarloTeamFor(team: TeamComposition | null): MonteCarloTeam | null {
  if (team === null) {
    return null;
  }
  const capacities = teamCapacities(team, {
    ramp: TEAM_RAMP,
    mentoring: TEAM_MENTORING,
    slack: TEAM_SLACK,
    floor: TEAM_CAPACITY_FLOOR,
  });
  if (capacities === null) {
    return null;
  }
  return {
    changeSprint: team.changeSprint,
    capacities,
    earlySprints: TEAM_EARLY_SPRINTS,
    uncertaintyEarly: TEAM_UNCERTAINTY_EARLY,
    uncertaintyLate: TEAM_UNCERTAINTY_LATE,
  };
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
  /** Changement d'équipe (`teamChangeOf`) ; `null` pour une équipe inchangée (E04-REQ-05). */
  readonly team: TeamComposition | null;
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
    targetHasStories: summary.storyCount > 0,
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

/**
 * Entrées des simulations : une simulation par cible distincte (points et part) non vide, avec le
 * changement d'équipe (`teamChangeOf`), le même pour toutes les cibles (E04-REQ-16).
 */
export function simulationInputsFor(
  velocities: readonly number[],
  seed: number,
  hazards: Hazards,
  targets: readonly SimulationTarget[],
  team: TeamComposition | null = null,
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
    team,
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
    sameTeamChange(a.team, b.team) &&
    sameNumbers(a.velocities, b.velocities) &&
    a.targets.length === b.targets.length &&
    a.targets.every((target, i) => simulationKey(target) === simulationKey(b.targets[i]))
  );
}

/**
 * Une simulation de 10 000 tirages par cible distincte, avec la graine de la Prévision, le run, le
 * feedback et le changement d'équipe : la cible affichée et sa ligne de la comparaison partagent
 * la même (E04-REQ-16).
 */
export function simulateTargets({
  velocities,
  seed,
  hazards,
  team,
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
  const monteCarloTeam = monteCarloTeamFor(team);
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
        team: monteCarloTeam,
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
      feedback: {
        stories: output.feedbackStories / output.trials,
        storiesInTarget: output.feedbackStoriesInTarget / output.trials,
        points: output.feedbackPoints / output.trials,
      },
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

/**
 * Ajout d'un aléa au P85 Monte Carlo de la cible affichée, en sprints. `capped` : un des deux P85
 * comptés est au plafond (« plus de 200 sprints ») ; `sprints` ne se dit alors pas (E03-REQ-20).
 */
export interface HazardAddition {
  readonly sprints: number;
  readonly capped: boolean;
}

/**
 * Ce que le run et le feedback ajoutent au P85 Monte Carlo de la cible affichée (E03-REQ-14 à 17),
 * tirés avec la graine de la Prévision (E03-REQ-19).
 */
export interface HazardContributions {
  /** P85 sans run ni feedback, et ses tirages arrêtés au plafond (pour « plus de 200 sprints »). */
  readonly baseP85: number;
  readonly baseCappedTrials: number;
  /** Ajout du run seul ; `null` sans run. */
  readonly run: HazardAddition | null;
  /** Ajout du feedback seul ; `null` sans feedback. */
  readonly feedback: HazardAddition | null;
  /** Ajout des deux ensemble (la simulation de la prévision) ; `null` sans l'un des deux. */
  readonly both: HazardAddition | null;
  /** L'ajout des deux dépasse la somme des ajouts seuls, aucun P85 au plafond (E03-REQ-17). */
  readonly reinforce: boolean;
}

/** Entrées des variantes de la cible affichée : leur clé de mémoïsation, sans l'échéance. */
export interface HazardVariantInputs {
  readonly velocities: readonly number[];
  readonly seed: number;
  /** Run et feedback de la prévision. */
  readonly hazards: Hazards;
  /**
   * Changement d'équipe de la prévision, gardé par chaque variante : « ensemble » reste la
   * simulation de la prévision (la story 4.2 ajoutera la ligne « équipe »).
   */
  readonly team: TeamComposition | null;
  /** Cible affichée : ses points et sa part de feedback, calculée pour chaque variante. */
  readonly points: number;
  readonly storyCount: number;
  readonly backlogStoryCount: number;
}

/** Simulations des variantes, par clé de réglages (`hazardsKey`). */
export type HazardVariantOutputs = ReadonlyMap<string, MonteCarloOutput>;

/** Clé d'un réglage du run et du feedback. */
export function hazardsKey(hazards: Hazards): string {
  return `${hazards.runStartPercent}|${hazards.runEndPercent}|${hazards.feedbackPerReview}`;
}

function hasRun(hazards: Hazards): boolean {
  return hazards.runStartPercent > 0 || hazards.runEndPercent > 0;
}

function hasFeedback(hazards: Hazards): boolean {
  return hazards.feedbackPerReview > 0;
}

/**
 * Réglages à comparer à la prévision : sans aléas, puis le run seul et le feedback seul quand les
 * deux sont réglés. La variante identique à la prévision n'y est pas : sa simulation est déjà
 * tirée. Aucune sans run ni feedback (E03-REQ-20).
 */
export function hazardVariantsOf(hazards: Hazards): Hazards[] {
  const run = hasRun(hazards);
  const feedback = hasFeedback(hazards);
  if (!run && !feedback) {
    return [];
  }
  const variants: Hazards[] = [NO_HAZARDS];
  if (run && feedback) {
    variants.push(
      { ...hazardsOf(hazards), feedbackPerReview: 0 },
      { ...hazardsOf(hazards), runStartPercent: 0, runEndPercent: 0 },
    );
  }
  return variants;
}

export function hazardVariantInputsFor(
  velocities: readonly number[],
  seed: number,
  hazards: Hazards,
  target: { readonly points: number; readonly storyCount: number },
  backlogStoryCount: number,
  team: TeamComposition | null = null,
): HazardVariantInputs {
  return {
    velocities,
    seed,
    hazards: hazardsOf(hazards),
    team,
    points: target.points,
    storyCount: target.storyCount,
    backlogStoryCount,
  };
}

/** Mêmes entrées : aucune variante à retirer. */
export function sameHazardVariantInputs(a: HazardVariantInputs, b: HazardVariantInputs): boolean {
  return (
    a.seed === b.seed &&
    hazardsKey(a.hazards) === hazardsKey(b.hazards) &&
    sameTeamChange(a.team, b.team) &&
    a.points === b.points &&
    a.storyCount === b.storyCount &&
    a.backlogStoryCount === b.backlogStoryCount &&
    sameNumbers(a.velocities, b.velocities)
  );
}

/**
 * Une simulation de 10 000 tirages par variante de la cible affichée, avec la graine de la
 * Prévision (E03-REQ-19) et son changement d'équipe ; aucune pour une cible vide ou un historique
 * trop court.
 */
export function simulateHazardVariants(inputs: HazardVariantInputs): HazardVariantOutputs {
  const outputs = new Map<string, MonteCarloOutput>();
  if (inputs.points <= 0) {
    return outputs;
  }
  for (const variant of hazardVariantsOf(inputs.hazards)) {
    const target = simulationTargetFor(inputs, inputs.backlogStoryCount, variant);
    const output = simulateTargets({
      velocities: inputs.velocities,
      seed: inputs.seed,
      hazards: variant,
      team: inputs.team,
      targets: [target],
    }).get(simulationKey(target));
    if (output) {
      outputs.set(hazardsKey(variant), output);
    }
  }
  return outputs;
}

/**
 * Ajouts au P85 de la cible affichée, lus sur les variantes et sur la simulation de la prévision
 * (`main`, run et feedback compris) ; `null` sans run ni feedback, ou s'il manque une variante.
 */
export function buildHazardContributions(
  hazards: Hazards,
  variants: HazardVariantOutputs,
  main: MonteCarloOutput,
): HazardContributions | null {
  const run = hasRun(hazards);
  const feedback = hasFeedback(hazards);
  const base = variants.get(hazardsKey(NO_HAZARDS));
  if ((!run && !feedback) || !base) {
    return null;
  }
  const outputOf = (variant: Hazards): MonteCarloOutput | undefined =>
    hazardsKey(variant) === hazardsKey(hazards) ? main : variants.get(hazardsKey(variant));
  const runOnly = run ? outputOf({ ...hazardsOf(hazards), feedbackPerReview: 0 }) : undefined;
  const feedbackOnly = feedback
    ? outputOf({ ...hazardsOf(hazards), runStartPercent: 0, runEndPercent: 0 })
    : undefined;
  if ((run && !runOnly) || (feedback && !feedbackOnly)) {
    return null;
  }
  const baseCapped = isBeyondCap(base.p85, base.cappedTrials);
  const addition = (output: MonteCarloOutput): HazardAddition => ({
    sprints: output.p85 - base.p85,
    capped: baseCapped || isBeyondCap(output.p85, output.cappedTrials),
  });
  const runAddition = runOnly ? addition(runOnly) : null;
  const feedbackAddition = feedbackOnly ? addition(feedbackOnly) : null;
  const both = run && feedback ? addition(main) : null;
  return {
    baseP85: base.p85,
    baseCappedTrials: base.cappedTrials,
    run: runAddition,
    feedback: feedbackAddition,
    both,
    reinforce:
      both !== null &&
      runAddition !== null &&
      feedbackAddition !== null &&
      !both.capped &&
      !runAddition.capped &&
      !feedbackAddition.capped &&
      // Ajouts comparés tels que le texte les dit : un ajout négatif se dit « aucun sprint ».
      Math.max(0, both.sprints) >
        Math.max(0, runAddition.sprints) + Math.max(0, feedbackAddition.sprints),
  };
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
