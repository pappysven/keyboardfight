/**
 * L'adversaire : vie propre (D-029, D-033).
 * Avec une liste, sa vie vaut le nombre de bonnes touches nécessaires pour taper
 * toute la liste : il tombe exactement sur la dernière lettre du dernier mot.
 */

/** Vie de l'adversaire sans liste (mot de démonstration). */
export const DEMO_ENEMY_HP = 20;

/**
 * Vie de l'adversaire pour une partie : une bonne touche par caractère de chaque mot,
 * comptée comme le moteur de combat (`target.length`). Sans mot, la vie de démonstration.
 */
export function enemyMaxHp(words: readonly string[]): number {
  const total = words.reduce((sum, w) => sum + w.length, 0);
  return total > 0 ? total : DEMO_ENEMY_HP;
}

/** Chaque bonne touche retire 1 point, sans passer sous zéro. Une faute n'en rend jamais. */
export function enemyAfterHit(hp: number): number {
  return Math.max(0, hp - 1);
}

/** Issue d'un combat, transmise à l'écran de résultat. */
export type CombatOutcome = 'victory' | 'child-defeat' | 'stopped';
