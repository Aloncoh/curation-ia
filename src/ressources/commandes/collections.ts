// npm run ressources -- collections [--jours N] [--avec-skills]
// Propose des collections thématiques (collections.ts) à partir des découvertes déjà publiées et des skills relevés par
// le moteur de skills. Lecture seule : rien n'est écrit, rédigé ni publié. Par défaut, seules les découvertes publiées
// (donc vérifiées par la chaîne) entrent dans une collection ; --avec-skills ajoute les skills relevés, non vérifiés.
import { lireReglageTexte } from '../../control/settings.ts';
import { assemblerCollections, elementDePost, elementDeSkill } from '../collections.ts';
import { SOURCE_PREFIXE } from '../liste.ts';
import { CLE_ETAT, lireEtat } from '../skills.ts';
import type { ContexteCommande } from './contexte.ts';

export async function collections(args: string[], ctx: ContexteCommande): Promise<number> {
  let jours = 30;
  let avecSkills = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--jours') {
      jours = Number(args[++i]);
      if (!Number.isInteger(jours) || jours <= 0) throw new Error('--jours attend un entier positif.');
    } else if (args[i] === '--avec-skills') avecSkills = true;
    else throw new Error(`Argument inconnu : ${args[i]}. Usage : collections [--jours N] [--avec-skills]`);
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
