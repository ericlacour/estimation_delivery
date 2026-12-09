/** Mise en forme française des nombres affichés : virgule décimale, espace insécable avant « % ». */

import { pluralize } from '../model';

// Règles partagées avec les graphiques, écrites une seule fois dans `model`.
export { formatNumber, formatPercent, formatSprints, pluralize } from '../model';

const NBSP = '\u00a0';

/** « 1,5 point », « 128 points ». */
export function formatPoints(points: number): string {
  return pluralize(points, 'point');
}

/** Nombre en toutes lettres jusqu'à cinq, en chiffres au-delà. */
export function spellOut(count: number): string {
  return ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq'][count] ?? String(count);
}

/** Entier avec espace insécable pour les milliers : « 10 000 ». */
export function formatInteger(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}
