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
  formatPercent,
  formatSprintCount,
  formatSprints,
  gaussCapFlag,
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
const FONT_FAMILY = 'Aptos, "Aptos Display", Arial, Helvetica, sans-serif';
/** Résolution minimale du dessin (AD-3). */
const MIN_PIXEL_RATIO = 3;

export interface ChartData {
  readonly labels: string[];
  /** Part des tirages Monte Carlo finis en N sprints, en %. */
  readonly shares: number[];
  /** Probabilité Gauss F(N) − F(N − 1) de finir en N sprints, en %. */
  readonly gauss: number[];
  readonly colors: string[];
  readonly deadlineIndex: number;
  readonly deadline: number;
  /** Nombre de tirages arrêtés au plafond sans livrer la cible. */
  readonly cappedTrials: number;
  /** Probabilité Gauss de ne pas avoir livré au plafond. */
  readonly gaussBeyondCap: number;
}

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
    const { monteCarlo, gauss, deadline } = this.result();
    return (
      `Monte Carlo : P50 ${formatSprintCount(monteCarlo.p50, monteCarlo.cappedTrials)}, P85 ${formatSprintCount(monteCarlo.p85, monteCarlo.cappedTrials)}, ` +
      `${formatPercent(monteCarlo.chancesWithinDeadline)} de chances en ${formatSprints(deadline)}. ` +
      `Loi de Gauss : P50 ${formatSprintCount(gauss.p50, gaussCapFlag(gauss.cumulative, 0.5))}, P85 ${formatSprintCount(gauss.p85, gaussCapFlag(gauss.cumulative, 0.85))}, ` +
      `${formatPercent(gauss.chancesWithinDeadline)} de chances.`
    );
  });

  private readonly data = computed<ChartData>(() => toChartData(this.result()));

  constructor() {
    afterNextRender(() => {
      this.chart = new Chart(this.canvas().nativeElement, this.configuration(this.data()));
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
      deadlineOf.set(chart, data);
      chart.update('none');
    });
    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }

  /** Indicateur de plafond de la méthode du point survolé, pour « plus de 200 sprints ». */
  private capOf(item: { datasetIndex: number }): number {
    const data = this.data();
    return item.datasetIndex === 0 ? data.cappedTrials : data.gaussBeyondCap > 0 ? 1 : 0;
  }

  private configuration(data: ChartData): ChartConfiguration<HistogramType, number[], string> {
    const reducedMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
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
            maxBarThickness: 34,
            // Dessinées en premier : la courbe Gauss passe au-dessus.
            order: 2,
          },
          {
            type: 'line',
            label: 'Loi de Gauss',
            data: data.gauss,
            borderColor: CAVALIER,
            backgroundColor: CAVALIER,
            borderDash: [6, 4],
            borderWidth: 2.5,
            pointRadius: 4,
            pointStyle: 'rectRot',
            tension: 0.35,
            order: 1,
          },
        ],
      },
      plugins: [deadlinePlugin(data)],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        devicePixelRatio: Math.max(MIN_PIXEL_RATIO, globalThis.devicePixelRatio ?? 1),
        animation: reducedMotion ? false : { duration: 220 },
        layout: { padding: { top: 22, right: 8 } },
        font: { family: FONT_FAMILY },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => formatSprintCount(Number(items[0].label), this.capOf(items[0])),
              label: (item) => {
                const share = `${String(item.parsed.y).replace('.', ',')}\u00a0%`;
                const sprints = formatSprintCount(Number(item.label), this.capOf(item));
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
            ticks: { color: TEXT_TINTED, font: { family: FONT_FAMILY, size: 12 } },
            title: {
              display: true,
              text: 'Nombre de sprints pour livrer la cible',
              color: TEXT_DISCREET,
              font: { family: FONT_FAMILY, size: 12 },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: GRID },
            border: { display: false },
            ticks: {
              color: TEXT_DISCREET,
              font: { family: FONT_FAMILY, size: 11 },
              callback: (value) => `${value}\u00a0%`,
            },
          },
        },
      },
    };
  }
}

/** Données de l'échéance en cours, lues par le greffon à chaque dessin. */
const deadlineOf = new WeakMap<Chart, ChartData>();

/** Trait vertical Violine après la barre de l'échéance, avec son étiquette. */
function deadlinePlugin(initial: ChartData): Plugin<HistogramType> {
  return {
    id: 'deadlineMarker',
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
      const label = `Échéance : ${formatSprints(data.deadline)}`;
      const onLeft = lineX > area.left + area.width / 2;
      const ctx = chart.ctx;
      ctx.save();
      ctx.strokeStyle = VIOLINE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lineX, area.top - 14);
      ctx.lineTo(lineX, area.bottom);
      ctx.stroke();
      ctx.fillStyle = VIOLINE;
      ctx.font = `700 12px ${FONT_FAMILY}`;
      ctx.textAlign = onLeft ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, onLeft ? lineX - 6 : lineX + 6, area.top - 8);
      ctx.restore();
    },
  };
}

/**
 * Axe des sprints : du plus petit nombre tiré (ou de l'échéance) moins un, jusqu'au plus grand
 * (ou à l'échéance) plus un.
 */
export function toChartData(result: ForecastResult): ChartData {
  const distribution = result.monteCarlo.distribution;
  const deadline = result.deadline;
  const first = distribution.length > 0 ? distribution[0].sprints : deadline;
  const last = distribution.length > 0 ? distribution[distribution.length - 1].sprints : deadline;
  const { gauss } = result;
  const low = Math.max(1, Math.min(first, deadline, gauss.p50) - 1);
  const high = Math.max(last, deadline, gauss.p85) + 1;
  const shares = new Map(distribution.map((bin) => [bin.sprints, bin.share]));
  const labels: string[] = [];
  const values: number[] = [];
  const gaussValues: number[] = [];
  const colors: string[] = [];
  const cap = gauss.cumulative.length - 1;
  // Probabilité de finir en n sprints ; au plafond, toute la queue 1 − F(plafond − 1), comme la
  // barre Monte Carlo du plafond compte les tirages arrêtés ; 0 au-delà.
  const gaussShare = (n: number) =>
    n > cap
      ? 0
      : n === cap
        ? 1 - gauss.cumulative[cap - 1]
        : gauss.cumulative[n] - gauss.cumulative[n - 1];
  for (let n = low; n <= high; n++) {
    labels.push(String(n));
    values.push(Math.round((shares.get(n) ?? 0) * 1000) / 10);
    gaussValues.push(Math.round(gaussShare(n) * 1000) / 10);
    colors.push(n <= deadline ? POINT : POINT_FADED);
  }
  return {
    labels,
    shares: values,
    gauss: gaussValues,
    colors,
    deadlineIndex: deadline - low,
    deadline,
    cappedTrials: result.monteCarlo.cappedTrials,
    gaussBeyondCap: gauss.beyondCap,
  };
}
