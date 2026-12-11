import { parseVelocityHistory, validateBacklog } from '../backlog-import';
import { MAX_SPRINTS, createExampleForecast } from '../model';
import {
  Hazards,
  NO_HAZARDS,
  buildComparison,
  buildResult,
  comparisonTargetsWithPoints,
  sameSimulationInputs,
  simulateTargets,
  simulationInputsFor,
  simulationKey,
  simulationTargetFor,
  summarizeTarget,
} from './forecast-calculation';

/** Saisies validées de l'exemple intégré : MoSCoW, Must + Should, échéance 5. */
function exampleInputs(hazards: Hazards = NO_HAZARDS) {
  const forecast = createExampleForecast();
  const stories = validateBacklog(forecast.userStories, forecast.technique).userStories;
  const velocities = parseVelocityHistory(forecast.velocityHistory).velocities;
  const targets = comparisonTargetsWithPoints(forecast.technique, forecast.target, null, stories);
  const summary = summarizeTarget(forecast.target, stories);
  const inputs = simulationInputsFor(
    velocities,
    forecast.seed,
    hazards,
    [...targets, summary].map((target) => simulationTargetFor(target, stories.length, hazards)),
  );
  const outputs = simulateTargets(inputs);
  const result = buildResult({
    output: outputs.get(simulationKey(simulationTargetFor(summary, stories.length, hazards)))!,
    velocities,
    targetPoints: summary.points,
    deadline: forecast.deadline,
    seed: forecast.seed,
  });
  const rows = buildComparison({
    targets,
    current: forecast.target,
    deadline: forecast.deadline,
    velocities,
    backlogStoryCount: stories.length,
    hazards,
    outputs,
  });
  return { forecast, stories, velocities, targets, summary, inputs, outputs, result, rows };
}

describe('forecast-calculation', () => {
  it('calcule le Résultat de l’exemple : MC P85 6, P50 5, 83 % ; Gauss 6, 5, 81 %', () => {
    const { summary, result } = exampleInputs();
    expect(summary.points).toBe(128);
    expect(result.deadline).toBe(5);
    expect(result.monteCarlo.p50).toBe(5);
    expect(result.monteCarlo.p85).toBe(6);
    expect(result.monteCarlo.chancesWithinDeadline).toBe(0.8317);
    expect(result.gauss.p50).toBe(5);
    expect(result.gauss.p85).toBe(6);
    expect(Math.round(result.gauss.chancesWithinDeadline * 100)).toBe(81);
    expect(result.gauss.cumulative).toHaveLength(MAX_SPRINTS + 1);
  });

  it('compare les cibles MoSCoW de l’exemple, la cible affichée active', () => {
    const { rows } = exampleInputs();
    expect(rows.map((row) => row.target.kind)).toEqual([
      'must',
      'mustShould',
      'mustShouldCould',
      'all',
    ]);
    expect(rows.map((row) => row.points)).toEqual([81, 128, 157, 183]);
    expect(rows.map((row) => row.active)).toEqual([false, true, false, false]);
    expect(rows[1].monteCarlo!.chancesWithinDeadline).toBe(0.8317);
    expect(Math.round(rows[1].gauss!.chancesWithinDeadline * 100)).toBe(81);
  });

  it('garde une cible sans US sans simulation ni loi de Gauss', () => {
    const stories = validateBacklog(
      [{ title: 'A', points: '3', priority: 'S' }],
      'moscow',
    ).userStories;
    const velocities = [10, 10, 10];
    const targets = comparisonTargetsWithPoints('moscow', { kind: 'all' }, null, stories);
    const summary = summarizeTarget({ kind: 'must' }, stories);
    expect(summary).toMatchObject({ points: 0, storyCount: 0, pointsShare: 0 });
    const inputs = simulationInputsFor(
      velocities,
      1,
      NO_HAZARDS,
      targets.map((row) => simulationTargetFor(row, stories.length, NO_HAZARDS)),
    );
    expect(inputs.targets).toEqual([{ points: 3, feedbackShare: 0 }]);
    const rows = buildComparison({
      targets,
      current: { kind: 'all' },
      deadline: 5,
      velocities,
      backlogStoryCount: stories.length,
      hazards: NO_HAZARDS,
      outputs: simulateTargets(inputs),
    });
    const must = rows.find((row) => row.target.kind === 'must')!;
    expect(must.points).toBe(0);
    expect(must.monteCarlo).toBeNull();
    expect(must.gauss).toBeNull();
  });

  it('donne la même clé de tirages quels que soient l’ordre et les doublons des totaux, une autre selon la graine ou les vélocités', () => {
    const totals = (points: number[]) => points.map((p) => ({ points: p, feedbackShare: 0 }));
    const a = simulationInputsFor([10, 12, 11], 7, NO_HAZARDS, totals([8, 3, 8, 0]));
    const b = simulationInputsFor([10, 12, 11], 7, NO_HAZARDS, totals([3, 8]));
    expect(a.targets.map((target) => target.points)).toEqual([3, 8]);
    expect(sameSimulationInputs(a, b)).toBe(true);
    expect(
      sameSimulationInputs(a, simulationInputsFor([10, 12, 11], 8, NO_HAZARDS, totals([3, 8]))),
    ).toBe(false);
    expect(
      sameSimulationInputs(a, simulationInputsFor([10, 12], 7, NO_HAZARDS, totals([3, 8]))),
    ).toBe(false);
    const withRun = { ...NO_HAZARDS, runEndPercent: 10 };
    expect(
      sameSimulationInputs(a, simulationInputsFor([10, 12, 11], 7, withRun, totals([3, 8]))),
    ).toBe(false);
  });

  it('ignore la part de feedback quand le feedback est nul, la garde sinon', () => {
    const target = { points: 13, storyCount: 2 };
    expect(simulationTargetFor(target, 4, NO_HAZARDS)).toEqual({ points: 13, feedbackShare: 0 });
    const withFeedback = { ...NO_HAZARDS, feedbackPerReview: 1 };
    expect(simulationTargetFor(target, 4, withFeedback)).toEqual({
      points: 13,
      feedbackShare: 0.5,
    });
    // Deux cibles de mêmes points et de parts différentes : deux simulations avec feedback.
    const targets = [target, { points: 13, storyCount: 3 }];
    const count = (hazards: Hazards) =>
      simulationInputsFor(
        [10, 11, 12],
        1,
        hazards,
        targets.map((option) => simulationTargetFor(option, 4, hazards)),
      ).targets.length;
    expect(count(NO_HAZARDS)).toBe(1);
    expect(count(withFeedback)).toBe(2);
  });

  describe('run et feedback (E03)', () => {
    const baseline = exampleInputs();

    it('rend exactement les chiffres d’avant à zéro : P85 6, P50 5, 83 % ; Gauss 81 % (E03-REQ-13)', () => {
      const { result, rows } = exampleInputs({ ...NO_HAZARDS });
      expect([result.monteCarlo.p85, result.monteCarlo.p50]).toEqual([6, 5]);
      expect(result.monteCarlo.chancesWithinDeadline).toBe(0.8317);
      expect(Math.round(result.gauss.chancesWithinDeadline * 100)).toBe(81);
      expect(result).toEqual(baseline.result);
      expect(rows).toEqual(baseline.rows);
    });

    const settings: [string, Hazards][] = [
      ['run 10 % → 30 %', { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 0 }],
      ['feedback 1', { runStartPercent: 0, runEndPercent: 0, feedbackPerReview: 1 }],
      [
        'run 10 % → 30 % et feedback 1',
        { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 1 },
      ],
    ];
    for (const [name, hazards] of settings) {
      it(`retarde le P85 Monte Carlo, Gauss inchangé : ${name} (E03-REQ-28, INV-2)`, () => {
        const { result, rows } = exampleInputs(hazards);
        expect(result.monteCarlo.p85).toBeGreaterThan(6);
        expect(result.monteCarlo.chancesWithinDeadline).toBeLessThan(0.8317);
        expect(result.gauss).toEqual(baseline.result.gauss);
        expect(rows.map((row) => row.gauss)).toEqual(baseline.rows.map((row) => row.gauss));
      });
    }

    it('donne à la ligne affichée les chiffres de la carte Monte Carlo, chaque ligne avec sa part (E03-REQ-12)', () => {
      const hazards = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 1 };
      const { result, rows, inputs, stories } = exampleInputs(hazards);
      const active = rows.find((row) => row.active)!;
      expect(active.monteCarlo).toEqual({
        p85: result.monteCarlo.p85,
        chancesWithinDeadline: result.monteCarlo.chancesWithinDeadline,
        cappedTrials: result.monteCarlo.cappedTrials,
      });
      // Une simulation par cible MoSCoW, chacune avec sa part : 7, 12, 16 et 18 US sur 18.
      expect(inputs.targets.map((target) => target.feedbackShare * stories.length)).toEqual([
        7, 12, 16, 18,
      ]);
      // Le feedback pèse plus sur une cible plus large.
      const p85 = rows.map((row) => row.monteCarlo!.p85);
      expect([...p85].sort((a, b) => a - b)).toEqual(p85);
    });

    it('rend les mêmes chiffres pour les mêmes saisies et la même graine (E03-REQ-13, INV-7)', () => {
      const hazards = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 1 };
      const first = exampleInputs(hazards);
      const second = exampleInputs(hazards);
      expect(second.result).toEqual(first.result);
      expect(second.rows).toEqual(first.rows);
    });
  });
});
