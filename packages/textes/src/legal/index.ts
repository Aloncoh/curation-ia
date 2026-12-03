// Pages légales : textes par langue, hébergeur et date de mise à jour (détail des sources : docs/legal.md).
import type { Langue } from '../langues.ts';
import { legalEn } from './en.ts';
import { legalFr } from './fr.ts';
import { legalHe } from './he.ts';
import type { Hebergeur, TextesLegaux } from './types.ts';

export * from './types.ts';

/** Adresse lue dans la politique de confidentialité de Vercel le 2026-12-03 (vercel.com/legal/privacy-policy). */
export const HEBERGEUR: Hebergeur = { nom: 'Vercel Inc.', adresse: '440 N Barranca Avenue #4133, Covina, CA 91723', site: 'vercel.com' };

/** Date de la dernière modification des textes légaux (ISO) ; à changer avec eux. */
export const LEGAL_MIS_A_JOUR = '2026-12-03';

const LEGAUX: Record<Langue, TextesLegaux> = { en: legalEn, fr: legalFr, he: legalHe };

export const legalDe = (langue: Langue): TextesLegaux => LEGAUX[langue];
