import { Injectable, Signal, computed, inject } from '@angular/core';
import {
  ParsedVelocityHistory,
  ValidatedBacklog,
  parseVelocityHistory,
  validateBacklog,
} from '../backlog-import';
import { MonteCarloOutput, VelocityStats, computeVelocityStats } from '../engine';
import { Forecast, ForecastResult } from '../model';
import {
  IgnoredInputs,
  MissingInputs,
  SimulationInputs,
  TargetComparisonRow,
  TargetOption,
  TargetSummary,
  buildComparison,
  buildResult,
  comparisonTargetsWithPoints,
  ignoredInputsFor,
  illustrativeFuturesFor,
  missingInputsFor,
  sameSimulationInputs,
  simulateTotals,
  simulationInputsFor,
  summarizeTarget,
  targetOptionsFor,
} from './forecast-calculation';
import { ForecastStore, ImportRefusal } from './forecast-store';

/**
 * Lecture de la Prévision (AD-11) : signaux calculés à partir de `ForecastStore`, par les
 * fonctions pures de `forecast-calculation`. Aucune méthode n'écrit ; le Résultat est recalculé
 * à chaque changement, jamais stocké.
 */
@Injectable({ providedIn: 'root' })
export class ForecastService {
  readonly #store = inject(ForecastStore);

  /** Prévision en cours, en lecture seule. */
  readonly forecast: Signal<Forecast> = this.#store.forecast;

  /** Message sur un brouillon écarté au démarrage ; effacé à la première saisie. */
  readonly draftNotice: Signal<string | null> = this.#store.draftNotice;

  /** Message quand le brouillon ne peut pas être enregistré (INV-11 : rien n'est avalé). */
  readonly draftSaveError: Signal<string | null> = this.#store.draftSaveError;

  /** Raison du dernier import refusé ; effacée au prochain changement de la Prévision (INV-9). */
  readonly importRefusal: Signal<ImportRefusal | null> = this.#store.importRefusal;

  readonly backlog: Signal<ValidatedBacklog> = computed(() => {
    const { userStories, technique } = this.forecast();
    return validateBacklog(userStories, technique);
  });

  /** Rien à perdre : aucune US ni historique saisis. « Charger l'exemple » n'est proposé qu'alors. */
  readonly isBlank: Signal<boolean> = computed(() => {
    const { userStories, velocityHistory } = this.forecast();
    return userStories.length === 0 && velocityHistory.trim() === '';
  });

  readonly velocity: Signal<ParsedVelocityHistory> = computed(() =>
    parseVelocityHistory(this.forecast().velocityHistory),
  );

  readonly velocityStats: Signal<VelocityStats> = computed(() =>
    computeVelocityStats(this.velocity().velocities),
  );

  readonly targetOptions: Signal<readonly TargetOption[]> = computed(() => {
    const { technique, target } = this.forecast();
    return targetOptionsFor(
      technique,
      target,
      this.#store.currentNoteMax(),
      this.backlog().userStories,
    );
  });

  readonly targetSummary: Signal<TargetSummary> = computed(() =>
    summarizeTarget(this.forecast().target, this.backlog().userStories),
  );

  readonly missingInputs: Signal<MissingInputs> = computed(() =>
    missingInputsFor(this.backlog(), this.targetSummary(), this.velocity()),
  );

  readonly ignoredInputs: Signal<IgnoredInputs> = computed(() =>
    ignoredInputsFor(this.backlog(), this.velocity()),
  );

  /** Cibles de la comparaison avec leurs US valides, dans l'ordre d'affichage. */
  private readonly comparisonTargets: Signal<readonly TargetOption[]> = computed(() => {
    const { technique, target } = this.forecast();
    return comparisonTargetsWithPoints(
      technique,
      target,
      this.#store.typedNoteMax(),
      this.backlog().userStories,
    );
  });

  /**
   * Entrées des simulations. Égales d'un changement à l'autre (titre modifié, autre ligne
   * choisie dans la comparaison, échéance…), elles ne relancent aucun tirage : l'échéance ne
   * change que les chances, lues sur les décomptes déjà tirés (R15).
   */
  private readonly simulationInputs: Signal<SimulationInputs> = computed(
    () =>
      simulationInputsFor(this.velocity().velocities, this.forecast().seed, [
        ...this.comparisonTargets().map((row) => row.points),
        this.targetSummary().points,
      ]),
    { equal: sameSimulationInputs },
  );

  /**
   * Une simulation de 10 000 tirages par total de points distinct, avec la graine de la
   * Prévision : la cible affichée et sa ligne de la comparaison partagent la même.
   */
  private readonly simulations: Signal<ReadonlyMap<number, MonteCarloOutput>> = computed(() =>
    simulateTotals(this.simulationInputs()),
  );

  /** Trois futurs tirés avec la graine de la Prévision, pour l'aide ; `null` sans prévision. */
  readonly illustrativeFutures: Signal<readonly (readonly number[])[] | null> = computed(() => {
    const result = this.result();
    return result ? illustrativeFuturesFor(this.velocity().velocities, result) : null;
  });

  /** Comparaison des cibles de la technique, ou `null` tant qu'une saisie manque. */
  readonly comparison: Signal<readonly TargetComparisonRow[] | null> = computed(() => {
    if (this.result() === null) {
      return null;
    }
    const { target, deadline } = this.forecast();
    return buildComparison({
      targets: this.comparisonTargets(),
      current: target,
      deadline,
      velocities: this.velocity().velocities,
      outputs: this.simulations(),
    });
  });

  /** Résultat calculé, ou `null` tant qu'une saisie manque. */
  readonly result: Signal<ForecastResult | null> = computed(() => {
    const missing = this.missingInputs();
    if (missing.backlog || missing.target || missing.velocity) {
      return null;
    }
    const { seed, deadline } = this.forecast();
    const targetPoints = this.targetSummary().points;
    const output = this.simulations().get(targetPoints);
    if (!output) {
      return null;
    }
    return buildResult({
      output,
      velocities: this.velocity().velocities,
      targetPoints,
      deadline,
      seed,
    });
  });
}
