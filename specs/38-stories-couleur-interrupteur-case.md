# Spec #38 : couleurs des stories de l'interrupteur et de la case à cocher

## Contexte

Issue : [#38 « Ajouter la couleur aux stories de l'interrupteur et de la case à cocher »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/38).

**Décision humaine** (relayée sur l'issue) : **Go**, taille M. Le brief du PO demande, pour `mat-slide-toggle` (#30) et `mat-checkbox` (#34), les mêmes classes de couleur globales que le bouton (`secondary`, `tertiary`, `error`, `success`, `info`, `warning` ; `primary` = aucune classe), un contrôle `color` dans le Playground et une story `Colors`. Hors périmètre du brief : familles `--app-color-*` automatiques (`perso`), refonte des pages du catalogue, couleur des autres composants, écarts de taille, de forme et d'opacité, Signal Forms, `tokens/` et thèmes générés.

Les valeurs « mesurées » ci-dessous l'ont été dans Chrome (`chrome-159`), avec un prototype jetable (non livré, retiré du dépôt) : deux feuilles de styles et une story de test montrant les 7 couleurs sur la case et l'interrupteur, dans plusieurs états.

### Constat (`main` à `8f2139f`)

- `src/styles/material-angular/` contient `button.scss`, `fab.scss` et `icon-button.scss`, rien pour la case ni l'interrupteur. `src/styles.scss` les `@use` (lignes 8 à 10) et inclut leur mixin `theme()` dans le bloc `:is(#{$selecteurs-themes-app}) { … }` : les classes ne s'appliquent donc **qu'aux thèmes du design system** (`html.theme-app*`, `html.theme-importe`), pas aux palettes Material (`azur`, `violet`…).
- `_roles.scss` a déjà `@mixin checkbox($role)` et `@mixin slide-toggle($role)` (jetons `mat.checkbox-overrides` et `mat.slide-toggle-overrides`), utilisés seulement par les classes **locales** des pages (`.secondaire`, `.tertiaire`, `.erreur`, `.invalide`, `.perso`, en français). La page de la case ajoute `.invalide` (jetons `unselected-*` et `label-text-color` en `--mat-sys-error`, exemple « Case non cochée en erreur »).
- `.storybook/stories/bouton.stories.ts` : constante `COLORS`, contrôle `color` (`select`, `table: { category: '' }`, défaut `primary`), story `Colors` avec `docs.source.code` littéral. Il écrit la classe ainsi : `color === 'primary' ? '' : color`, ce qui écrirait `class="undefined"` si `color` manquait ; la spec exige mieux (critère 8).
- `.storybook/stories/interrupteur.stories.ts` (6 stories : `Playground`, `States`, `Variants`, `Disabled`, `Options`, `SquareShape`, nom d'index `Square Shape`) et `.storybook/stories/case-a-cocher.stories.ts` (6 stories : `Playground`, `States`, `Disabled`, `Variants`, `Options`, `Nested`) n'ont ni `COLORS`, ni contrôle `color`, ni story `Colors`.
- Aucun élément de classe `secondary`, `tertiary`, `error`, `success`, `info` ou `warning` n'est posé sur un `mat-checkbox` ou un `mat-slide-toggle` dans `src/`, `projects/` ou `.storybook/` ; aucune règle globale `.error`, `.info`… n'existe dans `src/styles*`, `.storybook/` ni `projects/` (vérifié par `grep`). `bouton.page.ts` ne contient ni `mat-checkbox` ni `mat-slide-toggle`.
- `ng build` : `Initial total` = **825,28 kB** (`styles` : 97,61 kB). Seuil d'avertissement `880kB`, erreur `1MB` (`angular.json`).
- `@angular/material` installé : **22.3.0** (`package-lock.json`).

### Jetons Material réellement disponibles (code installé : `checkbox/_m3-checkbox.scss`, `slide-toggle/_m3-slide-toggle.scss`, `fesm2022/checkbox.mjs`, `fesm2022/slide-toggle.mjs`)

**Case à cocher** : `--mat-checkbox-*`, 33 jetons lus par le CSS installé. Ceux qui servent :

| Besoin | Jetons |
|---|---|
| Coche et carré **sélectionné** (cochée **et** indéterminée) | `selected-icon-color`, `selected-hover-icon-color`, `selected-focus-icon-color`, `selected-checkmark-color`, `selected-hover-state-layer-color`, `selected-focus-state-layer-color`, `selected-pressed-state-layer-color` |
| Carré **décoché** | `unselected-icon-color`, `unselected-hover-icon-color`, `unselected-focus-icon-color`, `unselected-hover-state-layer-color`, `unselected-focus-state-layer-color`, `unselected-pressed-state-layer-color` |
| **Libellé** | `label-text-color` |
| États désactivés | `disabled-label-color`, `disabled-selected-icon-color`, `disabled-unselected-icon-color`, `disabled-selected-checkmark-color` : jetons **distincts**, non surchargés |

`selected-pressed-icon-color` existe dans le Sass (`_m3-checkbox.scss`) mais **aucune règle du CSS installé ne le lit** (absent de `checkbox.mjs`) : le poser est inutile, mais sans effet nuisible (le mixin `roles.checkbox` le pose). Il n'y a pas de jeton `unselected-pressed-icon-color`. L'état indéterminé n'a **pas de jeton propre** : le CSS installé lui applique les jetons `selected-*` (`:indeterminate ~ .mdc-checkbox__background` reprend `selected-icon-color` ; la barre reprend `selected-checkmark-color`).

**Interrupteur** : `--mat-slide-toggle-*`. Les 12 jetons de couleur « allumé » du mixin `roles.slide-toggle` sont tous lus par le CSS installé : `selected-track-color`, `selected-hover-track-color`, `selected-focus-track-color`, `selected-pressed-track-color`, `selected-handle-color`, `selected-hover-handle-color`, `selected-focus-handle-color`, `selected-pressed-handle-color`, `selected-icon-color`, `selected-hover-state-layer-color`, `selected-focus-state-layer-color`, `selected-pressed-state-layer-color`. Les états éteint (`unselected-*`) et désactivé (`disabled-*`) ont leurs jetons propres.

### Réponse à la question du PO (case à cocher, `error`)

> `error` doit-il colorer aussi décochée, indéterminée et libellé, comme Figma et la section « invalide » du catalogue ?

**Oui, les jetons Material le permettent : la spec le demande, sans réduction à l'état coché.** Preuves mesurées (prototype, thème `app`) :

- **Décochée** : `unselected-icon-color` / `-hover-` / `-focus-` posés sur `mat-checkbox.error` colorent le contour du carré. Mesuré, clair `rgb(179, 38, 30)`, sombre `rgb(255, 180, 171)`, **au repos, au survol (souris) et au focus clavier** (la case primaire, elle, passe de `rgb(70, 72, 63)` à `rgb(26, 26, 26)` au survol).
- **Indéterminée** : même rendu que cochée (jetons `selected-*`) : fond et contour `error`, barre `on-error`.
- **Libellé** : `label-text-color` colore le texte (`rgb(179, 38, 30)` clair, `rgb(255, 180, 171)` sombre).
- **Désactivées** : inchangées. Une case `error` désactivée (décochée, cochée, indéterminée) garde exactement les couleurs d'une case primaire désactivée (jetons `disabled-*`, gris à 38 %), y compris le libellé : la règle Material `.mat-mdc-checkbox-disabled` l'emporte sur `label-text-color` (mesuré : libellé `color(srgb 0.101961 0.101961 0.101961 / 0.38)`, identique à la primaire).

Les cinq autres couleurs (`secondary`, `tertiary`, `success`, `info`, `warning`) ne colorent **que** l'état sélectionné (cochée et indéterminée) : pas de variante dans Figma, le modèle est celui du bouton. L'interrupteur n'a pas de variante `error` dans Figma : seul son état allumé est coloré, comme le fait déjà la page du catalogue.

### Mesures du prototype (thème `app`, `globals=theme:app;scheme:…`)

Case cochée (carré, puis coche), valeurs `rgb` ; la ligne « primary » est le rendu **sans classe** :

| Couleur | Clair : carré | Clair : coche | Sombre : carré | Sombre : coche |
|---|---|---|---|---|
| primary (aucune classe) | 134, 163, 21 | 26, 26, 26 | 188, 208, 120 | 38, 48, 0 |
| secondary | 65, 84, 0 | 255, 255, 255 | 189, 197, 154 | 41, 48, 21 |
| tertiary | 60, 241, 154 | 0, 56, 33 | 139, 215, 168 | 0, 57, 31 |
| error | 179, 38, 30 | 255, 255, 255 | 255, 180, 171 | 105, 0, 5 |
| success | 71, 122, 20 | 26, 26, 26 | 165, 214, 106 | 28, 55, 0 |
| info | 0, 102, 255 | 255, 255, 255 | 173, 198, 255 | 0, 46, 105 |
| warning | 168, 95, 0 | 26, 26, 26 | 255, 185, 92 | 72, 41, 0 |

Interrupteur allumé : la piste prend la couleur du carré ci-dessus, la poignée la couleur de coche (`on-<couleur>`), et au survol la poignée prend le conteneur (`secondary` : `rgb(217, 223, 188)`, `error` : `rgb(249, 222, 220)`, clair). Éteint et désactivé : identiques à l'interrupteur primaire.

Mesures annexes :

- **Thèmes Material** (`theme:azur`) : les 6 classes n'ont **aucun effet** (jetons vides sur l'hôte, carré cochée `rgb(0, 92, 187)` comme la primaire).
- **axe-core 4.14.1** sur la story de test (7 couleurs × case décochée, cochée, indéterminée, désactivées + interrupteurs allumé, éteint, désactivés ; Design system clair et sombre) : **0 violation** (`color-contrast` comprise).
- **Contraste coche / carré** (clair, WCAG, graphique ≥ 3:1) : `success` 3,37:1 et `warning` 3,57:1 (coche `#1a1a1a`), les autres de 4,83:1 à 8,97:1 ; sombre : de 7,60:1 à 8,26:1. Ces valeurs viennent des familles `on-*` du design system.
- **Taille du bundle** : avec les deux feuilles du prototype, `Initial total` = **836,40 kB** (+11,12 kB, `styles` 97,61 → 108,73 kB). Cause : chaque règle de couleur est précédée de la longue liste `:is(html.theme-importe, html.theme-app…)`.
- **Captures** (`npm run captures`) : les pages `case-a-cocher`, `interrupteur` et `tableau` donnent des PNG **identiques octet par octet** entre deux exécutions sur le même code, et avec ou sans le prototype, pour `--themes=app,azur --schemes=light,dark`. La page `bouton` ne l'est **pas** : sur `main` seul, 3 des 4 captures de deux exécutions successives diffèrent. Pour `bouton`, la comparaison fiable est celle des styles calculés (propriétés triées : identiques entre deux exécutions, et identiques avec le prototype).
- **Outils** : `--themes=tous` donne une liste vide (`ThemeId = string` dans `themes.ts`) : toujours passer les thèmes explicitement. Le thème par défaut du script est `azur`, pas `app`. Sans Chrome connu, définir `CHROME_PATH`.

## Histoire utilisateur

En tant que designer ou intégrateur qui consulte Storybook,
je veux choisir la couleur d'une case à cocher (`mat-checkbox`) ou d'un interrupteur (`mat-slide-toggle`) par un contrôle `color`, voir les 7 couleurs côte à côte dans une story `Colors` et copier le code d'intégration correspondant (`class="secondary"`, rien pour `primary`), comme pour les boutons,
afin de ne plus deviner ni relire le code des pages du catalogue pour retrouver les classes de couleur de ces deux composants.

## Critères d'acceptation

Définitions communes :

- **Fichiers de stories** : `.storybook/stories/case-a-cocher.stories.ts` et `.storybook/stories/interrupteur.stories.ts`.
- **Storybook construit** : `storybook-static/` produit par `npm run build-storybook`, servi en HTTP local. Une story est ouverte par `iframe.html?id=<id>&viewMode=story&globals=theme:app;scheme:light` (Design system clair) ou `…scheme:dark` (sombre), ou `theme:azur;scheme:light` (palette Material). Sans précision, les critères de rendu valent pour **clair et sombre**.
- **Story terminée sans erreur** : le canal de la preview émet `storyFinished` avec `status: 'success'` pour cette story, sans `playFunctionThrewException`, `storyThrewException` ni `storyErrored` ; `<body>` n'a pas la classe `sb-show-errordisplay`.
- **Ids, avec l'accent** (encodé `formulaires-case-%C3%A0-cocher` dans une URL) : `formulaires-case-à-cocher--colors`, `formulaires-case-à-cocher--playground` ; `formulaires-interrupteur--colors`, `formulaires-interrupteur--playground`. Les ids des stories existantes ne changent pas.
- **COLORS** : les 7 valeurs, dans cet ordre : `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`. **Classes** : les 6 dernières. `primary` n'a jamais de classe.
- **Variables de couleur** d'une couleur `c`, lues sur `<html>` (`getComputedStyle(document.documentElement).getPropertyValue(…)`, espaces retirés) :
  - `secondary`, `tertiary`, `error` : `fg` = `--mat-sys-<c>`, `on-fg` = `--mat-sys-on-<c>`, `container` = `--mat-sys-<c>-container`, `on-container` = `--mat-sys-on-<c>-container` ;
  - `success`, `info`, `warning` : `fg` = `--app-color-<c>`, `on-fg` = `--app-color-on-<c>`, `container` = `--app-color-<c>-container`, `on-container` = `--app-color-on-<c>-container`.
- **Couleur résolue** d'une variable : couleur calculée (`getComputedStyle(sonde).color`) d'une sonde `<span>` posée sous `#storybook-root` avec `style="color: var(<variable>)"`. Elle sert d'attendu pour toute couleur rendue (les valeurs mesurées plus haut en sont la valeur actuelle dans le thème `app`).
- **Hôte** : l'élément `mat-checkbox` ou `mat-slide-toggle`. **Jeton posé** : `getComputedStyle(hôte).getPropertyValue('--mat-checkbox-<jeton>')` (resp. `--mat-slide-toggle-<jeton>`), valeur non vide, égale à celle de la variable de couleur attendue. Pour `primary`, les jetons de couleur listés aux critères 3 à 5 sont **vides** sur l'hôte.
- **États d'une case** lus sur l'`<input>` natif de rôle `checkbox` (comme la spec #34) : décochée (`checked === false`, `indeterminate === false`), cochée (`checked === true`), indéterminée (`indeterminate === true`, `aria-checked="mixed"`). **Interrupteur** : l'élément de rôle `switch`, `aria-checked`.
- **Mesure de rendu** : les tests peuvent lire des éléments internes de Material **pour mesurer** (carré de la case : l'élément qui suit l'`<input>` dans son conteneur, `.mdc-checkbox__background` dans 22.3.0 ; texte du libellé : l'élément qui porte le nœud texte ; piste et poignée de l'interrupteur : pseudo-éléments de `.mdc-switch__track` et `.mdc-switch__handle`). Ces noms internes sont interdits dans le CSS livré (critère 1), pas dans un test.
- **Code affiché** d'une story : `parameters.docs.source.code` si présent, sinon le résultat de `parameters.docs.source.transform(code, { args })` ; côté outils d'IA, le bloc entre clôtures de `npx storybook tools docs show-story --storyId <id>`.
- **Comparaison à `main`** : les images et les instantanés sont produits aussi par une copie jetable de `origin/main` (`git worktree add` dans un dossier temporaire, `npm ci`, `ng serve --port 4301`), atteinte par `BASE_URL=http://localhost:4301`, avec `CHROME_PATH` défini si Chrome n'est pas au chemin habituel.

1. **Feuilles de styles : forme (source pour les interdits, CSS compilé pour les jetons)**
   Étant donné les fichiers `src/styles/material-angular/checkbox.scss` et `src/styles/material-angular/slide-toggle.scss` et `src/styles.scss`,
   Quand on lit le **source** de ces trois fichiers, puis qu'on **compile** `src/styles.scss` en CSS (`npx sass --no-source-map --load-path=node_modules src/styles.scss`, ou `sass.compile('src/styles.scss', { loadPaths: ['node_modules'] })` depuis un test : `sass` est déjà en `devDependencies` ; vérifié sur `main` à `8f2139f` : code de sortie 0, aucun message, environ 1 s, 82 ko de CSS ; `--load-path=src/styles` est inutile),
   Alors, **dans le source** : chacun des deux fichiers expose un `@mixin theme()` ; `styles.scss` les `@use` (alias `material-checkbox`, `material-slide-toggle`, après `material-icon-button`) et inclut `material-checkbox.theme()` puis `material-slide-toggle.theme()` **dans le bloc** `:is(#{$selecteurs-themes-app}) { … }` qui inclut déjà les trois autres (pas dans un thème Material prédéfini) ;
   et **dans le source** des deux fichiers, aucun `.mat-mdc-`, `.mdc-`, `::ng-deep`, `[class*`, `!important`, ni couleur en dur (`#` suivi de 3 à 8 chiffres hexadécimaux, `rgb(`, `rgba(`, `hsl(`, `oklch(`) ; **ni jeton de forme, de taille ou d'opacité** : `slide-toggle.scss` ne contient pas `shape`, `size`, `width`, `height` ni `opacity`, `checkbox.scss` ni `shape`, `size`, `opacity` (la vérification porte sur les noms de jetons, les commentaires n'en contiennent pas non plus). Le source n'impose **ni forme ni table** : le dev peut y écrire `mat.checkbox-overrides((…))` / `mat.slide-toggle-overrides((…))` ou réutiliser `roles.checkbox()` / `roles.slide-toggle()` de `_roles.scss` (dont les jetons n'apparaissent alors pas dans ces fichiers) : aucune vérification de jeton ni de valeur ne lit ce texte ;
   et **dans le CSS compilé**, les règles dont le **sélecteur** contient `mat-checkbox` ou `mat-slide-toggle` (les propriétés `--mat-checkbox-*` des blocs `html.density-*`, déjà présentes dans la sortie, ne comptent pas : seul le sélecteur compte) sont toutes :
   - dans `@layer material-angular` (aucune hors couche) ;
   - de sélecteur `<préfixe> mat-checkbox.<classe>` (resp. `mat-slide-toggle.<classe>`) où `<préfixe>` est **le même** `:is(html.theme-importe, html.theme-app, …)` que celui de la règle `[matButton].secondary` du même CSS compilé, et `<classe>` l'une des 6 : jamais une classe nue ni un autre élément ;
   - présentes pour chacune des 6 classes, sur chacun des deux composants ;
   - composées uniquement de propriétés `--mat-checkbox-<jeton>` (resp. `--mat-slide-toggle-<jeton>`) dont la valeur est **exactement** `var(--mat-sys-…)` (`secondary`, `tertiary`, `error`) ou `var(--app-color-…)` (`success`, `info`, `warning`), sans valeur en dur ;
   - et, pour chaque classe, l'**ensemble** des déclarations de ses règles (fusionnées, quel que soit le nombre de règles) est exactement : case, les 7 jetons `selected-*` du critère 3 (plus, toléré, `selected-pressed-icon-color` valant `fg`, que `roles.checkbox` pose et que le CSS de Material ne lit pas) et, pour `error` seulement, en plus les 7 jetons du critère 4 ; interrupteur, les 12 jetons du critère 5 ; chaque jeton vaut la variable de couleur attendue (`fg`, `on-fg`, `container`, `on-container` de la classe, voir « Variables de couleur »). Aucun autre jeton : ni forme, ni taille, ni opacité, ni état désactivé.

2. **Périmètre des fichiers**
   Étant donné la branche d'implémentation,
   Quand on lance `git diff --name-status origin/main...HEAD`, hors `specs/` et `src/tests/`,
   Alors on obtient `A src/styles/material-angular/checkbox.scss`, `A src/styles/material-angular/slide-toggle.scss`, `M src/styles.scss`, `M .storybook/stories/case-a-cocher.stories.ts`, `M .storybook/stories/interrupteur.stories.ts`, et **rien d'autre**, à l'exception facultative de fichiers de `docs/` et de `CLAUDE.md` (mise à jour de passages devenus inexacts, voir Risques) ;
   et `git diff origin/main...HEAD -- src/styles.scss` n'ajoute que 4 lignes (2 `@use`, 2 `@include`) et n'en retire aucune ;
   et `git diff --quiet origin/main...HEAD` sort avec le code 0 pour `src/styles/material-angular/button.scss`, `fab.scss`, `icon-button.scss`, `src/styles/_roles.scss`, `src/styles/themes-app/`, `tokens/`, `TOKENS-*.md`, `.storybook/preview.ts`, `.storybook/preview-head.html`, `.storybook/main.ts`, `.storybook/inventaire.ts`, `src/app/`, `projects/`, `package.json`, `package-lock.json` et `angular.json`.

3. **Case à cocher : couleurs de l'état sélectionné**
   Étant donné l'une des 6 classes `c` posée sur un `mat-checkbox`, thème Design system, clair puis sombre,
   Quand on lit ses jetons et son rendu cochée **et** indéterminée,
   Alors les jetons posés `selected-icon-color`, `selected-hover-icon-color`, `selected-focus-icon-color` valent `fg`, `selected-checkmark-color` vaut `on-fg`, et `selected-hover-state-layer-color`, `selected-focus-state-layer-color`, `selected-pressed-state-layer-color` valent `fg` ;
   et le carré (fond et contour) est de la couleur résolue de `fg` et la coche (cochée) ou la barre (indéterminée) de celle de `on-fg` (valeurs du tableau des mesures) ;
   et sans classe (`primary`), les 7 jetons sont vides et le carré vaut `rgb(134, 163, 21)` (clair) / `rgb(188, 208, 120)` (sombre).

4. **Case à cocher `error` : décochée, libellé, désactivées**
   Étant donné un `mat-checkbox` de classe `error`, thème Design system, clair puis sombre,
   Quand on lit ses jetons et son rendu,
   Alors les jetons `unselected-icon-color`, `unselected-hover-icon-color`, `unselected-focus-icon-color`, `unselected-hover-state-layer-color`, `unselected-focus-state-layer-color`, `unselected-pressed-state-layer-color` et `label-text-color` valent la variable `--mat-sys-error` ;
   et décochée : le contour du carré est la couleur résolue de `--mat-sys-error` (`rgb(179, 38, 30)` clair, `rgb(255, 180, 171)` sombre), fond transparent ; la souris posée sur la case (`page.mouse.move`) ou le focus clavier (Tab) ne changent pas ce contour ;
   et le texte du libellé a cette même couleur, quel que soit l'état (décochée, cochée, indéterminée) ;
   et **désactivée** (`disabled`, avec ou sans `disabledInteractive`) : décochée, cochée et indéterminée ont exactement les couleurs calculées (carré, coche, libellé) de la même case **sans classe** et désactivée, libellé compris (gris à 38 %) ;
   et pour `secondary`, `tertiary`, `success`, `info` et `warning`, les jetons `unselected-*` et `label-text-color` sont **vides**, la case décochée et le libellé ont exactement les couleurs calculées de la case sans classe.

5. **Interrupteur : couleurs de l'état allumé**
   Étant donné l'une des 6 classes `c` posée sur un `mat-slide-toggle`, thème Design system, clair puis sombre,
   Quand on lit ses jetons et son rendu allumé,
   Alors les 4 jetons `selected-track-color`, `selected-hover-track-color`, `selected-focus-track-color`, `selected-pressed-track-color` valent `fg` ; `selected-handle-color` vaut `on-fg` ; `selected-hover-handle-color`, `selected-focus-handle-color`, `selected-pressed-handle-color` valent `container` ; `selected-icon-color` vaut `on-container` ; `selected-hover-state-layer-color`, `selected-focus-state-layer-color`, `selected-pressed-state-layer-color` valent `fg` ;
   et la piste allumée est de la couleur résolue de `fg`, la poignée de celle de `on-fg` (valeurs mesurées : voir plus haut) ; au survol de la souris, la poignée prend la couleur résolue de `container` ;
   et **éteint** et **désactivé** (allumé ou non) : piste, poignée et libellé ont exactement les couleurs calculées du même interrupteur **sans classe** ;
   et sans classe (`primary`), les 12 jetons sont vides.

6. **Thèmes Material : classes sans effet**
   Étant donné le thème `azur` (`globals=theme:azur;scheme:light`),
   Quand on ouvre la story `Colors` de chaque composant,
   Alors sur chaque hôte les jetons des critères 3 à 5 sont vides et chaque rendu (carré, coche ou barre, piste, poignée, libellé) est identique à celui du même composant sans classe (carré coché `rgb(0, 92, 187)`), y compris les cases indéterminées de la story de la case.

7. **`--mat-*-shape` et jetons hors couleur inchangés**
   Étant donné les stories `Playground`, `Colors`, `States`, `Variants`, `Disabled`, `Options` de l'interrupteur et toutes celles de la case,
   Quand on lit `--mat-slide-toggle-track-shape` et `--mat-slide-toggle-handle-shape` sur chaque `mat-slide-toggle`,
   Alors ils sont vides, sauf dans `SquareShape` (qui garde `--mat-sys-corner-small` et `--mat-sys-corner-extra-small`) ; la story `SquareShape` reste identique dans son fichier (`InterrupteurCarre` inchangé).

8. **Contrôle `color` du Playground et code d'intégration**
   Étant donné le `Playground` de chacun des deux fichiers,
   Quand on lit sa méta et ses `argTypes`,
   Alors `parameters.controls.include` vaut exactement, pour l'interrupteur `['checked', 'color', 'state', 'hideIcon', 'labelPosition', 'fullWidth', 'label', 'ariaLabel']`, pour la case `['checked', 'indeterminate', 'color', 'state', 'labelPosition', 'required', 'label', 'ariaLabel']` ; les `argTypes` déclarés ont exactement ces clés ;
   et `color` : `select`, options exactement `COLORS` (7, dans l'ordre), défaut `'primary'`, `table: { category: '' }` (le nom `color` est celui d'une entrée de Material), avec une `description` non vide ;
   et le tableau de contrôles de la page Docs affiche une ligne de plus qu'avant (8 lignes), dont `color`, sans propriété interne ni section « properties » ou « methods » ;
   et `render` et `parameters.docs.source.transform` appellent **la même fonction** du fichier ;
   et le `transform` renvoie exactement une ligne, `class="…"` **en premier** (comme `class="invalide" required` du catalogue), les autres attributs dans l'ordre existant :

   | Composant, args (autres à leur défaut) | Résultat |
   |---|---|
   | case, défauts | `<mat-checkbox>Libellé</mat-checkbox>` (inchangé) |
   | case, `color: 'secondary'` | `<mat-checkbox class="secondary">Libellé</mat-checkbox>` |
   | case, `color: 'primary'`, ou `color` **absent**, ou `''` | `<mat-checkbox>Libellé</mat-checkbox>` |
   | case, `color: 'error'`, `checked: true`, `indeterminate: true`, `labelPosition: 'before'`, `required: true`, `state: 'disabled (focusable)'`, `label: 'Conditions'` | `<mat-checkbox class="error" checked [indeterminate]="true" labelPosition="before" required [disabledInteractive]="true" disabled>Conditions</mat-checkbox>` |
   | case, `color: 'warning'`, `label: ''` | `<mat-checkbox class="warning" aria-label="Tout sélectionner" />` |
   | case, `color: 'success'`, `label: 'Tom & Jerry <b>'` | `<mat-checkbox class="success">Tom &amp; Jerry &lt;b&gt;</mat-checkbox>` |
   | case, `color: 'x" onclick="y'` (hors liste), ou `'Secondary'`, ou `'primary secondary'` | `<mat-checkbox>Libellé</mat-checkbox>` (liste blanche : jamais de classe hors des 6) |
   | interrupteur, défauts | `<mat-slide-toggle>Libellé</mat-slide-toggle>` (inchangé) |
   | interrupteur, `color: 'tertiary'` | `<mat-slide-toggle class="tertiary">Libellé</mat-slide-toggle>` |
   | interrupteur, `color` absent, `''` ou `'primary'` | `<mat-slide-toggle>Libellé</mat-slide-toggle>` |
   | interrupteur, `color: 'error'`, `checked: true`, `hideIcon: true`, `labelPosition: 'before'`, `fullWidth: true`, `state: 'disabled (focusable)'`, `label: 'Mode'` | `<mat-slide-toggle class="error" checked hideIcon labelPosition="before" [fullWidth]="true" [disabledInteractive]="true" disabled>Mode</mat-slide-toggle>` |
   | interrupteur, `color: 'info'`, `label: ''` | `<mat-slide-toggle class="info" aria-label="Mode avion" />` |
   | interrupteur, `color: 'x" onclick="y'` | `<mat-slide-toggle>Libellé</mat-slide-toggle>` |

   Tous les autres cas de la spec #34 (critère 5) et de la spec #30 (critère 5) restent vrais au caractère près quand `color` est absent ou `'primary'`.

9. **Rendu du Playground selon `color`**
   Étant donné le Storybook construit, Design system clair puis sombre,
   Quand on ouvre `…--playground` de chaque composant puis qu'on règle `color` à chacune des 7 valeurs (événement `updateStoryArgs`, les autres args à leur défaut, puis `checked: true`),
   Alors `#storybook-root` contient un seul composant, dont la liste de classes contient la classe `c` pour les 6 classes et **aucune** des 6 pour `primary` ; ses jetons et sa couleur de rendu sont ceux des critères 3 et 5 ;
   et, case seulement, avec `color: 'error'` : `checked: false` (décochée), puis `indeterminate: true`, donnent les rendus du critère 4 (contour décoché, fond de l'indéterminée) ;
   et revenir à `color: 'primary'` retire la classe et vide les jetons.

10. **Story `Colors` de la case à cocher**
    Étant donné `formulaires-case-à-cocher--colors`,
    Quand on l'ouvre (Design system clair puis sombre),
    Alors elle contient exactement **14** cases : pour chaque couleur de `COLORS`, dans l'ordre, une case **cochée** puis une case **indéterminée** (soit, dans l'ordre du DOM, `primary` cochée, `primary` indéterminée, `secondary` cochée, `secondary` indéterminée, etc.), toutes actives, non requises, libellé après ; les 7 cochées ont pour noms accessibles `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`, les 7 indéterminées `primary (indéterminée)`, `secondary (indéterminée)`, `tertiary (indéterminée)`, `error (indéterminée)`, `success (indéterminée)`, `info (indéterminée)`, `warning (indéterminée)` ; chaque case porte la classe de sa couleur (aucune pour `primary`) ; les cochées ont `checked === true`, les indéterminées `indeterminate === true`, `checked === false` et `aria-checked="mixed"` (voir « États d'une case ») ; toutes sont rendues comme au critère 3 (cochée et indéterminée : même carré et même coche ou barre) ;
    et la disposition est une ligne par couleur (nom de la couleur, case cochée, case indéterminée), comme `Colors` des boutons ; seul l'ordre du DOM ci-dessus est vérifié ;
    et son code affiché (page Docs et `show-story`) contient exactement ces 15 lignes, au caractère près, sans `NgComponentOutlet`, `<div` ni `style="` :
    ```html
    <!-- Cochée, puis indéterminée. error colore aussi la case décochée et son libellé -->
    <mat-checkbox checked>primary</mat-checkbox>
    <mat-checkbox [indeterminate]="true">primary (indéterminée)</mat-checkbox>
    <mat-checkbox class="secondary" checked>secondary</mat-checkbox>
    <mat-checkbox class="secondary" [indeterminate]="true">secondary (indéterminée)</mat-checkbox>
    <mat-checkbox class="tertiary" checked>tertiary</mat-checkbox>
    <mat-checkbox class="tertiary" [indeterminate]="true">tertiary (indéterminée)</mat-checkbox>
    <mat-checkbox class="error" checked>error</mat-checkbox>
    <mat-checkbox class="error" [indeterminate]="true">error (indéterminée)</mat-checkbox>
    <mat-checkbox class="success" checked>success</mat-checkbox>
    <mat-checkbox class="success" [indeterminate]="true">success (indéterminée)</mat-checkbox>
    <mat-checkbox class="info" checked>info</mat-checkbox>
    <mat-checkbox class="info" [indeterminate]="true">info (indéterminée)</mat-checkbox>
    <mat-checkbox class="warning" checked>warning</mat-checkbox>
    <mat-checkbox class="warning" [indeterminate]="true">warning (indéterminée)</mat-checkbox>
    ```
    (ordre des attributs du critère 8 : `class` en premier, puis `checked` ou `[indeterminate]="true"`, comme dans `States`.) Le `docs.source.code` est **littéral** (aucun `${}`), précédé dans le fichier du commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS » (règle `.claude/rules/storybook-code-integration.md`) ; la story n'a pas de `play`.

11. **Story `Colors` de l'interrupteur**
    Étant donné `formulaires-interrupteur--colors`,
    Quand on l'ouvre (Design system clair puis sombre),
    Alors elle contient exactement **7** interrupteurs, dans l'ordre de `COLORS`, tous **allumés** (`aria-checked="true"`), actifs, libellé après, de noms `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`, portant chacun la classe de son nom (aucune pour `primary`), rendus comme au critère 5 ;
    et son code affiché contient exactement ces 8 lignes, mêmes interdits qu'au critère 10, `docs.source.code` littéral, même commentaire dans le fichier, pas de `play` :
    ```html
    <!-- Seul l’état allumé est coloré ; éteint et désactivé gardent le rendu du thème -->
    <mat-slide-toggle checked>primary</mat-slide-toggle>
    <mat-slide-toggle class="secondary" checked>secondary</mat-slide-toggle>
    <mat-slide-toggle class="tertiary" checked>tertiary</mat-slide-toggle>
    <mat-slide-toggle class="error" checked>error</mat-slide-toggle>
    <mat-slide-toggle class="success" checked>success</mat-slide-toggle>
    <mat-slide-toggle class="info" checked>info</mat-slide-toggle>
    <mat-slide-toggle class="warning" checked>warning</mat-slide-toggle>
    ```
    (apostrophe typographique U+2019 dans le commentaire, comme les autres textes de ces fichiers.)

12. **Ordre des stories, `Colors` sans `play`, stories existantes inchangées**
    Étant donné `storybook-static/index.json`,
    Quand on liste les entrées `story` des titres `Formulaires/Interrupteur` et `Formulaires/Case à cocher`,
    Alors les noms, dans l'ordre, sont `Playground`, `Colors`, `States`, `Variants`, `Disabled`, `Options`, `Square Shape` pour l'interrupteur et `Playground`, `Colors`, `States`, `Disabled`, `Variants`, `Options`, `Nested` pour la case, avec les ids du critère « Ids » (7 stories chacun) ; les entrées `docs` `formulaires-interrupteur--docs` et `formulaires-case-à-cocher--docs` existent ; la liste des 9 titres distincts de la spec #34 (critère 3) est **inchangée** ;
    et `Colors` n'a pas de `play` (la case y compris, avec ses 14 cases) : seules `States`, `Disabled` et `Options` en ont (specs #30 et #34, critère 12) ; les 7 stories de chaque fichier se terminent sans erreur ;
    et `States`, `Variants`, `Disabled`, `Options` (et `Nested`, `SquareShape`) gardent leur rendu, leur code affiché et leur `play` : les critères de rendu et de code des specs #30 (7, 8, 9 à 13) et #34 (6 à 12) passent tels quels.

13. **Pages du catalogue et boutons : rendu identique**
    Étant donné le catalogue servi par `ng serve` (Design system `app` et palette `azur`, clair et sombre),
    Quand on lance `npm run captures -- --routes=case-a-cocher,interrupteur,tableau --themes=app,azur --schemes=light,dark --out=<dossier>` sur la branche et sur la copie de `origin/main`,
    Alors les 12 images sont **identiques octet par octet** à celles de `main` (comparées par `Buffer.equals`), après un **contrôle de déterminisme** : deux exécutions successives sur `main` donnent des images identiques entre elles (sinon le critère est échoué comme inexploitable, pas ignoré) ;
    et pour `/composants/bouton` (thèmes `app`, clair et sombre), dont les PNG ne sont pas déterministes (mesuré), on compare à la place l'instantané des styles calculés : pour chaque élément `[matButton], [matFab], [matMiniFab], [matIconButton]`, la chaîne `tagName|className|texte|` suivie de toutes ses propriétés calculées **triées par nom**, `nom:valeur;` ; les listes sont égales à celles de `main` (après contrôle de déterminisme sur `main`) ;
    et `npm run captures` n'affiche aucun message console d'erreur pour ces pages.

14. **Accessibilité : axe sans violation, Design system clair et sombre**
    Étant donné le Storybook construit,
    Quand on ouvre chacune des 14 stories (7 par fichier) avec `globals=theme:app;scheme:light` puis `scheme:dark`, qu'on attend la fin de la story (y compris `play`), puis qu'on lance axe-core (version installée) sur `#storybook-root`,
    Alors les 28 analyses (14 stories × 2 modes) renvoient **0 violation** (règles par défaut, `color-contrast` comprise), et `<html>` porte `theme-app` et `scheme-light`, respectivement `scheme-dark` ;
    et, case seulement, sur `…--playground` réglé à `color: 'error'`, **6 configurations** : {décochée (`checked: false`, `indeterminate: false`), cochée (`checked: true`), indéterminée (`indeterminate: true`)} × {libellé par défaut, `label: ''` (nom par `aria-label`)}, chacune en clair et en sombre : 6 × 2 = **12 analyses de plus**, 0 violation, soit **40 analyses au total** (28 + 12).

15. **Budget du bundle initial**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run build`,
    Alors la commande sort avec le code 0, sans avertissement ni erreur de budget, `Initial total` est **≤ 870 kB** (seuil `880kB` − 10 kB de la spec #22, critères 3 et 4 ; prototype : 836,40 kB) et `angular.json` n'est pas modifié.

16. **Contrôles du projet au vert**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run lint`, `npm run build`, `npm test -- --watch=false`, `npm run build-storybook` et `npm run a11y -- --console`,
    Alors les cinq commandes sortent avec le code 0 ;
    et `npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/38-stories-couleur-interrupteur-case` passe, ainsi que les dossiers `30-interrupteur-stories` et `34-case-a-cocher-stories` **après leur mise à jour par le bot tests** (voir Risques). La suite d'acceptation entière n'est pas exigée : 6 tests échouent déjà sur `main` (voir Risques).

17. **Vérifications manuelles (non automatisables)**
    Étant donné `npm run storybook` lancé, thème Design system, clair puis sombre,
    Quand on ouvre la page Docs de `Formulaires/Case à cocher` et de `Formulaires/Interrupteur`,
    Alors « Show code » de `Colors` et du `Playground` est lisible (14 cases cochées et indéterminées pour la case), le panneau « Accessibility » ne signale aucune violation sur `Colors`, l'aspect (carré, coche, barre, piste, poignée, libellé `error`) correspond aux sections « Personnalisation (jetons) » des pages `/composants/case-a-cocher` et `/composants/interrupteur` du catalogue (classes `.secondaire`, `.tertiaire`, `.erreur`, `.invalide`) et à la variante `Error` de Figma pour la case (comparaison visuelle, sans MCP) ; la coche des couleurs `success` et `warning` en clair reste lisible à l'œil. L'icône « Incomplete snippet » est une limite connue (règle `storybook-code-integration.md`).

## Hors périmètre

- Familles `--app-color-*` détectées automatiquement (`perso`), sections « Personnalisation (jetons) » et « Couleurs personnalisées » des pages du catalogue, classes `.secondaire`, `.tertiaire`, `.erreur`, `.invalide`, `.perso` de ces pages (en français, locales, inchangées : elles continuent d'avoir la main, car hors couche).
- Couleur des autres composants Material ; couleur du bouton radio et d'autres composants proches.
- Variante `error` de l'interrupteur à l'état éteint, couleur des états désactivés, du halo de focus, de l'ondulation (`ripple`) : ceux de Material.
- Écarts de taille, de forme (hors `SquareShape` existant) et d'opacité ; largeur de la barre de l'indéterminée.
- Effet des classes dans les palettes Material (`azur`…) : comme `button.scss`, **thèmes du design system uniquement** (critère 6).
- Story `Colors` montrant aussi l'état **décoché** de la case (seule `error` le colore ; il se règle dans le Playground, critère 9). L'état indéterminé, lui, **est** dans la story (critère 10, attendu 3 de l'issue).
- Signal Forms, validation, `mat-error`, intégration à un formulaire.
- Toute modification de `tokens/`, de `TOKENS-*.md`, de `src/styles/themes-*/`, de `_roles.scss`, de `button.scss`, `fab.scss`, `icon-button.scss`, de la page d'un composant du catalogue, de `storySorts` ou de `.claude/rules/`.
- Brancher `/test-stories` (`@storybook/addon-vitest`), toute nouvelle dépendance.

## Impact technique

**Fichiers livrés par le dev** :

| Fichier | Changement |
|---|---|
| `src/styles/material-angular/checkbox.scss` (nouveau) | Mixin `theme()` : pour les 6 couleurs, `mat-checkbox.<c>` dans `@layer material-angular`, 7 jetons `selected-*` du critère 3 (via `mat.checkbox-overrides` ou `roles.checkbox()`) ; pour `error` seulement, les 7 jetons `unselected-*` et `label-text-color` (que `roles.checkbox()` ne pose pas). Seul le **CSS compilé** est vérifié pour les jetons (critère 1). `secondary`, `tertiary`, `error` lisent `--mat-sys-*`, `success`, `info`, `warning` lisent `--app-color-*` (même répartition que `button.scss`). |
| `src/styles/material-angular/slide-toggle.scss` (nouveau) | Même forme : `mat-slide-toggle.<c>`, 12 jetons du critère 5. Les rôles de `_roles.scss` (`checkbox`, `slide-toggle`) ou une table propre au fichier (comme `button.scss`) conviennent, au choix du dev : le critère 1 vérifie le CSS compilé, pas la forme du source ; `_roles.scss` ne change pas (`roles.checkbox()` et `roles.slide-toggle()` construisent `var(--mat-sys-<rôle>)` ou, pour `custom`, `var(--r-*)` : ils ne conviennent donc pas tels quels à `success`, `info` et `warning`, qui lisent `--app-color-*`, ni à la partie `unselected-*` de `error`). |
| `src/styles.scss` | 2 `@use` et 2 `@include` dans le bloc `:is(#{$selecteurs-themes-app})` (critère 1). |
| `.storybook/stories/case-a-cocher.stories.ts` | `COLORS`, `color` dans `PlaygroundArgs`, `argTypes`, `controls.include`, la fonction partagée (liste blanche, `class` en premier), story `Colors` après `Playground` (7 couleurs, cochée puis indéterminée : 14 cases, critère 10). |
| `.storybook/stories/interrupteur.stories.ts` | Idem. |

**Tests d'acceptation** (bot tests, `src/tests/acceptance/38-stories-couleur-interrupteur-case/`) :

- critère 1 : lecture du source des trois fichiers (forme de `styles.scss`, interdits) et **compilation de `src/styles.scss`** par l'API JS de `sass` (`sass.compile('src/styles.scss', { loadPaths: ['node_modules'] })`, vérifiée) ; le CSS obtenu est analysé par un petit découpage de texte (règles, sélecteur, couche, déclarations) sans ajouter de dépendance (`postcss` n'est qu'une dépendance transitive, absente de `package.json`) ;
- critères 2, 8 (déclarations, même fonction, tableau de `transform` appelé sur le source), 10 et 11 (littéral, commentaire), 12 (`index.json`) : lecture de fichiers, `git diff origin/main...HEAD`, `storybook-static/index.json` ;
- critères 3 à 7, 9, 10, 11, 12, 14 : `puppeteer-core` sur `storybook-static` servi en local ; les outils de `src/tests/acceptance/30-interrupteur-stories/outils.mts` et `34-case-a-cocher-stories/outils.mts` (serveur, canal, `changerArgs`, `bilanFin`) conviennent ; sondes et lecture des jetons par `getComputedStyle` ; sur une case désactivée, `click()` natif (jamais `fireEvent.click`, qui la basculerait : spec #34) ;
- critère 13 : `scripts/captures.mjs` (`--routes`, `--themes`, `--schemes`, `--out`, `BASE_URL` ; options vérifiées) et un script d'instantané ; critère 15 : sortie de `npm run build` (voir `budget-initial.acceptance.test.mts`) ; critère 16 : scripts de `package.json` ; critère 17 : manuel.

**Données stockées** : aucune. **Dépendances** : aucune ajoutée (`puppeteer-core`, `axe-core`, `vitest`, `storybook` 11.0.3 déjà en `devDependencies`) ; pas de dépendance runtime.

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) :
  - `open-questions` : non déclenchée, section vide ; la question du PO est tranchée (jetons disponibles, voir plus haut) ;
  - `user-data` : non déclenchée, aucune donnée stockée ;
  - `new-dependency` : non déclenchée, aucune dépendance ;
  - `security` : **à apprécier par le gatekeeper**. Le contrôle `color` entre dans un gabarit Angular : la **liste blanche** du critère 8 (jamais de classe hors des 6, `'x" onclick="y'` ignoré) empêche toute injection, en plus de la limite de Storybook sur les args texte passés par l'URL (`/^[a-zA-Z0-9 _-]*$/`). Ni authentification, ni lien externe, ni secret ; `tokens/` et `src/styles/themes-*/` ne sont pas touchés.
- **Tests d'acceptation existants que cette issue fait échouer par construction** (mesure par lecture des tests ; le rôle tests est **limité à `src/tests/`** : leur mise à jour revient au **bot tests** ; si une correction d'un `*.spec.ts` hors de `src/tests/` s'avérait nécessaire, elle revient au dev) :

  | Test | Ce qu'il fige | À attendre |
  |---|---|---|
  | `30-interrupteur-stories/fichiers`, AC1 (`controls.include`) | 7 contrôles | 8, avec `color` en 2ᵉ position (critère 8) |
  | `30-interrupteur-stories/fichiers`, AC2 | 6 stories dont `Square Shape` | 7, `Colors` en 2ᵉ position |
  | `30-interrupteur-stories/fichiers`, AC4 et `rendu`, AC4 (×2 : clés des `argTypes`, 7 lignes du tableau de contrôles) | 7 clés / 7 lignes | 8 |
  | `30-interrupteur-stories/fichiers`, AC14 (×3) | aucune ligne ajoutée avec `slide-toggle-overrides` ou `--mat-slide-toggle-` ; `material-angular/` inchangé ; `slide-toggle.scss` absent | **contraire** : ces tests interdisent précisément la livraison de cette issue ; les remplacer par le critère 2 de cette spec (les jetons de forme restent interdits, critère 7) |
  | `34-case-a-cocher-stories/fichiers`, AC1, AC2, AC4 et `rendu`, AC4 (×2) | 7 contrôles, 6 stories, 7 lignes | 8, 7 stories, 8 lignes |
  | `34-case-a-cocher-stories/fichiers`, AC13 (×3) | aucune ligne ajoutée avec `checkbox-overrides`, `--mat-checkbox-`, `.mat-mdc-`, `.mdc-`, `::ng-deep` ; `src/styles.scss` et `src/styles/` inchangés ; `checkbox.scss` absent | **contraire**, comme ci-dessus ; garder l'interdit sur `.mat-mdc-`, `.mdc-` et `::ng-deep` (critère 1) |
  | `30-…/fichiers`, AC17 ; `34-…/fichiers`, AC16 | périmètre : seuls le fichier de stories et `inventaire.ts` | déjà en échec sur `main` (ci-dessous) ; les remplacer par le critère 2 |

  Les tests de rendu de #30 et #34 (AC7 à AC15) passent sans changement tant que `color` absent vaut `primary` (critère 8) ; les cas du `transform` de #34 AC5 et de #30 AC5 appellent la fonction **sans** `color` : c'est pourquoi l'absence doit être traitée comme `primary`.
- **Tests déjà en échec sur `main`**, sans lien avec cette issue (mesuré sur `main` à `8f2139f`, branche sans diff, dossiers `28`, `31`, et les fichiers `fichiers` de `30` et `34`, avec `CHROME_PATH`) : **#28 AC11**, **#30 AC16** (diff de l'inventaire) et **#30 AC17**, **#31 AC16**, **#34 AC15** (`--numstat` de l'inventaire) et **#34 AC16**. Ils comparent le diff de leur propre branche, vide depuis la fusion. Ni #28 AC6, #30 AC3 ni #34 AC3 (titres) ne sont touchés : cette issue ne change aucun `title`.
- **Taille du bundle** : +11,12 kB mesurés avec le prototype (`styles` 97,61 → 108,73 kB, total 836,40 kB), car la liste `:is()` des thèmes précède chacune des 12 règles. Marge restante avant le seuil de la spec #22 (870 kB) : 33,6 kB. Le dev peut réduire cette taille (par exemple en posant les jetons communs une seule fois) ; le critère 15 tranche.
- **Contraste de la coche** (non vérifiable par axe, graphique) : `success` 3,37:1 et `warning` 3,57:1 en clair (limite de 3:1) ; ces valeurs viennent de `--app-color-on-success` et `--app-color-on-warning`, des familles du design system générées par `npm run themes` (hors périmètre). Une régénération des thèmes peut les faire passer sous 3:1 : le critère 17 garde un contrôle à l'œil.
- **Effet des classes limité au design system** : choix aligné sur `button.scss` (`:is(#{$selecteurs-themes-app})`) et mesuré (critère 6). Un intégrateur qui copie `class="success"` sous un thème Material (`azur`…) obtient la couleur du thème, sans erreur. Les stories `Playground` documentent déjà « sans le thème Design system, Material applique son rendu par défaut ».
- **Priorité des surcharges** : règles dans `@layer material-angular` ; les classes locales des pages, hors couche (`.secondaire`, `.erreur`, `.invalide`), gardent donc la main, et aucune page ne pose les 6 classes anglaises sur un `mat-checkbox` ou un `mat-slide-toggle` (vérifié par `grep`) : les pages sont inchangées (critère 13).
- **Documentation devenue inexacte** (non testée, hors liste du critère 2 sauf mise à jour facultative) : `docs/ajouter-un-composant.md` (§5, « pas de classe globale, elles toucheraient tous les composants »), `docs/themes-et-styles.md` (« pour l'instant `button.scss` et `fab.scss` », tableau des fichiers), `CLAUDE.md` (« bundle initial ≈ 825,28 kB »). À mettre à jour dans la même PR si le dev le juge utile.
- **Tests de rendu dépendants de Chrome** : sans Chrome, ils sont « skipped » ; les critères 17 et 13 sont alors le repli (manuel). `--themes=tous` ne fonctionne pas dans `npm run captures` (liste vide).
- **Montée de version de Material ou de Storybook** : rendu mesuré avec Material 22.3.0, Storybook 11.0.3 et axe-core 4.14.1 ; les critères 3 à 6 détecteraient un changement de jeton (notamment un `selected-pressed-icon-color` qui deviendrait lu).

## Questions ouvertes

_(aucune)_
