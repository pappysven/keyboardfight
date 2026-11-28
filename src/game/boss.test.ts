import { describe, expect, it } from 'vitest';
import { DEMO_ENEMY_HP, enemyAfterHit, enemyMaxHp } from './boss';
import { keystroke, nextWord, startCombat, type CombatState } from './combat';
import type { Difficulty } from '../data/types';

describe('vie de l’adversaire', () => {
  it('chaque bonne touche retire 1 point, sans passer sous zéro', () => {
    expect(enemyAfterHit(5)).toBe(4);
    expect(enemyAfterHit(1)).toBe(0);
    expect(enemyAfterHit(0)).toBe(0);
  });

  it('vaut la somme des longueurs des mots de la liste', () => {
    expect(enemyMaxHp(['motA', 'test-1', 'é'])).toBe(4 + 6 + 1);
  });

  it('sans mot, revient à la vie de démonstration', () => {
    expect(enemyMaxHp([])).toBe(DEMO_ENEMY_HP);
  });
});

/** Joue une partie complète comme l'écran : renvoie la vie de l'adversaire après chaque mot. */
function play(words: string[], difficulty: Difficulty, typos: number): { hpAfterWord: number[]; hp: number } {
  let enemyHp = enemyMaxHp(words);
  let state: CombatState = startCombat(difficulty, 100, words[0] ?? '');
  const hpAfterWord: number[] = [];
  let t = 0;
  for (let w = 0; w < words.length; w++) {
    const word = words[w] ?? '';
    for (const ch of word) {
      for (let k = 0; k < typos; k++) {
        const step = keystroke(state, '#', (t += 2000));
        state = step.state;
        // Une faute ne change jamais la vie de l'adversaire.
        expect(step.events.some((e) => e.type === 'hit')).toBe(false);
      }
      const step = keystroke(state, ch, (t += 100));
      state = step.state;
      if (step.events.some((e) => e.type === 'hit')) enemyHp = enemyAfterHit(enemyHp);
    }
    hpAfterWord.push(enemyHp);
    if (w + 1 < words.length) state = nextWord(state, words[w + 1] ?? '');
  }
  return { hpAfterWord, hp: enemyHp };
}

describe('fin de partie synchronisée avec la liste', () => {
  const words = ['motA', 'test-1', 'abc', 'xy'];

  it('l’adversaire tombe exactement sur la dernière lettre du dernier mot', () => {
    const { hpAfterWord, hp } = play(words, 'facile', 0);
    expect(hp).toBe(0);
    expect(hpAfterWord.slice(0, -1).every((v) => v > 0)).toBe(true);
  });

  it('les fautes et les combos ne le font pas tomber plus tôt', () => {
    const { hpAfterWord, hp } = play(words, 'facile', 1);
    expect(hp).toBe(0);
    expect(hpAfterWord.slice(0, -1).every((v) => v > 0)).toBe(true);
  });
});
