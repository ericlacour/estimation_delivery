import { TestBed } from '@angular/core/testing';
import { PdfLibraries, loadPdfLibraries } from '../../export';
import { DRAFT_KEY } from '../../forecast/draft-storage';
import { ForecastStore } from '../../forecast/forecast-store';
import { ForecastService } from '../../forecast/forecast.service';
import { PDF_LIBRARY_LOADER, PdfExportService } from './pdf-export.service';

/** Image PNG de 1 × 1 pixel, rendue par le canevas simulé. */
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** Contexte 2D factice : jsdom ne dessine pas ; Chart.js n'en a besoin que pour s'exécuter. */
function fakeContext(canvas: HTMLCanvasElement): object {
  const store: Record<string | symbol, unknown> = { canvas };
  return new Proxy(store, {
    get(target, property) {
      if (property in target) {
        return target[property];
      }
      if (property === 'measureText') {
        return () => ({ width: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 });
      }
      if (property === 'getLineDash') {
        return () => [];
      }
      return () => undefined;
    },
    set(target, property, value) {
      target[property] = value;
      return true;
    },
  });
}

/** Date locale du jour, AAAA-MM-JJ. */
function today(): string {
  const now = new Date();
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

describe('PdfExportService', () => {
  const urlApi = URL as unknown as {
    createObjectURL: (blob: Blob) => string;
    revokeObjectURL: (url: string) => void;
  };
  const originalCreate = urlApi.createObjectURL;
  const originalRevoke = urlApi.revokeObjectURL;
  let saved: { name: string; blob: Blob }[];
  let lastBlob: Blob | null;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    saved = [];
    lastBlob = null;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
    ) {
      return fakeContext(this) as unknown as RenderingContext;
    } as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(PNG);
    urlApi.createObjectURL = (blob: Blob) => {
      lastBlob = blob;
      return 'blob:http://localhost/pdf';
    };
    urlApi.revokeObjectURL = () => undefined;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push({ name: this.download, blob: lastBlob! });
    });
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    urlApi.createObjectURL = originalCreate;
    urlApi.revokeObjectURL = originalRevoke;
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('n’est proposé qu’une fois la prévision calculée (E05-REQ-18)', () => {
    const pdfExport = TestBed.inject(PdfExportService);
    expect(pdfExport.canExport()).toBe(false);
    TestBed.inject(ForecastStore).loadExample();
    expect(pdfExport.canExport()).toBe(true);
  });

  it('grise « PDF » avec la raison d’un historique plus court que celui de l’annonce (E07-REQ-25)', () => {
    const pdfExport = TestBed.inject(PdfExportService);
    const store = TestBed.inject(ForecastStore);
    expect(pdfExport.blockedReason()).toBe("Complétez la prévision pour l'exporter en PDF.");
    store.loadExample();
    expect(pdfExport.blockedReason()).toBeNull();
    const history = store.forecast().velocityHistory;
    store.addFinishedSprint('21');
    store.setVelocityHistory(history.replace(/[;\s]*\d+\s*$/, ''));
    expect(pdfExport.canExport()).toBe(false);
    expect(pdfExport.blockedReason()).toBe(
      "L'historique a 1 sprint de moins que celui de l'annonce : remettez-les pour compter les sprints passés.",
    );
  });

  it('enregistre le PDF du jour et garde le nom en mémoire seulement (E05-REQ-16, 17)', async () => {
    TestBed.inject(ForecastStore).loadExample();
    // Le brouillon est écrit par un effet : le vider avant de lire le stockage.
    TestBed.tick();
    const forecast = TestBed.inject(ForecastService).forecast();
    const pdfExport = TestBed.inject(PdfExportService);

    await pdfExport.exportPdf('  Équipe Atlas ');

    expect(pdfExport.error()).toBeNull();
    expect(saved.map((file) => file.name)).toEqual([`prevision-${today()}.pdf`]);
    expect(saved[0].blob.type).toBe('application/pdf');
    const text = new TextDecoder('latin1').decode(await saved[0].blob.arrayBuffer());
    expect(text.startsWith('%PDF-')).toBe(true);
    expect(text).toContain('(Équipe Atlas) Tj');
    expect(pdfExport.teamName()).toBe('Équipe Atlas');
    // Ni la Prévision ni le stockage du navigateur ne gardent le nom.
    expect(TestBed.inject(ForecastService).forecast()).toBe(forecast);
    expect(Object.keys(localStorage)).toEqual([DRAFT_KEY]);
    expect(localStorage.getItem(DRAFT_KEY)).not.toContain('Atlas');
    expect(sessionStorage.length).toBe(0);
  });

  it('rend la raison d’un échec sans changer la Prévision, effacée au prochain export (E05-REQ-26)', async () => {
    TestBed.inject(ForecastStore).loadExample();
    // Le brouillon est écrit par un effet : le vider avant de lire le stockage.
    TestBed.tick();
    const forecast = TestBed.inject(ForecastService).forecast();
    const draft = localStorage.getItem(DRAFT_KEY);
    const pdfExport = TestBed.inject(PdfExportService);
    urlApi.createObjectURL = () => {
      throw new Error('espace disque insuffisant.');
    };

    await pdfExport.exportPdf('Équipe Atlas');

    expect(pdfExport.error()?.reason).toBe(
      "Le PDF n'a pas pu être enregistré : espace disque insuffisant.",
    );
    expect(saved).toEqual([]);
    expect(TestBed.inject(ForecastService).forecast()).toBe(forecast);
    expect(localStorage.getItem(DRAFT_KEY)).toBe(draft);

    urlApi.createObjectURL = (blob: Blob) => {
      lastBlob = blob;
      return 'blob:http://localhost/pdf';
    };
    await pdfExport.exportPdf('Équipe Atlas');
    expect(pdfExport.error()).toBeNull();
    expect(saved).toHaveLength(1);
  });

  it('signale aussi un graphique qui ne se dessine pas (E05-REQ-26)', async () => {
    TestBed.inject(ForecastStore).loadExample();
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,');
    const pdfExport = TestBed.inject(PdfExportService);
    await pdfExport.exportPdf('');
    expect(pdfExport.error()?.reason).toBe(
      "Le PDF n'a pas pu être enregistré : le graphique n'a pas pu être dessiné.",
    );
    expect(saved).toEqual([]);
  });

  it('donne un nouvel id à chaque échec, même raison comprise, pour réannoncer l’alerte (E05-REQ-26)', async () => {
    TestBed.inject(ForecastStore).loadExample();
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,');
    const pdfExport = TestBed.inject(PdfExportService);
    await pdfExport.exportPdf('');
    const first = pdfExport.error();
    await pdfExport.exportPdf('');
    const second = pdfExport.error();
    expect(first).not.toBeNull();
    expect(second?.reason).toBe(first?.reason);
    expect(second?.id).not.toBe(first?.id);
  });

  it('dit de recharger la page quand le code de l’export ne se charge plus (REQ-08, INV-11)', async () => {
    TestBed.overrideProvider(PDF_LIBRARY_LOADER, {
      useValue: () =>
        loadPdfLibraries(() =>
          Promise.reject(
            new TypeError(
              'Failed to fetch dynamically imported module: https://exemple.test/chunk-ABC123.js',
            ),
          ),
        ),
    });
    TestBed.inject(ForecastStore).loadExample();
    const pdfExport = TestBed.inject(PdfExportService);
    await pdfExport.exportPdf('Équipe Atlas');
    expect(pdfExport.error()?.reason).toBe(
      "Le PDF n'a pas pu être enregistré : l'outil a été mis à jour : rechargez la page.",
    );
    expect(saved).toEqual([]);
  });

  it('ignore un second export pendant le chargement : un seul fichier (REQ-09)', async () => {
    let release: () => void = () => undefined;
    const loaded = new Promise<void>((resolve) => (release = resolve));
    let loads = 0;
    TestBed.overrideProvider(PDF_LIBRARY_LOADER, {
      useValue: async (): Promise<PdfLibraries> => {
        loads++;
        await loaded;
        return loadPdfLibraries();
      },
    });
    TestBed.inject(ForecastStore).loadExample();
    const pdfExport = TestBed.inject(PdfExportService);

    const first = pdfExport.exportPdf('Équipe Atlas');
    const second = pdfExport.exportPdf('Autre équipe');
    await second;
    expect(saved).toEqual([]);
    release();
    await first;

    expect(loads).toBe(1);
    expect(saved).toHaveLength(1);
    expect(pdfExport.error()).toBeNull();
    expect(pdfExport.teamName()).toBe('Équipe Atlas');

    // L'export fini, un nouvel export est de nouveau accepté.
    await pdfExport.exportPdf('Équipe Atlas');
    expect(saved).toHaveLength(2);
  });
});
