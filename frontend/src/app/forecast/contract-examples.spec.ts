import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { Forecast, ForecastResult, parseForecastText } from '../model';
import { DRAFT_STORAGE } from './draft-storage';
import { ForecastStore } from './forecast-store';
import { ForecastService } from './forecast.service';

/**
 * Chiffres des exemples du contrat, relevés avant la version 4 du format (story 8.1) : chaque
 * fichier v1 à v3, converti en v4 puis en v5, doit redonner les mêmes P50, P85 et chances (INV-7,
 * INV-10). Ceux du fichier v4 sont relevés avant la version 5 (story 4.1), ceux du fichier v5 avant
 * la version 6 (story 7.1).
 */
const EXAMPLES_DIR = join(resolve(process.cwd(), '..', 'contract'), 'examples');

interface Figures {
  readonly result: {
    readonly p50: number;
    readonly p85: number;
    readonly monteCarlo: number;
    readonly gaussP50: number;
    readonly gaussP85: number;
    readonly gauss: number;
    readonly points: number;
  };
  readonly comparison: readonly {
    readonly target: { readonly kind: string; readonly noteMax?: number };
    readonly points: number;
    readonly p85: number | null;
    readonly monteCarlo: number | null;
    readonly gauss: number | null;
  }[];
}

/** Chiffres relevés avant la story 8.1, par exemple du contrat. */
const BEFORE_V4: Readonly<Record<string, Figures>> = {
  'valide-moscow.json': {
    result: { p50: 1, p85: 1, monteCarlo: 1, gaussP50: 1, gaussP85: 1, gauss: 1, points: 21 },
    comparison: [
      { target: { kind: 'must' }, points: 21, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'mustShould' }, points: 21, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'mustShouldCould' }, points: 23.5, p85: 2, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'all' }, points: 23.5, p85: 2, monteCarlo: 1, gauss: 1 },
    ],
  },
  'valide-note.json': {
    result: { p50: 1, p85: 1, monteCarlo: 1, gaussP50: 1, gaussP85: 1, gauss: 1, points: 8 },
    comparison: [
      { target: { kind: 'notesUpTo', noteMax: 10 }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'notesUpTo', noteMax: 25 }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'notesUpTo', noteMax: 50 }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'all' }, points: 29, p85: 2, monteCarlo: 1, gauss: 1 },
    ],
  },
  'valide-v2-brouillon.json': {
    result: { p50: 1, p85: 1, monteCarlo: 1, gaussP50: 1, gaussP85: 1, gauss: 1, points: 8 },
    comparison: [
      { target: { kind: 'notesUpTo', noteMax: 10 }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'notesUpTo', noteMax: 25 }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'notesUpTo', noteMax: 50 }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'all' }, points: 29, p85: 2, monteCarlo: 1, gauss: 1 },
    ],
  },
  'valide-v2-export.json': {
    result: { p50: 1, p85: 1, monteCarlo: 1, gaussP50: 1, gaussP85: 1, gauss: 1, points: 21 },
    comparison: [
      { target: { kind: 'must' }, points: 21, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'mustShould' }, points: 21, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'mustShouldCould' }, points: 23.5, p85: 2, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'all' }, points: 23.5, p85: 2, monteCarlo: 1, gauss: 1 },
    ],
  },
  'valide-v3-run-feedback.json': {
    result: { p50: 2, p85: 2, monteCarlo: 0.9941, gaussP50: 1, gaussP85: 2, gauss: 1, points: 29 },
    comparison: [
      { target: { kind: 'must' }, points: 21, p85: 2, monteCarlo: 0.9996, gauss: 1 },
      { target: { kind: 'mustShould' }, points: 29, p85: 2, monteCarlo: 0.9941, gauss: 1 },
      { target: { kind: 'mustShouldCould' }, points: 32, p85: 3, monteCarlo: 0.9644, gauss: 1 },
      { target: { kind: 'all' }, points: 32, p85: 3, monteCarlo: 0.9644, gauss: 1 },
    ],
  },
  'valide-v3-note.json': {
    result: { p50: 2, p85: 2, monteCarlo: 1, gaussP50: 1, gaussP85: 2, gauss: 1, points: 21 },
    comparison: [
      { target: { kind: 'notesUpTo', noteMax: 10 }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'notesUpTo', noteMax: 25 }, points: 21, p85: 2, monteCarlo: 1, gauss: 1 },
      { target: { kind: 'notesUpTo', noteMax: 30 }, points: 21, p85: 2, monteCarlo: 1, gauss: 1 },
      {
        target: { kind: 'notesUpTo', noteMax: 50 },
        points: 29,
        p85: 3,
        monteCarlo: 0.9966,
        gauss: 1,
      },
      { target: { kind: 'all' }, points: 50, p85: 6, monteCarlo: 0.8966, gauss: 1 },
    ],
  },
};

/** `valide-v3-mvp.json` avant la story 8.1 : cible « Le MVP », puis « Tout le backlog ». */
const MVP_BEFORE_V4 = {
  result: { p50: 1, p85: 2, monteCarlo: 0.9986, gaussP50: 1, gaussP85: 2, gauss: 1, points: 26 },
  mvp: { target: { kind: 'mvp' }, points: 26, p85: 2, monteCarlo: 0.9986, gauss: 1 },
  all: { target: { kind: 'all' }, points: 37, p85: 4, monteCarlo: 0.9403, gauss: 1 },
};

/** `valide-v4-jira.json` avant la story 4.1, relevé sur le code d'avant le format v5. */
const JIRA_BEFORE_V5: Figures = {
  result: { p50: 1, p85: 2, monteCarlo: 1, gaussP50: 1, gaussP85: 2, gauss: 1, points: 26 },
  comparison: [
    { target: { kind: 'critical' }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'upToHigh' }, points: 21, p85: 1, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'upToMedium' }, points: 26, p85: 2, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'upToLow' }, points: 34, p85: 2, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'all' }, points: 37, p85: 2, monteCarlo: 1, gauss: 1 },
  ],
};

/** `valide-v5-equipe.json` avant la story 7.1, relevé sur le code d'avant le format v6. */
const EQUIPE_BEFORE_V6: Figures = {
  result: { p50: 1, p85: 2, monteCarlo: 1, gaussP50: 1, gaussP85: 2, gauss: 1, points: 26 },
  comparison: [
    { target: { kind: 'critical' }, points: 8, p85: 1, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'upToHigh' }, points: 21, p85: 2, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'upToMedium' }, points: 26, p85: 2, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'upToLow' }, points: 34, p85: 2, monteCarlo: 1, gauss: 1 },
    { target: { kind: 'all' }, points: 37, p85: 3, monteCarlo: 0.9985, gauss: 1 },
  ],
};

/**
 * `valide-v6-affinee.json` (story 7.1) : chiffres de l'annonce (Must, 120 points) et d'aujourd'hui
 * (US 1 et 2 cochées, 99 points restants, run recalé), notés dans
 * `contract/adr-format-v6-affinage.md` ; les stories 7.2 à 7.4 s'en servent.
 */
const REFINED_FIGURES = {
  announcement: {
    p50: 9,
    p85: 12,
    monteCarlo: 0.3116,
    gaussP50: 6,
    gaussP85: 7,
    gauss: 0.999999997612991,
    points: 120,
  },
  today: { p50: 8, p85: 10, monteCarlo: 0.644, gaussP50: 5, gaussP85: 6, gauss: 1, points: 99 },
};

/**
 * `valide-v7-reestimee.json` : la Prévision de `valide-v6-affinee.json`, US 3 et 9 réestimées
 * (13 → 21 et 13 → 20 points) ; chiffres d'aujourd'hui sur les 114 points réels restants, notés
 * dans `contract/adr-format-v7-points-reels.md`.
 */
const REESTIMATED_TODAY = {
  p50: 9,
  p85: 11,
  monteCarlo: 0.3973,
  gaussP50: 6,
  gaussP85: 6,
  gauss: 0.9999999999774929,
  points: 114,
};

/** Chiffres d'un Résultat, comme ceux relevés. */
function resultFigures(result: ForecastResult): Figures['result'] {
  return {
    p50: result.monteCarlo.p50,
    p85: result.monteCarlo.p85,
    monteCarlo: result.monteCarlo.chancesWithinDeadline,
    gaussP50: result.gauss.p50,
    gaussP85: result.gauss.p85,
    gauss: result.gauss.chancesWithinDeadline,
    points: result.targetPoints,
  };
}

function figuresOf(name: string): Figures & { readonly conversion: string | undefined } {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: null }] });
  const store = TestBed.inject(ForecastStore);
  const service = TestBed.inject(ForecastService);
  const parsed = parseForecastText(readFileSync(join(EXAMPLES_DIR, name), 'utf8'));
  if (!parsed.ok) {
    throw new Error(`${name} : ${parsed.reason}`);
  }
  store.load(parsed.forecast);
  const result = service.result()!;
  return {
    conversion: parsed.conversion,
    result: resultFigures(result),
    comparison: service.comparison()!.map((row) => ({
      target: row.target,
      points: row.points,
      p85: row.monteCarlo?.p85 ?? null,
      monteCarlo: row.monteCarlo?.chancesWithinDeadline ?? null,
      gauss: row.gauss?.chancesWithinDeadline ?? null,
    })),
  };
}

describe('chiffres des exemples du contrat, avant et après les formats v4 et v5 (INV-7, INV-10)', () => {
  for (const [name, before] of Object.entries(BEFORE_V4)) {
    it(`redonne les chiffres de ${name}`, () => {
      const { conversion, ...after } = figuresOf(name);
      expect(after).toEqual(before);
      expect(conversion).toBeUndefined();
    });
  }

  it('redonne les chiffres de valide-v3-mvp.json, converti en MoSCoW (E08-REQ-09, 10)', () => {
    const after = figuresOf('valide-v3-mvp.json');
    expect(after.conversion).toContain('Cette prévision était en MVP');
    expect(after.result).toEqual(MVP_BEFORE_V4.result);
    expect(after.comparison.map((row) => row.target.kind)).toEqual([
      'must',
      'mustShould',
      'mustShouldCould',
      'all',
    ]);
    // « Les Must » a les US et les chiffres de l'ancien « Le MVP » ; « Tout le backlog » ne change pas.
    expect({ ...after.comparison[0], target: { kind: 'mvp' } }).toEqual(MVP_BEFORE_V4.mvp);
    expect(after.comparison[3]).toEqual(MVP_BEFORE_V4.all);
  });

  it('compare les cinq cibles de valide-v4-jira.json, de Critique à tout le backlog (E08-REQ-05, 06)', () => {
    const after = figuresOf('valide-v4-jira.json');
    expect(after.comparison.map((row) => [row.target.kind, row.points])).toEqual([
      ['critical', 8],
      ['upToHigh', 21],
      ['upToMedium', 26],
      ['upToLow', 34],
      ['all', 37],
    ]);
    expect(after.result.points).toBe(26);
  });

  it('redonne les chiffres de valide-v4-jira.json, converti en v5 avec l’équipe par défaut (E04-REQ-23)', () => {
    const { conversion, ...after } = figuresOf('valide-v4-jira.json');
    expect(after).toEqual(JIRA_BEFORE_V5);
    expect(conversion).toBeUndefined();
  });

  it('redonne les chiffres de valide-v5-equipe.json, converti en v6 (E07-REQ-16, INV-10)', () => {
    const { conversion, ...after } = figuresOf('valide-v5-equipe.json');
    expect(after).toEqual(EQUIPE_BEFORE_V6);
    expect(conversion).toBeUndefined();
  });

  it('ouvre chaque exemple v1 à v5 sans annonce, sans US cochée ni sprint sans livraison (E07-REQ-16)', () => {
    const legacy = readdirSync(EXAMPLES_DIR).filter(
      (name) =>
        name.startsWith('valide-') &&
        !name.startsWith('valide-v6') &&
        !name.startsWith('valide-v7') &&
        !name.startsWith('valide-v8') &&
        !name.startsWith('valide-v9'),
    );
    expect(legacy.length).toBeGreaterThanOrEqual(10);
    for (const name of legacy) {
      const parsed = parseForecastText(readFileSync(join(EXAMPLES_DIR, name), 'utf8'));
      expect(parsed.ok, name).toBe(true);
      if (parsed.ok) {
        expect(parsed.forecast.schemaVersion, name).toBe(9);
        expect(
          parsed.forecast.userStories.some((story) => story.actualPoints !== null),
          name,
        ).toBe(false);
        expect(parsed.forecast.announcement, name).toBeNull();
        expect(parsed.forecast.sprintsWithoutDelivery, name).toBe(0);
        expect(
          parsed.forecast.userStories.some((story) => story.done),
          name,
        ).toBe(false);
      }
    }
  });

  it('donne les chiffres de valide-v6-affinee.json, à l’annonce et aujourd’hui (E07-REQ-02, 10, 14)', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: null }] });
    const store = TestBed.inject(ForecastStore);
    const service = TestBed.inject(ForecastService);
    const parsed = parseForecastText(
      readFileSync(join(EXAMPLES_DIR, 'valide-v6-affinee.json'), 'utf8'),
    );
    expect(parsed.ok).toBe(true);
    store.load((parsed as { forecast: Forecast }).forecast);
    expect(resultFigures(service.announcementResult()!)).toEqual(REFINED_FIGURES.announcement);
    expect(resultFigures(service.result()!)).toEqual(REFINED_FIGURES.today);
    expect(service.targetSummary()).toMatchObject({
      points: 120,
      donePoints: 21,
      doneStoryCount: 2,
      remainingPoints: 99,
    });
  });

  it('donne les chiffres de valide-v7-reestimee.json : l’annonce comme en v6, aujourd’hui sur les points réels', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: null }] });
    const store = TestBed.inject(ForecastStore);
    const service = TestBed.inject(ForecastService);
    const parsed = parseForecastText(
      readFileSync(join(EXAMPLES_DIR, 'valide-v7-reestimee.json'), 'utf8'),
    );
    expect(parsed.ok).toBe(true);
    store.load((parsed as { forecast: Forecast }).forecast);
    // L'annonce n'a aucun point réel : mêmes chiffres que celle de valide-v6-affinee.json.
    expect(resultFigures(service.announcementResult()!)).toEqual(REFINED_FIGURES.announcement);
    expect(resultFigures(service.result()!)).toEqual(REESTIMATED_TODAY);
    // US 3 réestimée de 13 à 21 points, US 9 de 13 à 20 : 15 points de plus dans la cible.
    expect(service.targetSummary()).toMatchObject({
      points: 135,
      estimatedPoints: 120,
      donePoints: 21,
      doneStoryCount: 2,
      remainingPoints: 114,
    });
  });

  it('donne le run observé de valide-v8-run-observe.json : 19 points sur 75 en 3 sprints, sans toucher Gauss (E09-REQ-08, 20)', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: null }] });
    const store = TestBed.inject(ForecastStore);
    const service = TestBed.inject(ForecastService);
    const parsed = parseForecastText(
      readFileSync(join(EXAMPLES_DIR, 'valide-v8-run-observe.json'), 'utf8'),
    );
    expect(parsed.ok).toBe(true);
    const { forecast } = parsed as { forecast: Forecast };
    store.load(forecast);
    expect(resultFigures(service.announcementResult()!)).toEqual(REFINED_FIGURES.announcement);
    expect(service.observedRun()).toMatchObject({
      sprintCount: 3,
      runPoints: 19,
      velocity: 75,
      advice: 'raise',
    });
    // Run estimé à 21 points réalisés sur 120 : 10 % + 20 % × 17,5 %.
    expect(service.observedRun()!.estimatedShare).toBeCloseTo(0.135, 10);
    const result = service.result();
    store.load({ ...forecast, sprintDetails: [] });
    expect(service.observedRun()).toBeNull();
    expect(service.result()).toEqual(result);
  });

  it('donne le feedback observé de valide-v9-feedback-observe.json : 5 US et 32 points en 3 revues, l’exemple du PRD (E09-REQ-09, 23)', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DRAFT_STORAGE, useValue: null }] });
    const service = TestBed.inject(ForecastService);
    const parsed = parseForecastText(
      readFileSync(join(EXAMPLES_DIR, 'valide-v9-feedback-observe.json'), 'utf8'),
    );
    expect(parsed.ok).toBe(true);
    TestBed.inject(ForecastStore).load((parsed as { forecast: Forecast }).forecast);
    expect(resultFigures(service.announcementResult()!)).toEqual(REFINED_FIGURES.announcement);
    const feedback = service.observedFeedback()!;
    expect(feedback).toMatchObject({ reviewCount: 3, storyCount: 5, advice: 'raise' });
    expect(feedback.storiesPerReview).toBeCloseTo(5 / 3, 10);
    expect(feedback.pointsPerReview).toBeCloseTo(32 / 3, 10);
    expect(service.outOfTargetWork()).toEqual({ points: 3, sprintCount: 3 });

    // « Reprendre les valeurs observées » (E09-REQ-12 à 16, 20) : 20 % → 40 % et 1,5 US.
    const before = service.result()!;
    TestBed.inject(ForecastStore).setHazards(service.observedAdoption()!.hazards);
    expect(service.forecast()).toMatchObject({
      runStartPercent: 20,
      runEndPercent: 40,
      feedbackPerReview: 1.5,
    });
    expect(service.changedHazards()).toEqual({
      run: { runStartPercent: 10, runEndPercent: 30 },
      feedback: 1,
    });
    expect(service.result()!.gauss).toEqual(before.gauss);
    expect(service.result()!.monteCarlo.p85).toBeGreaterThanOrEqual(before.monteCarlo.p85);
    // Repris, l'observé ne demande plus rien : un second clic ne décale pas la rampe.
    expect(service.observedAdoption()).toMatchObject({ changes: false });
    // Le JSON d'après la reprise redonne les mêmes réglages et les mêmes chiffres (INV-7).
    const adopted = service.forecast();
    const figures = resultFigures(service.result()!);
    const reread = parseForecastText(JSON.stringify(adopted));
    expect(reread).toMatchObject({ ok: true, forecast: adopted });
    TestBed.inject(ForecastStore).load((reread as { forecast: Forecast }).forecast);
    expect(resultFigures(service.result()!)).toEqual(figures);
  });
});
