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
  LinearScale,
  Plugin,
  Tooltip,
} from 'chart.js';
import { ForecastResult, MAX_SPRINTS } from '../../model';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

/** Couleurs de la charte OVIA (DESIGN.md) ; aucun bleu. */
const POINT = '#FF2822';
const POINT_FADED = 'rgba(255, 40, 34, 0.45)';
const VIOLINE = '#511227';
const GRID = '#EFE5D6';
const TEXT_DISCREET = '#6B5A5F';
const TEXT_TINTED = '#4A3A3F';
const FONT_FAMILY = 'Aptos, "Aptos Display", Arial, Helvetica, sans-serif';
/** Résolution minimale du dessin (AD-3). */
const MIN_PIXEL_RATIO = 3;

interface ChartData {
  readonly labels: string[];
  readonly shares: number[];
  readonly colors: string[];
  readonly deadlineIndex: number;
  readonly deadline: number;
  /** Des tirages ont été arrêtés au plafond sans livrer la cible. */
  readonly capped: boolean;
}

/**
 * Histogramme Monte Carlo : part des tirages finis en N sprints, barres Point, estompées au-delà
 * de l'échéance, trait Violine étiqueté à l'échéance. Seul module à importer Chart.js (AD-3).
 */
@Component({
  selector: 'app-histogram-chart',
  templateUrl: './histogram-chart.html',
})
export class HistogramChart {
  readonly result = input.required<ForecastResult>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart<'bar', number[], string> | null = null;

  /** Texte de remplacement chiffré du graphique. */
  protected readonly altText = computed(() => {
    const { monteCarlo, deadline } = this.result();
    const capped = monteCarlo.cappedTrials > 0;
    return (
      `P50 : ${sprints(monteCarlo.p50, capped)}, P85 : ${sprints(monteCarlo.p85, capped)}, ` +
      `${percentText(monteCarlo.chancesWithinDeadline)} de chances en ${sprints(deadline)}`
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
      deadlineOf.set(chart, data);
      chart.update('none');
    });
    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }

  private configuration(data: ChartData): ChartConfiguration<'bar', number[], string> {
    const reducedMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      type: 'bar',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: 'Monte Carlo',
            data: data.shares,
            backgroundColor: data.colors,
            borderRadius: 4,
            maxBarThickness: 34,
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
              title: (items) => sprints(Number(items[0].label), this.data().capped),
              label: (item) =>
                `${String(item.parsed.y).replace('.', ',')}\u00a0% des tirages finissent en ${sprints(Number(item.label), this.data().capped)}`,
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
function deadlinePlugin(initial: ChartData): Plugin<'bar'> {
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
      const label = `Échéance : ${sprints(data.deadline)}`;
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
function toChartData(result: ForecastResult): ChartData {
  const distribution = result.monteCarlo.distribution;
  const deadline = result.deadline;
  const first = distribution.length > 0 ? distribution[0].sprints : deadline;
  const last = distribution.length > 0 ? distribution[distribution.length - 1].sprints : deadline;
  const low = Math.max(1, Math.min(first, deadline) - 1);
  const high = Math.max(last, deadline) + 1;
  const shares = new Map(distribution.map((bin) => [bin.sprints, bin.share]));
  const labels: string[] = [];
  const values: number[] = [];
  const colors: string[] = [];
  for (let n = low; n <= high; n++) {
    labels.push(String(n));
    values.push(Math.round((shares.get(n) ?? 0) * 1000) / 10);
    colors.push(n <= deadline ? POINT : POINT_FADED);
  }
  return {
    labels,
    shares: values,
    colors,
    deadlineIndex: deadline - low,
    deadline,
    capped: result.monteCarlo.cappedTrials > 0,
  };
}

/** « 6 sprints » ; au plafond, avec des tirages arrêtés, « plus de 200 sprints ». */
function sprints(count: number, capped = false): string {
  if (capped && count >= MAX_SPRINTS) {
    return `plus de ${MAX_SPRINTS} sprints`;
  }
  return `${count} ${count >= 2 ? 'sprints' : 'sprint'}`;
}

/** Même règle que l'écran : « > 99 % » et « < 1 % » pour les parts presque certaines ou nulles. */
function percentText(share: number): string {
  if (share > 0.99 && share < 1) {
    return '>\u00a099\u00a0%';
  }
  if (share > 0 && share < 0.01) {
    return '<\u00a01\u00a0%';
  }
  return `${Math.round(share * 100)}\u00a0%`;
}
