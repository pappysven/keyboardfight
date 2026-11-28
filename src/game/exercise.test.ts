import { describe, expect, it } from 'vitest';
import {
  availableKeys,
  buildExercise,
  compatibleWords,
  EXERCISE_LENGTH,
  generateGroup,
  keysLabel,
  LIST_WORD_SHARE,
  planFight,
  TECHNIQUE_KEYS,
} from './exercise';
import { TECHNIQUE_IDS } from './progression';
import type { Rng } from './word-order';

function seeded(seed: number): Rng {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('touches par étape', () => {
  it('cumule les touches des prérequis', () => {
    const keys = availableKeys('haute');
    expect(keys.has('q')).toBe(true);
    expect(keys.has('a')).toBe(true);
    expect(keys.has('w')).toBe(false);
    const chiffres = availableKeys('chiffres');
    for (const k of 'qaw7') expect(chiffres.has(k)).toBe(true);
  });

  it('libellé lisible pour l’accueil', () => {
    expect(keysLabel('repos')).toBe('Q S D F J K L M');
    expect(keysLabel('mots')).toBe('');
  });
});

describe('groupes générés', () => {
  it('2 à 4 touches, toutes déjà travaillées, au moins une de l’étape', () => {
    for (const id of TECHNIQUE_IDS) {
      if (TECHNIQUE_KEYS[id].length === 0) continue;
      const keys = availableKeys(id);
      for (let s = 1; s <= 40; s++) {
        const g = generateGroup(id, seeded(s));
        expect(g.length).toBeGreaterThanOrEqual(2);
        expect(g.length).toBeLessThanOrEqual(4);
        expect([...g].every((c) => keys.has(c))).toBe(true);
        expect([...g].some((c) => TECHNIQUE_KEYS[id].includes(c))).toBe(true);
      }
    }
  });

  it('majuscule seulement en tête de groupe', () => {
    for (let s = 1; s <= 40; s++) {
      const g = generateGroup('maj-accents', seeded(s));
      expect(g.slice(1)).toBe(g.slice(1).toLowerCase());
    }
  });
});

describe('exercice d’un combat', () => {
  const list = ['qsd', 'fjkl', 'motA', 'test-1'];

  it('mots : chaque mot de la liste une fois', () => {
    const ex = buildExercise('mots', list, seeded(3));
    expect([...ex].sort()).toEqual([...list].sort());
  });

  it('rangée de repos : longueur fixe, seulement les touches vues, mots compatibles inclus', () => {
    const ex = buildExercise('repos', list, seeded(4));
    expect(ex).toHaveLength(EXERCISE_LENGTH);
    const keys = availableKeys('repos');
    expect(ex.every((w) => [...w].every((c) => keys.has(c)))).toBe(true);
    expect(ex).toContain('qsd');
    expect(ex).toContain('fjkl');
    expect(ex).not.toContain('motA');
  });

  it('la part de mots de la liste reste plafonnée', () => {
    // 5 lettres : un groupe généré (4 touches au plus) ne peut pas coïncider.
    const many = ['qsdfj', 'sdfjk', 'dfjkl', 'fjklm', 'jklmq', 'klmqs', 'lmqsd', 'mqsdf', 'qdjlm', 'sfkmq'];
    const ex = buildExercise('repos', many, seeded(5));
    const fromList = ex.filter((w) => many.includes(w)).length;
    expect(fromList).toBe(Math.floor(EXERCISE_LENGTH * LIST_WORD_SHARE));
  });

  it('sans liste : uniquement des groupes générés', () => {
    expect(buildExercise('basse', [], seeded(6))).toHaveLength(EXERCISE_LENGTH);
  });

  it('mots compatibles : refuse une lettre pas encore vue', () => {
    expect(compatibleWords(['qsd', 'qza'], 'repos')).toEqual(['qsd']);
    expect(compatibleWords(['qza'], 'haute')).toEqual(['qza']);
  });
});

describe('activité choisie à l’accueil', () => {
  const list = ['motA', 'motB', 'qsd'];

  it('révision : la liste entière, chaque mot une fois, même étape repos', () => {
    const plan = planFight('revision', 'repos', list, seeded(7));
    expect(plan.revision).toBe(true);
    expect([...plan.words].sort()).toEqual([...list].sort());
  });

  it('clavier : l’exercice de l’étape, jamais toute la liste', () => {
    const plan = planFight('clavier', 'repos', list, seeded(8));
    expect(plan.revision).toBe(false);
    expect(plan.words).toHaveLength(EXERCISE_LENGTH);
    expect(plan.words).not.toContain('motA');
  });

  it('clavier sur une étape de liste : repli sur la rangée de repos', () => {
    const keys = availableKeys('repos');
    const plan = planFight('clavier', 'mots', list, seeded(9));
    expect(plan.words.every((w) => [...w].every((c) => keys.has(c)))).toBe(true);
  });

  it('révision sans mot jouable : repli sur le clavier', () => {
    expect(planFight('revision', 'repos', [], seeded(10)).revision).toBe(false);
  });
});
