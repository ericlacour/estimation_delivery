/**
 * Paramètres du modèle et valeurs par défaut, définis une seule fois (INV-4, AD-6).
 * Le moteur, le service `forecast` et l'écran lisent ces constantes ; aucun autre module
 * ne les recopie.
 */

/** Nombre de tirages par simulation Monte Carlo (INV-3). */
export const TRIAL_COUNT = 10_000;

/** Un tirage s'arrête à ce nombre de sprints, même si la cible n'est pas livrée. */
export const MAX_SPRINTS = 200;

/** Graine par défaut : mêmes saisies, mêmes chiffres, d'un navigateur à l'autre (AD-1). */
export const DEFAULT_SEED = 20261208;

/** Bornes et valeur par défaut de l'échéance, en sprints. */
export const DEADLINE_MIN = 2;
export const DEADLINE_MAX = 20;
export const DEFAULT_DEADLINE = 6;

/** Nombre minimal de vélocités valides pour calculer une prévision. */
export const MIN_VELOCITY_SPRINTS = 3;

/**
 * Sous 5 vélocités valides, la prévision est dite très fragile ; sous 10, encore fragile (choix du
 * PO du 2026-12-18). Monte Carlo ne rejoue que les sprints de l'historique : avec n sprints, le
 * suivant a 2 chances sur n + 1 de tomber hors de leur fourchette. Le calcul reste fait dès
 * `MIN_VELOCITY_SPRINTS` : un ancien JSON redonne ses chiffres (INV-7).
 */
export const FRAGILE_VELOCITY_SPRINTS = 5;
export const RELIABLE_VELOCITY_SPRINTS = 10;

/** Bornes des notes de priorité et valeur par défaut de N pour la cible « notes de 1 à N ». */
export const NOTE_MIN = 1;
export const NOTE_MAX = 100;
export const DEFAULT_NOTE_MAX = 10;

/** Valeurs de N toujours comparées pour la technique Note (« les notes de 1 à N »). */
export const COMPARISON_NOTE_MAXES: readonly number[] = [10, 25, 50];

/** Nombre de futurs tirés pour illustrer Monte Carlo dans l'aide. */
export const ILLUSTRATIVE_FUTURES = 3;

/**
 * Curseurs du run et du feedback (E03-REQ-01 à 03) : saisies du PO, pas des paramètres du modèle.
 * Régler un curseur ne signale donc aucun paramètre modifié (INV-5). Run en pourcentage entier.
 */
export const RUN_START_MAX = 30;
export const RUN_END_MAX = 60;
export const RUN_STEP = 5;
/** Sprints à observer avant de juger le run et le feedback estimés (E09-REQ-11). */
export const OBSERVED_DECISIVE_SPRINTS = 3;
/** US de feedback par sprint review : moyenne λ de la loi de Poisson. */
export const FEEDBACK_MAX = 3;
export const FEEDBACK_STEP = 0.5;

/** Part de run d'un sprint plafonnée à 90 % de la vélocité tirée (E03-REQ-06, INV-4). */
export const RUN_CAP = 0.9;

/** Facteur de variation du run d'un sprint, tiré entre ces deux bornes (E03-REQ-06, INV-4). */
export const RUN_VARIATION_MIN = 0.5;
export const RUN_VARIATION_MAX = 1.5;

/** Tailles possibles d'une US de feedback, en points (E03-REQ-10, INV-4). */
export const FEEDBACK_SIZES: readonly number[] = [3, 5, 8, 13];

/**
 * Seuils exp(−λ) de la loi de Poisson, pour chaque cran du curseur de feedback (λ = 0 ; 0,5 ; … ; 3),
 * écrits en littéraux : `Math.exp` n'a pas la même précision dans tous les navigateurs (AD-1). La
 * spec du modèle vérifie chaque valeur contre `Math.exp`.
 */
export const POISSON_THRESHOLDS: readonly number[] = [
  1, 0.6065306597126334, 0.36787944117144233, 0.22313016014842982, 0.1353352832366127,
  0.0820849986238988, 0.049787068367863944,
];

/** Seuil exp(−λ) d'un réglage du curseur de feedback ; 1 pour λ = 0 (aucun tirage). */
export function poissonThreshold(feedbackPerReview: number): number {
  const threshold = POISSON_THRESHOLDS[Math.round(feedbackPerReview / FEEDBACK_STEP)];
  if (threshold === undefined) {
    throw new Error(`poissonThreshold : feedback ${feedbackPerReview} hors du curseur`);
  }
  return threshold;
}

/**
 * Composition de l'équipe (E04-REQ-02, 04) : saisies du PO, pas des paramètres du modèle. Les
 * changer ne signale aucun paramètre modifié (INV-5). Effectifs entiers ; au moins un développeur
 * pendant l'historique, dont la capacité sert de référence.
 */
export const TEAM_DEVELOPERS_BEFORE_MIN = 1;
export const TEAM_DEVELOPERS_MAX = 30;
export const TEAM_TESTERS_MAX = 15;
/** Sprint de l'unique changement d'équipe, réglé comme l'échéance. */
export const TEAM_CHANGE_SPRINT_MIN = 1;
export const TEAM_CHANGE_SPRINT_MAX = 12;
/**
 * Plus petit sprint du changement accepté par le format v6 : compté depuis l'annonce, il vaut 0 ou
 * moins quand le changement est déjà passé, après une réannonce (AD-17, AD-18). L'écran garde ses
 * bornes de 1 à 12.
 */
export const TEAM_CHANGE_SPRINT_FORMAT_MIN = -MAX_SPRINTS;

/** Sprints finis sans livraison (E07-REQ-35, format v6) : de 0 au plafond des tirages. */
export const SPRINTS_WITHOUT_DELIVERY_MAX = MAX_SPRINTS;

/**
 * Montée en compétence d'un arrivant (E04-REQ-07, INV-4) : part d'un collègue qu'il vaut sur ses
 * premiers sprints, puis 100 %. Une valeur par sprint « tôt » (`TEAM_EARLY_SPRINTS`).
 */
export const TEAM_RAMP: readonly number[] = [0.3, 0.6, 0.9];

/** Accompagnement d'un arrivant (E04-REQ-08, INV-4) : personnes retirées à son rôle, par sprint. */
export const TEAM_MENTORING: readonly number[] = [0.2, 0.2, 0.1];

/** Réserve du rôle qui n'était pas le goulot (E04-REQ-10, INV-4) : sa capacité majorée de 25 %. */
export const TEAM_SLACK = 1.25;

/** Capacité plancher d'un sprint, par rapport à l'historique (E04-REQ-11, INV-4). */
export const TEAM_CAPACITY_FLOOR = 0.05;

/**
 * Incertitude sur la capacité de la nouvelle équipe (E04-REQ-13, INV-4) : facteur tiré entre
 * 1 − u et 1 + u, avec u = ±20 % sur le sprint du changement et les deux suivants, puis ±10 %.
 */
export const TEAM_UNCERTAINTY_EARLY = 0.2;
export const TEAM_UNCERTAINTY_LATE = 0.1;
export const TEAM_EARLY_SPRINTS = 3;
