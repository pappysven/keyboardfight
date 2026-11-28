/**
 * Ordre des mots d'une partie (D-033) : chaque mot une fois, dans un ordre tiré au sort.
 * Règles pures ; l'aléa est injecté pour des tests déterministes.
 */

/** Renvoie un nombre dans [0, 1[, comme Math.random. */
export type Rng = () => number;

/**
 * Mélange de Fisher-Yates. Ne modifie pas l'entrée.
 * Si `avoidFirst` est donné et que la liste a au moins deux mots différents,
 * le premier mot du résultat n'est jamais `avoidFirst`.
 */
export function shuffleWords(
  words: readonly string[],
  rng: Rng,
  avoidFirst: string | null = null,
): string[] {
  const out = [...words];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) continue;
    out[i] = b;
    out[j] = a;
  }
  if (avoidFirst !== null && out[0] === avoidFirst) {
    // Échange le premier mot avec le premier mot différent qui suit.
    const k = out.findIndex((w) => w !== avoidFirst);
    const first = out[0];
    const other = out[k];
    if (k > 0 && first !== undefined && other !== undefined) {
      out[0] = other;
      out[k] = first;
    }
  }
  return out;
}

let lastFirstWord: string | null = null;

/** Premier mot du combat précédent, gardé en mémoire de la visite seulement. */
export function getLastFirstWord(): string | null {
  return lastFirstWord;
}

export function setLastFirstWord(word: string | null): void {
  lastFirstWord = word;
}
