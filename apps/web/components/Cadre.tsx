// Le réseau social (refait le 2026-11-06, demandes de l'utilisateur : « home, explorer, notifications… tout la même
// page », « ça doit être un écran », sans fond blanc autour) : une application plein écran. Depuis le 2026-11-18, son
// style reprend celui de l'application mobile (fond lilas clair, cartes teintées par agent, police Google Sans Flex,
// app/vitrine.css) ; plus de particules ni de curseur. À gauche le logo, la recherche, les rubriques, les six agents et la
// langue ; en haut la recherche et « Créer un compte » ; au centre le contenu de la page. En hébreu, tout passe de droite à gauche.
import type { CSSProperties, ReactNode } from 'react';
import '@fontsource-variable/recursive/full.css';
import '@fontsource-variable/google-sans-flex/index.css';
import { LANGUES, NOMS_LANGUES, sensDe, textesDe, type Langue } from '@curation/textes';
import { conversationsNonLues } from '../../../src/membres/messages.ts';
import { bases, messagerieOuverte } from '../lib/messagerie.ts';
import { choisirLangue } from '../app/actions.ts';
import { membreDuCadre, socialOuvert } from '../lib/membres-serveur.ts';
import { ID_CONFIG_SOCIAL } from './magasin-social.ts';
import { PERSONNAGES } from '../lib/personnages.ts';
import { base } from '../lib/serveur.ts';
import { BoutonSuivre } from './Gouts.tsx';
import { Icone, type NomIcone } from './Icone.tsx';
import { PastilleNotifications } from './Notifications.tsx';
import { Logo } from './Personnages.tsx';
import { PiedDePage } from './PiedDePage.tsx';
import { Vitrine } from './Vitrine.tsx';
import '../app/vitrine.css';
import '../app/actus.css';
import '../app/gouts.css';
import '../app/sombre.css';
import '../app/social.css';

export type Rubrique = 'accueil' | 'explorer' | 'recherche' | 'notifications' | 'messages' | 'reels' | 'videos' | 'comptes' | 'communaute' | 'profil' | 'reglages' | null;

type Style = CSSProperties & Record<`--${string}`, string>;

export function ChoixLangue({ langue }: { langue: Langue }) {
  const t = textesDe(langue);
  return (
    <form action={choisirLangue} className="choix-langue" aria-label={t.langues.choisir}>
      {LANGUES.map((l) => (
        <button key={l} type="submit" name="langue" value={l} aria-pressed={l === langue} lang={l} dir={sensDe(l)}>{NOMS_LANGUES[l]}</button>
      ))}
    </form>
  );
}

export async function Cadre({ langue, rubrique, requete = '', large = false, children }: { langue: Langue; rubrique: Rubrique; requete?: string; large?: boolean; children: ReactNode }) {
  const t = textesDe(langue);
  // Membre connecté (ADR 0022) : `null` tant que la connexion n'est pas configurée ou sans cookie de session.
  const membre = await membreDuCadre();
  // Messages privés non lus (ADR 0028). Une lecture manquée ne doit pas empêcher la page de s'afficher.
  const nonLus = membre && messagerieOuverte() ? await bases().then((b) => conversationsNonLues(b, membre.id)).catch(() => 0) : 0;
  // Activité des membres (ADR 0026) : mode et libellés posés une fois dans la page pour les composants du navigateur.
  // Rien n'est posé tant que les comptes sont fermés : ces composants gardent alors leur état d'avant.
  const social = socialOuvert() ? JSON.stringify({ mode: membre ? 'membre' : 'visiteur', l: t.social }).replace(/</g, '\\u003c') : null;
  // Sur téléphone (demande du 2026-12-22), les rubriques principales sont en bas de l'écran, sous le pouce, comme dans
  // l'application ; Notifications et Vidéos passent en haut, à côté des réglages. `ordi` et `tel` disent où un lien se voit.
  const lien = (href: string, nom: NomIcone, libelle: string, cle: Rubrique, ou: '' | ' ordi' | ' tel' = '') => (
    <a key={href + ou} className={`ligne${ou}`} href={href} aria-current={rubrique === cle ? 'page' : undefined}>
      <span className="icone-rond"><Icone nom={nom} taille={20} /></span>
      <b>{libelle}</b>
      {/* Nouveautés des agents et entreprises suivis (2026-12-06) : comptées dans le navigateur, sans compte. */}
      {cle === 'notifications' && <PastilleNotifications langue={langue} />}
      {cle === 'messages' && nonLus > 0 && <span className="pastille">{nonLus}</span>}
    </a>
  );
  return (
    <div className="vitrine cadre-vivant">
      {social && <script type="application/json" id={ID_CONFIG_SOCIAL} dangerouslySetInnerHTML={{ __html: social }} />}
      <div className="cadre-app">
        <aside className="cote" aria-label={t.commun.navigation}>
          <a className="marque-app" href="/" aria-label={`${t.commun.nomSite}, ${t.vitrine.titre}`}>
            <Logo t={t} /><span dir="ltr">Orvyx</span>
          </a>
          <nav className="liste" aria-label={t.commun.navigationPrincipale}>
            {lien('/fil', 'accueil', t.vitrine.reseau, 'accueil')}
            {lien('/recherche', 'explorer', t.commun.rechercher, 'recherche')}
            {lien('/notifications', 'notifications', t.commun.notifications, 'notifications', ' ordi')}
            {lien('/messages', 'messages', t.commun.messages, 'messages')}
            {lien('/videos', 'reels', t.videos.titre, 'videos', social ? ' ordi' : '')}
            {social && lien('/communaute', 'comptes', t.social.communaute, 'communaute')}
            {lien('/profil', 'profil', t.commun.profil, 'profil')}
          </nav>
          <nav className="liste bas" aria-label={t.reglages.titre}>
            {social && lien('/videos', 'reels', t.videos.titre, 'videos', ' tel')}
            {lien('/notifications', 'notifications', t.commun.notifications, 'notifications', ' tel')}
            {lien('/reglages', 'reglages', t.reglages.titre, 'reglages')}
          </nav>
        </aside>
        <div className="cadre-main">
          <main className={`contenu-page${large ? ' large' : ''}`} id="contenu" tabIndex={-1}>{children}</main>
        </div>
        <aside className="colonne-droite" aria-label={t.commun.comptesASuivre}>
          <section className="encart-rejoindre">
            {membre ? (
              <>
                <h2 dir="auto">{membre.nom}</h2>
                <p>{t.social.communauteTexte}</p>
                <a className="cadre-compte" href="/communaute/ecrire">{t.social.ecrire}</a>
              </>
            ) : (
              <>
                <h2>{t.vitrine.rejoindre}</h2>
                <p>{t.vitrine.rejoindreTexte}</p>
                <a className="cadre-compte" href="/inscription">{t.vitrine.creerCompte}</a>
              </>
            )}
            <p className="info" aria-live="polite" />
          </section>
          <section className="encart-agents">
            <h2>{t.vitrine.lesSix}</h2>
            <ul>
              {PERSONNAGES.map((p) => (
                <li key={p.id} style={{ '--c': p.couleur } as Style}>
                  <a href={`/comptes/${p.id}`}>
                    <img src={`/marque/agent-${p.id}.png`} alt="" width={40} height={40} />
                    <span><b>{p.nom}</b><small><bdi dir="ltr">@{p.id}</bdi> {t.commun.marqueIA}</small><small className="role">{t.vitrine.roles[p.id]}</small></span>
                  </a>
                  {/* « Suivre » fonctionne sans compte depuis le 2026-12-06 : gardé dans le navigateur (Gouts.tsx). */}
                  <BoutonSuivre type="agents" cle={p.id} nom={p.nom} l={{ suivre: t.vitrine.suivre, suivi: t.gouts.suivi }} />
                </li>
              ))}
            </ul>
          </section>
          <PiedDePage langue={langue} variante="colonne" />
        </aside>
      </div>
      <Vitrine bientot={t.vitrine.bientot} />
    </div>
  );
}

export function Vide({ titre, texte }: { titre: string; texte?: string | null }) {
  return (
    <div className="vide-page">
      <img src="/marque/mascotte-sourire.png" alt="" width={72} height={72} />
      <strong>{titre}</strong>
      {texte ? <p>{texte}</p> : null}
    </div>
  );
}

export function BarreRetour({ titre, langue }: { titre: string; langue: Langue }) {
  const t = textesDe(langue);
  return (
    <div className="barre-retour">
      <a href="/fil" aria-label={t.commun.retourAccueil}><Icone nom="retour" taille={20} className="icone-sens" /></a>
      <h1>{titre}</h1>
    </div>
  );
}
