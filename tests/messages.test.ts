// Noms d'utilisateur et messages privés (ADR 0028) sur deux bases SQLite temporaires (projet, messages). Membres fictifs : ces tests prouvent
// les règles des modules, pas un parcours réel dans le navigateur.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type Client } from '@libsql/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ReponseConversations, ReponseFilPrive } from '@curation/contrat';
import { exporterMembre, notificationsDe } from '../src/membres/compte.ts';
import { choisirIdentifiant, identifiantValide, lireIdentifiant, membresBloques, pageDeMembre } from '../src/membres/identite.ts';
import { adresseMessages, migrerMessages } from '../src/membres/messages-base.ts';
import { LIMITES_MESSAGES, type Bases, conversationsDe, envoyerMessage, filAvec, reglerMessages, repondreDemande, supprimerMessage } from '../src/membres/messages.ts';
import { migrerMembres } from '../src/membres/migrate.ts';
import { ActionRefusee, bloquer, deciderSignalement, ecrireBio, effacerActivite, lireBio, publierPost, signalementsOuverts, signaler, signalerSansCompte } from '../src/membres/social.ts';
import { createTestDb, type TestDb } from './helpers/db.ts';

const T0 = '2026-12-17T09:00:00.000Z';
const plus = (minutes: number) => new Date(Date.parse(T0) + minutes * 60_000).toISOString();
const refus = async (p: Promise<unknown>) => p.then(() => 'accepte', (e: unknown) => (e instanceof ActionRefusee ? e.code : 'autre'));

let t: TestDb;
let c: Client;
// La base des messages est un autre fichier que la base du projet, comme sur le site.
let p: Client;
let B: Bases;
async function membre(id: string, nom: string, identifiant: string | null = null): Promise<void> {
  await c.execute({ sql: `insert into member (id, name, email, email_verified, image, terms_accepted_at, terms_version, created_at, updated_at) values (?, ?, ?, 1, null, ?, '2026-12-04', ?, ?)`, args: [id, nom, `${id}@exemple.test`, T0, T0, T0] });
  if (identifiant) await choisirIdentifiant(c, id, identifiant, T0);
}

beforeEach(async () => {
  t = await createTestDb();
  await migrerMembres(t.database);
  c = t.database.client;
  p = createClient({ url: `file:${join(t.dir, 'messages.db')}` });
  await migrerMessages(p);
  B = { membres: c, prive: p };
  await membre('a', 'Alma', 'alma');
  await membre('b', 'Boris', 'boris');
  await membre('m', 'Maya');
});
afterEach(() => { p.close(); t.cleanup(); });

describe('nom d’utilisateur', () => {
  it('se met en minuscules, accepte une arobase, refuse une mauvaise forme et les noms réservés', () => {
    expect(identifiantValide(' @Ada_L9 ')).toBe('ada_l9');
    const code = (v: unknown) => { try { identifiantValide(v); return 'accepte'; } catch (e) { return (e as ActionRefusee).code; } };
    for (const v of ['ab', '9ada', 'ada l', 'ada-l', 'adé', 'a'.repeat(21), '', null, 'аdа']) expect(code(v)).toBe('invalide');
    for (const v of ['Nodi', 'no_di', 'admin', 'OpenAI', 'curation_ai']) expect(code(v)).toBe('pris');
  });

  it('est unique, garde la présentation, et ne se change que tous les trente jours', async () => {
    expect(await refus(choisirIdentifiant(c, 'm', 'ALMA', T0))).toBe('pris');
    await ecrireBio(c, 'm', 'Je bricole des agents.', T0);
    expect(await choisirIdentifiant(c, 'm', 'maya', T0)).toBe('maya');
    expect(await lireBio(c, 'm')).toBe('Je bricole des agents.');
    expect(await choisirIdentifiant(c, 'm', 'Maya', plus(1))).toBe('maya');
    expect(await refus(choisirIdentifiant(c, 'm', 'maya2', plus(1)))).toBe('trop_vite');
    expect(await choisirIdentifiant(c, 'm', 'maya2', plus(31 * 24 * 60))).toBe('maya2');
    expect(await lireIdentifiant(c, 'm')).toBe('maya2');
  });

  it('mène à une page publique sans e-mail, et signe les posts', async () => {
    const p = await pageDeMembre(c, 'b', 'Alma');
    expect(p).toEqual({ membre: { id: 'a', nom: 'Alma', image: null, identifiant: 'alma' }, bio: '', aMoi: false, bloque: false });
    expect(JSON.stringify(p)).not.toContain('@exemple.test');
    expect(await pageDeMembre(c, null, 'personne')).toBeNull();
    const post = await publierPost(c, 'a', { genre: 'projet', titre: 'Mon projet', texte: 'Un texte assez long pour passer.', lien: 'https://exemple.org/projet' }, T0);
    expect(post.auteur.identifiant).toBe('alma');
    await bloquer(c, 'b', 'a', true, T0);
    expect((await pageDeMembre(c, 'b', 'alma'))?.bloque).toBe(true);
    expect((await membresBloques(c, 'b')).map((x) => x.id)).toEqual(['a']);
  });
});

describe('messages privés', () => {
  it('commencent par une demande d’un seul message ; y répondre l’accepte', async () => {
    await envoyerMessage(B, 'a', { a: '@boris', texte: 'Bonjour Boris' }, T0);
    expect(await refus(envoyerMessage(B, 'a', { a: 'boris', texte: 'Tu es là ?' }, plus(1)))).toBe('interdit');
    expect(await filAvec(B, 'a', 'boris')).toMatchObject({ etat: 'envoyee', peutEcrire: false });
    const [recue] = await conversationsDe(B, 'b');
    expect(recue).toMatchObject({ etat: 'recue', nonLus: 1, extrait: 'Bonjour Boris', deMoi: false, avec: { identifiant: 'alma' } });
    await envoyerMessage(B, 'b', { a: 'alma', texte: 'Bonjour Alma' }, plus(2));
    await envoyerMessage(B, 'a', { a: 'boris', texte: 'Merci !' }, plus(3));
    const fil = await filAvec(B, 'b', 'alma');
    expect(fil).toMatchObject({ etat: 'ouverte', peutEcrire: true });
    expect(fil.messages.map((x) => [x.texte, x.deMoi])).toEqual([['Bonjour Boris', false], ['Bonjour Alma', true], ['Merci !', false]]);
    expect((await conversationsDe(B, 'b'))[0]!.nonLus).toBe(0);
    ReponseFilPrive.parse(fil);
    ReponseConversations.parse({ connecte: true, nonLus: 0, conversations: await conversationsDe(B, 'a') });
  });

  it('deux envois simultanés ne font qu’une demande et un message', async () => {
    const r = await Promise.all(['un', 'deux', 'trois'].map((x) => refus(envoyerMessage(B, 'a', { a: 'boris', texte: x }, T0))));
    expect(r.filter((x) => x === 'accepte')).toHaveLength(1);
    expect((await filAvec(B, 'b', 'alma')).messages).toHaveLength(1);
  });

  it('une demande refusée disparaît chez le destinataire, sans rien dire à l’expéditeur', async () => {
    await envoyerMessage(B, 'a', { a: 'boris', texte: 'Bonjour' }, T0);
    const id = (await conversationsDe(B, 'b'))[0]!.id;
    expect(await refus(repondreDemande(B, 'a', { conversation: id, decision: 'accepter' }))).toBe('introuvable');
    expect(await refus(repondreDemande(B, 'm', { conversation: id, decision: 'accepter' }))).toBe('introuvable');
    const avant = await filAvec(B, 'a', 'boris');
    await repondreDemande(B, 'b', { conversation: id, decision: 'refuser' });
    expect(await conversationsDe(B, 'b')).toEqual([]);
    expect(await filAvec(B, 'a', 'boris')).toEqual(avant);
    expect((await conversationsDe(B, 'a'))[0]!.etat).toBe('envoyee');
  });

  it('exigent un nom d’utilisateur, un autre membre, un texte, et respectent blocage et réglage', async () => {
    expect(await refus(envoyerMessage(B, 'm', { a: 'boris', texte: 'Bonjour' }, T0))).toBe('interdit');
    expect(await refus(envoyerMessage(B, 'a', { a: 'alma', texte: 'Bonjour' }, T0))).toBe('interdit');
    expect(await refus(envoyerMessage(B, 'a', { a: 'personne', texte: 'Bonjour' }, T0))).toBe('introuvable');
    expect(await refus(envoyerMessage(B, 'a', { a: 'boris', texte: '  ' }, T0))).toBe('invalide');
    expect(await refus(envoyerMessage(B, 'a', { a: 'boris', texte: 'x'.repeat(LIMITES_MESSAGES.texte + 1) }, T0))).toBe('invalide');
    await reglerMessages(c, 'b', true, T0);
    expect(await refus(envoyerMessage(B, 'a', { a: 'boris', texte: 'Bonjour' }, T0))).toBe('interdit');
    await reglerMessages(c, 'b', false, T0);
    await envoyerMessage(B, 'a', { a: 'boris', texte: 'Bonjour' }, T0);
    await envoyerMessage(B, 'b', { a: 'alma', texte: 'Bonjour' }, T0);
    await reglerMessages(c, 'b', true, T0);
    expect(await refus(envoyerMessage(B, 'a', { a: 'boris', texte: 'Encore' }, T0))).toBe('accepte');
    await bloquer(c, 'b', 'a', true, T0);
    for (const [de, a] of [['a', 'boris'], ['b', 'alma']] as const) expect(await refus(envoyerMessage(B, de, { a, texte: 'Non' }, T0))).toBe('interdit');
    expect(await conversationsDe(B, 'b')).toEqual([]);
  });

  it('sont limités : soixante par heure, dix nouvelles conversations par jour', async () => {
    for (let i = 0; i < LIMITES_MESSAGES.demandesParJour; i++) {
      await membre(`x${i}`, `Membre ${i}`, `membre_${i}x`);
      await envoyerMessage(B, 'a', { a: `membre_${i}x`, texte: 'Bonjour' }, T0);
    }
    expect(await refus(envoyerMessage(B, 'a', { a: 'boris', texte: 'Bonjour' }, plus(5)))).toBe('trop_vite');
    expect(await refus(envoyerMessage(B, 'a', { a: 'boris', texte: 'Bonjour' }, plus(25 * 60)))).toBe('accepte');
    await envoyerMessage(B, 'b', { a: 'alma', texte: 'Oui' }, plus(25 * 60));
    for (let i = 1; i < LIMITES_MESSAGES.parHeure; i++) await envoyerMessage(B, 'b', { a: 'alma', texte: `n${i}` }, plus(25 * 60));
    expect(await refus(envoyerMessage(B, 'b', { a: 'alma', texte: 'un de trop' }, plus(25 * 60 + 1)))).toBe('trop_vite');
  });

  it('ne se suppriment que par leur auteur, texte effacé de la base', async () => {
    const m = await envoyerMessage(B, 'a', { a: 'boris', texte: 'secret-a-effacer' }, T0);
    expect(await refus(supprimerMessage(B, 'b', m.id))).toBe('introuvable');
    await supprimerMessage(B, 'a', m.id);
    expect((await filAvec(B, 'b', 'alma')).messages).toEqual([{ id: m.id, texte: '', etat: 'supprime', le: T0, deMoi: false }]);
    expect(JSON.stringify((await p.execute('select * from member_message')).rows)).not.toContain('secret-a-effacer');
  });

  it('un message reçu se signale et se masque ; un tiers ne peut ni le lire ni le signaler', async () => {
    const m = await envoyerMessage(B, 'a', { a: 'boris', texte: 'message déplacé' }, T0);
    expect(await refus(signaler(c, 'm', { objet: `d:${m.id}`, motif: 'curieux' }, T0, p))).toBe('introuvable');
    expect(await refus(signaler(c, 'a', { objet: `d:${m.id}`, motif: 'le mien' }, T0, p))).toBe('interdit');
    expect(await refus(signalerSansCompte(c, { objet: `d:${m.id}`, motif: 'sans compte, refusé', nom: 'Zoé', email: 'zoe@exemple.test' }, T0))).toBe('invalide');
    await signaler(c, 'b', { objet: `d:${m.id}`, motif: 'insultant' }, T0, p);
    const [s] = await signalementsOuverts(c, p);
    expect(s).toMatchObject({ objet: `d:${m.id}`, texte: 'message déplacé', auteur: 'Alma' });
    await deciderSignalement(c, { id: s!.id, decision: 'masquer', motif: 'Propos insultants' }, plus(1), p);
    expect((await filAvec(B, 'b', 'alma')).messages[0]).toMatchObject({ texte: '', etat: 'masque' });
    expect((await notificationsDe(c, 'a', undefined, p)).notifications[0]).toMatchObject({ type: 'masque', motif: 'Propos insultants', extrait: 'message déplacé' });
  });

  it('l’export rend les messages envoyés, jamais ceux reçus ; l’effacement retire la conversation', async () => {
    await envoyerMessage(B, 'a', { a: 'boris', texte: 'ecrit-par-alma' }, T0);
    const m = await envoyerMessage(B, 'b', { a: 'alma', texte: 'ecrit-par-boris' }, T0);
    await signaler(c, 'a', { objet: `d:${m.id}`, motif: 'essai' }, T0, p);
    const x = JSON.stringify(await exporterMembre(c, 'a', T0, p));
    expect(x).toContain('ecrit-par-alma');
    expect(x).toContain('"nom_utilisateur":"alma"');
    expect(x).not.toContain('ecrit-par-boris');
    await effacerActivite(c, 'b', p);
    for (const table of ['member_message', 'member_conversation']) expect((await p.execute(`select * from ${table}`)).rows).toHaveLength(0);
    expect((await c.execute('select * from member_report')).rows).toHaveLength(0);
    expect(await lireIdentifiant(c, 'b')).toBeNull();
    expect(await lireIdentifiant(c, 'a')).toBe('alma');
  });
});


describe('base séparée des messages', () => {
  it('la base du projet n’a aucune table de messages ; sans la base des messages, un message n’existe pas', async () => {
    const tables = (await c.execute(`select name from sqlite_master where type = 'table'`)).rows.map((r) => String(r.name));
    expect(tables).toContain('member_profile');
    expect(tables.filter((n) => /message|conversation/.test(n))).toEqual([]);
    expect((await p.execute(`select name from sqlite_master where type = 'table' and name not like 'sqlite_%' order by name`)).rows.map((r) => r.name)).toEqual(['member_conversation', 'member_message']);
    const m = await envoyerMessage(B, 'a', { a: 'boris', texte: 'hors-de-la-base-commune' }, T0);
    const tout = await Promise.all(tables.map((n) => c.execute(`select * from "${n}"`)));
    expect(JSON.stringify(tout.map((r) => r.rows))).not.toContain('hors-de-la-base-commune');
    expect(await refus(signaler(c, 'b', { objet: `d:${m.id}`, motif: 'sans base' }, T0))).toBe('introuvable');
    expect((await exporterMembre(c, 'a', T0)).messages_prives_envoyes).toEqual([]);
  });

  it('en ligne, la messagerie reste fermée sans adresse propre, et ne retombe jamais sur la base commune', () => {
    expect(adresseMessages({})).toEqual({ url: 'file:data/messages.db', authToken: null });
    expect(adresseMessages({ DATABASE_URL: 'libsql://commune.exemple.test', DATABASE_AUTH_TOKEN: 'jeton-commun' })).toBeNull();
    expect(adresseMessages({ DATABASE_URL: 'libsql://commune.exemple.test', MESSAGES_DATABASE_URL: 'libsql://commune.exemple.test' })).toBeNull();
    expect(adresseMessages({ DATABASE_URL: 'libsql://commune.exemple.test', DATABASE_AUTH_TOKEN: 'jeton-commun', MESSAGES_DATABASE_URL: 'libsql://messages.exemple.test' })).toEqual({ url: 'libsql://messages.exemple.test', authToken: null });
    expect(adresseMessages({ DATABASE_URL: 'libsql://commune.exemple.test', MESSAGES_DATABASE_URL: 'libsql://messages.exemple.test', MESSAGES_DATABASE_AUTH_TOKEN: ' jeton-messages ' })).toEqual({ url: 'libsql://messages.exemple.test', authToken: 'jeton-messages' });
  });
});

describe('isolement des messages privés', () => {
  it('aucun fichier hors de src/membres ne nomme leurs tables (agents, recherche, chaîne, scripts)', () => {
    const racine = fileURLToPath(new URL('..', import.meta.url));
    const fichiers = ['src', 'apps/web/app', 'apps/web/lib', 'apps/web/components', 'scripts'].flatMap((d) => {
      try { return readdirSync(join(racine, d), { recursive: true, encoding: 'utf8' }).map((f) => join(d, f)); } catch { return []; }
    }).filter((f) => /\.(ts|tsx|mjs)$/.test(f));
    expect(fichiers.length).toBeGreaterThan(100);
    const fautifs = fichiers.filter((f) => !f.startsWith(join('src', 'membres')) && /member_message|member_conversation/.test(readFileSync(join(racine, f), 'utf8')));
    expect(fautifs).toEqual([]);
    // Le schéma Drizzle de ces tables n'est donné qu'à la bibliothèque de connexion.
    const schema = fichiers.filter((f) => !f.startsWith(join('src', 'membres')) && /membres\/schema\.ts'/.test(readFileSync(join(racine, f), 'utf8')));
    expect(schema).toEqual([join('apps', 'web', 'lib', 'membres.ts')]);
    // Et rien de la chaîne (src/, hors membres et sa commande de migration) n'importe un module des membres.
    const imports = fichiers.filter((f) => f.startsWith('src') && !f.startsWith(join('src', 'membres')) && /from '[^']*membres\/(messages|social|compte|identite)\.ts'/.test(readFileSync(join(racine, f), 'utf8')));
    expect(imports).toEqual([]);
    // La base des messages n'est ouverte que par un fichier du site ; la chaîne et ses tâches planifiées n'en ont pas l'adresse.
    const ouvreurs = fichiers.filter((f) => !f.startsWith(join('src', 'membres')) && /messages-base\.ts'|MESSAGES_DATABASE/.test(readFileSync(join(racine, f), 'utf8')));
    expect(ouvreurs).toEqual([join('apps', 'web', 'lib', 'messagerie.ts')]);
    const taches = readdirSync(join(racine, '.github', 'workflows')).map((f) => readFileSync(join(racine, '.github', 'workflows', f), 'utf8')).join('\n');
    expect(taches).toContain('DATABASE_URL');
    expect(taches).not.toContain('MESSAGES_DATABASE');
  });
});
