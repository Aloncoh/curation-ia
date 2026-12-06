'use client';
// Lecture et écriture des goûts du visiteur dans son navigateur (lib/gouts.ts). Un seul magasin pour toute la page :
// un clic sur « Suivre » dans la colonne de droite met à jour le fil « Pour vous », les cartes d'agents et les onglets.
// Un autre onglet du navigateur est suivi par l'événement `storage`. Rien n'est envoyé au serveur.
import { useSyncExternalStore } from 'react';
import { CLE_GOUTS, GOUTS_VIDES, lireGouts, sontVides, type Gouts } from '../lib/gouts.ts';

const SIGNAL = 'gouts-changes';
let brutVu: string | null | undefined;
let valeur: Gouts = GOUTS_VIDES;
/** Stockage refusé par le navigateur : les choix tiennent le temps de la page. */
let enMemoire: Gouts | null = null;

function instantane(): Gouts {
  if (enMemoire) return enMemoire;
  let brut: string | null = null;
  try { brut = localStorage.getItem(CLE_GOUTS); } catch { /* stockage indisponible */ }
  if (brut !== brutVu) { brutVu = brut; valeur = lireGouts(brut); }
  return valeur;
}

function abonner(prevenir: () => void): () => void {
  window.addEventListener('storage', prevenir);
  window.addEventListener(SIGNAL, prevenir);
  return () => { window.removeEventListener('storage', prevenir); window.removeEventListener(SIGNAL, prevenir); };
}

/** Les goûts du visiteur ; vides pendant le rendu du serveur, puis ceux du navigateur. */
export function useGouts(): Gouts {
  return useSyncExternalStore(abonner, instantane, () => GOUTS_VIDES);
}

/** Applique un changement et prévient tous les composants. La clé est retirée quand il ne reste rien à garder. */
export function changerGouts(f: (g: Gouts) => Gouts): void {
  const suivant = f(instantane());
  try {
    if (sontVides(suivant)) localStorage.removeItem(CLE_GOUTS); else localStorage.setItem(CLE_GOUTS, JSON.stringify(suivant));
    enMemoire = null;
  } catch {
    enMemoire = suivant;
  }
  window.dispatchEvent(new Event(SIGNAL));
}
