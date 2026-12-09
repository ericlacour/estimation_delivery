import {
  DEADLINE_MAX,
  DEADLINE_MIN,
  DEFAULT_DEADLINE,
  DEFAULT_SEED,
  NOTE_MAX,
  NOTE_MIN,
} from './model-parameters';
import { DeliveryTargetKind, Forecast, PrioritizationTechnique, TECHNIQUES } from './forecast';
import { TARGET_KINDS } from './targets';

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

/** Prévision lue, ou raison du refus. */
export type ParsedForecast =
  | { readonly ok: true; readonly forecast: Forecast }
  | { readonly ok: false; readonly reason: string };

const TECHNIQUE_VALUES: readonly string[] = TECHNIQUES;
const FORECAST_KEYS = [
  'schemaVersion',
  'seed',
  'technique',
  'userStories',
  'target',
  'velocityHistory',
  'deadline',
];
const STORY_KEYS = ['title', 'points', 'priority'];

/**
 * Valide une Prévision contre `contract/forecast.schema.json`, champ par champ. Écrit à la main :
 * ajv génère du code à l'exécution, ce que la CSP refuse. La spec du contrat vérifie que les deux
 * rendent le même verdict sur chaque exemple. Rien n'est corrigé : tout écart est refusé (INV-11).
 */
export function parseForecast(value: unknown): ParsedForecast {
  const refuse = (reason: string): ParsedForecast => ({ ok: false, reason });
  if (!isRecord(value)) {
    return refuse("ce n'est pas un objet JSON");
  }
  const extra = Object.keys(value).find((key) => !FORECAST_KEYS.includes(key));
  if (extra !== undefined) {
    return refuse(`champ « ${extra} » inconnu`);
  }
  const missing = FORECAST_KEYS.find((key) => !(key in value));
  if (missing !== undefined) {
    return refuse(`champ « ${missing} » manquant`);
  }
  if (value['schemaVersion'] !== SCHEMA_VERSION) {
    return refuse(`version ${JSON.stringify(value['schemaVersion'])} inconnue`);
  }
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
  if (typeof value['velocityHistory'] !== 'string') {
    return refuse("l'historique de vélocité doit être du texte");
  }
  if (!isIntegerBetween(value['deadline'], DEADLINE_MIN, DEADLINE_MAX)) {
    return refuse(`l'échéance doit être un entier de ${DEADLINE_MIN} à ${DEADLINE_MAX} sprints`);
  }
  return { ok: true, forecast: value as unknown as Forecast };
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
