import { Component, computed, inject } from '@angular/core';
import { HistogramChart } from '../../charts/histogram-chart/histogram-chart';
import { ImportJson } from '../import-json/import-json';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { MAX_SPRINTS, TRIAL_COUNT, formatSprintCount, formatSprintNumber } from '../../model';
import { PARAMETERS_LABEL, missingInputsText, targetLabel } from '../labels';
import { TargetComparison } from '../target-comparison/target-comparison';
import { formatInteger, formatPercent, formatPoints, formatSprints, pluralize } from '../format';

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

  /** Pastilles d'hypothèses sous le graphique (E01-REQ-29). */
  protected readonly hypotheses = computed(() => {
    const result = this.result();
    if (!result) {
      return [];
    }
    const sprints = this.service.velocity().velocities.length;
    return [
      `${targetLabel(this.service.forecast().target)} · ${formatPoints(result.targetPoints)}`,
      `${pluralize(sprints, 'sprint')} d'historique`,
      `Échéance ${formatSprints(result.deadline)}`,
      `Graine ${result.seed}`,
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
    const ignored = this.service.ignoredInputs();
    const parts: string[] = [];
    if (ignored.userStories > 0) {
      parts.push(`${ignored.userStories} US`);
    }
    if (ignored.sprints > 0) {
      parts.push(formatSprints(ignored.sprints));
    }
    return parts.length > 0 ? `Prévision calculée sans ${parts.join(' et ')}` : '';
  });

  protected readonly monteCarlo = computed(() => {
    const result = this.result();
    if (!result) {
      return null;
    }
    const mc = result.monteCarlo;
    return {
      p85: formatSprintNumber(mc.p85, mc.cappedTrials),
      p50: formatSprintCount(mc.p50, mc.cappedTrials),
      p85Unit: mc.p85 >= 2 ? 'sprints' : 'sprint',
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
      p85: formatSprintNumber(gauss.p85, gauss.p85Capped),
      p50: formatSprintCount(gauss.p50, gauss.p50Capped),
      p85Unit: gauss.p85 >= 2 ? 'sprints' : 'sprint',
      chances: formatPercent(gauss.chancesWithinDeadline),
      chancesWidth: gauss.chancesWithinDeadline * 100,
      deadline: formatSprints(result.deadline),
    };
  });
}
