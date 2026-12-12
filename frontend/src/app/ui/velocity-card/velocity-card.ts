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

/** Un curseur du feedback (E03-REQ-03, 04), réglé comme l'échéance. */
interface HazardSlider {
  readonly id: string;
  readonly label: string;
  /** Aide sous le curseur. */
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

/** Carte 3 : historique de vélocité, curseur d'échéance, puis jauge du run et feedback (E03, E08). */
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

  protected readonly runMax = RUN_END_MAX;
  protected readonly runStep = RUN_STEP;
  protected readonly runStartMax = RUN_START_MAX;
  /** Repères de la jauge du run, de 15 en 15 % ; « 30 » marque la limite de Début (E08-REQ-20). */
  protected readonly runTicks = ticksFor([0, 15, 30, 45, 60], 0, RUN_END_MAX).map((tick) => ({
    ...tick,
    startLimit: tick.value === RUN_START_MAX,
  }));
  /** Position du repère de la limite de Début sur la piste. */
  protected readonly runStartLimit = RUN_START_MAX / RUN_END_MAX;
  // Quatre repères, de 0 au maximum de `model` : 0, 1, 2, 3.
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
   * Jauge du run (E08-REQ-19 à 22) : une piste de 0 à 60 %, deux poignées Début et Fin qui
   * peuvent se croiser. Ce sont des saisies du PO, pas des paramètres du modèle : « Paramètres
   * par défaut » reste affiché (INV-5).
   */
  protected readonly runGauge = computed(() => {
    const { runStartPercent, runEndPercent } = this.service.forecast();
    return {
      startText: formatRunPercent(runStartPercent),
      endText: formatRunPercent(runEndPercent),
      startValue: runStartPercent,
      endValue: runEndPercent,
      // Début partage la piste de 0 à 60 % : sa borne de 30 % est dite (E08-REQ-20).
      startValueText:
        `${formatRunPercent(runStartPercent)} de run au départ` +
        (runStartPercent >= RUN_START_MAX ? ', le maximum' : ''),
      // Poignées confondues : celle qui peut encore aller à droite passe dessus, pour rester
      // saisissable à la souris (Début sous 30 %, Fin au-delà).
      startOnTop: runStartPercent === runEndPercent && runStartPercent < RUN_START_MAX,
      endOnTop: runStartPercent === runEndPercent && runStartPercent >= RUN_START_MAX,
      endValueText: `${formatRunPercent(runEndPercent)} de run en fin de projet`,
      // Écart rempli entre les deux poignées, qu'elles soient croisées ou non (part de la piste).
      from: Math.min(runStartPercent, runEndPercent) / RUN_END_MAX,
      to: Math.max(runStartPercent, runEndPercent) / RUN_END_MAX,
    };
  });

  /** Curseur du feedback, sous la jauge du run (E03-REQ-03, 04). */
  protected readonly hazardSliders = computed((): HazardSlider[] => {
    const { feedbackPerReview } = this.service.forecast();
    return [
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

  /**
   * Poignée Début : elle partage la piste de 0 à 60 % mais ne dépasse pas 30 % (E08-REQ-20).
   * La valeur de l'entrée est ramenée à 30 avant d'être enregistrée, à la souris comme au
   * clavier ; `setRunStart` la borne de toute façon.
   */
  protected onRunStartInput(input: HTMLInputElement): void {
    if (Number(input.value) > RUN_START_MAX) {
      input.value = String(RUN_START_MAX);
    }
    this.store.setRunStart(Number(input.value));
  }

  /** Poignée Fin : recalcul pendant le glissement. */
  protected onRunEndInput(value: string): void {
    this.store.setRunEnd(Number(value));
  }

  /** Curseur du feedback : recalcul pendant le glissement. */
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
