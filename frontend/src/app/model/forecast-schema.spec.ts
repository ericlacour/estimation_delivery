import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { createEmptyForecast, SCHEMA_VERSION } from './forecast-format';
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
});
