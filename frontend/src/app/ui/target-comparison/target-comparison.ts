import { Component, computed, inject } from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { DeliveryTarget, formatSprintNumber } from '../../model';
import {
  formatChances,
  formatPoints,
  formatSprints,
  passedDeadlineText,
  pluralize,
} from '../format';
import { targetLabel } from '../labels';

/** Ligne affichée de la comparaison. */
interface ComparisonRow {
  readonly key: string;
  readonly target: DeliveryTarget;
  /**
   * Début du libellé, masqué à l'écran quand la comparaison est étroite (« Les notes de »,
   * « Jusqu'à »).
   */
  readonly labelPrefix: string;
  readonly labelCore: string;
  /** Cible Jira cumulée : « Jusqu'à » masqué devient une flèche quand la comparaison est étroite. */
  readonly upTo: boolean;
  readonly points: string;
  readonly active: boolean;
  /** P85 et chances, ou `null` pour une cible sans US. */
  readonly p85: string | null;
  /** Points restants en abrégé pendant l'affinage, `null` sinon. */
  readonly shortPoints: string | null;
  readonly chances: string | null;
  readonly chancesWidth: number;
  /** « échéance passée depuis 2 sprints » ou « échéance atteinte » à la place des chances. */
  readonly passedDeadline: string | null;
  /** Sans P85 ni chances : « cible livrée » ou « aucune US », lu à la place de « — ». */
  readonly noFigures: string;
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
  protected readonly refining = computed(() => this.service.announcement() !== null);
  /**
   * « Chances de tenir 6 sprints, par cible » ; pendant l'affinage, au numéro de l'annonce :
   * « Chances de tenir le sprint 9, par cible » (E07-REQ-13).
   */
  protected readonly title = computed(() => {
    const { deadline } = this.service.forecast();
    return this.refining()
      ? `Chances de tenir le sprint ${deadline}, par cible`
      : `Chances de tenir ${formatSprints(deadline)}, par cible`;
  });

  protected readonly rows = computed<ComparisonRow[]>(() => {
    const deadline = this.service.forecast().deadline;
    // Pendant l'affinage, les points restants : ceux sur lesquels portent P85 et chances (E07-REQ-05).
    const refining = this.refining();
    return (this.service.comparison() ?? []).map((row) => {
      const mc = row.monteCarlo;
      const p85 = mc === null ? null : formatSprintNumber(mc.p85, mc.cappedTrials);
      return {
        key: `${row.target.kind}-${row.target.noteMax ?? ''}`,
        target: row.target,
        ...splitLabel(targetLabel(row.target)),
        points: refining
          ? pluralize(row.remainingPoints, 'point restant', 'points restants')
          : formatPoints(row.points),
        // Colonne « Cible · reste » : « 99 pts » tient sur la ligne de la cible, « 99 points
        // restants » reste lu par les lecteurs d'écran.
        shortPoints: refining ? pluralize(row.remainingPoints, 'pt', 'pts') : null,
        active: row.active,
        // Ce que « — » veut dire, pour les lecteurs d'écran.
        noFigures: row.points > 0 && row.remainingPoints === 0 ? 'cible livrée' : 'aucune US',
        // P85 en sprints depuis l'annonce pendant l'affinage (AD-20) : « sprint 8 ».
        p85: p85 !== null && refining ? `sprint ${p85}` : p85,
        // Échéance de l'annonce atteinte ou passée : le texte remplace les chances (E07-REQ-36).
        passedDeadline: passedDeadlineText(deadline, row.pastSprints),
        chances: mc === null ? null : formatChances(mc.chancesWithinDeadline, mc.p85 > deadline),
        chancesWidth: mc === null ? 0 : mc.chancesWithinDeadline * 100,
        gaussChances: row.gauss === null ? null : formatChances(row.gauss.chancesWithinDeadline),
      };
    });
  });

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
const UP_TO_PREFIX = "Jusqu'à ";

/**
 * Sépare « Les notes de » ou « Jusqu'à » du reste du libellé : la colonne s'intitule déjà
 * « Notes », et « Jusqu'à » devient une flèche (« → Haute », après « Critique »). Le préfixe
 * masqué à l'écran garde la ligne sur une seule ligne quand la colonne est étroite ; il reste lu
 * par les lecteurs d'écran.
 */
function splitLabel(label: string): { labelPrefix: string; labelCore: string; upTo: boolean } {
  for (const prefix of [NOTE_PREFIX, UP_TO_PREFIX]) {
    if (label.startsWith(prefix)) {
      return {
        labelPrefix: prefix,
        labelCore: label.slice(prefix.length),
        upTo: prefix === UP_TO_PREFIX,
      };
    }
  }
  return { labelPrefix: '', labelCore: label, upTo: false };
}
