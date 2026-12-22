// /robots.txt (demande de l'utilisateur du 2026-12-22 : protéger le site contre la copie). Les moteurs de recherche passent ;
// les robots qui collectent pour entraîner des IA sont refusés, ce qui exprime aussi l'opposition à la fouille annoncée
// dans /legal/protection. Un robot peut ignorer ce fichier : c'est une consigne, pas une barrière.
// Jetons lus le 2026-12-22 chez OpenAI (GPTBot), Google (Google-Extended) et Apple (Applebot-Extended) ; ClaudeBot, CCBot
// et meta-externalagent n'ont pas été relus chez leur éditeur ce jour-là.

export const ENTRAINEMENT_IA = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent'];

export const REGLES_ROBOTS = [{ userAgent: '*', allow: '/', disallow: '/api/' }, { userAgent: ENTRAINEMENT_IA, disallow: '/' }];
