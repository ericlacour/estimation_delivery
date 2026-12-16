import {
  DOCUMENT,
  Injectable,
  InjectionToken,
  Signal,
  computed,
  inject,
  signal,
} from '@angular/core';
import { renderHistogramPng } from '../../charts/histogram-chart/histogram-chart';
import {
  PDF_CHART_SIZE,
  PdfLibraryLoader,
  buildForecastPdf,
  loadPdfLibraries,
  pdfFileName,
  saveBlob,
} from '../../export';
import { ForecastService } from '../../forecast/forecast.service';
import { shortHistoryText } from '../format';
import { buildForecastReport } from './forecast-report';

/** Chargement de jsPDF et de jspdf-autotable (AD-12) ; remplacé dans les tests. */
export const PDF_LIBRARY_LOADER = new InjectionToken<PdfLibraryLoader>('PDF_LIBRARY_LOADER', {
  providedIn: 'root',
  factory: () => loadPdfLibraries,
});

/** Échec d'un export PDF ; un `id` neuf à chaque échec, pour réannoncer la même raison. */
export interface PdfExportError {
  readonly id: number;
  readonly reason: string;
}

/**
 * Export PDF pour la direction de programme (story 5.3) : rapport formaté par `ui`, image du
 * graphique par `charts`, pages dessinées par `export`, fichier enregistré comme le JSON. Lit la
 * Prévision par `ForecastService` et ne la modifie jamais (AD-11).
 */
@Injectable({ providedIn: 'root' })
export class PdfExportService {
  private readonly service = inject(ForecastService);
  private readonly document = inject(DOCUMENT);
  private readonly loadLibraries = inject(PDF_LIBRARY_LOADER);

  /**
   * Dernier « Équipe et projet » saisi, en mémoire tant que l'onglet reste ouvert : ni dans la
   * Prévision, ni dans le JSON, ni dans le stockage du navigateur (E05-REQ-17).
   */
  readonly teamName = signal('');

  readonly #error = signal<PdfExportError | null>(null);
  #errorCount = 0;
  /** Un export est en cours : un second appel ne fait rien (REQ-09). */
  #exporting = false;

  /** Dernier échec et sa raison, sous le bandeau ; effacé au prochain export (E05-REQ-26). */
  readonly error: Signal<PdfExportError | null> = this.#error.asReadonly();

  /**
   * Le PDF n'est proposé qu'une fois la prévision calculée (E05-REQ-18), ou la cible de l'annonce
   * livrée (E07-REQ-19).
   */
  readonly canExport: Signal<boolean> = computed(
    () =>
      this.service.result() !== null ||
      (this.service.announcementComparison()?.delivered === true &&
        this.service.comparison() !== null),
  );

  /**
   * Pourquoi « PDF » est grisé : l'historique plus court que celui de l'annonce, avec le nombre de
   * sprints manquants (E07-REQ-25), sinon la prévision incomplète (E05-REQ-18) ; `null` quand le
   * PDF est proposé.
   */
  readonly blockedReason: Signal<string | null> = computed(() => {
    if (this.canExport()) {
      return null;
    }
    const missing = this.service.shortHistory();
    return missing > 0
      ? shortHistoryText(missing)
      : "Complétez la prévision pour l'exporter en PDF.";
  });

  /**
   * Construit et enregistre `prevision-AAAA-MM-JJ.pdf`. Toute erreur (chargement de jsPDF,
   * dessin, enregistrement) est rendue au PO avec sa raison, jamais avalée (INV-11). Tant qu'un
   * export est en cours, un second appel revient sans rien faire : un seul fichier est
   * enregistré, et une erreur tardive n'écrase pas un succès (REQ-09).
   */
  async exportPdf(teamName: string): Promise<void> {
    if (this.#exporting) {
      return;
    }
    this.#exporting = true;
    this.#error.set(null);
    this.teamName.set(teamName.trim());
    try {
      const result = this.service.result();
      const comparison = this.service.comparison();
      if (!this.canExport() || comparison === null) {
        throw new Error('la prévision est incomplète');
      }
      const announcement = this.service.announcementComparison();
      const date = new Date();
      const report = buildForecastReport({
        teamName,
        date,
        forecast: this.service.forecast(),
        result,
        summary: this.service.targetSummary(),
        comparison,
        backlog: this.service.backlog(),
        velocity: this.service.velocity(),
        velocityStats: this.service.velocityStats(),
        ignored: this.service.ignoredInputs(),
        contributions: this.service.hazardContributions(),
        teamOutlook: this.service.teamOutlook(),
        refined: announcement && {
          comparison: announcement,
          refinement: this.service.refinement(),
          changedHazards: this.service.changedHazards(),
          observedRun: this.service.observedRun(),
          observedFeedback: this.service.observedFeedback(),
          teamChangePassed: this.service.teamChangePassedSince() !== null,
        },
      });
      // Cible livrée : rien à prévoir, donc pas de graphique.
      const chart =
        result &&
        renderHistogramPng(this.document, result, PDF_CHART_SIZE.width, PDF_CHART_SIZE.height);
      const blob = await buildForecastPdf(report, chart, this.loadLibraries);
      saveBlob(this.document, pdfFileName(date), blob);
    } catch (error) {
      this.#error.set({
        id: ++this.#errorCount,
        reason: `Le PDF n'a pas pu être enregistré : ${reasonOf(error)}.`,
      });
    } finally {
      this.#exporting = false;
    }
  }
}

/** Raison lisible d'une erreur, sans point final (la phrase en ajoute un). */
function reasonOf(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return text.trim().replace(/\.+$/, '') || 'erreur inconnue';
}
