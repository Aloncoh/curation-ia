// Pied de page (plan validé le 2026-11-06, étape 3 ; construit le 2026-12-03) : liens vers les quatre pages légales et
// ligne de droits d'auteur. Le nom de marque vient du catalogue (`commun.nomSite`), l'année de la date du jour.
// `colonne` : version serrée pour la colonne de droite du réseau (Cadre.tsx).
import { HEBERGEUR, PAGES_LEGALES, legalDe, textesDe, type Editeur, type IdPageLegale, type Langue } from '@curation/textes';
import '../app/legal.css';

/** Les titres des pages ne dépendent pas de l'éditeur : un éditeur vide suffit pour les lire. */
const SANS_EDITEUR: Editeur = { nom: null, adresse: null, contact: null, particulier: true };

const CLASSES = { page: 'pied', colonne: 'pied pied-colonne', etroit: 'pied pied-colonne pied-etroit' } as const;

/** `etroit` : comme `colonne`, mais affiché seulement quand la colonne de droite du réseau est masquée (860 px et moins). */
export function PiedDePage({ langue, variante = 'page', courante = null }: { langue: Langue; variante?: keyof typeof CLASSES; courante?: IdPageLegale | null }) {
  const t = textesDe(langue);
  const l = legalDe(langue);
  const annee = new Date().getUTCFullYear();
  const pages = l.pages({ site: t.commun.nomSite, mentionIA: t.post.mentionIA, editeur: SANS_EDITEUR, hebergeur: HEBERGEUR, annee });
  return (
    <footer className={CLASSES[variante]}>
      <nav aria-label={l.navigation}>
        <ul>
          {PAGES_LEGALES.map((id) => (
            <li key={id}><a href={`/legal/${id}`} aria-current={courante === id ? 'page' : undefined}>{pages[id].titre}</a></li>
          ))}
        </ul>
      </nav>
      <p>{l.droits(annee, t.commun.nomSite)}</p>
    </footer>
  );
}
