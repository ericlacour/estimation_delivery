/**
 * Calcul de la Prévision en fonctions pures (AD-11) : saisies validées → cibles, Résultat,
 * comparaison, futurs de l'aide. Ni Angular ni DOM (règle de lint du fichier) : testable sans
 * TestBed. `ForecastService` décide quand rappeler ces fonctions.
 */
import {
  HistorySprint,
  ParsedVelocityHistory,
  ValidatedBacklog,
  hasMovedEntries,
  parseVelocityHistory,
  validateBacklog,
} from '../backlog-import';
import {
  MonteCarloOutput,
  MonteCarloTeam,
  TeamLimitingRole,
  chancesWithin,
  computeGauss,
  sampleFutures,
  simulateMonteCarlo,
  teamBottleneckAfter,
  teamCapacities,
} from '../engine';
import {
  Announcement,
  DeliveryTarget,
  FEEDBACK_SIZES,
  FEEDBACK_STEP,
  Forecast,
  FEEDBACK_MAX,
  ForecastBody,
  ForecastHazards,
  ForecastResult,
  ILLUSTRATIVE_FUTURES,
  MAX_SPRINTS,
  MIN_VELOCITY_SPRINTS,
  NO_HAZARDS,
  PrioritizationTechnique,
  RUN_CAP,
  RUN_END_MAX,
  RUN_START_MAX,
  RUN_STEP,
  RUN_VARIATION_MAX,
  RUN_VARIATION_MIN,
  RawUserStory,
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

/**
 * Avancement d'une cible (E07-REQ-05) : ses points et ses US valides, dont celles marquées
 * réalisées. Une US réalisée hors de la cible n'y compte pas (décision du PO du 2026-12-15).
 */
export interface TargetProgress {
  /** Points de toutes les US de la cible, réalisées comprises. */
  readonly points: number;
  readonly storyCount: number;
  /** Points des US de la cible marquées réalisées. */
  readonly donePoints: number;
  readonly doneStoryCount: number;
}

/** Une cible proposée, avec ses points et son avancement. */
export interface TargetOption extends TargetProgress {
  readonly target: DeliveryTarget;
  /** Points restants : ceux des US de la cible non réalisées. */
  readonly remainingPoints: number;
}

/** Résumé de la cible affichée. */
export interface TargetSummary extends TargetProgress {
  /** Points restants de la cible : ses points moins ceux des US réalisées (E07-REQ-05). */
  readonly remainingPoints: number;
  /**
   * Points estimés de la cible, réalisées comprises : ses points avant réestimation. Différents de
   * `points` dès qu'une US de la cible a des points réels (décision du PO du 2026-12-15).
   */
  readonly estimatedPoints: number;
  /**
   * Toutes les US à points de la cible sont réalisées : rien ne reste à livrer, donc aucune
   * prévision (E07-REQ-06).
   */
  readonly delivered: boolean;
  readonly backlogPoints: number;
  readonly backlogStoryCount: number;
  /** Part des points du backlog, de 0 à 1. */
  readonly pointsShare: number;
  /** Numéros des US de la cible. */
  readonly storyNumbers: ReadonlySet<number>;
}

/** Une ligne de la comparaison des cibles, avec son avancement et ses points restants. */
export interface TargetComparisonRow extends TargetOption {
  /** Cible affichée. */
  readonly active: boolean;
  /**
   * Sprints passés depuis l'annonce, déjà ajoutés au P85 ; les chances portent sur l'échéance
   * moins eux (AD-20). 0 sans annonce.
   */
  readonly pastSprints: number;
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
 * Avancement de l'affinage depuis l'annonce (AD-15), déduit par différence avec l'annonce : le PO
 * ne saisit jamais les sprints passés. Tout à 0 sans annonce.
 */
export interface Refinement {
  /**
   * Sprints passés depuis l'annonce : sprints ajoutés à l'historique et sprints finis sans
   * livraison (E07-REQ-25).
   */
  readonly pastSprints: number;
  /** Valeurs ajoutées à l'historique depuis l'annonce, les dernières du champ (E07-REQ-08). */
  readonly addedSprints: number;
  /** Sprints finis sans livraison depuis l'annonce (E07-REQ-35). */
  readonly withoutDelivery: number;
  /**
   * Valeurs qui manquent à l'historique pour retrouver celui de l'annonce : plus rien n'est
   * calculé tant qu'il en manque (E07-REQ-25, INV-11).
   */
  readonly missingSprints: number;
}

/** Aucun affinage : Prévision sans annonce. */
export const NO_REFINEMENT: Refinement = {
  pastSprints: 0,
  addedSprints: 0,
  withoutDelivery: 0,
  missingSprints: 0,
};

/**
 * Sprints passés depuis l'annonce (AD-15) : valeurs de l'historique en cours moins celles de
 * l'annonce, valides ou non (`entryCount`), plus les sprints sans livraison ajoutés depuis.
 * `velocity` : l'historique en cours, déjà lu. Un historique plus court que celui de l'annonce ne
 * compte aucun sprint passé et le dit par `missingSprints`.
 */
export function refinementOf(
  forecast: ForecastBody & { readonly announcement?: Announcement | null },
  velocity: ParsedVelocityHistory,
): Refinement {
  const announcement = forecast.announcement ?? null;
  if (announcement === null) {
    return NO_REFINEMENT;
  }
  const entries =
    velocity.entryCount - parseVelocityHistory(announcement.velocityHistory).entryCount;
  // Les sprints sans livraison ne se retirent qu'au-dessus de ceux de l'annonce (store) : un écart
  // négatif ne vient que d'un fichier modifié à la main, et ne retire aucun sprint passé.
  const withoutDelivery = Math.max(
    0,
    forecast.sprintsWithoutDelivery - announcement.sprintsWithoutDelivery,
  );
  if (entries < 0) {
    return { pastSprints: 0, addedSprints: 0, withoutDelivery, missingSprints: -entries };
  }
  return {
    pastSprints: entries + withoutDelivery,
    addedSprints: entries,
    withoutDelivery,
    missingSprints: 0,
  };
}

/**
 * Un sprint d'avant l'annonce a changé de rang dans l'historique (retiré, ou précédé d'un sprint
 * plus ancien) : les sprints passés, comptés par différence de longueur (AD-15), peuvent être faux.
 * Une valeur seulement corrigée garde son rang. Faux sans annonce, et quand l'historique est plus
 * court : `missingSprints` le dit déjà.
 */
export function announcedSprintsMoved(forecast: Forecast): boolean {
  const { announcement, velocityHistory } = forecast;
  if (announcement === null) {
    return false;
  }
  const announced = parseVelocityHistory(announcement.velocityHistory).entryCount;
  if (announced === 0 || parseVelocityHistory(velocityHistory).entryCount < announced) {
    return false;
  }
  return hasMovedEntries(announcement.velocityHistory, velocityHistory);
}

/** Valeurs de l'historique à la première annonce, réannonces comprises (E09-REQ-22). */
export function firstAnnouncedSprintsOf(announcement: Announcement): number {
  return (
    announcement.firstAnnouncedSprints ??
    parseVelocityHistory(announcement.velocityHistory).entryCount
  );
}

/**
 * Sprints finis depuis la première annonce, réannonces comprises : autant de sprint reviews
 * (E09-REQ-09, 22). Un sprint sans livraison en est un ; ils ne se comptent que pendant l'affinage,
 * donc tous depuis la première annonce. 0 sans annonce.
 */
export function finishedSprintsOf(forecast: Forecast): number {
  const { announcement, velocityHistory, sprintsWithoutDelivery } = forecast;
  if (announcement === null) {
    return 0;
  }
  const added =
    parseVelocityHistory(velocityHistory).entryCount - firstAnnouncedSprintsOf(announcement);
  return Math.max(0, added) + sprintsWithoutDelivery;
}

/** Même avancement : rien à recalculer (titre modifié, US cochée…). */
export function sameRefinement(a: Refinement, b: Refinement): boolean {
  return (
    a.pastSprints === b.pastSprints &&
    a.addedSprints === b.addedSprints &&
    a.withoutDelivery === b.withoutDelivery &&
    a.missingSprints === b.missingSprints
  );
}

/**
 * Changement d'équipe recalé pour le moteur (AD-17) : son sprint, compté depuis l'annonce dans la
 * Prévision, moins les sprints passés. Une valeur ≤ 0 dit un changement déjà passé : le moteur part
 * du rang `pastSprints − changeSprint + 1` de la rampe, sans changer son code.
 */
export function recalibratedTeam(
  team: TeamComposition | null,
  pastSprints: number,
): TeamComposition | null {
  if (team === null || pastSprints <= 0) {
    return team;
  }
  return { ...team, changeSprint: team.changeSprint - pastSprints };
}

/**
 * Capacités de la nouvelle équipe (`teamCapacities`) avec les paramètres de `model` (rampe,
 * accompagnement, réserve, plancher ; INV-4) ; `null` sans changement.
 */
function capacitiesFor(team: TeamComposition | null): number[] | null {
  if (team === null) {
    return null;
  }
  return teamCapacities(team, {
    ramp: TEAM_RAMP,
    mentoring: TEAM_MENTORING,
    slack: TEAM_SLACK,
    floor: TEAM_CAPACITY_FLOOR,
  });
}

/**
 * Ce que le changement d'équipe fait à la capacité, pour l'écran, le PDF et l'aide
 * (E04-REQ-17, 18) : le sprint du changement, les capacités par rapport à l'historique (une par
 * sprint de la rampe, puis celle de la suite, en dernier) et le rôle qui limitera à terme.
 */
export interface TeamOutlook {
  readonly changeSprint: number;
  readonly capacities: readonly number[];
  readonly bottleneck: TeamLimitingRole;
}

/**
 * Capacité sprint par sprint et goulot à venir de l'équipe saisie, avec les paramètres de `model`
 * (INV-4), les mêmes que Monte Carlo ; `null` pour une équipe inchangée (E04-REQ-05).
 */
export function teamOutlookOf(team: TeamComposition): TeamOutlook | null {
  const change = teamChangeOf(team);
  const capacities = capacitiesFor(change);
  if (change === null || capacities === null) {
    return null;
  }
  return {
    changeSprint: change.changeSprint,
    capacities,
    bottleneck: teamBottleneckAfter(change, { slack: TEAM_SLACK }),
  };
}

/**
 * Changement d'équipe pour le moteur : capacités de `capacitiesFor` et incertitude de `model`
 * (INV-4) ; `null` sans changement.
 */
function monteCarloTeamFor(team: TeamComposition | null): MonteCarloTeam | null {
  const capacities = capacitiesFor(team);
  if (team === null || capacities === null) {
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
 * Une simulation à faire : les points restants de la cible, la part des US valides non réalisées
 * dans la cible, qui classe les US de feedback (E03-REQ-09, E07-REQ-38), et le run de départ,
 * recalé sur l'avancement (AD-16). La part vaut 0 sans feedback : elle ne change alors rien, et
 * deux cibles de mêmes points partagent leur simulation, comme avant l'epic E03.
 */
export interface SimulationTarget {
  readonly points: number;
  readonly feedbackShare: number;
  /**
   * Run de départ passé au moteur, en fraction de la vélocité : celui du PO sans US réalisée,
   * sinon le run atteint à l'avancement des points réalisés (AD-16).
   */
  readonly runStart: number;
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
 * Avancement d'une cible, de 0 à 1 : la part de ses points réalisés (AD-16, E07-REQ-27).
 */
export function progressOf(target: {
  readonly points: number;
  readonly donePoints?: number;
}): number {
  const donePoints = target.donePoints ?? 0;
  return target.points > 0 && donePoints > 0 ? donePoints / target.points : 0;
}

/**
 * Run de départ passé au moteur, en fraction (AD-16) : `début + (fin − début) × avancement`. Sans
 * avancement, exactement le run au départ d'E03 : mêmes tirages, mêmes chiffres (INV-10).
 */
export function runStartFor(hazards: Hazards, progress: number): number {
  const start = hazards.runStartPercent / 100;
  if (progress <= 0) {
    return start;
  }
  const end = hazards.runEndPercent / 100;
  return start + (end - start) * progress;
}

/** Run observé sur les sprints finis, à côté du run estimé (E09-REQ-07, 08, 10). */
export interface ObservedRun {
  /** Sprints qui ont une part de run : les seuls comptés. */
  readonly sprintCount: number;
  /** Somme des parts de run, en points, et somme des vélocités de ces sprints. */
  readonly runPoints: number;
  readonly velocity: number;
  /** Run observé, de 0 à 1 : la première somme divisée par la seconde. */
  readonly share: number;
  /** Run estimé à l'avancement actuel de la cible, de 0 à 1 : celui du moteur (AD-16). */
  readonly estimatedShare: number;
  /** Avancement de la cible, de 0 à 1. */
  readonly progress: number;
  /** Écart observé − estimé, en points de pourcentage, arrondi au pas du curseur (E09-REQ-13). */
  readonly gapPercent: number;
  /**
   * Sens de l'ajustement qui rapprocherait l'estimation de l'observé : `same` quand l'écart,
   * arrondi au pas du curseur, est nul.
   */
  readonly advice: 'raise' | 'lower' | 'same';
}

/**
 * Run observé (E09-REQ-08) : somme des parts de run divisée par celle des vélocités, sur tous les
 * sprints qui ont une part de run, réannonces comprises (E09-REQ-22) ; `null` s'il n'y en a aucun.
 * Comparé au run estimé à l'avancement actuel. Rien n'est recalé : le PO décide.
 */
export function observedRunOf(
  sprints: readonly HistorySprint[],
  hazards: Hazards,
  progress: number,
): ObservedRun | null {
  let sprintCount = 0;
  let runPoints = 0;
  let velocity = 0;
  for (const sprint of sprints) {
    if (sprint.runPoints !== null && sprint.velocity !== null) {
      sprintCount++;
      runPoints += sprint.runPoints;
      velocity += sprint.velocity;
    }
  }
  if (sprintCount === 0) {
    return null;
  }
  const share = runPoints / velocity;
  const estimatedShare = runStartFor(hazards, progress);
  // Arrondi au milliardième d'abord : un écart d'un demi-pas tout rond ne dépend pas de l'erreur
  // binaire de la soustraction.
  const steps = Math.round(Math.round((((share - estimatedShare) * 100) / RUN_STEP) * 1e9) / 1e9);
  return {
    sprintCount,
    runPoints,
    velocity,
    share,
    estimatedShare,
    progress,
    gapPercent: steps * RUN_STEP,
    advice: steps > 0 ? 'raise' : steps < 0 ? 'lower' : 'same',
  };
}

/** Feedback observé aux sprint reviews, à côté de l'hypothèse (E09-REQ-07, 09, 10). */
export interface ObservedFeedback {
  /** Sprint reviews depuis la première annonce : une par sprint fini, même sans livraison. */
  readonly reviewCount: number;
  /** US valides marquées « vient du feedback ». */
  readonly storyCount: number;
  /** US marquées mais ignorées tant qu'elles ne sont pas corrigées (INV-11). */
  readonly ignoredCount: number;
  /** US de feedback et leurs points, réels s'ils sont saisis, en moyenne par sprint review. */
  readonly storiesPerReview: number;
  readonly pointsPerReview: number;
  /** Hypothèse : le curseur du feedback, et ses points d'après les tailles du modèle (INV-4). */
  readonly estimatedStories: number;
  readonly estimatedPoints: number;
  /** Comme pour le run : `same` quand l'écart, arrondi au pas du curseur, est nul. */
  readonly advice: 'raise' | 'lower' | 'same';
}

/** US entièrement vide : le backlog l'ignore sans message, elle n'est pas à corriger. */
function isBlankStory({ title, points, priority }: RawUserStory): boolean {
  return `${title}${points}${priority}`.trim() === '';
}

/**
 * Feedback observé (E09-REQ-09) : US marquées « vient du feedback » et leurs points, divisés par le
 * nombre de sprint reviews. `runObserved` : au moins un sprint a une part de run. Sans part de run ni
 * US marquée, le PO n'a rien observé : `null`, plutôt qu'un « 0 US » qu'il n'a pas constaté (une
 * Prévision convertie n'a donc aucun observé, E09-REQ-18).
 */
export function observedFeedbackOf(
  forecast: Forecast,
  stories: readonly UserStory[],
  runObserved: boolean,
): ObservedFeedback | null {
  const reviewCount = finishedSprintsOf(forecast);
  const marked = stories.filter((story) => story.feedback);
  const ignoredCount =
    forecast.userStories.filter((story) => story.feedback && !isBlankStory(story)).length -
    marked.length;
  if (reviewCount === 0 || (marked.length + ignoredCount === 0 && !runObserved)) {
    return null;
  }
  const storiesPerReview = marked.length / reviewCount;
  const estimatedStories = forecast.feedbackPerReview;
  const steps = Math.round((storiesPerReview - estimatedStories) / FEEDBACK_STEP);
  const meanSize = FEEDBACK_SIZES.reduce((sum, size) => sum + size, 0) / FEEDBACK_SIZES.length;
  return {
    reviewCount,
    storyCount: marked.length,
    ignoredCount,
    storiesPerReview,
    pointsPerReview: sumPoints(marked) / reviewCount,
    estimatedStories,
    estimatedPoints: estimatedStories * meanSize,
    advice: steps > 0 ? 'raise' : steps < 0 ? 'lower' : 'same',
  };
}

/** Réglages que « Reprendre les valeurs observées » donnerait (E09-REQ-12 à 15). */
export interface ObservedAdoption {
  readonly hazards: Hazards;
  /** Réglages d'aujourd'hui, que la reprise remplace. */
  readonly before: Hazards;
  /** Au moins un réglage changerait. */
  readonly changes: boolean;
  /** Valeurs ramenées à une borne de leur curseur (E09-REQ-14, 15). */
  readonly clamped: readonly ClampedHazard[];
  /** Aucune US n'est marquée « vient du feedback » : le feedback est gardé tel quel. */
  readonly feedbackKept: boolean;
}

/** Réglage ramené à la borne `limit` de son curseur. */
export interface ClampedHazard {
  readonly field: 'runStartPercent' | 'runEndPercent' | 'feedbackPerReview';
  readonly limit: number;
}

/**
 * Valeurs observées à reprendre : la rampe du run décalée de l'écart entre l'observé et l'estimé à
 * l'avancement actuel (E09-REQ-13, E09-OQ-2), le feedback réglé sur le nombre moyen d'US observé
 * (E09-REQ-15), arrondis au pas du curseur et ramenés à ses bornes. Les tailles du feedback ne
 * changent pas (INV-4). Un aléa non observé garde son réglage ; `null` si aucun ne l'est.
 */
export function observedAdoptionOf(
  hazards: Hazards,
  run: ObservedRun | null,
  feedback: ObservedFeedback | null,
): ObservedAdoption | null {
  if (run === null && feedback === null) {
    return null;
  }
  const clamped: ClampedHazard[] = [];
  const bounded = (field: ClampedHazard['field'], value: number, max: number): number => {
    const limit = Math.min(max, Math.max(0, value));
    if (limit !== value) {
      clamped.push({ field, limit });
    }
    return limit;
  };
  const { runStartPercent, runEndPercent, feedbackPerReview } = hazards;
  const gap = run?.gapPercent ?? 0;
  const observed = feedback !== null && feedback.storyCount > 0 ? feedback.storiesPerReview : null;
  const next: Hazards = {
    runStartPercent: bounded('runStartPercent', runStartPercent + gap, RUN_START_MAX),
    runEndPercent: bounded('runEndPercent', runEndPercent + gap, RUN_END_MAX),
    feedbackPerReview:
      observed === null
        ? feedbackPerReview
        : bounded(
            'feedbackPerReview',
            Math.round(observed / FEEDBACK_STEP) * FEEDBACK_STEP,
            FEEDBACK_MAX,
          ),
  };
  return {
    hazards: next,
    before: { runStartPercent, runEndPercent, feedbackPerReview },
    changes:
      next.runStartPercent !== runStartPercent ||
      next.runEndPercent !== runEndPercent ||
      next.feedbackPerReview !== feedbackPerReview,
    clamped,
    feedbackKept: observed === null,
  };
}

/** Travail fait hors de la cible depuis l'annonce, à part du run observé (E09-REQ-23). */
export interface OutOfTargetWork {
  readonly points: number;
  readonly sprintCount: number;
}

/**
 * Points des US hors cible réalisées depuis l'annonce, les mêmes que dans le bandeau (E07-REQ-37),
 * sur les sprints passés ; `null` s'il n'y en a pas, ou avant le premier sprint fini.
 */
export function outOfTargetWorkOf(
  forecast: Forecast,
  stories: readonly UserStory[],
  pastSprints: number,
): OutOfTargetWork | null {
  if (forecast.announcement === null || pastSprints === 0) {
    return null;
  }
  const points = outOfTargetPointsOf(stories, forecast.announcement, forecast.target);
  return points > 0 ? { points, sprintCount: pastSprints } : null;
}

function outOfTargetPointsOf(
  stories: readonly UserStory[],
  announcement: Announcement,
  target: DeliveryTarget,
): number {
  return sumPoints(doneSince(stories, announcement).filter((story) => !isInTarget(story, target)));
}

/**
 * Simulation d'une cible, sur son reste à faire (E07-REQ-10) : ses points non réalisés, sa part de
 * feedback, en nombre d'US valides non réalisées comme l'ébauche (E03-REQ-09, E07-REQ-38), et son
 * run de départ recalé (AD-16). `openStoryCount` : US valides non réalisées du backlog. Part
 * ignorée (0) quand le feedback est nul. Sans US réalisée, la simulation d'E03.
 */
export function simulationTargetFor(
  target: {
    readonly points: number;
    readonly storyCount: number;
    readonly donePoints?: number;
    readonly doneStoryCount?: number;
  },
  openStoryCount: number,
  hazards: Hazards,
): SimulationTarget {
  const openTargetStories = target.storyCount - (target.doneStoryCount ?? 0);
  const feedbackShare =
    hazards.feedbackPerReview > 0 && openStoryCount > 0 ? openTargetStories / openStoryCount : 0;
  return {
    points: target.points - (target.donePoints ?? 0),
    feedbackShare,
    runStart: runStartFor(hazards, progressOf(target)),
  };
}

/** Clé d'une simulation : points, part de feedback et run de départ. */
export function simulationKey(target: SimulationTarget): string {
  return `${target.points}|${target.feedbackShare}|${target.runStart}`;
}

/** US valides non réalisées du backlog : celles qui règlent la part de feedback (E07-REQ-38). */
export function openStoryCountOf(stories: readonly UserStory[]): number {
  return stories.reduce((count, story) => count + (story.done ? 0 : 1), 0);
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
  const progress = progressFor(inTarget);
  const points = progress.points;
  const backlogPoints = sumPoints(stories);
  return {
    ...progress,
    remainingPoints: points - progress.donePoints,
    estimatedPoints: inTarget.reduce((sum, story) => sum + story.estimatedPoints, 0),
    delivered: progress.donePoints > 0 && points - progress.donePoints <= 0,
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
      (a, b) => a.points - b.points || a.feedbackShare - b.feedbackShare || a.runStart - b.runStart,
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
  const end = hazards.runEndPercent / 100;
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
        // Run recalé par l'appelant (AD-16) : le moteur interpole du départ à la fin sur le reste.
        run: {
          start: target.runStart,
          end,
          variationMin: RUN_VARIATION_MIN,
          variationMax: RUN_VARIATION_MAX,
          cap: RUN_CAP,
        },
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

/**
 * Loi de Gauss sur le reste à faire, sans run, feedback ni équipe (INV-2), comptée depuis
 * l'annonce comme Monte Carlo (AD-20) : chances sur l'échéance moins les sprints passés, P50, P85
 * et `cumulative` décalés d'autant (F vaut 0 sur les sprints passés).
 */
function gaussSinceAnnouncement(
  velocities: readonly number[],
  targetPoints: number,
  deadline: number,
  pastSprints: number,
): ForecastResult['gauss'] {
  const gauss = computeGauss({
    velocities,
    targetPoints,
    deadline: deadline - pastSprints,
    maxSprints: MAX_SPRINTS,
  });
  if (pastSprints <= 0) {
    return gauss;
  }
  return {
    ...gauss,
    p50: gauss.p50 + pastSprints,
    p85: gauss.p85 + pastSprints,
    cumulative: [...new Array<number>(pastSprints).fill(0), ...gauss.cumulative],
  };
}

/**
 * Résultat de la cible affichée, lu sur sa simulation ; l'échéance ne change que les chances.
 * Pendant l'affinage, un seul décalage (AD-20) : la simulation reste sur le reste à faire, et le
 * Résultat ajoute `pastSprints` aux P50, P85 et distributions des deux méthodes ; les chances
 * portent sur `deadline − pastSprints`. Sans sprint passé, le Résultat d'avant E07.
 */
export function buildResult(input: {
  readonly output: MonteCarloOutput;
  readonly velocities: readonly number[];
  readonly targetPoints: number;
  readonly deadline: number;
  readonly seed: number;
  readonly pastSprints?: number;
  readonly announcedOn?: string | null;
}): ForecastResult {
  const { output, velocities, targetPoints, deadline, seed } = input;
  const pastSprints = input.pastSprints ?? 0;
  const distribution: SprintShare[] = [];
  output.sprintCounts.forEach((count, sprints) => {
    if (count > 0) {
      distribution.push({ sprints: sprints + pastSprints, share: count / output.trials });
    }
  });
  return {
    targetPoints,
    deadline,
    pastSprints,
    announcedOn: input.announcedOn ?? null,
    seed,
    trials: output.trials,
    monteCarlo: {
      p50: output.p50 + pastSprints,
      p85: output.p85 + pastSprints,
      chancesWithinDeadline: chancesWithin(output, deadline - pastSprints),
      distribution,
      cappedTrials: output.cappedTrials,
      feedback: {
        stories: output.feedbackStories / output.trials,
        storiesInTarget: output.feedbackStoriesInTarget / output.trials,
        points: output.feedbackPoints / output.trials,
      },
    },
    gauss: gaussSinceAnnouncement(velocities, targetPoints, deadline, pastSprints),
  };
}

/**
 * Date de l'annonce lue à l'écran (E07-REQ-12) : celle de son export, sinon le jour où elle a été
 * gardée ; `null` sans annonce.
 */
export function announcedOnOf(announcement: Announcement | null): string | null {
  return announcement === null ? null : (announcement.exportedAt ?? announcement.announcedAt);
}

/**
 * Comparaison des cibles, lue sur les simulations déjà tirées : chaque ligne sur son reste à faire,
 * avec le run recalé sur son avancement, le feedback et sa propre part de feedback (E03-REQ-12,
 * E07-REQ-10). `openStoryCount` : US valides non réalisées du backlog.
 */
export function buildComparison(input: {
  readonly targets: readonly TargetOption[];
  readonly current: DeliveryTarget;
  readonly deadline: number;
  readonly velocities: readonly number[];
  readonly openStoryCount: number;
  readonly hazards: Hazards;
  readonly outputs: SimulationOutputs;
  /** Sprints passés depuis l'annonce (AD-20) ; 0 sans annonce. */
  readonly pastSprints?: number;
}): TargetComparisonRow[] {
  const { targets, current, deadline, velocities, openStoryCount, hazards, outputs } = input;
  const pastSprints = input.pastSprints ?? 0;
  return targets.map((row) => {
    const output = outputs.get(simulationKey(simulationTargetFor(row, openStoryCount, hazards)));
    // Mêmes entrées que la carte Gauss : la ligne affichée a les mêmes chances qu'elle.
    const gauss = output
      ? gaussSinceAnnouncement(velocities, row.remainingPoints, deadline, pastSprints)
      : null;
    return {
      ...row,
      active: isSameTarget(row.target, current),
      pastSprints,
      monteCarlo: output
        ? {
            p85: output.p85 + pastSprints,
            chancesWithinDeadline: chancesWithin(output, deadline - pastSprints),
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
 * Ce que le run, le feedback et le changement d'équipe ajoutent au P85 Monte Carlo de la cible
 * affichée (E03-REQ-14 à 17, E04-REQ-19), tirés avec la graine de la Prévision (E03-REQ-19).
 */
export interface HazardContributions {
  /**
   * P85 sans run, feedback ni changement d'équipe, et ses tirages arrêtés au plafond (pour « plus
   * de 200 sprints »).
   */
  readonly baseP85: number;
  readonly baseCappedTrials: number;
  /** Ajout du run seul ; `null` sans run. */
  readonly run: HazardAddition | null;
  /** Ajout du feedback seul ; `null` sans feedback. */
  readonly feedback: HazardAddition | null;
  /** Ajout du changement d'équipe seul, négatif s'il avance le P85 ; `null` sans changement. */
  readonly team: HazardAddition | null;
  /**
   * Ajout de tous les facteurs réglés ensemble (la simulation de la prévision) ; `null` avec un
   * seul facteur.
   */
  readonly both: HazardAddition | null;
  /**
   * L'ajout de l'ensemble dépasse la somme des ajouts seuls, aucun P85 au plafond (E03-REQ-17),
   * tous les facteurs réglés comptés. Seulement quand le run et le feedback sont réglés tous les
   * deux : sans l'un d'eux, « ils se renforcent » ne se dit pas (décision du PO du 2026-12-14).
   */
  readonly reinforce: boolean;
}

/** Entrées des variantes de la cible affichée : leur clé de mémoïsation, sans l'échéance. */
export interface HazardVariantInputs {
  readonly velocities: readonly number[];
  readonly seed: number;
  /** Run et feedback de la prévision. */
  readonly hazards: Hazards;
  /**
   * Changement d'équipe de la prévision (`teamChangeOf`) : la variante « équipe seule » le garde,
   * les autres le retirent ; « ensemble » reste la simulation de la prévision.
   */
  readonly team: TeamComposition | null;
  /**
   * Cible affichée : ses points, ses US et son avancement ; sa part de feedback et son run recalé
   * sont calculés pour chaque variante.
   */
  readonly points: number;
  readonly storyCount: number;
  readonly donePoints: number;
  readonly doneStoryCount: number;
  /** US valides non réalisées du backlog (E07-REQ-38). */
  readonly openStoryCount: number;
}

/** Simulations des variantes, par clé de variante (`hazardVariantKey`). */
export type HazardVariantOutputs = ReadonlyMap<string, MonteCarloOutput>;

/** Une variante : run et feedback gardés, avec ou sans le changement d'équipe de la prévision. */
export interface HazardVariant {
  readonly hazards: Hazards;
  readonly team: boolean;
}

/** Clé d'un réglage du run et du feedback. */
export function hazardsKey(hazards: Hazards): string {
  return `${hazards.runStartPercent}|${hazards.runEndPercent}|${hazards.feedbackPerReview}`;
}

/** Clé d'une variante : réglage du run et du feedback, avec ou sans le changement d'équipe. */
export function hazardVariantKey(variant: HazardVariant): string {
  return `${hazardsKey(variant.hazards)}|${variant.team ? 'équipe' : 'sans équipe'}`;
}

function hasRun(hazards: Hazards): boolean {
  return hazards.runStartPercent > 0 || hazards.runEndPercent > 0;
}

function hasFeedback(hazards: Hazards): boolean {
  return hazards.feedbackPerReview > 0;
}

/** Variante sans run, feedback ni changement d'équipe : la base des ajouts. */
const BASE_VARIANT: HazardVariant = { hazards: NO_HAZARDS, team: false };

/** Run seul, feedback seul et changement d'équipe seul, pour les facteurs réglés. */
function singleFactorVariants(hazards: Hazards, teamChanged: boolean): HazardVariant[] {
  const variants: HazardVariant[] = [];
  if (hasRun(hazards)) {
    variants.push({ hazards: { ...hazardsOf(hazards), feedbackPerReview: 0 }, team: false });
  }
  if (hasFeedback(hazards)) {
    variants.push({
      hazards: { ...hazardsOf(hazards), runStartPercent: 0, runEndPercent: 0 },
      team: false,
    });
  }
  if (teamChanged) {
    variants.push({ hazards: NO_HAZARDS, team: true });
  }
  return variants;
}

/**
 * Variantes à comparer à la prévision : la base, sans run, feedback ni changement d'équipe, puis
 * chaque facteur réglé seul quand au moins deux le sont (le run et le feedback sans équipe,
 * l'équipe sans aléas). Avec un seul facteur, sa variante est la prévision : sa simulation est
 * déjà tirée. Aucune sans facteur (E03-REQ-20).
 */
export function hazardVariantsOf(hazards: Hazards, teamChanged = false): HazardVariant[] {
  const singles = singleFactorVariants(hazards, teamChanged);
  if (singles.length === 0) {
    return [];
  }
  return singles.length >= 2 ? [BASE_VARIANT, ...singles] : [BASE_VARIANT];
}

export function hazardVariantInputsFor(
  velocities: readonly number[],
  seed: number,
  hazards: Hazards,
  target: {
    readonly points: number;
    readonly storyCount: number;
    readonly donePoints?: number;
    readonly doneStoryCount?: number;
  },
  openStoryCount: number,
  team: TeamComposition | null = null,
): HazardVariantInputs {
  return {
    velocities,
    seed,
    hazards: hazardsOf(hazards),
    team,
    points: target.points,
    storyCount: target.storyCount,
    donePoints: target.donePoints ?? 0,
    doneStoryCount: target.doneStoryCount ?? 0,
    openStoryCount,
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
    a.donePoints === b.donePoints &&
    a.doneStoryCount === b.doneStoryCount &&
    a.openStoryCount === b.openStoryCount &&
    sameNumbers(a.velocities, b.velocities)
  );
}

/**
 * Une simulation de 10 000 tirages par variante de la cible affichée, avec la graine de la
 * Prévision (E03-REQ-19), et son changement d'équipe pour la variante « équipe seule » ; aucune
 * pour une cible vide ou un historique trop court.
 */
export function simulateHazardVariants(inputs: HazardVariantInputs): HazardVariantOutputs {
  const outputs = new Map<string, MonteCarloOutput>();
  if (inputs.points - inputs.donePoints <= 0) {
    return outputs;
  }
  for (const variant of hazardVariantsOf(inputs.hazards, inputs.team !== null)) {
    const target = simulationTargetFor(inputs, inputs.openStoryCount, variant.hazards);
    const output = simulateTargets({
      velocities: inputs.velocities,
      seed: inputs.seed,
      hazards: variant.hazards,
      team: variant.team ? inputs.team : null,
      targets: [target],
    }).get(simulationKey(target));
    if (output) {
      outputs.set(hazardVariantKey(variant), output);
    }
  }
  return outputs;
}

/**
 * Ajouts au P85 de la cible affichée, lus sur les variantes et sur la simulation de la prévision
 * (`main`, run, feedback et changement d'équipe compris) ; `null` sans aucun facteur, ou s'il
 * manque une variante. `teamChanged` : la prévision compte un changement d'équipe.
 */
export function buildHazardContributions(
  hazards: Hazards,
  variants: HazardVariantOutputs,
  main: MonteCarloOutput,
  teamChanged = false,
  pastSprints = 0,
): HazardContributions | null {
  const run = hasRun(hazards);
  const feedback = hasFeedback(hazards);
  const singles = singleFactorVariants(hazards, teamChanged);
  const base = variants.get(hazardVariantKey(BASE_VARIANT));
  if (singles.length === 0 || !base) {
    return null;
  }
  // Avec un seul facteur, sa variante est la prévision.
  const outputOf = (variant: HazardVariant): MonteCarloOutput | undefined =>
    singles.length === 1 ? main : variants.get(hazardVariantKey(variant));
  const runOnly = run
    ? outputOf({ hazards: { ...hazardsOf(hazards), feedbackPerReview: 0 }, team: false })
    : undefined;
  const feedbackOnly = feedback
    ? outputOf({
        hazards: { ...hazardsOf(hazards), runStartPercent: 0, runEndPercent: 0 },
        team: false,
      })
    : undefined;
  const teamOnly = teamChanged ? outputOf({ hazards: NO_HAZARDS, team: true }) : undefined;
  if ((run && !runOnly) || (feedback && !feedbackOnly) || (teamChanged && !teamOnly)) {
    return null;
  }
  const baseCapped = isBeyondCap(base.p85, base.cappedTrials);
  const addition = (output: MonteCarloOutput): HazardAddition => ({
    sprints: output.p85 - base.p85,
    capped: baseCapped || isBeyondCap(output.p85, output.cappedTrials),
  });
  const runAddition = runOnly ? addition(runOnly) : null;
  const feedbackAddition = feedbackOnly ? addition(feedbackOnly) : null;
  const teamAddition = teamOnly ? addition(teamOnly) : null;
  const both = singles.length >= 2 ? addition(main) : null;
  const singleAdditions = [runAddition, feedbackAddition, teamAddition].filter(
    (value): value is HazardAddition => value !== null,
  );
  // Ajouts comparés tels que le texte les dit : un ajout négatif du run ou du feedback se dit
  // « aucun sprint » ; celui de l'équipe, ou d'un ensemble qui la compte, se dit « retire ».
  const said = (value: HazardAddition, mayRemove: boolean): number =>
    mayRemove ? value.sprints : Math.max(0, value.sprints);
  return {
    // Compté depuis l'annonce, comme le P85 des cartes (AD-20) ; les ajouts sont des écarts.
    baseP85: base.p85 + pastSprints,
    baseCappedTrials: base.cappedTrials,
    run: runAddition,
    feedback: feedbackAddition,
    team: teamAddition,
    both,
    reinforce:
      runAddition !== null &&
      feedbackAddition !== null &&
      both !== null &&
      !both.capped &&
      singleAdditions.every((value) => !value.capped) &&
      said(both, teamChanged) >
        singleAdditions.reduce((sum, value) => sum + said(value, value === teamAddition), 0),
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
  const progress = progressFor(stories.filter((story) => isInTarget(story, target)));
  return { target, ...progress, remainingPoints: progress.points - progress.donePoints };
}

/** Points et US d'une cible, dont ceux des US réalisées. */
function progressFor(inTarget: readonly UserStory[]): TargetProgress {
  const done = inTarget.filter((story) => story.done);
  return {
    points: sumPoints(inTarget),
    storyCount: inTarget.length,
    donePoints: sumPoints(done),
    doneStoryCount: done.length,
  };
}

/**
 * Résultat de la cible affichée d'une Prévision, rejoué à partir de ses seules saisies, de sa graine
 * et de ses paramètres (E07-REQ-02, INV-7) : validation du backlog, historique, cible et une
 * simulation, sur son reste à faire. Sert au Résultat de l'annonce ; pour une Prévision, il égale
 * celui de `ForecastService`, sprints passés depuis son annonce compris (AD-15, AD-17, AD-20) ; une
 * annonce n'a pas d'annonce, donc aucun sprint passé. `null` tant qu'une saisie manque, si la
 * cible est livrée, ou si l'historique est plus court que celui de l'annonce (E07-REQ-25).
 */
export function forecastResultOf(
  forecast: ForecastBody & { readonly announcement?: Announcement | null },
): ForecastResult | null {
  const backlog = validateBacklog(forecast.userStories, forecast.technique);
  const velocity = parseVelocityHistory(forecast.velocityHistory);
  const summary = summarizeTarget(forecast.target, backlog.userStories);
  const missing = missingInputsFor(backlog, summary, velocity);
  const refinement = refinementOf(forecast, velocity);
  if (
    missing.backlog ||
    missing.target ||
    missing.velocity ||
    summary.delivered ||
    refinement.missingSprints > 0
  ) {
    return null;
  }
  const hazards = hazardsOf(forecast);
  const target = simulationTargetFor(summary, openStoryCountOf(backlog.userStories), hazards);
  const output = simulateTargets(
    simulationInputsFor(
      velocity.velocities,
      forecast.seed,
      hazards,
      [target],
      recalibratedTeam(teamChangeOf(forecast.team), refinement.pastSprints),
    ),
  ).get(simulationKey(target));
  if (!output) {
    return null;
  }
  return buildResult({
    output,
    velocities: velocity.velocities,
    targetPoints: summary.remainingPoints,
    deadline: forecast.deadline,
    seed: forecast.seed,
    pastSprints: refinement.pastSprints,
    announcedOn: announcedOnOf(forecast.announcement ?? null),
  });
}

/** P50, P85 et chances Monte Carlo d'une des deux lignes de la comparaison à l'annonce. */
export interface ComparedForecast {
  readonly p50: number;
  readonly p85: number;
  /** Tirages arrêtés au plafond, pour « plus de 200 » (INV-1). */
  readonly cappedTrials: number;
  /** Chances de livrer la cible avant l'échéance de l'annonce. */
  readonly chancesWithinDeadline: number;
}

/**
 * Écart de P85 à l'annonce (E07-REQ-29). `sprints` : `null` quand un des deux P85 est au plafond,
 * l'écart ne se chiffre alors pas (INV-1). `unknown` : les deux y sont.
 */
export interface AnnouncementGap {
  readonly kind: 'held' | 'late' | 'early' | 'unknown';
  readonly sprints: number | null;
}

/**
 * Comparaison d'une Prévision affinée à son annonce (E07-REQ-11, 20, 29, 30, 36, 37), Monte Carlo
 * seul (E07-OQ-3) : l'écran l'affiche, le PDF la dessinera (story 7.4).
 */
export interface AnnouncementComparison {
  /** Date de l'annonce (AAAA-MM-JJ) : son export, sinon le jour où elle a été gardée. */
  readonly announcedOn: string;
  /** L'annonce a une date d'export (E07-REQ-20). */
  readonly exported: boolean;
  /** Échéance de l'annonce : les chances des deux lignes portent sur elle. */
  readonly deadline: number;
  readonly pastSprints: number;
  /** Toutes les US de la cible d'aujourd'hui sont réalisées (E07-REQ-06). */
  readonly delivered: boolean;
  /** `null` si une saisie manquait le jour de l'annonce : elle n'avait pas de prévision. */
  readonly initial: ComparedForecast | null;
  /** En sprints depuis l'annonce (AD-20) ; `null` quand la cible est livrée. */
  readonly current: ComparedForecast | null;
  /** `null` s'il manque une des deux prévisions. */
  readonly gap: AnnouncementGap | null;
  /** Écart de points et d'US de la cible (E07-REQ-30), `null` si elle n'a pas changé. */
  readonly targetGap: {
    readonly fromPoints: number;
    readonly toPoints: number;
    readonly stories: number;
  } | null;
  /** Points des US réalisées hors de la cible depuis l'annonce (E07-REQ-37). */
  readonly outOfTargetPoints: number;
}

/**
 * Compare la Prévision en cours à son annonce ; `null` sans annonce, ou tant qu'aujourd'hui n'a ni
 * prévision ni cible livrée (saisie manquante, historique raccourci : E07-REQ-25). `initial` et
 * `current` sont les Résultats déjà calculés des deux Prévisions.
 */
export function compareToAnnouncement(
  forecast: Forecast,
  stories: readonly UserStory[],
  initial: ForecastResult | null,
  current: ForecastResult | null,
): AnnouncementComparison | null {
  const { announcement, target } = forecast;
  if (announcement === null) {
    return null;
  }
  const refinement = refinementOf(forecast, parseVelocityHistory(forecast.velocityHistory));
  const summary = summarizeTarget(target, stories);
  if (refinement.missingSprints > 0 || (current === null && !summary.delivered)) {
    return null;
  }
  const { deadline } = announcement;
  const announced = summarizeTarget(
    announcement.target,
    validateBacklog(announcement.userStories, announcement.technique).userStories,
  );
  const initialFigures = initial && comparedForecastOf(initial, deadline);
  const currentFigures = current && comparedForecastOf(current, deadline);
  const storyGap = summary.storyCount - announced.storyCount;
  return {
    announcedOn: announcement.exportedAt ?? announcement.announcedAt,
    exported: announcement.exportedAt !== null,
    deadline,
    pastSprints: refinement.pastSprints,
    delivered: summary.delivered,
    initial: initialFigures,
    current: currentFigures,
    gap: initialFigures && currentFigures && gapBetween(initialFigures, currentFigures),
    targetGap:
      samePoints(summary.points, announced.points) && storyGap === 0
        ? null
        : { fromPoints: announced.points, toPoints: summary.points, stories: storyGap },
    outOfTargetPoints: outOfTargetPointsOf(stories, announcement, target),
  };
}

function comparedForecastOf(result: ForecastResult, deadline: number): ComparedForecast {
  const { p50, p85, cappedTrials, chancesWithinDeadline, distribution } = result.monteCarlo;
  return {
    p50,
    p85,
    cappedTrials,
    // Échéance déplacée depuis l'annonce : les chances se relisent à celle de l'annonce.
    chancesWithinDeadline:
      result.deadline === deadline
        ? chancesWithinDeadline
        : // En nombre de tirages : une somme de parts donnerait 0,999… au lieu de 1.
          distribution.reduce(
            (sum, { sprints, share }) =>
              sprints <= deadline ? sum + Math.round(share * result.trials) : sum,
            0,
          ) / result.trials,
  };
}

function gapBetween(initial: ComparedForecast, current: ComparedForecast): AnnouncementGap {
  const initialCapped = isBeyondCap(initial.p85, initial.cappedTrials);
  const currentCapped = isBeyondCap(current.p85, current.cappedTrials);
  if (initialCapped || currentCapped) {
    const kind = initialCapped && currentCapped ? 'unknown' : currentCapped ? 'late' : 'early';
    return { kind, sprints: null };
  }
  const sprints = current.p85 - initial.p85;
  return {
    kind: sprints === 0 ? 'held' : sprints > 0 ? 'late' : 'early',
    sprints: Math.abs(sprints),
  };
}

/**
 * US réalisées depuis l'annonce. Une US n'a pas d'identifiant : son titre la retrouve parmi celles
 * que l'annonce disait déjà réalisées, même changée de priorité ou réestimée depuis.
 */
function doneSince(stories: readonly UserStory[], announcement: Announcement): UserStory[] {
  const doneBefore = new Map<string, number>();
  for (const { title, done } of announcement.userStories) {
    if (done) {
      doneBefore.set(title.trim(), (doneBefore.get(title.trim()) ?? 0) + 1);
    }
  }
  return stories.filter(({ title, done }) => {
    if (!done) {
      return false;
    }
    const before = doneBefore.get(title.trim()) ?? 0;
    doneBefore.set(title.trim(), before - 1);
    return before <= 0;
  });
}

/** Mêmes points, à l'erreur binaire près d'une somme de décimales. */
function samePoints(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-6;
}

/**
 * Run et feedback de l'annonce qui diffèrent de ceux d'aujourd'hui (INV-5) : leur valeur dans
 * l'annonce, `null` s'ils n'ont pas changé ou sans annonce.
 */
export interface ChangedHazards {
  readonly run: Pick<Hazards, 'runStartPercent' | 'runEndPercent'> | null;
  readonly feedback: number | null;
}

export function changedHazardsOf(
  forecast: ForecastBody & { readonly announcement: Announcement | null },
): ChangedHazards {
  const { announcement } = forecast;
  if (announcement === null) {
    return { run: null, feedback: null };
  }
  const { runStartPercent, runEndPercent, feedbackPerReview } = announcement;
  return {
    run:
      runStartPercent !== forecast.runStartPercent || runEndPercent !== forecast.runEndPercent
        ? { runStartPercent, runEndPercent }
        : null,
    feedback: feedbackPerReview !== forecast.feedbackPerReview ? feedbackPerReview : null,
  };
}

function sumPoints(stories: readonly { points: number }[]): number {
  return stories.reduce((sum, story) => sum + story.points, 0);
}

function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}
