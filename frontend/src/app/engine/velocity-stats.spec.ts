import { computeVelocityStats } from './velocity-stats';

describe('computeVelocityStats', () => {
  it("calcule la moyenne et l'écart-type d'échantillon (n − 1)", () => {
    const stats = computeVelocityStats([28, 35, 22, 31, 40, 26, 33, 12, 30, 29]);
    expect(stats.count).toBe(10);
    expect(stats.mean).toBeCloseTo(28.6, 10);
    expect(stats.standardDeviation).toBeCloseTo(7.6333, 3);
  });

  it('rend un écart-type nul pour un historique constant', () => {
    expect(computeVelocityStats([10, 10, 10])).toEqual({
      count: 3,
      mean: 10,
      standardDeviation: 0,
    });
  });

  it('rend un écart-type exactement nul pour des vélocités égales décimales (E02-REQ-05)', () => {
    expect(computeVelocityStats([3.3, 3.3, 3.3])).toEqual({
      count: 3,
      mean: 3.3,
      standardDeviation: 0,
    });
  });

  it('rend des zéros pour un historique vide', () => {
    expect(computeVelocityStats([])).toEqual({ count: 0, mean: 0, standardDeviation: 0 });
  });
});
