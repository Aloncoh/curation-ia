# ADR-0021 : Vidéos des chaînes suivies par la YouTube Data API, lues par le site

**Statut :** acceptée pour le code ; en service seulement quand l'utilisateur aura créé et saisi sa clé.
**Date :** 2026-12-03
**Décideurs :** l'utilisateur (ajout des chaînes, clé et compte Google), Claude (voie technique)

## Contexte

L'utilisateur demande d'ajouter des chaînes YouTube et de voir leurs vidéos dans le bloc « Vidéos » d'Explorer (« ajoute les et montre moi à quoi ça ressemble », 2026-12-03). Vingt-trois chaînes ont été retenues ; le nom et l'adresse de chacune ont été confirmés le même jour par le service oEmbed de YouTube.

Le flux RSS d'une chaîne (`/feeds/videos.xml`) est interdit aux robots par le `robots.txt` de youtube.com, relu le 2026-12-03 (« Disallow: /feeds/videos.xml », groupe `*`). C'est pour ce motif que la source `feed:youtube-ai-search` est différée depuis le 2026-11-16. Un refus déclaré n'est pas contourné.

## Ce que la documentation officielle dit (lue le 2026-12-03)

- `channels.list` accepte `forHandle` (arobase facultative) ; `part=contentDetails` donne la liste des vidéos mises en ligne.
- `playlistItems.list` : `playlistId`, `maxResults` de 0 à 50, `snippet.title`, `snippet.resourceId.videoId`.
- Quota par défaut : 10 000 unités par jour ; une lecture de liste coûte en général une unité. Le coût exact par méthode n'est pas écrit sur les pages lues.
- La clé peut être passée par l'en-tête `x-goog-api-key` (documentation Google Cloud), ce qui la tient hors des adresses.
- Règles pour les développeurs : afficher un lien vers les Conditions d'utilisation de YouTube ; dire dans la politique de confidentialité que le service utilise les services d'API de YouTube, avec un lien vers les Règles de confidentialité de Google ; ne pas garder les données de l'API plus de trente jours ; montrer clairement que YouTube est la source.
- Non vérifié sur ces pages : les champs de date de `playlistItems` (le code lit `contentDetails.videoPublishedAt`, puis `snippet.publishedAt`).

## Décision

1. Les chaînes sont lues par la YouTube Data API v3, avec une clé `YOUTUBE_API_KEY` créée et saisie par l'utilisateur. Sans clé, rien n'est demandé à YouTube et le bloc n'affiche que les vidéos des posts.
2. Elles forment une liste à part (`src/videos/chaines.ts`), pas des sources de rédaction : aucun post n'en est tiré, aucun appel à un modèle n'en dépend, le budget de la chaîne ne change pas.
3. La lecture se fait côté serveur du site, mise en cache (vidéos : une heure ; listes des chaînes : sept jours), sans table ni migration. Environ 550 unités par jour pour 23 chaînes.
4. Les tuiles n'affichent aucune miniature : le navigateur du visiteur n'envoie rien à YouTube tant qu'il n'ouvre pas une vidéo, comme le disent les pages légales. Chaque tuile nomme la chaîne et YouTube, et ouvre la vidéo sur YouTube.

## Options envisagées

### A. Flux RSS des chaînes
Simple et sans clé, mais interdit par le `robots.txt`. Écartée.

### B. Data API depuis le worker, stockée en base
Conforme au reste de la collecte, et les vidéos pourraient nourrir des posts. Mais il faut un nouveau type de source, une migration de la base en ligne (accord de l'utilisateur), et chaque vidéo entrerait dans la sélection payante. À reprendre si les vidéos doivent devenir des posts.

### C. Data API depuis le site, en cache (retenue)
Pas de migration, pas de coût de modèle, visible dès que la clé existe. En contrepartie, le site appelle un service externe (une exception à « le site ne lit que la base par l'API v1 », ADR 0010) et les vidéos ne sont ni cherchables ni archivées.

## Compromis

Le choix C montre vite le résultat et ne coûte rien, mais il ne fait pas des vidéos des contenus du réseau : pas de recherche, pas de rattachement aux entreprises, pas d'historique. Si la clé est refusée ou le quota atteint, le bloc se passe des chaînes sans erreur visible ; l'échec est tracé côté serveur, sans la clé.

## Conséquences

- Les pages Confidentialité et Conditions d'utilisation mentionnent les services d'API de YouTube (trois langues).
- Une variable de plus à saisir dans Vercel par l'utilisateur.
- À revoir : passer à l'option B si les vidéos doivent devenir des posts ; vérifier les champs de date sur une réponse réelle dès que la clé existe.

## Actions

1. [x] Utilisateur : clé YouTube Data API v3 créée dans Google Cloud et saisie dans Vercel (`YOUTUBE_API_KEY`, production) le 2026-12-03 ; pas dans `apps/web/.env.local`, l'aperçu local reste sans vidéos de chaînes.
2. [ ] Essai réel avec la clé : fait en partie le 2026-12-04 — 12 vidéos affichées en ligne, dates lues (de 1 h à 14 h), aucune erreur dans les journaux. Restent : vérifier que les 23 chaînes sont résolues (les 12 vidéos viennent de 6 chaînes) et relever le quota consommé dans Google Cloud.
3. [x] Code, tests sur fixtures, mentions légales.
