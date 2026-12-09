import { comparisonTargetsFor } from './targets';

describe('comparisonTargetsFor', () => {
  const noteMaxes = (targets: ReturnType<typeof comparisonTargetsFor>) =>
    targets.map((target) => (target.kind === 'all' ? 'all' : target.noteMax));

  it('donne les cibles MoSCoW et MVP, sans N', () => {
    expect(comparisonTargetsFor('moscow', { kind: 'must' }, 30)).toEqual([
      { kind: 'must' },
      { kind: 'mustShould' },
      { kind: 'mustShouldCould' },
      { kind: 'all' },
    ]);
    expect(comparisonTargetsFor('mvp', { kind: 'mvp' })).toEqual([
      { kind: 'mvp' },
      { kind: 'all' },
    ]);
  });

  it('donne 1 à 10, 25, 50 puis tout le backlog en Note', () => {
    expect(noteMaxes(comparisonTargetsFor('note', { kind: 'notesUpTo', noteMax: 25 }))).toEqual([
      10,
      25,
      50,
      'all',
    ]);
  });

  it('trie le N de la cible affichée parmi les autres (E02-REQ-19)', () => {
    expect(noteMaxes(comparisonTargetsFor('note', { kind: 'notesUpTo', noteMax: 30 }))).toEqual([
      10,
      25,
      30,
      50,
      'all',
    ]);
    expect(noteMaxes(comparisonTargetsFor('note', { kind: 'notesUpTo', noteMax: 5 }))).toEqual([
      5,
      10,
      25,
      50,
      'all',
    ]);
  });

  it('garde le N saisi quand une autre cible est affichée (E02-REQ-20)', () => {
    expect(noteMaxes(comparisonTargetsFor('note', { kind: 'notesUpTo', noteMax: 10 }, 30))).toEqual(
      [10, 25, 30, 50, 'all'],
    );
    expect(noteMaxes(comparisonTargetsFor('note', { kind: 'all' }, 70))).toEqual([
      10,
      25,
      50,
      70,
      'all',
    ]);
    // N affiché et N saisi différents : les deux lignes, triées, sans doublon.
    expect(noteMaxes(comparisonTargetsFor('note', { kind: 'notesUpTo', noteMax: 60 }, 30))).toEqual(
      [10, 25, 30, 50, 60, 'all'],
    );
    expect(noteMaxes(comparisonTargetsFor('note', { kind: 'notesUpTo', noteMax: 30 }, 30))).toEqual(
      [10, 25, 30, 50, 'all'],
    );
  });
});
