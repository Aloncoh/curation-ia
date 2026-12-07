// Date de publication écrite dans une page (2026-12-07). Un plan de site ne donne que la date de dernière modification :
// une ancienne page retouchée (« Claude Opus 4.5 », publiée le 2025-11-24, vue le 2026-12-03) passait pour une annonce
// du jour. La page, elle, dit quand elle a été publiée : balise `article:published_time`, ou `datePublished` de ses
// données structurées. On ne lit que ces deux champs déclarés par l'éditeur ; aucune date n'est déduite du texte.
// Le HTML est une donnée non fiable : une date illisible, future ou d'avant 2000 est ignorée.

const BALISE = /<meta\b[^>]*\b(?:property|name)\s*=\s*["']article:published_time["'][^>]*>/i;
const CONTENU = /\bcontent\s*=\s*["']([^"']{4,40})["']/i;
const STRUCTUREE = /"datePublished"\s*:\s*"([^"\\]{4,40})"/;

/** Date de publication déclarée par la page (ISO 8601, UTC), ou null. `maintenant` borne les dates futures. */
export function datePublieeDe(html: string, maintenant: string): string | null {
  const balise = BALISE.exec(html)?.[0];
  const brut = (balise ? CONTENU.exec(balise)?.[1] : undefined) ?? STRUCTUREE.exec(html)?.[1];
  if (!brut) return null;
  const t = Date.parse(brut.trim());
  if (Number.isNaN(t) || t > Date.parse(maintenant) + 86_400_000 || t < Date.UTC(2000, 0, 1)) return null;
  return new Date(t).toISOString();
}
