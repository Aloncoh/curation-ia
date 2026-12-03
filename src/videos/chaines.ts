// Chaînes vidéo suivies pour le bloc « Vidéos » d'Explorer (demande de l'utilisateur du 2026-12-03, ADR 0021).
// Ce ne sont pas des sources de rédaction : aucun post n'en est tiré, aucun appel à un modèle n'en dépend.
// Nom et adresse de chaque chaîne relevés le 2026-12-03 par le service oEmbed de YouTube (`author_name`, `author_url`),
// à partir d'une de ses vidéos. L'identifiant est celui de l'adresse officielle : https://www.youtube.com/@…
export interface Chaine {
  /** Identifiant public de la chaîne, avec son arobase. */
  identifiant: string;
  nom: string;
}

export const CHAINES_VIDEO: readonly Chaine[] = [
  { identifiant: '@OpenAI', nom: 'OpenAI' },
  { identifiant: '@anthropic-ai', nom: 'Anthropic' },
  { identifiant: '@googledeepmind', nom: 'Google DeepMind' },
  { identifiant: '@GoogleDevelopers', nom: 'Google for Developers' },
  { identifiant: '@HuggingFace', nom: 'Hugging Face' },
  { identifiant: '@ycombinator', nom: 'Y Combinator' },
  { identifiant: '@TwoMinutePapers', nom: 'Two Minute Papers' },
  { identifiant: '@3blue1brown', nom: '3Blue1Brown' },
  { identifiant: '@Fireship', nom: 'Fireship' },
  { identifiant: '@lexfridman', nom: 'Lex Fridman' },
  { identifiant: '@aiexplained-official', nom: 'AI Explained' },
  { identifiant: '@matthew_berman', nom: 'Matthew Berman' },
  { identifiant: '@TheAiGrid', nom: 'TheAIGRID' },
  { identifiant: '@WesRoth', nom: 'Wes Roth' },
  { identifiant: '@mreflow', nom: 'Matt Wolfe' },
  { identifiant: '@samwitteveenai', nom: 'Sam Witteveen' },
  { identifiant: '@ColeMedin', nom: 'Cole Medin' },
  { identifiant: '@nateherk', nom: 'Nate Herk' },
  { identifiant: '@AllAboutAI', nom: 'All About AI' },
  { identifiant: '@DavidOndrej', nom: 'David Ondrej' },
  { identifiant: '@engineerprompt', nom: 'Prompt Engineering' },
  { identifiant: '@indydevdan', nom: 'IndyDevDan' },
  { identifiant: '@GregIsenberg', nom: 'Greg Isenberg' },
];
