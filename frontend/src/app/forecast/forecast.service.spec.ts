import { TestBed } from '@angular/core/testing';
import { DEFAULT_NOTE_MAX, DEFAULT_SEED, TRIAL_COUNT } from '../model';
import { ForecastService } from './forecast.service';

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

  beforeEach(() => {
    service = TestBed.inject(ForecastService);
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
});
