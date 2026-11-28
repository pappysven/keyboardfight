import type { Activity, TechniqueId } from '../data/types';
import { PREREQUISITES } from './progression';
import { shuffleWords, type Rng } from './word-order';

/**
 * Contenu d'un combat selon l'étape travaillée (D-034, provisoire).
 * Règles pures ; l'aléa est injecté pour des tests déterministes.
 */

/** Touches propres à chaque étape, en AZERTY Mac (docs/progression.md). */
export const TECHNIQUE_KEYS: Record<TechniqueId, readonly string[]> = {
  repos: [...'qsdfjklm'],
  haute: [...'azertyuiop'],
  basse: [...'wxcvbn,;'],
  // Pas de majuscules accentuées : sur AZERTY Mac, Maj + é donne « 2 ».
  'maj-accents': [...'QSDFJKLMAZERTYUIOPWXCVBN', ...'éèàç'],
  chiffres: [...'0123456789'],
  mots: [],
  phrases: [],
};

/** Étapes dont le contenu vient des listes de révision. */
export const LIST_TECHNIQUES: readonly TechniqueId[] = ['mots', 'phrases'];

/** Nombre d'éléments d'un exercice généré (une session de 5 à 10 min). */
export const EXERCISE_LENGTH = 15;
/** Part maximale de mots de la liste dans un exercice généré. */
export const LIST_WORD_SHARE = 0.4;
/** Part des touches propres à l'étape dans un groupe généré (le reste : touches déjà vues). */
export const FOCUS_SHARE = 0.7;

export function usesLists(technique: TechniqueId): boolean {
  return LIST_TECHNIQUES.includes(technique);
}

/** Toutes les étapes à remonter : l'étape et ses prérequis, récursivement. */
function lineage(technique: TechniqueId): TechniqueId[] {
  const seen = new Set<TechniqueId>();
  const visit = (id: TechniqueId): void => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const p of PREREQUISITES[id]) visit(p);
  };
  visit(technique);
  return [...seen];
}

/** Touches déjà travaillées à cette étape : les siennes et celles de ses prérequis. */
export function availableKeys(technique: TechniqueId): Set<string> {
  const keys = new Set<string>();
  for (const id of lineage(technique)) for (const k of TECHNIQUE_KEYS[id]) keys.add(k);
  return keys;
}

/** Libellé court des touches propres à l'étape, pour l'accueil. Vide pour mots et phrases. */
export function keysLabel(technique: TechniqueId): string {
  switch (technique) {
    case 'maj-accents':
      return 'Majuscules (Maj + lettre) · é è à ç';
    case 'chiffres':
      return '0 à 9 (avec Maj)';
    default:
      return TECHNIQUE_KEYS[technique].map((k) => k.toUpperCase()).join(' ');
  }
}

function pick<T>(items: readonly T[], rng: Rng): T | undefined {
  return items[Math.floor(rng() * items.length)];
}

/** Un groupe de 2 à 4 touches, surtout celles de l'étape, sans 3 fois la même d'affilée. */
export function generateGroup(technique: TechniqueId, rng: Rng): string {
  const focus = TECHNIQUE_KEYS[technique];
  const known = [...availableKeys(technique)].filter(
    (k) => !focus.includes(k) && k.toLowerCase() === k, // déjà vues, en minuscule
  );
  const length = 2 + Math.floor(rng() * 3);
  let out = '';
  for (let i = 0; i < length; i++) {
    const useFocus = known.length === 0 || i === 0 || rng() < FOCUS_SHARE;
    let key = pick(useFocus ? focus : known, rng) ?? '';
    if (out.length >= 2 && out.endsWith(key + key)) {
      key = pick(focus.filter((k) => k !== key), rng) ?? key;
    }
    // Majuscule : seulement en tête de groupe, comme dans un mot.
    if (i > 0) key = key.toLowerCase();
    out += key;
  }
  return out;
}

/** Mots de la liste qui n'utilisent que des touches déjà travaillées. */
export function compatibleWords(words: readonly string[], technique: TechniqueId): string[] {
  const keys = availableKeys(technique);
  return words.filter((w) => w.length > 0 && [...w].every((c) => keys.has(c)));
}

/**
 * Exercice d'un combat. Pour mots et phrases : les mots jouables de la liste, chacun une fois,
 * dans un ordre tiré au sort. Pour les autres étapes : des groupes générés, complétés par
 * les mots de la liste compatibles (au plus LIST_WORD_SHARE), mélangés.
 * `playable` = mots de la liste déjà débarrassés des mots bloqués.
 */
export function buildExercise(
  technique: TechniqueId,
  playable: readonly string[],
  rng: Rng,
  avoidFirst: string | null = null,
): string[] {
  if (usesLists(technique)) return shuffleWords(playable, rng, avoidFirst);
  const fromList = shuffleWords(compatibleWords(playable, technique), rng).slice(
    0,
    Math.floor(EXERCISE_LENGTH * LIST_WORD_SHARE),
  );
  const generated: string[] = [];
  while (generated.length + fromList.length < EXERCISE_LENGTH) {
    generated.push(generateGroup(technique, rng));
  }
  return shuffleWords([...fromList, ...generated], rng, avoidFirst);
}

/** Étapes proposées dans l'entraînement du clavier : celles qui ont des touches propres (D-036). */
export function isKeyTechnique(technique: TechniqueId): boolean {
  return !usesLists(technique);
}

export interface FightPlan {
  /** Éléments à taper, chacun une fois, déjà mélangés. Vide : mot de démonstration. */
  words: string[];
  /** Vrai pour une révision de liste : modes d'affichage appliqués, session non comptée dans l'arbre. */
  revision: boolean;
}

/**
 * Contenu d'un combat selon l'activité choisie à l'accueil (D-036).
 * Révision : les mots jouables de la liste, chacun une fois, mélangés, sans condition de progression.
 * Clavier (ou révision sans mot jouable) : l'exercice de l'étape de touches.
 */
export function planFight(
  activity: Activity,
  technique: TechniqueId,
  playable: readonly string[],
  rng: Rng,
  avoidFirst: string | null = null,
): FightPlan {
  if (activity === 'revision' && playable.length > 0) {
    return { words: shuffleWords(playable, rng, avoidFirst), revision: true };
  }
  const keyStep = isKeyTechnique(technique) ? technique : 'repos';
  return { words: buildExercise(keyStep, playable, rng, avoidFirst), revision: false };
}
