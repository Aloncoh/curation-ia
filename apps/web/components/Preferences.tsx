'use client';
// Préférences d'affichage de la page Réglages (2026-11-07) : animations réduites, grande taille de texte, police facile à
// lire. Gardées dans ce navigateur seulement (localStorage), appliquées par des classes sur <html> ; app/layout.tsx les
// pose avant l'affichage pour éviter un saut. Rien n'est envoyé au serveur.
// Depuis le 2026-12-06 (étape 7 du réseau), l'affichage du réseau se choisit aussi ici : Système, Clair ou Sombre.
// Clair est le défaut et ne garde rien ; les deux autres choix sont gardés sous `curation-affichage`, et la classe
// `reseau-sombre` de <html> porte le thème (app/sombre.css).
import { useEffect, useState } from 'react';

type Cle = 'curation-animations' | 'curation-taille' | 'curation-police';
const CLASSE: Record<Cle, [string, string]> = {
  'curation-animations': ['reduites', 'mouvement-reduit'],
  'curation-taille': ['grande', 'texte-grand'],
  'curation-police': ['lisible', 'police-lisible'],
};

const CLE_AFFICHAGE = 'curation-affichage';
type Affichage = 'systeme' | 'sombre' | null;

function lire(cle: string): string | null {
  try { return localStorage.getItem(cle); } catch { return null; }
}

function garder(cle: string, valeur: string | null) {
  try { if (valeur) localStorage.setItem(cle, valeur); else localStorage.removeItem(cle); } catch { /* stockage indisponible */ }
}

function ecrire(cle: Cle, valeur: string | null) {
  garder(cle, valeur);
  document.documentElement.classList.toggle(CLASSE[cle][1], valeur === CLASSE[cle][0]);
}

/** Même règle que le script de app/layout.tsx : sombre si choisi, ou si « Système » et que l'appareil est en sombre. */
function ecrireAffichage(valeur: Affichage) {
  garder(CLE_AFFICHAGE, valeur);
  document.documentElement.classList.toggle('reseau-sombre', valeur === 'sombre' || (valeur === 'systeme' && matchMedia('(prefers-color-scheme: dark)').matches));
}

export interface LibellesPreferences {
  affichage: string;
  systeme: string;
  clair: string;
  sombre: string;
  affichageNote: string;
  animations: string;
  normales: string;
  reduites: string;
  texte: string;
  normale: string;
  grande: string;
  policeLisible: string;
  note: string;
}

export function Preferences({ l }: { l: LibellesPreferences }) {
  const [etat, setEtat] = useState<Record<Cle, string | null>>({ 'curation-animations': null, 'curation-taille': null, 'curation-police': null });
  const [affichage, setAffichage] = useState<Affichage>(null);
  useEffect(() => {
    setEtat({ 'curation-animations': lire('curation-animations'), 'curation-taille': lire('curation-taille'), 'curation-police': lire('curation-police') });
    const a = lire(CLE_AFFICHAGE);
    setAffichage(a === 'systeme' || a === 'sombre' ? a : null);
  }, []);
  const choisir = (cle: Cle, valeur: string | null) => { ecrire(cle, valeur); setEtat((e) => ({ ...e, [cle]: valeur })); };
  const afficher = (valeur: Affichage) => { ecrireAffichage(valeur); setAffichage(valeur); };
  const deux = (cle: Cle, titre: string, a: string, b: string) => (
    <div className="reglage">
      <span className="reglage-nom">{titre}</span>
      <div className="choix-deux" role="group" aria-label={titre}>
        <button type="button" aria-pressed={etat[cle] !== CLASSE[cle][0]} onClick={() => choisir(cle, null)}>{a}</button>
        <button type="button" aria-pressed={etat[cle] === CLASSE[cle][0]} onClick={() => choisir(cle, CLASSE[cle][0])}>{b}</button>
      </div>
    </div>
  );
  return (
    <>
      <div className="reglage">
        <span className="reglage-nom">{l.affichage}</span>
        <div className="choix-deux" role="group" aria-label={l.affichage}>
          <button type="button" aria-pressed={affichage === 'systeme'} onClick={() => afficher('systeme')}>{l.systeme}</button>
          <button type="button" aria-pressed={affichage === null} onClick={() => afficher(null)}>{l.clair}</button>
          <button type="button" aria-pressed={affichage === 'sombre'} onClick={() => afficher('sombre')}>{l.sombre}</button>
        </div>
      </div>
      <p className="reglage-note">{l.affichageNote}</p>
      {deux('curation-animations', l.animations, l.normales, l.reduites)}
      {deux('curation-taille', l.texte, l.normale, l.grande)}
      <label className="reglage reglage-case">
        <span className="reglage-nom">{l.policeLisible}</span>
        <input type="checkbox" checked={etat['curation-police'] === 'lisible'} onChange={(e) => choisir('curation-police', e.target.checked ? 'lisible' : null)} />
      </label>
      <p className="reglage-note">{l.note}</p>
    </>
  );
}
