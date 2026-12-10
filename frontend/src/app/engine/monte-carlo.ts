import { pointsThreshold } from './points-threshold';
import { createSeededRandom, randomIndex } from './seeded-random';

/** Entrée d'une simulation : tout est fourni par l'appelant, le moteur n'a aucune valeur par défaut. */
export interface MonteCarloInput {
  /** Vélocités valides de l'historique, toutes strictement positives. */
  readonly velocities: readonly number[];
  /** Points de la cible à livrer. */
  readonly targetPoints: number;
  /** Nombre de tirages. */
  readonly trials: number;
  /** Plafond d'un tirage, en sprints. */
  readonly maxSprints: number;
  readonly seed: number;
}

export interface MonteCarloOutput {
  readonly trials: number;
  /** `sprintCounts[n]` : nombre de tirages finis en `n` sprints (0 à `maxSprints`). */
  readonly sprintCounts: readonly number[];
  /** Valeur de rang ⌊0,50 × N⌋ des tirages triés. */
  readonly p50: number;
  /** Valeur de rang ⌊0,85 × N⌋ des tirages triés. */
  readonly p85: number;
  /** Tirages arrêtés au plafond sans avoir atteint les points de la cible. */
  readonly cappedTrials: number;
}

/**
 * Simulation Monte Carlo sans run, feedback ni effet d'équipe : chaque tirage ajoute des
 * vélocités tirées au hasard dans l'historique jusqu'à atteindre les points de la cible,
 * ou jusqu'au plafond de sprints. L'échéance n'y entre pas : ses chances se lisent ensuite sur
 * les décomptes par `chancesWithin`, sans refaire les tirages (R15).
 */
export function simulateMonteCarlo(input: MonteCarloInput): MonteCarloOutput {
  const { velocities, targetPoints, trials, maxSprints, seed } = input;
  if (velocities.length === 0) {
    throw new Error('simulateMonteCarlo : historique de vélocité vide');
  }
  if (trials < 1) {
    throw new Error('simulateMonteCarlo : il faut au moins un tirage');
  }
  const next = createSeededRandom(seed);
  const counts = new Array<number>(maxSprints + 1).fill(0);
  const count = velocities.length;
  let cappedTrials = 0;
  const threshold = pointsThreshold(targetPoints);

  for (let trial = 0; trial < trials; trial++) {
    let done = 0;
    let sprints = 0;
    while (done < threshold && sprints < maxSprints) {
      done += velocities[randomIndex(next, count)];
      sprints++;
    }
    if (done < threshold) {
      cappedTrials++;
    }
    counts[sprints]++;
  }

  return {
    trials,
    sprintCounts: counts,
    p50: percentileFromCounts(counts, trials, 0.5),
    p85: percentileFromCounts(counts, trials, 0.85),
    cappedTrials,
  };
}

/** Valeur de rang ⌊p × N⌋ (bornée à N − 1) des tirages triés, lue sur leur décompte. */
export function percentileFromCounts(counts: readonly number[], trials: number, p: number): number {
  const rank = Math.min(trials - 1, Math.floor(p * trials));
  let seen = 0;
  for (let sprints = 0; sprints < counts.length; sprints++) {
    seen += counts[sprints];
    if (seen > rank) {
      return sprints;
    }
  }
  return counts.length - 1;
}

/** Part des tirages finis en un nombre de sprints inférieur ou égal à l'échéance. */
export function chancesWithin(output: MonteCarloOutput, deadline: number): number {
  return cumulativeCount(output.sprintCounts, deadline) / output.trials;
}

function cumulativeCount(counts: readonly number[], upTo: number): number {
  let total = 0;
  const last = Math.min(upTo, counts.length - 1);
  for (let sprints = 0; sprints <= last; sprints++) {
    total += counts[sprints];
  }
  return total;
}
