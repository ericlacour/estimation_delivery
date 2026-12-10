import {
  MonteCarloInput,
  chancesWithin,
  percentileFromCounts,
  simulateMonteCarlo,
} from './monte-carlo';

const EXAMPLE_HISTORY = [28, 35, 22, 31, 40, 26, 33, 12, 30, 29];
const SEED = 20261208;

function input(overrides: Partial<MonteCarloInput>): MonteCarloInput {
  return {
    velocities: EXAMPLE_HISTORY,
    targetPoints: 128,
    trials: 10_000,
    maxSprints: 200,
    seed: SEED,
    ...overrides,
  };
}

/**
 * Algorithme de l'ébauche (`simulate` sans run, feedback ni équipe, puis `pct` sur les tirages
 * triés), avec un générateur congruentiel indépendant à la place de `Math.random`.
 */
function sketchReference(history: number[], points: number, seed: number) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const res: number[] = [];
  for (let i = 0; i < 10000; i++) {
    let done = 0;
    let n = 0;
    while (done < points && n < 200) {
      done += history[Math.floor(random() * history.length)];
      n++;
    }
    res.push(n);
  }
  res.sort((a, b) => a - b);
  const pct = (p: number) => res[Math.min(res.length - 1, Math.floor(res.length * p))];
  return { p50: pct(0.5), p85: pct(0.85) };
}

describe('simulateMonteCarlo', () => {
  it('fait exactement 10 000 tirages (INV-3)', () => {
    const output = simulateMonteCarlo(input({}));
    expect(output.trials).toBe(10_000);
    expect(output.sprintCounts.reduce((sum, count) => sum + count, 0)).toBe(10_000);
  });

  it('rend P50 = P85 = 3 et 100 % de chances pour un historique constant', () => {
    const output = simulateMonteCarlo(input({ velocities: [10, 10, 10], targetPoints: 30 }));
    expect(output.p50).toBe(3);
    expect(output.p85).toBe(3);
    expect(chancesWithin(output, 3)).toBe(1);
    expect(output.cappedTrials).toBe(0);
  });

  it('reconnaît des vélocités égales décimales : 3,3 × 10 livre 33 points (E02-REQ-05)', () => {
    const output = simulateMonteCarlo(input({ velocities: [3.3, 3.3, 3.3], targetPoints: 33 }));
    expect(output.p50).toBe(10);
    expect(output.p85).toBe(10);
    expect(chancesWithin(output, 10)).toBe(1);
    expect(output.cappedTrials).toBe(0);
  });

  it('tolère l’arrondi d’une somme décimale : 10 sprints de 1,1 livrent 11 points', () => {
    const output = simulateMonteCarlo(input({ velocities: [1.1, 1.1, 1.1], targetPoints: 11 }));
    expect(output.p50).toBe(10);
    expect(output.p85).toBe(10);
  });

  it('rend P50 = P85 = 6 pour 10 ; 10 ; 10 et 60 points (A3)', () => {
    const output = simulateMonteCarlo(input({ velocities: [10, 10, 10], targetPoints: 60 }));
    expect(output.p50).toBe(6);
    expect(output.p85).toBe(6);
  });

  it('arrête un tirage au plafond de 200 sprints', () => {
    const output = simulateMonteCarlo(input({ velocities: [1, 2, 3], targetPoints: 1_000_000 }));
    expect(output.sprintCounts[200]).toBe(10_000);
    expect(output.cappedTrials).toBe(10_000);
    expect(output.p50).toBe(200);
    expect(output.p85).toBe(200);
    expect(chancesWithin(output, 20)).toBe(0);
  });

  it('rend le même résultat pour la même graine (rejouabilité)', () => {
    expect(simulateMonteCarlo(input({}))).toEqual(simulateMonteCarlo(input({})));
  });

  it('rend les valeurs connues de la graine par défaut sur l’exemple', () => {
    const output = simulateMonteCarlo(input({}));
    expect(output.p50).toBe(EXPECTED_EXAMPLE.p50);
    expect(output.p85).toBe(EXPECTED_EXAMPLE.p85);
    expect(chancesWithin(output, 6)).toBe(EXPECTED_EXAMPLE.chances);
    expect(chancesWithin(output, 5)).toBe(0.8317);
  });

  it('change de tirages avec une autre graine', () => {
    const a = simulateMonteCarlo(input({ seed: 1 }));
    const b = simulateMonteCarlo(input({ seed: 2 }));
    expect(a.sprintCounts).not.toEqual(b.sprintCounts);
  });

  it('compte les chances jusqu’à l’échéance comprise', () => {
    const output = simulateMonteCarlo(input({ velocities: [10], targetPoints: 25 }));
    expect(output.p50).toBe(3);
    expect(chancesWithin(output, 3)).toBe(1);
    expect(chancesWithin(output, 2)).toBe(0);
  });

  it('lit les chances au-delà du plafond sans erreur', () => {
    const output = simulateMonteCarlo(input({ velocities: [10], targetPoints: 25, maxSprints: 5 }));
    expect(chancesWithin(output, 20)).toBe(1);
  });

  it('refuse un historique vide', () => {
    expect(() => simulateMonteCarlo(input({ velocities: [] }))).toThrow();
  });

  describe("reste à ≤ 1 sprint de l'ébauche (contrôle de risque)", () => {
    const datasets: { name: string; history: number[]; points: number }[] = [
      { name: 'exemple, Must + Should', history: EXAMPLE_HISTORY, points: 128 },
      { name: 'historique court', history: [20, 25, 18], points: 60 },
      { name: 'historique très dispersé', history: [5, 60, 12, 45, 8, 30], points: 250 },
    ];
    for (const { name, history, points } of datasets) {
      it(name, () => {
        const reference = sketchReference(history, points, 12345);
        const output = simulateMonteCarlo(input({ velocities: history, targetPoints: points }));
        expect(Math.abs(output.p50 - reference.p50)).toBeLessThanOrEqual(1);
        expect(Math.abs(output.p85 - reference.p85)).toBeLessThanOrEqual(1);
      });
    }
  });

  it('calcule en moins de 500 ms le meilleur de cinq calculs de 10 000 tirages (OKR-5)', () => {
    // Un calcul couvre les quatre cibles MoSCoW de l'exemple, pour garder de la marge.
    const targets = [81, 128, 157, 183];
    const durations: number[] = [];
    for (let run = 0; run < 5; run++) {
      const start = performance.now();
      for (const targetPoints of targets) {
        simulateMonteCarlo(input({ targetPoints }));
      }
      durations.push(performance.now() - start);
    }
    expect(Math.min(...durations)).toBeLessThanOrEqual(500);
  });
});

describe('percentileFromCounts', () => {
  it('rend la valeur de rang ⌊p × N⌋ des tirages triés', () => {
    // Tirages triés : 1, 2, 2, 3 → rang 2 pour p = 0,5 ; rang 3 pour p = 0,85.
    const counts = [0, 1, 2, 1];
    expect(percentileFromCounts(counts, 4, 0.5)).toBe(2);
    expect(percentileFromCounts(counts, 4, 0.85)).toBe(3);
  });
});

// Exemple de l’ébauche, cible Must + Should (128 points), échéance 6, graine 20261208.
const EXPECTED_EXAMPLE = { p50: 5, p85: 6, chances: 0.9895 };
