// Pages légales (plan validé le 2026-11-06, étape 3 ; construites le 2026-12-03) : /legal/mentions-legales,
// /legal/confidentialite, /legal/cookies, /legal/cgu. Les textes vivent dans packages/textes/src/legal ; l'identité de
// l'éditeur vient de variables d'environnement (lib/editeur.ts), jamais du dépôt. Sources et relevés : docs/legal.md.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HEBERGEUR, LEGAL_MIS_A_JOUR, LOCALE_INTL, estPageLegale, legalDe, textesDe, type BlocLegal, type Langue } from '@curation/textes';
import { PiedDePage } from '../../../components/PiedDePage.tsx';
import { editeurDuSite } from '../../../lib/editeur.ts';
import { langueDeLaRequete } from '../../../lib/serveur.ts';

type Props = { params: Promise<{ page: string }> };

function pagesDe(langue: Langue) {
  const t = textesDe(langue);
  const l = legalDe(langue);
  const pages = l.pages({ site: t.commun.nomSite, mentionIA: t.post.mentionIA, editeur: editeurDuSite(), hebergeur: HEBERGEUR, annee: new Date().getUTCFullYear() });
  return { t, l, pages };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  if (!estPageLegale(page)) return {};
  return { title: pagesDe(await langueDeLaRequete()).pages[page].titre };
}

function Bloc({ bloc }: { bloc: BlocLegal }) {
  if (typeof bloc === 'string') return <p>{bloc}</p>;
  if ('liste' in bloc) return <ul>{bloc.liste.map((ligne, i) => <li key={i}>{ligne}</li>)}</ul>;
  const { entetes, lignes } = bloc.tableau;
  return (
    <div className="legal-tableau">
      <table>
        <thead><tr>{entetes.map((e, i) => <th key={i} scope="col">{e}</th>)}</tr></thead>
        <tbody>
          {lignes.map((ligne, i) => (
            <tr key={i}>
              {/* Noms de cookies et adresses s'écrivent de gauche à droite, même dans une page en hébreu. */}
              {ligne.map((cellule, j) => (j === 0
                ? <th key={j} scope="row" dir="auto">{cellule}</th>
                : <td key={j} dir="auto" data-entete={entetes[j]}>{cellule}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function PageLegale({ params }: Props) {
  const { page } = await params;
  if (!estPageLegale(page)) notFound();
  const langue = await langueDeLaRequete();
  const { t, l, pages } = pagesDe(langue);
  const p = pages[page];
  const date = new Intl.DateTimeFormat(LOCALE_INTL[langue], { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${LEGAL_MIS_A_JOUR}T00:00:00Z`));
  return (
    <div className="legal">
      <header className="legal-tete">
        <a className="legal-marque" href="/" aria-label={`${t.commun.nomSite}, ${t.commun.retourAccueil}`}>
          <img src="/icon.png" alt="" width={28} height={28} />
          <span dir="ltr">{t.commun.nomSite}</span>
        </a>
        <a className="legal-reseau" href="/fil">{t.vitrine.voirFil}</a>
      </header>
      <main className="legal-page" id="contenu" tabIndex={-1}>
        <h1>{p.titre}</h1>
        <p className="legal-date"><time dateTime={LEGAL_MIS_A_JOUR}>{l.misAJour(date)}</time> · {l.provisoire}</p>
        {p.sections.map((s, i) => (
          <section key={i} aria-labelledby={`legal-${i}`}>
            <h2 id={`legal-${i}`}>{s.titre}</h2>
            {s.blocs.map((bloc, j) => <Bloc key={j} bloc={bloc} />)}
          </section>
        ))}
      </main>
      <PiedDePage langue={langue} courante={page} />
    </div>
  );
}
