// /inscription : créer un compte ou se connecter, avec GitHub ou Google (ADR 0022, plan validé le 2026-12-06).
// Refaite le même jour à la demande de l'utilisateur, en trois temps :
// 1. « trop basique », « des couleurs », « montrer que c'est complet » : un écran entier, hors du cadre du réseau ;
// 2. « ajouter inscription par mail avec mot de passe », « au-dessus un agent qui tourne, puis changement avec une autre
//    mascotte » : l'e-mail avec mot de passe en tête du formulaire, et au-dessus un manège où chaque agent fait un tour
//    sur lui-même avant de laisser la place au suivant ;
// 3. « le fond doit être immergé, des mascottes agents autour doivent apparaître » : le fond est la scène — sombre,
//    plein écran, une lueur aux six couleurs qui tourne lentement — et les six agents apparaissent l'un après l'autre
//    autour du formulaire, chacun avec son nom et sa spécialité. Le panneau latéral de cartes a disparu, et avec lui le
//    dernier post de chaque agent : la page ne lit plus la base, les spécialités viennent des textes du site.
// Un bouton n'est actif que si sa voie est configurée (clés du fournisseur, ou e-mail ouvert) ; sinon la page dit
// « bientôt ». Un seul formulaire : la case des conditions vaut pour les trois voies, et la touche Entrée dans un champ
// lance « Se connecter », le premier bouton d'envoi.
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import '@fontsource-variable/google-sans-flex/index.css';
import { textesDe } from '@curation/textes';
import { LogoFournisseur, NOM_FOURNISSEUR } from '../../components/LogoFournisseur.tsx';
import { Logo, Perso } from '../../components/Personnages.tsx';
import { APRES_CONNEXION, FOURNISSEURS, LONGUEUR_MIN_MOT_DE_PASSE } from '../../lib/membres.ts';
import { fournisseursOuverts, membreConnecte, motDePasseOuvert } from '../../lib/membres-serveur.ts';
import { PERSONNAGES } from '../../lib/personnages.ts';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';
import { avecMotDePasse, continuerAvec } from './actions.ts';
import '../vitrine.css';
import '../membres.css';

type Style = CSSProperties & Record<`--${string}`, string>;

/**
 * Place de chaque agent autour du formulaire, dans l'ordre de PERSONNAGES (pairs à gauche, impairs à droite) :
 * `t` sa taille, `p` sa position dans la marge (0 côté début, 1 côté fin), `dy` un léger décalage vertical.
 * Les agents du milieu sont plus grands et plus près du formulaire, ceux du haut et du bas plus loin : de la profondeur.
 */
const PLACES: { t: string; p: string; dy: string }[] = [
  { t: '.92', p: '.2', dy: '2vh' },
  { t: '1', p: '.74', dy: '-1vh' },
  { t: '1.1', p: '.72', dy: '0vh' },
  { t: '1.06', p: '.2', dy: '1vh' },
  { t: '.96', p: '.3', dy: '-2vh' },
  { t: '.9', p: '.66', dy: '-1vh' },
];

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).inscription.titre, robots: { index: false } };
}

/**
 * Au-dessus du formulaire : un agent à la fois. Il arrive, fait un tour sur lui-même, puis laisse la place au suivant,
 * dans sa couleur (membres.css, animation insc-tour). Décor seulement : les agents sont présentés autour du formulaire.
 */
function Manege() {
  return (
    <div className="insc-manege" aria-hidden="true">
      {PERSONNAGES.map((p, i) => (
        <span key={p.id} className="manege-tour" style={{ '--c': p.couleur, '--i': String(i) } as Style}>
          <Perso p={p} i={i} />
          <b>{p.nom}</b>
        </span>
      ))}
    </div>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ erreur?: string; supprime?: string }> }) {
  if (await membreConnecte()) redirect(APRES_CONNEXION);
  const [ctx, { erreur, supprime }] = await Promise.all([contexte(), searchParams]);
  const t = textesDe(ctx.langue);
  const ouverts = fournisseursOuverts();
  const email = motDePasseOuvert();
  // `?erreur=1` : retour d'un fournisseur qui n'a pas abouti ; sinon un code de l'action e-mail (actions.ts).
  const message = erreur ? ((t.inscription.erreurs as Record<string, string>)[erreur] ?? t.inscription.erreur) : null;
  const rubriques: [string, string, string][] = [
    ['/fil', t.vitrine.reseau, PERSONNAGES[0]!.couleur],
    ['/recherche', t.commun.explorer, PERSONNAGES[1]!.couleur],
    ['/videos', t.videos.titre, PERSONNAGES[3]!.couleur],
    ['/comptes', t.commun.comptes, PERSONNAGES[4]!.couleur],
  ];
  return (
    <div className="vitrine cadre-vivant inscription-ecran">
      {/* Le fond : une lueur aux six couleurs qui tourne lentement, et des ondes qui partent du formulaire. */}
      <div className="insc-fond" aria-hidden="true">
        <i className="insc-lueur" />
        {['0', '1', '2'].map((n) => <i key={n} className="insc-onde" style={{ '--i': n } as Style} />)}
      </div>
      <main className="insc-form" id="contenu" tabIndex={-1}>
        <a className="insc-marque" href="/" aria-label={t.commun.retourAccueil}><Logo t={t} /><span dir="ltr">{t.commun.nomSite}</span></a>
        <section className="membre-carte" aria-labelledby="inscription-titre">
          <span className="insc-couleurs" aria-hidden="true">{PERSONNAGES.map((p) => <i key={p.id} style={{ background: p.couleur }} />)}</span>
          <Manege />
          <h1 id="inscription-titre">{t.inscription.titre}</h1>
          <p className="membre-intro">{t.inscription.intro}</p>
          {supprime && <p className="membre-avis" role="status">{t.inscription.supprime}</p>}
          {message && <p className="membre-avis alerte" role="alert">{message}</p>}
          <form className="membre-form">
            <label className="membre-champ">
              <span>{t.inscription.email}</span>
              <input type="email" name="email" autoComplete="email" inputMode="email" dir="ltr" required disabled={!email} />
            </label>
            <label className="membre-champ">
              <span>{t.inscription.motDePasse}</span>
              <input type="password" name="motdepasse" autoComplete="current-password" dir="ltr" required disabled={!email} />
              <small>{t.inscription.motDePasseAide(LONGUEUR_MIN_MOT_DE_PASSE)}</small>
            </label>
            <label className="membre-case">
              <input type="checkbox" name="conditions" value="oui" />
              <span>{t.inscription.conditions} <a href="/legal/cgu">{t.inscription.conditionsLien}</a></span>
            </label>
            <div className="membre-actions">
              <button className="membre-bouton" type="submit" formAction={avecMotDePasse.bind(null, 'connecter')} disabled={!email}>{t.inscription.connecter}</button>
              <button className="membre-bouton plein" type="submit" formAction={avecMotDePasse.bind(null, 'creer')} disabled={!email}>{t.inscription.creer}</button>
            </div>
            {!email && <p className="membre-note" role="status">{t.vitrine.bientot}</p>}
            <p className="insc-ou"><span>{t.inscription.ou}</span></p>
            {FOURNISSEURS.map((f) => (
              <button key={f} className="membre-fournisseur" type="submit" formAction={continuerAvec.bind(null, f)} formNoValidate disabled={!ouverts.includes(f)}>
                <LogoFournisseur fournisseur={f} />
                <span>{t.inscription.continuerAvec(NOM_FOURNISSEUR[f])}</span>
              </button>
            ))}
            {ouverts.length === 0 && <p className="membre-note" role="status">{t.vitrine.bientot}</p>}
            <p className="membre-note">{t.inscription.dejaMembre}</p>
          </form>
          <p className="membre-note">{t.inscription.donnees} <a href="/legal/confidentialite">{t.inscription.confidentialite}</a></p>
          <a className="membre-sans" href="/fil">{t.inscription.sansCompte} <span aria-hidden="true" className="fleche-sens">→</span></a>
        </section>
        <nav className="insc-rubriques" aria-label={t.commun.navigation}>
          {rubriques.map(([href, nom, couleur]) => <a key={href} href={href} style={{ '--c': couleur } as Style}>{nom}</a>)}
        </nav>
      </main>
      {/* Les six agents autour du formulaire : trois de chaque côté sur ordinateur, trois au-dessus et trois dessous sur
          téléphone (membres.css). Chacun mène à sa page. */}
      <aside className="insc-autour" aria-label={t.vitrine.lesSix}>
        {(['gauche', 'droite'] as const).map((cote, k) => (
          <ul key={cote} className={cote}>
            {PERSONNAGES.map((p, i) => {
              if (i % 2 !== k) return null;
              const place = PLACES[i]!;
              const specialite = t.comptes[p.id]?.specialite;
              return (
                <li key={p.id} style={{ '--c': p.couleur, '--o': String(i), '--t': place.t, '--p': place.p, '--dy': place.dy } as Style}>
                  <a className="autour-agent" href={`/comptes/${p.id}`}>
                    <Perso p={p} i={i} />
                    <b>{p.nom}</b>
                    {specialite && <small dir="auto">{specialite}</small>}
                  </a>
                </li>
              );
            })}
          </ul>
        ))}
      </aside>
    </div>
  );
}
