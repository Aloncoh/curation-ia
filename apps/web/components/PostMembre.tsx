// Carte d'un post de membre (ADR 0026). Rendu par le serveur ; le texte est affiché tel qu'il a été écrit, en texte
// brut. La mention dit toujours que c'est une contribution de membre, non vérifiée par la plateforme : elle ne se
// confond jamais avec une analyse des agents (SPEC §7.12).
import { LOCALE_INTL, type Langue, type Textes } from '@curation/textes';
import type { PostDeMembre } from '../../../src/membres/social.ts';
import { ActionsPostMembre } from './Social.tsx';

export function PostMembre({ post, t, langue, complet = false }: { post: PostDeMembre; t: Textes; langue: Langue; complet?: boolean }) {
  const quand = new Intl.DateTimeFormat(LOCALE_INTL[langue], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date(post.le));
  const genre = post.genre === 'test' ? t.social.genreTest : post.genre === 'projet' ? t.social.genreProjet : t.social.genreDecouverte;
  const Titre = complet ? 'h1' : 'h2';
  let hote = '';
  try { hote = new URL(post.lien).hostname; } catch { /* lien illisible : pas d'hôte affiché */ }
  return (
    <article className="soc-post" aria-labelledby={`pm-${post.id}`}>
      <header>
        <span className="soc-avatar" style={{ width: 38, height: 38 }} aria-hidden="true">
          {post.auteur.image ? <img src={post.auteur.image} alt="" width={38} height={38} referrerPolicy="no-referrer" loading="lazy" /> : post.auteur.nom.slice(0, 1).toUpperCase()}
        </span>
        <p><b dir="auto">{post.auteur.identifiant ? <a href={`/membres/${post.auteur.identifiant}`}>{post.auteur.nom}</a> : post.auteur.nom}</b>{post.auteur.identifiant && <> <small><bdi dir="ltr">@{post.auteur.identifiant}</bdi></small></>}<br /><time dateTime={post.le}>{quand}</time> · <small>{post.genre === 'test' ? t.social.mentionTest : t.social.mentionMembre}</small></p>
      </header>
      <span className="soc-genre">{genre}</span>
      <Titre id={`pm-${post.id}`} dir="auto">{complet ? post.titre : <a href={`/communaute/${post.id}`}>{post.titre}</a>}</Titre>
      <p className="soc-texte" dir="auto">{post.texte}</p>
      <a className="soc-lien" href={post.lien} target="_blank" rel="nofollow ugc noopener noreferrer" dir="ltr">{t.social.voirLien}{hote ? ` · ${hote}` : ''}</a>
      <ActionsPostMembre id={post.id} auteur={post.auteur.id} aMoi={post.aMoi} ouvert={complet} />
    </article>
  );
}
