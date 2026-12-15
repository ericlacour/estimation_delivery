/**
 * Rapport du PDF pour la direction de programme (story 5.3), en fonction pure : `ui` formate tout
 * (libellés, pourcentages, « plus de 200 sprints ») avec les règles de l'écran, `export` ne fait
 * que la mise en page. Ni Angular ni DOM : testable sans TestBed.
 */
import { ParsedVelocityHistory, ValidatedBacklog } from '../../backlog-import';
import { PDF_PAGE, PdfMethodCard, ForecastReport, PdfIgnoredInput } from '../../export';
import {
  HazardContributions,
  IgnoredInputs,
  TargetComparisonRow,
  TargetSummary,
  TeamOutlook,
} from '../../forecast/forecast-calculation';
import {
  Forecast,
  ForecastResult,
  TRIAL_COUNT,
  comparisonTargetsFor,
  formatSprintCount,
  isSameTarget,
} from '../../model';
import {
  feedbackHypothesis,
  formatInteger,
  formatNumber,
  formatChances,
  formatPercent,
  formatPoints,
  formatSprints,
  hazardContributionsShortText,
  hazardContributionsText,
  ignoredInputsParts,
  methodFigures,
  runHypothesis,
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
  readonly result: ForecastResult;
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
}

/** Rapport tout formaté du PDF. */
export function buildForecastReport(input: ForecastReportInput): ForecastReport {
  const { forecast, result, summary, velocity, velocityStats } = input;
  const teamName = input.teamName.trim();
  const target = targetLabel(forecast.target);
  const deadline = formatSprints(result.deadline);
  const mc = result.monteCarlo;
  const gauss = result.gauss;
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
    answer: {
      chances: formatChances(mc.chancesWithinDeadline, mc.p85 > result.deadline),
      text: `de chances de livrer ${inSentence(target)} en ${deadline}`,
    },
    answerDetail:
      `${formatPercent(0.85)} de chances en ${formatSprintCount(mc.p85, mc.cappedTrials)}, ` +
      `${formatPercent(0.5)} en ${formatSprintCount(mc.p50, mc.cappedTrials)} · ` +
      `${storiesAndPoints} · Monte Carlo, ${trials} tirages`,
    partialNotice: partialNotice(input.ignored),
    monteCarlo: methodCard(
      'Monte Carlo',
      { p50: mc.p50, p85: mc.p85, p50Capped: mc.cappedTrials, p85Capped: mc.cappedTrials },
      mc.chancesWithinDeadline,
      result.deadline,
    ),
    gauss: methodCard(
      'Loi de Gauss — sans run, feedback ni équipe',
      gauss,
      gauss.chancesWithinDeadline,
      result.deadline,
    ),
    chartTitle: 'Sprints nécessaires — Monte Carlo et Gauss',
    chartLegend: {
      monteCarlo: `Monte Carlo : part des ${trials} tirages finis en N sprints`,
      gauss: 'Loi de Gauss',
      deadline: 'Échéance ; au-delà, barres estompées',
    },
    hypothesesTitle: 'Hypothèses',
    hypotheses: [
      { text: `Cible : ${target} · ${storiesAndPoints}` },
      { text: `Échéance : ${deadline}` },
      {
        text: `Historique : ${formatSprints(velocityStats.count)} (${velocity.velocities
          .map((value) => formatNumber(value))
          .join(' ; ')}), moyenne ${formatNumber(velocityStats.mean)}`,
        // Quand toutes les vélocités ne tiennent pas dans l'encadré : la page de détail les liste.
        abbreviated:
          `Historique : ${formatSprints(velocityStats.count)}, ` +
          `moyenne ${formatNumber(velocityStats.mean)} (détail page ${PDF_PAGE})`,
      },
      // Run et feedback, aussi à zéro (E03-REQ-24).
      { text: runHypothesis(forecast) },
      { text: feedbackHypothesis(forecast.feedbackPerReview) },
      // Équipe, aussi inchangée (E04-REQ-21), puis sa capacité sprint par sprint quand elle
      // change ; forme courte quand l'encadré est plein (E04-REQ-26).
      { text: teamHypothesis(forecast.team) },
      ...(input.teamOutlook === null
        ? []
        : [
            {
              text: teamCapacityText(input.teamOutlook),
              abbreviated: teamCapacityShortText(input.teamOutlook),
            },
          ]),
      // Ajouts au P85, comme l'écran, ligne de l'équipe comprise ; forme courte quand l'encadré
      // est plein (E03-REQ-25, E04-REQ-26).
      ...(input.contributions === null
        ? []
        : [
            {
              text: hazardContributionsText(input.contributions),
              abbreviated: hazardContributionsShortText(input.contributions),
            },
          ]),
      { text: `${trials} tirages · graine ${result.seed}` },
      { text: `Date de la prévision : ${day}` },
    ],
    defaultParameters: PDF_DEFAULT_PARAMETERS,
    modifiedParametersTitle: 'Paramètres du modèle modifiés :',
    // Aucun paramètre n'est modifiable aujourd'hui (INV-4) : le run et le feedback sont des
    // saisies du PO, pas des paramètres du modèle (INV-5) ; E04 remplira peut-être cette liste.
    modifiedParameters: [],
    comparisonTitle: `Comparaison des cibles — échéance ${deadline}`,
    comparisonHeaders: [
      forecast.technique === 'note' ? 'Notes' : 'Cible',
      'Points',
      'P85 Monte Carlo',
      'Chances Monte Carlo',
      'Chances Gauss',
    ],
    comparison: replayableRows(forecast, input.comparison).map((row) => ({
      target: targetLabel(row.target),
      points: formatPoints(row.points),
      p85:
        row.monteCarlo === null
          ? '—'
          : formatSprintCount(row.monteCarlo.p85, row.monteCarlo.cappedTrials),
      monteCarloChances:
        row.monteCarlo === null
          ? '—'
          : formatChances(
              row.monteCarlo.chancesWithinDeadline,
              row.monteCarlo.p85 > result.deadline,
            ),
      gaussChances: row.gauss === null ? '—' : formatChances(row.gauss.chancesWithinDeadline),
      active: row.active,
    })),
    velocityTitle: velocityTitle(velocityStats),
    velocity: velocity.velocities.map((value) => formatNumber(value)),
    velocityHeaders: velocityLines.map((line) => `S${line}`),
    ignoredTitle: 'Saisies ignorées',
    ignoredHeaders: ['Saisie', 'Raison'],
    ignored: ignoredInputs(input.backlog, velocity),
    storiesTitle: `US de la cible ${target} — ${storiesAndPoints}`,
    storyHeaders: ['N°', 'Titre', 'Points', PRIORITY_HEADERS[forecast.technique]],
    stories: input.backlog.userStories
      .filter((story) => summary.storyNumbers.has(story.number))
      .map((story) => ({
        number: `US ${story.number}`,
        title: story.title,
        points: formatNumber(story.points),
        priority: priorityLabel(story.priority),
      })),
    footer: PDF_FOOTER,
    brand: 'OVIA · Pilotage agile',
  };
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
  ];
}
