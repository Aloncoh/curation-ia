'use client';
// Formulaire de /signaler : fonctionne aussi sans JavaScript (action du serveur). Une erreur garde ce qui a été écrit.
import { useActionState } from 'react';
import type { Textes } from '@curation/textes';
import { envoyerSignalement } from '../app/signaler/actions.ts';
import { messageErreur } from './magasin-social.ts';

export function FormulaireSignalement({ objet, l }: { objet: string; l: Textes['social'] }) {
  const [etat, action, occupe] = useActionState(envoyerSignalement, null);
  if (etat && 'recu' in etat) return <p className="soc-mention" role="status">{l.signalerRecu.replace('{n}', String(etat.recu))}</p>;
  const saisie = etat?.saisie;
  const erreur = !etat ? '' : etat.code === 'invalide' ? l.signalerInvalide : etat.code === 'introuvable' ? l.signalerIntrouvable : messageErreur(l, etat.code);
  return (
    <form action={action} className="soc-form ecrire">
      <input type="hidden" name="objet" value={objet} />
      <label><span>{l.signalerPourquoi}</span><textarea name="motif" defaultValue={saisie?.motif} minLength={10} maxLength={1000} rows={5} required dir="auto" aria-describedby="sig-aide" /><small id="sig-aide">{l.signalerPourquoiAide}</small></label>
      <label><span>{l.signalerNom}</span><input type="text" name="nom" defaultValue={saisie?.nom} minLength={2} maxLength={100} required dir="auto" autoComplete="name" /></label>
      <label><span>{l.signalerEmail}</span><input type="email" name="email" defaultValue={saisie?.email} maxLength={254} required dir="ltr" autoComplete="email" /></label>
      <label className="soc-case"><input type="checkbox" name="bonne_foi" value="oui" required /> <span>{l.signalerBonneFoi}</span></label>
      {erreur && <p className="soc-erreur" role="alert">{erreur}</p>}
      <div className="soc-ligne"><button type="submit" className="soc-bouton plein" disabled={occupe}>{occupe ? l.envoi : l.signalerEnvoyer}</button></div>
    </form>
  );
}
