/**
 * Bouton d'action d'une ressource (ADR 0011 de la session principale, §1 et §3).
 *
 * Mêmes règles que le serveur, refaites à l'affichage : une donnée qui ne les
 * respecte pas ne devient jamais un bouton.
 * - Destination déduite de l'adresse par le code, jamais du libellé reçu :
 *   dépôt GitHub (ou dossier d'un dépôt) → « Voir le dépôt » ;
 *   publication GitHub (`/releases/…`) → « Télécharger ».
 *   « Installer » est réservé à une liste fermée de magasins, vide pour l'instant :
 *   un dépôt GitHub n'est jamais « Installer ».
 * - Adresse en https sur github.com.
 * - Vérification réussie de moins de 7 jours ; sinon, aucun bouton.
 * - Un libellé reçu qui contredit la destination déduite : aucun bouton.
 */

export type DestinationBouton = 'depot' | 'installation' | 'telechargement';

export interface DonneesBouton {
  url: string;
  /** Date ISO 8601 de la dernière vérification réussie ; `null` : jamais vérifié. */
  verifieLe: string | null;
  /** Libellé proposé par la source (français, ADR 0011), contrôlé contre la destination. */
  libelle?: string | null;
}

export interface BoutonAffichable {
  destination: DestinationBouton;
  url: string;
  /** « propriétaire/dépôt » pour le nom accessible. */
  cible: string;
}

export const FRAICHEUR_MAX_MS = 7 * 24 * 60 * 60 * 1000;

const LIBELLES_SOURCE: Record<DestinationBouton, string> = {
  depot: 'Voir le dépôt',
  installation: 'Installer',
  telechargement: 'Télécharger',
};

const SEGMENT = /^[A-Za-z0-9._-]+$/;

export function destinationDe(url: string): { destination: DestinationBouton; cible: string } | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'github.com' || u.port || u.username || u.password) return null;
  const [proprietaire, depot, section] = u.pathname.split('/').filter(Boolean);
  if (!proprietaire || !depot || !SEGMENT.test(proprietaire) || !SEGMENT.test(depot)) return null;
  const cible = `${proprietaire}/${depot}`;
  if (section === undefined || section === 'tree') return { destination: 'depot', cible };
  if (section === 'releases') return { destination: 'telechargement', cible };
  return null;
}

export function boutonAffichable(donnees: DonneesBouton | null | undefined, maintenant: Date): BoutonAffichable | null {
  if (!donnees) return null;
  const deduit = destinationDe(donnees.url);
  if (!deduit) return null;
  if (donnees.libelle != null && donnees.libelle !== LIBELLES_SOURCE[deduit.destination]) return null;
  if (!donnees.verifieLe) return null;
  const verifie = new Date(donnees.verifieLe).getTime();
  if (Number.isNaN(verifie)) return null;
  const age = maintenant.getTime() - verifie;
  // Une date dans le futur (horloge décalée de plus d'un jour) n'est pas une vérification valable.
  if (age > FRAICHEUR_MAX_MS || age < -24 * 60 * 60 * 1000) return null;
  return { destination: deduit.destination, url: donnees.url, cible: deduit.cible };
}
