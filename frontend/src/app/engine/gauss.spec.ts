import { GaussInput, computeGauss, erf } from './gauss';

const EXAMPLE_HISTORY = [28, 35, 22, 31, 40, 26, 33, 12, 30, 29];

function input(overrides: Partial<GaussInput>): GaussInput {
  return {
    velocities: EXAMPLE_HISTORY,
    targetPoints: 128,
    deadline: 5,
    maxSprints: 200,
    ...overrides,
  };
}

/** Formule de l'ébauche, recopiée telle quelle (`erf`, `Phi`, `mu`, `sd`, `F`), `Math.exp` compris. */
function sketchReference(h: number[], P: number) {
  function sketchErf(x: number) {
    const s = Math.sign(x);
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    return (
      s *
      (1 -
        ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
          0.254829592) *
          t *
          // Référence de l'ébauche : seul endroit du moteur où Math.exp est permis, dans un test.
          // eslint-disable-next-line no-restricted-properties
          Math.exp(-x * x))
    );
  }
  const Phi = (z: number) => 0.5 * (1 + sketchErf(z / Math.SQRT2));
  const mu = h.reduce((a, b) => a + b, 0) / h.length;
  const sd = Math.sqrt(h.reduce((a, b) => a + (b - mu) ** 2, 0) / (h.length - 1)) || 1e-9;
  const F = (n: number) => (n <= 0 ? 0 : 1 - Phi((P - n * mu) / (sd * Math.sqrt(n))));
  return { mu, sd, F };
}

describe('computeGauss', () => {
  it('calcule μ, σ (n − 1) et F(n) comme l’ébauche, à 1e-9 près (E02-REQ-01, 02)', () => {
    const output = computeGauss(input({}));
    const reference = sketchReference(EXAMPLE_HISTORY, 128);
    expect(output.mean).toBeCloseTo(28.6, 12);
    expect(output.standardDeviation).toBeCloseTo(7.6333, 4);
    expect(output.cumulative[0]).toBe(0);
    for (let n = 1; n <= 10; n++) {
      expect(Math.abs(output.cumulative[n] - reference.F(n))).toBeLessThan(1e-9);
    }
  });

  it('rend P50 5, P85 6 et 81 % de chances en 5 sprints sur l’exemple (E02-REQ-03, 04)', () => {
    const output = computeGauss(input({}));
    expect(output.p50).toBe(5);
    expect(output.p85).toBe(6);
    expect(output.chancesWithinDeadline).toBeCloseTo(0.8102, 4);
    expect(output.chancesWithinDeadline).toBe(output.cumulative[5]);
  });

  it('suit l’ébauche sur d’autres historiques et cibles', () => {
    const datasets = [
      { history: [20, 25, 18], points: 60 },
      { history: [5, 60, 12, 45, 8, 30], points: 250 },
      { history: EXAMPLE_HISTORY, points: 183 },
    ];
    for (const { history, points } of datasets) {
      const output = computeGauss(input({ velocities: history, targetPoints: points }));
      const reference = sketchReference(history, points);
      for (let n = 0; n <= 40; n++) {
        expect(Math.abs(output.cumulative[n] - reference.F(n))).toBeLessThan(1e-9);
      }
    }
  });

  it('donne un résultat fini quand σ = 0 (E02-REQ-05)', () => {
    const output = computeGauss(input({ velocities: [20, 20, 20], targetPoints: 100 }));
    expect(output.standardDeviation).toBe(0);
    expect(output.p50).toBe(5);
    expect(output.p85).toBe(5);
    expect(output.chancesWithinDeadline).toBe(1);
    expect(output.cumulative[4]).toBe(0);
    expect(output.cumulative.every((value) => Number.isFinite(value))).toBe(true);
    expect(output.beyondCap).toBe(0);
  });

  it('s’arrête au plafond sans exception (E02-REQ-06)', () => {
    const output = computeGauss(input({ velocities: [1, 1, 2], targetPoints: 1000 }));
    expect(output.p50).toBe(200);
    expect(output.p85).toBe(200);
    expect(output.chancesWithinDeadline).toBe(0);
    expect(output.beyondCap).toBeGreaterThan(0);
    expect(output.cumulative).toHaveLength(201);
  });

  it('n’a aucune part d’aléa : mêmes entrées, même résultat (E02-REQ-08)', () => {
    expect(computeGauss(input({}))).toEqual(computeGauss(input({})));
  });

  it('refuse un historique vide', () => {
    expect(() => computeGauss(input({ velocities: [] }))).toThrow();
  });
});

describe('erf', () => {
  it('vaut 0 en 0, est impaire et tend vers ±1', () => {
    expect(erf(0)).toBe(0);
    expect(erf(-1.3)).toBe(-erf(1.3));
    expect(erf(8)).toBe(1);
    expect(erf(-8)).toBe(-1);
  });

  it('approche erf à 1,5e-7 près (Abramowitz et Stegun 7.1.26)', () => {
    expect(Math.abs(erf(0.5) - 0.5204998778)).toBeLessThan(1.5e-7);
    expect(Math.abs(erf(1) - 0.8427007929)).toBeLessThan(1.5e-7);
    expect(Math.abs(erf(2) - 0.995322265)).toBeLessThan(1.5e-7);
  });
});
