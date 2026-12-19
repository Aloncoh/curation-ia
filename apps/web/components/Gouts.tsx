'use client';
// Boutons qui enregistrent un goût du visiteur dans son navigateur (lib/gouts.ts, demande du 2026-12-06) : « Suivre »
// un agent ou une entreprise, « J'aime » et « Enregistrer » sur un post. Sans compte : l'état n'est visible que sur
// cet appareil, sans compteur, et le dit. Avec un compte (ADR 0026) : « J'aime » et « Enregistrer » sont aussi écrits
// sur le compte du membre, et le nombre réel de « J'aime » s'affiche dès qu'il y en a un. Le goût reste noté dans le
// navigateur dans les deux cas : il sert au fil « Pour vous » de cet appareil.
import { useState } from 'react';
import { aimer, garder, suivre } from '../lib/gouts.ts';
import { changerGouts, useGouts } from './magasin-gouts.ts';
import { messageErreur, reagir, useEtat, useSocial } from './magasin-social.ts';

export interface LibellesSuivre {
  suivre: string;
  suivi: string;
}

export function BoutonSuivre({ type, cle, nom, l, className = 'suivre-x' }: { type: 'agents' | 'entreprises' | 'themes'; cle: string; nom: string; l: LibellesSuivre; className?: string }) {
  const suivis: readonly string[] = useGouts()[type];
  const suivi = suivis.includes(cle);
  return (
    <button type="button" className={className} aria-pressed={suivi} onClick={() => changerGouts((g) => suivre(g, type, cle))}>
      {suivi ? l.suivi : l.suivre}<span className="sr-only"> {nom}</span>
    </button>
  );
}

export interface LibellesGouts {
  jaime: string;
  enregistrer: string;
  surCetAppareil: string;
}

/** `texte` : le libellé est écrit à côté de l'icône (barre du fil) ; sinon l'icône seule (page d'un post). */
export function AimerGarder({ id, compte, sujet, l, annoncer, texte = false }: { id: number; compte: string; sujet: string | null; l: LibellesGouts; annoncer?: (message: string) => void; texte?: boolean }) {
  const g = useGouts();
  const { mode, l: ls } = useSocial();
  const cible = `p:${id}`;
  const e = useEtat(mode === 'ferme' ? null : cible);
  const membre = mode === 'membre';
  const aimeIci = g.aimes.some((a) => a.id === id);
  const gardeIci = g.gardes.includes(id);
  // Membre : l'état vient de son compte dès qu'il est connu ; sinon, de son navigateur.
  const aime = membre && e ? e.aime : aimeIci;
  const garde = membre && e ? e.enregistre : gardeIci;
  /** Écrit la réaction sur le compte, puis aligne le goût noté dans le navigateur sur le résultat. */
  async function surLeCompte(reaction: 'like' | 'save', ici: boolean): Promise<void> {
    const r = await reagir(cible, reaction);
    if (!r.ok) { annoncer?.(messageErreur(ls, r.code)); return; }
    if (r.data.actif !== ici) changerGouts((x) => (reaction === 'like' ? aimer(x, { id, compte, sujet }) : garder(x, id)));
  }
  // L'éclat ne joue qu'après un clic, pas au chargement d'un post déjà aimé.
  const [eclat, setEclat] = useState<'aimer' | 'garder' | null>(null);
  return (
    <>
      <button
        type="button"
        className={`act-aimer${eclat === 'aimer' ? ' eclat' : ''}`}
        aria-pressed={aime}
        aria-label={l.jaime}
        title={texte ? undefined : l.jaime}
        onAnimationEnd={() => setEclat(null)}
        onClick={() => {
          if (!aime) setEclat('aimer');
          if (membre) { void surLeCompte('like', aimeIci); return; }
          changerGouts((x) => aimer(x, { id, compte, sujet }));
          if (!aime) annoncer?.(l.surCetAppareil);
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill={aime ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" /></svg>
        {texte && <span>{l.jaime}</span>}
        {e && e.likes > 0 ? <span className="soc-compte">{e.likes}</span> : null}
      </button>
      <button
        type="button"
        className={`act-garder${eclat === 'garder' ? ' eclat' : ''}`}
        aria-pressed={garde}
        aria-label={l.enregistrer}
        title={texte ? undefined : l.enregistrer}
        onAnimationEnd={() => setEclat(null)}
        onClick={() => {
          if (!garde) setEclat('garder');
          if (membre) { void surLeCompte('save', gardeIci); return; }
          changerGouts((x) => garder(x, id));
          if (!garde) annoncer?.(l.surCetAppareil);
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill={garde ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M6.5 4h11v16.5L12 16.6l-5.5 3.9z" /></svg>
        {texte && <span>{l.enregistrer}</span>}
      </button>
    </>
  );
}
