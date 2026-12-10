/**
 * Tolérance relative d'arrondi sur les points de la cible. Une somme de vélocités décimales
 * n'est pas exacte en double (1,1 × 10 = 10,999…) : sans elle, dix sprints de 1,1 point ne
 * livreraient pas 11 points. Les sommes d'entiers sont exactes, donc aucun résultat entier ne
 * change. Constante du moteur, pas un paramètre du modèle.
 */
export const ARITHMETIC_TOLERANCE = 1e-9;

/** Seuil à partir duquel des points livrés atteignent la cible, tolérance d'arrondi comprise. */
export function pointsThreshold(targetPoints: number): number {
  return targetPoints - ARITHMETIC_TOLERANCE * Math.max(1, targetPoints);
}
