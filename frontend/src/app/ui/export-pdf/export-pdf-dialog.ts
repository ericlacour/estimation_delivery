import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { PdfExportService } from './pdf-export.service';

/** Longueur maximale du champ « Équipe et projet ». */
const TEAM_NAME_MAX_LENGTH = 80;

/**
 * Fenêtre « Exporter en PDF » (E05-REQ-16, 17) : champ « Équipe et projet » facultatif, repris
 * tant que l'onglet reste ouvert, puis « Enregistrer le PDF » ou « Annuler ». Entrée enregistre,
 * Échap et un clic sur le voile annulent ; le focus revient au bouton qui l'a ouverte.
 */
@Component({
  selector: 'app-export-pdf-dialog',
  templateUrl: './export-pdf-dialog.html',
})
export class ExportPdfDialog {
  private readonly pdfExport = inject(PdfExportService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
  private returnFocus: HTMLElement | null = null;

  protected readonly maxLength = TEAM_NAME_MAX_LENGTH;

  /** Ouvre la fenêtre, le champ prérempli du dernier nom saisi et focalisé. */
  open(returnFocus: HTMLElement): void {
    this.returnFocus = returnFocus;
    const input = this.nameInput().nativeElement;
    input.value = this.pdfExport.teamName();
    this.dialog().nativeElement.showModal();
    input.focus();
    input.select();
  }

  /** « Enregistrer le PDF » ou Entrée : la fenêtre se ferme, puis le PDF est enregistré. */
  protected save(): void {
    const teamName = this.nameInput().nativeElement.value;
    this.dialog().nativeElement.close();
    void this.pdfExport.exportPdf(teamName);
  }

  protected cancel(): void {
    this.dialog().nativeElement.close();
  }

  protected onEnter(event: Event): void {
    event.preventDefault();
    this.save();
  }

  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.cancel();
    }
  }

  /** Le focus revient au bouton « Exporter ». */
  protected onClosed(): void {
    this.returnFocus?.focus();
    this.returnFocus = null;
  }
}
