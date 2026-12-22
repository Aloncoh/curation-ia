# Pages légales et pied de page

_Construit le 2026-12-03 (plan validé le 2026-11-06, étape 3). Textes provisoires : **à faire relire par un juriste**, et l'hébreu par un locuteur natif. En ligne depuis le 2026-12-03 (commit `2df3e53`), à la demande de l'utilisateur._

## Ce qui existe

| Adresse | Contenu |
|---|---|
| `/legal/mentions-legales` | éditeur, hébergeur, nature des contenus, signalement et droit de réponse |
| `/legal/confidentialite` | responsable, ce que le site ne fait pas, données traitées, destinataires, vidéos externes, droits |
| `/legal/cookies` | le cookie de langue, les quatre préférences du navigateur (dont l'affichage clair, sombre ou système ; 2026-12-06) et les goûts du visiteur (suivis, « J'aime », enregistrés, onglet du fil ; 2026-12-06), pourquoi il n'y a pas de bandeau |
| `/legal/cgu` | objet, nature des contenus, propriété intellectuelle, usages interdits, responsabilité, droit applicable |
| `/legal/protection` | ce qui est protégé, ce qui est permis, ce qui demande un accord écrit, opposition à la fouille par les IA, posts des membres, respect des sources, signaler une copie (2026-12-22) |

- Textes : `packages/textes/src/legal/` (français de référence, anglais, hébreu ; même structure, vérifiée par `tests/legal.test.ts`).
- Page : `apps/web/app/legal/[page]/page.tsx` ; pied de page : `apps/web/components/PiedDePage.tsx` (accueil, colonne de droite du réseau, bas de Réglages sur téléphone) ; styles : `apps/web/app/legal.css`.
- Nom de marque : `commun.nomSite` du catalogue, un seul endroit à changer. Date de mise à jour : `LEGAL_MIS_A_JOUR` dans `packages/textes/src/legal/index.ts`, à changer avec les textes.
- Ni bandeau de cookies ni politique de remboursement : rien ne les rend utiles aujourd'hui (aucun traceur soumis au consentement, aucune vente).

## À remplir par l'utilisateur

L'identité de l'éditeur n'est jamais versionnée. Elle se saisit dans les variables d'environnement de Vercel et, pour l'aperçu local, dans `apps/web/.env.local` (ignoré par git ; Next.js lit ce dossier, pas le `.env.local` de la racine) ; une valeur absente s'affiche « [À compléter : …] ».

Pour l'aperçu local, le nom et le mode « particulier » sont saisis dans `apps/web/.env.local` et vus sur la page le 2026-12-03.

| Variable | Rôle |
|---|---|
| `CURATION_EDITEUR_NOM` | nom de l'éditeur, aussi affiché comme directeur de la publication |
| `CURATION_EDITEUR_ADRESSE` | adresse postale |
| `CURATION_EDITEUR_CONTACT` | adresse de contact (signalements, droits sur les données) |
| `CURATION_EDITEUR_PARTICULIER=oui` | particulier non professionnel : son adresse n'est jamais affichée, seul l'hébergeur l'est ; son nom s'affiche s'il est renseigné, sinon il reste anonyme |

**Mode retenu le 2026-12-03** (« Afficher mon nom », puis « Non, sans adresse ») : `CURATION_EDITEUR_NOM` et `CURATION_EDITEUR_PARTICULIER=oui`. La page nomme l'éditeur et le directeur de la publication, n'affiche pas d'adresse et dit que ses coordonnées ont été communiquées à l'hébergeur. Deux conditions pour que ce soit exact, à la charge de l'utilisateur : éditer à titre non professionnel, et avoir un compte Vercel à son nom avec ses coordonnées. **Montage à faire relire** : l'article 1-1 permet au particulier de n'afficher que son hébergeur ; afficher en plus son nom, sans son adresse, est une lecture de ce texte, pas une règle lue telle quelle dans une source officielle.

Restent à l'utilisateur :

1. ~~L'adresse de contact~~ : donnée par l'utilisateur le 2026-12-03 et saisie dans `apps/web/.env.local` (`CURATION_EDITEUR_CONTACT`) ; les quatre pages n'ont plus de case à compléter en local. L'adresse n'est écrite dans aucun fichier versionné.
2. ~~Les variables dans Vercel~~ : `CURATION_EDITEUR_NOM`, `CURATION_EDITEUR_PARTICULIER` et `CURATION_EDITEUR_CONTACT` saisies le 2026-12-03 dans le tableau de bord du projet `web` (type « Config », environnement Production), à la demande de l'utilisateur. Une variable modifiée ne prend effet qu'au déploiement suivant.
3. **Droit applicable des conditions d'utilisation.** Le texte dit « droit français » ; à confirmer, l'utilisateur résidant en France et en Israël.

## Sources lues le 2026-12-03

| Point | Source | Ce qui en est tiré |
|---|---|---|
| Mentions d'un site professionnel | service-public, fiche F37351 (vérifiée le 13 octobre 2026) | éditeur : nom, adresse, e-mail, téléphone ; hébergeur : nom, adresse, téléphone ; directeur de la publication ; textes cités : loi n° 2004-575, articles 1-1 et 1-2 |
| Éditeur non professionnel | Légifrance, LCEN article 1-1 (lu par le résumé d'une recherche, page non ouverte) | peut n'afficher que le nom et l'adresse de l'hébergeur, s'il lui a communiqué son identité ; le droit de réponse passe alors par l'hébergeur |
| Cookies | CNIL, « Que dit la loi » (page datée du 29 septembre 2020) ; service-public, fiche F31228 | traceurs de personnalisation de l'interface dispensés de consentement, « pour le choix de la langue ou de la présentation d'un service » ; article 82 de la loi Informatique et Libertés |
| Information des personnes | CNIL, « Information des personnes et transparence » (mise à jour le 26 juillet 2019) | identité du responsable, finalités, base légale, destinataires, durée, droits, réclamation auprès de la CNIL, transferts hors UE |
| Droits | CNIL, « Les droits pour maîtriser vos données personnelles » | accès, rectification, effacement, opposition, limitation, portabilité |
| Hébergeur | politique de confidentialité de Vercel (en vigueur le 1er juin 2026) | Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723 ; adresse IP, localisation déduite et configuration traitées pour les visiteurs ; cadre UE–États-Unis et clauses contractuelles types déclarés |
| Droit israélien | documents de l'Autorité de protection de la vie privée cités par une recherche | amendement n° 13 en vigueur le 14 août 2025 ; droit de consultation (article 13) et de rectification (article 14), décrits avant l'amendement |

## Ajout du 2026-12-03 : services d'API de YouTube

Les pages Confidentialité (« vidéos externes ») et Conditions d'utilisation (« liens externes ») mentionnent les services d'API de YouTube, avec les adresses des Conditions d'utilisation de YouTube et des Règles de confidentialité de Google : les règles de YouTube pour les développeurs le demandent à qui utilise son API (lues le 2026-12-03, ADR 0021). La phrase est écrite au conditionnel de fait (« peut aussi lister », « quand le site liste ») : elle reste exacte tant que la clé n'est pas saisie.

**2026-12-04** : la phrase de la page Confidentialité nomme désormais la rubrique Vidéos et ses miniatures (« Notre serveur obtient cette liste et ces miniatures auprès de YouTube ») ; date de mise à jour des pages : 2026-12-04. Elle reste vraie parce que les miniatures sont servies par le site (révision de l'ADR 0021).

## Ce qui n'est pas vérifié

- **Droit israélien** : le site officiel (gov.il) a refusé l'accès (403, non contourné). Le texte de l'amendement n° 13 n'a pas été lu ; la phrase de la page Confidentialité se limite aux droits de consultation et de rectification.
- **LCEN, article 1-1** : lu par un résumé de recherche, pas sur la page de Légifrance.
- **Téléphone de l'hébergeur** : exigé pour un site professionnel, non relevé ; il n'est pas affiché.
- **CNIL** : ses pages ne disent pas explicitement qu'un site sans traceur soumis au consentement peut se passer de bandeau ; c'est une déduction.
- **Durée de conservation des journaux de Vercel** : non relevée ; la page dit « fixée par l'hébergeur ».
- Les obligations propres aux comptes, aux messages et à la modération (RGPD, règlement sur les services numériques, droit israélien) restent à vérifier avant P9 : ces pages décrivent le site sans comptes.

## Vérifications faites

- `tests/legal.test.ts` : même structure dans les trois langues, cases à compléter quand l'éditeur manque, mode anonyme, clés du navigateur citées sur la page Cookies comparées au code (`Preferences.tsx`, `layout.tsx`).
- Aperçu local le 2026-12-03 : les quatre pages répondent 200 et une adresse inconnue 404 ; français à 1 024 px, page Cookies à 375 px (tableau en fiches), Confidentialité en hébreu à 375 px (droite à gauche), pied de page sur l'accueil, dans la colonne du réseau et en bas de Réglages sur téléphone ; pas de débordement horizontal.
- En ligne le 2026-12-03 : les quatre pages répondent 200 et une adresse inconnue 404 ; aucune case « à compléter » ; nom et e-mail sur les mentions légales et sur Confidentialité ; pas d'adresse postale ; liens du pied de page sur `/`, `/fil` et `/reglages`.
- Non vérifié : hébreu et téléphone en ligne, Safari et Firefox, lecteur d'écran, audit axe.

## Protection des contenus (2026-12-22)

- `/robots.txt` (`apps/web/lib/robots.ts`) laisse passer les moteurs de recherche et refuse GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot et meta-externalagent. C'est une consigne, pas une barrière. Noms lus chez l'éditeur pour OpenAI, Google et Apple seulement.
- Opposition à la fouille (article L. 122-5-3) : possible dans les conditions d'utilisation selon le [SNE](https://www.dalloz-actualite.fr/document/communique-du-sne-31-mai-2023) et une [question à l'Assemblée](https://questions.assemblee-nationale.fr/q17/17-16057QE.htm). Texte de loi non lu sur Légifrance (403).
- Preuve de date : [e-Soleau de l'INPI](https://www.inpi.fr/realiser-demarches/propriete-intellectuelle/deposer-une-e-soleau-ou-un-entiercement), à partir de 15 €. Démarche de l'utilisateur.
- Contrôle des copies : tout texte qui reprend 8 mots de suite de sa source est retenu avant parution. Mesure du 2026-12-22 sur les 60 derniers posts en ligne : 58 sources lues, aucune reprise ; 2 sources illisibles. Ne détecte ni la paraphrase proche ni la traduction ; les posts des membres ne sont pas contrôlés.
- Relecture par un juriste : à faire.
