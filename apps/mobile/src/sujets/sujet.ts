/**
 * Sujet d'une publication, pour sa couverture et pour les logos des pilules : avant même de lire
 * le texte, on comprend de quoi parle le post.
 *
 * Demande de l'utilisateur du 2026-12-04 (« reprends le front du site », puis « oui, les logos ») :
 * mêmes règles que le site (apps/web/lib/sujet.ts). Le sujet est déduit de l'adresse officielle
 * citée (bouton, puis source) : un éditeur connu donne son logo et sa couleur ; un dépôt GitHub
 * sans marque connue donne le logo de GitHub et le nom du dépôt, jamais l'avatar de son
 * propriétaire. Le logo identifie le sujet ; il n'affirme aucun partenariat.
 *
 * La table des éditeurs (src/sujets/donnees.json) est relevée depuis le site, tracés des logos
 * compris, pour ne pas embarquer toute la bibliothèque simple-icons. tests/sujet.test.ts échoue si
 * elle s'écarte du site.
 */

import type { Publication as PublicationV1 } from '@curation/contrat';
import donnees from './donnees.json';

export type Domaine = 'puces' | 'modele' | 'code' | 'design' | 'audio' | 'appareils' | 'cloud' | 'social';

/** Fichier servi par le site (`/logos/…`), tracé vectoriel sur une grille de 24, ou monogramme. */
export type Logo = { type: 'image'; src: string } | { type: 'svg'; chemin: string } | { type: 'monogramme'; lettres: string };

export interface Sujet {
  /** Nom affiché sur la couverture : l'éditeur, ou le dépôt. */
  nom: string;
  /** Ligne secondaire : le propriétaire d'un dépôt. */
  detail: string | null;
  logo: Logo;
  /** Couleur de la marque, en hexadécimal. */
  couleur: string;
  /** Domaine du sujet : l'étiquette de la couverture. */
  domaine: Domaine;
}

const EDITEURS = donnees.editeurs as Record<string, { nom: string; couleur: string; logo: Logo }>;
const PROPRIETAIRES = donnees.proprietaires as Record<string, { editeur: string; couleur: string; logo: Logo }>;
const DOMAINE_PAR_HOTE = donnees.domaines as Record<string, Domaine>;
const DESIGN = /design|ui|ux|frontend|figma|css|motion|anima|style|taste|brand/i;

function domaineDe(h: string, nom: string): Domaine {
  if (h === 'github.com') return DESIGN.test(nom) ? 'design' : 'code';
  return DOMAINE_PAR_HOTE[h] ?? Object.entries(DOMAINE_PAR_HOTE).find(([cle]) => h.endsWith(`.${cle}`))?.[1] ?? 'code';
}

/** `hsl(h 62% 46%)` du site, en hexadécimal : React Native et les mélanges de couleurs le lisent partout. */
export function teinteVersHex(h: number, s = 0.62, l = 0.46): string {
  const a = s * Math.min(l, 1 - l);
  const canal = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${canal(0)}${canal(8)}${canal(4)}`;
}

/** Couleur stable tirée d'un nom, pour un sujet sans marque : jamais la même pour deux noms voisins. */
export function couleurDe(nom: string): string {
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) % 360;
  return teinteVersHex(h);
}

/** Initiales d'un hôte inconnu (« blog.comfy.org » → « BC »). */
const monogramme = (nom: string) =>
  nom
    .replace(/[^a-z0-9 ]/gi, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((m) => (m[0] ?? '').toUpperCase())
    .join('') || '?';

function hote(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '').replace(/^docs\./, '');
  } catch {
    return null;
  }
}

/** Sujet déduit d'une adresse officielle seule. */
export function sujetDeLAdresse(url: string | null | undefined): Sujet | null {
  if (!url) return null;
  const h = hote(url);
  if (!h) return null;
  if (h === 'github.com') {
    const [proprietaire, depot, type, , ...chemin] = new URL(url).pathname.split('/').filter(Boolean);
    if (!proprietaire) return null;
    const connu = PROPRIETAIRES[proprietaire.toLowerCase()];
    // Un skill dans un sous-dossier (`/tree/main/skills/frontend-design`) : son nom, pas celui du dépôt.
    const nomDepot = (type === 'tree' || type === 'blob') && chemin.length ? chemin[chemin.length - 1]! : (depot ?? proprietaire);
    if (connu) return { nom: nomDepot, detail: `${connu.editeur} · GitHub`, couleur: connu.couleur, logo: connu.logo, domaine: domaineDe(h, nomDepot) };
    return { nom: nomDepot, detail: `${proprietaire} · GitHub`, couleur: '#24292f', logo: { type: 'image', src: '/logos/github.svg' }, domaine: domaineDe(h, nomDepot) };
  }
  const editeur = EDITEURS[h] ?? Object.entries(EDITEURS).find(([cle]) => h.endsWith(`.${cle}`))?.[1];
  const domaine = domaineDe(h, '');
  return editeur
    ? { nom: editeur.nom, detail: null, couleur: editeur.couleur, logo: editeur.logo, domaine }
    : { nom: h, detail: null, couleur: couleurDe(h), logo: { type: 'monogramme', lettres: monogramme(h) }, domaine };
}

/** Sujet d'une publication, ou null (une sélection n'a pas de sujet unique). */
export function sujetDe(p: Pick<PublicationV1, 'bouton' | 'sources' | 'nature'>): Sujet | null {
  if (p.nature === 'selection') return null;
  return sujetDeLAdresse(p.bouton?.url ?? p.sources.documents.find((d) => d.url)?.url ?? null);
}

/**
 * Titre de la couverture « annonce » : pour une actualité d'un éditeur de modèles, le nom du produit
 * et sa version, tel que la source le donne. Une donnée, jamais un texte rédigé pour l'image.
 * null ailleurs : la couverture habituelle (logo et nom du sujet).
 */
export function titreAnnonce(p: Pick<PublicationV1, 'nature' | 'media'>, sujet: Sujet | null): string | null {
  if (!sujet || sujet.domaine !== 'modele' || p.nature !== 'actualite') return null;
  const m = p.media;
  const titre = m && (m.type === 'schema' || m.type === 'carrousel') ? m.titre.trim() : '';
  return titre || null;
}
