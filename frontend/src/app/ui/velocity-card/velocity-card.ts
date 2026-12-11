import { Component, computed, inject } from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import {
  DEADLINE_MAX,
  DEADLINE_MIN,
  FEEDBACK_MAX,
  FEEDBACK_STEP,
  MIN_VELOCITY_SPRINTS,
  RUN_END_MAX,
  RUN_START_MAX,
  RUN_STEP,
} from '../../model';
import { formatFeedback, formatNumber, formatRunPercent, formatSprints, spellOut } from '../format';

/** Repère d'un curseur, sous le centre de la poignée (24 px) pour cette valeur. */
interface Tick {
  readonly value: number;
  readonly left: string;
}

/** Un curseur du run ou du feedback (E03-REQ-01 à 04), réglé comme l'échéance. */
interface HazardSlider {
  readonly id: string;
  readonly label: string;
  /** Aide sous le curseur ; le run au départ n'en a pas : il partage celle du run en fin de projet. */
  readonly hint: string | null;
  /** Id de l'aide qui décrit le curseur (`aria-describedby`). */
  readonly describedBy: string;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly text: string;
  readonly valueText: string;
  readonly fill: string;
  readonly lessLabel: string;
  readonly moreLabel: string;
  readonly ticks: readonly Tick[];
  readonly set: (value: number) => void;
}

/** 0, un tiers, deux tiers et le maximum du curseur. */
function quarterTicks(max: number): number[] {
  return [0, 1, 2, 3].map((third) => (max * third) / 3);
}

function ticksFor(values: readonly number[], min: number, max: number): Tick[] {
  return values.map((value) => ({
    value,
    left: `calc(12px + (100% - 24px) * ${(value - min) / (max - min)})`,
  }));
}

/** Carte 3 : historique de vélocité, curseur d'échéance, puis run et feedback (E03). */
@Component({
  selector: 'app-velocity-card',
  templateUrl: './velocity-card.html',
})
export class VelocityCard {
  private readonly service = inject(ForecastService);
  private readonly store = inject(ForecastStore);

  protected readonly placeholder = `28 ; 35 ; 22 ; 31 (au moins ${spellOut(MIN_VELOCITY_SPRINTS)} sprints)`;
  protected readonly deadlineMin = DEADLINE_MIN;
  protected readonly deadlineMax = DEADLINE_MAX;
  protected readonly ticks = ticksFor([2, 5, 10, 15, 20], DEADLINE_MIN, DEADLINE_MAX);

  // Quatre repères, de 0 au maximum de `model` : 0, 10, 20, 30 % ; 0, 20, 40, 60 % ; 0, 1, 2, 3.
  private readonly runStartTicks = ticksFor(quarterTicks(RUN_START_MAX), 0, RUN_START_MAX);
  private readonly runEndTicks = ticksFor(quarterTicks(RUN_END_MAX), 0, RUN_END_MAX);
  private readonly feedbackTicks = ticksFor(quarterTicks(FEEDBACK_MAX), 0, FEEDBACK_MAX);

  protected readonly history = computed(() => this.service.forecast().velocityHistory);
  protected readonly errors = computed(() => this.service.velocity().errors);
  protected readonly errorTitle = computed(() => {
    const count = this.errors().length;
    return count > 1 ? `${count} sprints ignorés` : '1 sprint ignoré';
  });
  protected readonly statsText = computed(() => {
    const stats = this.service.velocityStats();
    if (stats.count === 0) {
      return `Au moins ${MIN_VELOCITY_SPRINTS} sprints, séparés par « ; » ou des espaces.`;
    }
    const parts = [formatSprints(stats.count), `moyenne ${formatNumber(stats.mean)} points`];
    if (stats.count >= 2) {
      parts.push(`écart-type ${formatNumber(stats.standardDeviation)}`);
    }
    if (stats.count < MIN_VELOCITY_SPRINTS) {
      parts.push(`au moins ${MIN_VELOCITY_SPRINTS} sprints`);
    }
    return parts.join(' · ');
  });

  protected readonly deadline = computed(() => this.service.forecast().deadline);
  protected readonly deadlineText = computed(() => formatSprints(this.deadline()));
  protected readonly deadlineFill = computed(
    () => `${((this.deadline() - DEADLINE_MIN) / (DEADLINE_MAX - DEADLINE_MIN)) * 100}%`,
  );

  /**
   * Curseurs du run et du feedback, sous l'échéance (E03-REQ-04). Ce sont des saisies du PO, pas
   * des paramètres du modèle : « Paramètres par défaut » reste affiché (INV-5).
   */
  protected readonly hazardSliders = computed((): HazardSlider[] => {
    const { runStartPercent, runEndPercent, feedbackPerReview } = this.service.forecast();
    return [
      {
        id: 'run-start',
        label: 'Run au départ',
        hint: null,
        describedBy: 'run-end-hint',
        max: RUN_START_MAX,
        step: RUN_STEP,
        value: runStartPercent,
        text: formatRunPercent(runStartPercent),
        valueText: `${formatRunPercent(runStartPercent)} de run au départ`,
        fill: fill(runStartPercent, RUN_START_MAX),
        lessLabel: `${formatRunPercent(RUN_STEP)} de run au départ en moins`,
        moreLabel: `${formatRunPercent(RUN_STEP)} de run au départ en plus`,
        ticks: this.runStartTicks,
        set: (value) => this.store.setRunStart(value),
      },
      {
        id: 'run-end',
        label: 'Run en fin de projet',
        hint: 'Part de la capacité prise par les correctifs et le support, du départ à la fin du projet.',
        describedBy: 'run-end-hint',
        max: RUN_END_MAX,
        step: RUN_STEP,
        value: runEndPercent,
        text: formatRunPercent(runEndPercent),
        valueText: `${formatRunPercent(runEndPercent)} de run en fin de projet`,
        fill: fill(runEndPercent, RUN_END_MAX),
        lessLabel: `${formatRunPercent(RUN_STEP)} de run en fin de projet en moins`,
        moreLabel: `${formatRunPercent(RUN_STEP)} de run en fin de projet en plus`,
        ticks: this.runEndTicks,
        set: (value) => this.store.setRunEnd(value),
      },
      {
        id: 'feedback',
        label: 'US de feedback par sprint review',
        hint: 'Nouvelles US en moyenne par sprint review.',
        describedBy: 'feedback-hint',
        max: FEEDBACK_MAX,
        step: FEEDBACK_STEP,
        value: feedbackPerReview,
        text: formatFeedback(feedbackPerReview),
        valueText: `${formatFeedback(feedbackPerReview)} de feedback par sprint review`,
        fill: fill(feedbackPerReview, FEEDBACK_MAX),
        lessLabel: `${formatNumber(FEEDBACK_STEP)} US de feedback en moins`,
        moreLabel: `${formatNumber(FEEDBACK_STEP)} US de feedback en plus`,
        ticks: this.feedbackTicks,
        set: (value) => this.store.setFeedback(value),
      },
    ];
  });

  /** Curseur du run ou du feedback : recalcul pendant le glissement. */
  protected onHazardInput(slider: HazardSlider, value: string): void {
    slider.set(Number(value));
  }

  protected stepHazard(slider: HazardSlider, direction: number): void {
    slider.set(slider.value + direction * slider.step);
  }

  /** Historique : recalcul quand on quitte le champ. */
  protected onHistoryChange(text: string): void {
    this.store.setVelocityHistory(text);
  }

  /** Curseur : recalcul pendant le glissement. */
  protected onDeadlineInput(value: string): void {
    this.store.setDeadline(Number(value));
  }

  protected stepDeadline(step: number): void {
    this.store.setDeadline(this.deadline() + step);
  }
}

/** Part remplie de la piste d'un curseur qui part de 0. */
function fill(value: number, max: number): string {
  return `${(value / max) * 100}%`;
}
