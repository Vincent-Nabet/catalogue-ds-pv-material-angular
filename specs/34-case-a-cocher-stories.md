# Spec #34 : stories de la case à cocher (Formulaires/Case à cocher)

## Contexte

Issue : [#34 « Ajouter les stories de la case à cocher (Formulaires/Case à cocher) »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/34).

**Décision humaine** (relayée sur l'issue) : **Go**, taille M. Périmètre du brief du PO : un fichier de stories (Playground et 5 groupes de stories, tests `play`) et le champ `story` de l'inventaire. Couleur, variantes d'erreur, jetons personnalisés, Signal Forms et logique « Tout sélectionner » sont exclus.

Les comportements « mesurés » ci-dessous l'ont été dans Chrome, sur un Storybook construit avec un prototype jetable (non livré).

### Constat (`main` à `3f4fc65`)

- Storybook a 8 titres : `Introduction`, 3 `Fondations/*`, 3 `Boutons et indicateurs/Boutons/*`, `Formulaires/Interrupteur`. Aucun fichier `.storybook/stories/case-a-cocher.stories.ts`.
- `.storybook/inventaire.ts` : 37 cartes, dont 4 avec `story`, donc 33 « À venir ». La carte `{ label: 'Case à cocher', icon: 'check_box', api: 'mat-checkbox' }` (ligne 65) n'a pas de `story` ; « Formulaires » affiche « 1 / 10 avec stories ».
- `.storybook/main.ts` (`storySorts`) cite déjà `'Case à cocher'` sous `'Formulaires'`, **avant** `'Interrupteur'` : aucun changement de tri n'est nécessaire.
- `src/styles/material-angular/` contient `button.scss`, `fab.scss` et `icon-button.scss`, pas de `checkbox.scss`. `checkbox-overrides` existe déjà dans `src/styles/_roles.scss` (`@mixin checkbox($role)`, couleurs seulement), `case-a-cocher.page.ts` et `docs/ajouter-un-composant.md`. `--mat-checkbox-` n'apparaît nulle part (hors `tokens/` et cette spec). Le critère 13 porte donc sur le diff.
- Page du catalogue : `src/app/pages/composants/case-a-cocher/case-a-cocher.page.ts`.

| Section du catalogue | Spécimens (libellé du spécimen → texte de la case, code) |
|---|---|
| États | Décochée → `Décochée` ; Cochée → `Cochée` (`checked`) ; Indéterminée → `Indéterminée` (`[indeterminate]="true"`) |
| Désactivées | Décochée → `Décochée` (`disabled`) ; Cochée → `Cochée` (`checked disabled`) |
| Variantes | Libellé avant → `Libellé avant` (`labelPosition="before"`) ; Requise → `J’accepte les conditions` (`required`, apostrophe U+2019) |
| Options | Désactivée mais focalisable → `Désactivée, focalisable` (`[disabledInteractive]="true" disabled`) ; Sans ondulation → `Sans effet d’ondulation` (`[disableRipple]="true"`) ; Cases imbriquées → `Tout sélectionner` (indéterminée), `Premier` (cochée), `Second` (décochée) |
| Personnalisation (jetons), Couleurs personnalisées | hors périmètre (couleur) |

### `mat-checkbox` installé (vérifié dans `node_modules`)

`@angular/material` **22.3.0** (`package-lock.json` ; `CLAUDE.md` indique encore 22.2.5), `types/checkbox.d.ts` et `fesm2022/checkbox.mjs` :

- **Entrées** : `aria-label` (propriété `ariaLabel`), `aria-labelledby`, `aria-describedby`, `aria-expanded`, `aria-controls`, `aria-owns`, `id`, `required`, `labelPosition` (`'before' | 'after'`, défaut `after`), `name`, `value`, `disableRipple`, `tabIndex`, `color` (M2 uniquement), `disabledInteractive`, `checked`, `disabled`, `indeterminate`. Sorties : `change`, `indeterminateChange`.
- **Rôle** : un `<input type="checkbox">` natif dans un `<label>`. Il n'y a **pas d'attribut `role`** : le rôle `checkbox` est implicite. `getByRole('checkbox')` le trouve ; le sélecteur CSS `[role="checkbox"]` ne trouve rien (utiliser `input[type="checkbox"]`).
- **État** : `aria-checked` n'est posé que pour l'indéterminée (`"mixed"`) ; une case cochée ou décochée n'a pas cet attribut. L'affirmation de l'issue est exacte. `toBeChecked()` lit la propriété native `input.checked` ; l'attribut HTML `checked` n'est jamais posé. Une indéterminée a `checked === false` et `indeterminate === true`.
- **Nom accessible** : le texte projeté, par le `<label>` natif. `aria-label` posé sur `mat-checkbox` est retiré de l'hôte et reporté sur l'`<input>`.
- **`disabled`** : attribut `disabled` sur l'input, `tabindex="-1"`, pas d'`aria-disabled`, et `pointer-events: none` sur l'hôte. **`disabled` + `disabledInteractive`** : pas d'attribut `disabled`, `aria-disabled="true"`, focalisable ; `_handleInputClick()` remet l'état précédent, y compris indéterminé.
- **Bascule** : le clic et Espace basculent (comportement natif) ; **Entrée ne bascule pas** (mesuré), contrairement à l'interrupteur.
- **Clic sur une indéterminée** : `checked` est inversé et `indeterminate` passe à `false` dans une `Promise`. Une indéterminée décochée devient donc cochée ; une case à la fois `checked` et indéterminée devient **décochée** (mesuré). Les stories n'utilisent que la première.
- **`required`** : pose l'attribut natif `required` sur l'input, sans astérisque ni changement visible ou de nom accessible.
- **`labelPosition="before"`** : l'ordre du DOM **ne change pas** (`flex-direction: row-reverse`) ; seule la position affichée change.
- **`disableRipple`** : aucun élément `.mat-ripple-element` n'apparaît à l'appui, alors qu'il y en a un sur une case ordinaire (mesuré).

### Écarts assumés avec l'issue

1. **« Indéterminée, désactivée »** est absente du catalogue. L'issue la demande : `Disabled` a 3 cases, dont `<mat-checkbox [indeterminate]="true" disabled>Indéterminée</mat-checkbox>`.
2. **`Nested`** : au catalogue, les cases imbriquées sont un spécimen de la section « Options », pas une section. L'issue en fait une story à part : `Options` n'a donc que 2 cases. De plus, la page met « Tout sélectionner » dans un `<ul>` extérieur, alors que son snippet `imbriquees` le place avant un unique `<ul>` de 2 `<li>`. La story suit **le snippet**, pour le rendu comme pour le code.
3. **Apostrophe** : le snippet `sansRipple` écrit « d'ondulation » (apostrophe droite), le rendu de la page « d’ondulation » (U+2019). La story utilise U+2019 partout.
4. **`/test-stories`** : le critère de l'issue est inatteignable. `npx storybook skills test-stories` répond « This project cannot run story tests: its main config does not list `@storybook/addon-vitest` ». Même décision que #30 : pas de nouvelle dépendance ; les `play` et axe sont vérifiés par des tests d'acceptation (`puppeteer-core` et `axe-core`, déjà installés) sur le Storybook construit, et à la main.
5. **Figma** : la spec ne dépend d'aucun MCP. L'issue conclut à l'absence d'écart à corriger ; l'aspect est comparé à la page du catalogue (critère 18).

### Trois pièges mesurés

- **Les ids gardent l'accent** : Storybook produit `formulaires-case-à-cocher--…` (avec `à`), comme `…-bouton-icône--…` déjà présent dans l'inventaire. `case-a-cocher` sans accent n'est que le nom du fichier.
- **`fireEvent.click` est interdit sur une case désactivée** : contrairement au `<button>` de l'interrupteur (#30), l'événement synthétique bascule l'`<input type="checkbox">` natif même avec `disabled` (« Cochée » devient décochée), et axe signale alors `aria-conditional-attr` sur l'indéterminée. `userEvent.click` lève une erreur (`pointer-events: none`), même avec `pointerEventsCheck: 0`. La méthode native `HTMLElement.click()` respecte `disabled` : c'est celle à utiliser.
- **L'échappement de `interrupteur.stories.ts` est insuffisant** : Angular décode `&#123;&#123;` puis évalue l'interpolation. Le libellé `{{1+1}}` y affiche « 2 », et certaines saisies font échouer la compilation. Une suite de 2 accolades ouvrantes ou plus doit être écrite comme une chaîne interpolée, `{{ '{{' }}`, forme vérifiée dans le texte et dans `aria-label`. La correction de l'interrupteur est hors périmètre.

## User story

En tant que designer ou intégrateur qui consulte Storybook,
je veux trouver la case à cocher (`mat-checkbox`) sous `Formulaires/Case à cocher`, avec un Playground, les mêmes exemples que la page du catalogue et leur code d'intégration copiable,
afin de régler, tester (clavier, accessibilité) et intégrer la case sans quitter Storybook, et de voir sa carte de l'Introduction passer de « À venir » à « Stories ».

## Critères d'acceptation

Définitions communes :

- **Fichier de stories** : `.storybook/stories/case-a-cocher.stories.ts`.
- **Storybook construit** : `storybook-static/` produit par `npm run build-storybook`, servi en HTTP local. Une story est ouverte par `iframe.html?id=<id>&viewMode=story`, avec `&globals=theme:app;scheme:light` (Design system clair) ou `&globals=theme:app;scheme:dark` (Design system sombre).
- **Story terminée sans erreur** : le canal de la preview émet `storyFinished` avec `status: 'success'` pour cette story, sans `playFunctionThrewException`, `storyThrewException` ni `storyErrored` ; `<body>` n'a pas la classe `sb-show-errordisplay`.
- **Case « X »** : l'élément de rôle `checkbox` (l'`<input>` natif) dont le nom accessible est `X`.
- **États d'une case**, lus sur l'`<input>` :
  - **décochée** : `checked === false`, `indeterminate === false`, pas d'attribut `aria-checked` ;
  - **cochée** : `checked === true`, `indeterminate === false`, pas d'attribut `aria-checked` ;
  - **indéterminée** : `checked === false`, `indeterminate === true`, `aria-checked="mixed"`.
- **Active** : ni attribut `disabled` ni `aria-disabled`. **Désactivée** : attribut `disabled`, pas d'`aria-disabled`. **Désactivée focalisable** : pas d'attribut `disabled`, `aria-disabled="true"`, `tabIndex === 0`.
- **Libellé avant / après** : position affichée (pas l'ordre du DOM). Le rectangle d'un `Range` posé sur le texte du libellé finit à gauche du bord gauche de l'`<input>` (avant), ou commence à droite de son bord droit (après), à 1 px près.
- **Code affiché** d'une story : `parameters.docs.source.code` si présent, sinon le résultat de `parameters.docs.source.transform(code, { args })`, sinon l'extraction automatique ; côté outils d'IA, la sortie de `npx storybook tools docs show-story --storyId <id>`.
- Les 6 ids, **avec l'accent** (préfixe `formulaires-case-à-cocher`, encodé `formulaires-case-%C3%A0-cocher` dans une URL) : `--playground`, `--states`, `--disabled`, `--variants`, `--options`, `--nested`.

1. **Fichier, titre et méta**
   Étant donné le fichier de stories,
   Quand on lit sa méta (`preview.meta({...})`, import `preview from '../preview'`),
   Alors `title` vaut exactement `'Formulaires/Case à cocher'`, `component` vaut `MatCheckbox` (import `@angular/material/checkbox`), `tags` contient `'autodocs'`, les `decorators` contiennent `moduleMetadata({ imports: [...] })` avec `MatCheckbox`, et `parameters.controls.include` vaut exactement `['checked', 'indeterminate', 'state', 'labelPosition', 'required', 'label', 'ariaLabel']`. Le fichier n'importe rien de `src/app/`.

2. **Six stories, dans cet ordre**
   Étant donné `storybook-static/index.json`,
   Quand on filtre les entrées de type `story` dont le `title` est `Formulaires/Case à cocher`,
   Alors on obtient exactement, dans cet ordre, les noms `Playground`, `States`, `Disabled`, `Variants`, `Options`, `Nested` et les 6 ids définis ci-dessus ; l'entrée `docs` `formulaires-case-à-cocher--docs` existe.

3. **Rang dans le menu**
   Étant donné l'index de Storybook (`buildIndex({ configDir: '.storybook', packageJson: {} })` de `storybook/internal/core-server`, ou `storybook-static/index.json`),
   Quand on liste les `title` distincts dans l'ordre des entrées,
   Alors on obtient exactement ces 9 titres : `Introduction`, `Fondations/Couleurs`, `Fondations/Typographie`, `Fondations/Formes et espacements`, `Boutons et indicateurs/Boutons/Bouton`, `Boutons et indicateurs/Boutons/Bouton icône`, `Boutons et indicateurs/Boutons/FAB`, `Formulaires/Case à cocher`, `Formulaires/Interrupteur` ; `.storybook/main.ts` n'est pas modifié.

4. **Contrôles du Playground**
   Étant donné la story `Playground`,
   Quand on lit ses `args` et `argTypes`,
   Alors les `argTypes` déclarés ont exactement les 7 clés du critère 1 :
   - `checked` : `boolean`, défaut `false` ;
   - `indeterminate` : `boolean`, défaut `false` ;
   - `state` : `inline-radio`, options exactement `['enabled', 'disabled', 'disabled (focusable)']` (mêmes valeurs que `interrupteur`), défaut `'enabled'` ;
   - `labelPosition` : `inline-radio`, options exactement `['after', 'before']`, défaut `'after'` ;
   - `required` : `boolean`, défaut `false` ;
   - `label` : `text`, défaut `'Libellé'` ;
   - `ariaLabel` : `text`, défaut `'Tout sélectionner'` (cas réel d'une case sans libellé visible : l'en-tête d'un tableau), utilisé seulement quand `label` est vide.

   Les 5 contrôles qui portent le nom d'une entrée de `MatCheckbox` (`checked`, `indeterminate`, `labelPosition`, `required`, `ariaLabel`) ont `table: { category: '' }`. Le tableau de contrôles de la page Docs affiche exactement ces 7 lignes, sans ordre imposé (Storybook place `state` et `label` en tête), et aucune propriété interne ni section « properties » ou « methods ».

5. **Code du Playground : forme exacte**
   Étant donné le `transform` de `parameters.docs.source` du Playground (`(_code, { args }) => …`),
   Quand on l'appelle avec les args suivants (les autres à leur défaut),
   Alors il renvoie exactement une ligne, avec les attributs dans l'ordre `checked`, `[indeterminate]`, `labelPosition`, `required`, état, `aria-label`. Cet ordre est celui de l'interrupteur (valeur, présentation, état, nom) et redonne au caractère près les snippets du catalogue, tels `checked disabled`.

   | Args | Résultat |
   |---|---|
   | défauts | `<mat-checkbox>Libellé</mat-checkbox>` |
   | `checked: true` | `<mat-checkbox checked>Libellé</mat-checkbox>` |
   | `indeterminate: true` | `<mat-checkbox [indeterminate]="true">Libellé</mat-checkbox>` |
   | `required: true` | `<mat-checkbox required>Libellé</mat-checkbox>` |
   | `state: 'disabled'` | `<mat-checkbox disabled>Libellé</mat-checkbox>` |
   | `state: 'disabled (focusable)'` | `<mat-checkbox [disabledInteractive]="true" disabled>Libellé</mat-checkbox>` |
   | `checked: true, indeterminate: true, labelPosition: 'before', required: true, state: 'disabled (focusable)', label: 'Conditions'` | `<mat-checkbox checked [indeterminate]="true" labelPosition="before" required [disabledInteractive]="true" disabled>Conditions</mat-checkbox>` |
   | `label: ''`, ou `'   '` (espaces) | `<mat-checkbox aria-label="Tout sélectionner" />` |
   | `label: '', ariaLabel: ''` | `<mat-checkbox aria-label="Case à cocher" />` (nom de repli : jamais de case sans nom) |
   | `label: 'Conditions', ariaLabel: 'Autre'` | `<mat-checkbox>Conditions</mat-checkbox>` |
   | `label: 'Tom & Jerry <b>'` | `<mat-checkbox>Tom &amp; Jerry &lt;b&gt;</mat-checkbox>` |
   | `label: '', ariaLabel: 'Dire "oui"'` | `<mat-checkbox aria-label="Dire &quot;oui&quot;" />` |
   | `label: '{a} @if'` | `<mat-checkbox>&#123;a&#125; &#64;if</mat-checkbox>` |
   | `label: '{{1+1}}'` | `<mat-checkbox>{{ '{{' }}1+1&#125;&#125;</mat-checkbox>` |

   Aucun attribut `labelPosition` n'est écrit pour `'after'`. `render` et `transform` appellent **la même fonction** du fichier (vérifiable dans le texte source).

6. **Rendu du Playground conforme aux contrôles**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre `formulaires-case-à-cocher--playground` puis qu'on règle les args de chaque cas (événement `updateStoryArgs` du canal de la preview, les autres args remis à leur défaut),
   Alors `#storybook-root` contient une seule case, et :
   - défauts : nommée « Libellé », décochée, active, non requise (`required === false`), libellé après ;
   - `checked: true` : cochée ;
   - `indeterminate: true` : indéterminée ;
   - `state: 'disabled'` : désactivée ; `state: 'disabled (focusable)'` : désactivée focalisable ;
   - `labelPosition: 'before'` : libellé avant ;
   - `required: true` : l'`<input>` a l'attribut `required`, le nom reste « Libellé » et le texte visible de `mat-checkbox` reste exactement `Libellé` (pas d'astérisque) ;
   - `label: ''` : nommée « Tout sélectionner », l'`aria-label` étant sur l'`<input>` et non sur `mat-checkbox`, sans texte visible ;
   - `label: '', ariaLabel: ''` : nommée « Case à cocher » ;
   - `label: 'Tom & Jerry <b>'` : texte visible exactement `Tom & Jerry <b>`, aucun élément `<b>` ;
   - `label: '{{1+1}}'` : texte visible exactement `{{1+1}}` (pas « 2 ») ; `label: '', ariaLabel: '{{1+1}}'` : nommée « {{1+1}} ».

7. **Stories calquées sur le catalogue : rendu**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre chaque story,
   Alors elle contient exactement ces cases, dans cet ordre (toutes actives, non requises et libellé après, sauf mention contraire) :
   - `States` : « Décochée » décochée ; « Cochée » cochée ; « Indéterminée » indéterminée. Cet état **initial** se lit sur la page Docs (`id=formulaires-case-%C3%A0-cocher--docs&viewMode=docs`), où les `play` ne s'exécutent pas ; en mode story, on lit l'état final du critère 9 ;
   - `Disabled` : « Décochée » décochée ; « Cochée » cochée ; « Indéterminée » indéterminée ; toutes désactivées ;
   - `Variants` : « Libellé avant » décochée, libellé avant ; « J’accepte les conditions » décochée, avec l'attribut `required` ;
   - `Options` : « Désactivée, focalisable » décochée, désactivée focalisable ; « Sans effet d’ondulation » décochée. Bouton de souris enfoncé sur cette dernière, son `mat-checkbox` ne contient aucun `.mat-ripple-element` ; le même geste sur « Décochée » de `States` en fait apparaître un ;
   - `Nested` : « Tout sélectionner » indéterminée, hors de toute liste et placée avant un unique `<ul>` ; ce `<ul>` a 2 `<li>` enfants directs, le premier avec « Premier » cochée, le second avec « Second » décochée. Le bord gauche de l'`<input>` de « Premier » est à 32 px (± 1 px) à droite de celui de « Tout sélectionner » (retrait du catalogue), et `list-style-type` du `<ul>` vaut `none`. Exemple statique : un clic sur « Tout sélectionner » la coche sans changer « Premier » ni « Second ».

8. **Code d'intégration des 5 stories**
   Étant donné le code affiché (page Docs et `npx storybook tools docs show-story --storyId <id>`),
   Quand on lit celui de chaque story hors Playground,
   Alors il contient exactement les lignes suivantes, au caractère près, sans `NgComponentOutlet`, `<div` ni `style="` :
   - `States` :
     ```html
     <mat-checkbox>Décochée</mat-checkbox>
     <mat-checkbox checked>Cochée</mat-checkbox>
     <mat-checkbox [indeterminate]="true">Indéterminée</mat-checkbox>
     ```
   - `Disabled` :
     ```html
     <mat-checkbox disabled>Décochée</mat-checkbox>
     <mat-checkbox checked disabled>Cochée</mat-checkbox>
     <mat-checkbox [indeterminate]="true" disabled>Indéterminée</mat-checkbox>
     ```
   - `Variants` :
     ```html
     <mat-checkbox labelPosition="before">Libellé avant</mat-checkbox>
     <mat-checkbox required>J’accepte les conditions</mat-checkbox>
     ```
   - `Options` :
     ```html
     <mat-checkbox [disabledInteractive]="true" disabled>Désactivée, focalisable</mat-checkbox>
     <mat-checkbox [disableRipple]="true">Sans effet d’ondulation</mat-checkbox>
     ```
   - `Nested` :
     ```html
     <mat-checkbox [indeterminate]="true">Tout sélectionner</mat-checkbox>
     <ul>
       <li><mat-checkbox checked>Premier</mat-checkbox></li>
       <li><mat-checkbox>Second</mat-checkbox></li>
     </ul>
     ```

   L'extraction automatique inclut le `<div style="…">` de mise en page (mesuré) : chaque story porte donc un `docs.source.code` littéral, sans `${}`. Pour les outils d'IA, « le code » est le bloc entre les clôtures Markdown de la sortie.

9. **`play` de `States` : clic, Espace, indéterminée**
   Étant donné `formulaires-case-à-cocher--states` ouverte (Design system clair),
   Quand sa fonction `play` s'exécute,
   Alors elle vérifie, avec `expect` de `storybook/test` et des cases trouvées par `getByRole('checkbox', { name })` :
   - « Décochée » n'est pas cochée (`not.toBeChecked()`) ; elle l'est après un clic ; elle ne l'est plus après la touche Espace, focus sur elle ;
   - « Indéterminée » a `aria-checked="mixed"` et n'est pas cochée ; après un clic, elle est cochée et n'a plus `aria-checked` (attendre par `waitFor` : Material retire l'indéterminé de façon asynchrone) ;
   - « Cochée » reste cochée du début à la fin ;

   et la story se **termine sans erreur**. État final : « Décochée » décochée, « Cochée » cochée, « Indéterminée » cochée.
   Contre-épreuve du test d'acceptation, hors `play` : sur « Décochée », focus puis touche Espace réelle la coche, puis touche Entrée la laisse cochée.

10. **`play` de `Disabled` : ne bascule pas, ne prend pas le focus**
    Étant donné `formulaires-case-à-cocher--disabled` ouverte,
    Quand sa fonction `play` s'exécute,
    Alors elle vérifie que les 3 cases sont désactivées (`toBeDisabled()`) ; qu'après un appel à la méthode native `click()` de chaque `<input>`, leur état est inchangé (décochée, cochée, indéterminée avec `aria-checked="mixed"`) ; qu'une tabulation depuis `<body>` ne donne le focus à aucune des 3 ; et la story se **termine sans erreur**. Le fichier de stories ne contient ni `fireEvent` ni `dispatchEvent` (voir « Trois pièges mesurés »).
    Contre-épreuve du test d'acceptation, hors `play` : un clic réel de souris (`page.mouse.click`) au centre de chaque `<input>` ne change aucun état.

11. **`play` d'`Options` : désactivée mais focalisable**
    Étant donné `formulaires-case-à-cocher--options` ouverte,
    Quand sa fonction `play` s'exécute,
    Alors elle vérifie que, sans focus au départ (`document.activeElement` est `<body>`), une tabulation (`userEvent.tab()`) donne le focus à « Désactivée, focalisable » ; que celle-ci a `aria-disabled="true"` et pas d'attribut `disabled` ; qu'elle reste non cochée après la touche Espace, puis après un clic (`userEvent.click`) ; et la story se **termine sans erreur**.

12. **Seules ces 3 stories ont un `play`**
    Étant donné le fichier de stories,
    Quand on cherche les fonctions `play`,
    Alors exactement `States`, `Disabled` et `Options` en ont une ; `Playground`, `Variants` et `Nested` n'en ont pas, et ces 3 stories se terminent aussi sans erreur.

13. **Aucune surcharge de styles**
    Étant donné la branche d'implémentation (le contrôle porte sur le **diff** : les occurrences déjà présentes sur `main`, citées dans le Constat, ne comptent pas),
    Quand on lance `git diff origin/main...HEAD -- . ':(exclude)specs' ':(exclude)src/tests'` et qu'on garde les lignes ajoutées (qui commencent par `+`, hors en-têtes `+++`),
    Alors aucune ne contient `checkbox-overrides`, `--mat-checkbox-`, `.mat-mdc-`, `.mdc-` ni `::ng-deep` ;
    et `git diff --quiet origin/main...HEAD -- src/styles.scss src/styles/ .storybook/preview.ts .storybook/preview-head.html` sort avec le code 0 ;
    et `src/styles/material-angular/checkbox.scss` n'existe pas.
    Des styles de mise en page en ligne dans le `render` (`display`, `gap`, `margin`, `padding`, `list-style`) sont permis, comme dans `interrupteur.stories.ts`.

14. **Accessibilité : axe sans violation, Design system clair et sombre**
    Étant donné le Storybook construit,
    Quand on ouvre chacune des 6 stories avec `globals=theme:app;scheme:light` puis `globals=theme:app;scheme:dark`, qu'on attend la fin de la story (y compris `play`), puis qu'on lance axe-core (version installée) sur `#storybook-root`,
    Alors les 12 analyses renvoient **0 violation** (règles par défaut d'axe, `color-contrast` comprise), et `document.documentElement` porte `theme-app` et `scheme-light`, respectivement `scheme-dark`.

15. **Inventaire : carte « Case à cocher » passée en « Stories »**
    Étant donné `.storybook/inventaire.ts`,
    Quand on lit `INVENTAIRE`,
    Alors l'entrée « Case à cocher » de « Formulaires » vaut exactement `{ label: 'Case à cocher', icon: 'check_box', api: 'mat-checkbox', story: 'formulaires-case-à-cocher--playground' }`, cet id existe dans `storybook-static/index.json`, et l'inventaire compte 37 cartes, dont **5** avec `story` (32 « À venir ») ; `git diff --numstat origin/main...HEAD -- .storybook/inventaire.ts` donne une ligne ajoutée et une ligne retirée.
    Et quand on ouvre `iframe.html?id=introduction--docs&viewMode=docs`, la carte « Case à cocher » est un lien dont le `href` (décodé) se termine par `?path=/docs/formulaires-case-à-cocher--docs`, avec le badge « Stories », et l'en-tête de « Formulaires » affiche « 2 / 10 avec stories ».

16. **Périmètre des fichiers**
    Étant donné la branche d'implémentation,
    Quand on lance `git diff --name-status origin/main...HEAD` (base commune avec `main`),
    Alors, hors `specs/` et `src/tests/`, on obtient exactement `A .storybook/stories/case-a-cocher.stories.ts` et `M .storybook/inventaire.ts`.

17. **Contrôles du projet au vert**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run lint`, `npm run build`, `npm test -- --watch=false` et `npm run build-storybook`,
    Alors les quatre commandes sortent avec le code 0 ; et `npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/34-case-a-cocher-stories` passe. La suite d'acceptation **entière** n'est pas exigée : 4 de ses tests échouent déjà sur `main` (voir Risques).

18. **Vérifications manuelles (non automatisables)**
    Étant donné `npm run storybook` lancé,
    Quand on ouvre la page Docs de `Formulaires/Case à cocher`,
    Alors « Show code » de chaque story est lisible ; le panneau « Interactions » de `States`, `Disabled` et `Options` ne montre que des étapes passées ; le panneau « Accessibility » ne signale aucune violation en Design system clair puis sombre ; la carte de l'Introduction ouvre cette page ; l'aspect (case, coche, barre de l'indéterminée, libellé avant, retrait des cases imbriquées) correspond à la page `/composants/case-a-cocher` du catalogue. L'icône « Incomplete snippet » est une limite connue (règle `storybook-code-integration.md`).

## Hors périmètre

- Couleur : classes `secondary`, `success`…, sections « Personnalisation (jetons) » et « Couleurs personnalisées », familles `--app-color-*`, variantes d'erreur de Figma.
- Intégration à un formulaire (Signal Forms, validation de `required`), logique parent / enfants de « Tout sélectionner », sorties `change` et `indeterminateChange`.
- Largeur de la barre de l'indéterminée, opacité du halo au focus, indicateur de focus facultatif de Figma ; toute vérification dans Figma.
- Toute surcharge de styles ; toute modification de `tokens/`, de `src/styles/`, de la page du catalogue (y compris l'apostrophe du snippet `sansRipple`), de `storySorts` ou de `.claude/rules/`.
- Brancher `/test-stories` (`@storybook/addon-vitest`).
- Corriger l'échappement de `{{` dans `interrupteur.stories.ts` (défaut existant, à traiter dans une autre issue).
- Contrôles ou stories pour `disableRipple` au Playground, `name`, `value`, `tabIndex`, la densité ou les autres thèmes.

## Impact technique

**Fichiers livrés par le dev** :

| Fichier | Changement |
|---|---|
| `.storybook/stories/case-a-cocher.stories.ts` (nouveau) | Méta, `Playground` (une fonction pure partagée par `render` et `docs.source.transform`, échappement du critère 5), `States`, `Disabled`, `Variants`, `Options`, `Nested` avec `docs.source.code` littéral, 3 `play`. |
| `.storybook/inventaire.ts` | `story: 'formulaires-case-à-cocher--playground'` sur la carte « Case à cocher ». |

**Tests d'acceptation** (bot tests, `src/tests/acceptance/34-case-a-cocher-stories/`) :

- critères 1, 4 (déclaration), 5 (même fonction), 10 (texte), 12, 13, 15 (données), 16 : lecture de fichiers et `git diff origin/main...HEAD` ;
- critères 2, 3 : `storybook-static/index.json` ou `buildIndex` ;
- critères 4 à 11, 14, 15 (rendu) : `puppeteer-core` sur `storybook-static` servi en local. Les outils de `src/tests/acceptance/30-interrupteur-stories/outils.mts` (serveur, canal, `changerArgs`, `bilanFin`) conviennent ; sa fonction `interrupteurs()` est propre à `role="switch"` ;
- critère 8 : page Docs et `npx storybook tools docs show-story` ;
- critère 17 : scripts de `package.json` ; critère 18 : manuel.

**Données stockées** : aucune.

**Dépendances** : aucune ajoutée ; `storybook` 11.0.3, `puppeteer-core`, `axe-core` et `vitest` sont déjà en `devDependencies`.

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) :
  - `open-questions` : non déclenchée, section vide ;
  - `user-data` : non déclenchée, aucune donnée stockée ;
  - `new-dependency` : non déclenchée, aucune dépendance ;
  - `security` : **à apprécier par le gatekeeper**. `label` et `ariaLabel` réaffichent du texte saisi, comme dans #30, mais seulement à la personne qui le saisit dans Storybook : les args texte passés par l'URL sont limités par Storybook à `/^[a-zA-Z0-9 _-]*$/`. L'échappement du HTML et de l'interpolation Angular est exigé et testé (critères 5 et 6). Ni authentification, ni lien externe, ni secret.
- **Tests d'acceptation existants que le nouveau titre fait échouer** (mesuré avec le prototype). Leur mise à jour revient au **bot tests** : factory-guard interdit au dev de toucher `src/tests/`.

  | Test | Attendu aujourd'hui | À attendre |
  |---|---|---|
  | `28-storybook-storysort/storysort.acceptance.test.mts`, AC6 | 8 titres | les 9 titres du critère 3 |
  | `30-interrupteur-stories/fichiers.acceptance.test.mts`, AC3 | 8 titres | les 9 titres du critère 3 |
  | `30-interrupteur-stories/fichiers.acceptance.test.mts`, AC16 | 4 cartes avec `story`, 33 sans | 5 et 32 |
  | `30-interrupteur-stories/rendu.acceptance.test.mts`, AC16 | « 1 / 10 avec stories » | « 2 / 10 avec stories » |

- **Tests déjà en échec sur `main`**, sans lien avec cette issue : #28 AC11, #30 AC16 (diff de l'inventaire), #30 AC17 et #31 AC16. Ils comparent le diff de leur propre branche, vide depuis la fusion. (Mesuré sur les dossiers 28, 30 sans son fichier `controles`, et 31 ; le reste de la suite n'a pas été lancé.) #30 AC16 (diff) repassera au vert par coïncidence, notre diff de l'inventaire ayant la même forme ; les 3 autres resteront rouges.
- **Tests de rendu dépendants de Chrome** : sans Chrome local, ils sont « skipped » ; le critère 18 est le repli manuel.
- **Montée de version de Material ou de Storybook** : rendu vérifié sur 22.3.0 et 11.0.3 ; les critères 6, 7 et 9 à 11 détecteraient un changement.

## Questions ouvertes

_(aucune)_
