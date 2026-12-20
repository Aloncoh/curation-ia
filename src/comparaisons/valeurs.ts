// Valeurs citées des posts (décision de l'utilisateur du 2026-12-20). Une valeur par post de modèle, relevée chez Artificial
// Analysis puis affichée dans la fiche avec son auteur, sa date et son crédit. Rangées dans la table de réglages : aucune
// migration, et seules les valeurs réellement citées sont conservées — jamais la réponse de l'API (Data Platform Terms §2.4).
import type { Client } from '@libsql/client';
import { ATTRIBUTION_AA, valeurCitee, type ModeleAA, type ValeurCitee } from './artificial-analysis.ts';

export const CLE_VALEURS = 'comparaisons.valeurs_citees';
/** Posts examinés à chaque relevé, des plus récents aux plus anciens. */
const POSTS_MAX = 600;

const estValeur = (v: unknown): v is ValeurCitee => {
  const o = (v ?? {}) as Record<string, unknown>;
  return o.auteur === 'Artificial Analysis' && typeof o.modele === 'string' && typeof o.mesure === 'string' && typeof o.valeur === 'number' && Number.isFinite(o.valeur) && typeof o.releve === 'string' && o.credit === ATTRIBUTION_AA;
};

/** Valeurs citées par identifiant de post. Un réglage absent ou illisible ne cite rien. */
export async function lireValeursCitees(client: Pick<Client, 'execute'>): Promise<Record<string, ValeurCitee>> {
  const r = await client.execute({ sql: 'select value from setting where key = ?', args: [CLE_VALEURS] });
  if (!r.rows[0]) return {};
  try {
    const brut = JSON.parse(String(r.rows[0].value)) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(brut).filter((e): e is [string, ValeurCitee] => estValeur(e[1])));
  } catch {
    return {};
  }
}

const chaine = (v: unknown) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

/**
 * Recalcule les valeurs citées à partir d'un relevé complet. Un post dont le modèle n'est plus trouvé ou plus noté perd sa
 * valeur : on ne garde pas une note qu'on ne sait plus relire. Le nom cherché est celui du post, seul puis suivi de sa version.
 */
export async function majValeursCitees(client: Pick<Client, 'execute'>, modeles: ModeleAA[], version: number | null, maintenant: Date): Promise<{ examines: number; cites: number }> {
  const posts = await client.execute({
    sql: `select p.id, rv.content from post p join post_revision rv on rv.post_id = p.id
          where p.status = 'publie' and rv.seq = (select max(seq) from post_revision where post_id = p.id)
          order by p.id desc limit ?`,
    args: [POSTS_MAX],
  });
  const valeurs: Record<string, ValeurCitee> = {};
  for (const ligne of posts.rows) {
    let contenu: Record<string, unknown>;
    try { contenu = JSON.parse(String(ligne.content)) as Record<string, unknown>; } catch { continue; }
    const produit = chaine(contenu.produit);
    if (!produit) continue;
    const cible = chaine(contenu.version_cible);
    const v = (cible ? valeurCitee(`${produit} ${cible}`, null, modeles, version, maintenant) : null) ?? valeurCitee(produit, null, modeles, version, maintenant);
    if (v) valeurs[String(ligne.id)] = v;
  }
  await client.execute({
    sql: 'insert into setting (key, value, updated_at) values (?, ?, ?) on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at',
    args: [CLE_VALEURS, JSON.stringify(valeurs), maintenant.toISOString()],
  });
  return { examines: posts.rows.length, cites: Object.keys(valeurs).length };
}
