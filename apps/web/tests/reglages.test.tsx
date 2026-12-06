// Réglages (étape 7 du réseau, 2026-12-06) : le thème sombre redéfinit chaque variable du réseau, le script d'avant
// affichage et le réglage appliquent la même règle, et « Vos choix » s'affiche sans navigateur.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LANGUES, textesDe } from '@curation/textes';
import { VosChoix } from '../components/VosChoix.tsx';

const lire = (chemin: string) => readFileSync(fileURLToPath(new URL(chemin, import.meta.url)), 'utf8');
const variables = (css: string) => new Set(css.match(/--f-[a-z]+(?=:)/g) ?? []);

describe('thème sombre du réseau', () => {
  const vitrine = lire('../app/vitrine.css');
  const sombre = lire('../app/sombre.css');
  // La portée du réseau dans vitrine.css ; ce qui précède habille l'accueil, qui reste en clair.
  const reseau = vitrine.slice(vitrine.indexOf('.vitrine.cadre-vivant {'), vitrine.indexOf('html.mouvement-reduit'));

  it('redéfinit toutes les variables de couleur du réseau', () => {
    const claires = variables(reseau);
    const sombres = variables(sombre);
    expect(claires.size).toBeGreaterThan(10);
    expect([...claires].filter((v) => !sombres.has(v))).toEqual([]);
  });

  it('ne laisse plus de blanc ni de noir en dur sur les surfaces du réseau', () => {
    expect(reseau.length).toBeGreaterThan(5000);
    expect(reseau).not.toMatch(/background: #fff\b/);
    expect(reseau).not.toMatch(/background: #000\b/);
  });

  it('épargne la page d’inscription, qui garde son apparence', () => {
    for (const regle of sombre.match(/^html\.reseau-sombre[^{]*\{/gm) ?? []) expect(regle).toContain(':not(.inscription-ecran)');
  });

  it('applique la même règle avant l’affichage et dans le réglage', () => {
    const regle = /a ?=== ?'sombre' ?\|\| ?\(a ?=== ?'systeme' ?&& ?m\.matches\)/;
    expect(lire('../app/layout.tsx')).toMatch(regle);
    const reglage = lire('../components/Preferences.tsx');
    expect(reglage).toContain("valeur === 'sombre' || (valeur === 'systeme' && matchMedia('(prefers-color-scheme: dark)').matches)");
    for (const source of [lire('../app/layout.tsx'), reglage]) {
      expect(source).toContain('curation-affichage');
      expect(source).toContain("'reseau-sombre'");
    }
  });
});

describe('« Vos choix »', () => {
  it('dit que rien n’est gardé tant que le visiteur n’a rien choisi, dans les trois langues', () => {
    for (const langue of LANGUES) {
      const t = textesDe(langue);
      const html = renderToStaticMarkup(<VosChoix langue={langue} />);
      expect(html).toContain(t.gouts.rienGarde);
      expect(html).not.toContain(t.gouts.toutEffacer);
    }
  });

  it('accorde les nombres de posts', () => {
    const l = textesDe('fr').gouts;
    expect([0, 1, 4].map(l.postsAimes)).toEqual(['Aucun post aimé', '1 post aimé', '4 posts aimés']);
    expect([0, 1, 4].map(l.postsGardes)).toEqual(['Aucun post enregistré', '1 post enregistré', '4 posts enregistrés']);
  });
});
