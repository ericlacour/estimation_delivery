/**
 * Rapport du PDF pour la direction de programme (story 5.3), en fonction pure : `ui` formate tout
 * (libellés, pourcentages, « plus de 200 sprints ») avec les règles de l'écran, `export` ne fait
 * que la mise en page. Ni Angular ni DOM : testable sans TestBed.
 */
import {
  ParsedVelocityHistory,
  ValidatedBacklog,
  parseVelocityHistory,
  readHistorySprints,
} from '../../backlog-import';
import {
  ForecastReport,
  PDF_PAGE,
  PdfAnnouncement,
  PdfComparisonRow,
  PdfForecastSummary,
  PdfHypothesis,
  PdfIgnoredInput,
  PdfMethodCard,
  PdfTextPart,
} from '../../export';
import {
  AnnouncementComparison,
  ChangedHazards,
  HazardContributions,
  IgnoredInputs,
  ObservedFeedback,
  ObservedRun,
  Refinement,
  TargetComparisonRow,
  TargetSummary,
  TeamOutlook,
  progressOf,
} from '../../forecast/forecast-calculation';
import {
  Forecast,
  ForecastResult,
  TRIAL_COUNT,
  comparisonTargetsFor,
  formatSprintCount,
  formatSprintNumber,
  isBeyondCap,
  isSameTarget,
} from '../../model';
import {
  TEAM_CHANGE_PASSED_NOTE,
  TEAM_CHANGE_PASSED_SHORT_NOTE,
  announcementGapText,
  comparedChances,
  comparedP50,
  comparedP85,
  feedbackHypothesis,
  formatFeedback,
  formatInteger,
  formatNumber,
  formatChances,
  formatIsoDate,
  formatPercent,
  formatPoints,
  formatSprints,
  hazardContributionsShortText,
  hazardContributionsText,
  historyReliability,
  ignoredInputsParts,
  methodFigures,
  observedFeedbackHypothesis,
  observedRunHypothesis,
  outOfTargetText,
  passedDeadlineText,
  pluralize,
  refinedTeamCapacityText,
  refinedTeamHypothesis,
  runHypothesis,
  runProgressTag,
  runRange,
  targetGapText,
  teamCapacityShortText,
  teamCapacityText,
  teamHypothesis,
} from '../format';
import { PRIORITY_HEADERS, priorityLabel, targetLabel } from '../labels';

/** Titre du PDF sans nom d'équipe, et rubrique au-dessus du nom. */
export const PDF_DEFAULT_TITLE = 'Prévision de livraison';

/** Pied de chaque page (REQ-12) : le PDF ne se rejoue pas, le JSON du même jour si. */
export const PDF_FOOTER =
  'Calculé sur le poste du PO avec l’outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer.';

/** Paramètres du modèle par défaut (INV-5) : aucun n'est modifiable aujourd'hui. */
export const PDF_DEFAULT_PARAMETERS = 'Paramètres du modèle : par défaut';

/** Statistiques de l'historique, telles que les donne `ForecastService`. */
export interface VelocitySummary {
  readonly count: number;
  readonly mean: number;
  readonly standardDeviation: number;
}

/** Ce que l'écran passe au rapport : la Prévision, son Résultat et les saisies lues. */
export interface ForecastReportInput {
  /** « Équipe et projet », tel que saisi ; vide, le titre est « Prévision de livraison ». */
  readonly teamName: string;
  /** Jour de l'export PDF : date de la prévision dans le PDF, comme le nom du fichier. */
  readonly date: Date;
  readonly forecast: Forecast;
  /** `null` pour une cible livrée : le PDF ne donne alors que l'annonce (E07-REQ-19). */
  readonly result: ForecastResult | null;
  readonly summary: TargetSummary;
  readonly comparison: readonly TargetComparisonRow[];
  readonly backlog: ValidatedBacklog;
  readonly velocity: ParsedVelocityHistory;
  readonly velocityStats: VelocitySummary;
  readonly ignored: IgnoredInputs;
  /**
   * Ce que le run, le feedback et le changement d'équipe ajoutent au P85, comme l'écran ; `null`
   * sans aucun des trois (E03-REQ-25, E04-REQ-26).
   */
  readonly contributions: HazardContributions | null;
  /** Capacité sprint par sprint et goulot à venir ; `null` pour une équipe inchangée (E04-REQ-26). */
  readonly teamOutlook: TeamOutlook | null;
  /** Ce que l'affinage ajoute, tel que l'écran le calcule ; `null` sans annonce. */
  readonly refined: RefinedReportInput | null;
}

/** Comparaison à l'annonce et avancement d'une Prévision affinée (E07). */
export interface RefinedReportInput {
  readonly comparison: AnnouncementComparison;
  readonly refinement: Refinement;
  readonly changedHazards: ChangedHazards;
  /** Run et feedback observés (E09-REQ-19) ; `null` tant que rien n'est observé. */
  readonly observedRun: ObservedRun | null;
  readonly observedFeedback: ObservedFeedback | null;
  /** Le changement d'équipe est déjà passé : la limite d'AD-19 est dite (E07-REQ-28). */
  readonly teamChangePassed: boolean;
}

/** Rapport tout formaté du PDF. */
export function buildForecastReport(input: ForecastReportInput): ForecastReport {
  const { forecast, result, refined, summary, velocity, velocityStats } = input;
  const teamName = input.teamName.trim();
  const target = targetLabel(forecast.target);
  const deadline = formatSprints(forecast.deadline);
  const trials = formatInteger(TRIAL_COUNT);
  const day = frenchDate(input.date);
  // Cible réestimée dans « Suivi » : le total au réel, puis l'estimé (décision du PO du 2026-12-15).
  const reestimated =
    summary.points === summary.estimatedPoints
      ? ''
      : ` au réel (${formatNumber(summary.estimatedPoints)} estimés)`;
  const storiesAndPoints = `${summary.storyCount} US, ${formatPoints(summary.points)}${reestimated}`;
  const velocityLines = validVelocityLines(velocity);

  return {
    rubric: teamName === '' ? null : PDF_DEFAULT_TITLE,
    title: teamName === '' ? PDF_DEFAULT_TITLE : teamName,
    detailRubric: `${PDF_DEFAULT_TITLE} · détail`,
    dateLabel: `Prévision du ${day}`,
    forecast:
      refined === null && result !== null
        ? forecastSummary(result, target, `${storiesAndPoints} · Monte Carlo, ${trials} tirages`)
        : null,
    announcement: refined && announcementSummary(input, refined, trials),
    partialNotice: partialNotice(input.ignored),
    chartTitle: refined
      ? "Aujourd'hui, en sprints depuis l'annonce — Monte Carlo et Gauss"
      : 'Sprints nécessaires — Monte Carlo et Gauss',
    chartLegend: {
      // Plus court pendant l'affinage : les sprints passés s'ajoutent à la même ligne.
      monteCarlo: refined
        ? `Monte Carlo, ${trials} tirages`
        : `Monte Carlo : part des ${trials} tirages finis en N sprints`,
      gauss: 'Loi de Gauss',
      deadline: refined
        ? 'Échéance ; barres estompées après'
        : 'Échéance ; au-delà, barres estompées',
      pastSprints: refined && refined.refinement.pastSprints > 0 ? 'Sprints passés' : null,
    },
    hypothesesTitle: 'Hypothèses',
    hypotheses: [
      { text: `Cible : ${target} · ${storiesAndPoints}` },
      ...(refined ? refinedHypotheses(input, refined) : plainHypotheses(input)),
      { text: `${trials} tirages · graine ${forecast.seed}` },
      { text: `Date de la prévision : ${day}` },
    ],
    defaultParameters: PDF_DEFAULT_PARAMETERS,
    modifiedParametersTitle: 'Paramètres du modèle modifiés :',
    // Aucun paramètre n'est modifiable aujourd'hui (INV-4) : le run et le feedback sont des
    // saisies du PO, pas des paramètres du modèle (INV-5) ; E04 remplira peut-être cette liste.
    modifiedParameters: [],
    comparisonTitle: refined
      ? `Comparaison des cibles — chances de tenir le sprint ${forecast.deadline} de l'annonce`
      : `Comparaison des cibles — échéance ${deadline}`,
    comparisonHeaders: [
      forecast.technique === 'note' ? 'Notes' : 'Cible',
      refined ? 'Points restants' : 'Points',
      'P85 Monte Carlo',
      'Chances Monte Carlo',
      'Chances Gauss',
    ],
    comparison: replayableRows(forecast, input.comparison).map((row) =>
      comparisonRow(row, forecast.deadline, refined !== null),
    ),
    velocityTitle: velocityTitle(velocityStats),
    velocity: velocity.velocities.map((value) => formatNumber(value)),
    velocityHeaders: velocityLines.map((line) => `S${line}`),
    ignoredTitle: 'Saisies ignorées',
    ignoredHeaders: ['Saisie', 'Raison'],
    ignored: ignoredInputs(input.backlog, velocity, forecast),
    storiesTitle:
      `US de la cible ${target} — ${storiesAndPoints}` +
      (summary.doneStoryCount > 0
        ? `, dont ${pluralize(summary.doneStoryCount, 'US réalisée', 'US réalisées')}`
        : ''),
    storyHeaders: ['N°', 'Titre', 'Points', PRIORITY_HEADERS[forecast.technique]],
    stories: input.backlog.userStories
      .filter((story) => summary.storyNumbers.has(story.number))
      .map((story) => ({
        number: `US ${story.number}`,
        title: story.done ? `${story.title} (réalisée)` : story.title,
        points: formatNumber(story.points),
        priority: priorityLabel(story.priority),
      })),
    footer: PDF_FOOTER,
    brand: 'OVIA · Pilotage agile',
  };
}

/**
 * Ligne de la comparaison. Pendant l'affinage, comme à l'écran : points restants, P85 au sprint de
 * l'annonce (AD-20), et le texte de l'échéance atteinte ou passée à la place des chances (E07-REQ-36).
 */
function comparisonRow(
  row: TargetComparisonRow,
  deadline: number,
  refining: boolean,
): PdfComparisonRow {
  const { monteCarlo, gauss } = row;
  const passed = refining ? passedDeadlineText(deadline, row.pastSprints) : null;
  const delivered = refining && row.points > 0 && row.remainingPoints === 0;
  const p85 =
    monteCarlo === null
      ? null
      : refining
        ? `sprint ${formatSprintNumber(monteCarlo.p85, monteCarlo.cappedTrials)}`
        : formatSprintCount(monteCarlo.p85, monteCarlo.cappedTrials);
  return {
    target: targetLabel(row.target),
    points: refining
      ? `${formatNumber(row.remainingPoints)} sur ${formatNumber(row.points)}`
      : formatPoints(row.points),
    p85: p85 ?? (delivered ? 'livrée' : '—'),
    monteCarloChances:
      monteCarlo === null
        ? '—'
        : (passed ?? formatChances(monteCarlo.chancesWithinDeadline, monteCarlo.p85 > deadline)),
    gaussChances: gauss === null ? '—' : (passed ?? formatChances(gauss.chancesWithinDeadline)),
    active: row.active,
  };
}

/** Réponse et cartes de la page 1, sans annonce (INV-1). */
function forecastSummary(
  { monteCarlo, gauss, deadline }: ForecastResult,
  target: string,
  scope: string,
): PdfForecastSummary {
  const { p50, p85, cappedTrials, chancesWithinDeadline } = monteCarlo;
  return {
    answer: {
      chances: formatChances(chancesWithinDeadline, p85 > deadline),
      text: `de chances de livrer ${inSentence(target)} en ${formatSprints(deadline)}`,
    },
    answerDetail:
      `${formatPercent(0.85)} de chances en ${formatSprintCount(p85, cappedTrials)}, ` +
      `${formatPercent(0.5)} en ${formatSprintCount(p50, cappedTrials)} · ${scope}`,
    monteCarlo: methodCard(
      'Monte Carlo',
      { p50, p85, p50Capped: cappedTrials, p85Capped: cappedTrials },
      chancesWithinDeadline,
      deadline,
    ),
    gauss: methodCard(
      'Loi de Gauss — sans run, feedback ni équipe',
      gauss,
      gauss.chancesWithinDeadline,
      deadline,
    ),
  };
}

/**
 * Historique avec toutes ses vélocités ; en abrégé quand elles ne tiennent pas dans l'encadré : la
 * page de détail les liste. `added` et `without` : sprints ajoutés depuis l'annonce, et finis sans
 * livraison.
 */
function historyHypothesis(
  { velocity, velocityStats }: ForecastReportInput,
  added = '',
  without = '',
): PdfHypothesis {
  const count = `Historique : ${formatSprints(velocityStats.count)}${added}`;
  const mean = `moyenne ${formatNumber(velocityStats.mean)}`;
  const values = velocity.velocities.map((value) => formatNumber(value)).join(' ; ');
  // Moins de 10 sprints : « prévision encore fragile, moins de 10 sprints » (choix du PO du 2026-12-18).
  const reliability = historyReliability(velocityStats.count);
  const fragile = reliability ? ` · prévision ${reliability.short}` : '';
  return {
    text: `${count} (${values}), ${mean}${without}${fragile}`,
    abbreviated: `${count}, ${mean} (détail page ${PDF_PAGE})${without}${fragile}`,
  };
}

/** Hypothèses sans annonce (INV-6) : échéance, historique, run, feedback, équipe et ajouts. */
function plainHypotheses(input: ForecastReportInput): PdfHypothesis[] {
  const { forecast, teamOutlook, contributions } = input;
  return [
    { text: `Échéance : ${formatSprints(forecast.deadline)}` },
    historyHypothesis(input),
    // Run et feedback, aussi à zéro (E03-REQ-24).
    { text: runHypothesis(forecast) },
    { text: feedbackHypothesis(forecast.feedbackPerReview) },
    // Équipe, aussi inchangée (E04-REQ-21), puis sa capacité sprint par sprint quand elle
    // change ; forme courte quand l'encadré est plein (E04-REQ-26).
    { text: teamHypothesis(forecast.team) },
    ...(teamOutlook === null
      ? []
      : [{ text: teamCapacityText(teamOutlook), abbreviated: teamCapacityShortText(teamOutlook) }]),
    ...contributionsHypothesis(contributions, false),
  ];
}

/**
 * Hypothèses de l'affinage (E07-REQ-19, 22), en sprints de l'annonce comme l'écran. Gauss, absent
 * du tableau (E07-OQ-3), y donne sa prévision d'aujourd'hui (INV-2).
 */
function refinedHypotheses(
  input: ForecastReportInput,
  {
    comparison,
    refinement,
    changedHazards,
    observedRun,
    observedFeedback,
    teamChangePassed,
  }: RefinedReportInput,
): PdfHypothesis[] {
  const { forecast, result, summary, teamOutlook, velocity } = input;
  const { withoutDelivery, pastSprints } = refinement;
  // Vélocités valides seulement, comme le total de l'historique : une saisie ignorée a fini un
  // sprint, mais n'est pas dans l'historique (INV-11). Par leur rang, comme à l'écran : corriger une
  // vélocité de l'annonce n'ajoute pas de sprint.
  const announcedEntries = parseVelocityHistory(
    forecast.announcement?.velocityHistory ?? '',
  ).entryCount;
  const addedSprints = validVelocityLines(velocity).filter(
    (line) => line > announcedEntries,
  ).length;
  const movedDeadline = forecast.deadline !== comparison.deadline;
  const progress = progressOf(summary);
  const hasRun = forecast.runStartPercent > 0 || forecast.runEndPercent > 0;
  // Face à un observé, l'hypothèse de l'annonce est toujours dite, même inchangée (E09-REQ-21).
  const run =
    changedHazards.run === null
      ? `${runHypothesis(forecast)}${observedRun ? ", comme à l'annonce" : ''}`
      : `Run : ${runRange(changedHazards.run)} à l'annonce, ${runRange(forecast)} aujourd'hui`;
  const feedback =
    changedHazards.feedback === null
      ? `${feedbackHypothesis(forecast.feedbackPerReview)}${observedFeedback ? ", comme à l'annonce" : ''}`
      : `Feedback : ${formatFeedback(changedHazards.feedback)} par sprint review à l'annonce, ` +
        `${formatFeedback(forecast.feedbackPerReview)} aujourd'hui`;
  const capacity = teamOutlook && refinedTeamCapacityText(teamOutlook);
  return [
    {
      text:
        `Échéance : sprint ${forecast.deadline} de l'annonce` +
        (movedDeadline ? ` (sprint ${comparison.deadline} le jour de l'annonce)` : ''),
    },
    historyHypothesis(
      input,
      addedSprints > 0 ? `, dont ${formatNumber(addedSprints)} depuis l'annonce` : '',
      withoutDelivery > 0
        ? ` ; plus ${pluralize(withoutDelivery, 'sprint fini', 'sprints finis')} sans livraison`
        : '',
    ),
    // Run recalé sur l'avancement de la cible (AD-16), sauf livrée : plus rien n'est calculé.
    {
      text:
        (hasRun && progress > 0 && result ? `${run}, ${runProgressTag(progress)}` : run) +
        (observedRun ? ` ; ${observedRunHypothesis(observedRun)}` : ''),
    },
    {
      text:
        feedback + (observedFeedback ? ` ; ${observedFeedbackHypothesis(observedFeedback)}` : ''),
    },
    { text: refinedTeamHypothesis(forecast.team, pastSprints) },
    ...(result ? [{ text: gaussHypothesis(result, movedDeadline) }] : []),
    ...(teamChangePassed && result
      ? [{ text: TEAM_CHANGE_PASSED_NOTE, abbreviated: TEAM_CHANGE_PASSED_SHORT_NOTE }]
      : []),
    ...(capacity ? [{ text: capacity.text, abbreviated: capacity.short }] : []),
    ...contributionsHypothesis(input.contributions, true),
  ];
}

/**
 * Ajouts au P85, comme l'écran, ligne de l'équipe comprise ; forme courte quand l'encadré est plein
 * (E03-REQ-25, E04-REQ-26).
 */
function contributionsHypothesis(
  contributions: HazardContributions | null,
  refining: boolean,
): PdfHypothesis[] {
  return contributions === null
    ? []
    : [
        {
          text: hazardContributionsText(contributions, refining),
          abbreviated: hazardContributionsShortText(contributions, refining),
        },
      ];
}

/**
 * « Gauss d'aujourd'hui : sprint 8 au P85, 88 % (sans run, feedback ni équipe) ». Une échéance
 * déplacée est nommée : le tableau, lui, garde celle de l'annonce.
 */
function gaussHypothesis(
  { gauss, deadline, pastSprints }: ForecastResult,
  movedDeadline: boolean,
): string {
  const chances =
    passedDeadlineText(deadline, pastSprints) ??
    formatChances(gauss.chancesWithinDeadline, gauss.p85 > deadline) +
      (movedDeadline ? ` de chances de tenir le sprint ${deadline}` : '');
  return (
    `Gauss d'aujourd'hui : sprint ${formatSprintNumber(gauss.p85, gauss.p85Capped)} au P85, ` +
    `${chances} (sans run, feedback ni équipe)`
  );
}

/**
 * Tête de la page 1 d'une Prévision affinée (E07-REQ-19 à 21, 37) : la comparaison du bandeau,
 * datée, jamais recalculée.
 */
function announcementSummary(
  { forecast, summary }: ForecastReportInput,
  { comparison }: RefinedReportInput,
  trials: string,
): PdfAnnouncement {
  const { initial, current, deadline, pastSprints, targetGap } = comparison;
  const before = initial && comparedChances(initial, deadline);
  const passed = passedDeadlineText(deadline, pastSprints);
  const now = current && (passed ?? comparedChances(current, deadline));
  const outOfTarget = outOfTargetText(comparison);
  const date = formatIsoDate(comparison.announcedOn);
  // Sprint d'aujourd'hui, « sprint 8 (3 + 5) » : passés et restants ; sans compte au plafond (INV-1).
  const today = (sprints: number, shown: string): string =>
    current === null || isBeyondCap(sprints, current.cappedTrials)
      ? shown
      : `${shown} (${pastSprints} + ${sprints - pastSprints})`;
  return {
    answer: gapAnswer(comparison, before, now, passed !== null),
    detail:
      `${pluralize(pastSprints, 'sprint passé', 'sprints passés')} depuis l'annonce · ` +
      `${targetLabel(forecast.target)} : ` +
      `${pluralize(summary.remainingPoints, 'point restant', 'points restants')} ` +
      `sur ${formatNumber(summary.points)}, ` +
      `${pluralize(summary.doneStoryCount, 'US réalisée', 'US réalisées')} · ` +
      `Monte Carlo, ${trials} tirages`,
    targetGap: targetGapText(comparison),
    outOfTarget: outOfTarget && `${outOfTarget.points} ${outOfTarget.note}`,
    headers: [
      comparison.exported ? `Annonce · ${date}` : `Annonce · gardée le ${date}`,
      "Aujourd'hui",
    ],
    rows: [
      {
        label: 'P85',
        announcement: initial ? comparedP85(initial) : '—',
        today: current ? today(current.p85, comparedP85(current)) : '—',
      },
      {
        label: 'P50',
        announcement: initial ? comparedP50(initial) : '—',
        today: current ? today(current.p50, comparedP50(current)) : '—',
      },
      {
        label: `Chances de tenir le sprint ${deadline}`,
        announcement: before ?? '—',
        today: now ?? '—',
      },
      {
        label: 'Cible',
        announcement: `${targetLabel(forecast.announcement?.target ?? forecast.target)}, ${formatPoints(targetGap?.fromPoints ?? summary.points)}`,
        today: `${targetLabel(forecast.target)}, ${formatPoints(summary.points)}`,
      },
    ],
  };
}

/**
 * « Annonce du 14/11/2026 tenue : sprint 8 au P85, comme annoncé · chances de tenir le sprint 9 :
 * 92 % à l'annonce → 90 % aujourd'hui ». Échéance passée : le texte remplace les chances.
 */
function gapAnswer(
  comparison: AnnouncementComparison,
  before: string | null,
  now: string | null,
  passed: boolean,
): PdfTextPart[] {
  const { headline, detail, late } = announcementGapText(comparison, true);
  const parts: PdfTextPart[] = [{ text: headline, tone: late ? 'alert' : 'strong' }];
  if (detail) {
    parts.push({ text: `${comparison.delivered ? '·' : ':'} ${detail}`, tone: 'plain' });
  }
  if (now !== null) {
    // Espaces insécables : ni « : » ni « → » ne commence une ligne.
    const initial = before === null ? '' : ` ${before} à l'annonce\u00a0→`;
    parts.push(
      {
        text: `· chances de tenir le sprint ${comparison.deadline}\u00a0:${initial}`,
        tone: 'plain',
      },
      { text: now, tone: 'alert' },
    );
    if (!passed) {
      parts.push({ text: "aujourd'hui", tone: 'plain' });
    }
  }
  return parts;
}

/**
 * Lignes de la comparaison qu'un réimport du JSON redonne (REQ-14) : sans la ligne du N saisi,
 * gardée en mémoire de session pour l'écran seulement (REQ-15).
 */
function replayableRows(
  forecast: Forecast,
  rows: readonly TargetComparisonRow[],
): TargetComparisonRow[] {
  const replayed = comparisonTargetsFor(forecast.technique, forecast.target);
  return rows.filter((row) => replayed.some((target) => isSameTarget(target, row.target)));
}

/** « 11/12/2026 ». */
function frenchDate(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** « Les Must » devient « les Must » dans la phrase ; « Must + Should » reste tel quel. */
function inSentence(label: string): string {
  return /^(Les|Le|Tout) /.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label;
}

/** Carte de méthode : P85 et P50, « plus de 200 » au plafond (INV-1), chances dans l'échéance. */
function methodCard(
  name: string,
  figures: {
    readonly p50: number;
    readonly p85: number;
    readonly p50Capped: number;
    readonly p85Capped: number;
  },
  chances: number,
  deadline: number,
): PdfMethodCard {
  const shown = methodFigures(figures);
  return {
    name,
    p85: shown.p85,
    p85Label: `${shown.p85Unit} au P85 · P50 : ${shown.p50}`,
    // Au plus « 84 % » quand le P85 de la méthode dépasse l'échéance (E08-REQ-14).
    chances: formatChances(chances, figures.p85 > deadline),
    chancesLabel: `de chances en ${formatSprints(deadline)}`,
  };
}

/**
 * Ligne de calcul partiel, comme le bandeau de l'écran (INV-11) : « Calculé sans 2 US
 * invalides : voir le détail page N. », N étant la page des saisies ignorées (`PDF_PAGE`,
 * remplacé par `export`) ; une partie à zéro est omise.
 */
function partialNotice(ignored: IgnoredInputs): string | null {
  const parts = ignoredInputsParts(ignored);
  if (parts.length === 0) {
    return null;
  }
  const adjective = ignored.userStories + ignored.sprints > 1 ? 'invalides' : 'invalide';
  return `Calculé sans ${parts.join(' et ')} ${adjective} : voir le détail page ${PDF_PAGE}.`;
}

function velocityTitle(stats: VelocitySummary): string {
  const parts = [formatSprints(stats.count), `moyenne ${formatNumber(stats.mean)}`];
  if (stats.count >= 2) {
    parts.push(`écart-type ${formatNumber(stats.standardDeviation)}`);
  }
  return `Historique de vélocité — ${parts.join(', ')}`;
}

/** Numéros de sprint des vélocités valides, tels que saisis : les sprints ignorés sont sautés. */
function validVelocityLines(velocity: ParsedVelocityHistory): number[] {
  const invalid = new Set(velocity.errors.map((error) => error.line));
  const lines: number[] = [];
  for (let line = 1; line <= velocity.entryCount; line++) {
    if (!invalid.has(line)) {
      lines.push(line);
    }
  }
  return lines;
}

/** Chaque US ou sprint ignoré, avec ses raisons, comme à l'écran (« ; » entre raisons). */
function ignoredInputs(
  backlog: ValidatedBacklog,
  velocity: ParsedVelocityHistory,
  { velocityHistory, sprintDetails }: Forecast,
): PdfIgnoredInput[] {
  const reasons = new Map<number, string[]>();
  for (const error of backlog.errors) {
    reasons.set(error.line, [...(reasons.get(error.line) ?? []), error.reason]);
  }
  return [
    ...[...reasons.entries()].map(([number, list]) => ({
      input: `US ${number}`,
      reason: `${list.join(' ; ')}.`,
    })),
    ...velocity.errors.map((error) => ({
      input: `Sprint ${error.line}`,
      reason: `${error.reason}.`,
    })),
    ...readHistorySprints(velocityHistory, sprintDetails).flatMap(({ number, runError }) =>
      runError === null ? [] : [{ input: `Run du sprint ${number}`, reason: `${runError}.` }],
    ),
  ];
}
