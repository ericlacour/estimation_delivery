import { Injectable, Signal, computed, inject } from '@angular/core';
import {
  ParsedVelocityHistory,
  ValidatedBacklog,
  parseVelocityHistory,
  validateBacklog,
} from '../backlog-import';
import { VelocityStats, computeVelocityStats } from '../engine';
import { Forecast, ForecastResult, TeamComposition } from '../model';
import {
  HazardContributions,
  HazardVariantInputs,
  HazardVariantOutputs,
  Hazards,
  IgnoredInputs,
  MissingInputs,
  SimulationInputs,
  SimulationOutputs,
  TargetComparisonRow,
  TargetOption,
  TargetSummary,
  TeamOutlook,
  buildComparison,
  buildHazardContributions,
  buildResult,
  comparisonTargetsWithPoints,
  ignoredInputsFor,
  illustrativeFuturesFor,
  missingInputsFor,
  hazardVariantInputsFor,
  hazardsOf,
  sameHazardVariantInputs,
  sameSimulationInputs,
  sameTeamChange,
  simulateHazardVariants,
  simulateTargets,
  simulationInputsFor,
  simulationKey,
  simulationTargetFor,
  summarizeTarget,
  targetOptionsFor,
  teamChangeOf,
  teamOutlookOf,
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

  /** Nombre de Prévisions chargées entières : l'écran y oublie ses saisies refusées gardées. */
  readonly loads: Signal<number> = this.#store.loads;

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

  /** Run et feedback réglés par le PO (E03) ; Monte Carlo seulement (INV-2). */
  private readonly hazards: Signal<Hazards> = computed(() => hazardsOf(this.forecast()));

  /**
   * Changement d'équipe (E04) ; `null` pour une équipe inchangée, quels que soient le goulot et le
   * sprint (E04-REQ-05). Monte Carlo seulement (INV-2).
   */
  private readonly teamChange: Signal<TeamComposition | null> = computed(
    () => teamChangeOf(this.forecast().team),
    { equal: sameTeamChange },
  );

  /**
   * Capacité sprint par sprint et goulot à venir de l'équipe saisie (E04-REQ-17, 18), pour l'écran,
   * le PDF et l'aide ; `null` pour une équipe inchangée.
   */
  readonly teamOutlook: Signal<TeamOutlook | null> = computed(() => {
    const change = this.teamChange();
    return change === null ? null : teamOutlookOf(change);
  });

  /**
   * Entrées des simulations. Égales d'un changement à l'autre (titre modifié, autre ligne
   * choisie dans la comparaison, échéance…), elles ne relancent aucun tirage : l'échéance ne
   * change que les chances, lues sur les décomptes déjà tirés (R15). Le run, le feedback, la
   * part de feedback de chaque cible (E03-REQ-12) et le changement d'équipe (E04-REQ-16) y entrent.
   */
  private readonly simulationInputs: Signal<SimulationInputs> = computed(
    () => {
      const hazards = this.hazards();
      const backlogStoryCount = this.backlog().userStories.length;
      return simulationInputsFor(
        this.velocity().velocities,
        this.forecast().seed,
        hazards,
        [...this.comparisonTargets(), this.targetSummary()].map((target) =>
          simulationTargetFor(target, backlogStoryCount, hazards),
        ),
        this.teamChange(),
      );
    },
    { equal: sameSimulationInputs },
  );

  /**
   * Une simulation de 10 000 tirages par cible distincte (points et part de feedback), avec la
   * graine de la Prévision : la cible affichée et sa ligne de la comparaison partagent la même.
   */
  private readonly simulations: Signal<SimulationOutputs> = computed(() =>
    simulateTargets(this.simulationInputs()),
  );

  /**
   * Entrées des variantes de la cible affichée (base, run seul, feedback seul, équipe seule) : vélocités,
   * graine, réglages et cible affichée. Égales, elles ne relancent aucun tirage (échéance, autre
   * ligne de la comparaison…).
   */
  private readonly hazardVariantInputs: Signal<HazardVariantInputs> = computed(
    () =>
      hazardVariantInputsFor(
        this.velocity().velocities,
        this.forecast().seed,
        this.hazards(),
        this.targetSummary(),
        this.backlog().userStories.length,
        this.teamChange(),
      ),
    { equal: sameHazardVariantInputs },
  );

  /**
   * Simulations des variantes, avec la graine de la Prévision (E03-REQ-19). Celle qui est
   * identique à la prévision n'est pas retirée : `hazardContributions` lit la simulation déjà tirée.
   */
  private readonly hazardVariants: Signal<HazardVariantOutputs> = computed(() =>
    simulateHazardVariants(this.hazardVariantInputs()),
  );

  /**
   * Sprints que le run, le feedback et le changement d'équipe ajoutent au P85 Monte Carlo de la
   * cible affichée (E03-REQ-14 à 20, E04-REQ-19) ; `null` sans prévision, ou sans aucun des trois.
   */
  readonly hazardContributions: Signal<HazardContributions | null> = computed(() => {
    if (this.result() === null) {
      return null;
    }
    const hazards = this.hazards();
    const main = this.simulations().get(
      simulationKey(
        simulationTargetFor(this.targetSummary(), this.backlog().userStories.length, hazards),
      ),
    );
    return main
      ? buildHazardContributions(hazards, this.hazardVariants(), main, this.teamChange() !== null)
      : null;
  });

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
      backlogStoryCount: this.backlog().userStories.length,
      hazards: this.hazards(),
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
    const summary = this.targetSummary();
    const targetPoints = summary.points;
    const output = this.simulations().get(
      simulationKey(
        simulationTargetFor(summary, this.backlog().userStories.length, this.hazards()),
      ),
    );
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
