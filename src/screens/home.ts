import { h } from '../app/dom';
import type { Screen } from '../app/router';
import type { Activity, RevisionList, TechniqueId } from '../data/types';
import { activeList, selectList } from '../game/selection';
import { DISPLAY_LABELS, modesLabel, playMode } from '../game/revision';
import { createAppStore } from '../storage/store';
import { loadRevisionLists } from '../storage/revision-repo';
import { loadSettings, saveSettings } from '../storage/settings-repo';
import { loadProgression } from '../storage/progression-repo';
import { TECHNIQUE_IDS, TECHNIQUE_LABELS } from '../game/progression';
import { isKeyTechnique, keysLabel } from '../game/exercise';

const ACTIVITY_LABELS: Record<Activity, string> = {
  clavier: 'Entraîner le clavier',
  revision: 'Réviser une liste',
};

/**
 * Accueil (D-036) : on choisit d'abord l'activité, puis ses réglages.
 * - Entraîner le clavier : étape de touches.
 * - Réviser une liste : liste à jouer, et mode si la liste en propose plusieurs.
 */
export const homeScreen: Screen = {
  mount(root, navigate) {
    const store = createAppStore();
    const lists = loadRevisionLists(store);
    const settings = loadSettings(store);
    const progression = loadProgression(store, new Date().toISOString());
    const keySteps = TECHNIQUE_IDS.filter(
      (id) => isKeyTechnique(id) && progression.techniques[id].unlockedAt !== null,
    );

    function save(): void {
      saveSettings(store, settings);
      render();
    }

    /** Étape de touches affichée comme choisie : la mémorisée si elle est proposée, sinon la rangée de repos. */
    function currentStep(): TechniqueId {
      return keySteps.includes(settings.trainingTechnique) ? settings.trainingTechnique : 'repos';
    }

    /** Activité effective : sans liste, la révision n'est pas possible. */
    function currentActivity(): Activity {
      return settings.activity === 'revision' && lists.length > 0 ? 'revision' : 'clavier';
    }

    function chips(...buttons: HTMLElement[]): HTMLElement {
      return h('div', { className: 'chips' }, ...buttons);
    }

    function chip(label: string, pressed: boolean, onClick: () => void, extra: Record<string, string> = {}): HTMLElement {
      return h('button', { className: 'btn btn--small', 'aria-pressed': String(pressed), onClick, ...extra }, label);
    }

    function section(id: string, title: string, ...content: (HTMLElement | null)[]): HTMLElement {
      return h(
        'section',
        { className: 'panel-section', 'aria-labelledby': id },
        h('h2', { className: 'section-title', id }, title),
        ...content,
      );
    }

    function activitySection(activity: Activity): HTMLElement {
      return section(
        'h-activity',
        'Que veux-tu faire ?',
        chips(
          chip(ACTIVITY_LABELS.clavier, activity === 'clavier', () => {
            settings.activity = 'clavier';
            save();
          }),
          chip(
            ACTIVITY_LABELS.revision,
            activity === 'revision',
            () => {
              settings.activity = 'revision';
              save();
            },
            lists.length === 0 ? { disabled: 'true' } : {},
          ),
        ),
        lists.length === 0
          ? h('p', { className: 'step-keys' }, 'Pour réviser, crée d’abord une liste dans l’espace parent.')
          : null,
      );
    }

    function keyboardSection(): HTMLElement {
      const step = currentStep();
      return section(
        'h-step',
        'Étape à travailler',
        chips(
          ...keySteps.map((id) =>
            chip(TECHNIQUE_LABELS[id], step === id, () => {
              settings.trainingTechnique = id;
              save();
            }),
          ),
        ),
        h('p', { className: 'step-keys' }, `Touches travaillées : ${keysLabel(step)}`),
      );
    }

    function revisionSections(current: RevisionList | undefined): HTMLElement[] {
      const out = [
        section(
          'h-choice',
          'Liste à réviser',
          chips(
            ...lists.map((l) =>
              chip(`${l.name} · ${modesLabel(l.displayModes)}`, current?.id === l.id, () => {
                selectList(l.id);
                settings.defaultListId = l.id;
                save();
              }),
            ),
          ),
          h('p', { className: 'step-keys' }, 'Chaque mot de la liste, une fois, dans le désordre.'),
        ),
      ];
      if (current && current.displayModes.length > 1) {
        const chosenMode = playMode(current, settings.preferredMode);
        out.push(
          section(
            'h-mode',
            'Mode de la partie',
            chips(
              ...current.displayModes.map((m) =>
                chip(DISPLAY_LABELS[m], chosenMode === m, () => {
                  settings.preferredMode = m;
                  save();
                }),
              ),
            ),
          ),
        );
      }
      return out;
    }

    function render(): void {
      const activity = currentActivity();
      const current = activeList(lists, settings.defaultListId);
      root.replaceChildren(
        h(
          'main',
          { className: 'screen screen--home' },
          h('h1', { className: 'title' }, 'KeyboardFight'),
          h('p', { className: 'lead' }, 'Tape juste, puis frappe fort.'),
          activitySection(activity),
          ...(activity === 'revision' ? revisionSections(current) : [keyboardSection()]),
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
