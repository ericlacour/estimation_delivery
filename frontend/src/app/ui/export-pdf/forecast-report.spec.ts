import { parseVelocityHistory, validateBacklog } from '../../backlog-import';
import {
  buildComparison,
  buildHazardContributions,
  buildResult,
  comparisonTargetsWithPoints,
  hazardVariantInputsFor,
  hazardsOf,
  ignoredInputsFor,
  simulateHazardVariants,
  simulateTargets,
  simulationInputsFor,
  simulationKey,
  simulationTargetFor,
  summarizeTarget,
  teamChangeOf,
  teamOutlookOf,
} from '../../forecast/forecast-calculation';
import { PDF_PAGE } from '../../export';
import {
  DEFAULT_TEAM,
  Forecast,
  MAX_SPRINTS,
  announcementOf,
  createExampleForecast,
} from '../../model';
import {
  feedbackAveragesText,
  hazardContributionsShortText,
  hazardContributionsText,
} from '../format';
import {
  ForecastReportInput,
  PDF_FOOTER,
  RefinedReportInput,
  buildForecastReport,
} from './forecast-report';

const NBSP = '\u00a0';
const EXPORT_DATE = new Date(2026, 11, 11, 9, 30);

/**
 * Entrées du rapport, calculées comme `ForecastService` les calcule ; `typedNoteMax` est le N
 * saisi gardé en mémoire de session pour la comparaison de l'écran.
 */
function inputFor(
  forecast: Forecast,
  teamName = 'Équipe Atlas',
  typedNoteMax: number | null = null,
): ForecastReportInput {
  const backlog = validateBacklog(forecast.userStories, forecast.technique);
  const velocity = parseVelocityHistory(forecast.velocityHistory);
  const summary = summarizeTarget(forecast.target, backlog.userStories);
  const targets = comparisonTargetsWithPoints(
    forecast.technique,
    forecast.target,
    typedNoteMax,
    backlog.userStories,
  );
  const hazards = hazardsOf(forecast);
  const team = teamChangeOf(forecast.team);
  const backlogStoryCount = backlog.userStories.length;
  const outputs = simulateTargets(
    simulationInputsFor(
      velocity.velocities,
      forecast.seed,
      hazards,
      [...targets, summary].map((target) =>
        simulationTargetFor(target, backlogStoryCount, hazards),
      ),
      team,
    ),
  );
  const main = outputs.get(
    simulationKey(simulationTargetFor(summary, backlogStoryCount, hazards)),
  )!;
  const result = buildResult({
    output: main,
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
      openStoryCount: backlogStoryCount,
      hazards,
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
    contributions: buildHazardContributions(
      hazards,
      simulateHazardVariants(
        hazardVariantInputsFor(
          velocity.velocities,
          forecast.seed,
          hazards,
          summary,
          backlogStoryCount,
          team,
        ),
      ),
      main,
      team !== null,
    ),
    teamOutlook: teamOutlookOf(forecast.team),
    refined: null,
  };
}

describe('buildForecastReport', () => {
  it('formate la prévision de l’exemple comme l’écran (E05-REQ-19 à 21, INV-1, INV-2, INV-6)', () => {
    const report = buildForecastReport(inputFor(createExampleForecast()));
    expect(report.rubric).toBe('Prévision de livraison');
    expect(report.title).toBe('Équipe Atlas');
    expect(report.dateLabel).toBe('Prévision du 11/12/2026');
    expect(report.forecast!.answer).toEqual({
      chances: `83${NBSP}%`,
      text: 'de chances de livrer Must + Should en 5 sprints',
    });
    expect(report.forecast!.answerDetail).toBe(
      `85${NBSP}% de chances en 6 sprints, 50${NBSP}% en 5 sprints · 12 US, 128 points · Monte Carlo, 10${NBSP}000 tirages`,
    );
    expect(report.partialNotice).toBeNull();
    expect(report.forecast!.monteCarlo).toEqual({
      name: 'Monte Carlo',
      p85: '6',
      p85Label: 'sprints au P85 · P50 : 5 sprints',
      chances: `83${NBSP}%`,
      chancesLabel: 'de chances en 5 sprints',
    });
    expect(report.forecast!.gauss.name).toBe('Loi de Gauss — sans run, feedback ni équipe');
    expect(report.forecast!.gauss.chances).toBe(`81${NBSP}%`);
    expect(report.hypotheses).toEqual([
      { text: 'Cible : Must + Should · 12 US, 128 points' },
      { text: 'Échéance : 5 sprints' },
      {
        text: 'Historique : 10 sprints (28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29), moyenne 28,6',
        abbreviated: `Historique : 10 sprints, moyenne 28,6 (détail page ${PDF_PAGE})`,
      },
      { text: `Run : 0${NBSP}% au départ, 0${NBSP}% en fin de projet` },
      { text: 'Feedback : 0 US par sprint review' },
      { text: 'Équipe inchangée : 4 développeurs et 1 testeur' },
      { text: `10${NBSP}000 tirages · graine 20261208` },
      { text: 'Date de la prévision : 11/12/2026' },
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

  it('accorde les chances au P85 dans la prévision du PO du 2026-12-11 (E08-REQ-13, 14, 15)', () => {
    const forecast: Forecast = {
      ...createExampleForecast(),
      userStories: [
        ...[21, 13, 13, 8, 8, 8, 5, 3].map((points, index) => ({
          title: `Must ${index + 1}`,
          points: String(points),
          priority: 'M',
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        })),
        {
          title: 'Revue',
          points: '0',
          priority: 'M',
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
        {
          title: 'Should',
          points: '13',
          priority: 'S',
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
      ],
      target: { kind: 'must' },
      velocityHistory: '10 ; 12 ; 15 ; 16 ; 15 ; 18 ; 17 ; 12 ; 15 ; 13 ; 15 ; 12',
      deadline: 6,
    };
    const input = inputFor(forecast);
    // L'US à 0 point compte dans la cible : 9 US, 79 points.
    expect([input.summary.storyCount, input.summary.points]).toEqual([9, 79]);
    // Gauss : 84,96 % de chances en 6 sprints, P85 à 7 sprints.
    expect(input.result!.gauss.chancesWithinDeadline).toBeGreaterThan(0.849);
    expect(input.result!.gauss.chancesWithinDeadline).toBeLessThan(0.85);
    expect(input.result!.gauss.p85).toBe(7);
    const report = buildForecastReport(input);
    expect(report.forecast!.gauss.chances).toBe(`84${NBSP}%`);
    expect(report.forecast!.gauss.p85).toBe('7');
    expect(report.forecast!.answerDetail).toContain('9 US, 79 points');
    const must = report.comparison.find((row) => row.active)!;
    expect(must.gaussChances).toBe(`84${NBSP}%`);
    // Monte Carlo : 8 790 tirages sur 10 000 dans l'échéance, P85 à 6 sprints, « 87 % ».
    expect(input.result!.monteCarlo.p85).toBe(6);
    expect(input.result!.monteCarlo.chancesWithinDeadline).toBe(0.879);
    expect(report.forecast!.monteCarlo.chances).toBe(`87${NBSP}%`);
    expect(report.forecast!.answer.chances).toBe(`87${NBSP}%`);
    expect(must.monteCarloChances).toBe(report.forecast!.monteCarlo.chances);
  });

  it('donne le total au réel et l’estimé d’une cible réestimée ; les points réels dans le tableau', () => {
    const example = createExampleForecast();
    const forecast: Forecast = {
      ...example,
      userStories: example.userStories.map((story, index) =>
        index === 0 ? { ...story, actualPoints: '13' } : story,
      ),
    };
    const report = buildForecastReport(inputFor(forecast));
    expect(report.storiesTitle).toBe(
      'US de la cible Must + Should — 12 US, 133 points au réel (128 estimés)',
    );
    expect(report.forecast!.answerDetail).toContain('12 US, 133 points au réel (128 estimés)');
    expect(report.stories[0].points).toBe('13');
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
      userStories: [
        {
          title: 'Refonte',
          points: '1000',
          priority: 'M',
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
      ],
      target: { kind: 'must' },
      velocityHistory: '1 ; 1 ; 2',
    };
    const report = buildForecastReport(inputFor(forecast));
    expect(report.forecast!.answerDetail).toContain(
      `85${NBSP}% de chances en plus de ${MAX_SPRINTS} sprints, 50${NBSP}% en plus de ${MAX_SPRINTS} sprints`,
    );
    expect(report.forecast!.monteCarlo.p85).toBe(`plus de ${MAX_SPRINTS}`);
    expect(report.forecast!.monteCarlo.p85Label).toBe(
      `sprints au P85 · P50 : plus de ${MAX_SPRINTS} sprints`,
    );
    expect(report.forecast!.answer.text).toBe('de chances de livrer les Must en 5 sprints');
    expect(report.comparison[0].p85).toBe(`plus de ${MAX_SPRINTS} sprints`);
  });

  it('dit fragile un historique de moins de 10 sprints, rien à partir de 10', () => {
    const history = (velocityHistory: string) =>
      buildForecastReport(
        inputFor({ ...createExampleForecast(), velocityHistory }),
      ).hypotheses.find(({ text }) => text.startsWith('Historique'))!;
    const six = history('28 ; 35 ; 22 ; 31 ; 40 ; 26');
    expect(six.text).toMatch(/, moyenne [\d,]+ · prévision encore fragile, moins de 10 sprints$/);
    expect(six.abbreviated).toContain('· prévision encore fragile, moins de 10 sprints');
    expect(history('28 ; 35 ; 22 ; 31').text).toContain('· prévision très fragile');
    expect(history(createExampleForecast().velocityHistory).text).not.toContain('fragile');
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
    expect(twoStories.partialNotice).toBe(
      `Calculé sans 2 US invalides : voir le détail page ${PDF_PAGE}.`,
    );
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
      `Calculé sans 2 US et 1 sprint invalides : voir le détail page ${PDF_PAGE}.`,
    );
    expect(withSprint.ignored[2]).toEqual({
      input: 'Sprint 11',
      reason: `« x » n'est pas un nombre positif.`,
    });

    const sprintOnly = buildForecastReport(
      inputFor({ ...example, velocityHistory: '28 ; x ; 35 ; 22' }),
    );
    expect(sprintOnly.partialNotice).toBe(
      `Calculé sans 1 sprint invalide : voir le détail page ${PDF_PAGE}.`,
    );
    // Les sprints gardent leur numéro de saisie : le sprint 2, ignoré, est sauté.
    expect(sprintOnly.velocityHeaders).toEqual(['S1', 'S3', 'S4']);
  });

  it('abrège l’historique en renvoyant à sa page de détail, toutes les vélocités gardées (REQ-05, INV-6)', () => {
    const velocityHistory = Array.from({ length: 300 }, (_, i) => String(20 + (i % 20))).join(
      ' ; ',
    );
    const report = buildForecastReport(inputFor({ ...createExampleForecast(), velocityHistory }));
    const history = report.hypotheses[2];
    expect(history.text.startsWith('Historique : 300 sprints (20 ; 21 ;')).toBe(true);
    expect(history.abbreviated).toBe(
      `Historique : 300 sprints, moyenne 29,5 (détail page ${PDF_PAGE})`,
    );
    expect(report.velocity).toHaveLength(300);
    expect(report.velocityHeaders.at(-1)).toBe('S300');
  });

  it('écrit le nouveau pied, sans promettre un JSON « de la même date » (REQ-12)', () => {
    const report = buildForecastReport(inputFor(createExampleForecast()));
    expect(report.footer).toBe(PDF_FOOTER);
    expect(report.footer).toBe(
      'Calculé sur le poste du PO avec l’outil Prévision de livraison. Exportez la prévision en JSON le même jour pour pouvoir la rejouer.',
    );
  });

  it('retire de la comparaison la ligne du N saisi, que le JSON ne redonne pas (REQ-14)', () => {
    const example = createExampleForecast();
    const notes = example.userStories.map((story, index) => ({
      ...story,
      priority: String(index + 1),
    }));
    const forecast: Forecast = {
      ...example,
      technique: 'note',
      userStories: notes,
      target: { kind: 'notesUpTo', noteMax: 10 },
    };
    // L'écran garde la ligne « 1 à 7 » saisie avant de choisir « Notes 1 à 10 » (REQ-15).
    const input = inputFor(forecast, 'Équipe Atlas', 7);
    expect(input.comparison.some((row) => row.target.noteMax === 7)).toBe(true);

    const report = buildForecastReport(input);
    const targets = report.comparison.map((row) => row.target);
    expect(targets).not.toContain('Les notes de 1 à 7');
    expect(targets).toContain('Les notes de 1 à 10');
    expect(targets.at(-1)).toBe('Tout le backlog');
    expect(report.comparison.filter((row) => row.active).map((row) => row.target)).toEqual([
      'Les notes de 1 à 10',
    ]);
  });

  it('donne les cinq cibles Prio Jira dans la comparaison, de Critique à tout le backlog (E08-REQ-06)', () => {
    const example = createExampleForecast();
    const ranks = ['Critique', 'Haute', 'Moyenne', 'Faible', 'Mineure'];
    const forecast: Forecast = {
      ...example,
      technique: 'jira',
      userStories: example.userStories.map((story, index) => ({
        ...story,
        priority: ranks[index % ranks.length],
      })),
      target: { kind: 'upToHigh' },
    };
    const report = buildForecastReport(inputFor(forecast));
    expect(report.comparisonHeaders[0]).toBe('Cible');
    expect(report.comparison.map((row) => row.target)).toEqual([
      'Critique',
      "Jusqu'à Haute",
      "Jusqu'à Moyenne",
      "Jusqu'à Faible",
      'Tout le backlog',
    ]);
    expect(report.comparison.filter((row) => row.active).map((row) => row.target)).toEqual([
      "Jusqu'à Haute",
    ]);
  });

  it('donne le run et le feedback réglés dans les hypothèses, la ligne affichée égale à la carte (E03-REQ-12, E03-REQ-24, INV-5)', () => {
    const forecast: Forecast = {
      ...createExampleForecast(),
      runStartPercent: 10,
      runEndPercent: 30,
      feedbackPerReview: 1.5,
    };
    const report = buildForecastReport(inputFor(forecast));
    expect(report.hypotheses.map((hypothesis) => hypothesis.text)).toContain(
      `Run : 10${NBSP}% au départ, 30${NBSP}% en fin de projet`,
    );
    expect(report.hypotheses.map((hypothesis) => hypothesis.text)).toContain(
      'Feedback : 1,5 US par sprint review',
    );
    expect(report.modifiedParameters).toEqual([]);
    expect(report.defaultParameters).toBe('Paramètres du modèle : par défaut');
    const active = report.comparison.find((row) => row.active)!;
    expect(active.p85).toBe(`${report.forecast!.monteCarlo.p85} sprints`);
    expect(active.monteCarloChances).toBe(report.forecast!.monteCarlo.chances);
    expect(Number(report.forecast!.monteCarlo.p85)).toBeGreaterThan(6);
    // Gauss sans run ni feedback (INV-2).
    expect(report.forecast!.gauss.chances).toBe(`81${NBSP}%`);
  });

  it('donne dans les hypothèses ce que le run et le feedback ajoutent, comme l’écran, avec une forme courte (E03-REQ-25)', () => {
    const forecast: Forecast = {
      ...createExampleForecast(),
      runStartPercent: 10,
      runEndPercent: 30,
      feedbackPerReview: 1,
    };
    const input = inputFor(forecast);
    const report = buildForecastReport(input);
    const line = report.hypotheses.find((hypothesis) => hypothesis.text.startsWith('Sans run'))!;
    expect(line).toEqual({
      text:
        'Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback 1 sprint, ' +
        'les deux ensemble 3 sprints : ils se renforcent.',
      abbreviated:
        'Ajouts au P85 (6 sprints sans run ni feedback) : run +1, feedback +1, les deux +3',
    });
    expect(line.text).toBe(hazardContributionsText(input.contributions!));
    // À zéro, aucune ligne d'ajout (E03-REQ-20).
    const atZero = buildForecastReport(inputFor(createExampleForecast()));
    expect(atZero.hypotheses.some((hypothesis) => hypothesis.text.startsWith('Sans run'))).toBe(
      false,
    );
  });

  it('cite l’équipe, sa capacité sprint par sprint et la ligne équipe des ajouts au P85 (E04-REQ-21, 26, INV-5)', () => {
    const forecast: Forecast = {
      ...createExampleForecast(),
      runStartPercent: 10,
      runEndPercent: 30,
      feedbackPerReview: 1,
      team: { ...DEFAULT_TEAM, developersAfter: 5, bottleneck: 'developers', changeSprint: 2 },
    };
    const report = buildForecastReport(inputFor(forecast));
    const texts = report.hypotheses.map((hypothesis) => hypothesis.text);
    const team = texts.indexOf(
      'Équipe : 4 développeurs et 1 testeur, puis 5 développeurs et 1 testeur dès le sprint 2 ; ' +
        "goulot de l'historique : les développeurs",
    );
    // Après le feedback, puis la capacité, puis les ajouts au P85.
    expect(texts[team - 1]).toBe('Feedback : 1 US par sprint review');
    expect(report.hypotheses[team + 1]).toEqual({
      text:
        `Capacité par rapport à l'historique, avant le changement (sprint 1) : 100${NBSP}% · ` +
        `sprint 2 : 102${NBSP}% · sprint 3 : 110${NBSP}% · sprint 4 : 120${NBSP}% · ` +
        `à partir du sprint 5 : 125${NBSP}%. À terme, le goulot sera les développeurs.`,
      abbreviated:
        `Capacité dès le sprint 2 : 102${NBSP}%, 110${NBSP}%, 120${NBSP}%, puis 125${NBSP}% ; ` +
        'goulot à terme : les développeurs',
    });
    expect(report.hypotheses[team + 2]).toEqual({
      text:
        "Sans run, feedback ni changement d'équipe : P85 6 sprints. Le run ajoute 1 sprint, le " +
        "feedback 1 sprint, le changement d'équipe retire 1 sprint, les trois ensemble ajoutent " +
        '2 sprints : ils se renforcent.',
      abbreviated:
        'Ajouts au P85 (6 sprints sans run, feedback ni équipe) : run +1, feedback +1, ' +
        'équipe \u22121, les trois +2',
    });
    // Le P85 de la prévision est la base plus les trois ensemble ; Gauss inchangé (INV-2).
    expect(report.forecast!.monteCarlo.p85).toBe('8');
    expect(report.forecast!.gauss.chances).toBe(`81${NBSP}%`);
    // L'équipe est une saisie du PO, pas un paramètre du modèle (INV-5).
    expect(report.modifiedParameters).toEqual([]);
    expect(report.defaultParameters).toBe('Paramètres du modèle : par défaut');
  });

  it('dit ce que retire le changement d’équipe seul, sans ligne de capacité pour une équipe inchangée (E04-REQ-19, 26)', () => {
    const team = { ...DEFAULT_TEAM, developersAfter: 5, bottleneck: 'developers' as const };
    const report = buildForecastReport(inputFor({ ...createExampleForecast(), team }));
    expect(report.hypotheses.map((hypothesis) => hypothesis.text)).toContain(
      "Sans changement d'équipe : P85 6 sprints. Le changement d'équipe retire 1 sprint.",
    );
    const unchanged = buildForecastReport(inputFor(createExampleForecast()));
    expect(unchanged.hypotheses.some((hypothesis) => hypothesis.text.startsWith('Capacité'))).toBe(
      false,
    );
  });
});

describe('textes des ajouts du run et du feedback (E03-REQ-14 à 18, 20)', () => {
  const base = { baseP85: 6, baseCappedTrials: 0, reinforce: false, team: null };

  it('donne l’ajout du run seul, sans feedback ni « les deux »', () => {
    const text = hazardContributionsText({
      ...base,
      run: { sprints: 2, capped: false },
      feedback: null,
      both: null,
    });
    expect(text).toBe('Sans run ni feedback : P85 6 sprints. Le run ajoute 2 sprints.');
  });

  it('dit « aucun sprint » pour un ajout nul et ne parle de renforcement que s’il y en a un', () => {
    const text = hazardContributionsText({
      ...base,
      run: { sprints: 0, capped: false },
      feedback: { sprints: 1, capped: false },
      both: { sprints: 1, capped: false },
    });
    expect(text).toBe(
      "Sans run ni feedback : P85 6 sprints. Le run n'ajoute aucun sprint, le feedback ajoute " +
        '1 sprint, les deux ensemble 1 sprint.',
    );
  });

  it('dit « plus de 200 sprints » au lieu d’un ajout au plafond', () => {
    const contributions = {
      ...base,
      run: { sprints: 1, capped: false },
      feedback: { sprints: MAX_SPRINTS - 6, capped: true },
      both: { sprints: MAX_SPRINTS - 6, capped: true },
    };
    expect(hazardContributionsText(contributions)).toBe(
      'Sans run ni feedback : P85 6 sprints. Le run ajoute 1 sprint, le feedback porte le P85 ' +
        `à plus de ${MAX_SPRINTS} sprints, les deux ensemble portent le P85 à plus de ${MAX_SPRINTS} sprints.`,
    );
    expect(hazardContributionsShortText(contributions)).toBe(
      `Ajouts au P85 (6 sprints sans run ni feedback) : run +1, feedback plus de ${MAX_SPRINTS} sprints, les deux plus de ${MAX_SPRINTS} sprints`,
    );
    expect(
      hazardContributionsText({
        ...contributions,
        baseP85: MAX_SPRINTS,
        baseCappedTrials: 9000,
      }),
    ).toMatch(new RegExp(`^Sans run ni feedback : P85 plus de ${MAX_SPRINTS} sprints\\.`));
  });

  it('donne les moyennes du feedback par tirage', () => {
    expect(feedbackAveragesText({ stories: 2.0912, storiesInTarget: 1.4, points: 9.96 })).toBe(
      'En moyenne par tirage : 2,1 US de feedback, 1,4 dans la cible, +10 points.',
    );
  });
});

describe('buildForecastReport pendant l’affinage (E07, story 7.4)', () => {
  const comparison: RefinedReportInput['comparison'] = {
    announcedOn: '2026-11-14',
    exported: true,
    deadline: 9,
    pastSprints: 3,
    delivered: false,
    initial: { p50: 7, p85: 8, cappedTrials: 0, chancesWithinDeadline: 0.92 },
    current: { p50: 7, p85: 9, cappedTrials: 0, chancesWithinDeadline: 0.84 },
    gap: { kind: 'late', sprints: 1 },
    targetGap: { fromPoints: 120, toPoints: 128, stories: 1 },
    outOfTargetPoints: 0,
  };
  const refinement = { pastSprints: 3, addedSprints: 2, withoutDelivery: 1, missingSprints: 0 };

  function refinedReport(
    changes: Partial<RefinedReportInput> = {},
    input: Partial<ForecastReportInput> = {},
  ) {
    const base = inputFor(createExampleForecast());
    return buildForecastReport({
      ...base,
      ...input,
      refined: {
        comparison,
        refinement,
        changedHazards: { run: null, feedback: null },
        observedRun: null,
        observedFeedback: null,
        teamChangePassed: false,
        ...changes,
      },
    });
  }
  /** Exemple de 2 sprints de plus que son annonce. */
  function announced(changes: Partial<Forecast>): Forecast {
    const example = createExampleForecast();
    return {
      ...example,
      announcement: announcementOf(example, '2026-11-14'),
      velocityHistory: `${example.velocityHistory} ; 21 ; 24`,
      ...changes,
    };
  }
  const texts = (report: ReturnType<typeof refinedReport>) =>
    report.hypotheses.map(({ text }) => text);

  it('remplace la réponse et les cartes par la phrase et le tableau (E07-REQ-19 à 21)', () => {
    const report = refinedReport();
    expect(report.forecast).toBeNull();
    const { answer, headers, rows, outOfTarget } = report.announcement!;
    expect(answer.map(({ text }) => text).join(' ')).toBe(
      `1 sprint de retard sur l'annonce du 14/11/2026 : sprint 9 au P85 au lieu du sprint 8 · ` +
        `chances de tenir le sprint 9${NBSP}: 92${NBSP}% à l'annonce${NBSP}→ 84${NBSP}% aujourd'hui`,
    );
    expect(answer[0].tone).toBe('alert');
    expect(headers).toEqual(['Annonce · 14/11/2026', "Aujourd'hui"]);
    expect(rows.map(({ announcement, today }) => [announcement, today])).toEqual([
      ['sprint 8', 'sprint 9 (3 + 6)'],
      ['sprint 7', 'sprint 7 (3 + 4)'],
      [`92${NBSP}%`, `84${NBSP}%`],
      ['Must + Should, 120 points', 'Must + Should, 128 points'],
    ]);
    expect(outOfTarget).toBeNull();
    expect(report.chartLegend.pastSprints).toBe('Sprints passés');
  });

  it('ne décompose pas « plus de 200 » en sprints passés et restants (INV-1)', () => {
    const capped = { p50: 201, p85: 201, cappedTrials: 10_000, chancesWithinDeadline: 0 };
    const { rows } = refinedReport({
      comparison: { ...comparison, current: capped, gap: { kind: 'late', sprints: null } },
    }).announcement!;
    expect(rows[0].today).toBe(`sprint plus de ${MAX_SPRINTS}`);
    expect(rows[1].today).not.toContain('+');
  });

  it('donne run et feedback de l’annonce et d’aujourd’hui, historique et échéance (E07-REQ-19, 22)', () => {
    const forecast = announced({ deadline: 12, runEndPercent: 40 });
    const lines = texts(
      refinedReport(
        { changedHazards: { run: { runStartPercent: 10, runEndPercent: 30 }, feedback: 1 } },
        inputFor(forecast),
      ),
    );
    expect(lines[1]).toBe("Échéance : sprint 12 de l'annonce (sprint 9 le jour de l'annonce)");
    expect(lines[2]).toMatch(
      /^Historique : \d+ sprints, dont 2 depuis l'annonce \(.*\), moyenne .* ; plus 1 sprint fini sans livraison$/,
    );
    expect(lines[3]).toMatch(/^Run : 10\s% → 30\s% à l'annonce, .* → 40\s% aujourd'hui$/);
    expect(lines[4]).toMatch(/^Feedback : 1 US par sprint review à l'annonce, .* aujourd'hui$/);
  });

  it('donne l’hypothèse de l’annonce, l’observé et la valeur d’aujourd’hui (E09-REQ-19, 21)', () => {
    const observed = {
      observedRun: {
        sprintCount: 3,
        runPoints: 19,
        velocity: 75,
        share: 19 / 75,
        estimatedShare: 0.16,
        progress: 0.3,
        gapPercent: 10,
        advice: 'raise',
      },
      observedFeedback: {
        reviewCount: 3,
        storyCount: 5,
        ignoredCount: 0,
        storiesPerReview: 5 / 3,
        pointsPerReview: 32 / 3,
        estimatedStories: 1,
        estimatedPoints: 7.25,
        advice: 'raise',
      },
    } as const;
    const adopted = announced({ runStartPercent: 20, runEndPercent: 40, feedbackPerReview: 1.5 });
    const lines = (report: ReturnType<typeof refinedReport>) =>
      texts(report).map((text) => text.replace(/\u00a0/g, ' '));
    const changed = lines(
      refinedReport(
        {
          ...observed,
          changedHazards: { run: { runStartPercent: 10, runEndPercent: 30 }, feedback: 1 },
        },
        inputFor(adopted),
      ),
    );
    expect(changed).toContain(
      "Run : 10 % → 30 % à l'annonce, 20 % → 40 % aujourd'hui ; observé : 25 % sur 3 sprints",
    );
    expect(changed).toContain(
      "Feedback : 1 US par sprint review à l'annonce, 1,5 US aujourd'hui ; " +
        'observé : 1,7 US et 10,7 points par sprint review sur 3 sprints',
    );
    // Rien de repris : l'hypothèse reste celle de l'annonce, et le PDF le dit.
    const kept = lines(refinedReport(observed, inputFor(adopted)));
    expect(kept).toContain(
      "Run : 20 % au départ, 40 % en fin de projet, comme à l'annonce ; observé : 25 % sur 3 sprints",
    );
    expect(kept.find((text) => text.startsWith('Feedback'))).toContain(
      "1,5 US par sprint review, comme à l'annonce ; observé : 1,7 US",
    );
  });

  it('ne compte pas une vélocité ignorée parmi celles depuis l’annonce (INV-11)', () => {
    const forecast = announced({});
    const history = forecast.velocityHistory.replace('; 21 ;', '; abc ;');
    const base = inputFor({ ...forecast, velocityHistory: history });
    expect(base.velocity.velocities).toHaveLength(base.velocity.entryCount - 1);
    const line = texts(refinedReport({}, base))[2];
    expect(line).toContain(`${base.velocityStats.count} sprints, dont 1 depuis l'annonce`);
  });

  it('la colonne « Annonce » garde la cible de l’annonce quand la cible change (E07-REQ-30)', () => {
    const report = refinedReport({}, inputFor(announced({ target: { kind: 'must' } })));
    const row = report.announcement!.rows[3];
    expect(row.announcement).toBe('Must + Should, 120 points');
    expect(row.today).toMatch(/^Les Must, \d+ points$/);
  });

  it('corriger une vélocité de l’annonce n’ajoute pas de sprint (INV-11)', () => {
    const forecast = announced({});
    const announcement = {
      ...forecast.announcement!,
      velocityHistory: forecast.announcement!.velocityHistory.replace(/^\S+/, '2O'),
    };
    const line = texts(refinedReport({}, inputFor({ ...forecast, announcement })))[2];
    const reference = texts(refinedReport({}, inputFor(forecast)))[2];
    expect(line).toBe(reference);
  });

  it('écrit « aucune US valide cochée » plutôt que « 0 US » (E09-REQ-19)', () => {
    const observedFeedback = {
      reviewCount: 3,
      storyCount: 0,
      ignoredCount: 0,
      storiesPerReview: 0,
      pointsPerReview: 0,
      estimatedStories: 1,
      estimatedPoints: 7.25,
      advice: 'lower',
    } as const;
    const line = texts(refinedReport({ observedFeedback })).find((text) =>
      text.startsWith('Feedback'),
    );
    expect(line).toContain('; observé : aucune US valide cochée');
  });

  it('liste une part de run refusée parmi les saisies ignorées (INV-11)', () => {
    const forecast = announced({});
    const sprintDetails = [{ name: '', runPoints: '999' }];
    const report = refinedReport({}, inputFor({ ...forecast, sprintDetails }));
    expect(report.ignored).toEqual([
      { input: 'Run du sprint 1', reason: expect.stringContaining('dépasse la vélocité') },
    ]);
  });

  it('en page 2, compare au sprint de l’annonce, sur les points restants (AD-20, E07-REQ-05, 36)', () => {
    const base = inputFor(createExampleForecast());
    const [row] = base.comparison;
    const rows = [
      { ...row, points: 120, remainingPoints: 99, pastSprints: 2 },
      { ...row, points: 120, remainingPoints: 0, monteCarlo: null, gauss: null, pastSprints: 2 },
    ];
    const deadline = base.forecast.deadline;
    const report = refinedReport({}, { comparison: rows });
    expect(report.comparisonTitle).toBe(
      `Comparaison des cibles — chances de tenir le sprint ${deadline} de l'annonce`,
    );
    expect(report.comparisonHeaders[1]).toBe('Points restants');
    expect(report.comparison[0]).toMatchObject({
      points: '99 sur 120',
      p85: `sprint ${row.monteCarlo!.p85}`,
    });
    expect(report.comparison[1]).toMatchObject({
      points: '0 sur 120',
      p85: 'livrée',
      monteCarloChances: '—',
      gaussChances: '—',
    });
    const passed = refinedReport({}, { comparison: [{ ...rows[0], pastSprints: deadline + 2 }] });
    expect(passed.comparison[0]).toMatchObject({
      monteCarloChances: 'échéance passée depuis 2 sprints',
      gaussChances: 'échéance passée depuis 2 sprints',
    });
  });

  it('une échéance passée remplace les chances, Gauss compris (E07-REQ-36)', () => {
    const base = inputFor(createExampleForecast());
    const report = refinedReport(
      { comparison: { ...comparison, deadline: 2 } },
      { result: { ...base.result!, deadline: 2, pastSprints: 3 } },
    );
    expect(report.announcement!.rows[2].today).toBe('échéance passée depuis 1 sprint');
    expect(report.announcement!.answer.at(-1)!.text).toBe('échéance passée depuis 1 sprint');
    expect(texts(report).find((text) => text.startsWith('Gauss'))).toContain(
      'au P85, échéance passée depuis 1 sprint (sans run',
    );
  });

  it('une cible livrée n’a ni chances d’aujourd’hui ni ligne Gauss (E07-REQ-06)', () => {
    const report = refinedReport(
      {
        comparison: { ...comparison, delivered: true, current: null, gap: null },
        teamChangePassed: true,
      },
      { result: null },
    );
    expect(report.announcement!.answer).toEqual([
      { text: 'Cible livrée', tone: 'strong' },
      { text: '· annoncée au sprint 8 au P85, sprint 7 au P50', tone: 'plain' },
    ]);
    expect(report.announcement!.rows.slice(0, 3).map(({ today }) => today)).toEqual([
      '—',
      '—',
      '—',
    ]);
    expect(texts(report).some((text) => /^Gauss|surestime/.test(text))).toBe(false);
  });
});
