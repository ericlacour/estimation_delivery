/** Mise en forme française des nombres affichés : virgule décimale, espace insécable avant « % ». */

import type { HazardAddition, HazardContributions } from '../forecast/forecast-calculation';
import {
  FeedbackAverages,
  MAX_SPRINTS,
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

/** « plus de 200 sprints » : un P85 compté dans l'ajout est au plafond (E03-REQ-20). */
const CAPPED_ADDITION = `plus de ${formatSprints(MAX_SPRINTS)}`;

/**
 * « ajoute 1 sprint », « n'ajoute aucun sprint », ou « porte le P85 à plus de 200 sprints ».
 * `elided` : le verbe « ajoute » de la partie précédente vaut pour celle-ci (« le feedback
 * 1 sprint »).
 */
function additionVerb(addition: HazardAddition, plural: boolean, elided: boolean): string {
  if (addition.capped) {
    return `${plural ? 'portent' : 'porte'} le P85 à ${CAPPED_ADDITION}`;
  }
  if (addition.sprints <= 0) {
    return `${plural ? "n'ajoutent" : "n'ajoute"} aucun sprint`;
  }
  const sprints = formatSprints(addition.sprints);
  return elided ? sprints : `${plural ? 'ajoutent' : 'ajoute'} ${sprints}`;
}

/** Ajout dit par « ajoute N sprints » : le suivant peut sous-entendre le verbe. */
function addsSprints(addition: HazardAddition): boolean {
  return !addition.capped && addition.sprints > 0;
}

/** « +1 », « +0 », ou « plus de 200 sprints » : forme courte de l'encadré du PDF. */
function additionShort(addition: HazardAddition): string {
  return addition.capped ? CAPPED_ADDITION : `+${formatNumber(Math.max(0, addition.sprints))}`;
}

/**
 * Ce que le run et le feedback ajoutent au P85, à l'écran et dans le PDF (E03-REQ-14 à 17, 25) :
 * « Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, les deux
 * ensemble 3 sprints : le run et le feedback se renforcent. »
 */
export function hazardContributionsText(contributions: HazardContributions): string {
  const base = formatSprintCount(contributions.baseP85, contributions.baseCappedTrials);
  const parts: string[] = [];
  let previous: HazardAddition | null = null;
  const add = (subject: string, addition: HazardAddition | null, plural: boolean) => {
    if (addition) {
      const elided = previous !== null && addsSprints(previous) && addsSprints(addition);
      parts.push(`${subject} ${additionVerb(addition, plural, elided)}`);
      previous = addition;
    }
  };
  add('le run', contributions.run, false);
  add('le feedback', contributions.feedback, false);
  add('les deux ensemble', contributions.both, true);
  const sentence = parts.join(', ');
  const reinforce = contributions.reinforce ? ' : le run et le feedback se renforcent' : '';
  return (
    `Sans run ni feedback : P85 ${base}. ` +
    `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}${reinforce}.`
  );
}

/**
 * Forme courte, pour l'encadré borné du PDF : « Ajouts au P85 (6 sprints sans run ni
 * feedback) : run +1, feedback +1, les deux +3 ».
 */
export function hazardContributionsShortText(contributions: HazardContributions): string {
  const base = formatSprintCount(contributions.baseP85, contributions.baseCappedTrials);
  const parts: string[] = [];
  if (contributions.run) {
    parts.push(`run ${additionShort(contributions.run)}`);
  }
  if (contributions.feedback) {
    parts.push(`feedback ${additionShort(contributions.feedback)}`);
  }
  if (contributions.both) {
    parts.push(`les deux ${additionShort(contributions.both)}`);
  }
  return `Ajouts au P85 (${base} sans run ni feedback) : ${parts.join(', ')}`;
}

/**
 * Moyennes du feedback par tirage (E03-REQ-18) : « En moyenne par tirage : 2,1 US de feedback,
 * 1,4 dans la cible, +10 points. »
 */
export function feedbackAveragesText(averages: FeedbackAverages): string {
  return (
    `En moyenne par tirage : ${formatNumber(averages.stories)} US de feedback, ` +
    `${formatNumber(averages.storiesInTarget)} dans la cible, ` +
    `+${formatPoints(roundToTenth(averages.points))}.`
  );
}

/** Arrondi au dixième, pour que le pluriel suive le nombre affiché. */
function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}
