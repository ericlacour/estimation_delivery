import { pointsThreshold } from './points-threshold';
import { createSeededRandom, randomIndex } from './seeded-random';

/** Entrée du tirage de quelques futurs, pour l'illustration de l'aide. */
export interface SampleFuturesInput {
  readonly velocities: readonly number[];
  readonly targetPoints: number;
  readonly count: number;
  readonly maxSprints: number;
  readonly seed: number;
}

/**
 * Tire `count` futurs comme la simulation Monte Carlo : des vélocités de l'historique, tirées
 * au hasard avec la graine, jusqu'à atteindre les points de la cible ou le plafond de sprints.
 * Rend, pour chaque futur, les vélocités tirées dans l'ordre.
 */
export function sampleFutures(input: SampleFuturesInput): number[][] {
  const { velocities, targetPoints, count, maxSprints, seed } = input;
  if (velocities.length === 0) {
    throw new Error('sampleFutures : historique de vélocité vide');
  }
  const next = createSeededRandom(seed);
  const futures: number[][] = [];
  const threshold = pointsThreshold(targetPoints);
  for (let future = 0; future < count; future++) {
    const sprints: number[] = [];
    let done = 0;
    while (done < threshold && sprints.length < maxSprints) {
      const velocity = velocities[randomIndex(next, velocities.length)];
      sprints.push(velocity);
      done += velocity;
    }
    futures.push(sprints);
  }
  return futures;
}
