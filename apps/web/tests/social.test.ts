// Contrôles des requêtes d'écriture de l'API sociale (ADR 0026) : origine et corps. Données fictives.
import { describe, expect, it } from 'vitest';
import { ActionRefusee } from '../../../src/membres/social.ts';
import { corpsJson, memeOrigine, nomAffiche, origineAcceptee } from '../lib/social-requete.ts';

const SITE = 'http://localhost:3101';
const ENV = { CURATION_MEMBRES_SECRET: 'secret-de-test-'.repeat(3), CURATION_MEMBRES_URL: SITE, CURATION_MEMBRES_EMAIL: 'oui' };
const requete = (origine: string | null, corps = '{}') => new Request(`${SITE}/api/v1/social/reactions`, { method: 'POST', body: corps, headers: origine ? { origin: origine } : {} });

describe('origine d’une écriture', () => {
  it('n’accepte que l’adresse configurée du site', () => {
    expect(memeOrigine(requete(SITE), ENV)).toBe(true);
    expect(memeOrigine(requete('https://exemple.org'), ENV)).toBe(false);
    expect(memeOrigine(requete('http://localhost:3102'), ENV)).toBe(false);
    expect(memeOrigine(requete(null), ENV)).toBe(false);
  });
  it('refuse tout quand la connexion n’est pas configurée', () => {
    expect(memeOrigine(requete(SITE), {})).toBe(false);
  });
});

describe('écriture depuis l’application mobile (ADR 0027)', () => {
  const depuis = (entetes: Record<string, string>) => new Request(`${SITE}/api/v1/social/reactions`, { method: 'POST', body: '{}', headers: entetes });
  it('accepte l’application : pas d’Origin, et l’origine de l’application posée par son client', () => {
    expect(origineAcceptee(depuis({ 'expo-origin': 'curationai://' }), ENV)).toBe(true);
    expect(origineAcceptee(depuis({ 'expo-origin': 'curationai:///profil' }), ENV)).toBe(true);
  });
  it('garde le contrôle des navigateurs entier', () => {
    expect(origineAcceptee(depuis({ origin: SITE }), ENV)).toBe(true);
    // Un navigateur envoie toujours Origin : un autre site reste refusé, même avec l’en-tête de l’application.
    expect(origineAcceptee(depuis({ origin: 'https://exemple.org', 'expo-origin': 'curationai://' }), ENV)).toBe(false);
    expect(origineAcceptee(depuis({ origin: 'null', 'expo-origin': 'curationai://' }), ENV)).toBe(false);
  });
  it('refuse une requête sans origine ni en-tête de l’application, ou avec une autre application', () => {
    expect(origineAcceptee(depuis({}), ENV)).toBe(false);
    expect(origineAcceptee(depuis({ 'expo-origin': 'autreappli://' }), ENV)).toBe(false);
    expect(origineAcceptee(depuis({ 'expo-origin': 'https://exemple.org' }), ENV)).toBe(false);
  });
  it('n’accepte Expo Go (exp://) qu’en développement', () => {
    const expoGo = depuis({ 'expo-origin': 'exp://192.168.1.20:8081/--/' });
    expect(origineAcceptee(expoGo, { ...ENV, NODE_ENV: 'production' })).toBe(false);
    expect(origineAcceptee(expoGo, { ...ENV, NODE_ENV: 'development' })).toBe(true);
  });
  it('refuse tout quand la connexion n’est pas configurée', () => {
    expect(origineAcceptee(depuis({ 'expo-origin': 'curationai://' }), {})).toBe(false);
  });
});

describe('nom affiché', () => {
  it('resserre les espaces, retire les caractères de contrôle et borne la longueur', () => {
    expect(nomAffiche('  Ada   Lovelace ')).toBe('Ada Lovelace');
    expect(nomAffiche('Ada\u202e\u0007')).toBe('Ada');
    expect(nomAffiche('A')).toBeNull();
    expect(nomAffiche('x'.repeat(51))).toBeNull();
    expect(nomAffiche(undefined)).toBeNull();
  });
});

describe('corps d’une écriture', () => {
  it('rend un objet JSON', async () => {
    expect(await corpsJson(requete(SITE, '{"cible":"p:1"}'))).toEqual({ cible: 'p:1' });
  });
  it('refuse ce qui n’est pas un objet, ce qui est illisible et ce qui est trop long', async () => {
    for (const corps of ['[1]', '"x"', 'null', '{', JSON.stringify({ texte: 'x'.repeat(9000) })]) {
      await expect(corpsJson(requete(SITE, corps))).rejects.toBeInstanceOf(ActionRefusee);
    }
  });
});
