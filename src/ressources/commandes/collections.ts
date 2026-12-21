// npm run ressources -- collections [--jours N] [--avec-skills] [--creer [--max N]]
// --creer (2026-12-21) : crée en base les posts « collection » (collections-posts.ts), en attente et planifiés comme une
// sélection ; sans --creer, lecture seule.
// Propose des collections thématiques (collections.ts) à partir des découvertes déjà publiées et des skills relevés par
// le moteur de skills. Lecture seule : rien n'est écrit, rédigé ni publié. Par défaut, seules les découvertes publiées
// (donc vérifiées par la chaîne) entrent dans une collection ; --avec-skills ajoute les skills relevés, non vérifiés.
import { lireReglageTexte } from '../../control/settings.ts';
import { assemblerCollections, elementDePost, elementDeSkill } from '../collections.ts';
import { creerCollections } from '../collections-posts.ts';
import { SOURCE_PREFIXE } from '../liste.ts';
import { CLE_ETAT, lireEtat } from '../skills.ts';
import type { ContexteCommande } from './contexte.ts';

export async function collections(args: string[], ctx: ContexteCommande): Promise<number> {
  let jours = 30;
  let avecSkills = false;
  let creer = false;
  let max = 1;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--jours') {
      jours = Number(args[++i]);
      if (!Number.isInteger(jours) || jours <= 0) throw new Error('--jours attend un entier positif.');
    } else if (args[i] === '--avec-skills') avecSkills = true;
    else if (args[i] === '--creer') creer = true;
    else if (args[i] === '--max') {
      max = Number(args[++i]);
      if (!Number.isInteger(max) || max <= 0) throw new Error('--max attend un entier positif.');
    } else throw new Error(`Argument inconnu : ${args[i]}. Usage : collections [--jours N] [--avec-skills] [--creer [--max N]]`);
  }
  if (creer) {
    if (avecSkills) throw new Error('--creer ne prend que des découvertes publiées : --avec-skills est refusé.');
    const bilans = await creerCollections({ database: ctx.database, userAgent: ctx.config.userAgent, jours, max, ...(ctx.horloge ? { horloge: ctx.horloge } : {}), ...(ctx.transport ? { transport: ctx.transport } : {}), ...(ctx.resolve ? { resolve: ctx.resolve } : {}) });
    if (bilans.length === 0) console.log(`Aucune collection possible : moins de 3 nouvelles découvertes publiées par thème sur ${jours} jours.`);
    for (const b of bilans) {
      console.log(b.postId !== null ? `Collection créée : « ${b.titre} » (post n° ${b.postId}, ${b.placement?.etat ?? 'non planifiée'}${b.placement?.jour ? ` le ${b.placement.jour}` : ''})` : `Collection non créée : « ${b.titre} » (${b.motif})`);
      for (const e of b.ecartes) console.log(`  écarté : ${e.depot} (${e.motif})`);
    }
    return 0;
  }
  const maintenant = (ctx.horloge?.() ?? new Date()).toISOString();
  const depuis = new Date(Date.parse(maintenant) - jours * 86_400_000).toISOString();
  const r = await ctx.database.client.execute({
    sql: `select p.id, n.title, d.source_id, p.published_at
          from post p join news_item n on n.id = p.news_item_id
          join news_item_document nd on nd.news_item_id = n.id and nd.role = 'primary'
          join source_document d on d.id = nd.document_id
          where p.status = 'publie' and n.kind = 'decouverte' and d.source_id like ? and p.published_at >= ?`,
    args: [`${SOURCE_PREFIXE}%`, depuis],
  });
  const posts = r.rows.map((row) => elementDePost({ id: Number(row.id), titre: String(row.title), depot: String(row.source_id).slice(SOURCE_PREFIXE.length), publieLe: String(row.published_at) }));
  const etat = lireEtat(await lireReglageTexte(ctx.database.db, CLE_ETAT));
  const skills = avecSkills ? etat.skills.map(elementDeSkill) : [];
  const propositions = assemblerCollections([...posts, ...skills], { depuis });
  console.log(`Collections proposées sur ${jours} jours : ${propositions.length} (à partir de ${posts.length} découverte(s) publiée(s) et ${skills.length} skill(s) relevé(s)${avecSkills ? ', NON vérifiés par la chaîne' : ` ; ${etat.skills.length} en réserve, voir --avec-skills`}). Rien n'est publié.`);
  for (const c of propositions) {
    console.log(`\n${c.titre}`);
    for (const e of c.elements) console.log(`  · ${e.nom} — ${e.lien}${e.post ? ` (post n° ${e.post})` : e.nouveau ? ' (skill nouveau)' : ' (skill relevé, date de création ancienne ou non établie)'}`);
  }
  return 0;
}
