// Filtre des propos (règle 1.2 de l'App Store) : ce qui est refusé, et surtout ce qui ne doit pas l'être. Phrases écrites
// pour ces tests ; elles prouvent la liste, pas sa couverture de tout ce qu'un membre peut écrire.
import { createClient, type Client } from '@libsql/client';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { attribuerIdentifiant, choisirIdentifiant, identifiantValide } from '../src/membres/identite.ts';
import { migrerMessages } from '../src/membres/messages-base.ts';
import { envoyerMessage } from '../src/membres/messages.ts';
import { migrerMembres } from '../src/membres/migrate.ts';
import { nomRefuse, proposRefuses } from '../src/membres/propos.ts';
import { ActionRefusee, commenter, ecrireBio, lireBio, publierPost, signaler } from '../src/membres/social.ts';
import { createTestDb, type TestDb } from './helpers/db.ts';

describe('textes refusés', () => {
  it.each([
    'Quel connard !', 'CONNARD', 'Espèce d’enculé', 'connaaaard', 'c0nnard', 'conn@rd', 'c.o.n.n.a.r.d', 'c o n n a r d', 'con\u200bnard', 'Sale juif', 'sale Arabe', 'mort aux juifs', 'Va te faire foutre', 'je vais te tuer', 'suicide-toi', 'Ta gueule.', 'fils de pute',
    'you asshole', 'N1gger', 'niggggger', 'Kill yourself', 'I’ll kill you', 'fuck you', 'death to Arabs', 'gas the Jews', 'you are retarded',
    'בן זונה', 'הזונה הזאת', 'שַׁרְמוּטָה', 'כוס אמק', 'מוות לערבים', 'מוות ליהודים', 'לך תמות', 'אני אהרוג אותך', 'יא מפגר',
  ])('« %s »', (t) => expect(proposRefuses(t)).toBe(true));
});

describe('textes acceptés', () => {
  it.each([
    'Le projet a pris du retard, mais c’est réparé.', 'Les pros and cons de ce modèle', 'La salopette est en stock', 'Il a été député pendant dix ans, on se dispute souvent', 'Merde, ça ne compile plus', 'Ce bug me rend fou', 'Une page noire et un fond blanc', 'La communauté juive de Paris', 'Le PD de l’équipe', 'Un appartement sale, puis propre', 'Je vais te tester ce dépôt',
    'kill the process, then kill -9 1234', 'This is good shit', 'What the fuck is this bug', 'Class assignment and assessment', 'Scunthorpe', 'Niger and Nigeria', 'Our sales race to the bottom', 'Matsushita', 'GPT-5.6 vs Claude 4.5: 73.0 / 69.2', 'a b c d e f', 'v1.2.3 @noam 100$', 'Xiaomi Youpin',
    'כוס קפה', 'דמי מזונות', 'המזונה של הכלב', 'המודל מפגר אחרי המתחרים', 'הקהילה הערבית והיהודית', 'להרוג את התהליך', 'שלום לכולם',
    '', '   ', '😀🎉',
  ])('« %s »', (t) => expect(proposRefuses(t)).toBe(false));

  it('lit un long texte sans ralentir', () => {
    const debut = performance.now();
    proposRefuses('un texte ordinaire '.repeat(200));
    expect(performance.now() - debut).toBeLessThan(500);
  });
});

describe('noms', () => {
  it('voit une injure collée à autre chose', () => {
    for (const n of ['super_connard', 'connard42', 'xXasshole99Xx', 'Hitler88', 'sale_juif']) expect(nomRefuse(n), n).toBe(true);
    for (const n of ['alma', 'noam_l', 'Jean-Conrad', 'Cassandra', 'Youping Li', 'Dick Van Dyke', 'Kike García', 'נועם כהן']) expect(nomRefuse(n), n).toBe(false);
    expect(() => identifiantValide('super_connard')).toThrow(ActionRefusee);
  });
});

describe('écritures des membres', () => {
  const T0 = '2026-12-22T09:00:00.000Z';
  const LIEN = 'https://github.com/exemple/outil';
  let t: TestDb;
  let c: Client;
  let prive: Client;
  const refus = async (p: Promise<unknown>) => p.then(() => 'accepte', (e: unknown) => (e instanceof ActionRefusee ? e.code : 'autre'));
  const lignes = async (b: Client, table: string) => Number((await b.execute(`select count(*) as n from ${table}`)).rows[0]!.n);

  beforeEach(async () => {
    t = await createTestDb();
    await migrerMembres(t.database);
    c = t.database.client;
    prive = createClient({ url: `file:${join(t.dir, 'messages.db')}` });
    await migrerMessages(prive);
    for (const [id, nom] of [['a', 'Alma'], ['b', 'Boris'], ['x', 'Connard']] as const) {
      await c.execute({ sql: `insert into member (id, name, email, email_verified, image, terms_accepted_at, terms_version, created_at, updated_at) values (?, ?, ?, 1, null, ?, '2026-12-22', ?, ?)`, args: [id, nom, `${id}@exemple.test`, T0, T0, T0] });
    }
    await choisirIdentifiant(c, 'a', 'alma', T0);
    await choisirIdentifiant(c, 'b', 'boris', T0);
  });
  afterEach(() => { prive.close(); t.cleanup(); });

  it('refuse sans rien enregistrer : post, commentaire, message, présentation', async () => {
    const post = { genre: 'decouverte', titre: 'Un outil utile', texte: 'Un texte assez long pour être accepté.', lien: LIEN };
    expect(await refus(publierPost(c, 'a', { ...post, titre: 'Bande de connards' }, T0))).toBe('propos');
    expect(await refus(publierPost(c, 'a', { ...post, texte: 'Celui qui a écrit cela est un connard.' }, T0))).toBe('propos');
    expect(await lignes(c, 'member_post')).toBe(0);
    const { cible } = await publierPost(c, 'a', post, T0);
    expect(await refus(commenter(c, 'b', { cible, texte: 'ta gueule' }, T0))).toBe('propos');
    expect(await lignes(c, 'member_comment')).toBe(0);
    expect(await refus(envoyerMessage({ membres: c, prive }, 'a', { a: 'boris', texte: 'je vais te tuer' }, T0))).toBe('propos');
    expect(await lignes(prive, 'member_conversation')).toBe(0);
    expect(await refus(ecrireBio(c, 'a', 'mort aux arabes', T0))).toBe('propos');
    expect(await lireBio(c, 'a')).toBe('');
    // Un signalement cite souvent l'injure reçue : il passe toujours.
    expect(await refus(signaler(c, 'b', { objet: cible, motif: 'Il m’a traité de connard' }, T0))).toBe('accepte');
  });

  it('un nom affiché injurieux ne devient pas un nom d’utilisateur', async () => {
    expect(await attribuerIdentifiant(c, 'x', 'Connard')).toMatch(/^membre\d+$/);
  });
});
