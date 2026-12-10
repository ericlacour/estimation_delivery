import { sampleFutures } from './sample-futures';

describe('sampleFutures', () => {
  const input = { velocities: [10, 20, 30], targetPoints: 55, count: 3, maxSprints: 200, seed: 7 };

  it('tire des futurs qui atteignent la cible avec des vélocités de l’historique', () => {
    const futures = sampleFutures(input);
    expect(futures).toHaveLength(3);
    for (const sprints of futures) {
      const total = sprints.reduce((sum, v) => sum + v, 0);
      expect(total).toBeGreaterThanOrEqual(55);
      expect(total - sprints[sprints.length - 1]).toBeLessThan(55);
      expect(sprints.every((v) => input.velocities.includes(v))).toBe(true);
    }
  });

  it('rend les mêmes futurs avec la même graine', () => {
    expect(sampleFutures(input)).toEqual(sampleFutures(input));
    expect(sampleFutures({ ...input, seed: 8 })).not.toEqual(sampleFutures(input));
  });

  it('s’arrête au plafond de sprints', () => {
    const futures = sampleFutures({ ...input, velocities: [1], targetPoints: 1000, maxSprints: 5 });
    expect(futures.every((sprints) => sprints.length === 5)).toBe(true);
  });

  it('tolère l’arrondi comme la simulation : dix sprints de 1,1 livrent 11 points', () => {
    const futures = sampleFutures({ ...input, velocities: [1.1], targetPoints: 11 });
    expect(futures.every((sprints) => sprints.length === 10)).toBe(true);
  });

  it('refuse un historique vide', () => {
    expect(() => sampleFutures({ ...input, velocities: [] })).toThrow();
  });
});
