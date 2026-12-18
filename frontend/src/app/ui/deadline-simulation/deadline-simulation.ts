import { Component, computed, inject } from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { DEADLINE_MAX, DEADLINE_MIN, formatSprints } from '../../model';

/**
 * « Simulation échéance » : le curseur d'échéance, en tête de la prévision, à côté des chances qu'il
 * fait bouger (choix du PO du 2026-12-18 ; il était au bas de la carte de vélocité).
 */
@Component({
  selector: 'app-deadline-simulation',
  templateUrl: './deadline-simulation.html',
})
export class DeadlineSimulation {
  private readonly service = inject(ForecastService);
  private readonly store = inject(ForecastStore);

  protected readonly deadlineMin = DEADLINE_MIN;
  protected readonly deadlineMax = DEADLINE_MAX;
  protected readonly deadline = computed(() => this.service.forecast().deadline);
  protected readonly deadlineText = computed(() => formatSprints(this.deadline()));
  protected readonly deadlineFill = computed(
    () => `${((this.deadline() - DEADLINE_MIN) / (DEADLINE_MAX - DEADLINE_MIN)) * 100}%`,
  );

  /** Curseur : recalcul pendant le glissement. */
  protected onDeadlineInput(value: string): void {
    this.store.setDeadline(Number(value));
  }

  protected stepDeadline(step: number): void {
    this.store.setDeadline(this.deadline() + step);
  }
}
