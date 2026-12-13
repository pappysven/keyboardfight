# Design

## Palette

Toutes les couleurs passent par des tokens CSS sur `:root` (`src/style.css`). Pas de couleur en dur ailleurs.

| Token | Hex | Usage | Contraste sur le fond |
|---|---|---|---|
| `--color-bg` | `#14122b` | Fond de page | — |
| `--color-panel` | `#23204a` | Panneaux, arène | — |
| `--color-panel-edge` | `#3b3778` | Bordures | — |
| `--color-ink` | `#f4f1de` | Texte principal | 16,1 : 1 |
| `--color-muted` | `#b8b4dc` | Texte secondaire | 9,2 : 1 |
| `--color-primary` | `#5be38a` | Action principale, bonne touche | 11,1 : 1 |
| `--color-danger` | `#ff7b7b` | Riposte, dégâts | 7,3 : 1 |
| `--color-gold` | `#ffd166` | Titres, PERFECT, focus | 12,7 : 1 |
| `--color-info` | `#6ec6ff` | Libellés HUD, survol | 9,7 : 1 |

Tous les textes atteignent au moins 7 : 1 (niveau AAA). Le thème est sombre uniquement.

## Typographie

| Usage | Police | Source |
|---|---|---|
| HUD, titres, libellés de combat | **Press Start 2P** | `@fontsource/press-start-2p` (auto-hébergée) |
| Textes, consignes, boutons | **Atkinson Hyperlegible** | `@fontsource/atkinson-hyperlegible` (auto-hébergée) |

- Corps de texte : 18 px (17 px sur petit écran). Boutons : 1,05 rem minimum, 56 px de hauteur minimum.
- Les polices sont servies depuis le site : aucune requête vers un CDN.

## Sprites

- Pixel art, cadres natifs (par exemple 32 × 32).
- Affichage **× 3** (96 × 96 px pour un cadre 32 × 32).
- `image-rendering: pixelated` ; aucun lissage ; facteur d'échelle entier uniquement.
- Constante : `SPRITE_SCALE` dans `src/sprites/sprite.ts`.

## Manifeste de personnage

Un personnage = un dossier `public/sprites/<id>/` contenant :

- `manifest.json` (ce document) ;
- une ou plusieurs planches PNG référencées par le manifeste.

Le jeu charge `sprites/placeholder/manifest.json` aujourd'hui. Pour changer de personnage, on change seulement le chemin du manifeste : le code ne change pas.

### Format

```json
{
  "schemaVersion": 1,
  "id": "placeholder",
  "name": "Provisoire (rectangles)",
  "poses": {
    "idle": {
      "sheet": "sheet.png",
      "frameCount": 2,
      "frameDuration": 400,
      "frames": [
        { "x": 0,  "y": 0, "w": 32, "h": 32 },
        { "x": 32, "y": 0, "w": 32, "h": 32 }
      ]
    }
  }
}
```

Les sept poses sont **toutes obligatoires** : `idle`, `punch`, `kick`, `special`, `hit`, `win`, `ko`.

| Champ | Type | Règle |
|---|---|---|
| `schemaVersion` | `1` | Seule la version 1 est connue. |
| `id` | texte | Identifiant du personnage, unique. |
| `name` | texte | Nom affiché (texte alternatif de l'image). |
| `poses.<pose>.sheet` | texte | Planche PNG, chemin **relatif** au manifeste (pas de `/` initial, pas de `..`, pas d'URL). |
| `poses.<pose>.frameCount` | entier ≥ 1 | Doit être égal au nombre d'éléments de `frames`. |
| `poses.<pose>.frameDuration` | entier ≥ 1 | Durée d'**une** image, en millisecondes. |
| `poses.<pose>.frames[]` | liste | Un rectangle `{x, y, w, h}` par image, en pixels de la planche. `x` et `y` ≥ 0 ; `w` et `h` ≥ 1. |

Une incohérence provoque une erreur précise à l'exécution (`ManifestError`), affichée sur l'écran de combat. Le code de validation est dans `src/sprites/manifest.ts`, couvert par des tests.

### Sens des poses

Implémenté dans `src/screens/fight.ts` (fonction `animate`).

| Pose | Quand | Durée |
|---|---|---|
| `idle` | Repos, en attente de la saisie. Retour après chaque pose courte. | — |
| `punch` | Bonne touche : le personnage frappe. Après une faute : l'adversaire riposte. | 250 ms (personnage) / 300 ms (adversaire) |
| `kick` | Combo : bonnes touches rapides d'affilée, le personnage donne un coup de pied. | 600 ms |
| `win` | Mot tapé sans faute (PERFECT) : le personnage pose en vainqueur. | 700 ms |
| `special` | Adversaire seulement : entrée en scène, avant la première frappe (charge d'énergie). | 900 ms |
| `hit` | Riposte : le personnage est touché. | 300 ms |
| `ko` | Défaite : le personnage reste au KO. | jusqu'à la fin |

### Sprites privés

Un personnage basé sur une personne réelle **ne va jamais dans le dépôt**. Le `.gitignore` exclut `public/sprites/*` sauf `placeholder/`. Voir docs/decisions.md (D-007).

## Personnage « perso » (public)

- Dossier : `public/sprites/perso/` (suivi par git, déployé sur le site).
- Planche : `sheet.png`, 12 cadres de 48 × 48 px en une ligne (576 × 48), fond transparent.
- Ordre des cadres : idle ×2, punch ×2, kick ×2, special ×2, hit, win ×2, ko.
- Personnage original, généré à partir d'une description. Ce n'est pas une personne réelle.
- Nom affiché : « Lumi » (nom inventé, sans lien avec une personne).

## Arène de combat

Code : `src/screens/fight-fx.ts` (structure et effets), `src/style.css` (section « Arène de combat »).

- **Couches** : décor (`public/decor/arene.png`), voile dégradé, combattants avec ombre au sol, effets, bannière, barres de vie.
- **Barres de vie** dans l'arène, façon jeu de combat : héros à gauche, adversaire à droite. Une traînée dorée montre un instant la vie perdue ; la barre clignote sous 30 %.
- **Mouvements** : entrée en scène, fente (coup), ruée sautée (combo), recul (coup reçu), saut (PERFECT, victoire), chute (K.O.).
- **Effets** : flash blanc du sprite touché, étincelle d'impact, dégâts flottants, bannières « COMBO ! », « PERFECT ! », « K.O. », secousse de l'arène.
- **Caméra** : sur un combo, le décor, les combattants et les effets zooment brièvement (×1,38, 640 ms) ; les barres de vie et la bannière restent fixes.
- **Bruitages** : synthétisés dans le navigateur (`src/audio/sfx.ts`), sans fichier son : coup, riposte, combo, PERFECT, K.O., victoire. Coupés en mode dictée.
- **Règles** : tout reste dans l'arène ; les effets sont décoratifs (`aria-hidden`) et durent moins de 1,2 s ; `prefers-reduced-motion` supprime déplacements et secousses.
- **Planches** : préparées par `scripts/process-sheet.py` (détourage sans liseré, contour sombre d'1 px, 28 couleurs).

## Adversaires et décors : catalogue et tirage au sort

- Catalogue : `src/game/roster.ts` (`ENEMY_IDS`, `DECOR_IDS`). Chaque combat tire un adversaire et un décor, différents du combat précédent.
- Adversaires : `public/sprites/<id>/` (manifeste + planche, même format que le héros). Décors : `public/decor/<id>.png`.
- Aujourd'hui (8 adversaires) : Gardien de nuit et Ogre de jade (originaux), Gardien de bronze et Gardien de givre (variantes recolorées) ; arène de nuit (originale), lueur chaude et brume (variantes), plage au coucher du soleil (originale).
- Combattants d'énergie (D-043), originaux : Guerrier de l'orage (artiste martial, aura bleu électrique), Automate cuivré (robot à visière, aura verte), Lézard des sables (créature à queue, aura orange), Colosse de lave (géant de pierre dont la crête de flamme grandit quand il se transforme, aura rouge). Dessinés pixel par pixel par `scripts/draw-fighters.py` (squelette commun, une palette et une tête par personnage) : relancer le script régénère planches et manifestes. Pose `special` : cadre 1 = aura d'énergie, cadre 2 = boule d'énergie.
- Les variantes sont produites par `scripts/make-variants.py` à partir des originaux.
- **Ajouter un adversaire** : générer une planche (grille 6 × 2, fond magenta uni), la traiter avec `scripts/process-sheet.py` (options `--bg`, `--fringe`, `--segment` : voir l'en-tête du script ; `--bg magenta-strict` si le personnage a du violet), créer `public/sprites/ennemi-<nom>/` avec son `manifest.json`, puis ajouter l'identifiant à `ENEMY_IDS`. Le `.gitignore` accepte `public/sprites/ennemi-*/`.
- **Ajouter un décor** : déposer un PNG horizontal (environ 1024 × 256) dans `public/decor/`, puis ajouter son nom à `DECOR_IDS`.
- Un test vérifie que chaque entrée du catalogue a bien ses fichiers.

## Placeholder

Le personnage provisoire (`public/sprites/placeholder/`) est une planche PNG de rectangles colorés, générée une fois. Il sert à valider le chargeur, pas à montrer le graphisme définitif.
