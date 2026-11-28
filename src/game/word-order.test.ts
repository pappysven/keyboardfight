import { describe, expect, it } from 'vitest';
import { shuffleWords, type Rng } from './word-order';

/** Générateur pseudo-aléatoire déterministe pour les tests. */
function seeded(seed: number): Rng {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const words = ['motA', 'motB', 'motC', 'motD', 'motE'];

describe('ordre des mots', () => {
  it('garde chaque mot une fois', () => {
    const out = shuffleWords(words, seeded(1));
    expect([...out].sort()).toEqual([...words].sort());
  });

  it('ne modifie pas la liste d’origine', () => {
    const copy = [...words];
    shuffleWords(words, seeded(2));
    expect(words).toEqual(copy);
  });

  it('l’ordre dépend du tirage', () => {
    const orders = new Set([1, 2, 3, 4, 5, 6].map((s) => shuffleWords(words, seeded(s)).join(',')));
    expect(orders.size).toBeGreaterThan(1);
  });

  it('ne recommence pas par le premier mot du combat précédent', () => {
    for (let s = 1; s <= 50; s++) {
      expect(shuffleWords(words, seeded(s), 'motC')[0]).not.toBe('motC');
    }
    // rng = 0 : le mélange met motB en tête ; avec avoidFirst motB, il est écarté.
    expect(shuffleWords(words, () => 0, 'motB')[0]).not.toBe('motB');
  });

  it('une liste d’un mot reste jouable', () => {
    expect(shuffleWords(['motA'], seeded(1), 'motA')).toEqual(['motA']);
  });
});
