// Pages légales du site (plan validé le 2026-11-06, étape 3 ; construites le 2026-12-03) : mentions légales,
// confidentialité, cookies, conditions d'utilisation, protection des contenus et suppression du compte (2026-12-22). Textes provisoires, à faire relire par un juriste.
// Rien de personnel n'est écrit ici : l'identité de l'éditeur vient de variables d'environnement (apps/web/lib/editeur.ts)
// et une valeur absente s'affiche comme une case « à compléter ».

export const PAGES_LEGALES = ['mentions-legales', 'confidentialite', 'cookies', 'cgu', 'protection', 'suppression-compte'] as const;
export type IdPageLegale = (typeof PAGES_LEGALES)[number];

export const estPageLegale = (valeur: unknown): valeur is IdPageLegale =>
  typeof valeur === 'string' && (PAGES_LEGALES as readonly string[]).includes(valeur);

/**
 * Identité de l'éditeur. `particulier` : personne qui édite à titre non professionnel et qui n'affiche pas son adresse,
 * son hébergeur la connaissant (LCEN, article 1-1). Son nom s'affiche s'il est renseigné (choix de l'utilisateur du
 * 2026-12-03 : « Afficher mon nom », « sans adresse ») ; sans nom, l'éditeur reste anonyme.
 */
export interface Editeur {
  nom: string | null;
  adresse: string | null;
  contact: string | null;
  particulier: boolean;
}

export interface Hebergeur {
  nom: string;
  adresse: string;
  site: string;
}

/** Ce que les textes reçoivent : le nom de marque (centralisé dans le catalogue), l'éditeur, l'hébergeur, l'année. */
export interface DonneesLegales {
  site: string;
  mentionIA: string;
  editeur: Editeur;
  hebergeur: Hebergeur;
  annee: number;
}

export type BlocLegal = string | { liste: string[] } | { tableau: { entetes: string[]; lignes: string[][] } };

export interface SectionLegale {
  titre: string;
  blocs: BlocLegal[];
}

export interface PageLegale {
  titre: string;
  sections: SectionLegale[];
}

export interface TextesLegaux {
  /** Nom de la navigation du pied de page. */
  navigation: string;
  droits: (annee: number, site: string) => string;
  misAJour: (date: string) => string;
  provisoire: string;
  aCompleter: (quoi: string) => string;
  pages: (d: DonneesLegales) => Record<IdPageLegale, PageLegale>;
}
