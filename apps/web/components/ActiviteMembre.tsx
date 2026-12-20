'use client';
// Activité sur les contenus du membre connecté (ADR 0026, révision) : commentaires, réponses, « J'aime » reçus, contenu
// masqué avec son motif. Rien n'est affiché à un visiteur ni quand les comptes sont fermés. La page des notifications et
// la pastille du menu partagent une seule lecture ; ouvrir la page note la visite et vide la pastille.
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Langue, NotificationMembre, ReponseNotifications } from '@curation/contrat';
import { dateCourte } from '../lib/format.ts';
import { appel, useSocial, type LibellesSocial } from './magasin-social.ts';

let lecture: Promise<ReponseNotifications | null> | null = null;
let nonLues = 0;
const abonnes = new Set<() => void>();
const abonner = (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f); }; };
const poser = (n: number) => { nonLues = n; abonnes.forEach((f) => f()); };

function lire(): Promise<ReponseNotifications | null> {
  lecture ??= appel<ReponseNotifications>('GET', 'notifications').then((r) => {
    if (!r.ok) { lecture = null; return null; }
    poser(r.data.nonLues);
    return r.data;
  });
  return lecture;
}

/** Nombre de notifications d'activité non lues ; 0 pour un visiteur. */
export function useActiviteNonLue(): number {
  const { mode } = useSocial();
  const n = useSyncExternalStore(abonner, () => nonLues, () => 0);
  useEffect(() => { if (mode === 'membre') void lire(); }, [mode]);
  return mode === 'membre' ? n : 0;
}

function phrase(l: LibellesSocial, n: NotificationMembre): string {
  if (n.type === 'masque') return l.aMasque;
  if (n.type === 'abonne') return l.aSabonner.replace('{nom}', n.nom ?? '');
  if (n.type === 'jaime') return l.aAime.replace('{n}', String(n.nombre));
  return (n.type === 'reponse' ? l.aRepondu : l.aCommente).replace('{nom}', n.nom ?? '');
}

const lienDe = (cible: string) => (cible.startsWith('u:') ? `/membres/${cible.slice(2)}` : cible.startsWith('m:') ? `/communaute/${cible.slice(2)}` : `/p/${cible.slice(2)}`);

export function ActiviteMembre({ langue }: { langue: Langue }) {
  const { mode, l } = useSocial();
  const [liste, setListe] = useState<NotificationMembre[] | 'erreur' | null>(null);
  useEffect(() => {
    if (mode !== 'membre') return;
    let actuel = true;
    void lire().then((r) => {
      if (!actuel) return;
      setListe(r ? r.notifications : 'erreur');
      // La liste affichée reste telle quelle : seule la pastille est vidée, une fois la visite notée par le serveur.
      if (r && r.nonLues > 0) void appel('POST', 'notifications').then((fait) => { if (fait.ok) poser(0); });
    });
    return () => { actuel = false; };
  }, [mode]);
  if (mode !== 'membre') return null;
  return (
    <section className="soc-activite" aria-labelledby="activite-titre">
      <h2 id="activite-titre">{l.activite}</h2>
      {liste === null ? <p className="note-fil" role="status">{l.chargement}</p>
        : liste === 'erreur' ? <p className="soc-erreur" role="alert">{l.erreurInterne}</p>
        : liste.length === 0 ? <p className="note-fil">{l.activiteVide}</p>
        : (
          <ul>
            {liste.map((n) => {
              const corps = (
                <>
                  <small>{!n.lue && <b className="soc-neuf">{l.nonLue}</b>} <time dateTime={n.le}>{dateCourte(n.le, langue)}</time></small>
                  <b dir="auto">{phrase(l, n)}</b>
                  {n.extrait && <span dir="auto">{n.extrait}</span>}
                  {n.motif && <span dir="auto">{l.aMasqueMotif.replace('{motif}', n.motif)}</span>}
                </>
              );
              return <li key={n.cle}>{n.cible ? <a href={lienDe(n.cible)}>{corps}</a> : <div>{corps}{n.type === 'masque' && <a href="/legal/mentions-legales">{l.contester}</a>}</div>}</li>;
            })}
          </ul>
        )}
    </section>
  );
}
