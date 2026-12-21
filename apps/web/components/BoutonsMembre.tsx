'use client';
// Boutons de la page d'un membre : partager sa page, le bloquer ou le débloquer (ADR 0026 et 0028).
import { useEffect, useState } from 'react';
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

/** S'abonner à un membre ou se désabonner. Un visiteur est envoyé vers la connexion. */
/** Nombre d'abonnés de l'en-tête du profil : suit les clics du bouton « S'abonner » de la même page. */
export function CompteurAbonnes({ abonnes, chemin }: { abonnes: number; chemin: string }) {
  const { l } = useSocial();
  const [n, setN] = useState(abonnes);
  useEffect(() => {
    const suivre = (e: Event) => setN((e as CustomEvent<number>).detail);
    window.addEventListener('abonnes-change', suivre);
    return () => window.removeEventListener('abonnes-change', suivre);
  }, []);
  return <a className="stat-membre" href={`${chemin}/abonnes`}><b>{n}</b> {n === 1 ? l.statAbonnesUn : l.statAbonnes}</a>;
}

export function BoutonSAbonner({ id, abonne, abonnes, chemin, sansCompteur = false }: { id: string; abonne: boolean; abonnes: number; chemin: string; sansCompteur?: boolean }) {
  const { mode, l } = useSocial();
  const [etat, setEtat] = useState({ abonne, abonnes });
  const [erreur, setErreur] = useState('');
  const [occupe, setOccupe] = useState(false);
  if (mode === 'ferme') return null;
  const compteur = sansCompteur ? null : <a className="soc-compteur" href={`${chemin}/abonnes`}>{etat.abonnes === 1 ? l.abonnesUn : l.abonnes.replace('{n}', String(etat.abonnes))}</a>;
  if (mode !== 'membre') return <><a className="soc-bouton plein" href="/inscription?mode=connexion">{l.sAbonner}</a>{compteur}</>;
  async function changer() {
    setOccupe(true);
    setErreur('');
    const r = await appel('POST', 'abonnements', { membre: id, abonne: !etat.abonne });
    setOccupe(false);
    if (r.ok) {
      const d = r.data as { abonne: boolean; abonnes: number };
      setEtat(d);
      window.dispatchEvent(new CustomEvent('abonnes-change', { detail: d.abonnes }));
    }
    else setErreur(messageErreur(l, r.code));
  }
  return (
    <>
      <button type="button" className={etat.abonne ? 'soc-bouton' : 'soc-bouton plein'} aria-pressed={etat.abonne} disabled={occupe} onClick={changer} title={etat.abonne ? l.seDesabonner : undefined}>
        {etat.abonne ? l.abonne : l.sAbonner}
      </button>
      {compteur}
      {erreur && <span className="soc-erreur" role="alert">{erreur}</span>}
    </>
  );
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
