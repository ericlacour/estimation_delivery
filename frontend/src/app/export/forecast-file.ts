import { Forecast, ParsedForecast, parseForecast } from '../model';

/** Date locale `AAAA-MM-JJ` : celle que le PO lit sur son calendrier, pas la date UTC. */
export function localIsoDate(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Nom du fichier exporté : `prevision-AAAA-MM-JJ.json`, daté du jour de l'export (E05-REQ-01). */
export function exportFileName(date: Date): string {
  return `prevision-${localIsoDate(date)}.json`;
}

/**
 * Contenu du fichier exporté : la Prévision au format courant, avec la date de l'export (INV-6).
 * Les clés gardent l'ordre du schéma ; le Résultat n'y est pas : il est recalculé (AD-5).
 */
export function serializeForecast(forecast: Forecast, date: Date): string {
  const exported: Forecast = { ...forecast, exportedAt: localIsoDate(date) };
  return `${JSON.stringify(exported, null, 2)}\n`;
}

/**
 * Relit un fichier exporté : texte JSON, version lue d'abord, validé et converti par `model`
 * (INV-9, INV-10). Un fichier fautif est refusé en entier, avec sa raison.
 */
export function readForecastFile(text: string): ParsedForecast {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: "ce n'est pas du JSON" };
  }
  return parseForecast(value);
}
