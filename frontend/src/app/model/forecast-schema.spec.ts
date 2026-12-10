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
import { DEFAULT_SEED, DEADLINE_MAX, DEADLINE_MIN, TRIAL_COUNT } from './model-parameters';

// Les tests partent du dossier `frontend/`.
const CONTRACT_DIR = resolve(process.cwd(), '..', 'contract');
const EXAMPLES_DIR = join(CONTRACT_DIR, 'examples');

const schema = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.json'), 'utf8'));
const schemaV1 = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.v1.json'), 'utf8'));
const ajv = new Ajv2020({ allErrors: true });
const validateV2 = ajv.compile(schema);
const validateV1 = ajv.compile(schemaV1);

/**
 * Verdict d'ajv, avec le schéma de la version du fichier : v1 figé pour `schemaVersion` 1, schéma
 * courant sinon (une version inconnue ou plus récente y est refusée).
 */
function validate(value: unknown): boolean {
  const isV1 =
    typeof value === 'object' &&
    value !== null &&
    (value as Record<string, unknown>)['schemaVersion'] === 1;
  return isV1 ? validateV1(value) : validateV2(value);
}

function errorsOf(value: unknown): string {
  const isV1 =
    typeof value === 'object' &&
    value !== null &&
    (value as Record<string, unknown>)['schemaVersion'] === 1;
  const validator = isV1 ? validateV1 : validateV2;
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
    expect(schema.properties.trials.const).toBe(TRIAL_COUNT);
    expect(schema.required).toEqual(Object.keys(createEmptyForecast()));
    expect(schema.properties.deadline.minimum).toBe(DEADLINE_MIN);
    expect(schema.properties.deadline.maximum).toBe(DEADLINE_MAX);
    expect(createEmptyForecast().seed).toBe(DEFAULT_SEED);
  });

  it('accepte l’exemple intégré au build', () => {
    expect(validate(createExampleForecast()), errorsOf(createExampleForecast())).toBe(true);
    expect(parseForecast(createExampleForecast()).ok).toBe(true);
  });
});

describe('parseForecast, validateur du brouillon sans ajv', () => {
  const base = readExample('valide-moscow.json') as Record<string, unknown>;
  const v2 = readExample('valide-v2-export.json') as Record<string, unknown>;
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
    expect(parseForecast({ schemaVersion: 3 })).toEqual({
      ok: false,
      reason: "il vient d'une version plus récente de l'outil (version 3)",
      newerVersion: 3,
    });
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

  it('convertit valide-moscow.json (v1) en v2 : mêmes saisies et même graine (E05-REQ-10, INV-10)', () => {
    const parsed = parseForecast(base);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const { schemaVersion, exportedAt, trials, ...inputs } = parsed.forecast;
    expect(schemaVersion).toBe(2);
    expect(exportedAt).toBeNull();
    expect(trials).toBe(TRIAL_COUNT);
    const v1Inputs = { ...base };
    delete v1Inputs['schemaVersion'];
    expect(inputs).toEqual(v1Inputs);
    expect(Object.keys(parsed.forecast)).toEqual(schema.required);
    expect(validateV2(parsed.forecast), JSON.stringify(validateV2.errors)).toBe(true);
  });

  it('rend la Prévision avec ses clés dans l’ordre du schéma, quel que soit l’ordre du fichier', () => {
    const shuffled = Object.fromEntries(Object.entries(v2).reverse());
    const parsed = parseForecast(shuffled);
    expect(parsed).toEqual({ ok: true, forecast: v2 });
    expect(parsed.ok && JSON.stringify(parsed.forecast)).toBe(JSON.stringify(v2));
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

  it('convertit un texte v1 en v2 (INV-10)', () => {
    const text = readFileSync(join(EXAMPLES_DIR, 'valide-moscow.json'), 'utf8');
    const parsed = parseForecastText(text);
    expect(parsed.ok && parsed.forecast.schemaVersion).toBe(SCHEMA_VERSION);
  });
});
