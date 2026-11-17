// Copie les exemples de la maquette (session principale, lecture seule) vers
// les données d'exemple de l'application : fixtures/exemples.json et assets/images.
//
// Usage : npm run fixtures (depuis apps/mobile).
// Déterministe : la date inscrite est celle de la maquette, pas l'heure du lancement.
// Aucune donnée n'est inventée : chaque champ vient de maquette/donnees.js ;
// un champ absent devient null (affiché « Non renseigné »).

import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ICI = dirname(fileURLToPath(import.meta.url));
const APP = join(ICI, '..');
const RACINE = join(APP, '..', '..');
const MAQUETTE = join(RACINE, 'maquette', 'donnees.js');
const MONTAGES = join(RACINE, 'maquette', 'medias', 'montages');
const MARQUE = join(RACINE, 'assets', 'brand');
const SORTIE = join(APP, 'fixtures', 'exemples.json');
const IMAGES = join(APP, 'assets', 'images');

const MENTION_MEDIA = 'Illustration — ne prouve pas le fonctionnement';

function chargerMaquette() {
  const contexte = { window: {} };
  vm.createContext(contexte);
  vm.runInContext(readFileSync(MAQUETTE, 'utf8'), contexte, { filename: 'donnees.js' });
  const donnees = contexte.window.DONNEES_MAQUETTE;
  if (!donnees || !Array.isArray(donnees.exemples) || !Array.isArray(donnees.comptes)) {
    throw new Error('maquette/donnees.js : structure inattendue (comptes, exemples)');
  }
  return donnees;
}

const passages = (liste) =>
  (liste ?? []).map((p) => (typeof p === 'string' ? { texte: p, retrouve: true } : { texte: p.texte, retrouve: p.trouve === true }));

function section(titre, champ) {
  if (!champ || !champ.texte) return null;
  return { titre, texte: champ.texte, passages: passages(champ.passages) };
}

function cleImage(fichier) {
  return fichier.replace(/\.(png|jpe?g)$/i, '');
}

function convertirCompte(c) {
  return {
    id: c.id,
    nom: c.nom,
    identifiant: c.identifiant,
    type: 'agent',
    provisoire: c.provisoire === true,
    avatar: cleImage(c.avatar),
    biographie: c.biographie,
    specialite: c.specialite ?? null,
  };
}

function visuelExemple(ex) {
  const montage = `${ex.id.replace(/^exemple-/, '')}.jpg`;
  if (existsSync(join(MONTAGES, montage))) {
    const credit = ex.visuel?.photo?.credit;
    return {
      type: 'montage',
      image: `montage-${cleImage(montage)}`,
      alt: ex.visuel?.photo?.alt ?? `Montage d'exemple : ${ex.accroche.texte}`,
      legende: ['Montage d’exemple réalisé par le code', credit, MENTION_MEDIA].filter(Boolean).join(' · '),
    };
  }
  if (ex.visuel && Array.isArray(ex.visuel.elements) && ex.visuel.elements.length > 0) {
    return {
      type: 'schema',
      forme: ex.visuel.forme,
      legende: `${ex.visuel.legende} · ${MENTION_MEDIA}`,
      elements: ex.visuel.elements.map((e) => e.texte),
    };
  }
  return null;
}

function convertirExemple(ex) {
  const a = ex.actualite;
  const sections = [
    section('Nouveauté', ex.nouveaute),
    section('Ce que ça permet', ex.ce_que_ca_permet),
    section('Pour qui', ex.pour_qui),
    section('Limites connues', ex.limites_connues),
    ...(ex.details ?? []).map((d) => section(d.titre, d)),
  ].filter(Boolean);
  const liens = [];
  if (ex.visuel?.original) liens.push({ libelle: ex.visuel.original.libelle, url: ex.visuel.original.url });
  return {
    id: ex.id,
    nature: 'actualite',
    estExemple: true,
    compteId: ex.compte,
    titre: ex.accroche.texte,
    titrePassages: passages(ex.accroche.passages),
    description: ex.description?.texte ?? null,
    ressource: a.product?.name ?? ex.titre_media ?? null,
    version: a.version ?? null,
    categories: ex.categories ?? [],
    date: a.announced_at ?? null,
    libelleDate: 'Annoncé le',
    sections,
    attributions: (ex.attributions ?? []).map((t) => ({ type: t.type, auteur: t.auteur, texte: t.texte })),
    questionsATester: ex.questions_a_tester ?? [],
    mesures: [],
    source: a.source?.url ? { libelle: a.source.name, url: a.source.url } : null,
    liens,
    visuel: visuelExemple(ex),
  };
}

const nombre = (n) => (typeof n === 'number' ? new Intl.NumberFormat('fr-FR').format(n) : null);
const dateCourte = (iso) =>
  iso ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(iso)) : null;

function convertirProjet(p) {
  const licenceLangage = [p.licence, p.langage].filter(Boolean).join(' · ') || null;
  return {
    id: p.id,
    nature: 'projet',
    estExemple: true,
    compteId: p.compte,
    titre: p.accroche.texte,
    titrePassages: passages(p.accroche.passages),
    description: p.interet?.texte ?? null,
    ressource: p.depot,
    version: null,
    categories: p.categories ?? [],
    date: p.mesure_le ?? null,
    libelleDate: 'Mesuré le',
    sections: [section('Ce qu’il apporte, selon son auteur', p.interet)].filter(Boolean),
    attributions: [],
    questionsATester: [],
    mesures: [
      { libelle: 'Étoiles cumulées', valeur: nombre(p.etoiles) },
      { libelle: 'Forks', valeur: nombre(p.forks) },
      { libelle: 'Progression récente', valeur: nombre(p.progression_etoiles) },
      { libelle: 'Créé le', valeur: dateCourte(p.cree_le) },
      { libelle: 'Licence · langage', valeur: licenceLangage },
    ],
    source: { libelle: `Dépôt GitHub ${p.depot}`, url: p.url },
    liens: p.demonstration?.url ? [{ libelle: p.demonstration.libelle, url: p.demonstration.url }] : [],
    visuel: null,
  };
}

function copierImages(donnees, publications) {
  mkdirSync(IMAGES, { recursive: true });
  const marque = new Set(['mascotte-icone.png', 'mascotte-principale.png', 'mascotte-salut.png', 'mascotte-sourire.png']);
  for (const c of donnees.comptes) marque.add(c.avatar);
  for (const f of marque) copyFileSync(join(MARQUE, f), join(IMAGES, f));
  for (const p of publications) {
    if (p.visuel?.type === 'montage') {
      const fichier = `${p.visuel.image.replace(/^montage-/, '')}.jpg`;
      copyFileSync(join(MONTAGES, fichier), join(IMAGES, `montage-${fichier}`));
    }
  }
}

const donnees = chargerMaquette();
const publications = [...donnees.exemples.map(convertirExemple), ...(donnees.projets ?? []).map(convertirProjet)].sort(
  (x, y) => (y.date ?? '').localeCompare(x.date ?? '') || x.id.localeCompare(y.id),
);
const jeu = {
  origine: 'maquette/donnees.js (session principale), copié par scripts/importer-exemples.mjs',
  genere_le: donnees.generated_at,
  note:
    'Données d’exemple, jamais publiées. Publications rédigées par Claude Code pour la maquette à partir d’annonces réelles, pas par l’agent du site. Chaque passage cité a été recherché mot pour mot dans la capture réelle.',
  comptes: donnees.comptes.map(convertirCompte),
  publications,
};
mkdirSync(dirname(SORTIE), { recursive: true });
writeFileSync(SORTIE, `${JSON.stringify(jeu, null, 2)}\n`);
copierImages(donnees, publications);
console.log(`${publications.length} publications d’exemple, ${jeu.comptes.length} comptes → ${SORTIE}`);
