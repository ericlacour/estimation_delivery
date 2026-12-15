import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  LineController,
  LineElement,
  LinearScale,
  Plugin,
  PointElement,
  Tooltip,
} from 'chart.js';
import {
  ForecastResult,
  deadlineChancesLabel,
  formatFinePercent,
  formatChances,
  formatIsoDate,
  MAX_SPRINTS,
  formatSprintCount,
  formatSprintNumber,
  formatSprints,
  passedDeadlineText,
  pluralize,
} from '../../model';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
);

type HistogramType = 'bar' | 'line';

/** Couleurs de la charte OVIA (DESIGN.md) ; aucun bleu. */
const POINT = '#FF2822';
const POINT_FADED = 'rgba(255, 40, 34, 0.45)';
const CAVALIER = '#82072A';
const VIOLINE = '#511227';
const GRID = '#EFE5D6';
const TEXT_DISCREET = '#6B5A5F';
const TEXT_TINTED = '#4A3A3F';
const TEXT_FADED = '#8A7A7F';
const BLE = '#E2D3BF';
const CREME = '#FBF8F4';
const WHITE = '#FFFFFF';
const FONT_FAMILY = 'Aptos, "Aptos Display", Arial, Helvetica, sans-serif';
/** Résolution minimale du dessin (AD-3). */
const MIN_PIXEL_RATIO = 3;
/** Textes de l'image du PDF : lisibles une fois l'image réduite à 165 mm de large. */
const PDF_FONT_SCALE = 1.6;
/** Trait de l'échéance, en px à l'échelle 1 (E08-REQ-18 : 1,5 → 3). */
export const DEADLINE_LINE_WIDTH = 3;
/** Étiquette de l'échéance : graisse et taille en px à l'échelle 1 (E08-REQ-18). */
export const DEADLINE_LABEL_WEIGHT = 800;
export const DEADLINE_LABEL_SIZE = 13;

export interface ChartData {
  /** Étiquettes de l'axe : le nombre de sprints, ou « plus de 200 » au plafond. */
  readonly labels: string[];
  /** Nombre de sprints de chaque barre. */
  readonly sprints: number[];
  /** Part des tirages Monte Carlo finis en N sprints, en %. */
  readonly shares: number[];
  /** Probabilité Gauss F(N) − F(N − 1) de finir en N sprints, en %. */
  readonly gauss: number[];
  readonly colors: string[];
  readonly deadlineIndex: number;
  readonly deadline: number;
  /** Nombre de tirages arrêtés au plafond sans livrer la cible. */
  readonly cappedTrials: number;
  /** Probabilité Gauss 1 − F(plafond) de ne pas avoir livré au plafond. */
  readonly gaussBeyondCap: number;
  /**
   * Mention des tirages finis au-delà de l'axe, coupé au 99e percentile : « 0,4 % des tirages
   * au-delà de 12 sprints » ; `null` si aucun tirage ne le dépasse.
   */
  readonly beyondAxis: string | null;
  /**
   * Étiquette du trait d'échéance : « Échéance : 9 sprints » ; pendant l'affinage, au numéro de
   * l'annonce, « Échéance : sprint 9 » (E07-REQ-13).
   */
  readonly deadlineLabel: string;
  /** Sprints passés depuis l'annonce : zone crème sans barre ni courbe, de 1 à N (E07-REQ-12). */
  readonly pastSprints: number;
  /** Titre de l'axe des sprints : « Sprints depuis l'annonce du 14/11/2026 » pendant l'affinage. */
  readonly axisTitle: string;
}

/** Titre de l'axe hors affinage. */
const AXIS_TITLE = 'Nombre de sprints pour livrer la cible';

/**
 * Histogramme Monte Carlo : part des tirages finis en N sprints, barres Point, estompées au-delà
 * de l'échéance ; loi de Gauss en courbe pointillée Cavalier sur les mêmes sprints ; trait
 * Violine étiqueté à l'échéance. Seul module à importer Chart.js (AD-3).
 */
@Component({
  selector: 'app-histogram-chart',
  templateUrl: './histogram-chart.html',
})
export class HistogramChart {
  readonly result = input.required<ForecastResult>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart<HistogramType, number[], string> | null = null;

  /** Texte de remplacement chiffré du graphique. */
  protected readonly altText = computed(() => {
    const { monteCarlo, gauss, deadline, pastSprints, announcedOn } = this.result();
    const refining = announcedOn !== null;
    // Échéance de l'annonce atteinte ou passée : le texte remplace les chances (E07-REQ-36).
    const passed = passedDeadlineText(deadline, pastSprints);
    const chances = (share: number, p85: number, label: string) =>
      passed ?? `${formatChances(share, p85 > deadline)} de chances${label}`;
    return (
      `Monte Carlo : P50 ${formatSprintCount(monteCarlo.p50, monteCarlo.cappedTrials)}, P85 ${formatSprintCount(monteCarlo.p85, monteCarlo.cappedTrials)}, ` +
      `${chances(monteCarlo.chancesWithinDeadline, monteCarlo.p85, ` ${deadlineChancesLabel(deadline, refining)}`)}. ` +
      `Loi de Gauss : P50 ${formatSprintCount(gauss.p50, gauss.p50Capped)}, P85 ${formatSprintCount(gauss.p85, gauss.p85Capped)}, ` +
      `${chances(gauss.chancesWithinDeadline, gauss.p85, '')}.` +
      (this.data().beyondAxis ? ` ${this.data().beyondAxis}.` : '') +
      (refining
        ? ` Sprints comptés depuis l'annonce ; ${pluralize(pastSprints, 'sprint passé', 'sprints passés')}.`
        : '')
    );
  });

  private readonly data = computed<ChartData>(() => toChartData(this.result()));

  constructor() {
    afterNextRender(() => {
      const reducedMotion =
        typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.chart = new Chart(
        this.canvas().nativeElement,
        histogramConfiguration(this.data(), {
          responsive: true,
          animation: !reducedMotion,
          devicePixelRatio: Math.max(MIN_PIXEL_RATIO, globalThis.devicePixelRatio ?? 1),
          sprintsOf: (item) => this.sprintsOf(item),
        }),
      );
    });
    effect(() => {
      const data = this.data();
      const chart = this.chart;
      if (!chart) {
        return;
      }
      chart.data.labels = data.labels;
      chart.data.datasets[0].data = data.shares;
      chart.data.datasets[0].backgroundColor = data.colors;
      chart.data.datasets[1].data = data.gauss;
      const xTitle = chart.options.scales?.['x']?.title;
      if (xTitle) {
        xTitle.text = data.axisTitle;
      }
      deadlineOf.set(chart, data);
      chart.update('none');
    });
    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }

  /**
   * Nombre de sprints du point survolé. La barre du plafond mélange « en 200 sprints » et « au-delà » :
   * chaque méthode y dit « 200 sprints ou plus » dès qu'une part de sa barre est au-delà (Monte
   * Carlo : tirages arrêtés ; Gauss : 1 − F(plafond) > 0), sinon « 200 sprints ».
   */
  private sprintsOf(item: { datasetIndex: number; dataIndex: number }): string {
    const data = this.data();
    const sprints = data.sprints[item.dataIndex];
    if (sprints < MAX_SPRINTS) {
      return formatSprints(sprints);
    }
    const beyond = item.datasetIndex === 0 ? data.cappedTrials > 0 : data.gaussBeyondCap > 0;
    return beyond ? `${formatSprints(sprints)} ou plus` : formatSprints(sprints);
  }
}

/** Options du dessin : à l'écran, ou en image pour le PDF. */
export interface HistogramOptions {
  /** Taille suivant le conteneur (écran), ou fixée par le canevas (image). */
  readonly responsive: boolean;
  readonly animation: boolean;
  readonly devicePixelRatio: number;
  /** Agrandissement des textes : l'image du PDF est réduite à l'impression. */
  readonly fontScale?: number;
  /** Nombre de sprints du point survolé, pour l'infobulle. */
  readonly sprintsOf?: (item: { datasetIndex: number; dataIndex: number }) => string;
}

/**
 * Configuration Chart.js de l'histogramme, partagée par le composant et l'image du PDF : barres
 * Monte Carlo, courbe Gauss pointillée, trait de l'échéance.
 */
export function histogramConfiguration(
  data: ChartData,
  options: HistogramOptions,
): ChartConfiguration<HistogramType, number[], string> {
  const scale = options.fontScale ?? 1;
  const sprintsOf =
    options.sprintsOf ??
    ((item: { dataIndex: number }) => formatSprints(data.sprints[item.dataIndex]));
  return {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        {
          type: 'bar',
          label: 'Monte Carlo',
          data: data.shares,
          backgroundColor: data.colors,
          borderRadius: 4,
          maxBarThickness: 34 * scale,
          // Dessinées en premier : la courbe Gauss passe au-dessus.
          order: 2,
        },
        {
          type: 'line',
          label: 'Loi de Gauss',
          data: data.gauss,
          borderColor: CAVALIER,
          backgroundColor: CAVALIER,
          borderDash: [6 * scale, 4 * scale],
          borderWidth: 2.5 * scale,
          pointRadius: 4 * scale,
          pointStyle: 'rectRot',
          // Segments droits : des probabilités par sprint entier, sans lissage qui dépasse.
          tension: 0,
          order: 1,
        },
      ],
    },
    plugins: [deadlinePlugin(data, scale)],
    options: {
      responsive: options.responsive,
      maintainAspectRatio: false,
      devicePixelRatio: options.devicePixelRatio,
      animation: options.animation ? { duration: 220 } : false,
      layout: { padding: { top: 22 * scale, right: 8 * scale } },
      font: { family: FONT_FAMILY },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => sprintsOf(items[0]),
            label: (item) => {
              const share = `${String(item.parsed.y).replace('.', ',')}\u00a0%`;
              const sprints = sprintsOf(item);
              return item.datasetIndex === 0
                ? `Monte Carlo : ${share} des tirages finissent en ${sprints}`
                : `Loi de Gauss : ${share} de chances de finir en ${sprints}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            // Numéros des sprints passés estompés (E07-REQ-12).
            color: (context) => {
              const current = deadlineOf.get(context.chart) ?? data;
              return current.sprints[context.index] <= current.pastSprints
                ? TEXT_FADED
                : TEXT_TINTED;
            },
            font: { family: FONT_FAMILY, size: 12 * scale },
          },
          title: {
            display: true,
            text: data.axisTitle,
            color: TEXT_DISCREET,
            font: { family: FONT_FAMILY, size: 12 * scale },
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: GRID },
          border: { display: false },
          ticks: {
            color: TEXT_DISCREET,
            font: { family: FONT_FAMILY, size: 11 * scale },
            callback: (value) => `${value}\u00a0%`,
          },
        },
      },
    },
  };
}

/**
 * Image PNG de l'histogramme pour le PDF (AD-3, AD-12) : canevas détaché, sans animation, dessiné
 * avec `devicePixelRatio` 3, puis libéré. Rend une URL `data:image/png`.
 */
export function renderHistogramPng(
  document: Document,
  result: ForecastResult,
  widthPx: number,
  heightPx: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const chart = new Chart(
    canvas,
    histogramConfiguration(toChartData(result), {
      responsive: false,
      animation: false,
      devicePixelRatio: MIN_PIXEL_RATIO,
      fontScale: PDF_FONT_SCALE,
    }),
  );
  try {
    const image = chart.toBase64Image('image/png', 1);
    if (!image.startsWith('data:image/png')) {
      throw new Error("le graphique n'a pas pu être dessiné");
    }
    return image;
  } finally {
    chart.destroy();
  }
}

/** Données de l'échéance en cours, lues par le greffon à chaque dessin. */
const deadlineOf = new WeakMap<Chart, ChartData>();

/**
 * Trait vertical Violine après la barre de l'échéance, avec son étiquette ; mention des tirages
 * au-delà de l'axe.
 */
function deadlinePlugin(initial: ChartData, scale = 1): Plugin<HistogramType> {
  return {
    id: 'deadlineMarker',
    /**
     * Zone des sprints passés (E07-REQ-12), sous les barres et la courbe : fond crème, bord Blé
     * pointillé, étiquetée « 3 sprints passés ». Dessinée dans le canevas, donc dans le PDF.
     */
    beforeDatasetsDraw(chart) {
      const data = deadlineOf.get(chart) ?? initial;
      const x = chart.scales['x'];
      const area = chart.chartArea;
      const last = data.sprints.findIndex((sprints) => sprints > data.pastSprints);
      if (!x || data.pastSprints <= 0 || data.labels.length === 0) {
        return;
      }
      // Dernière bande des sprints passés : celle avant le premier sprint à venir.
      const lastPast = last === -1 ? data.labels.length - 1 : last - 1;
      if (lastPast < 0) {
        return;
      }
      const band = data.labels.length > 1 ? x.getPixelForValue(1) - x.getPixelForValue(0) : 0;
      const left = x.getPixelForValue(0) - band / 2;
      const right = x.getPixelForValue(lastPast) + band / 2;
      const top = area.top - 14 * scale;
      const ctx = chart.ctx;
      ctx.save();
      ctx.fillStyle = CREME;
      ctx.fillRect(left, top, right - left, area.bottom - top);
      ctx.strokeStyle = BLE;
      ctx.lineWidth = 1 * scale;
      ctx.setLineDash([3 * scale, 3 * scale]);
      ctx.strokeRect(left, top, right - left, area.bottom - top);
      ctx.setLineDash([]);
      ctx.font = `${11 * scale}px ${FONT_FAMILY}`;
      ctx.fillStyle = TEXT_DISCREET;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        pluralize(data.pastSprints, 'sprint passé', 'sprints passés'),
        (left + right) / 2,
        area.top + 6 * scale,
      );
      ctx.restore();
    },
    afterDatasetsDraw(chart) {
      const data = deadlineOf.get(chart) ?? initial;
      const x = chart.scales['x'];
      const area = chart.chartArea;
      if (!x || data.labels.length === 0) {
        return;
      }
      const center = x.getPixelForValue(data.deadlineIndex);
      const band = data.labels.length > 1 ? x.getPixelForValue(1) - x.getPixelForValue(0) : 0;
      const lineX = center + band / 2;
      const label = data.deadlineLabel;
      const onLeft = lineX > area.left + area.width / 2;
      const ctx = chart.ctx;
      ctx.save();
      ctx.strokeStyle = VIOLINE;
      ctx.lineWidth = DEADLINE_LINE_WIDTH * scale;
      ctx.beginPath();
      ctx.moveTo(lineX, area.top - 14 * scale);
      ctx.lineTo(lineX, area.bottom);
      ctx.stroke();
      // Étiquette en gras sur un liseré blanc, comme la mention des tirages au-delà : elle se
      // détache des barres et de la courbe, à l'écran comme dans le PDF.
      const labelX = onLeft ? lineX - 7 * scale : lineX + 7 * scale;
      const labelY = area.top - 8 * scale;
      ctx.font = `${DEADLINE_LABEL_WEIGHT} ${DEADLINE_LABEL_SIZE * scale}px ${FONT_FAMILY}`;
      ctx.textAlign = onLeft ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4 * scale;
      ctx.strokeStyle = WHITE;
      ctx.strokeText(label, labelX, labelY);
      ctx.fillStyle = VIOLINE;
      ctx.fillText(label, labelX, labelY);
      // Mention des tirages au-delà de l'axe, en haut à droite du tracé, sur un liseré blanc
      // qui la détache des barres et de la courbe : dessinée dans le canevas, donc dans le PDF.
      if (data.beyondAxis) {
        ctx.font = `${11 * scale}px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4 * scale;
        ctx.strokeStyle = WHITE;
        ctx.strokeText(data.beyondAxis, area.right, area.top + 2 * scale);
        ctx.fillStyle = TEXT_DISCREET;
        ctx.fillText(data.beyondAxis, area.right, area.top + 2 * scale);
      }
      ctx.restore();
    },
  };
}

/** Seuil de F(n) jusqu'où l'axe montre la courbe Gauss : sa queue droite reste visible. */
const GAUSS_AXIS_LEVEL = 0.99;

/**
 * Percentile des tirages Monte Carlo où s'arrête l'axe (décision du PO du 2026-12-11) : de rares
 * tirages très longs, avec du feedback, ne tassent plus la partie utile du graphique.
 */
const MONTE_CARLO_AXIS_PERCENTILE = 0.99;

/**
 * Axe des sprints : du plus petit nombre tiré (ou de l'échéance, ou du P50 Gauss) moins un,
 * jusqu'au 99e percentile des tirages, à l'échéance, ou au premier n où F(n) ≥ 0,99 (à défaut
 * le plafond), plus un sprint de marge ; jamais au-delà du plafond. Les tirages finis plus loin
 * sont dits par une mention. La barre du plafond s'étiquette « plus de 200 » quand des tirages
 * s'y sont arrêtés.
 */
export function toChartData(result: ForecastResult): ChartData {
  const distribution = result.monteCarlo.distribution;
  const deadline = result.deadline;
  const pastSprints = result.pastSprints;
  const first = distribution.length > 0 ? distribution[0].sprints : deadline;
  const last =
    distribution.length > 0
      ? percentileOf(distribution, result.trials, MONTE_CARLO_AXIS_PERCENTILE)
      : deadline;
  const { gauss } = result;
  const cap = gauss.cumulative.length - 1;
  // Sprints passés depuis l'annonce : l'axe part du sprint 1, pour montrer leur zone (E07-REQ-12).
  const low = pastSprints > 0 ? 1 : Math.max(1, Math.min(first, deadline, gauss.p50) - 1);
  const high = Math.min(cap, Math.max(last, deadline, gaussAxisEnd(gauss)) + 1);
  const shares = new Map(distribution.map((bin) => [bin.sprints, bin.share]));
  const labels: string[] = [];
  const sprints: number[] = [];
  const values: number[] = [];
  const gaussValues: number[] = [];
  const colors: string[] = [];
  const cappedTrials = result.monteCarlo.cappedTrials;
  // Probabilité de finir en n sprints ; au plafond, toute la queue 1 − F(plafond − 1), comme la
  // barre Monte Carlo du plafond compte les tirages arrêtés.
  const gaussShare = (n: number) =>
    n === cap ? 1 - gauss.cumulative[cap - 1] : gauss.cumulative[n] - gauss.cumulative[n - 1];
  // Pendant l'affinage, l'axe porte des numéros de sprint de l'annonce (E07-REQ-13).
  const refining = result.announcedOn !== null;
  const beyond = distribution
    .filter((bin) => bin.sprints > high)
    .reduce((sum, bin) => sum + bin.share, 0);
  for (let n = low; n <= high; n++) {
    labels.push(formatSprintNumber(n, cappedTrials));
    sprints.push(n);
    values.push(Math.round((shares.get(n) ?? 0) * 1000) / 10);
    // Aucune courbe sur les sprints passés : la ligne y est coupée (E07-REQ-12).
    gaussValues.push(n <= pastSprints ? Number.NaN : Math.round(gaussShare(n) * 1000) / 10);
    colors.push(n <= deadline ? POINT : POINT_FADED);
  }
  return {
    labels,
    sprints,
    shares: values,
    gauss: gaussValues,
    colors,
    deadlineIndex: deadline - low,
    deadline,
    cappedTrials,
    gaussBeyondCap: gauss.beyondCap,
    beyondAxis:
      beyond > 0
        ? `${formatFinePercent(beyond)} des tirages au-delà ${refining ? `du sprint ${high}` : `de ${formatSprints(high)}`}`
        : null,
    deadlineLabel: refining
      ? `Échéance : sprint ${deadline}`
      : `Échéance : ${formatSprints(deadline)}`,
    pastSprints,
    axisTitle: !refining
      ? AXIS_TITLE
      : `Sprints depuis l'annonce du ${formatIsoDate(result.announcedOn)}`,
  };
}

/**
 * Valeur de rang ⌊p × N⌋ (bornée à N − 1) des tirages triés, lue sur la distribution, comme les
 * P50 et P85 du moteur : chaque part vaut un nombre entier de tirages sur N.
 */
function percentileOf(
  distribution: ForecastResult['monteCarlo']['distribution'],
  trials: number,
  p: number,
): number {
  const rank = Math.min(trials - 1, Math.floor(p * trials));
  let seen = 0;
  for (const bin of distribution) {
    seen += Math.round(bin.share * trials);
    if (seen > rank) {
      return bin.sprints;
    }
  }
  return distribution[distribution.length - 1].sprints;
}

/** Premier n où F(n) ≥ 0,99 ; à défaut le plafond, pour ne jamais couper la courbe. */
function gaussAxisEnd(gauss: ForecastResult['gauss']): number {
  const n = gauss.cumulative.findIndex((f, i) => i > 0 && f >= GAUSS_AXIS_LEVEL);
  return n > 0 ? n : gauss.cumulative.length - 1;
}
