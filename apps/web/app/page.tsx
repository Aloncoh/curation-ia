// Ajout du 2026-12-06 (demande de l'utilisateur : « je veux que tu ajoutes là l'actualité vidéo ») : sous la bande de
// posts, les quatre dernières vidéos des chaînes suivies, une par chaîne, avec un lien vers la rubrique /videos. Le reste
// de la page est celui du 2026-12-01 : l'allègement essayé le 2026-12-04 n'a pas été retenu sur ordinateur (« je
// préférais avant »). Sur téléphone (≤ 860 px), il l'est (« pour mobile j'aimais la version que tu m'as proposée ») : top
// des 24 heures sous le titre, vidéos, agents en grille ; ni bande, ni rubans, ni scène fixe, ni fond animé, ni glissement
// amorti (pomme.css pour l'affichage, Defilement.tsx et Vitrine.tsx pour les scripts).
// Refonte du 2026-12-01 (demande de l'utilisateur, d'après raphaaa.fr : « les mêmes défilements, squircles, iPhone ») :
// glissement amorti, bande de vrais posts qui défile sous le titre, rubans croisés des sujets, les six agents en grandes
// cartes sombres qui se redressent en arrivant, phrase du site qui s'allume mot par mot dans une scène fixe, panneau
// final, quai de navigation sur le côté, coins en squircle (Defilement.tsx, defilement.css). Seule la mécanique est
// reprise : textes, données et identité restent ceux du projet. L'ordre : titre, bande, rubans, agents, widgets, phrase,
// iPhone, relevés, invitation.
// Habillage du 2026-11-17 : style du site d'Apple aux couleurs du projet (pomme.css), accroche qui se réécrit comme dans
// ChatGPT (AccrocheEcrite.tsx), personnages sous les boutons.
// Accueil (plan validé par l'utilisateur le 2026-11-06, étape 2 ; refait le même jour en « rédaction vivante » : la
// première version faisait trop « modèle de site ») : à gauche le titre, l'accroche, la rangée des six personnages et
// l'inscription ; puis un iPhone dont l'écran fait défiler les derniers posts du fil
// (2026-11-17 : il remplace la fenêtre façon Mac ; l'application n'est pas sur l'App Store, la page dit « Bientôt ») ; puis chaque agent, ce qu'il couvre, sa spécialité et ses trois
// derniers posts en exemples (lus en direct par l'API v1), en grille de 4 ; enfin le relevé horodaté du post le plus
// rapide mesuré depuis l'annonce, et pour Repo et Mova le plus rapide du repérage au fil. Le fil est à /fil. Thème clair seulement pour l'instant ; les animations (Vitrine.tsx) s'arrêtent si l'appareil demande
// moins de mouvement.
import type { Metadata } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import '@fontsource-variable/recursive/full.css';
import { LOCALE_INTL, textesDe, type Langue, type Textes } from '@curation/textes';
import type { Publication } from '../../../packages/contrat/src/index.ts';
import { compte, fil, releveDuRepere, relevesRapides } from '../lib/lectures.ts';
import { AccrocheEcrite, type Phrase } from '../components/AccrocheEcrite.tsx';
import { BarrePilules } from '../components/BarrePilules.tsx';
import { Couverture, Logo as LogoSujet } from '../components/Couverture.tsx';
import { Defilement } from '../components/Defilement.tsx';
import { Vitrine } from '../components/Vitrine.tsx';
import { dateCourte } from '../lib/format.ts';
import { PERSONNAGES } from '../lib/personnages.ts';
import { Logo, Perso } from '../components/Personnages.tsx';
import { PiedDePage } from '../components/PiedDePage.tsx';
import { contexte, langueDeLaRequete } from '../lib/serveur.ts';
import { etiquetteDomaine, sujetDe, titreAnnonce } from '../lib/sujet.ts';
import { TelephoneAnime } from '../components/TelephoneAnime.tsx';
import { TuileVideo } from '../components/TuileVideo.tsx';
import { ClassementPosts } from '../components/Classement.tsx';
import { BandeauFlash } from '../components/BandeauFlash.tsx';
import { flash } from '../lib/flash.ts';
import { topRecent } from '../lib/explorer.ts';
import { videosAMontrer } from '../lib/rubrique-videos.ts';
import { videosDesChainesSuivies } from '../lib/videos.ts';
import './vitrine.css';
import './telephone.css';
import './pomme.css';
import './defilement.css';
import './actus.css';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).vitrine.titre };
}

type Style = CSSProperties & Record<`--${string}`, string | number>;

const accroche = (p: Publication) => p.contenu.find((b) => b.type === 'paragraphe' && b.cle === 'accroche');

const FUSEAU = 'Europe/Paris';

/** « il y a 40 min », « il y a 3 h », puis la date courte au-delà d'un jour. */
function ilYa(iso: string | null, langue: Langue, maintenant: number): string | null {
  if (!iso) return null;
  const ecart = (maintenant - Date.parse(iso)) / 60000;
  if (Number.isNaN(ecart) || ecart < 0 || ecart >= 24 * 60) return dateCourte(iso, langue);
  const rtf = new Intl.RelativeTimeFormat(LOCALE_INTL[langue], { numeric: 'auto', style: 'short' });
  return ecart < 60 ? rtf.format(-Math.max(1, Math.round(ecart)), 'minute') : rtf.format(-Math.round(ecart / 60), 'hour');
}

/** Jour et heure, au fuseau Europe/Paris : « 5 nov. 16:48 ». */
const horodatage = (iso: string, langue: Langue) =>
  new Intl.DateTimeFormat(LOCALE_INTL[langue], { timeZone: FUSEAU, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

function domaine(p: Publication): string | null {
  const url = p.bouton?.url ?? p.sources?.documents?.[0]?.url;
  try { return url ? new URL(url).hostname.replace(/^www\./, '') : null; } catch { return null; }
}

/** Un relevé horodaté façon ticket : les heures de chaque étape d'un vrai post, au fuseau Europe/Paris. */
function Ticket({ entete, compte: id, titre, href, etapes, pied, langue, petit = false }: { entete: string; compte: string; titre?: string; href: string; etapes: [string, string, ReactNode][]; pied: string; langue: Langue; petit?: boolean }) {
  return (
    <article className={`releve apparait${petit ? ' petit' : ''}`}>
      <header><span>{entete}</span><img src={`/marque/agent-${id}.png`} alt="" width={28} height={28} /></header>
      <a className="releve-titre" href={href}>{titre}</a>
      <ol>
        {etapes.map(([quand, quoi, detail]) => (
          <li key={quoi}><time dateTime={quand}>{horodatage(quand, langue)}</time><b>{quoi}</b><span>{detail}</span></li>
        ))}
      </ol>
      <footer>{pied}</footer>
    </article>
  );
}

const couleurDe = (id: string) => PERSONNAGES.find((p) => p.id === id)?.couleur ?? '#7a4dff';

/** Pictogrammes de la barre du bas de l'application (décor du téléphone, sans rôle). */
const ONGLETS = [
  'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10',
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 8.5v7l6-3.5z',
  'M12 5v14M5 12h14',
  'M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z',
  'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
];

/** Pictogrammes du quai de navigation (liens vers les sections de la page). */
const QUAI = {
  haut: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10',
  agents: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  widgets: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  apercu: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2',
  delai: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5V12l3 2',
  rejoindre: 'M12 5v14M5 12h14',
};

export default async function Accueil() {
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  const v = t.vitrine;
  // Dernier post publié de chaque agent, et sa spécialité, lus en direct ; un agent sans post reste dans la liste.
  const agents = await Promise.all(PERSONNAGES.map(async (p) => {
    const r = await compte(ctx, p.id, { limite: 3 }).catch(() => null);
    return { p, compte: r?.compte ?? null, post: r?.publications[0] ?? null, posts: r?.publications ?? [] };
  }));
  // De l'annonce au fil (demande du 2026-11-06) : le cas le plus rapide mesuré depuis l'annonce, en disant sur combien
  // de posts ; pour Repo (un skill d'abord) et Mova, qui repèrent des outils sans annonce datée, le plus rapide du
  // repérage à la mise en ligne.
  const rapides = await relevesRapides(ctx, 1).catch(() => ({ mesures: 0, cas: [] }));
  const r = rapides.cas[0] ?? null;
  const reperes = (await Promise.all([
    releveDuRepere(ctx, 'repo', ['decouverte', 'selection']).catch(() => null),
    releveDuRepere(ctx, 'mova', ['decouverte', 'selection']).catch(() => null),
  ])).flatMap((x) => (x ? [x] : []));
  // Texte du haut, qui se réécrit : l'accroche du site, puis chaque agent et sa spécialité (textes déjà affichés plus bas).
  const phrases: Phrase[] = [
    { fort: v.accroche, suite: v.accrocheSuite },
    ...agents.flatMap(({ p, compte: c }, i) => {
      const specialite = c?.specialite ?? t.comptes[p.id]?.specialite;
      return specialite ? [{ fort: `${p.nom}.`, suite: specialite, agent: i }] : [];
    }),
  ];
  // Écran de l'iPhone : les derniers posts du fil, tels que l'application les reçoit de la même API.
  // Les 50 derniers posts (la même lecture qu'Explorer, mise en cache une minute) : le top des 24 heures du téléphone en
  // sort. Les douze premiers : huit pour l'écran de l'iPhone dessiné, tous pour la bande qui défile et les rubans de sujets.
  const recents = (await fil(ctx, { limite: 50 }).catch(() => null))?.publications ?? [];
  const duFil = recents.slice(0, 12);
  // eslint-disable-next-line react-hooks/purity -- page rendue à chaque requête : l'heure du rendu est voulue.
  const maintenant = Date.now();
  const instant = new Date(maintenant);
  // Téléphone (≤ 860 px, pomme.css) : le top des 24 heures (lib/explorer.ts) sous le titre ; s'il est vide, les cinq
  // derniers posts publiés, sous leur vrai nom (« Derniers posts »), avec le même décompte de sources.
  const top = topRecent(recents, instant);
  const aLaUne = top.length > 0 ? top : recents.filter((x) => x.statut === 'publie').slice(0, 5).map((x) => ({ p: x, sources: x.nature === 'selection' ? 1 : Math.max(1, x.sources.documents.length) }));
  // Actualité vidéo : les dernières vidéos des chaînes suivies, une par chaîne (rubrique /videos) ; rien sans clé YouTube.
  const videos = videosAMontrer((await videosDesChainesSuivies()) ?? [], 'recentes', null, instant).slice(0, 4);
  // Seuls les passages retrouvés mot pour mot dans la capture comptent.
  const trouves = (post: Publication) => post.sources?.passages?.filter((x) => x.trouve).length ?? 0;
  const source = (post: Publication, primaire: boolean) => {
    const d = domaine(post);
    return d ? <><bdi dir="ltr">{d}</bdi>{primaire ? ` · ${v.sourcePrimaire}` : null}</> : null;
  };
  const enHeures = (m: number) => v.duree(Math.floor(m / 60), m % 60);
  // Widgets : le dernier post du fil, et les sujets des derniers posts avec leur nombre (sur les posts lus ci-dessus).
  const dernier = duFil[0] ?? null;
  const parSujet = new Map<string, { nom: string; compte: string; n: number }>();
  for (const post of duFil) {
    const s = sujetDe(post);
    if (!s) continue;
    const deja = parSujet.get(s.nom);
    if (deja) deja.n++;
    else parSujet.set(s.nom, { nom: s.nom, compte: post.compte.id, n: 1 });
  }
  const sujetsDuFil = [...parSujet.values()].sort((a, b) => b.n - a.n);
  // Bande qui défile : les posts du fil qui ont un sujet (donc une couverture). Rubans : les sujets de ces posts, une
  // fois chacun, répétés pour remplir la largeur (les répétitions sont cachées aux lecteurs d'écran).
  const avecSujet = duFil.flatMap((post) => { const sujet = sujetDe(post); return sujet ? [{ post, sujet }] : []; });
  const sujetsUniques = [...new Map(avecSujet.map(({ sujet }) => [sujet.nom, sujet])).values()];
  const ruban = sujetsUniques.length >= 3 ? Array.from({ length: Math.ceil(14 / sujetsUniques.length) }).flatMap(() => sujetsUniques) : [];
  // Phrase de la scène fixe : la description du site (déjà écrite, trois langues), un mot par case.
  const mots = t.commun.descriptionSite.split(/\s+/);
  const quai: [string, string, string][] = [
    ['contenu', v.titre, QUAI.haut],
    ['agents', v.lesSix, QUAI.agents],
    ...(dernier ? [['widgets', v.dernierPost, QUAI.widgets] as [string, string, string]] : []),
    ...(duFil.length > 0 ? [['apercu', v.iphoneBientot, QUAI.apercu] as [string, string, string]] : []),
    ...(r || reperes.length > 0 ? [['delai', v.delaiTitre, QUAI.delai] as [string, string, string]] : []),
    ['rejoindre', v.rejoindre, QUAI.rejoindre],
  ];

  return (
    <div className="vitrine pomme">
      <div className="aura" aria-hidden="true" />
      <canvas className="particules" aria-hidden="true" />

      <BarrePilules langue={ctx.langue} />

      <main className="accueil" id="contenu" tabIndex={-1}>
        <div className={`une${aLaUne.length > 0 ? ' avec-actus' : ''}`}>
          <div className="une-texte">
            <h1 className="titre"><span dir="ltr">Curation</span> <Logo t={t} /> <span dir="ltr">AI</span></h1>
            <AccrocheEcrite phrases={phrases} />
            <div className="actions">
              <a className="bouton principal" href="/inscription">{v.creerCompte}</a>
              <a className="lien-fil" href="/fil">{v.voirFil} <span aria-hidden="true" className="fleche-sens">→</span></a>
            </div>
            <p className="info" aria-live="polite" />
            <div className="bande" role="group" aria-label={v.agents}>
              {PERSONNAGES.map((p, i) => <Perso key={p.id} p={p} i={i} lien={`/comptes/${p.id}`} />)}
            </div>
          </div>
          {/* Téléphone seulement (masqué au-delà de 860 px, pomme.css) : les actualités dès le premier écran. */}
          {aLaUne.length > 0 && (
            <section className="actus" aria-labelledby="actus-titre">
              <div className="actus-tete">
                <h2 id="actus-titre">{top.length > 0 ? t.recherche.top24 : v.derniersPosts}</h2>
                <a className="lien-rubrique" href="/fil">{v.voirFil} <span aria-hidden="true" className="fleche-sens">→</span></a>
              </div>
              <ClassementPosts lignes={aLaUne} t={t} locale={LOCALE_INTL[ctx.langue]} maintenant={instant} />
              {top.length > 0 && <p className="note-fil">{t.recherche.top24Regle}</p>}
            </section>
          )}
        </div>
        {/* Flash (2026-12-08) : nouveaux modèles et skills des 72 dernières heures (lib/flash.ts), sur les posts déjà lus. */}
        <div className="flash-accueil">
          <BandeauFlash lignes={flash(recents, instant)} t={t} locale={LOCALE_INTL[ctx.langue]} maintenant={instant} />
        </div>
        {/* Refonte du 2026-12-01 (« les mêmes défilements, squircles, iPhone » que raphaaa.fr ; mécanique reprise, contenu
            et identité du projet) : bande de vrais posts qui défile, rubans croisés des sujets de ces posts, puis les six
            agents en grandes cartes qui se redressent en arrivant (components/Defilement.tsx, app/defilement.css). */}
        {avecSujet.length >= 4 && (
          <div className="defile" role="group" aria-label={v.derniersPosts} data-glisse>
            <div className="defile-piste" dir="ltr">
              {[0, 1].map((tour) => (
                <ul key={tour} aria-hidden={tour === 1 || undefined}>
                  {avecSujet.map(({ post, sujet }) => (
                    <li key={post.id}>
                      <a className="defile-carte" href={`/p/${post.id}`} tabIndex={tour === 1 ? -1 : undefined} style={{ '--c': couleurDe(post.compte.id) } as Style}>
                        <div className="toile">
                          <Couverture sujet={sujet} graine={post.id} agent={{ nom: post.compte.nom, avatar: post.compte.avatar }} format="grand" etiquette={t.post.couverture(titreAnnonce(post, sujet) ?? sujet.nom)} domaine={etiquetteDomaine(t.post, sujet, titreAnnonce(post, sujet))} fond={post.fond} titre={titreAnnonce(post, sujet)} />
                        </div>
                        <span className="defile-pied" dir="auto">
                          <img src={post.compte.avatar} alt="" width={30} height={30} />
                          <b>{post.compte.nom}</b>
                          <span lang={post.langue}>{accroche(post)?.texte}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        )}
        {/* Actualité vidéo : à part des posts, sous leur bande ; mêmes tuiles que la rubrique /videos. */}
        {videos.length > 0 && (
          <section className="videos-accueil" aria-labelledby="videos-accueil-titre">
            <div className="actus-tete">
              <h2 id="videos-accueil-titre">{t.videos.titre}</h2>
              <a className="lien-rubrique" href="/videos">{t.videos.voirRubrique} <span aria-hidden="true" className="fleche-sens">→</span></a>
            </div>
            <div className="grille-videos">
              {videos.map((x) => <TuileVideo key={x.id} v={x} t={t} locale={LOCALE_INTL[ctx.langue]} maintenant={instant} />)}
            </div>
          </section>
        )}
        {ruban.length > 0 && (
          <div className="rubans" role="group" aria-labelledby="rubans-titre">
            <p className="rubans-titre" id="rubans-titre">{v.sujetsPopulaires}</p>
            {['sombre', 'clair'].map((ton, k) => (
              <div key={ton} className={`ruban ruban-${ton}`} aria-hidden={k === 1 || undefined}>
                <div className="ruban-piste" dir="ltr">
                  {[0, 1].map((tour) => (
                    <ul key={tour} aria-hidden={tour === 1 || undefined}>
                      {ruban.map((s, i) => (
                        <li key={i} aria-hidden={i >= sujetsUniques.length || undefined}><span className="ruban-logo"><LogoSujet sujet={s} /></span>{s.nom}</li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <section className="nuit" id="agents" aria-labelledby="agents-titre">
          <div className="nuit-tete apparait">
            <h2 id="agents-titre">{v.lesSix}</h2>
            <p className="mesure">{v.accrocheSuite}</p>
          </div>
          <ul className="pile">
            {agents.map(({ p, compte: c, posts }, i) => (
              <li key={p.id} data-entree style={{ '--c': p.couleur } as Style}>
                <article className="carte-agent">
                  <div className="ca-scene" aria-hidden="true"><Perso p={p} i={i + 3} /></div>
                  <div className="ca-texte">
                    <p className="specialite">{c?.specialite ?? t.comptes[p.id]?.specialite}</p>
                    {posts.length > 0 && (
                      <div className="exemples">
                        <small>{v.exemples}</small>
                        <ul>
                          {posts.map((x) => (
                            <li key={x.id}><a href={`/p/${x.id}`}><span>{accroche(x)?.texte}</span><time dateTime={x.date ?? undefined}>{ilYa(x.date, ctx.langue, maintenant)}</time></a></li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <footer className="ca-barre">
                    <img src={`/marque/agent-${p.id}.png`} alt="" width={40} height={40} />
                    <a className="ca-nom" href={`/comptes/${p.id}`}>{p.nom}</a>
                    <em>{v.roles[p.id]}</em>
                    <span className="ca-fleche fleche-sens" aria-hidden="true">→</span>
                  </footer>
                </article>
              </li>
            ))}
          </ul>
        </section>

        {/* Widgets façon écran d'accueil d'iPhone (demande du 2026-11-18 : « quelques widgets style Apple ») : seulement
            des données réelles, lues comme le reste de la page — le dernier post du fil, les sujets des derniers posts,
            les six agents et, quand un relevé existe, le délai le plus rapide mesuré de l'annonce au fil. */}
        {dernier && (
          <div className="widgets" id="widgets">
            <a className="widget moyen apparait" href={`/p/${dernier.id}`} style={{ '--c': couleurDe(dernier.compte.id), '--i': 0 } as Style}>
              <span className="w-libelle">{v.dernierPost}</span>
              <span className="w-qui"><img src={dernier.compte.avatar} alt="" width={28} height={28} /><b>{dernier.compte.nom}</b><time dateTime={dernier.date ?? undefined}>{ilYa(dernier.date, ctx.langue, maintenant)}</time></span>
              <strong className="w-titre" lang={dernier.langue}>{accroche(dernier)?.texte}</strong>
            </a>
            {sujetsDuFil.length > 0 && (
              <div className="widget apparait" style={{ '--i': 1 } as Style}>
                <span className="w-libelle">{v.sujetsPopulaires}</span>
                <ul className="w-liste">
                  {sujetsDuFil.slice(0, 3).map(({ nom, compte: id, n }) => (
                    <li key={nom} style={{ '--c': couleurDe(id) } as Style}>
                      <a href={`/recherche?${new URLSearchParams({ q: nom })}`}><i aria-hidden="true" /><span>{nom}</span><small>{v.nPosts(n)}</small></a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="widget apparait" style={{ '--i': 2 } as Style}>
              <span className="w-libelle">{v.lesSix}</span>
              <ul className="w-agents">
                {PERSONNAGES.map((p) => (
                  <li key={p.id} style={{ '--c': p.couleur } as Style}>
                    <a href={`/comptes/${p.id}`} aria-label={p.nom}><img src={`/marque/agent-${p.id}.png`} alt="" width={44} height={44} /></a>
                  </li>
                ))}
              </ul>
            </div>
            {r && (
              <a className="widget apparait" href={`/p/${r.publication}`} style={{ '--c': couleurDe(r.compte), '--i': 3 } as Style}>
                <span className="w-libelle">{v.delaiTitre}</span>
                <strong className="w-chiffre">{enHeures(r.minutes)}</strong>
                <span className="w-qui"><img src={`/marque/agent-${r.compte}.png`} alt="" width={22} height={22} /><b>{r.post.compte.nom}</b></span>
              </a>
            )}
          </div>
        )}
        {/* Scène fixe : la page continue de défiler, la phrase reste en place et s'allume mot par mot. */}
        <section className="scene" data-scene aria-label={t.commun.nomSite}>
          <div className="scene-fixe">
            <Logo t={t} />
            <p className="scene-phrase" style={{ '--n': mots.length } as Style}>
              {mots.map((m, k) => <span key={k} className={k === mots.length - 1 ? 'dernier' : undefined} style={{ '--k': k } as Style}>{m} </span>)}
            </p>
          </div>
        </section>

        {duFil.length > 0 && (
          <section className="iphone" id="apercu" aria-labelledby="iphone-titre">
            <div className="iphone-texte apparait">
              <h2 id="iphone-titre">{v.iphoneBientot}</h2>
              <p className="mesure">{v.iphoneApercu}</p>
            </div>
            <div className="tel">
              <div className="tel-verre">
                {/* Barre du haut d'un iPhone : heure (réelle, posée par TelephoneAnime), îlot noir, réseau et batterie (décor). */}
                <div className="tel-statut" aria-hidden="true">
                  <span className="tel-heure">9:41</span>
                  <div className="tel-ilot"><img alt="" /><span /><em><i /><i /><i /></em></div>
                  <span className="tel-etat">
                    <svg viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".8" /><rect x="5" y="5.5" width="3" height="6.5" rx=".8" /><rect x="10" y="3" width="3" height="9" rx=".8" /><rect x="15" y="0" width="3" height="12" rx=".8" /></svg>
                    <svg viewBox="0 0 17 12" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M1.2 4.3a10.6 10.6 0 0 1 14.6 0" /><path d="M3.9 7a6.8 6.8 0 0 1 9.2 0" /><path d="M6.5 9.6a3 3 0 0 1 4 0" /></svg>
                    <svg viewBox="0 0 27 12" fill="none"><rect x=".6" y=".6" width="22.8" height="10.8" rx="3.2" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.2" /><rect x="2.2" y="2.2" width="17" height="7.6" rx="1.8" fill="currentColor" /><path d="M25.2 4v4" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.6" strokeLinecap="round" /></svg>
                  </span>
                </div>
                <div className="tel-pile" data-lenis-prevent>
                  <div className="tel-fil">
                    <div className="tel-haut">
                      <a className="tel-champ" href="/recherche">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                        {v.rechercher}
                      </a>
                    </div>
                    <div className="tel-ecran" role="region" aria-label={v.iphoneApercu} tabIndex={0}>
                      {duFil.slice(0, 8).map((post) => {
                        const sujet = sujetDe(post);
                        return (
                          <a key={post.id} className="tel-carte" href={`/p/${post.id}`} data-post={post.id} data-avatar={post.compte.avatar} data-nom={post.compte.nom} style={{ '--c': couleurDe(post.compte.id) } as Style}>
                            <div className="tel-qui">
                              <img src={post.compte.avatar} alt="" width={24} height={24} />
                              <b>{post.compte.nom}</b> {t.commun.marqueIA} · <time dateTime={post.date ?? undefined}>{dateCourte(post.date, ctx.langue)}</time>
                            </div>
                            <p>{accroche(post)?.texte}</p>
                            {sujet && (
                              <div className="toile">
                                <Couverture sujet={sujet} graine={post.id} agent={{ nom: post.compte.nom, avatar: post.compte.avatar }} format="grand" etiquette={t.post.couverture(titreAnnonce(post, sujet) ?? sujet.nom)} domaine={etiquetteDomaine(t.post, sujet, titreAnnonce(post, sujet))} fond={post.fond} titre={titreAnnonce(post, sujet)} />
                              </div>
                            )}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                  {/* Fiches des premiers posts, ouvertes par l'animation d'utilisation (TelephoneAnime) : le même contenu que
                      la page du post, sans lien ; cachées aux lecteurs d'écran, qui ont déjà le fil au-dessus. */}
                  <div className="tel-detail" aria-hidden="true">
                    {duFil.slice(0, 6).map((post) => {
                      const sujet = sujetDe(post);
                      const hote = domaine(post);
                      const suite = post.contenu.flatMap((b) => ((b.type === 'paragraphe' && b.cle !== 'accroche') || b.type === 'point' ? [b] : [])).slice(0, 3);
                      return (
                        <article key={post.id} className="tel-fiche" data-detail={post.id} style={{ '--c': couleurDe(post.compte.id) } as Style}>
                          <header className="tel-fiche-barre">
                            <span className="tel-retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg></span>
                            <span className="tel-fiche-qui"><img src={post.compte.avatar} alt="" width={24} height={24} /><b>{post.compte.nom}</b></span>
                            <span className="tel-jaime"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10z" /></svg></span>
                          </header>
                          <div className="tel-fiche-corps">
                            <h3>{accroche(post)?.texte}</h3>
                            {sujet && (
                              <div className="toile">
                                <Couverture sujet={sujet} graine={post.id} agent={{ nom: post.compte.nom, avatar: post.compte.avatar }} format="grand" etiquette={t.post.couverture(titreAnnonce(post, sujet) ?? sujet.nom)} domaine={etiquetteDomaine(t.post, sujet, titreAnnonce(post, sujet))} fond={post.fond} titre={titreAnnonce(post, sujet)} />
                              </div>
                            )}
                            {suite.map((b) => <p key={b.cle}>{b.texte}</p>)}
                            {hote && <p className="tel-source">{t.post.sources} · <bdi dir="ltr">{hote}</bdi></p>}
                            <p className="tel-mention">{t.post.mentionIA}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <i className="tel-doigt" aria-hidden="true" />
                </div>
                <div className="tel-onglets" aria-hidden="true">
                  {ONGLETS.map((d, i) => (
                    <span key={d} className={i === 2 ? 'plus' : i === 0 ? 'ici' : undefined}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
                    </span>
                  ))}
                  <i className="tel-barre-bas" />
                </div>
              </div>
            </div>
          </section>
        )}

        {(r || reperes.length > 0) && (
          <section className="releve-section" id="delai" aria-labelledby="delai-titre">
            <div className="releve-texte apparait">
              <h2 id="delai-titre">{v.delaiTitre}</h2>
              {r && <p className="mesure">{v.plusRapide(rapides.mesures)}</p>}
            </div>
            <div className="tickets">
              {r && (
                <Ticket
                  entete={v.releveTitre(r.publication)} compte={r.compte} titre={accroche(r.post)?.texte} href={`/p/${r.publication}`}
                  etapes={[
                    [r.annonce, v.releveEtapes.annonce, source(r.post, r.primaire)],
                    [r.vue, v.releveEtapes.reperee, v.parAgent(r.post.compte.nom)],
                    [r.prete, v.releveEtapes.prete, trouves(r.post) > 0 ? v.citations(trouves(r.post)) : null],
                    [r.publiee, v.releveEtapes.enLigne, <a key="l" href={`/p/${r.publication}`}><bdi dir="ltr">/p/{r.publication}</bdi></a>],
                  ]}
                  pied={v.total(enHeures(r.minutes))} langue={ctx.langue}
                />
              )}
              {reperes.map((x) => (
                <Ticket
                  key={x.publication} petit
                  entete={`${x.post.compte.nom} · ${x.type === 'decouverte' || x.type === 'selection' ? v.roles[x.compte] : v.releveTitre(x.publication)}`} compte={x.compte} titre={accroche(x.post)?.texte} href={`/p/${x.publication}`}
                  etapes={[
                    [x.vue, v.releveEtapes.reperee, source(x.post, x.primaire)],
                    [x.prete, v.releveEtapes.prete, trouves(x.post) > 0 ? v.citations(trouves(x.post)) : null],
                    [x.publiee, v.releveEtapes.enLigne, <a key="l" href={`/p/${x.publication}`}><bdi dir="ltr">/p/{x.publication}</bdi></a>],
                  ]}
                  pied={v.totalVerifie(enHeures(x.minutesVerifie))} langue={ctx.langue}
                />
              ))}
            </div>
          </section>
        )}

        <section className="fin" id="rejoindre" aria-labelledby="rejoindre-titre">
          <h2 id="rejoindre-titre" className="apparait">{v.rejoindre}</h2>
          <p className="mesure apparait">{v.rejoindreTexte}</p>
          <div className="actions apparait">
            <a className="bouton principal" href="/inscription">{v.creerCompte}</a>
            <a className="lien-fil" href="/fil">{v.voirFil} <span aria-hidden="true" className="fleche-sens">→</span></a>
          </div>
          <p className="info" aria-live="polite" />
        </section>
      </main>
      <PiedDePage langue={ctx.langue} />
      {/* Quai : les sections de la page, à portée de main sur le côté (grands écrans seulement). */}
      <nav className="quai" aria-label={t.commun.nomSite}>
        {quai.map(([id, nom, d]) => (
          <a key={id} href={`#${id}`} aria-label={nom} title={nom}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
          </a>
        ))}
      </nav>
      <Defilement />
      <Vitrine bientot={v.bientot} />
      <TelephoneAnime />
    </div>
  );
}
