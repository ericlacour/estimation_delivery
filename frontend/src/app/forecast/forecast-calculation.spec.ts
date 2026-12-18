import {
  parseFinishedSprintVelocity,
  parseVelocityHistory,
  readHistorySprints,
  validateBacklog,
} from '../backlog-import';
import { MonteCarloOutput, chancesWithin, percentileFromCounts } from '../engine';
import {
  DEFAULT_TEAM,
  MAX_SPRINTS,
  NO_HAZARDS,
  TeamComposition,
  announcementOf,
  createExampleForecast,
  formatChances,
  passedDeadlineText,
} from '../model';
import {
  Hazards,
  NO_REFINEMENT,
  buildComparison,
  buildHazardContributions,
  buildResult,
  comparisonTargetsWithPoints,
  hazardVariantInputsFor,
  hazardVariantsOf,
  hazardVariantKey,
  observedAdoptionOf,
  observedFeedbackOf,
  observedRunOf,
  openStoryCountOf,
  progressOf,
  recalibratedTeam,
  refinementOf,
  runStartFor,
  sameHazardVariantInputs,
  sameSimulationInputs,
  sameTeamChange,
  simulateHazardVariants,
  simulateTargets,
  simulationInputsFor,
  simulationKey,
  simulationTargetFor,
  summarizeTarget,
  teamChangeOf,
  teamOutlookOf,
} from './forecast-calculation';

/** Variante de base des ajouts : sans run, feedback ni changement d'équipe. */
const BASE = { hazards: NO_HAZARDS, team: false } as const;

/** Saisies validées de l'exemple intégré : MoSCoW, Must + Should, échéance 5. */
function exampleInputs(hazards: Hazards = NO_HAZARDS, team: TeamComposition | null = null) {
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
    team,
  );
  const outputs = simulateTargets(inputs);
  const main = outputs.get(simulationKey(simulationTargetFor(summary, stories.length, hazards)))!;
  const result = buildResult({
    output: main,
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
    openStoryCount: stories.length,
    hazards,
    outputs,
  });
  const variantInputs = hazardVariantInputsFor(
    velocities,
    forecast.seed,
    hazards,
    summary,
    stories.length,
    team,
  );
  const variants = simulateHazardVariants(variantInputs);
  const contributions = buildHazardContributions(hazards, variants, main, team !== null);
  return {
    forecast,
    stories,
    velocities,
    targets,
    summary,
    inputs,
    outputs,
    result,
    rows,
    variantInputs,
    variants,
    contributions,
  };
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

  it('accorde les chances Monte Carlo au P85 sur un décompte réel de tirages (E08-REQ-13, 14)', () => {
    /** 10 000 tirages : `within` finis en 5 ou 6 sprints, le reste en 7. */
    const outputFor = (within: number): MonteCarloOutput => {
      const sprintCounts = new Array<number>(MAX_SPRINTS + 1).fill(0);
      sprintCounts[5] = 4000;
      sprintCounts[6] = within - 4000;
      sprintCounts[7] = 10000 - within;
      return {
        trials: 10000,
        sprintCounts,
        p50: percentileFromCounts(sprintCounts, 10000, 0.5),
        p85: percentileFromCounts(sprintCounts, 10000, 0.85),
        cappedTrials: 0,
        feedbackStories: 0,
        feedbackStoriesInTarget: 0,
        feedbackPoints: 0,
      };
    };
    const shown = (within: number) => {
      const { monteCarlo, deadline } = buildResult({
        output: outputFor(within),
        velocities: [10, 12, 15],
        targetPoints: 79,
        deadline: 6,
        seed: 1,
      });
      return {
        p85: monteCarlo.p85,
        chances: monteCarlo.chancesWithinDeadline,
        text: formatChances(monteCarlo.chancesWithinDeadline, monteCarlo.p85 > deadline),
      };
    };
    // 8 500 tirages sur 10 000 : 0,85 tout rond, mais un P85 à l'échéance + 1, donc « 84 % ».
    expect(shown(8500)).toEqual({ p85: 7, chances: 0.85, text: '84\u00a0%' });
    expect(shown(8496)).toEqual({ p85: 7, chances: 0.8496, text: '84\u00a0%' });
    // 8 501 tirages : le P85 tombe à l'échéance, « 85 % » est juste.
    expect(shown(8501)).toEqual({ p85: 6, chances: 0.8501, text: '85\u00a0%' });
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
      [
        {
          title: 'A',
          points: '3',
          priority: 'S',
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
      ],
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
    expect(inputs.targets).toEqual([{ points: 3, feedbackShare: 0, runStart: 0 }]);
    const rows = buildComparison({
      targets,
      current: { kind: 'all' },
      deadline: 5,
      velocities,
      openStoryCount: stories.length,
      hazards: NO_HAZARDS,
      outputs: simulateTargets(inputs),
    });
    const must = rows.find((row) => row.target.kind === 'must')!;
    expect(must.points).toBe(0);
    expect(must.monteCarlo).toBeNull();
    expect(must.gauss).toBeNull();
  });

  it('donne la même clé de tirages quels que soient l’ordre et les doublons des totaux, une autre selon la graine ou les vélocités', () => {
    const totals = (points: number[]) =>
      points.map((p) => ({ points: p, feedbackShare: 0, runStart: 0 }));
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

  it('ne compte pas l’équipe inchangée, quels que soient le goulot et le sprint ; compte tout changement (E04-REQ-05)', () => {
    expect(teamChangeOf(DEFAULT_TEAM)).toBeNull();
    expect(teamChangeOf({ ...DEFAULT_TEAM, bottleneck: 'testers', changeSprint: 9 })).toBeNull();
    const plusOne = { ...DEFAULT_TEAM, developersAfter: 5 };
    expect(teamChangeOf(plusOne)).toBe(plusOne);
    expect(sameTeamChange(null, null)).toBe(true);
    expect(sameTeamChange(plusOne, null)).toBe(false);
    expect(sameTeamChange(plusOne, { ...plusOne })).toBe(true);
    expect(sameTeamChange(plusOne, { ...plusOne, changeSprint: 2 })).toBe(false);
    expect(sameTeamChange(plusOne, { ...plusOne, bottleneck: 'developers' })).toBe(false);
    const totals = [{ points: 8, feedbackShare: 0, runStart: 0 }];
    const a = simulationInputsFor([10, 12, 11], 7, NO_HAZARDS, totals, plusOne);
    expect(a.team).toBe(plusOne);
    expect(sameSimulationInputs(a, simulationInputsFor([10, 12, 11], 7, NO_HAZARDS, totals))).toBe(
      false,
    );
    expect(
      sameSimulationInputs(
        a,
        simulationInputsFor([10, 12, 11], 7, NO_HAZARDS, totals, { ...plusOne }),
      ),
    ).toBe(true);
    // Mêmes points, mêmes tirages jusqu'au sprint du changement, puis le dév de plus avance la cible.
    const outputs = (team: typeof plusOne | null) =>
      simulateTargets(
        simulationInputsFor(
          [10, 12, 11],
          7,
          NO_HAZARDS,
          [{ points: 60, feedbackShare: 0, runStart: 0 }],
          team,
        ),
      ).get('60|0|0')!;
    expect(outputs(plusOne).p85).toBeLessThanOrEqual(outputs(null).p85);
    expect(outputs(plusOne).sprintCounts).not.toEqual(outputs(null).sprintCounts);
  });

  describe('reste à faire (E07, story 7.1)', () => {
    const RUN = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 0 };

    it('recale le run de départ sur l’avancement, exactement celui d’E03 sans marque (AD-16, E07-REQ-27)', () => {
      expect(runStartFor(RUN, 0)).toBe(0.1);
      expect(runStartFor(RUN, 34 / 120)).toBe(0.1 + 0.2 * (34 / 120));
      expect(Math.round(progressOf({ points: 120, donePoints: 34 }) * 100)).toBe(28);
      expect(progressOf({ points: 0, donePoints: 0 })).toBe(0);
      expect(progressOf({ points: 13 })).toBe(0);
      expect(runStartFor(NO_HAZARDS, 0.5)).toBe(0);
    });

    it('simule les points restants, part de feedback et clé sans les US cochées (E07-REQ-10, 38)', () => {
      const withFeedback = { ...RUN, feedbackPerReview: 1 };
      // 10 US valides ; cible de 6 US dont 2 cochées : part 4 / 8.
      const target = { points: 120, storyCount: 6, donePoints: 34, doneStoryCount: 2 };
      const simulation = simulationTargetFor(target, 8, withFeedback);
      expect(simulation).toEqual({
        points: 86,
        feedbackShare: 0.5,
        runStart: 0.1 + 0.2 * (34 / 120),
      });
      expect(simulationKey(simulation)).toBe(`86|0.5|${0.1 + 0.2 * (34 / 120)}`);
      // Sans marque : la simulation d'E03.
      expect(simulationTargetFor({ points: 120, storyCount: 6 }, 10, withFeedback)).toEqual({
        points: 120,
        feedbackShare: 0.6,
        runStart: 0.1,
      });
    });

    it('compte l’avancement de chaque cible, sans les US cochées hors cible (E07-REQ-05)', () => {
      const raw = createExampleForecast().userStories.map((story, index) => ({
        ...story,
        // US 1 (Must, 8) et US 8 (Should, 13) cochées.
        done: index === 0 || index === 7,
      }));
      const stories = validateBacklog(raw, 'moscow').userStories;
      expect(openStoryCountOf(stories)).toBe(16);
      expect(summarizeTarget({ kind: 'must' }, stories)).toMatchObject({
        points: 81,
        donePoints: 8,
        doneStoryCount: 1,
        remainingPoints: 73,
        delivered: false,
      });
      const options = comparisonTargetsWithPoints('moscow', { kind: 'must' }, null, stories);
      expect(options.map((option) => [option.points, option.remainingPoints])).toEqual([
        [81, 73],
        [128, 107],
        [157, 136],
        [183, 162],
      ]);
    });

    it('dit la cible livrée quand toutes ses US à points sont cochées (E07-REQ-06)', () => {
      const stories = validateBacklog(
        [
          {
            title: 'A',
            points: '5',
            priority: 'M',
            done: true,
            actualPoints: null,
            feedback: false,
            addedAfterSprint: null,
          },
          {
            title: 'B',
            points: '3',
            priority: 'M',
            done: true,
            actualPoints: null,
            feedback: false,
            addedAfterSprint: null,
          },
          {
            title: 'C',
            points: '8',
            priority: 'S',
            done: false,
            actualPoints: null,
            feedback: false,
            addedAfterSprint: null,
          },
        ],
        'moscow',
      ).userStories;
      expect(summarizeTarget({ kind: 'must' }, stories)).toMatchObject({
        remainingPoints: 0,
        delivered: true,
      });
      expect(summarizeTarget({ kind: 'all' }, stories).delivered).toBe(false);
      expect(summarizeTarget({ kind: 'mustShouldCould' }, [])).toMatchObject({ delivered: false });
    });
  });

  it('ignore la part de feedback quand le feedback est nul, la garde sinon', () => {
    const target = { points: 13, storyCount: 2 };
    expect(simulationTargetFor(target, 4, NO_HAZARDS)).toEqual({
      points: 13,
      feedbackShare: 0,
      runStart: 0,
    });
    const withFeedback = { ...NO_HAZARDS, feedbackPerReview: 1 };
    expect(simulationTargetFor(target, 4, withFeedback)).toEqual({
      points: 13,
      feedbackShare: 0.5,
      runStart: 0,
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

  describe('ce que le run et le feedback ajoutent (story 3.2)', () => {
    const both = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 1 };

    it('donne le P85 sans aléas et ce qu’ajoutent le run, le feedback et les deux, sur l’exemple (E03-REQ-14 à 17)', () => {
      const { contributions, variants, result } = exampleInputs(both);
      expect(contributions).toEqual({
        baseP85: 6,
        baseCappedTrials: 0,
        run: { sprints: 1, capped: false },
        feedback: { sprints: 1, capped: false },
        team: null,
        both: { sprints: 3, capped: false },
        reinforce: true,
      });
      // Les deux ensemble : la simulation de la prévision, pas une variante de plus.
      expect(result.monteCarlo.p85 - contributions!.baseP85).toBe(contributions!.both!.sprints);
      expect([...variants.keys()]).toEqual([
        '0|0|0|sans équipe',
        '10|30|0|sans équipe',
        '0|0|1|sans équipe',
      ]);
    });

    it('tire les variantes avec la graine de la Prévision : mêmes ajouts au chiffre près (E03-REQ-19)', () => {
      const first = exampleInputs(both);
      const second = exampleInputs(both);
      expect(second.contributions).toEqual(first.contributions);
      expect(second.variants).toEqual(first.variants);
      // Sans aléas : la simulation de la prévision à zéro, mêmes tirages.
      const atZero = exampleInputs(NO_HAZARDS);
      expect(first.variants.get(hazardVariantKey(BASE))).toEqual(
        atZero.outputs.get(simulationKey(simulationTargetFor(atZero.summary, 18, NO_HAZARDS))),
      );
      // Run seul et feedback seul : les simulations de la prévision ainsi réglée.
      const runOnly = exampleInputs({ ...both, feedbackPerReview: 0 });
      expect(first.contributions!.run!.sprints).toBe(runOnly.result.monteCarlo.p85 - 6);
      const feedbackOnly = exampleInputs({ ...NO_HAZARDS, feedbackPerReview: 1 });
      expect(first.contributions!.feedback!.sprints).toBe(feedbackOnly.result.monteCarlo.p85 - 6);
    });

    it('avec le run seul, donne son ajout sans retirer la simulation de la prévision (E03-REQ-14)', () => {
      const runOnly = { ...both, feedbackPerReview: 0 };
      const { contributions, variants } = exampleInputs(runOnly);
      expect(contributions).toEqual({
        baseP85: 6,
        baseCappedTrials: 0,
        run: { sprints: 1, capped: false },
        feedback: null,
        team: null,
        both: null,
        reinforce: false,
      });
      expect([...variants.keys()]).toEqual([hazardVariantKey(BASE)]);
      expect(hazardVariantsOf({ ...NO_HAZARDS, feedbackPerReview: 2 })).toEqual([BASE]);
    });

    it('ne tire aucune variante et ne donne aucun ajout sans run ni feedback (E03-REQ-20)', () => {
      const { contributions, variants } = exampleInputs(NO_HAZARDS);
      expect(contributions).toBeNull();
      expect(variants.size).toBe(0);
    });

    it('ne relance les variantes que si les vélocités, la graine, les réglages ou la cible changent', () => {
      const a = hazardVariantInputsFor([20, 30, 25], 1, both, { points: 40, storyCount: 4 }, 10);
      const same = hazardVariantInputsFor(
        [20, 30, 25],
        1,
        { ...both },
        { points: 40, storyCount: 4 },
        10,
      );
      expect(sameHazardVariantInputs(a, same)).toBe(true);
      for (const other of [
        hazardVariantInputsFor([20, 30, 26], 1, both, { points: 40, storyCount: 4 }, 10),
        hazardVariantInputsFor([20, 30, 25], 2, both, { points: 40, storyCount: 4 }, 10),
        hazardVariantInputsFor(
          [20, 30, 25],
          1,
          { ...both, feedbackPerReview: 1.5 },
          { points: 40, storyCount: 4 },
          10,
        ),
        hazardVariantInputsFor([20, 30, 25], 1, both, { points: 41, storyCount: 4 }, 10),
        hazardVariantInputsFor([20, 30, 25], 1, both, { points: 40, storyCount: 5 }, 10),
        hazardVariantInputsFor([20, 30, 25], 1, both, { points: 40, storyCount: 4 }, 11),
      ]) {
        expect(sameHazardVariantInputs(a, other)).toBe(false);
      }
    });

    /** Simulation réduite à son P85 et à ses tirages arrêtés au plafond. */
    function output(p85: number, cappedTrials = 0): MonteCarloOutput {
      return {
        trials: 10_000,
        sprintCounts: [],
        p50: p85,
        p85,
        cappedTrials,
        feedbackStories: 0,
        feedbackStoriesInTarget: 0,
        feedbackPoints: 0,
      };
    }

    function contributionsOf(
      base: MonteCarloOutput,
      run: MonteCarloOutput,
      feedback: MonteCarloOutput,
      main: MonteCarloOutput,
    ) {
      const variants = new Map([
        [hazardVariantKey(BASE), base],
        [hazardVariantKey({ hazards: { ...both, feedbackPerReview: 0 }, team: false }), run],
        [
          hazardVariantKey({
            hazards: { ...both, runStartPercent: 0, runEndPercent: 0 },
            team: false,
          }),
          feedback,
        ],
      ]);
      return buildHazardContributions(both, variants, main)!;
    }

    it('dit que le run et le feedback se renforcent seulement si l’ajout des deux dépasse la somme (E03-REQ-17)', () => {
      expect(contributionsOf(output(6), output(7), output(8), output(10)).reinforce).toBe(true);
      expect(contributionsOf(output(6), output(7), output(8), output(9)).reinforce).toBe(false);
      expect(contributionsOf(output(6), output(7), output(8), output(8)).reinforce).toBe(false);
      // Run −1, feedback +1, les deux +1 : le texte dit 0 + 1 = 1, pas de renforcement.
      expect(contributionsOf(output(6), output(5), output(7), output(7)).reinforce).toBe(false);
      // Run −1, feedback +1, les deux +2 : 0 + 1 < 2, renforcement.
      expect(contributionsOf(output(6), output(5), output(7), output(8)).reinforce).toBe(true);
    });

    it('ne dit jamais « ils se renforcent » sans le run ou sans le feedback, même avec l’équipe (décision du PO du 2026-12-14)', () => {
      const runOnly = { ...both, feedbackPerReview: 0 };
      // Run +1, équipe −1, les deux +2 : l'ensemble dépasse la somme, mais sans feedback.
      const variants = new Map([
        [hazardVariantKey(BASE), output(6)],
        [hazardVariantKey({ hazards: runOnly, team: false }), output(7)],
        [hazardVariantKey({ hazards: NO_HAZARDS, team: true }), output(5)],
      ]);
      const contributions = buildHazardContributions(runOnly, variants, output(8), true)!;
      expect(contributions.both).toEqual({ sprints: 2, capped: false });
      expect(contributions.reinforce).toBe(false);
    });

    it('marque au plafond un ajout dont un P85 dépasse 200 sprints, sans renforcement (E03-REQ-20)', () => {
      const capped = contributionsOf(
        output(6),
        output(7),
        output(MAX_SPRINTS, 2000),
        output(MAX_SPRINTS, 3000),
      );
      expect(capped.run).toEqual({ sprints: 1, capped: false });
      expect(capped.feedback!.capped).toBe(true);
      expect(capped.both!.capped).toBe(true);
      expect(capped.reinforce).toBe(false);
      // Un P85 sans aléas au plafond rend chaque ajout indicible.
      const baseCapped = contributionsOf(
        output(MAX_SPRINTS, 9000),
        output(MAX_SPRINTS, 9500),
        output(MAX_SPRINTS, 9500),
        output(MAX_SPRINTS, 9900),
      );
      expect([
        baseCapped.run!.capped,
        baseCapped.feedback!.capped,
        baseCapped.both!.capped,
      ]).toEqual([true, true, true]);
      // Au plafond sans tirage arrêté, 200 sprints se comptent.
      expect(contributionsOf(output(6), output(7), output(8), output(MAX_SPRINTS)).both).toEqual({
        sprints: MAX_SPRINTS - 6,
        capped: false,
      });
    });

    it('donne les moyennes du feedback par tirage dans le Résultat, nulles sans feedback (E03-REQ-18)', () => {
      const { result, outputs, summary } = exampleInputs(both);
      const main = outputs.get(simulationKey(simulationTargetFor(summary, 18, both)))!;
      expect(main.feedbackStories).toBeGreaterThan(0);
      expect(result.monteCarlo.feedback).toEqual({
        stories: main.feedbackStories / 10_000,
        storiesInTarget: main.feedbackStoriesInTarget / 10_000,
        points: main.feedbackPoints / 10_000,
      });
      expect(exampleInputs(NO_HAZARDS).result.monteCarlo.feedback).toEqual({
        stories: 0,
        storiesInTarget: 0,
        points: 0,
      });
    });
  });
});

describe('ce que le changement d’équipe change à la prévision (story 4.2)', () => {
  /** Un développeur de plus dans l'équipe par défaut, goulot : les développeurs. */
  const PLUS_ONE: TeamComposition = {
    ...DEFAULT_TEAM,
    developersAfter: 5,
    bottleneck: 'developers',
    changeSprint: 1,
  };
  const RUN = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 0 };
  const ALL = { ...RUN, feedbackPerReview: 1 };
  const TEAM_ONLY = { hazards: NO_HAZARDS, team: true } as const;

  it('donne la capacité sprint par sprint et le goulot à venir d’un dév de plus (E04-REQ-17, 18)', () => {
    const outlook = teamOutlookOf(PLUS_ONE)!;
    expect(outlook.changeSprint).toBe(1);
    expect(outlook.bottleneck).toBe('developers');
    expect(outlook.capacities.map((capacity) => Math.round(capacity * 100))).toEqual([
      102, 110, 120, 125,
    ]);
    expect(teamOutlookOf({ ...PLUS_ONE, changeSprint: 3 })!.changeSprint).toBe(3);
  });

  it('ne donne aucune capacité pour une équipe inchangée, quels que soient le goulot et le sprint (E04-REQ-05, 17)', () => {
    expect(teamOutlookOf(DEFAULT_TEAM)).toBeNull();
    expect(teamOutlookOf({ ...DEFAULT_TEAM, bottleneck: 'testers', changeSprint: 5 })).toBeNull();
  });

  it('donne les testeurs comme goulot quand le dernier testeur part, équipe équilibrée (E04-REQ-18)', () => {
    const outlook = teamOutlookOf({ ...DEFAULT_TEAM, testersAfter: 0 })!;
    expect(outlook.bottleneck).toBe('testers');
    expect(outlook.capacities.every((capacity) => capacity === 0.05)).toBe(true);
  });

  it('choisit les variantes selon les facteurs réglés (Design Notes)', () => {
    const BASE_ONLY = [BASE];
    expect(hazardVariantsOf(NO_HAZARDS, false)).toEqual([]);
    expect(hazardVariantsOf(NO_HAZARDS, true)).toEqual(BASE_ONLY);
    expect(hazardVariantsOf(RUN, false)).toEqual(BASE_ONLY);
    expect(hazardVariantsOf(RUN, true)).toEqual([BASE, { hazards: RUN, team: false }, TEAM_ONLY]);
    expect(hazardVariantsOf(ALL, true)).toEqual([
      BASE,
      { hazards: RUN, team: false },
      { hazards: { ...NO_HAZARDS, feedbackPerReview: 1 }, team: false },
      TEAM_ONLY,
    ]);
    // Run et feedback sans équipe : inchangé (story 3.2).
    expect(hazardVariantsOf(ALL, false)).toEqual([
      BASE,
      { hazards: RUN, team: false },
      { hazards: { ...NO_HAZARDS, feedbackPerReview: 1 }, team: false },
    ]);
  });

  it('dit ce que retire le changement d’équipe seul, sans run ni feedback (E04-REQ-19)', () => {
    const { contributions, variants, result } = exampleInputs(NO_HAZARDS, PLUS_ONE);
    expect(contributions).toEqual({
      baseP85: 6,
      baseCappedTrials: 0,
      run: null,
      feedback: null,
      team: { sprints: -1, capped: false },
      both: null,
      reinforce: false,
    });
    // La seule variante est la base, la prévision sans changement d'équipe.
    expect([...variants.keys()]).toEqual([hazardVariantKey(BASE)]);
    expect(result.monteCarlo.p85).toBe(5);
    const withoutTeam = exampleInputs(NO_HAZARDS);
    expect(variants.get(hazardVariantKey(BASE))).toEqual(
      withoutTeam.outputs.get(
        simulationKey(simulationTargetFor(withoutTeam.summary, 18, NO_HAZARDS)),
      ),
    );
  });

  it('donne le run, le feedback et l’équipe seuls, puis les trois ensemble : la prévision (E04-REQ-19)', () => {
    const { contributions, variants, result } = exampleInputs(ALL, PLUS_ONE);
    expect(contributions).toEqual({
      baseP85: 6,
      baseCappedTrials: 0,
      run: { sprints: 1, capped: false },
      feedback: { sprints: 1, capped: false },
      team: { sprints: -1, capped: false },
      both: { sprints: 1, capped: false },
      reinforce: false,
    });
    expect(contributions!.baseP85 + contributions!.both!.sprints).toBe(result.monteCarlo.p85);
    expect([...variants.keys()]).toEqual([
      '0|0|0|sans équipe',
      '10|30|0|sans équipe',
      '0|0|1|sans équipe',
      '0|0|0|équipe',
    ]);
    // Chaque variante est la prévision ainsi réglée : le run seul sans l'équipe, l'équipe seule
    // sans aléas.
    const runOnly = exampleInputs(RUN);
    expect(variants.get(hazardVariantKey({ hazards: RUN, team: false }))).toEqual(
      runOnly.outputs.get(simulationKey(simulationTargetFor(runOnly.summary, 18, RUN))),
    );
    const teamOnly = exampleInputs(NO_HAZARDS, PLUS_ONE);
    expect(variants.get(hazardVariantKey(TEAM_ONLY))!.p85).toBe(teamOnly.result.monteCarlo.p85);
  });

  it('compte l’équipe dans le renforcement, avec son ajout négatif tel que dit (E04-REQ-19)', () => {
    const { contributions } = exampleInputs(ALL, { ...PLUS_ONE, changeSprint: 2 });
    // 1 + 1 − 1 = 1 < 2 : les trois ensemble ajoutent plus que la somme.
    expect(contributions).toMatchObject({
      run: { sprints: 1 },
      feedback: { sprints: 1 },
      team: { sprints: -1 },
      both: { sprints: 2 },
      reinforce: true,
    });
    // Run et équipe : 1 − 1 = 0, ensemble 0 : aucun renforcement.
    expect(exampleInputs(RUN, PLUS_ONE).contributions).toMatchObject({
      run: { sprints: 1 },
      feedback: null,
      team: { sprints: -1 },
      both: { sprints: 0 },
      reinforce: false,
    });
  });

  it('garde les ajouts du run seul quand l’équipe est inchangée (E04-REQ-19)', () => {
    expect(exampleInputs(RUN).contributions).toEqual({
      baseP85: 6,
      baseCappedTrials: 0,
      run: { sprints: 1, capped: false },
      feedback: null,
      team: null,
      both: null,
      reinforce: false,
    });
  });
});

describe('sprints depuis l’annonce (E07, story 7.2)', () => {
  /** Prévision de l'exemple avec une annonce de 6 sprints d'historique, échéance 9. */
  function refined(velocityHistory: string, sprintsWithoutDelivery = 0) {
    const forecast = createExampleForecast();
    const announcement = announcementOf(
      { ...forecast, velocityHistory: '22 ; 19 ; 25 ; 17 ; 23 ; 20', deadline: 9 },
      '2026-11-14',
    );
    return { ...forecast, velocityHistory, deadline: 9, sprintsWithoutDelivery, announcement };
  }

  it('ne compte rien sans annonce (AD-15)', () => {
    const forecast = createExampleForecast();
    expect(refinementOf(forecast, parseVelocityHistory(forecast.velocityHistory))).toEqual(
      NO_REFINEMENT,
    );
  });

  it('compte les sprints passés par différence avec l’annonce, valeurs invalides comprises (AD-15, E07-REQ-25)', () => {
    const three = refined('22 ; 19 ; 25 ; 17 ; 23 ; 20 ; 21 ; 18 ; 24');
    expect(refinementOf(three, parseVelocityHistory(three.velocityHistory))).toEqual({
      pastSprints: 3,
      addedSprints: 3,
      withoutDelivery: 0,
      missingSprints: 0,
    });
    // Une valeur corrigée en « abc » compte encore : rien n'est perdu (E07-REQ-08).
    const typo = refined('22 ; 19 ; 25 ; 17 ; 23 ; 20 ; 21 ; abc', 1);
    expect(refinementOf(typo, parseVelocityHistory(typo.velocityHistory))).toEqual({
      pastSprints: 3,
      addedSprints: 2,
      withoutDelivery: 1,
      missingSprints: 0,
    });
  });

  it('dit les sprints manquants d’un historique raccourci, sans sprint passé (E07-REQ-25, INV-11)', () => {
    const short = refined('22 ; 19 ; 25 ; 17 ; 23', 2);
    expect(refinementOf(short, parseVelocityHistory(short.velocityHistory))).toEqual({
      pastSprints: 0,
      addedSprints: 0,
      withoutDelivery: 2,
      missingSprints: 1,
    });
  });

  it('recale le sprint du changement d’équipe, à venir ou déjà passé (AD-17, E07-REQ-28)', () => {
    const team = { ...DEFAULT_TEAM, developersAfter: 5, changeSprint: 5 };
    expect(recalibratedTeam(team, 3)).toEqual({ ...team, changeSprint: 2 });
    expect(recalibratedTeam({ ...team, changeSprint: 2 }, 3)!.changeSprint).toBe(-1);
    expect(recalibratedTeam(team, 0)).toBe(team);
    expect(recalibratedTeam(null, 3)).toBeNull();
  });

  /** Simulation de la cible Must de l'exemple et ses vélocités. */
  function mustSimulation() {
    const forecast = createExampleForecast();
    const stories = validateBacklog(forecast.userStories, forecast.technique).userStories;
    const velocities = parseVelocityHistory(forecast.velocityHistory).velocities;
    const summary = summarizeTarget({ kind: 'must' }, stories);
    const target = simulationTargetFor(summary, stories.length, NO_HAZARDS);
    const output = simulateTargets(
      simulationInputsFor(velocities, forecast.seed, NO_HAZARDS, [target]),
    ).get(simulationKey(target))!;
    return { forecast, stories, velocities, summary, output };
  }

  it('décale P50, P85, distribution et Gauss des sprints passés ; chances sur l’échéance moins eux (AD-20, E07-REQ-12, 13)', () => {
    const { forecast, velocities, summary, output } = mustSimulation();
    const remaining = buildResult({
      output,
      velocities,
      targetPoints: summary.points,
      deadline: 6,
      seed: forecast.seed,
    });
    const shifted = buildResult({
      output,
      velocities,
      targetPoints: summary.points,
      deadline: 9,
      seed: forecast.seed,
      pastSprints: 3,
      announcedOn: '2026-11-14',
    });
    expect(shifted.pastSprints).toBe(3);
    expect(shifted.announcedOn).toBe('2026-11-14');
    expect(shifted.deadline).toBe(9);
    expect(shifted.monteCarlo.p50).toBe(remaining.monteCarlo.p50 + 3);
    expect(shifted.monteCarlo.p85).toBe(remaining.monteCarlo.p85 + 3);
    expect(shifted.monteCarlo.chancesWithinDeadline).toBe(
      remaining.monteCarlo.chancesWithinDeadline,
    );
    expect(shifted.monteCarlo.chancesWithinDeadline).toBe(chancesWithin(output, 6));
    expect(shifted.monteCarlo.distribution).toEqual(
      remaining.monteCarlo.distribution.map((bin) => ({ ...bin, sprints: bin.sprints + 3 })),
    );
    // Gauss sur le reste, sans run, feedback ni équipe (INV-2), décalé comme Monte Carlo.
    expect(shifted.gauss.p50).toBe(remaining.gauss.p50 + 3);
    expect(shifted.gauss.p85).toBe(remaining.gauss.p85 + 3);
    expect(shifted.gauss.chancesWithinDeadline).toBe(remaining.gauss.chancesWithinDeadline);
    expect(shifted.gauss.cumulative.slice(0, 4)).toEqual([0, 0, 0, 0]);
    expect(shifted.gauss.cumulative.slice(3)).toEqual(remaining.gauss.cumulative);
    // Plafond : toujours dit sur la valeur décalée.
    expect(shifted.gauss.p85Capped).toBe(remaining.gauss.p85Capped);
  });

  it('ne change rien sans sprint passé (Prévision sans annonce)', () => {
    const { forecast, velocities, summary, output } = mustSimulation();
    const input = { output, velocities, targetPoints: summary.points, deadline: 6, seed: 1 };
    const before = buildResult(input);
    expect(buildResult({ ...input, pastSprints: 0 })).toEqual(before);
    expect(before.pastSprints).toBe(0);
    expect(before.announcedOn).toBeNull();
    expect(forecast.announcement).toBeNull();
  });

  it('lit les chances sur 1 sprint, puis 0 à l’échéance atteinte ou passée (E07-REQ-36)', () => {
    const { velocities, summary, output } = mustSimulation();
    const at = (pastSprints: number) =>
      buildResult({
        output,
        velocities,
        targetPoints: summary.points,
        deadline: 9,
        seed: 1,
        pastSprints,
      });
    expect(at(8).monteCarlo.chancesWithinDeadline).toBe(chancesWithin(output, 1));
    expect(at(9).monteCarlo.chancesWithinDeadline).toBe(0);
    expect(at(9).gauss.chancesWithinDeadline).toBe(0);
    expect(at(11).monteCarlo.chancesWithinDeadline).toBe(0);
    expect(at(11).monteCarlo.p85).toBe(output.p85 + 11);
    expect(passedDeadlineText(9, 8)).toBeNull();
    expect(passedDeadlineText(9, 9)).toBe('échéance atteinte');
    expect(passedDeadlineText(9, 11)).toBe('échéance passée depuis 2 sprints');
    expect(passedDeadlineText(9, 10)).toBe('échéance passée depuis 1 sprint');
  });

  it('décale aussi le tableau des cibles et le P85 de base des ajouts (AD-20, E07-REQ-12)', () => {
    const { forecast, stories, velocities, outputs, targets } = exampleInputs(
      { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 0 },
      null,
    );
    const hazards = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 0 };
    const common = {
      targets,
      current: forecast.target,
      velocities,
      openStoryCount: stories.length,
      hazards,
      outputs,
    };
    const remaining = buildComparison({ ...common, deadline: 6 });
    const shifted = buildComparison({ ...common, deadline: 9, pastSprints: 3 });
    shifted.forEach((row, i) => {
      expect(row.pastSprints).toBe(3);
      expect(row.monteCarlo!.p85).toBe(remaining[i].monteCarlo!.p85 + 3);
      expect(row.monteCarlo!.chancesWithinDeadline).toBe(
        remaining[i].monteCarlo!.chancesWithinDeadline,
      );
      expect(row.gauss!.chancesWithinDeadline).toBe(remaining[i].gauss!.chancesWithinDeadline);
    });
    const { variants, contributions } = exampleInputs(hazards, null);
    const main = outputs.get(
      simulationKey(
        simulationTargetFor(summarizeTarget(forecast.target, stories), stories.length, hazards),
      ),
    )!;
    const shiftedContributions = buildHazardContributions(hazards, variants, main, false, 3)!;
    expect(shiftedContributions.baseP85).toBe(contributions!.baseP85 + 3);
    expect(shiftedContributions.run).toEqual(contributions!.run);
  });

  it('lit une seule vélocité de sprint fini, et propose « Fini sans livraison » pour 0 (E07-REQ-09)', () => {
    expect(parseFinishedSprintVelocity(' 21 ')).toEqual({ ok: true, velocity: '21' });
    expect(parseFinishedSprintVelocity('20,5')).toEqual({ ok: true, velocity: '20,5' });
    for (const text of ['', '-3', 'abc', '2 3', '2;3']) {
      expect(parseFinishedSprintVelocity(text)).toMatchObject({ ok: false, zero: false });
    }
    const zero = parseFinishedSprintVelocity('0');
    expect(zero).toMatchObject({ ok: false, zero: true });
    expect(zero.ok ? '' : zero.reason).toContain('« Fini sans livraison »');
  });
});

describe('observedRunOf (E09-REQ-08, 10, 22)', () => {
  const hazards = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 0 };
  const observed = (history: string, runs: (string | null)[], progress = 0) =>
    observedRunOf(
      readHistorySprints(
        history,
        runs.map((runPoints) => ({ name: '', runPoints })),
      ),
      hazards,
      progress,
    );

  it('ne compte que les sprints qui ont une part de run, 0 compris', () => {
    expect(observed('20 ; 30', [null, null])).toBeNull();
    expect(observed('20 ; 30 ; 10', [null, '6', '0'])).toMatchObject({
      sprintCount: 2,
      runPoints: 6,
      velocity: 40,
      share: 0.15,
    });
  });

  it('arrondit un demi-pas du même côté, quelle que soit l’erreur binaire', () => {
    const gapOf = (estimated: number, run: string) =>
      observedRunOf(
        readHistorySprints('40', [{ name: '', runPoints: run }]),
        { runStartPercent: estimated, runEndPercent: estimated, feedbackPerReview: 0 },
        0,
      )!.gapPercent;
    // Écart de 2,5 points : 2,5 % face à 0 %, 12,5 % face à 10 %, 17,5 % face à 15 %…
    expect([gapOf(0, '1'), gapOf(10, '5'), gapOf(15, '7'), gapOf(30, '13')]).toEqual([5, 5, 5, 5]);
  });

  it('écarte une part de run refusée', () => {
    expect(observed('20 ; 30', ['25', '6'])).toMatchObject({ sprintCount: 1, share: 0.2 });
  });

  it('compare au run estimé à l’avancement actuel, et conseille un sens au pas du curseur', () => {
    // L'exemple du PRD d'epic : 26 dont 6, 24 dont 7, 25 dont 6, soit 25 % de run.
    const run = observed('26 ; 24 ; 25', ['6', '7', '6'], 0.3)!;
    expect(run.share).toBeCloseTo(19 / 75, 10);
    expect(run.estimatedShare).toBeCloseTo(0.16, 10);
    expect(run.advice).toBe('raise');
    expect(run.gapPercent).toBe(10);
    expect(observed('100', ['12'])?.advice).toBe('same');
    expect(observed('100', ['5'])).toMatchObject({ advice: 'lower', gapPercent: -5 });
  });
});

describe('observedAdoptionOf (E09-REQ-12 à 15)', () => {
  const hazards = { runStartPercent: 10, runEndPercent: 30, feedbackPerReview: 1 };
  const run = (gapPercent: number) => ({ gapPercent }) as ReturnType<typeof observedRunOf>;
  const feedback = (storiesPerReview: number, storyCount = 5) =>
    ({ storiesPerReview, storyCount }) as ReturnType<typeof observedFeedbackOf>;

  it('décale la rampe de l’écart et règle le feedback : l’exemple du PRD', () => {
    expect(observedAdoptionOf(hazards, run(10), feedback(5 / 3))).toEqual({
      hazards: { runStartPercent: 20, runEndPercent: 40, feedbackPerReview: 1.5 },
      before: hazards,
      changes: true,
      clamped: [],
      feedbackKept: false,
    });
  });

  it('ramène chaque valeur à la borne de son curseur, et le dit (E09-REQ-14, 15)', () => {
    const high = observedAdoptionOf(hazards, run(35), feedback(4.2))!;
    expect(high.hazards).toEqual({ runStartPercent: 30, runEndPercent: 60, feedbackPerReview: 3 });
    expect(high.clamped).toEqual([
      { field: 'runStartPercent', limit: 30 },
      { field: 'runEndPercent', limit: 60 },
      { field: 'feedbackPerReview', limit: 3 },
    ]);
    const low = observedAdoptionOf(hazards, run(-15), null)!;
    expect(low.hazards).toEqual({ runStartPercent: 0, runEndPercent: 15, feedbackPerReview: 1 });
    expect(low.clamped).toEqual([{ field: 'runStartPercent', limit: 0 }]);
    // Au maximum exact, rien n'est ramené.
    expect(observedAdoptionOf(hazards, run(20), feedback(3))!.clamped).toEqual([]);
  });

  it('garde un aléa non observé, et le feedback sans aucune US cochée', () => {
    expect(observedAdoptionOf(hazards, null, null)).toBeNull();
    expect(observedAdoptionOf(hazards, null, feedback(2))!.hazards).toEqual({
      ...hazards,
      feedbackPerReview: 2,
    });
    expect(observedAdoptionOf(hazards, run(5), feedback(0, 0))).toMatchObject({
      hazards: { runStartPercent: 15, runEndPercent: 35, feedbackPerReview: 1 },
      feedbackKept: true,
    });
  });

  it('ne change rien quand l’écart, au pas du curseur, est nul', () => {
    expect(observedAdoptionOf(hazards, run(0), feedback(1.2))).toMatchObject({
      hazards,
      changes: false,
    });
  });
});
