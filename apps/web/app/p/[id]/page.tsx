// Page de publication (SPEC §6 bis) : le même post en entier, sans encadré ni rubrique technique ; sources derrière
// « Sources ». Une publication non visible (brouillon, à vérifier, ou en attente en mode public) est introuvable.
// Étape 6 du réseau (plan validé par l'utilisateur le 2026-12-06) : la page ne s'arrête plus après le post. Dessous :
// la fiche détaillée en bloc, l'agent qui a publié, d'autres posts sur le même sujet et d'autres posts de cet agent ;
// et, pour un lien collé ailleurs, le titre et le résumé du post. Les posts liés sont pris dans les cinquante posts
// récents que l'accueil lit déjà (même lecture, même cache) : aucune requête propre à cette page n'est ajoutée.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { facesAFace, fil, publication } from '../../../lib/lectures.ts';
import { BarreRetour, Cadre, Vide } from '../../../components/Cadre.tsx';
import { Post } from '../../../components/Post.tsx';
import { BlocAgent, BlocFiche, BlocPosts } from '../../../components/SuiteDuPost.tsx';
import { contexte } from '../../../lib/serveur.ts';
import { apercuDePartage, postsLies } from '../../../lib/suite-post.ts';
import '../../suite-post.css';

type Parametres = { params: Promise<{ id: string }> };

const identifiant = (brut: string) => (/^\d{1,9}$/.test(brut) ? Number(brut) : 0);

export async function generateMetadata({ params }: Parametres): Promise<Metadata> {
  const ctx = await contexte();
  const p = await publication(ctx, identifiant((await params).id));
  const t = textesDe(ctx.langue);
  if (!p) return { title: t.publication.introuvable };
  // Aperçu de partage : le titre et le résumé du post. Pas d'image ni d'adresse pour l'instant : elles demandent une
  // adresse de base du site (`metadataBase`), à poser quand le domaine sera choisi.
  const { titre, resume } = apercuDePartage(p);
  const title = `${p.compte.nom} · ${titre?.slice(0, 80) ?? t.publication.titre}`;
  const description = resume ?? undefined;
  return {
    title,
    description,
    openGraph: { type: 'article', title, description, siteName: t.commun.nomSite, ...(p.publie_le ? { publishedTime: p.publie_le } : {}) },
    twitter: { card: 'summary', title, description },
  };
}

export default async function PagePublication({ params }: Parametres) {
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  const p = await publication(ctx, identifiant((await params).id));
  // Face à face (2026-11-24) : celui où ce post est le modèle le plus récent, sinon celui où il sert de point de comparaison.
  const faces = p ? (await facesAFace(ctx).catch(() => null))?.paires ?? [] : [];
  const face = p ? faces.find((x) => x.cotes[0].id === p.id) ?? faces.find((x) => x.cotes[1].id === p.id) : undefined;
  const autre = face?.cotes.find((c) => c.id !== p?.id);
  // Les cinquante posts récents de l'accueil. S'ils ne peuvent pas être lus, la page s'affiche sans posts liés.
  const recents = p ? (await fil(ctx, { limite: 50 }).catch(() => null))?.publications ?? [] : [];
  const lies = p ? postsLies(p, recents) : null;
  const maintenant = new Date();
  return (
    <Cadre langue={ctx.langue} rubrique={null}>
      <BarreRetour titre={t.publication.titre} langue={ctx.langue} />
      {p && lies ? (
        <>
          <Post p={p} t={t} langue={ctx.langue} complet />
          <BlocFiche id={p.id} t={t} />
          {face && autre && <p className="lien-fiche"><a href={`/face-a-face/${face.paire}`}>{t.faceAFace.lien(autre.produit)}</a></p>}
          <BlocAgent compte={p.compte} t={t} />
          {lies.sujet && <BlocPosts id="suite-sujet" titre={t.publication.autresSur(lies.sujet)} posts={lies.memeSujet} t={t} langue={ctx.langue} maintenant={maintenant} />}
          <BlocPosts id="suite-agent" titre={t.publication.plusDe(p.compte.nom)} posts={lies.memeAgent} t={t} langue={ctx.langue} maintenant={maintenant} />
        </>
      ) : <Vide titre={t.publication.introuvable} texte={t.publication.introuvableMessage} />}
    </Cadre>
  );
}
