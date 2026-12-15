import { InputError } from '../model';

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
  const entries = text.split(/[;\s]+/).filter((entry) => entry !== '');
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
