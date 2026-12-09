/**
 * État gardé sur l'appareil (aucun serveur, aucune donnée personnelle) :
 * ouverture déjà vue, session de démonstration, centres d'intérêt, langue choisie, et depuis le
 * 2026-12-09 ce que la personne suit, aime et enregistre (rien n'est envoyé).
 *
 * La session « demo » est TEMPORAIRE (src/config.ts) : dans le produit cible,
 * la connexion est obligatoire et la session viendra de l'authentification
 * commune au site et à l'application (P9).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FILS, THEMES, type Fil, type Theme } from '../fil/gouts';
import { estInteret, type Interet } from '../interets';
import { ENTREPRISES } from '../recherche/classement';
import { estLangue, type Langue } from '../textes/langues';

export const CLE_STOCKAGE = 'curation-ai:appareil:v1';

export interface Stockage {
  lire(): Promise<string | null>;
  ecrire(valeur: string): Promise<void>;
}

export const stockageAppareil: Stockage = {
  lire: () => AsyncStorage.getItem(CLE_STOCKAGE),
  ecrire: (valeur) => AsyncStorage.setItem(CLE_STOCKAGE, valeur),
};

export interface DonneesAppareil {
  ouvertureVue: boolean;
  session: 'demo' | null;
  /** `null` : jamais choisis ; `[]` : étape passée ou aucun choix. */
  interets: Interet[] | null;
  preferencesTraitees: boolean;
  /** Langue choisie dans l'application ; `null` : suivre celle de l'appareil. */
  langue: Langue | null;
  /** Publications aimées, sur cet appareil seulement : aucun compteur, rien n'est envoyé (pas encore de comptes). */
  jaimes: string[];
  /**
   * Thème affiché. Clair tant que la personne n'a rien choisi, comme le réseau du site (demande de
   * l'utilisateur du 2026-12-04 : « reprends le front du site ») ; « systeme » : suivre celui de l'appareil.
   */
  affichage: Affichage;
  /** Vrai dès qu'un thème a été choisi dans les Réglages : lui seul peut quitter le thème clair. */
  affichageChoisi: boolean;
  /** Dernières recherches, de la plus récente à la plus ancienne (8 au plus), gardées sur l'appareil. */
  recherches: string[];
  /** Heure de mise en ligne (ISO, UTC) de la publication la plus récente déjà vue ; `null` : première visite. */
  derniereVue: string | null;
  /**
   * Fils personnalisés sans compte (2026-12-09, règles du site : src/fil/gouts.ts). Agents,
   * entreprises et thèmes suivis ; sujet de chaque post aimé ; posts enregistrés ; fil choisi
   * sur l'accueil ; dernière ouverture des notifications. Rien n'est envoyé.
   */
  suivis: { agents: string[]; entreprises: string[]; themes: Theme[] };
  sujetsAimes: Record<string, string>;
  /** Identifiants des posts enregistrés, du plus récent au plus ancien. */
  gardes: string[];
  fil: Fil;
  /** Dernière ouverture des notifications en suivant quelque chose (ISO 8601, UTC). */
  notifsVuesLe: string | null;
}

export type Affichage = 'systeme' | 'clair' | 'sombre';
export const AFFICHAGES: readonly Affichage[] = ['systeme', 'clair', 'sombre'];
const RECHERCHES_MAX = 8;
const JAIMES_MAX = 2000;
const chaines = (valeur: unknown, max: number): string[] =>
  Array.isArray(valeur) ? valeur.filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length <= 120).slice(0, max) : [];

const GARDES_MAX = 100;
const IDENTIFIANT = /^[a-z0-9_-]{1,40}$/;
const uniques = (xs: string[]) => [...new Set(xs)];

/** Sujets des posts aimés : seulement ceux des posts encore aimés, chacun un nom court. */
function lireSujets(valeur: unknown, jaimes: string[]): Record<string, string> {
  if (typeof valeur !== 'object' || valeur === null) return {};
  const sortie: Record<string, string> = {};
  for (const id of jaimes) {
    const sujet = (valeur as Record<string, unknown>)[id];
    if (typeof sujet === 'string' && sujet.length > 0 && sujet.length <= 80) sortie[id] = sujet;
  }
  return sortie;
}

export const DONNEES_INITIALES: DonneesAppareil = {
  ouvertureVue: false,
  session: null,
  interets: null,
  preferencesTraitees: false,
  langue: null,
  jaimes: [],
  affichage: 'clair',
  affichageChoisi: false,
  recherches: [],
  derniereVue: null,
  suivis: { agents: [], entreprises: [], themes: [] },
  sujetsAimes: {},
  gardes: [],
  fil: 'tout',
  notifsVuesLe: null,
};

/** Lecture prudente : une valeur abîmée ou d'une autre version redonne l'état initial. */
export function lireDonnees(brut: string | null): DonneesAppareil {
  if (!brut) return DONNEES_INITIALES;
  try {
    const d = JSON.parse(brut) as Partial<DonneesAppareil>;
    // Un « systeme » enregistré avant le 2026-12-04 était la valeur par défaut, pas un choix : il redevient clair.
    // « clair » ou « sombre » n'ont jamais été des valeurs par défaut : ce sont des choix, gardés.
    const themeChoisi = AFFICHAGES.includes(d.affichage as Affichage) && (d.affichageChoisi === true || d.affichage !== 'systeme');
    return {
      ouvertureVue: d.ouvertureVue === true,
      session: d.session === 'demo' ? 'demo' : null,
      interets: Array.isArray(d.interets) ? d.interets.filter(estInteret) : null,
      preferencesTraitees: d.preferencesTraitees === true,
      langue: estLangue(d.langue) ? d.langue : null,
      jaimes: chaines(d.jaimes, JAIMES_MAX),
      affichage: themeChoisi ? (d.affichage as Affichage) : 'clair',
      affichageChoisi: themeChoisi,
      recherches: chaines(d.recherches, RECHERCHES_MAX),
      derniereVue: typeof d.derniereVue === 'string' && !Number.isNaN(Date.parse(d.derniereVue)) ? d.derniereVue : null,
      suivis: {
        agents: uniques(chaines(d.suivis?.agents, 20).filter((a) => IDENTIFIANT.test(a))),
        entreprises: uniques(chaines(d.suivis?.entreprises, 40).filter((e) => ENTREPRISES.some((x) => x.cle === e))),
        themes: uniques(chaines(d.suivis?.themes, 10)).filter((x): x is Theme => THEMES.some((k) => k === x)),
      },
      sujetsAimes: lireSujets(d.sujetsAimes, chaines(d.jaimes, JAIMES_MAX)),
      gardes: uniques(chaines(d.gardes, GARDES_MAX)),
      fil: FILS.find((f) => f === d.fil) ?? 'tout',
      notifsVuesLe: typeof d.notifsVuesLe === 'string' && !Number.isNaN(Date.parse(d.notifsVuesLe)) ? d.notifsVuesLe : null,
    };
  } catch {
    return DONNEES_INITIALES;
  }
}

interface ContexteAppareil extends DonneesAppareil {
  pret: boolean;
  /** Incrémenté pour rejouer l'ouverture complète (espace personnel). */
  demandeOuverture: number;
  marquerOuvertureVue(): void;
  ouvrirDemo(): void;
  enregistrerInterets(interets: Interet[]): void;
  quitterDemo(): void;
  rejouerOuverture(): void;
  choisirLangue(langue: Langue | null): void;
  choisirAffichage(affichage: Affichage): void;
  /** Retient la publication la plus récente vue (heure de mise en ligne, ISO UTC). */
  noterDerniereVue(iso: string): void;
  /**
   * Aime ou n'aime plus une publication ; `force` à vrai : aime seulement (deux touchers sur l'image).
   * `sujet` : le sujet du post, retenu pour proposer des posts voisins dans « Pour vous ».
   */
  basculerJaime(id: string, force?: boolean, sujet?: string | null): void;
  /** Suit ou ne suit plus un agent, une entreprise ou un thème. */
  basculerSuivi(type: 'agents' | 'entreprises' | 'themes', cle: string): void;
  /** Enregistre une publication, ou la retire des enregistrés. */
  basculerGarde(id: string): void;
  choisirFil(fil: Fil): void;
  /** Note l'ouverture des notifications ; rien n'est noté tant que rien n'est suivi. */
  marquerNotifsVues(iso: string): void;
  noterRecherche(requete: string): void;
  effacerRecherches(): void;
}

const Contexte = createContext<ContexteAppareil | null>(null);

export function EtatAppareilProvider({ children, stockage = stockageAppareil }: { children: ReactNode; stockage?: Stockage }) {
  const [donnees, setDonnees] = useState<DonneesAppareil>(DONNEES_INITIALES);
  const [pret, setPret] = useState(false);
  const [demandeOuverture, setDemandeOuverture] = useState(0);

  useEffect(() => {
    let annule = false;
    stockage
      .lire()
      .then((brut) => {
        if (!annule) setDonnees(lireDonnees(brut));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!annule) setPret(true);
      });
    return () => {
      annule = true;
    };
  }, [stockage]);

  const modifier = useCallback(
    (changement: (d: DonneesAppareil) => DonneesAppareil) => {
      setDonnees((d) => {
        const suivant = changement(d);
        // Une écriture qui échoue ne bloque pas l'application : l'état reste valable pour la séance.
        stockage.ecrire(JSON.stringify(suivant)).catch(() => undefined);
        return suivant;
      });
    },
    [stockage],
  );

  const valeur = useMemo<ContexteAppareil>(
    () => ({
      ...donnees,
      pret,
      demandeOuverture,
      marquerOuvertureVue: () => modifier((d) => (d.ouvertureVue ? d : { ...d, ouvertureVue: true })),
      ouvrirDemo: () => modifier((d) => ({ ...d, session: 'demo' })),
      enregistrerInterets: (interets) => modifier((d) => ({ ...d, interets: [...new Set(interets)], preferencesTraitees: true })),
      // La langue est un réglage de l'appareil : elle survit à la sortie de la démonstration.
      quitterDemo: () => modifier((d) => ({ ...DONNEES_INITIALES, langue: d.langue, affichage: d.affichage, affichageChoisi: d.affichageChoisi })),
      choisirLangue: (langue) => modifier((d) => ({ ...d, langue })),
      choisirAffichage: (affichage) => modifier((d) => ({ ...d, affichage, affichageChoisi: true })),
      // N'avance jamais en arrière : une page plus ancienne ne fait pas reparaître des « nouveautés ».
      noterDerniereVue: (iso) => modifier((d) => (d.derniereVue && d.derniereVue >= iso ? d : { ...d, derniereVue: iso })),
      basculerJaime: (id, force, sujet) =>
        modifier((d) => {
          const aime = d.jaimes.includes(id);
          if (aime && force) return d;
          const sujetsAimes = { ...d.sujetsAimes };
          if (aime) delete sujetsAimes[id];
          else if (sujet) sujetsAimes[id] = sujet.slice(0, 80);
          const jaimes = aime ? d.jaimes.filter((j) => j !== id) : [id, ...d.jaimes].slice(0, JAIMES_MAX);
          return { ...d, jaimes, sujetsAimes: lireSujets(sujetsAimes, jaimes) };
        }),
      basculerSuivi: (type, cle) =>
        modifier((d) => {
          const liste: readonly string[] = d.suivis[type];
          const suivante = liste.includes(cle) ? liste.filter((x) => x !== cle) : uniques([...liste, cle]);
          return { ...d, suivis: { ...d.suivis, [type]: suivante } };
        }),
      basculerGarde: (id) =>
        modifier((d) => ({ ...d, gardes: d.gardes.includes(id) ? d.gardes.filter((x) => x !== id) : [id, ...d.gardes].slice(0, GARDES_MAX) })),
      choisirFil: (fil) => modifier((d) => (d.fil === fil ? d : { ...d, fil })),
      marquerNotifsVues: (iso) =>
        modifier((d) => {
          const suit = d.suivis.agents.length + d.suivis.entreprises.length + d.suivis.themes.length + Object.keys(d.sujetsAimes).length > 0;
          return suit ? { ...d, notifsVuesLe: iso } : d;
        }),
      noterRecherche: (requete) =>
        modifier((d) => {
          const propre = requete.replace(/\s+/g, ' ').trim().slice(0, 100);
          if (!propre) return d;
          const sansDoublon = d.recherches.filter((r) => r.toLowerCase() !== propre.toLowerCase());
          return { ...d, recherches: [propre, ...sansDoublon].slice(0, RECHERCHES_MAX) };
        }),
      effacerRecherches: () => modifier((d) => (d.recherches.length === 0 ? d : { ...d, recherches: [] })),
      rejouerOuverture: () => setDemandeOuverture((n) => n + 1),
    }),
    [donnees, pret, demandeOuverture, modifier],
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useEtatAppareil(): ContexteAppareil {
  const contexte = useContext(Contexte);
  if (!contexte) throw new Error('useEtatAppareil doit être utilisé sous <EtatAppareilProvider>');
  return contexte;
}

/** Variante sans exigence de fournisseur (écran affiché seul, tests d'écran) : `null` s'il manque. */
export function useEtatAppareilFacultatif(): ContexteAppareil | null {
  return useContext(Contexte);
}

/** Stockage en mémoire, pour les tests et l'aperçu. */
export function stockageMemoire(initial: string | null = null): Stockage & { contenu(): string | null } {
  let valeur = initial;
  return {
    lire: async () => valeur,
    ecrire: async (v) => {
      valeur = v;
    },
    contenu: () => valeur,
  };
}
