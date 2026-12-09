import { InjectionToken } from '@angular/core';

/** Clé du brouillon dans le stockage local du navigateur (AD-2). */
export const DRAFT_KEY = 'prevision-de-livraison.brouillon';

/**
 * Stockage du brouillon : le stockage local du navigateur, ou `null` s'il est inaccessible.
 * Remplaçable dans les tests.
 */
export const DRAFT_STORAGE = new InjectionToken<Storage | null>('DRAFT_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
});
