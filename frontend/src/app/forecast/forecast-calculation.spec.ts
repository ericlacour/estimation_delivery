import { parseVelocityHistory, validateBacklog } from '../backlog-import';
import { MAX_SPRINTS, createExampleForecast } from '../model';
import {
  buildComparison,
  buildResult,
  comparisonTargetsWithPoints,
  sameSimulationInputs,
  simulateTotals,
  simulationInputsFor,
  summarizeTarget,
} from './forecast-calculation';

/** Saisies validées de l'exemple intégré : MoSCoW, Must + Should, échéance 5. */
function exampleInputs() {
  const forecast = createExampleForecast();
  const stories = validateBacklog(forecast.userStories, forecast.technique).userStories;
  const velocities = parseVelocityHistory(forecast.velocityHistory).velocities;
  const targets = comparisonTargetsWithPoints(forecast.technique, forecast.target, null, stories);
  const summary = summarizeTarget(forecast.target, stories);
  const inputs = simulationInputsFor(velocities, forecast.seed, [
    ...targets.map((row) => row.points),
    summary.points,
  ]);
  return { forecast, stories, velocities, targets, summary, outputs: simulateTotals(inputs) };
}

describe('forecast-calculation', () => {
  it('calcule le Résultat de l’exemple : MC P85 6, P50 5, 83 % ; Gauss 6, 5, 81 %', () => {
    const { forecast, velocities, summary, outputs } = exampleInputs();
    expect(summary.points).toBe(128);
    const result = buildResult({
      output: outputs.get(summary.points)!,
      velocities,
      targetPoints: summary.points,
      deadline: forecast.deadline,
      seed: forecast.seed,
    });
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
    const { forecast, velocities, targets, outputs } = exampleInputs();
    const rows = buildComparison({
      targets,
      current: forecast.target,
      deadline: forecast.deadline,
      velocities,
      outputs,
    });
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
      targets.map((row) => row.points),
    );
    expect(inputs.totals).toEqual([3]);
    const rows = buildComparison({
      targets,
      current: { kind: 'all' },
      deadline: 5,
      velocities,
      outputs: simulateTotals(inputs),
    });
    const must = rows.find((row) => row.target.kind === 'must')!;
    expect(must.points).toBe(0);
    expect(must.monteCarlo).toBeNull();
    expect(must.gauss).toBeNull();
  });

  it('donne la même clé de tirages quels que soient l’ordre et les doublons des totaux, une autre selon la graine ou les vélocités', () => {
    const a = simulationInputsFor([10, 12, 11], 7, [8, 3, 8, 0]);
    const b = simulationInputsFor([10, 12, 11], 7, [3, 8]);
    expect(a.totals).toEqual([3, 8]);
    expect(sameSimulationInputs(a, b)).toBe(true);
    expect(sameSimulationInputs(a, simulationInputsFor([10, 12, 11], 8, [3, 8]))).toBe(false);
    expect(sameSimulationInputs(a, simulationInputsFor([10, 12], 7, [3, 8]))).toBe(false);
  });
});
