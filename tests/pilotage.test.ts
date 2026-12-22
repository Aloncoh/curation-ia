// Pilotage de la chaîne (P5) : ordre des étapes, pause, étapes payantes sans plafonds, sources dues, cadence de
// l'approfondissement, état et coûts. Faux exécuteur : aucune commande lancée, aucun réseau.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setPaused } from '../src/control/settings.ts';
import { coutsReels, ETAPES, etatDeLaChaine, lancerCycle, lireCycle, MOTIF_SOLDE_EPUISE, sourcesDues, type Etape } from '../src/pilotage/pilotage.ts';
import { SOURCES } from '../src/sources.ts';
import { createTestDb, type TestDb } from './helpers/db.ts';
import { ajouterActualite, socle } from './helpers/publications.ts';

let t: TestDb;
beforeEach(async () => {
  t = await createTestDb();
  await socle(t.database.client);
});
afterEach(() => t.cleanup());

const PLAFONDS = { CURATION_MODELE: 'deepseek-flash', DEEPSEEK_API_KEY: 'cle-de-test', ARTIFICIAL_ANALYSIS_API_KEY: 'cle-de-test', CURATION_MAX_ACTUALITES: '20', CURATION_MAX_TRADUCTIONS: '40', CURATION_MAX_DECOUVERTES: '3', CURATION_PLAFOND_EXECUTION_USD: '0.05', CURATION_PLAFOND_TOTAL_USD: '3.99', CURATION_PLAFOND_JOUR_USD: '0.20' };

function faux(codes: Partial<Record<Etape['nom'], number>> = {}) {
  const appels: { nom: string; env: Record<string, string> }[] = [];
  return { appels, executer: async (e: Etape, env: Record<string, string>) => { appels.push({ nom: e.nom, env }); return { code: codes[e.nom] ?? 0 }; } };
}

describe('cycle', () => {
  it('enchaîne les neuf étapes dans l\'ordre et enregistre son bilan', async () => {
    const f = faux({ collecte: 1 });
    const bilan = await lancerCycle({ database: t.database, executer: f.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T09:02:00.000Z' });
    expect(f.appels.map((a) => a.nom)).toEqual(ETAPES.map((e) => e.nom));
    // Une étape en échec n'empêche pas la publication du jour.
    expect(bilan.etapes.find((e) => e.nom === 'collecte')).toMatchObject({ statut: 'echec', code: 1 });
    expect(bilan.etapes.find((e) => e.nom === 'publication')!.statut).toBe('reussie');
    expect((await lireCycle(t.database.client))!.debut).toBe('2026-11-03T09:02:00.000Z');
  });

  it('cycle ciblé : ni collecte ni découverte, seulement la rédaction et ce qui la publie', async () => {
    const f = faux();
    const bilan = await lancerCycle({ database: t.database, executer: f.executer, env: { ...PLAFONDS, CURATION_ACTUALITE: '11208' }, confirme: true });
    expect(f.appels.map((a) => a.nom)).toEqual(['brouillons', 'controles', 'planification', 'publication', 'traduction', 'publication']);
    expect(bilan.etapes.find((e) => e.nom === 'collecte')).toMatchObject({ statut: 'sautee', motif: 'cycle ciblé sur une actualité' });
  });

  it('enregistre un bilan partiel après chaque étape : un cycle coupé garde la cadence de la découverte', async () => {
    let pendantLaTraduction: Awaited<ReturnType<typeof lireCycle>> = null;
    const executer = async (e: Etape) => {
      if (e.nom === 'traduction') pendantLaTraduction = await lireCycle(t.database.client);
      return { code: 0 };
    };
    await lancerCycle({ database: t.database, executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T09:02:00.000Z' });
    expect(pendantLaTraduction).toMatchObject({ statut: 'en_cours', dernieres: { decouverte: '2026-11-03T09:02:00.000Z', publication: '2026-11-03T09:02:00.000Z' } });
    expect((await lireCycle(t.database.client))!.statut).toBe('termine');
  });

  it('refuse sans --confirmer et ne fait rien pendant la pause', async () => {
    const f = faux();
    expect((await lancerCycle({ database: t.database, executer: f.executer, env: PLAFONDS, confirme: false })).statut).toBe('refuse');
    await setPaused(t.database, true, 'x');
    expect((await lancerCycle({ database: t.database, executer: f.executer, env: PLAFONDS, confirme: true })).statut).toBe('pause');
    expect(f.appels).toEqual([]);
  });

  it('saute les étapes payantes sans modèle, clé ou plafonds', async () => {
    const f = faux();
    const bilan = await lancerCycle({ database: t.database, executer: f.executer, env: { CURATION_MODELE: 'deepseek-flash' }, confirme: true });
    expect(f.appels.map((a) => a.nom)).toEqual(['collecte', 'approfondissement', 'controles', 'planification', 'publication', 'decouverte', 'collections', 'videos', 'publication']);
    expect(bilan.etapes.find((e) => e.nom === 'brouillons')!.motif).toContain('DEEPSEEK_API_KEY');
  });

  it('exige la clé du fournisseur du modèle choisi', async () => {
    const claude = { ...PLAFONDS, CURATION_MODELE: 'claude-haiku-5-5' };
    const sans = faux();
    const bilan = await lancerCycle({ database: t.database, executer: sans.executer, env: claude, confirme: true });
    expect(bilan.etapes.find((e) => e.nom === 'brouillons')!.motif).toContain('ANTHROPIC_API_KEY');
    expect(sans.appels.map((a) => a.nom)).not.toContain('brouillons');
    const avec = faux();
    await lancerCycle({ database: t.database, executer: avec.executer, env: { ...claude, ANTHROPIC_API_KEY: 'cle-de-test' }, confirme: true });
    expect(avec.appels.map((a) => a.nom)).toEqual(expect.arrayContaining(['brouillons', 'redaction_decouvertes', 'traduction']));
  });

  it('ne collecte que les sources dues et n\'approfondit qu\'une fois par heure', async () => {
    const c = t.database.client;
    // Les sources différées (registre d'accès) ne sont jamais dues ; toutes les autres le sont au premier cycle.
    const actives = SOURCES.filter((s) => !s.differee);
    const toutes = await sourcesDues(c, '2026-11-03T09:00:00.000Z');
    expect(toutes).toHaveLength(actives.length);
    expect(actives.length).toBeLessThan(SOURCES.length);
    const f = faux();
    await lancerCycle({ database: t.database, executer: f.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T09:00:00.000Z' });
    expect(f.appels[0]!.env.CURATION_ONLY_SOURCES!.split(',')).toHaveLength(actives.length);
    // Toutes les sources viennent de réussir : aucune n'est due 5 minutes plus tard, et l'approfondissement attend.
    for (const s of SOURCES) {
      await c.execute({ sql: `insert or ignore into source (id, kind, name, config, allowed_hosts, created_at) values (?, 'feed', ?, '{}', '[]', 'x')`, args: [s.id, s.id] });
      await c.execute({ sql: `update source set last_success_at = '2026-11-03T09:00:30.000Z' where id = ?`, args: [s.id] });
    }
    const g = faux();
    const bilan = await lancerCycle({ database: t.database, executer: g.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T09:05:00.000Z' });
    expect(bilan.etapes.slice(0, 2).map((e) => [e.nom, e.statut])).toEqual([['collecte', 'sautee'], ['approfondissement', 'sautee']]);
    expect(g.appels.map((a) => a.nom)).not.toContain('approfondissement');
  });

  it('une source en attente de reprise (registre d’accès) n’est pas due avant sa date', async () => {
    const c = t.database.client;
    const id = SOURCES.find((s) => !s.differee)!.id;
    await c.execute({ sql: `insert or ignore into source (id, kind, name, config, allowed_hosts, created_at) values (?, 'feed', ?, '{}', '[]', 'x')`, args: [id, id] });
    await c.execute({ sql: `update source set reessai_apres = '2026-11-03T12:00:00.000Z' where id = ?`, args: [id] });
    expect(await sourcesDues(c, '2026-11-03T09:00:00.000Z')).not.toContain(id);
    expect(await sourcesDues(c, '2026-11-03T12:00:01.000Z')).toContain(id);
  });
});

describe('plafond du jour', () => {
  it('saute les étapes payantes quand la dépense du jour atteint le plafond', async () => {
    await ajouterActualite(t.database.client, 1);
    await t.database.client.execute(`insert into llm_call (run_id, news_item_id, stage, attempt, model, prompt_version, status, reserved_micro_usd, actual_micro_usd, started_at) values ('r', 1, 'traduction', 1, 'deepseek-flash', 't1', 'reussi', 300000, 250000, '2026-11-03T06:00:00.000Z')`);
    const f = faux();
    const bilan = await lancerCycle({ database: t.database, executer: f.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T09:00:00.000Z' });
    expect(f.appels.map((a) => a.nom)).not.toContain('brouillons');
    expect(f.appels.map((a) => a.nom)).not.toContain('traduction');
    expect(bilan.etapes.find((e) => e.nom === 'traduction')!.motif).toContain('plafond du jour atteint');
    // Le lendemain (Europe/Paris), le compteur repart de zéro.
    const g = faux();
    await lancerCycle({ database: t.database, executer: g.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-04T09:00:00.000Z' });
    expect(g.appels.map((a) => a.nom)).toContain('traduction');
  });

  const depenseDuMatin = (microUsd: number) =>
    t.database.client.execute(`insert into llm_call (run_id, news_item_id, stage, attempt, model, prompt_version, status, reserved_micro_usd, actual_micro_usd, started_at) values ('r', 1, 'redaction', 1, 'deepseek-flash', 't1', 'reussi', ${microUsd}, ${microUsd}, '2026-11-03T06:00:00.000Z')`);
  const plafondRecu = (appels: { nom: string; env: Record<string, string> }[], nom: string) => appels.find((a) => a.nom === nom)?.env.CURATION_PLAFOND_EXECUTION_USD;

  it('réserve un quart du plafond du jour à la traduction (2026-12-06)', async () => {
    await ajouterActualite(t.database.client, 1);
    // 0,16 $ dépensés sur un plafond de 0,20 $ : la rédaction s'arrête à 0,15 $, la traduction garde le reste.
    await depenseDuMatin(160_000);
    const f = faux();
    const bilan = await lancerCycle({ database: t.database, executer: f.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T09:00:00.000Z' });
    const noms = f.appels.map((a) => a.nom);
    expect(noms).not.toContain('brouillons');
    expect(noms).not.toContain('redaction_decouvertes');
    expect(bilan.etapes.find((e) => e.nom === 'brouillons')!.motif).toContain('réservée à la traduction');
    expect(noms).toContain('traduction');
    // Elle ne reçoit que ce qu'il reste de la journée : 0,20 − 0,16 = 0,04 $, sous son plafond d'exécution de 0,05 $.
    expect(plafondRecu(f.appels, 'traduction')).toBe('0.040000');
  });

  it('ne donne jamais à une étape plus que ce qu’il reste de la journée (2026-12-06)', async () => {
    await ajouterActualite(t.database.client, 1);
    // Sans dépense : chaque étape garde son plafond d'exécution habituel.
    const sans = faux();
    await lancerCycle({ database: t.database, executer: sans.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T05:00:00.000Z' });
    expect(plafondRecu(sans.appels, 'brouillons')).toBeUndefined();
    // 0,12 $ dépensés : il reste 0,03 $ à la rédaction (0,15 − 0,12) et 0,08 $ à la traduction, plus que ses 0,05 $.
    await depenseDuMatin(120_000);
    const f = faux();
    await lancerCycle({ database: t.database, executer: f.executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-03T09:00:00.000Z' });
    expect(plafondRecu(f.appels, 'brouillons')).toBe('0.030000');
    expect(plafondRecu(f.appels, 'redaction_decouvertes')).toBe('0.030000');
    expect(plafondRecu(f.appels, 'traduction')).toBeUndefined();
  });
});

describe('solde du fournisseur épuisé', () => {
  it('le bilan nomme le solde épuisé et saute les étapes payantes suivantes (2026-11-12)', async () => {
    await ajouterActualite(t.database.client, 1);
    const appels: string[] = [];
    const executer = async (e: Etape) => {
      appels.push(e.nom);
      if (e.nom !== 'brouillons') return { code: 0 };
      await t.database.client.execute(`insert into llm_call (run_id, news_item_id, stage, attempt, model, prompt_version, status, reserved_micro_usd, error, started_at) values ('r', 1, 'qualification', 1, 'deepseek-flash', 's5', 'erreur', 5000, 'DeepSeek a répondu 402', '2026-11-12T08:00:00.000Z')`);
      return { code: 1 };
    };
    const bilan = await lancerCycle({ database: t.database, executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-12T08:00:00.000Z' });
    expect(bilan.etapes.find((e) => e.nom === 'brouillons')).toMatchObject({ statut: 'echec', motif: MOTIF_SOLDE_EPUISE });
    for (const nom of ['redaction_decouvertes', 'traduction'] as const) expect(bilan.etapes.find((e) => e.nom === nom)).toMatchObject({ statut: 'sautee' });
    expect(appels).not.toContain('traduction');
    // Les étapes gratuites continuent : la publication du jour a bien lieu.
    expect(appels.filter((n) => n === 'publication')).toHaveLength(2);
  });

  it('un échec sans refus de paiement garde le motif habituel', async () => {
    const bilan = await lancerCycle({ database: t.database, executer: faux({ brouillons: 1 }).executer, env: PLAFONDS, confirme: true, maintenant: () => '2026-11-12T08:00:00.000Z' });
    expect(bilan.etapes.find((e) => e.nom === 'brouillons')!.motif).toBe('code de sortie 1');
    expect(bilan.etapes.find((e) => e.nom === 'traduction')!.statut).toBe('reussie');
  });
});

describe('état et coûts', () => {
  it('résume la file, les reportées par motif et la dépense', async () => {
    const c = t.database.client;
    await ajouterActualite(c, 1);
    const { postId } = await ajouterActualite(c, 2);
    await c.execute({ sql: `update publication_planifiee set etat = 'reportee', motif = 'doublon_possible' where post_id = ?`, args: [postId] });
    await c.execute(`insert into llm_call (run_id, news_item_id, stage, attempt, model, prompt_version, status, reserved_micro_usd, actual_micro_usd, started_at) values ('r', 1, 'traduction', 1, 'deepseek-flash', 't1', 'reussi', 900, 500, '2026-11-03T08:00:00.000Z'), ('r', 1, 'redaction', 1, 'deepseek-flash', 'p3', 'erreur', 700, null, '2026-11-02T08:00:00.000Z')`);
    const e = await etatDeLaChaine(t.database, '2026-11-03T09:00:00.000Z', 20);
    expect(e).toMatchObject({ pause: false, jour: '2026-11-03', publiees_aujourdhui: 0, en_attente: 1, reportees: [{ motif: 'doublon_possible', n: 1 }], depense_micro_usd: 1200 });
    const couts = await coutsReels(c);
    expect(couts.total_micro_usd).toBe(1200);
    expect(couts.par_etape).toEqual([{ etape: 'redaction', appels: 1, micro_usd: 700 }, { etape: 'traduction', appels: 1, micro_usd: 500 }]);
    expect(couts.par_jour).toEqual([{ jour: '2026-11-03', micro_usd: 500 }, { jour: '2026-11-02', micro_usd: 700 }]);
  });
});

describe('plafond du mois (2026-12-06)', () => {
  // Le plafond total n'est plus fourni : le cycle le calcule. Plafond du mois : 1 $.
  const { CURATION_PLAFOND_TOTAL_USD: _total, ...sansTotal } = PLAFONDS;
  const ENV = { ...sansTotal, CURATION_PLAFOND_MOIS_USD: '1.00' };
  const depenseLe = (quand: string, microUsd: number, essai: number) =>
    t.database.client.execute(`insert into llm_call (run_id, news_item_id, stage, attempt, model, prompt_version, status, reserved_micro_usd, actual_micro_usd, started_at) values ('r', 1, 'redaction', ${essai}, 'deepseek-flash', 't1', 'reussi', ${microUsd}, ${microUsd}, '${quand}')`);
  const recu = (appels: { nom: string; env: Record<string, string> }[], nom: string, cle: string) => appels.find((a) => a.nom === nom)?.env[cle];

  it('remplace le plafond cumulé : les étapes payantes tournent sans lui et reçoivent un total calculé', async () => {
    await ajouterActualite(t.database.client, 1);
    await depenseLe('2026-10-15T10:00:00.000Z', 3_000_000, 1);
    await depenseLe('2026-11-01T10:00:00.000Z', 100_000, 2);
    const f = faux();
    await lancerCycle({ database: t.database, executer: f.executer, env: ENV, confirme: true, maintenant: () => '2026-11-03T09:00:00.000Z' });
    // Dépense de toujours 3,10 $ ; la rédaction peut encore dépenser 0,15 $ aujourd'hui, la traduction 0,20 $.
    expect(recu(f.appels, 'brouillons', 'CURATION_PLAFOND_TOTAL_USD')).toBe('3.250000');
    expect(recu(f.appels, 'traduction', 'CURATION_PLAFOND_TOTAL_USD')).toBe('3.300000');
    // Sans plafond du mois ni plafond total, rien de payant ne tourne.
    const g = faux();
    await lancerCycle({ database: t.database, executer: g.executer, env: sansTotal, confirme: true, maintenant: () => '2026-11-03T10:00:00.000Z' });
    expect(g.appels.map((a) => a.nom)).not.toContain('brouillons');
  });

  it('arrête les étapes payantes quand le mois est dépensé, et repart le 1er du mois suivant', async () => {
    await ajouterActualite(t.database.client, 1);
    await depenseLe('2026-11-01T10:00:00.000Z', 1_000_000, 1);
    const f = faux();
    const bilan = await lancerCycle({ database: t.database, executer: f.executer, env: ENV, confirme: true, maintenant: () => '2026-11-03T09:00:00.000Z' });
    expect(f.appels.map((a) => a.nom)).not.toContain('brouillons');
    expect(bilan.etapes.find((e) => e.nom === 'traduction')!.motif).toContain('plafond du mois atteint');
    const g = faux();
    await lancerCycle({ database: t.database, executer: g.executer, env: ENV, confirme: true, maintenant: () => '2026-12-01T09:00:00.000Z' });
    expect(g.appels.map((a) => a.nom)).toContain('brouillons');
  });

  it('ne donne à une étape que ce qu’il reste du mois', async () => {
    await ajouterActualite(t.database.client, 1);
    await depenseLe('2026-11-01T10:00:00.000Z', 980_000, 1);
    const f = faux();
    await lancerCycle({ database: t.database, executer: f.executer, env: ENV, confirme: true, maintenant: () => '2026-11-03T09:00:00.000Z' });
    expect(recu(f.appels, 'brouillons', 'CURATION_PLAFOND_EXECUTION_USD')).toBe('0.020000');
    expect(recu(f.appels, 'brouillons', 'CURATION_PLAFOND_TOTAL_USD')).toBe('1.000000');
  });
});
