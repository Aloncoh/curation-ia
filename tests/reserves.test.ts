// Contrôle des réserves resserré le 2026-12-13 : tournures de classement neutralisées, phrase précédente ignorée.
import { describe, expect, it } from 'vitest';
import { reserveProche } from '../src/analysis/controles.ts';

describe('réserve proche d’un passage cité', () => {
  it('ne prend pas un rang ou une petite quantité pour une réserve', () => {
    for (const source of [
      'Astra gains 2 points to 64, behind only Claude Fable 5.2 (65) and still ahead of Gemini.',
      'It scores 83% and places second only to Claude Fable 5.2 in CritPt v2.',
      'The 2-point gain costs only ~4k extra output tokens per task.',
      'It is not only faster, it scores 83% on the suite.',
    ]) expect(reserveProche(source, source.slice(0, 30)), source).toBe(false);
  });

  it('ignore la réserve d’une phrase précédente, garde celle de la même phrase et celle qui suit', () => {
    const passage = 'sets a new high of 89.6% on the migration suite';
    expect(reserveProche(`If a test won't run, it investigates. The model ${passage}.`, passage)).toBe(false);
    expect(reserveProche(`In preview, the model ${passage}.`, passage)).toBe(true);
    expect(reserveProche(`The model ${passage}. These results don't test the longest runs.`, passage)).toBe(true);
  });

  it('garde une vraie restriction', () => {
    expect(reserveProche('It is available only in the US for now.', 'It is available')).toBe(true);
    expect(reserveProche('It is not available on Windows.', 'It is not available on Windows.')).toBe(true);
    expect(reserveProche('Limited to 5 requests per day.', 'requests per day')).toBe(true);
  });
});
