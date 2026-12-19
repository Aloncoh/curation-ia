'use client';
// Notifications sans compte (2026-12-06, plan validé : « En ligne directement ») : les posts parus depuis la dernière
// ouverture de la page, parmi ceux des agents et entreprises suivis (lib/gouts.ts, `nouveautes`). Ce sont de vrais posts
// du fil, lus sur l'API v1 ; rien n'est fabriqué, rien n'est poussé vers le téléphone ni envoyé par e-mail. La date de
// la dernière ouverture reste dans le navigateur, avec les autres choix du visiteur.
// La pastille du menu et la page partagent une seule lecture du fil par page affichée.
import { useEffect, useState, type CSSProperties } from 'react';
import type { Langue, PageFil, Publication } from '@curation/contrat';
import { textesDe } from '@curation/textes';
import { dateCourte } from '../lib/format.ts';
import { MAX_NOUVEAUTES, THEMES, aChoisi, marquerVu, nouveautes, type Raison } from '../lib/gouts.ts';
import { PERSONNAGES } from '../lib/personnages.ts';
import { useActiviteNonLue } from './ActiviteMembre.tsx';
import { ChoixGouts, type AgentDuFil } from './FilVivant.tsx';
import { changerGouts, useGouts } from './magasin-gouts.ts';

type Style = CSSProperties & Record<`--${string}`, string>;

const lectures = new Map<Langue, Promise<Publication[]>>();

/** Les cinquante derniers posts, lus une fois par langue et par page affichée ; un échec n'est pas gardé. */
function lireRecents(langue: Langue): Promise<Publication[]> {
  let lecture = lectures.get(langue);
  if (!lecture) {
    lecture = fetch(`/api/v1/fil?${new URLSearchParams({ limite: '50', langue })}`)
      .then((r) => (r.ok ? (r.json() as Promise<PageFil>) : Promise.reject(new Error(String(r.status)))))
      .then((page) => page.publications);
    lecture.catch(() => lectures.delete(langue));
    lectures.set(langue, lecture);
  }
  return lecture;
}

/** Nombre de nouveautés (posts suivis, et activité reçue par un membre connecté), dans le lien « Notifications » du menu. */
export function PastilleNotifications({ langue }: { langue: Langue }) {
  const g = useGouts();
  const pret = aChoisi(g);
  const [recents, setRecents] = useState<Publication[] | null>(null);
  useEffect(() => {
    if (!pret || recents !== null) return;
    let actuel = true;
    lireRecents(langue).then((p) => { if (actuel) setRecents(p); }, () => { /* pas de pastille sans lecture */ });
    return () => { actuel = false; };
  }, [pret, recents, langue]);
  const activite = useActiviteNonLue();
  const n = (pret && recents ? nouveautes(recents, g).length : 0) + activite;
  if (n === 0) return null;
  return (
    <span className="pastille">
      <span aria-hidden="true">{n >= MAX_NOUVEAUTES ? `${MAX_NOUVEAUTES}+` : n}</span>
      <span className="sr-only">{textesDe(langue).gouts.nouveautes(n)}</span>
    </span>
  );
}

type Nouveaute = { p: Publication; raison: Raison };

export function ListeNotifications({ langue, agents }: { langue: Langue; agents: AgentDuFil[] }) {
  const t = textesDe(langue);
  const l = t.gouts;
  const g = useGouts();
  const pret = aChoisi(g);
  // Avant le montage, le navigateur n'a pas encore dit ce que le visiteur suit : on attend plutôt que d'afficher à tort
  // l'invitation à suivre.
  const [monte, setMonte] = useState(false);
  useEffect(() => setMonte(true), []);
  // La liste est figée à l'ouverture : noter la visite vide la pastille, pas la page qu'on est en train de lire.
  const [liste, setListe] = useState<Nouveaute[] | 'erreur' | null>(null);
  useEffect(() => {
    if (!pret || liste !== null) return;
    let actuel = true;
    lireRecents(langue).then(
      (recents) => {
        if (!actuel) return;
        setListe(nouveautes(recents, g));
        changerGouts((x) => marquerVu(x, new Date()));
      },
      () => { if (actuel) setListe('erreur'); },
    );
    return () => { actuel = false; };
    // `g` est lu à l'ouverture seulement : la liste ne se refait pas quand la visite est notée.
  }, [pret, liste, langue]);

  if (!monte) return <Attente libelle={l.chargement} />;
  if (!pret) {
    return (
      <>
        <p className="note-fil">{l.suivrePourNotifs}</p>
        <ChoixGouts agents={agents} themes={THEMES.map((cle) => ({ cle, nom: l.themes[cle] }))} entreprises={[]} titre={l.choisir} libelleEntreprises={t.vitrine.entreprises} />
      </>
    );
  }
  if (liste === null) return <Attente libelle={l.chargement} />;
  if (liste === 'erreur') return <p className="erreur-fil" role="alert">{t.fil.erreur}</p>;
  if (liste.length === 0) {
    return (
      <div className="vide-page">
        <img src="/marque/mascotte-sourire.png" alt="" width={72} height={72} />
        <strong>{l.rienDeNeuf}</strong>
        <p><a href="/fil">{t.vitrine.voirFil}</a></p>
      </div>
    );
  }
  return (
    <>
      <p className="note-fil" role="status">{l.nouveautes(liste.length)}</p>
      <ul className="notifs">
        {liste.map(({ p, raison }) => {
          const titre = p.contenu.find((b) => b.type === 'paragraphe' && b.cle === 'accroche')?.texte ?? t.post.publicationDe(p.compte.nom);
          const date = dateCourte(p.date, langue);
          return (
            <li key={p.id} style={{ '--c': PERSONNAGES.find((x) => x.id === p.compte.id)?.couleur ?? '#7a4dff' } as Style}>
              <a href={`/p/${p.id}`}>
                <img src={p.compte.avatar} alt="" width={40} height={40} />
                <span>
                  {/* « Vous suivez Nodi » nomme déjà l'agent : son nom n'est répété que pour une autre raison. */}
                  <small>{raison.type !== 'agent' && <>{p.compte.nom} · </>}{raison.type === 'sujet' ? l.raisonSujet(raison.nom) : l.raisonSuivi(raison.type === 'theme' ? l.themes[raison.nom] : raison.nom)}{date && <> · <time dateTime={p.date ?? undefined}>{date}</time></>}</small>
                  <b lang={p.langue}>{titre}</b>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Attente({ libelle }: { libelle: string }) {
  return (
    <>
      <div className="carte-attente court" aria-hidden="true" />
      <div className="carte-attente court" aria-hidden="true" />
      <p className="sr-only" role="status">{libelle}</p>
    </>
  );
}
