// /moderation : signalements ouverts, pour les modérateurs seulement (adresses de CURATION_MODERATEURS, ADR 0026).
// Toute autre personne reçoit une page introuvable : l'existence de la file n'est pas révélée.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { notFound } from 'next/navigation';
import { LIMITES, estModerateur, signalementsOuverts } from '../../../../src/membres/social.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { membreDeSession, socialOuvert } from '../../lib/membres-serveur.ts';
import { prive } from '../../lib/messagerie.ts';
import { base, contexte, langueDeLaRequete } from '../../lib/serveur.ts';
import { decider } from './actions.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).social.moderation, robots: { index: false } };
}

export default async function Page() {
  if (!socialOuvert()) notFound();
  const membre = await membreDeSession();
  if (!membre || !estModerateur(process.env, membre)) notFound();
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  const ouverts = await signalementsOuverts(base(), await prive());
  return (
    <Cadre langue={ctx.langue} rubrique={null}>
      <h1 className="titre-page">{t.social.moderation}</h1>
      {ouverts.length === 0 ? <Vide titre={t.social.moderationVide} /> : (
        <ul className="soc-posts">
          {ouverts.map((s) => (
            <li key={`${s.source}-${s.id}`} className="soc-signalement">
              <p><b>{t.social.auteur.replace('{nom}', s.auteur)}</b> · {t.social.signalePar.replace('{nom}', s.signalePar)}{s.email && <> ({t.social.sansCompte}, <a href={`mailto:${s.email}`} dir="ltr">{s.email}</a>)</>} · <bdi dir="ltr">{s.objet}</bdi></p>
              <blockquote dir="auto">{s.texte}</blockquote>
              <p>{t.social.motif} : <span dir="auto">{s.motif}</span></p>
              <form action={decider} className="soc-form">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="source" value={s.source} />
                <label><span>{t.social.motifDecision}</span><input type="text" name="motif" minLength={3} maxLength={LIMITES.motif} required dir="auto" /></label>
                <div className="soc-ligne">
                  <button className="soc-bouton plein" type="submit" name="decision" value="masquer">{t.social.masquer}</button>
                  <button className="soc-bouton" type="submit" name="decision" value="ecarter" formNoValidate>{t.social.ecarter}</button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Cadre>
  );
}
