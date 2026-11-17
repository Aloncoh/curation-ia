/**
 * Source de données d'exemple (M1) : lit fixtures/exemples.json, copié de la
 * maquette par `npm run fixtures`. Aucun accès réseau, aucune base, aucun compte.
 */

import jeuParDefaut from '../../fixtures/exemples.json';
import { indexer, rechercherDansIndex } from '../recherche/rechercher';
import type { PublicationAvecAuteur, SourceDeDonnees } from './source';
import type { JeuExemples } from './types';

export function creerSourceExemples(jeu: JeuExemples = jeuParDefaut as JeuExemples): SourceDeDonnees {
  const comptes = new Map(jeu.comptes.map((c) => [c.id, c]));
  const avecAuteur = jeu.publications.map<PublicationAvecAuteur>((publication) => ({
    publication,
    auteur: comptes.get(publication.compteId) ?? null,
  }));
  const parId = new Map(avecAuteur.map((e) => [e.publication.id, e]));
  const index = indexer(jeu.publications, jeu.comptes);

  const frequences = new Map<string, number>();
  for (const p of jeu.publications) for (const c of p.categories) frequences.set(c, (frequences.get(c) ?? 0) + 1);
  const suggestions = [...frequences.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))
    .map(([categorie]) => categorie);

  return {
    nature: 'exemples',
    async fil(options = {}) {
      const debut = options.curseur ? Number(options.curseur) : 0;
      if (!Number.isInteger(debut) || debut < 0) throw new Error('Curseur du fil invalide');
      const limite = Math.min(Math.max(options.limite ?? 20, 1), 50);
      const natures = options.natures;
      const comptesVoulus = options.comptes;
      const retenus = avecAuteur.filter(
        (e) => (!natures || natures.includes(e.publication.nature)) && (!comptesVoulus || comptesVoulus.includes(e.publication.compteId)),
      );
      const elements = retenus.slice(debut, debut + limite);
      return {
        elements,
        total: retenus.length,
        curseurSuivant: debut + limite < retenus.length ? String(debut + limite) : null,
      };
    },
    async publication(id) {
      return parId.get(id) ?? null;
    },
    async compte(id) {
      return comptes.get(id) ?? null;
    },
    async comptes() {
      return jeu.comptes;
    },
    async publicationsDuCompte(id) {
      return avecAuteur.filter((e) => e.publication.compteId === id);
    },
    async rechercher(requete, options) {
      return rechercherDansIndex(index, requete, options);
    },
    async suggestions() {
      return suggestions;
    },
  };
}
