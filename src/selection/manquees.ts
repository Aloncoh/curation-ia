// Contrôle quotidien des annonces manquées (2026-12-11, ADR 0024) : parmi les actualités détectées depuis plus de 24 h et
// toujours pas examinées par la rédaction, lesquelles sont importantes selon la formule du tri (importance.ts) ? La même
// formule sert au rattrapage dans la file ; ce contrôle rend le retard visible à chaque cycle (`npm run etat`).
// Lecture seule, sans appel au modèle.
import type { Client } from '@libsql/client';
import { attributionDe, SOURCES } from '../sources.ts';
import { memeEvenement, regrouper, SEUIL_RATTRAPAGE, type Sujet } from './importance.ts';

export const FENETRE_CONTROLE_JOURS = 7;
export const MAX_ANNONCES_SIGNALEES = 12;
/** Au-delà de ce retard, le contrôle émet un avertissement. */
export const ALERTE_HEURES = 48;

export interface AnnonceEnRetard { id: number; titre: string; sourceId: string | null; vueLe: string; heures: number; score: number; raisons: string[]; sources: number }

/** Sujets non examinés et vus dans la fenêtre : annonces importantes en retard, les mieux notées d'abord. */
export function annoncesEnRetard(lignes: readonly (Sujet & { vueLe: string })[], maintenant: string, max = MAX_ANNONCES_SIGNALEES, dejaTraites: readonly string[] = []): AnnonceEnRetard[] {
  const t = Date.parse(maintenant);
  const vues = new Map(lignes.map((l) => [l.id, l.vueLe]));
  return regrouper(lignes, (l) => l)
    .map((e) => ({ e, heures: Math.floor((t - Date.parse(vues.get(e.tete.id)!)) / 3_600_000) }))
    .filter((x) => x.heures >= 24 && x.e.note.score >= SEUIL_RATTRAPAGE)
    // Le même événement déjà examiné sous une autre actualité (autre source) n'est pas une annonce manquée.
    .filter((x) => !dejaTraites.some((t) => memeEvenement(t, x.e.tete.titre)))
    .sort((a, b) => b.e.note.score - a.e.note.score || b.heures - a.heures)
    .slice(0, max)
    .map(({ e, heures }) => ({ id: e.tete.id, titre: e.tete.titre, sourceId: e.tete.sourceId, vueLe: vues.get(e.tete.id)!, heures, score: e.note.score, raisons: e.note.raisons, sources: 1 + e.doublons.length }));
}

export async function controlerAnnoncesManquees(client: Client, maintenant: string): Promise<{ enRetard: AnnonceEnRetard[]; examinees: number; alerte: string | null }> {
  const depuis = new Date(Date.parse(maintenant) - FENETRE_CONTROLE_JOURS * 86_400_000).toISOString();
  const r = await client.execute({
    sql: `select n.id, n.title, n.first_seen_at,
            (select doc.source_id from news_item_document nd join source_document doc on doc.id = nd.document_id
              where nd.news_item_id = n.id and nd.role = 'primary') as source_id,
            (select count(distinct doc.source_id) from news_item_document nd join source_document doc on doc.id = nd.document_id
              where nd.news_item_id = n.id) as nb_sources
          from news_item n left join post_draft d on d.news_item_id = n.id
          where n.kind not in ('decouverte', 'selection') and d.id is null and n.first_seen_at >= ?`,
    args: [depuis],
  });
  const definitions = new Map(SOURCES.map((x) => [x.id, x] as const));
  const lignes = r.rows.map((row) => {
    const def = definitions.get(String(row.source_id));
    return {
      id: Number(row.id), titre: String(row.title), sourceId: row.source_id === null ? null : String(row.source_id), vueLe: String(row.first_seen_at),
      officielle: def ? attributionDe(def) === null : false, plan: def?.kind === 'feed' && def.config.plan !== undefined, signale: def?.kind === 'feed' && def.config.lettre !== undefined,
      reference: def?.kind === 'openrouter_models', sources: Number(row.nb_sources ?? 1), enRetard: false,
    };
  });
  const traites = await client.execute({
    sql: `select n.title from news_item n join post_draft d on d.news_item_id = n.id where n.first_seen_at >= ?`,
    args: [new Date(Date.parse(maintenant) - 2 * FENETRE_CONTROLE_JOURS * 86_400_000).toISOString()],
  });
  const enRetard = annoncesEnRetard(lignes, maintenant, MAX_ANNONCES_SIGNALEES, traites.rows.map((row) => String(row.title)));
  const pire = enRetard.filter((a) => a.heures >= ALERTE_HEURES).length;
  return { enRetard, examinees: lignes.length, alerte: pire > 0 ? `${pire} annonce(s) importante(s) attendent la rédaction depuis plus de ${ALERTE_HEURES} h (la plus ancienne : ${Math.max(...enRetard.map((a) => a.heures))} h).` : null };
}
