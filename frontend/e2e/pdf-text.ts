/**
 * Lecture du texte d'un PDF dessiné par jsPDF (story 5.3) : jsPDF écrit sans compression, en
 * Latin-1, une chaîne `(...) Tj` par morceau de texte. Suffisant pour vérifier le PDF exporté,
 * dans Playwright comme dans Vitest, sans bibliothèque de lecture de PDF.
 */

/** Flux de contenu de chaque page, dans l'ordre des pages (`/Type /Page` … `/Contents n 0 R`). */
function pageStreams(pdf: string): string[] {
  const streams: string[] = [];
  const pages = /<<\/Type \/Page\b([\s\S]*?)>>\s*endobj/g;
  for (let page = pages.exec(pdf); page !== null; page = pages.exec(pdf)) {
    const contents = /\/Contents (\d+) 0 R/.exec(page[1]);
    if (!contents) {
      continue;
    }
    const object = new RegExp(
      `(?:^|\\n)${contents[1]} 0 obj[\\s\\S]*?stream\\r?\\n([\\s\\S]*?)\\r?\\nendstream`,
    );
    streams.push(object.exec(pdf)?.[1] ?? '');
  }
  return streams;
}

/** Chaîne PDF littérale décodée : `\(`, `\)`, `\\`, `\n` et octal `\ddd`. */
function decodeString(literal: string): string {
  return literal.replace(/\\(\d{1,3}|.)/g, (_, escaped: string) => {
    if (/^\d+$/.test(escaped)) {
      return String.fromCharCode(Number.parseInt(escaped, 8));
    }
    const named: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' };
    return named[escaped] ?? escaped;
  });
}

/** Textes d'un flux, dans l'ordre du dessin, joints par des espaces. */
function streamText(stream: string): string {
  const parts: string[] = [];
  const pattern = /\(((?:\\.|[^\\)])*)\)\s*Tj/g;
  for (let match = pattern.exec(stream); match !== null; match = pattern.exec(stream)) {
    parts.push(decodeString(match[1]));
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/** Texte du PDF, page par page. */
export function pdfPages(buffer: Uint8Array): string[] {
  const pdf = latin1(buffer);
  return pageStreams(pdf).map(streamText);
}

/** Texte de tout le PDF, pages jointes par des espaces. */
export function pdfText(buffer: Uint8Array): string {
  return pdfPages(buffer).join(' ');
}

/** Nombre de pages : objets `/Type /Page` (sans `/Pages`). */
export function pdfPageCount(buffer: Uint8Array): number {
  return (latin1(buffer).match(/\/Type \/Page\b/g) ?? []).length;
}

function latin1(buffer: Uint8Array): string {
  let text = '';
  for (let i = 0; i < buffer.length; i += 0x8000) {
    text += String.fromCharCode(...buffer.subarray(i, i + 0x8000));
  }
  return text;
}
