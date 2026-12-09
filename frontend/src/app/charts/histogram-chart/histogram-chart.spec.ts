import { ForecastResult, MAX_SPRINTS } from '../../model';
import { toChartData } from './histogram-chart';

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
      beyondCap: 1 - cumulative[cumulative.length - 1],
    },
  };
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
    expect(data.labels).toEqual(['3', '4', '5', '6', '7']);
    expect(data.gauss).toHaveLength(data.labels.length);
    data.labels.forEach((label, i) => {
      const n = Number(label);
      expect(data.gauss[i]).toBe(Math.round((cumulative[n] - cumulative[n - 1]) * 1000) / 10);
    });
    expect(data.gauss[2]).toBeGreaterThan(50);
  });

  it('étend l’axe au P85 Gauss et à l’échéance', () => {
    const cumulative = sketchCumulative(EXAMPLE_HISTORY, 128);
    const data = toChartData(
      result({
        cumulative,
        p50: 5,
        p85: 9,
        deadline: 2,
        distribution: [{ sprints: 4, share: 1 }],
      }),
    );
    expect(data.labels).toContain('2');
    expect(data.labels).toContain('9');
    expect(data.labels[data.labels.length - 1]).toBe('10');
  });

  it('met toute la queue au plafond, et 0 au-delà (E02-REQ-06)', () => {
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
    const at = (n: number) => data.gauss[data.labels.indexOf(String(n))];
    expect(data.labels[data.labels.length - 1]).toBe(String(MAX_SPRINTS + 1));
    expect(at(MAX_SPRINTS)).toBe(100);
    expect(at(MAX_SPRINTS + 1)).toBe(0);
    expect(at(MAX_SPRINTS - 1)).toBe(0);
  });
});
