/**
 * Metro : l'application vit hors des « workspaces » de la racine (ADR 0017), pour ne rien
 * ajouter à l'installation du site et de la chaîne. Elle lit pourtant les paquets partagés :
 * - `@curation/contrat` (schémas de l'API v1) et `@curation/textes` (textes en, fr, he) sont
 *   résolus vers leurs sources dans `packages/` ;
 * - une dépendance demandée depuis `packages/` (zod) est résolue dans `apps/mobile/node_modules`,
 *   jamais dans le `node_modules` de la racine.
 */
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const racine = path.resolve(__dirname, '../..');
const paquets = path.resolve(racine, 'packages');

const ALIAS = {
  '@curation/contrat': path.resolve(paquets, 'contrat/src/index.ts'),
  '@curation/textes': path.resolve(paquets, 'textes/src/index.ts'),
};

const config = getDefaultConfig(__dirname);
config.watchFolders = [paquets];

config.resolver.resolveRequest = (contexte, nom, plateforme) => {
  if (ALIAS[nom]) return { type: 'sourceFile', filePath: ALIAS[nom] };
  const depuisPaquets = contexte.originModulePath.startsWith(paquets + path.sep);
  if (depuisPaquets && !nom.startsWith('.') && !path.isAbsolute(nom)) {
    return contexte.resolveRequest({ ...contexte, originModulePath: path.join(__dirname, 'package.json') }, nom, plateforme);
  }
  return contexte.resolveRequest(contexte, nom, plateforme);
};

module.exports = config;
