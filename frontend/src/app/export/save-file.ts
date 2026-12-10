/**
 * Enregistre un texte sur le poste de l'utilisateur, sans appel réseau (INV-12) : un `Blob`, une
 * URL `blob:` et un lien `download` cliqué ; l'URL est libérée juste après.
 */
export function saveTextFile(
  document: Document,
  name: string,
  text: string,
  type = 'application/json',
): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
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
