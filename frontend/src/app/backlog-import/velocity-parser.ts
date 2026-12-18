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
 * siens, même quand l'historique glisse (le plus ancien retiré, un nouveau ajouté). Un sprint corrigé
 * garde son nom, un sprint ajouté n'en a pas, un sprint retiré emporte le sien. Un historique sans
 * aucune valeur commune est un nouvel historique : il repart sans nom.
 */
export function realignSprintDetails(
  before: string,
  after: string,
  details: readonly SprintDetail[],
): readonly SprintDetail[] {
  return trimSprintDetails(
    alignVelocityEntries(before, after).map((rank) =>
      rank === null ? NO_DETAIL : (details[rank] ?? NO_DETAIL),
    ),
  );
}

/**
 * Pour chaque valeur de `after`, le rang du même sprint dans `before`, ou `null` s'il est nouveau.
 * Les valeurs communes se suivent dans le même ordre (plus longue sous-suite commune) ; entre elles,
 * une valeur corrigée reste le même sprint. Si garder les rangs retrouve autant de valeurs, rien n'a
 * bougé. Deux historiques de plus d'une valeur sans rien en commun : tous les sprints sont nouveaux.
 */
export function alignVelocityEntries(before: string, after: string): (number | null)[] {
  return alignEntries(splitVelocityEntries(before), splitVelocityEntries(after));
}

/**
 * Les premiers sprints de `after`, autant que `before` en compte, ne sont plus ceux de `before` : un
 * sprint retiré ou un plus ancien ajouté les a décalés. Une valeur corrigée reste à son rang.
 */
export function hasMovedEntries(before: string, after: string): boolean {
  const old = splitVelocityEntries(before);
  return alignEntries(old, splitVelocityEntries(after).slice(0, old.length)).some(
    (rank, index) => rank !== index,
  );
}

function alignEntries(old: readonly string[], next: readonly string[]): (number | null)[] {
  // common[i][j] : valeurs communes, dans l'ordre, des i premières de `old` et des j de `next`.
  const common = Array.from({ length: old.length + 1 }, () =>
    Array<number>(next.length + 1).fill(0),
  );
  for (let i = 1; i <= old.length; i++) {
    for (let j = 1; j <= next.length; j++) {
      common[i][j] =
        old[i - 1] === next[j - 1]
          ? common[i - 1][j - 1] + 1
          : Math.max(common[i - 1][j], common[i][j - 1]);
    }
  }
  const most = common[old.length][next.length];
  if (most === 0 && Math.max(old.length, next.length) > 1) {
    return next.map(() => null);
  }
  if (next.filter((entry, index) => entry === old[index]).length === most) {
    return next.map((_, index) => (index < old.length ? index : null));
  }
  // Valeurs communes, lues depuis la fin : à vélocités égales, c'est le plus ancien sprint qui a été
  // retiré, les plus récents gardent leur nom.
  const pairs: [number, number][] = [[old.length, next.length]];
  for (let i = old.length, j = next.length; i > 0 && j > 0;) {
    if (old[i - 1] === next[j - 1]) {
      pairs.unshift([--i, --j]);
    } else if (common[i - 1][j] >= common[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  // Entre deux valeurs communes : corrigées deux à deux, puis retirées ou ajoutées.
  const ranks: (number | null)[] = next.map(() => null);
  let oldStart = 0;
  let nextStart = 0;
  for (const [oldIndex, nextIndex] of pairs) {
    for (let k = 0; k < Math.min(oldIndex - oldStart, nextIndex - nextStart); k++) {
      ranks[nextStart + k] = oldStart + k;
    }
    if (nextIndex < next.length) {
      ranks[nextIndex] = oldIndex;
    }
    oldStart = oldIndex + 1;
    nextStart = nextIndex + 1;
  }
  return ranks;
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
