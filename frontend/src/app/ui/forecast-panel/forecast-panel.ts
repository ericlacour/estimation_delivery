import { Component, computed, inject } from '@angular/core';
import { HistogramChart } from '../../charts/histogram-chart/histogram-chart';
import { ForecastService } from '../../forecast/forecast.service';
import { MAX_SPRINTS, TRIAL_COUNT } from '../../model';
import { PARAMETERS_LABEL, missingInputsText, targetLabel } from '../labels';
import { TargetComparison } from '../target-comparison/target-comparison';
import { formatInteger, formatPercent, formatPoints, formatSprints, pluralize } from '../format';

/** Colonne de la prévision : encart vide, bandeau de calcul partiel, indicateur, graphique. */
@Component({
  selector: 'app-forecast-panel',
  imports: [HistogramChart, TargetComparison],
  templateUrl: './forecast-panel.html',
})
export class ForecastPanel {
  private readonly service = inject(ForecastService);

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

  protected readonly parametersLabel = PARAMETERS_LABEL;
  protected readonly isBlank = this.service.isBlank;

  protected loadExample(): void {
    this.service.loadExample();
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
    // Un percentile au plafond, avec des tirages arrêtés, veut dire « plus de 200 sprints ».
    const beyondCap = (sprints: number) => mc.cappedTrials > 0 && sprints >= MAX_SPRINTS;
    return {
      p85: beyondCap(mc.p85) ? `plus de ${MAX_SPRINTS}` : String(mc.p85),
      p50: beyondCap(mc.p50) ? `plus de ${MAX_SPRINTS} sprints` : formatSprints(mc.p50),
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
}
