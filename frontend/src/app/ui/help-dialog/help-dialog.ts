import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';
import { ForecastResult, TRIAL_COUNT, formatSprintCount } from '../../model';
import { formatInteger, formatNumber, formatPercent, formatPoints, formatSprints } from '../format';
import { missingInputsText } from '../labels';

/** Cases montrées par futur ; au-delà, un résumé « + k sprints ». */
const SHOWN_SPRINTS = 12;

/** Dimensions du dessin de la courbe en cloche, en unités du `viewBox`. */
const BELL_WIDTH = 360;
const BELL_HEIGHT = 112;
/** Demi-largeur de la courbe, en écarts-types. */
const BELL_SPAN = 3.2;

/** Courbe en cloche des points livrés à l'échéance, prête à dessiner en SVG. */
interface Bell {
  readonly curve: string;
  readonly area: string;
  readonly targetX: number;
  readonly baseY: number;
  readonly targetLabel: string;
  /** Étiquette de la cible à gauche du trait quand il est trop à droite. */
  readonly targetLabelEnd: boolean;
  readonly meanX: number;
  readonly meanLabel: string;
  readonly chancesX: number;
  readonly chances: string;
}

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
 * Fenêtre « Comment ça marche ? » : Monte Carlo et la loi de Gauss expliqués avec les chiffres de
 * la prévision en cours, puis l'écart entre les deux (E01-REQ-28, E02-REQ-14, E02-REQ-15). Les
 * chiffres viennent du Résultat, des futurs d'illustration et des statistiques de l'historique
 * du service `forecast` (nombre de sprints, moyenne) ; les paramètres, de `model` (AD-6). Aucun
 * n'est recalculé ici. Fermée par Échap, × ou un clic à côté ; le focus revient à l'ouvreur.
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
  protected readonly bellWidth = BELL_WIDTH;
  protected readonly bellHeight = BELL_HEIGHT;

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

  /** Colonne Gauss : μ, σ, P50, P85 et chances de la carte Gauss, et la courbe en cloche. */
  protected readonly gauss = computed(() => {
    const result = this.service.result();
    if (!result) {
      return null;
    }
    const gauss = result.gauss;
    return {
      history: formatSprints(this.service.velocityStats().count),
      mean: formatPoints(gauss.mean),
      standardDeviation: formatNumber(gauss.standardDeviation),
      deadline: formatSprints(result.deadline),
      chances: formatPercent(gauss.chancesWithinDeadline),
      monteCarloChances: formatPercent(result.monteCarlo.chancesWithinDeadline),
      p50: formatSprintCount(gauss.p50, gauss.p50Capped),
      p85: formatSprintCount(gauss.p85, gauss.p85Capped),
      bell: drawBell(result),
      bellText: bellText(result),
    };
  });

  /**
   * Bas de l'aide : pourquoi les deux méthodes peuvent s'écarter (E02-REQ-15). Tant que run,
   * feedback et équipe ne sont pas saisis (E03, E04), l'écart ne vient que de la forme de
   * l'historique : le texte n'en cite pas d'autre cause.
   */
  protected readonly why = computed(() => {
    const gauss = this.gauss();
    const here = gauss
      ? ` Ici : ${gauss.monteCarloChances} en Monte Carlo, ${gauss.chances} par Gauss, en ${gauss.deadline}.`
      : '';
    return (
      'Les deux méthodes partent du même historique. Monte Carlo rejoue les vraies vélocités, ' +
      'avec leurs creux et leurs pics ; la loi de Gauss les résume en une courbe en cloche, ' +
      "symétrique autour de la moyenne. Avec un historique court ou irrégulier, elles peuvent s'écarter." +
      here
    );
  });

  protected readonly lead = computed(() => {
    const figures = this.figures();
    const start =
      'Les deux méthodes partent des points que votre équipe a livrés à chaque sprint passé';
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

/**
 * Courbe en cloche des points livrés en N sprints (N = échéance) : moyenne N·μ, écart-type σ·√N,
 * comme la loi de Gauss du moteur. La part à droite de la cible est F(N), les chances Gauss.
 * `Math.exp` sert ici au dessin seulement, pas au calcul de la prévision. `null` si σ est nul :
 * le moteur le rend exactement nul quand toutes les vélocités sont égales, même décimales.
 */
function drawBell(result: ForecastResult): Bell | null {
  const { mean, standardDeviation, chancesWithinDeadline } = result.gauss;
  const sprints = result.deadline;
  const center = sprints * mean;
  const spread = standardDeviation * Math.sqrt(sprints);
  if (!(spread > 0)) {
    return null;
  }
  const from = center - BELL_SPAN * spread;
  const to = center + BELL_SPAN * spread;
  const x = (points: number) => ((points - from) / (to - from)) * BELL_WIDTH;
  const baseY = BELL_HEIGHT - 18;
  // Sommet sous l'étiquette de la cible, qui reste lisible même au-dessus du sommet.
  const y = (density: number) => baseY - density * (baseY - 24);
  const density = (points: number) => Math.exp(-((points - center) ** 2) / (2 * spread ** 2));
  const path = (start: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const points = start + ((to - start) * i) / steps;
      return `${i ? 'L' : 'M'}${x(points).toFixed(1)},${y(density(points)).toFixed(1)}`;
    }).join('');
  const target = Math.min(Math.max(result.targetPoints, from), to);
  const targetX = x(target);
  return {
    curve: path(from, 80),
    area: `${path(target, 60)}L${x(to).toFixed(1)},${baseY}L${targetX.toFixed(1)},${baseY}Z`,
    targetX,
    baseY,
    targetLabel: `Cible : ${formatPoints(result.targetPoints)}`,
    targetLabelEnd: targetX > BELL_WIDTH * 0.6,
    meanX: x(center),
    meanLabel: `moyenne × ${sprints} = ${formatPoints(Math.round(center))}`,
    chancesX: Math.min(BELL_WIDTH - 24, targetX + (BELL_WIDTH - targetX) / 2),
    chances: formatPercent(chancesWithinDeadline),
  };
}

/** Texte de remplacement de la courbe en cloche, chiffré (AD-3). */
function bellText(result: ForecastResult): string {
  const { mean, chancesWithinDeadline } = result.gauss;
  const sprints = formatSprints(result.deadline);
  return (
    `Courbe en cloche des points livrés en ${sprints}, centrée sur ` +
    `${formatPoints(Math.round(result.deadline * mean))} ; la part au-delà de la cible ` +
    `(${formatPoints(result.targetPoints)}) vaut ${formatPercent(chancesWithinDeadline)}.`
  );
}
