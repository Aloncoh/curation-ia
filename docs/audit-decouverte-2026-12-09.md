# Audit du moteur de découverte — 2026-12-09

Audit en lecture seule, demandé le 2026-12-09 (« Commence par auditer le moteur existant… »). Mesures prises sur la base en ligne le 2026-12-09 vers 23 h UTC.

## 1. Mesure « avant » sur 7 jours (3 au 9 décembre 2026)

**Liste de référence.** Un agent de recherche a établi une liste de 67 annonces réelles, chacune avec une page datée dans la fenêtre. Elle est rangée dans le scratchpad de la session, sans être versionnée. Sur ces 67 annonces, 42 ont un nom assez distinctif pour être retrouvé par mot-clé dans la base ; ce sont celles qui ont été mesurées.

**Méthode.** La correspondance se fait par mot-clé. Il peut y avoir quelques faux positifs (« Cognition », « cryptography »).

| État dans le moteur | Importance haute (8) | Moyenne (20) | Basse (14) | Total (42) |
|---|---|---|---|---|
| Publiée | 2 | 3 | 0 | 5 (12 %) |
| Examinée par la rédaction, non publiée | 1 | 1 | 1 | 3 |
| Collectée mais jamais examinée | 4 | 5 | 2 | 11 (26 %) |
| **Absente de la collecte** | 1 | 11 | 11 | **23 (55 %)** |

**Annonces absentes de la collecte, par groupe :**

- **Anthropic, 7 annonces :** changelog Claude et notes de version de la plateforme (Claude Tag, QuickBooks, Async tools, Security Center…). Aucune source ne couvre ces deux pages.
- **OpenAI, 2 annonces :** réponse aux vulnérabilités avec Codex, et consommation d'eau et d'électricité. Le cycle ne tournait plus quand elles sont sorties.
- **Laboratoires, 4 annonces :** Meta Muse Ember 1.1, FLUX 3.1 (bfl.ai sans source), Ling-3.2 et ElevenAI.
- **Show HN, 7 projets :** filtrés par le seuil de points ou par les mots-clés « IA ».
- **Dépôts et skills :** MFlashKV, le skill migrate-post-quantum de Factory.
- **Levée de fonds :** Exa.

## 2. Causes, de la plus lourde à la plus légère

**1. Cadence : la chaîne ne tourne presque plus.**

- Le déclencheur Cloudflare devait lancer la chaîne toutes les 10 min. Il n'a lancé qu'une seule exécution sur les 40 dernières.
- Il ne reste que le cron de GitHub, qui tourne 2 à 3 fois par jour.
- Sur la même période, 27 cycles planifiés sur 39 ont échoué à l'étape « Cycle ».
- Dernier cycle : 2026-12-09 à 13:44 UTC. Dernière publication : 2026-12-09 à 02:03 UTC.

**2. Débit et ordre d'examen.**

- 1 780 actualités ont été collectées en 7 jours. Seules 203 (11 %) ont été examinées.
- Chaque cycle examine 30 actualités au plus. À 2 cycles par jour, la rédaction n'en lit donc pas plus de 60 par jour.
- La file ne trie que par date, par une liste de motifs « modèle / produit phare » et par le nombre de sources. Elle ne regroupe pas un même événement vu par plusieurs sources : Gemini 4 Hydrogen a ainsi pris 3 places sur 30.

**3. Sources officielles absentes.** Toutes les sources ci-dessous ont été vérifiées le 2026-12-09 :

- changelog Claude (`claude.com/changelog/rss.xml`) ;
- notes de version de la plateforme Claude (`platform.claude.com/docs/en/release-notes/feed.xml`) ;
- Chrome Releases ;
- Qwen (`qwen.ai/research/rss`) ;
- Lovable ;
- Windsurf / Devin ;
- Perplexity, MiniMax, Replit, Kling et Z.ai, par leurs sitemaps ;
- l'API des modèles d'OpenRouter (date de création et prix de chaque modèle) ;
- le registre MCP avec `updated_since` ;
- Dev.to ;
- les Spaces Hugging Face en tendance.

**4. Découverte GitHub.**

- La recherche est triée par étoiles, avec un seuil de 100. Elle ramène donc toujours les mêmes profils.
- Il n'y a ni vitesse de progression des étoiles, ni registre de créateurs, ni filtre anti-spam : des dépôts « virtual-card-usdt… » et des clones « ai--manus » sont passés.
- Il n'y a pas de recherche de fichiers (SKILL.md, manifestes de plugins, `.mcp.json`) : la recherche de code exige un jeton.
- Les dépôts de skills (anthropics/skills, openai/skills, huggingface/skills) et awesome-mcp-servers ne sont pas suivis.

**5. Réseaux sociaux.** Plusieurs sont refusés ou différés, et nous ne contournons pas ces refus :

- Reddit et YouTube RSS : interdits par leur robots.txt.
- X : API payante.
- Bluesky : la recherche renvoie 403 sans authentification.
- The Decoder : interdit par son robots.txt.
- VentureBeat : 429.
- Glama : clé exigée.
- LMArena : 403.
- arXiv export : robots.txt.
- L'API de skills.sh : interdite par son robots.txt et non documentée.

Le signal de communauté repose donc sur Hacker News, Product Hunt, Dev.to et Hugging Face.

## 3. Ce qui demande l'utilisateur

- **Déclencheur Cloudflare :** son compte. Vérifier le cron et le jeton GitHub qu'il utilise.
- **Smithery :** créer un compte et une clé.
- **X :** accès payant à l'API.
- **Reddit :** demander une approbation de l'API.

## Suite du 2026-12-11 : ce qui a été construit et mesuré

Le plan A à E est écrit et testé en local (ADR 0024), envoyé sur `main` le 2026-12-13 ; l'effet en ligne reste à mesurer.

| Mesure | Avant | Après (local ou rejeu) |
|---|---|---|
| Annonces de référence absentes de la collecte | 23 sur 42 | 17 (6 désormais collectées par les nouvelles sources) |
| Annonces de référence dans les 210 premières places de la file | 9 | 10 |
| Annonces de référence dans les 420 premières places | 11 | 13 |
| Dépôts de skills trouvés par passage, sans seuil d'étoiles | 0 | 4 à 8 (deux passages réels) |
| Annonces importantes en retard signalées | non mesuré | 10, dont 9 depuis plus de 48 h |

La mesure en ligne reste à faire après quelques cycles. La cadence (2 à 3 cycles par jour) reste la première limite.