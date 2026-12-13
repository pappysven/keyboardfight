# Journal des décisions

Chaque choix structurant est noté ici : date, contexte, décision, conséquences.
Une décision remplacée n'est pas effacée : on ajoute une nouvelle entrée qui la référence.

---

## D-001 — Stack : Vite + TypeScript, sans framework
- **Date** : 2026-11-15
- **Contexte** : appli web locale, un seul utilisateur, écrans simples, besoin de rester léger et lisible.
- **Décision** : Vite + TypeScript strict. HTML/CSS et DOM natif. Canvas uniquement si l'arène l'exige (à décider au lot combat).
- **Conséquences** : pas de runtime de framework à maintenir ; l'aide `h()` de `src/app/dom.ts` remplace les templates. Les textes passent toujours par `textContent`.

## D-002 — Pas de backend, pas de service tiers
- **Date** : 2026-11-15
- **Contexte** : les données sont celles d'un enfant de 9 ans.
- **Décision** : tout reste dans le navigateur. Aucun serveur, aucune télémétrie, aucun appel réseau hors ressources du site. Pas de polices chargées depuis un CDN : elles sont installées via `@fontsource`.
- **Conséquences** : pas de synchronisation entre appareils (hors périmètre). Sauvegarde/export éventuel à traiter plus tard, en local.

## D-003 — Stockage : localStorage derrière une couche d'accès
- **Date** : 2026-11-15
- **Contexte** : données petites (profil, réglages, progression, listes de mots). Safari peut refuser localStorage en navigation privée.
- **Décision** : `src/storage/store.ts` expose `read/write/remove`. Backend = localStorage, avec repli sur une mémoire volatile si le stockage est bloqué. Chaque valeur est enveloppée avec son `schemaVersion`.
- **Conséquences** : si les listes deviennent volumineuses, seul le backend change (IndexedDB), pas les écrans.

## D-004 — Cible : Safari macOS récent, clavier AZERTY Mac par défaut
- **Date** : 2026-11-15
- **Contexte** : c'est l'ordinateur de l'enfant.
- **Décision** : tester d'abord sur Safari macOS, disposition AZERTY. Les touches par étape sont décrites pour AZERTY (docs/progression.md).
- **Conséquences** : les accents composés (touches mortes) et les chiffres (Maj) doivent être vérifiés sur la machine réelle avant le lot « mots ».

## D-005 — Sprites : affichage x3, `image-rendering: pixelated`
- **Date** : 2026-11-15
- **Contexte** : pixel art vu de côté ; le flou de mise à l'échelle abîme les sprites.
- **Décision** : les cadres sont affichés à 3 × leur taille native, sans lissage. Facteur entier uniquement.
- **Conséquences** : un sprite 32×32 occupe 96×96 px à l'écran.

## D-006 — Manifeste de personnage en JSON, une pose = une planche
- **Date** : 2026-11-15
- **Contexte** : changer de personnage (y compris un personnage provisoire ou privé) sans toucher au code.
- **Décision** : un fichier `manifest.json` par personnage, avec les sept poses obligatoires (idle, punch, kick, special, hit, win, ko). Chaque pose porte sa planche, la liste des cadres (x, y, w, h), `frameCount` et `frameDuration`. Le chargeur refuse tout manifeste incohérent avec un message précis.
- **Conséquences** : `frameDuration` est la durée **d'une image** (en ms) et non la durée totale de la pose. Une pose sans animation a `frameCount: 1`.

## D-007 — Sprites privés hors du dépôt
- **Date** : 2026-11-15
- **Contexte** : un personnage peut être basé sur l'enfant ou sur un proche.
- **Décision** : `.gitignore` exclut `/private/`, `/data/` et tout `public/sprites/*` sauf `placeholder/`. Un sprite privé se place localement dans `public/sprites/<id>/` sans jamais être commité.
- **Conséquences** : le dépôt ne contient que le personnage provisoire. Un autre poste doit recevoir les sprites privés à part.

## D-008 — Déploiement : GitHub Pages à chaque push sur main
- **Date** : 2026-11-15
- **Contexte** : accès depuis l'ordinateur de l'enfant sans serveur.
- **Décision** : `vite.config.ts` fixe `base: '/keyboardfight/'`. GitHub Actions build, teste et publie `dist/` à chaque push sur `main` (docs/deploy.md).
- **Conséquences** : un merge de PR sur `main` déclenche une mise en ligne. Le merge reste décidé par l'humain.

## D-009 — Plancher de vie par difficulté
- **Date** : 2026-11-15
- **Contexte** : l'enfant doit pouvoir s'entraîner sans perdre en niveau facile.
- **Décision** : facile = 25 % minimum de vie ; moyen et difficile = 0 %. Règle codée dans `src/game/difficulty.ts` et testée.
- **Conséquences** : en facile, l'écran de défaite n'est jamais atteint.

## D-010 — Déblocage : précision ≥ 90 % sur 3 sessions
- **Date** : 2026-11-15
- **Contexte** : la précision passe avant la vitesse ; le passage ne dépend d'aucun chrono.
- **Décision** : une étape se débloque quand ses prérequis atteignent une précision ≥ 90 % sur 3 sessions. Détail : docs/progression.md.
- **Conséquences** : « 3 sessions » reste à préciser (consécutives ou non) — voir les questions ouvertes de la PR.

## D-011 — Travail en branche et PR, merge par l'humain
- **Date** : 2026-11-15
- **Contexte** : le code est écrit par Claude Code ; l'humain garde la main sur ce qui entre dans `main`.
- **Décision** : Claude Code travaille sur une branche, ouvre une PR vers `main` et ne merge jamais.
- **Conséquences** : voir AGENTS.md (rôles).

## D-012 — Combo : 5 bonnes touches à moins de 1,2 s d'intervalle
- **Date** : 2026-11-15
- **Contexte** : le combo récompense la régularité sans punir la lenteur (pas de chrono punitif).
- **Décision** : `COMBO_LENGTH = 5`, `COMBO_MAX_GAP_MS = 1200`, codés dans `src/game/combat.ts`. Une faute remet la série à zéro. Après un combo, la série repart à zéro.
- **Statut** : **provisoire**, à calibrer sur l'enfant (question ouverte de la PR).

## D-013 — Riposte : 10 % des PV max, PERFECT indépendant du temps
- **Date** : 2026-11-15
- **Contexte** : une erreur doit avoir une conséquence de jeu, sans jugement ni chrono.
- **Décision** : une riposte retire `RIPOSTE_DAMAGE_RATIO = 0.1` des PV max, sous le plancher de la difficulté (D-009). Un PERFECT dépend uniquement de l'absence de faute sur le mot.
- **Statut** : montant de la riposte **provisoire** (équilibrage à faire).

## D-014 — Moteur de combat pur, sans DOM ni temps réel
- **Date** : 2026-11-15
- **Contexte** : les règles doivent être testables sans navigateur ni horloge.
- **Décision** : `src/game/combat.ts` reçoit chaque touche avec son horodatage (`timeMs`) et renvoie le nouvel état et les événements (`hit`, `combo`, `riposte`, `word-done`). L'écran fournit `performance.now()`.
- **Conséquences** : les règles sont couvertes par des tests unitaires. L'écran de combat ne fait que l'affichage. Le mot de démonstration est fictif (`abcd`) ; la difficulté est fixée à « facile » tant que les réglages n'existent pas.

## D-015 — Défaite et résultat : précision, sans vitesse ni enregistrement
- **Date** : 2026-11-15
- **Contexte** : l'enfant doit savoir où il en est, sans chrono ni jugement. La défaite ne doit exister qu'en moyen et difficile.
- **Décision** :
  - Le moteur émet `defeat` quand une riposte amène la vie à 0 ; aucune touche n'a plus d'effet ensuite. En facile, le plancher (D-009) rend cet événement impossible.
  - L'écran de résultat affiche précision, mots, PERFECT et combos. Aucune vitesse, aucun temps.
  - Les statistiques de session (`src/game/session.ts`) restent **en mémoire** : rien n'est enregistré avant le lot progression.
- **Conséquences** : la précision est calculée comme bonnes touches / touches frappées (bonnes + fautes). Le lot progression devra persister ces agrégats, pas les frappes (AGENTS.md, règle 7).

## D-016 — Critère de maîtrise : 3 dernières sessions, chacune ≥ 90 %
- **Date** : 2026-11-15
- **Contexte** : docs/progression.md dit « précision ≥ 90 % sur 3 sessions » sans préciser « consécutives » ou non.
- **Décision** : une étape est maîtrisée si ses 3 **dernières** sessions ont chacune une précision ≥ 0,90. Implémenté dans `isMastered` (`src/game/progression.ts`). Une étape dont les prérequis sont maîtrisés s'ouvre, et ne se referme jamais.
- **Statut** : **provisoire**. L'humain doit confirmer ou changer la règle (question ouverte de la PR).

## D-017 — Persistance : agrégats de session dans kf.progression
- **Date** : 2026-11-15
- **Contexte** : la progression doit survivre au rechargement, sans garder de trace des frappes (AGENTS.md, règle 7).
- **Décision** : `kf.progression` (localStorage, via `src/storage/store.ts`) contient, par étape, la date de déblocage et la liste des sessions (`endedAt`, `keystrokes`, `correct`, `precision`). Un chargement illisible repart de l'état initial, sans erreur. Les statistiques de la session en cours (écran de résultat) ne sont pas persistées.
- **Conséquences** : le lot espace parent devra pouvoir remettre la progression à zéro. Le format de `docs/data-contracts.md` est inchangé.

## D-018 — Code parent : PBKDF2 local, déverrouillé pour une visite
- **Date** : 2026-11-15
- **Contexte** : l'espace parent doit être protégé d'un clic malheureux de l'enfant. Rien ne quitte l'appareil.
- **Décision** :
  - Code de 4 caractères minimum, haché en PBKDF2-SHA256 (310 000 itérations, sel aléatoire de 16 octets). Seul le hachage est stocké (`src/parent/code.ts`).
  - Le déverrouillage vaut pour la visite : quitter l'écran re-verrouille. Il ne survit pas au rechargement.
- **Conséquences** : c'est une protection de confort, pas une sécurité contre une personne déterminée (le code est local). Pas de récupération : un code oublié se remet à zéro en effaçant les données du navigateur. À documenter pour le parent.

## D-019 — Réglages appliqués au combat ; pause proposée, jamais imposée
- **Date** : 2026-11-15
- **Contexte** : difficulté, durée de session et pause sont réglés par le parent (docs/pedagogie.md).
- **Décision** :
  - La difficulté du combat vient de `kf.settings`.
  - Une fois la durée écoulée, si la pause est activée, un bandeau propose une pause avec un bouton « Continuer ». Le combat n'est jamais arrêté ni bloqué.
  - Pas de compte à rebours affiché.
- **Conséquences** : la durée réglée n'arrête pas la session ; elle sert seulement à déclencher la proposition.

## D-020 — Mots bloqués : saisie normalisée, pas encore utilisés
- **Date** : 2026-11-15
- **Contexte** : le parent doit pouvoir écarter des mots, en attendant les listes de révision.
- **Décision** : saisie en minuscules, sans espaces autour, 40 caractères au plus, lettres / tiret / apostrophe uniquement (`src/game/blocked-words.ts`). Un doublon ne change rien. Les exercices n'utilisent pas encore la liste.
- **Conséquences** : le lot listes de révision devra filtrer les mots bloqués. Le texte de l'écran le précise au parent.

## D-021 — Modes d'affichage : masquage côté jeu, dictée sans audio pour l'instant
- **Date** : 2026-11-15
- **Contexte** : une liste de révision a un mode d'affichage (docs/data-contracts.md).
- **Décision** (`src/game/revision.ts`) :
  - `affiche` : le mot reste visible.
  - `cache-3s` : le mot est visible 3 s après son apparition, puis remplacé par des tirets bas de même longueur. Les lettres déjà tapées restent visibles.
  - `dictee` : le mot n'est jamais affiché. Il est lu à voix haute (D-024).
- **Conséquences** : le mot masqué n'est jamais écrit dans le DOM (seulement des tirets bas).

## D-022 — Jeu : première liste, mots bloqués retirés à la lecture
- **Date** : 2026-11-15
- **Contexte** : le choix de liste n'existe pas encore dans l'écran de combat.
- **Décision** : le combat joue la première liste enregistrée, en retirant les mots bloqués (`playableWords`). Sans liste, le mot de démonstration `abcd` sert de repli. Les mots bloqués sont filtrés à la lecture, pas à l'écriture de la liste : un mot bloqué plus tard disparaît sans toucher à la liste.
- **Statut** : **provisoire**, le choix de la liste à jouer viendra avec le lot suivant.

## D-023 — Saisie des listes : normalisation et refus explicites
- **Date** : 2026-11-15
- **Contexte** : le parent colle une liste de mots, avec des fautes de saisie possibles.
- **Décision** : découpe par retour à la ligne, virgule ou point-virgule. Chaque mot est normalisé comme les mots bloqués (`normalizeWord`), les doublons sont retirés, et les saisies refusées sont comptées dans la notice. Rien n'est silencieusement modifié.
- **Conséquences** : un mot refusé (chiffre, espace) n'entre pas dans la liste ; le parent le voit dans la notice.

## D-024 — Dictée : synthèse vocale du Mac, aucune donnée ne sort
- **Date** : 2026-11-15
- **Contexte** : la dictée doit faire entendre le mot. Choix de l'humain : la voix du Mac.
- **Décision** (`src/audio/speech.ts`) : la lecture passe par la synthèse vocale du navigateur, en `fr-FR`, avec une voix française installée si elle existe. Le mot est lu au début de chaque mot et sur demande (« Réécouter »). La lecture s'arrête en quittant l'écran.
- **Conséquences** : sur Safari macOS, les voix sont celles du système : la lecture est locale. Aucun enregistrement à gérer. Si la synthèse n'est pas disponible, la dictée reste jouable sans son (le bouton ne fait rien).
- **Question ouverte** : le choix de la voix (qualité, voix française disponible sur le Mac) reste à vérifier sur la machine réelle.

## D-025 — Choix de la liste à jouer : sur l'accueil, en mémoire
- **Date** : 2026-11-16
- **Contexte** : le combat jouait toujours la première liste. Il faut pouvoir choisir.
- **Décision** : l'accueil affiche une puce par liste (« Liste à jouer »). Le choix est gardé en mémoire (`src/game/selection.ts`) et n'est pas enregistré : au rechargement de la page, la première liste revient. Si la liste choisie a été supprimée, on retombe sur la première. Sans liste, le mot de démonstration sert.
- **Conséquences** : le titre du combat affiche le nom de la liste jouée. Une préférence persistante (liste par défaut) pourra venir avec l'espace parent si le besoin se confirme.

## D-026 — Liste par défaut mémorisée dans kf.settings
- **Date** : 2026-11-16
- **Contexte** : D-025 gardait le choix en mémoire seulement. Le parent a dit oui à une mémorisation entre deux visites.
- **Décision** : `defaultListId` rejoint `kf.settings`. Choisir une liste sur l'accueil l'enregistre. Le combat joue la liste choisie pendant la visite, sinon la liste par défaut, sinon la première.
- **Schéma** : ajout compatible, donc `schemaVersion` reste à 1. Une donnée sans le champ se lit comme `null`. Les tests couvrent les deux cas.
- **Conséquences** : si la liste par défaut est supprimée, on retombe sur la première, sans erreur.

## D-027 — Changer le code parent : il faut l'ancien
- **Date** : 2026-11-16
- **Contexte** : le code est parfois à remplacer. Sans récupération (D-018), changer le code ne doit pas être ouvert à quiconque a accès à l'écran.
- **Décision** : dans l'espace parent, changer le code demande l'ancien code, puis le nouveau deux fois. Le nouveau code suit les mêmes règles (4 caractères minimum, PBKDF2, sel neuf).
- **Conséquences** : un code oublié se remet toujours à zéro en effaçant les données du navigateur. Les saisies de ce formulaire restent en place après une erreur.

## D-028 — Étape travaillée : choisie à l'accueil, mémorisée
- **Date** : 2026-11-16
- **Contexte** : toutes les sessions allaient sur la rangée de repos, même une fois d'autres étapes ouvertes.
- **Décision** : `trainingTechnique` rejoint `kf.settings` (défaut `repos`). L'accueil propose les étapes débloquées ; le choix est enregistré. La session va sur cette étape si elle est ouverte, sinon sur la rangée de repos. Le titre du combat affiche l'étape.
- **Schéma** : ajout compatible (`schemaVersion` reste à 1). Absent = `repos` ; une valeur inconnue est refusée à la lecture.

## D-029 — Le Gardien : vie propre, et victoire à la fin de la liste
- **Date** : 2026-11-16
- **Décision** (demandée par l'humain) :
  - Le Gardien a 20 points de vie. Chaque bonne touche lui en retire 1 (`src/game/boss.ts`). Valeur provisoire.
  - Vaincu : « Le Gardien est vaincu. Bravo ! ».
  - Si une liste est jouée et que tous ses mots ont été tapés une fois alors que le Gardien est encore debout, il gagne. Le combat se termine sur « Le Gardien gagne cette fois ».
  - Sans liste (mot de démonstration), seule la vie du Gardien décide.
  - **En facile**, l'enfant ne peut pas perdre : à la fin de la liste, elle recommence et le combat continue jusqu'à la défaite du Gardien (confirmé par l'humain).
- **Statut** : valeur de 20 points provisoire.

## D-030 — Arène dynamique : effets dans l'arène seulement
- **Date** : 2026-11-16
- **Contexte** : les combats étaient jugés trop statiques ; le graphisme manquait de finition.
- **Décision** : l'arène devient un composant à part (`src/screens/fight-fx.ts`) avec barres de vie intégrées, ombres, mouvements d'attaque et de recul, étincelles, dégâts flottants, bannières et secousse. Les planches sont retraitées (contour net, plus de liseré). La barre de poses de test n'apparaît plus qu'en développement.
- **Garde-fous pédagogiques** : aucun effet hors de l'arène, rien de plus long que 1,2 s (hors fin de combat), aucun son, et respect de `prefers-reduced-motion`. Les règles du jeu ne changent pas.
- **À surveiller** : si les effets distraient l'enfant pendant la saisie, prévoir un réglage parent « effets réduits ».

## D-031 — Bruitages et zoom de caméra sur les combos
- **Date** : 2026-11-16
- **Contexte** : demande de l'humain : plus de sensation dans les combos, avec du son. La pédagogie interdisait jusque-là tout son non demandé.
- **Décision** :
  - Bruitages synthétisés par Web Audio (`src/audio/sfx.ts`) : aucun fichier, aucun réseau. Chaque son dure moins d'une seconde.
  - Réglage parent « Bruitages pendant le combat » (`kf.settings.soundEnabled`, `true` par défaut, ajout compatible sans changement de version).
  - Zoom de caméra bref sur les combos ; désactivé avec `prefers-reduced-motion`.
- **Conséquences** : `docs/pedagogie.md` est amendé. En mode dictée, les bruitages sont coupés automatiquement pour ne pas couvrir la voix qui lit le mot (confirmé par l'humain).

## D-032 — Adversaires et décors tirés au sort
- **Date** : 2026-11-16
- **Contexte** : demande de l'humain : de la variété d'un combat à l'autre.
- **Décision** : un catalogue (`src/game/roster.ts`) liste adversaires et décors ; chaque combat en tire un de chaque, jamais le même deux fois de suite. Les messages utilisent le nom de l'adversaire tiré.
- **Contenu de départ** : faute de nouveaux dessins, deux variantes recolorées du Gardien et deux ambiances du décor, produites par script. Elles ont les mêmes règles (20 points de vie) : seule l'apparence change.
- **Suite possible** : de vrais nouveaux adversaires et décors, et des adversaires aux caractéristiques différentes (vie, riposte).

## D-033 — La vie de l'adversaire suit la liste ; ordre des mots tiré au sort
- **Date** : 2026-11-28
- **Contexte** : retour du parent. Avec 20 points de vie fixes, l'adversaire tombait avant que tous les mots de la liste aient été tapés. Les mots arrivaient aussi toujours dans le même ordre.
- **Décision** (demandée par l'humain ; remplace la partie « fin de liste » de D-029) :
  - Une partie avec une liste = chaque mot jouable (mots bloqués retirés) tapé **une fois**.
  - Vie de l'adversaire = nombre de bonnes touches nécessaires pour toute la liste (`enemyMaxHp`, `src/game/boss.ts`), compté comme le moteur (un caractère = une touche). Il tombe exactement sur la dernière lettre du dernier mot.
  - Une faute ne lui rend jamais de vie ; les combos et PERFECT ne lui retirent pas de vie en plus (récompense visuelle et sonore seulement), pour que la barre reste synchronisée avec la liste.
  - L'ordre des mots est tiré au sort à chaque combat (Fisher-Yates, `src/game/word-order.ts`). Le premier mot n'est jamais celui du combat précédent (mémoire de la visite seulement, rien n'est enregistré).
  - L'issue « l'adversaire gagne à la fin de la liste » disparaît. En facile, la liste ne recommence plus. En moyen et difficile, la seule défaite reste la vie de l'enfant à 0 (D-009, D-015).
  - Sans liste (mot de démonstration) : 20 points de vie, comme avant.
- **Statut** : à confirmer après un test avec l'enfant, en particulier la durée d'une partie avec une longue liste (la pause reste proposée, D-019).

## D-034 — Le contenu du combat dépend de l'étape travaillée
- **Date** : 2026-11-28
- **Contexte** : le combat jouait toujours les mots de la liste, quelle que soit l'étape. Sur « rangée de repos », l'enfant tapait des mots utilisant tout le clavier, et la précision enregistrée sur cette étape ne mesurait pas la rangée de repos : l'arbre de techniques n'entraînait rien de précis.
- **Décision** (proposée à l'humain, lot demandé) : `src/game/exercise.ts`, détail dans docs/progression.md (« Contenu des exercices »).
  - Étapes de touches : 15 groupes de 2 à 4 touches (70 % de touches de l'étape), complétés par les mots de la liste composés uniquement de touches déjà travaillées (40 % au plus), mélangés.
  - Mots et phrases : la liste, chaque mot une fois (D-033). Les modes caché et dictée ne s'appliquent qu'à ces étapes.
  - L'accueil affiche les touches travaillées par l'étape choisie.
  - L'étape travaillée est fixée au début du combat (et non plus à la fin), pour que le contenu et l'enregistrement de la session portent sur la même étape.
- **Limites** : pas d'espace entre les éléments ; pas de majuscules accentuées ni de touches mortes (à vérifier sur le Mac, D-004) ; « phrases » joue des mots tant que les listes ne contiennent pas de phrases.
- **Statut** : **provisoire** (longueur 15, proportions 70 % et 40 %), à calibrer avec l'enfant.

## D-035 — Listes modifiables et plusieurs modes jouables par liste
- **Date** : 2026-11-28
- **Contexte** : demande du parent : pouvoir corriger les mots d'une liste sans la recréer, et jouer une même liste dans plusieurs modes (affiché, caché, dictée), réglables aussi en modifiant la liste.
- **Décision** :
  - Une liste porte `displayModes` (au moins un) au lieu d'un seul `displayMode`. L'ancien format reste lu (ajout compatible, `schemaVersion` reste à 1).
  - Espace parent : les modes se cochent (au moins un) ; un bouton « Modifier » recharge nom, modes et mots dans le formulaire (« Enregistrer les modifications », « Annuler »). L'identifiant et la date de création ne changent pas : la liste reste la liste par défaut si elle l'était.
  - Accueil : quand la liste choisie a plusieurs modes et que l'étape joue la liste (mots, phrases), « Mode de la partie » permet de choisir. Le choix est enregistré (`kf.settings.preferredMode`) ; s'il n'est pas proposé par la liste jouée, on prend son premier mode.
- **Conséquences** : les mots restent normalisés à l'enregistrement (minuscules, D-020/D-023), y compris en modification.

## D-036 — Accueil : entraîner le clavier OU réviser une liste
- **Date** : 2026-11-28
- **Contexte** : retour du parent après test. L'accueil montrait à la fois les étapes et les listes ; choisir une liste ne faisait réviser ses mots que si l'étape « Mots » était débloquée. Sinon, on travaillait seulement les touches, sans pouvoir réviser la liste.
- **Décision** :
  - L'accueil commence par « Que veux-tu faire ? » : **Entraîner le clavier** ou **Réviser une liste** (`kf.settings.activity`, mémorisé, ajout compatible).
  - Entraîner le clavier : seulement les étapes de touches débloquées (repos, haute, basse, majuscules et accents, chiffres) et l'exercice de D-034.
  - Réviser une liste : choix de la liste et, si elle en a plusieurs, du mode. Chaque mot une fois, ordre tiré au sort (D-033), **sans condition de progression**. Sans liste, l'option est désactivée et l'accueil explique comment en créer une.
  - Une révision mesure l'orthographe, pas les touches : elle **n'est pas comptée** dans l'arbre de techniques. Le titre du combat affiche « RÉVISION · nom de la liste ».
  - Règle pure : `planFight` (`src/game/exercise.ts`), testée.
- **Question ouverte** : les étapes `mots` et `phrases` de l'arbre ne sont plus proposées. À garder comme jalons, à retirer, ou à brancher sur la révision ?

## D-037 — Frappe lue comme du texte saisi : accents à touche morte fiables
- **Date** : 2026-11-28
- **Contexte** : retour du parent : sur le Mac, les accents circonflexes (^ puis e) ne passaient qu'une fois sur deux. Le combat lisait `keydown` ; selon le navigateur et le moment, l'événement porte « Dead », « e » ou « ê ». Un « e » comptait comme une faute.
- **Décision** :
  - La frappe est lue par un champ de saisie invisible (`src/app/typing-capture.ts`) : pendant une composition (touche morte en attente), on attend ; à chaque saisie terminée, le texte inséré est envoyé au moteur caractère par caractère, puis le champ est vidé (aucun doublon entre `compositionend` et `input`).
  - Mots et caractères tapés sont ramenés à la forme NFC (`src/game/typing.ts`) : un accent collé sous forme décomposée devient le même caractère qu'un accent tapé. `normalizeWord` recompose aussi les mots saisis par le parent.
  - L'apostrophe typographique ’ d'une liste se tape avec la touche ' du clavier.
  - Le focus revient au champ de frappe après un clic dans l'arène ou sur « Réécouter ».
- **Conséquences** : les accents à touche morte (ê, î, ô, û, ë, ï, ü…) sont jouables. Règle du moteur inchangée.
- **À vérifier** : sur Safari macOS avec l'enfant (la vérification automatique simule la composition dans Chrome).

## D-038 — Conjugaison : listes de verbes et futur de l'indicatif
- **Date** : 2026-11-28
- **Contexte** : demande du parent : réviser la conjugaison sur le même principe de combat, avec des listes de verbes gérées dans l'espace parent comme les listes de mots, et un choix du temps. Pour l'instant : futur de l'indicatif.
- **Décision** :
  - **Moteur** (`src/game/conjugation.ts`), calculé sur l'appareil, sans service extérieur : 1er, 2e et 3e groupes ; radicaux irréguliers (être, avoir, aller, faire, pouvoir, vouloir, savoir, devoir, -cevoir, voir sauf prévoir/pourvoir, -venir, -tenir, falloir, -valoir, pleuvoir, -mouvoir, -asseoir, -courir, mourir, -envoyer, -cueillir, -quérir) ; 1er groupe : è devant e muet (lèverai, achèterai), doublement pour -eler/-eter (appellerai, jetterai) sauf exceptions, -oyer/-uyer en -ie (nettoierai) ; pronominaux avec élision (m'amuserai) ; impersonnels (falloir, pleuvoir : seulement « il »).
  - **Choix d'orthographe** : orthographe traditionnelle (céderai, payerai, assiérai). Les variantes admises (cèderai, paierai, assoirai) ne sont pas acceptées pour l'instant.
  - **Verbes non pris en charge** (-oir non listés, mots qui ne sont pas des verbes) : refusés à la saisie, avec la liste des refus. Un aperçu (« je ») est affiché sous chaque liste pour vérifier.
  - **Listes de verbes** (`kf.verb-lists`) : nom, temps (au moins un), modes (au moins un), verbes ; créer, modifier, supprimer, comme les listes de mots.
  - **Modes** : réponse affichée ; réponse affichée 3 s ; réponse à trouver. En « à trouver » (et après le délai en « 3 s »), la réponse est **révélée après une faute** pour que l'enfant recopie la bonne forme au lieu de rester bloqué ; le PERFECT reste réservé aux réponses sans faute.
  - **Combat** : consigne « pronom · infinitif » (« tu · finir »), l'enfant tape la forme conjuguée sans le pronom sujet, avec le pronom réfléchi pour un pronominal (« te laveras »). Chaque verbe une fois, ordre et personne tirés au sort (personnes en rotation). Vie de l'adversaire = longueur totale des réponses (D-033).
  - **Accueil** : troisième activité « Conjuguer des verbes » (liste, temps et mode si plusieurs, mémorisés dans `kf.settings`).
  - Une partie de conjugaison n'est **pas comptée** dans l'arbre de techniques.
  - Un verbe dont l'infinitif est dans les mots bloqués est retiré de la partie.
  - Les tables du moteur et les tests utilisent des verbes du français courant : c'est de la grammaire, pas une liste de l'enfant (AGENTS.md, règle 2).
- **Questions ouvertes** : toutes les personnes pour chaque verbe (partie plus longue) ? Taper aussi le pronom sujet (« j'aimerai ») ? Prochains temps à ajouter.

## D-039 — Conjugaison : orthographes admises, parties mélangées, rappel de la règle, délai progressif
- **Date** : 2026-11-28
- **Contexte** : réponses du parent aux questions ouvertes de D-038.
- **Décision** :
  - **Orthographes admises** : en plus de la traditionnelle, le combat accepte cèderai (é → è, réforme de 1990), paierai (-ayer), assoirai (asseoir), et è pour les -eler/-eter qui doublent (épèlerai), sauf appeler, jeter et leurs composés. La forme traditionnelle reste celle qui est affichée. Le moteur bascule sur la variante dès que la frappe s'en écarte (`alternativeFor`, `retarget`).
  - **Parties mélangées** : 12 consignes (`VERB_ROUND_LENGTH`) tirées parmi tous les couples verbe × personne ; chaque verbe au moins une fois ; un verbe peut revenir avec une autre personne ; jamais deux fois de suite le même verbe quand c'est possible ; jamais deux fois la même consigne.
  - **Pronom** : l'enfant tape seulement le verbe (inchangé).
  - **Rappel de la règle** avant de jouer : carte « Rappel : Futur de l'indicatif » (terminaisons, verbes en -re, irréguliers courants, « tu tapes seulement le verbe »), bouton « C'est parti ! ». Les touches frappées avant sont ignorées.
  - **Délai de réponse progressif** (exception au principe « pas de chrono punitif », demandée par le parent) : aucun en facile ; moyen : 5 s + 1,2 s par lettre ; difficile : 3 s + 0,7 s par lettre (`answerDelayMs`). Barre qui rétrécit, sans chiffres. Délai dépassé : une seule riposte par consigne (comptée comme une faute), et la réponse s'affiche.
  - Garde-fou : avec une liste, l'adversaire ne tombe qu'à la dernière lettre de la dernière consigne, même si une orthographe admise n'a pas la même longueur que la traditionnelle.
- **Statut** : durées et longueur de partie **provisoires**, à calibrer avec l'enfant. Le délai ne concerne que la conjugaison : à étendre aux autres activités si le parent le souhaite.

## D-040 — Conjugaison : imparfait de l'indicatif
- **Date** : 2026-12-13
- **Contexte** : demande du parent : ajouter l'imparfait de l'indicatif aux temps proposés.
- **Décision** :
  - Nouveau temps `imparfait-indicatif`, à cocher dans une liste de verbes comme le futur ; choix du temps à l'accueil quand la liste en propose plusieurs (inchangé).
  - **Moteur** : radical de « nous » au présent + -ais, -ais, -ait, -ions, -iez, -aient. Être → ét-. 1er groupe : infinitif sans -er, avec ç et ge devant a (commençais, mangeais ; commencions, mangions) ; pas d'accent ni de doublement (levais, appelais). 2e groupe : -iss- (finissais), y compris répartir, assortir, asservir. 3e groupe : table des radicaux (`IMPERFECT_STEMS`) : -venir/-tenir, partir, sortir, dormir, sentir, servir, ouvrir, offrir, courir, fuir, voir (voy-), -cevoir, faire (fais-), prendre (pren-), dire, lire, écrire, boire, croire, rire, -uire, -indre (craign-, peign-, joign-), -aître, vaincre, résoudre, coudre, plaire… Autres -re : infinitif sans -re (vendais, mettais).
  - **Orthographes admises** : asseoir → asseyais (affichée) et assoyais (acceptée), comme au futur (D-039).
  - **Rappel de la règle** avant de jouer : carte « Rappel : Imparfait de l'indicatif » (règle de « nous » au présent, terminaisons, être, -cer/-ger).
  - L'aperçu de l'espace parent montre « je » à chaque temps de la liste (aimer → aimerai / aimais).
- **À vérifier** : test court avec l'enfant (une liste au futur et à l'imparfait), ressenti à noter ici.

## D-041 — iPad : toucher l'écran ouvre le clavier à l'écran
- **Date** : 2026-12-13
- **Contexte** : retour du parent : sur iPad (Safari), le clavier à l'écran n'apparaît pas pendant le combat. Le champ de frappe invisible (D-037) existe, mais Safari sur iPad n'ouvre le clavier que si le champ reçoit le focus pendant un toucher ; le focus donné au début du combat ou après un délai est ignoré.
- **Décision** :
  - Toucher l'écran de combat (hors bouton) donne le focus au champ de frappe, pendant le toucher : le clavier de l'iPad s'ouvre.
  - Sur écran tactile seulement (`hover: none` et `pointer: coarse`), un bouton « ⌨ Touche ici pour écrire » s'affiche tant que le clavier à l'écran est fermé (détecté par la hauteur de `visualViewport`), et se cache pendant le rappel de la règle. Invisible sur le Mac.
  - Si le champ avait déjà le focus sans clavier (focus donné hors toucher), on le retire puis on le redonne pendant le toucher : sinon Safari n'ouvre rien.
  - Le champ de frappe est en 16 px : en dessous, Safari zoome la page au focus. Pas de zoom au double toucher sur l'écran de combat (`touch-action: manipulation`).
  - Lecture de la frappe inchangée : le texte inséré est lu par l'événement `input` (D-037), ce qui marche aussi avec le clavier à l'écran (dont `keydown` porte souvent « Unidentified »). Correction et majuscule automatiques restent coupées.
- **À vérifier** : test court sur l'iPad (clavier qui s'ouvre, mot visible au-dessus du clavier, accents par appui long), ressenti à noter ici.

## D-042 — Conjugaison : plus de délai de réponse, réponse masquée gardée après une faute
- **Date** : 2026-12-13
- **Contexte** : retour du parent : le délai de réponse est trop stressant, et la réponse s'affiche dès la première faute de frappe, ce qui empêche l'enfant de chercher.
- **Décision** :
  - **Délai de réponse supprimé** (annule ce point de D-039) : plus de barre, plus de riposte au délai dépassé, quelle que soit la difficulté. Retour au principe « pas de chrono punitif ».
  - **Réponse masquée** (« à trouver », et « affichée 3 s » une fois masquée) : une faute ne la dévoile plus. L'adversaire riposte (sans K.O. en facile) et l'enfant réessaie. Elle s'affiche au bout de 3 fautes sur la même consigne (`REVEAL_AFTER_ERRORS`), pour qu'il ne reste pas bloqué.
- **À vérifier** : avec l'enfant, si 3 fautes est le bon seuil.

## D-043 — Combattants d'énergie : quatre nouveaux adversaires originaux
- **Date** : 2026-12-13
- **Contexte** : demande du parent : plus d'adversaires différents, tirés au hasard, dans l'esprit des combats d'énergie des dessins animés (auras, boules d'énergie, transformations). Règle du projet : personnages par défaut **originaux**.
- **Décision** :
  - Quatre adversaires ajoutés au catalogue (`ENEMY_IDS`) : Guerrier de l'orage, Automate cuivré, Lézard des sables, Colosse de lave. Le tirage reste celui de D-032 (8 adversaires, jamais le même deux fois de suite).
  - Aucun nom, design, couleur signature ni attaque repris d'une franchise : seules les idées génériques du genre (aura, boule d'énergie, crête qui grandit) sont utilisées.
  - Pas de générateur d'images disponible : les planches sont dessinées par code (`scripts/draw-fighters.py`, Pillow), même format que les autres (12 cadres de 48 × 48, contour sombre d'1 px), via le manifeste.
  - **Entrée en scène** : à son apparition, l'adversaire joue une fois sa pose `special` (900 ms : aura puis boule d'énergie pour les nouveaux), puis se met en garde. Elle a lieu au chargement du combat, pas en réponse à une faute, pour ne pas rendre l'erreur spectaculaire. Le héros garde sa pose `special` sans déclencheur.
  - Mêmes règles que les autres adversaires : seule l'apparence change. Les animations restent celles de D-032 (entre les frappes), le plancher de vie en facile est inchangé.
- **À vérifier** : test court avec l'enfant : lisibilité des nouveaux personnages à côté du héros, et s'il en préfère certains.
