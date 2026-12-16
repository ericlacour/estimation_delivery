import { RawUserStory } from '../model';

/** Ligne brute d'une source de backlog, avant validation (AD-9). */
export interface RawBacklogLine {
  /** Numéro de la ligne dans la source, à partir de 1. */
  readonly line: number;
  readonly cells: readonly string[];
}

/**
 * Adaptateur du copier-coller : découpe le texte en lignes et en cases.
 * Les colonnes d'Excel (tabulations) ou le séparateur « ; » sont acceptés.
 * Les lignes entièrement vides sont ignorées sans message.
 */
export function splitPastedText(text: string): RawBacklogLine[] {
  const lines: RawBacklogLine[] = [];
  text.split(/\r\n|\r|\n/).forEach((content, index) => {
    if (content.trim() === '') {
      return;
    }
    const separator = content.includes('\t') ? '\t' : ';';
    lines.push({ line: index + 1, cells: content.split(separator).map((cell) => cell.trim()) });
  });
  return lines;
}

/**
 * Transforme le collage en US brutes, dans l'ordre du collage, non cochées.
 * Une première ligne dont les points ne sont pas un nombre est une ligne d'en-tête :
 * elle est ignorée sans message.
 */
export function pasteToRawUserStories(text: string): RawUserStory[] {
  const lines = splitPastedText(text);
  if (lines.length > 0 && isHeader(lines[0])) {
    lines.shift();
  }
  return lines.map(({ cells }) => ({
    title: cells[0] ?? '',
    points: cells[1] ?? '',
    priority: cells[2] ?? '',
    // Une US collée arrive non cochée (E07-REQ-18), sans points réels : elle vaut ses points.
    done: false,
    actualPoints: null,
    // Le store la rattache au dernier sprint fini, s'il y en a un (E09-REQ-06).
    feedback: false,
    addedAfterSprint: null,
  }));
}

/**
 * Ligne d'en-tête : des points non numériques et sans aucun chiffre (« Points »). Une première
 * US aux points mal saisis (« 8? ») reste une US, signalée en rouge par le validateur.
 */
function isHeader(line: RawBacklogLine): boolean {
  const points = line.cells[1] ?? '';
  return points !== '' && Number.isNaN(Number(points.replace(',', '.'))) && !/\d/.test(points);
}
