import { Component, computed, inject } from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { DEADLINE_MAX, DEADLINE_MIN, MIN_VELOCITY_SPRINTS } from '../../model';
import { formatNumber, formatSprints, spellOut } from '../format';

/** Carte 3 : historique de vélocité et curseur d'échéance. */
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
  protected readonly ticks = [2, 5, 10, 15, 20].map((value) => ({
    value,
    // Repère sous le centre de la poignée (24 px) pour cette valeur.
    left: `calc(12px + (100% - 24px) * ${(value - DEADLINE_MIN) / (DEADLINE_MAX - DEADLINE_MIN)})`,
  }));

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
