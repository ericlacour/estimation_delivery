import { TestBed } from '@angular/core/testing';
import { Chart } from 'chart.js';
import { ForecastResult, MAX_SPRINTS } from '../../model';
import {
  DEADLINE_LABEL_SIZE,
  DEADLINE_LABEL_WEIGHT,
  DEADLINE_LINE_WIDTH,
  HistogramChart,
  renderHistogramPng,
  toChartData,
} from './histogram-chart';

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
  pastSprints?: number;
  announcedOn?: string | null;
}): ForecastResult {
  const { cumulative, p50, p85, deadline, distribution, cappedTrials = 0 } = overrides;
  const atCap = cumulative[cumulative.length - 1];
  return {
    targetPoints: 128,
    deadline,
    pastSprints: overrides.pastSprints ?? 0,
    announcedOn: overrides.announcedOn ?? null,
    seed: 1,
    trials: 10_000,
    monteCarlo: {
      p50,
      p85,
      chancesWithinDeadline: 0,
      distribution,
      cappedTrials,
      feedback: { stories: 0, storiesInTarget: 0, points: 0 },
    },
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

  it('va jusqu’au plafond quand F n’atteint pas 0,99, sans couper la courbe', () => {
    // F(200) entre 0,85 et 0,99 : l'axe va jusqu'au plafond, même au-delà du P85 Gauss.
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
    expect(p85).toBeLessThan(MAX_SPRINTS - 1);
    expect(data.labels[data.labels.length - 1]).toBe(String(MAX_SPRINTS));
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
    expect(data.gaussBeyondCap).toBeGreaterThan(0);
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
    expect(data.labels[data.labels.length - 1]).toBe(String(MAX_SPRINTS));
  });
});

describe('toChartData : axe coupé au 99e percentile des tirages (décision du PO du 2026-12-11)', () => {
  /** Exemple, run 10 % → 30 % et feedback 1 : de rares tirages vont jusqu'à 21 sprints. */
  const WITH_FEEDBACK = [
    { sprints: 4, share: 0.0001 },
    { sprints: 5, share: 0.0387 },
    { sprints: 6, share: 0.2158 },
    { sprints: 7, share: 0.2948 },
    { sprints: 8, share: 0.2209 },
    { sprints: 9, share: 0.124 },
    { sprints: 10, share: 0.0637 },
    { sprints: 11, share: 0.0257 },
    { sprints: 12, share: 0.0109 },
    { sprints: 13, share: 0.0032 },
    { sprints: 14, share: 0.0013 },
    { sprints: 15, share: 0.0004 },
    { sprints: 16, share: 0.0001 },
    { sprints: 17, share: 0.0003 },
    { sprints: 21, share: 0.0001 },
  ];
  const cumulative = sketchCumulative(EXAMPLE_HISTORY, 128);

  it('arrête l’axe un sprint après le 99e percentile et dit la part des tirages au-delà', () => {
    const data = toChartData(
      result({ cumulative, p50: 7, p85: 9, deadline: 5, distribution: WITH_FEEDBACK }),
    );
    // 99e percentile : 12 sprints (98,4 % des tirages en 11, 99,5 % en 12).
    expect(data.labels.at(-1)).toBe('13');
    expect(data.beyondAxis).toBe('0,2\u00a0% des tirages au-delà de 13 sprints');
  });

  it('couvre toujours l’échéance et la courbe de Gauss', () => {
    const late = toChartData(
      result({ cumulative, p50: 7, p85: 9, deadline: 15, distribution: WITH_FEEDBACK }),
    );
    expect(late.labels.at(-1)).toBe('16');
    expect(late.beyondAxis).toBe('<\u00a00,1\u00a0% des tirages au-delà de 16 sprints');
    // Gauss plus large que les tirages : la courbe garde sa queue droite.
    const wide = sketchCumulative(EXAMPLE_HISTORY, 400);
    const end = firstReaching(wide, 0.99);
    expect(end).toBeGreaterThan(14);
    const data = toChartData(
      result({ cumulative: wide, p50: 7, p85: 9, deadline: 5, distribution: WITH_FEEDBACK }),
    );
    expect(data.labels.at(-1)).toBe(String(end + 1));
  });

  it('ne dit rien quand aucun tirage ne dépasse l’axe', () => {
    const data = toChartData(
      result({
        cumulative,
        p50: 6,
        p85: 7,
        deadline: 5,
        distribution: [
          { sprints: 5, share: 0.21 },
          { sprints: 6, share: 0.58 },
          { sprints: 7, share: 0.19 },
          { sprints: 8, share: 0.0192 },
          { sprints: 9, share: 0.0008 },
        ],
      }),
    );
    expect(data.labels.at(-1)).toBe('9');
    expect(data.beyondAxis).toBeNull();
  });

  it('dit « < 0,1 % » pour un seul tirage au-delà', () => {
    const data = toChartData(
      result({
        cumulative,
        p50: 5,
        p85: 6,
        deadline: 5,
        distribution: [
          { sprints: 5, share: 0.5 },
          { sprints: 6, share: 0.4999 },
          { sprints: 30, share: 0.0001 },
        ],
      }),
    );
    expect(data.beyondAxis).toBe(
      `<\u00a00,1\u00a0% des tirages au-delà de ${data.labels.at(-1)} sprints`,
    );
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

  it('trace des segments droits et dit « 200 sprints ou plus » à la barre du plafond seulement', async () => {
    await TestBed.configureTestingModule({ imports: [HistogramChart] }).compileComponents();
    const fixture = TestBed.createComponent(HistogramChart);
    // F(200) ≈ 0,6 : une part de la loi de Gauss est au-delà du plafond, comme des tirages.
    const cumulative = sketchCumulative([1, 1, 2], 264);
    const capped = result({
      cumulative,
      p50: firstReaching(cumulative, 0.5),
      p85: MAX_SPRINTS,
      deadline: 6,
      distribution: [
        { sprints: 198, share: 0.5 },
        { sprints: MAX_SPRINTS, share: 0.5 },
      ],
      cappedTrials: 2_000,
    });
    fixture.componentRef.setInput('result', capped);
    await fixture.whenStable();
    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    const chart = Chart.getChart(canvas)!;
    const curve = chart.config.data.datasets[1] as unknown as Record<string, unknown>;
    expect(curve['tension']).toBe(0);
    expect('cubicInterpolationMode' in curve).toBe(false);

    const callbacks = chart.config.options!.plugins!.tooltip!
      .callbacks as unknown as TooltipCallbacksStub;
    const data = toChartData(capped);
    const item = (datasetIndex: number, sprints: number): TooltipItemStub => {
      const dataIndex = data.sprints.indexOf(sprints);
      return { datasetIndex, dataIndex, label: data.labels[dataIndex], parsed: { y: 50 } };
    };
    expect(data.labels[data.sprints.indexOf(MAX_SPRINTS)]).toBe(`plus de ${MAX_SPRINTS}`);
    expect(callbacks.title([item(0, MAX_SPRINTS)])).toBe('200 sprints ou plus');
    expect(callbacks.title([item(1, MAX_SPRINTS)])).toBe('200 sprints ou plus');
    expect(callbacks.label(item(0, MAX_SPRINTS))).toBe(
      'Monte Carlo : 50\u00a0% des tirages finissent en 200 sprints ou plus',
    );
    expect(callbacks.label(item(1, MAX_SPRINTS))).toBe(
      'Loi de Gauss : 50\u00a0% de chances de finir en 200 sprints ou plus',
    );
    expect(callbacks.title([item(0, 198)])).toBe('198 sprints');
    expect(callbacks.label(item(1, 198))).toBe(
      'Loi de Gauss : 50\u00a0% de chances de finir en 198 sprints',
    );

    // Rien au-delà du plafond : « 200 sprints », pour les deux méthodes.
    const reached = result({
      cumulative: [...new Array<number>(MAX_SPRINTS).fill(0), 1],
      p50: MAX_SPRINTS,
      p85: MAX_SPRINTS,
      deadline: 6,
      distribution: [{ sprints: MAX_SPRINTS, share: 1 }],
    });
    fixture.componentRef.setInput('result', reached);
    fixture.detectChanges();
    await fixture.whenStable();
    const atCap = toChartData(reached).sprints.indexOf(MAX_SPRINTS);
    const capItem = (datasetIndex: number): TooltipItemStub => ({
      datasetIndex,
      dataIndex: atCap,
      label: String(MAX_SPRINTS),
      parsed: { y: 100 },
    });
    expect(callbacks.title([capItem(0)])).toBe('200 sprints');
    expect(callbacks.label(capItem(1))).toBe(
      'Loi de Gauss : 100\u00a0% de chances de finir en 200 sprints',
    );
    fixture.destroy();
  });
});

describe('renderHistogramPng', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
    ) {
      return fakeContext(this) as unknown as RenderingContext;
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rend une image PNG dessinée à 3× sur un canevas détaché, puis libéré (AD-3, AD-12)', () => {
    const drawn: { width: number; height: number; type: string; attached: boolean }[] = [];
    const canvases: HTMLCanvasElement[] = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (
      this: HTMLCanvasElement,
      type?: string,
    ) {
      canvases.push(this);
      drawn.push({
        width: this.width,
        height: this.height,
        type: type ?? '',
        attached: this.isConnected,
      });
      return 'data:image/png;base64,AAAA';
    });
    const image = renderHistogramPng(
      document,
      result({
        cumulative: sketchCumulative(EXAMPLE_HISTORY, 128),
        p50: 5,
        p85: 6,
        deadline: 5,
        distribution: [{ sprints: 5, share: 1 }],
      }),
      1100,
      560,
    );
    expect(image).toBe('data:image/png;base64,AAAA');
    expect(drawn).toEqual([{ width: 3300, height: 1680, type: 'image/png', attached: false }]);
    expect(Chart.getChart(canvases[0])).toBeUndefined();
  });

  it('écrit la mention des tirages au-delà de l’axe dans l’image du PDF', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/png;base64,AAAA',
    );
    filledTexts.length = 0;
    renderHistogramPng(
      document,
      result({
        cumulative: sketchCumulative(EXAMPLE_HISTORY, 128),
        p50: 5,
        p85: 6,
        deadline: 5,
        distribution: [
          { sprints: 5, share: 0.6 },
          { sprints: 6, share: 0.395 },
          { sprints: 40, share: 0.005 },
        ],
      }),
      1100,
      560,
    );
    expect(filledTexts).toContain('Échéance : 5 sprints');
    expect(
      filledTexts.some((text) => /^0,5\u00a0% des tirages au-delà de \d+ sprints$/.test(text)),
    ).toBe(true);
  });

  it('trace l’échéance d’un trait épais et l’étiquette en gras sur un liseré blanc (E08-REQ-18)', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/png;base64,AAAA',
    );
    drawnStrokes.length = 0;
    drawnTexts.length = 0;
    renderHistogramPng(
      document,
      result({
        cumulative: sketchCumulative(EXAMPLE_HISTORY, 128),
        p50: 5,
        p85: 6,
        deadline: 5,
        distribution: [{ sprints: 5, share: 1 }],
      }),
      1100,
      560,
    );
    // Image du PDF : textes à l'échelle 1,6 ; trait de 3 px à l'échelle 1, deux fois l'ancien.
    expect(DEADLINE_LINE_WIDTH).toBe(3);
    const deadlineStrokes = drawnStrokes.filter((stroke) => stroke.strokeStyle === '#511227');
    expect(deadlineStrokes).toEqual([
      { lineWidth: DEADLINE_LINE_WIDTH * 1.6, strokeStyle: '#511227' },
    ]);
    const label = drawnTexts.filter((text) => text.text === 'Échéance : 5 sprints');
    const font = `${DEADLINE_LABEL_WEIGHT} ${DEADLINE_LABEL_SIZE * 1.6}px`;
    expect(DEADLINE_LABEL_WEIGHT).toBeGreaterThanOrEqual(800);
    expect(label.map(({ kind, style }) => ({ kind, style }))).toEqual([
      { kind: 'stroke', style: '#FFFFFF' },
      { kind: 'fill', style: '#511227' },
    ]);
    for (const text of label) {
      expect(String(text.font).startsWith(font)).toBe(true);
    }
  });

  it('signale une image qui n’est pas un PNG, sans garder le graphique', () => {
    const canvases: HTMLCanvasElement[] = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (
      this: HTMLCanvasElement,
    ) {
      canvases.push(this);
      return 'data:,';
    });
    expect(() =>
      renderHistogramPng(
        document,
        result({
          cumulative: sketchCumulative(EXAMPLE_HISTORY, 128),
          p50: 5,
          p85: 6,
          deadline: 5,
          distribution: [{ sprints: 5, share: 1 }],
        }),
        1100,
        560,
      ),
    ).toThrow("le graphique n'a pas pu être dessiné");
    expect(Chart.getChart(canvases[0])).toBeUndefined();
  });
});

/** Rappels de l'infobulle, appelés hors de Chart.js. */
interface TooltipItemStub {
  datasetIndex: number;
  dataIndex: number;
  label: string;
  parsed: { y: number };
}
interface TooltipCallbacksStub {
  title: (items: TooltipItemStub[]) => string;
  label: (item: TooltipItemStub) => string;
}

/** Textes écrits par `fillText` sur les contextes factices. */
const filledTexts: string[] = [];

/** Dessins relevés sur les contextes factices, avec l'état du contexte à ce moment. */
interface DrawnStroke {
  readonly lineWidth: unknown;
  readonly strokeStyle: unknown;
}
interface DrawnText {
  readonly kind: 'fill' | 'stroke';
  readonly text: string;
  readonly font: unknown;
  readonly style: unknown;
  readonly lineWidth: unknown;
}
const drawnStrokes: DrawnStroke[] = [];
const drawnTexts: DrawnText[] = [];

/** Contexte 2D factice : toute méthode est une fonction vide, `measureText` rend une largeur nulle. */
function fakeContext(canvas: HTMLCanvasElement): object {
  const store: Record<string | symbol, unknown> = {
    canvas,
    fillText: (text: string) => {
      filledTexts.push(text);
      drawnTexts.push({
        kind: 'fill',
        text,
        font: store['font'],
        style: store['fillStyle'],
        lineWidth: store['lineWidth'],
      });
    },
    strokeText: (text: string) => {
      drawnTexts.push({
        kind: 'stroke',
        text,
        font: store['font'],
        style: store['strokeStyle'],
        lineWidth: store['lineWidth'],
      });
    },
    stroke: () => {
      drawnStrokes.push({ lineWidth: store['lineWidth'], strokeStyle: store['strokeStyle'] });
    },
  };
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

describe('graphique en sprints depuis l’annonce (E07-REQ-12, story 7.2)', () => {
  /** Gauss et tirages décalés de 3 sprints passés, comme `buildResult` les rend. */
  function refinedResult(pastSprints: number) {
    const remaining = sketchCumulative(EXAMPLE_HISTORY, 86);
    return result({
      cumulative: [...new Array<number>(pastSprints).fill(0), ...remaining],
      p50: 4 + pastSprints,
      p85: 5 + pastSprints,
      deadline: 9,
      distribution: [
        { sprints: 3 + pastSprints, share: 0.2 },
        { sprints: 4 + pastSprints, share: 0.5 },
        { sprints: 5 + pastSprints, share: 0.3 },
      ],
      pastSprints,
      announcedOn: '2026-11-14',
    });
  }

  it('part du sprint 1, sans courbe ni barre sur les sprints passés, axe titré depuis l’annonce', () => {
    const data = toChartData(refinedResult(3));
    expect(data.sprints[0]).toBe(1);
    expect(data.pastSprints).toBe(3);
    expect(data.axisTitle).toBe("Sprints depuis l'annonce du 14/11/2026");
    expect(data.shares.slice(0, 3)).toEqual([0, 0, 0]);
    expect(data.gauss.slice(0, 3).every((value) => Number.isNaN(value))).toBe(true);
    expect(Number.isNaN(data.gauss[3])).toBe(false);
    expect(data.deadline).toBe(9);
    expect(data.sprints[data.deadlineIndex]).toBe(9);
    // Échéance au numéro de sprint de l'annonce (E07-REQ-13).
    expect(data.deadlineLabel).toBe('Échéance : sprint 9');
  });

  it('dit les tirages au-delà de l’axe au numéro de sprint pendant l’affinage', () => {
    const base = refinedResult(3);
    const data = toChartData({
      ...base,
      monteCarlo: {
        ...base.monteCarlo,
        distribution: [...base.monteCarlo.distribution, { sprints: 40, share: 0.004 }],
      },
    });
    expect(data.beyondAxis).toBe(`0,4\u00a0% des tirages au-delà du sprint ${data.sprints.at(-1)}`);
  });

  it('garde le titre et l’axe d’avant sans annonce', () => {
    const data = toChartData(
      result({
        cumulative: sketchCumulative(EXAMPLE_HISTORY, 128),
        p50: 5,
        p85: 6,
        deadline: 5,
        distribution: [{ sprints: 5, share: 1 }],
      }),
    );
    expect(data.axisTitle).toBe('Nombre de sprints pour livrer la cible');
    expect(data.deadlineLabel).toBe('Échéance : 5 sprints');
    expect(data.pastSprints).toBe(0);
    expect(data.gauss.some((value) => Number.isNaN(value))).toBe(false);
  });

  it('dit les sprints passés dans le texte de remplacement et l’axe du canevas', async () => {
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
    await TestBed.configureTestingModule({ imports: [HistogramChart] }).compileComponents();
    const fixture = TestBed.createComponent(HistogramChart);
    fixture.componentRef.setInput('result', refinedResult(3));
    await fixture.whenStable();
    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    const label = canvas.getAttribute('aria-label') ?? fixture.nativeElement.textContent;
    expect(label).toContain("Sprints comptés depuis l'annonce ; 3 sprints passés.");
    expect(label).toContain('de chances de tenir le sprint 9');
    const chart = Chart.getChart(canvas)!;
    const x = chart.options.scales!['x'] as { title: { text: string } };
    expect(x.title.text).toBe("Sprints depuis l'annonce du 14/11/2026");
    fixture.destroy();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
});
