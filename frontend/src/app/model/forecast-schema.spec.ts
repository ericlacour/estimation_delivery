import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  createEmptyForecast,
  createExampleForecast,
  parseForecast,
  SCHEMA_VERSION,
} from './forecast-format';
import { DEFAULT_SEED, DEADLINE_MAX, DEADLINE_MIN } from './model-parameters';

// Les tests partent du dossier `frontend/`.
const CONTRACT_DIR = resolve(process.cwd(), '..', 'contract');
const EXAMPLES_DIR = join(CONTRACT_DIR, 'examples');

const schema = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.json'), 'utf8'));
const validate = new Ajv2020({ allErrors: true }).compile(schema);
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
      expect(validate(readExample(name)), JSON.stringify(validate.errors)).toBe(true);
    });
  }

  for (const name of examples.filter((file) => file.startsWith('invalide-'))) {
    it(`refuse ${name}`, () => {
      expect(validate(readExample(name))).toBe(false);
    });
  }

  it('accepte la Prévision vide du modèle', () => {
    expect(validate(createEmptyForecast()), JSON.stringify(validate.errors)).toBe(true);
  });

  it('suit la version, la graine et les bornes du modèle', () => {
    expect(schema.properties.schemaVersion.const).toBe(SCHEMA_VERSION);
    expect(schema.properties.deadline.minimum).toBe(DEADLINE_MIN);
    expect(schema.properties.deadline.maximum).toBe(DEADLINE_MAX);
    expect(createEmptyForecast().seed).toBe(DEFAULT_SEED);
  });

  it('accepte l’exemple intégré au build', () => {
    expect(validate(createExampleForecast()), JSON.stringify(validate.errors)).toBe(true);
    expect(parseForecast(createExampleForecast()).ok).toBe(true);
  });
});

describe('parseForecast, validateur du brouillon sans ajv', () => {
  const base = readExample('valide-moscow.json') as Record<string, unknown>;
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
    expect(parseForecast({ ...base, schemaVersion: 9 })).toEqual({
      ok: false,
      reason: 'version 9 inconnue',
    });
  });
});
