import { Component, computed, inject } from '@angular/core';
import { HistogramChart } from '../../charts/histogram-chart/histogram-chart';
import { ImportJson } from '../import-json/import-json';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { MAX_SPRINTS, TRIAL_COUNT } from '../../model';
import { PARAMETERS_LABEL, missingInputsText, targetLabel } from '../labels';
import { TargetComparison } from '../target-comparison/target-comparison';
import {
  feedbackHypothesis,
  feedbackTag,
  formatInteger,
  formatPercent,
  formatPoints,
  formatSprints,
  ignoredInputsParts,
  methodFigures,
  pluralize,
  runHypothesis,
  runTag,
} from '../format';

/** Colonne de la prévision : encart vide, bandeau de calcul partiel, indicateur, graphique. */
@Component({
  selector: 'app-forecast-panel',
  imports: [HistogramChart, ImportJson, TargetComparison],
  templateUrl: './forecast-panel.html',
})
export class ForecastPanel {
  private readonly service = inject(ForecastService);
  private readonly store = inject(ForecastStore);

  protected readonly trialCount = formatInteger(TRIAL_COUNT);
  protected readonly result = this.service.result;

  /** Ce qui manque, en une phrase. */
  protected readonly missingText = computed(() =>
    missingInputsText(this.service.missingInputs(), this.service.forecast().userStories.length > 0),
  );

  protected readonly draftSaveError = this.service.draftSaveError;

  /**
   * Pastilles d'hypothèses sous le graphique (E01-REQ-29), run et feedback compris (E03-REQ-21) :
   * courtes pour tenir en 1160 × 630, leur texte entier en bulle.
   */
  protected readonly hypotheses = computed((): { text: string; title: string | null }[] => {
    const result = this.result();
    if (!result) {
      return [];
    }
    const forecast = this.service.forecast();
    const sprints = this.service.velocity().velocities.length;
    const tag = (text: string, title: string | null = null) => ({ text, title });
    return [
      tag(`${targetLabel(forecast.target)} · ${formatPoints(result.targetPoints)}`),
      tag(`${pluralize(sprints, 'sprint')} d'historique`),
      tag(`Échéance ${formatSprints(result.deadline)}`),
      tag(runTag(forecast), runHypothesis(forecast)),
      tag(feedbackTag(forecast.feedbackPerReview), feedbackHypothesis(forecast.feedbackPerReview)),
      tag(`Graine ${result.seed}`),
    ];
  });

  /** Rappel de INV-2, sous le graphique. */
  protected readonly gaussNote = 'Gauss : sans run, feedback ni équipe';

  protected readonly parametersLabel = PARAMETERS_LABEL;
  protected readonly isBlank = this.service.isBlank;

  protected loadExample(): void {
    this.store.loadExample();
  }

  /** « Prévision calculée sans 1 US et 2 sprints », ou rien. */
  protected readonly ignoredText = computed(() => {
    const parts = ignoredInputsParts(this.service.ignoredInputs());
    return parts.length > 0 ? `Prévision calculée sans ${parts.join(' et ')}` : '';
  });

  protected readonly monteCarlo = computed(() => {
    const result = this.result();
    if (!result) {
      return null;
    }
    const mc = result.monteCarlo;
    return {
      ...methodFigures({
        p50: mc.p50,
        p85: mc.p85,
        p50Capped: mc.cappedTrials,
        p85Capped: mc.cappedTrials,
      }),
      chances: formatPercent(mc.chancesWithinDeadline),
      chancesWidth: mc.chancesWithinDeadline * 100,
      deadline: formatSprints(result.deadline),
      capped:
        mc.cappedTrials > 0
          ? `${formatPercent(mc.cappedTrials / result.trials)} des tirages n'ont pas livré la cible en ${MAX_SPRINTS} sprints.`
          : '',
    };
  });

  /** Carte de la loi de Gauss : « plus de 200 » seulement pour un percentile jamais atteint. */
  protected readonly gauss = computed(() => {
    const result = this.result();
    if (!result) {
      return null;
    }
    const gauss = result.gauss;
    return {
      ...methodFigures(gauss),
      chances: formatPercent(gauss.chancesWithinDeadline),
      chancesWidth: gauss.chancesWithinDeadline * 100,
      deadline: formatSprints(result.deadline),
    };
  });
}
