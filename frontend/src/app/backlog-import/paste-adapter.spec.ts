import { pasteToRawUserStories, splitPastedText } from './paste-adapter';

describe('splitPastedText', () => {
  it('découpe les colonnes d’Excel (tabulations) et garde le numéro de ligne', () => {
    expect(splitPastedText('Login\t3\tM\n\nExport\t5\tS')).toEqual([
      { line: 1, cells: ['Login', '3', 'M'] },
      { line: 3, cells: ['Export', '5', 'S'] },
    ]);
  });

  it('accepte le séparateur « ; » et les fins de ligne Windows', () => {
    expect(splitPastedText('Login ; 2,5 ; M\r\nExport;5;S\r\n')).toEqual([
      { line: 1, cells: ['Login', '2,5', 'M'] },
      { line: 2, cells: ['Export', '5', 'S'] },
    ]);
  });

  it('garde les « ; » d’un titre quand les colonnes viennent d’Excel', () => {
    expect(splitPastedText('Login; SSO\t3\tM')[0].cells).toEqual(['Login; SSO', '3', 'M']);
  });
});

describe('pasteToRawUserStories', () => {
  it('ignore sans message une ligne d’en-tête', () => {
    const stories = pasteToRawUserStories('Titre;Points;Priorité\nA;3;M\nB;5;S\nC;8;C');
    expect(stories).toEqual([
      {
        title: 'A',
        points: '3',
        priority: 'M',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      },
      {
        title: 'B',
        points: '5',
        priority: 'S',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      },
      {
        title: 'C',
        points: '8',
        priority: 'C',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      },
    ]);
  });

  it('garde une première US aux points mal saisis', () => {
    expect(pasteToRawUserStories('A;8?;M\nB;5;S')).toHaveLength(2);
  });

  it('complète les cases absentes par du vide', () => {
    expect(pasteToRawUserStories('Login;3')).toEqual([
      {
        title: 'Login',
        points: '3',
        priority: '',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      },
    ]);
  });

  it('rend un backlog vide pour un collage vide', () => {
    expect(pasteToRawUserStories('  \n\n')).toEqual([]);
  });
});
