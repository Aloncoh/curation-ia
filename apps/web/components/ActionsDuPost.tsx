'use client';
// Actions d'un post (SPEC §6 bis) : « Afficher les commentaires » (aucun commentaire n'existe : état vide honnête) et
// partager, sans compteur ; puis la mention IA et le lien « Sources » qui déplie le panneau des sources.
import { useEffect, useState } from 'react';
import { AimerGarder, type LibellesGouts } from './Gouts.tsx';
import { Icone } from './Icone.tsx';
import { partagerLien } from './partage.ts';
import { Commentaires } from './Social.tsx';
import { useEtat, useSocial } from './magasin-social.ts';

export interface LibellesActions {
  actions: string;
  afficherCommentaires: string;
  masquerCommentaires: string;
  aucunCommentaire: string;
  commentairesFermes: string;
  partager: string;
  lienCopie: string;
  lienACopier: string;
  mentionIA: string;
  sources: string;
  masquerSources: string;
}

/**
 * Le panneau des sources est rendu par le serveur juste après ce composant (Post.tsx), caché : il n'est envoyé qu'une
 * fois, et non une seconde fois dans les données du composant. Dans le fil, il n'est pas chargé du tout : « Sources »
 * mène à la page du post, où il s'ouvre (`pageSources`, page d'accueil allégée le 2026-11-05).
 * `gouts` : « J'aime » et « Enregistrer », gardés dans le navigateur du visiteur (Gouts.tsx, 2026-12-06), sans compteur.
 */
export function ActionsDuPost({ id, lien, libelles, pageSources = null, gouts = null }: { id: string; lien: string; libelles: LibellesActions; pageSources?: string | null; gouts?: { id: number; compte: string; sujet: string | null; l: LibellesGouts } | null }) {
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!note) return;
    const minuteur = setTimeout(() => setNote(''), 2500);
    return () => clearTimeout(minuteur);
  }, [note]);
  const [commentaires, setCommentaires] = useState(false);
  // Comptes ouverts (ADR 0026) : commentaires réels de la publication, et leur nombre dès qu'il y en a un.
  const social = useSocial();
  const cible = gouts ? `p:${gouts.id}` : null;
  const etat = useEtat(social.mode === 'ferme' ? null : cible);
  const [panneau, setPanneau] = useState(false);
  const [partage, setPartage] = useState<'rien' | 'copie' | 'manuel'>('rien');
  const [adresse, setAdresse] = useState(lien);
  // Arrivée depuis le lien « Sources » du fil : le panneau s'ouvre et vient à l'écran.
  useEffect(() => {
    if (pageSources || window.location.hash !== `#${id}-sources`) return;
    const p = document.getElementById(`${id}-sources`);
    if (!p) return;
    p.hidden = false;
    setPanneau(true);
    p.scrollIntoView({ block: 'start' });
  }, [id, pageSources]);
  useEffect(() => {
    if (partage !== 'copie') return;
    const minuteur = setTimeout(() => setPartage('rien'), 2500);
    return () => clearTimeout(minuteur);
  }, [partage]);

  async function partager() {
    const r = await partagerLien(lien);
    setAdresse(r.adresse);
    setPartage(r.etat === 'partage' ? 'rien' : r.etat);
  }

  const libelleCommentaires = commentaires ? libelles.masquerCommentaires : libelles.afficherCommentaires;
  return (
    <>
      <div className="post-actions" role="group" aria-label={libelles.actions}>
        <button type="button" className="act-commenter" aria-expanded={commentaires} aria-controls={`${id}-commentaires`} aria-label={libelleCommentaires} title={libelleCommentaires} onClick={() => setCommentaires((x) => !x)}>
          <Icone nom="commenter" taille={19} />
          {etat && etat.commentaires > 0 ? <span className="soc-compte">{etat.commentaires}</span> : null}
        </button>
        {gouts && <AimerGarder id={gouts.id} compte={gouts.compte} sujet={gouts.sujet} l={gouts.l} annoncer={setNote} />}
        <button type="button" className="act-partager" aria-label={libelles.partager} title={libelles.partager} onClick={partager}>
          <Icone nom="partager" taille={19} />
        </button>
      </div>
      {partage === 'manuel' && (
        <div className="lien-partage">
          <span>{libelles.lienACopier}</span>
          <input type="text" readOnly value={adresse} aria-label={libelles.lienACopier} dir="ltr" onFocus={(e) => e.currentTarget.select()} autoFocus />
        </div>
      )}
      <div className="commentaires" id={`${id}-commentaires`} hidden={!commentaires}>
        {cible ? <Commentaires cible={cible} ouvert={commentaires} repli={{ aucun: libelles.aucunCommentaire, ferme: libelles.commentairesFermes }} /> : <><p className="vide">{libelles.aucunCommentaire}</p><p className="discret">{libelles.commentairesFermes}</p></>}
      </div>
      <p className="post-mention">
        {libelles.mentionIA}
        {' · '}
        {pageSources ? <a className="lien-discret" href={pageSources}>{libelles.sources}</a> : <button type="button" className="lien-discret" aria-expanded={panneau} aria-controls={`${id}-sources`} onClick={() => {
          const ouvert = !panneau;
          setPanneau(ouvert);
          const p = document.getElementById(`${id}-sources`);
          if (p) p.hidden = !ouvert;
        }}>
          {panneau ? libelles.masquerSources : libelles.sources}
        </button>}
      </p>
      <p className={`toast${partage === 'copie' || note ? ' visible' : ''}`} role="status">{partage === 'copie' ? libelles.lienCopie : note}</p>
    </>
  );
}
