// Nouvelle tentative quand la base SQLite locale est verrouillée par un autre processus au-delà du délai d'attente.
import { setTimeout as sleep } from 'node:timers/promises';
import type { Client } from '@libsql/client';

export function isBusyError(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth++) {
    const candidate = current as { code?: unknown; message?: unknown; cause?: unknown };
    if (typeof candidate.code === 'string' && candidate.code.startsWith('SQLITE_BUSY')) return true;
    if (typeof candidate.message === 'string' && /database is locked|SQLITE_BUSY/i.test(candidate.message)) return true;
    current = candidate.cause;
  }
  return false;
}

/**
 * Après un SQLITE_BUSY, libSQL laisse l'instruction échouée active sur sa connexion : réessayer sur cette connexion
 * produirait des écritures jamais validées ou un COMMIT refusé. On rouvre donc les connexions du client avant chaque
 * nouvelle tentative. C'est sûr ici parce que le worker n'exécute qu'une opération à la fois sur son client.
 */
export async function withBusyRetry<T>(
  client: Client,
  operation: () => Promise<T>,
  options: { attempts?: number; baseDelayMs?: number } = {},
): Promise<T> {
  const attempts = options.attempts ?? 20;
  const baseDelayMs = options.baseDelayMs ?? 25;
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!isBusyError(error) || attempt >= attempts) throw error;
      await client.reconnect();
      // Attente croissante avec une part aléatoire, pour que deux processus ne se gênent pas en boucle.
      await sleep(baseDelayMs * attempt + Math.random() * baseDelayMs);
    }
  }
}

const CODES_RESEAU = new Set(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EPIPE', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT']);

/** Coupure réseau vers la base en ligne (Node : « fetch failed », la vraie raison étant dans `cause`). */
export function estCoupureReseau(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth++) {
    const c = current as { code?: unknown; message?: unknown; cause?: unknown };
    if (typeof c.code === 'string' && CODES_RESEAU.has(c.code)) return true;
    if (c.message === 'fetch failed') return true;
    current = c.cause;
  }
  return false;
}

/** Message d'une erreur suivi de ses causes : « fetch failed » seul ne dit pas ce qui a coupé. */
export function messageAvecCauses(error: unknown): string {
  const messages: string[] = [];
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth++) {
    const message = current instanceof Error ? current.message : String(current);
    if (message && !messages.includes(message)) messages.push(message);
    current = (current as { cause?: unknown }).cause;
  }
  return messages.join(' ← ');
}

/**
 * Reprise après une coupure réseau (2026-12-17 : quatre lots de rédaction arrêtés en quatre jours par une seule requête
 * « fetch failed »). Réservée aux lectures et aux écritures qui donnent le même résultat si elles passent deux fois : la
 * réponse a pu se perdre après l'exécution de la requête.
 */
export async function avecRepriseReseau<T>(operation: () => Promise<T>, options: { essais?: number; pauseMs?: number } = {}): Promise<T> {
  const essais = options.essais ?? 5;
  const pauseMs = options.pauseMs ?? 1_000;
  for (let essai = 1; ; essai++) {
    try {
      return await operation();
    } catch (error) {
      if (!estCoupureReseau(error) || essai >= essais) throw error;
      await sleep(pauseMs * 2 ** (essai - 1));
    }
  }
}

/** Ajoute la reprise réseau aux seules lectures (`select`) d'un client ; tout le reste passe tel quel. */
export function lecturesReprises(client: Client, options: { essais?: number; pauseMs?: number } = {}): Client {
  const executer = client.execute.bind(client) as (...args: unknown[]) => Promise<unknown>;
  client.execute = ((...args: unknown[]) => {
    const premiere = args[0] as string | { sql: string };
    const sql = typeof premiere === 'string' ? premiere : premiere.sql;
    return /^\s*select\b/i.test(sql) ? avecRepriseReseau(() => executer(...args), options) : executer(...args);
  }) as Client['execute'];
  return client;
}
