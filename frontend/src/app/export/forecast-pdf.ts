/**
 * PDF pour la direction de programme (story 5.3, AD-12) : deux pages A4 paysage et plus, dessinées
 * par jsPDF et jspdf-autotable, chargés à la demande au premier export. `export` ne fait que la
 * mise en page : tous les textes arrivent déjà formatés par `ui` dans un `ForecastReport`, et le
 * graphique arrive en image PNG produite par `charts` (AD-3).
 */
import type { jsPDF } from 'jspdf';
import type { CellHookData, UserOptions } from 'jspdf-autotable';
import { localIsoDate } from './forecast-file';

/** Une carte de méthode de la page 1 (INV-1 : chaque durée avec sa probabilité). */
export interface PdfMethodCard {
  /** « Monte Carlo », ou « Loi de Gauss — sans run, feedback ni équipe » (INV-2). */
  readonly name: string;
  /** P85 seul : « 6 », ou « plus de 200 ». */
  readonly p85: string;
  /** Suite du P85 : « sprints au P85 · P50 : 5 sprints ». */
  readonly p85Label: string;
  /** « 83 % ». */
  readonly chances: string;
  /** « de chances en 5 sprints ». */
  readonly chancesLabel: string;
}

/** Paramètre du modèle modifié, avec sa valeur par défaut (INV-5). */
export interface PdfModifiedParameter {
  readonly name: string;
  readonly defaultValue: string;
  readonly value: string;
}

/** Ligne de la comparaison des cibles. */
export interface PdfComparisonRow {
  readonly target: string;
  readonly points: string;
  readonly p85: string;
  readonly monteCarloChances: string;
  readonly gaussChances: string;
  /** Cible du PDF, surlignée (`ligne-cible-active`). */
  readonly active: boolean;
}

/** US de la cible, dans l'ordre du backlog. */
export interface PdfStoryRow {
  readonly number: string;
  readonly title: string;
  readonly points: string;
  readonly priority: string;
}

/** Saisie ignorée par le calcul, avec sa raison (INV-11). */
export interface PdfIgnoredInput {
  readonly input: string;
  readonly reason: string;
}

/**
 * Rapport tout formaté, construit par `ui` : `export` ne voit ni `forecast` ni `backlog-import`,
 * et ne recopie aucune règle d'affichage.
 */
export interface ForecastReport {
  /** Rubrique au-dessus du titre, ou `null` quand le titre est déjà « Prévision de livraison ». */
  readonly rubric: string | null;
  /** Nom de l'équipe et du projet, ou « Prévision de livraison ». */
  readonly title: string;
  /** Rubrique des pages de détail. */
  readonly detailRubric: string;
  /** « Prévision du 11/12/2026 ». */
  readonly dateLabel: string;
  /** Réponse de Monte Carlo : le pourcentage, puis la suite de la phrase. */
  readonly answer: { readonly chances: string; readonly text: string };
  /** « 85 % de chances en 6 sprints, 50 % en 5 sprints · 12 US, 128 points · Monte Carlo, … ». */
  readonly answerDetail: string;
  /** Ligne de calcul partiel (INV-11), ou `null`. */
  readonly partialNotice: string | null;
  readonly monteCarlo: PdfMethodCard;
  readonly gauss: PdfMethodCard;
  readonly chartTitle: string;
  readonly chartLegend: {
    readonly monteCarlo: string;
    readonly gauss: string;
    readonly deadline: string;
  };
  readonly hypothesesTitle: string;
  /** Une hypothèse par ligne (INV-6). */
  readonly hypotheses: readonly string[];
  /** « Paramètres du modèle : par défaut », écrit quand aucun paramètre n'est modifié (INV-5). */
  readonly defaultParameters: string;
  /** Titre de la liste des paramètres modifiés. */
  readonly modifiedParametersTitle: string;
  readonly modifiedParameters: readonly PdfModifiedParameter[];
  readonly comparisonTitle: string;
  readonly comparisonHeaders: readonly [string, string, string, string, string];
  readonly comparison: readonly PdfComparisonRow[];
  readonly velocityTitle: string;
  /** Vélocités valides, du plus ancien au plus récent sprint. */
  readonly velocity: readonly string[];
  /** En-têtes des colonnes de l'historique, un par vélocité : `S1`, `S2`… */
  readonly velocityHeaders: readonly string[];
  readonly ignoredTitle: string;
  readonly ignoredHeaders: readonly [string, string];
  readonly ignored: readonly PdfIgnoredInput[];
  readonly storiesTitle: string;
  readonly storyHeaders: readonly [string, string, string, string];
  readonly stories: readonly PdfStoryRow[];
  readonly footer: string;
  readonly brand: string;
}

/** Taille de l'image du graphique, en pixels CSS (rendue à 3× par `charts`, AD-3). */
export const PDF_CHART_SIZE = { width: 1100, height: 560 } as const;

/** Nom du fichier : `prevision-AAAA-MM-JJ.pdf`, daté du jour de l'export, comme le JSON. */
export function pdfFileName(date: Date): string {
  return `prevision-${localIsoDate(date)}.pdf`;
}

const LATIN1_REPLACEMENTS: readonly (readonly [RegExp, string])[] = [
  [/[\u00a0\u2007\u2009\u200a\u202f]/g, ' '],
  [/[\u2013\u2014\u2212]/g, '-'],
  [/[\u2018\u2019\u02bc]/g, "'"],
  [/[\u201c\u201d]/g, '"'],
  [/\u2026/g, '...'],
  [/\u0153/g, 'oe'],
  [/\u0152/g, 'OE'],
  [/\u2022/g, '\u00b7'],
  // Tout autre caractère hors Latin-1.
  [/[^\x20-\x7e\xa0-\xff\n]/gu, '?'],
];

/**
 * Texte pour Helvetica, police standard du PDF limitée au Latin-1 (AD-12) : espaces insécables en
 * espaces normales, tirets et apostrophes typographiques en ASCII, tout autre caractère hors
 * Latin-1 en « ? ».
 */
export function pdfText(text: string): string {
  let result = text;
  for (const [pattern, replacement] of LATIN1_REPLACEMENTS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// Charte OVIA (DESIGN.md) ; aucun bleu.
const VIOLINE = '#511227';
const CAVALIER = '#82072A';
const POINT = '#FF2822';
const MONTE_CARLO_TEXT = '#B0130E';
const SABLE = '#C8B39F';
const BLE = '#E2D3BF';
const CREME = '#FBF8F4';
const ROSE = '#F8E1E8';
const DANGER_PALE = '#FFE9E8';
const TEXT = '#000000';
const TEXT_TINTED = '#4A3A3F';
const TEXT_DISCREET = '#6B5A5F';

/** A4 paysage, en millimètres. */
const PAGE_WIDTH = 297;
const PAGE_HEIGHT = 210;
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
/** Haut du contenu des pages de détail, sous l'en-tête réduit. */
const DETAIL_TOP = 31;
/** Bas du contenu, au-dessus du pied. */
const CONTENT_BOTTOM = PAGE_HEIGHT - 18;
/** Largeur du graphique à gauche de la page 1 ; les hypothèses prennent le reste. */
const CHART_WIDTH = 165;
const COLUMN_GAP = 6;
/** Nombre de sprints par rangée du tableau de l'historique. */
const VELOCITY_COLUMNS = 15;
const FONT = 'helvetica';

type AutoTable = (doc: jsPDF, options: UserOptions) => void;

/**
 * Dessine le PDF du rapport : page 1 (synthèse), page 2 et suivantes (détail), puis « Page k / N »
 * sur chaque page. jsPDF et jspdf-autotable sont chargés à la demande (AD-12) ; le texte n'est
 * pas compressé, il reste sélectionnable.
 */
export async function buildForecastPdf(report: ForecastReport, chartPng: string): Promise<Blob> {
  const [{ jsPDF: JsPdf }, { autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new JsPdf({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: false });
  doc.setProperties({ title: pdfText(report.title), subject: pdfText(report.dateLabel) });
  // L'en-tête est dessiné en tête de chaque page : l'ordre de lecture suit l'ordre visuel.
  drawHeader(doc, report, true);
  drawSummary(doc, report, chartPng);
  drawDetail(doc, report, autoTable);
  // « Page k / N » et le pied, une fois le nombre de pages connu.
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    drawPageNumber(doc, page, pageCount);
    drawFooter(doc, report);
  }
  return doc.output('blob');
}

/** Écrit un texte en Helvetica, couleur et taille données. */
function write(
  doc: jsPDF,
  text: string | string[],
  x: number,
  y: number,
  style: { size: number; color: string; bold?: boolean; align?: 'left' | 'right' },
): void {
  doc.setFont(FONT, style.bold ? 'bold' : 'normal');
  doc.setFontSize(style.size);
  doc.setTextColor(style.color);
  const value = Array.isArray(text) ? text.map(pdfText) : pdfText(text);
  doc.text(value, x, y, { align: style.align ?? 'left', baseline: 'top' });
}

function textWidth(doc: jsPDF, text: string, size: number, bold: boolean): number {
  doc.setFont(FONT, bold ? 'bold' : 'normal');
  doc.setFontSize(size);
  return doc.getTextWidth(pdfText(text));
}

/** Lignes d'un texte coupé à la largeur donnée. */
function lines(doc: jsPDF, text: string, width: number, size: number, bold = false): string[] {
  doc.setFont(FONT, bold ? 'bold' : 'normal');
  doc.setFontSize(size);
  return doc.splitTextToSize(pdfText(text), width) as string[];
}

/** Hauteur d'une ligne de texte, en mm, pour une taille en points. */
function lineHeight(size: number): number {
  return size * 0.3528 * 1.25;
}

/** En-tête : rubrique, titre et date (« Page k / N » vient à la fin), filet dégradé du bandeau dessous. */
function drawHeader(doc: jsPDF, report: ForecastReport, summary: boolean): void {
  const metaWidth = 50;
  const titleWidth = CONTENT_WIDTH - metaWidth;
  const rubric = summary ? report.rubric : report.detailRubric;
  let y = MARGIN - 4;
  if (rubric) {
    doc.setCharSpace(0.25);
    write(doc, rubric.toUpperCase(), MARGIN, y, { size: 7.5, color: CAVALIER, bold: true });
    doc.setCharSpace(0);
    y += 4.2;
  }
  // Le titre rétrécit jusqu'à tenir sur une ligne, sans descendre sous 11 pt.
  let size = summary ? 17 : 12;
  while (size > 11 && textWidth(doc, report.title, size, true) > titleWidth) {
    size -= 0.5;
  }
  const title = lines(doc, report.title, titleWidth, size, true).slice(0, 2);
  write(doc, title, MARGIN, y, { size, color: VIOLINE, bold: true });
  const right = PAGE_WIDTH - MARGIN;
  write(doc, report.dateLabel, right, MARGIN - 3, {
    size: 8.5,
    color: TEXT_DISCREET,
    align: 'right',
  });
  drawGradientRule(doc, summary ? 27 : DETAIL_TOP - 5);
}

/** « Page k / N », sous la date de l'en-tête. */
function drawPageNumber(doc: jsPDF, page: number, pageCount: number): void {
  write(doc, `Page ${page} / ${pageCount}`, PAGE_WIDTH - MARGIN, MARGIN + 1.5, {
    size: 8.5,
    color: TEXT_DISCREET,
    align: 'right',
  });
}

/** Filet dégradé Violine → Cavalier → Point, comme sous le bandeau de l'écran. */
function drawGradientRule(doc: jsPDF, y: number): void {
  const steps = 90;
  const stops = [hexToRgb(VIOLINE), hexToRgb(CAVALIER), hexToRgb(POINT)];
  const width = CONTENT_WIDTH / steps;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    // Cavalier à 70 % du filet, comme `linear-gradient(90deg, Violine 0, Cavalier 70 %, Point)`.
    const [from, to, local] =
      t < 0.7 ? [stops[0], stops[1], t / 0.7] : [stops[1], stops[2], (t - 0.7) / 0.3];
    const color = from.map((c, k) => Math.round(c + (to[k] - c) * local));
    doc.setFillColor(color[0], color[1], color[2]);
    doc.rect(MARGIN + i * width, y, width + 0.05, 0.9, 'F');
  }
}

function drawFooter(doc: jsPDF, report: ForecastReport): void {
  const y = PAGE_HEIGHT - 12;
  doc.setDrawColor(BLE);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y - 2, PAGE_WIDTH - MARGIN, y - 2);
  write(doc, report.footer, MARGIN, y, { size: 7.5, color: TEXT_DISCREET });
  write(doc, report.brand, PAGE_WIDTH - MARGIN, y, {
    size: 7.5,
    color: TEXT_DISCREET,
    align: 'right',
  });
}

/** Page 1 : réponse, calcul partiel, cartes des méthodes, graphique et hypothèses. */
function drawSummary(doc: jsPDF, report: ForecastReport, chartPng: string): void {
  let y = 31;
  // Réponse, issue de Monte Carlo : le pourcentage en rouge foncé, la suite en Violine.
  const answerHeight = 19;
  doc.setFillColor(CREME);
  doc.roundedRect(MARGIN, y, CONTENT_WIDTH, answerHeight, 2.5, 2.5, 'F');
  doc.setFillColor(POINT);
  doc.rect(MARGIN, y, 1.8, answerHeight, 'F');
  const answerSize = 19;
  const chancesWidth = textWidth(doc, `${report.answer.chances} `, answerSize, true);
  write(doc, report.answer.chances, MARGIN + 6, y + 3, {
    size: answerSize,
    color: MONTE_CARLO_TEXT,
    bold: true,
  });
  write(doc, report.answer.text, MARGIN + 6 + chancesWidth, y + 3, {
    size: answerSize,
    color: VIOLINE,
    bold: true,
  });
  write(doc, lines(doc, report.answerDetail, CONTENT_WIDTH - 10, 9.5)[0], MARGIN + 6, y + 12, {
    size: 9.5,
    color: TEXT_DISCREET,
  });
  y += answerHeight + 3;

  // Calcul partiel (INV-11) : ligne `alerte-erreur` sous la réponse.
  if (report.partialNotice) {
    doc.setFillColor(DANGER_PALE);
    doc.roundedRect(MARGIN, y, CONTENT_WIDTH, 7, 1.5, 1.5, 'F');
    doc.setFillColor(POINT);
    doc.rect(MARGIN, y, 1.4, 7, 'F');
    write(doc, report.partialNotice, MARGIN + 5, y + 1.9, {
      size: 9,
      color: MONTE_CARLO_TEXT,
      bold: true,
    });
    y += 10;
  }

  // Deux cartes de méthode : Monte Carlo puis Gauss.
  const cardWidth = (CONTENT_WIDTH - COLUMN_GAP) / 2;
  const cardHeight = 19;
  drawMethodCard(doc, report.monteCarlo, MARGIN, y, cardWidth, cardHeight, POINT, MONTE_CARLO_TEXT);
  drawMethodCard(
    doc,
    report.gauss,
    MARGIN + cardWidth + COLUMN_GAP,
    y,
    cardWidth,
    cardHeight,
    CAVALIER,
    CAVALIER,
  );
  y += cardHeight + 4;

  // Graphique à gauche, hypothèses à droite.
  const boxHeight = CONTENT_BOTTOM - y;
  drawChart(doc, report, chartPng, MARGIN, y, CHART_WIDTH, boxHeight);
  const hypothesesX = MARGIN + CHART_WIDTH + COLUMN_GAP;
  drawHypotheses(doc, report, hypothesesX, y, PAGE_WIDTH - MARGIN - hypothesesX, boxHeight);
}

function drawMethodCard(
  doc: jsPDF,
  card: PdfMethodCard,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  textColor: string,
): void {
  doc.setDrawColor(BLE);
  doc.setLineWidth(0.3);
  doc.setFillColor('#FFFFFF');
  doc.roundedRect(x, y, width, height, 2.5, 2.5, 'FD');
  doc.setFillColor(color);
  doc.rect(x, y, 1.8, height, 'F');
  doc.circle(x + 6.5, y + 4.6, 1.1, 'F');
  write(doc, card.name, x + 9, y + 2.8, { size: 9.5, color: VIOLINE, bold: true });
  write(doc, card.p85, x + 5, y + 8.5, { size: 20, color: textColor, bold: true });
  const p85Width = textWidth(doc, `${card.p85} `, 20, true);
  write(doc, card.p85Label, x + 5 + p85Width, y + 11.6, { size: 9, color: TEXT_DISCREET });
  // Le pourcentage, puis « de chances en … » : l'ordre de lecture suit l'ordre visuel.
  const chancesX = x + width - 5;
  const labelWidth = textWidth(doc, card.chancesLabel, 9, false);
  write(doc, card.chances, chancesX - labelWidth - 1.5, y + 9.6, {
    size: 14,
    color: textColor,
    bold: true,
    align: 'right',
  });
  write(doc, card.chancesLabel, chancesX, y + 11.6, {
    size: 9,
    color: TEXT_DISCREET,
    align: 'right',
  });
}

function drawChart(
  doc: jsPDF,
  report: ForecastReport,
  chartPng: string,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  doc.setDrawColor(BLE);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, width, height, 2.5, 2.5, 'S');
  write(doc, report.chartTitle, x + 4, y + 3, { size: 9, color: VIOLINE, bold: true });
  const legendY = y + height - 6;
  const imageTop = y + 8;
  const imageHeight = legendY - imageTop - 2;
  // L'image garde ses proportions : centrée dans la place laissée par le titre et la légende.
  const ratio = PDF_CHART_SIZE.height / PDF_CHART_SIZE.width;
  const imageWidth = Math.min(width - 6, imageHeight / ratio);
  doc.addImage(
    chartPng,
    'PNG',
    x + (width - imageWidth) / 2,
    imageTop,
    imageWidth,
    imageWidth * ratio,
    undefined,
    'FAST',
  );
  // Légende : barres Monte Carlo, courbe Gauss pointillée, trait de l'échéance.
  let legendX = x + 5;
  const item = (label: string, draw: (lx: number) => void): void => {
    draw(legendX);
    write(doc, label, legendX + 6, legendY - 1.3, { size: 7.5, color: TEXT_TINTED });
    legendX += 6 + textWidth(doc, label, 7.5, false) + 6;
  };
  item(report.chartLegend.monteCarlo, (lx) => {
    doc.setFillColor(POINT);
    doc.rect(lx, legendY - 1.2, 4, 2.6, 'F');
  });
  item(report.chartLegend.gauss, (lx) => {
    doc.setDrawColor(CAVALIER);
    doc.setLineWidth(0.6);
    doc.setLineDashPattern([1.2, 0.8], 0);
    doc.line(lx, legendY + 0.1, lx + 4.5, legendY + 0.1);
    doc.setLineDashPattern([], 0);
  });
  item(report.chartLegend.deadline, (lx) => {
    doc.setDrawColor(VIOLINE);
    doc.setLineWidth(0.5);
    doc.line(lx + 2, legendY - 1.5, lx + 2, legendY + 1.7);
  });
}

function drawHypotheses(
  doc: jsPDF,
  report: ForecastReport,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  doc.setDrawColor(BLE);
  doc.setLineWidth(0.3);
  doc.setFillColor(CREME);
  doc.roundedRect(x, y, width, height, 2.5, 2.5, 'FD');
  write(doc, report.hypothesesTitle, x + 4, y + 3, { size: 9, color: VIOLINE, bold: true });
  const size = 8.5;
  const step = lineHeight(size);
  let lineY = y + 9;
  for (const hypothesis of report.hypotheses) {
    const wrapped = lines(doc, hypothesis, width - 8, size);
    write(doc, wrapped, x + 4, lineY, { size, color: TEXT });
    lineY += wrapped.length * step + 1;
  }
  lineY += 1;
  if (report.modifiedParameters.length === 0) {
    write(doc, report.defaultParameters, x + 4, lineY, { size, color: TEXT, bold: true });
    return;
  }
  // Paramètres modifiés : chacun avec sa valeur par défaut, en rouge foncé (INV-5).
  write(doc, report.modifiedParametersTitle, x + 4, lineY, {
    size,
    color: MONTE_CARLO_TEXT,
    bold: true,
  });
  lineY += step + 0.5;
  for (const parameter of report.modifiedParameters) {
    const text = `${parameter.name} : ${parameter.value} (défaut ${parameter.defaultValue})`;
    const wrapped = lines(doc, text, width - 8, size, true);
    write(doc, wrapped, x + 4, lineY, { size, color: MONTE_CARLO_TEXT, bold: true });
    lineY += wrapped.length * step + 0.5;
  }
}

/** Style commun des tableaux du détail. */
function tableOptions(startY: number, willDrawPage: () => void): Partial<UserOptions> {
  return {
    startY,
    theme: 'plain',
    margin: { top: DETAIL_TOP, bottom: PAGE_HEIGHT - CONTENT_BOTTOM, left: MARGIN, right: MARGIN },
    showHead: 'everyPage',
    willDrawPage,
    styles: {
      font: FONT,
      fontSize: 8.5,
      textColor: TEXT,
      cellPadding: { top: 1.3, bottom: 1.3, left: 2, right: 2 },
      lineColor: BLE,
      lineWidth: { bottom: 0.25 },
    },
    headStyles: {
      fontStyle: 'bold',
      fontSize: 8,
      textColor: VIOLINE,
      lineColor: SABLE,
      lineWidth: { bottom: 0.5 },
    },
  };
}

/** Pages de détail : comparaison, historique, saisies ignorées, puis US de la cible. */
function drawDetail(doc: jsPDF, report: ForecastReport, autoTable: AutoTable): void {
  /** Pages qui ont déjà leur en-tête réduit. */
  const headed = new Set<number>();
  const newPage = (): void => {
    doc.addPage();
    headed.add(doc.getNumberOfPages());
    drawHeader(doc, report, false);
  };
  /** Page ajoutée par jspdf-autotable : son en-tête avant les lignes du tableau. */
  const willDrawPage = (): void => {
    const page = doc.getCurrentPageInfo().pageNumber;
    if (!headed.has(page)) {
      headed.add(page);
      drawHeader(doc, report, false);
    }
  };
  newPage();
  let y = DETAIL_TOP;
  const finalY = (): number =>
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  /** Titre de section ; une nouvelle page si le titre resterait seul en bas de page. */
  const section = (title: string): void => {
    if (y + 22 > CONTENT_BOTTOM) {
      newPage();
      y = DETAIL_TOP;
    }
    write(doc, title, MARGIN, y, { size: 10, color: VIOLINE, bold: true });
    y += 5.5;
  };

  // Comparaison des cibles : la cible du PDF surlignée (`ligne-cible-active`).
  section(report.comparisonTitle);
  const activeIndex = report.comparison.findIndex((row) => row.active);
  autoTable(doc, {
    ...tableOptions(y, willDrawPage),
    head: [report.comparisonHeaders.map(pdfText)],
    body: report.comparison.map((row) =>
      [row.target, row.points, row.p85, row.monteCarloChances, row.gaussChances].map(pdfText),
    ),
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right', textColor: MONTE_CARLO_TEXT, fontStyle: 'bold' },
      4: { halign: 'right', textColor: CAVALIER, fontStyle: 'bold' },
    },
    didParseCell: (data: CellHookData) => {
      if (data.section === 'head' && data.column.index > 0) {
        data.cell.styles.halign = 'right';
      }
      if (data.section === 'body' && data.row.index === activeIndex) {
        data.cell.styles.fillColor = ROSE;
        if (data.column.index === 0) {
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    didDrawCell: (data: CellHookData) => {
      if (data.section === 'body' && data.row.index === activeIndex && data.column.index === 0) {
        doc.setFillColor(CAVALIER);
        doc.rect(data.cell.x, data.cell.y, 1.4, data.cell.height, 'F');
      }
    },
  });
  y = finalY() + 6;

  // Historique de vélocité, du plus ancien au plus récent sprint.
  section(report.velocityTitle);
  for (let start = 0; start < report.velocity.length; start += VELOCITY_COLUMNS) {
    const values = report.velocity.slice(start, start + VELOCITY_COLUMNS);
    const options = tableOptions(y, willDrawPage);
    autoTable(doc, {
      ...options,
      tableWidth: (CONTENT_WIDTH / VELOCITY_COLUMNS) * values.length,
      head: [report.velocityHeaders.slice(start, start + values.length).map(pdfText)],
      body: [values.map(pdfText)],
      styles: { ...options.styles, halign: 'right' },
      headStyles: { ...options.headStyles, halign: 'right' },
    });
    y = finalY() + 2;
  }
  y += 4;

  // Saisies ignorées (calcul partiel seulement) : chacune avec sa raison (INV-11).
  if (report.ignored.length > 0) {
    section(report.ignoredTitle);
    autoTable(doc, {
      ...tableOptions(y, willDrawPage),
      head: [report.ignoredHeaders.map(pdfText)],
      body: report.ignored.map((row) => [pdfText(row.input), pdfText(row.reason)]),
      columnStyles: {
        0: { cellWidth: 28, fontStyle: 'bold', textColor: MONTE_CARLO_TEXT },
      },
    });
    y = finalY() + 6;
  }

  // US de la cible, dans l'ordre du backlog ; l'en-tête se répète à chaque page.
  section(report.storiesTitle);
  autoTable(doc, {
    ...tableOptions(y, willDrawPage),
    head: [report.storyHeaders.map(pdfText)],
    body: report.stories.map((row) =>
      [row.number, row.title, row.points, row.priority].map(pdfText),
    ),
    columnStyles: {
      0: { cellWidth: 20, textColor: CAVALIER, fontStyle: 'bold' },
      2: { cellWidth: 22, halign: 'right' },
      3: { cellWidth: 30 },
    },
    didParseCell: (data: CellHookData) => {
      if (data.section === 'head' && data.column.index === 2) {
        data.cell.styles.halign = 'right';
      }
    },
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}
