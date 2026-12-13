import type { Activity, Difficulty, DisplayMode, Tense, VerbMode, ParentCode, Settings, TechniqueId } from '../data/types';
import { TECHNIQUE_IDS } from '../game/progression';
import type { Store } from './store';

/** Clé de stockage : kf.settings (docs/data-contracts.md). */
export const SETTINGS_KEY = 'settings';

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  difficulty: 'facile',
  sessionMinutes: 5,
  proposePause: true,
  parentCode: null,
  defaultListId: null,
  trainingTechnique: 'repos',
  soundEnabled: true,
  preferredMode: null,
  activity: 'clavier',
  defaultVerbListId: null,
  preferredVerbMode: null,
  preferredTense: null,
};

const ACTIVITIES: readonly Activity[] = ['clavier', 'revision', 'verbes'];
const VERB_MODES: readonly VerbMode[] = ['modele', 'modele-3s', 'a-trouver'];
const TENSE_IDS: readonly Tense[] = ['futur-indicatif', 'imparfait-indicatif'];

const PLAY_MODES: readonly DisplayMode[] = ['affiche', 'cache-3s', 'dictee'];

const DIFFICULTIES: readonly Difficulty[] = ['facile', 'moyen', 'difficile'];

function fail(path: string): never {
  throw new Error(`réglages invalides : ${path}`);
}

function parseParentCode(value: unknown): ParentCode | null {
  if (value === null) return null;
  if (typeof value !== 'object' || value === null) fail('parentCode');
  const p = value as Record<string, unknown>;
  if (p.algo !== 'PBKDF2-SHA256') fail('parentCode.algo');
  if (typeof p.iterations !== 'number' || !Number.isInteger(p.iterations) || p.iterations < 1) {
    fail('parentCode.iterations');
  }
  if (typeof p.salt !== 'string' || typeof p.hash !== 'string') fail('parentCode.salt/hash');
  return { algo: 'PBKDF2-SHA256', iterations: p.iterations, salt: p.salt as string, hash: p.hash as string };
}

function parseTechniqueId(value: unknown): TechniqueId {
  if (value === undefined) return 'repos';
  if (!TECHNIQUE_IDS.includes(value as TechniqueId)) fail('trainingTechnique');
  return value as TechniqueId;
}

/** Valide les données brutes (sans l'enveloppe) et les renvoie typées. */
export function parseSettings(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) fail('data');
  const s = raw as Record<string, unknown>;
  if (!DIFFICULTIES.includes(s.difficulty as Difficulty)) fail('difficulty');
  if (s.sessionMinutes !== 5 && s.sessionMinutes !== 10) fail('sessionMinutes');
  if (typeof s.proposePause !== 'boolean') fail('proposePause');
  if (s.defaultListId !== undefined && s.defaultListId !== null && typeof s.defaultListId !== 'string') {
    fail('defaultListId');
  }
  return {
    schemaVersion: 1,
    difficulty: s.difficulty as Difficulty,
    sessionMinutes: s.sessionMinutes,
    proposePause: s.proposePause,
    parentCode: parseParentCode(s.parentCode),
    // Champ ajouté après coup : absent dans les données anciennes, donc null.
    defaultListId: typeof s.defaultListId === 'string' ? s.defaultListId : null,
    trainingTechnique: parseTechniqueId(s.trainingTechnique),
    soundEnabled: typeof s.soundEnabled === 'boolean' ? s.soundEnabled : true,
    // Ajout compatible (D-035) : absent ou inconnu = null.
    preferredMode: PLAY_MODES.includes(s.preferredMode as DisplayMode) ? (s.preferredMode as DisplayMode) : null,
    // Ajout compatible (D-036) : absent ou inconnu = 'clavier'.
    activity: ACTIVITIES.includes(s.activity as Activity) ? (s.activity as Activity) : 'clavier',
    // Ajouts compatibles (D-038).
    defaultVerbListId: typeof s.defaultVerbListId === 'string' ? s.defaultVerbListId : null,
    preferredVerbMode: VERB_MODES.includes(s.preferredVerbMode as VerbMode) ? (s.preferredVerbMode as VerbMode) : null,
    preferredTense: TENSE_IDS.includes(s.preferredTense as Tense) ? (s.preferredTense as Tense) : null,
  };
}

export function loadSettings(store: Store): Settings {
  return store.read(SETTINGS_KEY, parseSettings) ?? DEFAULT_SETTINGS;
}

export function saveSettings(store: Store, settings: Settings): boolean {
  return store.write(SETTINGS_KEY, {
    difficulty: settings.difficulty,
    sessionMinutes: settings.sessionMinutes,
    proposePause: settings.proposePause,
    parentCode: settings.parentCode,
    defaultListId: settings.defaultListId,
    trainingTechnique: settings.trainingTechnique,
    soundEnabled: settings.soundEnabled,
    preferredMode: settings.preferredMode,
    activity: settings.activity,
    defaultVerbListId: settings.defaultVerbListId,
    preferredVerbMode: settings.preferredVerbMode,
    preferredTense: settings.preferredTense,
  });
}
