import { h } from '../app/dom';
import type { Screen } from '../app/router';
import type { RevisionList, TechniqueId } from '../data/types';
import { activeList, selectList } from '../game/selection';
import { DISPLAY_LABELS, modesLabel, playMode } from '../game/revision';
import { createAppStore } from '../storage/store';
import { loadRevisionLists } from '../storage/revision-repo';
import { loadSettings, saveSettings } from '../storage/settings-repo';
import { loadProgression } from '../storage/progression-repo';
import { TECHNIQUE_IDS, TECHNIQUE_LABELS } from '../game/progression';
import { keysLabel, usesLists } from '../game/exercise';

export const homeScreen: Screen = {
  mount(root, navigate) {
    const store = createAppStore();
    const lists = loadRevisionLists(store);
    const settings = loadSettings(store);
    const progression = loadProgression(store, new Date().toISOString());
    const unlockedSteps = TECHNIQUE_IDS.filter((id) => progression.techniques[id].unlockedAt !== null);

    /** Ce que l'étape choisie fait travailler, en une ligne. */
    function currentStep(): TechniqueId {
      return unlockedSteps.includes(settings.trainingTechnique) ? settings.trainingTechnique : 'repos';
    }

    function stepHint(): string {
      const id = currentStep();
      if (usesLists(id)) return 'Les mots de la liste choisie, chacun une fois.';
      return `Touches travaillées : ${keysLabel(id)}`;
    }

    /** Choix du mode de la partie, quand la liste en propose plusieurs et que l'étape joue la liste. */
    function modeSection(current: RevisionList | undefined): HTMLElement | null {
      if (!current || current.displayModes.length < 2 || !usesLists(currentStep())) return null;
      const chosenMode = playMode(current, settings.preferredMode);
      return h(
        'section',
        { className: 'panel-section', 'aria-labelledby': 'h-mode' },
        h('h2', { className: 'section-title', id: 'h-mode' }, 'Mode de la partie'),
        h(
          'div',
          { className: 'chips' },
          ...current.displayModes.map((m) =>
            h(
              'button',
              {
                className: 'btn btn--small',
                'aria-pressed': String(chosenMode === m),
                onClick: () => {
                  settings.preferredMode = m;
                  saveSettings(store, settings);
                  render();
                },
              },
              DISPLAY_LABELS[m],
            ),
          ),
        ),
      );
    }

    function render(): void {
      const current = activeList(lists, settings.defaultListId);
      root.replaceChildren(
        h(
          'main',
          { className: 'screen screen--home' },
          h('h1', { className: 'title' }, 'KeyboardFight'),
          h('p', { className: 'lead' }, 'Tape juste, puis frappe fort.'),
          h(
            'section',
            { className: 'panel-section', 'aria-labelledby': 'h-step' },
            h('h2', { className: 'section-title', id: 'h-step' }, 'Étape à travailler'),
            h(
              'div',
              { className: 'chips' },
              ...unlockedSteps.map((id) =>
                h(
                  'button',
                  {
                    className: 'btn btn--small',
                    'aria-pressed': String(settings.trainingTechnique === id),
                    onClick: () => {
                      settings.trainingTechnique = id;
                      saveSettings(store, settings);
                      render();
                    },
                  },
                  TECHNIQUE_LABELS[id],
                ),
              ),
            ),
            h('p', { className: 'step-keys' }, stepHint()),
          ),
          lists.length > 0
            ? h(
                'section',
                { className: 'panel-section', 'aria-labelledby': 'h-choice' },
                h('h2', { className: 'section-title', id: 'h-choice' }, 'Liste à jouer'),
                h(
                  'div',
                  { className: 'chips' },
                  ...lists.map((l) =>
                    h(
                      'button',
                      {
                        className: 'btn btn--small',
                        'aria-pressed': String(current?.id === l.id),
                        onClick: () => {
                          selectList(l.id);
                          settings.defaultListId = l.id;
                          saveSettings(store, settings);
                          render();
                        },
                      },
                      `${l.name} · ${modesLabel(l.displayModes)}`,
                    ),
                  ),
                ),
              )
            : h('p', { className: 'lead' }, 'Aucune liste : le combat utilise un mot de démonstration.'),
          modeSection(current),
          h(
            'div',
            { className: 'actions' },
            h('button', { className: 'btn btn--primary', onClick: () => navigate('combat') }, 'Jouer'),
            h('button', { className: 'btn', onClick: () => navigate('parent') }, 'Espace parent'),
          ),
        ),
      );
    }

    render();
    return () => {};
  },
};
