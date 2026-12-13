import { h } from './dom';
import { typedChars } from '../game/typing';

/**
 * Capture de la frappe par un champ de saisie invisible (D-037).
 *
 * Lire `keydown` ne suffit pas pour les accents à deux touches (^ puis e) : selon le
 * navigateur, l'événement porte « Dead », « e » ou « ê ». On lit donc le texte
 * réellement inséré dans un champ, comme un éditeur de texte :
 * - pendant une composition (touche morte en attente), on attend ;
 * - à chaque saisie terminée, on prend le contenu du champ, on l'envoie caractère par
 *   caractère, puis on vide le champ. Vider après lecture évite tout doublon entre
 *   `compositionend` et `input`, qui arrivent dans un ordre différent selon le navigateur.
 */
export interface TypingCapture {
  el: HTMLInputElement;
  focus(): void;
  /**
   * Focus donné pendant un toucher (iPad) : Safari n'ouvre le clavier à l'écran que dans ce
   * cas, et pas si le champ a déjà le focus (donné plus tôt sans toucher). On le retire
   * d'abord pour que le nouveau focus ouvre bien le clavier (D-041).
   */
  focusFromTouch(): void;
  destroy(): void;
}

export function createTypingCapture(onChar: (char: string) => void): TypingCapture {
  const el = h('input', {
    className: 'typing-capture',
    type: 'text',
    autocomplete: 'off',
    autocapitalize: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    'aria-label': 'Zone de frappe',
    inputmode: 'text',
  });
  let composing = false;
  let active = true;

  function flush(): void {
    if (composing) return;
    const text = el.value;
    if (text === '') return;
    el.value = '';
    for (const c of typedChars(text)) onChar(c);
  }

  const onCompositionStart = (): void => {
    composing = true;
  };
  const onCompositionEnd = (): void => {
    composing = false;
    flush();
  };
  const onInput = (event: Event): void => {
    // Pendant une composition, le champ contient le caractère provisoire (« ^ ») : on attend.
    if ((event as InputEvent).isComposing) return;
    flush();
  };
  const onKeydown = (event: KeyboardEvent): void => {
    // Entrée ne doit rien soumettre ; les raccourcis (Cmd, Ctrl) restent au navigateur.
    if (event.key === 'Enter') event.preventDefault();
  };
  const onBlur = (): void => {
    // Garde la frappe dans le champ si l'enfant clique dans l'arène.
    window.setTimeout(() => {
      if (active && document.activeElement === document.body) el.focus({ preventScroll: true });
    }, 0);
  };
  /** Une touche frappée alors que le focus est ailleurs (après un clic) : on le récupère. */
  const onWindowKeydown = (event: KeyboardEvent): void => {
    if (!active || document.activeElement === el) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key.length === 1 || event.key === 'Dead') {
      const target = event.target as HTMLElement | null;
      // Pas de vol de focus depuis un autre champ de saisie.
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      el.focus({ preventScroll: true });
    }
  };

  el.addEventListener('compositionstart', onCompositionStart);
  el.addEventListener('compositionend', onCompositionEnd);
  el.addEventListener('input', onInput);
  el.addEventListener('keydown', onKeydown);
  el.addEventListener('blur', onBlur);
  window.addEventListener('keydown', onWindowKeydown, true);

  return {
    el,
    focus: () => el.focus({ preventScroll: true }),
    focusFromTouch: () => {
      if (document.activeElement === el) el.blur();
      el.focus({ preventScroll: true });
    },
    destroy: () => {
      active = false;
      el.removeEventListener('compositionstart', onCompositionStart);
      el.removeEventListener('compositionend', onCompositionEnd);
      el.removeEventListener('input', onInput);
      el.removeEventListener('keydown', onKeydown);
      el.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onWindowKeydown, true);
    },
  };
}
