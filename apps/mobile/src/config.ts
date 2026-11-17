/**
 * Réglages de l'application.
 *
 * ACCES_DEMO : accès de démonstration TEMPORAIRE, accordé par l'utilisateur le
 * 2026-11-02 pour tester M2. Ce n'est PAS une décision de produit : dans le
 * produit cible, la connexion est obligatoire. À retirer quand la connexion
 * commune (P9) sera branchée.
 */
export const ACCES_DEMO = true;

/** Site en ligne : il sert l'API v1 et les médias (montages, avatars). Adresse publique, aucun secret. */
export const URL_SITE = 'https://web-phi-nine-38.vercel.app';

/**
 * Base de l'API : le site, sauf si EXPO_PUBLIC_API_URL en désigne une autre (relais local de
 * l'aperçu web, car l'API n'envoie pas d'en-tête CORS, ou site lancé en local).
 */
export const URL_API = process.env.EXPO_PUBLIC_API_URL || URL_SITE;

/** « exemples » : données de la maquette, sans réseau (EXPO_PUBLIC_SOURCE=exemples). Par défaut : l'API v1. */
export const SOURCE: 'api-v1' | 'exemples' = process.env.EXPO_PUBLIC_SOURCE === 'exemples' ? 'exemples' : 'api-v1';
