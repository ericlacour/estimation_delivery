import {
  MonteCarloFeedback,
  MonteCarloInput,
  MonteCarloRun,
  MonteCarloTeam,
  chancesWithin,
  drawPoisson,
  poissonCumulative,
  percentileFromCounts,
  simulateMonteCarlo,
  teamCapacityAt,
} from './monte-carlo';
import { createSeededRandom, randomIndex } from './seeded-random';
import { TeamChange, teamCapacities } from './team-capacity';

const EXAMPLE_HISTORY = [28, 35, 22, 31, 40, 26, 33, 12, 30, 29];
const SEED = 20261208;

// Valeurs de `model`, recopiées : le moteur et sa spec n'importent aucun autre module (AD-4).
const SIZES = [3, 5, 8, 13];
/** exp(−λ) pour λ = 1,5 ; 2 ; 3 (vérifiés contre Math.exp dans la spec de `model`). */
const THRESHOLD_1_5 = 0.22313016014842982;
const THRESHOLD_2 = 0.1353352832366127;
const THRESHOLD_3 = 0.049787068367863944;

const NO_RUN: MonteCarloRun = { start: 0, end: 0, variationMin: 0.5, variationMax: 1.5, cap: 0.9 };
const NO_FEEDBACK: MonteCarloFeedback = {
  mean: 0,
  poissonThreshold: 1,
  targetShare: 1,
  sizes: SIZES,
};
/** Moyenne λ de chaque seuil exp(−λ) utilisé ici. */
const MEANS = new Map([
  [THRESHOLD_1_5, 1.5],
  [THRESHOLD_2, 2],
  [THRESHOLD_3, 3],
]);

function runOf(start: number, end: number): MonteCarloRun {
  return { ...NO_RUN, start, end };
}

function feedbackOf(poissonThreshold: number, targetShare = 12 / 18): MonteCarloFeedback {
  return { mean: MEANS.get(poissonThreshold)!, poissonThreshold, targetShare, sizes: SIZES };
}

function input(overrides: Partial<MonteCarloInput>): MonteCarloInput {
  return {
    velocities: EXAMPLE_HISTORY,
    targetPoints: 128,
    trials: 10_000,
    maxSprints: 200,
    seed: SEED,
    run: NO_RUN,
    feedback: NO_FEEDBACK,
    team: null,
    ...overrides,
  };
}

// Paramètres du modèle d'équipe, recopiés de `model` (rampe, accompagnement, réserve, plancher).
const TEAM_PARAMETERS = {
  ramp: [0.3, 0.6, 0.9],
  mentoring: [0.2, 0.2, 0.1],
  slack: 1.25,
  floor: 0.05,
};
const UNCHANGED: TeamChange = {
  developersBefore: 4,
  testersBefore: 1,
  developersAfter: 4,
  testersAfter: 1,
  bottleneck: 'balanced',
};

/** Changement d'équipe pour le moteur, incertitude ±20 % sur trois sprints puis ±10 %. */
function teamOf(change: Partial<TeamChange>, changeSprint = 1): MonteCarloTeam | null {
  const capacities = teamCapacities({ ...UNCHANGED, ...change }, TEAM_PARAMETERS);
  return capacities === null
    ? null
    : { changeSprint, capacities, earlySprints: 3, uncertaintyEarly: 0.2, uncertaintyLate: 0.1 };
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

describe('simulateMonteCarlo avec run et feedback (E03)', () => {
  const baseline = simulateMonteCarlo(input({}));

  it('ne tire rien de plus à zéro : mêmes décomptes qu’avant le run et le feedback (E03-REQ-13)', () => {
    const zero = simulateMonteCarlo(
      input({ run: runOf(0, 0), feedback: { ...feedbackOf(1), targetShare: 0.5 } }),
    );
    expect(zero).toEqual(baseline);
    expect(zero.feedbackStories).toBe(0);
    expect([zero.p50, zero.p85, chancesWithin(zero, 5)]).toEqual([5, 6, 0.8317]);
  });

  it('retarde le P85 avec un run de 30 % → 60 % (E03-REQ-05, 06)', () => {
    const output = simulateMonteCarlo(input({ run: runOf(0.3, 0.6) }));
    expect(output.p85).toBeGreaterThan(baseline.p85);
    expect(chancesWithin(output, 5)).toBeLessThan(chancesWithin(baseline, 5));
    expect(output.feedbackStories).toBe(0);
  });

  it('plafonne la part de run d’un sprint : 100 % de run devient 90 % (E03-REQ-06)', () => {
    // 10 points tirés, 90 % de run : 1 point livré par sprint, 10 sprints pour 10 points.
    const output = simulateMonteCarlo(
      input({
        velocities: [10],
        targetPoints: 10,
        run: { start: 1, end: 1, variationMin: 1, variationMax: 1, cap: 0.9 },
      }),
    );
    expect(output.sprintCounts[10]).toBe(10_000);
    expect(output.cappedTrials).toBe(0);
  });

  it('tire la part de run entre 0,5 et 1,5 fois l’interpolation, sans dépasser 90 % (E03-REQ-06)', () => {
    // Run de 60 % : part de 30 % à 90 %, soit 1 à 7 points livrés par sprint, 15 à 100 sprints.
    const output = simulateMonteCarlo(
      input({ velocities: [10], targetPoints: 100, run: runOf(0.6, 0.6) }),
    );
    const finished = output.sprintCounts
      .map((count, sprints) => ({ count, sprints }))
      .filter(({ count }) => count > 0)
      .map(({ sprints }) => sprints);
    expect(Math.min(...finished)).toBeGreaterThanOrEqual(15);
    expect(Math.max(...finished)).toBeLessThanOrEqual(100);
    expect(Math.max(...finished) - Math.min(...finished)).toBeGreaterThan(5);
  });

  it('interpole le run du départ à la fin selon l’avancement (E03-REQ-05)', () => {
    const atStart = simulateMonteCarlo(input({ run: runOf(0.3, 0) }));
    const atEnd = simulateMonteCarlo(input({ run: runOf(0, 0.3) }));
    const both = simulateMonteCarlo(input({ run: runOf(0.3, 0.3) }));
    // Le run au départ pèse plus que le run en fin de projet, que les tirages atteignent moins.
    expect(chancesWithin(atStart, 5)).toBeLessThan(chancesWithin(atEnd, 5));
    expect(chancesWithin(atEnd, 5)).toBeLessThan(chancesWithin(baseline, 5));
    expect(chancesWithin(both, 5)).toBeLessThan(chancesWithin(atStart, 5));
    expect(both.p85).toBeGreaterThan(baseline.p85);
  });

  it('retarde le P85 avec 1,5 US de feedback par sprint review (E03-REQ-07)', () => {
    const output = simulateMonteCarlo(input({ feedback: feedbackOf(THRESHOLD_1_5) }));
    expect(output.p85).toBeGreaterThan(baseline.p85);
    expect(output.feedbackStories).toBeGreaterThan(0);
  });

  it('classe ≈ 2/3 des US de feedback dans une cible de 12 US sur 18, de taille 3, 5, 8 ou 13 (E03-REQ-09, 10)', () => {
    const output = simulateMonteCarlo(input({ feedback: feedbackOf(THRESHOLD_2, 12 / 18) }));
    expect(output.feedbackStories).toBeGreaterThan(10_000);
    expect(output.feedbackStoriesInTarget / output.feedbackStories).toBeCloseTo(2 / 3, 1);
    // Taille moyenne de 3, 5, 8, 13 : 7,25.
    const meanSize = output.feedbackPoints / output.feedbackStoriesInTarget;
    expect(Math.abs(meanSize - 7.25)).toBeLessThan(0.1);
    const single = simulateMonteCarlo(
      input({ feedback: { ...feedbackOf(THRESHOLD_2), sizes: [7] } }),
    );
    expect(single.feedbackPoints).toBe(7 * single.feedbackStoriesInTarget);
  });

  it('ne classe aucune US de feedback dans une cible de part nulle : P85 inchangé', () => {
    const output = simulateMonteCarlo(input({ feedback: feedbackOf(THRESHOLD_3, 0) }));
    expect(output.feedbackStories).toBeGreaterThan(0);
    expect(output.feedbackStoriesInTarget).toBe(0);
    expect(output.feedbackPoints).toBe(0);
  });

  it('ne tire de feedback qu’après un sprint qui ne livre pas la cible (E03-REQ-07)', () => {
    const output = simulateMonteCarlo(
      input({ velocities: [10], targetPoints: 10, feedback: feedbackOf(THRESHOLD_3, 1) }),
    );
    expect(output.sprintCounts[1]).toBe(10_000);
    expect(output.feedbackStories).toBe(0);
  });

  it('rend le même résultat pour la même graine, run et feedback compris (E03-REQ-13, INV-7)', () => {
    const hazards = { run: runOf(0.1, 0.3), feedback: feedbackOf(THRESHOLD_1_5) };
    expect(simulateMonteCarlo(input(hazards))).toEqual(simulateMonteCarlo(input(hazards)));
  });
});

describe('drawPoisson (E03-REQ-07, 08)', () => {
  it('a une moyenne et une variance ≈ λ = 1,5 avec le seuil exp(−1,5)', () => {
    const next = createSeededRandom(SEED);
    const cumulative = poissonCumulative(THRESHOLD_1_5, 1.5);
    const draws = Array.from({ length: 100_000 }, () => drawPoisson(next, cumulative));
    const mean = draws.reduce((sum, k) => sum + k, 0) / draws.length;
    const variance = draws.reduce((sum, k) => sum + (k - mean) ** 2, 0) / draws.length;
    expect(Math.abs(mean - 1.5)).toBeLessThan(0.02);
    expect(Math.abs(variance - 1.5)).toBeLessThan(0.05);
    expect(draws.every((k) => Number.isInteger(k) && k >= 0)).toBe(true);
  });

  it('rend 0 avec le seuil 1 (λ = 0)', () => {
    const next = createSeededRandom(SEED);
    const cumulative = poissonCumulative(1, 0);
    expect(Array.from({ length: 100 }, () => drawPoisson(next, cumulative))).toEqual(
      new Array(100).fill(0),
    );
  });

  it('construit P(X ≤ k) sans Math.exp, de exp(−λ) jusqu’à 1', () => {
    const cumulative = poissonCumulative(THRESHOLD_3, 3);
    expect(cumulative[0]).toBe(THRESHOLD_3);
    // P(X ≤ 1) = e^−3 × (1 + 3) ; P(X ≤ 2) = e^−3 × (1 + 3 + 4,5).
    expect(cumulative[1]).toBeCloseTo(THRESHOLD_3 * 4, 15);
    expect(cumulative[2]).toBeCloseTo(THRESHOLD_3 * 8.5, 15);
    expect(cumulative[cumulative.length - 1]).toBe(1);
    expect([...cumulative].every((value, k) => k === 0 || value >= cumulative[k - 1])).toBe(true);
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

/**
 * Règles de la fonction `simulate` de l'ébauche (run interpolé, variation, plafond, feedback après
 * un sprint non final), écrites sans optimisation avec le générateur avec graine. Les tirages
 * suivent le moteur, pas l'ébauche : run tiré seulement s'il est réglé, Poisson par inversion, un
 * tirage par US de feedback pour la cible et la taille (même loi des tirages). Contrôle que les
 * optimisations du moteur ne changent aucun décompte.
 */
function sketchWithHazards(input: MonteCarloInput): number[] {
  const { velocities, targetPoints, trials, maxSprints, seed, run, feedback, team } = input;
  const next = createSeededRandom(seed);
  const uniform = () => next() / 2 ** 32;
  const counts = new Array<number>(maxSprints + 1).fill(0);
  const withRun = run.start > 0 || run.end > 0;
  const tolerance = (points: number) => points - 1e-9 * Math.max(1, points);
  for (let i = 0; i < trials; i++) {
    let scope = targetPoints;
    let done = 0;
    let n = 0;
    while (done < tolerance(scope) && n < maxSprints) {
      let r = 0;
      let f = 1;
      if (withRun) {
        const frac = Math.min(1, done / targetPoints);
        r = Math.min(
          run.cap,
          (run.start + (run.end - run.start) * frac) *
            (run.variationMin + (run.variationMax - run.variationMin) * uniform()),
        );
      }
      if (team !== null && n + 1 >= team.changeSprint) {
        // Rang dans la nouvelle équipe, à partir de 1, comme `j` dans l'ébauche.
        const j = n + 2 - team.changeSprint;
        f =
          teamCapacityAt(team, n + 1) *
          (1 +
            (uniform() * 2 - 1) *
              (j <= team.earlySprints ? team.uncertaintyEarly : team.uncertaintyLate));
      }
      const velocity = velocities[randomIndex(next, velocities.length)];
      done += team !== null ? velocity * f * (1 - r) : velocity * (1 - r);
      n++;
      if (feedback.poissonThreshold < 1 && done < tolerance(scope)) {
        const k = drawPoisson(next, poissonCumulative(feedback.poissonThreshold, feedback.mean));
        for (let j = 0; j < k; j++) {
          // Un tirage par US : dans la cible sous sa part, puis taille lue sur le même tirage.
          const u = uniform();
          if (u < feedback.targetShare) {
            const sizes = feedback.sizes;
            scope +=
              sizes[
                Math.min(sizes.length - 1, Math.floor((u / feedback.targetShare) * sizes.length))
              ];
          }
        }
      }
    }
    counts[n]++;
  }
  return counts;
}

describe('simulateMonteCarlo rend les décomptes de sa version écrite sans optimisation (E03-REQ-05 à 10)', () => {
  const cases: [string, Partial<MonteCarloInput>][] = [
    ['sans run ni feedback', {}],
    ['run 10 % → 30 %', { run: runOf(0.1, 0.3) }],
    ['run 30 % → 0 %', { run: runOf(0.3, 0) }],
    ['feedback 1,5', { feedback: feedbackOf(THRESHOLD_1_5) }],
    ['run 30 % → 60 % et feedback 3', { run: runOf(0.3, 0.6), feedback: feedbackOf(THRESHOLD_3) }],
    [
      'historique décimal, run et feedback 2',
      {
        velocities: [3.3, 4.1, 2.7],
        targetPoints: 40,
        run: runOf(0.2, 0.4),
        feedback: feedbackOf(THRESHOLD_2, 0.5),
      },
    ],
    [
      '+1 dév au sprint 1, goulot : les développeurs',
      { team: teamOf({ developersAfter: 5, bottleneck: 'developers' }) },
    ],
    ['−1 dév au sprint 3', { team: teamOf({ developersAfter: 3, bottleneck: 'developers' }, 3) }],
    [
      '+2 testeurs au sprint 2, run 10 % → 30 % et feedback 1,5',
      {
        team: teamOf({ testersAfter: 3, bottleneck: 'testers' }, 2),
        run: runOf(0.1, 0.3),
        feedback: feedbackOf(THRESHOLD_1_5),
      },
    ],
  ];
  for (const [name, overrides] of cases) {
    it(name, () => {
      const hazards = input({ ...overrides, trials: 2_000 });
      expect(simulateMonteCarlo(hazards).sprintCounts).toEqual(sketchWithHazards(hazards));
    });
  }
});

describe('teamCapacities, capacité de la nouvelle équipe (E04-REQ-05, 07 à 11)', () => {
  it('rend null pour une équipe inchangée, quels que soient le goulot (E04-REQ-05)', () => {
    for (const bottleneck of ['balanced', 'testers', 'developers'] as const) {
      expect(teamCapacities({ ...UNCHANGED, bottleneck }, TEAM_PARAMETERS)).toBeNull();
    }
  });

  it('4 dév et 1 testeur, puis 5 dév, goulot : les développeurs → 1,025 ; 1,10 ; 1,20 ; 1,25 (E04-REQ-07, 08, 10)', () => {
    const capacities = teamCapacities(
      { ...UNCHANGED, developersAfter: 5, bottleneck: 'developers' },
      TEAM_PARAMETERS,
    )!;
    expect(capacities).toHaveLength(4);
    [1.025, 1.1, 1.2, 1.25].forEach((expected, i) =>
      expect(capacities[i]).toBeCloseTo(expected, 12),
    );
  });

  it('même équipe, goulot équilibré : capacité 1 partout, le testeur limite (E04-REQ-10)', () => {
    expect(
      teamCapacities({ ...UNCHANGED, developersAfter: 5, bottleneck: 'balanced' }, TEAM_PARAMETERS),
    ).toEqual([1, 1, 1, 1]);
  });

  it('goulot : les testeurs, +1 testeur → la réserve des dév limite à 1,25 (E04-REQ-10)', () => {
    const capacities = teamCapacities(
      { ...UNCHANGED, testersAfter: 2, bottleneck: 'testers' },
      TEAM_PARAMETERS,
    )!;
    // Testeurs : 0,8 + 0,3 = 1,1 ; 0,8 + 0,6 = 1,4 ; puis plafonnés par les dév à 1,25.
    [1.1, 1.25, 1.25, 1.25].forEach((expected, i) =>
      expect(capacities[i]).toBeCloseTo(expected, 12),
    );
  });

  it('4 dév puis 3, goulot : les développeurs, sprint 3 → 1 aux sprints 1 et 2, 0,75 dès le sprint 3 (E04-REQ-09)', () => {
    const team = teamOf({ developersAfter: 3, bottleneck: 'developers' }, 3);
    expect(team!.capacities).toEqual([0.75, 0.75, 0.75, 0.75]);
    expect([1, 2, 3, 4, 10, 200].map((sprint) => teamCapacityAt(team, sprint))).toEqual([
      1, 1, 0.75, 0.75, 0.75, 0.75,
    ]);
    expect(teamCapacityAt(null, 5)).toBe(1);
  });

  it('4 dév et 0 testeur, puis 4 dév et 2 testeurs → capacité 1 partout, sur les seuls dév (E04-REQ-10)', () => {
    for (const bottleneck of ['balanced', 'developers'] as const) {
      expect(
        teamCapacities(
          { ...UNCHANGED, testersBefore: 0, testersAfter: 2, bottleneck },
          TEAM_PARAMETERS,
        ),
      ).toEqual([1, 1, 1, 1]);
    }
  });

  it('1 testeur puis 0, goulot équilibré → capacité plancher 0,05 (E04-REQ-11)', () => {
    expect(teamCapacities({ ...UNCHANGED, testersAfter: 0 }, TEAM_PARAMETERS)).toEqual([
      0.05, 0.05, 0.05, 0.05,
    ]);
  });

  it('retire l’accompagnement des présents sans descendre sous zéro', () => {
    // 1 dév rejoint par 10 : max(0, 1 − 0,2 × 10) + 10 × 0,3 = 3 au premier sprint.
    const capacities = teamCapacities(
      { ...UNCHANGED, developersBefore: 1, developersAfter: 11, testersBefore: 0, testersAfter: 0 },
      TEAM_PARAMETERS,
    )!;
    expect(capacities[0]).toBeCloseTo(3, 12);
    expect(capacities[3]).toBe(11);
  });
});

describe('simulateMonteCarlo avec un changement d’équipe (E04)', () => {
  const baseline = simulateMonteCarlo(input({}));
  const plusOneDeveloper = teamOf({ developersAfter: 5, bottleneck: 'developers' });

  it('ne tire rien de plus pour une équipe inchangée : chiffres d’avant (E04-REQ-05)', () => {
    expect(teamOf({ bottleneck: 'developers' }, 7)).toBeNull();
    expect([baseline.p50, baseline.p85, chancesWithin(baseline, 5)]).toEqual([5, 6, 0.8317]);
  });

  it('tire le facteur d’incertitude dans [0,8 ; 1,2] sur les sprints 1 à 3 (E04-REQ-13)', () => {
    const team: MonteCarloTeam = { ...plusOneDeveloper!, capacities: [1, 1, 1, 1] };
    // 10 points tirés, facteur ≥ 0,8 : 8 points livrés au premier sprint, toujours.
    expect(
      simulateMonteCarlo(input({ velocities: [10], targetPoints: 8, team })).sprintCounts[1],
    ).toBe(10_000);
    // Facteur < 1,2 : 12 points ne sont jamais livrés au premier sprint.
    const twelve = simulateMonteCarlo(input({ velocities: [10], targetPoints: 12, team }));
    expect(twelve.sprintCounts[1]).toBe(0);
    expect(twelve.sprintCounts[2]).toBe(10_000);
    // Les deux bornes sont approchées : environ la moitié des facteurs dépasse 1.
    const ten = simulateMonteCarlo(input({ velocities: [10], targetPoints: 10, team }));
    expect(ten.sprintCounts[1] / 10_000).toBeCloseTo(0.5, 1);
  });

  it('tire le facteur d’incertitude dans [0,9 ; 1,1] à partir du quatrième sprint (E04-REQ-13)', () => {
    // Capacité nulle sur les trois premiers sprints : seul le quatrième livre.
    const team: MonteCarloTeam = { ...plusOneDeveloper!, capacities: [0, 0, 0, 1] };
    expect(
      simulateMonteCarlo(input({ velocities: [10], targetPoints: 9, team })).sprintCounts[4],
    ).toBe(10_000);
    const eleven = simulateMonteCarlo(input({ velocities: [10], targetPoints: 11, team }));
    expect(eleven.sprintCounts[4]).toBe(0);
    expect(eleven.sprintCounts[5]).toBe(10_000);
    // Sprint du changement 3 : les sprints 1 et 2 livrent 10 points sans tirage, le 3 rien.
    const late: MonteCarloTeam = { ...team, changeSprint: 3 };
    expect(
      simulateMonteCarlo(input({ velocities: [10], targetPoints: 20, team: late })).sprintCounts[2],
    ).toBe(10_000);
    expect(
      simulateMonteCarlo(input({ velocities: [10], targetPoints: 29, team: late })).sprintCounts[6],
    ).toBe(10_000);
  });

  it('avance le P85 de l’exemple avec un dév de plus au sprint 1, goulot : les développeurs (E04-REQ-14)', () => {
    const output = simulateMonteCarlo(input({ team: plusOneDeveloper }));
    expect(output.p85).toBeLessThan(6);
    expect(chancesWithin(output, 5)).toBeGreaterThan(chancesWithin(baseline, 5));
    expect(simulateMonteCarlo(input({ team: plusOneDeveloper }))).toEqual(output);
  });

  it('applique la capacité avant le run : P85 avec l’équipe et le run ≥ P85 avec l’équipe seule (E04-REQ-14)', () => {
    const teamOnly = simulateMonteCarlo(input({ team: plusOneDeveloper }));
    const withRun = simulateMonteCarlo(input({ team: plusOneDeveloper, run: runOf(0.1, 0.3) }));
    expect(withRun.p85).toBeGreaterThanOrEqual(teamOnly.p85);
    // Run toujours plafonné à 90 % : 10 points × 1,25 × 0,1 livrés par sprint, au-delà du rang 3.
    const capped = simulateMonteCarlo(
      input({
        velocities: [10],
        targetPoints: 10,
        run: { start: 1, end: 1, variationMin: 1, variationMax: 1, cap: 0.9 },
        team: { ...plusOneDeveloper!, capacities: [1.25], uncertaintyEarly: 0, uncertaintyLate: 0 },
      }),
    );
    expect(capped.sprintCounts[8]).toBe(10_000);
  });

  it('retarde le P85 quand l’équipe perd un dév dès le sprint 1', () => {
    const output = simulateMonteCarlo(
      input({ team: teamOf({ developersAfter: 3, bottleneck: 'developers' }) }),
    );
    expect(output.p85).toBeGreaterThan(baseline.p85);
  });
});
