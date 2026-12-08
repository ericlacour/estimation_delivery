import { Component, computed, inject } from '@angular/core';
import { HistogramChart } from '../../charts/histogram-chart/histogram-chart';
import { ForecastService } from '../../forecast/forecast.service';
import { MAX_SPRINTS, MIN_VELOCITY_SPRINTS, TRIAL_COUNT } from '../../model';
import { formatInteger, formatPercent, formatSprints } from '../format';

/** Colonne de la prévision : encart vide, bandeau de calcul partiel, indicateur, graphique. */
@Component({
  selector: 'app-forecast-panel',
  imports: [HistogramChart],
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
    return {
      p85: mc.p85,
      p50: formatSprints(mc.p50),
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

function spellOut(count: number): string {
  return ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq'][count] ?? String(count);
}
