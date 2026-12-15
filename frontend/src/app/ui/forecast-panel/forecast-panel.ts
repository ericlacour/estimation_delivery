import { Component, computed, inject } from '@angular/core';
import { HistogramChart } from '../../charts/histogram-chart/histogram-chart';
import { ImportJson } from '../import-json/import-json';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { MAX_SPRINTS, TRIAL_COUNT } from '../../model';
import { PARAMETERS_LABEL, missingInputsText, targetLabel } from '../labels';
import { TargetComparison } from '../target-comparison/target-comparison';
import {
  feedbackAveragesText,
  feedbackHypothesis,
  feedbackTag,
  formatInteger,
  formatNumber,
  formatChances,
  formatPercent,
  formatPoints,
  formatSprints,
  hazardContributionsText,
  ignoredInputsParts,
  methodFigures,
  pluralize,
  runHypothesis,
  runTag,
  teamHypothesis,
  teamTag,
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
  /** Toutes les US de la cible sont réalisées : ni cartes de méthode ni graphique (E07-REQ-06). */
  protected readonly delivered = computed(() => this.service.targetSummary().delivered);
  protected readonly deliveredText = computed(() => {
    const summary = this.service.targetSummary();
    return `${targetLabel(this.service.forecast().target)} : ${formatPoints(summary.points)} sur ${formatNumber(summary.points)}, ${pluralize(summary.doneStoryCount, 'US réalisée', 'US réalisées')}.`;
  });

  /** Ce qui manque, en une phrase. */
  protected readonly missingText = computed(() =>
    missingInputsText(this.service.missingInputs(), this.service.forecast().userStories.length > 0),
  );

  protected readonly draftSaveError = this.service.draftSaveError;

  /**
   * Pastilles d'hypothèses sous le graphique (E01-REQ-29), run, feedback (E03-REQ-21) et équipe
   * (E04-REQ-21) compris :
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
      tag(
        this.service.announcement() !== null
          ? `${targetLabel(forecast.target)} · ${pluralize(result.targetPoints, 'point restant', 'points restants')}`
          : `${targetLabel(forecast.target)} · ${formatPoints(result.targetPoints)}`,
      ),
      tag(`${pluralize(sprints, 'sprint')} d'historique`),
      tag(`Échéance ${formatSprints(result.deadline)}`),
      tag(runTag(forecast), runHypothesis(forecast)),
      tag(feedbackTag(forecast.feedbackPerReview), feedbackHypothesis(forecast.feedbackPerReview)),
      tag(teamTag(forecast.team), teamHypothesis(forecast.team)),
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
      chances: formatChances(mc.chancesWithinDeadline, mc.p85 > result.deadline),
      chancesWidth: mc.chancesWithinDeadline * 100,
      deadline: formatSprints(result.deadline),
      capped:
        mc.cappedTrials > 0
          ? `${formatPercent(mc.cappedTrials / result.trials)} des tirages n'ont pas livré la cible en ${MAX_SPRINTS} sprints.`
          : '',
    };
  });

  /**
   * Encart sous la carte Monte Carlo : ce que le run, le feedback et le changement d'équipe
   * ajoutent au P85 de la cible affichée (E03-REQ-14 à 17, E04-REQ-19), puis les moyennes du
   * feedback (E03-REQ-18). Absent sans aucun des trois (E03-REQ-20).
   */
  protected readonly hazards = computed(() => {
    const result = this.result();
    const contributions = this.service.hazardContributions();
    if (!result || !contributions) {
      return null;
    }
    return {
      contributions: hazardContributionsText(contributions),
      feedback:
        contributions.feedback !== null ? feedbackAveragesText(result.monteCarlo.feedback) : null,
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
      chances: formatChances(gauss.chancesWithinDeadline, gauss.p85 > result.deadline),
      chancesWidth: gauss.chancesWithinDeadline * 100,
      deadline: formatSprints(result.deadline),
    };
  });
}
