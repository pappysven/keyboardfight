import { describe, expect, it } from 'vitest';
import type { VerbList } from '../data/types';
import {
  buildVerbItems,
  VERB_ROUND_LENGTH,
  createVerbList,
  updateVerbList,
  verbPlayMode,
  verbPlayTense,
  visibleAnswer,
  REVEAL_AFTER_ERRORS,
} from './verbs';
import { parseVerbLists } from '../storage/verb-repo';
import { HIDE_DELAY_MS } from './revision';
import type { Rng } from './word-order';

const NOW = '2026-11-28T10:00:00.000Z';

function seeded(seed: number): Rng {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const list: VerbList = {
  id: 'v1',
  name: 'Test',
  tenses: ['futur-indicatif'],
  modes: ['modele', 'a-trouver'],
  verbs: ['aimer', 'finir', 'être', 'se laver', 'falloir', 'prendre'],
  createdAt: NOW,
};

describe('partie de conjugaison', () => {
  it('12 consignes, chaque verbe au moins une fois, réponse conjuguée', () => {
    const items = buildVerbItems(list, 'futur-indicatif', [], seeded(1));
    expect(items).toHaveLength(VERB_ROUND_LENGTH);
    expect(new Set(items.map((i) => i.verb))).toEqual(new Set(list.verbs));
    const falloir = items.filter((i) => i.verb === 'falloir');
    expect(falloir).toHaveLength(1);
    expect(falloir[0]).toMatchObject({ prompt: 'il · falloir', target: 'faudra' });
  });

  it('jamais deux fois de suite le même verbe, pas deux fois la même consigne', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const items = buildVerbItems(list, 'futur-indicatif', [], seeded(seed));
      for (let i = 1; i < items.length; i++) expect(items[i]?.verb).not.toBe(items[i - 1]?.verb);
      const keys = items.map((i) => `${i.verb}|${i.target}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('imparfait : réponses à l’imparfait', () => {
    const items = buildVerbItems(list, 'imparfait-indicatif', [], seeded(1));
    expect(items).toHaveLength(VERB_ROUND_LENGTH);
    expect(items.find((i) => i.verb === 'falloir')).toMatchObject({ prompt: 'il · falloir', target: 'fallait' });
    for (const item of items) expect(item.target).toMatch(/(ais|ait|ions|iez|aient)$/);
  });

  it('temps de la partie : l’imparfait s’il est préféré et proposé', () => {
    const both: VerbList = { ...list, tenses: ['futur-indicatif', 'imparfait-indicatif'] };
    expect(verbPlayTense(both, 'imparfait-indicatif')).toBe('imparfait-indicatif');
    expect(verbPlayTense(list, 'imparfait-indicatif')).toBe('futur-indicatif');
  });

  it('les personnes varient', () => {
    const items = buildVerbItems(list, 'futur-indicatif', [], seeded(2));
    const pronouns = new Set(items.map((i) => i.prompt.split(' · ')[0]?.replace(/^(elle|on)$/, 'il').replace(/^elles$/, 'ils')));
    expect(pronouns.size).toBeGreaterThanOrEqual(4);
  });

  it('liste courte : au plus le nombre de couples verbe × personne', () => {
    expect(buildVerbItems({ ...list, verbs: ['falloir'] }, 'futur-indicatif', [], seeded(4))).toHaveLength(1);
  });

  it('retire un verbe bloqué', () => {
    const items = buildVerbItems(list, 'futur-indicatif', [{ word: 'aimer', reason: 'parent', addedAt: NOW }], seeded(3));
    expect(items.some((i) => i.verb === 'aimer')).toBe(false);
  });

});

describe('affichage de la réponse', () => {
  it('modèle : toujours visible', () => {
    expect(visibleAnswer('modele', 'iras', 60_000, 0)).toBe('iras');
  });
  it('modèle 3 s : masqué après le délai, une faute ne le dévoile pas', () => {
    expect(visibleAnswer('modele-3s', 'iras', HIDE_DELAY_MS + 1, 0)).toBeNull();
    expect(visibleAnswer('modele-3s', 'iras', HIDE_DELAY_MS + 1, 1)).toBeNull();
    expect(visibleAnswer('modele-3s', 'iras', HIDE_DELAY_MS + 1, REVEAL_AFTER_ERRORS)).toBe('iras');
  });
  it('à trouver : masqué, même après une ou deux fautes ; révélé au bout de 3', () => {
    expect(REVEAL_AFTER_ERRORS).toBe(3);
    expect(visibleAnswer('a-trouver', 'iras', 0, 0)).toBeNull();
    expect(visibleAnswer('a-trouver', 'iras', 0, 1)).toBeNull();
    expect(visibleAnswer('a-trouver', 'iras', 0, 2)).toBeNull();
    expect(visibleAnswer('a-trouver', 'iras', 0, 3)).toBe('iras');
  });
});

describe('listes de verbes', () => {
  it('création et modification : temps et modes rangés, identifiant et date conservés', () => {
    const created = createVerbList([], { id: 'v1', name: 'A', tenses: ['futur-indicatif'], modes: ['a-trouver', 'modele'], verbs: ['finir'] }, NOW);
    expect(created[0]?.modes).toEqual(['modele', 'a-trouver']);
    const updated = updateVerbList(created, 'v1', { name: 'B', tenses: ['futur-indicatif'], modes: ['modele-3s'], verbs: ['aimer'] });
    expect(updated[0]).toEqual({ id: 'v1', name: 'B', tenses: ['futur-indicatif'], modes: ['modele-3s'], verbs: ['aimer'], createdAt: NOW });
  });

  it('mode et temps de la partie', () => {
    expect(verbPlayMode(list, 'a-trouver')).toBe('a-trouver');
    expect(verbPlayMode(list, 'modele-3s')).toBe('modele');
    expect(verbPlayTense(list, null)).toBe('futur-indicatif');
  });

  it('lecture du stockage : valide, et refuse un temps inconnu', () => {
    expect(parseVerbLists({ lists: [list] })).toEqual([list]);
    expect(() => parseVerbLists({ lists: [{ ...list, tenses: ['passe-simple'] }] })).toThrow(/tenses/);
    expect(() => parseVerbLists({ lists: [{ ...list, modes: [] }] })).toThrow(/modes/);
  });
});
