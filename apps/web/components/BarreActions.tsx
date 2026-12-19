'use client';
// Barre sous chaque post du réseau (2026-11-07, demande de l'utilisateur : « commentaires, like, partager directement en
// dessous du post ») : Commenter, J'aime, Partager. Aucun commentaire ni « J'aime » n'existe encore (pas de comptes) :
// les deux premiers le disent, sans compteur inventé ; Partager copie l'adresse du post (ou ouvre le partage du
// téléphone). Rien n'est enregistré.
import { useEffect, useState } from 'react';
import { AimerGarder } from './Gouts.tsx';
import { Icone } from './Icone.tsx';
import { Commentaires } from './Social.tsx';
import { useEtat, useSocial } from './magasin-social.ts';

export interface LibellesBarre {
  actions: string;
  commenter: string;
  jaime: string;
  enregistrer: string;
  surCetAppareil: string;
  partager: string;
  lienCopie: string;
  aucunCommentaire: string;
  avecCompte: string;
}

// Depuis le 2026-12-06 (« des choses interactives »), « J'aime » et « Enregistrer » fonctionnent sans compte : ils sont
// gardés dans le navigateur du visiteur (Gouts.tsx), toujours sans compteur, et le disent au premier appui.
export function BarreActions({ id, compte, sujet, lien, titre, l }: { id: number; compte: string; sujet: string | null; lien: string; titre: string; l: LibellesBarre }) {
  const [message, setMessage] = useState<string | null>(null);
  const [commentaires, setCommentaires] = useState(false);
  // Comptes ouverts (ADR 0026) : commentaires réels et leur nombre ; sinon l'état vide d'avant.
  const social = useSocial();
  const etat = useEtat(social.mode === 'ferme' ? null : `p:${id}`);
  useEffect(() => {
    if (!message) return;
    const m = setTimeout(() => setMessage(null), 2600);
    return () => clearTimeout(m);
  }, [message]);

  async function partager() {
    const adresse = new URL(lien, window.location.href).href;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: titre, url: adresse }); return; } catch { /* partage annulé : on copie */ }
    }
    try {
      await navigator.clipboard.writeText(adresse);
      setMessage(l.lienCopie);
    } catch {
      setMessage(adresse);
    }
  }

  return (
    <div className="barre-actions">
      <div className="ba-boutons" role="group" aria-label={l.actions}>
        <button type="button" aria-label={l.commenter} aria-expanded={commentaires} onClick={() => setCommentaires((x) => !x)}>
          <Icone nom="commenter" taille={18} /><span>{l.commenter}</span>
          {etat && etat.commentaires > 0 ? <span className="soc-compte">{etat.commentaires}</span> : null}
        </button>
        <AimerGarder id={id} compte={compte} sujet={sujet} l={{ jaime: l.jaime, enregistrer: l.enregistrer, surCetAppareil: l.surCetAppareil }} annoncer={setMessage} texte />
        <button type="button" aria-label={l.partager} onClick={partager}>
          <Icone nom="partager" taille={18} /><span>{l.partager}</span>
        </button>
      </div>
      {commentaires && (
        <div className="ba-commentaires">
          <Commentaires cible={`p:${id}`} ouvert repli={{ aucun: l.aucunCommentaire, ferme: l.avecCompte }} />
        </div>
      )}
      <p className="ba-message" aria-live="polite">{message}</p>
    </div>
  );
}
