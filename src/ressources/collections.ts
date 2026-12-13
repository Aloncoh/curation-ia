// Collections thématiques (2026-12-11, ADR 0024) : regroupe par thème des ressources déjà vérifiées (découvertes publiées
// par la chaîne, donc relues par la grille et les contrôles) et les skills relevés par le moteur de skills. Déterministe,
// sans appel au modèle : la catégorie vient de `categorieDe` (skills.ts), le même classement que la diversité.
// Ce module PROPOSE des collections ; il n'écrit ni ne publie rien. Chaque élément garde son lien GitHub officiel.
import { categorieDe, type SkillVu } from './skills.ts';

export const TAILLE_MIN = 3;
export const TAILLE_MAX = 10;
/** Au plus tant d'éléments du même créateur dans une collection : pas de vitrine d'un seul compte. */
export const MAX_PAR_CREATEUR = 2;

export interface ElementCollection {
  nom: string;
  /** `propriétaire/dépôt`. */
  depot: string;
  /** Lien officiel : le dépôt, ou le dossier du skill dans le dépôt. */
  lien: string;
  type: 'depot' | 'skill';
  categorie: string;
  /** Date de publication du post (dépôt) ou de premier relevé (skill). */
  date: string;
  /** Skill créé depuis peu (premier commit daté) ; faux pour un skill ancien découvert récemment. */
  nouveau?: boolean;
  /** Numéro du post déjà publié, quand il existe. */
  post?: number;
}

export interface Collection { categorie: string; titre: string; elements: ElementCollection[] }

const LIBELLES: Record<string, string> = {
  frontend: 'le frontend', backend: 'le backend et les API', tests: 'les tests et la revue de code', devops: 'le DevOps et le cloud', securite: 'la cybersécurité',
  mobile: 'le mobile', donnees: 'la data et le machine learning', design: 'le design et la vidéo', finance: 'la finance', redaction: 'la rédaction et le marketing',
  recherche: 'la recherche', automatisation: 'l’automatisation et les agents',
};

/** Élément tiré d'un skill relevé par le moteur : lien vers le dossier du skill, jamais vers un fichier à exécuter. */
export function elementDeSkill(s: SkillVu): ElementCollection {
  const dossier = s.chemin.replace(/\/?SKILL\.md$/, '');
  return {
    nom: dossier.split('/').filter(Boolean).at(-1) ?? s.depot.split('/')[1]!,
    depot: s.depot,
    lien: `https://github.com/${s.depot}${dossier ? `/tree/HEAD/${dossier.split('/').map(encodeURIComponent).join('/')}` : ''}`,
    type: 'skill',
    categorie: s.categorie,
    date: s.creeLe ?? s.premierVu,
    nouveau: s.nouveau,
  };
}

/** Élément tiré d'une découverte publiée : le dépôt GitHub du post. */
export function elementDePost(p: { id: number; titre: string; depot: string; publieLe: string; description?: string | null }): ElementCollection {
  return { nom: p.titre, depot: p.depot, lien: `https://github.com/${p.depot}`, type: 'depot', categorie: categorieDe(`${p.depot} ${p.titre} ${p.description ?? ''}`), date: p.publieLe, post: p.id };
}

/**
 * Collections proposées, les thèmes les mieux fournis d'abord : 3 à 10 éléments par thème, les plus récents d'abord, sans
 * doublon de lien, au plus deux par créateur. Un thème sous trois éléments n'a pas de collection ; « autre » jamais.
 */
export function assemblerCollections(elements: readonly ElementCollection[], o: { depuis?: string; dejaCollectionnes?: ReadonlySet<string> } = {}): Collection[] {
  const parTheme = new Map<string, ElementCollection[]>();
  const vus = new Set<string>();
  for (const e of [...elements].sort((a, b) => b.date.localeCompare(a.date))) {
    const cle = e.lien.toLowerCase();
    if (vus.has(cle) || e.categorie === 'autre' || (o.depuis && e.date < o.depuis) || o.dejaCollectionnes?.has(cle)) continue;
    vus.add(cle);
    parTheme.set(e.categorie, [...(parTheme.get(e.categorie) ?? []), e]);
  }
  const collections: Collection[] = [];
  for (const [categorie, liste] of parTheme) {
    const parCreateur = new Map<string, number>();
    const gardes = liste.filter((e) => {
      const createur = e.depot.split('/')[0]!.toLowerCase();
      const n = parCreateur.get(createur) ?? 0;
      if (n >= MAX_PAR_CREATEUR) return false;
      parCreateur.set(createur, n + 1);
      return true;
    }).slice(0, TAILLE_MAX);
    if (gardes.length < TAILLE_MIN) continue;
    const skills = gardes.filter((e) => e.type === 'skill').length;
    const quoi = skills === gardes.length ? 'skills' : skills === 0 ? 'dépôts' : 'skills et dépôts';
    collections.push({ categorie, titre: `${gardes.length} ${quoi} pour ${LIBELLES[categorie] ?? categorie}`, elements: gardes });
  }
  return collections.sort((a, b) => b.elements.length - a.elements.length || a.categorie.localeCompare(b.categorie));
}
