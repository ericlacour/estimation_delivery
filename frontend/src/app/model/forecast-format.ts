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
  TEAM_CHANGE_SPRINT_MAX,
  TEAM_CHANGE_SPRINT_MIN,
  TEAM_DEVELOPERS_BEFORE_MIN,
  TEAM_DEVELOPERS_MAX,
  TEAM_TESTERS_MAX,
  TRIAL_COUNT,
} from './model-parameters';
import {
  BOTTLENECKS,
  Bottleneck,
  DeliveryTarget,
  Forecast,
  RawUserStory,
  TeamComposition,
  readMoscowPriority,
} from './forecast';
import { TARGET_KINDS } from './targets';

/** Version courante du format Prévision (`contract/forecast.schema.json`). */
export const SCHEMA_VERSION = 5;

/**
 * Équipe par défaut (E04-REQ-06), seule définition : 4 développeurs et 1 testeur, avant et après,
 * goulot équilibré, sprint 1. Équipe inchangée : Monte Carlo ne tire rien de plus (E04-REQ-05).
 * C'est aussi l'équipe d'une Prévision convertie depuis les versions 1 à 4 (E04-REQ-23).
 */
export const DEFAULT_TEAM: TeamComposition = {
  developersBefore: 4,
  testersBefore: 1,
  developersAfter: 4,
  testersAfter: 1,
  bottleneck: 'balanced',
  changeSprint: 1,
};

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
    ...NO_HAZARDS,
    team: DEFAULT_TEAM,
  };
}

/**
 * Prévision lue, ou raison du refus. Une Prévision convertie depuis la technique MVP porte le
 * message à afficher (`conversion`, E08-REQ-11). Un refus pour version plus récente porte aussi
 * cette version (`newerVersion`) : le brouillon est alors gardé au lieu d'être écarté (E05-REQ-12).
 */
export type ParsedForecast =
  | { readonly ok: true; readonly forecast: Forecast; readonly conversion?: string }
  | { readonly ok: false; readonly reason: string; readonly newerVersion?: number };

/** Cibles par technique, selon la version du fichier. */
type TargetKindsByTechnique = Readonly<Record<string, readonly string[]>>;

/**
 * Techniques et cibles des versions 1 à 3 (`forecast.schema.v1.json` à `v3`) : MoSCoW, MVP et Note.
 * La technique MVP n'existe plus en v4 : elle est convertie en MoSCoW à la lecture (E08-REQ-09).
 */
const LEGACY_TARGET_KINDS: TargetKindsByTechnique = {
  moscow: ['must', 'mustShould', 'mustShouldCould', 'all'],
  mvp: ['mvp', 'all'],
  note: ['notesUpTo', 'all'],
};

/** Saisies MVP lues comme « Oui » et comme « Non » (vide compris), celles de l'ébauche. */
const MVP_YES = /^(oui|o|yes|y|x|1|mvp|vrai|true)$/i;
const MVP_NO = /^(non|n|no|0|faux|false|-|)$/i;

/** Message de la conversion MVP → MoSCoW (E08-REQ-11), selon la cible du fichier. */
const MVP_CONVERSION =
  "Cette prévision était en MVP : elle s'ouvre en MoSCoW, « Oui » devenu Must et « Non » devenu Won't";
const MVP_CONVERSION_TARGETS: Readonly<Record<string, string>> = {
  mvp: ', et la cible « Le MVP » devenue « Les Must ».',
  all: ', avec la même cible « Tout le backlog ».',
};
const SAME_FIGURES = ' Les chiffres ne changent pas.';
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
/**
 * Clés des formats v3 (`contract/forecast.schema.v3.json`) et v4 (`contract/forecast.schema.v4.json`),
 * dans l'ordre du schéma : la v4 n'ajoute aucun champ, elle change les techniques et les cibles.
 */
const FORECAST_V3_KEYS = [
  ...FORECAST_V2_KEYS,
  'runStartPercent',
  'runEndPercent',
  'feedbackPerReview',
];
/** Clés du format v5 (`contract/forecast.schema.json`), dans l'ordre du schéma : l'équipe en plus. */
const FORECAST_V5_KEYS = [...FORECAST_V3_KEYS, 'team'];
/** Clés de l'équipe, dans l'ordre du schéma. */
const TEAM_KEYS: readonly (keyof TeamComposition)[] = [
  'developersBefore',
  'testersBefore',
  'developersAfter',
  'testersAfter',
  'bottleneck',
  'changeSprint',
];
const STORY_KEYS = ['title', 'points', 'priority'];
const EXPORT_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Espace insécable avant « % », comme à l'écran. */
const NBSP = '\u00a0';

/** Run et feedback réglés par le PO, ajoutés par la v3 (E03). */
export type ForecastHazards = Pick<
  Forecast,
  'runStartPercent' | 'runEndPercent' | 'feedbackPerReview'
>;

/** Saisies communes aux versions 1 à 5 : tout sauf la version, les hypothèses de la v2, la v3 et la v5. */
type ForecastInputs = Omit<
  Forecast,
  'schemaVersion' | 'exportedAt' | 'trials' | keyof ForecastHazards | 'team'
>;

/** Saisies lues, avant la conversion de la technique MVP (versions 1 à 3). */
type ReadInputs = Omit<ForecastInputs, 'technique' | 'target'> & {
  readonly technique: string;
  readonly target: { readonly kind: string; readonly noteMax?: number };
};

/** Saisies au format courant, avec le message de conversion s'il y en a eu une. */
interface ConvertedInputs {
  readonly inputs: ForecastInputs;
  readonly conversion?: string;
}

/** Run et feedback d'une Prévision convertie depuis la v1 ou la v2 : à zéro, mêmes chiffres. */
export const NO_HAZARDS: ForecastHazards = {
  runStartPercent: 0,
  runEndPercent: 0,
  feedbackPerReview: 0,
};

/**
 * Valide une Prévision contre `contract/forecast.schema.json`, champ par champ. Écrit à la main :
 * ajv génère du code à l'exécution, ce que la CSP refuse. La spec du contrat vérifie que les deux
 * rendent le même verdict sur chaque exemple. Rien n'est corrigé : tout écart est refusé (INV-11).
 *
 * La version est lue avant tout autre champ (INV-9) : un fichier d'une version plus récente est
 * refusé pour sa version, pas pour un champ qu'il a ajouté. Un fichier v1 à v4, validé contre son
 * schéma figé, est converti en v5 (INV-10) : run et feedback à zéro avant la v3, technique MVP
 * convertie en MoSCoW avec un message (E08-REQ-09 à 11), équipe par défaut avant la v5
 * (E04-REQ-23). La Prévision rendue a ses clés dans l'ordre du schéma.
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
    const inputs = checkKeys(value, FORECAST_V1_KEYS) ?? parseInputs(value, LEGACY_TARGET_KINDS);
    if (!inputs.ok) {
      return inputs;
    }
    const converted = convertLegacyTechnique(inputs.inputs);
    return withConversion(upgradeV1(converted.inputs), converted.conversion);
  }
  if (version !== 2 && version !== 3 && version !== 4 && version !== SCHEMA_VERSION) {
    return refuse(`version ${JSON.stringify(version)} inconnue`);
  }
  const keysRefusal = checkKeys(
    value,
    version === 2
      ? FORECAST_V2_KEYS
      : version === SCHEMA_VERSION
        ? FORECAST_V5_KEYS
        : FORECAST_V3_KEYS,
  );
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
  // Prio Jira et ses cibles depuis la v4 ; MoSCoW, MVP et Note avant.
  const inputs = parseInputs(value, version >= 4 ? TARGET_KINDS : LEGACY_TARGET_KINDS);
  if (!inputs.ok) {
    return inputs;
  }
  const hazards = version === 2 ? { ok: true as const, hazards: NO_HAZARDS } : parseHazards(value);
  if (!hazards.ok) {
    return hazards;
  }
  // Avant la v5, l'équipe par défaut : inchangée, mêmes chiffres (E04-REQ-23, INV-10).
  const team = version === SCHEMA_VERSION ? parseTeam(value['team']) : DEFAULT_TEAM_READ;
  if (!team.ok) {
    return team;
  }
  const converted = convertLegacyTechnique(inputs.inputs);
  return withConversion(
    {
      schemaVersion: SCHEMA_VERSION,
      exportedAt,
      trials: TRIAL_COUNT,
      ...converted.inputs,
      ...hazards.hazards,
      team: team.team,
    },
    converted.conversion,
  );
}

const DEFAULT_TEAM_READ = { ok: true as const, team: DEFAULT_TEAM };

/** Champ numérique de l'équipe : un effectif ou le sprint du changement. */
export type TeamCountField = Exclude<keyof TeamComposition, 'bottleneck'>;

/** Bornes et libellé de chaque champ numérique de l'équipe (E04-REQ-02, 04). */
const TEAM_COUNT_RULES: Readonly<
  Record<TeamCountField, { readonly min: number; readonly max: number; readonly label: string }>
> = {
  developersBefore: {
    min: TEAM_DEVELOPERS_BEFORE_MIN,
    max: TEAM_DEVELOPERS_MAX,
    label: "les développeurs pendant l'historique",
  },
  testersBefore: { min: 0, max: TEAM_TESTERS_MAX, label: "les testeurs pendant l'historique" },
  developersAfter: { min: 0, max: TEAM_DEVELOPERS_MAX, label: 'les développeurs à venir' },
  testersAfter: { min: 0, max: TEAM_TESTERS_MAX, label: 'les testeurs à venir' },
  changeSprint: {
    min: TEAM_CHANGE_SPRINT_MIN,
    max: TEAM_CHANGE_SPRINT_MAX,
    label: 'le sprint du changement',
  },
};

/**
 * Raison du refus d'une valeur d'un champ numérique de l'équipe, ou `null` si elle est valide :
 * un entier dans les bornes du champ. Seule règle, lue par l'import et par l'écran (E04-REQ-02, 24).
 */
export function teamFieldError(field: TeamCountField, value: unknown): string | null {
  const { min, max, label } = TEAM_COUNT_RULES[field];
  if (isIntegerBetween(value, min, max)) {
    return null;
  }
  const verb = field === 'changeSprint' ? 'doit être' : 'doivent être';
  return `${label} ${verb} un nombre entier de ${min} à ${max}`;
}

/** Le goulot est-il l'un des trois proposés ? */
export function isBottleneck(value: unknown): value is Bottleneck {
  return typeof value === 'string' && (BOTTLENECKS as readonly string[]).includes(value);
}

/**
 * Contrôle l'équipe de la v5 : une valeur hors bornes, un goulot inconnu ou un champ en trop refuse
 * tout le fichier, avec sa raison (E04-REQ-24, INV-9). Rend l'équipe, clés dans l'ordre du schéma.
 */
function parseTeam(
  value: unknown,
):
  | { readonly ok: true; readonly team: TeamComposition }
  | { readonly ok: false; readonly reason: string } {
  if (!isRecord(value)) {
    return refuse("l'équipe doit être un objet");
  }
  const extra = Object.keys(value).find((key) => !(TEAM_KEYS as readonly string[]).includes(key));
  if (extra !== undefined) {
    return refuse(`champ « team.${extra} » inconnu`);
  }
  const missing = TEAM_KEYS.find((key) => !(key in value));
  if (missing !== undefined) {
    return refuse(`champ « team.${missing} » manquant`);
  }
  for (const field of TEAM_KEYS) {
    if (field !== 'bottleneck') {
      const reason = teamFieldError(field, value[field]);
      if (reason !== null) {
        return refuse(reason);
      }
    }
  }
  const bottleneck = value['bottleneck'];
  if (!isBottleneck(bottleneck)) {
    return refuse(`goulot « ${String(bottleneck)} » inconnu`);
  }
  return {
    ok: true,
    team: {
      developersBefore: value['developersBefore'] as number,
      testersBefore: value['testersBefore'] as number,
      developersAfter: value['developersAfter'] as number,
      testersAfter: value['testersAfter'] as number,
      bottleneck,
      changeSprint: value['changeSprint'] as number,
    },
  };
}

/** Prévision lue, avec le message de conversion seulement s'il y en a un. */
function withConversion(forecast: Forecast, conversion: string | undefined): ParsedForecast {
  return conversion === undefined ? { ok: true, forecast } : { ok: true, forecast, conversion };
}

/**
 * Conversion de la technique MVP (versions 1 à 3) en MoSCoW (E08-REQ-09, 10) : une priorité lue
 * « Oui » devient `M`, une priorité lue « Non » (vide compris) devient `W`, sauf dans une US
 * entièrement vide, gardée vide et toujours ignorée. Une priorité non reconnue est gardée telle
 * quelle (INV-11). La cible « Le MVP » devient « Les Must ». Les mêmes US sont dans la cible, avec
 * la même graine : mêmes chiffres (INV-7, INV-10). Les autres techniques passent telles quelles :
 * Note s'ouvre en Prio Points avec les mêmes notes (E08-REQ-12).
 */
function convertLegacyTechnique(inputs: ReadInputs): ConvertedInputs {
  if (inputs.technique !== 'mvp') {
    return { inputs: inputs as ForecastInputs };
  }
  const targetKind = inputs.target.kind;
  // US dont la priorité MVP non reconnue, gardée telle quelle, devient valide lue en MoSCoW
  // (« M » d'un ancien collage MoSCoW) : elles entrent dans la prévision, les chiffres changent.
  const revived = inputs.userStories
    .map((story, index) => ({ priority: story.priority.trim(), number: index + 1 }))
    .filter(({ priority }) => !isMvpReadable(priority) && readMoscowPriority(priority) !== null)
    .map(({ number }) => number);
  return {
    inputs: {
      ...inputs,
      technique: 'moscow',
      userStories: inputs.userStories.map((story) => ({
        ...story,
        priority: convertMvpPriority(story),
      })),
      target: { kind: targetKind === 'mvp' ? 'must' : 'all' },
    },
    conversion:
      MVP_CONVERSION +
      MVP_CONVERSION_TARGETS[targetKind] +
      (revived.length === 0 ? SAME_FIGURES : revivedSentence(revived)),
  };
}

/** La priorité MVP, sans espaces autour, est-elle lue « Oui » ou « Non » (vide compris) ? */
function isMvpReadable(priority: string): boolean {
  return MVP_YES.test(priority) || MVP_NO.test(priority);
}

/** « Les US 2 et 5 gardent leur priorité telle quelle ; … » : les chiffres peuvent changer. */
function revivedSentence(numbers: readonly number[]): string {
  if (numbers.length === 1) {
    return ` L'US ${numbers[0]} garde sa priorité telle quelle ; lue en MoSCoW, elle la fait entrer dans la prévision : les chiffres peuvent changer.`;
  }
  const list = `${numbers.slice(0, -1).join(', ')} et ${numbers.at(-1)}`;
  return ` Les US ${list} gardent leur priorité telle quelle ; lue en MoSCoW, elle les fait entrer dans la prévision : les chiffres peuvent changer.`;
}

function convertMvpPriority(story: RawUserStory): string {
  const priority = story.priority.trim();
  if (story.title.trim() === '' && story.points.trim() === '' && priority === '') {
    return story.priority;
  }
  if (MVP_YES.test(priority)) {
    return 'M';
  }
  return MVP_NO.test(priority) ? 'W' : story.priority;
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
 * Conversion v1 → v5 (INV-10) : mêmes saisies et même graine, donc mêmes résultats ; 10 000
 * tirages, comme en v1 ; pas de date d'export ; run et feedback à zéro, comme avant la v3 ;
 * équipe par défaut, inchangée, comme avant la v5.
 */
function upgradeV1(inputs: ForecastInputs): Forecast {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: null,
    trials: TRIAL_COUNT,
    ...inputs,
    ...NO_HAZARDS,
    team: DEFAULT_TEAM,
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
 * Contrôle les saisies communes aux versions 1 à 5, clés déjà vérifiées, avec les techniques et les
 * cibles de la version (`targetKinds`). Rend les saisies recopiées dans l'ordre du schéma.
 */
function parseInputs(
  value: Record<string, unknown>,
  targetKinds: TargetKindsByTechnique,
):
  | { readonly ok: true; readonly inputs: ReadInputs }
  | { readonly ok: false; readonly reason: string } {
  const seed = value['seed'];
  if (!isIntegerBetween(seed, 0, 0xffffffff)) {
    return refuse('la graine doit être un entier de 0 à 4 294 967 295');
  }
  const technique = value['technique'];
  if (typeof technique !== 'string' || !Object.hasOwn(targetKinds, technique)) {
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
  const targetReason = checkTarget(target, targetKinds[technique]);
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
      technique,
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

function checkTarget(target: unknown, kinds: readonly string[]): string | null {
  if (!isRecord(target) || Object.keys(target).some((key) => key !== 'kind' && key !== 'noteMax')) {
    return 'cible illisible';
  }
  const kind = target['kind'];
  if (typeof kind !== 'string' || !kinds.includes(kind)) {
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
