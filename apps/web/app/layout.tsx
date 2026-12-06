// Mise en page racine : langue et sens d'écriture de la page entière (`lang`, `dir="rtl"` en hébreu), polices, thème.
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/recursive';
import '@fontsource-variable/atkinson-hyperlegible-next';
import { sensDe, textesDe } from '@curation/textes';
import { langueDeLaRequete } from '../lib/serveur.ts';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = textesDe(await langueDeLaRequete());
  return {
    title: { default: t.commun.nomSite, template: `%s · ${t.commun.nomSite}` },
    description: t.commun.descriptionSite,
    applicationName: t.commun.nomSite,
    appleWebApp: { capable: true, title: t.commun.nomSite, statusBarStyle: 'default' },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fdfcfa' },
    { media: '(prefers-color-scheme: dark)', color: '#121116' },
  ],
};

const REGLES_PREPARATION = JSON.stringify({
  prerender: [{ source: 'document', where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/api/*' } }, { not: { href_matches: '/marque/*' } }, { not: { href_matches: '/medias/*' } }] }, eagerness: 'moderate' }],
});

export default async function Racine({ children }: { children: ReactNode }) {
  const langue = await langueDeLaRequete();
  const t = textesDe(langue);
  return (
    <html lang={langue} dir={sensDe(langue)} suppressHydrationWarning>
      <body>
        {/* Préférences d'affichage choisies dans Réglages (Preferences.tsx), posées avant l'affichage pour éviter un saut ;
            de même l'onglet du fil retenu par le visiteur (FilVivant.tsx), lu dans ses goûts (lib/gouts.ts). */}
        <script dangerouslySetInnerHTML={{ __html: "try{var d=document.documentElement;d.classList.add('js');var s=localStorage;if(s.getItem('curation-animations')==='reduites')d.classList.add('mouvement-reduit');if(s.getItem('curation-taille')==='grande')d.classList.add('texte-grand');if(s.getItem('curation-police')==='lisible')d.classList.add('police-lisible');var m=matchMedia('(prefers-color-scheme: dark)'),f=function(){var a=s.getItem('curation-affichage');d.classList.toggle('reseau-sombre',a==='sombre'||(a==='systeme'&&m.matches))};f();m.addEventListener('change',f);var g=s.getItem('curation-gouts');if(g&&location.pathname==='/fil'&&location.search.indexOf('entreprise=')<0){var o=JSON.parse(g).onglet;if(o==='pour-vous'||o==='gardes')d.dataset.onglet=o}}catch(e){}" }} />
        {/* Page suivante préparée dès le survol d'un lien (ou l'appui sur mobile) : le clic l'affiche aussitôt au lieu
            d'attendre le serveur (navigateurs Chromium ; ailleurs, sans effet). Lecture seule : aucune page GET ne modifie. */}
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: REGLES_PREPARATION }} />
        <a className="lien-evitement" href="#contenu">{t.commun.allerAuContenu}</a>
        {children}
      </body>
    </html>
  );
}
