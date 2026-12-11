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
