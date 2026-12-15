# Spec #30 : stories de l'interrupteur (Formulaires/Interrupteur)

## Contexte

Issue : [#30 « Ajouter les stories de l'interrupteur (Formulaires/Interrupteur) »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/30).

**Décision humaine** (relayée sur l'issue) : **Go**, taille S. Périmètre du brief du PO : un fichier de stories (Playground, 5 groupes de stories, 3 tests `play`) et le champ `story` de l'inventaire. Couleur, Signal Forms et écart d'opacité de piste sont exclus.

### Constat (`main` à `bd271b9`, le 15/12/2026)

- Storybook a 7 titres : `Introduction`, 3 `Fondations/*`, 3 `Boutons et indicateurs/Boutons/*` (`bouton`, `bouton-icone`, `fab`). Aucun fichier `.storybook/stories/interrupteur.stories.ts`.
- `.storybook/inventaire.ts` : 37 cartes, dont 3 avec `story` (Bouton, FAB, Bouton icône), donc 34 « À venir ». La carte `{ label: 'Interrupteur', icon: 'toggle_off', api: 'mat-slide-toggle' }` (catégorie « Formulaires ») n'a pas de `story` ; la catégorie affiche « 0 / 10 avec stories ».
- `.storybook/main.ts` (`storySorts`) cite déjà `'Interrupteur'` sous `'Formulaires'` : aucun changement de tri n'est nécessaire.
- Page du catalogue : `src/app/pages/composants/interrupteur/interrupteur.page.ts`, 5 sections fixes (plus la section générée « Couleurs personnalisées », hors périmètre) :

| Section du catalogue | Spécimens (libellé du spécimen → texte de l'interrupteur, API) |
|---|---|
| États | Éteint → `Désactivé` ; Allumé → `Activé` (`checked`) |
| Variantes | Sans icône → `Sans icône` (`checked hideIcon`) ; Libellé avant → `Libellé avant` (`labelPosition="before"`) |
| Inactifs | Éteint → `Désactivé` (`disabled`) ; Allumé → `Activé` (`checked disabled`) |
| Options | Pleine largeur (`[fullWidth]="true"`) ; Sans libellé visible (`aria-label="Mode avion"`) ; Désactivé mais focalisable (`[disabledInteractive]="true" disabled`) ; Sans ondulation (`[disableRipple]="true"`) |
| Personnalisation (jetons) | Rôles de couleur (`secondaire`, `tertiaire`, `erreur`) ; Forme carrée (`.carre`, `mat.slide-toggle-overrides` : `track-shape: var(--mat-sys-corner-small)`, `handle-shape: var(--mat-sys-corner-extra-small)`) |

### `mat-slide-toggle` installé (vérifié dans `node_modules`)

`@angular/material` **22.3.0** (`package-lock.json` ; `CLAUDE.md` indique encore 22.2.5). Dans `types/slide-toggle.d.ts` et `fesm2022/slide-toggle.mjs` :

- Entrées : `name`, `id`, `labelPosition` (`'before' | 'after'`, défaut `after`), `aria-label` (propriété `ariaLabel`), `aria-labelledby`, `aria-describedby`, `required`, `color` (M2 uniquement, sans effet), `disabled`, `fullWidth`, `disableRipple`, `tabIndex`, `checked`, `hideIcon`, `disabledInteractive`. Sorties : `change`, `toggleChange`.
- Rendu : un `<button role="switch" type="button">` natif porte `aria-checked="true|false"` ; le texte projeté est dans un `<label for=…>` qui nomme le bouton (`aria-labelledby`), sauf si `aria-label` est posé. Deux `<svg aria-hidden="true">` (icônes allumé / éteint) sont rendus dans le bouton sauf avec `hideIcon`.
- `disabled` seul : attribut `disabled` sur le bouton, `tabindex="-1"`, pas d'`aria-disabled`. `disabled` + `disabledInteractive` : pas d'attribut `disabled`, `aria-disabled="true"`, focalisable. Dans les deux cas `_handleClick()` ne bascule pas (`if (!this.disabled)`).
- Bouton natif : Espace et Entrée déclenchent `click`, donc la bascule.
- Jetons de forme (`slide-toggle/_m3-slide-toggle.scss`) : `track-shape` et `handle-shape` valent `corner-full` par défaut ; variables CSS `--mat-slide-toggle-track-shape` et `--mat-slide-toggle-handle-shape`. Le projet a déjà un mixin de **couleur** pour l'interrupteur : `@mixin slide-toggle($role)` dans `src/styles/_roles.scss` (lignes 62-63, appelle `mat.slide-toggle-overrides` avec des jetons `selected-*-color` seulement), inclus sur des classes par la page `interrupteur.page.ts` (`roles.slide-toggle(secondary)`, `tertiary`, `error`, `custom`) ; il ne touche pas à la forme. Les jetons de forme `--mat-slide-toggle-track-shape` et `--mat-slide-toggle-handle-shape` ne sont définis nulle part dans le projet (`git grep -e '--mat-slide-toggle-'` hors `specs/` : aucune occurrence ; `track-shape` n'apparaît dans `src/` que dans les pages `interrupteur`, `curseur` et `barre-progression`, sur des classes ou dans des snippets), et `src/styles/material-angular/` n'a pas de `slide-toggle.scss` (seulement `button.scss`, `fab.scss`, `icon-button.scss`). Ces occurrences existent avant ce chantier : le critère 14 porte donc sur le diff, pas sur l'état du dépôt.

### Tests de stories : `/test-stories` n'est pas utilisable aujourd'hui (vérifié)

Le skill `.claude/skills/test-stories` renvoie à `npx storybook skills test-stories`, qui répond (Storybook 11.0.6 via `npx`, configuration du dépôt) : « This project cannot run story tests: its main config does not list `@storybook/addon-vitest` ». Le critère de succès du brief (« `/test-stories` vert ») n'est donc pas atteignable sans nouvelle dépendance, ce que l'issue exclut. **Décision de la spec** : on n'ajoute pas `@storybook/addon-vitest` ; les tests `play` et axe sont exécutés par les tests d'acceptation, dans un navigateur, sur le Storybook construit (`npm run build-storybook`, `storybook-static/`), avec `puppeteer-core` et `axe-core` déjà en `devDependencies` (comme `scripts/a11y.mjs`). Brancher `/test-stories` sur le projet relève d'une autre issue (voir Hors périmètre).

### Nommage des stories : `Disabled` (tranché)

Les exports des stories existantes sont en anglais, en PascalCase, et nomment ce que la story montre (`Playground`, `Colors`, `Sizes`, `ColorAndSize`) ; l'issue propose `States`, `Variants`, `Disabled`, `Options`, `SquareShape`. On garde ces noms anglais : un nom français (`Inactifs`) serait le seul de Storybook et donnerait un id accentué ou incohérent (`--inactifs` à côté de `--playground`). L'export s'appelle donc **`Disabled`** ; son commentaire JSDoc rappelle qu'il reprend la section « Inactifs » du catalogue.

Écart assumé avec l'issue : le spécimen « Désactivé mais focalisable » reste dans **`Options`**, comme au catalogue (section Options), et non dans `Disabled`. `Disabled` montre exactement la section « Inactifs » (2 spécimens) et les 4 spécimens d'`Options` sont ceux du catalogue. Le 5ᵉ groupe, « Personnalisation (jetons) », est réduit à `SquareShape` : les rôles de couleur sont hors périmètre (couleur).

## User story

En tant que designer ou intégrateur qui consulte Storybook,
je veux trouver l'interrupteur (`mat-slide-toggle`) sous `Formulaires/Interrupteur`, avec un Playground, les mêmes exemples que la page du catalogue et leur code d'intégration copiable,
afin de régler, tester (clavier, accessibilité) et intégrer l'interrupteur sans quitter Storybook, et de voir sa carte de l'Introduction passer de « À venir » à « Stories ».

## Critères d'acceptation

Définitions communes :

- **Fichier de stories** : `.storybook/stories/interrupteur.stories.ts`.
- **Storybook construit** : `storybook-static/` produit par `npm run build-storybook`, servi en HTTP local. Une story est ouverte par `iframe.html?id=<id>&viewMode=story`, avec `&globals=theme:app;scheme:light` (Design system clair) ou `&globals=theme:app;scheme:dark` (Design system sombre).
- **Story terminée sans erreur** : le canal de la preview émet `storyFinished` avec `status: 'success'` pour cette story (et aucun `playFunctionThrewException`, `storyThrewException` ni `storyErrored`) ; `<body>` n'a pas la classe `sb-show-errordisplay`.
- **Interrupteur « X »** : l'élément de rôle `switch` dont le nom accessible est `X`.
- **Code affiché** d'une story : le texte de « Show code » sur sa page Docs, c'est-à-dire `parameters.docs.source.code` si présent, sinon le résultat de `parameters.docs.source.transform(code, { args })`, sinon l'extraction automatique ; côté outils d'IA, la sortie de `npx storybook tools docs show-story --storyId <id>`.
- Les 6 ids : `formulaires-interrupteur--playground`, `--states`, `--variants`, `--disabled`, `--options`, `--square-shape` (préfixe `formulaires-interrupteur`).

1. **Fichier, titre et méta**
   Étant donné le fichier de stories,
   Quand on lit sa méta (`preview.meta({...})`, import `preview from '../preview'`),
   Alors `title` vaut exactement `'Formulaires/Interrupteur'`, `component` vaut `MatSlideToggle` (import `@angular/material/slide-toggle`), `tags` contient `'autodocs'`, les `decorators` contiennent `moduleMetadata({ imports: [...] })` avec `MatSlideToggle`, et `parameters.controls.include` vaut exactement `['checked', 'state', 'hideIcon', 'labelPosition', 'fullWidth', 'label', 'ariaLabel']`. Le fichier n'importe rien de `src/app/`.

2. **Six stories, dans cet ordre**
   Étant donné `storybook-static/index.json`,
   Quand on filtre les entrées de type `story` dont le `title` est `Formulaires/Interrupteur`,
   Alors on obtient exactement, dans cet ordre, les noms `Playground`, `States`, `Variants`, `Disabled`, `Options`, `Square Shape` et les 6 ids définis ci-dessus ; l'entrée `docs` `formulaires-interrupteur--docs` existe.

3. **Rang dans le menu**
   Étant donné l'index de Storybook (`buildIndex({ configDir: '.storybook', packageJson: {} })` de `storybook/internal/core-server`, ou `storybook-static/index.json`),
   Quand on liste les `title` distincts dans l'ordre des entrées,
   Alors on obtient exactement `Introduction`, `Fondations/Couleurs`, `Fondations/Typographie`, `Fondations/Formes et espacements`, `Boutons et indicateurs/Boutons/Bouton`, `Boutons et indicateurs/Boutons/Bouton icône`, `Boutons et indicateurs/Boutons/FAB`, `Formulaires/Interrupteur` ; `.storybook/main.ts` n'est pas modifié.

4. **Contrôles du Playground**
   Étant donné la story `Playground`,
   Quand on lit ses `args` et `argTypes`,
   Alors les `argTypes` ont exactement les 7 clés de `controls.include` (critère 1) :
   - `checked` : `boolean`, défaut `false` ;
   - `state` : `inline-radio`, options exactement `['enabled', 'disabled', 'disabled (focusable)']` (mêmes valeurs que `bouton` et `fab`), défaut `'enabled'` ;
   - `hideIcon` : `boolean`, défaut `false` ;
   - `labelPosition` : `inline-radio`, options exactement `['after', 'before']`, défaut `'after'` ;
   - `fullWidth` : `boolean`, défaut `false` ;
   - `label` : `text`, défaut `'Libellé'`, décrit comme le texte visible (vide : interrupteur sans libellé visible, nommé par `ariaLabel`) ;
   - `ariaLabel` : `text`, défaut `'Mode avion'`, utilisé seulement quand `label` est vide.
   Les 5 contrôles qui portent le nom d'une entrée de `MatSlideToggle` (`checked`, `hideIcon`, `labelPosition`, `fullWidth`, `ariaLabel`) ont `table: { category: '' }` (règle `storybook-code-integration.md`). Aucun contrôle `color`, `disableRipple`, `required`, `name`, `id`, `tabIndex`, `aria-labelledby`, `aria-describedby`. Le tableau de contrôles de la page Docs n'affiche aucune autre ligne (pas de propriété interne `_…`, pas de section « methods »).

5. **Code du Playground : forme exacte**
   Étant donné le `transform` de `parameters.docs.source` du Playground (`(_code, { args }) => …`),
   Quand on l'appelle avec les args suivants (les autres args à leur défaut),
   Alors il renvoie exactement (une seule ligne, attributs dans l'ordre `checked`, `hideIcon`, `labelPosition`, `[fullWidth]`, état, `aria-label`) :
   - défauts → `<mat-slide-toggle>Libellé</mat-slide-toggle>` ;
   - `checked: true, hideIcon: true, labelPosition: 'before', fullWidth: true, state: 'disabled (focusable)', label: 'Wi-Fi'` → `<mat-slide-toggle checked hideIcon labelPosition="before" [fullWidth]="true" [disabledInteractive]="true" disabled>Wi-Fi</mat-slide-toggle>` ;
   - `state: 'disabled'` → `<mat-slide-toggle disabled>Libellé</mat-slide-toggle>` ;
   - `labelPosition: 'after'` n'écrit jamais d'attribut `labelPosition` ;
   - `label: ''` (ou `'   '`, que des espaces) → `<mat-slide-toggle aria-label="Mode avion" />` ;
   - `label: '', ariaLabel: ''` → `<mat-slide-toggle aria-label="Interrupteur" />` (nom de repli, jamais d'interrupteur sans nom) ;
   - `label: 'Wi-Fi', ariaLabel: 'Autre'` → `<mat-slide-toggle>Wi-Fi</mat-slide-toggle>` (pas d'`aria-label` quand le libellé est visible) ;
   - `label: 'Tom & Jerry <b>'` → `<mat-slide-toggle>Tom &amp; Jerry &lt;b&gt;</mat-slide-toggle>` ; `label: '', ariaLabel: 'Dire "oui"'` → `<mat-slide-toggle aria-label="Dire &quot;oui&quot;" />`.
   `render` et `transform` sont construits par **la même fonction** du fichier (comme `playgroundParts` de `bouton.stories.ts`) ; le texte source le montre : cette fonction est appelée dans les deux.

6. **Rendu du Playground conforme aux contrôles**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre `formulaires-interrupteur--playground` avec les args par défaut, puis on règle les args de chaque cas (paramètre d'URL `&args=` quand la valeur le permet, sinon événement `updateStoryArgs` du canal de la preview : `disabled (focusable)` contient des parenthèses, refusées dans l'URL),
   Alors :
   - défauts : un seul `switch`, nommé « Libellé », `aria-checked="false"`, sans attribut `disabled` ni `aria-disabled`, 2 `svg` dans le bouton ;
   - `checked:!true` : `aria-checked="true"` ;
   - `hideIcon:!true` : 0 `svg` dans le bouton ;
   - `labelPosition:before` : le texte « Libellé » précède le bouton dans l'ordre du document ;
   - `state:disabled` : attribut `disabled` sur le bouton ; `state:disabled (focusable)` : pas d'attribut `disabled`, `aria-disabled="true"` ;
   - `label:` (vide) : nom accessible « Mode avion », aucun texte visible dans l'interrupteur ;
   - `fullWidth:!true` : la largeur de `mat-slide-toggle` est égale (± 1 px) à celle de `#storybook-root` (Playground en mise en page `padded` pour que la pleine largeur se voie ; les autres stories en `centered`, comme la méta de `bouton`).
   Le rendu ne contient aucun élément `<b>` quand `label` vaut `Tom & Jerry <b>` (vérifiable en changeant le contrôle dans le navigateur ; les args d'URL de Storybook n'acceptent pas `<` ni `&`).

7. **Stories calquées sur le catalogue : rendu**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre chaque story,
   Alors elle contient exactement ces interrupteurs (nom accessible → état initial), dans cet ordre :
   - `States` : « Désactivé » → `aria-checked="false"` ; « Activé » → `aria-checked="true"` ;
   - `Variants` : « Sans icône » → `true`, 0 `svg` dans son bouton ; « Libellé avant » → `false`, texte avant le bouton ;
   - `Disabled` : « Désactivé » → `false`, attribut `disabled` ; « Activé » → `true`, attribut `disabled` ;
   - `Options` : « Libellé, interrupteur à l’extrémité » (apostrophe U+2019) → `false`, son `mat-slide-toggle` large d'au moins 320 px (équivalent du `minWidth="320px"` du catalogue), bord gauche de son `<button role="switch">` aligné (± 1 px) sur le bord gauche du `mat-slide-toggle`, et bord droit du texte du libellé (rectangle d'un `Range` posé sur le nœud texte du `<label>`, pas l'élément `<label>` qui s'étire) aligné (± 1 px) sur le bord droit du `mat-slide-toggle` (Material 22.3.0, `labelPosition="after"` : le bouton précède le `<label>` et `fullWidth` ne fait que pousser le texte à droite par `justify-content: space-between`, `flex-grow: 1` et `text-align: end`) ; « Mode avion » → `false`, nommé par `aria-label`, sans texte visible ; « Désactivé, focalisable » → `false`, `aria-disabled="true"`, sans attribut `disabled` ; « Sans ondulation » → `false` ;
   - `SquareShape` : « Éteint » → `false` ; « Allumé » → `true`.
   Après exécution des `play` (critères 9 à 11), les états finaux sont ceux décrits dans ces critères.

8. **Code d'intégration des 5 stories**
   Étant donné le code affiché (page Docs et `npx storybook tools docs show-story --storyId <id>`),
   Quand on lit celui de chaque story hors Playground,
   Alors il ne contient pas `NgComponentOutlet` et contient chacune des lignes suivantes, au caractère près (mêmes textes que les `SNIPPETS` du catalogue, sauf l'apostrophe U+2019 de « l’extrémité », alignée sur le texte rendu) :
   - `States` : `<mat-slide-toggle>Désactivé</mat-slide-toggle>`, `<mat-slide-toggle checked>Activé</mat-slide-toggle>` ;
   - `Variants` : `<mat-slide-toggle checked hideIcon>Sans icône</mat-slide-toggle>`, `<mat-slide-toggle labelPosition="before">Libellé avant</mat-slide-toggle>` ;
   - `Disabled` : `<mat-slide-toggle disabled>Désactivé</mat-slide-toggle>`, `<mat-slide-toggle checked disabled>Activé</mat-slide-toggle>` ;
   - `Options` : `<mat-slide-toggle [fullWidth]="true">Libellé, interrupteur à l’extrémité</mat-slide-toggle>`, `<mat-slide-toggle aria-label="Mode avion" />`, `<mat-slide-toggle [disabledInteractive]="true" disabled>Désactivé, focalisable</mat-slide-toggle>`, `<mat-slide-toggle [disableRipple]="true">Sans ondulation</mat-slide-toggle>` ;
   - `SquareShape` : `<mat-slide-toggle class="carre">Éteint</mat-slide-toggle>`, `<mat-slide-toggle class="carre" checked>Allumé</mat-slide-toggle>`, `@use '@angular/material' as mat;`, `@include mat.slide-toggle-overrides((`, `track-shape: var(--mat-sys-corner-small),`, `handle-shape: var(--mat-sys-corner-extra-small),`.
   Le code affiché ne contient ni `style="` ni `<div`, ni taille ou couleur en dur (règle `storybook-code-integration.md` : le canvas ne montre que le composant, le code est celui à copier). Si l'extraction automatique ne donne pas ce résultat, la story porte un `docs.source.code` littéral (chaîne ou gabarit sans `${}`).

9. **`play` de `States` : clic, Espace et Entrée basculent**
   Étant donné `formulaires-interrupteur--states` ouverte (Design system clair),
   Quand sa fonction `play` s'exécute,
   Alors elle vérifie (avec `expect` de `storybook/test`), sur l'interrupteur « Désactivé » : `aria-checked="false"` au départ, `"true"` après un clic, `"false"` après la touche Espace (focus sur l'interrupteur), `"true"` après la touche Entrée ; l'interrupteur « Activé » reste `aria-checked="true"` tout du long ; et la story se **termine sans erreur**. État final : les deux à `"true"`.

10. **`play` de `Disabled` : un interrupteur inactif ne bascule pas et ne prend pas le focus**
    Étant donné `formulaires-interrupteur--disabled` ouverte,
    Quand sa fonction `play` s'exécute,
    Alors elle vérifie que les boutons des interrupteurs « Désactivé » et « Activé » portent l'attribut `disabled` ; qu'après un clic sur chacun, `aria-checked` reste `"false"` et `"true"` ; qu'une tabulation depuis le début du canvas ne donne le focus à aucun des deux ; et la story se **termine sans erreur**. (Si `userEvent.click` refuse d'agir sur un élément inactif, un `fireEvent.click` convient : le but est de prouver que l'état ne change pas.)

11. **`play` d'`Options` : désactivé mais focalisable**
    Étant donné `formulaires-interrupteur--options` ouverte,
    Quand sa fonction `play` s'exécute,
    Alors elle vérifie que, le focus étant sur « Mode avion », une tabulation (`userEvent.tab()`) donne le focus au bouton de « Désactivé, focalisable » (`document.activeElement`) ; que ce bouton a `aria-disabled="true"` et pas d'attribut `disabled` ; qu'après la touche Espace puis un clic, son `aria-checked` reste `"false"` ; et la story se **termine sans erreur**.

12. **Seules ces 3 stories ont un `play`**
    Étant donné le fichier de stories,
    Quand on cherche les fonctions `play`,
    Alors exactement 3 stories en ont une : `States`, `Disabled`, `Options` ; `Playground`, `Variants` et `SquareShape` n'en ont pas, et ces 3 stories se terminent aussi sans erreur.

13. **`SquareShape` : jetons de forme appliqués, et seulement là**
    Étant donné le Storybook construit, Design system clair,
    Quand on ouvre `formulaires-interrupteur--square-shape`,
    Alors, pour les deux `mat-slide-toggle` de la story, `getComputedStyle(hôte).getPropertyValue('--mat-slide-toggle-track-shape').trim()` est égal à `getComputedStyle(document.documentElement).getPropertyValue('--mat-sys-corner-small').trim()` (non vide), et `--mat-slide-toggle-handle-shape` est égal à `--mat-sys-corner-extra-small` ; et sur `document.documentElement` comme sur `#storybook-root`, `--mat-slide-toggle-track-shape` et `--mat-slide-toggle-handle-shape` sont vides.
    Et quand on ouvre chacune des 5 autres stories, ces deux propriétés sont vides sur chaque `mat-slide-toggle` (défaut de Material : `corner-full`).
    La surcharge passe par `mat.slide-toggle-overrides` (règle `material-angular-selecteurs.md`, option 1) dans les `styles` d'un composant déclaré dans le fichier de stories (encapsulation émulée, comme `.carre` dans la page du catalogue). Si le SCSS inline n'est pas compilé dans `.storybook/`, repli autorisé : `styles` renvoyés par le `render` de la story (portée limitée au composant de la story) avec les deux propriétés CSS que produit le mixin. Dans les deux cas, aucun sélecteur de classe interne (`.mat-mdc-*`, `.mdc-*`), ni `::ng-deep`, ni `:root`/`html`/`body`.

14. **Aucune fuite de styles hors de la story**
    Étant donné la branche d'implémentation (le contrôle porte sur le **diff** depuis `main`, pas sur l'état du dépôt : `src/styles/_roles.scss` contient déjà `mat.slide-toggle-overrides` dans `@mixin slide-toggle($role)`, et `src/app/pages/composants/interrupteur/interrupteur.page.ts` contient déjà `slide-toggle-overrides` et `track-shape` ; ces lignes pré-existantes ne comptent pas),
    Quand on lance `git diff origin/main...HEAD -- . ':(exclude).storybook/stories/interrupteur.stories.ts' ':(exclude)specs' ':(exclude)src/tests'` (diff depuis la base commune avec `main`, lignes des `specs/` et `src/tests/` exclues) et qu'on garde les lignes ajoutées (qui commencent par `+`, hors en-têtes `+++`),
    Alors aucune de ces lignes ne contient `slide-toggle-overrides`, `--mat-slide-toggle-` ni `track-shape` (0 ligne) ;
    et `git diff --quiet origin/main...HEAD -- src/styles/_roles.scss src/styles/material-angular/ .storybook/preview.ts .storybook/preview-head.html` sort avec le code 0 (ces fichiers et ce dossier sont inchangés) ;
    et le fichier `src/styles/material-angular/slide-toggle.scss` n'existe pas.
    Une implémentation conforme (seuls `.storybook/stories/interrupteur.stories.ts` et `.storybook/inventaire.ts` modifiés hors `specs/` et `src/tests/`, critère 17) passe ce critère : la seule ligne ajoutée à `inventaire.ts` (critère 16) ne contient aucune des trois chaînes.

15. **Accessibilité : axe sans violation, Design system clair et sombre**
    Étant donné le Storybook construit,
    Quand on ouvre chacune des 6 stories avec `globals=theme:app;scheme:light` puis `globals=theme:app;scheme:dark`, qu'on attend la fin de la story (y compris `play`), puis qu'on lance axe-core (version de `devDependencies`) sur `#storybook-root`,
    Alors les 12 analyses renvoient **0 violation** (toutes règles par défaut d'axe, y compris `color-contrast`) ; et `document.documentElement` porte bien `theme-app` et `scheme-light`, respectivement `scheme-dark`, pendant l'analyse.

16. **Inventaire : carte « Interrupteur » passée en « Stories »**
    Étant donné `.storybook/inventaire.ts`,
    Quand on lit `INVENTAIRE`,
    Alors l'entrée « Interrupteur » de la catégorie « Formulaires » vaut exactement `{ label: 'Interrupteur', icon: 'toggle_off', api: 'mat-slide-toggle', story: 'formulaires-interrupteur--playground' }`, cet id existe dans `storybook-static/index.json`, l'inventaire compte toujours 37 cartes, dont **4** avec `story` (33 « À venir ») ; aucune autre entrée n'est modifiée (`git diff origin/main...HEAD -- .storybook/inventaire.ts`, depuis la base commune avec `main` : une ligne retirée, une ligne ajoutée).
    Et quand on ouvre `iframe.html?id=introduction--docs&viewMode=docs`, la carte « Interrupteur » est un lien dont le `href` se termine par `?path=/docs/formulaires-interrupteur--docs`, avec le badge « Stories » (plus « À venir »), et l'en-tête de « Formulaires » affiche « 1 / 10 avec stories ».

17. **Périmètre des fichiers**
    Étant donné la branche d'implémentation,
    Quand on lance `git diff --name-only origin/main...HEAD` (fichiers changés depuis la base commune avec `main` : un fichier fusionné sur `main` après la création de la branche, par exemple par #31, n'y figure pas),
    Alors, hors `specs/` et `src/tests/`, seuls `.storybook/stories/interrupteur.stories.ts` (créé) et `.storybook/inventaire.ts` sont modifiés : ni `src/app/`, ni `src/styles*`, ni `tokens/`, ni `src/styles/themes-*/`, ni `package.json`, ni `package-lock.json`, ni `.storybook/main.ts`, ni `.claude/`.

18. **Contrôles du projet au vert**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run lint` (couvre `.storybook/**/*.ts`, plugin `eslint-plugin-storybook`), `npm run build`, `npm test -- --watch=false` et `npm run build-storybook`,
    Alors les quatre commandes sortent avec le code 0 ; et `npx vitest run --config src/tests/vitest.acceptance.config.mts` (tests d'acceptation, dont ceux de cette spec) passe.

19. **Vérifications manuelles (non automatisables)**
    Étant donné `npm run storybook` lancé,
    Quand on ouvre `http://localhost:6006/?path=/docs/formulaires-interrupteur--docs`,
    Alors : « Show code » de chaque story affiche le HTML lisible des critères 5 et 8 ; le tableau de contrôles n'a que les 7 contrôles ; le panneau « Interactions » des stories `States`, `Disabled`, `Options` montre des étapes toutes passées ; le panneau « Accessibility » ne signale aucune violation en Design system clair puis sombre ; dans le Manifest Debugger (`/manifests/components.html`), seul le Playground de l'interrupteur peut apparaître « incomplete » (limite connue, règle `storybook-code-integration.md`) ; la carte « Interrupteur » de l'Introduction ouvre cette page Docs ; l'aspect (forme carrée, pleine largeur, sans icône) correspond à la page `/composants/interrupteur` du catalogue.

## Hors périmètre

- Couleur : classes `secondaire`/`tertiaire`/`erreur` (ou `secondary`, `success`…), rôles de couleur de la section « Personnalisation (jetons) », familles `--app-color-*` et section « Couleurs personnalisées ».
- Intégration à un formulaire (Signal Forms, `ngModel`, `required`, `name`) ; sorties `change` / `toggleChange` (pas d'actions Storybook).
- Écart d'opacité de la piste inactive (Figma 10 %, Material 12 %).
- Toute surcharge globale de l'interrupteur (`src/styles/material-angular/slide-toggle.scss`), toute modification de `tokens/`, de `src/styles/themes-*/` ou des couleurs.
- Brancher `/test-stories` (`@storybook/addon-vitest`) sur le projet : nouvelle dépendance, à traiter dans une issue à part si on la veut.
- Modifier la page du catalogue (y compris l'apostrophe droite du snippet `pleineLargeur`), `storySorts` de `.storybook/main.ts`, ou les règles `.claude/rules/`.
- Stories pour la densité ou les autres thèmes (la barre d'outils les couvre déjà).

## Impact technique

**Fichiers livrés par le dev** (aucun protégé) :

| Fichier | Changement |
|---|---|
| `.storybook/stories/interrupteur.stories.ts` (nouveau) | Méta (critère 1) ; `Playground` (contrôles du critère 4, une fonction pure du type `playgroundParts` partagée par `render` et `docs.source.transform`, échappement `&`, `<`, `>`, `"`) ; `States`, `Variants`, `Disabled` (JSDoc : section « Inactifs » du catalogue), `Options`, `SquareShape` ; 3 `play` (`States`, `Disabled`, `Options`) écrits avec `expect`, `userEvent`, `within` de `storybook/test` ; un petit composant local pour `SquareShape` (`styles` SCSS avec `@use '@angular/material' as mat` et `mat.slide-toggle-overrides`). Textes en français, repris du catalogue. |
| `.storybook/inventaire.ts` | `story: 'formulaires-interrupteur--playground'` sur la carte « Interrupteur ». |

**Tests d'acceptation** (bot tests, `src/tests/acceptance/`, lancés par `npx vitest run --config src/tests/vitest.acceptance.config.mts`, environnement Node) :

- critères 1, 4, 12, 16 (données), 17 : lecture de fichiers, `git diff origin/main...HEAD` (base commune avec `main`, jamais la pointe de `main`) ; critère 14 : lignes ajoutées de `git diff origin/main...HEAD` (exclusions du critère), `git diff --quiet origin/main...HEAD` et existence de fichier, sans `grep` sur l'état du dépôt ;
- critères 2, 3 : `storybook-static/index.json` après `npm run build-storybook`, ou `buildIndex` (déjà utilisé par les tests de #28) ;
- critères 5 à 11, 13, 15, 16 (rendu) : `puppeteer-core` (Chrome trouvé comme dans `rendu-captures.acceptance.test.mts` : `CHROME_PATH` ou chemins connus ; test marqué « skipped » avec la raison s'il n'y en a pas) sur `storybook-static` servi en local ; `transform` du Playground appelé depuis la preview (store de la story) ou lu dans « Show code » de la page Docs ; fin de story par l'événement `storyFinished` / `sb-show-errordisplay` ; axe-core injecté dans l'iframe ;
- critère 8 : `npx storybook tools docs show-story --storyId <id>` ;
- critère 18 : scripts de `package.json` (`lint`, `build`, `test`, `build-storybook`).

**Données stockées** : aucune (pas de `localStorage`, pas de format modifié).

**Dépendances** : aucune ajoutée. `storybook` 11.0.3, `@storybook/angular-vite`, `@storybook/addon-a11y`, `@storybook/addon-docs`, `puppeteer-core`, `axe-core` et `vitest` sont déjà en `devDependencies` ; `storybook/test` fait partie du paquet `storybook`.

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) : **aucune règle déclenchée**. `open-questions` : section vide. `user-data` : aucune donnée stockée. `new-dependency` : aucune dépendance (on renonce explicitement à `@storybook/addon-vitest`). `security` : les contrôles texte `label` et `ariaLabel` sont réaffichés dans le rendu et le code, mais ils ne sont saisis que par la personne qui regarde Storybook (les args passés par l'URL sont filtrés par Storybook : `/^[a-zA-Z0-9 _-]*$/`, vérifié dans `storybook/dist`) ; l'échappement est exigé (critère 5). Pas d'authentification, de lien externe ni de secret.
- **Écart avec le brief** : `/test-stories` ne peut pas tourner sans `@storybook/addon-vitest` (vérifié). Les `play` et axe sont vérifiés par les tests d'acceptation (critères 9 à 13, 15) et à la main (critère 19). Si l'humain préfère brancher `/test-stories`, c'est une nouvelle dépendance de développement à décider à part.
- **Test d'acceptation existant de #28** : `src/tests/acceptance/28-storybook-storysort/storysort.acceptance.test.mts` (AC6) attend exactement 7 titres dans l'index ; il échouera dès que `Formulaires/Interrupteur` existe. Il est dans `src/tests/` : sa mise à jour revient au **bot tests** (la nouvelle liste est celle du critère 3). factory-guard (`.github/workflows/factory-guard.yml`, voie `tests` = `src/tests/`) interdit au dev d'y toucher : s'il échoue côté dev, le signaler plutôt que le modifier (sinon règle `guard-violation`). Aucun `*.spec.ts` existant hors `src/tests/` n'est concerné.
- **Tests de rendu dépendants de Chrome** : sans Chrome local, les critères de rendu sont « skipped » ; le critère 19 reste la vérification manuelle de repli.
- **SCSS inline dans `.storybook/`** : non vérifié ; le critère 13 prévoit un repli (styles de la story) au même résultat mesurable.
- **Clic sur un interrupteur inactif** : selon les styles de Material, `userEvent.click` peut refuser l'élément ; le critère 10 autorise `fireEvent.click`.
- **Montée de version de Material** : noms de jetons (`track-shape`, `handle-shape`) et rendu (`role="switch"`, `aria-checked`, `aria-disabled`) vérifiés sur 22.3.0 ; les critères 7, 9 à 11 et 13 détecteraient un changement.

## Questions ouvertes

_(aucune)_
