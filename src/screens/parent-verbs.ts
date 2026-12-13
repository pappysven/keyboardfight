import { h } from '../app/dom';
import type { Tense, VerbList, VerbMode } from '../data/types';
import { conjugate, parseVerb, parseVerbsInput, TENSE_LABELS, TENSES } from '../game/conjugation';
import {
  createVerbList,
  removeVerbList,
  updateVerbList,
  VERB_MODE_LABELS,
  VERB_MODES,
  verbModesLabel,
} from '../game/verbs';
import { loadVerbLists, saveVerbLists } from '../storage/verb-repo';
import type { Store } from '../storage/store';

/**
 * Espace parent : listes de verbes à conjuguer (D-038).
 * Même fonctionnement que les listes de mots : créer, modifier, supprimer ;
 * temps et modes à cocher (au moins un de chaque).
 */
export interface VerbSectionContext {
  store: Store;
  root: HTMLElement;
  /** Affiche un message (erreur ou confirmation) et redessine l'écran. */
  report(message: { error?: string; notice?: string }): void;
  rerender(): void;
}

export function createVerbSection(ctx: VerbSectionContext): { view(): HTMLElement } {
  let lists: VerbList[] = loadVerbLists(ctx.store);
  let editingId: string | null = null;
  let formName = '';
  let formVerbs = '';
  let formTenses: Tense[] = ['futur-indicatif'];
  let formModes: VerbMode[] = ['modele'];

  function reset(): void {
    editingId = null;
    formName = '';
    formVerbs = '';
    formTenses = ['futur-indicatif'];
    formModes = ['modele'];
  }

  /** Bascule d'une valeur dans un ensemble qui doit garder au moins un élément. */
  function toggle<T>(values: T[], value: T, reference: readonly T[], what: string): T[] | null {
    if (values.includes(value)) {
      if (values.length === 1) {
        ctx.report({ error: `Garde au moins un ${what}.` });
        return null;
      }
      return values.filter((x) => x !== value);
    }
    return reference.filter((x) => x === value || values.includes(x));
  }

  function chipRow<T extends string>(
    reference: readonly T[],
    selected: readonly T[],
    labels: Record<T, string>,
    onToggle: (value: T) => void,
  ): HTMLElement {
    return h(
      'div',
      { className: 'chips' },
      ...reference.map((value) =>
        h(
          'button',
          {
            type: 'button',
            className: 'btn btn--small',
            'aria-pressed': String(selected.includes(value)),
            onClick: () => onToggle(value),
          },
          labels[value],
        ),
      ),
    );
  }

  /** Aperçu « je » de quelques verbes, à chaque temps de la liste, pour vérifier la conjugaison calculée. */
  function preview(list: VerbList): string {
    const shown = list.verbs.slice(0, 4).map((text) => {
      const verb = parseVerb(text);
      return verb ? `${verb.text} → ${list.tenses.map((t) => conjugate(verb, t, 0)).join(' / ')}` : text;
    });
    return shown.join(' · ') + (list.verbs.length > 4 ? ' …' : '');
  }

  function view(): HTMLElement {
    const name = h('input', {
      className: 'input',
      type: 'text',
      autocomplete: 'off',
      'aria-label': 'Nom de la liste de verbes',
      maxlength: '60',
    });
    name.value = formName;
    name.addEventListener('input', () => {
      formName = name.value;
    });
    const verbs = h('textarea', {
      className: 'input input--area',
      rows: '5',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-label': 'Verbes à l’infinitif, un par ligne',
    });
    verbs.value = formVerbs;
    verbs.addEventListener('input', () => {
      formVerbs = verbs.value;
    });

    return h(
      'section',
      { className: 'panel-section', 'aria-labelledby': 'h-verbs' },
      h('h2', { className: 'section-title', id: 'h-verbs' }, 'Listes de verbes'),
      h(
        'form',
        {
          className: 'form',
          onSubmit: (e: Event) => {
            e.preventDefault();
            const parsed = parseVerbsInput(verbs.value);
            const title = name.value.trim();
            if (title === '') {
              ctx.report({ error: 'Donne un nom à la liste.' });
              return;
            }
            if (parsed.verbs.length === 0) {
              ctx.report({ error: 'Aucun verbe reconnu (infinitif : aimer, finir, prendre, se laver…).' });
              return;
            }
            const input = { name: title, tenses: formTenses, modes: formModes, verbs: parsed.verbs };
            const done = editingId !== null ? 'Liste de verbes modifiée.' : 'Liste de verbes créée.';
            lists =
              editingId !== null
                ? updateVerbList(lists, editingId, input)
                : createVerbList(lists, { id: `v-${Date.now().toString(36)}`, ...input }, new Date().toISOString());
            saveVerbLists(ctx.store, lists);
            reset();
            ctx.report({
              notice:
                parsed.rejected.length > 0
                  ? `${done} Non reconnu(s) : ${parsed.rejected.join(', ')}.`
                  : done,
            });
          },
        },
        editingId !== null
          ? h('p', { className: 'notice', role: 'status' }, `Modification de la liste « ${formName} »`)
          : null,
        h('label', { className: 'field' }, h('span', { className: 'field__label' }, 'Nom'), name),
        h('p', { className: 'label' }, 'Temps de conjugaison'),
        chipRow(TENSES, formTenses, TENSE_LABELS, (t) => {
          const next = toggle(formTenses, t, TENSES, 'temps');
          if (next) {
            formTenses = next;
            ctx.rerender();
          }
        }),
        h('p', { className: 'label' }, 'Modes jouables (un ou plusieurs)'),
        chipRow(VERB_MODES, formModes, VERB_MODE_LABELS, (m) => {
          const next = toggle(formModes, m, VERB_MODES, 'mode');
          if (next) {
            formModes = next;
            ctx.rerender();
          }
        }),
        h('label', { className: 'field' }, h('span', { className: 'field__label' }, 'Verbes (infinitif)'), verbs),
        h(
          'div',
          { className: 'actions' },
          h(
            'button',
            { className: 'btn btn--primary', type: 'submit' },
            editingId !== null ? 'Enregistrer les modifications' : 'Créer la liste de verbes',
          ),
          editingId !== null
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'btn',
                  onClick: () => {
                    reset();
                    ctx.report({});
                  },
                },
                'Annuler',
              )
            : null,
        ),
      ),
      lists.length === 0
        ? h('p', { className: 'label' }, 'Aucune liste de verbes.')
        : h(
            'ul',
            { className: 'word-list' },
            ...lists.map((l) =>
              h(
                'li',
                { className: 'word-list__item' },
                h(
                  'span',
                  {},
                  `${l.name} · ${l.tenses.map((t) => TENSE_LABELS[t]).join(', ')} · ${verbModesLabel(l.modes)} · ${l.verbs.length} verbe(s)`,
                  h('br'),
                  h('small', { className: 'verb-preview' }, preview(l)),
                ),
                h(
                  'button',
                  {
                    className: 'btn btn--small',
                    onClick: () => {
                      editingId = l.id;
                      formName = l.name;
                      formTenses = [...l.tenses];
                      formModes = [...l.modes];
                      formVerbs = l.verbs.join('\n');
                      ctx.report({});
                      ctx.root
                        .querySelector<HTMLInputElement>('input[aria-label="Nom de la liste de verbes"]')
                        ?.focus();
                    },
                  },
                  'Modifier',
                ),
                h(
                  'button',
                  {
                    className: 'btn btn--small',
                    onClick: () => {
                      if (!window.confirm(`Supprimer la liste « ${l.name} » ?`)) return;
                      lists = removeVerbList(lists, l.id);
                      saveVerbLists(ctx.store, lists);
                      if (editingId === l.id) reset();
                      ctx.report({ notice: 'Liste de verbes supprimée.' });
                    },
                  },
                  'Supprimer',
                ),
              ),
            ),
          ),
    );
  }

  return { view };
}
