'use client';
// Défilement de l'accueil (demande de l'utilisateur du 2026-12-01 : « les mêmes défilements » que raphaaa.fr, repris
// comme mécanique seulement — ni ses textes, ni ses images, ni son code) :
//  - glissement amorti de la page (Lenis 1.3.29, licence MIT, options lues dans son README le 2026-12-01) ;
//  - grandes cartes qui arrivent couchées puis se redressent ([data-entree] reçoit --e, l'entrée, et --s, la sortie,
//    entre 0 et 1 ; les transformations sont dans defilement.css) ;
//  - scène qui reste fixe pendant que sa phrase s'allume mot par mot ([data-scene] reçoit --p entre 0 et 1) ;
//  - bande de cartes qui glisse un peu plus vite que la page ([data-glisse] reçoit --y, en pixels) ;
//  - quai de navigation : le lien de la section à l'écran est marqué aria-current.
// Sans script, ou si l'appareil ou les Réglages demandent moins de mouvement, rien de tout cela ne s'installe : la page
// reste lisible, tout est affiché à plat (la classe « defilement » sur <html> n'est posée qu'ici).
import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const borne = (x: number) => Math.min(1, Math.max(0, x));

export function Defilement() {
  useEffect(() => {
    const racine = document.querySelector<HTMLElement>('.vitrine.pomme');
    const html = document.documentElement;
    if (!racine) return;

    // Quai : indépendant du mouvement, il ne fait que marquer la section visible.
    const liens = [...racine.querySelectorAll<HTMLAnchorElement>('.quai a[href^="#"]')];
    const sections = liens.flatMap((a) => {
      const cible = document.getElementById(a.hash.slice(1));
      return cible ? [{ a, cible }] : [];
    });
    const marquer = () => {
      const milieu = innerHeight / 2;
      let courant = sections[0]?.a ?? null;
      for (const { a, cible } of sections) if (cible.getBoundingClientRect().top <= milieu) courant = a;
      for (const a of liens) {
        if (a === courant) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      }
    };

    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('mouvement-reduit');
    if (calme) {
      marquer();
      addEventListener('scroll', marquer, { passive: true });
      return () => removeEventListener('scroll', marquer);
    }

    html.classList.add('defilement');
    const lenis = new Lenis({ autoRaf: true, anchors: true });
    const cartes = [...racine.querySelectorAll<HTMLElement>('[data-entree]')];
    const scenes = [...racine.querySelectorAll<HTMLElement>('[data-scene]')];
    const glisses = [...racine.querySelectorAll<HTMLElement>('[data-glisse]')];

    let attente = 0;
    const mesurer = () => {
      attente = 0;
      const h = innerHeight;
      // L'élément mesuré n'est jamais transformé : c'est son contenu qui bouge, donc sa place reste celle de la mise en page.
      for (const c of cartes) {
        const r = c.getBoundingClientRect();
        if (r.bottom < -h || r.top > 2 * h) continue;
        c.style.setProperty('--e', borne((h - r.top) / (h * 0.62)).toFixed(3));
        c.style.setProperty('--s', borne(-r.top / Math.max(1, r.height)).toFixed(3));
      }
      for (const s of scenes) {
        const r = s.getBoundingClientRect();
        s.style.setProperty('--p', borne(-r.top / Math.max(1, r.height - h)).toFixed(3));
      }
      for (const g of glisses) {
        const r = g.getBoundingClientRect();
        if (r.bottom < 0 || r.top > h) continue;
        g.style.setProperty('--y', (h - r.top).toFixed(0));
      }
      marquer();
    };
    const planifier = () => { attente ||= requestAnimationFrame(mesurer); };
    lenis.on('scroll', planifier);
    addEventListener('resize', planifier);
    mesurer();

    return () => {
      cancelAnimationFrame(attente);
      removeEventListener('resize', planifier);
      lenis.destroy();
      html.classList.remove('defilement');
    };
  }, []);
  return null;
}
