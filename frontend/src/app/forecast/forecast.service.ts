import { Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import {
  ParsedVelocityHistory,
  ValidatedBacklog,
  parseVelocityHistory,
  pasteToRawUserStories,
  validateBacklog,
} from '../backlog-import';
import {
  MonteCarloOutput,
  VelocityStats,
  chancesWithin,
  computeGauss,
  computeVelocityStats,
  sampleFutures,
  simulateMonteCarlo,
} from '../engine';
import {
  COMPARISON_NOTE_MAXES,
  DEADLINE_MAX,
  DEADLINE_MIN,
  DEFAULT_NOTE_MAX,
  DeliveryTarget,
  ILLUSTRATIVE_FUTURES,
  Forecast,
  ForecastResult,
  MAX_SPRINTS,
  MIN_VELOCITY_SPRINTS,
  NOTE_MAX,
  NOTE_MIN,
  PrioritizationTechnique,
  RawUserStory,
  SprintShare,
  TARGET_KINDS,
  TRIAL_COUNT,
  comparisonTargetsFor,
  createEmptyForecast,
  createExampleForecast,
  defaultTargetFor,
  isInTarget,
  isSameTarget,
  isSameForecast,
  isTargetOf,
  parseForecast,
} from '../model';
import { DRAFT_KEY, DRAFT_STORAGE } from './draft-storage';

/** Une cible proposée, avec ses points. */
export interface TargetOption {
  readonly target: DeliveryTarget;
  readonly points: number;
  readonly storyCount: number;
}

/** Résumé de la cible affichée. */
export interface TargetSummary {
  readonly points: number;
  readonly storyCount: number;
  readonly backlogPoints: number;
  readonly backlogStoryCount: number;
  /** Part des points du backlog, de 0 à 1. */
  readonly pointsShare: number;
  /** Numéros des US de la cible. */
  readonly storyNumbers: ReadonlySet<number>;
}

/** Une ligne de la comparaison des cibles. */
export interface TargetComparisonRow {
  readonly target: DeliveryTarget;
  readonly points: number;
  readonly storyCount: number;
  /** Cible affichée. */
  readonly active: boolean;
  /** Simulation Monte Carlo de la cible, ou `null` si elle ne contient aucun point. */
  readonly monteCarlo: {
    readonly p85: number;
    readonly chancesWithinDeadline: number;
    readonly cappedTrials: number;
  } | null;
  /**
   * Loi de Gauss de la cible (historique, points de la ligne, échéance ; ni run, ni feedback, ni
   * équipe : INV-2), ou `null` si elle ne contient aucun point.
   */
  readonly gauss: {
    readonly chancesWithinDeadline: number;
  } | null;
}

/** Case modifiable d'une US. */
export type UserStoryField = keyof RawUserStory;

/** Ce qui manque pour calculer. */
export interface MissingInputs {
  readonly backlog: boolean;
  readonly target: boolean;
  readonly velocity: boolean;
}

/** Données ignorées par le calcul, annoncées au-dessus du résultat (INV-11). */
export interface IgnoredInputs {
  readonly userStories: number;
  readonly sprints: number;
}

/**
 * Service d'état unique : seul à modifier la Prévision. Les composants la lisent par des
 * signaux ; le Résultat est recalculé à chaque changement, jamais stocké.
 */
@Injectable({ providedIn: 'root' })
export class ForecastService {
  private readonly storage = inject(DRAFT_STORAGE);

  /** Message sur un brouillon écarté au démarrage ; effacé à la première saisie. */
  readonly draftNotice = signal<string | null>(null);

  /** Message quand le brouillon ne peut pas être enregistré (INV-11 : rien n'est avalé). */
  readonly draftSaveError = signal<string | null>(null);

  private readonly state = signal<Forecast>(this.readDraft());

  /** Prévision en cours, en lecture seule. */
  readonly forecast: Signal<Forecast> = this.state.asReadonly();

  /**
   * N saisi dans le champ et absent de 10, 25, 50 : sa ligne reste dans la comparaison quand on
   * choisit une autre cible. En mémoire seulement, hors Prévision (décision du PO du 2026-12-09).
   */
  private readonly typedNoteMax = signal<number | null>(rememberedNoteMax(this.state(), true));

  /** Dernier N d'une cible Note, saisi ou choisi, repris au retour sur les notes. En mémoire seulement. */
  private readonly lastNoteMax = signal<number | null>(rememberedNoteMax(this.state(), false));

  readonly backlog: Signal<ValidatedBacklog> = computed(() => {
    const { userStories, technique } = this.state();
    return validateBacklog(userStories, technique);
  });

  /** Rien à perdre : aucune US ni historique saisis. « Charger l'exemple » n'est proposé qu'alors. */
  readonly isBlank: Signal<boolean> = computed(() => {
    const { userStories, velocityHistory } = this.state();
    return userStories.length === 0 && velocityHistory.trim() === '';
  });

  readonly velocity: Signal<ParsedVelocityHistory> = computed(() =>
    parseVelocityHistory(this.state().velocityHistory),
  );

  readonly velocityStats: Signal<VelocityStats> = computed(() =>
    computeVelocityStats(this.velocity().velocities),
  );

  readonly targetOptions: Signal<readonly TargetOption[]> = computed(() => {
    const { technique, target } = this.state();
    return TARGET_KINDS[technique].map((kind) => {
      const option: DeliveryTarget =
        kind === target.kind
          ? target
          : kind === 'notesUpTo'
            ? { kind, noteMax: this.currentNoteMax() }
            : { kind };
      const stories = this.backlog().userStories.filter((story) => isInTarget(story, option));
      return {
        target: option,
        points: sumPoints(stories),
        storyCount: stories.length,
      };
    });
  });

  readonly targetSummary: Signal<TargetSummary> = computed(() => {
    const target = this.state().target;
    const all = this.backlog().userStories;
    const inTarget = all.filter((story) => isInTarget(story, target));
    const points = sumPoints(inTarget);
    const backlogPoints = sumPoints(all);
    return {
      points,
      storyCount: inTarget.length,
      backlogPoints,
      backlogStoryCount: all.length,
      pointsShare: backlogPoints > 0 ? points / backlogPoints : 0,
      storyNumbers: new Set(inTarget.map((story) => story.number)),
    };
  });

  readonly missingInputs: Signal<MissingInputs> = computed(() => ({
    backlog: this.backlog().userStories.length === 0,
    target: this.targetSummary().points <= 0,
    velocity: this.velocity().velocities.length < MIN_VELOCITY_SPRINTS,
  }));

  readonly ignoredInputs: Signal<IgnoredInputs> = computed(() => ({
    userStories: this.backlog().invalidNumbers.size,
    sprints: this.velocity().errors.length,
  }));

  /** Cibles de la comparaison avec leurs US valides, dans l'ordre d'affichage. */
  private readonly comparisonTargets = computed(() => {
    const { technique, target } = this.state();
    const stories = this.backlog().userStories;
    return comparisonTargetsFor(technique, target, this.typedNoteMax()).map((option) => {
      const inTarget = stories.filter((story) => isInTarget(story, option));
      return { target: option, points: sumPoints(inTarget), storyCount: inTarget.length };
    });
  });

  /**
   * Entrées des simulations. Égales d'un changement à l'autre (titre modifié, autre ligne
   * choisie dans la comparaison, échéance…), elles ne relancent aucun tirage : l'échéance ne
   * change que les chances, lues sur les décomptes déjà tirés (R15).
   */
  private readonly simulationInputs = computed(
    () => {
      const { seed } = this.state();
      const totals = new Set(
        [...this.comparisonTargets().map((row) => row.points), this.targetSummary().points].filter(
          (points) => points > 0,
        ),
      );
      return {
        velocities: this.velocity().velocities,
        seed,
        totals: [...totals].sort((a, b) => a - b),
      };
    },
    {
      equal: (a, b) =>
        a.seed === b.seed &&
        sameNumbers(a.velocities, b.velocities) &&
        sameNumbers(a.totals, b.totals),
    },
  );

  /**
   * Une simulation de 10 000 tirages par total de points distinct, avec la graine de la
   * Prévision : la cible affichée et sa ligne de la comparaison partagent la même.
   */
  private readonly simulations: Signal<ReadonlyMap<number, MonteCarloOutput>> = computed(() => {
    const { velocities, seed, totals } = this.simulationInputs();
    const outputs = new Map<number, MonteCarloOutput>();
    if (velocities.length < MIN_VELOCITY_SPRINTS) {
      return outputs;
    }
    for (const targetPoints of totals) {
      outputs.set(
        targetPoints,
        simulateMonteCarlo({
          velocities,
          targetPoints,
          trials: TRIAL_COUNT,
          maxSprints: MAX_SPRINTS,
          seed,
        }),
      );
    }
    return outputs;
  });

  /** Trois futurs tirés avec la graine de la Prévision, pour l'aide ; `null` sans prévision. */
  readonly illustrativeFutures: Signal<readonly (readonly number[])[] | null> = computed(() => {
    const result = this.result();
    if (!result) {
      return null;
    }
    return sampleFutures({
      velocities: this.velocity().velocities,
      targetPoints: result.targetPoints,
      count: ILLUSTRATIVE_FUTURES,
      maxSprints: MAX_SPRINTS,
      seed: result.seed,
    });
  });

  /** Comparaison des cibles de la technique, ou `null` tant qu'une saisie manque. */
  readonly comparison: Signal<readonly TargetComparisonRow[] | null> = computed(() => {
    if (this.result() === null) {
      return null;
    }
    const { target: current, deadline } = this.state();
    const outputs = this.simulations();
    const velocities = this.velocity().velocities;
    return this.comparisonTargets().map((row) => {
      const output = outputs.get(row.points);
      // Mêmes entrées que la carte Gauss : la ligne affichée a les mêmes chances qu'elle.
      const gauss = output
        ? computeGauss({ velocities, targetPoints: row.points, deadline, maxSprints: MAX_SPRINTS })
        : null;
      return {
        ...row,
        active: isSameTarget(row.target, current),
        monteCarlo: output
          ? {
              p85: output.p85,
              chancesWithinDeadline: chancesWithin(output, deadline),
              cappedTrials: output.cappedTrials,
            }
          : null,
        gauss: gauss ? { chancesWithinDeadline: gauss.chancesWithinDeadline } : null,
      };
    });
  });

  /** Résultat calculé, ou `null` tant qu'une saisie manque. */
  readonly result: Signal<ForecastResult | null> = computed(() => {
    const missing = this.missingInputs();
    if (missing.backlog || missing.target || missing.velocity) {
      return null;
    }
    const { seed, deadline } = this.state();
    const targetPoints = this.targetSummary().points;
    const output = this.simulations().get(targetPoints);
    if (!output) {
      return null;
    }
    const distribution: SprintShare[] = [];
    output.sprintCounts.forEach((count, sprints) => {
      if (count > 0) {
        distribution.push({ sprints, share: count / output.trials });
      }
    });
    return {
      targetPoints,
      deadline,
      seed,
      trials: output.trials,
      monteCarlo: {
        p50: output.p50,
        p85: output.p85,
        chancesWithinDeadline: chancesWithin(output, deadline),
        distribution,
        cappedTrials: output.cappedTrials,
      },
      gauss: computeGauss({
        velocities: this.velocity().velocities,
        targetPoints,
        deadline,
        maxSprints: MAX_SPRINTS,
      }),
    };
  });

  constructor() {
    // Chaque changement de la Prévision est enregistré dans le brouillon local (AD-2).
    effect(() => this.writeDraft(this.state()));
  }

  /** Efface la prévision en cours et le brouillon : retour au premier lancement. */
  reset(): void {
    this.draftNotice.set(null);
    this.replaceForecast(createEmptyForecast());
  }

  /** Remplace la prévision en cours par l'exemple intégré au build. */
  loadExample(): void {
    this.draftNotice.set(null);
    this.replaceForecast(createExampleForecast());
  }

  /**
   * Remplace le backlog par le collage, dans l'ordre du collage. Nouveau backlog (au moins une US
   * collée) : la mémoire des N (saisi et dernier) est oubliée, et une cible « 1 à N » repart à 10 (décision du PO du
   * 2026-12-10). L'ajout de lignes collées, lui, la garde.
   */
  replaceBacklogFromPaste(text: string): void {
    const userStories = pasteToRawUserStories(text);
    if (userStories.length === 0) {
      // Aucune US collée : pas de nouveau backlog, la mémoire des N reste.
      this.update({ userStories });
      return;
    }
    this.typedNoteMax.set(null);
    this.lastNoteMax.set(null);
    const { target } = this.state();
    this.update({
      userStories,
      ...(target.kind === 'notesUpTo'
        ? { target: { kind: 'notesUpTo', noteMax: DEFAULT_NOTE_MAX } as const }
        : {}),
    });
  }

  /** Ajoute les lignes collées après les US existantes. */
  appendBacklogFromPaste(text: string): void {
    const added = pasteToRawUserStories(text);
    if (added.length === 0) {
      return;
    }
    this.update({ userStories: [...this.state().userStories, ...added] });
  }

  /** Modifie une case d'une US, telle que saisie : le validateur la relit (INV-11). */
  updateUserStory(index: number, field: UserStoryField, value: string): void {
    const stories = this.state().userStories;
    if (!stories[index] || stories[index][field] === value) {
      return;
    }
    this.update({
      userStories: stories.map((story, i) => (i === index ? { ...story, [field]: value } : story)),
    });
  }

  /** Ajoute une US vide en bas du backlog ; elle est ignorée sans message tant qu'elle est vide. */
  addUserStory(): void {
    this.update({
      userStories: [...this.state().userStories, { title: '', points: '', priority: '' }],
    });
  }

  removeUserStory(index: number): void {
    const stories = this.state().userStories;
    if (!stories[index]) {
      return;
    }
    this.update({ userStories: stories.filter((_, i) => i !== index) });
  }

  /**
   * Change de technique : les priorités sont relues et la première cible est proposée. Au retour
   * sur la technique Note, la cible reprend le dernier N (10 s'il n'y en a pas), comme après
   * « Tout le backlog » (E02-REQ-21, décision du PO du 2026-12-10).
   */
  setTechnique(technique: PrioritizationTechnique): void {
    if (technique === this.state().technique) {
      return;
    }
    const target: DeliveryTarget =
      technique === 'note'
        ? { kind: 'notesUpTo', noteMax: this.currentNoteMax() }
        : defaultTargetFor(technique);
    this.update({ technique, target });
  }

  setTarget(target: DeliveryTarget): void {
    if (!isTargetOf(this.state().technique, target)) {
      return;
    }
    if (target.kind === 'notesUpTo') {
      const noteMax = target.noteMax ?? this.currentNoteMax();
      if (!isValidNoteMax(noteMax)) {
        return;
      }
      this.update({ target: { kind: 'notesUpTo', noteMax } });
      return;
    }
    this.update({ target: { kind: target.kind } });
  }

  /** Règle N de la cible « les notes de 1 à N » ; rend `false` si N est refusé. */
  setNoteMax(noteMax: number): boolean {
    if (this.state().technique !== 'note' || !isValidNoteMax(noteMax)) {
      return false;
    }
    if (!COMPARISON_NOTE_MAXES.includes(noteMax)) {
      this.typedNoteMax.set(noteMax);
    }
    this.update({ target: { kind: 'notesUpTo', noteMax } });
    return true;
  }

  setVelocityHistory(text: string): void {
    this.update({ velocityHistory: text });
  }

  /** Règle l'échéance, ramenée entre ses bornes. */
  setDeadline(deadline: number): void {
    if (!Number.isFinite(deadline)) {
      return;
    }
    const clamped = Math.min(DEADLINE_MAX, Math.max(DEADLINE_MIN, Math.round(deadline)));
    this.update({ deadline: clamped });
  }

  /** N de la cible Note : le dernier N connu, sinon 10. */
  private currentNoteMax(): number {
    return this.lastNoteMax() ?? DEFAULT_NOTE_MAX;
  }

  private update(changes: Partial<Forecast>): void {
    this.draftNotice.set(null);
    this.state.update((forecast) => ({ ...forecast, ...changes }));
    const { target } = this.state();
    if (target.kind === 'notesUpTo' && target.noteMax !== undefined) {
      this.lastNoteMax.set(target.noteMax);
    }
  }

  /** Remplace toute la Prévision : la mémoire des N repart de sa cible. */
  private replaceForecast(forecast: Forecast): void {
    this.state.set(forecast);
    this.typedNoteMax.set(rememberedNoteMax(forecast, true));
    this.lastNoteMax.set(rememberedNoteMax(forecast, false));
  }

  /** Lit le brouillon ; un brouillon hors schéma est écarté, avec un message (E01-REQ-25). */
  private readDraft(): Forecast {
    let text: string | null;
    try {
      text = this.storage?.getItem(DRAFT_KEY) ?? null;
    } catch {
      text = null;
    }
    if (text === null) {
      return createEmptyForecast();
    }
    let reason: string;
    try {
      const parsed = parseForecast(JSON.parse(text));
      if (parsed.ok) {
        return parsed.forecast;
      }
      reason = parsed.reason;
    } catch {
      reason = "ce n'est pas du JSON";
    }
    this.removeDraft();
    this.draftNotice.set(`Le brouillon enregistré était illisible et a été écarté : ${reason}.`);
    return createEmptyForecast();
  }

  /** Enregistre la Prévision ; une Prévision vide n'est pas un brouillon : la clé est retirée. */
  private writeDraft(forecast: Forecast): void {
    try {
      if (!this.storage) {
        throw new Error('stockage local inaccessible');
      }
      if (isSameForecast(forecast, createEmptyForecast())) {
        this.storage.removeItem(DRAFT_KEY);
      } else {
        this.storage.setItem(DRAFT_KEY, JSON.stringify(forecast));
      }
      this.draftSaveError.set(null);
    } catch {
      // Un ancien brouillon ne doit pas revenir au rechargement à la place de la prévision en cours.
      try {
        this.storage?.removeItem(DRAFT_KEY);
      } catch {
        // Stockage inaccessible : rien de plus à faire, le message ci-dessous reste vrai.
      }
      this.draftSaveError.set(
        "Le brouillon n'a pas pu être enregistré dans ce navigateur : au rechargement, vous ne retrouverez pas la prévision en cours.",
      );
    }
  }

  private removeDraft(): void {
    try {
      this.storage?.removeItem(DRAFT_KEY);
    } catch {
      // Le brouillon illisible reste : il sera de nouveau écarté au prochain démarrage.
    }
  }
}

function sumPoints(stories: readonly { points: number }[]): number {
  return stories.reduce((sum, story) => sum + story.points, 0);
}

function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

/**
 * N à garder en mémoire pour une Prévision chargée (brouillon, exemple) : celui de sa cible « 1 à
 * N » ; pour le N saisi, seulement s'il est absent de 10, 25, 50.
 */
function rememberedNoteMax(forecast: Forecast, typedOnly: boolean): number | null {
  const { target } = forecast;
  if (target.kind !== 'notesUpTo' || target.noteMax === undefined) {
    return null;
  }
  return typedOnly && COMPARISON_NOTE_MAXES.includes(target.noteMax) ? null : target.noteMax;
}

function isValidNoteMax(noteMax: number): boolean {
  return Number.isInteger(noteMax) && noteMax >= NOTE_MIN && noteMax <= NOTE_MAX;
}
