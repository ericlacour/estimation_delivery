import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  DEFAULT_NOTE_MAX,
  DEFAULT_SEED,
  DEFAULT_TEAM,
  ILLUSTRATIVE_FUTURES,
  Forecast,
  MAX_SPRINTS,
  TRIAL_COUNT,
  DEADLINE_MAX,
  TeamComposition,
  announcementOf,
  createEmptyForecast,
  createExampleForecast,
  localIsoDate,
  parseForecast,
  parseForecastText,
} from '../model';
import { DRAFT_KEY, DRAFT_STORAGE } from './draft-storage';
import { SimulationInputs, compareToAnnouncement, forecastResultOf } from './forecast-calculation';
import { ForecastStore } from './forecast-store';
import { ForecastService } from './forecast.service';

/**
 * Prévision au format d'une version d'avant la v6 : sans les champs `removed`, US sans marque
 * « réalisée », ni sprints sans livraison, ni annonce.
 */
function legacyDraft(
  forecast: Forecast,
  schemaVersion: number,
  removed: readonly string[],
): Record<string, unknown> {
  const legacy: Record<string, unknown> = {
    ...forecast,
    schemaVersion,
    userStories: forecast.userStories.map(({ title, points, priority }) => ({
      title,
      points,
      priority,
    })),
  };
  for (const key of [...removed, 'sprintsWithoutDelivery', 'sprintDetails', 'announcement']) {
    delete legacy[key];
  }
  return legacy;
}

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

describe('ForecastStore et ForecastService', () => {
  let store: ForecastStore;
  let service: ForecastService;
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: storage }] });
    store = TestBed.inject(ForecastStore);
    service = TestBed.inject(ForecastService);
  });

  /** Nouveaux store et service sur le même stockage, comme après un rechargement de la page. */
  function reload(): { store: ForecastStore; service: ForecastService } {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: storage }] });
    return { store: TestBed.inject(ForecastStore), service: TestBed.inject(ForecastService) };
  }

  describe('brouillon local', () => {
    it('enregistre la Prévision et la restitue au rechargement (E01-REQ-25)', () => {
      store.loadExample();
      store.updateUserStory(0, 'points', '13');
      TestBed.tick();
      const saved = JSON.parse(storage.getItem(DRAFT_KEY)!);
      expect(parseForecast(saved)).toEqual({ ok: true, forecast: service.forecast() });
      expect(saved.userStories[0].points).toBe('13');
      const result = service.result();
      const reloaded = reload();
      expect(reloaded.service.forecast()).toEqual(service.forecast());
      expect(reloaded.service.result()).toEqual(result);
      expect(reloaded.service.draftNotice()).toBeNull();
    });

    it('écarte un brouillon hors schéma, avec sa raison (INV-9)', () => {
      storage.setItem(DRAFT_KEY, JSON.stringify({ schemaVersion: 2, seed: 1 }));
      const reloaded = reload();
      expect(reloaded.service.forecast()).toEqual(createEmptyForecast());
      expect(reloaded.service.draftNotice()).toBe(
        'Le brouillon enregistré était illisible et a été écarté : champ « exportedAt » manquant.',
      );
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      reloaded.store.addUserStory();
      expect(reloaded.service.draftNotice()).toBeNull();
    });

    it('écarte un brouillon v1 hors schéma (INV-9)', () => {
      storage.setItem(DRAFT_KEY, JSON.stringify({ schemaVersion: 1 }));
      const reloaded = reload();
      expect(reloaded.service.draftNotice()).toContain('illisible et a été écarté');
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
    });

    describe('brouillon d’une version plus récente (E05-REQ-12, 13)', () => {
      const NEWER = '{"schemaVersion":10,"futur":{"champ":[1,2,3]}}';
      const NOTICE =
        "Le brouillon enregistré vient d'une version plus récente de l'outil (version 10) : il est gardé, mais cette version ne sait pas le lire. Votre première saisie le remplacera.";

      it('le garde tel quel au démarrage, avec un message, et démarre vide', () => {
        storage.setItem(DRAFT_KEY, NEWER);
        const reloaded = reload();
        TestBed.tick();
        expect(reloaded.service.forecast()).toEqual(createEmptyForecast());
        expect(reloaded.service.draftNotice()).toBe(NOTICE);
        expect(storage.getItem(DRAFT_KEY)).toBe(NEWER);
        expect(reloaded.service.draftSaveError()).toBeNull();
        // Tant que rien n'a changé, un nouveau rechargement redonne le même message.
        const again = reload();
        TestBed.tick();
        expect(again.service.draftNotice()).toBe(NOTICE);
        expect(storage.getItem(DRAFT_KEY)).toBe(NEWER);
      });

      it('le remplace par la Prévision à la première mutation', () => {
        storage.setItem(DRAFT_KEY, NEWER);
        const reloaded = reload();
        TestBed.tick();
        reloaded.store.setVelocityHistory('20;22;24');
        expect(reloaded.service.draftNotice()).toBeNull();
        TestBed.tick();
        expect(JSON.parse(storage.getItem(DRAFT_KEY)!)).toEqual(reloaded.service.forecast());
      });

      it('le remplace par la Prévision chargée (exemple, import)', () => {
        storage.setItem(DRAFT_KEY, NEWER);
        const reloaded = reload();
        TestBed.tick();
        reloaded.store.loadExample();
        TestBed.tick();
        expect(JSON.parse(storage.getItem(DRAFT_KEY)!)).toEqual(createExampleForecast());
      });

      it('le retire par « Effacer »', () => {
        storage.setItem(DRAFT_KEY, NEWER);
        const reloaded = reload();
        TestBed.tick();
        reloaded.store.reset();
        expect(reloaded.service.draftNotice()).toBeNull();
        TestBed.tick();
        expect(storage.getItem(DRAFT_KEY)).toBeNull();
      });

      it('le garde quand une mutation est sans effet', () => {
        storage.setItem(DRAFT_KEY, NEWER);
        const reloaded = reload();
        TestBed.tick();
        reloaded.store.updateUserStory(0, 'title', 'Login');
        reloaded.store.refuseImport('ce n’est pas du JSON');
        reloaded.store.replaceBacklogFromPaste('Titre;Points;Priorité');
        reloaded.store.setDeadline(reloaded.service.forecast().deadline);
        reloaded.store.setRunStart(0);
        reloaded.store.setRunEnd(0);
        reloaded.store.setFeedback(0);
        TestBed.tick();
        expect(storage.getItem(DRAFT_KEY)).toBe(NEWER);
        expect(reloaded.service.draftNotice()).toBe(NOTICE);
      });
    });

    it('convertit un brouillon v1 en v9 au démarrage, mêmes saisies et même graine (INV-10)', () => {
      const v1 = legacyDraft(createExampleForecast(), 1, [
        'exportedAt',
        'trials',
        'runStartPercent',
        'runEndPercent',
        'feedbackPerReview',
        'team',
      ]);
      storage.setItem(DRAFT_KEY, JSON.stringify(v1));
      const reloaded = reload();
      expect(reloaded.service.draftNotice()).toBeNull();
      expect(reloaded.service.forecast()).toEqual(createExampleForecast());
      TestBed.tick();
      expect(JSON.parse(storage.getItem(DRAFT_KEY)!).schemaVersion).toBe(9);
    });

    it('convertit un brouillon v2 en v9, run et feedback à zéro : mêmes chiffres (E03-REQ-23, INV-10)', () => {
      store.loadExample();
      const expected = { result: service.result(), comparison: service.comparison() };
      const v2 = legacyDraft(createExampleForecast(), 2, [
        'runStartPercent',
        'runEndPercent',
        'feedbackPerReview',
        'team',
      ]);
      storage.setItem(DRAFT_KEY, JSON.stringify(v2));
      const reloaded = reload();
      expect(reloaded.service.draftNotice()).toBeNull();
      expect(reloaded.service.forecast()).toEqual(createExampleForecast());
      expect(reloaded.service.result()).toEqual(expected.result);
      expect(reloaded.service.comparison()).toEqual(expected.comparison);
      expect(reloaded.service.result()!.monteCarlo).toMatchObject({
        p50: 5,
        p85: 6,
        chancesWithinDeadline: 0.8317,
      });
      TestBed.tick();
      expect(JSON.parse(storage.getItem(DRAFT_KEY)!)).toMatchObject({
        schemaVersion: 9,
        runStartPercent: 0,
        runEndPercent: 0,
        feedbackPerReview: 0,
      });
    });

    it('restitue le run et le feedback au rechargement, avec les mêmes chiffres (E03-REQ-04, INV-7)', () => {
      store.loadExample();
      store.setRunStart(10);
      store.setRunEnd(30);
      store.setFeedback(1.5);
      TestBed.tick();
      const result = service.result();
      const comparison = service.comparison();
      const reloaded = reload();
      expect(reloaded.service.forecast()).toMatchObject({
        runStartPercent: 10,
        runEndPercent: 30,
        feedbackPerReview: 1.5,
      });
      expect(reloaded.service.result()).toEqual(result);
      expect(reloaded.service.comparison()).toEqual(comparison);
    });

    it('relit le brouillon v1 du contrat comme son import : même Prévision, mêmes résultats (E05-REQ-11)', () => {
      const text = readFileSync(
        join(resolve(process.cwd(), '..', 'contract'), 'examples', 'valide-moscow.json'),
        'utf8',
      );
      const imported = parseForecastText(text);
      expect(imported.ok).toBe(true);
      store.load(imported.ok ? imported.forecast : createEmptyForecast());
      const result = service.result();
      storage.setItem(DRAFT_KEY, text);
      const reloaded = reload();
      expect(reloaded.service.draftNotice()).toBeNull();
      expect(reloaded.service.forecast()).toEqual(imported.ok && imported.forecast);
      expect(reloaded.service.forecast().schemaVersion).toBe(9);
      expect(reloaded.service.result()).toEqual(result);
    });

    it('convertit un brouillon v3 en MVP en MoSCoW, avec le message, jusqu’à la première saisie (E08-REQ-09 à 11)', () => {
      const text = readFileSync(
        join(resolve(process.cwd(), '..', 'contract'), 'examples', 'valide-v3-mvp.json'),
        'utf8',
      );
      storage.setItem(DRAFT_KEY, text);
      const reloaded = reload();
      expect(reloaded.service.forecast()).toMatchObject({
        schemaVersion: 9,
        technique: 'moscow',
        target: { kind: 'must' },
      });
      expect(reloaded.service.draftNotice()).toContain('Cette prévision était en MVP');
      TestBed.tick();
      // Le brouillon est réécrit en v9 : le message ne revient pas au rechargement suivant.
      expect(JSON.parse(storage.getItem(DRAFT_KEY)!)).toMatchObject({
        schemaVersion: 9,
        technique: 'moscow',
      });
      expect(reloaded.service.draftNotice()).toContain('Cette prévision était en MVP');
      reloaded.store.setDeadline(6);
      expect(reloaded.service.draftNotice()).toBeNull();
      expect(reload().service.draftNotice()).toBeNull();
    });

    it('écarte un brouillon qui n’est pas du JSON', () => {
      storage.setItem(DRAFT_KEY, '{abc');
      expect(reload().service.draftNotice()).toContain("ce n'est pas du JSON");
    });

    it('n’a pas de brouillon tant que la Prévision est vide, ni après « Effacer » (E01-REQ-26)', () => {
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      store.loadExample();
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).not.toBeNull();
      store.reset();
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      expect(service.forecast()).toEqual(createEmptyForecast());
    });

    it('signale un enregistrement impossible sans bloquer le calcul', () => {
      storage.failOnWrite = true;
      store.loadExample();
      TestBed.tick();
      expect(service.draftSaveError()).toContain("n'a pas pu être enregistré");
      expect(service.result()).not.toBeNull();
      storage.failOnWrite = false;
      store.setDeadline(6);
      TestBed.tick();
      expect(service.draftSaveError()).toBeNull();
    });

    it('retire l’ancien brouillon quand le nouveau ne peut pas être écrit (E01-REQ-25)', () => {
      store.loadExample();
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).not.toBeNull();
      storage.failOnWrite = true;
      store.setDeadline(7);
      TestBed.tick();
      expect(storage.getItem(DRAFT_KEY)).toBeNull();
      expect(service.draftSaveError()).toContain('vous ne retrouverez pas la prévision en cours');
      expect(reload().service.forecast()).toEqual(createEmptyForecast());
    });

    it('charge l’exemple : Must + Should, échéance 5, P50 5, P85 6, 83 % (E01-REQ-27)', () => {
      store.loadExample();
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

  describe('réimport (E05)', () => {
    /** `contract/examples/valide-moscow.json`, au format v1. */
    const V1_MOSCOW = {
      schemaVersion: 1,
      seed: 20261208,
      technique: 'moscow',
      userStories: [
        { title: 'Connexion SSO', points: '8', priority: 'M' },
        { title: 'Calcul P50 / P85', points: '13', priority: 'Must' },
        { title: 'Export PDF du rapport', points: '8?', priority: 'S' },
        { title: 'Mode sombre', points: '2,5', priority: 'C' },
      ],
      target: { kind: 'mustShould' },
      velocityHistory: '28 ; 35 ; 22 ; abc ; 31',
      deadline: 6,
    };

    it('donne à la Prévision v1 convertie le même Résultat que l’originale (E05-REQ-10, INV-10)', () => {
      const parsed = parseForecast(V1_MOSCOW);
      expect(parsed.ok).toBe(true);
      const converted = (parsed as { forecast: Forecast }).forecast;
      // L'originale, telle qu'un export v2 l'écrirait : mêmes saisies et même graine.
      const original: Forecast = {
        ...createEmptyForecast(),
        ...V1_MOSCOW,
        schemaVersion: 9,
        exportedAt: '2026-12-10',
        technique: 'moscow',
        target: { kind: 'mustShould' },
        userStories: V1_MOSCOW.userStories.map((story) => ({
          ...story,
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        })),
      };
      store.load(original);
      const expected = { result: service.result(), comparison: service.comparison() };
      expect(expected.result).not.toBeNull();
      store.reset();
      store.load(converted);
      expect(service.forecast()).toEqual({ ...original, exportedAt: null });
      expect(service.result()).toEqual(expected.result);
      expect(service.comparison()).toEqual(expected.comparison);
    });

    it('affiche le message de conversion d’un import jusqu’à la première saisie (E08-REQ-11)', () => {
      store.load(createExampleForecast(), 'Converti.');
      expect(service.draftNotice()).toBe('Converti.');
      store.setDeadline(createExampleForecast().deadline);
      expect(service.draftNotice()).toBe('Converti.');
      store.setDeadline(7);
      expect(service.draftNotice()).toBeNull();
      store.load(createExampleForecast());
      expect(service.draftNotice()).toBeNull();
    });

    it('garde le refus d’import jusqu’au prochain changement, sans toucher la Prévision ni le brouillon (E05-REQ-08)', () => {
      store.loadExample();
      TestBed.tick();
      const draft = storage.getItem(DRAFT_KEY);
      const forecast = service.forecast();
      store.refuseImport("ce n'est pas du JSON");
      TestBed.tick();
      const first = service.importRefusal();
      expect(first?.reason).toBe("ce n'est pas du JSON");
      store.refuseImport("ce n'est pas du JSON");
      expect(service.importRefusal()?.reason).toBe("ce n'est pas du JSON");
      expect(service.importRefusal()?.id).not.toBe(first?.id);
      expect(service.forecast()).toBe(forecast);
      expect(storage.getItem(DRAFT_KEY)).toBe(draft);
      store.setDeadline(7);
      expect(service.importRefusal()).toBeNull();
      store.refuseImport('champ « seed » manquant');
      store.load(createExampleForecast());
      expect(service.importRefusal()).toBeNull();
      store.refuseImport('champ « seed » manquant');
      store.reset();
      expect(service.importRefusal()).toBeNull();
    });
  });

  it('n’expose aucune méthode qui modifie la Prévision dans le service (AD-11)', () => {
    expect(Object.getOwnPropertyNames(ForecastService.prototype)).toEqual(['constructor']);
    for (const [name, value] of Object.entries(service)) {
      // Ni store exposé, ni mutation relayée par un champ : seulement des signaux en lecture.
      expect(value instanceof ForecastStore, name).toBe(false);
      if (typeof value === 'function') {
        expect(isSignal(value), name).toBe(true);
        expect('set' in value || 'update' in value, name).toBe(false);
      }
    }
  });

  it('commence vide, avec la graine par défaut, sans résultat', () => {
    expect(service.forecast().seed).toBe(DEFAULT_SEED);
    expect(service.result()).toBeNull();
    expect(service.missingInputs()).toEqual({
      backlog: true,
      target: true,
      targetHasStories: false,
      velocity: true,
    });
  });

  it('calcule la prévision de l’exemple, Must + Should, échéance 6', () => {
    store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    store.setTarget({ kind: 'mustShould' });
    store.setVelocityHistory(EXAMPLE_HISTORY);
    store.setDeadline(6);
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
    store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    store.setTarget({ kind: 'must' });
    const summary = service.targetSummary();
    expect(summary.points).toBe(81);
    expect(summary.storyCount).toBe(7);
    expect(summary.backlogPoints).toBe(183);
    expect(summary.pointsShare).toBeCloseTo(81 / 183, 10);
    expect([...summary.storyNumbers]).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('propose les cibles de chaque technique et remet la première au changement', () => {
    store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    expect(service.targetOptions().map((option) => option.target.kind)).toEqual([
      'must',
      'mustShould',
      'mustShouldCould',
      'all',
    ]);
    store.setTarget({ kind: 'all' });
    store.setTechnique('jira');
    expect(service.forecast().target).toEqual({ kind: 'critical' });
    expect(service.targetOptions().map((option) => option.target.kind)).toEqual([
      'critical',
      'upToHigh',
      'upToMedium',
      'upToLow',
      'all',
    ]);
    store.setTechnique('note');
    expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
  });

  it('relit les priorités au changement de technique', () => {
    store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
    expect(service.backlog().errors).toEqual([]);
    store.setTechnique('jira');
    expect(service.backlog().invalidNumbers.size).toBe(18);
  });

  it('règle N de la cible Note entre 1 et 100', () => {
    store.setTechnique('note');
    expect(store.setNoteMax(50)).toBe(true);
    expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
    expect(store.setNoteMax(150)).toBe(false);
    expect(store.setNoteMax(2.5)).toBe(false);
    expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
  });

  it('refuse une cible qui n’est pas celle de la technique', () => {
    store.setTarget({ kind: 'critical' });
    expect(service.forecast().target).toEqual({ kind: 'must' });
  });

  it('borne l’échéance entre 2 et 20', () => {
    store.setDeadline(1);
    expect(service.forecast().deadline).toBe(2);
    store.setDeadline(25);
    expect(service.forecast().deadline).toBe(20);
  });

  it('compte les US et sprints ignorés et calcule sur les données valides', () => {
    store.replaceBacklogFromPaste('A;3;M\nB;8?;M\nC;5;M');
    store.setVelocityHistory('10; abc; 12; 11');
    expect(service.ignoredInputs()).toEqual({ userStories: 1, sprints: 1 });
    expect(service.result()!.targetPoints).toBe(8);
  });

  it('ne calcule pas avec moins de trois sprints valides', () => {
    store.replaceBacklogFromPaste('A;3;M');
    store.setVelocityHistory('20;abc;22');
    expect(service.missingInputs().velocity).toBe(true);
    expect(service.result()).toBeNull();
  });

  it('ne calcule pas une cible vide', () => {
    store.replaceBacklogFromPaste('A;3;S');
    store.setVelocityHistory('10;10;10');
    expect(service.missingInputs().target).toBe(true);
    expect(service.missingInputs().targetHasStories).toBe(false);
    expect(service.result()).toBeNull();
  });

  it('compte une US à 0 point dans la cible et dans son nombre d’US (E08-REQ-15)', () => {
    store.replaceBacklogFromPaste('Revue;0;M\nLogin;5;M\nExport;3;S');
    store.setVelocityHistory('10;10;10');
    expect(service.backlog().errors).toEqual([]);
    expect(service.targetSummary().storyCount).toBe(2);
    expect(service.targetSummary().points).toBe(5);
    expect(service.result()!.targetPoints).toBe(5);
  });

  it('ignore une US à points négatifs, en disant pourquoi (E08-REQ-16, INV-11)', () => {
    store.replaceBacklogFromPaste('Login;5;M\nBug;-1;M');
    store.setVelocityHistory('10;10;10');
    expect(service.backlog().errors).toEqual([
      { line: 2, field: 'points', reason: '« -1 » : les points ne peuvent pas être négatifs' },
    ]);
    expect(service.ignoredInputs().userStories).toBe(1);
    expect(service.result()!.targetPoints).toBe(5);
  });

  it('ne calcule pas une cible qui ne compte que des US à 0 point, avec son message (E08-REQ-17, INV-1)', () => {
    store.replaceBacklogFromPaste('Revue;0;M\nDémo;0;M\nExport;3;S');
    store.setVelocityHistory('10;10;10');
    expect(service.missingInputs()).toEqual({
      backlog: false,
      target: true,
      targetHasStories: true,
      velocity: false,
    });
    expect(service.result()).toBeNull();
    // Une fois une cible à points choisie, la ligne des Must ne donne ni P85 ni chances (INV-1).
    store.setTarget({ kind: 'mustShould' });
    expect(service.result()!.targetPoints).toBe(3);
    const must = service.comparison()!.find((row) => row.target.kind === 'must')!;
    expect([must.points, must.storyCount, must.monteCarlo, must.gauss]).toEqual([0, 2, null, null]);
  });

  describe('édition du backlog', () => {
    it('modifie une case et inclut une US corrigée (E01-REQ-05)', () => {
      store.replaceBacklogFromPaste('A;3;M\nB;8?;M');
      store.setVelocityHistory('10;10;10');
      expect(service.result()!.targetPoints).toBe(3);
      store.updateUserStory(1, 'points', '8');
      expect(service.backlog().errors).toEqual([]);
      expect(service.result()!.targetPoints).toBe(11);
    });

    it('signale une case modifiée invalide sans la corriger (INV-11)', () => {
      store.replaceBacklogFromPaste('A;3;M');
      store.updateUserStory(0, 'priority', 'Z');
      expect(service.forecast().userStories[0].priority).toBe('Z');
      expect(service.backlog().errors).toEqual([
        { line: 1, field: 'priority', reason: 'priorité « Z » non reconnue' },
      ]);
    });

    it('ajoute une US vide, ignorée sans message (E01-REQ-06)', () => {
      store.replaceBacklogFromPaste('A;3;M');
      store.addUserStory();
      expect(service.forecast().userStories).toHaveLength(2);
      expect(service.forecast().userStories[1]).toEqual({
        title: '',
        points: '',
        priority: '',
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      });
      expect(service.backlog().errors).toEqual([]);
      expect(service.ignoredInputs().userStories).toBe(0);
    });

    it('supprime une US et recalcule (E01-REQ-07)', () => {
      store.replaceBacklogFromPaste('A;3;M\nB;5;M');
      store.setVelocityHistory('10;10;10');
      store.removeUserStory(0);
      expect(service.forecast().userStories.map((story) => story.title)).toEqual(['B']);
      expect(service.result()!.targetPoints).toBe(5);
    });

    it('ajoute à la fin ou remplace par un collage (E01-REQ-08)', () => {
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      store.appendBacklogFromPaste('Titre;Points;Priorité\nX;8?;M\nY;2;S');
      const titles = service.forecast().userStories.map((story) => story.title);
      expect(titles).toHaveLength(20);
      expect(titles.slice(-2)).toEqual(['X', 'Y']);
      expect(service.backlog().errors).toEqual([
        { line: 19, field: 'points', reason: "« 8? » n'est pas un nombre de points" },
      ]);
      store.replaceBacklogFromPaste('P;1;M\nQ;2;M');
      expect(service.forecast().userStories).toHaveLength(2);
    });
  });

  describe('comparaison des cibles', () => {
    const labels = () =>
      service.comparison()!.map((row) => `${row.target.kind}${row.target.noteMax ?? ''}`);

    beforeEach(() => {
      store.setVelocityHistory(EXAMPLE_HISTORY);
    });

    it('compare les cibles MoSCoW : points, P85 et chances (E01-REQ-20)', () => {
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      store.setDeadline(5);
      expect(labels()).toEqual(['must', 'mustShould', 'mustShouldCould', 'all']);
      const rows = service.comparison()!;
      expect(rows.map((row) => row.points)).toEqual([81, 128, 157, 183]);
      expect(rows.every((row) => row.monteCarlo !== null)).toBe(true);
      expect(rows[0].active).toBe(true);
      expect(rows[1].monteCarlo!.chancesWithinDeadline).toBe(0.8317); // « 83 % », valeur connue de la story 1
    });

    it('partage la simulation de la cible affichée', () => {
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      store.setTarget({ kind: 'mustShould' });
      const row = service.comparison()!.find((r) => r.active)!;
      expect(row.target.kind).toBe('mustShould');
      expect(row.monteCarlo!.p85).toBe(service.result()!.monteCarlo.p85);
      expect(row.monteCarlo!.chancesWithinDeadline).toBe(
        service.result()!.monteCarlo.chancesWithinDeadline,
      );
    });

    it('ne relance aucun tirage quand seuls un titre ou la ligne choisie changent', () => {
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      const before = service['simulations']();
      store.updateUserStory(0, 'title', 'SSO');
      store.setTarget({ kind: 'mustShould' });
      service.comparison();
      // Même objet : aucune simulation refaite.
      expect(service['simulations']()).toBe(before);
      store.setVelocityHistory(`${EXAMPLE_HISTORY} ; 31`);
      expect(service['simulations']()).not.toBe(before);
    });

    it('ne relance aucun tirage quand seule l’échéance change (E02-REQ-18)', () => {
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      store.setTarget({ kind: 'mustShould' });
      store.setDeadline(5);
      const before = service['simulations']();
      const result5 = service.result()!;
      const row5 = service.comparison()!.find((row) => row.active)!;
      store.setDeadline(6);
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

    it('compare les cinq cibles cumulées en Prio Jira, de Critique à tout le backlog (E08-REQ-05, 06)', () => {
      store.replaceBacklogFromPaste(
        'A;3;critique\nB;5;HAUTE\nC;8;Moyenne\nD;2;faible\nE;1;Mineure\nF;13;Bloquante',
      );
      store.setTechnique('jira');
      store.setVelocityHistory('6 ; 8 ; 5 ; 7');
      expect(labels()).toEqual(['critical', 'upToHigh', 'upToMedium', 'upToLow', 'all']);
      expect(service.comparison()!.map((row) => row.points)).toEqual([3, 8, 16, 18, 19]);
      expect(service.comparison()![0].active).toBe(true);
      // La priorité inconnue reste ignorée, avec sa raison (E08-REQ-04).
      expect(service.backlog().errors).toEqual([
        { line: 6, field: 'priority', reason: 'priorité « Bloquante » non reconnue' },
      ]);
      expect(service.forecast().userStories[5].priority).toBe('Bloquante');
    });

    it('propose 1 à 10, 25, 50, N s’il diffère, et tout le backlog en Note', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'all']);
      store.setNoteMax(60);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'notesUpTo60', 'all']);
      expect(service.comparison()!.find((row) => row.active)!.target.noteMax).toBe(60);
      store.setTarget({ kind: 'notesUpTo', noteMax: 25 });
      // Le N saisi reste dans la comparaison (E02-REQ-20).
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'notesUpTo60', 'all']);
      expect(service.comparison()![1].active).toBe(true);
    });

    it('trie la ligne du N saisi parmi 10, 25, 50 (E02-REQ-19)', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo30', 'notesUpTo50', 'all']);
      expect(service.comparison()![2].active).toBe(true);
    });

    it('garde la ligne du N saisi quand on choisit une autre ligne (E02-REQ-20)', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.setTarget({ kind: 'notesUpTo', noteMax: 10 });
      expect(labels()).toContain('notesUpTo30');
      store.setTarget({ kind: 'all' });
      expect(labels()).toContain('notesUpTo30');
      // Un N de 10, 25 ou 50 saisi ne remplace pas le N saisi gardé.
      store.setNoteMax(25);
      expect(labels()).toContain('notesUpTo30');
      // Un autre N saisi le remplace.
      store.setNoteMax(40);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo40', 'notesUpTo50', 'all']);
    });

    it('reprend le dernier N au retour sur les notes (E02-REQ-21)', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.setTarget({ kind: 'all' });
      expect(service.targetOptions()[0].target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      store.setTarget({ kind: 'notesUpTo' });
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      // Un N choisi dans la comparaison devient aussi le dernier N.
      store.setTarget({ kind: 'notesUpTo', noteMax: 50 });
      store.setTarget({ kind: 'all' });
      store.setTarget({ kind: 'notesUpTo' });
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
      // Un changement de technique propose la première cible ; au retour sur les notes, elle
      // reprend le dernier N (décision du PO du 2026-12-10).
      store.setTechnique('moscow');
      expect(service.forecast().target).toEqual({ kind: 'must' });
      store.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 50 });
    });

    it('reprend le N saisi et sa ligne après un aller-retour Note → MoSCoW → Note (E02-REQ-21)', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.setTechnique('moscow');
      store.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo30', 'notesUpTo50', 'all']);
    });

    it('repart à 10 au retour sur les notes sans N choisi', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('jira');
      store.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
    });

    it('oublie les N quand un collage remplace le backlog (décision du PO du 2026-12-10)', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.replaceBacklogFromPaste('D;2;5\nE;3;40');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'all']);
      // Le dernier N est oublié aussi : « Tout le backlog » puis retour aux notes repart à 10.
      store.setNoteMax(30);
      store.setTarget({ kind: 'all' });
      store.replaceBacklogFromPaste('F;5;8');
      expect(service.forecast().target).toEqual({ kind: 'all' });
      store.setTarget({ kind: 'notesUpTo' });
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(labels()).not.toContain('notesUpTo30');
    });

    it('garde les N quand le collage de remplacement ne donne aucune US', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.replaceBacklogFromPaste('\n\n');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      // Un vrai nouveau backlog, lui, oublie : la ligne 30 venait seulement de la mémoire.
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
    });

    it('garde les N quand des lignes collées sont ajoutées au backlog', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.appendBacklogFromPaste('D;2;15');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
      store.setTarget({ kind: 'all' });
      expect(labels()).toContain('notesUpTo30');
    });

    it('garde les N en mémoire seulement : le rechargement repart de la cible enregistrée', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.setTarget({ kind: 'notesUpTo', noteMax: 10 });
      TestBed.tick();
      // Le format Prévision ne change pas : aucun N gardé dans le brouillon.
      expect(Object.keys(JSON.parse(storage.getItem(DRAFT_KEY)!)).sort()).toEqual(
        Object.keys(createEmptyForecast()).sort(),
      );
      let reloaded = reload();
      expect(reloaded.service.comparison()!.map((row) => row.target.noteMax ?? 'all')).toEqual([
        10,
        25,
        50,
        'all',
      ]);
      reloaded.store.setNoteMax(30);
      reloaded.store.setTarget({ kind: 'all' });
      TestBed.tick();
      reloaded = reload();
      reloaded.store.setTarget({ kind: 'notesUpTo' });
      expect(reloaded.service.forecast().target).toEqual({
        kind: 'notesUpTo',
        noteMax: DEFAULT_NOTE_MAX,
      });
      reloaded.store.setNoteMax(30);
      TestBed.tick();
      reloaded = reload();
      reloaded.store.setTarget({ kind: 'all' });
      reloaded.store.setTarget({ kind: 'notesUpTo' });
      expect(reloaded.service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: 30 });
    });

    it('remplace toute la Prévision par load() et remet la mémoire des N à partir de sa cible (AD-11)', () => {
      storage.setItem(DRAFT_KEY, '{abc');
      ({ store, service } = reload());
      expect(service.draftNotice()).not.toBeNull();
      const noteForecast = (noteMax: number): Forecast => ({
        ...createEmptyForecast(),
        technique: 'note',
        userStories: [
          {
            title: 'A',
            points: '3',
            priority: '5',
            done: false,
            actualPoints: null,
            feedback: false,
            addedAfterSprint: null,
          },
          {
            title: 'B',
            points: '5',
            priority: '30',
            done: false,
            actualPoints: null,
            feedback: false,
            addedAfterSprint: null,
          },
          {
            title: 'C',
            points: '8',
            priority: '80',
            done: false,
            actualPoints: null,
            feedback: false,
            addedAfterSprint: null,
          },
        ],
        velocityHistory: EXAMPLE_HISTORY,
        target: { kind: 'notesUpTo', noteMax },
      });
      store.load(noteForecast(30));
      expect(service.draftNotice()).toBeNull();
      expect(store.typedNoteMax()).toBe(30);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo30', 'notesUpTo50', 'all']);
      // N de 10, 25 ou 50 : pas de N saisi gardé, mais il devient le dernier N.
      store.load(noteForecast(25));
      expect(store.typedNoteMax()).toBeNull();
      expect(store.currentNoteMax()).toBe(25);
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'all']);
      // Sans cible « 1 à N » : plus aucun N en mémoire.
      store.load({ ...noteForecast(25), target: { kind: 'all' } });
      expect(store.typedNoteMax()).toBeNull();
      expect(store.currentNoteMax()).toBe(DEFAULT_NOTE_MAX);
    });

    it('oublie les N gardés après « Effacer » ou l’exemple', () => {
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setTechnique('note');
      store.setNoteMax(30);
      store.loadExample();
      store.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(service['comparisonTargets']().map((row) => row.target.noteMax ?? 'all')).toEqual([
        10,
        25,
        50,
        'all',
      ]);

      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setNoteMax(30);
      store.reset();
      store.replaceBacklogFromPaste('A;3;5\nB;5;30\nC;8;80');
      store.setVelocityHistory(EXAMPLE_HISTORY);
      store.setTechnique('note');
      expect(service.forecast().target).toEqual({ kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX });
      expect(labels()).toEqual(['notesUpTo10', 'notesUpTo25', 'notesUpTo50', 'all']);
    });

    it('donne les chances Gauss de chaque ligne : Must + Should 81 % sur l’exemple (E02-REQ-13)', () => {
      store.loadExample();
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
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      for (const kind of ['must', 'mustShould', 'mustShouldCould', 'all'] as const) {
        store.setTarget({ kind });
        for (const deadline of [3, 5, 9]) {
          store.setDeadline(deadline);
          const row = service.comparison()!.find((r) => r.active)!;
          expect(row.gauss!.chancesWithinDeadline).toBe(
            service.result()!.gauss.chancesWithinDeadline,
          );
        }
      }
    });

    it('garde une cible vide sans simulation (INV-1)', () => {
      store.replaceBacklogFromPaste('A;3;M\nB;5;S');
      const could = service.comparison()!.find((row) => row.target.kind === 'mustShouldCould');
      expect(could).toMatchObject({ points: 8 });
      store.replaceBacklogFromPaste('A;3;S');
      store.setTarget({ kind: 'all' });
      const must = service.comparison()!.find((row) => row.target.kind === 'must')!;
      expect(must.points).toBe(0);
      expect(must.monteCarlo).toBeNull();
      expect(must.gauss).toBeNull();
    });

    it('rend la même comparaison pour la même Prévision (E01-REQ-20, 22)', () => {
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      const first = service.comparison();
      // Nouveaux store et service, sur un autre stockage.
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: DRAFT_STORAGE, useValue: new MemoryStorage() }],
      });
      const other = {
        store: TestBed.inject(ForecastStore),
        service: TestBed.inject(ForecastService),
      };
      other.store.reset();
      other.store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      other.store.setVelocityHistory(EXAMPLE_HISTORY);
      expect(other.service).not.toBe(service);
      expect(other.service.comparison()).toEqual(first);
    });

    it('n’affiche pas de comparaison tant qu’une saisie manque', () => {
      store.replaceBacklogFromPaste(EXAMPLE_MOSCOW);
      store.setVelocityHistory('20');
      expect(service.comparison()).toBeNull();
    });

    it('calcule en moins de 500 ms le meilleur de cinq calculs, Gauss et cinq cibles compris (E01-REQ-24, E02-REQ-17)', () => {
      const notes = Array.from({ length: 40 }, (_, i) => `US ${i + 1};${(i % 8) + 1};${i * 2 + 1}`);
      store.replaceBacklogFromPaste(notes.join('\n'));
      store.setTechnique('note');
      store.setNoteMax(70);
      const durations: number[] = [];
      for (let run = 0; run < 5; run++) {
        // Un historique différent à chaque calcul : l'échéance seule ne relance plus les tirages.
        store.setVelocityHistory(`${EXAMPLE_HISTORY} ; ${20 + run}`);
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

  describe('run et feedback (E03)', () => {
    it('règle les trois curseurs, ramenés au cran le plus proche dans leurs bornes (E03-REQ-01 à 03)', () => {
      expect(service.forecast()).toMatchObject({
        runStartPercent: 0,
        runEndPercent: 0,
        feedbackPerReview: 0,
      });
      store.setRunStart(12);
      store.setRunEnd(58);
      store.setFeedback(1.3);
      expect(service.forecast()).toMatchObject({
        runStartPercent: 10,
        runEndPercent: 60,
        feedbackPerReview: 1.5,
      });
      store.setRunStart(45);
      store.setRunEnd(-5);
      store.setFeedback(9);
      expect(service.forecast()).toMatchObject({
        runStartPercent: 30,
        runEndPercent: 0,
        feedbackPerReview: 3,
      });
      store.setRunStart(Number.NaN);
      store.setFeedback(Number.NaN);
      expect(service.forecast()).toMatchObject({ runStartPercent: 30, feedbackPerReview: 3 });
    });

    it('retarde Monte Carlo et laisse Gauss inchangé, carte et comparaison (E03-REQ-28, INV-2)', () => {
      store.loadExample();
      const before = { result: service.result()!, comparison: service.comparison()! };
      store.setRunStart(10);
      store.setRunEnd(30);
      store.setFeedback(1);
      const result = service.result()!;
      expect(result.monteCarlo.p85).toBeGreaterThan(before.result.monteCarlo.p85);
      expect(result.gauss).toEqual(before.result.gauss);
      expect(service.comparison()!.map((row) => row.gauss)).toEqual(
        before.comparison.map((row) => row.gauss),
      );
    });

    it('donne à la ligne affichée le P85 et les chances de la carte Monte Carlo (E03-REQ-12)', () => {
      store.loadExample();
      store.setRunStart(10);
      store.setRunEnd(30);
      store.setFeedback(1);
      for (const kind of ['must', 'mustShould', 'mustShouldCould', 'all'] as const) {
        store.setTarget({ kind });
        const row = service.comparison()!.find((r) => r.active)!;
        expect(row.target.kind).toBe(kind);
        expect(row.monteCarlo!.p85, kind).toBe(service.result()!.monteCarlo.p85);
        expect(row.monteCarlo!.chancesWithinDeadline, kind).toBe(
          service.result()!.monteCarlo.chancesWithinDeadline,
        );
      }
    });

    it('relance les tirages au réglage du run ou du feedback, pas à l’échéance', () => {
      store.loadExample();
      const before = service['simulations']();
      store.setFeedback(0.5);
      const withFeedback = service['simulations']();
      expect(withFeedback).not.toBe(before);
      store.setDeadline(7);
      expect(service['simulations']()).toBe(withFeedback);
      store.setRunEnd(5);
      expect(service['simulations']()).not.toBe(withFeedback);
    });

    it('donne ce que le run et le feedback ajoutent au P85 de la cible affichée, avec la graine de la Prévision (E03-REQ-14 à 17, 19)', () => {
      store.loadExample();
      expect(service.hazardContributions()).toBeNull();
      store.setRunStart(10);
      store.setRunEnd(30);
      store.setFeedback(1);
      const contributions = service.hazardContributions()!;
      expect(contributions).toEqual({
        baseP85: 6,
        baseCappedTrials: 0,
        run: { sprints: 1, capped: false },
        feedback: { sprints: 1, capped: false },
        team: null,
        both: { sprints: 3, capped: false },
        reinforce: true,
      });
      expect(contributions.baseP85 + contributions.both!.sprints).toBe(
        service.result()!.monteCarlo.p85,
      );
      // Mêmes saisies après un rechargement : mêmes ajouts au chiffre près.
      TestBed.tick();
      const again = reload();
      expect(again.service.hazardContributions()).toEqual(contributions);
    });

    it('ne retire pas les variantes quand seules l’échéance ou la ligne choisie changent', () => {
      store.loadExample();
      store.setRunStart(10);
      store.setFeedback(1);
      service.hazardContributions();
      const variants = service['hazardVariants']();
      store.setDeadline(8);
      service.hazardContributions();
      expect(service['hazardVariants']()).toBe(variants);
      store.setTarget({ kind: 'all' });
      service.hazardContributions();
      expect(service['hazardVariants']()).not.toBe(variants);
    });

    it('donne seulement l’ajout du run quand seul le run est réglé, sans ajout à zéro (E03-REQ-14, 20)', () => {
      store.loadExample();
      store.setRunEnd(30);
      const contributions = service.hazardContributions()!;
      expect(contributions.run).not.toBeNull();
      expect(contributions.feedback).toBeNull();
      expect(contributions.both).toBeNull();
      store.setRunEnd(0);
      expect(service.hazardContributions()).toBeNull();
    });

    it('marque au plafond l’ajout d’un feedback qui empêche de livrer (E03-REQ-20)', () => {
      store.replaceBacklogFromPaste(['A;10;M', 'B;10;M', 'C;10;M', 'D;10;M'].join('\n'));
      store.setTarget({ kind: 'all' });
      store.setVelocityHistory('10; 12; 8');
      store.setFeedback(3);
      const contributions = service.hazardContributions()!;
      expect(contributions.baseCappedTrials).toBe(0);
      expect(contributions.feedback).toEqual({
        sprints: MAX_SPRINTS - contributions.baseP85,
        capped: true,
      });
      expect(service.result()!.monteCarlo.cappedTrials).toBeGreaterThan(0);
    });

    /**
     * Meilleur de cinq calculs de la technique Note (cinq cibles comparées), avec le run et le
     * feedback donnés : un historique différent à chaque calcul relance les tirages.
     */
    function bestOfFiveWithHazards(
      runStart: number,
      runEnd: number,
      feedback: number,
      team: Partial<TeamComposition> = {},
    ): number {
      const notes = Array.from({ length: 40 }, (_, i) => `US ${i + 1};${(i % 8) + 1};${i * 2 + 1}`);
      store.replaceBacklogFromPaste(notes.join('\n'));
      store.setTechnique('note');
      store.setNoteMax(70);
      store.setRunStart(runStart);
      store.setRunEnd(runEnd);
      store.setFeedback(feedback);
      store.setTeam(team);
      const durations: number[] = [];
      for (let run = 0; run < 5; run++) {
        store.setVelocityHistory(`${EXAMPLE_HISTORY} ; ${20 + run}`);
        const start = performance.now();
        const rows = service.comparison()!;
        const result = service.result()!;
        // Ajouts au P85 compris : trois variantes de la cible affichée (story 3.2).
        const contributions = service.hazardContributions()!;
        durations.push(performance.now() - start);
        expect(contributions.both).not.toBeNull();
        expect(rows).toHaveLength(5);
        expect(rows.every((row) => row.monteCarlo !== null && row.gauss !== null)).toBe(true);
        expect(result.monteCarlo.p85).toBeGreaterThan(0);
      }
      return Math.min(...durations);
    }

    // Décision du PO du 2026-12-11 : 500 ms dans un cas réaliste où les cibles finissent, 1 500 ms
    // curseurs au maximum, où presque tous les tirages vont jusqu'au plafond de 200 sprints.
    // Chaque test lance cinq calculs : son délai couvre les cinq au seuil, plus une marge, au-delà
    // des 5 s de Vitest par défaut. C'est le meilleur des cinq qui est comparé au seuil.
    it('calcule en moins de 500 ms le meilleur de cinq calculs, run 20 → 40 % et feedback 2, technique Note et cinq cibles, ajouts compris (E03-REQ-27)', () => {
      expect(bestOfFiveWithHazards(20, 40, 2)).toBeLessThanOrEqual(500);
    }, 10_000);

    it('calcule en moins de 1 500 ms le meilleur de cinq calculs, run et feedback au maximum, technique Note et cinq cibles, ajouts compris (E03-REQ-27)', () => {
      expect(bestOfFiveWithHazards(30, 60, 3)).toBeLessThanOrEqual(1500);
    }, 15_000);

    // Cas de E03-REQ-27, plus un développeur au sprint 1 : un tirage de plus par sprint.
    const ONE_MORE_DEVELOPER = {
      developersAfter: 5,
      bottleneck: 'developers',
      changeSprint: 1,
    } as const;

    it('calcule en moins de 500 ms le meilleur de cinq calculs, run 20 → 40 %, feedback 2 et un dév de plus au sprint 1, technique Note et cinq cibles, ajouts compris (E04-REQ-20)', () => {
      expect(bestOfFiveWithHazards(20, 40, 2, ONE_MORE_DEVELOPER)).toBeLessThanOrEqual(500);
      expect(service.forecast().team).toMatchObject(ONE_MORE_DEVELOPER);
    }, 10_000);

    it('calcule en moins de 1 500 ms le meilleur de cinq calculs, run et feedback au maximum et un dév de plus au sprint 1, technique Note et cinq cibles, ajouts compris (E04-REQ-20)', () => {
      expect(bestOfFiveWithHazards(30, 60, 3, ONE_MORE_DEVELOPER)).toBeLessThanOrEqual(1500);
      expect(service.forecast().team).toMatchObject(ONE_MORE_DEVELOPER);
    }, 15_000);

    // Cas le plus lent de l'équipe : plus aucun testeur, capacité au plancher de 5 %, presque tous
    // les tirages vont jusqu'au plafond de 200 sprints, avec un tirage de plus par sprint.
    it('calcule en moins de 1 500 ms le meilleur de cinq calculs, run et feedback au maximum et plus aucun testeur, technique Note et cinq cibles, ajouts compris (E04-REQ-20)', () => {
      expect(bestOfFiveWithHazards(30, 60, 3, { testersAfter: 0 })).toBeLessThanOrEqual(1500);
      expect(service.forecast().team).toMatchObject({ testersBefore: 1, testersAfter: 0 });
    }, 15_000);
  });

  describe('composition de l’équipe (E04)', () => {
    const PLUS_ONE: Partial<TeamComposition> = { developersAfter: 5, bottleneck: 'developers' };

    it('commence avec l’équipe par défaut : 4 dév et 1 testeur, avant et après, équilibré, sprint 1 (E04-REQ-06)', () => {
      expect(service.forecast().team).toEqual(DEFAULT_TEAM);
      store.loadExample();
      expect(service.forecast().team).toEqual(DEFAULT_TEAM);
    });

    it('change l’équipe, ignore une valeur hors bornes et ramène le sprint entre 1 et 12 (E04-REQ-02 à 04)', () => {
      store.setTeam({ developersBefore: 6, testersAfter: 0, bottleneck: 'testers' });
      expect(service.forecast().team).toEqual({
        ...DEFAULT_TEAM,
        developersBefore: 6,
        testersAfter: 0,
        bottleneck: 'testers',
      });
      const valid = service.forecast().team;
      for (const invalid of [
        { developersBefore: 0 },
        { developersBefore: 31 },
        { testersBefore: 16 },
        { testersAfter: 2.5 },
        { developersAfter: Number.NaN },
        { developersAfter: 5, testersBefore: -1 },
        { bottleneck: 'chefs' as TeamComposition['bottleneck'] },
        { changeSprint: Number.NaN },
      ]) {
        store.setTeam(invalid);
        expect(service.forecast().team, JSON.stringify(invalid)).toEqual(valid);
      }
      store.setTeam({ changeSprint: 13 });
      expect(service.forecast().team.changeSprint).toBe(12);
      store.setTeam({ changeSprint: 0 });
      expect(service.forecast().team.changeSprint).toBe(1);
      store.setTeam({ changeSprint: 3.4 });
      expect(service.forecast().team.changeSprint).toBe(3);
      expect(Object.keys(service.forecast().team)).toEqual(Object.keys(DEFAULT_TEAM));
    });

    it('rend les chiffres d’avant pour une équipe inchangée, quels que soient le goulot et le sprint, sans nouveau tirage (E04-REQ-05)', () => {
      store.loadExample();
      const before = {
        result: service.result(),
        comparison: service.comparison(),
        simulations: service['simulations'](),
      };
      expect(before.result!.monteCarlo).toMatchObject({
        p50: 5,
        p85: 6,
        chancesWithinDeadline: 0.8317,
      });
      store.setTeam({ bottleneck: 'developers', changeSprint: 7 });
      store.setTeam({ developersBefore: 6, developersAfter: 6, testersBefore: 2, testersAfter: 2 });
      expect(service['simulations']()).toBe(before.simulations);
      expect(service.result()).toEqual(before.result);
      expect(service.comparison()).toEqual(before.comparison);
    });

    it('avance le P85 Monte Carlo de l’exemple avec un dév de plus au sprint 1, goulot : les développeurs, toujours le même (E04-REQ-14, INV-7)', () => {
      store.loadExample();
      store.setTeam(PLUS_ONE);
      const result = service.result()!;
      expect(result.monteCarlo.p85).toBeLessThan(6);
      expect(result.monteCarlo.chancesWithinDeadline).toBeGreaterThan(0.8317);
      TestBed.tick();
      expect(reload().service.result()).toEqual(result);
    });

    it('laisse Gauss inchangé, carte et comparaison, avec ou sans changement d’équipe (E04-REQ-15, INV-2)', () => {
      store.loadExample();
      const before = { result: service.result()!, comparison: service.comparison()! };
      store.setTeam(PLUS_ONE);
      expect(service.result()!.monteCarlo).not.toEqual(before.result.monteCarlo);
      expect(service.result()!.gauss).toEqual(before.result.gauss);
      expect(service.comparison()!.map((row) => row.gauss)).toEqual(
        before.comparison.map((row) => row.gauss),
      );
    });

    it('calcule chaque ligne de la comparaison avec le changement d’équipe : la ligne affichée égale la carte (E04-REQ-16)', () => {
      store.loadExample();
      const before = service.comparison()!;
      store.setTeam(PLUS_ONE);
      const after = service.comparison()!;
      expect(
        after.some(
          (row, i) =>
            row.monteCarlo!.chancesWithinDeadline !== before[i].monteCarlo!.chancesWithinDeadline,
        ),
      ).toBe(true);
      for (const kind of ['must', 'mustShould', 'mustShouldCould', 'all'] as const) {
        store.setTarget({ kind });
        const row = service.comparison()!.find((r) => r.active)!;
        expect(row.monteCarlo!.p85, kind).toBe(service.result()!.monteCarlo.p85);
        expect(row.monteCarlo!.chancesWithinDeadline, kind).toBe(
          service.result()!.monteCarlo.chancesWithinDeadline,
        );
      }
    });

    it('applique la capacité avant le run : P85 avec l’équipe et le run ≥ P85 avec l’équipe seule (E04-REQ-14)', () => {
      store.loadExample();
      store.setTeam(PLUS_ONE);
      const teamOnly = service.result()!.monteCarlo.p85;
      store.setRunStart(10);
      store.setRunEnd(30);
      expect(service.result()!.monteCarlo.p85).toBeGreaterThanOrEqual(teamOnly);
    });

    it('retire l’équipe des variantes des ajouts au P85, sauf de l’équipe seule : « ensemble » reste la prévision', () => {
      store.loadExample();
      store.setTeam(PLUS_ONE);
      store.setRunStart(10);
      store.setRunEnd(30);
      store.setFeedback(1);
      const contributions = service.hazardContributions()!;
      expect(contributions.baseP85 + contributions.both!.sprints).toBe(
        service.result()!.monteCarlo.p85,
      );
      const variants = service['hazardVariants']();
      store.setTeam({ changeSprint: 2 });
      service.hazardContributions();
      expect(service['hazardVariants']()).not.toBe(variants);
    });

    it('donne la capacité sprint par sprint et le goulot à venir, aucune pour une équipe inchangée (E04-REQ-17, 18)', () => {
      store.loadExample();
      expect(service.teamOutlook()).toBeNull();
      store.setTeam({ ...PLUS_ONE, changeSprint: 3 });
      const outlook = service.teamOutlook()!;
      expect(outlook.changeSprint).toBe(3);
      expect(outlook.bottleneck).toBe('developers');
      expect(outlook.capacities.map((capacity) => Math.round(capacity * 100))).toEqual([
        102, 110, 120, 125,
      ]);
      store.setTeam({ developersAfter: 4, testersAfter: 0, bottleneck: 'balanced' });
      expect(service.teamOutlook()!.bottleneck).toBe('testers');
    });

    it('dit ce que le changement d’équipe seul retire au P85, Gauss et chiffres de la prévision inchangés (E04-REQ-19, INV-2)', () => {
      store.loadExample();
      expect(service.hazardContributions()).toBeNull();
      const before = service.result()!;
      store.setTeam(PLUS_ONE);
      const contributions = service.hazardContributions()!;
      expect(contributions).toEqual({
        baseP85: 6,
        baseCappedTrials: 0,
        run: null,
        feedback: null,
        team: { sprints: -1, capped: false },
        both: null,
        reinforce: false,
      });
      expect(contributions.baseP85).toBe(before.monteCarlo.p85);
      expect(service.result()!.monteCarlo.p85).toBe(5);
      expect(service.result()!.gauss).toEqual(before.gauss);
    });

    it('donne les lignes run, feedback et équipe, puis les trois ensemble : le P85 affiché (E04-REQ-19)', () => {
      store.loadExample();
      store.setRunStart(10);
      store.setRunEnd(30);
      store.setFeedback(1);
      const withoutTeam = service.hazardContributions()!;
      expect(withoutTeam.team).toBeNull();
      store.setTeam(PLUS_ONE);
      const contributions = service.hazardContributions()!;
      expect(contributions).toEqual({
        baseP85: 6,
        baseCappedTrials: 0,
        run: { sprints: 1, capped: false },
        feedback: { sprints: 1, capped: false },
        team: { sprints: -1, capped: false },
        both: { sprints: 1, capped: false },
        reinforce: false,
      });
      expect(contributions.baseP85 + contributions.both!.sprints).toBe(
        service.result()!.monteCarlo.p85,
      );
      // Équipe de nouveau inchangée : les ajouts de la story 3.2, au chiffre près.
      store.setTeam({ developersAfter: 4 });
      expect(service.hazardContributions()).toEqual(withoutTeam);
    });

    it('relance les tirages au changement d’équipe, pas à l’échéance', () => {
      store.loadExample();
      store.setTeam(PLUS_ONE);
      const simulations = service['simulations']();
      store.setDeadline(7);
      expect(service['simulations']()).toBe(simulations);
      store.setTeam({ changeSprint: 3 });
      expect(service['simulations']()).not.toBe(simulations);
    });

    it('restitue l’équipe au rechargement, avec les mêmes chiffres (E04-REQ-25)', () => {
      store.loadExample();
      store.setTeam({ ...PLUS_ONE, testersAfter: 2, changeSprint: 4 });
      TestBed.tick();
      const result = service.result();
      const reloaded = reload();
      expect(reloaded.service.forecast().team).toEqual({
        developersBefore: 4,
        testersBefore: 1,
        developersAfter: 5,
        testersAfter: 2,
        bottleneck: 'developers',
        changeSprint: 4,
      });
      expect(reloaded.service.result()).toEqual(result);
    });

    it('compte les Prévisions chargées entières, pas les mutations', () => {
      const loads = service.loads();
      store.setTeam(PLUS_ONE);
      expect(service.loads()).toBe(loads);
      store.loadExample();
      store.reset();
      expect(service.loads()).toBe(loads + 2);
    });
  });

  describe('loi de Gauss', () => {
    it('donne P50 5, P85 6 et 81 % en 5 sprints sur l’exemple (E02-REQ-03, 04, 09)', () => {
      store.loadExample();
      const gauss = service.result()!.gauss;
      expect(gauss.mean).toBeCloseTo(28.6, 12);
      expect(gauss.standardDeviation).toBeCloseTo(7.6333, 4);
      expect(gauss.p50).toBe(5);
      expect(gauss.p85).toBe(6);
      expect(gauss.chancesWithinDeadline).toBeCloseTo(0.8102, 4);
    });

    it('reste à 2 sprints au plus du P85 Monte Carlo pour chaque cible MoSCoW (E02-REQ-16)', () => {
      store.loadExample();
      for (const kind of ['must', 'mustShould', 'mustShouldCould', 'all'] as const) {
        store.setTarget({ kind });
        const { monteCarlo, gauss } = service.result()!;
        expect(Math.abs(gauss.p85 - monteCarlo.p85)).toBeLessThanOrEqual(2);
      }
    });

    it('ne dépend pas de la graine (E02-REQ-08, INV-2)', () => {
      store.loadExample();
      store['update']({ seed: 1 });
      const first = service.result()!;
      store['update']({ seed: 2 });
      const second = service.result()!;
      expect(second.monteCarlo.distribution).not.toEqual(first.monteCarlo.distribution);
      expect(second.gauss).toEqual(first.gauss);
    });

    it('dit le plafond sans exception (E02-REQ-06)', () => {
      store.replaceBacklogFromPaste('Énorme;1000;M');
      store.setVelocityHistory('1 ; 1 ; 2');
      const gauss = service.result()!.gauss;
      expect(gauss.p50).toBe(200);
      expect(gauss.p85).toBe(200);
      expect(gauss.chancesWithinDeadline).toBe(0);
      expect(gauss.beyondCap).toBeGreaterThan(0);
      expect(gauss.p50Capped).toBe(1);
      expect(gauss.p85Capped).toBe(1);
    });

    it('reconnaît des vélocités égales décimales, comme Monte Carlo (E02-REQ-05)', () => {
      store.replaceBacklogFromPaste('Cible;33;M');
      store.setVelocityHistory('3,3 ; 3,3 ; 3,3');
      store.setDeadline(10);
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
      store.loadExample();
      expect(service.result()!.targetPoints).toBe(128);
      expectFuturesReach(128);
      store.setTarget({ kind: 'all' });
      expect(service.result()!.targetPoints).toBe(183);
      expectFuturesReach(183);
      store.setTarget({ kind: 'must' });
      expectFuturesReach(81);
    });
  });
});

describe('affinage en cours de projet (E07, story 7.1)', () => {
  let store: ForecastStore;
  let service: ForecastService;
  let storage: MemoryStorage;

  /** `contract/examples/valide-v6-affinee.json` : Must de 120 points, US 1 et 2 cochées. */
  const REFINED = readExampleForecast('valide-v6-affinee.json');
  /** Le même, avant l'affinage : aucune US cochée, sans annonce, exporté le 2026-12-10. */
  const ANNOUNCED: Forecast = {
    ...REFINED,
    exportedAt: '2026-12-10',
    userStories: REFINED.userStories.map((story) => ({
      ...story,
      done: false,
      actualPoints: null,
      feedback: false,
      addedAfterSprint: null,
    })),
    announcement: null,
  };

  function readExampleForecast(name: string): Forecast {
    const parsed = parseForecastText(
      readFileSync(join(resolve(process.cwd(), '..', 'contract'), 'examples', name), 'utf8'),
    );
    if (!parsed.ok) {
      throw new Error(`${name} : ${parsed.reason}`);
    }
    return parsed.forecast;
  }

  beforeEach(() => {
    storage = new MemoryStorage();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: storage }] });
    store = TestBed.inject(ForecastStore);
    service = TestBed.inject(ForecastService);
  });

  function reload(): { store: ForecastStore; service: ForecastService } {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: storage }] });
    return { store: TestBed.inject(ForecastStore), service: TestBed.inject(ForecastService) };
  }

  /** Points restants, réalisés et US réalisées de la cible affichée. */
  function progress(): [number, number, number] {
    const summary = service.targetSummary();
    return [summary.remainingPoints, summary.donePoints, summary.doneStoryCount];
  }

  describe('garder l’annonce (AD-13, AD-14)', () => {
    it('garde la Prévision d’avant la première marque comme annonce, datée du jour (E07-REQ-01)', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(2, true);
      const forecast = service.forecast();
      expect(forecast.userStories[2].done).toBe(true);
      expect(forecast.announcement).toEqual({
        ...announcementOf(ANNOUNCED, localIsoDate(new Date())),
      });
      expect(forecast.announcement!.userStories[2].done).toBe(false);
      expect(forecast.announcement).not.toHaveProperty('announcement');
      expect(Object.keys(forecast.announcement!)).toEqual([
        ...Object.keys(ANNOUNCED).filter((key) => key !== 'announcement'),
        'announcedAt',
        'firstAnnouncedSprints',
      ]);
    });

    it('ne remplace plus l’annonce aux marques suivantes (E07-REQ-01, 03)', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(0, true);
      const announcement = service.forecast().announcement;
      store.setStoryDone(1, true);
      store.setStoryDone(0, false);
      store.setStoryDone(5, true);
      expect(service.forecast().announcement).toBe(announcement);
    });

    it('garde l’annonce d’un JSON réimporté au marquage suivant (E07-REQ-31)', () => {
      store.load(REFINED);
      store.setStoryDone(3, true);
      expect(service.forecast().announcement).toBe(REFINED.announcement);
    });

    it('efface la date d’export de la Prévision en cours, garde celle de l’annonce (E07-REQ-24)', () => {
      store.load(ANNOUNCED);
      expect(service.forecast().exportedAt).toBe('2026-12-10');
      store.setStoryDone(0, true);
      expect(service.forecast().exportedAt).toBeNull();
      expect(service.forecast().announcement!.exportedAt).toBe('2026-12-10');
    });

    it('date d’aujourd’hui l’annonce d’un brouillon jamais exporté, sans date d’export (format v6)', () => {
      store.load({ ...ANNOUNCED, exportedAt: null });
      store.setStoryDone(0, true);
      expect(service.forecast().announcement).toMatchObject({
        exportedAt: null,
        announcedAt: localIsoDate(new Date()),
      });
    });

    it('efface la date d’export au premier vrai changement, pas sur une mutation sans effet (E07-REQ-24)', () => {
      store.load(ANNOUNCED);
      store.setDeadline(ANNOUNCED.deadline);
      store.setStoryDone(0, false);
      expect(service.forecast().exportedAt).toBe('2026-12-10');
      expect(service.forecast().announcement).toBeNull();
      store.setDeadline(ANNOUNCED.deadline + 1);
      expect(service.forecast().exportedAt).toBeNull();
      expect(service.forecast().announcement).toBeNull();
    });

    it('rejoue l’annonce seule : son Résultat ne change ni avec la cible, ni le run, ni le backlog (E07-REQ-02, 03)', () => {
      store.load(ANNOUNCED);
      const announced = service.result();
      expect(service.announcementResult()).toBeNull();
      store.setStoryDone(0, true);
      const announcement = service.forecast().announcement;
      const result = service.announcementResult()!;
      expect(result).toEqual(announced);
      store.setTarget({ kind: 'mustShould' });
      store.setRunEnd(60);
      store.setFeedback(3);
      store.updateUserStory(4, 'points', '40');
      store.addUserStory();
      store.removeUserStory(2);
      store.setTechnique('jira');
      expect(service.forecast().announcement).toBe(announcement);
      expect(service.announcementResult()).toEqual(result);
      expect(service.announcementResult()).toEqual(announced);
    });

    it('rejoue une Prévision entière par forecastResultOf, au chiffre près du service (INV-7)', () => {
      store.load(ANNOUNCED);
      expect(forecastResultOf(service.forecast())).toEqual(service.result());
      store.setStoryDone(0, true);
      store.setStoryDone(4, true);
      expect(forecastResultOf(service.forecast())).toEqual(service.result());
      store.load(REFINED);
      expect(forecastResultOf(service.forecast())).toEqual(service.result());
      expect(service.announcementResult()).toEqual(forecastResultOf(REFINED.announcement!));
    });

    it('restitue l’annonce et les marques au rechargement (E07-REQ-23)', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(0, true);
      store.setStoryDone(1, true);
      TestBed.tick();
      const forecast = service.forecast();
      const results = { today: service.result(), announcement: service.announcementResult() };
      const reloaded = reload();
      expect(reloaded.service.forecast()).toEqual(forecast);
      expect(reloaded.service.forecast().announcement).toEqual(forecast.announcement);
      expect(reloaded.service.result()).toEqual(results.today);
      expect(reloaded.service.announcementResult()).toEqual(results.announcement);
    });

    it('fait l’aller-retour JSON en v9 : annonce entière, marques et chiffres des deux prévisions (E07-REQ-14, 15, 22)', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(0, true);
      store.setStoryDone(2, true);
      const before = {
        forecast: service.forecast(),
        today: service.result(),
        comparison: service.comparison(),
        announcement: service.announcementResult(),
      };
      const text = JSON.stringify({ ...service.forecast(), exportedAt: '2026-12-15' });
      const file = JSON.parse(text);
      expect(file.schemaVersion).toBe(9);
      expect(file.userStories.map((story: { done: boolean }) => story.done).slice(0, 3)).toEqual([
        true,
        false,
        true,
      ]);
      // Paramètres de l'annonce dans le JSON, même égaux aux valeurs par défaut (E07-REQ-22).
      expect(file.announcement).toMatchObject({
        schemaVersion: 9,
        seed: ANNOUNCED.seed,
        trials: TRIAL_COUNT,
        runStartPercent: ANNOUNCED.runStartPercent,
        runEndPercent: ANNOUNCED.runEndPercent,
        feedbackPerReview: ANNOUNCED.feedbackPerReview,
        team: ANNOUNCED.team,
        sprintsWithoutDelivery: 0,
      });
      const reimported = parseForecastText(text);
      expect(reimported.ok).toBe(true);
      const again = reload();
      again.store.load((reimported as { forecast: Forecast }).forecast);
      expect(again.service.forecast()).toEqual({ ...before.forecast, exportedAt: '2026-12-15' });
      expect(again.service.result()).toEqual(before.today);
      expect(again.service.comparison()).toEqual(before.comparison);
      expect(again.service.announcementResult()).toEqual(before.announcement);
    });
  });

  describe('marquer le réalisé', () => {
    it('retire du reste à faire les points cochés et les rend au décochage (E07-REQ-05, 34)', () => {
      store.load(ANNOUNCED);
      expect(progress()).toEqual([120, 0, 0]);
      // US 1, 2 et 3 : 8 + 13 + 13 = 34 points de la cible.
      store.setStoryDone(0, true);
      store.setStoryDone(1, true);
      store.setStoryDone(2, true);
      expect(progress()).toEqual([86, 34, 3]);
      expect(service.targetSummary().points).toBe(120);
      store.setStoryDone(0, false);
      expect(progress()).toEqual([94, 26, 2]);
    });

    it('garde une US hors cible cochée sans changer la cible ni son reste à faire (E07-REQ-05)', () => {
      store.load(ANNOUNCED);
      const before = { summary: service.targetSummary(), result: service.result() };
      store.setStoryDone(5, true);
      expect(service.forecast().userStories[5].done).toBe(true);
      expect(service.targetSummary()).toMatchObject({
        points: 120,
        remainingPoints: 120,
        donePoints: 0,
        doneStoryCount: 0,
      });
      expect(service.targetSummary().storyNumbers).toEqual(before.summary.storyNumbers);
    });

    it('n’affiche plus de prévision quand toute la cible est cochée (E07-REQ-06)', () => {
      store.load(ANNOUNCED);
      ANNOUNCED.userStories.forEach((story, index) => {
        if (story.priority === 'Must') {
          store.setStoryDone(index, true);
        }
      });
      expect(service.targetSummary()).toMatchObject({ remainingPoints: 0, delivered: true });
      expect(service.result()).toBeNull();
      // Le tableau des cibles reste : la cible livrée sans chiffres, les autres avec les leurs.
      const rows = service.comparison()!;
      const must = rows.find((row) => row.target.kind === 'must')!;
      expect(must).toMatchObject({ remainingPoints: 0, monteCarlo: null, gauss: null });
      expect(rows.some((row) => row.target.kind !== 'must' && row.monteCarlo !== null)).toBe(true);
      expect(service.missingInputs()).toMatchObject({
        backlog: false,
        target: false,
        velocity: false,
      });
      expect(service.announcementResult()).not.toBeNull();
    });

    it('garde les lignes cochées au changement de technique (E07-REQ-04)', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(4, true);
      store.setTechnique('jira');
      store.setTechnique('note');
      store.setTechnique('moscow');
      expect(service.forecast().userStories.map((story) => story.done)).toEqual(
        ANNOUNCED.userStories.map((_, index) => index === 4),
      );
    });

    it('crée non cochées les US ajoutées et collées, et le reste à faire augmente (E07-REQ-18)', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(0, true);
      store.addUserStory();
      store.appendBacklogFromPaste('Paiement fractionné;8;Must\nParrainage;3;Should');
      const stories = service.forecast().userStories;
      expect(stories.slice(-3).map((story) => story.done)).toEqual([false, false, false]);
      expect(progress()).toEqual([120, 8, 1]);
      store.replaceBacklogFromPaste('A;5;M\nB;3;M');
      expect(service.forecast().userStories.every((story) => !story.done)).toBe(true);
    });

    it('remplacer le backlog garde les marques des US de même titre et nomme les perdues (INV-11)', () => {
      store.load(ANNOUNCED);
      const [first, second] = ANNOUNCED.userStories;
      store.setStoryDone(0, true);
      store.setActualPoints(1, '99');
      store.addSprintWithoutDelivery();
      store.addUserStory();
      const last = service.forecast().userStories.length - 1;
      store.updateUserStory(last, 'title', 'Revue');
      store.setStoryFeedback(last, true);

      const paste = `Nouvelle;5;M\nRevue;8;M\n${first.title};21;M`;
      expect(store.storiesLostByReplacement(paste).map(({ title }) => title)).toEqual([
        second.title,
      ]);
      store.replaceBacklogFromPaste(paste);
      const marks = service
        .forecast()
        .userStories.map(({ points, done, feedback, addedAfterSprint }) => [
          points,
          done,
          feedback,
          addedAfterSprint,
        ]);
      expect(marks).toEqual([
        ['5', false, false, 1],
        ['8', false, true, 1],
        ['21', true, false, null],
      ]);
    });

    it('nommer un sprint garde la date d’export, une part de run l’efface (E07-REQ-20, 24)', () => {
      store.load(ANNOUNCED);
      store.setSprintName(0, 'PI 12');
      expect(service.forecast().exportedAt).toBe('2026-12-10');
      store.setSprintRun(0, '2');
      expect(service.forecast().exportedAt).toBeNull();
    });

    it('signale un sprint d’avant l’annonce retiré, pas une valeur corrigée (INV-11)', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(0, true);
      const [oldest, ...others] = ANNOUNCED.velocityHistory.split(/[;\s]+/);
      store.setVelocityHistory([...others, '77'].join(' ; '));
      expect(service.announcedSprintsMoved()).toBe(true);
      store.setVelocityHistory(['78', ...others, '77'].join(' ; '));
      expect(service.announcedSprintsMoved()).toBe(false);
      // Dernière valeur corrigée, puis un sprint fini à son ancienne vélocité.
      const kept = [oldest, ...others];
      const last = kept.pop()!;
      store.setVelocityHistory([...kept, '79', last].join(' ; '));
      expect(service.announcedSprintsMoved()).toBe(false);
      store.setVelocityHistory([oldest, ...others, '77'].join(' ; '));
      expect(service.announcedSprintsMoved()).toBe(false);
    });

    it('échéance déplacée, les chances au sprint de l’annonce vont jusqu’à 100 % tout rond (E07-REQ-12)', () => {
      store.load({ ...ANNOUNCED, deadline: DEADLINE_MAX });
      [0, 1, 2, 3].forEach((index) => store.setStoryDone(index, true));
      store.setDeadline(8);
      const { distribution } = service.result()!.monteCarlo;
      expect(distribution.at(-1)!.sprints).toBeLessThan(DEADLINE_MAX);
      expect(service.announcementComparison()!.current!.chancesWithinDeadline).toBe(1);
    });

    it('ignore une marque sur une US absente ou déjà dans cet état', () => {
      store.load(ANNOUNCED);
      store.setStoryDone(99, true);
      store.setStoryDone(0, false);
      expect(service.forecast()).toEqual(ANNOUNCED);
    });
  });

  describe('réestimer une US dans « Suivi » (points réels, décision du PO du 2026-12-15)', () => {
    it('garde l’annonce avant la première réestimation, puis calcule sur les points réels', () => {
      store.load(ANNOUNCED);
      const before = service.result()!.targetPoints;
      store.setActualPoints(2, '21');
      const forecast = service.forecast();
      expect(forecast.userStories[2].actualPoints).toBe('21');
      expect(forecast.announcement).not.toBeNull();
      expect(forecast.announcement!.userStories[2].actualPoints).toBeNull();
      expect(service.targetSummary()).toMatchObject({
        points: 128,
        estimatedPoints: 120,
        remainingPoints: 128,
      });
      expect(before).toBe(120);
      expect(service.result()!.targetPoints).toBe(128);
      // L'annonce garde ses chiffres : elle n'a aucun point réel.
      expect(service.announcementResult()!.targetPoints).toBe(120);
    });

    it('efface les points réels vidés ou égaux aux points estimés : l’US revaut son estimation', () => {
      store.load(ANNOUNCED);
      store.setActualPoints(2, '21');
      store.setActualPoints(2, '  ');
      expect(service.forecast().userStories[2].actualPoints).toBeNull();
      store.setActualPoints(2, '21');
      store.setActualPoints(2, ' 13 ');
      expect(service.forecast().userStories[2].actualPoints).toBeNull();
      expect(service.targetSummary().points).toBe(120);
    });

    it('fait suivre aux points réels non modifiés les points estimés changés ; pas aux réels saisis', () => {
      store.load(ANNOUNCED);
      store.updateUserStory(2, 'points', '20');
      expect(service.targetSummary()).toMatchObject({ points: 127, estimatedPoints: 127 });
      store.setActualPoints(3, '10');
      store.updateUserStory(3, 'points', '3');
      expect(service.targetSummary()).toMatchObject({ points: 129, estimatedPoints: 122 });
    });

    it('ignore une US aux points réels illisibles, avec sa raison (INV-11)', () => {
      store.load(ANNOUNCED);
      store.setActualPoints(2, 'treize');
      expect(service.backlog().invalidNumbers.has(3)).toBe(true);
      expect(service.backlog().errors).toContainEqual({
        line: 3,
        field: 'actualPoints',
        reason: "points réels : « treize » n'est pas un nombre de points",
      });
    });
  });

  describe('calculer sur le reste à faire', () => {
    it('recalcule Monte Carlo et Gauss sur les points restants (E07-REQ-10)', () => {
      store.load(ANNOUNCED);
      const before = service.result()!;
      store.setStoryDone(6, true);
      store.setStoryDone(7, true);
      const after = service.result()!;
      expect(after.targetPoints).toBe(120 - 42);
      expect(after.gauss).toEqual(
        forecastResultOf({
          ...ANNOUNCED,
          userStories: ANNOUNCED.userStories.filter((_, index) => index !== 6 && index !== 7),
          runStartPercent: 0,
          runEndPercent: 0,
          feedbackPerReview: 0,
        })!.gauss,
      );
      expect(after.monteCarlo.p85).toBeLessThan(before.monteCarlo.p85);
      expect(after.gauss.p85).toBeLessThan(before.gauss.p85);
      const active = service.comparison()!.find((row) => row.active)!;
      expect(active.remainingPoints).toBe(78);
      expect(active.monteCarlo!.p85).toBe(after.monteCarlo.p85);
      expect(active.gauss!.chancesWithinDeadline).toBe(after.gauss.chancesWithinDeadline);
    });

    it('recale le run de départ sur l’avancement des points réalisés (E07-REQ-27, AD-16)', () => {
      store.load(ANNOUNCED);
      const runStartOf = () =>
        (service['simulationInputs']() as SimulationInputs).targets.find(
          (target) => target.points === service.targetSummary().remainingPoints,
        )!.runStart;
      // Sans marque : le run d'E03, tel quel.
      expect(runStartOf()).toBe(0.1);
      store.setStoryDone(0, true);
      store.setStoryDone(1, true);
      store.setStoryDone(2, true);
      expect(runStartOf()).toBe(0.1 + (0.3 - 0.1) * (34 / 120));
    });

    it('exclut les US cochées du compte qui règle la part de feedback (E07-REQ-38)', () => {
      // 10 US valides ; cible Must de 6 US dont 2 cochées : part 4 / 8.
      store.replaceBacklogFromPaste(
        [
          'A;3;M',
          'B;3;M',
          'C;3;M',
          'D;3;M',
          'E;3;M',
          'F;3;M',
          'G;3;S',
          'H;3;S',
          'I;3;C',
          'J;3;C',
        ].join('\n'),
      );
      store.setTarget({ kind: 'must' });
      store.setVelocityHistory('10 ; 12 ; 11');
      store.setFeedback(1);
      store.setStoryDone(0, true);
      store.setStoryDone(1, true);
      const targets = (service['simulationInputs']() as SimulationInputs).targets;
      expect(targets.find((target) => target.points === 12)!.feedbackShare).toBe(4 / 8);
    });

    it('calcule en moins de 500 ms le meilleur de cinq calculs d’une Prévision affinée, technique Note, cinq cibles, run, feedback et annonce, les deux prévisions recalculées (E07-REQ-39, OKR-5)', () => {
      const notes = Array.from({ length: 40 }, (_, i) => `US ${i + 1};${(i % 8) + 1};${i * 2 + 1}`);
      store.replaceBacklogFromPaste(notes.join('\n'));
      store.setTechnique('note');
      store.setNoteMax(70);
      store.setRunStart(20);
      store.setRunEnd(40);
      store.setFeedback(2);
      store.setVelocityHistory(EXAMPLE_HISTORY);
      for (const index of [0, 1, 2, 3]) {
        store.setStoryDone(index, true);
      }
      const refined = service.forecast();
      expect(refined.announcement).not.toBeNull();
      const durations: number[] = [];
      for (let run = 0; run < 5; run++) {
        // Un historique différent à chaque calcul, dans la Prévision et dans son annonce : les
        // tirages des deux prévisions sont relancés.
        const velocityHistory = `${EXAMPLE_HISTORY} ; ${20 + run}`;
        store.load({
          ...refined,
          velocityHistory,
          announcement: { ...refined.announcement!, velocityHistory },
        });
        const start = performance.now();
        const rows = service.comparison()!;
        const result = service.result()!;
        const contributions = service.hazardContributions()!;
        const announced = service.announcementResult()!;
        durations.push(performance.now() - start);
        expect(rows).toHaveLength(5);
        expect(rows.every((row) => row.monteCarlo !== null && row.gauss !== null)).toBe(true);
        expect(contributions.both).not.toBeNull();
        expect(result.targetPoints).toBeLessThan(announced.targetPoints);
      }
      expect(Math.min(...durations)).toBeLessThanOrEqual(500);
    }, 10_000);
  });
});

describe('sprints finis et prévision depuis l’annonce (E07, story 7.2)', () => {
  let store: ForecastStore;
  let service: ForecastService;

  /**
   * `valide-v6-affinee.json` avant l'affinage, échéance 9 : Must de 120 points, historique de 6
   * sprints, changement d'équipe au sprint 3 (4 + 1 → 5 + 1), sans annonce ni US cochée.
   */
  const ANNOUNCED: Forecast = (() => {
    const parsed = parseForecastText(
      readFileSync(
        join(resolve(process.cwd(), '..', 'contract'), 'examples', 'valide-v6-affinee.json'),
        'utf8',
      ),
    );
    if (!parsed.ok) {
      throw new Error(parsed.reason);
    }
    return {
      ...parsed.forecast,
      exportedAt: '2026-11-14',
      deadline: 9,
      userStories: parsed.forecast.userStories.map((story) => ({
        ...story,
        done: false,
        actualPoints: null,
        feedback: false,
        addedAfterSprint: null,
      })),
      announcement: null,
    };
  })();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: DRAFT_STORAGE, useValue: new MemoryStorage() }],
    });
    store = TestBed.inject(ForecastStore);
    service = TestBed.inject(ForecastService);
  });

  /** Changement d'équipe passé au moteur, lu dans les entrées des simulations. */
  function engineTeam(): TeamComposition | null {
    return (service['simulationInputs']() as SimulationInputs).team;
  }

  describe('ajouter les sprints finis (E07-REQ-01, 07, 08, 35)', () => {
    it('garde la Prévision d’avant le premier sprint fini comme annonce, puis l’ajoute (E07-REQ-01, 07, 08)', () => {
      store.load(ANNOUNCED);
      expect(store.addFinishedSprint('21')).toBe(true);
      const forecast = service.forecast();
      expect(forecast.announcement).toEqual(announcementOf(ANNOUNCED, localIsoDate(new Date())));
      expect(forecast.announcement!.velocityHistory).toBe('22 ; 19 ; 25 ; 17 ; 23 ; 20');
      expect(forecast.velocityHistory).toBe('22 ; 19 ; 25 ; 17 ; 23 ; 20 ; 21');
      expect(forecast.announcement!.exportedAt).toBe('2026-11-14');
      expect(forecast.exportedAt).toBeNull();
      store.addFinishedSprint('18');
      store.addFinishedSprint(' 24 ');
      expect(service.forecast().announcement).toBe(forecast.announcement);
      expect(service.forecast().velocityHistory).toBe('22 ; 19 ; 25 ; 17 ; 23 ; 20 ; 21 ; 18 ; 24');
      expect(service.refinement()).toEqual({
        pastSprints: 3,
        addedSprints: 3,
        withoutDelivery: 0,
        missingSprints: 0,
      });
    });

    it('garde l’annonce avant de compter le premier sprint sans livraison, historique inchangé (E07-REQ-01, 35)', () => {
      store.load(ANNOUNCED);
      store.addSprintWithoutDelivery();
      const forecast = service.forecast();
      expect(forecast.announcement).toEqual(announcementOf(ANNOUNCED, localIsoDate(new Date())));
      expect(forecast.announcement!.sprintsWithoutDelivery).toBe(0);
      expect(forecast.sprintsWithoutDelivery).toBe(1);
      expect(forecast.velocityHistory).toBe(ANNOUNCED.velocityHistory);
      expect(service.refinement().pastSprints).toBe(1);
      expect(service.refinement().withoutDelivery).toBe(1);
    });

    it('retire un sprint sans livraison, jamais sous ceux de l’annonce (E07-REQ-35)', () => {
      store.load(ANNOUNCED);
      store.removeSprintWithoutDelivery();
      expect(service.forecast()).toEqual(ANNOUNCED);
      store.addSprintWithoutDelivery();
      store.removeSprintWithoutDelivery();
      expect(service.refinement().withoutDelivery).toBe(0);
      const before = service.forecast();
      store.removeSprintWithoutDelivery();
      expect(service.forecast()).toBe(before);
    });

    it('n’écrit rien pour une vélocité vide, nulle, négative, non numérique ou multiple (E07-REQ-09)', () => {
      store.load(ANNOUNCED);
      const before = service.forecast();
      for (const text of ['', '0', '-3', 'abc', '2 3']) {
        expect(store.addFinishedSprint(text)).toBe(false);
      }
      expect(service.forecast()).toBe(before);
    });

    it('recalcule la prévision sur le reste, graine inchangée, à chaque sprint ajouté (E07-REQ-10)', () => {
      store.load(ANNOUNCED);
      const before = service.result()!;
      store.addFinishedSprint('21');
      const after = service.result()!;
      expect(service.forecast().seed).toBe(ANNOUNCED.seed);
      expect(after.seed).toBe(ANNOUNCED.seed);
      expect(after.pastSprints).toBe(1);
      expect(after).not.toEqual(before);
      expect(forecastResultOf(service.forecast())).toEqual(after);
    });
  });

  describe('historique raccourci (E07-REQ-25, INV-11)', () => {
    it('ne calcule rien et dit les sprints manquants quand l’historique est plus court que celui de l’annonce', () => {
      store.load(ANNOUNCED);
      store.addFinishedSprint('21');
      store.setVelocityHistory('22 ; 19 ; 25 ; 17 ; 23');
      expect(service.shortHistory()).toBe(1);
      expect(service.refinement().pastSprints).toBe(0);
      expect(service.result()).toBeNull();
      expect(service.comparison()).toBeNull();
      expect(service.hazardContributions()).toBeNull();
      expect(forecastResultOf(service.forecast())).toBeNull();
      store.setVelocityHistory('22 ; 19 ; 25 ; 17 ; 23 ; 20');
      expect(service.shortHistory()).toBe(0);
      expect(service.result()).not.toBeNull();
    });
  });

  describe('prévision en sprints depuis l’annonce (AD-20, E07-REQ-12, 13, 36)', () => {
    /**
     * Même Prévision, ramenée à son reste : sans annonce, échéance moins les sprints passés,
     * changement d'équipe recalé. Ses chiffres, plus les sprints passés, doivent être ceux du
     * service.
     */
    function remainingOf(forecast: Forecast, pastSprints: number): Forecast {
      return {
        ...forecast,
        deadline: forecast.deadline - pastSprints,
        team: { ...forecast.team, changeSprint: forecast.team.changeSprint - pastSprints },
        announcement: null,
      };
    }

    it('rejoue l’exemple du PRD : 120 points, 34 réalisés, 21, 18, 24, échéance 9 (E07-UJ-1)', () => {
      store.load(ANNOUNCED);
      for (const index of [0, 1, 2]) {
        store.setStoryDone(index, true);
      }
      for (const velocity of ['21', '18', '24']) {
        store.addFinishedSprint(velocity);
      }
      expect(service.targetSummary()).toMatchObject({ points: 120, donePoints: 34 });
      const result = service.result()!;
      const remaining = forecastResultOf(remainingOf(service.forecast(), 3))!;
      expect(result.pastSprints).toBe(3);
      expect(result.deadline).toBe(9);
      expect(result.targetPoints).toBe(86);
      expect(result.announcedOn).toBe('2026-11-14');
      expect(result.monteCarlo.p50).toBe(remaining.monteCarlo.p50 + 3);
      expect(result.monteCarlo.p85).toBe(remaining.monteCarlo.p85 + 3);
      expect(result.monteCarlo.chancesWithinDeadline).toBe(
        remaining.monteCarlo.chancesWithinDeadline,
      );
      // Gauss sur le reste, sans run, feedback ni équipe, décalé de même (INV-2).
      expect(result.gauss.p85).toBe(remaining.gauss.p85 + 3);
      expect(result.gauss.chancesWithinDeadline).toBe(remaining.gauss.chancesWithinDeadline);
      const rows = service.comparison()!;
      const must = rows.find((row) => row.active)!;
      expect(must.pastSprints).toBe(3);
      expect(must.monteCarlo!.p85).toBe(result.monteCarlo.p85);
      expect(must.monteCarlo!.chancesWithinDeadline).toBe(result.monteCarlo.chancesWithinDeadline);
      expect(must.gauss!.chancesWithinDeadline).toBe(result.gauss.chancesWithinDeadline);
      expect(service.hazardContributions()!.baseP85).toBeGreaterThan(3);
    });

    it('garde les chiffres d’une Prévision sans annonce au chiffre près', () => {
      store.load(ANNOUNCED);
      const result = service.result()!;
      expect(result.pastSprints).toBe(0);
      expect(result.announcedOn).toBeNull();
      expect(service.refinement()).toEqual({
        pastSprints: 0,
        addedSprints: 0,
        withoutDelivery: 0,
        missingSprints: 0,
      });
      expect(engineTeam()!.changeSprint).toBe(3);
    });

    it('lit les chances sur 1 sprint à 8 passés, rien à 9 et 11 passés ; P50 et P85 restent (E07-REQ-36)', () => {
      store.load(ANNOUNCED);
      for (let i = 0; i < 8; i++) {
        store.addSprintWithoutDelivery();
      }
      const eight = service.result()!;
      expect(eight.pastSprints).toBe(8);
      expect(eight.monteCarlo.chancesWithinDeadline).toBe(
        forecastResultOf(remainingOf(service.forecast(), 8))!.monteCarlo.chancesWithinDeadline,
      );
      store.addSprintWithoutDelivery();
      expect(service.result()!.monteCarlo.chancesWithinDeadline).toBe(0);
      store.addSprintWithoutDelivery();
      store.addSprintWithoutDelivery();
      const eleven = service.result()!;
      expect(eleven.pastSprints).toBe(11);
      expect(eleven.monteCarlo.p85).toBeGreaterThan(11);
      expect(eleven.gauss.p50).toBeGreaterThan(11);
    });
  });

  describe('équipe recalée (AD-17, E07-REQ-28)', () => {
    function withThreePast(changeSprint: number): void {
      store.load({ ...ANNOUNCED, team: { ...ANNOUNCED.team, changeSprint } });
      for (const velocity of ['21', '18', '24']) {
        store.addFinishedSprint(velocity);
      }
    }

    it('passe au moteur le sprint du changement moins les sprints passés, à venir (E07-REQ-28)', () => {
      withThreePast(5);
      expect(engineTeam()!.changeSprint).toBe(2);
      expect(service.forecast().team.changeSprint).toBe(5);
      expect(service.teamChangePassedSince()).toBeNull();
      // Capacité dite en sprints de l'annonce.
      expect(service.teamOutlook()!.changeSprint).toBe(5);
    });

    it('part du rang de rampe atteint pour un changement déjà passé (E07-REQ-28)', () => {
      withThreePast(2);
      expect(engineTeam()!.changeSprint).toBe(-1);
      expect(service.teamChangePassedSince()).toBe(2);
      expect(forecastResultOf(service.forecast())).toEqual(service.result());
    });

    it('place une nouvelle composition au prochain sprint, jamais au passé (décision A du PO)', () => {
      withThreePast(2);
      store.setTeam({ developersAfter: 6 });
      expect(service.forecast().team.changeSprint).toBe(4);
      expect(service.teamChangePassedSince()).toBeNull();
      // Même effectif : pas de nouvelle composition, le sprint ne bouge pas. Le curseur ne remet
      // plus le changement au passé : un fichier rechargé le fait.
      const placed = service.forecast();
      store.load({ ...placed, team: { ...placed.team, changeSprint: 2 } });
      expect(service.refinement().pastSprints).toBe(3);
      store.setTeam({ developersAfter: 6 });
      expect(service.forecast().team.changeSprint).toBe(2);
      // Au-delà de 11 sprints passés, le changement reste passé.
      for (let i = 0; i < 9; i++) {
        store.addSprintWithoutDelivery();
      }
      store.setTeam({ developersAfter: 7 });
      expect(service.forecast().team.changeSprint).toBe(12);
      expect(service.teamChangePassedSince()).toBe(1);
    });

    it('ne laisse pas le curseur placer le changement au passé pendant l’affinage (décision A du PO)', () => {
      withThreePast(5);
      store.setTeam({ changeSprint: 2 });
      expect(service.forecast().team.changeSprint).toBe(4);
      expect(service.teamChangePassedSince()).toBeNull();
      store.setTeam({ changeSprint: 1 });
      expect(service.forecast().team.changeSprint).toBe(4);
      store.setTeam({ changeSprint: 7 });
      expect(service.forecast().team.changeSprint).toBe(7);
      // Sans sprint passé, le curseur reste libre de 1 à 12.
      store.load({ ...ANNOUNCED, team: { ...ANNOUNCED.team, changeSprint: 5 } });
      store.setTeam({ changeSprint: 1 });
      expect(service.forecast().team.changeSprint).toBe(1);
    });
  });

  it('calcule en moins de 500 ms le meilleur de cinq calculs d’une Prévision affinée, Note, cinq cibles, run, feedback, équipe et 3 sprints passés (E07-REQ-39, OKR-5)', () => {
    const notes = Array.from({ length: 40 }, (_, i) => `US ${i + 1};${(i % 8) + 1};${i * 2 + 1}`);
    store.replaceBacklogFromPaste(notes.join('\n'));
    store.setTechnique('note');
    store.setNoteMax(70);
    store.setRunStart(20);
    store.setRunEnd(40);
    store.setFeedback(2);
    store.setTeam({ developersAfter: 5, changeSprint: 5 });
    store.setVelocityHistory(EXAMPLE_HISTORY);
    for (const index of [0, 1, 2, 3]) {
      store.setStoryDone(index, true);
    }
    for (const velocity of ['21', '18', '24']) {
      store.addFinishedSprint(velocity);
    }
    const refined = service.forecast();
    expect(service.refinement().pastSprints).toBe(3);
    const durations: number[] = [];
    for (let run = 0; run < 5; run++) {
      // Un historique différent à chaque calcul, dans la Prévision et dans son annonce : les
      // tirages des deux prévisions sont relancés ; les 3 sprints passés restent.
      store.load({
        ...refined,
        velocityHistory: `${refined.velocityHistory} ; ${20 + run}`,
        announcement: {
          ...refined.announcement!,
          velocityHistory: `${refined.announcement!.velocityHistory} ; ${20 + run}`,
        },
      });
      const start = performance.now();
      const rows = service.comparison()!;
      const result = service.result()!;
      const contributions = service.hazardContributions()!;
      const announced = service.announcementResult()!;
      durations.push(performance.now() - start);
      expect(rows).toHaveLength(5);
      expect(result.pastSprints).toBe(3);
      expect(contributions.team).not.toBeNull();
      expect(announced.pastSprints).toBe(0);
    }
    expect(Math.min(...durations)).toBeLessThanOrEqual(500);
  }, 10_000);
});

describe('écart à l’annonce et réannonce (E07, story 7.3)', () => {
  let store: ForecastStore;
  let service: ForecastService;

  /** `valide-v6-affinee.json` : US 1 et 2 cochées, annonce du 14/11/2026, échéance 8. */
  const REFINED: Forecast = (() => {
    const parsed = parseForecastText(
      readFileSync(
        join(resolve(process.cwd(), '..', 'contract'), 'examples', 'valide-v6-affinee.json'),
        'utf8',
      ),
    );
    if (!parsed.ok) {
      throw new Error(parsed.reason);
    }
    return parsed.forecast;
  })();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: DRAFT_STORAGE, useValue: new MemoryStorage() }],
    });
    store = TestBed.inject(ForecastStore);
    service = TestBed.inject(ForecastService);
  });

  /** La même, jamais exportée ni affinée. */
  const ANNOUNCED_DRAFT: Forecast = {
    ...REFINED,
    exportedAt: null,
    announcement: null,
    userStories: REFINED.userStories.map((story) => ({ ...story, done: false })),
  };

  function comparison() {
    return service.announcementComparison()!;
  }

  function addStory(points: string, priority: 'M' | 'S'): number {
    store.addUserStory();
    const index = service.forecast().userStories.length - 1;
    store.updateUserStory(index, 'title', `Ajout ${points}`);
    store.updateUserStory(index, 'points', points);
    store.updateUserStory(index, 'priority', priority);
    return index;
  }

  it('compare les deux prévisions en sprints depuis l’annonce (E07-REQ-11, 20, 29)', () => {
    store.load(REFINED);
    expect(comparison()).toMatchObject({
      announcedOn: '2026-11-14',
      exported: true,
      deadline: 8,
      pastSprints: 0,
      delivered: false,
      initial: { p50: 9, p85: 12 },
      current: { p50: 8, p85: 10 },
      gap: { kind: 'early', sprints: 2 },
      targetGap: null,
      outOfTargetPoints: 0,
    });
    expect(comparison().initial!.chancesWithinDeadline).toBeCloseTo(0.3116, 4);
    expect(comparison().current!.chancesWithinDeadline).toBeCloseTo(0.644, 4);
  });

  it('lit les chances des deux lignes à l’échéance de l’annonce, curseur déplacé compris', () => {
    store.load(REFINED);
    const before = comparison();
    store.setDeadline(12);
    expect(service.result()!.deadline).toBe(12);
    expect(comparison().deadline).toBe(8);
    expect(comparison().current!.chancesWithinDeadline).toBeCloseTo(
      before.current!.chancesWithinDeadline,
      10,
    );
  });

  it('n’a pas de comparaison sans annonce, historique raccourci ou prévision incomplète (E07-REQ-25)', () => {
    store.load({ ...REFINED, announcement: null });
    expect(service.announcementComparison()).toBeNull();
    store.load(REFINED);
    store.setVelocityHistory('22 ; 19 ; 25 ; 17 ; 23');
    expect(service.announcementComparison()).toBeNull();
    store.setVelocityHistory('');
    expect(service.announcementComparison()).toBeNull();
  });

  it('compare sans prévision initiale quand une saisie manquait le jour de l’annonce', () => {
    store.load({ ...REFINED, announcement: { ...REFINED.announcement!, velocityHistory: '' } });
    expect(comparison().initial).toBeNull();
    expect(comparison().gap).toBeNull();
    expect(comparison().current).not.toBeNull();
  });

  it('ne chiffre pas l’écart d’un P85 au plafond (INV-1)', () => {
    store.load(REFINED);
    const result = service.result()!;
    const capped = {
      ...result,
      monteCarlo: { ...result.monteCarlo, p85: MAX_SPRINTS, cappedTrials: 9_000 },
    };
    const stories = service.backlog().userStories;
    const gap = (initial: typeof result, current: typeof result) =>
      compareToAnnouncement(service.forecast(), stories, initial, current)!.gap;
    expect(gap(result, capped)).toEqual({ kind: 'late', sprints: null });
    expect(gap(capped, result)).toEqual({ kind: 'early', sprints: null });
    expect(gap(capped, capped)).toEqual({ kind: 'unknown', sprints: null });
    expect(gap(result, result)).toEqual({ kind: 'held', sprints: 0 });
  });

  it('chiffre l’écart de cible (E07-REQ-30)', () => {
    store.load(REFINED);
    addStory('8', 'M');
    expect(comparison().targetGap).toEqual({ fromPoints: 120, toPoints: 128, stories: 1 });
  });

  it('chiffre l’écart de cible d’une US réestimée, sans US ajoutée (E07-REQ-30)', () => {
    store.load(REFINED);
    const estimated = Number(service.forecast().userStories[2].points);
    store.setActualPoints(2, String(estimated + 8));
    expect(comparison().targetGap).toEqual({ fromPoints: 120, toPoints: 128, stories: 0 });
  });

  it('un sprint sans livraison compte encore dans le feedback observé après une réannonce (E09-REQ-22)', () => {
    store.load(REFINED);
    store.addSprintWithoutDelivery();
    store.addSprintWithoutDelivery();
    const index = addStory('8', 'M');
    store.setStoryFeedback(index, true);
    expect(service.observedFeedback()).toMatchObject({ reviewCount: 2, storyCount: 1 });
    expect(store.reannounce(8)).toBe(true);
    expect(service.refinement().pastSprints).toBe(0);
    expect(service.observedFeedback()).toMatchObject({ reviewCount: 2, storyCount: 1 });
    // Vidée de ses trois cases, l'US n'est ni comptée ni à corriger.
    for (const field of ['title', 'points', 'priority'] as const) {
      store.updateUserStory(index, field, '');
    }
    expect(service.observedFeedback()).toBeNull();
  });

  it('compte les points faits hors cible depuis l’annonce, pas ceux d’avant (E07-REQ-37)', () => {
    store.load(REFINED);
    store.setStoryDone(addStory('5', 'S'), true);
    store.setStoryDone(addStory('3', 'S'), true);
    expect(comparison().outOfTargetPoints).toBe(8);
    expect(comparison().targetGap).toBeNull();
    expect(store.reannounce(8)).toBe(true);
    expect(comparison().outOfTargetPoints).toBe(0);
  });

  it('retrouve par leur titre les US déjà réalisées à l’annonce (E07-REQ-37)', () => {
    store.load(REFINED);
    const before = addStory('5', 'S');
    const since = addStory('3', 'S');
    store.setStoryDone(before, true);
    store.reannounce(8);
    // Décochée : le travail fait depuis compte quand même en entier.
    store.setStoryDone(before, false);
    store.setStoryDone(since, true);
    expect(comparison().outOfTargetPoints).toBe(3);
    // Réestimée, ou sortie de la cible depuis : ce n'est pas du travail fait depuis l'annonce.
    store.setStoryDone(before, true);
    store.setActualPoints(before, '8');
    expect(comparison().outOfTargetPoints).toBe(3);
    store.updateUserStory(0, 'priority', 'S');
    expect(comparison().outOfTargetPoints).toBe(3);
  });

  it('date l’annonce de son export, fait dans la même session, sauf modification depuis (E07-REQ-20)', () => {
    store.load({ ...ANNOUNCED_DRAFT });
    store.markExported('2026-12-01');
    store.setStoryDone(0, true);
    expect(comparison()).toMatchObject({ exported: true, announcedOn: '2026-12-01' });
    store.load({ ...ANNOUNCED_DRAFT });
    store.markExported('2026-12-01');
    store.setDeadline(10);
    store.setStoryDone(0, true);
    expect(comparison().exported).toBe(false);
  });

  it('dit la cible livrée, sans prévision d’aujourd’hui (E07-REQ-06)', () => {
    store.load(REFINED);
    store.addSprintWithoutDelivery();
    service
      .forecast()
      .userStories.forEach(
        (story, index) => /^M/i.test(story.priority) && store.setStoryDone(index, true),
      );
    expect(comparison()).toMatchObject({
      delivered: true,
      current: null,
      gap: null,
      pastSprints: 1,
    });
    expect(comparison().initial!.p85).toBe(12);
  });

  it('nomme le run et le feedback changés, avec leur valeur dans l’annonce (INV-5)', () => {
    store.load(REFINED);
    expect(service.changedHazards()).toEqual({ run: null, feedback: null });
    const { runStartPercent, runEndPercent, feedbackPerReview } = REFINED;
    store.setRunEnd(runEndPercent + 10);
    store.setFeedback(feedbackPerReview + 1);
    expect(service.changedHazards()).toEqual({
      run: { runStartPercent, runEndPercent },
      feedback: feedbackPerReview,
    });
    store.reannounce(8);
    expect(service.changedHazards()).toEqual({ run: null, feedback: null });
  });

  it('remplace l’annonce par la Prévision du jour, recalée sur aujourd’hui (E07-REQ-32, AD-18)', () => {
    store.load({ ...REFINED, team: { ...REFINED.team, changeSprint: 5 } });
    for (const velocity of ['21', '18', '24']) {
      store.addFinishedSprint(velocity);
    }
    const before = service.result()!.monteCarlo;
    expect(store.reannounce(7)).toBe(true);
    const forecast = service.forecast();
    const today = localIsoDate(new Date());
    expect(forecast.deadline).toBe(7);
    expect(forecast.team.changeSprint).toBe(2);
    expect(forecast.announcement).toEqual(
      announcementOf({ ...forecast, exportedAt: today }, today, 6),
    );
    expect(service.refinement().pastSprints).toBe(0);
    expect(comparison().gap).toEqual({ kind: 'held', sprints: 0 });
    // Même reste à faire, même équipe, mêmes graines : la prévision glisse des 3 sprints passés.
    expect(service.result()!.monteCarlo.p85).toBe(before.p85 - 3);
    expect(service.result()!.monteCarlo.p50).toBe(before.p50 - 3);
    // Rejouée à l'identique depuis un fichier.
    const reloaded = parseForecast(JSON.parse(JSON.stringify(forecast)));
    expect(reloaded.ok && reloaded.forecast).toEqual(forecast);
  });

  it('garde un changement d’équipe passé au passé, et une équipe inchangée au sprint 1 au moins', () => {
    store.load({ ...REFINED, team: { ...REFINED.team, changeSprint: 2 } });
    for (let i = 0; i < 3; i++) {
      store.addSprintWithoutDelivery();
    }
    store.reannounce(8);
    expect(service.forecast().team.changeSprint).toBe(-1);
    expect(service.teamChangePassedSince()).toBe(2);
    // Une nouvelle composition se place au prochain sprint, pas au passé.
    store.setTeam({ developersAfter: 7 });
    expect(service.forecast().team.changeSprint).toBe(1);

    store.load({ ...REFINED, team: DEFAULT_TEAM });
    for (let i = 0; i < 3; i++) {
      store.addSprintWithoutDelivery();
    }
    store.reannounce(8);
    expect(service.forecast().team.changeSprint).toBe(1);
  });

  it('refuse une échéance hors de 2 à 20, sans annonce ou historique raccourci', () => {
    store.load(REFINED);
    for (const refused of [1, 21, 6.5, Number.NaN]) {
      expect(store.reannounce(refused)).toBe(false);
    }
    expect(service.forecast().announcement).toBe(REFINED.announcement);
    store.setVelocityHistory('22 ; 19 ; 25 ; 17 ; 23');
    expect(store.reannounce(8)).toBe(false);
    store.load({ ...REFINED, announcement: null });
    expect(store.reannounce(8)).toBe(false);
    expect(service.forecast().announcement).toBeNull();
  });
});

describe('noms et parts de run des sprints (format v8)', () => {
  function open(history: string) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: null }] });
    const store = TestBed.inject(ForecastStore);
    store.setVelocityHistory(history);
    return { store, service: TestBed.inject(ForecastService) };
  }

  it('nomme un sprint de l’historique sans garder d’annonce ; un nom effacé ne laisse rien', () => {
    const { store, service } = open('20 ; 22 ; 24');
    store.setSprintName(1, ' Sprint B ');
    expect(service.forecast().sprintDetails).toEqual([
      { name: '', runPoints: null },
      { name: 'Sprint B', runPoints: null },
    ]);
    expect(service.announcement()).toBeNull();
    store.setSprintName(1, '  ');
    expect(service.forecast().sprintDetails).toEqual([]);
    store.setSprintName(3, 'hors historique');
    expect(service.forecast().sprintDetails).toEqual([]);
  });

  it('ajoute un sprint fini avec son nom et sa part de run ; l’annonce garde les noms d’avant', () => {
    const { store, service } = open('20 ; 22 ; 24');
    store.setSprintName(0, 'S1');
    expect(store.addFinishedSprint('26', { name: 'S4', runPoints: '6' })).toBe(true);
    expect(service.historySprints().map(({ name, runPoints }) => [name, runPoints])).toEqual([
      ['S1', null],
      ['', null],
      ['', null],
      ['S4', 6],
    ]);
    expect(service.announcement()!.sprintDetails).toEqual([{ name: 'S1', runPoints: null }]);
    expect(service.observedRun()).toMatchObject({ sprintCount: 1, runPoints: 6, velocity: 26 });
  });

  it('n’ajoute rien quand la part de run dépasse la vélocité (E09-REQ-04)', () => {
    const { store, service } = open('20 ; 22 ; 24');
    const before = service.forecast();
    expect(store.addFinishedSprint('10', { name: 'S4', runPoints: '11' })).toBe(false);
    expect(store.addFinishedSprint('10', { name: 'S4', runPoints: 'x' })).toBe(false);
    expect(service.forecast()).toBe(before);
  });

  it('garde une part de run corrigée telle que saisie, refusée hors du run observé (INV-11)', () => {
    const { store, service } = open('20 ; 22 ; 24');
    store.addFinishedSprint('26', { name: '', runPoints: '6' });
    store.setSprintRun(3, '30');
    expect(service.historySprints()[3]).toMatchObject({ runText: '30', runPoints: null });
    expect(service.historySprints()[3].runError).toContain('dépasse la vélocité');
    expect(service.observedRun()).toBeNull();
    store.setSprintRun(3, '');
    expect(service.forecast().sprintDetails).toEqual([]);
  });

  it('garde les parts de run après une réannonce (E09-REQ-22)', () => {
    const { store, service } = open('20 ; 22 ; 24');
    store.addFinishedSprint('26', { name: 'S4', runPoints: '6' });
    expect(store.reannounce(5)).toBe(true);
    expect(service.refinement().pastSprints).toBe(0);
    expect(service.observedRun()).toMatchObject({ sprintCount: 1 });
  });
});

describe('feedback observé (E09-REQ-05, 06, 07, 09, 22, 23)', () => {
  function open(history = '20 ; 22 ; 24') {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: null }] });
    const store = TestBed.inject(ForecastStore);
    store.replaceBacklogFromPaste('A;20;M\nB;30;M\nC;8;C');
    store.setVelocityHistory(history);
    return { store, service: TestBed.inject(ForecastService) };
  }
  const added = (service: ForecastService) =>
    service.forecast().userStories.map((story) => story.addedAfterSprint);

  it('rattache chaque US ajoutée au dernier sprint fini ; une US déjà là, au sprint où on la coche', () => {
    const { store, service } = open();
    store.addUserStory();
    store.setStoryDone(0, true);
    store.appendBacklogFromPaste('D;5;M');
    expect(added(service)).toEqual([null, null, null, null, null]);
    store.setStoryFeedback(4, true);
    expect(service.forecast().userStories[4].feedback).toBe(false);

    store.addFinishedSprint('26');
    store.appendBacklogFromPaste('E;5;M');
    store.addSprintWithoutDelivery();
    store.addUserStory();
    expect(added(service).slice(5)).toEqual([1, 2]);
    // Marquée plus tard, l'US reste rattachée au sprint de son ajout.
    store.addFinishedSprint('24');
    store.setStoryFeedback(5, true);
    expect(service.forecast().userStories[5]).toMatchObject({
      feedback: true,
      addedAfterSprint: 1,
    });
    // Une US déjà là avant tout sprint fini se coche aussi (choix du PO du 2026-12-18) : elle est
    // rattachée au dernier sprint fini, et le reste décochée.
    store.setStoryFeedback(0, true);
    expect(service.forecast().userStories[0]).toMatchObject({
      feedback: true,
      addedAfterSprint: 3,
    });
    store.setStoryFeedback(0, false);
    expect(service.forecast().userStories[0]).toMatchObject({
      feedback: false,
      addedAfterSprint: 3,
    });
  });

  it('compte les US marquées et leurs points réels, par sprint review, sans livraison comprise', () => {
    const { store, service } = open();
    store.addFinishedSprint('26');
    store.appendBacklogFromPaste('D;5;M\nE;8;S');
    expect(service.observedFeedback()).toBeNull();
    store.setStoryFeedback(3, true);
    store.setStoryFeedback(4, true);
    expect(service.observedFeedback()).toMatchObject({
      reviewCount: 1,
      storyCount: 2,
      pointsPerReview: 13,
    });
    store.addSprintWithoutDelivery();
    store.setActualPoints(3, '8');
    expect(service.observedFeedback()).toMatchObject({
      reviewCount: 2,
      storiesPerReview: 1,
      pointsPerReview: 8,
    });
    // Une US décochée ou supprimée sort de l'observé.
    store.setStoryFeedback(3, false);
    expect(service.observedFeedback()!.storyCount).toBe(1);
    store.removeUserStory(4);
    expect(service.observedFeedback()).toBeNull();
  });

  it('montre « 0 US » dès qu’un sprint a une part de run : le PO observe', () => {
    const { store, service } = open();
    store.setFeedback(1);
    store.addFinishedSprint('26', { name: '', runPoints: '6' });
    expect(service.observedFeedback()).toMatchObject({
      reviewCount: 1,
      storiesPerReview: 0,
      estimatedStories: 1,
      estimatedPoints: 7.25,
      advice: 'lower',
    });
  });

  it('garde toutes les revues depuis la première annonce après deux réannonces (E09-REQ-22)', () => {
    const { store, service } = open();
    store.addFinishedSprint('26');
    store.appendBacklogFromPaste('D;5;M');
    store.setStoryFeedback(3, true);
    expect(store.reannounce(5)).toBe(true);
    expect(service.announcement()!.firstAnnouncedSprints).toBe(3);
    store.addFinishedSprint('24');
    expect(store.reannounce(5)).toBe(true);
    expect(service.announcement()!.firstAnnouncedSprints).toBe(3);
    store.addFinishedSprint('25');
    store.appendBacklogFromPaste('E;5;M');
    expect(added(service).at(-1)).toBe(3);
    expect(service.observedFeedback()).toMatchObject({ reviewCount: 3, storyCount: 1 });
  });

  it('ne change aucune prévision quand une US est marquée (E09-REQ-20)', () => {
    const { store, service } = open();
    store.addFinishedSprint('26');
    store.appendBacklogFromPaste('D;5;M');
    const result = service.result();
    expect(result).not.toBeNull();
    store.setStoryFeedback(3, true);
    expect(service.result()).toEqual(result);
  });

  it('donne à part les points hors cible réalisés depuis l’annonce, dès un sprint fini (E09-REQ-23)', () => {
    const { store, service } = open();
    store.setTarget({ kind: 'must' });
    store.setStoryDone(2, true);
    expect(service.outOfTargetWork()).toBeNull();
    store.addFinishedSprint('26', { name: '', runPoints: '6' });
    expect(service.outOfTargetWork()).toEqual({ points: 8, sprintCount: 1 });
    expect(service.observedRun()).toMatchObject({ runPoints: 6, velocity: 26 });
    expect(service.announcementComparison()!.outOfTargetPoints).toBe(8);
  });
});
