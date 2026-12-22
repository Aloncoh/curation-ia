import { describe, expect, it } from 'vitest';
import { cleModele, entrepriseDe, memeEvenement, noter, ordonnerParImportance, POINTS_CONTROLE, regrouper, type Sujet } from '../src/selection/importance.ts';
import { annoncesEnRetard } from '../src/selection/manquees.ts';

const s = (id: number, titre: string, sourceId: string, o: Partial<Sujet> = {}): Sujet => ({ id, titre, sourceId, officielle: false, ...o });
const lire = (x: Sujet) => x;

describe('cleModele et memeEvenement', () => {
  it('reconnaît le modèle versionné et son nom de code', () => {
    expect(cleModele('Gemini 4 Hydrogen now available on AI Gateway')).toBe('gemini 4 hydrogen');
    expect(cleModele('Introducing GPT-6.1 Terra')).toBe('gpt 6.1 terra');
    expect(cleModele('MiniMax M4')).toBe('minimax m4');
    expect(cleModele('Qwen4 Max is live on Together AI')).toBe('qwen 4 max');
    expect(cleModele('Claude Code 2.1.337')).toBeNull();
  });
  it('regroupe un même modèle vu par trois sources, pas deux modèles différents', () => {
    expect(memeEvenement('Gemini 4 Hydrogen and Orchestrator', 'Gemini 4 Hydrogen in GitHub Copilot')).toBe(true);
    expect(memeEvenement('Introducing GPT-6.1 Terra', 'Gemini 4 Hydrogen and Orchestrator')).toBe(false);
    expect(memeEvenement('DoorDash discloses data breach caused by AI-powered cyberattack', 'DoorDash discloses data breach caused by AI cyberattack')).toBe(true);
    expect(memeEvenement('Introducing ChatGPT Wallet', 'Introducing ChatGPT for Sales')).toBe(false);
  });
});

describe('noter', () => {
  it('place une sortie de modèle officielle devant une version corrective et un incident', () => {
    const modele = noter(s(1, 'Introducing GPT-6.1 Terra', 'feed:openai-news', { officielle: true }), { sources: 1 }).score;
    const corrective = noter(s(2, 'Claude Code 2.1.337', 'github-releases:anthropics/claude-code', { officielle: true }), { sources: 1 }).score;
    const incident = noter(s(3, 'Elevated errors for Claude Opus', 'feed:claude-status', { officielle: true }), { sources: 1 }).score;
    expect(modele).toBeGreaterThan(corrective);
    expect(corrective).toBeGreaterThan(incident);
  });
  it('ne donne pas les points de lancement à une annonce sans rapport avec l’IA', () => {
    const ia = noter(s(1, 'Introducing mid-conversation instructions in the Gemini API', 'feed:google-blog', { officielle: true }), { sources: 1 }).score;
    const hors = noter(s(2, 'Amazon S3 Tables now support up to 100,000 tables per table bucket', 'feed:aws-whats-new', { officielle: true }), { sources: 1 }).score;
    expect(ia).toBeGreaterThan(hors);
  });
  it('compte les sources indépendantes, au plus trois de plus', () => {
    const une = noter(s(1, 'Cognition reaches $78B valuation', 'feed:tldr-ai'), { sources: 1 }).score;
    const trois = noter(s(1, 'Cognition reaches $78B valuation', 'feed:tldr-ai'), { sources: 3 }).score;
    const dix = noter(s(1, 'Cognition reaches $78B valuation', 'feed:tldr-ai'), { sources: 10 }).score;
    expect(trois - une).toBe(3);
    expect(dix - une).toBe(4.5);
  });
  it('donne ses raisons', () => {
    expect(noter(s(1, 'Introducing GPT-6.1 Terra', 'feed:openai-news', { officielle: true }), { sources: 2 }).raisons.join(' | ')).toContain('sortie de modèle +6');
  });
  it('ne prend pas le nom d’une page de plan de site pour une sortie de modèle', () => {
    const page = noter(s(1, 'Claude opus 4 5', 'feed:anthropic-plan', { officielle: true, plan: true }), { sources: 1 }).score;
    const annonce = noter(s(2, 'Introducing Claude Opus 5.5', 'feed:claude-changelog', { officielle: true }), { sources: 1 }).score;
    expect(annonce).toBeGreaterThan(page);
  });
  it('place la page de lancement d’un produit phare devant une note technique, même vue par un plan de site', () => {
    const lancement = noter(s(1, 'Claude 3d builds', 'feed:claude-3d-builds', { officielle: true, plan: true }), { sources: 1 }).score;
    const note = noter(s(2, 'Beta thinking titles for Claude 4', 'feed:claude-platform-notes', { officielle: true }), { sources: 1 }).score;
    expect(lancement).toBeGreaterThan(note);
  });
});

describe('regrouper', () => {
  it('garde en tête la source officielle et range la distribution en doublon', () => {
    const lignes = [
      s(1, 'Gemini 4 Hydrogen now available on AI Gateway', 'feed:vercel-blog', { officielle: true }),
      s(2, 'Gemini 4 Hydrogen in GitHub Copilot', 'feed:github-changelog', { officielle: true }),
      s(3, 'Gemini 4 Hydrogen and Orchestrator', 'feed:google-blog', { officielle: true }),
    ];
    const [e] = regrouper(lignes, lire);
    expect(regrouper(lignes, lire)).toHaveLength(1);
    expect(e!.tete.id).toBe(2);
    expect(e!.doublons.map((x) => x.id)).toEqual([1, 3]);
    expect(e!.entreprise).toBe('google');
  });
});

describe('ordonnerParImportance', () => {
  const o = { lire, deja: (x: Sujet) => x.id === 99, admissible: (x: Sujet) => x.id < 50, lot: 30 };
  it('garde les sujets engagés en tête, les doublons après les événements, le reste à la fin', () => {
    const file = [
      s(60, 'Introducing GPT-5 (vieux)', 'feed:openai-news'),
      s(1, 'Claude Code 2.1.337', 'github-releases:anthropics/claude-code', { officielle: true }),
      s(2, 'Gemini 4 Hydrogen now available on AI Gateway', 'feed:vercel-blog', { officielle: true }),
      s(3, 'Gemini 4 Hydrogen and Orchestrator', 'feed:google-blog', { officielle: true }),
      s(99, 'Sujet déjà qualifié', 'feed:x'),
    ];
    expect(ordonnerParImportance(file, o).map((x) => x.id)).toEqual([99, 3, 1, 2, 60]);
  });
  it('applique le quota par entreprise dans un lot, sans rien écarter', () => {
    const file = [1, 2, 3, 4, 5, 6].map((i) => s(i, `Introducing ChatGPT feature number${i} alpha${i} beta${i}`, `feed:src${i}`, { officielle: true }))
      .concat([s(7, 'Mistral launches Devstral 3 open weights', 'feed:mistral', { officielle: true })]);
    const ordre = ordonnerParImportance(file, { ...o, quotas: { parEntreprise: 2, parSource: 3 } }).map((x) => x.id);
    expect(ordre).toHaveLength(7);
    expect(ordre.slice(0, 3).sort()).toEqual([1, 2, 7]);
  });
  it('applique le quota par source', () => {
    const file = [1, 2, 3, 4].map((i) => s(i, `Announcing agents capability number${i} gamma${i} delta${i}`, 'feed:aws-whats-new', { officielle: true }))
      .concat([s(5, 'Show HN: a tiny MCP server for notes', 'hackernews:show-hn-ia')]);
    const ordre = ordonnerParImportance(file, { ...o, quotas: { parEntreprise: 9, parSource: 2 } }).map((x) => x.id);
    expect(ordre.indexOf(5)).toBeLessThan(ordre.indexOf(3));
  });
  it('nomme l’entreprise, ou la source à défaut', () => {
    expect(entrepriseDe('Bringing dots to more people in ChatGPT', 'feed:openai-news')).toBe('openai');
    expect(entrepriseDe('Muse Is Now Available in Australia', 'feed:techcrunch-ai')).toBe('meta');
    expect(cleModele('Muse Spark 1.1 now available')).toBe('muse spark 1.1');
    expect(entrepriseDe('Introducing Supabase Knowledge Base', 'feed:supabase-blog')).toBe('source:feed:supabase-blog');
  });

  describe('contrôle des annonces manquées', () => {
    const sujet = (id: number, titre: string, vueLe: string, extra: Partial<Sujet> = {}) => ({ id, titre, sourceId: 'feed:x', officielle: true, vueLe, ...extra });
    const MAINTENANT = '2026-12-11T08:00:00.000Z';

    it('signale une annonce importante non examinée après 24 h, pas une actualité mineure ni une annonce récente', () => {
      const r = annoncesEnRetard([
        sujet(1, 'Introducing Gemini 4 Neon', '2026-12-09T08:00:00.000Z'),
        sujet(2, 'Our office moved to a new building', '2026-12-08T08:00:00.000Z'),
        sujet(3, 'Introducing Claude Opus 5.5', '2026-12-11T02:00:00.000Z'),
      ], MAINTENANT);
      expect(r.map((a) => a.id)).toEqual([1]);
      expect(r[0]).toMatchObject({ heures: 48, sources: 1 });
    });

    it('ne signale pas un événement déjà examiné sous une autre actualité', () => {
      const lignes = [sujet(1, 'MiniMax M4', '2026-12-05T08:00:00.000Z', { officielle: false, signale: true })];
      expect(annoncesEnRetard(lignes, MAINTENANT)).toHaveLength(1);
      expect(annoncesEnRetard(lignes, MAINTENANT, 12, ['MiniMax M4 is here: a 1M-context model'])).toEqual([]);
    });

    it('rattrape dans la file une annonce importante en retard, pas une actualité mineure', () => {
      const base = { id: 1, sourceId: 'feed:x', officielle: true };
      const neon = noter({ ...base, titre: 'Introducing Gemini 4 Neon' }, { sources: 1 }).score;
      expect(noter({ ...base, titre: 'Introducing Gemini 4 Neon', enRetard: true }, { sources: 1 }).score).toBe(neon + POINTS_CONTROLE.rattrapage);
      const mineure = noter({ ...base, titre: 'Our office moved' }, { sources: 1 }).score;
      expect(noter({ ...base, titre: 'Our office moved', enRetard: true }, { sources: 1 }).score).toBe(mineure);
    });

    it('un modèle référencé par une place de marché compte comme une sortie, même d’un éditeur inconnu', () => {
      const s = { id: 1, titre: 'StepFun: Step 5: pricing and context on OpenRouter', sourceId: 'openrouter:modeles-recents', officielle: false };
      expect(noter({ ...s, reference: true }, { sources: 1 }).score - noter(s, { sources: 1 }).score).toBe(POINTS_CONTROLE.sortieReferencee);
    });
  });
});
