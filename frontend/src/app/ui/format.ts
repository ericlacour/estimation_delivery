/** Mise en forme française des nombres affichés : virgule décimale, espace insécable avant « % ». */

import {
  AnnouncementComparison,
  ChangedHazards,
  ComparedForecast,
  HazardAddition,
  HazardContributions,
  ObservedAdoption,
  ObservedFeedback,
  ObservedRun,
  OutOfTargetWork,
  TeamOutlook,
  teamChangeOf,
} from '../forecast/forecast-calculation';
import {
  Bottleneck,
  FRAGILE_VELOCITY_SPRINTS,
  FeedbackAverages,
  MAX_SPRINTS,
  MIN_VELOCITY_SPRINTS,
  RELIABLE_VELOCITY_SPRINTS,
  OBSERVED_DECISIVE_SPRINTS,
  formatChances,
  formatIsoDate,
  formatNumber,
  formatPercent,
  formatSprintCount,
  formatSprintNumber,
  formatSprints,
  pluralize,
  TeamComposition,
} from '../model';

// Règles partagées avec les graphiques, écrites une seule fois dans `model`.
export {
  deadlineChancesLabel,
  formatChances,
  formatIsoDate,
  formatNumber,
  formatPercent,
  formatSprints,
  passedDeadlineText,
  pluralize,
} from '../model';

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

/** « 10 % → 30 % ». */
export function runRange(hazards: {
  readonly runStartPercent: number;
  readonly runEndPercent: number;
}): string {
  return `${formatRunPercent(hazards.runStartPercent)} → ${formatRunPercent(hazards.runEndPercent)}`;
}

/** Pastille du run, courte pour tenir sous le graphique : « Run 10 % → 30 % ». */
export function runTag(hazards: {
  readonly runStartPercent: number;
  readonly runEndPercent: number;
}): string {
  return `Run ${runRange(hazards)}`;
}

/** Run recalé sur l'avancement de la cible (E07-REQ-27) : « recalé à 28 % d'avancement ». */
export function runProgressTag(progress: number): string {
  return `recalé à ${formatPercent(progress)} d'avancement`;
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
 * « ajoute 1 sprint », « n'ajoute aucun sprint », « retire 1 sprint » ou « porte le P85 à plus de
 * 200 sprints ». `elided` : le verbe « ajoute » de la partie précédente vaut pour celle-ci (« le
 * feedback 1 sprint »). `mayRemove` : un ajout négatif se dit « retire » (le changement d'équipe,
 * ou un ensemble qui le compte) ; sinon « n'ajoute aucun sprint » (story 3.2).
 */
function additionVerb(
  addition: HazardAddition,
  plural: boolean,
  elided: boolean,
  mayRemove: boolean,
): string {
  if (addition.capped) {
    return `${plural ? 'portent' : 'porte'} le P85 à ${CAPPED_ADDITION}`;
  }
  if (addition.sprints < 0 && mayRemove) {
    return `${plural ? 'retirent' : 'retire'} ${formatSprints(-addition.sprints)}`;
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

/** « +1 », « +0 », « −1 », ou « plus de 200 sprints » : forme courte de l'encadré du PDF. */
function additionShort(addition: HazardAddition, mayRemove: boolean): string {
  if (addition.capped) {
    return CAPPED_ADDITION;
  }
  if (addition.sprints < 0 && mayRemove) {
    return `\u2212${formatNumber(-addition.sprints)}`;
  }
  return `+${formatNumber(Math.max(0, addition.sprints))}`;
}

/** Nombre de facteurs réglés : run, feedback, changement d'équipe. */
function factorCount(contributions: HazardContributions): number {
  return [contributions.run, contributions.feedback, contributions.team].filter(
    (addition) => addition !== null,
  ).length;
}

/** « a, b ni c », « a ni b », « a ». */
function listWithNi(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ni ${items.at(-1)}`;
}

/**
 * Ce qui est retiré pour la base : « run ni feedback » sans changement d'équipe (story 3.2,
 * inchangé) ; sinon les facteurs réglés, l'équipe en dernier (`team` : son nom).
 */
function baseFactors(contributions: HazardContributions, team: string): string {
  if (contributions.team === null) {
    return 'run ni feedback';
  }
  const names: string[] = [];
  if (contributions.run) {
    names.push('run');
  }
  if (contributions.feedback) {
    names.push('feedback');
  }
  return names.length === 0 ? "changement d'équipe" : listWithNi([...names, team]);
}

/**
 * Ce que le run, le feedback et le changement d'équipe ajoutent au P85, à l'écran et dans le PDF
 * (E03-REQ-14 à 17, 25, E04-REQ-19, 26) : « Sans run ni feedback : P85 6 sprints. Le run ajoute
 * 1 sprint, le feedback 1 sprint, les deux ensemble 3 sprints : ils se renforcent. » ; « Sans
 * run, feedback ni changement d'équipe : P85 7 sprints. Le run ajoute 1 sprint, le feedback
 * 1 sprint, le changement d'équipe retire 1 sprint, les trois ensemble ajoutent 1 sprint. »
 * Pendant l'affinage (`refining`), le P85 de base, décalé des sprints passés, se dit au numéro
 * de sprint de l'annonce, comme les cartes (AD-20) : « Sans run ni feedback : P85 au sprint 8. »
 */
export function hazardContributionsText(
  contributions: HazardContributions,
  refining = false,
): string {
  const base = refining
    ? `au ${sprintNumberText(contributions)}`
    : formatSprintCount(contributions.baseP85, contributions.baseCappedTrials);
  const withTeam = contributions.team !== null;
  const parts: string[] = [];
  let previous: HazardAddition | null = null;
  const add = (
    subject: string,
    addition: HazardAddition | null,
    plural: boolean,
    mayRemove: boolean,
  ) => {
    if (addition) {
      const elided = previous !== null && addsSprints(previous) && addsSprints(addition);
      parts.push(`${subject} ${additionVerb(addition, plural, elided, mayRemove)}`);
      previous = addition;
    }
  };
  add('le run', contributions.run, false, false);
  add('le feedback', contributions.feedback, false, false);
  add("le changement d'équipe", contributions.team, false, true);
  const together = factorCount(contributions) >= 3 ? 'les trois ensemble' : 'les deux ensemble';
  add(together, contributions.both, true, withTeam);
  const sentence = parts.join(', ');
  const reinforce = contributions.reinforce ? ' : ils se renforcent' : '';
  return (
    `Sans ${baseFactors(contributions, "changement d'équipe")} : P85 ${base}. ` +
    `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}${reinforce}.`
  );
}

/**
 * Forme courte, pour l'encadré borné du PDF : « Ajouts au P85 (6 sprints sans run ni
 * feedback) : run +1, feedback +1, les deux +3 » ; « Ajouts au P85 (7 sprints sans run,
 * feedback ni équipe) : run +1, feedback +1, équipe −1, les trois +1 ».
 */
export function hazardContributionsShortText(
  contributions: HazardContributions,
  refining = false,
): string {
  const base = refining
    ? sprintNumberText(contributions)
    : formatSprintCount(contributions.baseP85, contributions.baseCappedTrials);
  const withTeam = contributions.team !== null;
  const parts: string[] = [];
  if (contributions.run) {
    parts.push(`run ${additionShort(contributions.run, false)}`);
  }
  if (contributions.feedback) {
    parts.push(`feedback ${additionShort(contributions.feedback, false)}`);
  }
  if (contributions.team) {
    parts.push(`équipe ${additionShort(contributions.team, true)}`);
  }
  if (contributions.both) {
    const together = factorCount(contributions) >= 3 ? 'les trois' : 'les deux';
    parts.push(`${together} ${additionShort(contributions.both, withTeam)}`);
  }
  return `Ajouts au P85 (${base} sans ${baseFactors(contributions, 'équipe')}) : ${parts.join(', ')}`;
}

/** P85 de base au numéro de sprint : « sprint 8 », ou « sprint plus de 200 » au plafond. */
function sprintNumberText(contributions: HazardContributions): string {
  return `sprint ${formatSprintNumber(contributions.baseP85, contributions.baseCappedTrials)}`;
}

/** « 102 % » : capacité par rapport à l'historique, en pourcentage entier (comme l'ébauche). */
export function formatCapacity(capacity: number): string {
  return `${Math.round(capacity * 100)}${NBSP}%`;
}

/** Rôle qui limite, dans une phrase : « les développeurs », « les testeurs ». */
const LIMITING_ROLES: Readonly<Record<TeamOutlook['bottleneck'], string>> = {
  developers: 'les développeurs',
  testers: 'les testeurs',
};

/** Goulot de l'historique, tel que saisi, dans une phrase. */
const HISTORY_BOTTLENECKS: Readonly<Record<Bottleneck, string>> = {
  balanced: 'aucun, équipe équilibrée',
  testers: 'les testeurs',
  developers: 'les développeurs',
};

/** Capacités dites une à une : le sprint du changement, les suivants de la rampe, puis la suite. */
function capacityParts(outlook: TeamOutlook): string[] {
  const { changeSprint, capacities } = outlook;
  const before =
    changeSprint > 2
      ? ` (sprints 1 à ${changeSprint - 1})`
      : changeSprint === 2
        ? ' (sprint 1)'
        : '';
  const parts = [`avant le changement${before} : ${formatCapacity(1)}`];
  capacities.slice(0, -1).forEach((capacity, index) => {
    parts.push(`sprint ${changeSprint + index} : ${formatCapacity(capacity)}`);
  });
  const steadyFrom = changeSprint + capacities.length - 1;
  parts.push(`à partir du sprint ${steadyFrom} : ${formatCapacity(capacities.at(-1) ?? 1)}`);
  return parts;
}

/**
 * Capacité sprint par sprint et goulot à venir, sous le bloc de l'équipe et dans le PDF
 * (E04-REQ-17, 18) : « Capacité par rapport à l'historique, avant le changement : 100 % ·
 * sprint 1 : 102 % · … · à partir du sprint 4 : 125 %. À terme, le goulot sera les
 * développeurs. » ; équipe inchangée : la vélocité historique s'applique.
 */
export function teamCapacityText(outlook: TeamOutlook | null): string {
  if (outlook === null) {
    return "Équipe inchangée : la vélocité historique s'applique telle quelle.";
  }
  return (
    `Capacité par rapport à l'historique, ${capacityParts(outlook).join(' · ')}. ` +
    `À terme, le goulot sera ${LIMITING_ROLES[outlook.bottleneck]}.`
  );
}

/**
 * Forme courte, pour l'encadré borné du PDF : « Capacité dès le sprint 2 : 102 %, 110 %, 120 %,
 * puis 125 % ; goulot à terme : les développeurs ».
 */
export function teamCapacityShortText(outlook: TeamOutlook): string {
  const ramp = outlook.capacities.slice(0, -1).map(formatCapacity).join(', ');
  return (
    `Capacité dès le sprint ${outlook.changeSprint} : ${ramp}, ` +
    `puis ${formatCapacity(outlook.capacities.at(-1) ?? 1)} ; ` +
    `goulot à terme : ${LIMITING_ROLES[outlook.bottleneck]}`
  );
}

/**
 * Capacité pendant l'affinage, en sprints de l'annonce. Un changement passé avant une réannonce n'a
 * plus de numéro de sprint (AD-18) : seule reste la capacité à terme.
 */
export function refinedTeamCapacityText(outlook: TeamOutlook): {
  readonly text: string;
  readonly short: string;
} {
  if (outlook.changeSprint >= 1) {
    return { text: teamCapacityText(outlook), short: teamCapacityShortText(outlook) };
  }
  const text =
    `Capacité de la nouvelle équipe à terme : ${formatCapacity(outlook.capacities.at(-1) ?? 1)} ; ` +
    `goulot à terme : ${LIMITING_ROLES[outlook.bottleneck]}`;
  return { text, short: text };
}

/** « 4 développeurs et 1 testeur ». */
function teamMembers(developers: number, testers: number): string {
  return `${pluralize(developers, 'développeur')} et ${pluralize(testers, 'testeur')}`;
}

/**
 * Hypothèse de l'équipe, en entier : bulle de la pastille et PDF (E04-REQ-21). Inchangée : la
 * composition seule (le goulot et le sprint sont alors sans effet, E04-REQ-05) ; changée : « Équipe :
 * 4 développeurs et 1 testeur, puis 5 développeurs et 1 testeur dès le sprint 2 ; goulot de
 * l'historique : les développeurs ».
 */
export function teamHypothesis(team: TeamComposition): string {
  const before = teamMembers(team.developersBefore, team.testersBefore);
  if (teamChangeOf(team) === null) {
    return `Équipe inchangée : ${before}`;
  }
  return (
    `Équipe : ${before}, puis ${teamMembers(team.developersAfter, team.testersAfter)} ` +
    `dès le sprint ${team.changeSprint} ; goulot de l'historique : ${HISTORY_BOTTLENECKS[team.bottleneck]}`
  );
}

/** Pastille de l'équipe, courte : « Équipe 4 + 1 → 5 + 1 dès le sprint 2 », « Équipe 4 + 1 inchangée ». */
export function teamTag(team: TeamComposition): string {
  const before = `${team.developersBefore} + ${team.testersBefore}`;
  if (teamChangeOf(team) === null) {
    return `Équipe ${before} inchangée`;
  }
  return `Équipe ${before} → ${team.developersAfter} + ${team.testersAfter} dès le sprint ${team.changeSprint}`;
}

/**
 * Rappel de l'équipe pendant l'affinage (E07-REQ-28), en sprints de l'annonce : « Équipe 4 + 1 →
 * 5 + 1 dès le sprint 5 de l'annonce (dans 2 sprints) » ; passé : « … au sprint 2 de l'annonce
 * (déjà passé depuis 2 sprints) », jamais un numéro de sprint négatif ou nul (« … déjà passé
 * depuis 4 sprints »). Sans changement, comme `teamTag`.
 */
export function refinedTeamTag(team: TeamComposition, pastSprints: number): string {
  if (teamChangeOf(team) === null) {
    return teamTag(team);
  }
  const change = `Équipe ${team.developersBefore} + ${team.testersBefore} → ${team.developersAfter} + ${team.testersAfter}`;
  const { changeSprint } = team;
  const remaining = changeSprint - pastSprints;
  if (remaining > 0) {
    return `${change} dès le sprint ${changeSprint} de l'annonce (dans ${formatSprints(remaining)})`;
  }
  const since = formatSprints(pastSprints - changeSprint + 1);
  return changeSprint >= 1
    ? `${change} au sprint ${changeSprint} de l'annonce (déjà passé depuis ${since})`
    : `${change}, changement déjà passé depuis ${since}`;
}

/** Hypothèse de l'équipe dans le PDF, pendant l'affinage : le rappel de l'écran et le goulot. */
export function refinedTeamHypothesis(team: TeamComposition, pastSprints: number): string {
  return teamChangeOf(team) === null
    ? teamHypothesis(team)
    : `${refinedTeamTag(team, pastSprints)} ; goulot de l'historique : ${HISTORY_BOTTLENECKS[team.bottleneck]}`;
}

/**
 * Limite d'AD-19, sous le rappel de l'équipe et dans l'aide, quand le changement d'équipe est déjà
 * passé (E07-REQ-28, INV-6).
 */
export const TEAM_CHANGE_PASSED_NOTE =
  'Quand le changement est déjà passé, les sprints ajoutés depuis sont comptés tels quels, sans correction : la prévision surestime un peu la vélocité de la nouvelle équipe.';

/** La même limite, quand l'encadré des hypothèses du PDF est plein. */
export const TEAM_CHANGE_PASSED_SHORT_NOTE =
  'Changement déjà passé : vélocité de la nouvelle équipe un peu surestimée';

/**
 * Sous le rappel du run et du feedback, pendant l'affinage : la vélocité saisie est la capacité
 * totale de l'équipe, dont le moteur retire le run (décision du PO du 2026-12-15).
 */
export const VELOCITY_CAPACITY_NOTE = 'Vélocité : capacité totale du sprint, run compris.';

/** Fiabilité d'un historique trop court pour une prévision sûre : textes de l'écran et du PDF. */
export interface HistoryReliability {
  /** Sous `FRAGILE_VELOCITY_SPRINTS` : très fragile ; sinon encore fragile. */
  readonly veryFragile: boolean;
  /** « Historique de 6 sprints : prévision encore fragile. Il en faut au moins 10 pour qu'elle soit fiable. » */
  readonly text: string;
  /** « encore fragile, moins de 10 sprints », pour une pastille ou une ligne du PDF. */
  readonly short: string;
}

/**
 * Historique valide de `count` sprints : sa fiabilité, `null` à partir de
 * `RELIABLE_VELOCITY_SPRINTS` ou sous `MIN_VELOCITY_SPRINTS` (pas de prévision, autre message).
 */
export function historyReliability(count: number): HistoryReliability | null {
  if (count < MIN_VELOCITY_SPRINTS || count >= RELIABLE_VELOCITY_SPRINTS) {
    return null;
  }
  const veryFragile = count < FRAGILE_VELOCITY_SPRINTS;
  const level = veryFragile ? 'très fragile' : 'encore fragile';
  return {
    veryFragile,
    text: `Historique de ${formatSprints(count)} : prévision ${level}. Il en faut au moins ${RELIABLE_VELOCITY_SPRINTS} pour qu'elle soit fiable.`,
    short: `${level}, moins de ${RELIABLE_VELOCITY_SPRINTS} sprints`,
  };
}

/**
 * Historique plus court que celui de l'annonce (E07-REQ-25) : sous le champ, à la place de la
 * prévision et sous « PDF ».
 */
export function shortHistoryText(missingSprints: number): string {
  return `L'historique a ${formatSprints(missingSprints)} de moins que celui de l'annonce : remettez-les pour compter les sprints passés.`;
}

/** Un sprint d'avant l'annonce a été retiré ou ajouté : sous le champ d'historique (INV-11). */
export const ANNOUNCED_SPRINTS_MOVED_TEXT =
  "Les sprints d'avant l'annonce ont bougé : les sprints passés peuvent être mal comptés. Gardez-les au début de l'historique et ajoutez les nouveaux à la fin, ou réannoncez.";

/**
 * Compteur du bloc « Sprints depuis l'annonce » (E07-REQ-26) : « 3 sprints depuis l'annonce, dont
 * 0 sans livraison ».
 */
export function sinceAnnouncementText(pastSprints: number, withoutDelivery: number): string {
  return `${formatSprints(pastSprints)} depuis l'annonce, dont ${formatNumber(withoutDelivery)} sans livraison`;
}

/**
 * Un observé à côté de son hypothèse (E09-REQ-07, 10, 11) : les deux chiffres, leur détail, la
 * question à se poser et, sous trois sprints, l'avertissement.
 */
export interface ObservedText {
  readonly observed: string;
  readonly observedDetail: string;
  readonly estimated: string;
  readonly estimatedDetail: string;
  readonly question: string;
  readonly notDecisive: string | null;
  /** Rien d'observé à chiffrer (aucune US de feedback cochée) : pas de comparaison, la question seule. */
  readonly noFigures?: boolean;
}

/** « Observé sur 1 sprint : pas encore décisif… » sous trois sprints (E09-REQ-11) ; `null` sinon. */
function notDecisiveText(sprintCount: number): string | null {
  return sprintCount < OBSERVED_DECISIVE_SPRINTS
    ? `Observé sur ${formatSprints(sprintCount)} : pas encore décisif, il en faut 2 à 3 pour juger.`
    : null;
}

/** Run observé à côté du run estimé. L'écart est celui des pourcentages affichés. */
export function observedRunText(run: ObservedRun): ObservedText {
  const gap = Math.abs(Math.round(run.share * 100) - Math.round(run.estimatedShare * 100));
  const gapText = `${pluralize(gap, 'point')} de pourcentage`;
  return {
    observed: formatPercent(run.share),
    observedDetail: `${formatPoints(roundToTenth(run.runPoints))} de run sur ${formatNumber(run.velocity)}, en ${formatSprints(run.sprintCount)}`,
    estimated: formatPercent(run.estimatedShare),
    estimatedDetail: `à ${formatPercent(run.progress)} d'avancement`,
    question: {
      raise: `Le run observé dépasse l'estimation de ${gapText} : faut-il augmenter la part de run ?`,
      lower: `Le run observé est sous l'estimation de ${gapText} : faut-il réduire la part de run ?`,
      same: "Le run observé est proche de l'estimation : rien à ajuster.",
    }[run.advice],
    notDecisive: notDecisiveText(run.sprintCount),
  };
}

/**
 * Feedback observé à côté de l'hypothèse (E09-REQ-09) : « 1,7 US », « 10,7 points par sprint review,
 * en 3 sprints », face à « 1 US », « environ 7 points par sprint review ». L'écart est celui des
 * nombres affichés. Sans US marquée, l'écran rappelle la case plutôt que de proposer un réglage.
 */
export function observedFeedbackText(feedback: ObservedFeedback): ObservedText {
  const stories = roundToTenth(feedback.storiesPerReview);
  const gap = formatFeedback(roundToTenth(Math.abs(stories - feedback.estimatedStories)));
  const ignored = ignoredFeedbackText(feedback.ignoredCount);
  if (feedback.storyCount === 0) {
    // Aucune US cochée : le plus souvent un oubli de la case, pas un feedback nul (choix du PO du
    // 2026-12-18). Pas de « 0 US » face à l'estimé.
    return {
      observed: '',
      observedDetail: '',
      estimated: '',
      estimatedDetail: '',
      question:
        ignored ??
        "Aucune US cochée « vient du feedback » : cochez dans le backlog celles nées d'une sprint review.",
      notDecisive: null,
      noFigures: true,
    };
  }
  return {
    observed: formatFeedback(stories),
    observedDetail: `${formatPoints(roundToTenth(feedback.pointsPerReview))} par sprint review, en ${formatSprints(feedback.reviewCount)}`,
    estimated: formatFeedback(feedback.estimatedStories),
    estimatedDetail:
      feedback.estimatedStories === 0
        ? 'par sprint review'
        : `environ ${formatPoints(Math.round(feedback.estimatedPoints))} par sprint review`,
    question:
      {
        raise: `Le feedback observé dépasse l'estimation de ${gap} par sprint review : faut-il augmenter le feedback ?`,
        lower: `Le feedback observé est sous l'estimation de ${gap} par sprint review : faut-il réduire le feedback ?`,
        same: "Le feedback observé est proche de l'estimation : rien à ajuster.",
      }[feedback.advice] + (ignored === null ? '' : ` ${ignored}`),
    notDecisive: notDecisiveText(feedback.reviewCount),
  };
}

/** US cochées « vient du feedback » mais invalides : dites, jamais comptées (INV-11). */
function ignoredFeedbackText(count: number): string | null {
  if (count === 0) {
    return null;
  }
  return count === 1
    ? "1 US cochée « vient du feedback » est ignorée tant qu'elle n'est pas corrigée dans le backlog."
    : `${count} US cochées « vient du feedback » sont ignorées tant qu'elles ne sont pas corrigées dans le backlog.`;
}

/** Nom et borne du curseur d'un réglage ramené à sa borne (E09-REQ-14, 15). */
function clampedHazardText({ field, limit }: ObservedAdoption['clamped'][number]): string {
  const name = {
    runStartPercent: 'Run au départ ramené',
    runEndPercent: 'Run en fin de projet ramené',
    feedbackPerReview: 'Feedback ramené',
  }[field];
  const value =
    field === 'feedbackPerReview' ? `${formatFeedback(limit)} par sprint` : formatRunPercent(limit);
  return `${name} à ${value}, le ${limit === 0 ? 'minimum' : 'maximum'} du curseur.`;
}

/**
 * Ce que « Reprendre les valeurs observées » change (E09-REQ-12 à 15), dit avant le clic comme
 * après : « run 20 % → 40 % au lieu de 10 % → 30 % ; feedback 1,5 US au lieu de 1 US », puis les
 * valeurs ramenées à une borne et le feedback gardé faute d'US cochée.
 */
export function observedAdoptionText(adoption: ObservedAdoption): {
  readonly changes: string | null;
  readonly notes: string;
} {
  const { hazards, before } = adoption;
  const parts: string[] = [];
  if (runRange(hazards) !== runRange(before)) {
    parts.push(`run ${runRange(hazards)} au lieu de ${runRange(before)}`);
  }
  if (hazards.feedbackPerReview !== before.feedbackPerReview) {
    parts.push(
      `feedback ${formatFeedback(hazards.feedbackPerReview)} au lieu de ${formatFeedback(before.feedbackPerReview)}`,
    );
  }
  return {
    changes: parts.length === 0 ? null : parts.join(' ; '),
    notes: [
      ...adoption.clamped.map(clampedHazardText),
      ...(adoption.feedbackKept
        ? ['Feedback gardé : aucune US valide cochée « vient du feedback ».']
        : []),
    ].join(' '),
  };
}

/** Run observé dans les hypothèses du PDF (E09-REQ-19) : « observé : 25 % sur 3 sprints ». */
export function observedRunHypothesis(run: ObservedRun): string {
  return `observé : ${formatPercent(run.share)} sur ${formatSprints(run.sprintCount)}`;
}

/** Feedback observé dans les hypothèses du PDF : « observé : 1,7 US et 10,7 points par sprint review sur 3 sprints ». */
export function observedFeedbackHypothesis(feedback: ObservedFeedback): string {
  if (feedback.storyCount === 0) {
    return 'observé : aucune US valide cochée';
  }
  const stories = formatFeedback(roundToTenth(feedback.storiesPerReview));
  const points = formatPoints(roundToTenth(feedback.pointsPerReview));
  return `observé : ${stories} et ${points} par sprint review sur ${formatSprints(feedback.reviewCount)}`;
}

/** « Hors cible : 8 points sur 3 sprints », à part du run et du feedback observés (E09-REQ-23). */
export function outOfTargetWorkText({ points, sprintCount }: OutOfTargetWork): string {
  return `Hors cible : ${formatPoints(roundToTenth(points))} sur ${formatSprints(sprintCount)}`;
}

/**
 * Écart en tête du bandeau (E07-REQ-06, 29) : la phrase, son détail et sa tonalité. Un P85 à « plus
 * de 200 » ne donne pas d'écart en sprints (INV-1). `dated` : la phrase du PDF, lue seule, donne la
 * date de l'annonce (E07-REQ-19).
 */
export function announcementGapText(
  comparison: AnnouncementComparison,
  dated = false,
): {
  readonly headline: string;
  readonly detail: string;
  readonly late: boolean;
} {
  const { initial, current, gap, delivered, pastSprints } = comparison;
  const date = dated
    ? ` ${comparison.exported ? 'du' : 'gardée le'} ${formatIsoDate(comparison.announcedOn)}`
    : '';
  if (delivered) {
    return {
      // Sans numéro : le sprint de la livraison n'est pas enregistré, et des sprints peuvent finir
      // après elle. Le PDF dit les sprints passés sur sa ligne de détail.
      headline: 'Cible livrée',
      detail: [
        ...(initial
          ? [`annoncée au ${comparedP85(initial)} au P85, ${comparedP50(initial)} au P50`]
          : []),
        ...(dated ? [] : [pluralize(pastSprints, 'sprint passé', 'sprints passés')]),
      ].join(' · '),
      late: false,
    };
  }
  if (!initial || !current || !gap) {
    return {
      headline: `Annonce${date} sans prévision`,
      detail: dated
        ? "une saisie manquait le jour de l'annonce"
        : "une saisie manquait le jour de l'annonce : réannoncez pour pouvoir comparer",
      late: false,
    };
  }
  const instead = `${comparedP85(current)} au P85 au lieu du ${comparedP85(initial)}`;
  const sprints = gap.sprints === null ? '' : `${formatSprints(gap.sprints)} `;
  switch (gap.kind) {
    case 'held':
      return {
        headline: `Annonce${date} tenue`,
        detail: `${comparedP85(current)} au P85, comme annoncé`,
        late: false,
      };
    case 'late':
      return {
        headline: `${sprints ? `${sprints}de retard` : 'Retard'} sur l'annonce${date}`,
        detail: instead,
        late: true,
      };
    case 'early':
      return {
        headline: `${sprints ? `${sprints}d'avance` : 'Avance'} sur l'annonce${date}`,
        detail: instead,
        late: false,
      };
    case 'unknown':
      return {
        headline: `Écart impossible à chiffrer${dated ? ` avec l'annonce${date}` : ''}`,
        detail: `${comparedP85(current)} au P85, comme dans l'annonce`,
        late: true,
      };
  }
}

/** « sprint 8 », ou « sprint plus de 200 » au plafond. */
export function comparedP85(figures: ComparedForecast): string {
  return `sprint ${formatSprintNumber(figures.p85, figures.cappedTrials)}`;
}

export function comparedP50(figures: ComparedForecast): string {
  return `sprint ${formatSprintNumber(figures.p50, figures.cappedTrials)}`;
}

/** Chances de tenir l'échéance de l'annonce, accordées au P85 de la même ligne (E08-REQ-14). */
export function comparedChances(figures: ComparedForecast, deadline: number): string {
  return formatChances(figures.chancesWithinDeadline, figures.p85 > deadline);
}

/** « du 14/11/2026 », ou « non exportée · gardée le 05/12/2026 » (E07-REQ-20). */
export function announcementDateText(comparison: AnnouncementComparison): string {
  const date = formatIsoDate(comparison.announcedOn);
  return comparison.exported ? `du ${date}` : `non exportée · gardée le ${date}`;
}

/** « Cible : 120 → 128 points, +1 US depuis l'annonce » (E07-REQ-30) ; `null` sans écart. */
export function targetGapText({ targetGap }: AnnouncementComparison): string | null {
  if (targetGap === null) {
    return null;
  }
  const { fromPoints, toPoints, stories } = targetGap;
  const from = formatNumber(fromPoints);
  const points =
    from === formatNumber(toPoints)
      ? formatPoints(toPoints)
      : `${from} → ${formatPoints(toPoints)}`;
  const sign = stories > 0 ? '+' : '\u2212';
  const added = stories === 0 ? '' : `, ${sign}${Math.abs(stories)} US`;
  return `Cible : ${points}${added} depuis l'annonce`;
}

/** « 8 points faits hors cible », puis sa suite (E07-REQ-37) ; `null` sans travail hors cible. */
export function outOfTargetText({
  outOfTargetPoints,
}: AnnouncementComparison): { readonly points: string; readonly note: string } | null {
  if (outOfTargetPoints <= 0) {
    return null;
  }
  return {
    points: pluralize(outOfTargetPoints, 'point fait hors cible', 'points faits hors cible'),
    note: "depuis l'annonce · comptés dans la vélocité, pas dans la cible",
  };
}

/** « modifié depuis l'annonce (était 10 % → 30 %) » : run ou feedback réglé autrement (INV-5). */
export function changedSinceAnnouncement(before: string): string {
  return `modifié depuis l'annonce (était ${before})`;
}

/**
 * Pastille des paramètres quand le run ou le feedback diffère de l'annonce (INV-5) : « Paramètres
 * modifiés : run et feedback » ; `null` sinon.
 */
export function changedHazardsLabel({ run, feedback }: ChangedHazards): string | null {
  const names = [run && 'run', feedback !== null && 'feedback'].filter(Boolean);
  return names.length === 0 ? null : `Paramètres modifiés : ${names.join(' et ')}`;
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
