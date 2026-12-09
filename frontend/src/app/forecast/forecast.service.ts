import { Injectable, Signal, computed, signal } from '@angular/core';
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
  computeVelocityStats,
  simulateMonteCarlo,
} from '../engine';
import {
  DEADLINE_MAX,
  DEADLINE_MIN,
  DeliveryTarget,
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
  defaultTargetFor,
  isInTarget,
  isSameTarget,
  isTargetOf,
} from '../model';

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
  private readonly state = signal<Forecast>(createEmptyForecast());

  /** Prévision en cours, en lecture seule. */
  readonly forecast: Signal<Forecast> = this.state.asReadonly();

  readonly backlog: Signal<ValidatedBacklog> = computed(() => {
    const { userStories, technique } = this.state();
    return validateBacklog(userStories, technique);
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
        kind === target.kind ? target : kind === 'notesUpTo' ? defaultTargetFor('note') : { kind };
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
    return comparisonTargetsFor(technique, target).map((option) => {
      const inTarget = stories.filter((story) => isInTarget(story, option));
      return { target: option, points: sumPoints(inTarget), storyCount: inTarget.length };
    });
  });

  /**
   * Entrées des simulations. Égales d'un changement à l'autre (titre modifié, autre ligne
   * choisie dans la comparaison…), elles ne relancent aucun tirage.
   */
  private readonly simulationInputs = computed(
    () => {
      const { seed, deadline } = this.state();
      const totals = new Set(
        [...this.comparisonTargets().map((row) => row.points), this.targetSummary().points].filter(
          (points) => points > 0,
        ),
      );
      return {
        velocities: this.velocity().velocities,
        seed,
        deadline,
        totals: [...totals].sort((a, b) => a - b),
      };
    },
    {
      equal: (a, b) =>
        a.seed === b.seed &&
        a.deadline === b.deadline &&
        sameNumbers(a.velocities, b.velocities) &&
        sameNumbers(a.totals, b.totals),
    },
  );

  /**
   * Une simulation de 10 000 tirages par total de points distinct, avec la graine de la
   * Prévision : la cible affichée et sa ligne de la comparaison partagent la même.
   */
  private readonly simulations: Signal<ReadonlyMap<number, MonteCarloOutput>> = computed(() => {
    const { velocities, seed, deadline, totals } = this.simulationInputs();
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
          deadline,
          trials: TRIAL_COUNT,
          maxSprints: MAX_SPRINTS,
          seed,
        }),
      );
    }
    return outputs;
  });

  /** Comparaison des cibles de la technique, ou `null` tant qu'une saisie manque. */
  readonly comparison: Signal<readonly TargetComparisonRow[] | null> = computed(() => {
    if (this.result() === null) {
      return null;
    }
    const current = this.state().target;
    const outputs = this.simulations();
    return this.comparisonTargets().map((row) => {
      const output = outputs.get(row.points);
      return {
        ...row,
        active: isSameTarget(row.target, current),
        monteCarlo: output
          ? {
              p85: output.p85,
              chancesWithinDeadline: output.chancesWithinDeadline,
              cappedTrials: output.cappedTrials,
            }
          : null,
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
        chancesWithinDeadline: output.chancesWithinDeadline,
        distribution,
        cappedTrials: output.cappedTrials,
      },
    };
  });

  /** Remplace le backlog par le collage, dans l'ordre du collage. */
  replaceBacklogFromPaste(text: string): void {
    this.update({ userStories: pasteToRawUserStories(text) });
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

  /** Change de technique : les priorités sont relues et la première cible est proposée. */
  setTechnique(technique: PrioritizationTechnique): void {
    if (technique === this.state().technique) {
      return;
    }
    this.update({ technique, target: defaultTargetFor(technique) });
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

  private currentNoteMax(): number {
    const options = this.targetOptions().find((option) => option.target.kind === 'notesUpTo');
    return options?.target.noteMax ?? defaultTargetFor('note').noteMax!;
  }

  private update(changes: Partial<Forecast>): void {
    this.state.update((forecast) => ({ ...forecast, ...changes }));
  }
}

function sumPoints(stories: readonly { points: number }[]): number {
  return stories.reduce((sum, story) => sum + story.points, 0);
}

function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function isValidNoteMax(noteMax: number): boolean {
  return Number.isInteger(noteMax) && noteMax >= NOTE_MIN && noteMax <= NOTE_MAX;
}
