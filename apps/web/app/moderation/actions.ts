'use server';
// Décision d'un modérateur sur un signalement (ADR 0026). Le droit est revérifié ici, à chaque décision.
import { revalidatePath } from 'next/cache';
import { deciderSignalement, estModerateur } from '../../../../src/membres/social.ts';
import { membreDeSession } from '../../lib/membres-serveur.ts';
import { prive } from '../../lib/messagerie.ts';
import { base } from '../../lib/serveur.ts';

export async function decider(donnees: FormData): Promise<void> {
  const membre = await membreDeSession();
  if (!membre || !estModerateur(process.env, membre)) return;
  await deciderSignalement(base(), { id: Number(donnees.get('id')), source: donnees.get('source'), decision: donnees.get('decision'), motif: donnees.get('motif') }, new Date().toISOString(), await prive()).catch(() => null);
  revalidatePath('/moderation');
}
