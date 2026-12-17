// Coupures réseau vers la base en ligne et code de sortie des lots payants (2026-12-17). Faux client, aucun réseau.
import type { Client } from '@libsql/client';
import { describe, expect, it } from 'vitest';
import { codeDeSortie } from '../src/analysis/fournisseur.ts';
import { avecRepriseReseau, estCoupureReseau, lecturesReprises, messageAvecCauses } from '../src/db/retry.ts';

const coupure = () => new TypeError('fetch failed', { cause: Object.assign(new Error('connect ECONNREFUSED 192.0.2.1:443'), { code: 'ECONNREFUSED' }) });
const rapide = { essais: 3, pauseMs: 1 };

function client(echecs: number, erreur: () => Error = coupure) {
  const demandes: string[] = [];
  const execute = async (q: string | { sql: string }) => {
    demandes.push(typeof q === 'string' ? q : q.sql);
    if (demandes.length <= echecs) throw erreur();
    return { rows: [{ n: 1 }] };
  };
  return { demandes, client: lecturesReprises({ execute } as unknown as Client, rapide) };
}

describe('reprise après une coupure réseau', () => {
  it('reconnaît la coupure et dit sa cause', () => {
    expect(estCoupureReseau(coupure())).toBe(true);
    expect(estCoupureReseau(new Error('no such table: x'))).toBe(false);
    expect(messageAvecCauses(coupure())).toBe('fetch failed ← connect ECONNREFUSED 192.0.2.1:443');
  });

  it('refait une lecture coupée, dans les deux formes d’appel', async () => {
    const a = client(2);
    expect((await a.client.execute('select 1')).rows).toHaveLength(1);
    expect(a.demandes).toHaveLength(3);
    const b = client(1);
    await b.client.execute({ sql: '\n  SELECT ?', args: [1] });
    expect(b.demandes).toHaveLength(2);
  });

  it('abandonne après le dernier essai', async () => {
    const a = client(9);
    await expect(a.client.execute('select 1')).rejects.toThrow('fetch failed');
    expect(a.demandes).toHaveLength(3);
  });

  it('ne refait ni une écriture ni une erreur de requête', async () => {
    const a = client(1);
    await expect(a.client.execute('insert into x values (1)')).rejects.toThrow('fetch failed');
    expect(a.demandes).toHaveLength(1);
    const b = client(1, () => new Error('no such table: x'));
    await expect(b.client.execute('select 1')).rejects.toThrow('no such table');
    expect(b.demandes).toHaveLength(1);
  });

  it('refait une écriture seulement quand on le demande', async () => {
    let n = 0;
    await avecRepriseReseau(async () => { if (++n < 2) throw coupure(); }, rapide);
    expect(n).toBe(2);
  });
});

describe('code de sortie d’un lot payant', () => {
  it('un arrêt au plafond ou en pause n’est pas une panne', () => {
    expect(['terminee', 'arret_budget', 'arret_pause', 'lot_en_cours'].map(codeDeSortie)).toEqual([0, 0, 0, 0]);
    expect(['echec', 'interrompue', 'inconnu'].map(codeDeSortie)).toEqual([1, 1, 1]);
  });
});
