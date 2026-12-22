// En-tête d'un profil de membre, façon Instagram (demandes du 2026-12-21 et du 2026-12-22) : photo, nom, compteurs
// réels qui mènent aux listes, présentation, puis les actions passées en enfants. Partagé par /profil et /membres/<nom>.
import type { ReactNode } from 'react';
import type { Textes } from '@curation/textes';
import { CompteurAbonnes } from './BoutonsMembre.tsx';
import { Avatar } from './Social.tsx';

export function EnteteProfil({ membre, bio, posts, abonnes, abonnements, t, children }: {
  membre: { nom: string; image: string | null; identifiant: string | null }; bio: string; posts: number; abonnes: number; abonnements: number; t: Textes; children: ReactNode;
}) {
  const chemin = `/membres/${membre.identifiant}`;
  return (
    <section className="soc-post page-membre" aria-labelledby="membre-nom">
      <header className="profil-tete">
        <Avatar nom={membre.nom} image={membre.image} taille={84} />
        <div className="profil-identite">
          <h1 id="membre-nom" dir="auto">{membre.nom}</h1>
          {membre.identifiant && <p><bdi dir="ltr">@{membre.identifiant}</bdi></p>}
          {membre.identifiant && (
            <div className="profil-stats">
              <a className="stat-membre" href={chemin}><b>{posts}</b> {posts === 1 ? t.social.statPostsUn : t.social.statPosts}</a>
              <CompteurAbonnes abonnes={abonnes} chemin={chemin} />
              <a className="stat-membre" href={`${chemin}/abonnements`}><b>{abonnements}</b> {abonnements === 1 ? t.social.statAbonnementsUn : t.social.statAbonnements}</a>
            </div>
          )}
        </div>
      </header>
      {bio && <p className="soc-texte" dir="auto">{bio}</p>}
      <div className="soc-ligne">{children}</div>
    </section>
  );
}

/** Liste de publications aimées ou enregistrées, visible de leur seul propriétaire. */
export function ListeGardes({ gardes, vide, t }: { gardes: { cible: string; titre: string }[]; vide: string; t: Textes }) {
  return (
    <>
      <p className="soc-intro">{t.social.jaimePrive}</p>
      {gardes.length === 0 ? <p className="soc-intro">{vide}</p> : (
        <ul className="soc-section profil-aimes">
          {gardes.map((g) => <li key={g.cible}><a href={g.cible.startsWith('m:') ? `/communaute/${g.cible.slice(2)}` : `/p/${g.cible.slice(2)}`} dir="auto">{g.titre}</a></li>)}
        </ul>
      )}
    </>
  );
}
