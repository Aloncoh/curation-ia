/** Ce que la personne suit et aime, lu dans l'état de l'appareil, sous la forme qu'attendent les règles (src/fil/gouts.ts). */

import { useMemo } from 'react';
import { useEtatAppareilFacultatif } from '../appareil/etat';
import type { Gouts, Raison } from './gouts';

const VIDES: Gouts = { agents: [], entreprises: [], themes: [], jaimes: [], sujetsAimes: {} };

export function useGouts(): Gouts {
  const appareil = useEtatAppareilFacultatif();
  const suivis = appareil?.suivis;
  const jaimes = appareil?.jaimes;
  const sujetsAimes = appareil?.sujetsAimes;
  return useMemo(
    () => (suivis && jaimes && sujetsAimes ? { agents: suivis.agents, entreprises: suivis.entreprises, themes: suivis.themes, jaimes, sujetsAimes } : VIDES),
    [suivis, jaimes, sujetsAimes],
  );
}

/** « Vous suivez Nodi », « Vous avez aimé un post sur GitHub » : les mots du site. */
export function texteRaison(r: Raison, g: { raisonSuivi(nom: string): string; raisonSujet(nom: string): string; themes: Record<'skills' | 'depots', string> }): string {
  if (r.type === 'theme') return g.raisonSuivi(g.themes[r.nom]);
  return r.type === 'sujet' ? g.raisonSujet(r.nom) : g.raisonSuivi(r.nom);
}
