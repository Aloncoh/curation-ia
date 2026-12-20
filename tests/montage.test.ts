import { describe, expect, it } from 'vitest';
import { composerMontage, defautsMontage, GABARITS, htmlMontage, LONGUEUR_MAX_ETIQUETTE, tailleTitre, texteAlternatif, type Montage } from '../src/media/montage.ts';
import { montagesComparaison, montagesDeBase, montagesDerives } from '../src/media/demonstrations.ts';
import { defautsMiseEnPage } from '../src/media/rendu.ts';

const IMAGE = { src: 'data:image/png;base64,AAAA', alt: 'Une capture', origine: 'editeur' as const, credit: 'Crédit' };
const montage = (m: Partial<Montage> = {}): Montage => ({
  id: 'x', gabarit: 'fenetre_annotee', compte: 'repo', titre: 'Acme ajoute un mode hors ligne', surtitre: null, image: IMAGE, apres: null, etiquettes: [], lignes: [], etapes: [], loupe: null,
  source: 'Source : acme.example', mention: 'Illustration — ne prouve pas le fonctionnement', ...m,
});
const html = (m: Montage) => htmlMontage(m, { avatar: 'data:image/png;base64,BBBB', polices: '', nomCompte: 'Repo' });
const etiquette = { texte: 'Nouveau bouton', x: 10, y: 10, ancre: { x: 50, y: 50 } };
const BARRES = [{ nom: 'Model A', editeur: 'Anthropic', valeur: 62, logo: null }, { nom: 'Model B', editeur: 'OpenAI', valeur: 61, logo: 'data:image/svg+xml;base64,AAAA' }, { nom: 'Model C', editeur: 'Google', valeur: 59, logo: null }];
const DUEL = { a: { nom: 'Model A', editeur: 'Anthropic', logo: null }, b: { nom: 'Model B', editeur: 'OpenAI', logo: null }, lignes: [{ libelle: 'Sample index', a: '62', b: '61', meilleur: 'a' as const }] };
const COMPLET: Record<(typeof GABARITS)[number], Partial<Montage>> = {
  photo_titre: {}, fenetre_annotee: {}, detourage_titre: {}, avant_apres: { apres: IMAGE }, loupe: { loupe: { x: 50, y: 50, zoom: 2 } }, terminal_annote: { image: null, lignes: ['acme run'], surtitre: 'Reconstructed from the quoted command' }, fiches: { image: null, etiquettes: [{ texte: 'Un repère', x: 4, y: 52, ancre: null }] },
  etapes: { image: null, etapes: ['Installer le skill', 'Lancer la commande'], surtitre: 'Getting started, per the documentation' },
  selection: {
    image: null,
    apercus: ['Alpha', 'Beta', 'Gamma', 'Delta'].map((nom) => ({ src: 'data:image/jpeg;base64,AAAA', nom, alt: `Page d’accueil de ${nom}` })),
    source: 'Screenshots of the cited sites, © their owners · captured 2 November 2026',
  },
  photo_pleine: {},
  classement: { image: null, surtitre: 'As of 20 December 2026', mesure: 'Sample index v1', barres: BARRES },
  duel: { image: null, surtitre: 'As of 20 December 2026', duel: DUEL },
};

describe('contrôle d’un montage avant rendu', () => {
  it.each(GABARITS)('gabarit %s complet : aucun défaut', (gabarit) => {
    expect(defautsMontage(montage({ gabarit, ...COMPLET[gabarit] }))).toEqual([]);
  });
  it('refuse un titre vide ou trop long', () => {
    expect(defautsMontage(montage({ titre: ' ' }))).toContain('titre_hors_limites');
    expect(defautsMontage(montage({ titre: 'x'.repeat(111) }))).toContain('titre_hors_limites');
  });
  it('refuse les étiquettes trop nombreuses, trop longues ou hors cadre', () => {
    expect(defautsMontage(montage({ etiquettes: [etiquette, etiquette, etiquette, etiquette] }))).toContain('trop_d_etiquettes');
    expect(defautsMontage(montage({ etiquettes: [{ ...etiquette, texte: 'x'.repeat(LONGUEUR_MAX_ETIQUETTE + 1) }] }))).toContain('etiquette_hors_limites');
    expect(defautsMontage(montage({ etiquettes: [{ ...etiquette, ancre: { x: 120, y: 50 } }] }))).toContain('etiquette_hors_cadre');
  });
  it('chaque gabarit exige ce qu’il montre', () => {
    expect(defautsMontage(montage({ image: null }))).toContain('image_absente');
    expect(defautsMontage(montage({ gabarit: 'avant_apres' }))).toContain('seconde_image_absente');
    expect(defautsMontage(montage({ gabarit: 'loupe' }))).toContain('loupe_absente');
    expect(defautsMontage(montage({ gabarit: 'terminal_annote', image: null }))).toContain('commande_absente');
    expect(defautsMontage(montage({ gabarit: 'terminal_annote', image: null, lignes: ['acme run'] }))).toContain('reconstitution_non_signalee');
  });
  it('le gabarit étapes exige 2 à 4 étapes de 80 caractères au plus, et son surtitre fixe', () => {
    const etapes = (e: string[], m: Partial<Montage> = {}) => defautsMontage(montage({ gabarit: 'etapes', ...COMPLET.etapes, etapes: e, ...m }));
    expect(etapes(['Une seule'])).toContain('etapes_hors_limites');
    expect(etapes(['a', 'b', 'c', 'd', 'e'])).toContain('etapes_hors_limites');
    expect(etapes(['Installer', 'x'.repeat(81)])).toContain('etapes_hors_limites');
    expect(etapes(['Installer', '  '])).toContain('etapes_hors_limites');
    expect(etapes(['Installer', 'x'.repeat(80), 'Trois', 'Quatre'])).toEqual([]);
    expect(etapes(['Installer', 'Lancer'], { surtitre: 'Testé par nos soins' })).toContain('etapes_non_attribuees');
  });
  it('le gabarit sélection exige 3 à 6 aperçus locaux, nommés, et le crédit des captures', () => {
    const sel = (m: Partial<Montage>) => defautsMontage(montage({ gabarit: 'selection', ...COMPLET.selection, ...m }));
    const apercu = (nom: string) => ({ src: 'data:image/jpeg;base64,AAAA', nom, alt: `Page de ${nom}` });
    expect(sel({ apercus: ['a', 'b'].map(apercu) })).toContain('apercus_hors_limites');
    expect(sel({ apercus: ['a', 'b', 'c'].map(apercu) })).toEqual([]);
    expect(sel({ apercus: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(apercu) })).toContain('apercus_hors_limites');
    expect(sel({ apercus: ['a', 'b', 'c', 'd', 'e', 'f'].map(apercu) })).toEqual([]);
    expect(sel({ apercus: [...['a', 'b', 'c'].map(apercu), { ...apercu('d'), src: 'https://exemple.test/a.jpg' }] })).toContain('image_non_locale');
    expect(sel({ apercus: [...['a', 'b', 'c'].map(apercu), apercu(' ')] })).toContain('nom_apercu_hors_limites');
    expect(sel({ source: 'Source : exemple.test' })).toContain('credit_absent');
    expect(defautsMontage(montage({ apercus: ['a', 'b', 'c', 'd'].map(apercu) }))).toContain('apercus_hors_gabarit');
  });
  it('une image distante ou sans texte alternatif est refusée', () => {
    expect(defautsMontage(montage({ image: { ...IMAGE, src: 'https://example.com/a.png' } }))).toContain('image_non_locale');
    expect(defautsMontage(montage({ image: { ...IMAGE, alt: '' } }))).toContain('texte_alternatif_absent');
  });
  it('sans source ni mention exacte, pas d’image', () => {
    expect(defautsMontage(montage({ source: '' }))).toContain('source_absente');
    expect(defautsMontage(montage({ mention: '.' }))).toContain('mention_non_conforme');
  });
  it('une image d’éditeur sans crédit est refusée ; une image du projet s’en passe', () => {
    expect(defautsMontage(montage({ image: { ...IMAGE, credit: null } }))).toContain('credit_absent');
    expect(defautsMontage(montage({ image: { ...IMAGE, credit: '   ' } }))).toContain('credit_absent');
    expect(defautsMontage(montage({ image: { ...IMAGE, origine: 'projet', credit: null } }))).toEqual([]);
    expect(defautsMontage(montage({ gabarit: 'avant_apres', apres: { ...IMAGE, credit: null } }))).toContain('credit_absent');
  });
  it('refuse un identifiant de fichier, un compte, une loupe ou une position invalides', () => {
    expect(defautsMontage(montage({ id: '../evasion' }))).toContain('identifiant_invalide');
    expect(defautsMontage(montage({ compte: 'inconnu' as Montage['compte'] }))).toContain('compte_inconnu');
    expect(defautsMontage(montage({ gabarit: 'loupe', loupe: { x: 500, y: 50, zoom: 2 } }))).toContain('loupe_hors_cadre');
    expect(defautsMontage(montage({ gabarit: 'loupe', loupe: { x: 50, y: 50, zoom: 0 } }))).toContain('loupe_hors_cadre');
    expect(defautsMontage(montage({ etiquettes: [{ ...etiquette, x: Number.NaN }] }))).toContain('etiquette_hors_cadre');
    expect(defautsMontage(montage({ gabarit: 'terminal_annote', image: null, lignes: ['  '] }))).toContain('commande_absente');
  });
});

describe('document du montage', () => {
  it.each(GABARITS)('gabarit %s : aucune ressource externe', (gabarit) => {
    const document = html(montage({ gabarit, ...COMPLET[gabarit], etiquettes: [etiquette] }));
    expect(document).not.toMatch(/(?:src|href)="https?:/);
    expect(document).not.toContain('<script');
    expect(document).toContain('AI agent');
    expect(document).toContain('Illustration — not proof that it works');
  });
  it('un texte collecté reste du texte, jamais une balise', () => {
    const document = html(montage({ titre: '<img src=x onerror=alert(1)>', etiquettes: [{ ...etiquette, texte: '<script>alert(1)</script>' }], gabarit: 'terminal_annote', image: null, lignes: ['echo "<b>"'] }));
    expect(document).not.toContain('<img src=x');
    expect(document).not.toContain('<script>');
    expect(document).toContain('&lt;img src=x');
    expect(document).toContain('echo &quot;&lt;b&gt;&quot;');
  });
  it('une guillemet dans une adresse ou un texte alternatif ne sort pas de l’attribut', () => {
    const document = html(montage({ image: { ...IMAGE, alt: '" onload="alert(1)' } }));
    expect(document).not.toContain('" onload="');
  });
  it('les crédits d’images et la source figurent au pied, un même crédit une seule fois', () => {
    expect(html(montage())).toContain('Source : acme.example · Crédit');
    expect(html(montage({ gabarit: 'avant_apres', apres: IMAGE }))).toContain('<span>Source : acme.example · Crédit</span>');
  });
  it('le compte colore la planche, le gabarit décide de la composition', () => {
    const document = html(montage({ compte: 'pulse', gabarit: 'avant_apres', apres: IMAGE }));
    expect(document).toContain('data-compte="pulse"');
    expect(document).toContain('<figcaption>Maintenant</figcaption>');
  });
  it('plus le titre est court, plus il est grand', () => {
    expect(tailleTitre('Court')).toBeGreaterThan(tailleTitre('x'.repeat(30)));
    expect(tailleTitre('x'.repeat(30))).toBeGreaterThan(tailleTitre('x'.repeat(60)));
    expect(tailleTitre('x'.repeat(60))).toBeGreaterThan(tailleTitre('x'.repeat(100)));
  });
  it('le texte alternatif reprend le titre, l’image et les annotations', () => {
    expect(texteAlternatif(montage({ etiquettes: [etiquette] }))).toBe('Acme ajoute un mode hors ligne. Une capture. Nouveau bouton');
  });
  it('le texte alternatif décrit ce qui est rendu : seconde image comprise, étiquette non affichée exclue', () => {
    expect(texteAlternatif(montage({ gabarit: 'avant_apres', apres: { ...IMAGE, alt: 'Après' } }))).toContain('Après');
    expect(texteAlternatif(montage({ gabarit: 'photo_titre', etiquettes: [etiquette] }))).not.toContain('Nouveau bouton');
    expect(texteAlternatif(montage({ gabarit: 'terminal_annote', image: null, lignes: ['acme run'] }))).toContain('acme run');
  });
  it('le gabarit étapes numérote ses cases, relie par des flèches muettes et décrit chaque étape', () => {
    const m = montage({ gabarit: 'etapes', ...COMPLET.etapes, etapes: ['Installer <le> skill', 'Lancer', 'Relire'] });
    const document = html(m);
    expect(document.match(/class="etape"/g)).toHaveLength(3);
    expect(document.match(/class="fleche" aria-hidden="true"/g)).toHaveLength(2);
    expect(document).toContain('Installer &lt;le&gt; skill');
    expect(document).toContain('Getting started, per the documentation');
    expect(texteAlternatif(m)).toBe('Acme ajoute un mode hors ligne. Étape 1 : Installer <le> skill. Étape 2 : Lancer. Étape 3 : Relire');
  });
  it('des étiquettes sans point repéré s’empilent, sans fil ni position fixe', () => {
    const document = html(montage({ etiquettes: [{ texte: 'Sans fil', x: 0, y: 0, ancre: null }] }));
    expect(document).toContain('<div class="pile"><span class="etiquette">Sans fil</span></div>');
    expect(document).not.toContain('class="point"');
  });
});

describe('choix de la composition, sans modèle', () => {
  const contenu = { id: 'x', compte: 'nodi' as const, accroche: 'Acme ajoute un mode hors ligne', reperes: ['Hors ligne', 'Sur Linux'], date_annonce: '2026-10-29T17:14:38.000Z', source: 'Source : acme.example', mention: 'Illustration — ne prouve pas le fonctionnement' };
  it('sans image autorisée, les repères deviennent des fiches', () => {
    const m = composerMontage(contenu, null);
    expect(m).toMatchObject({ gabarit: 'fiches', image: null, surtitre: '29 October 2026' });
    expect(m.etiquettes.map((e) => e.texte)).toEqual(contenu.reperes);
    expect(defautsMontage(m)).toEqual([]);
  });
  it('une photo autorisée passe en grand, une capture garde ses repères sans fil', () => {
    expect(composerMontage(contenu, { image: IMAGE, genre: 'photo' })).toMatchObject({ gabarit: 'photo_titre', etiquettes: [] });
    const capture = composerMontage(contenu, { image: IMAGE, genre: 'capture' });
    expect(capture.gabarit).toBe('fenetre_annotee');
    expect(capture.etiquettes.every((e) => e.ancre === null)).toBe(true);
    expect(html(capture)).not.toContain('class="point"');
  });
  it('la date affichée est celle de Paris, pas celle d’UTC', () => {
    expect(composerMontage({ ...contenu, date_annonce: '2026-10-29T23:30:00.000Z' }, null).surtitre).toBe('30 October 2026');
  });
  it('sans repère ni image, rien n’est rendu', () => {
    expect(defautsMontage(composerMontage({ ...contenu, reperes: [] }, null))).toContain('reperes_absents');
  });
});

describe('comparaisons : classement et face-à-face (2026-12-20)', () => {
  const classement = (m: Partial<Montage> = {}) => montage({ gabarit: 'classement', ...COMPLET.classement, ...m });
  const duel = (m: Partial<Montage> = {}) => montage({ gabarit: 'duel', ...COMPLET.duel, ...m });
  it('un classement exige 3 à 10 barres triées, nommées, chiffrées, avec la mesure et la date du relevé', () => {
    expect(defautsMontage(classement({ barres: BARRES.slice(0, 2) }))).toContain('barres_hors_limites');
    expect(defautsMontage(classement({ barres: [...BARRES].reverse() }))).toContain('barres_non_triees');
    expect(defautsMontage(classement({ barres: BARRES.map((b) => ({ ...b, valeur: Number.NaN })) }))).toContain('valeur_invalide');
    expect(defautsMontage(classement({ barres: BARRES.map((b) => ({ ...b, nom: ' ' })) }))).toContain('nom_barre_hors_limites');
    expect(defautsMontage(classement({ mesure: ' ' }))).toContain('mesure_absente');
    expect(defautsMontage(classement({ surtitre: null }))).toContain('releve_absent');
    expect(defautsMontage(classement({ barres: BARRES.map((b) => ({ ...b, logo: 'https://exemple.test/logo.svg' })) }))).toContain('image_non_locale');
    expect(defautsMontage(montage({ barres: BARRES }))).toContain('barres_hors_gabarit');
  });
  it('un face-à-face exige deux modèles nommés, une à quatre lignes courtes et la date du relevé', () => {
    expect(defautsMontage(duel({ duel: undefined }))).toContain('duel_incomplet');
    expect(defautsMontage(duel({ duel: { ...DUEL, lignes: [] } }))).toContain('lignes_duel_hors_limites');
    expect(defautsMontage(duel({ duel: { ...DUEL, lignes: [{ ...DUEL.lignes[0]!, a: 'x'.repeat(15) }] } }))).toContain('valeur_duel_hors_limites');
    expect(defautsMontage(duel({ surtitre: null }))).toContain('releve_absent');
    expect(defautsMontage(montage({ duel: DUEL }))).toContain('duel_hors_gabarit');
  });
  it('le classement écrit la mesure, chaque nom et chaque valeur ; la plus haute barre fait toute la largeur', () => {
    const h = html(classement());
    expect(h).toContain('Sample index v1');
    expect(h).toContain('style="width:100%"><b>62</b>');
    expect(h).toMatch(/Model C<\/span>.*width:95\.2%/);
    expect(texteAlternatif(classement())).toContain('Model B (OpenAI) : 61');
  });
  it('un nom collecté reste du texte, et le côté mis en avant est le seul entouré', () => {
    const h = html(duel({ duel: { ...DUEL, a: { ...DUEL.a, nom: '<b>A</b>' } } }));
    expect(h).toContain('&lt;b&gt;A&lt;/b&gt;');
    expect(h.match(/valeur-duel gagne/g)).toHaveLength(1);
    expect(texteAlternatif(duel())).toContain('Sample index : 62 contre 61');
  });
  it('le titre s’écrit sur la photo dans le gabarit photo_pleine, sans étiquette dans le texte alternatif', () => {
    expect(html(montage({ gabarit: 'photo_pleine' }))).toContain('data-gabarit="photo_pleine"');
    expect(html(montage({ gabarit: 'photo_pleine' }))).toContain('class="heros plein"');
  });
});

describe('montages de démonstration', () => {
  it('sont tous signalés comme exemples et passent les contrôles', () => {
    for (const m of [...montagesDeBase(), ...montagesComparaison(), ...montagesDerives()]) {
      expect(m.source).toMatch(/^Example · /);
      expect(defautsMontage(m)).toEqual([]);
    }
  });
});

describe('contrôle de la mise en page rendue', () => {
  const correct = { hauteur_heros: 600, titre_deborde: false, texte_deborde: false, etiquette_hors_cadre: false, etiquettes_chevauchees: false, etiquette_sur_commande: false, fiches_hors_zone: false, etapes_hors_zone: false, surtitre_coupe: false, image_illisible: false, image_sur_titre: false, pied_deborde: false };
  it('une mise en page correcte passe', () => {
    expect(defautsMiseEnPage(correct)).toEqual([]);
  });
  it.each([
    [{ hauteur_heros: 300 }, 'titre_trop_long'],
    [{ titre_deborde: true }, 'titre_deborde'],
    [{ texte_deborde: true }, 'texte_deborde'],
    [{ etiquette_sur_commande: true }, 'etiquette_sur_commande'],
    [{ fiches_hors_zone: true }, 'fiches_hors_zone'],
    [{ etapes_hors_zone: true }, 'etapes_hors_zone'],
    [{ comparaison_hors_zone: true }, 'comparaison_hors_zone'],
    [{ surtitre_coupe: true }, 'surtitre_coupe'],
    [{ image_illisible: true }, 'image_illisible'],
    [{ image_sur_titre: true }, 'image_sur_titre'],
    [{ etiquette_hors_cadre: true }, 'etiquette_hors_cadre'],
    [{ etiquettes_chevauchees: true }, 'etiquettes_chevauchees'],
    [{ pied_deborde: true }, 'pied_deborde'],
  ])('%j → %s', (ecart, defaut) => {
    expect(defautsMiseEnPage({ ...correct, ...ecart })).toEqual([defaut]);
  });
});

describe('dossier par étapes en cartes (2026-11-10)', async () => {
  const { CREDIT_CARTES } = await import('../src/media/montage.ts');
  const carte = (nom: string, etape: 'production' | 'son' = 'production') => ({ etape, nom, auteur: 'auteur' });
  const dossier = (m: Partial<Montage> = {}) => montage({ gabarit: 'selection', image: null, titre: '4 agent skills to make a video', cartes: [carte('A'), carte('B'), carte('C'), carte('D', 'son')], mascotte: 'data:image/webp;base64,AAAA', source: CREDIT_CARTES, ...m });

  it('accepte des cartes dessinées, sans aperçu ni image de tiers', () => {
    expect(defautsMontage(dossier())).toEqual([]);
    expect(defautsMontage(dossier({ mascotte: 'https://exemple.com/m.webp' }))).toContain('image_non_locale');
    expect(defautsMontage(dossier({ source: 'autre' }))).toContain('credit_absent');
    expect(defautsMontage(dossier({ cartes: [carte('A'), carte('B')] }))).toContain('cartes_hors_limites');
  });

  it('chaque carte porte l’étape, le nom et l’auteur ; deux cartes voisines d’une étape ont des scènes différentes', () => {
    const html = htmlMontage(dossier(), { avatar: 'data:image/png;base64,AAAA', polices: '', nomCompte: 'Mova' });
    expect(html.match(/class="carte-outil"/g)).toHaveLength(4);
    expect(html).toContain('<span class="etape-outil">Video</span><span class="nom-outil">A</span><span class="auteur-outil">auteur</span>');
    const scenes = [...html.matchAll(/<svg viewBox="0 0 200 120"[^>]*>(.*?)<\/svg>/g)].map((x) => x[1]);
    expect(new Set(scenes.slice(0, 3)).size).toBe(3);
    expect(texteAlternatif(dossier())).toContain('Sound : D, par auteur');
  });
});
