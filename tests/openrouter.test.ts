// Source OpenRouter (openrouter.ts) : seuls les modèles récemment référencés deviennent des documents ; chaque chiffre
// écrit dans la capture vient de la réponse, converti d'unité seulement, et attribué à OpenRouter.
import { describe, expect, it } from 'vitest';
import { parseModelesOpenRouter, prixParMillion } from '../src/collect/openrouter.ts';
import { attributionDe, SOURCES } from '../src/sources.ts';

const MAINTENANT = new Date('2026-12-11T08:00:00Z');
const s = (iso: string) => Date.parse(iso) / 1000;
const modele = (id: string, name: string, created: string, prompt: string | null, completion: string | null, extra: Record<string, unknown> = {}) => ({
  id, name, created: s(created), description: 'A model.', context_length: 1_000_000,
  architecture: { input_modalities: ['text'], output_modalities: ['text'] },
  pricing: prompt === null ? {} : { prompt, completion }, top_provider: { max_completion_tokens: 65_536 }, ...extra,
});
const reponse = (...data: unknown[]) => JSON.stringify({ data });
const config = { maxItems: 12, joursMax: 10, reperes: 5 };

describe('source OpenRouter', () => {
  it('convertit un prix par jeton en dollars par million, sans confondre absent et gratuit', () => {
    expect(prixParMillion('0.0000015')).toBe(1.5);
    expect(prixParMillion('0.000000024')).toBe(0.024);
    expect(prixParMillion('0')).toBe(0);
    expect(prixParMillion(undefined)).toBeNull();
    expect(prixParMillion('')).toBeNull();
    expect(prixParMillion('-1')).toBeNull();
  });

  it('ne garde que les modèles récents, sans alias ni variantes, avec les prix et les repères tirés de la réponse', () => {
    const corps = reponse(
      modele('minimax/minimax-m4', 'MiniMax: MiniMax M4', '2026-12-03T10:00:00Z', '0.0000008', '0.0000031'),
      modele('minimax/minimax-m4:free', 'MiniMax: MiniMax M4 (free)', '2026-12-03T10:00:00Z', '0', '0'),
      modele('~google/gemini-latest', 'Google: Gemini Latest', '2026-12-09T10:00:00Z', '0.000001', '0.000002'),
      modele('z-ai/glm-5.4', 'Z.ai: GLM 5.4', '2026-12-02T10:00:00Z', '0.0000014', '0.0000044'),
      modele('z-ai/glm-5.3', 'Z.ai: GLM 5.3', '2026-10-02T10:00:00Z', '0.000001', '0.000004'),
      modele('acme/gratuit', 'Acme: Gratuit', '2026-11-01T10:00:00Z', '0', '0'),
      modele('amazon/ergo-1.0', 'Amazon Ergo', '2026-11-20T10:00:00Z', '0.000001', '0.000003'),
      modele('vieux/sans-prix', 'Vieux: Sans prix', '2026-11-10T10:00:00Z', null, null),
      { id: 'illisible' },
    );
    const { documents, rejected } = parseModelesOpenRouter(corps, config, MAINTENANT);
    expect(rejected).toEqual({ variante: 2, illisible: 1 });
    expect(documents.map((d) => d.url)).toEqual(['https://openrouter.ai/minimax/minimax-m4', 'https://openrouter.ai/z-ai/glm-5.4']);
    const m4 = documents[0]!;
    expect(m4.title).toBe('MiniMax: MiniMax M4: pricing and context on OpenRouter');
    expect(m4.announcedAt).toBe('2026-12-03T10:00:00.000Z');
    expect(m4.content).toContain('third-party model marketplace');
    expect(m4.content).toContain('published by OpenRouter; they are not measured by this site');
    expect(m4.content).toContain('Context window on OpenRouter: 1,000,000 tokens.');
    expect(m4.content).toContain('Price on OpenRouter: $0.80 per million input tokens, $3.10 per million output tokens.');
    // Repères : un par autre éditeur, payants, référencés avant ; ni le modèle gratuit, ni celui sans prix.
    expect(m4.content).toContain('- Z.ai: GLM 5.4 (z-ai/glm-5.4), listed on 2026-12-02: $1.40 per million input tokens, $4.40 per million output tokens, context window 1,000,000 tokens.');
    expect(m4.content).toContain('- Amazon Ergo (amazon/ergo-1.0), listed on 2026-11-20');
    expect(m4.content).not.toContain('GLM 5.3');
    expect(m4.content).not.toContain('Acme');
    expect(m4.content).not.toContain('Sans prix');
    // Même éditeur exclu des repères du second document.
    expect(documents[1]!.content).not.toContain('GLM 5.3');
  });

  it('un modèle sans prix publié n’a pas de ligne de prix ; un modèle gratuit le dit', () => {
    const { documents } = parseModelesOpenRouter(reponse(modele('a/sans', 'A: Sans', '2026-12-10T00:00:00Z', null, null), modele('b/libre', 'B: Libre', '2026-12-09T00:00:00Z', '0', '0')), config, MAINTENANT);
    expect(documents[0]!.content).not.toContain('Price on OpenRouter');
    expect(documents[1]!.content).toContain('Price on OpenRouter: free ($0 per million input tokens, $0 per million output tokens).');
  });

  it('la même réponse donne la même empreinte ; aucune sortie récente, aucun document', () => {
    const corps = reponse(modele('a/x-1', 'A: X 1', '2026-12-10T00:00:00Z', '0.000001', '0.000002'));
    expect(parseModelesOpenRouter(corps, config, MAINTENANT).documents[0]!.contentHash).toBe(parseModelesOpenRouter(corps, config, new Date('2026-12-12T08:00:00Z')).documents[0]!.contentHash);
    expect(parseModelesOpenRouter(corps, config, new Date('2027-03-01T00:00:00Z')).documents).toEqual([]);
    expect(() => parseModelesOpenRouter('{"data":[]}', config, MAINTENANT)).toThrow();
    expect(() => parseModelesOpenRouter('<html>', config, MAINTENANT)).toThrow();
  });

  it('est au registre comme source externe attribuée à OpenRouter', () => {
    const source = SOURCES.find((x) => x.id === 'openrouter:modeles-recents');
    expect(source).toMatchObject({ kind: 'openrouter_models', allowedHosts: ['openrouter.ai'] });
    expect(attributionDe(source)).toBe('OpenRouter');
  });
});
