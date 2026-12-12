import { MAX_SPRINTS } from './model-parameters';

/**
 * Règles d'affichage partagées par les écrans (`ui`) et les graphiques (`charts`), écrites une
 * seule fois : virgule décimale, espace insécable avant « % », plafond de sprints (INV-1).
 */

const NBSP = '\u00a0';

/** Nombre avec au plus `maxDecimals` décimales, virgule décimale. */
export function formatNumber(value: number, maxDecimals = 1): string {
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(value * factor) / factor;
  return String(rounded).replace('.', ',');
}

/**
 * Part de 0 à 1, en pourcentage entier : « 83 % ». Seuls 0 et 1 exacts donnent « 0 % » et
 * « 100 % » ; une part presque certaine ou presque nulle s'affiche « > 99 % » ou « < 1 % ».
 */
export function formatPercent(share: number): string {
  if (share > 0.99 && share < 1) {
    return `>${NBSP}99${NBSP}%`;
  }
  if (share > 0 && share < 0.01) {
    return `<${NBSP}1${NBSP}%`;
  }
  return `${Math.round(share * 100)}${NBSP}%`;
}

/**
 * Chances de 0 à 1, en pourcentage entier arrondi à l'entier inférieur : « 84 % » pour 84,96 %
 * (E08-REQ-13). L'arrondi au milliardième efface d'abord l'erreur binaire (0,29 × 100 = 28,999…).
 * Mêmes cas limites que `formatPercent` : « < 1 % » et « > 99 % ».
 *
 * `p85BeyondDeadline` : le P85 de la même méthode dépasse l'échéance. Les chances s'affichent
 * alors au plus « 84 % » (E08-REQ-14) : Monte Carlo lit son P85 au rang ⌊0,85 × N⌋ au sens strict,
 * si bien que 8 500 tirages sur 10 000 dans l'échéance donnent 0,85 tout rond et un P85 à
 * l'échéance + 1.
 */
export function formatChances(share: number, p85BeyondDeadline = false): string {
  const percent = Math.floor(Math.round(share * 1e9) / 1e7);
  if (p85BeyondDeadline && percent >= 85) {
    return `84${NBSP}%`;
  }
  if (share > 0.99 && share < 1) {
    return `>${NBSP}99${NBSP}%`;
  }
  if (share > 0 && share < 0.01) {
    return `<${NBSP}1${NBSP}%`;
  }
  return `${percent}${NBSP}%`;
}

/**
 * Petite part de 0 à 1, au dixième de pourcent : « 0,4 % ». Une part non nulle qui s'arrondirait
 * à zéro s'affiche « < 0,1 % ».
 */
export function formatFinePercent(share: number): string {
  if (share > 0 && share < 0.0005) {
    return `<${NBSP}0,1${NBSP}%`;
  }
  return `${formatNumber(share * 100)}${NBSP}%`;
}

/** « 1 sprint », « 2 sprints » : pluriel à partir de 2, comme en français. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count >= 2 ? plural : singular}`;
}

/** « 1 sprint », « 6 sprints ». */
export function formatSprints(sprints: number): string {
  return pluralize(sprints, 'sprint');
}

/**
 * Un nombre de sprints au plafond, quand des tirages se sont arrêtés sans livrer, ne dit pas une
 * livraison mais « plus de 200 sprints » (INV-1).
 */
export function isBeyondCap(sprints: number, cappedTrials: number): boolean {
  return cappedTrials > 0 && sprints >= MAX_SPRINTS;
}

/** « 6 sprints », ou « plus de 200 sprints » au plafond. */
export function formatSprintCount(sprints: number, cappedTrials: number): string {
  return isBeyondCap(sprints, cappedTrials)
    ? `plus de ${formatSprints(MAX_SPRINTS)}`
    : formatSprints(sprints);
}

/** « 6 », ou « plus de 200 » au plafond : le nombre seul, l'unité étant écrite à côté. */
export function formatSprintNumber(sprints: number, cappedTrials: number): string {
  return isBeyondCap(sprints, cappedTrials) ? `plus de ${MAX_SPRINTS}` : String(sprints);
}
