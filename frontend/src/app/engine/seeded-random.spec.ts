import { createSeededRandom, randomIndex } from './seeded-random';

describe('createSeededRandom', () => {
  it('rend la même suite pour la même graine', () => {
    const a = createSeededRandom(20261208);
    const b = createSeededRandom(20261208);
    const suiteA = Array.from({ length: 5 }, () => a());
    const suiteB = Array.from({ length: 5 }, () => b());
    expect(suiteA).toEqual(suiteB);
  });

  it('rend les valeurs connues de mulberry32 (entiers 32 bits)', () => {
    const next = createSeededRandom(1);
    expect([next(), next(), next()]).toEqual([2693262067, 11749833, 2265367787]);
  });

  it('rend une autre suite pour une autre graine', () => {
    expect(createSeededRandom(1)()).not.toEqual(createSeededRandom(2)());
  });

  it('tire des entiers non signés sur 32 bits', () => {
    const next = createSeededRandom(42);
    for (let i = 0; i < 1000; i++) {
      const value = next();
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(2 ** 32);
    }
  });
});

describe('randomIndex', () => {
  it('reste entre 0 et length - 1', () => {
    expect(randomIndex(() => 0, 10)).toBe(0);
    expect(randomIndex(() => 2 ** 32 - 1, 10)).toBe(9);
  });

  it('couvre tous les indices de façon à peu près uniforme', () => {
    const next = createSeededRandom(7);
    const counts = new Array(4).fill(0);
    for (let i = 0; i < 40000; i++) {
      counts[randomIndex(next, 4)]++;
    }
    for (const count of counts) {
      expect(count).toBeGreaterThan(9500);
      expect(count).toBeLessThan(10500);
    }
  });
});
