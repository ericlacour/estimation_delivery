import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  Forecast,
  SCHEMA_VERSION,
  TRIAL_COUNT,
  createEmptyForecast,
  createExampleForecast,
  parseForecastText,
} from '../model';
import { exportFileName, localIsoDate, readForecastFile, serializeForecast } from './forecast-file';
import { saveTextFile } from './save-file';

// Les tests partent du dossier `frontend/`.
const CONTRACT_DIR = resolve(process.cwd(), '..', 'contract');
const schema = JSON.parse(readFileSync(join(CONTRACT_DIR, 'forecast.schema.json'), 'utf8'));
const validate = new Ajv2020({ allErrors: true }).compile(schema);

/** 10 décembre 2026, 23 h 30, heure locale : la date du fichier est celle du calendrier du PO. */
const EXPORT_DATE = new Date(2026, 11, 10, 23, 30);

describe('fichier JSON de la Prévision', () => {
  it('nomme le fichier avec la date locale du jour (E05-REQ-01)', () => {
    expect(exportFileName(EXPORT_DATE)).toBe('prevision-2026-12-10.json');
    expect(exportFileName(new Date(2027, 0, 5, 0, 5))).toBe('prevision-2027-01-05.json');
    expect(localIsoDate(new Date(2026, 8, 3))).toBe('2026-09-03');
  });

  it('écrit la Prévision au format courant, valide pour le schéma (E05-REQ-01, 02, INV-6)', () => {
    const text = serializeForecast(createExampleForecast(), EXPORT_DATE);
    const file = JSON.parse(text);
    expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
    expect(file.schemaVersion).toBe(SCHEMA_VERSION);
    expect(file.exportedAt).toBe('2026-12-10');
    expect(file.trials).toBe(TRIAL_COUNT);
    expect(file.seed).toBe(createExampleForecast().seed);
    expect(Object.keys(file)).toEqual(schema.required);
    expect(text.endsWith('\n')).toBe(true);
  });

  it('relit un fichier exporté à l’identique, date de l’export comprise (E05-REQ-06, INV-8)', () => {
    for (const forecast of [createExampleForecast(), createEmptyForecast()]) {
      const parsed = readForecastFile(serializeForecast(forecast, EXPORT_DATE));
      expect(parsed).toEqual({
        ok: true,
        forecast: { ...forecast, exportedAt: '2026-12-10' },
      });
    }
  });

  it('garde une cible « 1 à N » et des saisies invalides telles quelles (INV-11)', () => {
    const forecast: Forecast = {
      ...createEmptyForecast(),
      technique: 'note',
      userStories: [
        {
          title: 'A',
          points: '3?',
          priority: '5',
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
        {
          title: '',
          points: '',
          priority: '',
          done: false,
          actualPoints: null,
          feedback: false,
          addedAfterSprint: null,
        },
      ],
      target: { kind: 'notesUpTo', noteMax: 37 },
      velocityHistory: '20 ; abc ; 25',
      deadline: 20,
      seed: 0xffffffff,
    };
    const parsed = readForecastFile(serializeForecast(forecast, EXPORT_DATE));
    expect(parsed).toEqual({ ok: true, forecast: { ...forecast, exportedAt: '2026-12-10' } });
  });

  it('refuse un fichier qui n’est pas du JSON (E05-REQ-08)', () => {
    expect(readForecastFile('Titre;Points\nLogin;3')).toEqual({
      ok: false,
      reason: "ce n'est pas du JSON",
    });
    expect(readForecastFile('')).toEqual({ ok: false, reason: "ce n'est pas du JSON" });
  });

  it('refuse un JSON hors schéma avec sa raison (E05-REQ-08, INV-9)', () => {
    expect(readForecastFile('[]')).toEqual({ ok: false, reason: "ce n'est pas un objet JSON" });
    expect(readForecastFile('{"schemaVersion":10,"x":1}')).toEqual({
      ok: false,
      reason: "il vient d'une version plus récente de l'outil (version 10)",
      newerVersion: 10,
    });
  });

  it('lit le fichier comme le brouillon : même verdict et même Prévision (E05-REQ-11)', () => {
    const texts = [
      serializeForecast(createExampleForecast(), EXPORT_DATE),
      readFileSync(join(CONTRACT_DIR, 'examples', 'valide-moscow.json'), 'utf8'),
      '{"schemaVersion":10}',
      '{"schemaVersion":1}',
      '{abc',
    ];
    for (const text of texts) {
      expect(readForecastFile(text)).toEqual(parseForecastText(text));
    }
  });
});

describe('saveTextFile', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('enregistre par un lien `blob:` cliqué, sans appel réseau (E05-REQ-03, INV-12)', async () => {
    vi.useFakeTimers();
    const created: Blob[] = [];
    const urlApi = URL as unknown as {
      createObjectURL: (blob: Blob) => string;
      revokeObjectURL: (url: string) => void;
    };
    const originalCreate = urlApi.createObjectURL;
    const originalRevoke = urlApi.revokeObjectURL;
    const revoked: string[] = [];
    urlApi.createObjectURL = (blob: Blob) => {
      created.push(blob);
      return 'blob:http://localhost/fichier';
    };
    urlApi.revokeObjectURL = (url: string) => revoked.push(url);
    const clicks: { download: string; href: string }[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicks.push({ download: this.download, href: this.href });
    });
    try {
      saveTextFile(document, 'prevision-2026-12-10.json', '{"a":1}\n');
      expect(click).toHaveBeenCalledTimes(1);
      expect(clicks).toEqual([
        { download: 'prevision-2026-12-10.json', href: 'blob:http://localhost/fichier' },
      ]);
      expect(document.querySelector('a[download]')).toBeNull();
      expect(created[0].type).toBe('application/json');
      expect(await created[0].text()).toBe('{"a":1}\n');
      vi.runAllTimers();
      expect(revoked).toEqual(['blob:http://localhost/fichier']);
    } finally {
      urlApi.createObjectURL = originalCreate;
      urlApi.revokeObjectURL = originalRevoke;
    }
  });
});
