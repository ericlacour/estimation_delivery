import { TestBed } from '@angular/core/testing';
import {
  DEFAULT_NOTE_MAX,
  DEFAULT_SEED,
  ILLUSTRATIVE_FUTURES,
  TRIAL_COUNT,
  createEmptyForecast,
  parseForecast,
} from '../model';
import { DRAFT_KEY, DRAFT_STORAGE } from './draft-storage';
import { ForecastService } from './forecast.service';

/** Stockage en mémoire, à la place du stockage local du navigateur. */
class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();
  failOnWrite = false;
  get length(): number {
    return this.items.size;
  }
  clear(): void {
    this.items.clear();
  }
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.items.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
  setItem(key: string, value: string): void {
    if (this.failOnWrite) {
      throw new Error('QuotaExceededError');
    }
    this.items.set(key, value);
  }
}

const EXAMPLE_MOSCOW = [
  'Titre;Points;Priorité',
  'Connexion SSO;8;M',
  'Calcul P50 / P85;13;M',
  'Saisie de la vélocité;5;M',
  'Tableau de bord équipe;13;M',
  'Connecteur Jira;21;M',
  'Import CSV des tickets;8;M',
  'Gestion des droits;13;M',
  'Historique des prévisions;13;S',
  'Comparaison de scénarios;13;S',
  'Export PDF du rapport;8;S',
  'Filtre par épopée;5;S',
  'Notifications Teams;8;S',
  'Statistiques avancées;13;C',
  'Traduction anglaise;8;C',
  'Mode sombre;3;C',
  'Thèmes de couleur;5;C',
  'Archivage automatique;5;W',
  'Application mobile;21;W',
].join('\n');
const EXAMPLE_HISTORY = '28; 35; 22; 31; 40; 26; 33; 12; 30; 29';

describe('ForecastService', () => {
  let service: ForecastService;
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: storage }] });
    service = TestBed.inject(ForecastService);
  });

  /** Nouveau service sur le même stockage, comme après un rechargement de la page. */
  function reload(): ForecastService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: storage }] });
    return TestBed.inject(ForecastService);
  }

  describe('brouillon local', () => {
    it('enregistre la Prévision et la restitue au rechargement (E01-REQ-25)', () => {
      service.loadExample();
      service.updateUserStory(0, 'points', '13');
      TestBed.tick();
      const saved = JSON.parse(storage.getItem(DRAFT_KEY)!);
      expect(parseForecast(saved)).toEqual({ ok: true, forecast: service.forecast() });
      expect(saved.userStories[0].points).toBe('13');
      const result = service.result();
      const reloaded = reload();
      expect(reloaded.forecast()).toEqual(service.forecast());
      expect(reloaded.result()).toEqual(result);
      expect(reloaded.draftNotice()).toBeNull();
    });

    it('écarte un brouillon hors schéma, avec sa raison', () => {
      storage.setItem(DRAFT_KEY, JSON.stringify({ schemaVersion: 9 }));
      const reloaded = reload();
      expect(reloaded.forecast()).toEqual(createEmptyForecast());
      expect(reloaded.draftNotice()).toContain('illisible');
      expect(reloaded.draftNotice()).toContain('champ « seed » manquant');
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      reloaded.addUserStory();
      expect(reloaded.draftNotice()).toBeNull();
    });

    it('écarte un brouillon qui n’est pas du JSON', () => {
      storage.setItem(DRAFT_KEY, '{abc');
      expect(reload().draftNotice()).toContain("ce n'est pas du JSON");
    });

    it('n’a pas de brouillon tant que la Prévision est vide, ni après « Effacer » (E01-REQ-26)', () => {
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      service.loadExample();
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).not.toBeNull();
      service.reset();
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      expect(service.forecast()).toEqual(createEmptyForecast());
    });

    it('signale un enregistrement impossible sans bloquer le calcul', () => {
      storage.failOnWrite = true;
      service.loadExample();
      TestBed.tick();
      expect(service.draftSaveError()).toContain("n'a pas pu être enregistré");
      expect(service.result()).not.toBeNull();
      storage.failOnWrite = false;
      service.setDeadline(6);
      TestBed.tick();
      expect(service.draftSaveError()).toBeNull();
    });

    it('retire l’ancien brouillon quand le nouveau ne peut pas être écrit (E01-REQ-25)', () => {
      service.loadExample();
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).not.toBeNull();
      storage.failOnWrite = true;
      service.setDeadline(7);
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      expect(service.draftSaveError()).toContain('vous ne retrouverez pas la prévision en cours');
      expect(reload().forecast()).toEqual(createEmptyForecast());
    });

    it('charge l’exemple : Must + Should, échéance 5, P50 5, P85 6, 83 % (E01-REQ-27)', () => {
      service.loadExample();
      const result = service.result()!;
      expect(service.forecast().technique).toBe('moscow');
      expect(service.forecast().userStories).toHaveLength(18);
      expect(result.targetPoints).toBe(128);
      expect(result.deadline).toBe(5);
      expect(result.monteCarlo.p50).toBe(5);
      expect(result.monteCarlo.p85).toBe(6);
      expect(result.monteCarlo.chancesWithinDeadline).toBe(0.8317);
    });
  });

  it('commence vide, avec la graine par défaut, sans résultat', () => {
    expect(service.forecast().seed).toBe(DEFAULT_SEED);
    expect(service.result()).toBeNull();
    expect(service.missingInputs()).toEqual({ backlog: true, target: true, velocity: true });
  });

  it('calcule la prévision de l’exemple, Must + Should, échéance 6', () => {
    service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    service.setTarget({ kind: 'mustShould' });
    service.setVelocityHistory(EXAMPLE_HISTORY);
    service.setDeadline(6);
    const result = service.result();
    expect(result).not.toBeNull();
    expect(result!.trials).toBe(TRIAL_COUNT);
    expect(result!.targetPoints).toBe(128);
    expect(result!.monteCarlo.p50).toBe(5);
    expect(result!.monteCarlo.p85).toBe(6);
    expect(result!.monteCarlo.chancesWithinDeadline).toBe(0.9895);
    const total = result!.monteCarlo.distribution.reduce((sum, bin) => sum + bin.share, 0);
    expect(total).toBeCloseTo(1, 10);
  });

  it('résume la cible : points, nombre d’US, part des points du backlog', () => {
    service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    service.setTarget({ kind: 'must' });
    const summary = service.targetSummary();
    expect(summary.points).toBe(81);
    expect(summary.storyCount).toBe(7);
    expect(summary.backlogPoints).toBe(183);
    expect(summary.pointsShare).toBeCloseTo(81 / 183, 10);
    expect([...summary.storyNumbers]).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('propose les cibles de chaque technique et remet la première au changement', () => {
    service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    expect(service.targetOptions().map((option) => option.target.kind)).toEqual([
      'must',
      'mustShould',
      'mustShouldCould',
      'all',
    ]);
    service.setTarget({ kind: 'all' });
    service.setTechnique('mvp');
    expect(service.forecast().target).toEqual({ kind: 'mvp' });
    expect(service.targetOptions().map((option) => option.target.kind)).toEqual(['mvp', 'all']);
    service.setTechnique('note');
    expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
  });

  it('relit les priorités au changement de technique', () => {
    service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    expect(service.backlog().errors).toEqual([]);
    service.setTechnique('mvp');
    expect(service.backlog().invalidNumbers.size).toBe(18);
  });

  it('règle N de la cible Note entre 1 et 100', () => {
    service.setTechnique('note');
    expect(service.setNoteMax(50)).toBe(true);
    expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
    expect(service.setNoteMax(150)).toBe(false);
    expect(service.setNoteMax(2.5)).toBe(false);
    expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
  });

  it('refuse une cible qui n’est pas celle de la technique', () => {
    service.setTarget({ kind: 'mvp' });
    expect(service.forecast().target).toEqual({ kind: 'must' });
  });

  it('borne l’échéance entre 2 et 20', () => {
    service.setDeadline(1);
    expect(service.forecast().deadline).toBe(2);
    service.setDeadline(25);
    expect(service.forecast().deadline).toBe(20);
  });

  it('compte les US et sprints ignorés et calcule sur les données valides', () => {
    service.replaceBacklogFromPaste('A;3;M\nB;8?;M\nC;5;M');
    service.setVelocityHistory('10; abc; 12; 11');
    expect(service.ignoredInputs()).toEqual({ userStories: 1, sprints: 1 });
    expect(service.result()!.targetPoints).toBe(8);
  });

  it('ne calcule pas avec moins de trois sprints valides', () => {
    service.replaceBacklogFromPaste('A;3;M');
    service.setVelocityHistory('20;abc;22');
    expect(service.missingInputs().velocity).toBe(true);
    expect(service.result()).toBeNull();
  });

  it('ne calcule pas une cible vide', () => {
    service.replaceBacklogFromPaste('A;3;S');
    service.setVelocityHistory('10;10;10');
    expect(service.missingInputs().target).toBe(true);
    expect(service.result()).toBeNull();
  });

  describe('édition du backlog', () => {
    it('modifie une case et inclut une US corrigée (E01-REQ-05)', () => {
      service.replaceBacklogFromPaste('A;3;M\nB;8?;M');
      service.setVelocityHistory('10;10;10');
      expect(service.result()!.targetPoints).toBe(3);
      service.updateUserStory(1, 'points', '8');
      expect(service.backlog().errors).toEqual([]);
      expect(service.result()!.targetPoints).toBe(11);
    });

    it('signale une case modifiée invalide sans la corriger (INV-11)', () => {
      service.replaceBacklogFromPaste('A;3;M');
      service.updateUserStory(0, 'priority', 'Z');
      expect(service.forecast().userStories[0].priority).toBe('Z');
      expect(service.backlog().errors).toEqual([
        { line: 1, field: 'priority', reason: 'priorité « Z » non reconnue' },
      ]);
    });

    it('ajoute une US vide, ignorée sans message (E01-REQ-06)', () => {
      service.replaceBacklogFromPaste('A;3;M');
      service.addUserStory();
      expect(service.forecast().userStories).toHaveLength(2);
      expect(service.forecast().userStories[1]).toEqual({ title: '', points: '', priority: '' });
      expect(service.backlog().errors).toEqual([]);
      expect(service.ignoredInputs().userStories).toBe(0);
    });

    it('supprime une US et recalcule (E01-REQ-07)', () => {
      service.replaceBacklogFromPaste('A;3;M\nB;5;M');
      service.setVelocityHistory('10;10;10');
      service.removeUserStory(0);
      expect(service.forecast().userStories.map((story) => story.title)).toEqual(['B']);
      expect(service.result()!.targetPoints).toBe(5);
    });

    it('ajoute à la fin ou remplace par un collage (E01-REQ-08)', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      service.appendBacklogFromPaste('Titre;Points;Priorité\nX;8?;M\nY;2;S');
      const titles = service.forecast().userStories.map((story) => story.title);
      expect(titles).toHaveLength(20);
      expect(titles.slice(-2)).toEqual(['X', 'Y']);
      expect(service.backlog().errors).toEqual([
        { line: 19, field: 'points', reason: "« 8? » n'est pas un nombre de points" },
      ]);
      service.replaceBacklogFromPaste('P;1;M\nQ;2;M');
      expect(service.forecast().userStories).toHaveLength(2);
    });
  });

  describe('comparaison des cibles', () => {
    const labels = () =>
      service.comparison()!.map((row) => `${row.target.kind}${row.target.noteMax ?? ''}`);

    beforeEach(() => {
      service.setVelocityHistory(EXAMPLE_HISTORY);
    });

    it('compare les cibles MoSCoW : points, P85 et chances (E01-REQ-20)', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      service.setDeadline(5);
      expect(labels()).toEqual(['must', 'mustShould', 'mustShouldCould', 'all']);
      const rows = service.comparison()!;
      expect(rows.map((row) => row.points)).toEqual([81, 128, 157, 183]);
      expect(rows.every((row) => row.monteCarlo !== null)).toBe(true);
      expect(rows[0].active).toBe(true);
      expect(rows[1].monteCarlo!.chancesWithinDeadline).toBe(0.8317); // « 83 % », valeur connue de la story 1
    });

    it('partage la simulation de la cible affichée', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      service.setTarget({ kind: 'mustShould' });
      const row = service.comparison()!.find((r) => r.active)!;
      expect(row.target.kind).toBe('mustShould');
      expect(row.monteCarlo!.p85).toBe(service.result()!.monteCarlo.p85);
      expect(row.monteCarlo!.chancesWithinDeadline).toBe(
        service.result()!.monteCarlo.chancesWithinDeadline,
      );
    });

    it('ne relance aucun tirage quand seuls un titre ou la ligne choisie changent', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      const before = service['simulations']();
      service.updateUserStory(0, 'title', 'SSO');
      service.setTarget({ kind: 'mustShould' });
      service.comparison();
      // Même objet : aucune simulation refaite.
      expect(service['simulations']()).toBe(before);
      service.setVelocityHistory(`${EXAMPLE_HISTORY} ; 31`);
      expect(service['simulations']()).not.toBe(before);
    });

    it('ne relance aucun tirage quand seule l’échéance change (E02-REQ-18)', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      service.setTarget({ kind: 'mustShould' });
      service.setDeadline(5);
      const before = service['simulations']();
      const result5 = service.result()!;
      const row5 = service.comparison()!.find((row) => row.active)!;
      service.setDeadline(6);
      expect(service['simulations']()).toBe(before);
      const result6 = service.result()!;
      const row6 = service.comparison()!.find((row) => row.active)!;
      expect(result5.monteCarlo.chancesWithinDeadline).toBe(0.8317);
      expect(result6.monteCarlo.chancesWithinDeadline).toBe(0.9895);
      expect(row6.monteCarlo!.chancesWithinDeadline).toBe(0.9895);
      expect(row5.monteCarlo!.chancesWithinDeadline).toBe(0.8317);
      expect(result6.gauss.chancesWithinDeadline).toBe(result6.gauss.cumulative[6]);
      expect(result6.gauss.chancesWithinDeadline).toBeGreaterThan(
        result5.gauss.chancesWithinDeadline,
      );
      // P50, P85 et distribution ne dépendent pas de l'échéance.
      expect(result6.monteCarlo.p50).toBe(result5.monteCarlo.p50);
      expect(result6.monteCarlo.p85).toBe(result5.monteCarlo.p85);
      expect(result6.monteCarlo.distribution).toEqual(result5.monteCarlo.distribution);
    });

    it('propose le MVP et tout le backlog en MVP', () => {
      service.replaceBacklogFromPaste('A;3;oui\nB;5;non');
      service.setTechnique('mvp');
      expect(labels()).toEqual(['mvp', 'all']);
    });

    it('propose 1 à 10, 25, 50, N s’il diffère, et tout le backlog en Note', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'all']);
      service.setNoteMax(60);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'notesUpTo60', 'all']);
      expect(service.comparison()!.find((row) => row.active)!.target.noteMax).toBe(60);
      service.setTarget({ kind: 'notesUpTo', noteMax: 25 });
      // Le N saisi reste dans la comparaison (E02-REQ-20).
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'notesUpTo60', 'all']);
      expect(service.comparison()![1].active).toBe(true);
    });

    it('trie la ligne du N saisi parmi 10, 25, 50 (E02-REQ-19)', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo30', 'notesUpTo50', 'all']);
      expect(service.comparison()![2].active).toBe(true);
    });

    it('garde la ligne du N saisi quand on choisit une autre ligne (E02-REQ-20)', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.setTarget({ kind: 'notesUpTo', noteMax: 10 });
      expect(labels()).toContain('notesUpTo30');
      service.setTarget({ kind: 'all' });
      expect(labels()).toContain('notesUpTo30');
      // Un N de 10, 25 ou 50 saisi ne remplace pas le N saisi gardé.
      service.setNoteMax(25);
      expect(labels()).toContain('notesUpTo30');
      // Un autre N saisi le remplace.
      service.setNoteMax(40);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo40', 'notesUpTo50', 'all']);
    });

    it('reprend le dernier N au retour sur les notes (E02-REQ-21)', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.setTarget({ kind: 'all' });
      expect(service.targetOptions()[0].target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      service.setTarget({ kind: 'notesUpTo' });
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      // Un N choisi dans la comparaison devient aussi le dernier N.
      service.setTarget({ kind: 'notesUpTo', noteMax: 50 });
      service.setTarget({ kind: 'all' });
      service.setTarget({ kind: 'notesUpTo' });
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
      // Un changement de technique propose la première cible ; au retour sur les notes, elle
      // reprend le dernier N (décision du PO du 2026-12-10).
      service.setTechnique('moscow');
      expect(service.forecast().target).toEqual({ kind: 'must' });
      service.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
    });

    it('reprend le N saisi et sa ligne après un aller-retour Note → MoSCoW → Note (E02-REQ-21)', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.setTechnique('moscow');
      service.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo30', 'notesUpTo50', 'all']);
    });

    it('repart à 10 au retour sur les notes sans N choisi', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('mvp');
      service.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
    });

    it('oublie les N quand un collage remplace le backlog (décision du PO du 2026-12-10)', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.replaceBacklogFromPaste('D;2;5\nE;3;40');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'all']);
      // Le dernier N est oublié aussi : « Tout le backlog » puis retour aux notes repart à 10.
      service.setNoteMax(30);
      service.setTarget({ kind: 'all' });
      service.replaceBacklogFromPaste('F;5;8');
      expect(service.forecast().target).toEqual({ kind: 'all' });
      service.setTarget({ kind: 'notesUpTo' });
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(labels()).not.toContain('notesUpTo30');
    });

    it('garde les N quand le collage de remplacement ne donne aucune US', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.replaceBacklogFromPaste('\n\n');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      // Un vrai nouveau backlog, lui, oublie : la ligne 30 venait seulement de la mémoire.
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
    });

    it('garde les N quand des lignes collées sont ajoutées au backlog', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.appendBacklogFromPaste('D;2;15');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      service.setTarget({ kind: 'all' });
      expect(labels()).toContain('notesUpTo30');
    });

    it('garde les N en mémoire seulement : le rechargement repart de la cible enregistrée', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.setTarget({ kind: 'notesUpTo', noteMax: 10 });
      TestBed.tick();
      // Le format Prévision ne change pas : aucun N gardé dans le brouillon.
      expect(Object.keys(JSON.parse(storage.getItem(DRAFT_KEY)!)).sort()).toEqual(
        Object.keys(createEmptyForecast()).sort(),
      );
      let reloaded = reload();
      expect(reloaded.comparison()!.map((row) => row.target.noteMax ?? 'all')).toEqual([
        10,
        25,
        50,
        'all',
      ]);
      reloaded.setNoteMax(30);
      reloaded.setTarget({ kind: 'all' });
      TestBed.tick();
      reloaded = reload();
      reloaded.setTarget({ kind: 'notesUpTo' });
      expect(reloaded.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      reloaded.setNoteMax(30);
      TestBed.tick();
      reloaded = reload();
      reloaded.setTarget({ kind: 'all' });
      reloaded.setTarget({ kind: 'notesUpTo' });
      expect(reloaded.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
    });

    it('oublie les N gardés après « Effacer » ou l’exemple', () => {
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setTechnique('note');
      service.setNoteMax(30);
      service.loadExample();
      service.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(service['comparisonTargets']().map((row) => row.target.noteMax ?? 'all')).toEqual([
        10,
        25,
        50,
        'all',
      ]);

      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setNoteMax(30);
      service.reset();
      service.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      service.setVelocityHistory(EXAMPLE_HISTORY);
      service.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'all']);
    });

    it('donne les chances Gauss de chaque ligne : Must + Should 81 % sur l’exemple (E02-REQ-13)', () => {
      service.loadExample();
      const rows = service.comparison()!;
      expect(rows.map((row) => row.target.kind)).toEqual([
        'must',
        'mustShould',
        'mustShouldCould',
        'all',
      ]);
      expect(rows.every((row) => row.gauss !== null)).toBe(true);
      const mustShould = rows[1];
      expect(mustShould.monteCarlo!.chancesWithinDeadline).toBe(0.8317);
      expect(Math.round(mustShould.gauss!.chancesWithinDeadline * 100)).toBe(81);
    });

    it('donne à la ligne affichée les chances de la carte Gauss (E02-REQ-13, INV-2)', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      for (const kind of ['must', 'mustShould', 'mustShouldCould', 'all'] as const) {
        service.setTarget({ kind });
        for (const deadline of [3, 5, 9]) {
          service.setDeadline(deadline);
          const row = service.comparison()!.find((r) => r.active)!;
          expect(row.gauss!.chancesWithinDeadline).toBe(
            service.result()!.gauss.chancesWithinDeadline,
          );
        }
      }
    });

    it('garde une cible vide sans simulation (INV-1)', () => {
      service.replaceBacklogFromPaste('A;3;M\nB;5;S');
      const could = service.comparison()!.find((row) => row.target.kind === 'mustShouldCould');
      expect(could).toMatchObject({ points: 8 });
      service.replaceBacklogFromPaste('A;3;S');
      service.setTarget({ kind: 'all' });
      const must = service.comparison()!.find((row) => row.target.kind === 'must')!;
      expect(must.points).toBe(0);
      expect(must.monteCarlo).toBeNull();
      expect(must.gauss).toBeNull();
    });

    it('rend la même comparaison pour la même Prévision (E01-REQ-20, 22)', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      const first = service.comparison();
      const other = TestBed.runInInjectionContext(() => new ForecastService());
      other.reset();
      other.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      other.setVelocityHistory(EXAMPLE_HISTORY);
      expect(other.comparison()).toEqual(first);
    });

    it('n’affiche pas de comparaison tant qu’une saisie manque', () => {
      service.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      service.setVelocityHistory('20');
      expect(service.comparison()).toBeNull();
    });

    it('calcule en moins de 500 ms le meilleur de cinq calculs, Gauss et cinq cibles compris (E01-REQ-24, E02-REQ-17)', () => {
      const notes = Array.from({ length: 40 }, (_, i) => `US ${i + 1};${(i % 8) + 1};${i * 2 + 1}`);
      service.replaceBacklogFromPaste(notes.join('\n'));
      service.setTechnique('note');
      service.setNoteMax(70);
      const durations: number[] = [];
      for (let run = 0; run < 5; run++) {
        // Un historique différent à chaque calcul : l'échéance seule ne relance plus les tirages.
        service.setVelocityHistory(`${EXAMPLE_HISTORY} ; ${20 + run}`);
        const start = performance.now();
        const rows = service.comparison()!;
        const result = service.result()!;
        durations.push(performance.now() - start);
        expect(rows).toHaveLength(5);
        expect(rows.every((row) => row.monteCarlo !== null && row.gauss !== null)).toBe(true);
        expect(result.gauss.cumulative).toHaveLength(201);
      }
      expect(Math.min(...durations)).toBeLessThanOrEqual(500);
    });
  });

  describe('loi de Gauss', () => {
    it('donne P50 5, P85 6 et 81 % en 5 sprints sur l’exemple (E02-REQ-03, 04, 09)', () => {
      service.loadExample();
      const gauss = service.result()!.gauss;
      expect(gauss.mean).toBeCloseTo(28.6, 12);
      expect(gauss.standardDeviation).toBeCloseTo(7.6333, 4);
      expect(gauss.p50).toBe(5);
      expect(gauss.p85).toBe(6);
      expect(gauss.chancesWithinDeadline).toBeCloseTo(0.8102, 4);
    });

    it('reste à 2 sprints au plus du P85 Monte Carlo pour chaque cible MoSCoW (E02-REQ-16)', () => {
      service.loadExample();
      for (const kind of ['must', 'mustShould', 'mustShouldCould', 'all'] as const) {
        service.setTarget({ kind });
        const { monteCarlo, gauss } = service.result()!;
        expect(Math.abs(gauss.p85 - monteCarlo.p85)).toBeLessThanOrEqual(2);
      }
    });

    it('ne dépend pas de la graine (E02-REQ-08, INV-2)', () => {
      service.loadExample();
      service['update']({ seed: 1 });
      const first = service.result()!;
      service['update']({ seed: 2 });
      const second = service.result()!;
      expect(second.monteCarlo.distribution).not.toEqual(first.monteCarlo.distribution);
      expect(second.gauss).toEqual(first.gauss);
    });

    it('dit le plafond sans exception (E02-REQ-06)', () => {
      service.replaceBacklogFromPaste('Énorme;1000;M');
      service.setVelocityHistory('1 ; 1 ; 2');
      const gauss = service.result()!.gauss;
      expect(gauss.p50).toBe(200);
      expect(gauss.p85).toBe(200);
      expect(gauss.chancesWithinDeadline).toBe(0);
      expect(gauss.beyondCap).toBeGreaterThan(0);
      expect(gauss.p50Capped).toBe(1);
      expect(gauss.p85Capped).toBe(1);
    });

    it('reconnaît des vélocités égales décimales, comme Monte Carlo (E02-REQ-05)', () => {
      service.replaceBacklogFromPaste('Cible;33;M');
      service.setVelocityHistory('3,3 ; 3,3 ; 3,3');
      service.setDeadline(10);
      const result = service.result()!;
      expect(result.gauss.standardDeviation).toBe(0);
      expect(result.gauss.p50).toBe(10);
      expect(result.gauss.p85).toBe(10);
      expect(result.gauss.chancesWithinDeadline).toBe(1);
      expect(result.monteCarlo.p50).toBe(10);
      expect(result.monteCarlo.p85).toBe(10);
      expect(result.monteCarlo.chancesWithinDeadline).toBe(1);
    });
  });

  describe('futurs de l’aide', () => {
    /** Chaque futur atteint les points de la cible, et pas avant son dernier sprint. */
    function expectFuturesReach(targetPoints: number): void {
      const futures = service.illustrativeFutures();
      expect(futures).not.toBeNull();
      expect(futures!.length).toBe(ILLUSTRATIVE_FUTURES);
      for (const future of futures!) {
        const total = future.reduce((sum, v) => sum + v, 0);
        expect(total).toBeGreaterThanOrEqual(targetPoints);
        expect(total - future[future.length - 1]).toBeLessThan(targetPoints);
      }
    }

    it('suivent la cible affichée, y compris choisie dans la comparaison (E01-REQ-28)', () => {
      service.loadExample();
      expect(service.result()!.targetPoints).toBe(128);
      expectFuturesReach(128);
      service.setTarget({ kind: 'all' });
      expect(service.result()!.targetPoints).toBe(183);
      expectFuturesReach(183);
      service.setTarget({ kind: 'must' });
      expectFuturesReach(81);
    });
  });
});
