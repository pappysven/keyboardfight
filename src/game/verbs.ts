import type { BlockedWord, Difficulty, Tense, VerbList, VerbMode } from '../data/types';
import { conjugateAll, parseVerb, personsFor, subjectPronoun, TENSES, type ParsedVerb, type Person } from './conjugation';
import { HIDE_DELAY_MS } from './revision';
import type { Rng } from './word-order';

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

/** Une consigne du combat : « tu · finir », à taper « finiras » (ou une variante admise). */
export interface VerbItem {
  prompt: string;
  /** Orthographe traditionnelle, affichée quand la réponse est montrée. */
  target: string;
  /** Toutes les orthographes acceptées, `target` en premier (D-039). */
  alternatives: string[];
  /** Infinitif, pour éviter deux fois de suite le même verbe. */
  verb: string;
}

/** Nombre de consignes d'une partie de conjugaison (au plus le nombre de couples verbe × personne). */
export const VERB_ROUND_LENGTH = 12;

/**
 * Partie de conjugaison (D-039) : VERB_ROUND_LENGTH consignes tirées parmi tous les couples
 * verbe × personne. Chaque verbe passe au moins une fois (si la liste n'est pas plus longue
 * que la partie) ; un verbe peut revenir avec une autre personne, jamais deux fois de suite
 * quand c'est possible. Les verbes bloqués par le parent sont retirés.
 */
export function buildVerbItems(
  list: VerbList,
  tense: Tense,
  blocked: readonly BlockedWord[],
  rng: Rng,
  length: number = VERB_ROUND_LENGTH,
): VerbItem[] {
  const banned = new Set(blocked.map((b) => b.word));
  const verbs = list.verbs
    .map((v) => parseVerb(v))
    .filter((v): v is ParsedVerb => v !== null && !banned.has(v.infinitive) && !banned.has(v.text));
  const pairs: { verb: ParsedVerb; person: Person }[] = [];
  for (const verb of verbs) for (const person of personsFor(verb)) pairs.push({ verb, person });
  const count = Math.min(length, pairs.length);
  const pick = (i: number): void => {
    const [p] = pairs.splice(i, 1);
    if (p) chosen.push(p);
  };
  const chosen: { verb: ParsedVerb; person: Person }[] = [];
  // 1) chaque verbe une fois, avec une personne au hasard
  for (const verb of shuffleList(verbs, rng)) {
    if (chosen.length >= count) break;
    const options = pairs.map((p, i) => ({ p, i })).filter(({ p }) => p.verb.text === verb.text);
    const option = options[Math.floor(rng() * options.length)];
    if (option) pick(option.i);
  }
  // 2) compléter au hasard parmi les couples restants
  while (chosen.length < count && pairs.length > 0) pick(Math.floor(rng() * pairs.length));
  // 3) ordre tiré au sort, en évitant deux fois de suite le même verbe quand c'est possible
  const pool = shuffleList(chosen, rng);
  const ordered: typeof chosen = [];
  while (pool.length > 0) {
    const last = ordered[ordered.length - 1];
    const i = pool.findIndex((p) => p.verb.text !== last?.verb.text);
    if (i < 0) {
      // Il ne reste que ce verbe : on l'insère plus tôt, entre deux verbes différents.
      const item = pool.shift();
      if (!item) break;
      const at = ordered.findIndex(
        (x, k) => x.verb.text !== item.verb.text && (ordered[k - 1]?.verb.text ?? '') !== item.verb.text,
      );
      if (at >= 0) ordered.splice(at, 0, item);
      else ordered.push(item);
      continue;
    }
    const [next] = pool.splice(i, 1);
    if (next) ordered.push(next);
  }
  return ordered.map(({ verb, person }) => {
    const alternatives = conjugateAll(verb, tense, person);
    return {
      prompt: `${subjectPronoun(verb, person, rng)} · ${verb.text}`,
      target: alternatives[0] ?? verb.infinitive,
      alternatives,
      verb: verb.text,
    };
  });
}

function shuffleList<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) continue;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

/**
 * Délai pour taper une réponse (D-039), selon la difficulté : aucun en facile, puis de plus en
 * plus court. Proportionnel à la longueur de la réponse. Null = pas de délai.
 */
export function answerDelayMs(difficulty: Difficulty, answerLength: number): number | null {
  switch (difficulty) {
    case 'facile':
      return null;
    case 'moyen':
      return 5000 + 1200 * answerLength;
    case 'difficile':
      return 3000 + 700 * answerLength;
  }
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
