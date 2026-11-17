/**
 * Normalisation des textes pour la recherche : minuscules, accents retirés,
 * ligatures développées, ponctuation remplacée par des espaces.
 *
 * Les positions d'origine sont conservées caractère par caractère, pour
 * surligner les mots trouvés dans le texte affiché (avec ses accents).
 */

export interface TexteNormalise {
  norme: string;
  /** Pour chaque unité de `norme` : début de son caractère dans le texte d'origine. */
  debut: number[];
  /** Pour chaque unité de `norme` : fin (exclue) de son caractère dans le texte d'origine. */
  fin: number[];
}

export interface Mot {
  mot: string;
  debut: number;
  fin: number;
}

const LIGATURES: Record<string, string> = { œ: 'oe', æ: 'ae', ß: 'ss', ø: 'o', ł: 'l', đ: 'd' };
const LETTRE_OU_CHIFFRE = /[\p{L}\p{N}]/u;
const MARQUES_DIACRITIQUES = /\p{M}+/gu;

export function normaliserAvecPositions(texte: string): TexteNormalise {
  let norme = '';
  const debut: number[] = [];
  const fin: number[] = [];
  let position = 0;
  for (const caractere of texte) {
    const longueur = caractere.length;
    const minuscule = caractere.toLowerCase();
    const sansAccent = LIGATURES[minuscule] ?? minuscule.normalize('NFD').replace(MARQUES_DIACRITIQUES, '');
    for (const c of sansAccent) {
      const garde = LETTRE_OU_CHIFFRE.test(c) ? c : ' ';
      for (let k = 0; k < garde.length; k += 1) {
        norme += garde[k];
        debut.push(position);
        fin.push(position + longueur);
      }
    }
    position += longueur;
  }
  return { norme, debut, fin };
}

export function normaliser(texte: string): string {
  return normaliserAvecPositions(texte).norme;
}

export function decouperMots(norme: string): Mot[] {
  const mots: Mot[] = [];
  const motif = /[\p{L}\p{N}]+/gu;
  let trouve: RegExpExecArray | null;
  while ((trouve = motif.exec(norme)) !== null) {
    mots.push({ mot: trouve[0], debut: trouve.index, fin: trouve.index + trouve[0].length });
  }
  return mots;
}

/**
 * Forme sans marque du pluriel la plus simple, pour les mots de plus de trois lettres :
 * « images » → « image », « jeux » → « jeu ». Prudente : « codex », « process »,
 * « plus », « analysis » restent tels quels.
 */
export function singulier(mot: string): string {
  if (mot.length <= 3) return mot;
  if (/(?:au|eu|ou)x$/.test(mot)) return mot.slice(0, -1);
  if (/[^siu]s$/.test(mot)) return mot.slice(0, -1);
  return mot;
}
