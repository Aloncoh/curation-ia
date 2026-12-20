import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fiche, type Contexte } from '../src/api/v1/index.ts';
import { ATTRIBUTION_AA, type ModeleAA } from '../src/comparaisons/artificial-analysis.ts';
import { CLE_VALEURS, lireValeursCitees, majValeursCitees } from '../src/comparaisons/valeurs.ts';
import { ETAPES } from '../src/pilotage/pilotage.ts';
import { createTestDb, type TestDb } from './helpers/db.ts';
import { ajouterActualite, contenuActualite, socle } from './helpers/publications.ts';

// Modèles et notes fictifs : aucun vrai relevé d'Artificial Analysis.
const MODELES: ModeleAA[] = [
  { id: 'a', nom: 'Widget 2.1 (max)', editeur: 'Acme', indice: 48.5, prixSortie: null, debit: null },
  { id: 'b', nom: 'Widget 2.1 (low)', editeur: 'Acme', indice: 40, prixSortie: null, debit: null },
  { id: 'c', nom: 'Gadget', editeur: 'Acme', indice: null, prixSortie: null, debit: null },
];
const JOUR = new Date('2026-12-20T10:00:00Z');
let t: TestDb;
const ctx = (): Contexte => ({ client: t.database.client, mode: 'apercu', langue: 'en', maintenant: '2026-12-20T12:00:00.000Z' });

beforeEach(async () => {
  t = await createTestDb();
  await socle(t.database.client);
});
afterEach(() => t.cleanup());

describe('valeurs citées des posts', () => {
  it('un post publié dont le modèle est noté reçoit une valeur ; un brouillon ou un modèle non noté, aucune', async () => {
    const c = t.database.client;
    const publie = await ajouterActualite(c, 1, { statut: 'publie' });
    await ajouterActualite(c, 2, { statut: 'en_attente' });
    await ajouterActualite(c, 3, { statut: 'publie', contenu: { ...contenuActualite(3), produit: 'Gadget', version_cible: null } });
    expect(await majValeursCitees(c, MODELES, 5.1, JOUR)).toEqual({ examines: 2, cites: 1 });
    const valeurs = await lireValeursCitees(c);
    expect(Object.keys(valeurs)).toEqual([String(publie.postId)]);
    expect(valeurs[String(publie.postId)]).toMatchObject({ modele: 'Widget 2.1 (max)', valeur: 48.5, releve: '2026-12-20', credit: ATTRIBUTION_AA });
  });
  it('la fiche montre la valeur dans les résultats rapportés, attribuée, datée et créditée ; sans valeur, rien n’est ajouté', async () => {
    const c = t.database.client;
    const { postId } = await ajouterActualite(c, 1, { statut: 'publie' });
    expect((await fiche(ctx(), postId))!.sections.some((s) => s.id === 'attributions')).toBe(false);
    await majValeursCitees(c, MODELES, 5.1, JOUR);
    const rapportes = (await fiche(ctx(), postId))!.sections.find((s) => s.id === 'attributions')!;
    expect(rapportes.elements).toEqual([{ cle: 'valeur_citee', titre: 'Artificial Analysis', complement: null, texte: 'Widget 2.1 (max) scores 48.5 on the Artificial Analysis Intelligence Index v5.1 (as of 20 December 2026). Source: Artificial Analysis (artificialanalysis.ai)' }]);
  });
  it('un modèle qui n’est plus noté perd sa valeur au relevé suivant ; un réglage abîmé ne cite rien', async () => {
    const c = t.database.client;
    await ajouterActualite(c, 1, { statut: 'publie' });
    await majValeursCitees(c, MODELES, 5.1, JOUR);
    await majValeursCitees(c, [], 5.1, JOUR);
    expect(await lireValeursCitees(c)).toEqual({});
    await c.execute({ sql: 'update setting set value = ? where key = ?', args: ['{"1":{"valeur":"99"},"x', CLE_VALEURS] });
    expect(await lireValeursCitees(c)).toEqual({});
  });
  it('l’étape du cycle exige la clé et ne tourne que deux fois par jour', () => {
    expect(ETAPES.find((e) => e.nom === 'valeurs_citees')).toMatchObject({ exige: ['ARTIFICIAL_ANALYSIS_API_KEY'], cadenceMinutes: 720 });
  });
});
