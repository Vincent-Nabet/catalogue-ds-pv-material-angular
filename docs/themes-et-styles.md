# Thèmes et styles

## Principe

Tout le thème est porté par des **classes sur `<html>`**, posées par `ThemeService`, et par le mixin Sass `mat.theme()` d'Angular Material, qui émet des variables CSS `--mat-sys-*`. Comme `mat.theme()` utilise `light-dark()`, **un seul bloc de couleur par thème** suffit pour le clair et le sombre : le mode ne fait que changer `color-scheme`.

Le catalogue propose 6 palettes Material prédéfinies et 4 thèmes du design system (`tokens/`), ces derniers générés à part : voir la section suivante. S'y ajoutent les **thèmes importés** par l'utilisateur (zip de tokens, dans le navigateur) : voir plus bas.

### Thèmes du design system : générés et branchés

`npm run themes` produit dans `src/styles/themes-app/` des variables CSS MD3 + custom et un mixin Angular Material (`_themes-app.scss`) à partir des tokens. Le CSS est chargé par `angular.json`, le mixin est inclus par `styles.scss` pour les classes `theme-app`, `theme-app-medium-contrast`, `theme-app-high-contrast` et `theme-app-monochrome` (entrées « Design system… » du sélecteur). Détails, options et intégration : [generation-themes.md](generation-themes.md).

### Thèmes importés dans le navigateur

Un thème importé (page « Thèmes importés », voir [fonctionnel.md](fonctionnel.md#thèmes-importés)) passe par le **même pont Material** que les thèmes du design system, sans Sass dans le navigateur :

- classes sur `<html>` : `theme-imp-<id>-<famille>` (id technique `imp-` + 6 caractères ; famille = suffixe de classe, `standard` pour la famille sans suffixe) pour les variables, et **`theme-importe`**, marqueur du pont Material ;
- `styles.scss` : `html.theme-importe` rejoint la liste de sélecteurs qui inclut `themes-app.theme()` (un seul bloc pour `theme-importe` et toutes les classes `theme-app*`). Le mixin n'émet que des `--mat-sys-*: var(--md-sys-*)` (valeurs figées, indépendantes des tokens) : il fonctionne tel quel pour n'importe quel jeu de tokens ;
- un élément **`<style id="catalogue-theme-importe">`** dans `<head>`, créé ou mis à jour par `ThemeService`, contient le CSS **du seul thème actif** (toutes ses familles) ; il est retiré quand on revient à un autre thème ;
- **spécificité** : les variables `--md-sys-*` et `--app-*` sont posées sous `html.theme-imp-<id>-<famille>` (0,1,1), pas sous `.theme-imp-…` seul : le `:root` du CSS statique (0,1,0) ne peut pas l'emporter par l'ordre des feuilles. Le CSS importé ne contient **aucun `:root`** (un seul `:root` laissé changerait les formes et la typographie de tous les thèmes tant que le `<style>` est présent) ;
- le clair/sombre vient de `color-scheme` (classes `scheme-*`) et `light-dark()` : rien de spécifique à l'import.

Vérifié dans Chrome : pour les 4 familles × clair/sombre, les 405 variables personnalisées (`--md-*`, `--mat-*`, `--app-*`) et leurs couleurs résolues sont identiques entre le thème intégré et le même zip importé (0 différence).

## `src/styles.scss`

```scss
@use 'sass:list';
@use '@angular/material' as mat;

$themes: (
  "azur":   (mat.$azure-palette,  mat.$blue-palette),
  "violet": (mat.$violet-palette, mat.$magenta-palette),
  "rose":   (mat.$rose-palette,   mat.$red-palette),
  "vert":   (mat.$green-palette,  mat.$spring-green-palette),
  "orange": (mat.$orange-palette, mat.$yellow-palette),
  "cyan":   (mat.$cyan-palette,   mat.$chartreuse-palette),
);   // (primaire, tertiaire) ; les clés sont entre guillemets (sinon « violet » est lu comme une couleur Sass)

html { @include mat.theme((color: (primary: azure, tertiary: blue), typography: Poppins, density: 0)); }
html.theme-<id>   { @include mat.theme((color: (primary: …, tertiary: …))); }   // boucle @each
html.density-<n>  { @include mat.theme((density: -n)); }                          // n de 0 à 4
html.scheme-light  { color-scheme: light; }
html.scheme-dark   { color-scheme: dark; }
html.scheme-system { color-scheme: light dark; }
```

Le `body` utilise `--mat-sys-surface`, `--mat-sys-on-surface` et `--mat-sys-body-medium`. Les `<h1>` de page (`main h1`) utilisent `--mat-sys-headline-medium`. Deux classes utilitaires servent aux pages Fondations : `.page-intro` (introduction sous le `<h1>`) et `.specimen-contenu` (contenu d'un specimen ancré en haut), voir [architecture.md](architecture.md). Une animation `apparition-page` (fondu + léger glissement, 220 ms, désactivée avec `prefers-reduced-motion`) s'applique à tout composant routé : `main > router-outlet + *`.

## Partial `src/styles/_roles.scss`

Mixins Sass « rôle de couleur appliqué à un composant Material » (`roles.checkbox(secondary)`, `roles.button(error)`…), partagés par les pages de composants. Ce n'est pas une feuille globale : rien n'est émis tant qu'une page ne l'inclut pas. Il est résolu par `stylePreprocessorOptions.includePaths: ["src/styles"]` (`angular.json`), donc `@use 'roles';` suffit dans un `styles:` inline. Les classes `.secondaire`, `.tertiaire`, `.erreur` restent propres à chaque page. Les mixins par rôle acceptent aussi `custom` (variables `--r-f`, `--r-sf`, `--r-c`, `--r-sc` posées par `ColorFamilyScope`) pour les familles `--app-color-*` du design system. Voir [ajouter-un-composant.md](ajouter-un-composant.md) §5.

## Surcharges Angular Material `src/styles/material-angular/`

Un fichier par composant Material officiel (pour l'instant `button.scss`), à côté de `themes-app/` dont il utilise les variables (`--mat-sys-*`). Chaque fichier expose un mixin `theme()` écrit avec les mixins `mat.<composant>-overrides` (noms de jetons validés à la compilation) ; `styles.scss` l'inclut dans le bloc des thèmes du design system (`html.theme-app*`, `html.theme-importe`), donc les thèmes Angular Material prédéfinis ne sont pas touchés. Les règles sont dans la couche CSS `material-angular` : une surcharge hors couche (classe de page, rôle de couleur `.secondaire`) garde toujours la main.

| Fichier | Surcharge | Source |
|---|---|---|
| `button.scss` | Les cinq types, les états, les trois tailles et le contour de Figma, par jetons `mat.button-overrides` (tableau ci-dessous) | Figma « Button 2 » |

**Bouton : correspondance avec Figma.** Aucun sélecteur sur une classe interne de Material : attribut `matButton`, pseudo-classes natives, `aria-disabled` et classes `app-button-*` posées par le template. Le préfixe `app` est la variable Sass `$prefixe` de `button.scss` : il sert aux classes (`app-button-large`) **et** aux variables du design system (`--app-color-neutral-0`), jamais aux `--mat-*`. Il doit correspondre à celui des variables générées par `npm run themes` ; le changer (`@use '…/button' with ($prefixe: '…')` dans `styles.scss`) oblige à renommer les classes écrites à la main dans les templates et les stories. L'attribut `matButton` doit être écrit en dur (`matButton="filled"`) : avec une liaison `[matButton]="…"` il n'est pas rendu dans le DOM et la surcharge ne s'applique pas.

| Figma | Template |
|---|---|
| Type=Primary | `matButton="filled"` |
| Type=Secondary | `matButton="tonal"` |
| Type=Tertiary | `matButton="filled" class="app-button-tertiary"` |
| Type=Tertiary Light | `matButton="tonal" class="app-button-tertiary-light"` |
| Type=Delete | `matButton="filled" class="app-button-delete"` |
| Size=SMALL / MEDIUM / LARGE | `app-button-small` (32 px) / **aucune classe** (40 px : Medium est la taille par défaut des variantes `filled` et `tonal`) / `app-button-large` (48 px) |
| Outline=Leading | `app-button-outline` (Primary, Tertiary, Delete ; sans effet pour Secondary, identique au repos dans Figma, et pour Tertiary Light, sans variante) |
| State=Disabled | `disabled` ou `disabledInteractive` : fond `on-surface` à 10 %, texte `outline` |
| State=Hovered | automatique : fond et texte du type (Primary : fond `inverse-primary`) ; avec contour, le trait disparaît |
| State=Pressed / Focused | identiques au repos dans Figma : la couche d'état de Material (10 % / 12 %) et son anneau de focus restent |
| Icon, Text Label | contenu (`<mat-icon>`, texte) ; l'icône prend 14 / 16 / 20 px selon la taille |

Les jetons (hauteur, marges, décalage de l'icône, typographie `label-small` / `label-medium` / `label-large`) viennent de la maquette. Medium est posé comme défaut sur `html` (marge 16 px, espace icône-texte 4 px, `label-medium`, icône 16 px ; Material : 24 px, 8 px, `label-large`, 18 px) : **tous** les boutons `filled` et `tonal` des thèmes du design system suivent Medium sans classe ; `elevated`, `outlined` et texte, ainsi que les thèmes Angular Material prédéfinis, gardent le rendu Material. La hauteur par défaut n'est pas fixée (elle suit la densité du thème : 40 px en densité 0) ; seules les classes `app-button-small` et `app-button-large` la fixent. La taille de l'icône est la seule propriété posée directement (sur `mat-icon`, hors couche : Material la règle hors couche). La largeur minimale de 64 px de Material est conservée : un petit bouton au libellé court fait 64 px de large au lieu de 62 px dans Figma. Material anime le trait du contour (280 ms) quand il disparaît au survol.

**Limite connue : contrastes de la maquette.** Les jetons liés dans Figma (texte `on-*` sur le fond du type) ne garantissent pas 4,5 : 1 hors du thème Standard clair. Mesuré dans le navigateur, paires fond / texte, 4 familles, clair et sombre :

| Thème | Paires sous 4,5 : 1 |
|---|---|
| Standard clair | aucune (désactivé 3,4 : 1, exempté) |
| Standard sombre | Secondary survol 1,3 ; Tertiary contour 1,4 ; Tertiary Light repos 1,5 et survol 1,4 |
| Contraste moyen clair (défaut) | Primary survol 1,4 ; Primary contour 1,0 ; Tertiary contour 1,1 ; Tertiary Light repos 1,8 |
| Contraste moyen sombre | Primary survol 2,7 ; Secondary survol 1,6 ; Tertiary contour 1,1 ; Tertiary Light repos 2,5 et survol 1,7 |
| Contraste élevé clair | Primary survol 1,3 ; Primary contour 1,0 ; Secondary survol 1,8 ; Tertiary contour 1,1 ; Tertiary Light survol 1,8 |
| Contraste élevé sombre | Primary survol 2,2 ; Tertiary contour 1,1 |
| Monochrome clair | Primary survol 1,7 ; Primary contour 1,0 ; Tertiary contour 1,0 ; Tertiary Light repos 1,3 (désactivé 3,7 : 1, exempté) |
| Monochrome sombre | Primary survol 1,8 ; Secondary survol 1,7 ; Tertiary contour 1,1 ; Tertiary Light repos 1,9 et survol 1,7 |

Delete + Outline : Figma lie fond, trait et texte à `error` (texte invisible) ; la surcharge garde l'intention probable (fond transparent). Ce sont des décisions de design à prendre avec le designer avant de généraliser. Vérification dans Storybook : « Composants / Bouton » (`Playground` avec contrôles, `Tous les types`, `Primaire survol`). Hovered, Pressed et Focused ne se forcent pas dans Storybook : survoler, cliquer ou tabuler.

## Combinaisons

| Axe | Valeurs | Classe sur `<html>` |
|---|---|---|
| Thème | azur, violet, rose, vert, orange, cyan ; thèmes du design system (`app`, `app-medium-contrast`…) | `theme-<id>` |
| Thème importé | un par famille de chaque import | `theme-imp-<id>-<famille>` + `theme-importe` |
| Mode | light, dark, system | `scheme-<mode>` |
| Densité | 0 à −4 (4 px par cran) | `density-<n>` (n = valeur absolue) |

La densité agit sur la hauteur des composants (champs, boutons, listes…). Elle n'affecte pas les composants de contexte « tâche » (datepicker, menus).

## Ajouter un thème

1. `styles.scss` : ajouter une entrée dans `$themes` (clé entre guillemets).
2. `core/theme/themes.ts` : étendre le type `ThemeId` et ajouter `{ id, group, label, shortLabel, color }` à `THEMES` (`group` = sous-menu du sélecteur, voir `THEME_GROUPS`) (la couleur sert de pastille d'aperçu, valeur approchée du primaire).
3. Le service, le sélecteur et l'accueil s'adaptent seuls (compteur « N thèmes » dérivé de `THEMES.length`).

## Typographie

- **Poppins** (graisses 300, 400, 500, 600) chargée par `<link>` Google Fonts dans `index.html`, et passée à `mat.theme()` (`typography: Poppins`).
- Les styles du shell et des pages utilisent les variables de la typographie Material (`--mat-sys-title-large`, `--mat-sys-label-large`, `--mat-sys-body-medium`…), jamais de tailles en dur.
- Le code des snippets utilise la police monospace du navigateur.
- Hors ligne, le navigateur retombe sur sa police par défaut.

## Icônes

- **Material Symbols Outlined**, chargée par `<link>` Google Fonts.
- `<mat-icon>` pointe dessus grâce à `MatIconRegistry.setDefaultFontSetClass('material-symbols-outlined')` (voir `app.config.ts`). Les noms d'icônes sont des ligatures (`smart_button`, `progress_activity`…) : hors ligne, le nom s'affiche en texte.
- Les axes de la police se règlent avec `font-variation-settings` (`'FILL' 1`, `'wght' 700`, `'opsz' 48`).
- Les icônes de `mat-icon` sont décoratives par défaut (`aria-hidden="true"`). Pour une icône porteuse de sens : `aria-hidden="false"` + `aria-label`.

## Variables CSS utiles

| Besoin | Variable |
|---|---|
| Fond de page / texte | `--mat-sys-surface` / `--mat-sys-on-surface` |
| Texte secondaire | `--mat-sys-on-surface-variant` |
| Cadre d'un specimen | `--mat-sys-surface-container-low`, bordure `--mat-sys-outline-variant`, rayon `--mat-sys-corner-medium` |
| Couleurs d'accent | `--mat-sys-primary`, `--mat-sys-on-primary`, `--mat-sys-primary-container`, `--mat-sys-tertiary-container`, `--mat-sys-secondary-container` |
| Erreur | `--mat-sys-error` |
| Élévation | `--mat-sys-level1` … `--mat-sys-level5` |
| Formes | `--mat-sys-corner-small` / `medium` / `large` / `extra-large` / `full` |

## Jetons de composants surchargés

| Où | Jetons |
|---|---|
| Barre d'outils du shell | `mat.toolbar-overrides` (`container-background-color`, `container-text-color`), `mat.icon-button-overrides` (`icon-color`, `state-layer-color`) |
| Sidenav du shell | `mat.sidenav-overrides` (`container-background-color`) |
| Page Bouton (tailles) | `mat.button-overrides` (`{filled,tonal,outlined,text,protected}-{container-height,horizontal-padding,label-text-size}`), `mat.icon-button-overrides` (`state-layer-size`, `icon-size`) |
| Page Icône (couleurs) | `mat.icon-overrides` (`color`) |

Les surcharges de composants passent par les **mixins Sass `mat.<composant>-overrides`** (noms de jetons validés à la compilation), jamais par des variables `--mat-<composant>-*` écrites à la main. Les valeurs sont des jetons système (`--mat-sys-*`) dès qu'il en existe un ; voir [ajouter-un-composant.md](ajouter-un-composant.md) §5.

Toutes les variables `--mat-sys-*` sont surchargeables (en CSS ou avec `mat.theme-overrides`).

### Ce qui n'a pas de jeton système

`mat.theme()` n'émet ni jeton d'espacement, de hauteur ou de taille d'icône, ni jetons de mouvement (`--mat-sys-motion-*`). Restent donc en dur, faute d'équivalent : espacements et marges du catalogue, hauteurs/marges des boutons de la page Bouton, tailles des icônes, `letter-spacing`, `line-height` et `opacity` du shell, durées de transition de l'accueil, aperçu des pastilles de thème (`themes.ts`, couleurs affichées avant d'appliquer le thème).

## Styles du shell

- **Barre d'outils** : fond primaire, texte `on-primary`, logo dans une tuile `color-mix(on-primary 18 %)`, ombre `level2`. Le focus du lien de marque est un contour `on-primary`.
- **Sidenav** : fond `surface-container-low`, largeur 288 px, angles droits arrondis (`corner-large`), catégories en `label-large` majuscules, couleur primaire, avec icône 20 px.
- **Contenu** : `main` centré, `max-width: 1440px`, marges 32 px (16 px sous 600 px).
- **Accueil** : bandeau dégradé `primary-container` → `tertiary-container`, grande icône décorative, pastilles de compteurs, cartes avec tuile `secondary-container`, bordure primaire et ombre au survol.
