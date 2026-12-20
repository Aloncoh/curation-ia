import { describe, expect, it } from 'vitest';
import { ATTRIBUTION_AA, lirePage, montageClassement, montageDuel, phraseValeurCitee, releverModeles, URL_MODELES, valeurCitee } from '../src/comparaisons/artificial-analysis.ts';
import { defautsMontage } from '../src/media/montage.ts';

// Jeu d'essai construit d'après la forme documentée de la réponse (référence de l'API lue le 2026-12-20) : modèles et valeurs
// fictifs, ce n'est pas une capture d'une vraie réponse.
const modele = (i: number, extra: Record<string, unknown> = {}) => ({
  id: `m${i}`, name: `Fixture model ${i}`, slug: `fixture-${i}`, model_creator: { id: `c${i % 2}`, name: i % 2 ? 'OpenAI' : 'Anthropic' },
  evaluations: { artificial_analysis_intelligence_index: 60 - i }, pricing: { price_1m_output_tokens: 10 + i }, performance_v3: { mean_output_tokens_per_second: 80 + i * 10 }, ...extra,
});
const page = (data: unknown[], has_more = false) => JSON.stringify({ tier: 'free', intelligence_index_version: 5.1, pagination: { page: 1, has_more }, data });
const options = { id: 'essai', compte: 'nodi' as const, releve: new Date('2026-12-20T10:00:00Z'), version: 5.1, logo: () => null };

describe('lecture de la réponse d’Artificial Analysis', () => {
  it('garde nom, éditeur et valeurs ; une valeur absente reste null, jamais zéro', () => {
    const { version, modeles, suite } = lirePage(page([modele(0), modele(1, { evaluations: { artificial_analysis_intelligence_index: null }, pricing: {}, performance_v3: null })], true));
    expect(version).toBe(5.1);
    expect(suite).toBe(true);
    expect(modeles[0]).toEqual({ id: 'm0', nom: 'Fixture model 0', editeur: 'Anthropic', indice: 60, prixSortie: 10, debit: 80 });
    expect(modeles[1]).toMatchObject({ indice: null, prixSortie: null, debit: null });
  });
  it('écarte une entrée sans nom ou sans éditeur, et supporte une réponse sans liste', () => {
    expect(lirePage(page([modele(0, { name: ' ' }), modele(1, { model_creator: null }), 'x'])).modeles).toEqual([]);
    expect(lirePage('{}')).toEqual({ version: null, modeles: [], suite: false });
  });
});

describe('relevé', () => {
  it('sans clé, aucun appel', async () => {
    await expect(releverModeles(' ')).rejects.toThrow('ARTIFICIAL_ANALYSIS_API_KEY');
  });
  it('suit les pages, envoie la clé en en-tête seulement, vers le seul hôte autorisé', async () => {
    const vus: { url: string; cle: string | undefined }[] = [];
    const deps = {
      resolve: async () => [{ address: '93.184.216.34', family: 4 as const }],
      transport: async (r: { url: URL; headers: Record<string, string> }) => {
        vus.push({ url: r.url.toString(), cle: r.headers['x-api-key'] });
        return { status: 200, headers: {}, body: Buffer.from(page([modele(vus.length)], vus.length === 1)) };
      },
    };
    const { modeles } = await releverModeles('cle-de-test', deps);
    expect(modeles).toHaveLength(2);
    expect(vus.map((v) => v.url)).toEqual([`${URL_MODELES}?page=1`, `${URL_MODELES}?page=2`]);
    expect(vus.every((v) => v.cle === 'cle-de-test' && !v.url.includes('cle-de-test'))).toBe(true);
  });
});

describe('montages de comparaison', () => {
  const modeles = lirePage(page([0, 1, 2, 3, 4].map((i) => modele(i)).concat([modele(9, { evaluations: {} })]))).modeles;
  it('classement : les mieux notés, triés, avec la mesure, le nombre écarté, la date et le crédit exigé', () => {
    const m = montageClassement(modeles, { ...options, nombre: 3 })!;
    expect(m.barres!.map((b) => b.valeur)).toEqual([60, 59, 58]);
    expect(m.mesure).toBe('Artificial Analysis Intelligence Index v5.1 · top 3 of 5 scored');
    expect(m.surtitre).toBe('As of 20 December 2026');
    expect(m.source).toBe(ATTRIBUTION_AA);
    expect(defautsMontage(m)).toEqual([]);
  });
  it('pas assez de modèles notés : aucun classement', () => {
    expect(montageClassement(modeles.slice(0, 2), { ...options, nombre: 8 })).toBeNull();
  });
  it('face-à-face : le plus haut indice et le plus bas prix sont mis en avant ; une valeur manquante retire la ligne', () => {
    const m = montageDuel(modeles[0]!, modeles[1]!, options)!;
    expect(m.duel!.lignes).toEqual([
      { libelle: 'Intelligence Index v5.1', a: '60', b: '59', meilleur: 'a' },
      { libelle: 'Output price per 1M tokens', a: '$10', b: '$11', meilleur: 'a' },
      { libelle: 'Output tokens per second', a: '80', b: '90', meilleur: 'b' },
    ]);
    expect(defautsMontage(m)).toEqual([]);
    expect(montageDuel(modeles[0]!, modeles[5]!, options)!.duel!.lignes.map((l) => l.libelle)).toEqual(['Output price per 1M tokens', 'Output tokens per second']);
    expect(montageDuel(modeles[0]!, modeles[0]!, options)!.duel!.lignes.every((l) => l.meilleur === null)).toBe(true);
  });
});

describe('valeur citée dans un post', () => {
  const liste = lirePage(page([
    modele(0, { name: 'Acme Nova 2 (high)', model_creator: { name: 'Acme' }, evaluations: { artificial_analysis_intelligence_index: 51.26 } }),
    modele(1, { name: 'Acme Nova 2 (max)', model_creator: { name: 'Acme' }, evaluations: { artificial_analysis_intelligence_index: 55 } }),
    modele(2, { name: 'Acme Nova 2 Mini', model_creator: { name: 'Acme' } }),
    modele(3, { name: 'Acme Nova 3', model_creator: { name: 'Acme' }, evaluations: {} }),
  ])).modeles;
  const jour = new Date('2026-12-20T10:00:00Z');
  it('cite la variante la mieux notée sous son nom complet, avec mesure, date, crédit et lien', () => {
    const v = valeurCitee('Acme Nova 2', 'Acme', liste, 5.1, jour)!;
    expect(v).toEqual({ auteur: 'Artificial Analysis', modele: 'Acme Nova 2 (max)', mesure: 'Artificial Analysis Intelligence Index v5.1', valeur: 55, releve: '2026-12-20', credit: ATTRIBUTION_AA, lien: 'https://artificialanalysis.ai' });
    expect(phraseValeurCitee(v)).toBe('Acme Nova 2 (max) scores 55 on the Artificial Analysis Intelligence Index v5.1 (as of 20 December 2026). Source: Artificial Analysis (artificialanalysis.ai)');
  });
  it('aucune note pour un nom seulement ressemblant, un modèle non noté, un autre éditeur ou un nom vide', () => {
    expect(valeurCitee('Acme Nova', 'Acme', liste, 5.1, jour)).toBeNull();
    expect(valeurCitee('Acme Nova 3', 'Acme', liste, 5.1, jour)).toBeNull();
    expect(valeurCitee('Acme Nova 2', 'Autre', liste, 5.1, jour)).toBeNull();
    expect(valeurCitee(' ', null, liste, 5.1, jour)).toBeNull();
  });
  it('le modèle « Mini » ne reçoit pas la note du modèle principal, et inversement', () => {
    expect(valeurCitee('Acme Nova 2 Mini', null, liste, 5.1, jour)!.modele).toBe('Acme Nova 2 Mini');
  });
});
