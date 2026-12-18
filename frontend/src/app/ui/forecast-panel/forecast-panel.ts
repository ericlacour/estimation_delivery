import { Component, computed, inject } from '@angular/core';
import { HistogramChart } from '../../charts/histogram-chart/histogram-chart';
import { ImportJson } from '../import-json/import-json';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { MAX_SPRINTS, TRIAL_COUNT, formatSprintNumber } from '../../model';
import { PARAMETERS_LABEL, missingInputsText, targetLabel } from '../labels';
import { AnnouncementGap } from '../announcement-gap/announcement-gap';
import { DeadlineSimulation } from '../deadline-simulation/deadline-simulation';
import { TargetComparison } from '../target-comparison/target-comparison';
import {
  historyReliability,
  deadlineChancesLabel,
  passedDeadlineText,
  shortHistoryText,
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
  imports: [AnnouncementGap, DeadlineSimulation, HistogramChart, ImportJson, TargetComparison],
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
   * courtes pour tenir en 1160 × 630, leur texte entier en bulle. Masquées pendant l'affinage : le
   * bandeau « Écart à l'annonce » prend leur place.
   */
  protected readonly hypotheses = computed(
    (): { text: string; title: string | null; cls: string }[] => {
      const result = this.result();
      if (!result || this.refining()) {
        return [];
      }
      const forecast = this.service.forecast();
      const sprints = this.service.velocity().velocities.length;
      const tag = (text: string, title: string | null = null) => ({ text, title, cls: 'tag' });
      // Moins de 10 sprints : la pastille de l'historique le dit, le texte entier en bulle.
      const reliability = historyReliability(sprints);
      return [
        tag(`${targetLabel(forecast.target)} · ${formatPoints(result.targetPoints)}`),
        reliability
          ? {
              text: `${pluralize(sprints, 'sprint')} d'historique · ${reliability.short.split(',')[0]}`,
              title: reliability.text,
              cls: 'tag tag-alert',
            }
          : tag(`${pluralize(sprints, 'sprint')} d'historique`),
        tag(`Échéance ${formatSprints(result.deadline)}`),
        tag(runTag(forecast), runHypothesis(forecast)),
        tag(
          feedbackTag(forecast.feedbackPerReview),
          feedbackHypothesis(forecast.feedbackPerReview),
        ),
        tag(teamTag(forecast.team), teamHypothesis(forecast.team)),
        tag(`Graine ${result.seed}`),
      ];
    },
  );

  /** Rappel de INV-2, sous le graphique ; dans la carte Gauss pendant l'affinage. */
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

  /**
   * Historique plus court que celui de l'annonce : alerte à la place de la prévision (E07-REQ-25,
   * INV-11) ; `null` sinon.
   */
  protected readonly shortHistory = computed(() => {
    const missing = this.service.shortHistory();
    return missing > 0 ? shortHistoryText(missing) : null;
  });

  /**
   * Pendant l'affinage, P50 et P85 s'écrivent « Sprint 8 », en sprints depuis l'annonce, et les
   * chances « de tenir le sprint 9 » (AD-20, E07-REQ-12, 13).
   */
  protected readonly refining = computed(() => this.service.announcement() !== null);

  /** Sprints passés au graphique : la légende ajoute « Sprints passés » (E07-REQ-12). */
  protected readonly pastSprints = computed(() => this.result()?.pastSprints ?? 0);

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
      ...this.sprintNumbers(mc.p50, mc.p85, mc.cappedTrials, mc.cappedTrials),
      chances: formatChances(mc.chancesWithinDeadline, mc.p85 > result.deadline),
      chancesWidth: mc.chancesWithinDeadline * 100,
      deadline: deadlineChancesLabel(result.deadline, this.refining()),
      passedDeadline: passedDeadlineText(result.deadline, result.pastSprints),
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
      contributions: hazardContributionsText(contributions, this.refining()),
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
      ...this.sprintNumbers(gauss.p50, gauss.p85, gauss.p50Capped, gauss.p85Capped),
      chances: formatChances(gauss.chancesWithinDeadline, gauss.p85 > result.deadline),
      chancesWidth: gauss.chancesWithinDeadline * 100,
      deadline: deadlineChancesLabel(result.deadline, this.refining()),
      passedDeadline: passedDeadlineText(result.deadline, result.pastSprints),
    };
  });

  /**
   * P85 et P50 seuls, pour « Sprint 8 au P85 · P50 : sprint 7 » pendant l'affinage ; « plus de
   * 200 » au plafond (INV-1).
   */
  private sprintNumbers(
    p50: number,
    p85: number,
    p50Capped: number,
    p85Capped: number,
  ): { p85Number: string; p50Number: string } {
    return {
      p85Number: formatSprintNumber(p85, p85Capped),
      p50Number: formatSprintNumber(p50, p50Capped),
    };
  }
}
