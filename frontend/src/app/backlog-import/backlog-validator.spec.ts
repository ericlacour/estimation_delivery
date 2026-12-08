import { RawUserStory } from '../model';
import { parsePriority, validateBacklog } from './backlog-validator';

const us = (title: string, points: string, priority: string): RawUserStory => ({
  title,
  points,
  priority,
});

describe('validateBacklog', () => {
  it('accepte la virgule décimale', () => {
    const { userStories, errors } = validateBacklog([us('Login', '2,5', 'M')], 'moscow');
    expect(errors).toEqual([]);
    expect(userStories).toEqual([
      { number: 1, title: 'Login', points: 2.5, priority: { technique: 'moscow', value: 'M' } },
    ]);
  });

  it('signale des points non numériques avec le numéro de l’US, et l’exclut', () => {
    const result = validateBacklog(
      [us('A', '3', 'M'), us('B', '8?', 'M'), us('C', '5', 'S')],
      'moscow',
    );
    expect(result.userStories.map((story) => story.number)).toEqual([1, 3]);
    expect(result.errors).toEqual([
      { line: 2, field: 'points', reason: "« 8? » n'est pas un nombre de points" },
    ]);
    expect([...result.invalidNumbers]).toEqual([2]);
  });

  it('refuse des points nuls, négatifs ou vides', () => {
    const { errors } = validateBacklog(
      [us('A', '0', 'M'), us('B', '-3', 'M'), us('C', '', 'M')],
      'moscow',
    );
    expect(errors.map((error) => error.reason)).toEqual([
      '« 0 » : les points doivent être supérieurs à zéro',
      "« -3 » n'est pas un nombre de points",
      'les points sont vides',
    ]);
  });

  it('refuse une priorité MoSCoW inconnue', () => {
    const { userStories, errors } = validateBacklog([us('A', '3', 'Z')], 'moscow');
    expect(userStories).toEqual([]);
    expect(errors).toEqual([{ line: 1, field: 'priority', reason: 'priorité « Z » non reconnue' }]);
  });

  it('refuse un titre vide, mais ignore sans message une US entièrement vide', () => {
    const { userStories, errors } = validateBacklog(
      [us('', '3', 'M'), us(' ', '', ''), us('B', '5', 'S')],
      'moscow',
    );
    expect(userStories.map((story) => story.number)).toEqual([3]);
    expect(errors).toEqual([{ line: 1, field: 'title', reason: 'le titre est vide' }]);
  });

  it('relit les mêmes saisies selon la technique', () => {
    const raw = [us('A', '3', 'M'), us('B', '5', 'oui'), us('C', '8', '42')];
    expect(validateBacklog(raw, 'moscow').invalidNumbers).toEqual(new Set([2, 3]));
    expect(validateBacklog(raw, 'mvp').invalidNumbers).toEqual(new Set([1, 3]));
    expect(validateBacklog(raw, 'note').invalidNumbers).toEqual(new Set([1, 2]));
  });
});

describe('parsePriority', () => {
  it('lit MoSCoW par l’initiale, sans tenir compte de la casse', () => {
    expect(parsePriority('Must', 'moscow')).toEqual({ technique: 'moscow', value: 'M' });
    expect(parsePriority('should', 'moscow')).toEqual({ technique: 'moscow', value: 'S' });
    expect(parsePriority('c', 'moscow')).toEqual({ technique: 'moscow', value: 'C' });
    expect(parsePriority("Won't", 'moscow')).toEqual({ technique: 'moscow', value: 'W' });
    expect(parsePriority('', 'moscow')).toBeNull();
    expect(parsePriority('X', 'moscow')).toBeNull();
  });

  it('lit le MVP comme l’ébauche', () => {
    for (const yes of ['oui', 'O', 'yes', 'y', 'x', '1', 'MVP', 'vrai', 'true']) {
      expect(parsePriority(yes, 'mvp')).toEqual({ technique: 'mvp', value: true });
    }
    for (const no of ['non', 'n', 'no', '0', 'faux', 'false', '-', '']) {
      expect(parsePriority(no, 'mvp')).toEqual({ technique: 'mvp', value: false });
    }
    expect(parsePriority('peut-être', 'mvp')).toBeNull();
  });

  it('accepte une note entière de 1 à 100', () => {
    expect(parsePriority('1', 'note')).toEqual({ technique: 'note', value: 1 });
    expect(parsePriority('100', 'note')).toEqual({ technique: 'note', value: 100 });
    for (const refused of ['0', '101', '2,5', 'abc', '']) {
      expect(parsePriority(refused, 'note')).toBeNull();
    }
  });
});
