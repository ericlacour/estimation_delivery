import { TestBed } from '@angular/core/testing';
import { Chart } from 'chart.js';
import { ForecastResult, MAX_SPRINTS } from '../../model';
import { HistogramChart, toChartData } from './histogram-chart';

const EXAMPLE_HISTORY = [28, 35, 22, 31, 40, 26, 33, 12, 30, 29];

/** F(n) de l'ébauche, recopiée (erf d'Abramowitz et Stegun, `Math.exp` compris). */
function sketchCumulative(h: number[], points: number): number[] {
  const erf = (x: number) => {
    const s = Math.sign(x);
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const poly =
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t;
    return s * (1 - poly * Math.exp(-x * x));
  };
  const mu = h.reduce((a, b) => a + b, 0) / h.length;
  const sd = Math.sqrt(h.reduce((a, b) => a + (b - mu) ** 2, 0) / (h.length - 1));
  return Array.from({ length: MAX_SPRINTS + 1 }, (_, n) =>
    n === 0 ? 0 : 1 - 0.5 * (1 + erf((points - n * mu) / (sd * Math.sqrt(n)) / Math.SQRT2)),
  );
}

function result(overrides: {
  cumulative: number[];
  p50: number;
  p85: number;
  deadline: number;
  distribution: { sprints: number; share: number }[];
  cappedTrials?: number;
}): ForecastResult {
  const { cumulative, p50, p85, deadline, distribution, cappedTrials = 0 } = overrides;
  const atCap = cumulative[cumulative.length - 1];
  return {
    targetPoints: 128,
    deadline,
    seed: 1,
    trials: 10_000,
    monteCarlo: { p50, p85, chancesWithinDeadline: 0, distribution, cappedTrials },
    gauss: {
      p50,
      p85,
      chancesWithinDeadline: cumulative[deadline],
      mean: 0,
      standardDeviation: 0,
      cumulative,
      beyondCap: 1 - atCap,
      p50Capped: atCap < 0.5 ? 1 : 0,
      p85Capped: atCap < 0.85 ? 1 : 0,
    },
  };
}

/** Premier n tel que F(n) ≥ `level`. */
function firstReaching(cumulative: number[], level: number): number {
  return cumulative.findIndex((f, n) => n > 0 && f >= level);
}

describe('toChartData', () => {
  it('trace la courbe Gauss F(n) − F(n − 1) en % sur les sprints de l’histogramme (E02-REQ-10)', () => {
    const cumulative = sketchCumulative(EXAMPLE_HISTORY, 128);
    const data = toChartData(
      result({
        cumulative,
        p50: 5,
        p85: 6,
        deadline: 5,
        distribution: [
          { sprints: 4, share: 0.2 },
          { sprints: 5, share: 0.6 },
          { sprints: 6, share: 0.2 },
        ],
      }),
    );
    expect(data.labels[0]).toBe('3');
    expect(data.sprints).toEqual(data.labels.map(Number));
    expect(data.gauss).toHaveLength(data.labels.length);
    data.sprints.forEach((n, i) => {
      expect(data.gauss[i]).toBe(Math.round((cumulative[n] - cumulative[n - 1]) * 1000) / 10);
    });
    expect(data.gauss[2]).toBeGreaterThan(50);
  });

  it('étend l’axe jusqu’au premier n où F(n) ≥ 0,99, plus un sprint (E02-REQ-10)', () => {
    // Courbe plus large que les tirages : la queue droite de la loi de Gauss reste tracée.
    const cumulative = sketchCumulative(EXAMPLE_HISTORY, 128);
    const end = firstReaching(cumulative, 0.99);
    const data = toChartData(
      result({
        cumulative,
        p50: 5,
        p85: 6,
        deadline: 2,
        distribution: [{ sprints: 4, share: 1 }],
      }),
    );
    expect(end).toBeGreaterThan(4);
    expect(data.labels).toContain('2');
    expect(data.labels[data.labels.length - 1]).toBe(String(end + 1));
  });

  it('commence l’axe au P50 Gauss moins un quand il est le plus petit', () => {
    const cumulative = sketchCumulative(EXAMPLE_HISTORY, 128);
    const data = toChartData(
      result({
        cumulative,
        p50: 3,
        p85: 6,
        deadline: 6,
        distribution: [{ sprints: 8, share: 1 }],
      }),
    );
    expect(data.labels[0]).toBe('2');
    expect(data.deadlineIndex).toBe(4);
  });

  it('s’arrête au P85 Gauss quand F n’atteint pas 0,99 au plafond', () => {
    // F(200) entre 0,85 et 0,99 : l'axe va jusqu'au P85 Gauss, plus un sprint.
    const cumulative = sketchCumulative([1, 1, 2], 255);
    expect(cumulative[MAX_SPRINTS]).toBeGreaterThan(0.85);
    expect(cumulative[MAX_SPRINTS]).toBeLessThan(0.99);
    const p85 = firstReaching(cumulative, 0.85);
    const data = toChartData(
      result({
        cumulative,
        p50: firstReaching(cumulative, 0.5),
        p85,
        deadline: 6,
        distribution: [{ sprints: 190, share: 1 }],
      }),
    );
    expect(data.labels[data.labels.length - 1]).toBe(String(Math.min(MAX_SPRINTS, p85 + 1)));
  });

  it('met toute la queue au plafond, étiqueté « plus de 200 », sans barre après (E02-REQ-06, A4)', () => {
    const cumulative = sketchCumulative([1, 1, 2], 1000);
    const data = toChartData(
      result({
        cumulative,
        p50: MAX_SPRINTS,
        p85: MAX_SPRINTS,
        deadline: 6,
        distribution: [{ sprints: MAX_SPRINTS, share: 1 }],
        cappedTrials: 10_000,
      }),
    );
    const last = data.labels.length - 1;
    expect(data.labels[last]).toBe(`plus de ${MAX_SPRINTS}`);
    expect(data.sprints[last]).toBe(MAX_SPRINTS);
    expect(data.labels).not.toContain(String(MAX_SPRINTS + 1));
    expect(data.gauss[last]).toBe(100);
    expect(data.shares[last]).toBe(100);
    expect(data.gauss[last - 1]).toBe(0);
    expect(data.gaussP50Capped).toBe(1);
  });

  it('étiquette le plafond par son nombre quand aucun tirage ne s’y est arrêté', () => {
    const cumulative = sketchCumulative([1, 1, 2], 264);
    const data = toChartData(
      result({
        cumulative,
        p50: firstReaching(cumulative, 0.5),
        p85: MAX_SPRINTS,
        deadline: 6,
        distribution: [{ sprints: MAX_SPRINTS, share: 1 }],
      }),
    );
    // F(200) entre 0,5 et 0,85 : le P50 Gauss est atteint, l'infobulle dit le nombre.
    expect(data.gaussP50Capped).toBe(0);
    expect(data.labels[data.labels.length - 1]).toBe(String(MAX_SPRINTS));
  });
});

describe('HistogramChart', () => {
  beforeEach(() => {
    // jsdom ne dessine pas et n'a pas de ResizeObserver : des doublures suffisent à Chart.js.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {
          // Rien à observer sans mise en page.
        }
        disconnect(): void {
          // Idem.
        }
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
    ) {
      return fakeContext(this) as unknown as RenderingContext;
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('met à jour la courbe pointillée Cavalier quand le résultat change (E02-REQ-10)', async () => {
    await TestBed.configureTestingModule({ imports: [HistogramChart] }).compileComponents();
    const fixture = TestBed.createComponent(HistogramChart);
    const first = result({
      cumulative: sketchCumulative(EXAMPLE_HISTORY, 128),
      p50: 5,
      p85: 6,
      deadline: 5,
      distribution: [{ sprints: 5, share: 1 }],
    });
    fixture.componentRef.setInput('result', first);
    await fixture.whenStable();
    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    const chart = Chart.getChart(canvas);
    expect(chart).toBeDefined();
    const curve = chart!.data.datasets[1] as unknown as {
      type: string;
      borderColor: string;
      borderDash: number[];
      data: number[];
    };
    expect(curve.type).toBe('line');
    expect(curve.borderColor).toBe('#82072A');
    expect(curve.borderDash.length).toBeGreaterThan(0);
    expect(curve.data).toEqual(toChartData(first).gauss);

    const second = result({
      cumulative: sketchCumulative(EXAMPLE_HISTORY, 183),
      p50: 7,
      p85: 8,
      deadline: 5,
      distribution: [{ sprints: 7, share: 1 }],
    });
    fixture.componentRef.setInput('result', second);
    fixture.detectChanges();
    await fixture.whenStable();
    const updated = Chart.getChart(canvas)!;
    expect(updated.data.datasets[1].data).toEqual(toChartData(second).gauss);
    expect(updated.data.labels).toEqual(toChartData(second).labels);
    expect(updated.data.datasets[1].data).not.toEqual(toChartData(first).gauss);
    fixture.destroy();
  });
});

/** Contexte 2D factice : toute méthode est une fonction vide, `measureText` rend une largeur nulle. */
function fakeContext(canvas: HTMLCanvasElement): object {
  const store: Record<string | symbol, unknown> = { canvas };
  return new Proxy(store, {
    get(target, property) {
      if (property in target) {
        return target[property];
      }
      if (property === 'measureText') {
        return () => ({ width: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 });
      }
      if (property === 'getLineDash') {
        return () => [];
      }
      return () => undefined;
    },
    set(target, property, value) {
      target[property] = value;
      return true;
    },
  });
}
