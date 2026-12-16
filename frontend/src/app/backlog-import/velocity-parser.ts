import { InputError, SprintDetail } from '../model';

/** Historique lu : vélocités valides et erreurs, chacune avec son numéro de sprint. */
export interface ParsedVelocityHistory {
  readonly velocities: readonly number[];
  readonly errors: readonly InputError[];
  /** Nombre de valeurs saisies, valides ou non. */
  readonly entryCount: number;
}

const POSITIVE_DECIMAL = /^\d+(?:[.,]\d+)?$/;

/**
 * Vélocité d'un sprint fini, saisie pendant l'affinage (E07-REQ-07, 09) : une seule valeur, lue
 * par la même règle que l'historique. `velocity` : la valeur telle que tapée, sans espaces autour ;
 * sinon la raison du refus, et `zero` quand la valeur est nulle (la raison propose alors « Fini
 * sans livraison »).
 */
export type FinishedSprintVelocity =
  | { readonly ok: true; readonly velocity: string }
  | { readonly ok: false; readonly reason: string; readonly zero: boolean };

export function parseFinishedSprintVelocity(text: string): FinishedSprintVelocity {
  const trimmed = text.trim();
  if (trimmed === '') {
    return { ok: false, reason: 'Saisissez la vélocité du sprint fini.', zero: false };
  }
  const parsed = parseVelocityHistory(trimmed);
  if (parsed.entryCount > 1) {
    return {
      ok: false,
      reason: `« ${trimmed} » : saisissez une seule vélocité, celle du sprint fini.`,
      zero: false,
    };
  }
  if (parsed.errors.length > 0) {
    const zero = POSITIVE_DECIMAL.test(trimmed);
    return {
      ok: false,
      reason: zero
        ? `« ${trimmed} » n'est pas une vélocité : utilisez « Fini sans livraison » pour un sprint sans rien de livré.`
        : `« ${trimmed} » n'est pas un nombre positif.`,
      zero,
    };
  }
  return { ok: true, velocity: trimmed };
}

/**
 * Lit l'historique de vélocité : une valeur par sprint, du plus ancien au plus récent,
 * séparées par « ; » ou des espaces, virgule décimale acceptée. Une valeur qui n'est pas un
 * nombre positif est citée avec son sprint et sa raison (INV-11).
 */
export function parseVelocityHistory(text: string): ParsedVelocityHistory {
  const entries = splitVelocityEntries(text);
  const velocities: number[] = [];
  const errors: InputError[] = [];
  entries.forEach((entry, index) => {
    const line = index + 1;
    if (!POSITIVE_DECIMAL.test(entry)) {
      errors.push({ line, field: 'velocity', reason: `« ${entry} » n'est pas un nombre positif` });
      return;
    }
    const value = Number(entry.replace(',', '.'));
    if (value <= 0) {
      errors.push({
        line,
        field: 'velocity',
        reason: `« ${entry} » : la vélocité doit être supérieure à zéro`,
      });
      return;
    }
    velocities.push(value);
  });
  return { velocities, errors, entryCount: entries.length };
}

/** Valeurs de l'historique telles que tapées, une par sprint, dans l'ordre. */
function splitVelocityEntries(text: string): string[] {
  return text.split(/[;\s]+/).filter((entry) => entry !== '');
}

/** Nombre décimal positif ou nul, virgule acceptée ; `null` pour tout autre texte. */
function readDecimal(text: string): number | null {
  return POSITIVE_DECIMAL.test(text) ? Number(text.replace(',', '.')) : null;
}

/** Part de run lue : ses points, `null` si elle n'est pas saisie, ou la raison de son refus. */
export type ParsedRunPoints =
  | { readonly ok: true; readonly runPoints: number | null }
  | { readonly ok: false; readonly reason: string };

/**
 * Part de run d'un sprint, en points compris dans sa vélocité (E09-REQ-03, 04) : vide, elle n'est
 * pas saisie ; 0 est un sprint sans run. Négative, non numérique ou plus grande que la vélocité,
 * elle est refusée avec sa raison.
 */
export function parseRunPoints(text: string, velocity: number): ParsedRunPoints {
  const trimmed = text.trim();
  if (trimmed === '') {
    return { ok: true, runPoints: null };
  }
  const runPoints = readDecimal(trimmed);
  if (runPoints === null) {
    return { ok: false, reason: `« ${trimmed} » n'est pas un nombre de points de run` };
  }
  if (runPoints > velocity) {
    return {
      ok: false,
      reason: `le run (${trimmed}) dépasse la vélocité du sprint (${String(velocity).replace('.', ',')}), qui le comprend`,
    };
  }
  return { ok: true, runPoints };
}

/** Un sprint de l'historique : sa vélocité, son nom et sa part de run. */
export interface HistorySprint {
  /** Numéro du sprint dans l'historique, à partir de 1. */
  readonly number: number;
  readonly name: string;
  /** Vélocité telle que tapée. */
  readonly velocityText: string;
  /** Vélocité lue ; `null` si elle est refusée (elle est déjà citée sous l'historique). */
  readonly velocity: number | null;
  /** Part de run telle que saisie, vide si elle ne l'est pas. */
  readonly runText: string;
  /** Part de run lue ; `null` si elle n'est pas saisie, ou refusée. */
  readonly runPoints: number | null;
  /** Raison du refus de la part de run ; `null` si elle est valide ou non saisie. */
  readonly runError: string | null;
}

/** Sprints de l'historique, un par valeur saisie, avec le nom et la part de run de leur rang. */
export function readHistorySprints(
  history: string,
  details: readonly SprintDetail[],
): HistorySprint[] {
  return splitVelocityEntries(history).map((velocityText, index) => {
    const { name, runPoints: runText } = details[index] ?? { name: '', runPoints: null };
    const value = readDecimal(velocityText);
    const velocity = value !== null && value > 0 ? value : null;
    const run =
      velocity === null || runText === null
        ? { ok: true as const, runPoints: null }
        : parseRunPoints(runText, velocity);
    return {
      number: index + 1,
      name,
      velocityText,
      velocity,
      runText: runText ?? '',
      runPoints: run.ok ? run.runPoints : null,
      runError: run.ok ? null : run.reason,
    };
  });
}

/**
 * Noms et parts de run après une modification du texte de l'historique : chaque sprint garde les
 * siens. Les valeurs du début et de la fin qui n'ont pas changé gardent leur rang ; entre elles, un
 * sprint corrigé garde son nom, un sprint ajouté n'en a pas, un sprint retiré emporte le sien. Un
 * historique sans aucune valeur commune est un nouvel historique : il repart sans nom.
 */
export function realignSprintDetails(
  before: string,
  after: string,
  details: readonly SprintDetail[],
): readonly SprintDetail[] {
  const old = splitVelocityEntries(before);
  const next = splitVelocityEntries(after);
  const shortest = Math.min(old.length, next.length);
  let start = 0;
  while (start < shortest && old[start] === next[start]) {
    start++;
  }
  let end = 0;
  while (end < shortest - start && old[old.length - 1 - end] === next[next.length - 1 - end]) {
    end++;
  }
  const common = old.length === next.length && old.some((entry, index) => entry === next[index]);
  if (start + end === 0 && !common && Math.max(old.length, next.length) > 1) {
    return [];
  }
  const changed = Math.min(old.length, next.length) - start - end;
  return trimSprintDetails(
    next.map((_, index) => {
      if (index < start + changed) {
        return details[index] ?? NO_DETAIL;
      }
      const fromEnd = next.length - index;
      return fromEnd <= end ? (details[old.length - fromEnd] ?? NO_DETAIL) : NO_DETAIL;
    }),
  );
}

/** Sprint sans nom ni part de run. */
export const NO_DETAIL: SprintDetail = { name: '', runPoints: null };

/** Liste sans ses derniers éléments vides : une Prévision sans nom ni run n'en garde aucun. */
export function trimSprintDetails(details: readonly SprintDetail[]): readonly SprintDetail[] {
  let length = details.length;
  while (length > 0 && details[length - 1].name === '' && details[length - 1].runPoints === null) {
    length--;
  }
  return details.slice(0, length);
}
