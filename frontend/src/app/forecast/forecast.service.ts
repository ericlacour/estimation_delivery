import { Injectable, Signal, computed, inject } from '@angular/core';
import {
  HistorySprint,
  ParsedVelocityHistory,
  ValidatedBacklog,
  parseVelocityHistory,
  readHistorySprints,
  validateBacklog,
} from '../backlog-import';
import { VelocityStats, computeVelocityStats } from '../engine';
import {
  Announcement,
  Forecast,
  ForecastResult,
  TeamComposition,
  forecastOfAnnouncement,
} from '../model';
import {
  AnnouncementComparison,
  ChangedHazards,
  HazardContributions,
  HazardVariantInputs,
  HazardVariantOutputs,
  Hazards,
  IgnoredInputs,
  MissingInputs,
  ObservedAdoption,
  ObservedFeedback,
  ObservedRun,
  OutOfTargetWork,
  Refinement,
  SimulationInputs,
  SimulationOutputs,
  TargetComparisonRow,
  TargetOption,
  TargetSummary,
  TeamOutlook,
  announcedOnOf,
  announcedSprintsMoved,
  buildComparison,
  buildHazardContributions,
  buildResult,
  changedHazardsOf,
  compareToAnnouncement,
  comparisonTargetsWithPoints,
  forecastResultOf,
  ignoredInputsFor,
  illustrativeFuturesFor,
  missingInputsFor,
  hazardVariantInputsFor,
  hazardsOf,
  finishedSprintsOf,
  observedAdoptionOf,
  observedFeedbackOf,
  observedRunOf,
  openStoryCountOf,
  outOfTargetWorkOf,
  progressOf,
  recalibratedTeam,
  refinementOf,
  sameHazardVariantInputs,
  sameRefinement,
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

  /** Sprints de l'historique, avec leur nom et leur part de run (format v8). */
  readonly historySprints: Signal<readonly HistorySprint[]> = computed(() => {
    const { velocityHistory, sprintDetails } = this.forecast();
    return readHistorySprints(velocityHistory, sprintDetails);
  });

  /**
   * Run observé sur les sprints finis, comparé au run estimé à l'avancement actuel de la cible
   * (E09-REQ-07 à 10) ; `null` sans part de run saisie. Aucune prévision ne le lit (E09-REQ-20).
   */
  readonly observedRun: Signal<ObservedRun | null> = computed(() =>
    observedRunOf(this.historySprints(), this.forecast(), progressOf(this.targetSummary())),
  );

  /** Sprints finis depuis la première annonce, sans livraison compris : autant de sprint reviews. */
  readonly finishedSprints: Signal<number> = computed(() => finishedSprintsOf(this.forecast()));

  /**
   * Feedback observé aux sprint reviews, comparé à l'hypothèse (E09-REQ-07, 09, 10) ; `null` tant que
   * rien n'est observé. Aucune prévision ne le lit (E09-REQ-20).
   */
  readonly observedFeedback: Signal<ObservedFeedback | null> = computed(() =>
    observedFeedbackOf(this.forecast(), this.backlog().userStories, this.observedRun() !== null),
  );

  /** Réglages de « Reprendre les valeurs observées » (E09-REQ-12 à 15) ; `null` sans observé. */
  readonly observedAdoption: Signal<ObservedAdoption | null> = computed(() =>
    observedAdoptionOf(this.forecast(), this.observedRun(), this.observedFeedback()),
  );

  /** Points des US hors cible réalisées depuis l'annonce, à part (E09-REQ-23). */
  readonly outOfTargetWork: Signal<OutOfTargetWork | null> = computed(() =>
    outOfTargetWorkOf(this.forecast(), this.backlog().userStories, this.refinement().pastSprints),
  );

  /** US valides non réalisées : celles qui règlent la part de feedback (E07-REQ-38). */
  private readonly openStoryCount: Signal<number> = computed(() =>
    openStoryCountOf(this.backlog().userStories),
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
   * Avancement depuis l'annonce (AD-15) : sprints passés, valeurs ajoutées à l'historique, sprints
   * sans livraison et sprints manquants à l'historique ; tout à 0 sans annonce.
   */
  readonly refinement: Signal<Refinement> = computed(
    () => refinementOf(this.forecast(), this.velocity()),
    { equal: sameRefinement },
  );

  /**
   * Historique plus court que celui de l'annonce (E07-REQ-25) : le nombre de sprints qui lui
   * manquent ; aucune prévision n'est alors calculée (INV-11). 0 sinon.
   */
  readonly shortHistory: Signal<number> = computed(() => this.refinement().missingSprints);

  /** Historique d'avant l'annonce décalé : les sprints passés peuvent être mal comptés (INV-11). */
  readonly announcedSprintsMoved: Signal<boolean> = computed(() =>
    announcedSprintsMoved(this.forecast()),
  );

  /** Changement d'équipe saisi, compté depuis l'annonce ; `null` pour une équipe inchangée. */
  private readonly enteredTeamChange: Signal<TeamComposition | null> = computed(
    () => teamChangeOf(this.forecast().team),
    { equal: sameTeamChange },
  );

  /**
   * Changement d'équipe passé au moteur (E04), recalé sur les sprints passés (AD-17) ; `null` pour
   * une équipe inchangée, quels que soient le goulot et le sprint (E04-REQ-05). Monte Carlo
   * seulement (INV-2).
   */
  private readonly teamChange: Signal<TeamComposition | null> = computed(
    () => recalibratedTeam(this.enteredTeamChange(), this.refinement().pastSprints),
    { equal: sameTeamChange },
  );

  /**
   * Capacité sprint par sprint et goulot à venir de l'équipe saisie (E04-REQ-17, 18), pour l'écran,
   * le PDF et l'aide, en sprints de l'annonce ; `null` pour une équipe inchangée.
   */
  readonly teamOutlook: Signal<TeamOutlook | null> = computed(() => {
    const change = this.enteredTeamChange();
    return change === null ? null : teamOutlookOf(change);
  });

  /**
   * Changement d'équipe déjà passé (E07-REQ-28) : depuis combien de sprints, `n − c + 1` ; `null`
   * à venir, ou pour une équipe inchangée.
   */
  readonly teamChangePassedSince: Signal<number | null> = computed(() => {
    const change = this.enteredTeamChange();
    const { pastSprints } = this.refinement();
    if (change === null || change.changeSprint - pastSprints > 0) {
      return null;
    }
    return pastSprints - change.changeSprint + 1;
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
      const openStoryCount = this.openStoryCount();
      return simulationInputsFor(
        this.velocity().velocities,
        this.forecast().seed,
        hazards,
        [...this.comparisonTargets(), this.targetSummary()].map((target) =>
          simulationTargetFor(target, openStoryCount, hazards),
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
        this.openStoryCount(),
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
      simulationKey(simulationTargetFor(this.targetSummary(), this.openStoryCount(), hazards)),
    );
    return main
      ? buildHazardContributions(
          hazards,
          this.hazardVariants(),
          main,
          this.teamChange() !== null,
          this.refinement().pastSprints,
        )
      : null;
  });

  /** Trois futurs tirés avec la graine de la Prévision, pour l'aide ; `null` sans prévision. */
  readonly illustrativeFutures: Signal<readonly (readonly number[])[] | null> = computed(() => {
    const result = this.result();
    return result ? illustrativeFuturesFor(this.velocity().velocities, result) : null;
  });

  /** Comparaison des cibles de la technique, ou `null` tant qu'une saisie manque. */
  readonly comparison: Signal<readonly TargetComparisonRow[] | null> = computed(() => {
    // Cible affichée livrée : la comparaison reste, les autres cibles gardent leur prévision
    // (E07-REQ-06) ; la ligne livrée n'a pas de chiffres.
    if (this.result() === null) {
      const missing = this.missingInputs();
      if (
        !this.targetSummary().delivered ||
        missing.backlog ||
        missing.velocity ||
        this.shortHistory() > 0
      ) {
        return null;
      }
    }
    const { target, deadline } = this.forecast();
    return buildComparison({
      targets: this.comparisonTargets(),
      current: target,
      deadline,
      velocities: this.velocity().velocities,
      openStoryCount: this.openStoryCount(),
      hazards: this.hazards(),
      outputs: this.simulations(),
      pastSprints: this.refinement().pastSprints,
    });
  });

  /**
   * Résultat calculé sur le reste à faire de la cible (E07-REQ-10), en sprints depuis l'annonce
   * pendant l'affinage (AD-20), ou `null` tant qu'une saisie manque, quand la cible est livrée
   * (E07-REQ-06), ou quand l'historique est plus court que celui de l'annonce (E07-REQ-25).
   */
  readonly result: Signal<ForecastResult | null> = computed(() => {
    const missing = this.missingInputs();
    const summary = this.targetSummary();
    if (
      missing.backlog ||
      missing.target ||
      missing.velocity ||
      summary.delivered ||
      this.shortHistory() > 0
    ) {
      return null;
    }
    const { seed, deadline } = this.forecast();
    const targetPoints = summary.remainingPoints;
    const output = this.simulations().get(
      simulationKey(simulationTargetFor(summary, this.openStoryCount(), this.hazards())),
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
      pastSprints: this.refinement().pastSprints,
      announcedOn: announcedOnOf(this.forecast().announcement),
    });
  });

  /**
   * Annonce de la Prévision (AD-13), `null` avant l'affinage. Même objet d'une mutation à l'autre
   * (E07-REQ-03) : son Résultat n'est pas recalculé tant qu'elle ne change pas.
   */
  readonly announcement: Signal<Announcement | null> = computed(() => this.forecast().announcement);

  /**
   * Résultat de l'annonce, rejoué à partir de ses seules saisies, de sa graine et de ses paramètres
   * (E07-REQ-02, INV-7) ; `null` sans annonce, ou si une saisie lui manquait.
   */
  readonly announcementResult: Signal<ForecastResult | null> = computed(() => {
    const announcement = this.announcement();
    return announcement === null ? null : forecastResultOf(forecastOfAnnouncement(announcement));
  });

  /** Écart à l'annonce, pour le bandeau de la prévision (E07-REQ-11) ; `null` sans annonce. */
  readonly announcementComparison: Signal<AnnouncementComparison | null> = computed(() =>
    compareToAnnouncement(
      this.forecast(),
      this.backlog().userStories,
      this.announcementResult(),
      this.result(),
    ),
  );

  /** Run et feedback modifiés depuis l'annonce, avec leur valeur d'alors (INV-5). */
  readonly changedHazards: Signal<ChangedHazards> = computed(() =>
    changedHazardsOf(this.forecast()),
  );
}
