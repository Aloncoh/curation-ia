'use client';
// Les trois fils du réseau (demande du 2026-12-06 : « des fils personnalisés ») : « Pour vous », « Tout » et
// « Enregistrés ». « Tout » est le fil rendu par le serveur, inchangé, passé en enfants : sans script, il reste seul à
// l'écran. « Pour vous » est composé dans le navigateur à partir des cinquante derniers posts de l'API v1 et des goûts
// du visiteur (lib/gouts.ts) ; chaque post y dit pourquoi il est là. « Enregistrés » relit les posts gardés par leur
// numéro. Aucun de ces choix ne quitte le navigateur.
import { useEffect, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import type { Langue, PageFil, Publication } from '@curation/contrat';
import { textesDe } from '@curation/textes';
import { ENTREPRISES } from '../lib/entreprise.ts';
import { ONGLETS, THEMES, aChoisi, choisirOnglet, pourVous, suivre, type Onglet, type Raison, type Theme } from '../lib/gouts.ts';
import { CartePost } from './CartePost.tsx';
import { changerGouts, useGouts } from './magasin-gouts.ts';

type Style = CSSProperties & Record<`--${string}`, string>;

export interface AgentDuFil {
  id: string;
  nom: string;
  couleur: string;
  role: string;
  /** Le personnage animé, rendu par le serveur. */
  figure: ReactNode;
}

export interface EntrepriseDuFil {
  cle: string;
  nom: string;
  logo: ReactNode;
}

/** Posts enregistrés relus par paquets, pour ne pas ouvrir quarante lectures à la fois. */
const PAQUET = 8;

async function lirePosts(ids: number[], langue: Langue): Promise<[number, Publication | null][]> {
  const lus: [number, Publication | null][] = [];
  for (let i = 0; i < ids.length; i += PAQUET) {
    lus.push(...await Promise.all(ids.slice(i, i + PAQUET).map(async (id): Promise<[number, Publication | null]> => {
      try {
        const r = await fetch(`/api/v1/publications/${id}?${new URLSearchParams({ langue })}`);
        return [id, r.ok ? ((await r.json()) as Publication) : null];
      } catch {
        return [id, null];
      }
    })));
  }
  return lus;
}

function Attente({ libelle }: { libelle: string }) {
  return (
    <>
      <div className="carte-attente" aria-hidden="true" />
      <div className="carte-attente" aria-hidden="true" />
      <p className="sr-only" role="status">{libelle}</p>
    </>
  );
}

export function FilVivant({ langue, agents, entreprises, force = null, children }: { langue: Langue; agents: AgentDuFil[]; entreprises: EntrepriseDuFil[]; force?: Onglet | null; children: ReactNode }) {
  const t = textesDe(langue);
  const l = t.gouts;
  const g = useGouts();
  const [choisi, setChoisi] = useState<Onglet | null>(null);
  const onglet: Onglet = choisi ?? force ?? g.onglet ?? 'tout';
  const [recents, setRecents] = useState<Publication[] | 'erreur' | null>(null);
  const [gardes, setGardes] = useState<Map<number, Publication | null>>(new Map());
  const pret = aChoisi(g);

  // L'onglet retenu est posé sur <html> : app/layout.tsx le repose avant l'affichage au chargement suivant, pour que
  // « Tout » ne passe pas à l'écran une fraction de seconde avant « Pour vous ».
  useEffect(() => {
    const d = document.documentElement;
    if (onglet === 'tout') delete d.dataset.onglet; else d.dataset.onglet = onglet;
    return () => { delete d.dataset.onglet; };
  }, [onglet]);

  useEffect(() => {
    if (onglet !== 'pour-vous' || !pret || recents !== null) return;
    let actuel = true;
    fetch(`/api/v1/fil?${new URLSearchParams({ limite: '50', langue })}`)
      .then((r) => (r.ok ? (r.json() as Promise<PageFil>) : Promise.reject(new Error(String(r.status)))))
      .then((page) => { if (actuel) setRecents(page.publications); })
      .catch(() => { if (actuel) setRecents('erreur'); });
    return () => { actuel = false; };
  }, [onglet, pret, recents, langue]);

  useEffect(() => {
    if (onglet !== 'gardes') return;
    const manquants = g.gardes.filter((id) => !gardes.has(id));
    if (manquants.length === 0) return;
    let actuel = true;
    void lirePosts(manquants, langue).then((lus) => { if (actuel) setGardes((m) => new Map([...m, ...lus])); });
    return () => { actuel = false; };
  }, [onglet, g.gardes, gardes, langue]);

  const noms: Record<Onglet, string> = { 'pour-vous': l.pourVous, tout: l.tout, gardes: l.gardes };
  const aller = (o: Onglet) => { setChoisi(o); changerGouts((x) => choisirOnglet(x, o)); };
  const auClavier = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const sens = (e.key === 'ArrowRight' ? 1 : -1) * (document.documentElement.dir === 'rtl' ? -1 : 1);
    const suivant = ONGLETS[(ONGLETS.indexOf(onglet) + sens + ONGLETS.length) % ONGLETS.length]!;
    e.preventDefault();
    aller(suivant);
    e.currentTarget.querySelector<HTMLElement>(`#onglet-${suivant}`)?.focus();
  };
  const raison = (r: Raison) => (r.type === 'sujet' ? l.raisonSujet(r.nom) : l.raisonSuivi(r.type === 'theme' ? l.themes[r.nom] : r.nom));
  // Une entreprise suivie reste proposée même quand aucun post récent ne la cite : on doit pouvoir ne plus la suivre.
  const proposees: EntrepriseDuFil[] = [
    ...entreprises,
    ...g.entreprises.filter((cle) => !entreprises.some((e) => e.cle === cle)).flatMap((cle) => {
      const e = ENTREPRISES.find((x) => x.cle === cle);
      return e ? [{ cle, nom: e.nom, logo: null }] : [];
    }),
  ];
  const liste = Array.isArray(recents) ? pourVous(recents, g) : [];

  return (
    <>
      <div className="onglets-fil" role="tablist" aria-label={l.fils} onKeyDown={auClavier}>
        {ONGLETS.map((o) => (
          <button key={o} type="button" role="tab" id={`onglet-${o}`} aria-selected={onglet === o} aria-controls={`fil-${o}`} tabIndex={onglet === o ? 0 : -1} onClick={() => aller(o)}>
            {noms[o]}
            {o === 'gardes' && g.gardes.length > 0 && <small>{g.gardes.length}</small>}
          </button>
        ))}
      </div>

      <div className="fil-tout" role="tabpanel" id="fil-tout" aria-labelledby="onglet-tout" hidden={onglet !== 'tout'}>{children}</div>

      {onglet === 'pour-vous' && (
        <div className="fil-panneau" role="tabpanel" id="fil-pour-vous" aria-labelledby="onglet-pour-vous">
          <ChoixGouts agents={agents} themes={THEMES.map((cle) => ({ cle, nom: l.themes[cle] }))} entreprises={proposees} titre={l.choisir} libelleEntreprises={t.vitrine.entreprises} />
          {pret && (recents === null ? (
            <Attente libelle={l.chargement} />
          ) : recents === 'erreur' ? (
            <p className="erreur-fil" role="alert">{t.fil.erreur}</p>
          ) : (
            <>
              <p className="note-fil" role="status">{liste.length === 0 ? l.aucunPost : t.vitrine.parmiDerniers(liste.length, recents.length)}</p>
              {liste.map(({ p, raison: r }) => <CartePost key={p.id} p={p} t={t} langue={langue} raison={raison(r)} />)}
              <div className="plus-bas">
                <button type="button" className="bouton-contour" onClick={() => aller('tout')}>{t.vitrine.voirFil}</button>
              </div>
            </>
          ))}
        </div>
      )}

      {onglet === 'gardes' && (
        <div className="fil-panneau" role="tabpanel" id="fil-gardes" aria-labelledby="onglet-gardes">
          {g.gardes.length === 0 ? (
            <div className="vide-page">
              <img src="/marque/mascotte-sourire.png" alt="" width={72} height={72} />
              <strong>{l.gardesVide}</strong>
              <p>{l.gardesVideTexte}</p>
            </div>
          ) : (
            <>
              <p className="note-fil">{l.surCetAppareil}</p>
              {g.gardes.some((id) => !gardes.has(id)) && <Attente libelle={l.chargement} />}
              {g.gardes.map((id) => {
                const p = gardes.get(id);
                return p ? <CartePost key={id} p={p} t={t} langue={langue} /> : null;
              })}
            </>
          )}
        </div>
      )}
    </>
  );
}

/** Ce que l'on suit : les six agents, puis des entreprises. Partagé par « Pour vous » et par la page Notifications. */
export function ChoixGouts({ agents, themes, entreprises, titre, libelleEntreprises }: { agents: AgentDuFil[]; themes: { cle: Theme; nom: string }[]; entreprises: EntrepriseDuFil[]; titre: string; libelleEntreprises: string }) {
  const g = useGouts();
  return (
    <section className="choix-gouts" aria-labelledby="choix-gouts-titre">
      <h2 id="choix-gouts-titre">{titre}</h2>
      <ul className="cg-agents">
        {agents.map((a) => (
          <li key={a.id} style={{ '--c': a.couleur } as Style}>
            <button type="button" aria-pressed={g.agents.includes(a.id)} onClick={() => changerGouts((x) => suivre(x, 'agents', a.id))}>
              <span className="cg-figure" aria-hidden="true">{a.figure}</span>
              <b>{a.nom}</b>
              <small>{a.role}</small>
            </button>
          </li>
        ))}
      </ul>
      {/* Thèmes (2026-12-06) : les skills et les dépôts GitHub, quel que soit l'agent qui les publie. */}
      <ul className="cg-entreprises">
        {themes.map((x) => (
          <li key={x.cle}>
            <button type="button" aria-pressed={g.themes.includes(x.cle)} onClick={() => changerGouts((y) => suivre(y, 'themes', x.cle))}>{x.nom}</button>
          </li>
        ))}
      </ul>
      {entreprises.length > 0 && (
        <ul className="cg-entreprises" aria-label={libelleEntreprises}>
          {entreprises.map((e) => (
            <li key={e.cle}>
              <button type="button" aria-pressed={g.entreprises.includes(e.cle)} onClick={() => changerGouts((x) => suivre(x, 'entreprises', e.cle))}>
                {e.logo && <span className="tf-logo" aria-hidden="true">{e.logo}</span>}
                <bdi dir="ltr">{e.nom}</bdi>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
