import { parseVelocityHistory, validateBacklog } from '../../backlog-import';
import {
  buildComparison,
  buildResult,
  comparisonTargetsWithPoints,
  ignoredInputsFor,
  simulateTotals,
  simulationInputsFor,
  summarizeTarget,
} from '../../forecast/forecast-calculation';
import { Forecast, MAX_SPRINTS, createExampleForecast } from '../../model';
import { ForecastReportInput, buildForecastReport } from './forecast-report';

const NBSP = '\u00a0';
const EXPORT_DATE = new Date(2026, 11, 11, 9, 30);

/** Entrées du rapport, calculées comme `ForecastService` les calcule. */
function inputFor(forecast: Forecast, teamName = 'Équipe Atlas'): ForecastReportInput {
  const backlog = validateBacklog(forecast.userStories, forecast.technique);
  const velocity = parseVelocityHistory(forecast.velocityHistory);
  const summary = summarizeTarget(forecast.target, backlog.userStories);
  const targets = comparisonTargetsWithPoints(
    forecast.technique,
    forecast.target,
    null,
    backlog.userStories,
  );
  const outputs = simulateTotals(
    simulationInputsFor(velocity.velocities, forecast.seed, [
      ...targets.map((row) => row.points),
      summary.points,
    ]),
  );
  const result = buildResult({
    output: outputs.get(summary.points)!,
    velocities: velocity.velocities,
    targetPoints: summary.points,
    deadline: forecast.deadline,
    seed: forecast.seed,
  });
  return {
    teamName,
    date: EXPORT_DATE,
    forecast,
    result,
    summary,
    comparison: buildComparison({
      targets,
      current: forecast.target,
      deadline: forecast.deadline,
      velocities: velocity.velocities,
      outputs,
    }),
    backlog,
    velocity,
    velocityStats: {
      count: velocity.velocities.length,
      mean: result.gauss.mean,
      standardDeviation: result.gauss.standardDeviation,
    },
    ignored: ignoredInputsFor(backlog, velocity),
  };
}

describe('buildForecastReport', () => {
  it('formate la prévision de l’exemple comme l’écran (E05-REQ-19 à 21, INV-1, INV-2, INV-6)', () => {
    const report = buildForecastReport(inputFor(createExampleForecast()));
    expect(report.rubric).toBe('Prévision de livraison');
    expect(report.title).toBe('Équipe Atlas');
    expect(report.dateLabel).toBe('Prévision du 11/12/2026');
    expect(report.answer).toEqual({
      chances: `83${NBSP}%`,
      text: 'de chances de livrer Must + Should en 5 sprints',
    });
    expect(report.answerDetail).toBe(
      `85${NBSP}% de chances en 6 sprints, 50${NBSP}% en 5 sprints · 12 US, 128 points · Monte Carlo, 10${NBSP}000 tirages`,
    );
    expect(report.partialNotice).toBeNull();
    expect(report.monteCarlo).toEqual({
      name: 'Monte Carlo',
      p85: '6',
      p85Label: 'sprints au P85 · P50 : 5 sprints',
      chances: `83${NBSP}%`,
      chancesLabel: 'de chances en 5 sprints',
    });
    expect(report.gauss.name).toBe('Loi de Gauss — sans run, feedback ni équipe');
    expect(report.gauss.chances).toBe(`81${NBSP}%`);
    expect(report.hypotheses).toEqual([
      'Cible : Must + Should · 12 US, 128 points',
      'Échéance : 5 sprints',
      'Historique : 10 sprints (28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29), moyenne 28,6',
      `10${NBSP}000 tirages · graine 20261208`,
      'Date de la prévision : 11/12/2026',
    ]);
    expect(report.defaultParameters).toBe('Paramètres du modèle : par défaut');
    expect(report.modifiedParameters).toEqual([]);
    expect(report.velocityTitle).toBe(
      'Historique de vélocité — 10 sprints, moyenne 28,6, écart-type 7,6',
    );
    expect(report.velocityHeaders).toEqual([
      'S1',
      'S2',
      'S3',
      'S4',
      'S5',
      'S6',
      'S7',
      'S8',
      'S9',
      'S10',
    ]);
    expect(report.comparison.map((row) => [row.target, row.active])).toEqual([
      ['Les Must', false],
      ['Must + Should', true],
      ['Must + Should + Could', false],
      ['Tout le backlog', false],
    ]);
    const active = report.comparison[1];
    expect([active.points, active.p85, active.monteCarloChances, active.gaussChances]).toEqual([
      '128 points',
      '6 sprints',
      `83${NBSP}%`,
      `81${NBSP}%`,
    ]);
    expect(report.ignored).toEqual([]);
  });

  it('ne garde que les US de la cible, dans l’ordre du backlog (E05-REQ-25)', () => {
    const report = buildForecastReport(inputFor(createExampleForecast()));
    expect(report.storyHeaders).toEqual(['N°', 'Titre', 'Points', 'Priorité']);
    expect(report.storiesTitle).toBe('US de la cible Must + Should — 12 US, 128 points');
    expect(report.stories.map((story) => story.number)).toEqual(
      Array.from({ length: 12 }, (_, i) => `US ${i + 1}`),
    );
    expect(report.stories[0]).toEqual({
      number: 'US 1',
      title: 'Connexion SSO',
      points: '8',
      priority: 'Must',
    });
    expect(report.stories[11].priority).toBe('Should');
    expect(report.stories.some((story) => story.title === 'Mode sombre')).toBe(false);
  });

  it('titre « Prévision de livraison » seul sans nom d’équipe (E05-REQ-16)', () => {
    const report = buildForecastReport(inputFor(createExampleForecast(), '   '));
    expect(report.rubric).toBeNull();
    expect(report.title).toBe('Prévision de livraison');
  });

  it('dit « plus de 200 sprints » au plafond (E05-REQ-19, INV-1)', () => {
    const forecast: Forecast = {
      ...createExampleForecast(),
      userStories: [{ title: 'Refonte', points: '1000', priority: 'M' }],
      target: { kind: 'must' },
      velocityHistory: '1 ; 1 ; 2',
    };
    const report = buildForecastReport(inputFor(forecast));
    expect(report.answerDetail).toContain(
      `85${NBSP}% de chances en plus de ${MAX_SPRINTS} sprints, 50${NBSP}% en plus de ${MAX_SPRINTS} sprints`,
    );
    expect(report.monteCarlo.p85).toBe(`plus de ${MAX_SPRINTS}`);
    expect(report.monteCarlo.p85Label).toBe(
      `sprints au P85 · P50 : plus de ${MAX_SPRINTS} sprints`,
    );
    expect(report.answer.text).toBe('de chances de livrer les Must en 5 sprints');
    expect(report.comparison[0].p85).toBe(`plus de ${MAX_SPRINTS} sprints`);
  });

  it('signale le calcul partiel et liste chaque saisie ignorée avec ses raisons (E05-REQ-23, 24, INV-11)', () => {
    const example = createExampleForecast();
    const userStories = example.userStories.map((story, index) =>
      index === 2
        ? { ...story, title: '', points: 'abc' }
        : index === 6
          ? { ...story, priority: 'Z' }
          : story,
    );
    const twoStories = buildForecastReport(inputFor({ ...example, userStories }));
    expect(twoStories.partialNotice).toBe('Calculé sans 2 US invalides : voir le détail page 2.');
    expect(twoStories.ignored).toEqual([
      {
        input: 'US 3',
        reason: `le titre est vide ; « abc » n'est pas un nombre de points.`,
      },
      { input: 'US 7', reason: `priorité « Z » non reconnue.` },
    ]);

    const withSprint = buildForecastReport(
      inputFor({ ...example, userStories, velocityHistory: `${example.velocityHistory} ; x` }),
    );
    expect(withSprint.partialNotice).toBe(
      'Calculé sans 2 US et 1 sprint invalides : voir le détail page 2.',
    );
    expect(withSprint.ignored[2]).toEqual({
      input: 'Sprint 11',
      reason: `« x » n'est pas un nombre positif.`,
    });

    const sprintOnly = buildForecastReport(
      inputFor({ ...example, velocityHistory: '28 ; x ; 35 ; 22' }),
    );
    expect(sprintOnly.partialNotice).toBe(
      'Calculé sans 1 sprint invalide : voir le détail page 2.',
    );
    // Les sprints gardent leur numéro de saisie : le sprint 2, ignoré, est sauté.
    expect(sprintOnly.velocityHeaders).toEqual(['S1', 'S3', 'S4']);
  });
});
