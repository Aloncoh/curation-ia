// Activité des membres (ADR 0026) sur une base SQLite temporaire : « J'aime », enregistrements, commentaires, posts
// de membres, signalements, modération, blocages, effacement. Membres et publications fictifs : ces tests prouvent
// les règles du module, pas un parcours réel dans le navigateur.
import type { Client } from '@libsql/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { exporterMembre, marquerNotificationsVues, notificationsDe } from '../src/membres/compte.ts';
import { migrerMembres } from '../src/membres/migrate.ts';
import {
  ActionRefusee, LIMITES, basculer, bloquer, commentairesDe, commenter, contenuSignalable, deciderSignalement, ecrireBio, effacerActivite, enregistres, estModerateur, etats, lireBio,
  postDeMembre, postsDeMembres, publierPost, signalementsOuverts, signaler, signalerSansCompte, supprimerCommentaire, supprimerPost,
} from '../src/membres/social.ts';
import { createTestDb, type TestDb } from './helpers/db.ts';
import { ajouterActualite, socle } from './helpers/publications.ts';

const T0 = '2026-12-14T09:00:00.000Z';
const plus = (minutes: number) => new Date(Date.parse(T0) + minutes * 60_000).toISOString();
const POST = { genre: 'decouverte', titre: 'Un dépôt utile pour les agents', texte: 'Ce dépôt regroupe des exemples commentés, testés par son auteur.', lien: 'https://github.com/exemple/depot' };

let t: TestDb;
let c: Client;
let publie: number;
let enAttente: number;

async function membre(id: string, nom: string): Promise<void> {
  await c.execute({ sql: `insert into member (id, name, email, email_verified, image, terms_accepted_at, terms_version, created_at, updated_at) values (?, ?, ?, 1, null, ?, '2026-12-04', ?, ?)`, args: [id, nom, `${id}@exemple.test`, T0, T0, T0] });
}
const refus = async (p: Promise<unknown>) => p.then(() => 'accepte', (e: unknown) => (e instanceof ActionRefusee ? e.code : 'autre'));

beforeEach(async () => {
  t = await createTestDb();
  await migrerMembres(t.database);
  c = t.database.client;
  await socle(c);
  publie = (await ajouterActualite(c, 1, { statut: 'publie' })).postId;
  enAttente = (await ajouterActualite(c, 2, { statut: 'en_attente' })).postId;
  await membre('a', 'Alma');
  await membre('b', 'Boris');
  await membre('m', 'Maya');
});
afterEach(() => t.cleanup());

describe('« J’aime » et enregistrements', () => {
  it('partent de zéro, se posent, se retirent, et comptent les membres réels', async () => {
    const cible = `p:${publie}`;
    expect((await etats(c, 'a', [cible]))[cible]).toEqual({ likes: 0, commentaires: 0, aime: false, enregistre: false });
    expect(await basculer(c, 'a', 'like', cible, T0)).toEqual({ actif: true, likes: 1 });
    expect(await basculer(c, 'b', 'like', cible, T0)).toEqual({ actif: true, likes: 2 });
    expect(await basculer(c, 'a', 'like', cible, plus(1))).toEqual({ actif: false, likes: 1 });
    expect((await basculer(c, 'a', 'save', cible, plus(2))).actif).toBe(true);
    expect((await etats(c, 'a', [cible]))[cible]).toEqual({ likes: 1, commentaires: 0, aime: false, enregistre: true });
    expect((await etats(c, null, [cible]))[cible]).toEqual({ likes: 1, commentaires: 0, aime: false, enregistre: false });
    expect(await enregistres(c, 'a')).toEqual([cible]);
    expect(await enregistres(c, 'b')).toEqual([]);
  });

  it('refusent une publication non publiée, une cible ou une action inconnue', async () => {
    expect(await refus(basculer(c, 'a', 'like', `p:${enAttente}`, T0))).toBe('introuvable');
    expect(await refus(basculer(c, 'a', 'like', 'p:9999', T0))).toBe('introuvable');
    // Mode aperçu du site (développement) : une publication planifiée y est montrée, donc acceptée.
    expect((await basculer(c, 'a', 'like', `p:${enAttente}`, T0, true)).actif).toBe(true);
    expect((await commenter(c, 'a', { cible: `p:${enAttente}`, texte: 'En aperçu.' }, T0, true)).texte).toBe('En aperçu.');
    expect(await refus(basculer(c, 'a', 'like', "p:1' or 1=1", T0))).toBe('invalide');
    expect(await refus(basculer(c, 'a', 'vote', `p:${publie}`, T0))).toBe('invalide');
    expect(await refus(etats(c, 'a', Array.from({ length: 51 }, (_, i) => `p:${i + 1}`)))).toBe('invalide');
  });
});

describe('commentaires', () => {
  it('s’écrivent, se répondent sur un seul niveau et se comptent', async () => {
    const cible = `p:${publie}`;
    const premier = await commenter(c, 'a', { cible, texte: '  Merci pour la source.‮\u0007  ' }, T0);
    expect(premier).toMatchObject({ texte: 'Merci pour la source.', parent: null, aMoi: true, auteur: { id: 'a', nom: 'Alma' } });
    const reponse = await commenter(c, 'b', { cible, texte: 'Même avis.', parent: premier.id }, plus(1));
    expect(reponse.parent).toBe(premier.id);
    expect(await refus(commenter(c, 'a', { cible, texte: 'Trop profond', parent: reponse.id }, plus(2)))).toBe('introuvable');
    expect(await refus(commenter(c, 'a', { cible: `p:${enAttente}`, texte: 'Hors ligne' }, plus(2)))).toBe('introuvable');
    expect(await refus(commenter(c, 'a', { cible, texte: '   ' }, plus(2)))).toBe('invalide');
    expect(await refus(commenter(c, 'a', { cible, texte: 'x'.repeat(LIMITES.commentaire + 1) }, plus(2)))).toBe('invalide');
    const vus = await commentairesDe(c, 'b', cible);
    expect(vus.map((x) => [x.texte, x.aMoi])).toEqual([['Merci pour la source.', false], ['Même avis.', true]]);
    expect((await etats(c, null, [cible]))[cible]?.commentaires).toBe(2);
  });

  it('ne se suppriment que par leur auteur ; le texte est effacé et les réponses ne sont plus montrées', async () => {
    const cible = `p:${publie}`;
    const premier = await commenter(c, 'a', { cible, texte: 'À retirer.' }, T0);
    await commenter(c, 'b', { cible, texte: 'Réponse.', parent: premier.id }, plus(1));
    expect(await refus(supprimerCommentaire(c, 'b', premier.id))).toBe('introuvable');
    await supprimerCommentaire(c, 'a', premier.id);
    expect(await commentairesDe(c, null, cible)).toEqual([]);
    expect((await c.execute({ sql: 'select body, status from member_comment where id = ?', args: [premier.id] })).rows[0]).toMatchObject({ body: '', status: 'supprime' });
    expect(await refus(supprimerCommentaire(c, 'a', premier.id))).toBe('introuvable');
  });

  it('sont limités à trente par heure et par membre', async () => {
    const cible = `p:${publie}`;
    for (let i = 0; i < LIMITES.commentairesParHeure; i++) await commenter(c, 'a', { cible, texte: `Commentaire ${i}` }, plus(i));
    expect(await refus(commenter(c, 'a', { cible, texte: 'Un de trop' }, plus(31)))).toBe('trop_vite');
    await commenter(c, 'b', { cible, texte: 'Un autre membre écrit encore.' }, plus(31));
    await commenter(c, 'a', { cible, texte: 'Une heure après le premier.' }, plus(61));
  });
});

describe('posts de membres', () => {
  it('se publient avec un lien https, se lisent, s’aiment, se commentent et se suppriment', async () => {
    const post = await publierPost(c, 'a', { ...POST, titre: '  Un   dépôt\nutile pour les agents ' }, T0);
    expect(post).toMatchObject({ genre: 'decouverte', titre: 'Un dépôt utile pour les agents', lien: POST.lien, aMoi: true, cible: `m:${post.id}` });
    expect((await postsDeMembres(c, 'b')).map((p) => [p.id, p.aMoi])).toEqual([[post.id, false]]);
    expect((await basculer(c, 'b', 'like', post.cible, plus(1))).likes).toBe(1);
    await commenter(c, 'b', { cible: post.cible, texte: 'Bien vu.' }, plus(2));
    expect(await refus(supprimerPost(c, 'b', post.id))).toBe('introuvable');
    await supprimerPost(c, 'a', post.id);
    expect(await postDeMembre(c, 'a', post.id)).toBeNull();
    expect(await postsDeMembres(c, null)).toEqual([]);
    expect(await refus(basculer(c, 'b', 'like', post.cible, plus(3)))).toBe('introuvable');
    expect((await c.execute({ sql: 'select title, body, url from member_post where id = ?', args: [post.id] })).rows[0]).toMatchObject({ title: '', body: '', url: '' });
  });

  it('refusent un lien non https, local ou avec identifiants, un type inconnu et un texte trop court', async () => {
    for (const lien of ['http://exemple.org/x', 'https://localhost/x', 'https://127.0.0.1/x', 'https://u:p@exemple.org/x', 'javascript:alert(1)', 'exemple.org']) {
      expect(await refus(publierPost(c, 'a', { ...POST, lien }, T0))).toBe('invalide');
    }
    expect(await refus(publierPost(c, 'a', { ...POST, genre: 'analyse' }, T0))).toBe('invalide');
    expect(await refus(publierPost(c, 'a', { ...POST, texte: 'Trop court.' }, T0))).toBe('invalide');
    expect(await refus(publierPost(c, 'a', { ...POST, titre: 'x'.repeat(LIMITES.titre + 1) }, T0))).toBe('invalide');
  });

  it('sont limités à cinq par jour et par membre', async () => {
    for (let i = 0; i < LIMITES.postsParJour; i++) await publierPost(c, 'a', POST, plus(i));
    expect(await refus(publierPost(c, 'a', POST, plus(10)))).toBe('trop_vite');
    await publierPost(c, 'a', POST, plus(24 * 60 + 5));
  });
});

describe('signalements, modération et blocages', () => {
  it('un contenu signalé puis masqué disparaît, et tous ses signalements sont clos', async () => {
    const post = await publierPost(c, 'a', POST, T0);
    const commentaire = await commenter(c, 'a', { cible: post.cible, texte: 'Un commentaire signalé.' }, plus(1));
    expect(await refus(signaler(c, 'a', { objet: post.cible, motif: 'Le mien' }, plus(2)))).toBe('interdit');
    expect(await refus(signaler(c, 'b', { objet: `p:${publie}`, motif: 'Une publication éditoriale' }, plus(2)))).toBe('invalide');
    await signaler(c, 'b', { objet: post.cible, motif: 'Publicité déguisée' }, plus(2));
    await signaler(c, 'b', { objet: post.cible, motif: 'Deux fois le même' }, plus(3));
    await signaler(c, 'm', { objet: post.cible, motif: 'Lien trompeur' }, plus(3));
    await signaler(c, 'b', { objet: `c:${commentaire.id}`, motif: 'Hors sujet' }, plus(4));
    const file = await signalementsOuverts(c);
    expect(file.map((s) => [s.objet, s.signalePar, s.auteur])).toEqual([[post.cible, 'Boris', 'Alma'], [post.cible, 'Maya', 'Alma'], [`c:${commentaire.id}`, 'Boris', 'Alma']]);
    await deciderSignalement(c, { id: file[2]!.id, decision: 'ecarter' }, plus(5));
    expect((await commentairesDe(c, null, post.cible)).length).toBe(1);
    await deciderSignalement(c, { id: file[0]!.id, decision: 'masquer', motif: 'Publicité non signalée comme telle.' }, plus(6));
    expect(await signalementsOuverts(c)).toEqual([]);
    expect(await postDeMembre(c, 'a', post.id)).toBeNull();
    expect(await refus(deciderSignalement(c, { id: file[0]!.id, decision: 'masquer', motif: 'Publicité non signalée comme telle.' }, plus(7)))).toBe('introuvable');
    expect(await refus(deciderSignalement(c, { id: file[1]!.id, decision: 'publier' }, plus(7)))).toBe('invalide');
  });

  it('seule une adresse vérifiée de la liste modère', () => {
    const env = { CURATION_MODERATEURS: ' Maya@Exemple.test , autre@exemple.test ' };
    expect(estModerateur(env, { email: 'maya@exemple.test', emailVerifie: true })).toBe(true);
    expect(estModerateur(env, { email: 'maya@exemple.test', emailVerifie: false })).toBe(false);
    expect(estModerateur(env, { email: 'a@exemple.test', emailVerifie: true })).toBe(false);
    expect(estModerateur({}, { email: 'maya@exemple.test', emailVerifie: true })).toBe(false);
  });

  it('un membre bloqué n’est plus montré à celui qui l’a bloqué, et à lui seul', async () => {
    const post = await publierPost(c, 'a', POST, T0);
    await commenter(c, 'a', { cible: `p:${publie}`, texte: 'Commentaire d’Alma.' }, plus(1));
    expect(await refus(bloquer(c, 'b', 'b', true, plus(2)))).toBe('interdit');
    expect(await refus(bloquer(c, 'b', 'inconnu', true, plus(2)))).toBe('introuvable');
    await bloquer(c, 'b', 'a', true, plus(2));
    expect(await postsDeMembres(c, 'b')).toEqual([]);
    expect(await commentairesDe(c, 'b', `p:${publie}`)).toEqual([]);
    expect((await postsDeMembres(c, 'm')).map((p) => p.id)).toEqual([post.id]);
    expect((await commentairesDe(c, null, `p:${publie}`)).length).toBe(1);
    await bloquer(c, 'b', 'a', false, plus(3));
    expect((await postsDeMembres(c, 'b')).length).toBe(1);
  });
});

describe('notifications d’activité', () => {
  const resume = async (id: string) => (await notificationsDe(c, id)).notifications.map((n) => [n.type, n.nom, n.nombre, n.cible, n.lue]);

  it('annoncent commentaires, réponses et « J’aime » des autres, jamais ses propres actions', async () => {
    expect(await notificationsDe(c, 'a')).toEqual({ nonLues: 0, notifications: [] });
    const post = await publierPost(c, 'a', POST, T0);
    await basculer(c, 'a', 'like', post.cible, plus(1));
    const mien = await commenter(c, 'a', { cible: post.cible, texte: 'Mon propre commentaire.' }, plus(1));
    await commenter(c, 'b', { cible: post.cible, texte: 'Merci !' }, plus(2));
    await commenter(c, 'm', { cible: post.cible, texte: 'Je réponds.', parent: mien.id }, plus(3));
    await basculer(c, 'b', 'like', post.cible, plus(4));
    await basculer(c, 'm', 'like', post.cible, plus(5));
    // La réponse sous son propre post n'est annoncée qu'une fois ; les « J'aime » d'un post sont réunis.
    expect(await resume('a')).toEqual([['jaime', null, 2, post.cible, false], ['reponse', 'Maya', 1, post.cible, false], ['commentaire', 'Boris', 1, post.cible, false]]);
    expect(await resume('b')).toEqual([]);
  });

  it('deviennent lues, puis seules les suivantes comptent', async () => {
    const cible = `p:${publie}`;
    const mien = await commenter(c, 'a', { cible, texte: 'Une question.' }, T0);
    await commenter(c, 'b', { cible, texte: 'Première réponse.', parent: mien.id }, plus(1));
    expect((await notificationsDe(c, 'a')).nonLues).toBe(1);
    await marquerNotificationsVues(c, 'a', plus(2));
    expect((await notificationsDe(c, 'a')).nonLues).toBe(0);
    await commenter(c, 'm', { cible, texte: 'Seconde réponse.', parent: mien.id }, plus(3));
    expect(await resume('a')).toEqual([['reponse', 'Maya', 1, cible, false], ['reponse', 'Boris', 1, cible, true]]);
  });

  it('taisent un membre bloqué et un contenu retiré', async () => {
    const post = await publierPost(c, 'a', POST, T0);
    const r = await commenter(c, 'b', { cible: post.cible, texte: 'Bonjour.' }, plus(1));
    await commenter(c, 'm', { cible: post.cible, texte: 'Salut.' }, plus(2));
    await supprimerCommentaire(c, 'b', r.id);
    expect((await resume('a')).map((x) => x[1])).toEqual(['Maya']);
    await basculer(c, 'm', 'like', post.cible, plus(3));
    await bloquer(c, 'a', 'm', true, plus(4));
    expect(await resume('a')).toEqual([]);
  });

  it('donnent à l’auteur d’un contenu masqué le motif de la décision, sans dire qui l’a signalé', async () => {
    const post = await publierPost(c, 'a', POST, T0);
    // Une réponse sous un post masqué ne mènerait plus nulle part : elle disparaît avec lui.
    const mien = await commenter(c, 'a', { cible: post.cible, texte: 'Une précision.' }, plus(1));
    await commenter(c, 'm', { cible: post.cible, texte: 'Bien noté.', parent: mien.id }, plus(1));
    await signaler(c, 'b', { objet: post.cible, motif: 'Publicité' }, plus(1));
    const [s] = await signalementsOuverts(c);
    expect(await refus(deciderSignalement(c, { id: s!.id, decision: 'masquer' }, plus(2)))).toBe('invalide');
    expect(await postDeMembre(c, 'a', post.id)).not.toBeNull();
    await deciderSignalement(c, { id: s!.id, decision: 'masquer', motif: 'Publicité non déclarée.' }, plus(2));
    const { notifications } = await notificationsDe(c, 'a');
    expect(notifications).toEqual([{ cle: 'x:1', type: 'masque', le: plus(2), lue: false, nom: null, nombre: 1, extrait: POST.titre, motif: 'Publicité non déclarée.', cible: null }]);
    expect(JSON.stringify(notifications)).not.toContain('Boris');
  });
});

describe('signalement sans compte', () => {
  const S = { motif: 'Ce texte reprend le mien sans accord.', nom: 'Lou Martin', email: 'Lou@Exemple.test' };

  it('entre dans la file avec de quoi répondre, et se clôt avec les autres', async () => {
    const post = await publierPost(c, 'a', POST, T0);
    const n = await signalerSansCompte(c, { ...S, objet: post.cible }, plus(1));
    expect(await signalerSansCompte(c, { ...S, objet: post.cible, email: 'lou@exemple.test' }, plus(2))).toBe(n);
    await signaler(c, 'b', { objet: post.cible, motif: 'Copie' }, plus(3));
    const file = await signalementsOuverts(c);
    expect(file.map((x) => [x.source, x.signalePar, x.email])).toEqual([['visiteur', 'Lou Martin', 'lou@exemple.test'], ['membre', 'Boris', null]]);
    await deciderSignalement(c, { id: n, source: 'visiteur', decision: 'masquer', motif: 'Copie sans accord.' }, plus(4));
    expect(await signalementsOuverts(c)).toEqual([]);
    expect(await contenuSignalable(c, post.cible)).toBeNull();
    expect(await refus(signalerSansCompte(c, { ...S, objet: post.cible, email: 'x@exemple.test' }, plus(5)))).toBe('introuvable');
  });

  it('refuse un e-mail, un nom, un motif ou un objet invalide', async () => {
    const { cible: objet } = await publierPost(c, 'a', POST, T0);
    for (const x of [{ email: 'lou' }, { nom: 'L' }, { motif: 'Court' }, { objet: `p:${publie}` }]) expect(await refus(signalerSansCompte(c, { ...S, objet, ...x }, plus(1)))).toBe('invalide');
  });

  it('est limité à cinq par jour et par adresse', async () => {
    const ids: number[] = [];
    for (let i = 0; i <= LIMITES.signalementsVisiteurParJour; i++) ids.push((await commenter(c, 'a', { cible: `p:${publie}`, texte: `Commentaire ${i}` }, T0)).id);
    for (const id of ids.slice(0, -1)) await signalerSansCompte(c, { ...S, objet: `c:${id}` }, plus(1));
    expect(await refus(signalerSansCompte(c, { ...S, objet: `c:${ids.at(-1)}` }, plus(2)))).toBe('trop_vite');
    await signalerSansCompte(c, { ...S, objet: `c:${ids.at(-1)}` }, plus(24 * 60 + 2));
  });
});

describe('export des données', () => {
  it('rend tout ce que le membre a laissé, et rien des autres ni de secret', async () => {
    await c.execute({ sql: `insert into member_identity (id, account_id, provider_id, member_id, password, created_at, updated_at) values ('i1', 'a', 'credential', 'a', 'empreinte-secrete', ?, ?)`, args: [T0, T0] });
    const post = await publierPost(c, 'a', POST, T0);
    await ecrireBio(c, 'a', 'Je teste.', T0);
    await basculer(c, 'a', 'save', `p:${publie}`, T0);
    await commenter(c, 'b', { cible: post.cible, texte: 'Texte de Boris.' }, plus(1));
    await signaler(c, 'b', { objet: post.cible, motif: 'Motif de Boris' }, plus(2));
    const x = await exporterMembre(c, 'a', plus(3));
    expect(x).toMatchObject({ compte: { id: 'a', nom: 'Alma', email: 'a@exemple.test', email_verifie: true }, connexions: [{ methode: 'credential' }], presentation: 'Je teste.', posts: [{ id: post.id, titre: POST.titre, etat: 'visible' }], enregistres: [{ cible: `p:${publie}` }], commentaires: [] });
    for (const interdit of ['Boris', 'empreinte-secrete']) expect(JSON.stringify(x)).not.toContain(interdit);
    expect(await refus(exporterMembre(c, 'inconnu', plus(3)))).toBe('introuvable');
  });
});

describe('profil et effacement', () => {
  it('la présentation se lit, s’écrit, se vide et refuse plus de 300 caractères', async () => {
    expect(await lireBio(c, 'a')).toBe('');
    expect(await ecrireBio(c, 'a', '  Je teste des agents.  ', T0)).toBe('Je teste des agents.');
    expect(await lireBio(c, 'a')).toBe('Je teste des agents.');
    expect(await ecrireBio(c, 'a', '', plus(1))).toBe('');
    expect(await refus(ecrireBio(c, 'a', 'x'.repeat(LIMITES.bio + 1), plus(2)))).toBe('invalide');
  });

  it('effacer un membre retire toute son activité et laisse celle des autres', async () => {
    const cible = `p:${publie}`;
    const post = await publierPost(c, 'a', POST, T0);
    await basculer(c, 'a', 'like', cible, T0);
    await basculer(c, 'a', 'save', cible, T0);
    await basculer(c, 'b', 'like', cible, T0);
    await commenter(c, 'a', { cible, texte: 'Avant de partir.' }, plus(1));
    await commenter(c, 'b', { cible, texte: 'Je reste.' }, plus(1));
    await ecrireBio(c, 'a', 'Bientôt parti.', T0);
    await signaler(c, 'b', { objet: post.cible, motif: 'Signalé avant le départ' }, plus(2));
    await bloquer(c, 'b', 'a', true, plus(2));
    await basculer(c, 'b', 'like', post.cible, plus(2));
    await commenter(c, 'b', { cible: post.cible, texte: 'Sous le post d’Alma.' }, plus(2));
    await signalerSansCompte(c, { objet: post.cible, motif: 'Signalé sans compte.', nom: 'Lou', email: 'lou@exemple.test' }, plus(2));
    await marquerNotificationsVues(c, 'a', plus(2));
    await effacerActivite(c, 'a');
    expect(await signalementsOuverts(c)).toEqual([]);
    for (const table of ['member_like', 'member_comment']) expect(Number((await c.execute({ sql: `select count(*) as n from ${table} where target = ?`, args: [post.cible] })).rows[0]!.n)).toBe(0);
    for (const table of ['member_like', 'member_save', 'member_comment', 'member_post', 'member_profile', 'member_moderation', 'member_seen']) {
      expect(Number((await c.execute({ sql: `select count(*) as n from ${table} where member_id = 'a'`, args: [] })).rows[0]!.n)).toBe(0);
    }
    expect(Number((await c.execute(`select count(*) as n from member_block`)).rows[0]!.n)).toBe(0);
    expect((await etats(c, 'b', [cible]))[cible]).toEqual({ likes: 1, commentaires: 1, aime: true, enregistre: false });
  });
});

describe('contrat des réponses sociales (ADR 0027, lu par l’application mobile)', () => {
  it('les sorties du module respectent les schémas de @curation/contrat', async () => {
    const { ReponseCommentaires, ReponseEtats, ReponsePostDeMembre, ReponsePostsDeMembres, ReponseReaction, ReponseEnregistres, ReponseNotifications, ErreurSociale } = await import('@curation/contrat');
    const cible = `p:${publie}`;
    expect(ReponseReaction.safeParse(await basculer(c, 'a', 'like', cible, T0)).success).toBe(true);
    const post = await publierPost(c, 'a', POST, T0);
    expect(ReponsePostDeMembre.safeParse({ post }).success).toBe(true);
    const commentaire = await commenter(c, 'b', { cible: post.cible, texte: 'Merci pour le lien.' }, T0);
    await commenter(c, 'a', { cible: post.cible, texte: 'Avec plaisir.', parent: commentaire.id }, plus(1));
    expect(ReponseCommentaires.safeParse({ connecte: true, commentaires: await commentairesDe(c, 'a', post.cible) }).success).toBe(true);
    expect(ReponsePostsDeMembres.safeParse({ connecte: false, posts: await postsDeMembres(c, null) }).success).toBe(true);
    expect(ReponseEtats.safeParse({ connecte: true, etats: await etats(c, 'a', [cible, post.cible]) }).success).toBe(true);
    expect(ReponseNotifications.safeParse({ connecte: true, ...(await notificationsDe(c, 'a')) }).success).toBe(true);
    expect(ReponseEnregistres.safeParse({ connecte: true, enregistres: [{ cible: post.cible, titre: post.titre }] }).success).toBe(true);
    for (const code of ['invalide', 'introuvable', 'interdit', 'trop_vite'] as const) expect(ErreurSociale.safeParse({ erreur: { code, message: 'x' } }).success).toBe(true);
  });
});
