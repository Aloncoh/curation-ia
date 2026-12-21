import { describe, expect, it } from 'vitest';
import type { Transport } from '../src/collect/safe-fetch.ts';
import { trierCandidats, versEntree } from '../src/ressources/decouverte.ts';
import { chercherTransmis, DEPOTS_TRANSMIS } from '../src/ressources/transmis.ts';

const resolve = async () => [{ address: '93.184.216.34', family: 4 as const }];
const depot = (full_name: string, etoiles = 50) => ({
  full_name, html_url: `https://github.com/${full_name}`, description: 'Un skill', stargazers_count: etoiles,
  created_at: '2026-06-01T00:00:00Z', pushed_at: '2026-12-19T00:00:00Z', archived: false, fork: false,
});

describe('dépôts transmis par l\'utilisateur', () => {
  it('liste sans doublon, au format propriétaire/dépôt', () => {
    expect(new Set(DEPOTS_TRANSMIS.map((d) => d.toLowerCase())).size).toBe(DEPOTS_TRANSMIS.length);
    for (const d of DEPOTS_TRANSMIS) expect(d).toMatch(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
  });

  it('lit dans l\'ordre les dépôts inconnus, au plus max, et compte le reste', async () => {
    const vus: string[] = [];
    const transport: Transport = async (req) => {
      const nom = req.url.pathname.replace('/repos/', '');
      vus.push(nom);
      return { status: 200, headers: {}, body: Buffer.from(JSON.stringify(depot(nom))) };
    };
    const r = await chercherTransmis({ userAgent: 't', connus: new Set(['b/b']), max: 2, liste: ['a/a', 'b/b', 'c/c', 'd/d'], transport, resolve });
    expect(vus).toEqual(['a/a', 'c/c']);
    expect(r.trouves.map((t) => t.depot.full_name)).toEqual(['a/a', 'c/c']);
    expect(r.restants).toBe(1);
  });

  it('introuvable, renommé ou illisible : compté en erreur, jamais deviné', async () => {
    const transport: Transport = async (req) => {
      const nom = req.url.pathname.replace('/repos/', '');
      if (nom === 'x/absent') return { status: 404, headers: {}, body: Buffer.from('{"message":"Not Found"}') };
      if (nom === 'x/ancien') return { status: 200, headers: {}, body: Buffer.from(JSON.stringify(depot('x/nouveau'))) };
      return { status: 200, headers: {}, body: Buffer.from('{"autre":1}') };
    };
    const r = await chercherTransmis({ userAgent: 't', connus: new Set(), max: 5, liste: ['x/absent', 'x/ancien', 'x/bizarre'], transport, resolve });
    expect(r.trouves).toEqual([]);
    expect(r.erreurs.map((e) => e.message)).toEqual(['Réponse HTTP 404', 'renommé en x/nouveau', 'réponse illisible']);
  });

  it('sans seuil d\'étoiles ; provenance « transmis par l\'utilisateur », jamais à publier d\'office', async () => {
    const transport: Transport = async () => ({ status: 200, headers: {}, body: Buffer.from(JSON.stringify(depot('a/a', 6))) });
    const r = await chercherTransmis({ userAgent: 't', connus: new Set(), max: 1, liste: ['a/a'], transport, resolve });
    const { candidats } = trierCandidats(r.trouves, { seuil: 0, connus: new Set(), max: 5, releveLe: '2026-12-21T08:00:00.000Z' });
    expect(candidats).toHaveLength(1);
    const e = versEntree(candidats[0]!);
    expect(e.decouverteVia).toMatch(/^Transmis par l'utilisateur : récap de veille Instinct/);
    expect(e.decouverteVia).toContain('jamais exécuté');
    expect(e.decouverteVia).not.toContain('Découverte automatique');
    expect(e.decouverteAuto).toBe(true);
    expect(e.compte).toBe('repo');
  });
});
