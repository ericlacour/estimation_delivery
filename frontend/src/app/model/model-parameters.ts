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
