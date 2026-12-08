import { parseVelocityHistory } from './velocity-parser';

describe('parseVelocityHistory', () => {
  it('accepte « ; », les espaces et la virgule décimale', () => {
    expect(parseVelocityHistory('28 ; 35;22  31,5\n40').velocities).toEqual([28, 35, 22, 31.5, 40]);
  });

  it('cite le sprint et la valeur refusée', () => {
    const parsed = parseVelocityHistory('20;abc;22');
    expect(parsed.velocities).toEqual([20, 22]);
    expect(parsed.entryCount).toBe(3);
    expect(parsed.errors).toEqual([
      { line: 2, field: 'velocity', reason: "« abc » n'est pas un nombre positif" },
    ]);
  });

  it('refuse une vélocité nulle ou négative', () => {
    const parsed = parseVelocityHistory('0 ; -4 ; 10');
    expect(parsed.velocities).toEqual([10]);
    expect(parsed.errors.map((error) => error.line)).toEqual([1, 2]);
  });

  it('rend un historique vide pour une saisie vide', () => {
    expect(parseVelocityHistory('  ')).toEqual({ velocities: [], errors: [], entryCount: 0 });
  });
});
