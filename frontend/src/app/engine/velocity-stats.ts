/** Nombre de sprints, moyenne et écart-type d'échantillon (n − 1) de l'historique. */
export interface VelocityStats {
  readonly count: number;
  readonly mean: number;
  /** Écart-type d'échantillon ; exactement 0 s'il y a moins de deux sprints ou si toutes les vélocités sont égales. */
  readonly standardDeviation: number;
}

export function computeVelocityStats(velocities: readonly number[]): VelocityStats {
  const count = velocities.length;
  if (count === 0) {
    return { count: 0, mean: 0, standardDeviation: 0 };
  }
  // Vélocités égales, même décimales (3,3 ; 3,3 ; 3,3) : moyenne et écart-type exacts, sans le
  // reste d'arrondi de la somme (σ ≈ 5e-16 sauterait le palier σ = 0 de la loi de Gauss).
  if (velocities.every((v) => v === velocities[0])) {
    return { count, mean: velocities[0], standardDeviation: 0 };
  }
  const mean = velocities.reduce((sum, v) => sum + v, 0) / count;
  const squares = velocities.reduce((sum, v) => sum + (v - mean) ** 2, 0);
  return { count, mean, standardDeviation: Math.sqrt(squares / (count - 1)) };
}
