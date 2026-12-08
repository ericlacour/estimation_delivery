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
