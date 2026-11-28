import type { Tense, VerbList, VerbMode } from '../data/types';
import { parseVerb, TENSES } from '../game/conjugation';
import { VERB_MODES } from '../game/verbs';
import type { Store } from './store';

/** Clé de stockage : kf.verb-lists (docs/data-contracts.md, D-038). */
export const VERB_KEY = 'verb-lists';

function fail(path: string): never {
  throw new Error(`listes de verbes invalides : ${path}`);
}

/** Valeurs dédoublonnées, dans l'ordre de référence ; au moins une. */
function subset<T extends string>(raw: unknown, allowed: readonly T[], path: string): T[] {
  if (!Array.isArray(raw) || raw.length === 0 || !raw.every((x) => allowed.includes(x as T))) fail(path);
  return allowed.filter((x) => (raw as unknown[]).includes(x));
}

export function parseVerbLists(raw: unknown): VerbList[] {
  if (typeof raw !== 'object' || raw === null) fail('data');
  const lists = (raw as { lists?: unknown }).lists;
  if (!Array.isArray(lists)) fail('lists');
  return lists.map((item, i) => {
    const l = item as Record<string, unknown>;
    if (typeof l.id !== 'string' || typeof l.name !== 'string') fail(`lists[${i}]`);
    if (typeof l.createdAt !== 'string') fail(`lists[${i}].createdAt`);
    if (!Array.isArray(l.verbs) || !l.verbs.every((v) => typeof v === 'string')) fail(`lists[${i}].verbs`);
    // Un verbe devenu illisible (règle changée) est ignoré plutôt que de perdre la liste.
    const verbs = (l.verbs as string[]).map((v) => parseVerb(v)?.text).filter((v): v is string => v !== undefined);
    return {
      id: l.id as string,
      name: l.name as string,
      tenses: subset<Tense>(l.tenses, TENSES, `lists[${i}].tenses`),
      modes: subset<VerbMode>(l.modes, VERB_MODES, `lists[${i}].modes`),
      verbs,
      createdAt: l.createdAt as string,
    };
  });
}

export function loadVerbLists(store: Store): VerbList[] {
  return store.read(VERB_KEY, parseVerbLists) ?? [];
}

export function saveVerbLists(store: Store, lists: VerbList[]): boolean {
  return store.write(VERB_KEY, { lists });
}
