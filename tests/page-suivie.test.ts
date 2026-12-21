// Page suivie (page-suivie.ts, ADR 0025) : une page officielle unique découpée en entrées ; une entrée nouvelle est un
// nouveau document, une entrée modifiée change d'empreinte, et aucune date n'est inventée.
import { describe, expect, it } from 'vitest';
import { daterParObservation, dateSeule, parsePageSuivie } from '../src/collect/page-suivie.ts';
import { parseFeedItems } from '../src/collect/feeds.ts';

const URL_PAGE = 'https://docs.exemple.test/changelog';
const page = (corps: string) => `<html><body><nav><h3>Menu</h3></nav><main><h1>Changelog</h1>${corps}</main><script>var x = "<h3>piège</h3>";</script></body></html>`;
const AVEC_TIME = page(`
  <h2 id="month-2026-12">December 2026</h2>
  <time datetime="2026-12-12">2026-12-12</time><h3 id="duo">Duo mode</h3><p>Two agents can now work on the same task at once.</p><h2>New Features</h2><p>Shared plan and review.</p>
  <time>2026-12-10</time><h3>Faster exports</h3><p>Exports are now about twice as fast on large files.</p>`);
const DATES_EN_H2 = page(`
  <h2>2026.11.19</h2><h3>Computer use on Mac</h3><p>Get tasks done across your Mac apps and the web.</p>
  <h2>2026.11.17</h2><h3>Tasks are free</h3><p>Tasks are now available for free accounts.</p><h3>Pay at checkout</h3><p>Checkout with a saved payment method in Tasks.</p>`);
const SANS_DATE = (extra = '') => page(`<h2>November</h2>${extra}<h3>Voice 3.0 is available</h3><p>The new voice model is available in the API today.</p><h3>Old model retired</h3><p>The previous model is no longer served by the API.</p>`);
const dates = { url: URL_PAGE, maxItems: 10, page: { entrees: 'h3' as const, dates: true } };
const sansDates = { url: URL_PAGE, maxItems: 10, page: { entrees: 'h3' as const, dates: false } };

describe('page suivie', () => {
  it('ne lit une date que si le texte entier en est une, sans inventer de jour', () => {
    expect(dateSeule('2026-12-11')).toBe('2026-12-11T12:00:00.000Z');
    expect(dateSeule('2026.11.19')).toBe('2026-11-19T12:00:00.000Z');
    expect(dateSeule('December 11, 2026')).toBe('2026-12-11T12:00:00.000Z');
    expect(dateSeule('11 Dec 2026')).toBe('2026-12-11T12:00:00.000Z');
    expect(dateSeule('2026-12-11T09:30:00Z')).toBe('2026-12-11T12:00:00.000Z');
    expect(dateSeule('December 2026')).toBeNull();
    expect(dateSeule('November')).toBeNull();
    expect(dateSeule('2026-02-31')).toBeNull();
    expect(dateSeule('Released on December 11, 2026 for everyone')).toBeNull();
  });

  it('découpe une page datée par <time> : une entrée par titre, avec ses sous-titres, hors menu et hors script', () => {
    const { documents, rejected } = parsePageSuivie(AVEC_TIME, dates);
    expect(rejected).toEqual({});
    expect(documents.map((d) => [d.title, d.announcedAt, d.url])).toEqual([
      ['Duo mode', '2026-12-12T12:00:00.000Z', `${URL_PAGE}#duo`],
      ['Faster exports', '2026-12-10T12:00:00.000Z', URL_PAGE],
    ]);
    expect(documents[0]!.externalId).toBe(`${URL_PAGE}#2026-12-12-duo-mode`);
    expect(documents[0]!.content).toContain('Two agents can now work');
    expect(documents[0]!.content).toContain('Shared plan and review');
    expect(documents[0]!.content).not.toContain('Exports are now');
    expect(documents.some((d) => d.title === 'Menu' || d.title === 'piège')).toBe(false);
  });

  it('découpe une page dont les dates sont des titres : chaque entrée prend la date qui la précède', () => {
    const { documents } = parsePageSuivie(DATES_EN_H2, dates);
    expect(documents.map((d) => [d.title, d.announcedAt?.slice(0, 10)])).toEqual([['Computer use on Mac', '2026-11-19'], ['Tasks are free', '2026-11-17'], ['Pay at checkout', '2026-11-17']]);
    expect(documents[1]!.content).not.toContain('Checkout with');
  });

  it('entrees li : un élément de liste titré par data-note-title est une entrée, sous la date du titre qui le précède', () => {
    const page = `<main><nav><ul><li>Menu</li><li>Models</li></ul></nav>
      <h3 id="december-21-2026">December 21, 2026</h3>
      <ul><li id="claude-opus-5-6" data-note-title="Claude Opus 5.6">We’ve launched <strong>Claude Opus 5.6</strong> for long-running agentic coding.</li>
      <li id="structured" data-note-title="Structured outputs">Structured outputs can now stop with a new stop reason for schemas.</li></ul>
      <h3>December 18, 2026</h3>
      <ul><li id="academy" data-note-title="Claude Academy enrollments">Claude Academy enrollments are now listed in the Admin API.</li></ul></main>`;
    const { documents } = parsePageSuivie(page, { url: URL_PAGE, maxItems: 10, page: { entrees: 'li', dates: true } });
    expect(documents.map((d) => [d.title, d.announcedAt?.slice(0, 10)])).toEqual([['Claude Opus 5.6', '2026-12-21'], ['Structured outputs', '2026-12-21'], ['Claude Academy enrollments', '2026-12-18']]);
    expect(documents[0]!.url).toBe(`${URL_PAGE}#claude-opus-5-6`);
    expect(documents[0]!.content).toContain('long-running agentic coding');
    expect(documents[0]!.content).not.toContain('Structured outputs can now');
  });

  it('garde la même identité et change d’empreinte quand le texte d’une entrée est modifié', () => {
    const avant = parsePageSuivie(AVEC_TIME, dates).documents[1]!;
    const apres = parsePageSuivie(AVEC_TIME.replace('about twice as fast', 'about three times as fast'), dates).documents[1]!;
    expect(apres.externalId).toBe(avant.externalId);
    expect(apres.contentHash).not.toBe(avant.contentHash);
    expect(parsePageSuivie(AVEC_TIME, dates).documents[1]!.contentHash).toBe(avant.contentHash);
  });

  it('refuse une entrée sans date sur une page datée, et échoue quand la structure a disparu', () => {
    const { documents, rejected } = parsePageSuivie(page('<h3>Orphan entry</h3><p>No date precedes this entry on the page.</p><h2>2026.11.19</h2><h3>Dated entry</h3><p>This entry follows a date heading.</p>'), dates);
    expect(documents.map((d) => d.title)).toEqual(['Dated entry']);
    expect(rejected).toEqual({ sans_date: 1 });
    expect(() => parsePageSuivie(page('<p>Redesigned page without headings.</p>'), dates)).toThrow(/structure/);
  });

  it('uneParDate : les titres du même niveau à l’intérieur d’une entrée restent dans son texte', () => {
    const corps = page(`<time>2026-12-10</time><h3>Codex app 26.1209</h3><article><h3 id="new-features">New features</h3><ul><li>Collapse all projects from the sidebar menu.</li></ul><h3>Bug fixes</h3><p>Drafts reappear after a restart.</p></article>
      <time>2026-12-10</time><h3>ChatGPT for iOS 1.2026.340</h3><article><h3 id="new-features">New features</h3><p>Read Aloud on completed replies in Cloud tasks.</p></article>`);
    const { documents, rejected } = parsePageSuivie(corps, { ...dates, page: { entrees: 'h3', dates: true, uneParDate: true } });
    expect(rejected).toEqual({});
    expect(documents.map((d) => d.title)).toEqual(['Codex app 26.1209', 'ChatGPT for iOS 1.2026.340']);
    expect(documents[0]!.content).toContain('Collapse all projects');
    expect(documents[0]!.content).toContain('Drafts reappear');
    expect(documents[1]!.content).toContain('Read Aloud');
  });

  it('respecte maxItems en gardant les premières entrées de la page', () => {
    expect(parsePageSuivie(DATES_EN_H2, { ...dates, maxItems: 2 }).documents.map((d) => d.title)).toEqual(['Computer use on Mac', 'Tasks are free']);
  });

  it('page sans date : rien n’est daté à la première collecte, puis une entrée inconnue prend la date où elle est vue', () => {
    const amorce = daterParObservation(parsePageSuivie(SANS_DATE(), sansDates).documents, new Map(), true, '2026-12-13T10:00:00.000Z');
    expect(amorce.map((d) => [d.announcedAt, d.metadata.amorce])).toEqual([[null, true], [null, true]]);
    const connus = new Map(amorce.map((d) => [d.externalId, d.announcedAt]));
    const suite = daterParObservation(parsePageSuivie(SANS_DATE('<h3>Grok 5 is available</h3><p>The new model is available to all API users today.</p>'), sansDates).documents, connus, false, '2026-12-14T06:00:00.000Z');
    expect(suite.map((d) => [d.title, d.announcedAt, d.metadata.dateObservee ?? false])).toEqual([
      ['Grok 5 is available', '2026-12-14T06:00:00.000Z', true],
      ['Voice 3.0 is available', null, false],
      ['Old model retired', null, false],
    ]);
    // Au passage suivant, l'entrée déjà vue garde la date de sa première observation.
    const encore = daterParObservation(parsePageSuivie(SANS_DATE('<h3>Grok 5 is available</h3><p>The new model is available to all API users today.</p>'), sansDates).documents, new Map(suite.map((d) => [d.externalId, d.announcedAt])), false, '2026-12-15T06:00:00.000Z');
    expect(encore[0]!.announcedAt).toBe('2026-12-14T06:00:00.000Z');
  });

  it('est appelée par la lecture des flux quand la source déclare une page', () => {
    expect(parseFeedItems(DATES_EN_H2, { url: URL_PAGE, maxItems: 1, linkHosts: ['docs.exemple.test'], page: { entrees: 'h3', dates: true } }).documents.map((d) => d.title)).toEqual(['Computer use on Mac']);
  });
});
