'use client';
// Fil d'une conversation privée (ADR 0028). La page le rend d'abord côté serveur ; il est relu toutes les quinze
// secondes tant que l'onglet est visible. Le texte d'un message est affiché en texte brut, liens compris.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MessagePrive, ReponseFilPrive } from '@curation/contrat';
import { Outils, Quand, avec } from './Social.tsx';
import { appel, messageErreur, useSocial } from './magasin-social.ts';

const RELECTURE_MS = 15_000;

export function Fil({ initial, identifiant }: { initial: ReponseFilPrive; identifiant: string }) {
  const { mode, l } = useSocial();
  const [fil, setFil] = useState(initial);
  const [texte, setTexte] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [note, setNote] = useState('');
  const liste = useRef<HTMLOListElement>(null);
  const dernier = fil.messages.at(-1)?.id ?? 0;

  async function relire(): Promise<void> {
    const r = await appel<ReponseFilPrive>('GET', `messages?avec=${encodeURIComponent(identifiant)}`);
    if (r.ok) setFil(r.data);
  }
  useEffect(() => {
    const m = setInterval(() => { if (document.visibilityState === 'visible') void relire(); }, RELECTURE_MS);
    return () => clearInterval(m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identifiant]);
  useEffect(() => { liste.current?.scrollTo({ top: liste.current.scrollHeight }); }, [dernier]);
  if (mode !== 'membre') return null;

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    if (!texte.trim()) return;
    setOccupe(true);
    const r = await appel<{ message: MessagePrive }>('POST', 'messages', { a: identifiant, texte });
    setOccupe(false);
    setNote(r.ok ? '' : r.code === 'interdit' ? l.messagesImpossible : messageErreur(l, r.code));
    if (r.ok) setTexte('');
    await relire();
  }
  async function repondre(decision: 'accepter' | 'refuser') {
    const r = await appel('POST', 'messages/demandes', { conversation: fil.id, decision });
    if (!r.ok) { setNote(messageErreur(l, r.code)); return; }
    if (decision === 'refuser') { window.location.assign('/messages'); return; }
    await relire();
  }
  async function supprimer(id: number): Promise<boolean> {
    const r = await appel('DELETE', 'messages', { id });
    if (!r.ok) setNote(messageErreur(l, r.code));
    await relire();
    return r.ok;
  }
  const nom = fil.avec.nom;
  return (
    <section className="msg" aria-label={nom}>
      {fil.messages.length > 0 && (
        <ol className="msg-fil" ref={liste} aria-live="polite" tabIndex={0}>
          {fil.messages.map((m) => (
            <li key={m.id} className={m.deMoi ? 'moi' : undefined}>
              <span className="sr-only">{m.deMoi ? l.vous : nom}</span>
              {m.etat === 'visible' ? <p className="msg-bulle" dir="auto">{m.texte}</p> : <p className="msg-bulle retire">{m.etat === 'masque' ? l.messageMasque : l.messageSupprime}</p>}
              <div className="msg-pied"><Quand le={m.le} />{m.etat === 'visible' && <Outils objet={`d:${m.id}`} auteur={fil.avec.id} aMoi={m.deMoi} l={l} surSuppression={() => supprimer(m.id)} dire={setNote} />}</div>
            </li>
          ))}
        </ol>
      )}
      {fil.etat === 'recue' && (
        <div className="soc-mention">
          <p>{avec(l.demandeRecue, nom)}</p>
          <div className="soc-ligne"><button type="button" className="soc-bouton plein" onClick={() => repondre('accepter')}>{l.accepter}</button><button type="button" className="soc-bouton" onClick={() => repondre('refuser')}>{l.refuser}</button></div>
        </div>
      )}
      {fil.etat === null && fil.peutEcrire && <p className="soc-mention">{avec(l.demandePremiere, nom)}</p>}
      {fil.peutEcrire ? (
        <form className="soc-form" onSubmit={envoyer}>
          <textarea value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={2000} rows={3} placeholder={l.messageChamp} aria-label={l.messageChamp} dir="auto" required />
          <div className="soc-ligne"><button type="submit" className="soc-bouton plein" disabled={occupe || !texte.trim()}>{occupe ? l.envoi : l.envoyer}</button></div>
        </form>
      ) : <p className="soc-mention">{fil.etat === 'envoyee' ? avec(l.demandeEnvoyee, nom) : l.messagesImpossible}</p>}
      <p className="soc-note" role="status">{note}</p>
    </section>
  );
}
