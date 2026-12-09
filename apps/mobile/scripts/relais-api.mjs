/**
 * Relais local de l'API v1, pour l'aperçu web seulement (`npm run relais`, puis
 * `EXPO_PUBLIC_API_URL=http://localhost:8082 npm run web`).
 *
 * Pourquoi : l'API du site n'envoie pas d'en-tête CORS, donc un navigateur ouvert sur
 * localhost:8081 ne peut pas la lire directement. L'application installée sur un téléphone
 * n'est pas concernée et appelle le site sans relais.
 *
 * Limites voulues : écoute sur 127.0.0.1 seulement ; lecture seule (GET) ; chemins `/api/v1/…`
 * seulement ; une seule cible, fixée au lancement.
 *
 * Essai local des vidéos (2026-12-09) : avec VIDEOS_ESSAI=<fichier JSON au format ReponseVideos>,
 * `/api/v1/videos` est servi depuis ce fichier au lieu du site — tant que la route n'est pas en
 * ligne. Jamais en production : ce script ne sert qu'à l'aperçu sur le poste.
 */
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const CIBLE = (process.env.CIBLE_API ?? 'https://web-phi-nine-38.vercel.app').replace(/\/+$/, '');
const PORT = Number(process.env.PORT ?? 8082);
const VIDEOS_ESSAI = process.env.VIDEOS_ESSAI?.trim() || null;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'accept, content-type', 'access-control-allow-methods': 'GET, OPTIONS' };

createServer(async (requete, reponse) => {
  if (requete.method === 'OPTIONS') {
    reponse.writeHead(204, CORS).end();
    return;
  }
  const chemin = requete.url ?? '';
  if (requete.method !== 'GET' || !chemin.startsWith('/api/v1/') || chemin.includes('..')) {
    reponse.writeHead(404, { ...CORS, 'content-type': 'application/json' }).end('{"erreur":{"code":"introuvable","message":"Relais : chemin non relayé."}}');
    return;
  }
  if (VIDEOS_ESSAI && chemin.split('?')[0] === '/api/v1/videos') {
    reponse.writeHead(200, { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(readFileSync(VIDEOS_ESSAI, 'utf8'));
    return;
  }
  try {
    const amont = await fetch(`${CIBLE}${chemin}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
    const corps = await amont.text();
    reponse.writeHead(amont.status, { ...CORS, 'content-type': amont.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' }).end(corps);
  } catch (erreur) {
    console.error(`[relais] ${chemin} : ${erreur instanceof Error ? erreur.message : erreur}`);
    reponse.writeHead(502, { ...CORS, 'content-type': 'application/json' }).end('{"erreur":{"code":"interne","message":"Relais : le site ne répond pas."}}');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Relais de l'API v1 : http://localhost:${PORT} → ${CIBLE}${VIDEOS_ESSAI ? ` (vidéos d'essai : ${VIDEOS_ESSAI})` : ''}`));
