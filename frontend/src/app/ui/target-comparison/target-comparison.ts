import { Component, computed, inject } from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { DeliveryTarget, formatSprintNumber } from '../../model';
import { formatPercent, formatPoints, formatSprints } from '../format';
import { targetLabel } from '../labels';

/** Ligne affichée de la comparaison. */
interface ComparisonRow {
  readonly key: string;
  readonly target: DeliveryTarget;
  /** Début du libellé, masqué à l'écran quand la comparaison est étroite (« Les notes de »). */
  readonly labelPrefix: string;
  readonly labelCore: string;
  readonly points: string;
  readonly active: boolean;
  /** P85 et chances, ou `null` pour une cible sans US. */
  readonly p85: string | null;
  readonly chances: string | null;
  readonly chancesWidth: number;
  /** Chances Gauss, ou `null` pour une cible sans US. */
  readonly gaussChances: string | null;
}

/**
 * Comparaison des cibles de la technique : points, P85 Monte Carlo, puis chances Monte Carlo et
 * Gauss de tenir l'échéance. Une ligne choisie (clic, Entrée, Espace) devient la cible affichée.
 */
@Component({
  selector: 'app-target-comparison',
  templateUrl: './target-comparison.html',
})
export class TargetComparison {
  private readonly service = inject(ForecastService);
  private readonly store = inject(ForecastStore);

  protected readonly isNote = computed(() => this.service.forecast().technique === 'note');
  protected readonly title = computed(
    () => `Chances de tenir ${formatSprints(this.service.forecast().deadline)}, par cible`,
  );

  protected readonly rows = computed<ComparisonRow[]>(() =>
    (this.service.comparison() ?? []).map((row) => {
      const mc = row.monteCarlo;
      return {
        key: `${row.target.kind}-${row.target.noteMax ?? ''}`,
        target: row.target,
        ...splitLabel(targetLabel(row.target)),
        points: formatPoints(row.points),
        active: row.active,
        p85: mc === null ? null : formatSprintNumber(mc.p85, mc.cappedTrials),
        chances: mc === null ? null : formatPercent(mc.chancesWithinDeadline),
        chancesWidth: mc === null ? 0 : mc.chancesWithinDeadline * 100,
        gaussChances: row.gauss === null ? null : formatPercent(row.gauss.chancesWithinDeadline),
      };
    }),
  );

  protected choose(target: DeliveryTarget): void {
    this.store.setTarget(target);
  }

  /** Entrée ou Espace sur une ligne : elle devient la cible affichée. */
  protected onKeydown(event: KeyboardEvent, target: DeliveryTarget): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.choose(target);
    }
  }
}

const NOTE_PREFIX = 'Les notes de ';

/**
 * Sépare « Les notes de » du reste du libellé : la colonne s'intitule déjà « Notes », et le
 * préfixe masqué à l'écran garde la ligne sur une seule ligne quand la colonne est étroite. Il
 * reste lu par les lecteurs d'écran.
 */
function splitLabel(label: string): { labelPrefix: string; labelCore: string } {
  return label.startsWith(NOTE_PREFIX)
    ? { labelPrefix: NOTE_PREFIX, labelCore: label.slice(NOTE_PREFIX.length) }
    : { labelPrefix: '', labelCore: label };
}
