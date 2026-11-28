/**
 * Comparaison des caractères tapés et attendus (D-037). Règles pures.
 *
 * - Forme NFC : « ê » tapé (touche morte ^ puis e) ou collé sous forme décomposée
 *   (e + accent combinant) devient le même caractère unique.
 * - Apostrophes : la typographique ’ d'une liste se tape avec la touche ' du clavier.
 */

/** Forme canonique d'un texte pour la frappe : NFC, apostrophe droite. */
export function forTyping(text: string): string {
  return text.normalize('NFC').replace(/[’ʼ‘]/g, "'");
}

/**
 * Découpe un texte saisi en caractères à envoyer au moteur, un par un.
 * Les retours à la ligne et tabulations sont ignorés.
 */
export function typedChars(text: string): string[] {
  return [...forTyping(text)].filter((c) => c !== '\n' && c !== '\r' && c !== '\t');
}
