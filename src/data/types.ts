/**
 * Schémas des données locales. La version de référence est docs/data-contracts.md.
 * Toute évolution incompatible incrémente le schemaVersion correspondant.
 */

export type Difficulty = 'facile' | 'moyen' | 'difficile';

/** Modes d'affichage d'une liste de révision. */
export type DisplayMode = 'affiche' | 'cache-3s' | 'dictee';
/** Activité choisie à l'accueil : entraînement du clavier par étape, ou révision d'une liste (D-036). */
export type Activity = 'clavier' | 'revision' | 'verbes';
/** Temps de conjugaison pris en charge (D-038, D-040). D'autres temps s'ajouteront ici. */
export type Tense = 'futur-indicatif' | 'imparfait-indicatif';
/**
 * Affichage de la réponse d'un verbe (D-038) : modèle visible, modèle visible 3 s,
 * ou réponse à trouver (révélée au bout de 3 fautes, D-042).
 */
export type VerbMode = 'modele' | 'modele-3s' | 'a-trouver';

/** Identifiants des étapes de l'arbre de techniques (docs/progression.md). */
export type TechniqueId =
  | 'repos'
  | 'haute'
  | 'basse'
  | 'maj-accents'
  | 'chiffres'
  | 'mots'
  | 'phrases';

export interface Profile {
  schemaVersion: 1;
  displayName: string;
  createdAt: string; // ISO 8601
}

export interface ParentCode {
  algo: 'PBKDF2-SHA256';
  iterations: number;
  salt: string; // base64
  hash: string; // base64, jamais le code en clair
}

export interface Settings {
  schemaVersion: 1;
  difficulty: Difficulty;
  sessionMinutes: 5 | 10;
  proposePause: boolean;
  parentCode: ParentCode | null;
  /** Liste jouée par défaut, mémorisée entre deux visites. Absente = null. */
  defaultListId: string | null;
  /** Étape travaillée : celle qui reçoit les sessions. Absente = 'repos'. */
  trainingTechnique: TechniqueId;
  /** Bruitages du combat. Absent = true. */
  soundEnabled: boolean;
  /** Mode d'affichage préféré pour la partie, s'il fait partie des modes de la liste. Absent = null. */
  preferredMode: DisplayMode | null;
  /** Activité choisie à l'accueil. Absente = 'clavier'. */
  activity: Activity;
  /** Liste de verbes jouée par défaut. Absente = null. */
  defaultVerbListId: string | null;
  /** Mode préféré pour les verbes, s'il fait partie des modes de la liste. Absent = null. */
  preferredVerbMode: VerbMode | null;
  /** Temps préféré, s'il fait partie des temps de la liste. Absent = null. */
  preferredTense: Tense | null;
}

/** Liste de verbes à conjuguer (D-038), saisie par le parent, stockée en local. */
export interface VerbList {
  id: string;
  name: string;
  /** Temps travaillés (au moins un). */
  tenses: Tense[];
  /** Modes jouables (au moins un). */
  modes: VerbMode[];
  /** Verbes normalisés : « finir », « se laver », « s'amuser ». */
  verbs: string[];
  createdAt: string;
}

export interface SessionRecord {
  endedAt: string; // ISO 8601
  keystrokes: number;
  correct: number;
  precision: number; // 0..1
}

export interface TechniqueProgress {
  unlockedAt: string | null;
  sessions: SessionRecord[];
}

export interface Progression {
  schemaVersion: 1;
  techniques: Record<TechniqueId, TechniqueProgress>;
}

export interface BlockedWord {
  word: string;
  reason: 'parent' | 'auto';
  addedAt: string;
}

export interface BlockedWords {
  schemaVersion: 1;
  entries: BlockedWord[];
}

export interface RevisionList {
  id: string;
  name: string;
  /** Modes jouables (au moins un, dans l'ordre de DISPLAY_MODES). Ancien format : `displayMode` seul. */
  displayModes: DisplayMode[];
  words: string[];
  createdAt: string;
}

export interface RevisionLists {
  schemaVersion: 1;
  lists: RevisionList[];
}
