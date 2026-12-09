/**
 * Les 50 dernières publications du site, lues une fois et partagées entre les écrans qui en ont
 * besoin (« Pour vous », « Enregistrés », notifications, Flash, Explorer, Messages). Une lecture
 * reste valable une minute ; « recharger » force une nouvelle lecture.
 */

import { useCallback, useEffect, useState } from 'react';
import type { EtatChargement, PublicationAvecAuteur, SourceDeDonnees } from '../donnees/source';
import { useSource } from '../donnees/source';

export const PORTEE = 50;
const DUREE_MS = 60_000;

const lectures = new WeakMap<SourceDeDonnees, { quand: number; promesse: Promise<PublicationAvecAuteur[]> }>();

export function lireDerniers(source: SourceDeDonnees, forcer = false): Promise<PublicationAvecAuteur[]> {
  const deja = lectures.get(source);
  if (deja && !forcer && Date.now() - deja.quand < DUREE_MS) return deja.promesse;
  const promesse = source.fil({ limite: PORTEE }).then((page) => page.elements);
  lectures.set(source, { quand: Date.now(), promesse });
  // Un échec n'est pas gardé : la prochaine demande relit.
  promesse.catch(() => {
    if (lectures.get(source)?.promesse === promesse) lectures.delete(source);
  });
  return promesse;
}

export function useDerniers(): EtatChargement<PublicationAvecAuteur[]> & { recharger: () => void } {
  const source = useSource();
  const [etat, setEtat] = useState<EtatChargement<PublicationAvecAuteur[]>>({ etat: 'chargement' });
  const [essai, setEssai] = useState(0);
  useEffect(() => {
    let annule = false;
    lireDerniers(source, essai > 0).then(
      (donnees) => {
        if (!annule) setEtat({ etat: 'pret', donnees });
      },
      (erreur: unknown) => {
        if (!annule) setEtat({ etat: 'erreur', message: erreur instanceof Error ? erreur.message : String(erreur) });
      },
    );
    return () => {
      annule = true;
    };
  }, [source, essai]);
  const recharger = useCallback(() => setEssai((n) => n + 1), []);
  return { ...etat, recharger };
}
