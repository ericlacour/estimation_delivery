/**
 * Lecture du texte d'un PDF dessiné par jsPDF (story 5.3) : jsPDF écrit sans compression, en
 * Latin-1, une chaîne `(...) Tj` par morceau de texte. Suffisant pour vérifier le PDF exporté,
 * dans Playwright comme dans Vitest, sans bibliothèque de lecture de PDF.
 */

/** Flux de contenu de chaque page, dans l'ordre des pages (`/Type /Page` … `/Contents n 0 R`). */
function pageStreams(pdf: string): string[] {
  return pageObjects(pdf).map((page) => page.stream);
}

/** Chaque page : son flux de contenu et sa hauteur en points (`/MediaBox`). */
function pageObjects(pdf: string): { stream: string; height: number }[] {
  const result: { stream: string; height: number }[] = [];
  const pages = /<<\/Type \/Page\b([\s\S]*?)>>\s*endobj/g;
  for (let page = pages.exec(pdf); page !== null; page = pages.exec(pdf)) {
    const contents = /\/Contents (\d+) 0 R/.exec(page[1]);
    if (!contents) {
      continue;
    }
    const object = new RegExp(
      `(?:^|\\n)${contents[1]} 0 obj[\\s\\S]*?stream\\r?\\n([\\s\\S]*?)\\r?\\nendstream`,
    );
    const mediaBox = /\/MediaBox \[\s*[\d.-]+\s+[\d.-]+\s+[\d.-]+\s+([\d.-]+)\s*\]/.exec(page[1]);
    result.push({
      stream: object.exec(pdf)?.[1] ?? '',
      height: mediaBox ? Number.parseFloat(mediaBox[1]) : 0,
    });
  }
  return result;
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

/** Un morceau de texte et sa position, pour mesurer la mise en page. */
export interface PdfTextRun {
  /** Page, à partir de 1. */
  readonly page: number;
  readonly text: string;
  /** Bord gauche, en mm depuis le bord gauche de la page. */
  readonly x: number;
  /** Ligne de base, en mm depuis le haut de la page. */
  readonly y: number;
  /** Taille de la police, en points. */
  readonly size: number;
  /** Nom de la police dans le PDF : `F1` (Helvetica), `F2` (Helvetica gras)… */
  readonly font: string;
}

/** Points PDF par millimètre. */
const POINTS_PER_MM = 72 / 25.4;

/**
 * Morceaux de texte de chaque page, avec leur position (`Td`) et leur police (`Tf`). jsPDF écrit
 * chaque texte dans un bloc `BT … ET` : un premier `Td` absolu, puis, pour les lignes suivantes,
 * des `Td` relatifs (texte aligné à droite) ou `T*` (un interligne `TL` plus bas).
 */
export function pdfTextRuns(buffer: Uint8Array): PdfTextRun[] {
  const runs: PdfTextRun[] = [];
  pageObjects(latin1(buffer)).forEach(({ stream, height }, index) => {
    const tokens =
      /\b(BT|ET|T\*)(?![\w*])|\/(\w+) (-?[\d.]+) Tf|(-?[\d.]+) TL|(-?[\d.]+) (-?[\d.]+) Td|\(((?:\\.|[^\\)])*)\)\s*Tj/g;
    let font = '';
    let size = 0;
    let leading = 0;
    let x = 0;
    let y = 0;
    for (let token = tokens.exec(stream); token !== null; token = tokens.exec(stream)) {
      if (token[1] === 'BT') {
        x = 0;
        y = 0;
      } else if (token[1] === 'T*') {
        // Ligne suivante : un interligne (`TL`) plus bas.
        y -= leading;
      } else if (token[2] !== undefined) {
        font = token[2];
        size = Number.parseFloat(token[3]);
      } else if (token[4] !== undefined) {
        leading = Number.parseFloat(token[4]);
      } else if (token[5] !== undefined) {
        x += Number.parseFloat(token[5]);
        y += Number.parseFloat(token[6]);
      } else if (token[7] !== undefined) {
        runs.push({
          page: index + 1,
          text: decodeString(token[7]),
          x: x / POINTS_PER_MM,
          y: (height - y) / POINTS_PER_MM,
          size,
          font,
        });
      }
    }
  });
  return runs;
}

/** Vrai si la page (à partir de 1) dessine une image (`/I0 Do`) et que le PDF en contient une. */
export function pdfHasImage(buffer: Uint8Array, page: number): boolean {
  const pdf = latin1(buffer);
  const stream = pageStreams(pdf)[page - 1] ?? '';
  return /\/Subtype \/Image\b/.test(pdf) && /\/I\d+ Do\b/.test(stream);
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
