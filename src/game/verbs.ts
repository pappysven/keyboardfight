import type { BlockedWord, Tense, VerbList, VerbMode } from '../data/types';
import { conjugate, parseVerb, personsFor, subjectPronoun, TENSES, type Person } from './conjugation';
import { HIDE_DELAY_MS } from './revision';
import { shuffleWords, type Rng } from './word-order';

/**
 * Listes de verbes à conjuguer (D-038) : règles pures.
 * Le stockage est dans src/storage/verb-repo.ts.
 */

export const VERB_MODES: readonly VerbMode[] = ['modele', 'modele-3s', 'a-trouver'];

export const VERB_MODE_LABELS: Record<VerbMode, string> = {
  modele: 'Réponse affichée',
  'modele-3s': 'Réponse affichée 3 s',
  'a-trouver': 'Réponse à trouver',
};

/** Ce que le parent saisit pour une liste de verbes. */
export interface VerbListInput {
  name: string;
  tenses: Tense[];
  modes: VerbMode[];
  verbs: string[];
}

function inOrder<T>(values: readonly T[], reference: readonly T[]): T[] {
  return reference.filter((x) => values.includes(x));
}

export function createVerbList(
  lists: readonly VerbList[],
  input: VerbListInput & { id: string },
  now: string,
): VerbList[] {
  return [
    ...lists,
    { ...input, tenses: inOrder(input.tenses, TENSES), modes: inOrder(input.modes, VERB_MODES), createdAt: now },
  ];
}

export function updateVerbList(lists: readonly VerbList[], id: string, input: VerbListInput): VerbList[] {
  return lists.map((l) =>
    l.id === id
      ? {
          ...l,
          name: input.name,
          tenses: inOrder(input.tenses, TENSES),
          modes: inOrder(input.modes, VERB_MODES),
          verbs: [...input.verbs],
        }
      : l,
  );
}

export function removeVerbList(lists: readonly VerbList[], id: string): VerbList[] {
  return lists.filter((l) => l.id !== id);
}

/** Liste de verbes à jouer : la par défaut si elle existe, sinon la première. */
export function activeVerbList(lists: readonly VerbList[], defaultId: string | null): VerbList | undefined {
  return lists.find((l) => l.id === defaultId) ?? lists[0];
}

/** Mode de la partie : le préféré s'il est proposé par la liste, sinon son premier mode. */
export function verbPlayMode(list: VerbList | undefined, preferred: VerbMode | null): VerbMode {
  if (!list) return 'modele';
  if (preferred !== null && list.modes.includes(preferred)) return preferred;
  return list.modes[0] ?? 'modele';
}

/** Temps de la partie : le préféré s'il est proposé par la liste, sinon son premier temps. */
export function verbPlayTense(list: VerbList | undefined, preferred: Tense | null): Tense {
  if (!list) return 'futur-indicatif';
  if (preferred !== null && list.tenses.includes(preferred)) return preferred;
  return list.tenses[0] ?? 'futur-indicatif';
}

/** Une consigne du combat : « tu · finir », à taper « finiras ». */
export interface VerbItem {
  prompt: string;
  target: string;
}

/**
 * Partie de conjugaison : chaque verbe de la liste une fois, dans un ordre tiré au sort,
 * avec une personne tirée au sort (les personnes tournent pour varier). Les verbes bloqués
 * par le parent (infinitif dans la liste des mots bloqués) sont retirés.
 */
export function buildVerbItems(
  list: VerbList,
  tense: Tense,
  blocked: readonly BlockedWord[],
  rng: Rng,
): VerbItem[] {
  const banned = new Set(blocked.map((b) => b.word));
  const verbs = shuffleWords(
    list.verbs.filter((v) => {
      const parsed = parseVerb(v);
      return parsed !== null && !banned.has(parsed.infinitive) && !banned.has(parsed.text);
    }),
    rng,
  );
  // Personnes en rotation mélangée : pas toujours « je ».
  let deck: Person[] = [];
  const items: VerbItem[] = [];
  for (const text of verbs) {
    const verb = parseVerb(text);
    if (!verb) continue;
    const allowed = personsFor(verb);
    if (deck.length === 0) deck = shuffleWords([0, 1, 2, 3, 4, 5].map(String), rng).map(Number) as Person[];
    const index = deck.findIndex((p) => allowed.includes(p));
    const person: Person = index >= 0 ? (deck.splice(index, 1)[0] ?? 2) : (allowed[0] ?? 2);
    items.push({
      prompt: `${subjectPronoun(verb, person, rng)} · ${verb.text}`,
      target: conjugate(verb, tense, person),
    });
  }
  return items;
}

/**
 * Ce que l'enfant voit de la réponse restant à taper, `elapsedMs` après la consigne.
 * Null = masquée. En « à trouver », la réponse est révélée après une faute sur ce verbe,
 * pour qu'il recopie la bonne forme plutôt que de rester bloqué.
 */
export function visibleAnswer(mode: VerbMode, rest: string, elapsedMs: number, errors: number): string | null {
  switch (mode) {
    case 'modele':
      return rest;
    case 'modele-3s':
      return elapsedMs < HIDE_DELAY_MS || errors > 0 ? rest : null;
    case 'a-trouver':
      return errors > 0 ? rest : null;
  }
}

/** Libellé court des modes d'une liste. */
export function verbModesLabel(modes: readonly VerbMode[]): string {
  return modes.map((m) => VERB_MODE_LABELS[m]).join(' / ');
}
