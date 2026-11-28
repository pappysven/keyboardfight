import type { BlockedWord, DisplayMode, RevisionList } from '../data/types';
import { normalizeWord } from './blocked-words';

/**
 * Listes de révision : règles pures. Le stockage est dans src/storage/revision-repo.ts.
 * Les modes d'affichage sont décrits dans docs/data-contracts.md.
 */

export const DISPLAY_MODES: readonly DisplayMode[] = ['affiche', 'cache-3s', 'dictee'];

export const DISPLAY_LABELS: Record<DisplayMode, string> = {
  affiche: 'Affiché',
  'cache-3s': 'Caché après 3 s',
  dictee: 'Dictée',
};

/** Délai avant de masquer le mot en mode « cache-3s ». */
export const HIDE_DELAY_MS = 3000;

/**
 * Ce que l'enfant voit du mot, `elapsedMs` après son apparition.
 * Renvoie null quand le mot est masqué.
 */
export function visibleWord(mode: DisplayMode, word: string, elapsedMs: number): string | null {
  switch (mode) {
    case 'affiche':
      return word;
    case 'cache-3s':
      return elapsedMs < HIDE_DELAY_MS ? word : null;
    case 'dictee':
      // Pas de source audio pour l'instant : le mot n'est jamais affiché.
      return null;
  }
}

/** Retire les mots bloqués d'une liste, sans toucher à la liste stockée. */
export function playableWords(words: readonly string[], blocked: readonly BlockedWord[]): string[] {
  const banned = new Set(blocked.map((b) => b.word));
  return words.filter((w) => !banned.has(w));
}

/**
 * Découpe la saisie du parent (retours à la ligne, virgules, points-virgules).
 * Renvoie les mots valides, normalisés et sans doublon, et les saisies refusées.
 */
export function parseWordsInput(text: string): { words: string[]; rejected: string[] } {
  const words: string[] = [];
  const rejected: string[] = [];
  for (const raw of text.split(/[\n,;]+/)) {
    if (raw.trim() === '') continue;
    const word = normalizeWord(raw);
    if (word === null) {
      rejected.push(raw.trim());
    } else if (!words.includes(word)) {
      words.push(word);
    }
  }
  return { words, rejected };
}

/** Ce que le parent saisit pour une liste (création ou modification). */
export interface ListInput {
  name: string;
  displayModes: DisplayMode[];
  words: string[];
}

/** Modes dédoublonnés, dans l'ordre de DISPLAY_MODES. */
export function normalizeModes(modes: readonly DisplayMode[]): DisplayMode[] {
  return DISPLAY_MODES.filter((m) => modes.includes(m));
}

export function createList(
  lists: readonly RevisionList[],
  input: ListInput & { id: string },
  now: string,
): RevisionList[] {
  return [...lists, { ...input, displayModes: normalizeModes(input.displayModes), createdAt: now }];
}

/** Remplace nom, modes et mots d'une liste ; l'identifiant et la date de création restent. */
export function updateList(lists: readonly RevisionList[], id: string, input: ListInput): RevisionList[] {
  return lists.map((l) =>
    l.id === id ? { ...l, name: input.name, displayModes: normalizeModes(input.displayModes), words: [...input.words] } : l,
  );
}

/**
 * Mode de la partie : le mode préféré s'il fait partie des modes de la liste,
 * sinon le premier mode de la liste ; sans liste, « affiché ».
 */
export function playMode(list: RevisionList | undefined, preferred: DisplayMode | null): DisplayMode {
  if (!list) return 'affiche';
  if (preferred !== null && list.displayModes.includes(preferred)) return preferred;
  return list.displayModes[0] ?? 'affiche';
}

export function removeList(lists: readonly RevisionList[], id: string): RevisionList[] {
  return lists.filter((l) => l.id !== id);
}

/** Libellé court des modes d'une liste : « Affiché / Dictée ». */
export function modesLabel(modes: readonly DisplayMode[]): string {
  return modes.map((m) => DISPLAY_LABELS[m]).join(' / ');
}
