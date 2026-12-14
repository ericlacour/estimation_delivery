import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { parseForecastText } from '../model';
import { DRAFT_STORAGE } from './draft-storage';
import { ForecastStore } from './forecast-store';
import { ForecastService } from './forecast.service';

/**
 * Chiffres des exemples du contrat, relevés avant la version 4 du format (story 8.1) : chaque
 * fichier v1 à v3, converti en v4 puis en v5, doit redonner les mêmes P50, P85 et chances (INV-7,
 * INV-10). Ceux du fichier v4 sont relevés avant la version 5 (story 4.1).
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
    result: {
      p50: result.monteCarlo.p50,
      p85: result.monteCarlo.p85,
      monteCarlo: result.monteCarlo.chancesWithinDeadline,
      gaussP50: result.gauss.p50,
      gaussP85: result.gauss.p85,
      gauss: result.gauss.chancesWithinDeadline,
      points: result.targetPoints,
    },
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
});
