// Abonnements entre membres (demande du 2026-12-21) : règles, compteurs, listes, blocage, effacement, notifications.
import type { Client } from '@libsql/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ABONNEMENTS_PAR_JOUR, compteursAbonnements, listeAbonnements, membresASuivre, sAbonner } from '../src/membres/abonnements.ts';
import { exporterMembre, notificationsDe } from '../src/membres/compte.ts';
import { attribuerIdentifiant, choisirIdentifiant, lireIdentifiant } from '../src/membres/identite.ts';
import { migrerMembres } from '../src/membres/migrate.ts';
import { ActionRefusee, bloquer, effacerActivite } from '../src/membres/social.ts';
import { createTestDb, type TestDb } from './helpers/db.ts';

const T0 = '2026-12-21T09:00:00.000Z';
const plus = (minutes: number) => new Date(Date.parse(T0) + minutes * 60_000).toISOString();

let t: TestDb;
let c: Client;

async function membre(id: string, nom: string, identifiant: string | null = null): Promise<void> {
  await c.execute({ sql: `insert into member (id, name, email, email_verified, image, terms_accepted_at, terms_version, created_at, updated_at) values (?, ?, ?, 1, null, ?, '2026-12-04', ?, ?)`, args: [id, nom, `${id}@exemple.test`, T0, T0, T0] });
  if (identifiant) await c.execute({ sql: `insert into member_profile (member_id, bio, updated_at, username, username_at) values (?, '', ?, ?, ?)`, args: [id, T0, identifiant, T0] });
}
const refus = async (p: Promise<unknown>) => p.then(() => 'accepte', (e: unknown) => (e instanceof ActionRefusee ? e.code : 'autre'));

beforeEach(async () => {
  t = await createTestDb();
  await migrerMembres(t.database);
  c = t.database.client;
  await membre('a', 'Alma', 'alma');
  await membre('b', 'Boris', 'boris');
  await membre('m', 'Maya');
});
afterEach(() => t.cleanup());

describe('abonnements entre membres', () => {
  it('partent de zéro, puis comptent seulement les abonnements réels', async () => {
    expect(await compteursAbonnements(c, 'b', 'a')).toEqual({ abonnes: 0, abonnements: 0, jeSuis: false });
    expect(await sAbonner(c, 'a', 'b', true, T0)).toEqual({ abonne: true, abonnes: 1 });
    // Deux fois le même abonnement ne compte qu'une fois.
    expect(await sAbonner(c, 'a', 'b', true, plus(1))).toEqual({ abonne: true, abonnes: 1 });
    await sAbonner(c, 'm', 'b', true, plus(2));
    expect(await compteursAbonnements(c, 'b', 'a')).toEqual({ abonnes: 2, abonnements: 0, jeSuis: true });
    expect(await compteursAbonnements(c, 'a', null)).toEqual({ abonnes: 0, abonnements: 1, jeSuis: false });
    expect(await sAbonner(c, 'a', 'b', false, plus(3))).toEqual({ abonne: false, abonnes: 1 });
  });

  it('membres à suivre : ni soi, ni sans nom d’utilisateur, ni déjà suivi, ni bloqué', async () => {
    await membre('d', 'Dina', 'dina');
    const noms = async (id: string) => (await membresASuivre(c, id)).map((x) => x.nom).sort();
    // Maya n'a pas de nom d'utilisateur : elle n'a pas de page à montrer.
    expect(await noms('a')).toEqual(['Boris', 'Dina']);
    await sAbonner(c, 'a', 'b', true, T0);
    expect(await noms('a')).toEqual(['Dina']);
    await bloquer(c, 'd', 'a', true, plus(1));
    expect(await noms('a')).toEqual([]);
    expect(await noms('d')).toEqual(['Boris']);
  });

  it('tout inscrit reçoit un nom d’utilisateur, tiré de son nom et modifiable aussitôt', async () => {
    expect(await attribuerIdentifiant(c, 'm', 'Maya Lévi')).toBe('maya_levi');
    // Déjà attribué ou choisi : rien ne change.
    expect(await attribuerIdentifiant(c, 'm', 'Autre Nom')).toBe('maya_levi');
    expect(await choisirIdentifiant(c, 'm', 'maya', plus(1))).toBe('maya');
    for (const [id, nom, forme] of [['n1', 'Boris', /^boris\d{3,4}$/], ['n2', 'Claude', /^claude\d{3,4}$/], ['n3', 'נועם', /^membre\d{3,4}$/], ['n4', '42', /^membre\d{3,4}$/]] as const) {
      await membre(id, nom);
      expect(await attribuerIdentifiant(c, id, nom)).toMatch(forme);
      expect(await lireIdentifiant(c, id)).toMatch(forme);
    }
  });

  it('refuse de s’abonner à soi-même, à un membre inconnu ou à une entrée invalide', async () => {
    expect(await refus(sAbonner(c, 'a', 'a', true, T0))).toBe('interdit');
    expect(await refus(sAbonner(c, 'a', 'personne', true, T0))).toBe('introuvable');
    expect(await refus(sAbonner(c, 'a', 42, true, T0))).toBe('invalide');
  });

  it('un blocage, dans un sens ou dans l’autre, retire et empêche l’abonnement', async () => {
    await sAbonner(c, 'a', 'b', true, T0);
    await sAbonner(c, 'b', 'a', true, T0);
    await bloquer(c, 'b', 'a', true, plus(1));
    expect(await compteursAbonnements(c, 'a', null)).toMatchObject({ abonnes: 0, abonnements: 0 });
    expect(await refus(sAbonner(c, 'a', 'b', true, plus(2)))).toBe('interdit');
    expect(await refus(sAbonner(c, 'b', 'a', true, plus(2)))).toBe('interdit');
    await bloquer(c, 'b', 'a', false, plus(3));
    expect(await refus(sAbonner(c, 'a', 'b', true, plus(4)))).toBe('accepte');
  });

  it('limite les nouveaux abonnements par jour', async () => {
    for (let i = 0; i < ABONNEMENTS_PAR_JOUR; i++) {
      await membre(`x${i}`, `X${i}`);
      await sAbonner(c, 'a', `x${i}`, true, plus(i % 60));
    }
    expect(await refus(sAbonner(c, 'a', 'b', true, plus(61)))).toBe('trop_vite');
    expect(await refus(sAbonner(c, 'a', 'b', true, plus(24 * 60 + 61)))).toBe('accepte');
  });

  it('liste les abonnés et les abonnements, sans les membres que le lecteur a bloqués', async () => {
    await sAbonner(c, 'a', 'b', true, T0);
    await sAbonner(c, 'm', 'b', true, plus(1));
    expect((await listeAbonnements(c, 'b', 'abonnes', null)).map((x) => x.membre.nom)).toEqual(['Maya', 'Alma']);
    expect((await listeAbonnements(c, 'a', 'abonnements', null)).map((x) => x.membre.identifiant)).toEqual(['boris']);
    await bloquer(c, 'b', 'm', true, plus(2));
    // Le blocage a aussi retiré l'abonnement de Maya.
    expect((await listeAbonnements(c, 'b', 'abonnes', 'b')).map((x) => x.membre.nom)).toEqual(['Alma']);
  });

  it('prévient le membre suivi, avec un lien vers la page de l’abonné', async () => {
    await sAbonner(c, 'a', 'b', true, T0);
    await sAbonner(c, 'm', 'b', true, plus(1));
    const { notifications } = await notificationsDe(c, 'b');
    expect(notifications.filter((n) => n.type === 'abonne').map((n) => [n.nom, n.cible])).toEqual([['Maya', null], ['Alma', 'u:alma']]);
  });

  it('figure dans l’export et disparaît avec le compte', async () => {
    await sAbonner(c, 'a', 'b', true, T0);
    await sAbonner(c, 'b', 'a', true, T0);
    expect((await exporterMembre(c, 'a', plus(1))).abonnements).toEqual([{ membre: 'b', le: T0 }]);
    await effacerActivite(c, 'a');
    expect(await compteursAbonnements(c, 'b', null)).toMatchObject({ abonnes: 0, abonnements: 0 });
  });
});
