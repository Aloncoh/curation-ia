'use server';
// Envoi d'un signalement sans compte (ADR 0026, révision). Next.js refuse une action venue d'un autre site ; le contenu
// visé, le motif, le nom, l'e-mail et les limites sont contrôlés par src/membres/social.ts. L'adresse IP n'est pas gardée.
import { ActionRefusee, signalerSansCompte } from '../../../../src/membres/social.ts';
import { socialOuvert } from '../../lib/membres-serveur.ts';
import { base } from '../../lib/serveur.ts';

export type EtatSignalement = { recu: number } | { code: string; saisie: { motif: string; nom: string; email: string } } | null;

export async function envoyerSignalement(_avant: EtatSignalement, donnees: FormData): Promise<EtatSignalement> {
  const lire = (cle: string) => { const v = donnees.get(cle); return typeof v === 'string' ? v.slice(0, 2000) : ''; };
  const saisie = { motif: lire('motif'), nom: lire('nom'), email: lire('email') };
  if (!socialOuvert()) return { code: 'introuvable', saisie };
  if (donnees.get('bonne_foi') !== 'oui') return { code: 'invalide', saisie };
  try {
    return { recu: await signalerSansCompte(base(), { objet: lire('objet'), ...saisie }, new Date().toISOString()) };
  } catch (e) {
    if (e instanceof ActionRefusee) return { code: e.code, saisie };
    console.error('Signalement sans compte :', e instanceof Error ? e.message : e);
    return { code: 'interne', saisie };
  }
}
