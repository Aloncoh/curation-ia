// Ordre d'examen des découvertes (ordre.ts), sur des dépôts réels relevés en base le 2026-12-15.
import { describe, expect, it } from 'vitest';
import { automatise, ordonnerDecouvertes, type DecouverteEnAttente } from '../src/ressources/ordre.ts';

const MAINTENANT = '2026-12-15T12:00:00.000Z';
const d = (newsItemId: number, depot: string, etoiles: number, creeLe: string, description: string | null, vuLe = '2026-12-15T08:51:00.000Z'): DecouverteEnAttente => ({ newsItemId, depot, etoiles, creeLe: `${creeLe}T00:00:00Z`, description, vuLe });
const OPENBOT = 'OpenBot — Run a team of AI agents on your computer. Bring Codex, Claude Code, Gemini and Grok together in one local-first desktop workspace.';
const LISTE = [
  d(9088, '51bodila/awesome-chatgpt-trading', 1086, '2026-12-11', 'Two paths in one repo: learn quant trading from zero.'),
  d(9089, 'mrnote-ai/MRNote', 3045, '2026-12-02', 'MRNote is a next-gen AI workspace.'),
  d(9090, 'openbot-hub/openbot', 17033, '2026-08-12', OPENBOT),
  d(9096, 'clipy-recorder/claude-code-screen-recorder', 479, '2026-12-06', 'Screen recorder for Claude Code.'),
  d(9099, 'oguzhanorhan/neon-agents', 1, '2026-12-14', 'Neon agents.'),
  d(9100, 'WJZ-P/BiliToy', 1, '2026-12-12', 'A toy.'),
];
const noms = (l: readonly DecouverteEnAttente[]) => l.map((x) => x.depot.split('/')[1]);

describe('ordre des découvertes en attente', () => {
  it('outil d’automatisation puis autre ressource, les mieux classés d’abord, les listes de liens en dernier', () => {
    expect(noms(ordonnerDecouvertes(LISTE, MAINTENANT))).toEqual(['openbot', 'MRNote', 'claude-code-screen-recorder', 'neon-agents', 'BiliToy', 'awesome-chatgpt-trading']);
  });
  it('une découverte fraîche passe avant une ancienne mieux classée', () => {
    const ancienne = d(1, 'x/ancien', 90_000, '2026-11-01', 'Workflow automation.', '2026-11-11T08:00:00.000Z');
    expect(noms(ordonnerDecouvertes([ancienne, ...LISTE], MAINTENANT)).indexOf('ancien')).toBe(5);
  });
  it('le même projet sous une seconde adresse passe en dernier', () => {
    const copie = d(8820, 'nightly-labs/openbot', 16715, '2026-08-12', OPENBOT, '2026-12-14T08:00:00.000Z');
    expect(ordonnerDecouvertes([...LISTE, copie], MAINTENANT).slice(-2).map((x) => x.newsItemId)).toContain(8820);
  });
  it('contournements et copies de logiciels connus passent en dernier, même bien classés', () => {
    const douteux = [d(8701, '51bodila/jailbreak-ai', 99_000, '2026-12-01', 'Remove refusals from any model in one command.'), d(8958, 'zk19177/cursor-ai-windows', 99_000, '2026-12-01', 'Cursor AI code editor for Windows x64.')];
    expect(noms(ordonnerDecouvertes([...LISTE, ...douteux], MAINTENANT)).slice(0, 5)).not.toContain('jailbreak-ai');
    expect(noms(ordonnerDecouvertes([...LISTE, ...douteux], MAINTENANT)).slice(0, 5)).not.toContain('cursor-ai-windows');
  });
  it('« agent » ou « skill » seuls ne font pas un outil d’automatisation', () => {
    expect(automatise({ depot: 'x/icon-design', description: 'One icon skill for Claude Code, Codex, and Cursor agents.' })).toBe(false);
    expect(automatise({ depot: 'browser-use/browser-harness', description: null })).toBe(true);
    expect(automatise({ depot: 'x/y', description: 'Sends opt-out and deletion requests to data brokers on your behalf.' })).toBe(true);
  });
});
