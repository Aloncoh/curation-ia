'use client';
// Interface de l'activité des membres (ADR 0026) : commentaires d'une publication ou d'un post de membre, actions d'un
// post de membre, formulaire d'écriture. Tout texte de membre est affiché en texte brut (jamais interprété), dans son
// sens d'écriture (`dir="auto"`). Rien n'est simulé : une liste vide dit qu'elle est vide.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Icone } from './Icone.tsx';
import { partagerLien } from './partage.ts';
import { appel, compterCommentaire, messageErreur, reagir, useEtat, useSocial, type LibellesSocial } from './magasin-social.ts';

export interface CommentaireVu { id: number; cible: string; parent: number | null; texte: string; le: string; auteur: { id: string; nom: string; image: string | null; identifiant?: string | null }; aMoi: boolean }

export const avec = (modele: string, nom: string) => modele.replace('{nom}', nom);

export function Avatar({ nom, image, taille = 32 }: { nom: string; image: string | null; taille?: number }) {
  return (
    <span className="soc-avatar" style={{ width: taille, height: taille }} aria-hidden="true">
      {image ? <img src={image} alt="" width={taille} height={taille} referrerPolicy="no-referrer" loading="lazy" /> : nom.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Quand({ le }: { le: string }) {
  // La date est écrite après l'hydratation : le serveur ne connaît pas la langue du document à cet endroit.
  const [texte, setTexte] = useState('');
  useEffect(() => {
    setTexte(new Intl.DateTimeFormat(document.documentElement.lang || 'en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date(le)));
  }, [le]);
  return <time dateTime={le}>{texte}</time>;
}

/** Visiteur sans compte : le signalement passe par sa propre page, qui demande de quoi lui répondre. */
const SignalerSansCompte = ({ objet, l }: { objet: string; l: LibellesSocial }) => <a className="soc-signaler" href={`/signaler?objet=${objet}`} rel="nofollow">{l.signaler}</a>;

/** Signaler, bloquer, supprimer : le menu discret d'un contenu de membre. Sans `surBlocage`, pas de bouton « Bloquer ». */
export function Outils({ objet, auteur, aMoi, l, surSuppression, surBlocage, dire }: { objet: string; auteur: string; aMoi: boolean; l: LibellesSocial; surSuppression: () => Promise<boolean>; surBlocage?: () => void; dire: (m: string) => void }) {
  const [etape, setEtape] = useState<'rien' | 'supprimer' | 'signaler'>('rien');
  const [motif, setMotif] = useState('');
  const [occupe, setOccupe] = useState(false);
  async function envoyerSignalement(e: FormEvent) {
    e.preventDefault();
    setOccupe(true);
    const r = await appel('POST', 'signalements', { objet, motif });
    setOccupe(false);
    dire(r.ok ? l.signale : messageErreur(l, r.code));
    if (r.ok) { setEtape('rien'); setMotif(''); }
  }
  async function bloquer() {
    const r = await appel('POST', 'blocages', { membre: auteur, bloque: true });
    dire(r.ok ? l.bloque : messageErreur(l, r.code));
    if (r.ok) surBlocage?.();
  }
  return (
    <>
      <span className="soc-outils">
        {aMoi ? (
          etape === 'supprimer' ? (
            <>
              <button type="button" className="danger" disabled={occupe} onClick={async () => { setOccupe(true); const fait = await surSuppression(); setOccupe(false); if (!fait) setEtape('rien'); }}>{l.supprimerConfirmer}</button>
              <button type="button" onClick={() => setEtape('rien')}>{l.annuler}</button>
            </>
          ) : <button type="button" onClick={() => setEtape('supprimer')}>{l.supprimer}</button>
        ) : (
          <>
            <button type="button" aria-expanded={etape === 'signaler'} onClick={() => setEtape(etape === 'signaler' ? 'rien' : 'signaler')}>{l.signaler}</button>
            {surBlocage && <button type="button" onClick={bloquer}>{l.bloquer}</button>}
          </>
        )}
      </span>
      {etape === 'signaler' && (
        <form className="soc-form compact" onSubmit={envoyerSignalement}>
          <label>
            <span>{l.signalerMotif}</span>
            <input type="text" value={motif} onChange={(e) => setMotif(e.target.value)} minLength={3} maxLength={300} required dir="auto" autoFocus />
          </label>
          <div className="soc-ligne">
            <button type="submit" className="soc-bouton" disabled={occupe}>{l.signalerEnvoyer}</button>
            <button type="button" className="soc-bouton discret" onClick={() => setEtape('rien')}>{l.annuler}</button>
          </div>
        </form>
      )}
    </>
  );
}

function Saisie({ cible, parent, l, surAjout, surAnnulation }: { cible: string; parent: CommentaireVu | null; l: LibellesSocial; surAjout: (c: CommentaireVu) => void; surAnnulation?: () => void }) {
  const [texte, setTexte] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  async function envoyer(e: FormEvent) {
    e.preventDefault();
    if (!texte.trim()) return;
    setOccupe(true);
    const r = await appel<{ commentaire: CommentaireVu }>('POST', 'commentaires', { cible, texte, ...(parent ? { parent: parent.id } : {}) });
    setOccupe(false);
    if (!r.ok) { setErreur(messageErreur(l, r.code)); return; }
    setTexte('');
    setErreur('');
    surAjout(r.data.commentaire);
  }
  const libelle = parent ? avec(l.reponseA, parent.auteur.nom) : l.commenter;
  return (
    <form className="soc-form" onSubmit={envoyer}>
      <textarea value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={1000} rows={parent ? 2 : 3} placeholder={libelle} aria-label={libelle} dir="auto" required autoFocus={parent !== null} />
      {erreur && <p className="soc-erreur" role="alert">{erreur}</p>}
      <div className="soc-ligne">
        <button type="submit" className="soc-bouton plein" disabled={occupe || !texte.trim()}>{occupe ? l.envoi : l.publier}</button>
        {surAnnulation && <button type="button" className="soc-bouton discret" onClick={surAnnulation}>{l.annuler}</button>}
      </div>
    </form>
  );
}

/**
 * Commentaires d'une cible (`p:<id>` publication, `m:<id>` post de membre), chargés à la première ouverture.
 * `repli` : les deux lignes montrées tant que les comptes sont fermés sur ce site (état d'avant, inchangé).
 */
export function Commentaires({ cible, ouvert, repli }: { cible: string; ouvert: boolean; repli: { aucun: string; ferme: string } }) {
  const { mode, l } = useSocial();
  const [liste, setListe] = useState<CommentaireVu[] | null>(null);
  const [echec, setEchec] = useState(false);
  const [reponse, setReponse] = useState<number | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!ouvert || mode === 'ferme' || liste !== null || echec) return;
    let annule = false;
    void appel<{ commentaires: CommentaireVu[] }>('GET', `commentaires?cible=${encodeURIComponent(cible)}`).then((r) => {
      if (annule) return;
      if (r.ok) setListe(r.data.commentaires); else setEchec(true);
    });
    return () => { annule = true; };
  }, [ouvert, mode, cible, liste, echec]);
  const ajouter = useCallback((c: CommentaireVu) => {
    setListe((x) => [...(x ?? []), c]);
    setReponse(null);
    compterCommentaire(cible, 1);
  }, [cible]);

  if (mode === 'ferme') return <><p className="vide">{repli.aucun}</p><p className="discret">{repli.ferme}</p></>;
  if (!ouvert) return null;
  if (echec) return <p className="soc-erreur" role="alert">{l.erreurInterne}</p>;
  if (liste === null) return <p className="discret">{l.chargement}</p>;

  async function supprimer(c: CommentaireVu): Promise<boolean> {
    const r = await appel('DELETE', 'commentaires', { id: c.id });
    if (!r.ok) { setNote(messageErreur(l, r.code)); return false; }
    // Les réponses d'un commentaire supprimé ne sont plus montrées, comme le fait le serveur.
    const retires = liste!.filter((x) => x.id === c.id || x.parent === c.id).length;
    setListe((x) => (x ?? []).filter((y) => y.id !== c.id && y.parent !== c.id));
    compterCommentaire(cible, -retires);
    return true;
  }
  const retirerAuteur = (id: string) => setListe((x) => {
    const partis = new Set((x ?? []).filter((y) => y.auteur.id === id).map((y) => y.id));
    return (x ?? []).filter((y) => !partis.has(y.id) && !(y.parent !== null && partis.has(y.parent)));
  });
  const ligne = (c: CommentaireVu) => (
    <li key={c.id} className={c.parent === null ? undefined : 'reponse'}>
      <Avatar nom={c.auteur.nom} image={c.auteur.image} taille={c.parent === null ? 32 : 26} />
      <div className="soc-corps">
        <p className="soc-tete"><b dir="auto">{c.auteur.identifiant ? <a href={`/membres/${c.auteur.identifiant}`}>{c.auteur.nom}</a> : c.auteur.nom}</b> <Quand le={c.le} /></p>
        <p className="soc-texte" dir="auto">{c.texte}</p>
        {mode === 'visiteur' && <p className="soc-pied"><SignalerSansCompte objet={`c:${c.id}`} l={l} /></p>}
        {mode === 'membre' && (
          <p className="soc-pied">
            {c.parent === null && <button type="button" onClick={() => setReponse(reponse === c.id ? null : c.id)}>{l.repondre}</button>}
            <Outils objet={`c:${c.id}`} auteur={c.auteur.id} aMoi={c.aMoi} l={l} surSuppression={() => supprimer(c)} surBlocage={() => retirerAuteur(c.auteur.id)} dire={setNote} />
          </p>
        )}
        {reponse === c.id && <Saisie cible={cible} parent={c} l={l} surAjout={ajouter} surAnnulation={() => setReponse(null)} />}
      </div>
    </li>
  );
  const racines = liste.filter((c) => c.parent === null);
  return (
    <div className="soc-commentaires">
      {racines.length === 0 ? (
        <p className="vide">{l.aucunCommentaire}</p>
      ) : (
        <ul className="soc-liste">
          {racines.map((c) => [ligne(c), ...liste.filter((x) => x.parent === c.id).map(ligne)])}
        </ul>
      )}
      {mode === 'membre' ? (
        <Saisie cible={cible} parent={null} l={l} surAjout={ajouter} />
      ) : (
        <p className="discret">{l.connexionRequise} <a href="/inscription">{l.creerCompte}</a></p>
      )}
      <p className="soc-note" role="status">{note}</p>
    </div>
  );
}

/** Actions sous un post de membre : commenter, aimer, enregistrer, partager, puis signaler, bloquer ou supprimer. */
export function ActionsPostMembre({ id, auteur, aMoi, ouvert = false }: { id: number; auteur: string; aMoi: boolean; ouvert?: boolean }) {
  const { mode, l } = useSocial();
  const cible = `m:${id}`;
  const e = useEtat(mode === 'ferme' ? null : cible);
  const [commentaires, setCommentaires] = useState(ouvert);
  const [note, setNote] = useState('');
  const [parti, setParti] = useState(false);
  useEffect(() => {
    if (!note) return;
    const m = setTimeout(() => setNote(''), 3200);
    return () => clearTimeout(m);
  }, [note]);
  if (mode === 'ferme') return null;
  if (parti) return <p className="soc-note" role="status">{note}</p>;

  async function reaction(r: 'like' | 'save') {
    if (mode !== 'membre') { setNote(l.connexionRequise); return; }
    const fait = await reagir(cible, r);
    if (!fait.ok) setNote(messageErreur(l, fait.code));
  }
  async function partager() {
    const r = await partagerLien(`/communaute/${id}`);
    if (r.etat !== 'partage') setNote(r.etat === 'copie' ? l.lienCopie : r.adresse);
  }
  async function supprimer(): Promise<boolean> {
    const r = await appel('DELETE', 'posts', { id });
    if (!r.ok) { setNote(messageErreur(l, r.code)); return false; }
    setParti(true);
    if (ouvert) window.location.assign('/communaute');
    return true;
  }
  return (
    <div className="soc-actions">
      <div className="soc-boutons" role="group">
        <button type="button" aria-expanded={commentaires} aria-label={l.commentaires} onClick={() => setCommentaires((x) => !x)}>
          <Icone nom="commenter" taille={18} />{e && e.commentaires > 0 ? <span className="soc-compte">{e.commentaires}</span> : null}
        </button>
        <button type="button" className="act-aimer" aria-pressed={e?.aime ?? false} aria-label={l.jaime} onClick={() => reaction('like')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={e?.aime ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" /></svg>
          {e && e.likes > 0 ? <span className="soc-compte">{e.likes}</span> : null}
        </button>
        <button type="button" className="act-garder" aria-pressed={e?.enregistre ?? false} aria-label={l.enregistrer} onClick={() => reaction('save')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={e?.enregistre ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M6.5 4h11v16.5L12 16.6l-5.5 3.9z" /></svg>
        </button>
        <button type="button" aria-label={l.partager} onClick={partager}><Icone nom="partager" taille={18} /></button>
        {mode === 'visiteur' && <span className="soc-outils"><SignalerSansCompte objet={cible} l={l} /></span>}
        {mode === 'membre' && <Outils objet={cible} auteur={auteur} aMoi={aMoi} l={l} surSuppression={supprimer} surBlocage={() => setParti(true)} dire={setNote} />}
      </div>
      <p className="soc-note" role="status">{note}</p>
      {commentaires && <div className="soc-panneau"><Commentaires cible={cible} ouvert repli={{ aucun: '', ferme: '' }} /></div>}
    </div>
  );
}

/** Formulaire d'écriture d'un post de membre. Après publication, le navigateur ouvre la page du post. */
export function FormulairePost() {
  const { mode, l } = useSocial();
  const [genre, setGenre] = useState<'decouverte' | 'projet' | 'test'>('decouverte');
  const [titre, setTitre] = useState('');
  const [texte, setTexte] = useState('');
  const [lien, setLien] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  if (mode !== 'membre') return null;
  async function envoyer(e: FormEvent) {
    e.preventDefault();
    setOccupe(true);
    const r = await appel<{ post: { id: number } }>('POST', 'posts', { genre, titre, texte, lien });
    if (!r.ok) { setOccupe(false); setErreur(messageErreur(l, r.code)); return; }
    window.location.assign(`/communaute/${r.data.post.id}`);
  }
  const genres = [['decouverte', l.genreDecouverte], ['projet', l.genreProjet], ['test', l.genreTest]] as const;
  return (
    <form className="soc-form ecrire" onSubmit={envoyer}>
      <fieldset className="soc-genres">
        <legend>{l.genre}</legend>
        {genres.map(([v, nom]) => (
          <label key={v}><input type="radio" name="genre" value={v} checked={genre === v} onChange={() => setGenre(v)} /> <span>{nom}</span></label>
        ))}
      </fieldset>
      {genre === 'test' && <p className="soc-mention">{l.mentionTest}</p>}
      <label><span>{l.titre}</span><input type="text" value={titre} onChange={(e) => setTitre(e.target.value)} minLength={4} maxLength={120} required dir="auto" /></label>
      <label><span>{l.texte}</span><textarea value={texte} onChange={(e) => setTexte(e.target.value)} minLength={20} maxLength={2000} rows={8} required dir="auto" aria-describedby="soc-texte-aide" /><small id="soc-texte-aide">{l.texteAide}</small></label>
      <label><span>{l.lien}</span><input type="url" value={lien} onChange={(e) => setLien(e.target.value)} maxLength={500} required dir="ltr" placeholder="https://" pattern="https://.+" aria-describedby="soc-lien-aide" /><small id="soc-lien-aide">{l.lienAide}</small></label>
      {erreur && <p className="soc-erreur" role="alert">{erreur}</p>}
      <div className="soc-ligne"><button type="submit" className="soc-bouton plein" disabled={occupe}>{occupe ? l.envoi : l.publier}</button><a className="soc-bouton discret" href="/communaute">{l.annuler}</a></div>
    </form>
  );
}
