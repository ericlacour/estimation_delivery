import {
  Component,
  DOCUMENT,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { exportFileName, saveTextFile, serializeForecast } from '../../export';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { localIsoDate } from '../../model';
import { ExportPdfDialog } from '../export-pdf/export-pdf-dialog';
import { PdfExportService } from '../export-pdf/pdf-export.service';
import { HelpDialog } from '../help-dialog/help-dialog';
import { ImportJson } from '../import-json/import-json';
import { changedHazardsLabel } from '../format';
import { PARAMETERS_LABEL } from '../labels';

/**
 * Bandeau : logo OVIA, titre, pastille des paramètres, « Comment ça marche ? »,
 * « Effacer… » avec sa confirmation (E01-REQ-26, 28, 29), « Importer un JSON » et
 * « Exporter » : JSON ou PDF pour la direction de programme (E05-REQ-01, 04, 15, 18).
 */
@Component({
  selector: 'app-header',
  imports: [ExportPdfDialog, HelpDialog, ImportJson],
  templateUrl: './app-header.html',
  host: { class: 'app-header', '(document:pointerdown)': 'onDocumentPointerDown($event)' },
})
export class AppHeader {
  private readonly store = inject(ForecastStore);
  private readonly confirmDialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('confirmDialog');
  private readonly newButton = viewChild.required<ElementRef<HTMLButtonElement>>('newButton');
  private readonly exportButton = viewChild.required<ElementRef<HTMLButtonElement>>('exportButton');
  private readonly exportMenu = viewChild.required<ElementRef<HTMLElement>>('exportMenu');

  private readonly service = inject(ForecastService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly exportJsonItem = viewChild<ElementRef<HTMLButtonElement>>('exportJsonItem');
  private readonly pdfDialog = viewChild.required(ExportPdfDialog);
  private readonly pdfExport = inject(PdfExportService);

  /** « PDF » grisé tant que la prévision n'est pas calculée ; « JSON » reste actif (E05-REQ-18). */
  protected readonly canExportPdf = this.pdfExport.canExport;
  /** Raison sous « PDF » grisé (E05-REQ-18, E07-REQ-25). */
  protected readonly pdfBlockedReason = this.pdfExport.blockedReason;

  /** Run ou feedback réglé autrement que dans l'annonce (INV-5) : la pastille le nomme. */
  protected readonly changedParameters = computed(() =>
    changedHazardsLabel(this.service.changedHazards()),
  );
  protected readonly parametersLabel = computed(() => this.changedParameters() ?? PARAMETERS_LABEL);

  /** Menu « Exporter » ouvert : JSON, puis PDF. */
  protected readonly exportMenuOpen = signal(false);

  protected toggleExportMenu(): void {
    if (this.exportMenuOpen()) {
      this.closeExportMenu();
      return;
    }
    this.exportMenuOpen.set(true);
    afterNextRender(() => this.exportJsonItem()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  protected closeExportMenu(): void {
    this.exportMenuOpen.set(false);
  }

  /**
   * Le menu se ferme quand le focus passe hors du bouton et du menu (Tab, autre champ). Un clic
   * dans le vide ne donne le focus à rien : `onDocumentPointerDown` s'en charge.
   */
  protected onExportFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.exportMenu().nativeElement.contains(next)) {
      this.closeExportMenu();
    }
  }

  /** Un clic hors du bouton et du menu ferme le menu. */
  protected onDocumentPointerDown(event: PointerEvent): void {
    if (this.exportMenuOpen() && !this.exportMenu().nativeElement.contains(event.target as Node)) {
      this.closeExportMenu();
    }
  }

  /**
   * « JSON » : la Prévision en cours, datée du jour, enregistrée sur le poste sans appel réseau
   * (E05-REQ-01 à 03). Les saisies ne changent pas ; la date d'export est notée, pour l'annonce.
   */
  protected exportJson(): void {
    const now = new Date();
    const text = serializeForecast(this.service.forecast(), now);
    saveTextFile(this.document, exportFileName(now), text);
    this.store.markExported(localIsoDate(now));
    this.closeExportMenu();
    this.exportButton().nativeElement.focus();
  }

  /**
   * « PDF » : ouvre la fenêtre « Exporter en PDF » ; le focus reviendra au bouton « Exporter ».
   * Grisé, l'item reste focalisable mais sans effet (E05-REQ-18).
   */
  protected openPdfDialog(): void {
    if (!this.canExportPdf()) {
      return;
    }
    this.closeExportMenu();
    this.pdfDialog().open(this.exportButton().nativeElement);
  }

  protected askNewForecast(): void {
    this.confirmDialog().nativeElement.showModal();
  }

  /** « Effacer » : la prévision et le brouillon local sont effacés. */
  protected erase(): void {
    this.store.reset();
    this.confirmDialog().nativeElement.close();
  }

  protected cancel(): void {
    this.confirmDialog().nativeElement.close();
  }

  protected onConfirmClick(event: MouseEvent): void {
    if (event.target === this.confirmDialog().nativeElement) {
      this.cancel();
    }
  }

  /** Le focus revient au bouton « Effacer… ». */
  protected onConfirmClosed(): void {
    this.newButton().nativeElement.focus();
  }
}
