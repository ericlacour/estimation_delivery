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

/**
 * Une hypothèse de la page 1 (INV-6), et sa version abrégée quand elle en a une : l'encadré prend
 * la version abrégée si le texte complet n'y tient pas. Le jeton `PDF_PAGE` de la version abrégée
 * est remplacé par la page de l'historique de vélocité, où le détail est complet.
 */
export interface PdfHypothesis {
  readonly text: string;
  readonly abbreviated?: string;
}

/** Morceau d'une phrase : `strong` en gras, `alert` en gras et rouge foncé. */
export interface PdfTextPart {
  readonly text: string;
  readonly tone: 'plain' | 'strong' | 'alert';
}

/** Réponse et cartes de la page 1, sans annonce. */
export interface PdfForecastSummary {
  /** Réponse de Monte Carlo : le pourcentage, puis la suite de la phrase. */
  readonly answer: { readonly chances: string; readonly text: string };
  /** « 85 % de chances en 6 sprints, 50 % en 5 sprints · 12 US, 128 points · Monte Carlo, … ». */
  readonly answerDetail: string;
  readonly monteCarlo: PdfMethodCard;
  readonly gauss: PdfMethodCard;
}

/** Ligne du tableau de comparaison à l'annonce. */
export interface PdfAnnouncementRow {
  readonly label: string;
  readonly announcement: string;
  readonly today: string;
}

/** Comparaison à l'annonce, à la place de la réponse et des cartes (E07-REQ-19 à 21). */
export interface PdfAnnouncement {
  /** Phrase d'écart datée, avec les chances à l'annonce et aujourd'hui. */
  readonly answer: readonly PdfTextPart[];
  readonly detail: string;
  /** « Cible : 120 → 128 points, +1 US depuis l'annonce », ou `null`. */
  readonly targetGap: string | null;
  /** « 8 points faits hors cible depuis l'annonce · … », ou `null` (E07-REQ-37). */
  readonly outOfTarget: string | null;
  /** « Annonce · 14/11/2026 » et « Aujourd'hui ». */
  readonly headers: readonly [string, string];
  readonly rows: readonly PdfAnnouncementRow[];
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
  /** Page 1 sans annonce ; `null` pendant l'affinage. */
  readonly forecast: PdfForecastSummary | null;
  /** Page 1 pendant l'affinage ; `null` sans annonce. */
  readonly announcement: PdfAnnouncement | null;
  /**
   * Ligne de calcul partiel (INV-11), ou `null`. Le jeton `PDF_PAGE` y est remplacé par la page
   * des saisies ignorées.
   */
  readonly partialNotice: string | null;
  readonly chartTitle: string;
  readonly chartLegend: {
    readonly monteCarlo: string;
    readonly gauss: string;
    readonly deadline: string;
    /** « Sprints passés », ou `null` quand le graphique n'en a pas. */
    readonly pastSprints: string | null;
  };
  readonly hypothesesTitle: string;
  /** Une hypothèse par ligne (INV-6). */
  readonly hypotheses: readonly PdfHypothesis[];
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

/**
 * Jeton du numéro de page dans les textes du rapport : `ui` écrit « voir le détail page
 * ${PDF_PAGE} », `export` le remplace par la page où le détail tombe vraiment.
 */
export const PDF_PAGE = '{page}';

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
  [/\u2192/g, '->'],
  // Tout autre caractère hors Latin-1.
  [/[^\x20-\x7e\xa0-\xff\n]/gu, '?'],
];

/**
 * Texte pour Helvetica, police standard du PDF limitée au Latin-1 (AD-12) : lettres décomposées
 * recomposées (NFC, un « é » collé depuis macOS reste un « é »), espaces insécables en espaces
 * normales, tirets, apostrophes et flèches typographiques en ASCII, tout autre caractère hors Latin-1 en
 * « ? ».
 */
export function pdfText(text: string): string {
  let result = text.normalize('NFC');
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

/** jsPDF et jspdf-autotable, une fois chargés. */
export interface PdfLibraries {
  readonly JsPdf: typeof jsPDF;
  readonly autoTable: AutoTable;
}

/** Chargement des bibliothèques du PDF ; remplaçable dans les tests. */
export type PdfLibraryLoader = () => Promise<PdfLibraries>;

/**
 * Raison donnée au PO quand le code de l'export ne se charge plus : un onglet ouvert avant un
 * déploiement demande un chunk qui n'existe plus (INV-11, en français, sans l'URL).
 */
export const PDF_TOOL_UPDATED = "l'outil a été mis à jour : rechargez la page";

/** Modules de jsPDF et de jspdf-autotable, chargés à la demande (AD-12). */
function importPdfModules(): Promise<[typeof import('jspdf'), typeof import('jspdf-autotable')]> {
  return Promise.all([import('jspdf'), import('jspdf-autotable')]);
}

/**
 * Charge jsPDF et jspdf-autotable au premier export (AD-12). Un chargement refusé devient
 * `PDF_TOOL_UPDATED` ; l'erreur du navigateur reste en `cause`.
 */
export async function loadPdfLibraries(
  importModules: typeof importPdfModules = importPdfModules,
): Promise<PdfLibraries> {
  let modules: Awaited<ReturnType<typeof importPdfModules>>;
  try {
    modules = await importModules();
  } catch (error) {
    throw new Error(PDF_TOOL_UPDATED, { cause: error });
  }
  const [{ jsPDF: JsPdf }, { autoTable }] = modules;
  return { JsPdf, autoTable };
}

/** Pages où tombent les détails auxquels la page 1 renvoie. */
interface DetailPages {
  /** Page du titre de l'historique de vélocité. */
  readonly velocity: number;
  /** Page du titre des saisies ignorées (la page de l'historique sans calcul partiel). */
  readonly ignored: number;
}

/**
 * Dessine le PDF du rapport : page 1 (synthèse), page 2 et suivantes (détail), puis « Page k / N »
 * sur chaque page. jsPDF et jspdf-autotable sont chargés à la demande (AD-12) ; le texte n'est
 * pas compressé, il reste sélectionnable.
 *
 * La page 1 renvoie au détail avant qu'il soit dessiné : le document est dessiné en supposant le
 * détail en page 2, puis redessiné une fois avec les pages relevées si elles diffèrent. La page 1
 * ne change pas la pagination du détail, qui commence toujours sur une nouvelle page. `chartPng` est
 * `null` pour une cible livrée : la page 1 n'a alors pas de graphique.
 */
export async function buildForecastPdf(
  report: ForecastReport,
  chartPng: string | null,
  load: PdfLibraryLoader = loadPdfLibraries,
): Promise<Blob> {
  const libraries = await load();
  const assumed: DetailPages = { velocity: 2, ignored: 2 };
  const first = drawDocument(libraries, report, chartPng, assumed);
  const { pages } = first;
  const doc =
    pages.velocity === assumed.velocity && pages.ignored === assumed.ignored
      ? first.doc
      : drawDocument(libraries, report, chartPng, pages).doc;
  return doc.output('blob');
}

function drawDocument(
  { JsPdf, autoTable }: PdfLibraries,
  report: ForecastReport,
  chartPng: string | null,
  references: DetailPages,
): { doc: jsPDF; pages: DetailPages } {
  const doc = new JsPdf({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: false });
  doc.setProperties({ title: pdfText(report.title), subject: pdfText(report.dateLabel) });
  // L'en-tête est dessiné en tête de chaque page : l'ordre de lecture suit l'ordre visuel.
  drawHeader(doc, report, true);
  drawSummary(doc, report, chartPng, references);
  const pages = drawDetail(doc, report, autoTable);
  // « Page k / N » et le pied, une fois le nombre de pages connu.
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    drawPageNumber(doc, page, pageCount);
    drawFooter(doc, report);
  }
  return { doc, pages };
}

/** Remplace le jeton `PDF_PAGE` par le numéro de page. */
function withPage(text: string, page: number): string {
  return text.split(PDF_PAGE).join(String(page));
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

/** Marque d'un texte coupé (REQ-07). */
const ELLIPSIS = '...';

/**
 * Lignes d'un texte coupé à la largeur donnée, `maxLines` au plus : si le texte ne tient pas, la
 * dernière ligne gardée finit par « ... », sans dépasser la largeur (REQ-07).
 */
function fitLines(
  doc: jsPDF,
  text: string,
  width: number,
  size: number,
  bold: boolean,
  maxLines: number,
): string[] {
  const all = lines(doc, text, width, size, bold);
  if (all.length <= maxLines) {
    return all;
  }
  const kept = all.slice(0, Math.max(maxLines, 1));
  kept[kept.length - 1] = withEllipsis(doc, kept[kept.length - 1], width, size, bold);
  return kept;
}

/** La ligne, raccourcie s'il le faut pour finir par « ... » dans la largeur donnée. */
function withEllipsis(
  doc: jsPDF,
  line: string,
  width: number,
  size: number,
  bold: boolean,
): string {
  let kept = line.trimEnd();
  while (kept.length > 0 && textWidth(doc, `${kept}${ELLIPSIS}`, size, bold) > width) {
    kept = kept.slice(0, -1).trimEnd();
  }
  return `${kept}${ELLIPSIS}`;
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
  const title = fitLines(doc, report.title, titleWidth, size, true, 2);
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

/**
 * Page 1 : réponse, calcul partiel, cartes des méthodes, graphique et hypothèses ; pendant
 * l'affinage, la comparaison à l'annonce remplace la réponse et les cartes (E07-REQ-19, 21).
 */
function drawSummary(
  doc: jsPDF,
  report: ForecastReport,
  chartPng: string | null,
  references: DetailPages,
): void {
  const { announcement, forecast } = report;
  let y = 31;
  if (announcement) {
    y = drawGapAnswer(doc, announcement, y);
  } else if (forecast) {
    y = drawAnswer(doc, forecast, y);
  }
  if (report.partialNotice) {
    y = drawPartialNotice(doc, withPage(report.partialNotice, references.ignored), y);
  }
  if (announcement) {
    y = drawGapNotes(doc, announcement, y);
  } else if (forecast) {
    y = drawMethodCards(doc, forecast, y);
  }

  // À gauche, le tableau de l'affinage puis le graphique ; à droite, les hypothèses.
  const chartY = announcement ? drawGapTable(doc, announcement, y) + 3 : y;
  if (chartPng !== null) {
    drawChart(doc, report, chartPng, MARGIN, chartY, CHART_WIDTH, CONTENT_BOTTOM - chartY);
  }
  const hypothesesX = MARGIN + CHART_WIDTH + COLUMN_GAP;
  drawHypotheses(doc, report, references, {
    x: hypothesesX,
    y,
    width: PAGE_WIDTH - MARGIN - hypothesesX,
    height: CONTENT_BOTTOM - y,
  });
}

/** Fond crème et filet rouge de la réponse. */
function drawAnswerFrame(doc: jsPDF, y: number, height: number): void {
  doc.setFillColor(CREME);
  doc.roundedRect(MARGIN, y, CONTENT_WIDTH, height, 2.5, 2.5, 'F');
  doc.setFillColor(POINT);
  doc.rect(MARGIN, y, 1.8, height, 'F');
}

/** Réponse sans annonce ; rend le haut de ce qui suit, comme les fonctions de dessin suivantes. */
function drawAnswer(doc: jsPDF, report: PdfForecastSummary, y: number): number {
  // Réponse, issue de Monte Carlo : le pourcentage en rouge foncé, la suite en Violine.
  const answerHeight = 19;
  drawAnswerFrame(doc, y, answerHeight);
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
  write(
    doc,
    fitLines(doc, report.answerDetail, CONTENT_WIDTH - 10, 9.5, false, 1),
    MARGIN + 6,
    y + 12,
    {
      size: 9.5,
      color: TEXT_DISCREET,
    },
  );
  return y + answerHeight + 3;
}

/** Calcul partiel (INV-11) : ligne `alerte-erreur` sous la réponse. */
function drawPartialNotice(doc: jsPDF, notice: string, y: number): number {
  drawStrip(doc, notice, y, {
    height: 7,
    background: DANGER_PALE,
    rule: POINT,
    color: MONTE_CARLO_TEXT,
  });
  return y + 10;
}

/** Une ligne en gras sur toute la largeur, filet de couleur à gauche. */
function drawStrip(
  doc: jsPDF,
  text: string,
  y: number,
  style: { height: number; background: string; rule: string; color: string },
): void {
  doc.setFillColor(style.background);
  doc.roundedRect(MARGIN, y, CONTENT_WIDTH, style.height, 1.5, 1.5, 'F');
  doc.setFillColor(style.rule);
  doc.rect(MARGIN, y, 1.4, style.height, 'F');
  const textY = y + (style.height - 3.2) / 2;
  write(doc, fitLines(doc, text, CONTENT_WIDTH - 8, 9, true, 1), MARGIN + 5, textY, {
    size: 9,
    color: style.color,
    bold: true,
  });
}

/** Phrase d'écart sur deux lignes, plus petite s'il le faut, puis sa sous-ligne (E07-REQ-19). */
function drawGapAnswer(doc: jsPDF, announcement: PdfAnnouncement, y: number): number {
  const width = CONTENT_WIDTH - 11;
  let size = 14;
  let wrapped = wrapParts(doc, announcement.answer, width, size);
  while (wrapped.length > 2 && size > 9) {
    size -= 0.5;
    wrapped = wrapParts(doc, announcement.answer, width, size);
  }
  const step = lineHeight(size);
  const detailY = y + 4 + wrapped.length * step;
  const height = detailY - y + 6;
  drawAnswerFrame(doc, y, height);
  wrapped.forEach((line, index) => {
    for (const { text, tone, x } of line) {
      write(doc, text, MARGIN + 6 + x, y + 3 + index * step, {
        size,
        color: tone === 'alert' ? MONTE_CARLO_TEXT : VIOLINE,
        bold: tone !== 'plain',
      });
    }
  });
  write(doc, fitLines(doc, announcement.detail, width, 9.5, false, 1), MARGIN + 6, detailY, {
    size: 9.5,
    color: TEXT_DISCREET,
  });
  return y + height + 3;
}

/** Morceau d'une ligne et sa place, en mm depuis le début de la ligne. */
type PlacedPart = PdfTextPart & { readonly x: number };

/**
 * Phrase coupée aux espaces, chaque morceau gardant son style. Une espace insécable ne coupe pas :
 * « 64 % » reste entier.
 */
function wrapParts(
  doc: jsPDF,
  parts: readonly PdfTextPart[],
  width: number,
  size: number,
): PlacedPart[][] {
  const result: PlacedPart[][] = [[]];
  const space = textWidth(doc, ' ', size, false);
  let x = 0;
  for (const { text, tone } of parts) {
    const measure = (value: string): number => textWidth(doc, value, size, tone !== 'plain');
    let run = '';
    for (const word of text.split(' ')) {
      const longer = run === '' ? word : `${run} ${word}`;
      if (x + measure(longer) <= width || (run === '' && x === 0)) {
        run = longer;
        continue;
      }
      if (run !== '') {
        result[result.length - 1].push({ text: run, tone, x });
      }
      result.push([]);
      x = 0;
      run = word;
    }
    result[result.length - 1].push({ text: run, tone, x });
    x += measure(run) + space;
  }
  return result;
}

/** Écart de cible sur fond rose, travail hors cible sur filet sable, comme le bandeau de l'écran. */
function drawGapNotes(doc: jsPDF, announcement: PdfAnnouncement, y: number): number {
  let top = y;
  if (announcement.targetGap) {
    drawStrip(doc, announcement.targetGap, top, {
      height: 6,
      background: ROSE,
      rule: CAVALIER,
      color: CAVALIER,
    });
    top += 7.5;
  }
  if (announcement.outOfTarget) {
    drawStrip(doc, announcement.outOfTarget, top, {
      height: 6,
      background: CREME,
      rule: SABLE,
      color: TEXT_TINTED,
    });
    top += 7.5;
  }
  return top === y ? y : top + 1.5;
}

/** Tableau « Annonce » et « Aujourd'hui » (E07-REQ-21), dans la colonne de gauche ; rend son bas. */
function drawGapTable(doc: jsPDF, announcement: PdfAnnouncement, y: number): number {
  const rowHeight = 5.6;
  const height = (announcement.rows.length + 1) * rowHeight + 1.5;
  const labelWidth = 48;
  const columnWidth = (CHART_WIDTH - labelWidth - 4) / 2;
  const columns = [MARGIN + 4, MARGIN + 4 + labelWidth, MARGIN + 4 + labelWidth + columnWidth];
  doc.setDrawColor(BLE);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN, y, CHART_WIDTH, height, 2.5, 2.5, 'S');
  const cell = (text: string, column: number, top: number, strong: boolean): void => {
    const room = (column === 0 ? labelWidth : columnWidth) - 2;
    write(doc, fitLines(doc, text, room, 9, strong, 1), columns[column], top + 1.5, {
      size: 9,
      color: strong ? VIOLINE : TEXT_TINTED,
      bold: strong,
    });
  };
  let top = y + 0.5;
  announcement.headers.forEach((header, index) => cell(header, index + 1, top, true));
  for (const row of announcement.rows) {
    top += rowHeight;
    doc.setDrawColor(BLE);
    doc.setLineWidth(0.25);
    doc.line(MARGIN + 3, top, MARGIN + CHART_WIDTH - 3, top);
    cell(row.label, 0, top, false);
    cell(row.announcement, 1, top, false);
    cell(row.today, 2, top, true);
  }
  return y + height;
}

/** Deux cartes de méthode : Monte Carlo puis Gauss. */
function drawMethodCards(doc: jsPDF, report: PdfForecastSummary, y: number): number {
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
  return y + cardHeight + 4;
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
  // Le pourcentage, puis « de chances en … » : l'ordre de lecture suit l'ordre visuel.
  const chancesX = x + width - 5;
  const labelWidth = textWidth(doc, card.chancesLabel, 9, false);
  const chancesRight = chancesX - labelWidth - 1.5;
  // La suite du P85 tient à gauche des chances (REQ-03) : sur une ligne, sinon deux, sinon en
  // 8 pt, sinon coupée par « ... ».
  const labelX = x + 5 + p85Width;
  const labelRoom = chancesRight - textWidth(doc, card.chances, 14, true) - 3 - labelX;
  const p85Label = cardLabel(doc, card.p85Label, labelRoom);
  const labelTop = p85Label.lines.length === 1 ? y + 11.6 : y + 9.4;
  write(doc, p85Label.lines, labelX, labelTop, { size: p85Label.size, color: TEXT_DISCREET });
  write(doc, card.chances, chancesRight, y + 9.6, {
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

/** Suite du P85 dans la place donnée : 9 pt sur deux lignes au plus, puis 8 pt, puis « ... ». */
function cardLabel(doc: jsPDF, text: string, width: number): { lines: string[]; size: number } {
  for (const size of [9, 8]) {
    const wrapped = lines(doc, text, width, size);
    if (wrapped.length <= 2) {
      return { lines: wrapped, size };
    }
  }
  return { lines: fitLines(doc, text, width, 8, false, 2), size: 8 };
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
  // Trait de 1 mm, comme le trait épaissi du graphique (E08-REQ-18).
  item(report.chartLegend.deadline, (lx) => {
    doc.setDrawColor(VIOLINE);
    doc.setLineWidth(1);
    doc.line(lx + 2, legendY - 1.5, lx + 2, legendY + 1.7);
  });
  if (report.chartLegend.pastSprints !== null) {
    item(report.chartLegend.pastSprints, (lx) => {
      doc.setFillColor(CREME);
      doc.setDrawColor(SABLE);
      doc.setLineWidth(0.25);
      doc.rect(lx, legendY - 1.2, 4, 2.6, 'FD');
    });
  }
}

/** Rectangle de la page, en mm. */
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Un texte de l'encadré des hypothèses, déjà coupé en lignes. */
interface TextBlock {
  readonly lines: string[];
  readonly bold: boolean;
  readonly color: string;
  /** Espace sous le bloc, en mm. */
  readonly gapAfter: number;
}

/** Taille du texte des hypothèses. */
const HYPOTHESIS_SIZE = 8.5;

/**
 * Lignes au plus d'une hypothèse complète quand elle a une version abrégée : au-delà, un long
 * historique serait un mur de chiffres et prendrait la place des paramètres qu'E03 et E04
 * ajouteront ; la version abrégée renvoie à la page de détail (REQ-05).
 */
const MAX_FULL_HYPOTHESIS_LINES = 6;

/**
 * Encadré des hypothèses (INV-6), borné à son cadre (REQ-04) : le texte complet s'il tient,
 * sinon la version abrégée des hypothèses qui en ont une (l'historique renvoie à sa page de
 * détail, REQ-05), sinon coupé à la hauteur du cadre par « ... ». Les paramètres du modèle
 * (INV-5) gardent leur place sous les hypothèses.
 */
function drawHypotheses(
  doc: jsPDF,
  report: ForecastReport,
  references: DetailPages,
  box: Box,
): void {
  const { x, y, width, height } = box;
  doc.setDrawColor(BLE);
  doc.setLineWidth(0.3);
  doc.setFillColor(CREME);
  doc.roundedRect(x, y, width, height, 2.5, 2.5, 'FD');
  write(doc, report.hypothesesTitle, x + 4, y + 3, { size: 9, color: VIOLINE, bold: true });
  const size = HYPOTHESIS_SIZE;
  const step = lineHeight(size);
  const textWidth = width - 8;
  const top = y + 9;
  const room = y + height - 3 - top;

  const hypotheses = (abbreviate: boolean): TextBlock[] =>
    report.hypotheses.map((hypothesis) => {
      const full = lines(doc, hypothesis.text, textWidth, size);
      const short =
        hypothesis.abbreviated !== undefined &&
        (abbreviate || full.length > MAX_FULL_HYPOTHESIS_LINES);
      return {
        lines: short
          ? lines(doc, withPage(hypothesis.abbreviated!, references.velocity), textWidth, size)
          : full,
        bold: false,
        color: TEXT,
        gapAfter: 1,
      };
    });
  const parameters = parameterBlocks(doc, report, textWidth);
  // Un millimètre de plus entre les hypothèses et les paramètres.
  const parametersHeight = blocksHeight(parameters, step) + 1;

  let blocks = hypotheses(false);
  if (blocksHeight(blocks, step) + parametersHeight > room) {
    blocks = hypotheses(true);
  }
  /** Les hypothèses puis les paramètres, un millimètre de plus entre les deux. */
  const joined = (list: TextBlock[]): TextBlock[] => {
    const last = list.at(-1);
    return last === undefined
      ? parameters
      : [...list.slice(0, -1), { ...last, gapAfter: last.gapAfter + 1 }, ...parameters];
  };
  let all: TextBlock[];
  if (blocksHeight(blocks, step) + parametersHeight <= room) {
    all = joined(blocks);
  } else if (parametersHeight <= room) {
    all = joined(cutBlocks(doc, blocks, textWidth, room - parametersHeight, step));
  } else {
    all = cutBlocks(doc, joined(blocks), textWidth, room, step);
  }

  let lineY = top;
  for (const block of all) {
    write(doc, block.lines, x + 4, lineY, { size, color: block.color, bold: block.bold });
    lineY += block.lines.length * step + block.gapAfter;
  }
}

/**
 * Paramètres du modèle : « par défaut », ou chaque paramètre modifié avec sa valeur par défaut,
 * en rouge foncé (INV-5).
 */
function parameterBlocks(doc: jsPDF, report: ForecastReport, width: number): TextBlock[] {
  const size = HYPOTHESIS_SIZE;
  if (report.modifiedParameters.length === 0) {
    return [{ lines: [report.defaultParameters], bold: true, color: TEXT, gapAfter: 0 }];
  }
  return [
    {
      lines: [report.modifiedParametersTitle],
      bold: true,
      color: MONTE_CARLO_TEXT,
      gapAfter: 0.5,
    },
    ...report.modifiedParameters.map((parameter) => ({
      lines: lines(
        doc,
        `${parameter.name} : ${parameter.value} (défaut ${parameter.defaultValue})`,
        width,
        size,
        true,
      ),
      bold: true,
      color: MONTE_CARLO_TEXT,
      gapAfter: 0.5,
    })),
  ];
}

function blocksHeight(blocks: readonly TextBlock[], step: number): number {
  return blocks.reduce((total, block) => total + block.lines.length * step + block.gapAfter, 0);
}

/**
 * Les blocs coupés à la hauteur donnée : les lignes qui tiennent, la dernière gardée finissant
 * par « ... » (REQ-07).
 */
function cutBlocks(
  doc: jsPDF,
  blocks: readonly TextBlock[],
  width: number,
  height: number,
  step: number,
): TextBlock[] {
  const kept: TextBlock[] = [];
  let used = 0;
  for (const block of blocks) {
    const fitting = Math.max(0, Math.floor((height - used + 1e-6) / step));
    // Un bloc dont toutes les lignes tiennent est gardé entier, sans « ... » : seul son espace
    // après peut dépasser.
    if (fitting >= block.lines.length) {
      kept.push(block);
      used += blocksHeight([block], step);
      continue;
    }
    if (fitting > 0) {
      kept.push({ ...block, lines: block.lines.slice(0, fitting) });
    }
    const last = kept.at(-1);
    if (last) {
      const linesOfLast = [...last.lines];
      linesOfLast[linesOfLast.length - 1] = withEllipsis(
        doc,
        linesOfLast[linesOfLast.length - 1],
        width,
        HYPOTHESIS_SIZE,
        last.bold,
      );
      kept[kept.length - 1] = { ...last, lines: linesOfLast };
    }
    break;
  }
  return kept;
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

/**
 * Pages de détail : comparaison, historique, saisies ignorées, puis US de la cible. Rend les pages
 * de l'historique et des saisies ignorées, auxquelles la page 1 renvoie.
 */
function drawDetail(doc: jsPDF, report: ForecastReport, autoTable: AutoTable): DetailPages {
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
  const section = (title: string): number => {
    if (y + 22 > CONTENT_BOTTOM) {
      newPage();
      y = DETAIL_TOP;
    }
    write(doc, title, MARGIN, y, { size: 10, color: VIOLINE, bold: true });
    y += 5.5;
    return doc.getCurrentPageInfo().pageNumber;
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
  const velocityPage = section(report.velocityTitle);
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
  let ignoredPage = velocityPage;
  if (report.ignored.length > 0) {
    ignoredPage = section(report.ignoredTitle);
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
  return { velocity: velocityPage, ignored: ignoredPage };
}

function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}
