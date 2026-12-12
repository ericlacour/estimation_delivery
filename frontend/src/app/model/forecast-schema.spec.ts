import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  createEmptyForecast,
  createExampleForecast,
  parseForecast,
  parseForecastText,
  SCHEMA_VERSION,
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
  TRIAL_COUNT,
} from './model-parameters';

// Les tests partent du dossier `frontend/`.
const CONTRACT_DIR = resolve(process.cwd(), '..', 'contract');
const EXAMPLES_DIR = join(CONTRACT_DIR, 'examples');

const schema = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.json'), 'utf8'));
const schemaV1 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v1.json'), 'utf8'));
const schemaV2 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v2.json'), 'utf8'));
const schemaV3 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v3.json'), 'utf8'));
const ajv = new Ajv2020({ allErrors: true });
const validateV4 = ajv.compile(schema);
const validateV3 = ajv.compile(schemaV3);
const validateV2 = ajv.compile(schemaV2);
const validateV1 = ajv.compile(schemaV1);

/**
 * Validateur d'ajv de la version du fichier : schémas figés pour `schemaVersion` 1 à 3, schéma
 * courant sinon (une version inconnue ou plus récente y est refusée).
 */
function validatorFor(value: unknown) {
  const version =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)['schemaVersion']
      : undefined;
  const frozen: Record<number, typeof validateV4> = { 1: validateV1, 2: validateV2, 3: validateV3 };
  return frozen[version as number] ?? validateV4;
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
    expect(schema.properties.schemaVersion.const).toBe(SCHEMA_VERSION);
    expect(schemaV1.properties.schemaVersion.const).toBe(1);
    expect(schemaV2.properties.schemaVersion.const).toBe(2);
    expect(schemaV3.properties.schemaVersion.const).toBe(3);
    expect(schema.properties.trials.const).toBe(TRIAL_COUNT);
    expect(schema.required).toEqual(Object.keys(createEmptyForecast()));
    expect(schema.properties.deadline.minimum).toBe(DEADLINE_MIN);
    expect(schema.properties.deadline.maximum).toBe(DEADLINE_MAX);
    expect(createEmptyForecast().seed).toBe(DEFAULT_SEED);
  });

  it('suit les bornes et les pas des curseurs du run et du feedback (E03-REQ-01 à 03)', () => {
    const { runStartPercent, runEndPercent, feedbackPerReview } = schema.properties;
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
      reason: "il vient d'une version plus récente de l'outil (version 9)",
      newerVersion: 9,
    });
    expect(parseForecast({ schemaVersion: 5 })).toEqual({
      ok: false,
      reason: "il vient d'une version plus récente de l'outil (version 5)",
      newerVersion: 5,
    });
    expect(parseForecast({ schemaVersion: 4 })).not.toHaveProperty('newerVersion');
  });

  it('ne marque « version plus récente » que ce refus-là (E05-REQ-12)', () => {
    // Versions 9 et 99 : toutes deux plus récentes que la version courante.
    const NEWER_EXAMPLES = ['invalide-version-plus-recente.json', 'invalide-version-inconnue.json'];
    for (const name of readdirSync(EXAMPLES_DIR).filter((file) => file.startsWith('invalide-'))) {
      const parsed = parseForecast(readExample(name));
      expect(parsed.ok).toBe(false);
      const newer = !parsed.ok && parsed.newerVersion !== undefined;
      expect(newer, name).toBe(NEWER_EXAMPLES.includes(name));
    }
    expect(parseForecast({ schemaVersion: 2.5 })).not.toHaveProperty('newerVersion');
    expect(parseForecast({ schemaVersion: 3 })).not.toHaveProperty('newerVersion');
    expect(parseForecast({ schemaVersion: '9' })).not.toHaveProperty('newerVersion');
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

  it('convertit valide-moscow.json (v1) en v4 : mêmes saisies et même graine, run et feedback à zéro (E05-REQ-10, E03-REQ-23, INV-10)', () => {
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
      ...inputs
    } = parsed.forecast;
    expect(schemaVersion).toBe(4);
    expect(exportedAt).toBeNull();
    expect(trials).toBe(TRIAL_COUNT);
    expect([runStartPercent, runEndPercent, feedbackPerReview]).toEqual([0, 0, 0]);
    const v1Inputs = { ...base };
    delete v1Inputs['schemaVersion'];
    expect(inputs).toEqual(v1Inputs);
    expect(Object.keys(parsed.forecast)).toEqual(schema.required);
    expect(validateV4(parsed.forecast), JSON.stringify(validateV4.errors)).toBe(true);
    expect(parsed).not.toHaveProperty('conversion');
  });

  it('convertit valide-v2-export.json en v4 : mêmes saisies et même date, run et feedback à zéro (E03-REQ-23, INV-10)', () => {
    const parsed = parseForecast(v2);
    expect(parsed).toEqual({
      ok: true,
      forecast: {
        ...v2,
        schemaVersion: 4,
        runStartPercent: 0,
        runEndPercent: 0,
        feedbackPerReview: 0,
      },
    });
    expect(parsed.ok && Object.keys(parsed.forecast)).toEqual(schema.required);
    expect(parsed.ok && validateV4(parsed.forecast)).toBe(true);
  });

  it('convertit valide-v3-run-feedback.json et valide-v3-note.json en v4, saisies inchangées (E08-REQ-12, INV-10)', () => {
    for (const name of ['valide-v3-run-feedback.json', 'valide-v3-note.json']) {
      const v3File = readExample(name) as Record<string, unknown>;
      expect(parseForecast(v3File), name).toEqual({
        ok: true,
        forecast: { ...v3File, schemaVersion: 4 },
      });
    }
  });

  it('convertit valide-v3-mvp.json en MoSCoW : « Oui » → M, « Non » → W, cible « Les Must », avec un message (E08-REQ-09 à 11)', () => {
    const parsed = parseForecast(v3Mvp);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.forecast).toEqual({
      ...v3Mvp,
      schemaVersion: 4,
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
    });
    expect(parsed.conversion).toBe(
      "Cette prévision était en MVP : elle s'ouvre en MoSCoW, « Oui » devenu Must et « Non » devenu Won't, et la cible « Le MVP » devenue « Les Must ». Les chiffres ne changent pas.",
    );
    expect(validateV4(parsed.forecast), JSON.stringify(validateV4.errors)).toBe(true);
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
      { title: 'A', points: '3', priority: 'M' },
      empty,
      { title: 'B', points: '5', priority: 'W' },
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

  it('relit un JSON v4 en Prio Jira à l’identique, sans message (E08-REQ-08, INV-8)', () => {
    expect(parseForecast(v4)).toEqual({ ok: true, forecast: v4 });
    expect(parseForecastText(JSON.stringify(v4))).toEqual({ ok: true, forecast: v4 });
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
    const shuffled = Object.fromEntries(Object.entries(v4).reverse());
    const parsed = parseForecast(shuffled);
    expect(parsed).toEqual({ ok: true, forecast: v4 });
    expect(parsed.ok && JSON.stringify(parsed.forecast)).toBe(JSON.stringify(v4));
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

  it('convertit un texte v1 en v4 (INV-10)', () => {
    const text = readFileSync(join(EXAMPLES_DIR, 'valide-moscow.json'), 'utf8');
    const parsed = parseForecastText(text);
    expect(parsed.ok && parsed.forecast.schemaVersion).toBe(SCHEMA_VERSION);
  });
});
