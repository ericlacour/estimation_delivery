import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';
import { TRIAL_COUNT, formatSprintCount } from '../../model';
import { formatInteger, formatNumber, formatPercent, formatPoints, formatSprints } from '../format';
import { missingInputsText } from '../labels';

/** Cases montrées par futur ; au-delà, un résumé « + k sprints ». */
const SHOWN_SPRINTS = 12;

/** Un futur tiré, mis en forme pour l'illustration. */
interface FutureRow {
  readonly label: string;
  readonly sprints: readonly { readonly velocity: number; readonly text: string }[];
  readonly hidden: number;
  /** Largeur de la rangée, en % du plus long futur. */
  readonly width: number;
  readonly end: string;
}

/**
 * Fenêtre « Comment ça marche ? » : Monte Carlo expliqué avec les chiffres de la prévision en
 * cours (E01-REQ-28). Fermée par Échap, × ou un clic à côté ; le focus revient à l'ouvreur.
 */
@Component({
  selector: 'app-help-dialog',
  templateUrl: './help-dialog.html',
})
export class HelpDialog {
  private readonly service = inject(ForecastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private opener: HTMLElement | null = null;

  protected readonly trialCount = formatInteger(TRIAL_COUNT);

  protected readonly figures = computed(() => {
    const result = this.service.result();
    const futures = this.service.illustrativeFutures();
    if (!result || !futures) {
      return null;
    }
    const stats = this.service.velocityStats();
    const totals = futures.map((sprints) => sprints.reduce((sum, v) => sum + v, 0));
    const longest = Math.max(...totals);
    const rows: FutureRow[] = futures.map((sprints, index) => ({
      label: `Futur ${index + 1}`,
      sprints: sprints
        .slice(0, SHOWN_SPRINTS)
        .map((velocity) => ({ velocity, text: formatNumber(velocity) })),
      hidden: Math.max(0, sprints.length - SHOWN_SPRINTS),
      width: (totals[index] / longest) * 100,
      // Un futur arrêté au plafond n'a pas livré la cible.
      end: formatSprintCount(sprints.length, totals[index] < result.targetPoints ? 1 : 0),
    }));
    return {
      history: `${formatSprints(stats.count)}, ${formatPoints(stats.mean)} en moyenne`,
      target: formatPoints(result.targetPoints),
      chances: formatPercent(result.monteCarlo.chancesWithinDeadline),
      deadline: formatSprints(result.deadline),
      p50: formatSprintCount(result.monteCarlo.p50, result.monteCarlo.cappedTrials),
      p85: formatSprintCount(result.monteCarlo.p85, result.monteCarlo.cappedTrials),
      futures: rows,
    };
  });

  protected readonly lead = computed(() => {
    const figures = this.figures();
    const start = 'La prévision part des points que votre équipe a livrés à chaque sprint passé';
    return figures ? `${start} (${figures.history}).` : `${start}.`;
  });

  protected readonly missingText = computed(() =>
    missingInputsText(this.service.missingInputs(), this.service.forecast().userStories.length > 0),
  );

  open(opener: HTMLElement): void {
    this.opener = opener;
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** Un clic sur le fond (hors de la boîte) ferme la fenêtre. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }

  /** Fermeture par Échap, ×, ou clic à côté : le focus revient au bouton qui a ouvert l'aide. */
  protected onClosed(): void {
    this.opener?.focus();
    this.opener = null;
  }
}
