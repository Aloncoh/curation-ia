import { describe, expect, it } from 'vitest';
import { annonceModele, prioriserModeles } from '../src/selection/modeles.ts';

describe('annonceModele', () => {
  it.each([
    'Introducing Gemini 4 Neon',
    'Introducing GPT-6.2 Astra and Sol',
    'Welcome Qwen 4: Cutting-edge intelligence on-device',
    'Qwen/Qwen4-35B-A3B',
    'Anthropic releases new Mythos and Fable models amid RSI concerns',
    'Introducing Arcus, a new frontier model for customer conversations',
    'Amazon releases its first open-weight model, Ergo, to protect enterprises',
    'Claude Fable 5.2 now available on AI Gateway',
    'Introducing MedGemma 2: Our most capable open model for health AI developers',
    'NVIDIA Nemotron 4',
  ])('reconnaît une sortie de modèle : %s', (titre) => expect(annonceModele(titre)).toBe(true));

  it.each([
    'Claude Code 2.1.337',
    'claude-agent-sdk-typescript 0.3.337',
    'ollama 0.40.21',
    'Gemini CLI 0.72.0',
    'Elevated errors for Claude Mythos 5.2 and Claude Fable 5.2',
    'Degraded performance for Claude Fable 5.2',
    'See what 6 builders are making with Gemini 4 Hydrogen',
    'How to create 3D models with Claude',
    'DeepSeek V4 Pro 0813 vs Claude Fable 5 on DeepSWE: Cost, Coding, and Routing',
    'Personal Finance in Claude',
    'Multi-Turn Agentic Reinforcement Learning with Tunix and Gemma 4 on Google TPUs',
    'Anthropic and OpenAI should release their secret internal models',
    'Rival Security Launches With $10 Million and a Pay-for-Results Pricing Model',
    'GPT 6.2 Astra Solves a Historical Mystery',
    'GPT-6 models demonstrate intrinsic protein-design capabilities',
    'Distilling Kimi-K3.1-Pro into Qwen3.8-27B: Teaching a model a new language',
    'Best Ways to Access MAGI-2 in 2026',
  ])("n'y voit pas une sortie : %s", (titre) => expect(annonceModele(titre)).toBe(false));
});

describe('prioriserModeles', () => {
  const l = (id: number, titre: string, etat: string | null = null, ancien = false) => ({ id, titre, etat, ancien });
  const o = { titre: (x: ReturnType<typeof l>) => x.titre, deja: (x: ReturnType<typeof l>) => x.etat !== null, admissible: (x: ReturnType<typeof l>) => !x.ancien };

  it('garde les sujets engagés en tête, puis les modèles, puis le reste, sans changer leur ordre interne', () => {
    const file = [
      l(1, 'Claude Code 2.1.337'),
      l(2, 'Introducing Gemini 4 Neon'),
      l(3, 'ollama 0.40.21', 'qualifiee'),
      l(4, 'Welcome Qwen 4: Cutting-edge intelligence on-device'),
      l(5, 'Personal Finance in Claude'),
    ];
    expect(prioriserModeles(file, o).map((x) => x.id)).toEqual([3, 2, 4, 1, 5]);
  });

  it("ne remonte pas une sortie que la règle d'âge écarterait", () => {
    const file = [l(1, 'Claude Code 2.1.337'), l(2, 'Introducing GPT-6.2 Astra and Sol', null, true)];
    expect(prioriserModeles(file, o).map((x) => x.id)).toEqual([1, 2]);
  });
});
