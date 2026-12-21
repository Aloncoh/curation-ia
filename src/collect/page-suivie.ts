// Source « page suivie » (ADR 0025, 2026-12-13) : une page officielle unique qui se modifie (changelog, notes de
// version) au lieu d'un flux ou d'un plan de site. La page est découpée en entrées, une par titre du niveau déclaré ;
// chaque entrée devient un document dont l'identité est « adresse#date-titre ». L'enregistrement habituel (store.ts)
// fait le reste : une entrée inconnue est un nouveau document, une entrée dont le texte a changé reçoit une nouvelle
// capture, l'ancienne est conservée. Code déterministe, aucun modèle. Le contenu reste une donnée, jamais une instruction.
import type { FeedConfig, ParsedFeed } from './feeds.ts';
import { SourceFormatError, type CollectedDocument } from './github-releases.ts';
import { cleanTitle, contentHash, decodeHtmlEntities, normalizeText, normalizeUrl } from './normalize.ts';

/** Longueur maximale du HTML gardé pour une entrée : au-delà, la capture est coupée et le signale. */
export const ENTREE_MAX = 40_000;

const MOIS: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

/**
 * Date d'un titre ou d'un `<time>` quand le texte n'est QUE une date (« 2026-12-11 », « 2026.11.19 », « December 11,
 * 2026 », « 11 December 2026 ») : un titre d'entrée qui contient une date n'en est pas une. Un mois seul (« November »,
 * « December 2026 ») n'est pas une date : jamais de jour inventé. Rendu à midi UTC, comme les autres dates sans heure.
 */
export function dateSeule(texte: string): string | null {
  const t = texte.trim().replace(/\s+/g, ' ');
  if (t.length > 40) return null;
  let a = 0, m = 0, j = 0;
  let r = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?:T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(t);
  if (r) [a, m, j] = [Number(r[1]), Number(r[2]), Number(r[3])];
  else if ((r = /^([A-Za-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})$/.exec(t))) [a, m, j] = [Number(r[3]), MOIS[r[1]!.toLowerCase()] ?? 0, Number(r[2])];
  else if ((r = /^(\d{1,2})(?:st|nd|rd|th)? ([A-Za-z]{3,9})\.?,? (\d{4})$/.exec(t))) [a, m, j] = [Number(r[3]), MOIS[r[2]!.toLowerCase()] ?? 0, Number(r[1])];
  else return null;
  if (a < 2000 || a > 2100 || m < 1 || m > 12 || j < 1 || j > 31) return null;
  const d = new Date(Date.UTC(a, m - 1, j, 12));
  return d.getUTCMonth() === m - 1 ? d.toISOString() : null;
}

const texteDe = (html: string): string => cleanTitle(decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ')));
const sansBruit = (html: string): string => html.replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
const jeton = (texte: string): string => texte.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80);

interface Entree { titre: string; ancre: string | null; date: string | null; debut: number; fin: number }

/**
 * Découpe la page en entrées. Une entrée va de son titre jusqu'au titre d'entrée suivant ou à la date suivante ; sa date
 * est la dernière date seule rencontrée avant elle (titre ou `<time>`). Avec `dates`, une entrée sans date est refusée
 * et comptée. Les premières entrées de la page (les plus récentes, par usage des changelogs) sont gardées.
 */
export function parsePageSuivie(body: string, config: Pick<FeedConfig, 'url' | 'maxItems' | 'titres'> & { page: NonNullable<FeedConfig['page']> }): ParsedFeed {
  const principal = /<main\b[\s\S]*<\/main>/i.exec(body)?.[0] ?? body;
  const zone = sansBruit(principal);
  const adresse = normalizeUrl(config.url);
  const niveau = config.page.entrees;
  const rejected: Record<string, number> = {};
  const refuser = (motif: string) => { rejected[motif] = (rejected[motif] ?? 0) + 1; };

  const entrees: Entree[] = [];
  let date: string | null = null;
  let ouverteDepuisDate = false;
  // `li` (2026-12-21, notes de version de la documentation Claude) : chaque élément de liste qui porte un titre déclaré
  // (`data-note-title`) est une entrée, sous la dernière date lue dans un titre ; les autres listes de la page sont ignorées.
  const motif = niveau === 'li' ? /<(h[1-6]|time|li)\b([^>]*)>([\s\S]*?)<\/\1>/gi : /<(h[1-6]|time)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  for (const m of zone.matchAll(motif)) {
    const attributs = m[2] ?? '';
    const element = m[1]!.toLowerCase();
    const titreDeclare = element === 'li' ? texteDe(/\bdata-note-title\s*=\s*["']([^"']*)["']/i.exec(attributs)?.[1] ?? '') : null;
    if (element === 'li' && !titreDeclare) continue;
    const texte = titreDeclare ?? texteDe(m[3] ?? '');
    const lue = element === 'li' ? null : dateSeule(/\bdatetime\s*=\s*["']([^"']+)["']/i.exec(attributs)?.[1] ?? '') ?? dateSeule(texte);
    // `uneParDate` : un titre du même niveau à l'intérieur d'une entrée déjà ouverte depuis la dernière date est du texte.
    const titre = !lue && element === niveau && !(config.page.uneParDate && ouverteDepuisDate);
    if (!lue && !titre) continue;
    // Une date ou un titre d'entrée ferme l'entrée en cours.
    const derniere = entrees.at(-1);
    if (derniere && derniere.fin < 0) derniere.fin = m.index;
    if (lue) { date = lue; ouverteDepuisDate = false; }
    else if (!texte) refuser('titre_vide');
    else if ((ouverteDepuisDate = true)) entrees.push({ titre: texte, ancre: /\bid\s*=\s*["']([^"']+)["']/i.exec(attributs)?.[1] ?? null, date, debut: element === 'li' ? m.index : m.index + m[0].length, fin: -1 });
  }
  const derniere = entrees.at(-1);
  if (derniere && derniere.fin < 0) derniere.fin = zone.length;
  if (entrees.length === 0) throw new SourceFormatError(`Page suivie sans aucune entrée <${niveau}> : sa structure a peut-être changé`);

  const documents: CollectedDocument[] = [];
  const vus = new Set<string>();
  // `titres` : motif que le titre doit satisfaire (comme pour un flux), par exemple pour écarter des entrées déjà
  // collectées par une autre source.
  const motifTitre = config.titres ? new RegExp(config.titres, 'i') : null;
  for (const e of entrees) {
    if (documents.length >= config.maxItems) break;
    if (motifTitre && !motifTitre.test(e.titre)) { refuser('titre_hors_motif'); continue; }
    if (config.page.dates && !e.date) { refuser('sans_date'); continue; }
    let html = normalizeText(zone.slice(e.debut, e.fin).replace(/[ \t]+/g, ' '));
    if (texteDe(html).length < 20) { refuser('entree_vide'); continue; }
    const coupee = html.length > ENTREE_MAX;
    if (coupee) html = html.slice(0, ENTREE_MAX);
    const externalId = `${adresse}#${e.date ? e.date.slice(0, 10) : 'sans-date'}-${jeton(e.titre)}`;
    if (vus.has(externalId)) { refuser('doublon'); continue; }
    vus.add(externalId);
    documents.push({
      externalId,
      url: e.ancre ? `${adresse}#${encodeURIComponent(e.ancre)}` : adresse,
      normalizedUrl: externalId,
      title: e.titre,
      version: null,
      announcedAt: e.date,
      content: html,
      contentFormat: 'html',
      contentHash: contentHash({ title: e.titre, version: null, content: html }),
      metadata: { pageSuivie: true, dateDeclaree: e.date !== null, ...(coupee ? { coupee: true } : {}) },
    });
  }
  if (documents.length === 0) throw new SourceFormatError('Page suivie sans entrée exploitable (aucune entrée datée ou non vide)');
  return { documents, rejected };
}

/**
 * Page sans date par entrée (xAI, Perplexity) : la seule date honnête est celle où l'entrée a été vue pour la première
 * fois. `connus` : identité → date déjà enregistrée, pour cette source. Première collecte (`amorce`) : la page entière est
 * l'état de départ, aucune entrée n'est datée, donc aucune ne sera rédigée (date requise). Ensuite, une entrée inconnue
 * prend la date de la collecte, marquée `dateObservee` ; une entrée connue garde la sienne.
 */
export function daterParObservation(documents: CollectedDocument[], connus: ReadonlyMap<string, string | null>, amorce: boolean, collecteLe: string): CollectedDocument[] {
  return documents.map((doc) => {
    if (doc.announcedAt !== null) return doc;
    if (connus.has(doc.externalId)) return { ...doc, announcedAt: connus.get(doc.externalId) ?? null };
    if (amorce) return { ...doc, metadata: { ...doc.metadata, amorce: true } };
    return { ...doc, announcedAt: collecteLe, metadata: { ...doc.metadata, dateObservee: true } };
  });
}
