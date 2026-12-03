// Identité de l'éditeur affichée sur les pages légales. Elle n'est jamais versionnée : elle vient de variables
// d'environnement (Vercel en ligne, `.env.local` sur le poste), saisies par l'utilisateur. Une valeur absente s'affiche
// comme une case « à compléter ».
import type { Editeur } from '@curation/textes';

const texte = (valeur: string | undefined): string | null => valeur?.trim() || null;

/**
 * - CURATION_EDITEUR_NOM, CURATION_EDITEUR_ADRESSE, CURATION_EDITEUR_CONTACT : nom, adresse postale, adresse de contact.
 * - CURATION_EDITEUR_PARTICULIER=oui : particulier qui édite à titre non professionnel (LCEN, article 1-1). Son adresse
 *   n'est jamais affichée, même si elle est renseignée ; son nom s'affiche s'il est renseigné, sinon il reste anonyme.
 */
export function editeurDepuis(env: NodeJS.ProcessEnv): Editeur {
  const particulier = env.CURATION_EDITEUR_PARTICULIER?.trim().toLowerCase() === 'oui';
  return {
    nom: texte(env.CURATION_EDITEUR_NOM),
    adresse: particulier ? null : texte(env.CURATION_EDITEUR_ADRESSE),
    contact: texte(env.CURATION_EDITEUR_CONTACT),
    particulier,
  };
}

export const editeurDuSite = (): Editeur => editeurDepuis(process.env);
