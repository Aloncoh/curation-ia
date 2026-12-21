// Sources ajoutées par l'amélioration du moteur de découverte (2026-12-11, demande de l'utilisateur « Oui, lance A à E »,
// audit : docs/audit-decouverte-2026-12-09.md). Chaque adresse a été relevée depuis le poste le 2026-12-09 : réponse 200,
// robots.txt lu d'abord, fraîcheur notée. Fichier à part pour ne pas mêler ce lot à sources-elargies.ts.
import type { FeedSource, SourceDefinition } from './sources.ts';

type Compte = NonNullable<SourceDefinition['compte']>;
const flux = (id: string, name: string, url: string, host: string, compte: Compte, minutes = 60): FeedSource => ({
  id: `feed:${id}`, kind: 'feed', name, config: { url, maxItems: 20, linkHosts: [host] }, allowedHosts: [host], fetchIntervalMinutes: minutes, compte,
});
const plan = (id: string, name: string, url: string, host: string, prefixes: string[], compte: Compte): SourceDefinition => ({
  id: `feed:${id}`, kind: 'feed', name, config: { url, maxItems: 15, linkHosts: [host], plan: { prefixes } }, allowedHosts: [host], fetchIntervalMinutes: 60, maxResponseBytes: 4 * 1024 * 1024, compte,
});
/**
 * Page officielle unique suivie (ADR 0025, page-suivie.ts) : changelog ou notes de version sans flux, découpé en entrées.
 * `dates` : la page date chaque entrée ; sinon une entrée est datée du jour où elle est vue pour la première fois.
 */
const page = (id: string, name: string, url: string, host: string, compte: Compte, page: NonNullable<FeedSource['config']['page']>, extra: { titres?: string; octets?: number } = {}): FeedSource => ({
  id: `feed:${id}`, kind: 'feed', name, config: { url, maxItems: 12, linkHosts: [host], page, ...(extra.titres ? { titres: extra.titres } : {}) }, allowedHosts: [host], fetchIntervalMinutes: 120, maxResponseBytes: extra.octets ?? 2 * 1024 * 1024, compte,
});

export const SOURCES_DECOUVERTE: SourceDefinition[] = [
  // Claude : changelog des applications (43 entrées, dernière du 2026-12-08) et notes de version de la plateforme (203
  // entrées, dernière du 2026-12-09). Sept annonces Anthropic de la semaine du 3 décembre manquaient faute de ces deux
  // flux, et le lancement de Claude Duet (novembre) aussi.
  flux('claude-changelog', 'Claude — changelog officiel (applications, Claude Code, intégrations)', 'https://claude.com/changelog/rss.xml', 'claude.com', 'nodi', 30),
  flux('claude-platform-notes', 'Claude Platform — notes de version officielles (API, Managed Agents)', 'https://platform.claude.com/docs/en/release-notes/feed.xml', 'platform.claude.com', 'pyxo', 30),
  // Chrome Releases : le flux Blogger redirige (302) vers FeedBurner, dont toutes les entrées pointent en http:// ; la
  // collecte n'accepte que des liens https et ne suit aucune redirection. Gardé au registre, non collecté (essai réel du
  // 2026-12-11 : « aucun lien autorisé »).
  { ...flux('chrome-releases', 'Chrome Releases — gardé au registre, non collecté', 'https://feeds.feedburner.com/GoogleChromeReleases', 'chromereleases.googleblog.com', 'pyxo', 360), allowedHosts: ['feeds.feedburner.com'], differee: { etat: 'absence_de_flux', motif: 'Le flux (FeedBurner) ne donne que des liens http:// ; la collecte n’accepte que https et ne suit aucune redirection (essai du 2026-12-11)', depuis: '2026-12-11', alternative: 'feed:chrome-developers' } },
  flux('chrome-developers', 'Chrome for Developers — blog officiel', 'https://developer.chrome.com/static/blog/feed.xml', 'developer.chrome.com', 'pyxo', 360),
  // Qwen : le blog qwenlm.github.io s'est arrêté en septembre 2025 ; le flux de qwen.ai prend le relais (30 entrées).
  flux('qwen-research', 'Qwen — recherche et annonces (flux officiel)', 'https://qwen.ai/research/rss', 'qwen.ai', 'nodi'),
  flux('lovable-changelog', 'Lovable — changelog officiel', 'https://docs.lovable.dev/changelog/rss.xml', 'docs.lovable.dev', 'pyxo', 180),
  // Windsurf redirige (308) vers la documentation de Devin, qui publie le changelog de l'application de bureau.
  flux('devin-desktop-changelog', 'Devin Desktop (ex-Windsurf) — changelog officiel', 'https://docs.devin.ai/desktop/changelog/rss.xml', 'docs.devin.ai', 'pyxo', 180),
  // Éditeurs sans flux, suivis par leur plan de site (pages les plus récemment modifiées d'abord).
  // Perplexity : HTTP 403 pour notre client déclaré sur le plan de site (essai réel du 2026-12-11), alors que robots.txt
  // ne l'interdit pas. Non contourné : gardé au registre, non collecté.
  { ...plan('perplexity-plan', 'Perplexity — gardé au registre, non collecté', 'https://www.perplexity.ai/marketing/sitemap/sanity.xml', 'www.perplexity.ai', ['/hub/blog/', '/changelog/'], 'nodi'), differee: { etat: 'refus_acces', motif: 'HTTP 403 pour notre client déclaré sur le plan de site (essai du 2026-12-11)', depuis: '2026-12-11', alternative: 'presse déjà collectée (feed:techcrunch-ai, feed:verge-ai) et Hacker News' } },
  // Pages officielles suivies (lot 1 de la refonte, « Oui, lot 1 », 2026-12-13, ADR 0025). Relevées le 2026-12-13 avec le
  // client déclaré : réponse 200 et robots.txt « Allow: / » (learn.chatgpt.com, gemini.google, docs.grok.com) ou sans
  // interdiction sur ces chemins (docs.perplexity.ai). Aucune de ces pages n'a de flux.
  // ChatGPT et Codex : une date par entrée ; les versions de Codex CLI sont déjà collectées par ses releases GitHub.
  page('chatgpt-changelog', 'ChatGPT et Codex — changelog officiel (page suivie)', 'https://learn.chatgpt.com/docs/changelog', 'learn.chatgpt.com', 'nodi', { entrees: 'h3', dates: true, uneParDate: true }, { titres: '^(?!Codex CLI )', octets: 8 * 1024 * 1024 }),
  // Gemini : l'adresse sans langue redirige selon le pays (version en hébreu depuis le poste) ; la version anglaise est lue directement.
  page('gemini-notes', 'Gemini — notes de version officielles de l’application (page suivie)', 'https://gemini.google/us/release-notes/?hl=en', 'gemini.google', 'nodi', { entrees: 'h3', dates: true }),
  // xAI et Perplexity : entrées sans date (titres de mois seulement) ; datées du jour où elles sont vues, jamais à la première collecte.
  page('xai-notes', 'xAI — notes de version officielles de l’API (page suivie)', 'https://docs.grok.com/developers/release-notes', 'docs.grok.com', 'pyxo', { entrees: 'h3', dates: false }),
  page('perplexity-changelog', 'Perplexity — changelog officiel de l’API (page suivie)', 'https://docs.perplexity.ai/docs/resources/changelog', 'docs.perplexity.ai', 'pyxo', { entrees: 'h3', dates: false }),
  // Claude, hors anthropic.com (demande de l'utilisateur du 2026-12-21, lancement de Claude 3D Builds et d'Opus 5.6) :
  // relevés le 2026-12-21, robots.txt « Allow: / » (claude.com) et seul /api/ interdit (platform.claude.com).
  // Articles de claude.com (produits, guides, témoignages) : flux RSS officiel, 49 entrées datées.
  flux('claude-articles', 'Claude — articles officiels de claude.com (flux RSS)', 'https://claude.com/resources/articles/rss.xml', 'claude.com', 'nodi', 180),
  // Le flux ci-dessus tarde (2026-12-22 : dernier article du 18 décembre) : la page de lancement de Claude 3D Builds,
  // demandée par l'utilisateur, est lue directement par le plan du site, sans <lastmod> ; sa date vient de la page.
  plan('claude-3d-builds', 'Claude — lancement de Claude 3D Builds (page officielle)', 'https://claude.com/sitemap.xml', 'claude.com', ['/resources/articles/claude-3d-builds'], 'nodi'),
  // Notes de version de la plateforme Claude (modèles, API, outils) : une date par titre h3, une entrée par élément de
  // liste titré (`data-note-title`). La page pèse environ 1,4 Mo.
  page('claude-notes-plateforme', 'Claude Platform — notes de version officielles (page suivie)', 'https://platform.claude.com/docs/en/release-notes/overview', 'platform.claude.com', 'nodi', { entrees: 'li', dates: true }, { octets: 4 * 1024 * 1024 }),
  // Lot du 2026-12-13 (second cahier des charges « Améliore le moteur de découverte et de publication ») : entreprises
  // nommées par l'utilisateur et couvertes seulement par leur catalogue Hugging Face. Relevées le 2026-12-13 avec le
  // client déclaré : réponse 200, robots.txt « Allow: / », dernières entrées des 7 au 12 décembre.
  { ...flux('cohere-changelog', 'Cohere — changelog officiel de la plateforme', 'https://docs.cohere.com/changelog.rss', 'docs.cohere.com', 'pyxo', 180), maxResponseBytes: 1024 * 1024 },
  flux('ibm-research', 'IBM Research — flux officiel', 'https://research.ibm.com/rss', 'research.ibm.com', 'nodi', 180),
  // DEV Community : créations partagées par des développeurs (étiquettes « ai » et « mcp »). Contenu externe attribué,
  // jamais un avis de membre ; sert à découvrir, la source primaire (dépôt, page officielle) reste à confirmer.
  { ...flux('devto-ia', 'DEV Community, étiquette « ai » — contenu externe attribué', 'https://dev.to/feed/tag/ai', 'dev.to', 'repo', 180), attribution: 'DEV Community (publication d’un membre de dev.to)' },
  { ...flux('devto-mcp', 'DEV Community, étiquette « mcp » — contenu externe attribué', 'https://dev.to/feed/tag/mcp', 'dev.to', 'repo', 180), attribution: 'DEV Community (publication d’un membre de dev.to)' },
  plan('minimax-plan', 'MiniMax — plan du site officiel (blog, news, modèles)', 'https://www.minimax.io/sitemap.xml', 'www.minimax.io', ['/blog/', '/news/', '/models/'], 'nodi'),
  plan('deepseek-plan', 'DeepSeek — plan du site officiel (news)', 'https://www.deepseek.com/sitemap.xml', 'www.deepseek.com', ['/en/news/'], 'nodi'),
  plan('kling-plan', 'Kling AI — notes de version (plan du site officiel)', 'https://kling.ai/sitemap-release.xml', 'kling.ai', ['/release-note'], 'mova'),
  plan('replit-plan', 'Replit — changelog hebdomadaire (plan de la documentation)', 'https://docs.replit.com/sitemap.xml', 'docs.replit.com', ['/updates/'], 'pyxo'),
  plan('zai-plan', 'Z.ai (GLM) — notes de version (plan de la documentation)', 'https://docs.z.ai/sitemap.xml', 'docs.z.ai', ['/release-notes'], 'nodi'),
  // OpenRouter (2026-12-11) : modèles référencés depuis moins de 10 jours, avec contexte et prix publiés par OpenRouter.
  // API publique sans clé relevée le 2026-12-09 et le 2026-12-11 (200, 473 modèles, 939 Ko) ; robots.txt « Allow: / ».
  // Tiers, pas l'éditeur : chaque chiffre est attribué à OpenRouter. Sert aussi au contrôle des annonces manquées.
  {
    id: 'openrouter:modeles-recents',
    kind: 'openrouter_models',
    name: 'OpenRouter — modèles récemment référencés (API publique), prix et contexte attribués à OpenRouter',
    config: { url: 'https://openrouter.ai/api/v1/models', maxItems: 12, joursMax: 10, reperes: 5 },
    allowedHosts: ['openrouter.ai'],
    fetchIntervalMinutes: 180,
    maxResponseBytes: 4 * 1024 * 1024,
    compte: 'nodi',
    attribution: 'OpenRouter',
  },
];
