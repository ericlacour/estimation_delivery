/**
 * Enregistre un fichier sur le poste de l'utilisateur, sans appel réseau (INV-12) : une URL `blob:`
 * et un lien `download` cliqué ; l'URL est libérée juste après.
 */
export function saveBlob(document: Document, name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Libérée au tour suivant : Firefox lit l'URL après le clic.
    setTimeout(() => URL.revokeObjectURL(url));
  }
}

/** Enregistre un texte (le JSON de la Prévision) par `saveBlob`. */
export function saveTextFile(
  document: Document,
  name: string,
  text: string,
  type = 'application/json',
): void {
  saveBlob(document, name, new Blob([text], { type }));
}
