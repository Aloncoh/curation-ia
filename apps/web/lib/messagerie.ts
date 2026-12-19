// Base des messages privés, côté site (ADR 0028). Elle est à part de la base du projet : seul ce fichier l'ouvre, et
// la chaîne des agents n'en a ni l'adresse ni le jeton. Les deux tables sont créées à la première utilisation.
// Sans adresse configurée en ligne, la messagerie reste fermée : rien ne retombe sur la base commune.
import type { Client } from '@libsql/client';
import { migrerMessages, ouvrirMessages } from '../../../src/membres/messages-base.ts';
import type { Bases } from '../../../src/membres/messages.ts';
import { ActionRefusee } from '../../../src/membres/social.ts';
import { base } from './serveur.ts';

let prete: Promise<Client> | null | undefined;

function baseMessages(): Promise<Client> | null {
  if (prete === undefined) {
    const client = ouvrirMessages(process.env);
    prete = client ? migrerMessages(client).then(() => client) : null;
    // Une préparation manquée (réseau) est retentée à la demande suivante.
    prete?.catch(() => { prete = undefined; });
  }
  return prete;
}

export const messagerieOuverte = (): boolean => baseMessages() !== null;

/** La base des messages, ou `null` quand la messagerie est fermée : pour l'export, la modération et l'effacement. */
export async function prive(): Promise<Client | null> {
  return baseMessages();
}

/** Les deux bases, pour les fonctions de messagerie. Messagerie fermée : refus `introuvable`. */
export async function bases(): Promise<Bases> {
  const p = await baseMessages();
  if (!p) throw new ActionRefusee('introuvable', 'La messagerie n’est pas ouverte.');
  return { membres: base(), prive: p };
}
