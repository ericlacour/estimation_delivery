import {
  DEADLINE_MAX,
  DEADLINE_MIN,
  DEFAULT_DEADLINE,
  DEFAULT_SEED,
  FEEDBACK_MAX,
  FEEDBACK_STEP,
  NOTE_MAX,
  NOTE_MIN,
  RUN_END_MAX,
  RUN_START_MAX,
  RUN_STEP,
  TRIAL_COUNT,
} from './model-parameters';
import {
  DeliveryTarget,
  DeliveryTargetKind,
  Forecast,
  PrioritizationTechnique,
  RawUserStory,
  TECHNIQUES,
} from './forecast';
import { TARGET_KINDS } from './targets';

/** Version courante du format Prévision (`contract/forecast.schema.json`). */
export const SCHEMA_VERSION = 3;

/** Prévision vide, telle qu'au premier lancement. Clés dans l'ordre du schéma. */
export function createEmptyForecast(): Forecast {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: null,
    trials: TRIAL_COUNT,
    seed: DEFAULT_SEED,
    technique: 'moscow',
    userStories: [],
    target: { kind: 'must' },
    velocityHistory: '',
    deadline: DEFAULT_DEADLINE,
    runStartPercent: 0,
    runEndPercent: 0,
    feedbackPerReview: 0,
  };
}

/**
 * Prévision lue, ou raison du refus. Un refus pour version plus récente porte aussi cette version
 * (`newerVersion`) : le brouillon est alors gardé au lieu d'être écarté (E05-REQ-12).
 */
export type ParsedForecast =
  | { readonly ok: true; readonly forecast: Forecast }
  | { readonly ok: false; readonly reason: string; readonly newerVersion?: number };

const TECHNIQUE_VALUES: readonly string[] = TECHNIQUES;
/** Clés du format v1 (`contract/forecast.schema.v1.json`), dans l'ordre du schéma. */
const FORECAST_V1_KEYS = [
  'schemaVersion',
  'seed',
  'technique',
  'userStories',
  'target',
  'velocityHistory',
  'deadline',
];
/** Clés du format v2 (`contract/forecast.schema.v2.json`), dans l'ordre du schéma. */
const FORECAST_V2_KEYS = [
  'schemaVersion',
  'exportedAt',
  'trials',
  'seed',
  'technique',
  'userStories',
  'target',
  'velocityHistory',
  'deadline',
];
/** Clés du format v3 (`contract/forecast.schema.json`), dans l'ordre du schéma. */
const FORECAST_V3_KEYS = [
  ...FORECAST_V2_KEYS,
  'runStartPercent',
  'runEndPercent',
  'feedbackPerReview',
];
const STORY_KEYS = ['title', 'points', 'priority'];
const EXPORT_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Espace insécable avant « % », comme à l'écran. */
const NBSP = '\u00a0';

/** Run et feedback, ajoutés par la v3. */
type ForecastHazards = Pick<Forecast, 'runStartPercent' | 'runEndPercent' | 'feedbackPerReview'>;

/** Saisies communes aux versions 1 à 3 : tout sauf la version, les hypothèses de la v2 et la v3. */
type ForecastInputs = Omit<
  Forecast,
  'schemaVersion' | 'exportedAt' | 'trials' | keyof ForecastHazards
>;

/** Run et feedback d'une Prévision convertie depuis la v1 ou la v2 : à zéro, mêmes chiffres. */
const NO_HAZARDS: ForecastHazards = { runStartPercent: 0, runEndPercent: 0, feedbackPerReview: 0 };

/**
 * Valide une Prévision contre `contract/forecast.schema.json`, champ par champ. Écrit à la main :
 * ajv génère du code à l'exécution, ce que la CSP refuse. La spec du contrat vérifie que les deux
 * rendent le même verdict sur chaque exemple. Rien n'est corrigé : tout écart est refusé (INV-11).
 *
 * La version est lue avant tout autre champ (INV-9) : un fichier d'une version plus récente est
 * refusé pour sa version, pas pour un champ qu'il a ajouté. Un fichier v1 ou v2, validé contre son
 * schéma figé, est converti en v3, run et feedback à zéro (INV-10). La Prévision rendue a ses clés
 * dans l'ordre du schéma.
 */
export function parseForecast(value: unknown): ParsedForecast {
  if (!isRecord(value)) {
    return refuse("ce n'est pas un objet JSON");
  }
  if (!('schemaVersion' in value)) {
    return refuse('champ « schemaVersion » manquant');
  }
  const version = value['schemaVersion'];
  if (Number.isInteger(version) && (version as number) > SCHEMA_VERSION) {
    return {
      ...refuse(`il vient d'une version plus récente de l'outil (version ${version})`),
      newerVersion: version as number,
    };
  }
  if (version === 1) {
    const inputs = checkKeys(value, FORECAST_V1_KEYS) ?? parseInputs(value);
    return inputs.ok ? { ok: true, forecast: upgradeV1(inputs.inputs) } : inputs;
  }
  if (version !== 2 && version !== SCHEMA_VERSION) {
    return refuse(`version ${JSON.stringify(version)} inconnue`);
  }
  const keysRefusal = checkKeys(value, version === 2 ? FORECAST_V2_KEYS : FORECAST_V3_KEYS);
  if (keysRefusal !== null) {
    return keysRefusal;
  }
  if (value['trials'] !== TRIAL_COUNT) {
    return refuse('le nombre de tirages doit être 10 000');
  }
  const exportedAt = value['exportedAt'];
  if (exportedAt !== null && (typeof exportedAt !== 'string' || !EXPORT_DATE.test(exportedAt))) {
    return refuse("la date de l'export doit être une date AAAA-MM-JJ ou null");
  }
  const inputs = parseInputs(value);
  if (!inputs.ok) {
    return inputs;
  }
  const hazards = version === 2 ? { ok: true as const, hazards: NO_HAZARDS } : parseHazards(value);
  if (!hazards.ok) {
    return hazards;
  }
  return {
    ok: true,
    forecast: {
      schemaVersion: SCHEMA_VERSION,
      exportedAt,
      trials: TRIAL_COUNT,
      ...inputs.inputs,
      ...hazards.hazards,
    },
  };
}

/**
 * Lit une Prévision écrite en texte JSON : seule lecture du fichier importé et du brouillon local
 * (E05-REQ-11), pour qu'ils aient le même verdict, la même raison et la même conversion.
 */
export function parseForecastText(text: string): ParsedForecast {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return refuse("ce n'est pas du JSON");
  }
  return parseForecast(value);
}

/**
 * Conversion v1 → v3 (INV-10) : mêmes saisies et même graine, donc mêmes résultats ; 10 000
 * tirages, comme en v1 ; pas de date d'export ; run et feedback à zéro, comme avant la v3.
 */
function upgradeV1(inputs: ForecastInputs): Forecast {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: null,
    trials: TRIAL_COUNT,
    ...inputs,
    ...NO_HAZARDS,
  };
}

/**
 * Contrôle le run et le feedback de la v3 : un réglage hors des curseurs refuse tout le fichier,
 * avec sa raison (E03-REQ-22, INV-9). Rien n'est ramené au cran le plus proche (INV-11).
 */
function parseHazards(
  value: Record<string, unknown>,
):
  | { readonly ok: true; readonly hazards: ForecastHazards }
  | { readonly ok: false; readonly reason: string } {
  const runStartPercent = value['runStartPercent'];
  if (!isStepBetween(runStartPercent, RUN_START_MAX, RUN_STEP)) {
    return refuse(
      `le run au départ doit valoir de 0 à ${RUN_START_MAX}${NBSP}%, par pas de ${RUN_STEP}${NBSP}%`,
    );
  }
  const runEndPercent = value['runEndPercent'];
  if (!isStepBetween(runEndPercent, RUN_END_MAX, RUN_STEP)) {
    return refuse(
      `le run en fin de projet doit valoir de 0 à ${RUN_END_MAX}${NBSP}%, par pas de ${RUN_STEP}${NBSP}%`,
    );
  }
  const feedbackPerReview = value['feedbackPerReview'];
  if (!isStepBetween(feedbackPerReview, FEEDBACK_MAX, FEEDBACK_STEP)) {
    return refuse(
      `les US de feedback par sprint review doivent valoir de 0 à ${FEEDBACK_MAX}, par pas de ${String(FEEDBACK_STEP).replace('.', ',')}`,
    );
  }
  return {
    ok: true,
    hazards: {
      runStartPercent: runStartPercent as number,
      runEndPercent: runEndPercent as number,
      feedbackPerReview: feedbackPerReview as number,
    },
  };
}

/** Nombre de 0 à `max`, multiple de `step` (pas exacts en double : 5 et 0,5). */
function isStepBetween(value: unknown, max: number, step: number): boolean {
  return typeof value === 'number' && value >= 0 && value <= max && Number.isInteger(value / step);
}

function refuse(reason: string): { readonly ok: false; readonly reason: string } {
  return { ok: false, reason };
}

/** Refuse un champ en trop ou manquant pour les clés de la version (`keys`), sinon `null`. */
function checkKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
): { readonly ok: false; readonly reason: string } | null {
  const extra = Object.keys(value).find((key) => !keys.includes(key));
  if (extra !== undefined) {
    return refuse(`champ « ${extra} » inconnu`);
  }
  const missing = keys.find((key) => !(key in value));
  return missing === undefined ? null : refuse(`champ « ${missing} » manquant`);
}

/**
 * Contrôle les saisies communes aux versions 1 à 3, clés déjà vérifiées. Rend les saisies
 * recopiées dans l'ordre du schéma.
 */
function parseInputs(
  value: Record<string, unknown>,
):
  | { readonly ok: true; readonly inputs: ForecastInputs }
  | { readonly ok: false; readonly reason: string } {
  const seed = value['seed'];
  if (!isIntegerBetween(seed, 0, 0xffffffff)) {
    return refuse('la graine doit être un entier de 0 à 4 294 967 295');
  }
  const technique = value['technique'];
  if (typeof technique !== 'string' || !TECHNIQUE_VALUES.includes(technique)) {
    return refuse('technique de priorisation inconnue');
  }
  const stories = value['userStories'];
  if (!Array.isArray(stories)) {
    return refuse('les US doivent être une liste');
  }
  for (const [index, story] of stories.entries()) {
    const valid =
      isRecord(story) &&
      Object.keys(story).length === STORY_KEYS.length &&
      STORY_KEYS.every((key) => typeof story[key] === 'string');
    if (!valid) {
      return refuse(`US ${index + 1} : titre, points et priorité doivent être du texte`);
    }
  }
  const target = value['target'];
  const targetReason = checkTarget(target, technique as PrioritizationTechnique);
  if (targetReason !== null) {
    return refuse(targetReason);
  }
  const velocityHistory = value['velocityHistory'];
  if (typeof velocityHistory !== 'string') {
    return refuse("l'historique de vélocité doit être du texte");
  }
  const deadline = value['deadline'];
  if (!isIntegerBetween(deadline, DEADLINE_MIN, DEADLINE_MAX)) {
    return refuse(`l'échéance doit être un entier de ${DEADLINE_MIN} à ${DEADLINE_MAX} sprints`);
  }
  const { kind, noteMax } = target as unknown as DeliveryTarget;
  return {
    ok: true,
    inputs: {
      seed: seed as number,
      technique: technique as PrioritizationTechnique,
      userStories: (stories as RawUserStory[]).map(({ title, points, priority }) => ({
        title,
        points,
        priority,
      })),
      target: kind === 'notesUpTo' ? { kind, noteMax } : { kind },
      velocityHistory,
      deadline: deadline as number,
    },
  };
}

function checkTarget(target: unknown, technique: PrioritizationTechnique): string | null {
  if (!isRecord(target) || Object.keys(target).some((key) => key !== 'kind' && key !== 'noteMax')) {
    return 'cible illisible';
  }
  const kind = target['kind'];
  if (typeof kind !== 'string' || !TARGET_KINDS[technique].includes(kind as DeliveryTargetKind)) {
    return `cible « ${String(kind)} » hors de la technique`;
  }
  if (kind === 'notesUpTo') {
    return isIntegerBetween(target['noteMax'], NOTE_MIN, NOTE_MAX)
      ? null
      : `la note maximale de la cible doit être un entier de ${NOTE_MIN} à ${NOTE_MAX}`;
  }
  return 'noteMax' in target ? 'note maximale inattendue pour cette cible' : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntegerBetween(value: unknown, min: number, max: number): boolean {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

/** Les deux Prévisions ont-elles les mêmes saisies ? */
export function isSameForecast(a: Forecast, b: Forecast): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Exemple intégré au build (E01-REQ-27) : le backlog de l'ébauche en MoSCoW, la cible
 * Must + Should, dix sprints d'historique et une échéance de cinq sprints.
 */
export function createExampleForecast(): Forecast {
  const stories: [string, number, string][] = [
    ['Connexion SSO', 8, 'M'],
    ['Calcul P50 / P85', 13, 'M'],
    ['Saisie de la vélocité', 5, 'M'],
    ['Tableau de bord équipe', 13, 'M'],
    ['Connecteur Jira', 21, 'M'],
    ['Import CSV des tickets', 8, 'M'],
    ['Gestion des droits', 13, 'M'],
    ['Historique des prévisions', 13, 'S'],
    ['Comparaison de scénarios', 13, 'S'],
    ['Export PDF du rapport', 8, 'S'],
    ['Filtre par épopée', 5, 'S'],
    ['Notifications Teams', 8, 'S'],
    ['Statistiques avancées', 13, 'C'],
    ['Traduction anglaise', 8, 'C'],
    ['Mode sombre', 3, 'C'],
    ['Thèmes de couleur', 5, 'C'],
    ['Archivage automatique', 5, 'W'],
    ['Application mobile', 21, 'W'],
  ];
  return {
    ...createEmptyForecast(),
    userStories: stories.map(([title, points, priority]) => ({
      title,
      points: String(points),
      priority,
    })),
    target: { kind: 'mustShould' },
    velocityHistory: '28 ; 35 ; 22 ; 31 ; 40 ; 26 ; 33 ; 12 ; 30 ; 29',
    deadline: 5,
  };
}
