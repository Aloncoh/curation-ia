// Image d'un post sur un produit phare (2026-12-15) : le logo du produit et la miniature « annonce », quelle que soit la source.
import { describe, expect, it } from 'vitest';
import { etiquetteDomaine, sujetDe, titreAnnonce } from '../lib/sujet.ts';

type P = Parameters<typeof sujetDe>[0] & Parameters<typeof titreAnnonce>[0];
const post = (titre: string, url: string, nature = 'actualite') =>
  ({ nature, bouton: { url }, sources: { documents: [] }, media: { type: 'carrousel', titre } }) as unknown as P;
const image = (p: P) => { const s = sujetDe(p); return [s?.nom, titreAnnonce(p, s)]; };

describe('image des produits phares', () => {
  it.each([
    ['Muse', 'https://about.fb.com/news/2026/12/muse/', 'Meta'],
    ['Muse Ember', 'https://techcrunch.com/2026/11/09/muse-ember', 'Meta'],
    ['GPT-6.3 Astra', 'https://artificialanalysis.ai/articles/gpt-6-3-astra', 'OpenAI'],
    ['OpenAI GPT-6.3 Astra', 'https://aws.amazon.com/about-aws/whats-new/', 'OpenAI'],
    ['ChatGPT Wallet', 'https://openai.com/index/introducing-chatgpt-wallet', 'OpenAI'],
    ['Claude Duet', 'https://techcrunch.com/claude-duet', 'Claude'],
    ['Claude Duet', 'https://claude.com/changelog/claude-duet-out-of-research-preview', 'Claude'],
    ['Gemini in Chrome', 'https://techcrunch.com/gemini-in-chrome', 'Gemini'],
    ['Gemini', 'https://blog.google/products/gemini/', 'Google'],
  ])('%s (%s) : %s', (titre, url, nom) => expect(image(post(titre, url))).toEqual([nom, titre]));

  it('ne prend pas un produit seulement cité, ni une ressource', () => {
    expect(image(post('Vercel MCP', 'https://vercel.com/changelog/claude'))).toEqual(['Vercel', null]);
    expect(image(post('Musescore', 'https://techcrunch.com/x'))).toEqual(['techcrunch.com', null]);
    expect(image(post('Claude reflect', 'https://github.com/a/claude-reflect', 'ressource'))[1]).toBeNull();
  });

  it.each([
    ['Claude Duet', 'https://claude.com/changelog/duet', 'P'], ['Artifacts', 'https://claude.com/changelog/artifacts', 'P'],
    ['Claude Code 2.1.337', 'https://claude.com/changelog/code', 'P'], ['Muse', 'https://about.fb.com/news/muse', 'P'],
    ['GPT-6.3 Astra', 'https://openai.com/index/astra', 'M'], ['Muse Ember 1.1', 'https://vercel.com/changelog/muse', 'M'], ['Claude Fable 5.2', 'https://www.anthropic.com/news/fable', 'M'],
    ['North-Mini-Code-1.0', 'https://huggingface.co/blog/north', 'M'],
  ])('étiquette de %s', (titre, url, attendue) => {
    const p = post(titre, url); const s = sujetDe(p)!;
    expect(etiquetteDomaine({ domaines: { modele: 'M' } as never, produitIa: 'P' }, s, titreAnnonce(p, s))).toBe(attendue);
  });
});
