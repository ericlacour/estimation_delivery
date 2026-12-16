import { UserStory } from './forecast';
import { comparisonTargetsFor, isInTarget } from './targets';

describe('comparisonTargetsFor', () => {
  const noteMaxes = (targets: ReturnType<typeof comparisonTargetsFor>) =>
    targets.map((target) => (target.kind === 'all' ? 'all' : target.noteMax));

  it('donne les cibles MoSCoW et Prio Jira, sans N (E08-REQ-05, 06)', () => {
    expect(comparisonTargetsFor('moscow', { kind: 'must' }, 30)).toEqual([
      { kind: 'must' },
      { kind: 'mustShould' },
      { kind: 'mustShouldCould' },
      { kind: 'all' },
    ]);
    expect(comparisonTargetsFor('jira', { kind: 'upToHigh' }, 30)).toEqual([
      { kind: 'critical' },
      { kind: 'upToHigh' },
      { kind: 'upToMedium' },
      { kind: 'upToLow' },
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

describe('isInTarget en Prio Jira', () => {
  const story = (value: 1 | 2 | 3 | 4 | 5): UserStory => ({
    number: value,
    title: `US ${value}`,
    points: 1,
    estimatedPoints: 1,
    priority: { technique: 'jira', value },
    done: false,
    feedback: false,
  });
  const stories = ([1, 2, 3, 4, 5] as const).map(story);
  const ranksIn = (kind: 'critical' | 'upToHigh' | 'upToMedium' | 'upToLow' | 'all') =>
    stories.filter((us) => isInTarget(us, { kind })).map((us) => us.number);

  it('cumule les priorités jusqu’au rang de la cible (E08-REQ-05)', () => {
    expect(ranksIn('critical')).toEqual([1]);
    expect(ranksIn('upToHigh')).toEqual([1, 2]);
    expect(ranksIn('upToMedium')).toEqual([1, 2, 3]);
    expect(ranksIn('upToLow')).toEqual([1, 2, 3, 4]);
    expect(ranksIn('all')).toEqual([1, 2, 3, 4, 5]);
  });

  it('ne met pas une US MoSCoW dans une cible Jira', () => {
    const moscow: UserStory = { ...stories[0], priority: { technique: 'moscow', value: 'M' } };
    expect(isInTarget(moscow, { kind: 'critical' })).toBe(false);
    expect(isInTarget(stories[0], { kind: 'must' })).toBe(false);
  });
});
