// Pilotage de la chaîne (P5) : un cycle enchaîne collecte, approfondissement, brouillons, contrôles, planification,
// traduction et publication, chacune par sa propre commande (même code qu'à la main). Le cycle :
// - ne fait rien sans --confirmer, ni pendant la pause (vérifiée avant chaque étape) ;
// - ne collecte que les sources dues (intervalle propre à chaque source) et n'approfondit qu'une fois par heure ;
// - saute une étape payante si son modèle, sa clé ou ses plafonds manquent, au lieu d'appeler sans limite ;
// - continue après l'échec d'une étape, pour que la publication du jour ne dépende pas d'une source en panne ;
// - enregistre son bilan dans le réglage `chaine.dernier_cycle`, lu par `npm run etat`.
import type { Client } from '@libsql/client';
import { fournisseur } from '../analysis/fournisseur.ts';
import { isPaused } from '../control/settings.ts';
import type { Database } from '../db/client.ts';
import { jourParis } from '../ressources/planification.ts';
import { SOURCES } from '../sources.ts';

export interface Etape {
  nom: 'collecte' | 'approfondissement' | 'brouillons' | 'controles' | 'planification' | 'decouverte' | 'redaction_decouvertes' | 'collections' | 'traduction' | 'videos' | 'valeurs_citees' | 'publication';
  script: string;
  args: string[];
  /** Variables exigées : sans elles, l'étape est sautée (étapes payantes). */
  exige?: string[];
  /** Au plus une exécution par période, en minutes. */
  cadenceMinutes?: number;
  /** Appelle le modèle : soumise au plafond du jour (CURATION_PLAFOND_JOUR_USD) en plus des plafonds de la commande. */
  payante?: boolean;
}

/**
 * Dans `exige`, la clé du fournisseur de CURATION_MODELE (ANTHROPIC_API_KEY pour un modèle Claude, DEEPSEEK_API_KEY pour
 * DeepSeek) : changer de modèle ne demande plus de modifier les étapes (passage à Claude préparé le 2026-11-13).
 */
export const CLE_DU_MODELE = '<clé du modèle>';
const variableExigee = (v: string, env: Record<string, string | undefined>) =>
  v === CLE_DU_MODELE ? (fournisseur(env.CURATION_MODELE ?? '')?.cle ?? 'clé d’un fournisseur pris en charge (CURATION_MODELE inconnu)') : v;

export const ETAPES: readonly Etape[] = [
  { nom: 'collecte', script: 'src/cli/collect.ts', args: [] },
  { nom: 'approfondissement', script: 'src/cli/approfondir.ts', args: [], cadenceMinutes: 60 },
  { nom: 'brouillons', script: 'src/cli/brouillons.ts', args: ['--confirmer'], exige: ['CURATION_MODELE', CLE_DU_MODELE, 'CURATION_MAX_ACTUALITES', 'CURATION_PLAFOND_EXECUTION_USD', 'CURATION_PLAFOND_TOTAL_USD', 'CURATION_PLAFOND_JOUR_USD'], payante: true },
  { nom: 'controles', script: 'src/cli/brouillons-recontroler.ts', args: [] },
  { nom: 'planification', script: 'src/cli/brouillons-planifier.ts', args: [] },
  // Publication des posts déjà prévus dès la planification faite (2026-11-11) : du 10 au 11 novembre, les cinq cycles ont
  // été arrêtés par la limite de durée de GitHub pendant la découverte, avant la publication finale ; plus rien ne sortait.
  // Elle reste aussi en fin de cycle pour ce que la suite prépare.
  { nom: 'publication', script: 'src/cli/publier.ts', args: ['--confirmer'] },
  // Découvertes (P6) : recherche GitHub toutes les 6 heures (plafond de l'API sans jeton), grille d1 et rédaction ensuite.
  { nom: 'decouverte', script: 'src/cli/ressources.ts', args: ['decouvrir', '--capturer'], cadenceMinutes: 360 },
  { nom: 'redaction_decouvertes', script: 'src/cli/ressources.ts', args: ['rediger', '--confirmer'], exige: ['CURATION_MODELE', CLE_DU_MODELE, 'CURATION_MAX_DECOUVERTES', 'CURATION_PLAFOND_EXECUTION_USD', 'CURATION_PLAFOND_TOTAL_USD', 'CURATION_PLAFOND_JOUR_USD'], payante: true },
  { nom: 'collections', script: 'src/cli/ressources.ts', args: ['collections', '--creer'], cadenceMinutes: 1440 },
  { nom: 'traduction', script: 'src/cli/traduire.ts', args: ['--confirmer'], exige: ['CURATION_MODELE', CLE_DU_MODELE, 'CURATION_MAX_TRADUCTIONS', 'CURATION_PLAFOND_EXECUTION_USD', 'CURATION_PLAFOND_TOTAL_USD', 'CURATION_PLAFOND_JOUR_USD'], payante: true },
  // Vidéo de la source rattachée aux posts récents (décision de l'utilisateur du 2026-11-10), avant leur publication.
  { nom: 'videos', script: 'src/cli/videos.ts', args: ['--confirmer'] },
  // Notes d'Artificial Analysis citées dans la fiche des posts de modèles (2026-12-20) : gratuit, deux requêtes au plus,
  // deux fois par jour (quota : 100 par 24 h) ; sautée tant que l'utilisateur n'a pas saisi la clé.
  { nom: 'valeurs_citees', script: 'src/cli/valeurs-citees.ts', args: [], exige: ['ARTIFICIAL_ANALYSIS_API_KEY'], cadenceMinutes: 720 },
  { nom: 'publication', script: 'src/cli/publier.ts', args: ['--confirmer'] },
];

/**
 * Cycle ciblé (2026-12-22) : avec CURATION_ACTUALITE, seule cette actualité est rédigée, puis contrôlée, planifiée,
 * traduite et publiée comme les autres. Ni collecte, ni découverte : rien d'autre ne dépense que la traduction.
 */
export const ETAPES_CIBLEES: readonly Etape['nom'][] = ['brouillons', 'controles', 'planification', 'traduction', 'publication'];

/** Intervalle par défaut d'une source sans intervalle déclaré. */
export const INTERVALLE_DEFAUT_MINUTES = 60;
export const CLE_CYCLE = 'chaine.dernier_cycle';

export interface ResultatEtape {
  nom: Etape['nom'];
  statut: 'reussie' | 'echec' | 'sautee';
  motif: string | null;
  code: number | null;
  debut: string | null;
  duree_ms: number | null;
}

export interface BilanCycle {
  debut: string;
  fin: string;
  /** `en_cours` : bilan partiel enregistré après chaque étape, qui reste si le cycle est arrêté de l'extérieur. */
  statut: 'termine' | 'pause' | 'refuse' | 'en_cours';
  sources_dues: string[];
  etapes: ResultatEtape[];
  /** Dernière exécution réelle de chaque étape, tous cycles confondus (cadences). */
  dernieres?: Record<string, string>;
}

/**
 * Part du plafond du jour que seule la traduction peut dépenser (2026-12-06, à la demande de l'utilisateur : rester sous
 * 5 $ par mois sans publier de post non traduit). La rédaction s'arrête aux trois quarts du plafond ; le quart restant
 * couvre une cinquantaine de traductions au coût moyen relevé ce jour-là (0,5649 $ pour 701 appels, soit 0,0008 $ l'un).
 */
export const PART_RESERVEE_TRADUCTION = 0.25;

/** Dépense enregistrée le jour civil (Europe/Paris) de `maintenant`, réservations sans coût connu comprises. */
export async function depenseDuJour(client: Pick<Client, 'execute'>, maintenant: string): Promise<number> {
  const r = await client.execute({ sql: 'select started_at, coalesce(actual_micro_usd, reserved_micro_usd) as cout from llm_call where started_at >= ?', args: [new Date(Date.parse(maintenant) - 2 * 86_400_000).toISOString()] });
  const jour = jourParis(maintenant);
  return r.rows.filter((x) => jourParis(String(x.started_at)) === jour).reduce((n, x) => n + Number(x.cout), 0);
}

/**
 * Plafond par mois (2026-12-06, demande de l'utilisateur : « 5 dollars par mois max total », « fais-toi un auto plafond
 * sans modifier »). Il remplace le plafond cumulé, qu'il fallait relever à la main chaque mois : la dépense du mois civil
 * (Europe/Paris) repart de zéro le 1er, sans geste de personne. Rend aussi la dépense de toujours, dont le cycle tire
 * le plafond total passé à chaque commande payante.
 */
export async function depenseDuMois(client: Pick<Client, 'execute'>, maintenant: string): Promise<{ mois: number; total: number }> {
  const r = await client.execute({ sql: 'select started_at, coalesce(actual_micro_usd, reserved_micro_usd) as cout from llm_call where started_at >= ?', args: [new Date(Date.parse(maintenant) - 33 * 86_400_000).toISOString()] });
  const mois = jourParis(maintenant).slice(0, 7);
  const t = await client.execute('select coalesce(sum(coalesce(actual_micro_usd, reserved_micro_usd)), 0) as total from llm_call');
  return { mois: r.rows.filter((x) => jourParis(String(x.started_at)).slice(0, 7) === mois).reduce((n, x) => n + Number(x.cout), 0), total: Number(t.rows[0]!.total) };
}

/** Sources à collecter maintenant : jamais réussies, ou dont le dernier succès dépasse leur intervalle. */
export async function sourcesDues(client: Pick<Client, 'execute'>, maintenant: string): Promise<string[]> {
  const r = await client.execute('select id, last_success_at, reessai_apres from source');
  const succes = new Map(r.rows.map((x) => [String(x.id), x.last_success_at === null ? null : String(x.last_success_at)]));
  // Registre d'accès (src/collect/acces.ts) : une source différée ou en attente de reprise n'est pas due.
  const reessai = new Map(r.rows.map((x) => [String(x.id), x.reessai_apres === null ? null : String(x.reessai_apres)]));
  return SOURCES.filter((s) => {
    if (s.differee) return false;
    const attente = reessai.get(s.id) ?? null;
    if (attente !== null && attente > maintenant) return false;
    const dernier = succes.get(s.id) ?? null;
    if (dernier === null) return true;
    return Date.parse(maintenant) - Date.parse(dernier) >= (s.fetchIntervalMinutes ?? INTERVALLE_DEFAUT_MINUTES) * 60_000;
  }).map((s) => s.id);
}

export async function lireCycle(client: Pick<Client, 'execute'>): Promise<BilanCycle | null> {
  const r = await client.execute({ sql: 'select value from setting where key = ?', args: [CLE_CYCLE] });
  return r.rows[0] ? (JSON.parse(String(r.rows[0].value)) as BilanCycle) : null;
}

async function ecrireCycle(client: Pick<Client, 'execute'>, bilan: BilanCycle): Promise<void> {
  await client.execute({
    sql: `insert into setting (key, value, updated_at) values (?, ?, ?) on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at`,
    args: [CLE_CYCLE, JSON.stringify(bilan), bilan.fin],
  });
}

export type Executeur = (etape: Etape, env: Record<string, string>) => Promise<{ code: number | null }>;

export interface OptionsCycle {
  database: Database;
  executer: Executeur;
  env: NodeJS.ProcessEnv;
  confirme: boolean;
  maintenant?: () => string;
}

export async function lancerCycle(o: OptionsCycle): Promise<BilanCycle> {
  const now = o.maintenant ?? (() => new Date().toISOString());
  const debut = now();
  const precedent = await lireCycle(o.database.client);
  const bilan: BilanCycle = { debut, fin: debut, statut: 'termine', sources_dues: [], etapes: [] };
  if (!o.confirme) return { ...bilan, statut: 'refuse' };
  if (await isPaused(o.database.db)) return { ...bilan, statut: 'pause' };
  bilan.sources_dues = await sourcesDues(o.database.client, debut);
  const enregistrer = async (statut: BilanCycle['statut']) => {
    bilan.fin = now();
    bilan.statut = statut;
    // Garde la date de la dernière exécution réelle de chaque étape, pour les cadences.
    bilan.dernieres = { ...(precedent?.dernieres ?? {}) };
    for (const e of bilan.etapes) if (e.statut !== 'sautee' && e.debut) bilan.dernieres[e.nom] = e.debut;
    await ecrireCycle(o.database.client, bilan);
  };

  let soldeEpuise = false;
  const ciblee = Boolean(o.env.CURATION_ACTUALITE?.trim());
  for (const etape of ETAPES) {
    const resultat =(statut: ResultatEtape['statut'], motif: string | null, code: number | null = null, depart: string | null = null, duree: number | null = null) =>
      bilan.etapes.push({ nom: etape.nom, statut, motif, code, debut: depart, duree_ms: duree });
    if (await isPaused(o.database.db)) {
      bilan.statut = 'pause';
      break;
    }
    if (ciblee && !ETAPES_CIBLEES.includes(etape.nom)) { resultat('sautee', 'cycle ciblé sur une actualité'); continue; }
    // Avec un plafond par mois, le plafond total n'est plus une variable à fournir : le cycle le calcule pour chaque étape.
    const parMois = Boolean(o.env.CURATION_PLAFOND_MOIS_USD?.trim());
    const manquantes = (etape.exige ?? []).map((v) => variableExigee(v, o.env)).filter((v) => !o.env[v]?.trim() && !(parMois && v === 'CURATION_PLAFOND_TOTAL_USD'));
    if (manquantes.length) { resultat('sautee', `variables absentes : ${manquantes.join(', ')}`); continue; }
    if (etape.nom === 'collecte' && bilan.sources_dues.length === 0) { resultat('sautee', 'aucune source due'); continue; }
    if (etape.payante && soldeEpuise) { resultat('sautee', `${MOTIF_SOLDE_EPUISE} (constaté plus tôt dans ce cycle)`); continue; }
    // Ce que l'étape peut encore dépenser aujourd'hui, en µ$ ; null pour une étape gratuite.
    let reste: number | null = null;
    // Plafond total passé à la commande quand le plafond par mois est en service : la dépense de toujours, plus ce reste.
    let totalAutorise: number | null = null;
    if (etape.payante) {
      const plafond = Math.floor(Number(o.env.CURATION_PLAFOND_JOUR_USD) * 1_000_000);
      const depense = await depenseDuJour(o.database.client, debut);
      if (!Number.isFinite(plafond) || plafond <= 0) { resultat('sautee', 'plafond du jour invalide'); continue; }
      if (depense >= plafond) { resultat('sautee', `plafond du jour atteint (${depense} µ$ sur ${plafond})`); continue; }
      const plafondEtape = etape.nom === 'traduction' ? plafond : Math.floor(plafond * (1 - PART_RESERVEE_TRADUCTION));
      if (depense >= plafondEtape) { resultat('sautee', `part du jour réservée à la traduction (${depense} µ$ sur ${plafondEtape} hors traduction)`); continue; }
      reste = plafondEtape - depense;
      if (parMois) {
        const plafondMois = Math.floor(Number(o.env.CURATION_PLAFOND_MOIS_USD) * 1_000_000);
        if (!Number.isFinite(plafondMois) || plafondMois <= 0) { resultat('sautee', 'plafond du mois invalide'); continue; }
        const d = await depenseDuMois(o.database.client, debut);
        if (d.mois >= plafondMois) { resultat('sautee', `plafond du mois atteint (${d.mois} µ$ sur ${plafondMois})`); continue; }
        reste = Math.min(reste, plafondMois - d.mois);
        totalAutorise = d.total + reste;
      }
    }
    const derniere = precedent?.dernieres?.[etape.nom] ?? null;
    if (etape.cadenceMinutes && derniere && Date.parse(debut) - Date.parse(derniere) < etape.cadenceMinutes * 60_000) { resultat('sautee', `déjà faite à ${derniere}`); continue; }
    const depart = now();
    const env: Record<string, string> = etape.nom === 'collecte' ? { CURATION_ONLY_SOURCES: bilan.sources_dues.join(',') } : {};
    // Le plafond du jour est tenu, pas seulement contrôlé à l'entrée (2026-12-06) : une étape payante ne reçoit jamais un
    // plafond d'exécution supérieur à ce qu'il lui reste pour la journée. Avant, une étape lancée juste sous le plafond
    // pouvait encore dépenser tout son plafond d'exécution.
    if (reste !== null) {
      const parExecution = Math.floor(Number(o.env.CURATION_PLAFOND_EXECUTION_USD) * 1_000_000);
      if (parExecution > 0 && reste < parExecution) env.CURATION_PLAFOND_EXECUTION_USD = (reste / 1_000_000).toFixed(6);
    }
    if (totalAutorise !== null) env.CURATION_PLAFOND_TOTAL_USD = (totalAutorise / 1_000_000).toFixed(6);
    try {
      const { code } = await o.executer(etape, env);
      // Solde du fournisseur épuisé (2026-11-12) : le bilan le dit au lieu de « code de sortie 1 », et les étapes payantes
      // suivantes du cycle sont sautées, puisque chaque appel recevrait le même refus.
      if (code !== 0 && etape.payante && (await soldeEpuiseDepuis(o.database.client, depart))) soldeEpuise = true;
      resultat(code === 0 ? 'reussie' : 'echec', code === 0 ? null : soldeEpuise && etape.payante ? MOTIF_SOLDE_EPUISE : `code de sortie ${code}`, code, depart, Date.parse(now()) - Date.parse(depart));
    } catch (e) {
      resultat('echec', e instanceof Error ? e.message.slice(0, 200) : String(e), null, depart, Date.parse(now()) - Date.parse(depart));
    }
    // Bilan partiel après chaque étape (2026-11-11) : un cycle arrêté par la limite de durée garde ses cadences, sinon
    // la découverte (toutes les 6 h) recommençait à chaque cycle et le faisait dépasser de nouveau.
    await enregistrer('en_cours');
  }
  await enregistrer(bilan.statut === 'en_cours' ? 'termine' : bilan.statut);
  await tracerCycle(o.database.client, bilan, o.env.GITHUB_RUN_ID ? `github:${o.env.GITHUB_RUN_ID}` : `local:${process.pid}`);
  return bilan;
}

/**
 * Réponse 402 de DeepSeek : « Insufficient Balance », à recharger sur la page « Top up » du compte (documentation des codes
 * d'erreur, consultée le 2026-11-12). Le rechargement est une dépense : il revient à l'utilisateur.
 */
export const MOTIF_SOLDE_EPUISE = 'solde du fournisseur épuisé (DeepSeek : réponse 402 ; Claude : crédits insuffisants) : rechargement ou crédits à faire par l’utilisateur';

/**
 * Claude (2026-11-13) : un compte sans crédit répond 400 avec « credit balance is too low » dans le message d'erreur. Ce
 * libellé n'a pas été relevé sur une réponse réelle : sans lui, l'étape échoue comme avant, avec son code de sortie.
 */
async function soldeEpuiseDepuis(client: Pick<Client, 'execute'>, depuis: string): Promise<boolean> {
  const r = await client.execute({ sql: `select 1 from llm_call where status = 'erreur' and (error = 'DeepSeek a répondu 402' or error like '%credit balance is too low%') and started_at >= ? limit 1`, args: [depuis] });
  return r.rows.length > 0;
}

/**
 * Trace durable de chaque cycle (2026-11-05) : le réglage `CLE_CYCLE` ne garde que le dernier, ce qui ne permet pas de
 * mesurer la cadence réelle du cron GitHub (6 cycles planifiés en 25 h observés ce jour-là pour un cron horaire).
 * Une ligne `run` (kind « cycle ») et une ligne `run_step` par étape ; un échec d'écriture ne fait pas échouer le cycle.
 */
async function tracerCycle(client: Pick<Client, 'execute'>, bilan: BilanCycle, origine: string): Promise<void> {
  try {
    const id = `cycle-${bilan.debut}-${Math.random().toString(36).slice(2, 8)}`;
    const echec = bilan.etapes.some((e) => e.statut === 'echec');
    await client.execute({
      sql: `insert into run (id, kind, mode, worker_id, status, started_at, finished_at, error_kind) values (?, 'cycle', 'live', ?, ?, ?, ?, ?)`,
      args: [id, origine, echec ? 'failed' : 'succeeded', bilan.debut, bilan.fin, bilan.statut === 'termine' ? null : bilan.statut],
    });
    for (const [i, e] of bilan.etapes.entries()) {
      await client.execute({
        sql: `insert into run_step (run_id, seq, name, status, started_at, finished_at, duration_ms, detail) values (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [id, i + 1, e.nom, e.statut === 'echec' ? 'failed' : 'succeeded', e.debut ?? bilan.debut, e.debut ?? bilan.debut, e.duree_ms ?? 0, JSON.stringify({ statut: e.statut, motif: e.motif, code: e.code })],
      });
    }
  } catch {
    // La trace sert à la mesure ; le cycle lui-même est déjà enregistré dans CLE_CYCLE.
  }
}

export interface Etat {
  pause: boolean;
  jour: string;
  plafond_jour: number;
  publiees_aujourdhui: number;
  en_attente: number;
  reportees: { motif: string | null; n: number }[];
  dernier_cycle: BilanCycle | null;
  depense_micro_usd: number;
}

/** Vue d'ensemble de la chaîne, pour `npm run etat`. */
export async function etatDeLaChaine(database: Database, maintenant: string, plafond: number): Promise<Etat> {
  const c = database.client;
  const jour = jourParis(maintenant);
  const publiees = await c.execute({ sql: `select published_at from post where status = 'publie' and published_at >= ?`, args: [new Date(Date.parse(maintenant) - 2 * 86_400_000).toISOString()] });
  const attente = await c.execute(`select count(*) as n from post p join publication_planifiee pp on pp.post_id = p.id where p.status = 'en_attente' and pp.etat = 'prevue'`);
  const reportees = await c.execute(`select pp.motif, count(*) as n from post p join publication_planifiee pp on pp.post_id = p.id where p.status = 'en_attente' and pp.etat = 'reportee' group by pp.motif order by n desc`);
  const depense = await c.execute('select coalesce(sum(coalesce(actual_micro_usd, reserved_micro_usd)), 0) as total from llm_call');
  return {
    pause: await isPaused(database.db),
    jour,
    plafond_jour: plafond,
    publiees_aujourdhui: publiees.rows.filter((x) => jourParis(String(x.published_at)) === jour).length,
    en_attente: Number(attente.rows[0]!.n),
    reportees: reportees.rows.map((x) => ({ motif: x.motif === null ? null : String(x.motif), n: Number(x.n) })),
    dernier_cycle: await lireCycle(c),
    depense_micro_usd: Number(depense.rows[0]!.total),
  };
}

export interface Couts {
  total_micro_usd: number;
  par_modele: { modele: string; appels: number; micro_usd: number }[];
  par_etape: { etape: string; appels: number; micro_usd: number }[];
  par_jour: { jour: string; micro_usd: number }[];
}

/** Coûts réels enregistrés (une réservation sans coût connu reste comptée), pour `npm run couts`. */
export async function coutsReels(client: Pick<Client, 'execute'>, jours = 14): Promise<Couts> {
  const DEPENSE = 'coalesce(actual_micro_usd, reserved_micro_usd)';
  const parModele = await client.execute(`select model, count(*) as n, sum(${DEPENSE}) as total from llm_call group by model order by total desc`);
  const parEtape = await client.execute(`select stage, count(*) as n, sum(${DEPENSE}) as total from llm_call group by stage order by total desc`);
  const lignes = await client.execute(`select started_at, ${DEPENSE} as cout from llm_call order by started_at desc`);
  const parJour = new Map<string, number>();
  for (const l of lignes.rows) {
    const j = jourParis(String(l.started_at));
    parJour.set(j, (parJour.get(j) ?? 0) + Number(l.cout));
  }
  return {
    total_micro_usd: parModele.rows.reduce((n, x) => n + Number(x.total), 0),
    par_modele: parModele.rows.map((x) => ({ modele: String(x.model), appels: Number(x.n), micro_usd: Number(x.total) })),
    par_etape: parEtape.rows.map((x) => ({ etape: String(x.stage), appels: Number(x.n), micro_usd: Number(x.total) })),
    par_jour: [...parJour].sort(([a], [b]) => b.localeCompare(a)).slice(0, jours).map(([jour, micro_usd]) => ({ jour, micro_usd })),
  };
}
