# Progression : arbre de techniques

## Arbre

```
                 ┌── haute ──┬── maj-accents ──┐
repos ───────────┤           │                 ├── mots ── phrases
                 └── basse ──┴── chiffres ─────┘
```

- `repos` est la première étape, toujours disponible.
- `haute` et `basse` s'ouvrent après `repos`.
- `maj-accents` et `chiffres` s'ouvrent après `haute` **et** `basse`.
- `mots` s'ouvre après `maj-accents` **et** `chiffres`.
- `phrases` s'ouvre après `mots`.

## Étapes et touches (disposition AZERTY, Mac)

| Id | Étape | Touches / contenu | Prérequis |
|---|---|---|---|
| `repos` | Rangée de repos | `Q S D F` · `J K L M` · Espace. Repères : F et J (touches à relief). | — |
| `haute` | Rangée haute | `A Z E R T` · `Y U I O P` | `repos` |
| `basse` | Rangée basse | `W X C V B N` · `,` `;` | `repos` |
| `maj-accents` | Majuscules et accents | Maj + lettres ; accents `é è à ç` sur la rangée des chiffres ; accents composés (ê, ë, ô…) par touches mortes. | `haute`, `basse` |
| `chiffres` | Chiffres | `0` à `9` (rangée des chiffres, avec Maj sur AZERTY). | `haute`, `basse` |
| `mots` | Mots | Mots entiers issus des listes de révision. | `maj-accents`, `chiffres` |
| `phrases` | Phrases | Phrases courtes issues des listes de révision. | `mots` |

> Les touches du Mac cible (chiffres avec Maj, touches mortes des accents composés) restent à vérifier sur la machine réelle avant le lot « mots ».

## Contenu des exercices (D-034, provisoire)

Le combat dépend de l'étape travaillée (`src/game/exercise.ts`).

| Étapes | Contenu |
|---|---|
| `repos`, `haute`, `basse`, `maj-accents`, `chiffres` | 15 éléments par combat : des **groupes générés** de 2 à 4 touches (environ 70 % de touches de l'étape, le reste parmi les touches déjà travaillées), complétés par les **mots de la liste choisie** qui n'utilisent que des touches déjà travaillées (au plus 40 %). Le tout est mélangé. Le texte est toujours affiché. |
| `mots`, `phrases` | Les mots jouables de la liste choisie, chacun une fois, dans un ordre tiré au sort (D-033). Les modes « caché après 3 s » et « dictée » s'appliquent ici seulement. |

- Les touches sont **cumulées** : une étape inclut celles de ses prérequis (« haute » = repos + haute).
- `maj-accents` : majuscules en tête de groupe seulement, accents `é è à ç`. Pas de majuscules accentuées (Maj + é donne « 2 » sur AZERTY Mac) ni de touches mortes pour l'instant.
- Pas d'espace entre les éléments : chaque groupe se tape comme un mot.
- La vie de l'adversaire vaut toujours le nombre de touches de l'exercice (D-033).

> **Accueil (D-036)** : l'enfant choisit d'abord « Entraîner le clavier » (étapes de touches : repos, haute, basse, majuscules et accents, chiffres) ou « Réviser une liste » (la liste entière, sans condition de progression). Une révision n'est pas comptée dans l'arbre. Les étapes `mots` et `phrases` ne sont plus proposées dans l'entraînement du clavier pour l'instant.

## Critère de déblocage

Une étape se débloque lorsque **toutes ses prérequises** sont maîtrisées : **précision ≥ 90 % sur chacune des 3 dernières sessions** de la prérequise.

- Précision d'une session = touches justes / touches frappées (bonnes + fautes).
- Aucun critère de vitesse.
- Choix provisoire (D-016) : « 3 sessions » = les 3 dernières, consécutives. Reste à confirmer (question ouverte).
- Une étape débloquée ne se referme jamais.

## Enregistrement

- Une session est enregistrée à la fin du combat, sur l'étape travaillée, choisie à l'accueil parmi les étapes débloquées (D-028). Sans étape ouverte valide, c'est la rangée de repos.
- Une étape verrouillée ne reçoit pas de session.
- Seuls les agrégats sont stockés (durée non, frappes individuelles non) : voir docs/data-contracts.md et D-017.

## Déblocage et rejeu

- Une étape débloquée reste accessible : l'enfant peut la rejouer à tout moment.
- Un rejeu ne retire rien à la progression.
