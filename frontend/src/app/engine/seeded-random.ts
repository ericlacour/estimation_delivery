/**
 * Générateur avec graine en arithmétique entière 32 bits (mulberry32), identique dans
 * tous les navigateurs (AD-1). Jamais `Math.random`.
 */

const TWO_POW_32 = 4294967296;

/** Pas de l'état de mulberry32 entre deux tirages. */
export const SEEDED_RANDOM_INCREMENT = 0x6d2b79f5;

/**
 * Entier non signé sur 32 bits tiré d'un état de mulberry32, déjà avancé de
 * `SEEDED_RANDOM_INCREMENT`. Fonction pure : la boucle chaude de Monte Carlo garde l'état dans une
 * variable locale et l'appelle directement, sans fermeture (OKR-5) ; mêmes tirages que
 * `createSeededRandom`.
 */
export function mulberry32(state: number): number {
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/** Rend une fonction qui tire, à chaque appel, un entier non signé sur 32 bits. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + SEEDED_RANDOM_INCREMENT) >>> 0;
    return mulberry32(state);
  };
}

/**
 * Tire un indice entre 0 et `length - 1` à partir d'un entier 32 bits.
 * Le produit reste exact en double tant que `length` < 2^21.
 */
export function randomIndex(nextUint32: () => number, length: number): number {
  return Math.floor((nextUint32() * length) / TWO_POW_32);
}
