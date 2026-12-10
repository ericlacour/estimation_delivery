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

/** erf de l'ébauche, recopiée telle quelle, `Math.exp` compris. */
function sketchErf(x: number) {
  const s = Math.sign(x);
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  return (
    s *
    (1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
        t *
        // Référence de l'ébauche : seul endroit du moteur où Math.exp est permis, dans un test.
        // eslint-disable-next-line no-restricted-properties
        Math.exp(-x * x))
  );
}

/** Formule de l'ébauche, recopiée telle quelle (`erf`, `Phi`, `mu`, `sd`, `F`), `Math.exp` compris. */
function sketchReference(h: number[], P: number) {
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

  it('reconnaît des vélocités égales décimales : σ = 0, 10 sprints et 100 % (E02-REQ-05)', () => {
    const output = computeGauss(
      input({ velocities: [3.3, 3.3, 3.3], targetPoints: 33, deadline: 10 }),
    );
    expect(output.standardDeviation).toBe(0);
    expect(output.p50).toBe(10);
    expect(output.p85).toBe(10);
    expect(output.chancesWithinDeadline).toBe(1);
    expect(output.cumulative.every((value) => Number.isFinite(value))).toBe(true);
  });

  it('tolère l’arrondi d’une somme décimale : 10 sprints de 1,1 livrent 11 points', () => {
    const output = computeGauss(input({ velocities: [1.1, 1.1, 1.1], targetPoints: 11 }));
    expect(output.p50).toBe(10);
    expect(output.p85).toBe(10);
    expect(output.cumulative[9]).toBe(0);
    expect(output.cumulative[10]).toBe(1);
  });

  it('applique un palier inclusif à l’égalité n·μ = points quand σ = 0 (A3)', () => {
    // L'ébauche remplace σ par 1e-9 et rend F(6) = 0,5, d'où un P85 de 7 ; le moteur rend 6.
    const output = computeGauss(input({ velocities: [10, 10, 10], targetPoints: 60 }));
    expect(output.cumulative[5]).toBe(0);
    expect(output.cumulative[6]).toBe(1);
    expect(output.p50).toBe(6);
    expect(output.p85).toBe(6);
  });

  it('s’arrête au plafond sans exception (E02-REQ-06)', () => {
    const output = computeGauss(input({ velocities: [1, 1, 2], targetPoints: 1000 }));
    expect(output.p50).toBe(200);
    expect(output.p85).toBe(200);
    expect(output.chancesWithinDeadline).toBe(0);
    expect(output.beyondCap).toBeGreaterThan(0);
    expect(output.p50Capped).toBe(1);
    expect(output.p85Capped).toBe(1);
    expect(output.cumulative).toHaveLength(201);
  });

  it('distingue le P50 atteint du P85 non atteint au plafond (E02-REQ-06)', () => {
    const output = computeGauss(input({ velocities: [1, 1, 2], targetPoints: 264 }));
    expect(output.cumulative[200]).toBeGreaterThan(0.5);
    expect(output.cumulative[200]).toBeLessThan(0.85);
    expect(output.p50).toBeLessThan(200);
    expect(output.p50Capped).toBe(0);
    expect(output.p85).toBe(200);
    expect(output.p85Capped).toBe(1);
  });

  it('dit le P85 atteint pile au plafond : P85 = 200 sans plafond annoncé (E02-REQ-06)', () => {
    const outputs = Array.from({ length: 40 }, (_, i) =>
      computeGauss(input({ velocities: [1, 1, 2], targetPoints: 240 + i })),
    );
    const atCap = outputs.find((output) => output.p85 === 200 && output.cumulative[200] >= 0.85);
    expect(atCap).toBeDefined();
    expect(atCap!.cumulative[199]).toBeLessThan(0.85);
    expect(atCap!.p85Capped).toBe(0);
    expect(atCap!.p50Capped).toBe(0);
  });

  it('n’annonce aucun plafond quand les deux niveaux sont atteints', () => {
    const output = computeGauss(input({}));
    expect(output.p50Capped).toBe(0);
    expect(output.p85Capped).toBe(0);
  });

  it('rend les P50 et P85 de l’ébauche, même près des seuils', () => {
    for (let points = 20; points <= 400; points += 7) {
      const output = computeGauss(input({ targetPoints: points }));
      const { F } = sketchReference(EXAMPLE_HISTORY, points);
      const first = (level: number) => {
        let n = 1;
        while (F(n) < level) n++;
        return n;
      };
      expect(output.p50).toBe(first(0.5));
      expect(output.p85).toBe(first(0.85));
    }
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

  it('suit erf de l’ébauche (avec Math.exp) à 1e-9 près de 0 à 6,5, coupure de 6 comprise', () => {
    for (let i = 0; i <= 650; i++) {
      const x = i / 100;
      expect(Math.abs(erf(x) - sketchErf(x))).toBeLessThan(1e-9);
      expect(Math.abs(erf(-x) - sketchErf(-x))).toBeLessThan(1e-9);
    }
    expect(Math.abs(erf(5.999999) - sketchErf(5.999999))).toBeLessThan(1e-9);
  });

  it('approche erf à 1,5e-7 près (Abramowitz et Stegun 7.1.26)', () => {
    expect(Math.abs(erf(0.5) - 0.5204998778)).toBeLessThan(1.5e-7);
    expect(Math.abs(erf(1) - 0.8427007929)).toBeLessThan(1.5e-7);
    expect(Math.abs(erf(2) - 0.995322265)).toBeLessThan(1.5e-7);
  });
});
