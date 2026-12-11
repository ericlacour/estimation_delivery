/** Mise en forme française des nombres affichés : virgule décimale, espace insécable avant « % ». */

import {
  formatNumber,
  formatSprintCount,
  formatSprintNumber,
  formatSprints,
  pluralize,
} from '../model';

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

/** Parties d'un calcul partiel, comme à l'écran et dans le PDF : « 2 US », « 1 sprint ». */
export function ignoredInputsParts(ignored: {
  readonly userStories: number;
  readonly sprints: number;
}): string[] {
  const parts: string[] = [];
  if (ignored.userStories > 0) {
    parts.push(`${ignored.userStories} US`);
  }
  if (ignored.sprints > 0) {
    parts.push(formatSprints(ignored.sprints));
  }
  return parts;
}

/** Chiffres d'une carte de méthode : P85 seul, son unité, P50 ; « plus de 200 » au plafond (INV-1). */
export function methodFigures(figures: {
  readonly p50: number;
  readonly p85: number;
  readonly p50Capped: number;
  readonly p85Capped: number;
}): { p85: string; p85Unit: string; p50: string } {
  return {
    p85: formatSprintNumber(figures.p85, figures.p85Capped),
    p85Unit: figures.p85 >= 2 ? 'sprints' : 'sprint',
    p50: formatSprintCount(figures.p50, figures.p50Capped),
  };
}

/** « 10 % » : pourcentage entier tel que réglé sur un curseur du run. */
export function formatRunPercent(percent: number): string {
  return `${percent}${NBSP}%`;
}

/** « 1,5 US » : US de feedback par sprint review, telles que réglées sur le curseur. */
export function formatFeedback(perReview: number): string {
  return `${formatNumber(perReview)} US`;
}

/** Hypothèse du run, en entier : bulle de la pastille et PDF, aussi à zéro (E03-REQ-21, 24). */
export function runHypothesis(hazards: {
  readonly runStartPercent: number;
  readonly runEndPercent: number;
}): string {
  return `Run : ${formatRunPercent(hazards.runStartPercent)} au départ, ${formatRunPercent(hazards.runEndPercent)} en fin de projet`;
}

/** Pastille du run, courte pour tenir sous le graphique : « Run 10 % → 30 % ». */
export function runTag(hazards: {
  readonly runStartPercent: number;
  readonly runEndPercent: number;
}): string {
  return `Run ${formatRunPercent(hazards.runStartPercent)} → ${formatRunPercent(hazards.runEndPercent)}`;
}

/** Pastille du feedback, courte : « Feedback 1,5 US par sprint ». */
export function feedbackTag(feedbackPerReview: number): string {
  return `Feedback ${formatFeedback(feedbackPerReview)} par sprint`;
}

/** Hypothèse du feedback, en entier : bulle de la pastille et PDF, aussi à zéro (E03-REQ-21, 24). */
export function feedbackHypothesis(feedbackPerReview: number): string {
  return `Feedback : ${formatFeedback(feedbackPerReview)} par sprint review`;
}
