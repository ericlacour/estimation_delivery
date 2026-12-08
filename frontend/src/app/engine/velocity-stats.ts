/** Nombre de sprints, moyenne et écart-type d'échantillon (n − 1) de l'historique. */
export interface VelocityStats {
  readonly count: number;
  readonly mean: number;
  /** Écart-type d'échantillon ; 0 s'il y a moins de deux sprints. */
  readonly standardDeviation: number;
}

export function computeVelocityStats(velocities: readonly number[]): VelocityStats {
  const count = velocities.length;
  if (count === 0) {
    return { count: 0, mean: 0, standardDeviation: 0 };
  }
  const mean = velocities.reduce((sum, v) => sum + v, 0) / count;
  if (count < 2) {
    return { count, mean, standardDeviation: 0 };
  }
  const squares = velocities.reduce((sum, v) => sum + (v - mean) ** 2, 0);
  return { count, mean, standardDeviation: Math.sqrt(squares / (count - 1)) };
}
