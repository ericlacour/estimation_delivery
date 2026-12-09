import { Component, computed, inject } from '@angular/core';
import { HistogramChart } from '../../charts/histogram-chart/histogram-chart';
import { ForecastService } from '../../forecast/forecast.service';
import { MAX_SPRINTS, MIN_VELOCITY_SPRINTS, TRIAL_COUNT } from '../../model';
import { TargetComparison } from '../target-comparison/target-comparison';
import { formatInteger, formatPercent, formatSprints, spellOut } from '../format';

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
  protected readonly missingText = computed(() => {
    const missing = this.service.missingInputs();
    const parts: string[] = [];
    if (missing.backlog && this.service.forecast().userStories.length > 0) {
      parts.push('corrigez les US en rouge pour les inclure');
    } else if (missing.backlog) {
      parts.push('collez votre backlog depuis Excel');
    } else if (missing.target) {
      parts.push('choisissez une cible qui contient des US');
    }
    if (missing.velocity) {
      parts.push(`saisissez au moins ${spellOut(MIN_VELOCITY_SPRINTS)} sprints de vélocité`);
    }
    const sentence = parts.join(' et ');
    return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
  });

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
