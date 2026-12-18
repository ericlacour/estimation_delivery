import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { DEADLINE_MAX, DEADLINE_MIN } from '../../model';
import {
  announcementDateText,
  announcementGapText,
  comparedChances,
  comparedP50,
  comparedP85,
  formatIsoDate,
  formatSprints,
  outOfTargetText,
  passedDeadlineText,
  pluralize,
  targetGapText,
} from '../format';

/** P85, P50 et chances d'une ligne du bandeau, tels qu'affichés. */
interface GapRow {
  readonly p85: string;
  readonly p50: string;
  readonly chances: string;
}

const NO_FIGURES: GapRow = { p85: '—', p50: '—', chances: '—' };

/**
 * Bandeau « Écart à l'annonce », en tête de la prévision pendant l'affinage (E07-REQ-11, 20, 29,
 * 30, 36, 37) : Monte Carlo seul, sans graphique. « Réannoncer… » ouvre la fenêtre qui confirme,
 * demande la nouvelle échéance et remplace l'annonce (E07-REQ-32, 33).
 */
@Component({
  selector: 'app-announcement-gap',
  templateUrl: './announcement-gap.html',
})
export class AnnouncementGap {
  private readonly service = inject(ForecastService);
  private readonly store = inject(ForecastStore);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly deadlineField =
    viewChild.required<ElementRef<HTMLInputElement>>('deadlineField');
  private readonly reannounceButton = viewChild<ElementRef<HTMLButtonElement>>('reannounceButton');

  private readonly comparison = this.service.announcementComparison;

  protected readonly gap = computed(() => {
    const comparison = this.comparison();
    if (comparison === null) {
      return null;
    }
    const { initial, current, deadline, pastSprints } = comparison;
    const initialRow: GapRow = initial
      ? {
          p85: comparedP85(initial),
          p50: comparedP50(initial),
          chances: comparedChances(initial, deadline),
        }
      : NO_FIGURES;
    const passedDeadline = passedDeadlineText(deadline, pastSprints);
    const currentRow: GapRow | null = current && {
      p85: comparedP85(current),
      p50: comparedP50(current),
      // Échéance de l'annonce atteinte ou passée : le texte remplace les chances (E07-REQ-36).
      chances: passedDeadline ?? comparedChances(current, deadline),
    };
    return {
      ...announcementGapText(comparison),
      announcement: `Annonce ${announcementDateText(comparison)}`,
      // Cible livrée : le détail le dit déjà.
      past: comparison.delivered ? null : pluralize(pastSprints, 'sprint passé', 'sprints passés'),
      deadline,
      initial: initialRow,
      current: currentRow,
      passedDeadline: passedDeadline !== null,
      target: targetGapText(comparison),
      outOfTarget: outOfTargetText(comparison),
      // Cible livrée ou annonce sans prévision : le détail reste affiché en fenêtre basse, la ligne
      // compacte n'en dit rien.
      compactDetail: initial === null || current === null,
      // Cible livrée : plus de prévision à annoncer.
      canReannounce: !comparison.delivered,
    };
  });

  protected readonly deadlineMin = DEADLINE_MIN;
  protected readonly deadlineMax = DEADLINE_MAX;

  /** Nouvelle échéance, telle que tapée. */
  protected readonly typedDeadline = signal('');

  /** Nouvelle échéance, ou `null` si elle n'est pas un entier de 2 à 20. */
  protected readonly newDeadline = computed(() => {
    const text = this.typedDeadline().trim();
    const value = Number(text);
    return /^\d+$/.test(text) && value >= DEADLINE_MIN && value <= DEADLINE_MAX ? value : null;
  });

  protected readonly announcementDate = computed(() => {
    const comparison = this.comparison();
    return comparison ? formatIsoDate(comparison.announcedOn) : '';
  });

  /** « (sprint 8 au P85) », dans la phrase qui dit l'annonce perdue. */
  protected readonly lostP85 = computed(() => {
    const initial = this.comparison()?.initial;
    return initial ? ` (${comparedP85(initial)} au P85)` : '';
  });

  /** Même échéance dans le compte de l'annonce en cours, sans soustraction à faire (AD-18). */
  protected readonly deadlineInAnnouncement = computed(() => {
    const deadline = this.newDeadline();
    const past = this.comparison()?.pastSprints ?? 0;
    return deadline === null
      ? null
      : `soit le sprint ${deadline + past} de l'annonce du ${this.announcementDate()}`;
  });

  protected readonly deadlineError = `Saisissez un nombre entier, de ${DEADLINE_MIN} à ${formatSprints(DEADLINE_MAX)}.`;

  protected ask(): void {
    this.typedDeadline.set(String(this.proposedDeadline()));
    this.dialog().nativeElement.showModal();
    const field = this.deadlineField().nativeElement;
    field.value = this.typedDeadline();
    field.focus();
    field.select();
  }

  protected step(delta: number): void {
    const from = this.newDeadline() ?? this.proposedDeadline();
    this.typedDeadline.set(String(clampDeadline(from + delta)));
  }

  protected confirm(): void {
    const deadline = this.newDeadline();
    if (deadline !== null && this.store.reannounce(deadline)) {
      this.close();
    }
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** Un clic sur le voile, hors de la fenêtre, annule. */
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }

  /** Fermée (Annuler, Échap, Réannoncer), la fenêtre rend le focus à « Réannoncer… ». */
  protected onClosed(): void {
    this.reannounceButton()?.nativeElement.focus();
  }

  /** Échéance de l'annonce, moins les sprints passés (E07-REQ-33, AD-18). */
  private proposedDeadline(): number {
    const comparison = this.comparison();
    return clampDeadline(comparison ? comparison.deadline - comparison.pastSprints : DEADLINE_MIN);
  }
}

function clampDeadline(deadline: number): number {
  return Math.min(DEADLINE_MAX, Math.max(DEADLINE_MIN, deadline));
}
