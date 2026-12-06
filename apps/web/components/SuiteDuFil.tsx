'use client';
// Suite du fil (SPEC §7.4) : la page suivante est demandée à l'API v1 par son curseur et ajoutée sous les posts déjà là.
import { useEffect, useRef, useState } from 'react';
import type { Langue, PageFil, Publication } from '@curation/contrat';
import { textesDe } from '@curation/textes';
import { CartePost } from './CartePost.tsx';
import { Post } from './Post.tsx';

/**
 * Pages chargées d'elles-mêmes à l'approche du bas du fil (2026-12-06 : « qui donne envie de scroller »). Au-delà, le
 * bouton reprend la main : chaque page est une lecture de la base, et le quota de lectures a déjà été épuisé une fois.
 */
const PAGES_AUTO = 3;

/** `carte` : les posts ajoutés prennent la carte de la fenêtre (fil, 2026-11-06) au lieu du post façon X. */
export function SuiteDuFil({ curseur, langue, compte = null, carte = false }: { curseur: string | null; langue: Langue; compte?: string | null; carte?: boolean }) {
  const t = textesDe(langue);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [suivant, setSuivant] = useState(curseur);
  const [etat, setEtat] = useState<'pret' | 'charge' | 'erreur'>('pret');

  async function charger() {
    if (!suivant) return;
    setEtat('charge');
    try {
      const parametres = new URLSearchParams({ curseur: suivant, langue });
      const reponse = await fetch(`${compte ? `/api/v1/comptes/${encodeURIComponent(compte)}` : '/api/v1/fil'}?${parametres}`);
      if (!reponse.ok) throw new Error(String(reponse.status));
      const page = (await reponse.json()) as PageFil;
      setPublications((x) => [...x, ...page.publications]);
      setSuivant(page.curseur_suivant);
      setEtat('pret');
    } catch {
      setEtat('erreur');
    }
  }

  const [autos, setAutos] = useState(0);
  const repere = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const e = repere.current;
    if (!e || !suivant || etat !== 'pret' || autos >= PAGES_AUTO || !('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver((vus) => {
      if (!vus.some((v) => v.isIntersecting)) return;
      setAutos((n) => n + 1);
      void charger();
    }, { rootMargin: '800px 0px' });
    o.observe(e);
    return () => o.disconnect();
    // `charger` lit `suivant` : l'observateur est refait à chaque page.
  }, [suivant, etat, autos]);

  return (
    <>
      {publications.map((p) => (carte ? <CartePost key={p.id} p={p} t={t} langue={langue} /> : <Post key={p.id} p={p} t={t} langue={langue} />))}
      {suivant ? (
        <div className="plus-bas" ref={repere}>
          <button type="button" className="bouton-contour" onClick={charger} disabled={etat === 'charge'} aria-busy={etat === 'charge'}>{t.fil.suivant}</button>
        </div>
      ) : (
        <p className="fin-fil">{t.fil.fin}</p>
      )}
      {etat === 'erreur' && <p className="erreur-fil" role="alert">{t.fil.erreur}</p>}
    </>
  );
}
