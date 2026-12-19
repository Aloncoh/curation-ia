// Partager l'adresse d'une page du site : la feuille de partage de l'appareil sur un écran tactile (Messages, WhatsApp,
// e-mail…), sinon le lien copié. `manuel` : ni l'un ni l'autre n'est permis, l'adresse est montrée pour être copiée.
export interface Partage { etat: 'partage' | 'copie' | 'manuel'; adresse: string }

export async function partagerLien(chemin: string): Promise<Partage> {
  const adresse = new URL(chemin, window.location.href).href;
  if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: document.title, url: adresse });
      return { etat: 'partage', adresse };
    } catch (e) {
      // Feuille refermée sans choisir : c'est un choix, pas une erreur.
      if (e instanceof DOMException && e.name === 'AbortError') return { etat: 'partage', adresse };
    }
  }
  try {
    await navigator.clipboard.writeText(adresse);
    return { etat: 'copie', adresse };
  } catch {
    return { etat: 'manuel', adresse };
  }
}
