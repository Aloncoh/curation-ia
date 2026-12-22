'use client';
// Activité des membres côté navigateur (ADR 0026) : le mode du site (comptes fermés, visiteur, membre), les libellés,
// les compteurs réels par cible et les appels à /api/v1/social. Le cadre du site (Cadre.tsx) pose une fois la
// configuration dans la page ; sans elle, tout reste comme avant l'ouverture des comptes et aucun appel ne part.
// Les états de toutes les cibles affichées sont demandés en un seul appel (50 au plus par appel).
import { useEffect, useSyncExternalStore } from 'react';
import type { Textes } from '@curation/textes';

export type LibellesSocial = Textes['social'];
export type ModeSocial = 'ferme' | 'visiteur' | 'membre';
export interface ConfigSocial { mode: ModeSocial; l: LibellesSocial }
export interface EtatCible { likes: number; commentaires: number; aime: boolean; enregistre: boolean }
export const ID_CONFIG_SOCIAL = 'social-config';

const FERME: ConfigSocial = { mode: 'ferme', l: {} as LibellesSocial };
let config: ConfigSocial | null = null;

function lireConfig(): ConfigSocial {
  if (config) return config;
  config = FERME;
  try {
    const brut = document.getElementById(ID_CONFIG_SOCIAL)?.textContent;
    if (brut) config = JSON.parse(brut) as ConfigSocial;
  } catch { /* configuration illisible : comptes fermés */ }
  return config;
}

const sansAbonnement = () => () => {};
/** Mode et libellés ; « fermé » pendant le rendu du serveur, puis ce que le cadre a posé dans la page. */
export function useSocial(): ConfigSocial {
  return useSyncExternalStore(sansAbonnement, lireConfig, () => FERME);
}

const etats = new Map<string, EtatCible>();
const attente = new Set<string>();
const demandees = new Set<string>();
const abonnes = new Set<() => void>();
let minuteur: ReturnType<typeof setTimeout> | null = null;
const prevenir = () => abonnes.forEach((f) => f());
const abonner = (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f); }; };

async function charger(): Promise<void> {
  minuteur = null;
  const lot = [...attente].slice(0, 50);
  lot.forEach((c) => attente.delete(c));
  try {
    const r = await fetch(`/api/v1/social/etats?cibles=${lot.map(encodeURIComponent).join(',')}`, { credentials: 'same-origin' });
    if (r.ok) {
      const corps = (await r.json()) as { etats: Record<string, EtatCible> };
      for (const [c, e] of Object.entries(corps.etats)) etats.set(c, e);
      prevenir();
    }
  } catch { /* réseau : les compteurs restent absents */ }
  if (attente.size > 0) minuteur = setTimeout(charger, 30);
}

function demander(cible: string): void {
  if (demandees.has(cible)) return;
  demandees.add(cible);
  attente.add(cible);
  minuteur ??= setTimeout(charger, 30);
}

/** Compteurs et état du lecteur pour une cible ; `null` tant qu'ils ne sont pas connus ou si les comptes sont fermés. */
export function useEtat(cible: string | null): EtatCible | null {
  const e = useSyncExternalStore(abonner, () => (cible ? etats.get(cible) ?? null : null), () => null);
  useEffect(() => { if (cible) demander(cible); }, [cible]);
  return e;
}

function changer(cible: string, f: (e: EtatCible) => EtatCible): void {
  etats.set(cible, f(etats.get(cible) ?? { likes: 0, commentaires: 0, aime: false, enregistre: false }));
  prevenir();
}

export type Reponse<T> = { ok: true; data: T } | { ok: false; code: string };

export async function appel<T>(methode: 'GET' | 'POST' | 'DELETE', chemin: string, corps?: unknown): Promise<Reponse<T>> {
  try {
    const r = await fetch(`/api/v1/social/${chemin}`, {
      method: methode,
      credentials: 'same-origin',
      ...(corps === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }),
    });
    const data: unknown = await r.json().catch(() => null);
    if (r.ok) return { ok: true, data: data as T };
    const code = (data as { erreur?: { code?: unknown } } | null)?.erreur?.code;
    return { ok: false, code: typeof code === 'string' ? code : 'interne' };
  } catch {
    return { ok: false, code: 'interne' };
  }
}

/** Pose ou retire un « J'aime » ou un enregistrement ; rend l'état après l'action, ou `null` si elle a échoué. */
export async function reagir(cible: string, reaction: 'like' | 'save'): Promise<Reponse<{ actif: boolean; likes: number }>> {
  const r = await appel<{ actif: boolean; likes: number }>('POST', 'reactions', { reaction, cible });
  if (r.ok) changer(cible, (e) => (reaction === 'like' ? { ...e, aime: r.data.actif, likes: r.data.likes } : { ...e, enregistre: r.data.actif }));
  return r;
}

export const compterCommentaire = (cible: string, delta: number): void => changer(cible, (e) => ({ ...e, commentaires: Math.max(0, e.commentaires + delta) }));

export function messageErreur(l: LibellesSocial, code: string): string {
  if (code === 'invalide') return l.erreurInvalide;
  if (code === 'introuvable') return l.erreurIntrouvable;
  if (code === 'interdit' || code === 'origine') return l.erreurInterdit;
  if (code === 'trop_vite') return l.erreurTropVite;
  if (code === 'pris') return l.erreurPris;
  if (code === 'propos') return l.erreurPropos;
  if (code === 'connexion') return l.erreurConnexion;
  return l.erreurInterne;
}
