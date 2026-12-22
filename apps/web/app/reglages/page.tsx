// Réglages (plan validé le 2026-11-06, étape 7 ; demande du 2026-11-07 : « Réglages » remplace le choix de la langue dans
// le menu ; étape reprise le 2026-12-06, plan validé : « Oui, lance »). Votre compte : le compte du membre connecté,
// sinon en attente des comptes ; Vos choix : ce que le navigateur garde des fils personnalisés (VosChoix.tsx) ; Sécurité
// et Notifications attendent les comptes ; Système : langue (cookie), affichage clair, sombre ou comme le système,
// animations, texte (préférences du navigateur) et cookies ; Centre d'aide : bientôt, texte dicté par l'utilisateur.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { Cadre, ChoixLangue } from '../../components/Cadre.tsx';
import { PiedDePage } from '../../components/PiedDePage.tsx';
import { Preferences } from '../../components/Preferences.tsx';
import { VosChoix } from '../../components/VosChoix.tsx';
import { membreDuCadre } from '../../lib/membres-serveur.ts';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).reglages.titre };
}

export default async function Reglages() {
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  const r = t.reglages;
  // Membre connecté (ADR 0022) : `null` tant que la connexion n'est pas configurée ou sans session.
  const membre = await membreDuCadre();
  const enAttente = (id: string, titre: string, texte: string) => (
    <section className="reglages-carte" aria-labelledby={`r-${id}`}>
      <h2 id={`r-${id}`}>{titre}</h2>
      <p>{texte}</p>
      <p className="reglage-note">{r.avecCompte}</p>
    </section>
  );
  return (
    <Cadre langue={ctx.langue} rubrique="reglages">
      <h1 className="titre-page">{r.titre}</h1>
      {membre ? (
        <section className="reglages-carte" aria-labelledby="r-compte">
          <h2 id="r-compte">{r.compte}</h2>
          <div className="reglage">
            <span className="reglage-nom" dir="auto">{membre.nom}</span>
            <a className="lien" href="/profil?modifier=1">{t.membre.titre}</a>
          </div>
        </section>
      ) : enAttente('compte', r.compte, r.compteTexte)}
      <section className="reglages-carte" aria-labelledby="r-choix">
        <h2 id="r-choix">{t.gouts.vosChoix}</h2>
        <VosChoix langue={ctx.langue} />
      </section>
      {enAttente('securite', r.securite, r.securiteTexte)}
      {enAttente('notifications', r.notifications, r.notificationsTexte)}
      <section className="reglages-carte" aria-labelledby="r-systeme">
        <h2 id="r-systeme">{r.systeme}</h2>
        <div className="reglage">
          <span className="reglage-nom">{r.langue}</span>
          <ChoixLangue langue={ctx.langue} />
        </div>
        <Preferences l={{ affichage: r.affichage, systeme: r.affichageOptions.systeme, clair: r.affichageOptions.clair, sombre: r.affichageOptions.sombre, affichageNote: r.affichageNote, animations: r.animations, normales: r.animationsOptions.normales, reduites: r.animationsOptions.reduites, texte: r.texte, normale: r.tailleOptions.normale, grande: r.tailleOptions.grande, policeLisible: r.policeLisible, note: r.preferencesNote }} />
        <div className="reglage reglage-bloc">
          <span className="reglage-nom">{r.cookies}</span>
          <p>{r.cookiesTexte}</p>
          <p><a href="/legal/cookies">{r.cookiesLien}</a></p>
        </div>
      </section>
      <section className="reglages-carte" aria-labelledby="r-aide">
        <h2 id="r-aide">{r.aide}</h2>
        <p>{r.aideTexte}</p>
      </section>
      {/* Sur téléphone, la colonne de droite (et son pied de page) est masquée : les liens légaux sont repris ici. */}
      <PiedDePage langue={ctx.langue} variante="etroit" />
    </Cadre>
  );
}
