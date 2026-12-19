'use client';
// Boutons de la page d'un membre : partager sa page, le bloquer ou le débloquer (ADR 0026 et 0028).
import { useState } from 'react';
import { Icone } from './Icone.tsx';
import { appel, messageErreur, useSocial } from './magasin-social.ts';
import { partagerLien } from './partage.ts';

export function BoutonBloquer({ id, bloque }: { id: string; bloque: boolean }) {
  const { mode, l } = useSocial();
  const [erreur, setErreur] = useState('');
  const [occupe, setOccupe] = useState(false);
  if (mode !== 'membre') return null;
  async function changer() {
    setOccupe(true);
    const r = await appel('POST', 'blocages', { membre: id, bloque: !bloque });
    // La page dépend du blocage (posts, messages) : elle est relue entière.
    if (r.ok) { window.location.reload(); return; }
    setOccupe(false);
    setErreur(messageErreur(l, r.code));
  }
  return <><button type="button" className="soc-bouton discret" disabled={occupe} onClick={changer}>{bloque ? l.debloquer : l.bloquer}</button>{erreur && <span className="soc-erreur" role="alert">{erreur}</span>}</>;
}

export function BoutonPartager({ chemin }: { chemin: string }) {
  const { mode, l } = useSocial();
  const [note, setNote] = useState('');
  if (mode === 'ferme') return null;
  async function partager() {
    const r = await partagerLien(chemin);
    setNote(r.etat === 'partage' ? '' : r.etat === 'copie' ? l.lienCopie : r.adresse);
  }
  return <><button type="button" className="soc-bouton" onClick={partager}><Icone nom="partager" taille={17} /> {l.partager}</button><span className="soc-note" role="status">{note}</span></>;
}
