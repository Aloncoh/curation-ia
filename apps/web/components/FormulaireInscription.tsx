'use client';
// Formulaire de /inscription : créer un compte (pseudo, nom d'utilisateur, e-mail, mot de passe, conditions) ou se
// connecter. Fonctionne aussi sans JavaScript (action du serveur). Une erreur garde ce qui a été écrit, sauf le mot de passe.
import { useActionState } from 'react';
import type { Textes } from '@curation/textes';
import { avecMotDePasse, continuerAvec } from '../app/inscription/actions.ts';
import { LogoFournisseur } from './LogoFournisseur.tsx';

type Fournisseur = 'github' | 'google';
export type LibellesInscription = Omit<Textes['inscription'], 'continuerAvec' | 'motDePasseAide'> & { motDePasseAide: string; fournisseurs: Record<Fournisseur, string>; envoi: string; bientot: string };

export function FormulaireInscription({ mode, l, ouverts, email, motif }: { mode: 'creer' | 'connecter'; l: LibellesInscription; ouverts: Fournisseur[]; email: boolean; motif: string }) {
  const [etat, action, occupe] = useActionState(avecMotDePasse.bind(null, mode), null);
  const creer = mode === 'creer';
  const s = etat?.saisie;
  return (
    <form className="membre-form" action={action}>
      {creer && (
        <>
          <label className="membre-champ">
            <span>{l.pseudo}</span>
            <input type="text" name="pseudo" defaultValue={s?.pseudo} autoComplete="nickname" minLength={2} maxLength={50} dir="auto" required disabled={!email} aria-describedby="pseudo-aide" />
            <small id="pseudo-aide">{l.pseudoAide}</small>
          </label>
          <label className="membre-champ">
            <span>{l.identifiant}</span>
            <input type="text" name="identifiant" defaultValue={s?.identifiant} autoComplete="off" autoCapitalize="none" spellCheck={false} pattern={motif} maxLength={21} dir="ltr" required disabled={!email} aria-describedby="identifiant-aide" />
            <small id="identifiant-aide">{l.identifiantAide}</small>
          </label>
        </>
      )}
      <label className="membre-champ">
        <span>{l.email}</span>
        <input type="email" name="email" defaultValue={s?.email} autoComplete="email" inputMode="email" dir="ltr" required disabled={!email} />
      </label>
      <label className="membre-champ">
        <span>{l.motDePasse}</span>
        <input type="password" name="motdepasse" autoComplete={creer ? 'new-password' : 'current-password'} dir="ltr" required disabled={!email} aria-describedby={creer ? 'mdp-aide' : undefined} />
        {creer && <small id="mdp-aide">{l.motDePasseAide}</small>}
      </label>
      {creer && (
        <>
          <label className="membre-case">
            <input type="checkbox" name="conditions" value="oui" defaultChecked={s?.conditions} />
            <span>{l.conditions} <a href="/legal/cgu">{l.conditionsLien}</a></span>
          </label>
          <p className="membre-note">{l.age}</p>
        </>
      )}
      {etat && <p className="membre-avis alerte" role="alert">{(l.erreurs as Record<string, string>)[etat.erreur] ?? l.erreurs.echec}</p>}
      <button className="membre-bouton plein large" type="submit" disabled={!email || occupe}>{occupe ? l.envoi : creer ? l.creer : l.connecter}</button>
      {!email && <p className="membre-note" role="status">{l.bientot}</p>}
      <p className="insc-ou"><span>{l.ou}</span></p>
      {(['github', 'google'] as const).map((f) => (
        <button key={f} className="membre-fournisseur" type="submit" formAction={continuerAvec.bind(null, f)} formNoValidate disabled={!ouverts.includes(f)}>
          <LogoFournisseur fournisseur={f} />
          <span>{l.fournisseurs[f]}</span>
        </button>
      ))}
      {ouverts.length === 0 && <p className="membre-note" role="status">{l.bientot}</p>}
    </form>
  );
}
