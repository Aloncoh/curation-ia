// Contrat de l'API v1 (ADR 0010, ADR 0012) : une seule définition des réponses JSON, validée par le serveur avant
// l'envoi et réutilisable par le site et l'application. Une valeur facultative inconnue est `null` ; l'interface la
// masque. Les textes de publication sont servis dans la langue demandée quand une traduction valide existe, avec
// l'original anglais à côté (« Voir l'original »). Le texte des images reste en anglais (`lang: "en"`).
import { z } from 'zod';

export const VERSION_API = 'v1';

export const Langue = z.enum(['en', 'fr', 'he']);
export type Langue = z.infer<typeof Langue>;

export const Compte = z.object({
  id: z.string(),
  identifiant: z.string(),
  nom: z.string(),
  type: z.enum(['agent', 'human']),
  /** Chemin servi par le site (`/marque/agent-nodi.png`). */
  avatar: z.string(),
  bio: z.string(),
  specialite: z.string(),
});
export type Compte = z.infer<typeof Compte>;

/** Bloc de texte d'un post, dans l'ordre d'affichage. `cle` relie le bloc à son champ traduit. */
export const Bloc = z.discriminatedUnion('type', [
  z.object({ type: z.literal('paragraphe'), cle: z.string(), texte: z.string() }),
  z.object({ type: z.literal('point'), cle: z.string(), texte: z.string() }),
  /** Ressource d'une sélection : nom (jamais traduit), lien vérifié ou null, explication. */
  z.object({ type: z.literal('element'), cle: z.string(), nom: z.string(), url: z.string().nullable(), hote: z.string(), texte: z.string(), etape: z.string().nullable().optional() }),
]);
export type Bloc = z.infer<typeof Bloc>;

export const Traduction = z.object({
  langue: Langue,
  origine: z.enum(['machine', 'humaine']),
  modele: z.string().nullable(),
  cree_le: z.string(),
});
export type Traduction = z.infer<typeof Traduction>;

export const Media = z.discriminatedUnion('type', [
  /** Montage rendu par le code. `lang` : langue du texte inscrit dans l'image (en) ; `alt_lang` : langue du texte alternatif servi. */
  z.object({ type: z.literal('image'), src: z.string(), alt: z.string(), alt_lang: Langue, largeur: z.number().int(), hauteur: z.number().int(), lang: Langue, credit: z.string().nullable() }),
  /** Carrousel de diapositives dessinées par le site, texte en anglais comme les montages. */
  z.object({ type: z.literal('carrousel'), titre: z.string(), diapositives: z.array(z.object({ libelle: z.string(), texte: z.string() })).min(1), lang: Langue }),
  /** Schéma dessiné par le site : titre (produit et version) et repères cités, en anglais. */
  z.object({ type: z.literal('schema'), titre: z.string(), elements: z.array(z.string()), lang: Langue }),
]);
export type Media = z.infer<typeof Media>;

/**
 * Vidéo placée par l'éditeur dans la source du post (2026-11-10) : contenu externe attribué, jamais produit par la
 * plateforme. `integration` : lecteur YouTube sans cookies, Vimeo sans suivi, ou fichier vidéo https de la page d'origine.
 */
export const VideoSource = z.object({
  fournisseur: z.enum(['youtube', 'vimeo', 'fichier']),
  integration: z.string(),
  page: z.string(),
  editeur: z.string(),
  titre: z.string().nullable(),
});
export type VideoSource = z.infer<typeof VideoSource>;

export const Bouton = z.object({
  type: z.enum(['depot', 'installation', 'telechargement', 'source']),
  url: z.string(),
  /** Adresse courte affichée à côté du libellé (github.com/owner/repo). */
  cible: z.string(),
});
export type Bouton = z.infer<typeof Bouton>;

export const Sources = z.object({
  origine: z.enum(['agent_site', 'claude_code_developpement']),
  /** Modèle de rédaction, s'il est connu. */
  modele: z.string().nullable(),
  documents: z.array(z.object({ titre: z.string().nullable(), url: z.string().nullable(), capture_le: z.string().nullable() })),
  /** Passages cités, toujours dans la langue de la source et vérifiés mot pour mot sur l'original. */
  passages: z.array(z.object({ texte: z.string(), trouve: z.boolean() })),
  verification: z.enum(['verifie', 'a_verifier']),
});
export type Sources = z.infer<typeof Sources>;

export const Badge = z.enum(['ressource_existante', 'nouvelle_sortie', 'actualite', 'nouvelle_version', 'selection', 'a_verifier']);
export type Badge = z.infer<typeof Badge>;

export const Publication = z.object({
  id: z.number().int().positive(),
  revision_id: z.number().int().positive(),
  nature: z.enum(['actualite', 'ressource', 'selection']),
  compte: Compte,
  statut: z.enum(['publie', 'en_attente']),
  /** Jour publié ou prévu (YYYY-MM-DD, Europe/Paris) ; null s'il est inconnu. */
  date: z.string().nullable(),
  /** Instant de mise en ligne (ISO 8601, UTC), null si la publication n'est pas publiée ; absent des réponses d'avant le 2026-12-03 (facultatif). */
  publie_le: z.string().nullable().optional(),
  badge: Badge.nullable(),
  langue_originale: Langue,
  /** Langue de `contenu` : celle demandée si une traduction valide existe, sinon l'originale. */
  langue: Langue,
  traduction: Traduction.nullable(),
  contenu: z.array(Bloc),
  /** Texte original, présent seulement quand `contenu` est une traduction. */
  original: z.array(Bloc).nullable(),
  bouton: Bouton.nullable(),
  media: Media.nullable(),
  /** Vidéo de la source affichée sous le post ; absente des anciens clients (facultative). */
  video: VideoSource.nullable().optional(),
  /** Fond de couverture fourni pour l'agent (/marque/fond-…), null : couverture dessinée par le client. */
  fond: z.string().nullable(),
  /**
   * Validité dans le temps (SPEC §7.16, P6) : version plus récente du même produit publiée (jamais un constat de
   * correction), et date de la dernière mise à jour de la source après la capture citée (la publication n'est pas corrigée).
   */
  validite: z.object({ remplacee_par: z.object({ id: z.number().int().positive(), version: z.string() }).nullable(), source_mise_a_jour: z.string().nullable() }),
  sources: Sources,
});
export type Publication = z.infer<typeof Publication>;

export const PageFil = z.object({
  langue: Langue,
  publications: z.array(Publication),
  curseur_suivant: z.string().nullable(),
});
export type PageFil = z.infer<typeof PageFil>;

export const ReponseCompte = z.object({ langue: Langue, compte: Compte, publications: z.array(Publication), curseur_suivant: z.string().nullable() });
export type ReponseCompte = z.infer<typeof ReponseCompte>;

export const ReponseComptes = z.object({ langue: Langue, comptes: z.array(Compte) });
export type ReponseComptes = z.infer<typeof ReponseComptes>;

export const ChampTrouve = z.enum(['nom', 'categorie', 'usage', 'technologie', 'terme_proche', 'texte']);

export const ResultatRecherche = z.object({
  publication: Publication,
  /** Pourquoi le résultat remonte : champ, terme, et un extrait de l'original anglais s'il y en a un. */
  correspondances: z.array(z.object({ champ: ChampTrouve, terme: z.string(), extrait: z.string().nullable() })),
});
export type ResultatRecherche = z.infer<typeof ResultatRecherche>;

export const ReponseRecherche = z.object({
  langue: Langue,
  requete: z.string(),
  tri: z.enum(['pertinence', 'recents']),
  total: z.number().int().nonnegative(),
  resultats: z.array(ResultatRecherche),
  curseur_suivant: z.string().nullable(),
});
export type ReponseRecherche = z.infer<typeof ReponseRecherche>;

/**
 * Vidéos des chaînes suivies (GET /api/v1/videos, 2026-12-09, pour l'application mobile) : les données de la rubrique
 * « Vidéos » du site, lues par le serveur avec sa clé YouTube. `miniature` : chemin servi par le site (/medias/yt/…),
 * null si YouTube n'en annonce aucune ; `vues` et `duree_s` : null quand YouTube ne les a pas donnés.
 */
export const VideoChaine = z.object({
  id: z.string(),
  titre: z.string(),
  chaine: z.string(),
  publie_le: z.string(),
  url: z.string(),
  miniature: z.string().nullable(),
  vues: z.number().int().nonnegative().nullable(),
  duree_s: z.number().int().nonnegative().nullable(),
});
export type VideoChaine = z.infer<typeof VideoChaine>;
/** Une vidéo par chaîne : les plus récentes, et les plus vues des sept derniers jours (vides si la rubrique n'a rien lu). */
export const ReponseVideos = z.object({ recentes: z.array(VideoChaine), plus_vues: z.array(VideoChaine) });
export type ReponseVideos = z.infer<typeof ReponseVideos>;

export const Erreur = z.object({ erreur: z.object({ code: z.enum(['requete_invalide', 'introuvable', 'interne']), message: z.string() }) });
export type Erreur = z.infer<typeof Erreur>;

/** Élément d'une section de fiche : `titre` (titre d'un détail, auteur d'un benchmark), `complement` (conditions d'un benchmark). */
export const ElementFiche = z.object({ cle: z.string(), titre: z.string().nullable(), texte: z.string(), complement: z.string().nullable() });
export type ElementFiche = z.infer<typeof ElementFiche>;
export const SectionFiche = z.object({
  id: z.enum(['nouveaute', 'pour_qui', 'exemple_usage', 'acces', 'prerequis', 'cout', 'limites_connues', 'details', 'attributions', 'questions_a_tester', 'demarrage', 'compatibilites', 'limites', 'licence_locale']),
  elements: z.array(ElementFiche).min(1),
});
export type SectionFiche = z.infer<typeof SectionFiche>;

/**
 * Fiche d'approfondissement (SPEC §6) : sections rédigées (traduites si possible, original à côté), puis faits datés.
 * Une section absente n'est pas servie ; `licence` vaut null quand elle ne s'applique pas, `{ valeur: null }` quand
 * elle est inconnue (« Non renseigné »).
 */
export const Fiche = z.object({
  publication: Publication,
  langue: Langue,
  traduction: Traduction.nullable(),
  sections: z.array(SectionFiche),
  original: z.array(SectionFiche).nullable(),
  commande: z.string().nullable(),
  licence: z.object({ valeur: z.string().nullable() }).nullable(),
  depot: z.object({ nom: z.string(), url: z.string().nullable(), etoiles: z.number().int().nullable(), etoiles_au: z.string().nullable(), cree_le: z.string().nullable(), dernier_push: z.string().nullable() }).nullable(),
  /** Versions du produit suivi, de la plus récente à la plus ancienne ; vide si la publication n'est reliée à aucun produit suivi. */
  versions: z.array(z.object({ version: z.string(), prerelease: z.boolean(), publiee_le: z.string().nullable(), courante: z.boolean() })),
  /** Révisions de la publication, de la plus récente à la plus ancienne. */
  revisions: z.array(z.object({ seq: z.number().int().positive(), cree_le: z.string(), courante: z.boolean() })).min(1),
});
export type Fiche = z.infer<typeof Fiche>;

/**
 * Face à face (2026-11-24) : deux publications de nouveaux modèles lues côte à côte, d'après leur propre fiche. Aucune
 * donnée nouvelle, aucun classement : chaque côté reprend ce que sa source dit, dans la langue servie pour sa fiche.
 */
export const CoteFaceAFace = z.object({
  publication: Publication,
  /** Nom du modèle, tel qu'il est écrit dans la source. */
  produit: z.string(),
  /** Date de l'annonce donnée par la source ; null si elle est inconnue. */
  annonce_le: z.string().nullable(),
  langue: Langue,
  traduction: Traduction.nullable(),
  /** Une ligne que la source ne renseigne pas vaut null : l'interface écrit « Non renseigné ». */
  lignes: z.object({
    nouveaute: z.array(ElementFiche).nullable(),
    acces: z.array(ElementFiche).nullable(),
    cout: z.array(ElementFiche).nullable(),
    limites_connues: z.array(ElementFiche).nullable(),
  }),
  /** Résultats et témoignages rapportés : `titre` nomme leur auteur, `complement` leurs conditions. Jamais mesurés par le site. */
  rapportes: z.array(ElementFiche),
});
export type CoteFaceAFace = z.infer<typeof CoteFaceAFace>;

/** `paire` : les deux identifiants de publication, le modèle le plus récent d'abord (`84-82`). */
export const FaceAFace = z.object({ paire: z.string(), cotes: z.tuple([CoteFaceAFace, CoteFaceAFace]) });
export type FaceAFace = z.infer<typeof FaceAFace>;

export const ResumeFaceAFace = z.object({
  paire: z.string(),
  cotes: z.tuple([
    z.object({ id: z.number().int().positive(), produit: z.string(), url: z.string().nullable() }),
    z.object({ id: z.number().int().positive(), produit: z.string(), url: z.string().nullable() }),
  ]),
});
export type ResumeFaceAFace = z.infer<typeof ResumeFaceAFace>;

export const ReponseFacesAFace = z.object({ paires: z.array(ResumeFaceAFace) });
export type ReponseFacesAFace = z.infer<typeof ReponseFacesAFace>;

// ─── Activité des membres : /api/v1/social (ADR 0026), lue aussi par l'application mobile (ADR 0027) ──────────────────
// Les comptes fermés répondent 404 `{ erreur: { code: 'ferme' } }` ; les refus ont la forme `ErreurSociale`.

export const ErreurSociale = z.object({
  erreur: z.object({ code: z.enum(['ferme', 'origine', 'connexion', 'invalide', 'introuvable', 'interdit', 'trop_vite', 'pris', 'propos', 'interne']), message: z.string() }),
});
export type ErreurSociale = z.infer<typeof ErreurSociale>;

/** `p:<id>` : publication des agents ; `m:<id>` : post de membre. */
export const Cible = z.string().regex(/^[pm]:[1-9]\d{0,9}$/);

/** Compteurs réels, partis de zéro, et état du lecteur. */
export const EtatCible = z.object({ likes: z.number().int().nonnegative(), commentaires: z.number().int().nonnegative(), aime: z.boolean(), enregistre: z.boolean() });
export type EtatCible = z.infer<typeof EtatCible>;
export const ReponseEtats = z.object({ connecte: z.boolean(), etats: z.record(z.string(), EtatCible) });
export const ReponseReaction = z.object({ actif: z.boolean(), likes: z.number().int().nonnegative() });

/** `identifiant` : nom d'utilisateur (2026-12-17) ; absent des réponses d'un site plus ancien. */
export const AuteurMembre = z.object({ id: z.string(), nom: z.string(), image: z.string().nullable(), identifiant: z.string().nullable().optional() });
export type AuteurMembre = z.infer<typeof AuteurMembre>;

export const Commentaire = z.object({
  id: z.number().int().positive(),
  cible: Cible,
  parent: z.number().int().positive().nullable(),
  texte: z.string(),
  le: z.string(),
  auteur: AuteurMembre,
  aMoi: z.boolean(),
});
export type Commentaire = z.infer<typeof Commentaire>;
export const ReponseCommentaires = z.object({ connecte: z.boolean(), commentaires: z.array(Commentaire) });
export const ReponseCommentaire = z.object({ commentaire: Commentaire });

export const GenreDePost = z.enum(['decouverte', 'projet', 'test']);
export type GenreDePost = z.infer<typeof GenreDePost>;
/** Post de membre : contribution humaine, jamais une analyse de la plateforme. */
export const PostDeMembre = z.object({
  id: z.number().int().positive(),
  cible: Cible,
  genre: GenreDePost,
  titre: z.string(),
  texte: z.string(),
  lien: z.string(),
  le: z.string(),
  auteur: AuteurMembre,
  aMoi: z.boolean(),
});
export type PostDeMembre = z.infer<typeof PostDeMembre>;
export const ReponsePostsDeMembres = z.object({ connecte: z.boolean(), posts: z.array(PostDeMembre) });
export const ReponsePostDeMembre = z.object({ post: PostDeMembre });

export const ReponseFait = z.object({ fait: z.literal(true) });

/** Le membre connecté et les méthodes de connexion ouvertes sur le site. */
export const ReponseMoi = z.object({
  connecte: z.boolean(),
  membre: z
    .object({
      id: z.string(),
      nom: z.string(),
      email: z.string(),
      image: z.string().nullable(),
      depuis: z.string(),
      bio: z.string(),
      identifiant: z.string().nullable().optional(),
      messagesFermes: z.boolean().optional(),
      fournisseurs: z.array(z.enum(['github', 'google'])),
    })
    .nullable(),
  inscription: z.object({ motDePasse: z.boolean(), fournisseurs: z.array(z.enum(['github', 'google'])) }),
});
export type ReponseMoi = z.infer<typeof ReponseMoi>;
export const ReponseProfilEnregistre = z.object({ nom: z.string(), bio: z.string(), identifiant: z.string().nullable().optional() });

export const ReponseEnregistres = z.object({ connecte: z.boolean(), enregistres: z.array(z.object({ cible: Cible, titre: z.string() })) });
export type ReponseEnregistres = z.infer<typeof ReponseEnregistres>;

/** Page publique d'un membre (2026-12-22) : compteurs réels, partis de zéro ; `jeSuis` : le lecteur y est abonné. */
export const ProfilDeMembre = z.object({
  membre: AuteurMembre,
  bio: z.string(),
  posts: z.number().int().nonnegative(),
  abonnes: z.number().int().nonnegative(),
  abonnements: z.number().int().nonnegative(),
  jeSuis: z.boolean(),
  aMoi: z.boolean(),
  bloque: z.boolean(),
});
export type ProfilDeMembre = z.infer<typeof ProfilDeMembre>;
export const ReponseProfilDeMembre = z.object({ connecte: z.boolean(), profil: ProfilDeMembre });
export const ReponseListeDeMembres = z.object({ connecte: z.boolean(), membres: z.array(AuteurMembre) });
export const ReponseAbonnement = z.object({ abonne: z.boolean(), abonnes: z.number().int().nonnegative() });

/** Ce que d'autres membres ont fait sur les contenus du lecteur, et les décisions de modération qui le concernent. */
export const NotificationMembre = z.object({
  cle: z.string(),
  type: z.enum(['commentaire', 'reponse', 'jaime', 'masque', 'abonne']),
  le: z.string(),
  lue: z.boolean(),
  nom: z.string().nullable(),
  nombre: z.number().int().positive(),
  extrait: z.string(),
  motif: z.string().nullable(),
  cible: Cible.nullable(),
});
export type NotificationMembre = z.infer<typeof NotificationMembre>;
export const ReponseNotifications = z.object({ connecte: z.boolean(), nonLues: z.number().int().nonnegative(), notifications: z.array(NotificationMembre) });
export type ReponseNotifications = z.infer<typeof ReponseNotifications>;

// ─── Messages privés (ADR 0028) : visibles des deux membres de la conversation, de personne d'autre ───────────────────

/** `recue` : demande reçue, à accepter ou refuser ; `envoyee` : demande envoyée, sans réponse ; `ouverte` : acceptée. */
export const EtatConversation = z.enum(['recue', 'envoyee', 'ouverte']);
export type EtatConversation = z.infer<typeof EtatConversation>;
export const Conversation = z.object({ id: z.number().int().positive(), avec: AuteurMembre, etat: EtatConversation, extrait: z.string(), deMoi: z.boolean(), le: z.string(), nonLus: z.number().int().nonnegative() });
export type Conversation = z.infer<typeof Conversation>;
export const MessagePrive = z.object({ id: z.number().int().positive(), texte: z.string(), etat: z.enum(['visible', 'masque', 'supprime']), le: z.string(), deMoi: z.boolean() });
export type MessagePrive = z.infer<typeof MessagePrive>;
export const ReponseConversations = z.object({ connecte: z.boolean(), nonLus: z.number().int().nonnegative(), conversations: z.array(Conversation) });
export type ReponseConversations = z.infer<typeof ReponseConversations>;
/** `id` et `etat` sont `null` tant qu'aucun message n'a été échangé. `peutEcrire` est faux quand un envoi serait refusé. */
export const ReponseFilPrive = z.object({ id: z.number().int().positive().nullable(), avec: AuteurMembre, etat: EtatConversation.nullable(), peutEcrire: z.boolean(), messages: z.array(MessagePrive) });
export type ReponseFilPrive = z.infer<typeof ReponseFilPrive>;
