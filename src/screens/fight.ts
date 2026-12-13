import { h } from '../app/dom';
import type { Screen } from '../app/router';
import {
  alternativeFor,
  keystroke,
  nextWord,
  retarget,
  startCombat,
  timeoutRiposte,
  type CombatEvent,
  type CombatState,
} from '../game/combat';
import { accumulate, emptySession, setLastSession, toSessionRecord, type SessionStats } from '../game/session';
import { recordSession, TECHNIQUE_LABELS } from '../game/progression';
import { playableWords, playMode, HIDE_DELAY_MS, visibleWord } from '../game/revision';
import { type CombatOutcome, enemyAfterHit, enemyMaxHp } from '../game/boss';
import { getLastFirstWord, setLastFirstWord } from '../game/word-order';
import { planFight, usesLists } from '../game/exercise';
import { forTyping } from '../game/typing';
import { loadVerbLists } from '../storage/verb-repo';
import { activeVerbList, answerDelayMs, buildVerbItems, verbPlayMode, verbPlayTense, visibleAnswer } from '../game/verbs';
import { TENSE_LABELS, TENSE_RULES } from '../game/conjugation';
import { createTypingCapture } from '../app/typing-capture';
import { activeList } from '../game/selection';
import type { DisplayMode, TechniqueId } from '../data/types';
import { createAppStore } from '../storage/store';
import { loadSettings } from '../storage/settings-repo';
import { loadProgression, saveProgression } from '../storage/progression-repo';
import { loadBlockedWords } from '../storage/blocked-repo';
import { loadRevisionLists } from '../storage/revision-repo';
import { speak, stopSpeaking } from '../audio/speech';
import { createSfx } from '../audio/sfx';
import { createSpriteView, type SpriteView } from '../sprites/sprite';
import { loadManifest, POSE_NAMES, type LoadedManifest } from '../sprites/manifest';
import { createArena } from './fight-fx';
import { drawFight, withArticle } from '../game/roster';

const MAX_HP = 100;
/** Mot de démonstration fictif, utilisé seulement sans liste de révision (AGENTS.md). */
const DEMO_WORD = 'abcd';
/** Étape de repli quand l'étape choisie n'est pas ouverte. */
const TRAINING_TECHNIQUE = 'repos' as const;

export const fightScreen: Screen = {
  mount(root, navigate) {
    let player: SpriteView | undefined;
    let opponent: SpriteView | undefined;
    let cancelled = false;

    const store = createAppStore();
    const settings = loadSettings(store);

    // Étape travaillée : celle choisie à l'accueil si elle est ouverte, sinon la rangée de repos.
    const startProgression = loadProgression(store, new Date().toISOString());
    const technique =
      startProgression.techniques[settings.trainingTechnique].unlockedAt !== null
        ? settings.trainingTechnique
        : TRAINING_TECHNIQUE;
    // Liste choisie à l'accueil, mots bloqués retirés.
    const chosen = activeList(loadRevisionLists(store), settings.defaultListId);
    const pool = chosen
      ? playableWords(chosen.words, loadBlockedWords(store))
      : [];
    // Contenu selon l'activité choisie à l'accueil (D-036) : révision de la liste,
    // ou exercice de l'étape de touches (D-034). Chaque élément une fois, ordre tiré
    // au sort, jamais le même premier élément que le combat précédent (D-033).
    const plan = planFight(settings.activity, technique, pool, Math.random, getLastFirstWord());
    // Conjugaison (D-038) : consigne « pronom · infinitif », réponse conjuguée à taper.
    const verbList =
      settings.activity === 'verbes' ? activeVerbList(loadVerbLists(store), settings.defaultVerbListId) : undefined;
    const tense = verbPlayTense(verbList, settings.preferredTense);
    const verbMode = verbPlayMode(verbList, settings.preferredVerbMode);
    const verbItems = verbList ? buildVerbItems(verbList, tense, loadBlockedWords(store), Math.random) : [];
    const verbs = verbItems.length > 0;
    const revision = plan.revision && !verbs;
    // Les modes caché et dictée ne concernent que la révision d'une liste de mots.
    const mode: DisplayMode = revision ? playMode(chosen, settings.preferredMode) : 'affiche';
    const targets = verbs ? verbItems.map((i) => i.target) : plan.words;
    const prompts = verbs ? verbItems.map((i) => i.prompt) : null;
    const hasList = targets.length > 0;
    // Forme canonique pour la frappe : accents recomposés, apostrophe droite (D-037).
    const words = hasList ? targets.map(forTyping) : [DEMO_WORD];
    /** Orthographes acceptées pour chaque consigne de conjugaison (D-039). */
    const alternatives = verbs ? verbItems.map((i) => i.alternatives.map(forTyping)) : null;
    if (hasList) setLastFirstWord(words[0] ?? null);
    let wordIndex = 0;
    let wordShownAt = performance.now();
    // Vie de l'adversaire = bonnes touches nécessaires pour toute la liste :
    // il tombe sur la dernière lettre du dernier mot (D-033).
    const enemyMaxHpValue = enemyMaxHp(hasList ? words : []);
    let enemyHp = enemyMaxHpValue;
    let ended = false;

    let state: CombatState = startCombat(settings.difficulty, MAX_HP, words[0] ?? DEMO_WORD);
    let stats: SessionStats = emptySession();
    let pauseTimer: number | undefined;
    let hideTimer: number | undefined;
    let answerTimer: number | undefined;
    /** Faux tant que la carte de rappel de la règle est affichée (conjugaison). */
    let started = !verbs;
    let playerPoseTimer: number | undefined;
    let opponentPoseTimer: number | undefined;

    const status = h('p', { className: 'status', role: 'status' }, 'Chargement du personnage…');
    // Arène : décor, combattants, barres de vie et effets (src/screens/fight-fx.ts).
    // Adversaire et décor tirés au sort, différents du combat précédent (D-032).
    const draw = drawFight();
    let enemyName = 'Gardien';
    const arena = createArena(`${import.meta.env.BASE_URL}decor/${draw.decorId}.png`);
    // En dictée, la voix lit le mot : pas de bruitages par-dessus (D-031).
    const sfx = createSfx(settings.soundEnabled && mode !== 'dictee');
    const word = h('p', { className: 'word', 'aria-live': 'off' });
    /** Consigne de conjugaison : « tu · finir ». */
    const prompt = h('p', { className: 'prompt', hidden: !verbs });
    /** Délai de réponse (D-039) : une barre qui rétrécit, sans chiffres. Cachée en facile. */
    const timerBar = h('span', { className: 'answer-timer__bar' });
    const timerTrack = h('div', { className: 'answer-timer', hidden: true, 'aria-hidden': 'true' }, timerBar);
    /** Rappel de la règle avant de jouer (D-039). */
    const ruleCard = verbs
      ? h(
          'section',
          { className: 'rule-card', 'aria-labelledby': 'h-rule' },
          h('h2', { className: 'section-title', id: 'h-rule' }, `Rappel : ${TENSE_RULES[tense].title}`),
          ...TENSE_RULES[tense].lines.map((line) => h('p', {}, line)),
          h(
            'button',
            {
              className: 'btn btn--primary',
              onClick: () => {
                ruleCard?.remove();
                begin();
              },
            },
            'C’est parti !',
          ),
        )
      : null;
    const feedback = h('p', { className: 'feedback', role: 'status' }, ' ');
    // Champ invisible qui reçoit la frappe : gère les touches mortes (^ puis e = ê), D-037.
    const capture = createTypingCapture((c) => onChar(c));
    /**
     * Écran tactile (iPad) : Safari n'ouvre le clavier à l'écran que si le champ reçoit le
     * focus pendant un toucher. Ce bouton, visible seulement sur écran tactile et quand le
     * clavier à l'écran est fermé, sert de cible claire ; toucher l'arène marche aussi (D-041).
     */
    const tapToType = h(
      'button',
      {
        className: 'btn tap-to-type',
        type: 'button',
        tabindex: '-1',
        onClick: () => capture.focusFromTouch(),
      },
      '⌨ Touche ici pour écrire',
    );
    const pauseSlot = h('div', { className: 'pause-slot' });
    /** Dictée seulement : relecture du mot. Hors tabulation pour ne pas interférer avec la frappe. */
    const replay = h(
      'button',
      {
        className: 'btn btn--small',
        tabindex: '-1',
        hidden: mode !== 'dictee',
        onClick: () => {
          speak(state.target);
          capture.focus();
        },
      },
      'Réécouter',
    );
    // Outil de développement uniquement : absent de la version publiée.
    const poseBar = import.meta.env.DEV
      ? h(
          'div',
          { className: 'pose-bar', 'aria-label': 'Poses de test' },
          ...POSE_NAMES.map((pose) =>
            h('button', { className: 'btn btn--small', onClick: () => player?.setPose(pose) }, pose),
          ),
        )
      : null;

    root.append(
      h(
        'main',
        {
          className: 'screen screen--fight',
          // Toucher l'écran de combat (hors bouton) ouvre le clavier de l'iPad (D-041).
          onClick: (event: Event) => {
            if (!started || ended) return;
            const target = event.target;
            if (target instanceof Element && target.closest('button, a, input, textarea, select')) return;
            capture.focusFromTouch();
          },
        },
        h(
          'p',
          { className: 'hud' },
          verbs && verbList
            ? `VERBES · ${verbList.name} · ${TENSE_LABELS[tense]}`
            : revision && chosen
              ? `RÉVISION · ${chosen.name}`
              : `COMBAT · ${TECHNIQUE_LABELS[usesLists(technique) ? TRAINING_TECHNIQUE : technique]}`,
        ),
        ruleCard,
        arena.el,
        prompt,
        word,
        timerTrack,
        capture.el,
        tapToType,
        replay,
        feedback,
        pauseSlot,
        status,
        poseBar,
        h(
          'div',
          { className: 'actions' },
          h('button', { className: 'btn btn--primary', onClick: () => endFight('stopped', 0) }, 'Terminer le combat'),
          h('button', { className: 'btn', onClick: () => navigate('accueil') }, 'Retour'),
        ),
      ),
    );

    /**
     * Clavier à l'écran ouvert ? Sur iPad, il réduit la zone visible (visualViewport) sans
     * changer la fenêtre. Le bouton « Touche ici pour écrire » se cache alors (D-041).
     */
    const screenEl = root.querySelector('.screen--fight');
    const viewport = window.visualViewport;
    const onViewportResize = (): void => {
      if (!viewport || !screenEl) return;
      const open = document.activeElement === capture.el && window.innerHeight - viewport.height > 120;
      screenEl.classList.toggle('keyboard-open', open);
    };
    viewport?.addEventListener('resize', onViewportResize);

    /** Mot restant à taper : masqué (underscores) quand le mode le cache. */
    function render(): void {
      const typed = state.target.slice(0, state.index);
      const rest = state.target.slice(state.index);
      const elapsed = performance.now() - wordShownAt;
      const shown = verbs
        ? visibleAnswer(verbMode, rest, elapsed, state.wordErrors)
        : visibleWord(mode, rest, elapsed);
      if (prompts) prompt.textContent = prompts[wordIndex] ?? '';
      word.replaceChildren(
        h('span', { className: 'word__done' }, typed),
        h('span', { className: 'word__todo' }, shown ?? '_'.repeat(rest.length)),
      );
      arena.setHp('hero', state.hp / state.maxHp);
      arena.setHp('enemy', enemyHp / enemyMaxHpValue);
    }

    /** Passe au mot suivant et relance le délai de masquage éventuel. Sans liste, le mot de démonstration revient. */
    function startNextWord(): void {
      wordIndex = (wordIndex + 1) % words.length;
      state = nextWord(state, words[wordIndex] ?? DEMO_WORD);
      wordShownAt = performance.now();
      window.clearTimeout(hideTimer);
      startAnswerTimer();
      if (mode === 'cache-3s' || (verbs && verbMode === 'modele-3s')) {
        hideTimer = window.setTimeout(render, HIDE_DELAY_MS);
      }
      if (mode === 'dictee') speak(state.target);
    }

    /** Lance la barre du délai de réponse pour la consigne en cours (conjugaison, moyen et difficile). */
    function startAnswerTimer(): void {
      window.clearTimeout(answerTimer);
      const delay = verbs ? answerDelayMs(settings.difficulty, state.target.length) : null;
      timerTrack.hidden = delay === null;
      if (delay === null) return;
      timerBar.style.transition = 'none';
      timerBar.style.width = '100%';
      void timerBar.offsetWidth; // applique la largeur pleine avant l'animation
      timerBar.style.transition = `width ${delay}ms linear`;
      timerBar.style.width = '0%';
      answerTimer = window.setTimeout(onAnswerTimeout, delay);
    }

    /** Délai dépassé : une riposte, et la réponse s'affiche pour être recopiée. Une fois par consigne. */
    function onAnswerTimeout(): void {
      if (ended) return;
      const step = timeoutRiposte(state);
      state = step.state;
      stats = accumulate(stats, step.events);
      announce(step.events);
      if (step.events.length > 0) feedback.textContent = 'Temps écoulé : recopie la réponse.';
      render();
      if (step.events.some((e) => e.type === 'defeat')) endFight('child-defeat', 1200);
    }

    /** Joue une pose courte puis revient au repos. Ne fait rien tant que le sprite n'est pas chargé. */
    function flash(
      sprite: SpriteView | undefined,
      pose: 'punch' | 'kick' | 'win' | 'hit' | 'ko',
      ms: number,
      which: 'player' | 'opponent',
    ): void {
      if (!sprite) return;
      if (which === 'player') window.clearTimeout(playerPoseTimer);
      else window.clearTimeout(opponentPoseTimer);
      sprite.setPose(pose);
      if (pose === 'ko') return; // le KO reste affiché
      const timer = window.setTimeout(() => sprite.setPose('idle'), ms);
      if (which === 'player') playerPoseTimer = timer;
      else opponentPoseTimer = timer;
    }

    /** Traduit les événements du moteur en poses, mouvements et effets dans l'arène. */
    function animate(events: CombatEvent[]): void {
      for (const event of events) {
        if (event.type === 'hit') {
          // Le héros avance et frappe ; l'adversaire encaisse.
          flash(player, 'punch', 240, 'player');
          arena.move('hero', 'lunge');
          flash(opponent, 'hit', 220, 'opponent');
          arena.move('enemy', 'recoil');
          arena.struck('enemy');
          arena.spark('enemy');
          arena.damage('enemy', '-1');
          sfx.play('hit');
        } else if (event.type === 'combo') {
          flash(player, 'kick', 520, 'player');
          arena.move('hero', 'dash');
          arena.zoom();
          arena.shake(true);
          arena.banner('COMBO !', 'gold');
          sfx.play('combo');
        } else if (event.type === 'word-done' && event.perfect) {
          flash(player, 'win', 700, 'player');
          arena.move('hero', 'hop');
          arena.banner('PERFECT !', 'gold');
          sfx.play('perfect');
        } else if (event.type === 'riposte') {
          // L'adversaire bondit vers le héros, qui encaisse.
          flash(opponent, 'punch', 300, 'opponent');
          arena.move('enemy', 'lunge');
          flash(player, 'hit', 300, 'player');
          arena.move('hero', 'recoil');
          arena.struck('hero');
          arena.spark('hero');
          arena.damage('hero', `-${event.damage}`);
          arena.shake();
          sfx.play('riposte');
        } else if (event.type === 'defeat') {
          flash(player, 'ko', 0, 'player');
          arena.move('hero', 'fall');
          arena.banner('K.O.', 'danger');
          sfx.play('ko');
        }
      }
    }

    function announce(events: CombatEvent[]): void {
      animate(events);
      for (const event of events) {
        if (event.type === 'riposte') feedback.textContent = 'Riposte ! Un peu de vie en moins.';
        else if (event.type === 'combo') feedback.textContent = 'COMBO !';
        else if (event.type === 'word-done') {
          feedback.textContent = event.perfect ? 'PERFECT !' : 'Mot terminé. Bien joué.';
        } else if (event.type === 'defeat') feedback.textContent = 'Le combat est terminé.';
      }
    }

    /** Pause proposée, jamais imposée : le combat continue si l'enfant ne la prend pas. */
    function showPause(): void {
      pauseSlot.replaceChildren(
        h(
          'div',
          { className: 'pause', role: 'status' },
          h('p', {}, 'Pause proposée : tu peux souffler un moment, ou continuer.'),
          h('button', { className: 'btn btn--small', onClick: () => pauseSlot.replaceChildren() }, 'Continuer'),
        ),
      );
    }

    /** Enregistre la session en mémoire puis passe au résultat, après un court délai si besoin. */
    function endFight(outcome: CombatOutcome, delayMs: number): void {
      if (ended) return;
      ended = true;
      window.setTimeout(() => {
        window.clearTimeout(pauseTimer);
        window.clearTimeout(hideTimer);
        window.clearTimeout(answerTimer);
        window.clearTimeout(playerPoseTimer);
        window.clearTimeout(opponentPoseTimer);
        capture.destroy();
        stopSpeaking();
        const now = new Date().toISOString();
        let unlocked: TechniqueId[] = [];
        // Une révision ou une conjugaison mesure l'orthographe, pas les touches : elle ne compte pas pour l'arbre (D-036, D-038).
        // Sinon, la session va à l'étape de touches travaillée, fixée au début du combat.
        if (!revision && !verbs) {
          const keyStep = usesLists(technique) ? TRAINING_TECHNIQUE : technique;
          const result = recordSession(loadProgression(store, now), keyStep, toSessionRecord(stats, now), now);
          saveProgression(store, result.progression);
          unlocked = result.unlocked;
        }
        setLastSession({ stats, unlocked, outcome, enemyName });
        navigate('resultat');
      }, delayMs);
    }

    /** Un caractère réellement saisi (accents composés compris), lu par le champ de frappe (D-037). */
    function onChar(char: string): void {
      if (ended || !started) return;
      // Orthographe admise différente de la traditionnelle (cèderai, paierai…) : on la suit (D-039).
      const options = alternatives?.[wordIndex];
      if (options && char !== state.target.charAt(state.index)) {
        const alt = alternativeFor(state, options, char);
        if (alt !== null) state = retarget(state, alt);
      }
      const step = keystroke(state, char, performance.now());
      state = step.state;
      stats = accumulate(stats, step.events);
      announce(step.events);
      if (step.events.some((e) => e.type === 'defeat')) {
        render();
        endFight('child-defeat', 1200);
        return;
      }
      if (step.events.some((e) => e.type === 'hit')) {
        enemyHp = enemyAfterHit(enemyHp);
        if (hasList) {
          // L'adversaire tombe sur la dernière lettre du dernier mot, et pas avant (D-033),
          // même si une orthographe admise est plus longue ou plus courte que la traditionnelle.
          const lastWordDone = wordIndex === words.length - 1 && step.events.some((e) => e.type === 'word-done');
          enemyHp = lastWordDone ? 0 : Math.max(1, enemyHp);
        }
        if (enemyHp === 0) {
          feedback.textContent = `${withArticle(enemyName)} est vaincu !`;
          render();
          flash(opponent, 'ko', 0, 'opponent');
          arena.move('enemy', 'fall');
          flash(player, 'win', 1600, 'player');
          arena.move('hero', 'hop');
          arena.shake(true);
          arena.banner('K.O. !', 'gold');
          sfx.play('victory');
          endFight('victory', 1500);
          return;
        }
      }
      if (step.events.some((e) => e.type === 'word-done')) {
        window.clearTimeout(answerTimer);
        startNextWord();
      }
      render();
    }

    /** Début de la partie : tout de suite, ou après la carte de rappel de la règle (conjugaison). */
    function begin(): void {
      started = true;
      wordShownAt = performance.now();
      render();
      capture.focus();
      if (mode === 'cache-3s' || (verbs && verbMode === 'modele-3s')) {
        hideTimer = window.setTimeout(render, HIDE_DELAY_MS);
      }
      if (mode === 'dictee') speak(state.target);
      if (settings.proposePause) {
        pauseTimer = window.setTimeout(showPause, settings.sessionMinutes * 60_000);
      }
      startAnswerTimer();
    }

    render();
    if (started) begin();
    else ruleCard?.querySelector('button')?.focus();

    const base = import.meta.env.BASE_URL;
    const heroUrl = new URL(`${base}sprites/perso/manifest.json`, window.location.href);
    const enemyUrl = new URL(`${base}sprites/${draw.enemyId}/manifest.json`, window.location.href);
    Promise.all([loadManifest(heroUrl), loadManifest(enemyUrl)])
      .then(([hero, enemy]: [LoadedManifest, LoadedManifest]) => {
        if (cancelled) return;
        player = createSpriteView(hero, 'idle');
        // L'ennemi fait face au héros, à gauche : son dessin regarde à droite, on le retourne.
        opponent = createSpriteView(enemy, 'idle', { flip: true });
        arena.mount('hero', player.el, hero.manifest.name);
        arena.mount('enemy', opponent.el, enemy.manifest.name);
        enemyName = enemy.manifest.name;
        status.textContent = '';
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : String(error);
        status.textContent = `Impossible de charger le personnage. ${message}`;
      });

    return () => {
      cancelled = true;
      window.clearTimeout(pauseTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(answerTimer);
      window.clearTimeout(playerPoseTimer);
      window.clearTimeout(opponentPoseTimer);
      capture.destroy();
      viewport?.removeEventListener('resize', onViewportResize);
      stopSpeaking();
      arena.destroy();
      sfx.close();
      player?.destroy();
      opponent?.destroy();
    };
  },
};
