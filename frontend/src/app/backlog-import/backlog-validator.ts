import {
  InputError,
  MoscowPriority,
  NOTE_MAX,
  NOTE_MIN,
  PrioritizationTechnique,
  Priority,
  RawUserStory,
  UserStory,
} from '../model';

/** Backlog validé : US retenues pour le calcul et erreurs, chacune avec son numéro d'US. */
export interface ValidatedBacklog {
  readonly userStories: readonly UserStory[];
  readonly errors: readonly InputError[];
  /** Numéros des US ignorées parce qu'invalides. */
  readonly invalidNumbers: ReadonlySet<number>;
}

const POSITIVE_DECIMAL = /^\d+(?:[.,]\d+)?$/;
const MVP_YES = /^(oui|o|yes|y|x|1|mvp|vrai|true)$/i;
const MVP_NO = /^(non|n|no|0|faux|false|-|)$/i;
const INTEGER = /^\d+$/;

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
    const priority = parsePriority(priorityText, technique);
    if (priority === null) {
      storyErrors.push({
        line: number,
        field: 'priority',
        reason: `priorité « ${priorityText} » non reconnue`,
      });
    }
    if (storyErrors.length > 0 || typeof points === 'string' || priority === null) {
      errors.push(...storyErrors);
      invalidNumbers.add(number);
      return;
    }
    userStories.push({ number, title, points, priority });
  });

  return { userStories, errors, invalidNumbers };
}

/** Rend les points, ou la raison du refus. */
function parsePoints(text: string): number | string {
  if (text === '') {
    return 'les points sont vides';
  }
  if (!POSITIVE_DECIMAL.test(text)) {
    return `« ${text} » n'est pas un nombre de points`;
  }
  const value = Number(text.replace(',', '.'));
  if (value <= 0) {
    return `« ${text} » : les points doivent être supérieurs à zéro`;
  }
  return value;
}

/** Lit la priorité selon la technique ; `null` si elle n'est pas reconnue. */
export function parsePriority(text: string, technique: PrioritizationTechnique): Priority | null {
  switch (technique) {
    case 'moscow': {
      const initial = text.charAt(0).toUpperCase();
      return initial !== '' && 'MSCW'.includes(initial)
        ? { technique, value: initial as MoscowPriority }
        : null;
    }
    case 'mvp':
      if (MVP_YES.test(text)) {
        return { technique, value: true };
      }
      return MVP_NO.test(text) ? { technique, value: false } : null;
    case 'note': {
      const value = Number(text);
      return INTEGER.test(text) && value >= NOTE_MIN && value <= NOTE_MAX
        ? { technique, value }
        : null;
    }
  }
}
