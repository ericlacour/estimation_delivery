import {
  parseRunPoints,
  parseVelocityHistory,
  readHistorySprints,
  realignSprintDetails,
} from './velocity-parser';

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

describe('parseRunPoints (E09-REQ-03, 04)', () => {
  it('lit une part de run, 0 compris ; vide, elle n’est pas saisie', () => {
    expect(parseRunPoints(' 6,5 ', 20)).toEqual({ ok: true, runPoints: 6.5 });
    expect(parseRunPoints('0', 20)).toEqual({ ok: true, runPoints: 0 });
    expect(parseRunPoints('20', 20)).toEqual({ ok: true, runPoints: 20 });
    expect(parseRunPoints('  ', 20)).toEqual({ ok: true, runPoints: null });
  });

  it('refuse une part négative, non numérique ou plus grande que la vélocité, avec sa raison', () => {
    expect(parseRunPoints('-2', 20)).toEqual({
      ok: false,
      reason: "« -2 » n'est pas un nombre de points de run",
    });
    expect(parseRunPoints('abc', 20).ok).toBe(false);
    expect(parseRunPoints('21', 20.5)).toEqual({
      ok: false,
      reason: 'le run (21) dépasse la vélocité du sprint (20,5), qui le comprend',
    });
  });
});

describe('readHistorySprints', () => {
  it('joint à chaque vélocité le nom et la part de run de son rang', () => {
    const sprints = readHistorySprints('20 ; abc ; 10 ; 30', [
      { name: 'Alpha', runPoints: '4' },
      { name: 'Bêta', runPoints: '1' },
      { name: '', runPoints: '12' },
    ]);
    expect(sprints.map(({ number, name, velocity }) => [number, name, velocity])).toEqual([
      [1, 'Alpha', 20],
      [2, 'Bêta', null],
      [3, '', 10],
      [4, '', 30],
    ]);
    // La vélocité refusée est déjà citée sous l'historique : son run n'est ni lu ni refusé.
    expect(sprints.map((sprint) => sprint.runPoints)).toEqual([4, null, null, null]);
    expect(sprints.map((sprint) => sprint.runError !== null)).toEqual([false, false, true, false]);
  });
});

describe('realignSprintDetails : chaque sprint garde son nom quand l’historique change', () => {
  const details = ['A', 'B', 'C'].map((name) => ({ name, runPoints: null }));
  const namesAfter = (before: string, after: string) =>
    realignSprintDetails(before, after, details).map((detail) => detail.name);

  it('une valeur corrigée garde son nom', () => {
    expect(namesAfter('10 ; 20 ; 30', '10 ; 21 ; 30')).toEqual(['A', 'B', 'C']);
    expect(namesAfter('10 ; 20 ; 30', '11 ; 20 ; 31')).toEqual(['A', 'B', 'C']);
  });

  it('un sprint retiré emporte le sien, un sprint ajouté n’en a pas', () => {
    expect(namesAfter('10 ; 20 ; 30', '10 ; 30')).toEqual(['A', 'C']);
    expect(namesAfter('10 ; 20 ; 30', '20 ; 30')).toEqual(['B', 'C']);
    expect(namesAfter('10 ; 20 ; 30', '5 ; 10 ; 20 ; 30')).toEqual(['', 'A', 'B', 'C']);
    expect(namesAfter('10 ; 20 ; 30', '10 ; 15 ; 20 ; 30')).toEqual(['A', '', 'B', 'C']);
    expect(namesAfter('10 ; 20 ; 30', '10 ; 20 ; 30 ; 40')).toEqual(['A', 'B', 'C']);
  });

  it('un historique qui glisse garde les noms des sprints restés', () => {
    expect(namesAfter('10 ; 20 ; 30', '20 ; 30 ; 40')).toEqual(['B', 'C']);
    expect(namesAfter('10 ; 20 ; 30', '30 ; 40 ; 50')).toEqual(['C']);
    expect(namesAfter('10 ; 20 ; 30', '20 ; 31 ; 40')).toEqual(['B', 'C']);
  });

  it('à vélocités égales, le plus ancien sprint retiré emporte son nom', () => {
    const four = ['A', 'B', 'C', 'D'].map((name) => ({ name, runPoints: null }));
    const names = realignSprintDetails('20 ; 20 ; 22 ; 24', '20 ; 22 ; 24 ; 26', four);
    expect(names.map(({ name }) => name)).toEqual(['B', 'C', 'D']);
  });

  it('un nouvel historique, sans valeur commune, repart sans nom', () => {
    expect(namesAfter('10 ; 20 ; 30', '41 ; 42 ; 43')).toEqual([]);
    expect(namesAfter('10 ; 20 ; 30', '')).toEqual([]);
  });
});
