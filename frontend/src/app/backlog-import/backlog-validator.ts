import {
  InputError,
  JIRA_PRIORITY_NAMES,
  JiraPriority,
  NOTE_MAX,
  NOTE_MIN,
  PrioritizationTechnique,
  Priority,
  RawUserStory,
  UserStory,
  readMoscowPriority,
} from '../model';

/** Backlog validé : US retenues pour le calcul et erreurs, chacune avec son numéro d'US. */
export interface ValidatedBacklog {
  readonly userStories: readonly UserStory[];
  readonly errors: readonly InputError[];
  /** Numéros des US ignorées parce qu'invalides. */
  readonly invalidNumbers: ReadonlySet<number>;
}

const POSITIVE_DECIMAL = /^\d+(?:[.,]\d+)?$/;
/** Nombre précédé d'un tiret ou du signe moins « − » : des points négatifs (E08-REQ-16). */
const NEGATIVE_DECIMAL = /^[-−]\s?\d+(?:[.,]\d+)?$/;
const INTEGER = /^\d+$/;

/** Priorités Jira sans majuscules ni accents, de la plus haute à la plus basse. */
const JIRA_KEYS = JIRA_PRIORITY_NAMES.map(normalizeJira);

/**
 * Validateur commun à toutes les sources de backlog (AD-9) : lit chaque US brute selon la
 * technique et rend les US valides et les erreurs. Une US invalide n'est jamais corrigée en
 * silence (INV-11) ; une US entièrement vide est ignorée sans message.
 */
export function validateBacklog(
  rawStories: readonly RawUserStory[],
  technique: PrioritizationTechnique,
): ValidatedBacklog {
  const userStories: UserStory[] = [];
  const errors: InputError[] = [];
  const invalidNumbers = new Set<number>();

  rawStories.forEach((raw, index) => {
    const number = index + 1;
    const title = raw.title.trim();
    const pointsText = raw.points.trim();
    const priorityText = raw.priority.trim();
    if (title === '' && pointsText === '' && priorityText === '') {
      return;
    }
    const storyErrors: InputError[] = [];
    if (title === '') {
      storyErrors.push({ line: number, field: 'title', reason: 'le titre est vide' });
    }
    const points = parsePoints(pointsText);
    if (typeof points === 'string') {
      storyErrors.push({ line: number, field: 'points', reason: points });
    }
    // Points réels saisis dans « Suivi » : lus comme les points ; `null`, l'US vaut ses points.
    const actual = raw.actualPoints === null ? points : parsePoints(raw.actualPoints.trim());
    if (raw.actualPoints !== null && typeof actual === 'string') {
      storyErrors.push({ line: number, field: 'actualPoints', reason: `points réels : ${actual}` });
    }
    const priority = parsePriority(priorityText, technique);
    if (priority === null) {
      storyErrors.push({
        line: number,
        field: 'priority',
        reason: `priorité « ${priorityText} » non reconnue`,
      });
    }
    if (
      storyErrors.length > 0 ||
      typeof points === 'string' ||
      typeof actual === 'string' ||
      priority === null
    ) {
      errors.push(...storyErrors);
      invalidNumbers.add(number);
      return;
    }
    // La marque « réalisée » suit l'US validée (E07-REQ-04) ; elle ne change pas sa validité.
    userStories.push({
      number,
      title,
      points: actual,
      estimatedPoints: points,
      priority,
      done: raw.done,
      feedback: raw.feedback,
    });
  });

  return { userStories, errors, invalidNumbers };
}

/** Rend les points, ou la raison du refus. */
function parsePoints(text: string): number | string {
  if (text === '') {
    return 'les points sont vides';
  }
  if (POSITIVE_DECIMAL.test(text)) {
    // Une US à 0 point est valide : elle ne coûte rien mais compte comme une US (E08-REQ-15).
    return Number(text.replace(',', '.'));
  }
  if (NEGATIVE_DECIMAL.test(text)) {
    // « -0 » vaut 0 : il est accepté comme 0.
    const magnitude = Number(text.replace(/^[-−]\s?/, '').replace(',', '.'));
    return magnitude === 0 ? 0 : `« ${text} » : les points ne peuvent pas être négatifs`;
  }
  return `« ${text} » n'est pas un nombre de points`;
}

/** Lit la priorité selon la technique ; `null` si elle n'est pas reconnue. */
export function parsePriority(text: string, technique: PrioritizationTechnique): Priority | null {
  switch (technique) {
    case 'moscow': {
      const value = readMoscowPriority(text);
      return value === null ? null : { technique, value };
    }
    case 'jira': {
      // E08-REQ-03 : ni majuscules ni accents ; une autre priorité n'est pas reconnue (E08-REQ-04).
      const rank = JIRA_KEYS.indexOf(normalizeJira(text)) + 1;
      return rank > 0 ? { technique, value: rank as JiraPriority } : null;
    }
    case 'note': {
      const value = Number(text);
      return INTEGER.test(text) && value >= NOTE_MIN && value <= NOTE_MAX
        ? { technique, value }
        : null;
    }
  }
}

/** Priorité Jira sans majuscules ni accents (décomposition NFD, signes diacritiques retirés). */
function normalizeJira(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
