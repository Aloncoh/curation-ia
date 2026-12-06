'use client';
// « Vos choix », dans Réglages (2026-12-06, étape 7) : ce que le navigateur garde depuis les fils personnalisés
// (lib/gouts.ts) — agents et entreprises suivis, nombre de posts aimés et enregistrés — avec de quoi ne plus suivre et
// tout effacer. L'effacement demande une confirmation, puis retire la clé du navigateur. Rien ne vient du serveur.
import { useState, type CSSProperties } from 'react';
import type { Langue } from '@curation/contrat';
import { textesDe } from '@curation/textes';
import { ENTREPRISES } from '../lib/entreprise.ts';
import { GOUTS_VIDES, choisirOnglet } from '../lib/gouts.ts';
import { PERSONNAGES } from '../lib/personnages.ts';
import { BoutonSuivre } from './Gouts.tsx';
import { changerGouts, useGouts } from './magasin-gouts.ts';

type Style = CSSProperties & Record<`--${string}`, string>;

export function VosChoix({ langue }: { langue: Langue }) {
  const t = textesDe(langue);
  const l = t.gouts;
  const g = useGouts();
  const [etape, setEtape] = useState<'repos' | 'confirmer' | 'efface'>('repos');
  const libelles = { suivre: t.vitrine.suivre, suivi: l.suivi };
  const agents = g.agents.flatMap((id) => PERSONNAGES.filter((p) => p.id === id));
  const entreprises = g.entreprises.flatMap((cle) => ENTREPRISES.filter((e) => e.cle === cle));
  const vide = agents.length === 0 && entreprises.length === 0 && g.themes.length === 0 && g.aimes.length === 0 && g.gardes.length === 0;
  if (vide) {
    return (
      <>
        <p role="status">{etape === 'efface' ? l.efface : l.rienGarde}</p>
        <p className="reglage-note">{t.reglages.preferencesNote}</p>
      </>
    );
  }
  return (
    <>
      {agents.length > 0 && (
        <div className="reglage reglage-bloc">
          <span className="reglage-nom">{l.agentsSuivis}</span>
          <ul className="choix-suivis">
            {agents.map((p) => (
              <li key={p.id} style={{ '--c': p.couleur } as Style}>
                <img src={`/marque/agent-${p.id}.png`} alt="" width={32} height={32} />
                <a href={`/comptes/${p.id}`}>{p.nom}</a>
                <BoutonSuivre type="agents" cle={p.id} nom={p.nom} l={libelles} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {entreprises.length > 0 && (
        <div className="reglage reglage-bloc">
          <span className="reglage-nom">{l.entreprisesSuivies}</span>
          <ul className="choix-suivis">
            {entreprises.map((e) => (
              <li key={e.cle}>
                <a href={`/fil?entreprise=${e.cle}`}><bdi dir="ltr">{e.nom}</bdi></a>
                <BoutonSuivre type="entreprises" cle={e.cle} nom={e.nom} l={libelles} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {g.themes.length > 0 && (
        <div className="reglage reglage-bloc">
          <span className="reglage-nom">{l.themesSuivis}</span>
          <ul className="choix-suivis">
            {g.themes.map((cle) => (
              <li key={cle}>
                <a href="/fil">{l.themes[cle]}</a>
                <BoutonSuivre type="themes" cle={cle} nom={l.themes[cle]} l={libelles} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="reglage">
        <span className="reglage-nom">{l.postsAimes(g.aimes.length)}</span>
      </div>
      <div className="reglage">
        <span className="reglage-nom">{l.postsGardes(g.gardes.length)}</span>
        {g.gardes.length > 0 && <a className="lien" href="/fil" onClick={() => changerGouts((x) => choisirOnglet(x, 'gardes'))}>{l.voirGardes}</a>}
      </div>
      <div className="reglage">
        {etape === 'confirmer' ? (
          <div className="choix-deux" role="group" aria-label={l.toutEffacer}>
            <button type="button" className="effacer-oui" onClick={() => { changerGouts(() => GOUTS_VIDES); setEtape('efface'); }}>{l.confirmerEffacer}</button>
            <button type="button" onClick={() => setEtape('repos')}>{l.annuler}</button>
          </div>
        ) : (
          <button type="button" className="bouton-contour" onClick={() => setEtape('confirmer')}>{l.toutEffacer}</button>
        )}
      </div>
      <p className="reglage-note">{t.reglages.preferencesNote}</p>
    </>
  );
}
