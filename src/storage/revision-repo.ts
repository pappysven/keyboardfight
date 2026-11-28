import type { DisplayMode, RevisionList } from '../data/types';
import type { Store } from './store';

/** Clé de stockage : kf.revision-lists (docs/data-contracts.md). */
export const REVISION_KEY = 'revision-lists';

const MODES: readonly DisplayMode[] = ['affiche', 'cache-3s', 'dictee'];

/**
 * Modes jouables d'une liste. Accepte l'ancien format (`displayMode` seul, avant D-035)
 * et le nouveau (`displayModes`, au moins un). Renvoie les modes dédoublonnés, dans l'ordre de MODES.
 */
function parseModes(l: Record<string, unknown>, i: number): DisplayMode[] {
  const raw: unknown[] = Array.isArray(l.displayModes)
    ? l.displayModes
    : l.displayMode !== undefined
      ? [l.displayMode]
      : [];
  if (raw.length === 0 || !raw.every((m) => MODES.includes(m as DisplayMode))) {
    throw new Error(`listes invalides : lists[${i}].displayModes`);
  }
  return MODES.filter((m) => raw.includes(m));
}

export function parseRevisionLists(raw: unknown): RevisionList[] {
  if (typeof raw !== 'object' || raw === null) throw new Error('listes invalides');
  const lists = (raw as { lists?: unknown }).lists;
  if (!Array.isArray(lists)) throw new Error('listes invalides : lists');
  return lists.map((item, i) => {
    const l = item as Record<string, unknown>;
    if (typeof l.id !== 'string' || typeof l.name !== 'string') throw new Error(`listes invalides : lists[${i}]`);
    const modes = parseModes(l, i);
    if (!Array.isArray(l.words) || !l.words.every((w) => typeof w === 'string')) {
      throw new Error(`listes invalides : lists[${i}].words`);
    }
    if (typeof l.createdAt !== 'string') throw new Error(`listes invalides : lists[${i}].createdAt`);
    return {
      id: l.id,
      name: l.name,
      displayModes: modes,
      words: l.words as string[],
      createdAt: l.createdAt,
    };
  });
}

export function loadRevisionLists(store: Store): RevisionList[] {
  return store.read(REVISION_KEY, parseRevisionLists) ?? [];
}

export function saveRevisionLists(store: Store, lists: RevisionList[]): boolean {
  return store.write(REVISION_KEY, { lists });
}
