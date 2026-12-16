import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  createEmptyForecast,
  createExampleForecast,
  DEFAULT_TEAM,
  parseForecast,
  parseForecastText,
  SCHEMA_VERSION,
  teamFieldError,
} from './forecast-format';
import {
  DEFAULT_SEED,
  DEADLINE_MAX,
  DEADLINE_MIN,
  FEEDBACK_MAX,
  FEEDBACK_STEP,
  RUN_END_MAX,
  RUN_START_MAX,
  RUN_STEP,
  SPRINTS_WITHOUT_DELIVERY_MAX,
  TEAM_CHANGE_SPRINT_FORMAT_MIN,
  TEAM_CHANGE_SPRINT_MAX,
  TEAM_CHANGE_SPRINT_MIN,
  TEAM_DEVELOPERS_BEFORE_MIN,
  TEAM_DEVELOPERS_MAX,
  TEAM_TESTERS_MAX,
  TRIAL_COUNT,
} from './model-parameters';
import { BOTTLENECKS } from './forecast';

// Les tests partent du dossier `frontend/`.
const CONTRACT_DIR = resolve(process.cwd(), '..', 'contract');
const EXAMPLES_DIR = join(CONTRACT_DIR, 'examples');

const schema = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.json'), 'utf8'));
const schemaV1 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v1.json'), 'utf8'));
const schemaV2 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v2.json'), 'utf8'));
const schemaV3 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v3.json'), 'utf8'));
const schemaV4 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v4.json'), 'utf8'));
const schemaV5 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v5.json'), 'utf8'));
const schemaV6 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v6.json'), 'utf8'));
const schemaV7 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v7.json'), 'utf8'));
const schemaV8 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v8.json'), 'utf8'));
/** Corps commun de la v9 : la Prévision en cours et son annonce (AD-13). */
const body = schema.$defs.forecastBody;
const ajv = new Ajv2020({ allErrors: true });
const validateV9 = ajv.compile(schema);
const validateV8 = ajv.compile(schemaV8);
const validateV7 = ajv.compile(schemaV7);
const validateV6 = ajv.compile(schemaV6);
const validateV5 = ajv.compile(schemaV5);
const validateV4 = ajv.compile(schemaV4);
const validateV3 = ajv.compile(schemaV3);
const validateV2 = ajv.compile(schemaV2);
const validateV1 = ajv.compile(schemaV1);

/**
 * Validateur d'ajv de la version du fichier : schémas figés pour `schemaVersion` 1 à 8, schéma
 * courant sinon (une version inconnue ou plus récente y est refusée).
 */
function validatorFor(value: unknown) {
  const version =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)['schemaVersion']
      : undefined;
  const frozen: Record<number, typeof validateV9> = {
    1: validateV1,
    2: validateV2,
    3: validateV3,
    4: validateV4,
    5: validateV5,
    6: validateV6,
    7: validateV7,
    8: validateV8,
  };
  return frozen[version as number] ?? validateV9;
}

function validate(value: unknown): boolean {
  return validatorFor(value)(value);
}

function errorsOf(value: unknown): string {
  const validator = validatorFor(value);
  validator(value);
  return JSON.stringify(validator.errors);
}
const examples = readdirSync(EXAMPLES_DIR).filter((name) => name.endsWith('.json'));

function readExample(name: string): unknown {
  return JSON.parse(readFileSync(join(EXAMPLES_DIR, name), 'utf8'));
}

/**
 * Prévision v5 (ou convertie en v5) passée en v9 : US non cochées, sans points réels, aucun sprint
 * fini sans livraison, aucune annonce, clés dans l'ordre du schéma (E07-REQ-16, INV-10).
 */
function asV9(forecast: Record<string, unknown>): Record<string, unknown> {
  return {
    ...forecast,
    schemaVersion: 9,
    userStories: (forecast['userStories'] as Record<string, unknown>[]).map((story) => ({
      ...story,
      done: false,
      actualPoints: null,
      feedback: false,
      addedAfterSprint: null,
    })),
    sprintsWithoutDelivery: 0,
    sprintDetails: [],
    announcement: null,
  };
}

/** Corps v8 passé en v9 : aucune US marquée « vient du feedback » (E09-REQ-18). */
function bodyV8ToV9(value: Record<string, unknown>): Record<string, unknown> {
  return {
    ...value,
    schemaVersion: 9,
    userStories: (value['userStories'] as Record<string, unknown>[]).map((story) => ({
      ...story,
      feedback: false,
      addedAfterSprint: null,
    })),
  };
}

/** Prévision et annonce passées en v9 par `convert` ; l'annonce est lue comme la première. */
function withAnnouncementToV9(
  value: Record<string, unknown>,
  convert: (body: Record<string, unknown>) => Record<string, unknown>,
): Record<string, unknown> {
  const announcement = value['announcement'] as Record<string, unknown> | null;
  return {
    ...convert(value),
    announcement:
      announcement === null ? null : { ...convert(announcement), firstAnnouncedSprints: null },
  };
}

/** Corps passé en v9 : `sprintDetails` vide, après `sprintsWithoutDelivery`, dans l'ordre du schéma. */
function bodyV7ToV9(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(bodyV8ToV9(value)).flatMap(([key, item]) =>
      key === 'sprintsWithoutDelivery'
        ? [
            [key, item],
            ['sprintDetails', []],
          ]
        : [[key, item]],
    ),
  );
}

/** Prévision v7 passée en v9, son annonce comprise (INV-10). */
function v7ToV9(value: Record<string, unknown>): Record<string, unknown> {
  return withAnnouncementToV9(value, bodyV7ToV9);
}

/** Corps v6 passé en v9 : chaque US reçoit `actualPoints` à `null`, aucun point réel saisi. */
function bodyV6ToV9(value: Record<string, unknown>): Record<string, unknown> {
  return bodyV7ToV9({
    ...value,
    userStories: (value['userStories'] as Record<string, unknown>[]).map((story) => ({
      ...story,
      actualPoints: null,
    })),
  });
}

/** Prévision v6 passée en v9, son annonce comprise (INV-10). */
function v6ToV9(value: Record<string, unknown>): Record<string, unknown> {
  return withAnnouncementToV9(value, bodyV6ToV9);
}

describe('contrat Prévision (forecast.schema.json)', () => {
  it('a des exemples valides et invalides', () => {
    expect(examples.some((name) => name.startsWith('valide-'))).toBe(true);
    expect(examples.some((name) => name.startsWith('invalide-'))).toBe(true);
  });

  for (const name of examples.filter((file) => file.startsWith('valide-'))) {
    it(`accepte ${name}`, () => {
      expect(validate(readExample(name)), errorsOf(readExample(name))).toBe(true);
    });
  }

  for (const name of examples.filter((file) => file.startsWith('invalide-'))) {
    it(`refuse ${name}`, () => {
      expect(validate(readExample(name))).toBe(false);
    });
  }

  it('accepte la Prévision vide du modèle', () => {
    expect(validate(createEmptyForecast()), errorsOf(createEmptyForecast())).toBe(true);
  });

  it('suit la version, la graine et les bornes du modèle', () => {
    expect(body.properties.schemaVersion.const).toBe(SCHEMA_VERSION);
    expect(schemaV1.properties.schemaVersion.const).toBe(1);
    expect(schemaV2.properties.schemaVersion.const).toBe(2);
    expect(schemaV3.properties.schemaVersion.const).toBe(3);
    expect(schemaV4.properties.schemaVersion.const).toBe(4);
    expect(schemaV5.properties.schemaVersion.const).toBe(5);
    expect(schemaV6.$defs.forecastBody.properties.schemaVersion.const).toBe(6);
    expect(schemaV7.$defs.forecastBody.properties.schemaVersion.const).toBe(7);
    expect(schemaV8.$defs.forecastBody.properties.schemaVersion.const).toBe(8);
    expect(body.properties.userStories.items.required).toEqual([
      'title',
      'points',
      'priority',
      'done',
      'actualPoints',
      'feedback',
      'addedAfterSprint',
    ]);
    expect(body.properties.trials.const).toBe(TRIAL_COUNT);
    expect(schema.required).toEqual(Object.keys(createEmptyForecast()));
    expect(body.required).toEqual(schema.required.filter((key: string) => key !== 'announcement'));
    expect(body.properties.deadline.minimum).toBe(DEADLINE_MIN);
    expect(body.properties.deadline.maximum).toBe(DEADLINE_MAX);
    expect(createEmptyForecast().seed).toBe(DEFAULT_SEED);
  });

  it('suit les bornes et les pas des curseurs du run et du feedback (E03-REQ-01 à 03)', () => {
    const { runStartPercent, runEndPercent, feedbackPerReview } = body.properties;
    expect([runStartPercent.minimum, runStartPercent.maximum, runStartPercent.multipleOf]).toEqual([
      0,
      RUN_START_MAX,
      RUN_STEP,
    ]);
    expect([runEndPercent.minimum, runEndPercent.maximum, runEndPercent.multipleOf]).toEqual([
      0,
      RUN_END_MAX,
      RUN_STEP,
    ]);
    expect([
      feedbackPerReview.minimum,
      feedbackPerReview.maximum,
      feedbackPerReview.multipleOf,
    ]).toEqual([0, FEEDBACK_MAX, FEEDBACK_STEP]);
    expect(createEmptyForecast()).toMatchObject({
      runStartPercent: 0,
      runEndPercent: 0,
      feedbackPerReview: 0,
    });
  });

  it('suit les bornes de l’équipe, son goulot et sa valeur par défaut (E04-REQ-02 à 06)', () => {
    const team = body.properties.team;
    expect(team.required).toEqual(Object.keys(DEFAULT_TEAM));
    const bounds = (field: string) => [
      team.properties[field].minimum,
      team.properties[field].maximum,
    ];
    expect(bounds('developersBefore')).toEqual([TEAM_DEVELOPERS_BEFORE_MIN, TEAM_DEVELOPERS_MAX]);
    expect(bounds('developersAfter')).toEqual([0, TEAM_DEVELOPERS_MAX]);
    expect(bounds('testersBefore')).toEqual([0, TEAM_TESTERS_MAX]);
    expect(bounds('testersAfter')).toEqual([0, TEAM_TESTERS_MAX]);
    // Format v6 : jusqu'à −200, un changement déjà passé (AD-17) ; la v5 figée garde 1 à 12.
    expect(bounds('changeSprint')).toEqual([TEAM_CHANGE_SPRINT_FORMAT_MIN, TEAM_CHANGE_SPRINT_MAX]);
    expect(TEAM_CHANGE_SPRINT_FORMAT_MIN).toBe(-200);
    const v5Sprint = schemaV5.properties.team.properties.changeSprint;
    expect([v5Sprint.minimum, v5Sprint.maximum]).toEqual([
      TEAM_CHANGE_SPRINT_MIN,
      TEAM_CHANGE_SPRINT_MAX,
    ]);
    expect(team.properties.bottleneck.enum).toEqual(BOTTLENECKS);
    expect(DEFAULT_TEAM).toEqual({
      developersBefore: 4,
      testersBefore: 1,
      developersAfter: 4,
      testersAfter: 1,
      bottleneck: 'balanced',
      changeSprint: 1,
    });
    expect(createEmptyForecast().team).toEqual(DEFAULT_TEAM);
  });

  it('accepte l’exemple intégré au build', () => {
    expect(validate(createExampleForecast()), errorsOf(createExampleForecast())).toBe(true);
    expect(parseForecast(createExampleForecast()).ok).toBe(true);
  });
});

describe('parseForecast, validateur du brouillon sans ajv', () => {
  const base = readExample('valide-moscow.json') as Record<string, unknown>;
  const v2 = readExample('valide-v2-export.json') as Record<string, unknown>;
  const v3 = readExample('valide-v3-run-feedback.json') as Record<string, unknown>;
  const v3Mvp = readExample('valide-v3-mvp.json') as Record<string, unknown>;
  const v4 = readExample('valide-v4-jira.json') as Record<string, unknown>;
  const v5 = readExample('valide-v5-equipe.json') as Record<string, unknown>;
  const team = v5['team'] as Record<string, unknown>;
  const v6 = readExample('valide-v6-affinee.json') as Record<string, unknown>;
  const announcement = v6['announcement'] as Record<string, unknown>;
  const v6Team = v6['team'] as Record<string, unknown>;
  const v6Stories = v6['userStories'] as Record<string, unknown>[];
  const v7 = readExample('valide-v7-reestimee.json') as Record<string, unknown>;
  const v7Announcement = v7['announcement'] as Record<string, unknown>;
  const v7Stories = v7['userStories'] as Record<string, unknown>[];
  const v8 = readExample('valide-v8-run-observe.json') as Record<string, unknown>;
  const v9 = readExample('valide-v9-feedback-observe.json') as Record<string, unknown>;
  const v9Announcement = v9['announcement'] as Record<string, unknown>;
  const v9Story = (changes: Record<string, unknown>) => ({
    ...v9,
    userStories: [
      {
        title: 'A',
        points: '3',
        priority: 'M',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
        ...changes,
      },
    ],
  });
  const variants: [string, unknown][] = [
    ...examples.map((name): [string, unknown] => [name, readExample(name)]),
    ['texte', 'abc'],
    ['null', null],
    ['tableau', []],
    ['champ en trop', { ...base, extra: 1 }],
    ['graine décimale', { ...base, seed: 1.5 }],
    ['graine négative', { ...base, seed: -1 }],
    ['technique inconnue', { ...base, technique: 'wsjf' }],
    ['US non textuelle', { ...base, userStories: [{ title: 'A', points: 3, priority: 'M' }] }],
    [
      'US avec champ en trop',
      { ...base, userStories: [{ title: 'A', points: '3', priority: 'M', x: '' }] },
    ],
    ['US sans priorité', { ...base, userStories: [{ title: 'A', points: '3' }] }],
    ['cible sans kind', { ...base, target: {} }],
    ['cible avec noteMax en trop', { ...base, target: { kind: 'all', noteMax: 10 } }],
    ['historique numérique', { ...base, velocityHistory: 28 }],
    ['échéance décimale', { ...base, deadline: 5.5 }],
    ['note 0', { ...base, technique: 'note', target: { kind: 'notesUpTo', noteMax: 0 } }],
    ['note 100', { ...base, technique: 'note', target: { kind: 'notesUpTo', noteMax: 100 } }],
    ['sans version', { ...v2, schemaVersion: undefined }],
    ['version 0', { ...base, schemaVersion: 0 }],
    ['version texte', { ...base, schemaVersion: '2' }],
    ['version décimale', { ...base, schemaVersion: 1.5 }],
    ['version 10 nue', { schemaVersion: 10 }],
    ['version 9 nue', { schemaVersion: 9 }],
    ['version 8 nue', { schemaVersion: 8 }],
    ['version 7 nue', { schemaVersion: 7 }],
    ['version 6 nue', { schemaVersion: 6 }],
    ['version 5 nue', { schemaVersion: 5 }],
    ['version 4 nue', { schemaVersion: 4 }],
    ['version 3 nue', { schemaVersion: 3 }],
    ['v1 avec tirages', { ...base, trials: TRIAL_COUNT }],
    ['v1 avec date', { ...base, exportedAt: null }],
    ['v2 sans tirages', { ...v2, trials: undefined }],
    ['v2 tirages 10000.5', { ...v2, trials: 10000.5 }],
    ['v2 tirages texte', { ...v2, trials: '10000' }],
    ['v2 date nulle', { ...v2, exportedAt: null }],
    ['v2 date avec heure', { ...v2, exportedAt: '2026-12-10T14:30:00Z' }],
    ['v2 date nombre', { ...v2, exportedAt: 20261210 }],
    ['v2 champ en trop', { ...v2, extra: 1 }],
    ['v2 graine décimale', { ...v2, seed: 1.5 }],
    ['v2 cible hors technique', { ...v2, target: { kind: 'mvp' } }],
    ['v2 note', { ...v2, technique: 'note', target: { kind: 'notesUpTo', noteMax: 50 } }],
    ['v2 avec run', { ...v2, runStartPercent: 0, runEndPercent: 0, feedbackPerReview: 0 }],
    ['v3 sans feedback', { ...v3, feedbackPerReview: undefined }],
    ['v3 à zéro', { ...v3, runStartPercent: 0, runEndPercent: 0, feedbackPerReview: 0 }],
    ['v3 au maximum', { ...v3, runStartPercent: 30, runEndPercent: 60, feedbackPerReview: 3 }],
    ['v3 run au départ 35', { ...v3, runStartPercent: 35 }],
    ['v3 run au départ 7', { ...v3, runStartPercent: 7 }],
    ['v3 run au départ négatif', { ...v3, runStartPercent: -5 }],
    ['v3 run au départ décimal', { ...v3, runStartPercent: 7.5 }],
    ['v3 run au départ texte', { ...v3, runStartPercent: '10' }],
    ['v3 run en fin 65', { ...v3, runEndPercent: 65 }],
    ['v3 run en fin 55', { ...v3, runEndPercent: 55 }],
    ['v3 feedback 3,5', { ...v3, feedbackPerReview: 3.5 }],
    ['v3 feedback 0,25', { ...v3, feedbackPerReview: 0.25 }],
    ['v3 feedback 2', { ...v3, feedbackPerReview: 2 }],
    ['v3 feedback null', { ...v3, feedbackPerReview: null }],
    ['v3 champ en trop', { ...v3, extra: 1 }],
    ['v3 tirages 5000', { ...v3, trials: 5000 }],
    ['v3 en Jira', { ...v4, schemaVersion: 3 }],
    ['v3 MVP cible tout', { ...v3Mvp, target: { kind: 'all' } }],
    ['v3 MVP cible Must', { ...v3Mvp, target: { kind: 'must' } }],
    ['v1 MVP', { ...base, technique: 'mvp', target: { kind: 'mvp' } }],
    ['v2 MVP', { ...v2, technique: 'mvp', target: { kind: 'mvp' } }],
    ['v4 MoSCoW', { ...v3, schemaVersion: 4 }],
    ['v4 Note', { ...v4, technique: 'note', target: { kind: 'notesUpTo', noteMax: 30 } }],
    ['v4 MVP', { ...v3Mvp, schemaVersion: 4 }],
    ['v4 cible MVP en MoSCoW', { ...v3, schemaVersion: 4, target: { kind: 'mvp' } }],
    ['v4 Jira cible Must', { ...v4, target: { kind: 'must' } }],
    ['v4 Jira cible tout', { ...v4, target: { kind: 'all' } }],
    ['v4 Jira cible Critique', { ...v4, target: { kind: 'critical' } }],
    ['v4 Jira cible jusqu’à Faible', { ...v4, target: { kind: 'upToLow' } }],
    ['v4 Jira cible avec noteMax', { ...v4, target: { kind: 'upToHigh', noteMax: 10 } }],
    ['v4 MoSCoW cible Jira', { ...v3, schemaVersion: 4, target: { kind: 'critical' } }],
    ['v4 sans run', { ...v4, runStartPercent: undefined }],
    ['v4 run hors cran', { ...v4, runEndPercent: 12 }],
    ['v4 avec équipe', { ...v4, team }],
    ['v5 sans équipe', { ...v4, schemaVersion: 5 }],
    ['v5 équipe par défaut', { ...v5, team: DEFAULT_TEAM }],
    [
      'v5 équipe au minimum',
      {
        ...v5,
        team: {
          ...team,
          developersBefore: 1,
          testersBefore: 0,
          developersAfter: 0,
          testersAfter: 0,
          changeSprint: 1,
        },
      },
    ],
    [
      'v5 équipe au maximum',
      {
        ...v5,
        team: {
          ...team,
          developersBefore: 30,
          testersBefore: 15,
          developersAfter: 30,
          testersAfter: 15,
          changeSprint: 12,
        },
      },
    ],
    ['v5 goulot testeurs', { ...v5, team: { ...team, bottleneck: 'testers' } }],
    ['v5 0 dév pendant l’historique', { ...v5, team: { ...team, developersBefore: 0 } }],
    ['v5 31 dév à venir', { ...v5, team: { ...team, developersAfter: 31 } }],
    ['v5 −1 dév à venir', { ...v5, team: { ...team, developersAfter: -1 } }],
    ['v5 16 testeurs', { ...v5, team: { ...team, testersBefore: 16 } }],
    ['v5 2,5 testeurs', { ...v5, team: { ...team, testersAfter: 2.5 } }],
    ['v5 testeurs en texte', { ...v5, team: { ...team, testersAfter: '1' } }],
    ['v5 sprint 0', { ...v5, team: { ...team, changeSprint: 0 } }],
    ['v5 sprint 13', { ...v5, team: { ...team, changeSprint: 13 } }],
    ['v5 goulot chefs', { ...v5, team: { ...team, bottleneck: 'chefs' } }],
    ['v5 goulot null', { ...v5, team: { ...team, bottleneck: null } }],
    ['v5 équipe avec champ en trop', { ...v5, team: { ...team, managers: 1 } }],
    ['v5 équipe sans goulot', { ...v5, team: { ...team, bottleneck: undefined } }],
    ['v5 équipe nulle', { ...v5, team: null }],
    ['v5 équipe tableau', { ...v5, team: [] }],
    ['v5 champ en trop', { ...v5, extra: 1 }],
    ['v5 MVP', { ...v5, technique: 'mvp', target: { kind: 'mvp' } }],
    ['v5 run hors cran', { ...v5, runStartPercent: 12 }],
    ['v5 avec annonce', { ...v5, announcement: null }],
    ['v5 sprint −1', { ...v5, team: { ...team, changeSprint: -1 } }],
    [
      'v5 US réalisée',
      { ...v5, userStories: [{ title: 'A', points: '3', priority: 'M', done: true }] },
    ],
    ['v6 sans annonce', { ...v6, announcement: null }],
    ['v6 annonce absente', { ...v6, announcement: undefined }],
    ['v6 sans sprints sans livraison', { ...v6, sprintsWithoutDelivery: undefined }],
    ['v6 sprints sans livraison 200', { ...v6, sprintsWithoutDelivery: 200 }],
    ['v6 sprints sans livraison 201', { ...v6, sprintsWithoutDelivery: 201 }],
    ['v6 sprints sans livraison −1', { ...v6, sprintsWithoutDelivery: -1 }],
    ['v6 sprints sans livraison 1,5', { ...v6, sprintsWithoutDelivery: 1.5 }],
    ['v6 US sans marque', { ...v6, userStories: [{ title: 'A', points: '3', priority: 'M' }] }],
    [
      'v6 marque en texte',
      { ...v6, userStories: [{ title: 'A', points: '3', priority: 'M', done: 'oui' }] },
    ],
    [
      'v6 marque nulle',
      { ...v6, userStories: [{ title: 'A', points: '3', priority: 'M', done: null }] },
    ],
    [
      'v6 US réalisées',
      { ...v6, userStories: v6Stories.map((story) => ({ ...story, done: true })) },
    ],
    ['v6 sprint −1', { ...v6, team: { ...v6Team, changeSprint: -1 } }],
    ['v6 sprint 0', { ...v6, team: { ...v6Team, changeSprint: 0 } }],
    ['v6 sprint −200', { ...v6, team: { ...v6Team, changeSprint: -200 } }],
    ['v6 sprint −201', { ...v6, team: { ...v6Team, changeSprint: -201 } }],
    ['v6 sprint 13', { ...v6, team: { ...v6Team, changeSprint: 13 } }],
    ['v6 champ en trop', { ...v6, extra: 1 }],
    ['v6 date de copie à la racine', { ...v6, announcedAt: '2026-12-01' }],
    [
      'v6 annonce sans date de copie',
      { ...v6, announcement: { ...announcement, announcedAt: undefined } },
    ],
    ['v6 annonce datée null', { ...v6, announcement: { ...announcement, announcedAt: null } }],
    [
      'v6 annonce datée avec heure',
      { ...v6, announcement: { ...announcement, announcedAt: '2026-12-01T10:00:00Z' } },
    ],
    ['v6 annonce jamais exportée', { ...v6, announcement: { ...announcement, exportedAt: null } }],
    ['v6 annonce en v5', { ...v6, announcement: { ...announcement, schemaVersion: 5 } }],
    ['v6 annonce tableau', { ...v6, announcement: [] }],
    ['v6 annonce texte', { ...v6, announcement: 'annonce' }],
    ['v6 annonce vide', { ...v6, announcement: {} }],
    [
      'v6 annonce imbriquée nulle',
      { ...v6, announcement: { ...announcement, announcement: null } },
    ],
    ['v6 annonce avec champ en trop', { ...v6, announcement: { ...announcement, extra: 1 } }],
    ['v6 annonce sans graine', { ...v6, announcement: { ...announcement, seed: undefined } }],
    [
      'v6 annonce sprint −1',
      { ...v6, announcement: { ...announcement, team: { ...v6Team, changeSprint: -1 } } },
    ],
    [
      'v6 annonce sprint −201',
      { ...v6, announcement: { ...announcement, team: { ...v6Team, changeSprint: -201 } } },
    ],
    ['v6 annonce Jira cible Must', { ...v6, announcement: { ...announcement, technique: 'jira' } }],
    [
      'v6 annonce MVP',
      { ...v6, announcement: { ...announcement, technique: 'mvp', target: { kind: 'mvp' } } },
    ],
    ['v6 avec points réels', { ...v6, userStories: v7Stories }],
    ['v6 annonce en v7', { ...v6, announcement: v7Announcement }],
    ['v7 sans annonce', { ...v7, announcement: null }],
    ['v7 US sans points réels', { ...v7, userStories: v6Stories }],
    [
      'v7 points réels nombre',
      {
        ...v7,
        userStories: [{ title: 'A', points: '3', priority: 'M', done: false, actualPoints: 5 }],
      },
    ],
    [
      'v7 points réels vides',
      {
        ...v7,
        userStories: [{ title: 'A', points: '3', priority: 'M', done: false, actualPoints: '' }],
      },
    ],
    [
      'v7 points réels illisibles',
      {
        ...v7,
        userStories: [{ title: 'A', points: '3', priority: 'M', done: false, actualPoints: 'x' }],
      },
    ],
    ['v7 annonce en v6', { ...v7, announcement: announcement }],
    [
      'v7 annonce sans points réels',
      { ...v7, announcement: { ...v7Announcement, userStories: v6Stories } },
    ],
    ['v7 avec noms de sprints', { ...v7, sprintDetails: [] }],
    ['v8 sans noms de sprints', { ...v8, sprintDetails: undefined }],
    ['v8 annonce en v7', { ...v8, announcement: v7Announcement }],
    ['v8 noms de sprints vides', { ...v8, sprintDetails: [] }],
    ['v8 noms de sprints en objet', { ...v8, sprintDetails: {} }],
    ['v8 sprint sans run', { ...v8, sprintDetails: [{ name: 'A' }] }],
    [
      'v8 sprint avec champ en trop',
      { ...v8, sprintDetails: [{ name: '', runPoints: null, x: 1 }] },
    ],
    ['v8 sprint au nom nul', { ...v8, sprintDetails: [{ name: null, runPoints: null }] }],
    ['v8 run illisible, gardé', { ...v8, sprintDetails: [{ name: '', runPoints: 'abc' }] }],
    ['v8 avec marque de feedback', { ...v8, userStories: v9['userStories'] }],
    ['v8 annonce en v9', { ...v8, announcement: v9Announcement }],
    ['v9 annonce en v8', { ...v9, announcement: v8['announcement'] }],
    ['v9 sans marque de feedback', { ...v9, userStories: v8['userStories'] }],
    ['v9 US du feedback', v9Story({ feedback: true, addedAfterSprint: 1 })],
    ['v9 US ajoutée après un sprint, non marquée', v9Story({ addedAfterSprint: 200 })],
    ['v9 US du feedback sans sprint', v9Story({ feedback: true })],
    ['v9 marque de feedback en texte', v9Story({ feedback: 'oui', addedAfterSprint: 1 })],
    ['v9 marque de feedback nulle', v9Story({ feedback: null })],
    ['v9 sprint 0', v9Story({ addedAfterSprint: 0 })],
    ['v9 sprint décimal', v9Story({ addedAfterSprint: 1.5 })],
    ['v9 sprint en texte', v9Story({ addedAfterSprint: '1' })],
    ['v9 réannoncée', { ...v9, announcement: { ...v9Announcement, firstAnnouncedSprints: 6 } }],
    [
      'v9 première annonce négative',
      { ...v9, announcement: { ...v9Announcement, firstAnnouncedSprints: -1 } },
    ],
    [
      'v9 première annonce en texte',
      { ...v9, announcement: { ...v9Announcement, firstAnnouncedSprints: '6' } },
    ],
    ['v9 première annonce hors de l’annonce', { ...v9, firstAnnouncedSprints: null }],
  ];

  for (const [name, value] of variants) {
    it(`rend le même verdict qu’ajv : ${name}`, () => {
      const parsed = parseForecast(value);
      expect(parsed.ok).toBe(validate(value));
      if (!parsed.ok) {
        expect(parsed.reason).not.toBe('');
      }
    });
  }

  it('donne la raison du refus', () => {
    expect(parseForecast({ ...base, schemaVersion: 0 })).toEqual({
      ok: false,
      reason: 'version 0 inconnue',
    });
    expect(parseForecast({ ...base, schemaVersion: '2' })).toEqual({
      ok: false,
      reason: 'version "2" inconnue',
    });
    expect(parseForecast({ ...v2, trials: 5000 })).toEqual({
      ok: false,
      reason: 'le nombre de tirages doit être 10 000',
    });
    expect(parseForecast({ ...v2, exportedAt: '10/12/2026' })).toEqual({
      ok: false,
      reason: "la date de l'export doit être une date AAAA-MM-JJ ou null",
    });
    expect(parseForecast({ ...v2, exportedAt: '2026-12-10', seed: -1 })).toEqual({
      ok: false,
      reason: 'la graine doit être un entier de 0 à 4 294 967 295',
    });
  });

  it('lit la version avant les champs : un fichier plus récent est refusé pour sa version (E05-REQ-09)', () => {
    const newer = readExample('invalide-version-plus-recente.json');
    expect(parseForecast(newer)).toEqual({
      ok: false,
      reason: "il vient d'une version plus récente de l'outil (version 10)",
      newerVersion: 10,
    });
    expect(parseForecast({ schemaVersion: 11 })).toEqual({
      ok: false,
      reason: "il vient d'une version plus récente de l'outil (version 11)",
      newerVersion: 11,
    });
    expect(parseForecast({ schemaVersion: 7 })).not.toHaveProperty('newerVersion');
    expect(parseForecast({ schemaVersion: 6 })).not.toHaveProperty('newerVersion');
    expect(parseForecast({ schemaVersion: 5 })).not.toHaveProperty('newerVersion');
    expect(parseForecast({ schemaVersion: 4 })).not.toHaveProperty('newerVersion');
  });

  it('ne marque « version plus récente » que ce refus-là (E05-REQ-12)', () => {
    // Versions 10 et 99 : toutes deux plus récentes que la version courante.
    const NEWER_EXAMPLES = ['invalide-version-plus-recente.json', 'invalide-version-inconnue.json'];
    for (const name of readdirSync(EXAMPLES_DIR).filter((file) => file.startsWith('invalide-'))) {
      const parsed = parseForecast(readExample(name));
      expect(parsed.ok).toBe(false);
      const newer = !parsed.ok && parsed.newerVersion !== undefined;
      expect(newer, name).toBe(NEWER_EXAMPLES.includes(name));
    }
    expect(parseForecast({ schemaVersion: 2.5 })).not.toHaveProperty('newerVersion');
    expect(parseForecast({ schemaVersion: 3 })).not.toHaveProperty('newerVersion');
    expect(parseForecast({ schemaVersion: '10' })).not.toHaveProperty('newerVersion');
  });

  it('refuse une v1 qui porte les champs de la v2, et une v2 qui ne les porte pas', () => {
    expect(parseForecast({ ...base, trials: TRIAL_COUNT })).toEqual({
      ok: false,
      reason: 'champ « trials » inconnu',
    });
    const withoutDate = { ...v2 };
    delete withoutDate['exportedAt'];
    expect(parseForecast(withoutDate)).toEqual({
      ok: false,
      reason: 'champ « exportedAt » manquant',
    });
  });

  it('convertit valide-moscow.json (v1) en v9 : mêmes saisies et même graine, run et feedback à zéro, équipe par défaut, sans annonce ni US réalisée (E05-REQ-10, E03-REQ-23, E04-REQ-23, E07-REQ-16, INV-10)', () => {
    const parsed = parseForecast(base);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const {
      schemaVersion,
      exportedAt,
      trials,
      runStartPercent,
      runEndPercent,
      feedbackPerReview,
      team,
      sprintsWithoutDelivery,
      sprintDetails,
      announcement,
      userStories,
      ...inputs
    } = parsed.forecast;
    expect(schemaVersion).toBe(9);
    expect(sprintsWithoutDelivery).toBe(0);
    expect(sprintDetails).toEqual([]);
    expect(announcement).toBeNull();
    expect(exportedAt).toBeNull();
    expect(trials).toBe(TRIAL_COUNT);
    expect([runStartPercent, runEndPercent, feedbackPerReview]).toEqual([0, 0, 0]);
    expect(team).toEqual(DEFAULT_TEAM);
    const v1Inputs = { ...base };
    delete v1Inputs['schemaVersion'];
    delete v1Inputs['userStories'];
    expect(inputs).toEqual(v1Inputs);
    expect(userStories).toEqual(asV9(base)['userStories']);
    expect(userStories.every((story) => !story.done)).toBe(true);
    expect(Object.keys(parsed.forecast)).toEqual(schema.required);
    expect(validateV9(parsed.forecast), JSON.stringify(validateV9.errors)).toBe(true);
    expect(parsed).not.toHaveProperty('conversion');
  });

  it('convertit valide-v2-export.json en v9 : mêmes saisies et même date, run et feedback à zéro, équipe par défaut (E03-REQ-23, INV-10)', () => {
    const parsed = parseForecast(v2);
    expect(parsed).toEqual({
      ok: true,
      forecast: asV9({
        ...v2,
        runStartPercent: 0,
        runEndPercent: 0,
        feedbackPerReview: 0,
        team: DEFAULT_TEAM,
      }),
    });
    expect(parsed.ok && Object.keys(parsed.forecast)).toEqual(schema.required);
    expect(parsed.ok && validateV9(parsed.forecast)).toBe(true);
  });

  it('convertit valide-v3-run-feedback.json et valide-v3-note.json en v9, saisies inchangées, équipe par défaut (E08-REQ-12, INV-10)', () => {
    for (const name of ['valide-v3-run-feedback.json', 'valide-v3-note.json']) {
      const v3File = readExample(name) as Record<string, unknown>;
      expect(parseForecast(v3File), name).toEqual({
        ok: true,
        forecast: asV9({ ...v3File, team: DEFAULT_TEAM }),
      });
    }
  });

  it('convertit valide-v3-mvp.json en MoSCoW : « Oui » → M, « Non » → W, cible « Les Must », avec un message (E08-REQ-09 à 11)', () => {
    const parsed = parseForecast(v3Mvp);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.forecast).toEqual(
      asV9({
        ...v3Mvp,
        team: DEFAULT_TEAM,
        technique: 'moscow',
        userStories: [
          { title: 'Connexion SSO', points: '8', priority: 'M' },
          { title: 'Calcul P50 / P85', points: '13', priority: 'M' },
          { title: 'Saisie de la vélocité', points: '5', priority: 'M' },
          { title: 'Export PDF du rapport', points: '8', priority: 'W' },
          { title: 'Mode sombre', points: '3', priority: 'W' },
          // Priorité MVP non reconnue : gardée telle quelle, toujours ignorée (INV-11).
          { title: 'Application mobile', points: '21', priority: 'peut-être' },
        ],
        target: { kind: 'must' },
      }),
    );
    expect(parsed.conversion).toBe(
      "Cette prévision était en MVP : elle s'ouvre en MoSCoW, « Oui » devenu Must et « Non » devenu Won't, et la cible « Le MVP » devenue « Les Must ». Les chiffres ne changent pas.",
    );
    expect(validateV9(parsed.forecast), JSON.stringify(validateV9.errors)).toBe(true);
    expect(Object.keys(parsed.forecast)).toEqual(schema.required);
  });

  it('convertit un MVP v1 ou v2 : cible « Tout le backlog » gardée, US entièrement vide gardée vide', () => {
    const empty = { title: ' ', points: '', priority: '' };
    const v1Mvp = {
      ...base,
      technique: 'mvp',
      userStories: [
        { title: 'A', points: '3', priority: ' OUI ' },
        empty,
        { title: 'B', points: '5', priority: '-' },
      ],
      target: { kind: 'all' },
    };
    const parsed = parseForecast(v1Mvp);
    expect(parsed.ok && parsed.forecast.technique).toBe('moscow');
    expect(parsed.ok && parsed.forecast.target).toEqual({ kind: 'all' });
    expect(parsed.ok && parsed.forecast.userStories).toEqual([
      {
        title: 'A',
        points: '3',
        priority: 'M',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      },
      { ...empty, done: false, actualPoints: null, feedback: false, addedAfterSprint: null },
      {
        title: 'B',
        points: '5',
        priority: 'W',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      },
    ]);
    expect(parsed.ok && parsed.conversion).toBe(
      "Cette prévision était en MVP : elle s'ouvre en MoSCoW, « Oui » devenu Must et « Non » devenu Won't, avec la même cible « Tout le backlog ». Les chiffres ne changent pas.",
    );
    const fromV2 = parseForecast({ ...v2, technique: 'mvp', target: { kind: 'mvp' } });
    expect(fromV2.ok && fromV2.forecast.target).toEqual({ kind: 'must' });
    expect(fromV2.ok && fromV2.conversion).toContain('« Les Must »');
    const vide = parseForecast(readExample('valide-vide.json'));
    expect(vide.ok && vide.forecast.technique).toBe('moscow');
  });

  it('nomme les US dont la priorité MVP non reconnue devient valide en MoSCoW : les chiffres peuvent changer', () => {
    const stories = [...(v3Mvp['userStories'] as { priority: string }[])];
    stories[1] = { ...stories[1], priority: 'M' };
    const one = parseForecast({ ...v3Mvp, userStories: stories });
    expect(one.ok && one.forecast.userStories[1].priority).toBe('M');
    expect(one.ok && one.conversion).toBe(
      "Cette prévision était en MVP : elle s'ouvre en MoSCoW, « Oui » devenu Must et « Non » devenu Won't, et la cible « Le MVP » devenue « Les Must ». L'US 2 garde sa priorité telle quelle ; lue en MoSCoW, elle la fait entrer dans la prévision : les chiffres peuvent changer.",
    );
    stories[4] = { ...stories[4], priority: ' should ' };
    const two = parseForecast({ ...v3Mvp, userStories: stories });
    expect(two.ok && two.forecast.userStories[4].priority).toBe(' should ');
    expect(two.ok && two.conversion).toContain(
      'Les US 2 et 5 gardent leur priorité telle quelle ; lue en MoSCoW, elle les fait entrer dans la prévision : les chiffres peuvent changer.',
    );
    expect(two.ok && two.conversion).not.toContain('Les chiffres ne changent pas.');
  });

  it('convertit valide-v4-jira.json en v9 : mêmes saisies, équipe par défaut, sans message (E04-REQ-23, INV-10)', () => {
    const expected = { ok: true, forecast: asV9({ ...v4, team: DEFAULT_TEAM }) };
    expect(parseForecast(v4)).toEqual(expected);
    expect(parseForecastText(JSON.stringify(v4))).toEqual(expected);
    expect(Object.keys(expected.forecast)).toEqual(schema.required);
  });

  it('convertit un JSON v5 en v9 avec son équipe, sans annonce, sans US réalisée, sans message (E04-REQ-22, E07-REQ-16, INV-10)', () => {
    const expected = { ok: true, forecast: asV9(v5) };
    expect(parseForecast(v5)).toEqual(expected);
    expect(parseForecastText(JSON.stringify(v5))).toEqual(expected);
    expect(
      parseForecast(v5).ok && JSON.stringify((parseForecast(v5) as { forecast: unknown }).forecast),
    ).toBe(JSON.stringify(asV9(v5)));
  });

  it('convertit un JSON v6 affiné en v9 : marques, sprints sans livraison et annonce entière, sans point réel (E07-REQ-14, 15, INV-10)', () => {
    const expected = v6ToV9(v6);
    expect(parseForecast(v6)).toEqual({ ok: true, forecast: expected });
    expect(parseForecastText(JSON.stringify(v6))).toEqual({ ok: true, forecast: expected });
    const parsed = parseForecast(v6);
    expect(parsed.ok && JSON.stringify(parsed.forecast)).toBe(JSON.stringify(expected));
    expect(parsed.ok && validateV9(parsed.forecast), JSON.stringify(validateV9.errors)).toBe(true);
    expect(parsed.ok && parsed.forecast.announcement).toMatchObject({
      seed: 20261215,
      trials: TRIAL_COUNT,
      runStartPercent: 10,
      runEndPercent: 30,
      feedbackPerReview: 1,
      team: v6Team,
      exportedAt: '2026-11-14',
      announcedAt: '2026-12-01',
    });
  });

  it('convertit un JSON v7 en v9 : points réels gardés, ni nom de sprint ni part de run, annonce comprise (E09-REQ-18, INV-10)', () => {
    expect(parseForecast(v7)).toEqual({ ok: true, forecast: v7ToV9(v7) });
    const parsed = parseForecast(v7);
    expect(parsed.ok && JSON.stringify(parsed.forecast)).toBe(JSON.stringify(v7ToV9(v7)));
    expect(parsed.ok && parsed.forecast.userStories.map((story) => story.actualPoints)).toEqual(
      v7Stories.map((story) => story['actualPoints']),
    );
  });

  it('convertit un JSON v8 en v9 : noms et parts de run gardés, aucune US marquée, annonce comprise (E09-REQ-18, INV-10)', () => {
    const expected = withAnnouncementToV9(v8, bodyV8ToV9);
    const parsed = parseForecast(v8);
    expect(parsed).toEqual({ ok: true, forecast: expected });
    expect(parsed.ok && JSON.stringify(parsed.forecast)).toBe(JSON.stringify(expected));
    expect(parsed.ok && validateV9(parsed.forecast), JSON.stringify(validateV9.errors)).toBe(true);
  });

  it('relit un JSON v9 à l’identique : marques de feedback et sprints de rattachement (E09-REQ-17, INV-8)', () => {
    const parsed = parseForecast(v9);
    expect(parsed).toEqual({ ok: true, forecast: v9 });
    expect(parsed.ok && JSON.stringify(parsed.forecast)).toBe(JSON.stringify(v9));
    expect(parseForecast(readExample('invalide-v9-feedback-sans-sprint.json'))).toEqual({
      ok: false,
      reason:
        'US 12 : la marque de feedback doit valoir true ou false, et une US marquée doit être rattachée à un sprint fini, de numéro 1 ou plus',
    });
  });

  it('refuse un sprint sans texte, avec la raison (INV-9)', () => {
    expect(parseForecast(readExample('invalide-v8-run-nombre.json'))).toEqual({
      ok: false,
      reason: 'sprint 7 : le nom doit être du texte, et la part de run du texte ou null',
    });
  });

  it('refuse des points réels hors format, avec la raison (INV-9)', () => {
    expect(
      parseForecast({
        ...v7,
        userStories: [{ title: 'A', points: '3', priority: 'M', done: false, actualPoints: 5 }],
      }),
    ).toEqual({ ok: false, reason: 'US 1 : les points réels doivent être du texte ou null' });
    expect(parseForecast({ ...v7, userStories: v6Stories })).toEqual({
      ok: false,
      reason:
        'US 1 : titre, points et priorité doivent être du texte, avec la marque « réalisée » et les points réels',
    });
    expect(parseForecast({ ...v7, announcement })).toEqual({
      ok: false,
      reason: 'annonce : version 6 : une annonce est toujours en version 7',
    });
  });

  it('refuse une annonce abîmée ou imbriquée, avec une raison préfixée « annonce : » (E07-REQ-17, INV-9)', () => {
    expect(parseForecast(readExample('invalide-v6-annonce-abimee.json'))).toEqual({
      ok: false,
      reason: 'annonce : le run au départ doit valoir de 0 à 30 %, par pas de 5 %',
    });
    expect(parseForecast(readExample('invalide-v6-annonce-imbriquee.json'))).toEqual({
      ok: false,
      reason: "annonce : une annonce ne peut pas contenir d'annonce",
    });
    expect(parseForecast({ ...v6, announcement: { ...announcement, schemaVersion: 5 } })).toEqual({
      ok: false,
      reason: 'annonce : version 5 : une annonce est toujours en version 6',
    });
    expect(parseForecast({ ...v6, announcement: { ...announcement, extra: 1 } })).toEqual({
      ok: false,
      reason: 'annonce : champ « extra » inconnu',
    });
    expect(
      parseForecast({ ...v6, announcement: { ...announcement, announcedAt: '01/12/2026' } }),
    ).toEqual({
      ok: false,
      reason: "annonce : la date de l'annonce doit être une date AAAA-MM-JJ",
    });
    expect(parseForecast({ ...v6, announcement: [] })).toEqual({
      ok: false,
      reason: "annonce : l'annonce doit être un objet ou null",
    });
  });

  it('accepte en v6 un sprint du changement déjà passé, jusqu’à −200, et refuse au-delà (INV-9, AD-17)', () => {
    const at = (changeSprint: number) =>
      parseForecast({ ...v6, team: { ...v6Team, changeSprint } });
    expect(at(-1).ok).toBe(true);
    expect(
      at(-1).ok &&
        (at(-1) as { forecast: { team: { changeSprint: number } } }).forecast.team.changeSprint,
    ).toBe(-1);
    expect(at(-200).ok).toBe(true);
    expect(at(-201)).toEqual({
      ok: false,
      reason: 'le sprint du changement doit être un nombre entier de -200 à 12',
    });
    // En v5, le sprint du changement garde ses bornes de 1 à 12.
    expect(parseForecast({ ...v5, team: { ...team, changeSprint: -1 } })).toEqual({
      ok: false,
      reason: 'le sprint du changement doit être un nombre entier de 1 à 12',
    });
  });

  it('refuse des sprints sans livraison ou une marque « réalisée » hors format, avec la raison (INV-9)', () => {
    expect(
      parseForecast({ ...v6, sprintsWithoutDelivery: SPRINTS_WITHOUT_DELIVERY_MAX + 1 }),
    ).toEqual({
      ok: false,
      reason: 'les sprints finis sans livraison doivent être un nombre entier de 0 à 200',
    });
    expect(
      parseForecast({
        ...v6,
        userStories: [{ title: 'A', points: '3', priority: 'M', done: 'oui' }],
      }),
    ).toEqual({ ok: false, reason: 'US 1 : la marque « réalisée » doit valoir true ou false' });
    expect(
      parseForecast({ ...v6, userStories: [{ title: 'A', points: '3', priority: 'M' }] }),
    ).toEqual({
      ok: false,
      reason: 'US 1 : titre, points et priorité doivent être du texte, avec la marque « réalisée »',
    });
  });

  it('refuse une équipe, un goulot ou un sprint hors bornes, avec sa raison (E04-REQ-24, INV-9)', () => {
    expect(parseForecast(readExample('invalide-v5-equipe-hors-bornes.json'))).toEqual({
      ok: false,
      reason: 'les développeurs à venir doivent être un nombre entier de 0 à 30',
    });
    expect(parseForecast(readExample('invalide-v5-goulot-inconnu.json'))).toEqual({
      ok: false,
      reason: 'goulot « chefs » inconnu',
    });
    expect(parseForecast(readExample('invalide-v5-sprint-hors-bornes.json'))).toEqual({
      ok: false,
      reason: 'le sprint du changement doit être un nombre entier de 1 à 12',
    });
    expect(parseForecast({ ...v5, team: { ...team, developersBefore: 0 } })).toEqual({
      ok: false,
      reason: "les développeurs pendant l'historique doivent être un nombre entier de 1 à 30",
    });
    expect(parseForecast({ ...v5, team: { ...team, testersBefore: 16 } })).toEqual({
      ok: false,
      reason: "les testeurs pendant l'historique doivent être un nombre entier de 0 à 15",
    });
    expect(parseForecast({ ...v5, team: { ...team, managers: 1 } })).toEqual({
      ok: false,
      reason: 'champ « team.managers » inconnu',
    });
    expect(parseForecast({ ...v4, schemaVersion: 5 })).toEqual({
      ok: false,
      reason: 'champ « team » manquant',
    });
    expect(parseForecast(readExample('invalide-v5-sprint-hors-bornes.json'))).not.toHaveProperty(
      'newerVersion',
    );
  });

  it('partage avec l’écran la règle de chaque champ de l’équipe (E04-REQ-02)', () => {
    expect(teamFieldError('testersAfter', 2.5)).toBe(
      'les testeurs à venir doivent être un nombre entier de 0 à 15',
    );
    expect(teamFieldError('developersAfter', 0)).toBeNull();
    expect(teamFieldError('developersBefore', Number.NaN)).not.toBeNull();
    expect(teamFieldError('changeSprint', 12)).toBeNull();
  });

  it('refuse un v4 en MVP ou avec une cible Jira inconnue, avec la raison (INV-9)', () => {
    expect(parseForecast(readExample('invalide-v4-mvp.json'))).toEqual({
      ok: false,
      reason: 'technique de priorisation inconnue',
    });
    expect(parseForecast(readExample('invalide-v4-cible-jira-inconnue.json'))).toEqual({
      ok: false,
      reason: 'cible « upToBlocking » hors de la technique',
    });
    expect(parseForecast({ ...v4, schemaVersion: 3 })).toEqual({
      ok: false,
      reason: 'technique de priorisation inconnue',
    });
  });

  it('refuse un run ou un feedback hors des curseurs, avec sa raison (E03-REQ-22, INV-9)', () => {
    expect(parseForecast(readExample('invalide-v3-run-hors-bornes.json'))).toEqual({
      ok: false,
      reason: 'le run au départ doit valoir de 0 à 30\u00a0%, par pas de 5\u00a0%',
    });
    expect(parseForecast({ ...v3, runEndPercent: 62 })).toEqual({
      ok: false,
      reason: 'le run en fin de projet doit valoir de 0 à 60\u00a0%, par pas de 5\u00a0%',
    });
    expect(parseForecast({ ...v3, feedbackPerReview: 1.2 })).toEqual({
      ok: false,
      reason: 'les US de feedback par sprint review doivent valoir de 0 à 3, par pas de 0,5',
    });
  });

  it('rend la Prévision avec ses clés dans l’ordre du schéma, quel que soit l’ordre du fichier', () => {
    const reversed = (value: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(value).reverse());
    const shuffledV5 = reversed({ ...v5, team: reversed(team) });
    const parsedV5 = parseForecast(shuffledV5);
    expect(parsedV5).toEqual({ ok: true, forecast: asV9(v5) });
    expect(parsedV5.ok && JSON.stringify(parsedV5.forecast)).toBe(JSON.stringify(asV9(v5)));
    const shuffledV6 = reversed({
      ...v6,
      userStories: v6Stories.map(reversed),
      team: reversed(v6Team),
      announcement: reversed({ ...announcement, team: reversed(v6Team) }),
    });
    const parsedV6 = parseForecast(shuffledV6);
    expect(parsedV6.ok && JSON.stringify(parsedV6.forecast)).toBe(JSON.stringify(v6ToV9(v6)));
    const shuffledV7 = reversed({
      ...v7,
      userStories: v7Stories.map(reversed),
      announcement: reversed(v7Announcement),
    });
    const parsedV7 = parseForecast(shuffledV7);
    expect(parsedV7.ok && JSON.stringify(parsedV7.forecast)).toBe(JSON.stringify(v7ToV9(v7)));
  });
});

describe('parseForecastText, seule lecture du texte JSON (E05-REQ-11)', () => {
  it('rend le même verdict que parseForecast sur chaque exemple du contrat', () => {
    for (const name of readdirSync(EXAMPLES_DIR)) {
      const text = readFileSync(join(EXAMPLES_DIR, name), 'utf8');
      expect(parseForecastText(text), name).toEqual(parseForecast(JSON.parse(text)));
    }
  });

  it('refuse un texte qui n’est pas du JSON', () => {
    expect(parseForecastText('{abc')).toEqual({ ok: false, reason: "ce n'est pas du JSON" });
    expect(parseForecastText('')).toEqual({ ok: false, reason: "ce n'est pas du JSON" });
  });

  it('convertit un texte v1 en v9 (INV-10)', () => {
    const text = readFileSync(join(EXAMPLES_DIR, 'valide-moscow.json'), 'utf8');
    const parsed = parseForecastText(text);
    expect(parsed.ok && parsed.forecast.schemaVersion).toBe(SCHEMA_VERSION);
  });
});
