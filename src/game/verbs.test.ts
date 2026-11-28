import { describe, expect, it } from 'vitest';
import type { VerbList } from '../data/types';
import {
  buildVerbItems,
  createVerbList,
  updateVerbList,
  verbPlayMode,
  verbPlayTense,
  visibleAnswer,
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
  it('chaque verbe une fois, consigne « pronom · infinitif », réponse conjuguée', () => {
    const items = buildVerbItems(list, 'futur-indicatif', [], seeded(1));
    expect(items).toHaveLength(list.verbs.length);
    const infinitives = items.map((i) => i.prompt.split(' · ')[1]).sort();
    expect(infinitives).toEqual([...list.verbs].sort());
    const falloir = items.find((i) => i.prompt.endsWith('falloir'));
    expect(falloir).toEqual({ prompt: 'il · falloir', target: 'faudra' });
    for (const item of items) expect(item.target.length).toBeGreaterThan(0);
  });

  it('les personnes varient', () => {
    const items = buildVerbItems({ ...list, verbs: ['aimer', 'finir', 'prendre', 'être', 'avoir', 'aller'] }, 'futur-indicatif', [], seeded(2));
    const pronouns = new Set(items.map((i) => i.prompt.split(' · ')[0]?.replace(/^(elle|on)$/, 'il').replace(/^elles$/, 'ils')));
    expect(pronouns.size).toBe(6);
  });

  it('retire un verbe bloqué', () => {
    const items = buildVerbItems(list, 'futur-indicatif', [{ word: 'aimer', reason: 'parent', addedAt: NOW }], seeded(3));
    expect(items.some((i) => i.prompt.endsWith('aimer'))).toBe(false);
  });
});

describe('affichage de la réponse', () => {
  it('modèle : toujours visible', () => {
    expect(visibleAnswer('modele', 'iras', 60_000, 0)).toBe('iras');
  });
  it('modèle 3 s : masqué après le délai, sauf après une faute', () => {
    expect(visibleAnswer('modele-3s', 'iras', HIDE_DELAY_MS + 1, 0)).toBeNull();
    expect(visibleAnswer('modele-3s', 'iras', HIDE_DELAY_MS + 1, 1)).toBe('iras');
  });
  it('à trouver : masqué, révélé après une faute', () => {
    expect(visibleAnswer('a-trouver', 'iras', 0, 0)).toBeNull();
    expect(visibleAnswer('a-trouver', 'iras', 0, 1)).toBe('iras');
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
