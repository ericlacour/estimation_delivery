import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ForecastService } from '../../forecast/forecast.service';
import { openStoryCountOf, teamOutlookOf } from '../../forecast/forecast-calculation';
import {
  DEFAULT_TEAM,
  FEEDBACK_SIZES,
  ForecastResult,
  RUN_CAP,
  RUN_VARIATION_MAX,
  RUN_VARIATION_MIN,
  TEAM_EARLY_SPRINTS,
  TEAM_MENTORING,
  TEAM_RAMP,
  TEAM_SLACK,
  TEAM_UNCERTAINTY_EARLY,
  TEAM_UNCERTAINTY_LATE,
  TRIAL_COUNT,
  TeamComposition,
  formatSprintCount,
} from '../../model';
import {
  feedbackAveragesText,
  formatFeedback,
  formatInteger,
  formatNumber,
  formatCapacity,
  formatChances,
  formatPercent,
  formatPoints,
  formatRunPercent,
  formatSprints,
  hazardContributionsText,
  passedDeadlineText,
  pluralize,
  spellOut,
  TEAM_CHANGE_PASSED_NOTE,
} from '../format';
import { missingInputsText } from '../labels';
import { ScreenTabService } from '../screen-tabs/screen-tab.service';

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
  /** Chances Gauss sous la courbe ; `null` une fois l'échéance atteinte ou passée. */
  readonly chances: string | null;
}

/**
 * Exemple de l'encadré « Et si l'équipe change ? » (E04-REQ-27) : un développeur arrive au
 * sprint 1 dans l'équipe par défaut, dont les développeurs étaient le goulot.
 */
const TEAM_EXAMPLE: TeamComposition = {
  ...DEFAULT_TEAM,
  developersAfter: DEFAULT_TEAM.developersBefore + 1,
  bottleneck: 'developers',
  changeSprint: 1,
};

/** Hauteur de la plus haute barre de l'exemple de capacité, en pixels. */
const TEAM_BAR_HEIGHT = 38;

/** Une barre de l'exemple de capacité. */
interface CapacityBar {
  readonly label: string;
  readonly text: string;
  /** Hauteur en pixels. */
  readonly height: number;
  /** Barre de la nouvelle équipe (Point) ; « Avant » reste en rose pâle. */
  readonly changed: boolean;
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
  private readonly tabs = inject(ScreenTabService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly tracking = viewChild.required<ElementRef<HTMLElement>>('tracking');
  private readonly injector = inject(Injector);
  private opener: HTMLElement | null = null;

  /** Section « Pendant le suivi » : ouverte avec l'aide depuis « Suivi », repliée ailleurs. */
  protected readonly trackingOpen = signal(false);

  protected readonly trialCount = formatInteger(TRIAL_COUNT);
  protected readonly bellWidth = BELL_WIDTH;
  protected readonly bellHeight = BELL_HEIGHT;

  /**
   * Résultat ramené aux sprints restants : l'aide explique le calcul sur le reste à faire, comme
   * ses futurs d'illustration, tirés sans les sprints passés (E07, story 7.2).
   */
  private readonly remaining = computed(() => {
    const result = this.service.result();
    return result === null ? null : remainingResult(result);
  });

  /**
   * Échéance atteinte ou passée pendant l'affinage : « échéance passée depuis 2 sprints » remplace
   * les chances, qu'il n'y a plus à lire ; `null` tant qu'il reste des sprints (E07-REQ-36).
   */
  private readonly passedDeadline = computed(() => {
    const result = this.service.result();
    return result === null ? null : passedDeadlineText(result.deadline, result.pastSprints);
  });

  /** Changement d'équipe déjà passé : l'aide dit la limite d'AD-19 (E07-REQ-28). */
  protected readonly teamChangePassedNote = computed(() =>
    this.service.teamChangePassedSince() !== null ? TEAM_CHANGE_PASSED_NOTE : null,
  );

  protected readonly figures = computed(() => {
    const result = this.remaining();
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
      passedDeadline: this.passedDeadline(),
      chances: formatChances(
        result.monteCarlo.chancesWithinDeadline,
        result.monteCarlo.p85 > result.deadline,
      ),
      deadline: formatSprints(result.deadline),
      p50: formatSprintCount(result.monteCarlo.p50, result.monteCarlo.cappedTrials),
      p85: formatSprintCount(result.monteCarlo.p85, result.monteCarlo.cappedTrials),
      futures: rows,
    };
  });

  /** Colonne Gauss : μ, σ, P50, P85 et chances de la carte Gauss, et la courbe en cloche. */
  protected readonly gauss = computed(() => {
    const result = this.remaining();
    if (!result) {
      return null;
    }
    const gauss = result.gauss;
    return {
      history: formatSprints(this.service.velocityStats().count),
      mean: formatPoints(gauss.mean),
      standardDeviation: formatNumber(gauss.standardDeviation),
      deadline: formatSprints(bellSprintsOf(result)),
      passedDeadline: this.passedDeadline(),
      chances: formatChances(gauss.chancesWithinDeadline, gauss.p85 > result.deadline),
      monteCarloChances: formatChances(
        result.monteCarlo.chancesWithinDeadline,
        result.monteCarlo.p85 > result.deadline,
      ),
      p50: formatSprintCount(gauss.p50, gauss.p50Capped),
      p85: formatSprintCount(gauss.p85, gauss.p85Capped),
      bell: drawBell(result),
      bellText: bellText(result),
    };
  });

  /**
   * Run et feedback dans la colonne Monte Carlo (E03-REQ-26) : la règle, avec les paramètres du
   * modèle (AD-6), puis les réglages de la prévision en cours ; à zéro, la règle seule.
   */
  protected readonly hazards = computed(() => {
    const { runStartPercent, runEndPercent, feedbackPerReview } = this.service.forecast();
    const result = this.service.result();
    const summary = this.service.targetSummary();
    const contributions = this.service.hazardContributions();
    const variation = `de ${formatNumber(RUN_VARIATION_MIN)} à ${formatNumber(RUN_VARIATION_MAX)} fois`;
    const runRule =
      `elle varie d'un sprint à l'autre (${variation} la part réglée) ` +
      `et ne dépasse jamais ${formatPercent(RUN_CAP)} de la vélocité tirée.`;
    const run =
      runStartPercent > 0 || runEndPercent > 0
        ? `à chaque sprint, une part de la vélocité part en correctifs et en support : ici ` +
          `${formatRunPercent(runStartPercent)} au départ, ${formatRunPercent(runEndPercent)} en fin de projet, ` +
          `selon l'avancement de la cible ; ${runRule}`
        : `à chaque sprint, une part de la vélocité peut partir en correctifs et en support, ` +
          `réglée au départ et en fin de projet, et qui suit l'avancement de la cible ; ${runRule} Ici, aucun run n'est réglé.`;
    const sizes = `${listWithOr(FEEDBACK_SIZES.map((size) => formatNumber(size)))} points`;
    const draw = `leur nombre est tiré au hasard (loi de Poisson), et chacune fait ${sizes}`;
    // Même part que le moteur : US non réalisées de la cible sur celles du backlog (E07-REQ-38).
    const openStoryCount = openStoryCountOf(this.service.backlog().userStories);
    const share =
      openStoryCount > 0 ? (summary.storyCount - summary.doneStoryCount) / openStoryCount : null;
    let feedback: string;
    if (feedbackPerReview > 0) {
      const inTarget =
        share === null
          ? ''
          : ` Chacune entre dans la cible avec ${formatChances(share)} de chances, la part des US du backlog qui y sont.`;
      const averages = result ? ` ${feedbackAveragesText(result.monteCarlo.feedback)}` : '';
      feedback =
        `ici ${formatFeedback(feedbackPerReview)} de feedback en moyenne après chaque sprint ` +
        `review ; ${draw}.${inTarget}${averages}`;
    } else {
      feedback =
        `après chaque sprint review, des US de feedback peuvent s'ajouter : ${draw}, et entre ` +
        `dans la cible selon la part des US du backlog qui y sont. Ici, aucun feedback n'est réglé.`;
    }
    return {
      run,
      feedback,
      // L'aide compte en sprints restants : le P85 de base perd les sprints passés (AD-20).
      contributions: contributions
        ? hazardContributionsText({
            ...contributions,
            baseP85: contributions.baseP85 - (result?.pastSprints ?? 0),
          })
        : null,
    };
  });

  /**
   * Encadré « Et si l'équipe change ? » (E04-REQ-27) : les règles de Monte Carlo, chiffrées par
   * les paramètres de `model` (INV-4, AD-6), et l'exemple d'un développeur de plus, calculé par
   * `teamOutlookOf` comme la prévision. Le même pour toute prévision.
   */
  protected readonly team = (() => {
    const percent = (share: number) => formatPercent(share);
    const early = spellOut(TEAM_EARLY_SPRINTS);
    const outlook = teamOutlookOf(TEAM_EXAMPLE)!;
    const values = [1, ...outlook.capacities];
    const highest = Math.max(...values);
    const rampLabels = outlook.capacities
      .slice(0, -1)
      .map((_, index) => `Sprint ${outlook.changeSprint + index}`);
    const labels = ['Avant', ...rampLabels, 'Ensuite'];
    const bars: CapacityBar[] = values.map((value, index) => ({
      label: labels[index],
      text: formatCapacity(value),
      height: Math.round((value / highest) * TEAM_BAR_HEIGHT),
      changed: index > 0,
    }));
    const developers = pluralize(TEAM_EXAMPLE.developersBefore, 'développeur');
    return {
      arrival:
        `le nouveau vaut ${listWithThen(TEAM_RAMP.map(percent))} d'un collègue sur ses ` +
        `${early} premiers sprints, et son accompagnement coûte ` +
        `${TEAM_MENTORING.map((value) => formatNumber(value)).join(' / ')} personne.`,
      departure: 'effet dès le sprint du changement.',
      bottleneck:
        'la capacité suit le rôle le plus limitant ; un rôle qui avait de la marge garde ' +
        `${percent(TEAM_SLACK - 1)} de réserve.`,
      uncertainty:
        `±${percent(TEAM_UNCERTAINTY_EARLY)} sur les ${early} sprints qui suivent, ` +
        `puis ±${percent(TEAM_UNCERTAINTY_LATE)}.`,
      title: `Exemple : +1 développeur dans une équipe de ${TEAM_EXAMPLE.developersBefore}`,
      alt:
        `Exemple : un développeur arrive dans une équipe de ${developers} dont les ` +
        `développeurs étaient le goulot ; capacité par rapport à l'historique ` +
        bars.map((bar) => `${bar.label.toLowerCase()} ${bar.text}`).join(', ') +
        '.',
      bars,
    };
  })();

  /**
   * Bas de l'aide : pourquoi les deux méthodes peuvent s'écarter (E02-REQ-15). Sans run, feedback
   * ni changement d'équipe, l'écart ne vient que de la forme de l'historique ; réglés, ils en sont
   * une cause que le texte cite (E03-REQ-26, E04-REQ-27).
   */
  protected readonly why = computed(() => {
    const gauss = this.gauss();
    const here = !gauss
      ? ''
      : gauss.passedDeadline
        ? ` Ici : ${gauss.passedDeadline}.`
        : ` Ici : ${gauss.monteCarloChances} en Monte Carlo, ${gauss.chances} par Gauss, en ${gauss.deadline}.`;
    const { runStartPercent, runEndPercent, feedbackPerReview } = this.service.forecast();
    const teamChanged = this.service.teamOutlook() !== null;
    const causes: string[] = [];
    if (runStartPercent > 0 || runEndPercent > 0) {
      causes.push('le run');
    }
    if (feedbackPerReview > 0) {
      causes.push('le feedback');
    }
    if (teamChanged) {
      causes.push("le changement d'équipe");
    }
    const plural = causes.length > 1;
    // Le changement d'équipe peut avancer Monte Carlo : il le décale, sans le retarder forcément.
    const effect = teamChanged
      ? plural
        ? 'ils décalent'
        : 'il décale'
      : plural
        ? 'ils retardent'
        : 'il retarde';
    const hazards =
      causes.length > 0
        ? ` Monte Carlo compte aussi ${listWithAnd(causes)}, que la loi de Gauss ignore : ` +
          `${effect} Monte Carlo, et l'écart en vient en partie.`
        : '';
    return (
      'Les deux méthodes partent du même historique. Monte Carlo rejoue les vraies vélocités, ' +
      'avec leurs creux et leurs pics ; la loi de Gauss les résume en une courbe en cloche, ' +
      "symétrique autour de la moyenne. Avec un historique court ou irrégulier, elles peuvent s'écarter." +
      hazards +
      here
    );
  });

  protected readonly lead = computed(() => {
    const figures = this.figures();
    const start =
      'Les deux méthodes partent des points que votre équipe a livrés à chaque sprint passé';
    return figures ? `${start} (${figures.history}).` : `${start}.`;
  });

  /** Pourquoi l'aide n'a pas de chiffres : une saisie manque, un sprint manque, ou tout est livré. */
  protected readonly missingText = computed(() => {
    const missing = missingInputsText(
      this.service.missingInputs(),
      this.service.forecast().userStories.length > 0,
    );
    if (missing !== null) {
      return missing;
    }
    return this.service.shortHistory() > 0
      ? "Remettez les sprints retirés de l'historique."
      : 'Choisissez une autre cible : celle-ci est livrée.';
  });

  /** Dépliée à la demande, la section se montre : elle est en bas de la fenêtre. */
  protected toggleTracking(): void {
    this.trackingOpen.update((open) => !open);
    if (this.trackingOpen()) {
      afterNextRender(
        { write: () => this.tracking().nativeElement.scrollIntoView({ block: 'nearest' }) },
        { injector: this.injector },
      );
    }
  }

  open(opener: HTMLElement): void {
    this.opener = opener;
    this.trackingOpen.set(this.tabs.tab() === 'tracking');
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
 * Résultat compté en sprints restants : P50, P85, distributions et échéance moins les sprints
 * passés. Sans sprint passé, le Résultat tel quel.
 */
function remainingResult(result: ForecastResult): ForecastResult {
  const past = result.pastSprints;
  if (past <= 0) {
    return result;
  }
  const { monteCarlo, gauss } = result;
  return {
    ...result,
    deadline: result.deadline - past,
    pastSprints: 0,
    monteCarlo: {
      ...monteCarlo,
      p50: monteCarlo.p50 - past,
      p85: monteCarlo.p85 - past,
      distribution: monteCarlo.distribution.map((bin) => ({ ...bin, sprints: bin.sprints - past })),
    },
    gauss: {
      ...gauss,
      p50: gauss.p50 - past,
      p85: gauss.p85 - past,
      cumulative: gauss.cumulative.slice(past),
    },
  };
}

/** « le run, le feedback et le changement d'équipe ». */
function listWithAnd(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`;
}

/** « 30 %, 60 % puis 90 % ». */
function listWithThen(items: readonly string[]): string {
  return items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} puis ${items.at(-1)}`;
}

/** « 3, 5, 8 ou 13 ». */
function listWithOr(items: readonly string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ou ${items.at(-1)}`;
}

/**
 * Sprints de la courbe en cloche : l'échéance, en sprints restants ; une fois l'échéance atteinte
 * ou passée, le P50 Gauss restant (au moins 1), pour ne jamais dessiner zéro sprint ni moins.
 */
function bellSprintsOf(result: ForecastResult): number {
  return result.deadline > 0 ? result.deadline : Math.max(1, result.gauss.p50);
}

/**
 * Courbe en cloche des points livrés en N sprints (N = échéance) : moyenne N·μ, écart-type σ·√N,
 * comme la loi de Gauss du moteur. La part à droite de la cible est F(N), les chances Gauss.
 * Échéance atteinte ou passée : N est le P50 restant, sans part colorée ni chances (E07-REQ-36).
 * `Math.exp` sert ici au dessin seulement, pas au calcul de la prévision. `null` si σ est nul :
 * le moteur le rend exactement nul quand toutes les vélocités sont égales, même décimales.
 */
function drawBell(result: ForecastResult): Bell | null {
  const { mean, standardDeviation, chancesWithinDeadline, p85 } = result.gauss;
  const passed = result.deadline <= 0;
  const sprints = bellSprintsOf(result);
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
    area: passed
      ? ''
      : `${path(target, 60)}L${x(to).toFixed(1)},${baseY}L${targetX.toFixed(1)},${baseY}Z`,
    targetX,
    baseY,
    targetLabel: `Cible : ${formatPoints(result.targetPoints)}`,
    targetLabelEnd: targetX > BELL_WIDTH * 0.6,
    meanX: x(center),
    meanLabel: `moyenne × ${sprints} = ${formatPoints(Math.round(center))}`,
    chancesX: Math.min(BELL_WIDTH - 24, targetX + (BELL_WIDTH - targetX) / 2),
    chances: passed ? null : formatChances(chancesWithinDeadline, p85 > result.deadline),
  };
}

/** Texte de remplacement de la courbe en cloche, chiffré (AD-3). */
function bellText(result: ForecastResult): string {
  const { mean, chancesWithinDeadline, p85 } = result.gauss;
  const count = bellSprintsOf(result);
  const start =
    `Courbe en cloche des points livrés en ${formatSprints(count)}, centrée sur ` +
    `${formatPoints(Math.round(count * mean))}`;
  if (result.deadline <= 0) {
    return `${start} ; cible : ${formatPoints(result.targetPoints)}.`;
  }
  return (
    `${start} ; la part au-delà de la cible ` +
    `(${formatPoints(result.targetPoints)}) vaut ${formatChances(chancesWithinDeadline, p85 > result.deadline)}.`
  );
}
