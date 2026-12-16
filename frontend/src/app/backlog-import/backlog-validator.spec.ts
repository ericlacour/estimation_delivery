import { RawUserStory } from '../model';
import { parsePriority, validateBacklog } from './backlog-validator';

const us = (title: string, points: string, priority: string): RawUserStory => ({
  title,
  points,
  priority,
  done: false,
  actualPoints: null,
  feedback: false,
  addedAfterSprint: null,
});

describe('validateBacklog', () => {
  it('accepte la virgule décimale', () => {
    const { userStories, errors } = validateBacklog([us('Login', '2,5', 'M')], 'moscow');
    expect(errors).toEqual([]);
    expect(userStories).toEqual([
      {
        number: 1,
        title: 'Login',
        points: 2.5,
        estimatedPoints: 2.5,
        priority: { technique: 'moscow', value: 'M' },
        done: false,
        feedback: false,
      },
    ]);
  });

  it('calcule sur les points réels saisis, et garde les points estimés à côté', () => {
    const { userStories, errors } = validateBacklog(
      [{ ...us('Login', '8', 'M'), actualPoints: ' 13 ' }, us('Panier', '5', 'M')],
      'moscow',
    );
    expect(errors).toEqual([]);
    expect(userStories.map(({ points, estimatedPoints }) => [points, estimatedPoints])).toEqual([
      [13, 8],
      [5, 5],
    ]);
  });

  it('ignore une US aux points réels illisibles, avec la raison (INV-11)', () => {
    const { userStories, errors, invalidNumbers } = validateBacklog(
      [{ ...us('Login', '8', 'M'), actualPoints: 'beaucoup' }],
      'moscow',
    );
    expect(userStories).toEqual([]);
    expect([...invalidNumbers]).toEqual([1]);
    expect(errors).toEqual([
      {
        line: 1,
        field: 'actualPoints',
        reason: "points réels : « beaucoup » n'est pas un nombre de points",
      },
    ]);
  });

  it('porte la marque « réalisée » de l’US sans changer sa validité (E07-REQ-04)', () => {
    const { userStories, invalidNumbers } = validateBacklog(
      [
        {
          ...us('A', '3', 'M'),
          done: true,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
        us('B', '5', 'S'),
        {
          ...us('C', '8?', 'M'),
          done: true,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
      ],
      'moscow',
    );
    expect(userStories.map((story) => [story.number, story.done])).toEqual([
      [1, true],
      [2, false],
    ]);
    expect([...invalidNumbers]).toEqual([3]);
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

  it('accepte une US à 0 point, comptée comme une US (E08-REQ-15)', () => {
    const { userStories, errors } = validateBacklog(
      [us('Revue', '0', 'M'), us('Démo', '0,0', 'M'), us('Zéro signé', '-0', 'M')],
      'moscow',
    );
    expect(errors).toEqual([]);
    expect(userStories.map((story) => [story.title, story.points])).toEqual([
      ['Revue', 0],
      ['Démo', 0],
      ['Zéro signé', 0],
    ]);
  });

  it('refuse des points négatifs avec leur raison, et l’US est ignorée (E08-REQ-16, INV-11)', () => {
    const { userStories, errors, invalidNumbers } = validateBacklog(
      [us('Bug', '-1', 'M'), us('Dette', '−2,5', 'M'), us('Ok', '3', 'M')],
      'moscow',
    );
    expect(errors).toEqual([
      { line: 1, field: 'points', reason: '« -1 » : les points ne peuvent pas être négatifs' },
      { line: 2, field: 'points', reason: '« −2,5 » : les points ne peuvent pas être négatifs' },
    ]);
    expect([...invalidNumbers]).toEqual([1, 2]);
    expect(userStories.map((story) => story.title)).toEqual(['Ok']);
  });

  it('refuse des points vides ou qui ne sont pas un nombre', () => {
    const { errors } = validateBacklog(
      [us('A', '', 'M'), us('B', '--1', 'M'), us('C', '+2', 'M')],
      'moscow',
    );
    expect(errors.map((error) => error.reason)).toEqual([
      'les points sont vides',
      "« --1 » n'est pas un nombre de points",
      "« +2 » n'est pas un nombre de points",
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
    const raw = [us('A', '3', 'M'), us('B', '5', 'Haute'), us('C', '8', '42')];
    expect(validateBacklog(raw, 'moscow').invalidNumbers).toEqual(new Set([2, 3]));
    expect(validateBacklog(raw, 'jira').invalidNumbers).toEqual(new Set([1, 3]));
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

  it('lit les cinq priorités Jira sans majuscules ni accents (E08-REQ-02, 03)', () => {
    const read = ['critique', 'HAUTE', 'Moyenne', 'faible', 'Mineure'].map((text) =>
      parsePriority(text, 'jira'),
    );
    expect(read).toEqual([1, 2, 3, 4, 5].map((value) => ({ technique: 'jira', value })));
    expect(parsePriority('CRITIQUE', 'jira')).toEqual({ technique: 'jira', value: 1 });
    expect(parsePriority('Crítique', 'jira')).toEqual({ technique: 'jira', value: 1 });
    expect(parsePriority('MINEURE', 'jira')).toEqual({ technique: 'jira', value: 5 });
    expect(parsePriority('Faïble', 'jira')).toEqual({ technique: 'jira', value: 4 });
  });

  it('refuse une autre priorité en Prio Jira, sans la corriger (E08-REQ-04)', () => {
    for (const refused of ['Bloquante', 'Highest', 'High', 'M', '1', '', 'Haute!', 'Très haute']) {
      expect(parsePriority(refused, 'jira'), refused).toBeNull();
    }
  });

  it('marque la priorité Jira inconnue avec son numéro et sa raison (E08-REQ-04)', () => {
    const backlog = validateBacklog(
      [
        us('A', '3', 'critique'),
        us('B', '5', 'HAUTE'),
        us('C', '8', 'Moyenne'),
        us('D', '2', 'faible'),
        us('E', '1', 'Mineure'),
        us('F', '13', 'Bloquante'),
      ],
      'jira',
    );
    expect(backlog.userStories.map((story) => story.number)).toEqual([1, 2, 3, 4, 5]);
    expect(backlog.errors).toEqual([
      { line: 6, field: 'priority', reason: 'priorité « Bloquante » non reconnue' },
    ]);
  });

  it('accepte une note entière de 1 à 100', () => {
    expect(parsePriority('1', 'note')).toEqual({ technique: 'note', value: 1 });
    expect(parsePriority('100', 'note')).toEqual({ technique: 'note', value: 100 });
    for (const refused of ['0', '101', '2,5', 'abc', '']) {
      expect(parsePriority(refused, 'note')).toBeNull();
    }
  });
});
