import { describe, expect, it } from 'vitest';
import { forTyping, typedChars } from './typing';
import { normalizeWord } from './blocked-words';

const DECOMPOSED_E_CIRC = 'ê'; // e + accent circonflexe combinant
const COMPOSED_E_CIRC = 'ê'; // ê

describe('frappe des accents', () => {
  it('un accent décomposé devient un seul caractère', () => {
    expect(forTyping(DECOMPOSED_E_CIRC)).toBe(COMPOSED_E_CIRC);
    expect(typedChars(`t${DECOMPOSED_E_CIRC}te`)).toEqual(['t', COMPOSED_E_CIRC, 't', 'e']);
  });

  it('l’apostrophe typographique se tape avec la touche apostrophe', () => {
    expect(forTyping('l’abc')).toBe("l'abc");
  });

  it('ignore retours à la ligne et tabulations', () => {
    expect(typedChars('a\nb\tc')).toEqual(['a', 'b', 'c']);
  });

  it('un mot de liste collé sous forme décomposée est accepté et recomposé', () => {
    expect(normalizeWord(`m${DECOMPOSED_E_CIRC}mA`)).toBe(`m${COMPOSED_E_CIRC}ma`);
  });
});
