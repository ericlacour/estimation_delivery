/** Mise en forme française des nombres affichés : virgule décimale, espace insécable avant « % ». */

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

/** « 1 sprint », « 2 sprints » : pluriel à partir de 2, comme en français. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count >= 2 ? plural : singular}`;
}

/** « 1,5 point », « 128 points ». */
export function formatPoints(points: number): string {
  return pluralize(points, 'point');
}

/** « 1 sprint », « 6 sprints ». */
export function formatSprints(sprints: number): string {
  return pluralize(sprints, 'sprint');
}

/** Nombre en toutes lettres jusqu'à cinq, en chiffres au-delà. */
export function spellOut(count: number): string {
  return ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq'][count] ?? String(count);
}

/** Entier avec espace insécable pour les milliers : « 10 000 ». */
export function formatInteger(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}
