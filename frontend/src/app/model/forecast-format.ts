import { DEFAULT_DEADLINE, DEFAULT_SEED } from './model-parameters';
import { Forecast } from './forecast';

/** Version courante du format Prévision (`contract/forecast.schema.json`). */
export const SCHEMA_VERSION = 1;

/** Prévision vide, telle qu'au premier lancement. */
export function createEmptyForecast(): Forecast {
  return {
    schemaVersion: SCHEMA_VERSION,
    seed: DEFAULT_SEED,
    technique: 'moscow',
    userStories: [],
    target: { kind: 'must' },
    velocityHistory: '',
    deadline: DEFAULT_DEADLINE,
  };
}
