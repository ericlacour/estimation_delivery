import { Component, computed, inject } from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { DEADLINE_MAX, DEADLINE_MIN, formatSprintNumber, formatSprints } from '../../model';

/** Place d'une valeur de l'échéance sur la piste, alignée sur le pouce du curseur (24 px). */
function trackLeft(value: number): string {
  const ratio = (value - DEADLINE_MIN) / (DEADLINE_MAX - DEADLINE_MIN);
  return `calc(12px + (100% - 24px) * ${ratio})`;
}

/** Une graduation par sprint, chiffrée à 2, 5, 10, 15 et 20. */
const TICKS = Array.from({ length: DEADLINE_MAX - DEADLINE_MIN + 1 }, (_, i) => {
  const value = DEADLINE_MIN + i;
  return { value, left: trackLeft(value), major: value === DEADLINE_MIN || value % 5 === 0 };
});

/** Repère d'un P85 posé au-dessus de la piste. */
export interface P85Mark {
  readonly kind: 'monte-carlo' | 'gauss' | 'both';
  readonly text: string;
  readonly left: string;
}

/**
 * Écart, en sprints, sous lequel les deux étiquettes se chevaucheraient sur une piste étroite
 * (16 px par sprint en 1160 px de large) : elles n'en font qu'une.
 */
const MERGE_DISTANCE = 6;

/** Hors de la piste, le repère se pose au bord le plus proche. */
function clampToTrack(value: number): number {
  return Math.min(DEADLINE_MAX, Math.max(DEADLINE_MIN, value));
}

/**
 * Repères des P85 Monte Carlo et Gauss de la cible, comptés comme l'échéance ; un seul repère quand
 * ils sont égaux ou proches.
 */
export function p85Marks(
  monteCarlo: { readonly p85: number; readonly text: string },
  gauss: { readonly p85: number; readonly text: string },
): P85Mark[] {
  const mcText = monteCarlo.text;
  const gaussText = gauss.text;
  const mc = clampToTrack(monteCarlo.p85);
  const ga = clampToTrack(gauss.p85);
  if (mcText === gaussText) {
    return [{ kind: 'both', text: `P85 MC et Gauss · ${mcText}`, left: trackLeft(mc) }];
  }
  if (Math.abs(mc - ga) < MERGE_DISTANCE) {
    return [
      {
        kind: 'both',
        text: `P85 · MC ${mcText} · Gauss ${gaussText}`,
        left: trackLeft((mc + ga) / 2),
      },
    ];
  }
  return [
    { kind: 'monte-carlo', text: `P85 MC · ${mcText}`, left: trackLeft(mc) },
    { kind: 'gauss', text: `P85 Gauss · ${gaussText}`, left: trackLeft(ga) },
  ];
}

/**
 * « Simulation échéance » : réglette graduée en tête de la prévision, l'échéance en gros à gauche et
 * les P85 posés sur la piste, pour voir d'un coup d'œil si l'échéance est avant ou après (piste A
 * de la maquette, choix du PO du 2026-12-18).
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
  protected readonly ticks = TICKS;
  protected readonly deadline = computed(() => this.service.forecast().deadline);
  protected readonly deadlineText = computed(() => formatSprints(this.deadline()));
  protected readonly deadlineFill = computed(
    () => `${((this.deadline() - DEADLINE_MIN) / (DEADLINE_MAX - DEADLINE_MIN)) * 100}%`,
  );

  /** Aucun repère sans prévision chiffrée (historique trop court, cible livrée). */
  protected readonly marks = computed((): P85Mark[] => {
    const result = this.service.result();
    if (!result) {
      return [];
    }
    return p85Marks(
      {
        p85: result.monteCarlo.p85,
        text: formatSprintNumber(result.monteCarlo.p85, result.monteCarlo.cappedTrials),
      },
      { p85: result.gauss.p85, text: formatSprintNumber(result.gauss.p85, result.gauss.p85Capped) },
    );
  });

  /** Curseur : recalcul pendant le glissement. */
  protected onDeadlineInput(value: string): void {
    this.store.setDeadline(Number(value));
  }

  protected stepDeadline(step: number): void {
    this.store.setDeadline(this.deadline() + step);
  }
}
