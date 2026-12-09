import { Component, computed, inject } from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';
import { DeliveryTarget, MAX_SPRINTS } from '../../model';
import { formatPercent, formatPoints, formatSprints } from '../format';
import { targetLabel } from '../labels';

/** Ligne affichée de la comparaison. */
interface ComparisonRow {
  readonly key: string;
  readonly target: DeliveryTarget;
  readonly label: string;
  readonly points: string;
  readonly active: boolean;
  /** P85 et chances, ou `null` pour une cible sans US. */
  readonly p85: string | null;
  readonly chances: string | null;
  readonly chancesWidth: number;
}

/**
 * Comparaison des cibles de la technique : points, P85 et chances Monte Carlo de tenir
 * l'échéance. Une ligne choisie (clic, Entrée, Espace) devient la cible affichée.
 */
@Component({
  selector: 'app-target-comparison',
  templateUrl: './target-comparison.html',
})
export class TargetComparison {
  private readonly service = inject(ForecastService);

  protected readonly isNote = computed(() => this.service.forecast().technique === 'note');
  protected readonly title = computed(
    () => `Chances de tenir ${formatSprints(this.service.forecast().deadline)}, par cible`,
  );

  protected readonly rows = computed<ComparisonRow[]>(() =>
    (this.service.comparison() ?? []).map((row) => {
      const mc = row.monteCarlo;
      const beyondCap = mc !== null && mc.cappedTrials > 0 && mc.p85 >= MAX_SPRINTS;
      return {
        key: `${row.target.kind}-${row.target.noteMax ?? ''}`,
        target: row.target,
        label: targetLabel(row.target),
        points: formatPoints(row.points),
        active: row.active,
        p85: mc === null ? null : beyondCap ? `plus de ${MAX_SPRINTS}` : String(mc.p85),
        chances: mc === null ? null : formatPercent(mc.chancesWithinDeadline),
        chancesWidth: mc === null ? 0 : mc.chancesWithinDeadline * 100,
      };
    }),
  );

  protected choose(target: DeliveryTarget): void {
    this.service.setTarget(target);
  }

  /** Entrée ou Espace sur une ligne : elle devient la cible affichée. */
  protected onKeydown(event: KeyboardEvent, target: DeliveryTarget): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.choose(target);
    }
  }
}
