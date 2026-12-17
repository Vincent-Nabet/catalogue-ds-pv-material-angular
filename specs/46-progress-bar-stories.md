# Spec #46 : stories de la barre de progression (Boutons et indicateurs/Barre de progression)

## Contexte

Issue : [#46 « Ajouter les stories de la barre de progression (Boutons et indicateurs/Barre de progression) »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/46).

**Décision humaine** (relayée sur l'issue) : **Go**, taille M. Périmètre de l'issue : une feuille de styles globale `src/styles/material-angular/progress-bar.scss` (jetons uniquement, `@layer material-angular`, mixin `roles.progress-bar()` réutilisé) qui donne à `mat-progress-bar` les classes de couleur `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (`primary` reste le défaut de Material, **sans classe**) ; un fichier de stories (`Playground`, `Modes`, `Limits`, `Colors`, tests `play` sur les attributs ARIA) ; le champ `story` de l'inventaire ; le tag `non-compare-figma`. Hors périmètre de l'issue : familles `--app-color-*` automatiques (`perso`), section « Personnalisation (jetons) » de la page (dont « Épaisse et arrondie »), refonte de la page du catalogue, `tokens/` et thèmes générés, comparaison Figma. Un seul point était laissé à la spec : le rang de `Colors` dans le menu (tranché plus bas, écart 2).

**Dépendance à #43 (bannière « Non comparé à Figma »)** : l'issue #43 est encore en cours (sa spec est la PR #75, brouillon ouvert) ; la bannière n'existe donc pas encore dans les pages Docs. Cette issue **pose le tag** `non-compare-figma` dans la méta et c'est tout : tant que #43 n'est pas livrée, le tag ne produit rien d'affiché. **Aucun critère ne teste l'affichage de la bannière** ; le critère 2 vérifie seulement que le tag est dans l'index de Storybook. **Ordre de fusion** : #43 doit arriver avant #46 (l'issue le précise) ; si #46 est fusionnée avant #43, c'est #43 qui devra intégrer la barre de progression à ses attendus (11 titres distincts, 8 entrées Docs dont celle de la barre de progression, qui porte le tag et aura donc une bannière).

Les comportements « mesurés » ci-dessous l'ont été dans Chrome (`chrome-159`, `~/.agent-browser/browsers`), avec axe-core 4.14.1, sur un Storybook construit avec un prototype jetable (non livré, retiré du dépôt) : la feuille de styles, un fichier de stories de test et les deux lignes de `styles.scss`.

### Constat (`main` à `61cd2ac`, le 17/12/2026, #40 fusionnée)

- Storybook a 10 titres : `Introduction`, 3 `Fondations/*`, 3 `Boutons et indicateurs/Boutons/*`, `Boutons et indicateurs/Badge`, `Formulaires/Case à cocher`, `Formulaires/Interrupteur`. Aucun fichier `.storybook/stories/barre-progression.stories.ts`.
- `.storybook/inventaire.ts` : 37 cartes, dont 6 avec `story`, donc 31 « À venir ». La carte `{ label: 'Barre de progression', icon: 'linear_scale', api: 'mat-progress-bar' }` (ligne 51) n'a pas de `story` ; « Boutons et indicateurs » affiche « 4 / 9 avec stories ». L'Introduction (`introduction.mdx`) se construit depuis l'inventaire : « Barre de progression n'est plus À venir » ne demande que ce champ.
- `.storybook/main.ts` (`storySorts`) cite déjà `'Barre de progression'` dans « Boutons et indicateurs » (ligne 37), après `'Badge'` : aucun changement de tri. Index mesuré avec le prototype : `Boutons et indicateurs/Barre de progression` arrive **après** `Boutons et indicateurs/Badge` et **avant** `Formulaires/Case à cocher` (11 titres). Les tags de la méta se propagent à l'entrée `docs` et aux stories : mesuré avec `buildIndex`, `tags: ['autodocs', 'non-compare-figma']` donne `["dev","test","manifest","autodocs","non-compare-figma"]` sur chacune, `play-fn` en plus sur une story qui a un `play`.
- `src/styles/material-angular/` contient `button.scss`, `fab.scss`, `icon-button.scss`, `checkbox.scss`, `slide-toggle.scss` et `badge.scss`, pas de `progress-bar.scss`. `src/styles.scss` les `@use` (lignes 8 à 13) et inclut leurs 6 mixins `theme()` dans le bloc `:is(#{$selecteurs-themes-app}) { … }` (lignes 86 à 91, `material-badge` en dernier) : les classes ne s'appliquent donc **qu'aux thèmes du design system** (`html.theme-app*`, `html.theme-importe`).
- `src/styles/_roles.scss` a déjà `@mixin progress-bar($indicateur, $piste)` (lignes 170 à 177) : il pose **deux jetons** `mat.progress-bar-overrides` (`active-indicator-color: $indicateur`, `track-color: $piste`), à valeurs passées en paramètres, et n'a aucune règle de premier niveau. `barre-progression.page.ts` l'inclut sur des classes **locales** en français (`.secondaire`, `.tertiaire`, `.erreur`, `.perso`) ; `.epaisse` y utilise `mat.progress-bar-overrides` directement. Aucune barre ne reçoit une classe anglaise de couleur : `grep` sur `src` et `projects` (`<mat-progress-bar … class="…secondary|tertiary|error|success|info|warning…">`) : 0 occurrence. `mat-progress-bar` n'est utilisé que par `barre-progression.page.ts` et `carte.page.ts` (deux barres `mode="determinate" value="60"` sans classe).
- Le CSS compilé de `src/styles.scss` sur `main` ne contient **aucune** occurrence de `mat-progress-bar` ni de `--mat-progress-bar-` (mesuré : `sass --load-path=node_modules src/styles.scss`, code de sortie 0) : `mat.theme()` n'émet aucun jeton de la barre, le rendu repose sur les valeurs de repli du CSS de Material.
- `/test-stories` est inutilisable : `npx storybook skills test-stories` répond « This project cannot run story tests: its main config does not list `@storybook/addon-vitest` » (mesuré). Même décision que #30, #34, #38 et #40.
- Page du catalogue : `src/app/pages/composants/barre-progression/barre-progression.page.ts` (route `barre-progression`).

| Section du catalogue | Spécimens (hôte, API) |
|---|---|
| Modes | Déterminé : `<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />` ; Indéterminé : `mode="indeterminate"` ; Tampon : `mode="buffer" value="40" bufferValue="70"` ; Requête : `mode="query"` (tous `aria-label="Chargement"`) |
| Valeurs limites | 0 % : `mode="determinate" value="0"` ; 100 % : `mode="determinate" value="100"` |
| Personnalisation (jetons) | « Rôles de couleur » : `class="secondaire"`, `"tertiaire"`, `"erreur"`, `value="60"` (repris par `Colors`, avec la couleur par défaut et les trois familles du design system) ; « Épaisse et arrondie » (hors périmètre) |
| Couleurs personnalisées | hors périmètre |

### `mat-progress-bar` installé (vérifié dans `node_modules` et mesuré)

`@angular/material` **22.3.0** (`package-lock.json` ; `CLAUDE.md` indique encore 22.2.5), `progress-bar/_m3-progress-bar.scss`, `progress-bar/_progress-bar-theme.scss` et `fesm2022/progress-bar.mjs` :

- **Entrées** : `mode` (`determinate` par défaut, `indeterminate`, `buffer`, `query`), `value` et `bufferValue` (transformées par `numberAttribute`, puis bornées à `[0, 100]` par `clamp`, une valeur absente ou non numérique valant 0), `color` (voir plus bas : sans effet en M3). Sortie `animationEnd`. L'attribut `mode` est reflété sur l'hôte.
- **ARIA posé par l'hôte** (lu dans `progress-bar.mjs`, mesuré sur les quatre modes) : `role="progressbar"`, `aria-valuemin="0"`, `aria-valuemax="100"`, `tabindex="-1"` (la barre n'est pas dans l'ordre de tabulation), et `aria-valuenow` = `value` **sauf en `indeterminate` et en `query`, où l'attribut est absent** ; en `buffer`, `aria-valuenow` est `value`, jamais `bufferValue`. Les trois enfants directs (`div`) sont `aria-hidden="true"`. L'arbre d'accessibilité de Chrome donne `value`, `valuemin: 0`, `valuemax: 100` (sans `value` en `indeterminate` ni en `query`).
- **Aucun nom par défaut** : sans `aria-label` non vide, axe signale `aria-progressbar-name` (mesuré : `aria-label=""` → 1 violation, clair, sombre et `azur` ; avec `aria-label="Chargement"` sur les 24 autres barres du prototype : 0 violation, 0 `incomplete`). Les stories donnent donc **toujours** un nom à la barre.
- **Valeurs limites** (mesurées sur 7 barres du prototype, `aria-valuenow` et `transform` de la barre active) : `value="0"` → `0`, `scaleX(0)` ; `value="100"` → `100`, `scaleX(1)` ; `value="-10"` → `0`, `scaleX(0)` ; `value="150"` → `100`, `scaleX(1)` ; `value="abc"` et `value` absent → `0`, `scaleX(0)` ; `value="42.5"` → `42.5`, `scaleX(0.425)` (aucun arrondi). En `indeterminate` et `query`, la barre active est `scaleX(1)`.
- **`buffer`** : le conteneur de piste a `flex-basis` = `bufferValue` en pourcentage (`bufferValue="70"` → `70%`, `bufferValue="150"` → `100%`, `value="80"` avec `bufferValue="30"` → `30%`, **sans** lien entre les deux), et un second `div` (points de la piste) n'existe qu'en mode `buffer`. Hors `buffer`, le `flex-basis` vaut `100%` et il n'y a pas de points.
- **`query`** : l'hôte porte `transform: scaleX(-1)` (mesuré `matrix(-1, 0, 0, 1, 0, 0)`, les autres modes `matrix(1, 0, 0, 1, 0, 0)`) : la barre indéterminée va de droite à gauche.
- **Jetons** (`--mat-progress-bar-*`, 5 jetons) : `active-indicator-height` 4 px, `track-height` 4 px, `track-shape` (`--mat-sys-corner-none`), et deux de **couleur** : `active-indicator-color` (repli `--mat-sys-primary`) et `track-color` (repli `--mat-sys-surface-variant`). Une barre sans classe a donc l'indicateur `primary` et la piste `surface-variant`, **pas** `primary-container`. Mesuré : hauteur 4 px, largeur = celle du conteneur (320 px dans un conteneur de 320 px).
- **`color`** : en M3, `_progress-bar-theme.scss` ne lit les classes `mat-accent` et `mat-warn` que dans la branche M2 ; l'hôte porte toujours `mat-primary` (mesuré) et `color` n'a aucun effet de couleur (règle `CLAUDE.md`). Les classes se posent donc avec `class`, jamais `color=`.
- **Liaison** : à la différence de `[matBadge]` et de `[matButton]`, la barre est ciblée par son **élément** `mat-progress-bar` : une barre à `[mode]="'determinate'" [value]="60"` et `class="warning"` est colorée (mesuré : indicateur `rgb(168, 95, 0)`, piste `rgb(255, 226, 184)`). Le CSS généré ne dépend pas d'un attribut statique.
- **Animations** : les modes `indeterminate`, `query` et `buffer` ont des animations infinies (lues dans le CSS de Material). Mesuré avec `npm run captures -- --routes=barre-progression,carte --themes=app,azur --schemes=light,dark` lancé **deux fois sur le même code** : les 4 PNG de `barre-progression` **diffèrent** d'une exécution à l'autre, les 4 PNG de `carte` (deux barres déterminées) sont identiques octet par octet.

### Mesures du prototype (thème `app`, `globals=theme:app;scheme:…`, barres déterminées à 60 %)

Indicateur (`border-top-color` du `span` de la barre active) et piste (`background-color` de la barre de piste), valeurs `rgb` ; « primary » est le rendu **sans classe** ; dernière colonne : rapport de contraste entre l'indicateur et la piste (calculé, WCAG) :

| Couleur | Clair : indicateur / piste | Contraste | Sombre : indicateur / piste | Contraste |
|---|---|---|---|---|
| primary (aucune classe) | 134, 163, 21 / 229, 231, 220 | 2,31 | 188, 208, 120 / 70, 72, 63 | 5,50 |
| secondary | 65, 84, 0 / 217, 223, 188 | 6,11 | 189, 197, 154 / 65, 72, 44 | 5,31 |
| tertiary | 60, 241, 154 / 175, 242, 196 | **1,15** | 139, 215, 168 / 7, 91, 59 | 4,82 |
| error | 179, 38, 30 / 249, 222, 220 | 5,14 | 255, 180, 171 / 147, 0, 10 | 5,51 |
| success | 71, 122, 20 / 221, 243, 196 | 4,36 | 165, 214, 106 / 54, 94, 10 | 4,50 |
| info | 0, 102, 255 / 220, 232, 255 | 3,92 | 173, 198, 255 / 0, 68, 148 | 5,46 |
| warning | 168, 95, 0 / 255, 226, 184 | 3,91 | 255, 185, 92 / 106, 61, 0 | 5,41 |

- **Jetons sur l'hôte** : pour les 6 classes, `--mat-progress-bar-active-indicator-color` et `--mat-progress-bar-track-color` sont posés, et valent exactement les variables `fg` et `container` lues sur `<html>` (comparaison faite : mêmes chaînes, `#415400` / `#d9dfbc` pour `secondary` en clair…) ; pour la barre sans classe, ils sont **vides**.
- **Thème Material** (`theme:azur`, clair) : les 6 classes n'ont **aucun effet** (jetons vides, les 7 barres ont l'indicateur `rgb(0, 92, 187)` et la piste `rgb(224, 226, 236)`), comme `button.scss`.
- **Bundle** (`npm run build`, `ng build` identique) : `main` à `61cd2ac` : `Initial total` **838,40 kB** (`styles` 110,74 kB) ; avec le prototype : **840,12 kB** (`styles` 112,45 kB), soit **+1,72 kB** ; `ng build --stats-json` donne le même total (`dist/poc-ds-isagri/browser-stats.json`). Seuil d'avertissement `880kB`, erreur `1MB` (`angular.json`).
- **CSS compilé** avec le prototype : 6 règles `<préfixe> mat-progress-bar.<classe>` dans `@layer material-angular`, 12 déclarations `--mat-progress-bar-*` (6 classes × 2 jetons), préfixe `:is(html.theme-importe, html.theme-app, html.theme-app-medium-contrast, html.theme-app-high-contrast, html.theme-app-monochrome)` ; sur `main`, 0 occurrence.

### Écarts assumés avec l'issue et le catalogue

1. **`/test-stories` inatteignable** : le critère de l'issue (« `/test-stories` passe au vert ») est impossible (`@storybook/addon-vitest` absent de `package.json` et de `.storybook/main.ts`). Pas de nouvelle dépendance : `play` et axe sont vérifiés par les tests d'acceptation (`puppeteer-core` et `axe-core`, déjà installés) sur le Storybook construit, et à la main (critère 19).
2. **Ordre des stories** (question laissée par l'issue : « rang de `Colors` ») : `Playground`, `Modes`, `Limits`, `Colors`, soit l'ordre des sections de la page (« Modes », « Valeurs limites », puis les couleurs, qui y sont dans « Personnalisation ») et celui de l'issue. `Colors` est **dernière**, contrairement à `interrupteur.stories.ts` et `case-a-cocher.stories.ts` où elle est deuxième : ici les trois autres stories calquent des sections existantes de la page, `Colors` est la seule ajoutée.
3. **`COLORS`** = `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (comme `bouton.stories.ts` et `badge.stories.ts`) ; comme pour l'interrupteur, `primary` n'a **pas** de classe (le défaut de Material), les six autres en ont une, `error` compris (le défaut du badge, lui, est `error`).
4. **Code du Playground : seuls les attributs qui servent** : `value` n'est écrit qu'en `determinate` et `buffer`, `bufferValue` qu'en `buffer` (comme les extraits de la page : l'indéterminé et la requête n'ont pas de `value`). Le contrôle `value` reste réglable dans les quatre modes (sans effet visible en `indeterminate` et `query`, dit dans sa description), mais le code affiché ne contient jamais un attribut inutile.
5. **Bornes dans le code** : le code écrit `value` et `bufferValue` **bornés à 0–100** (ce que Material fait à l'exécution), pour que « Show code » dise ce que le rendu montre. Les contrôles sont des curseurs de 0 à 100 ; la borne ne joue que pour des args posés autrement (canal de la preview).
6. **Nom accessible** : `ariaLabel` vide (ou d'espaces) retombe sur « Chargement » : une barre sans nom ferait échouer axe (`aria-progressbar-name`, mesuré). Toutes les barres des stories `Modes`, `Limits` et `Colors` s'appellent « Chargement », comme dans la page et dans l'issue (les tests les retrouvent par ordre dans le DOM, par `getAllByRole('progressbar', { name: 'Chargement' })`), et un libellé **visible** (texte de mise en page, absent du code affiché ; pour `Colors`, il reprend le nom de la classe, écrit dans le code par l'attribut `class`) dit à l'œil laquelle est laquelle.
7. **Pas de `Variants`, `States` ni `Disabled`** : la barre n'est pas interactive (ni survol, ni focus, ni désactivation) ; les états utiles sont les modes et les valeurs limites. La section « Épaisse et arrondie » n'est pas reprise (issue).
8. **Barres de 320 px** : la page donne une largeur minimale de 160 px (style local) ; les stories placent chaque barre dans une boîte de **320 px** de large (mise en page seule, mesurée : la barre prend toute la largeur de sa boîte).

## Histoire utilisateur

En tant que designer ou intégrateur qui consulte Storybook,
je veux trouver la barre de progression (`mat-progress-bar`) sous `Boutons et indicateurs/Barre de progression`, avec un Playground, les exemples de la page du catalogue (quatre modes, valeurs limites), ses sept couleurs et leur code d'intégration copiable,
afin de régler, comparer et intégrer la barre sans quitter Storybook, sans deviner les classes de couleur que la page du catalogue garde locales, et de voir sa carte de l'Introduction passer de « À venir » à « Stories ».

## Critères d'acceptation

Définitions communes :

- **Fichiers** : stories `.storybook/stories/barre-progression.stories.ts` ; styles `src/styles/material-angular/progress-bar.scss`.
- **Storybook construit** : `storybook-static/` produit par `npm run build-storybook`, servi en HTTP local. Une story est ouverte par `iframe.html?id=<id>&viewMode=story&globals=theme:app;scheme:light` (Design system clair) ou `…scheme:dark` (sombre), ou `theme:azur;scheme:light` (palette Material). Sans précision, les critères de rendu valent pour **clair et sombre**.
- **Ids** (préfixe `boutons-et-indicateurs-barre-de-progression`, sans accent : le titre n'en a pas) : `--playground`, `--modes`, `--limits`, `--colors` ; page Docs `--docs`.
- **Story terminée sans erreur** : le canal de la preview émet `storyFinished` avec `status: 'success'` pour cette story, sans `playFunctionThrewException`, `storyThrewException` ni `storyErrored` ; `<body>` n'a pas la classe `sb-show-errordisplay` (`storyFinished` peut valoir `success` alors qu'un `play` a levé : vérifier les deux).
- **Barre** : élément `mat-progress-bar` (rôle `progressbar`). **Mode** d'une barre : son attribut `mode`. **Largeur** et **hauteur** : `getBoundingClientRect()`, tolérance de ± 1 px (hauteur : ± 0,5 px, densité 0).
- **Structure lue par les tests** (aucun nom de classe interne : les enfants directs de l'hôte sont, dans l'ordre, trois `div` `aria-hidden="true"`) : **barre active** = 2ᵉ `div` enfant direct (`:scope > div:nth-of-type(2)`), sa propriété `style.transform` vaut `scaleX(<value / 100>)` ; **indicateur** = le `span` enfant direct de la barre active, sa couleur est `border-top-color` ; **conteneur de piste** = 1ᵉʳ `div` enfant direct (`:scope > div:nth-of-type(1)`) ; **barre de piste** = son 1ᵉʳ `div` enfant, sa couleur est `background-color`, son `style.flexBasis` vaut le pourcentage du tampon ; **points** = son 2ᵉ `div` enfant, présent seulement en mode `buffer`. Ces sélecteurs ne servent qu'aux tests : ils sont interdits dans le CSS livré et dans le fichier de stories (critères 11 et 14).
- **COLORS** : les 7 valeurs, dans cet ordre : `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`. **Classes** : les 6 sauf `primary`, qui n'a jamais de classe.
- **Variables de couleur** d'une couleur `c`, lues sur `<html>` (`getComputedStyle(document.documentElement).getPropertyValue(…)`, espaces retirés, casse ignorée) : `secondary`, `tertiary`, `error` : `fg` = `--mat-sys-<c>`, `container` = `--mat-sys-<c>-container` ; `success`, `info`, `warning` : `fg` = `--app-color-<c>`, `container` = `--app-color-<c>-container` ; `primary` : `fg` = `--mat-sys-primary`, **piste** = `--mat-sys-surface-variant` (le défaut de Material, pas un `container`).
- **Couleur résolue** d'une variable : couleur calculée (`getComputedStyle(sonde).color`) d'une sonde `<span>` posée sous `#storybook-root` avec `style="color: var(<variable>)"`. Elle sert d'attendu pour toute couleur rendue (le tableau du critère 9 donne les valeurs actuelles dans le thème `app`).
- **Jeton posé** : `getComputedStyle(barre).getPropertyValue('--mat-progress-bar-<jeton>')`, valeur non vide, égale à celle de la variable attendue lue sur `<html>`. **Jeton vide** : `getPropertyValue` renvoie la chaîne vide.
- **Code affiché** d'une story : `parameters.docs.source.code` si présent, sinon le résultat de `parameters.docs.source.transform(code, { args })`, sinon l'extraction automatique ; côté outils d'IA, le bloc entre clôtures de la sortie de `npx storybook tools docs show-story --storyId <id>`.
- **Chrome** : trouvé comme dans les tests d'acceptation existants (`CHROME_PATH` ou chemins connus, dont `~/.agent-browser/browsers/chrome-*/chrome`) ; test « skipped » avec la raison s'il n'y en a pas.

1. **Fichier, titre et méta**
   Étant donné le fichier de stories,
   Quand on lit sa méta (`preview.meta({...})`, import `preview from '../preview'`),
   Alors `title` vaut exactement `'Boutons et indicateurs/Barre de progression'`, `component` vaut `MatProgressBar` (import `@angular/material/progress-bar`), `tags` vaut exactement `['autodocs', 'non-compare-figma']`, les `decorators` contiennent `moduleMetadata({ imports: [...] })` avec `MatProgressBar`, `parameters.layout` vaut `'centered'` et `parameters.controls.include` vaut exactement `['mode', 'value', 'bufferValue', 'ariaLabel', 'color']` (aligné sur les `argTypes` du Playground). Le fichier n'importe rien de `src/app/`.

2. **Quatre stories, dans cet ordre, et tags**
   Étant donné `storybook-static/index.json`,
   Quand on filtre les entrées de type `story` dont le `title` est `Boutons et indicateurs/Barre de progression`,
   Alors on obtient exactement, dans cet ordre, les noms `Playground`, `Modes`, `Limits`, `Colors` et les 4 ids définis plus haut ; l'entrée `docs` `boutons-et-indicateurs-barre-de-progression--docs` existe ; ces 5 entrées (4 stories et la page Docs) ont toutes le tag `non-compare-figma` ; le tag `play-fn` est sur `Modes`, `Limits` et `Colors` et **pas** sur `Playground`. L'affichage de la bannière n'est pas testé (dépend de #43).

3. **Rang dans le menu**
   Étant donné l'index de Storybook (`buildIndex({ configDir: '.storybook', packageJson: {} })` de `storybook/internal/core-server`, ou `storybook-static/index.json`),
   Quand on liste les `title` distincts dans l'ordre des entrées,
   Alors on obtient exactement ces 11 titres : `Introduction`, `Fondations/Couleurs`, `Fondations/Typographie`, `Fondations/Formes et espacements`, `Boutons et indicateurs/Boutons/Bouton`, `Boutons et indicateurs/Boutons/Bouton icône`, `Boutons et indicateurs/Boutons/FAB`, `Boutons et indicateurs/Badge`, `Boutons et indicateurs/Barre de progression`, `Formulaires/Case à cocher`, `Formulaires/Interrupteur` ; `.storybook/main.ts` n'est pas modifié.

4. **Contrôles du Playground**
   Étant donné la story `Playground`,
   Quand on lit ses `args` et `argTypes`,
   Alors les `argTypes` ont exactement les 5 clés de `controls.include` (critère 1) :
   - `mode` : `inline-radio`, options exactement `['determinate', 'indeterminate', 'buffer', 'query']`, défaut `'determinate'` ;
   - `value` : `range` (`control: { type: 'range', min: 0, max: 100, step: 1 }`), défaut `60` ; description : sans effet visible en `indeterminate` et `query` ;
   - `bufferValue` : `range` (mêmes bornes), défaut `70` ; description : utilisé seulement en `buffer` ;
   - `ariaLabel` : `text`, défaut `'Chargement'` (nom accessible) ;
   - `color` : `select`, options exactement `['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning']`, défaut `'primary'` (la classe est posée sur `mat-progress-bar`, `primary` : aucune).

   Les 4 contrôles qui portent le nom d'une entrée de `MatProgressBar` (`mode`, `value`, `bufferValue`, `color`) ont `table: { category: '' }` (règle `storybook-code-integration.md`) ; `ariaLabel` n'en porte pas le nom. Le tableau de contrôles de la page Docs affiche exactement ces 5 lignes, sans ordre imposé, et aucune propriété interne ni section « properties » ou « methods ».

5. **Code du Playground : forme exacte**
   Étant donné le `transform` de `parameters.docs.source` du Playground (`(_code, { args }) => …`),
   Quand on l'appelle avec les args suivants (les autres à leur défaut),
   Alors il renvoie exactement une ligne `<mat-progress-bar … />` dont les attributs, quand ils existent, sont dans l'ordre `mode`, `value`, `bufferValue`, `class`, `aria-label` :

   | Args | Résultat |
   |---|---|
   | défauts | `<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />` |
   | `mode: 'indeterminate'` | `<mat-progress-bar mode="indeterminate" aria-label="Chargement" />` |
   | `mode: 'query'` | `<mat-progress-bar mode="query" aria-label="Chargement" />` |
   | `mode: 'buffer'` | `<mat-progress-bar mode="buffer" value="60" bufferValue="70" aria-label="Chargement" />` |
   | `mode: 'buffer', value: 40` | `<mat-progress-bar mode="buffer" value="40" bufferValue="70" aria-label="Chargement" />` |
   | `bufferValue: 30` (mode `determinate`) | `<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />` |
   | `mode: 'indeterminate', value: 10, bufferValue: 20` | `<mat-progress-bar mode="indeterminate" aria-label="Chargement" />` |
   | `color: 'secondary'` | `<mat-progress-bar mode="determinate" value="60" class="secondary" aria-label="Chargement" />` |
   | `color: 'warning', mode: 'buffer', value: 40` | `<mat-progress-bar mode="buffer" value="40" bufferValue="70" class="warning" aria-label="Chargement" />` |
   | `value: 0` | `<mat-progress-bar mode="determinate" value="0" aria-label="Chargement" />` |
   | `value: 100` | `<mat-progress-bar mode="determinate" value="100" aria-label="Chargement" />` |
   | `value: 150` | `<mat-progress-bar mode="determinate" value="100" aria-label="Chargement" />` |
   | `value: -10` | `<mat-progress-bar mode="determinate" value="0" aria-label="Chargement" />` |
   | `value: 42.5` | `<mat-progress-bar mode="determinate" value="42.5" aria-label="Chargement" />` |
   | `mode: 'buffer', bufferValue: 150` | `<mat-progress-bar mode="buffer" value="60" bufferValue="100" aria-label="Chargement" />` |
   | `value: NaN` | `<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />` |
   | `ariaLabel: 'Envoi du fichier'` | `<mat-progress-bar mode="determinate" value="60" aria-label="Envoi du fichier" />` |
   | `ariaLabel: ''` et `ariaLabel: '   '` | `<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />` |
   | `ariaLabel: '  Envoi  '` | `<mat-progress-bar mode="determinate" value="60" aria-label="Envoi" />` |
   | `ariaLabel: 'Tom & Jerry <b> "x"'` | `<mat-progress-bar mode="determinate" value="60" aria-label="Tom &amp; Jerry &lt;b&gt; &quot;x&quot;" />` |
   | `ariaLabel: '{{1+1}}'` | `<mat-progress-bar mode="determinate" value="60" aria-label="{ {1+1}}" />` |
   | `ariaLabel: '{{{1+1}}}'` | `<mat-progress-bar mode="determinate" value="60" aria-label="{ { {1+1}}}" />` |
   | `ariaLabel: '{a} @if }}'` | `<mat-progress-bar mode="determinate" value="60" aria-label="{a} @if }}" />` |
   | `mode: 'buffer', value: 40, color: 'info', ariaLabel: 'Envoi'` | `<mat-progress-bar mode="buffer" value="40" bufferValue="70" class="info" aria-label="Envoi" />` |

   `color: 'primary'`, une couleur absente ou hors de `COLORS` n'écrivent **jamais** d'attribut `class` (jamais `class="undefined"` ni `class="primary"`) ; `mode` est **toujours** écrit (comme les extraits de la page), et un `mode` absent ou hors des 4 valeurs vaut `determinate` ; `aria-label` est **toujours** écrit ; `value` et `bufferValue` sont écrits comme des attributs statiques (`value="60"`), jamais `[value]` ni une interpolation ; un `value` ou un `bufferValue` qui n'est pas un nombre fini (absent, `NaN`, `±Infinity`, chaîne) vaut son défaut (60, 70) ; un nombre fini est borné à 0–100, sans arrondi. Un arg absent vaut son défaut : le `transform` appelé avec `{ args: {} }` renvoie la ligne des défauts. Règle de nom : `ariaLabel` est rogné (`trim`) puis, s'il est vide, remplacé par « Chargement » ; règle de neutralisation de `ariaLabel` (après le rognage) : `&`, `<`, `>`, `"` échappés (`&amp;`, `&lt;`, `&gt;`, `&quot;`), puis toute accolade ouvrante suivie d'une autre accolade ouvrante est suivie d'une espace (`{{` → `{ {`), de sorte que le code renvoyé ne contient jamais `{{`. `render` et `transform` appellent **la même fonction** du fichier (comme `playgroundHtml` de `interrupteur.stories.ts`) ; le texte source le montre. Le `render` peut envelopper la ligne dans un `<div style="width: 320px">` (mise en page seule), le `transform` jamais.

6. **Rendu du Playground conforme aux contrôles**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre `boutons-et-indicateurs-barre-de-progression--playground` puis qu'on règle les args de chaque cas (événement `updateStoryArgs` du canal de la preview, les autres args remis à leur défaut : l'URL n'accepte que `[a-zA-Z0-9 _-]`, ni `+`, ni `<`, ni accolades),
   Alors `#storybook-root` contient exactement une barre de rôle `progressbar`, de largeur 320 et de hauteur 4, qui a `aria-valuemin="0"`, `aria-valuemax="100"`, `tabindex="-1"`, un nom accessible, et, selon le cas :
   - défauts : nom « Chargement », `mode="determinate"`, `aria-valuenow="60"`, barre active `scaleX(0.6)`, aucune des 6 classes de couleur sur l'hôte, jetons de couleur vides, indicateur = couleur résolue de `--mat-sys-primary`, piste = celle de `--mat-sys-surface-variant`, `flex-basis` de la barre de piste `100%`, **pas** de points ;
   - `mode: 'indeterminate'` (puis `query`), `value` à 60 : **aucun attribut `aria-valuenow`**, `aria-valuemin` et `aria-valuemax` toujours là, barre active `scaleX(1)` ; en `query` seulement, l'hôte a `transform: matrix(-1, 0, 0, 1, 0, 0)` (`matrix(1, 0, 0, 1, 0, 0)` dans les trois autres modes) ;
   - `mode: 'buffer', value: 40, bufferValue: 70` : `aria-valuenow="40"` (jamais 70), barre active `scaleX(0.4)`, `flex-basis` de la barre de piste `70%`, points présents ; avec `bufferValue: 30` et `value: 80` : `flex-basis` `30%`, `aria-valuenow="80"` ;
   - `mode: 'determinate'` avec `bufferValue: 30` : `flex-basis` `100%`, pas de points (le tampon est ignoré hors `buffer`) ;
   - valeurs : `value: 0` → `aria-valuenow="0"`, `scaleX(0)` ; `value: 100` → `"100"`, `scaleX(1)` ; `value: 150` → `"100"`, `scaleX(1)` ; `value: -10` → `"0"`, `scaleX(0)` ; `value: 42.5` → `"42.5"`, `scaleX(0.425)` ; `mode: 'buffer', bufferValue: 150` → `flex-basis` `100%` ;
   - `color` : l'hôte a la classe `secondary` et les jetons du critère 9 (les 6 classes sont couvertes par le critère 9) ; en `buffer`, `indeterminate` et `query` aussi (indicateur et piste de la couleur) ;
   - `ariaLabel: 'Envoi du fichier'` : une barre de nom « Envoi du fichier » (`getByRole('progressbar', { name })`) et aucune de nom « Chargement » ; `ariaLabel: ''` et `'   '` : nom « Chargement » (jamais une barre sans nom) ; `ariaLabel: 'Tom & Jerry <b> "x"'` : nom exactement `Tom & Jerry <b> "x"`, aucun élément `<b>` sous `#storybook-root` ; `ariaLabel: '{{1+1}}'` : nom `{ {1+1}}` (jamais « 2 ») ;
   - dans chacun des cas, `mat-progress-bar` porte l'attribut `mode` correspondant à l'arg.

7. **Stories calquées sur le catalogue : rendu**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre `Modes`, `Limits` et `Colors`,
   Alors chacune contient exactement les barres suivantes, dans cet ordre, toutes de nom accessible « Chargement », de largeur 320 et de hauteur 4, avec `aria-valuemin="0"`, `aria-valuemax="100"` et `tabindex="-1"` :
   - `Modes` : 4 barres : `mode="determinate"` (`aria-valuenow="60"`, barre active `scaleX(0.6)`) ; `mode="indeterminate"` (aucun `aria-valuenow`) ; `mode="buffer"` (`aria-valuenow="40"`, `flex-basis` de la barre de piste `70%`, points présents) ; `mode="query"` (aucun `aria-valuenow`, hôte `matrix(-1, 0, 0, 1, 0, 0)`) ;
   - `Limits` : 2 barres en `determinate` : `aria-valuenow="0"` (barre active `scaleX(0)`) puis `aria-valuenow="100"` (`scaleX(1)`) ;
   - `Colors` : 7 barres en `determinate`, `aria-valuenow="60"`, barre active `scaleX(0.6)`, dont l'hôte n'a aucune classe pour la 1ʳᵉ (`primary`) et, pour les suivantes, dans l'ordre de `COLORS`, la classe `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (une seule des 6 classes par barre) ;
   - un **libellé visible** précède chaque barre (texte de mise en page, absent du code affiché ; pour `Colors`, les libellés reprennent les noms des classes que le code écrit dans `class="…"` : seul l'élément de mise en page en est absent, critère 8) : `Modes` : « Déterminé », « Indéterminé », « Tampon », « Requête » ; `Limits` : « 0 % », « 100 % » ; `Colors` : `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning` ; le `textContent` de `#storybook-root` contient ces libellés dans cet ordre.
   Après exécution des `play` (critère 11), les états finaux sont ceux décrits ici.

8. **Code d'intégration des 3 stories**
   Étant donné le code affiché (page Docs et `npx storybook tools docs show-story --storyId <id>`),
   Quand on lit celui de `Modes`, `Limits` et `Colors`,
   Alors il ne contient ni `NgComponentOutlet`, ni `<div`, ni `style="`, et contient chacune des lignes suivantes, au caractère près (des commentaires HTML peuvent s'y ajouter) ; en outre, pour `Modes` et `Limits`, il ne contient pas les libellés visibles de mise en page (critère 7) ; pour `Colors`, dont les libellés visibles (`primary`, `secondary`…) sont aussi les valeurs des attributs `class="…"` exigés ci-dessous, la vérification de mise en page porte sur les éléments : le code ne contient aucun élément de mise en page (ni `<span`, ni `<label`, ni `<div`) :
   - `Modes` :
     ```html
     <mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />
     <mat-progress-bar mode="indeterminate" aria-label="Chargement" />
     <mat-progress-bar mode="buffer" value="40" bufferValue="70" aria-label="Chargement" />
     <mat-progress-bar mode="query" aria-label="Chargement" />
     ```
   - `Limits` :
     ```html
     <mat-progress-bar mode="determinate" value="0" aria-label="Chargement" />
     <mat-progress-bar mode="determinate" value="100" aria-label="Chargement" />
     ```
   - `Colors` (primary **sans** `class`, puis dans l'ordre de `COLORS`) :
     ```html
     <mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />
     <mat-progress-bar mode="determinate" value="60" class="secondary" aria-label="Chargement" />
     <mat-progress-bar mode="determinate" value="60" class="tertiary" aria-label="Chargement" />
     <mat-progress-bar mode="determinate" value="60" class="error" aria-label="Chargement" />
     <mat-progress-bar mode="determinate" value="60" class="success" aria-label="Chargement" />
     <mat-progress-bar mode="determinate" value="60" class="info" aria-label="Chargement" />
     <mat-progress-bar mode="determinate" value="60" class="warning" aria-label="Chargement" />
     ```

   Chaque story porte un `docs.source.code` **littéral** (chaîne ou gabarit sans `${}`), jamais construit par `.map()` (l'extraction automatique donne un `NgComponentOutlet` ou le `<div style>` de mise en page) ; la story `Colors` a, au-dessus du littéral, le commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS » (règle `storybook-code-integration.md`). Des styles de mise en page en ligne (`display`, `gap`, `align-items`, `grid-template-columns`, `width`) sont permis dans le `render`. Le Playground a un `docs.source.transform` (le code dépend des contrôles) et **pas** de `docs.source.code`.

9. **Couleurs : jetons et rendu**
   Étant donné la story `Colors` (et le Playground réglé sur chaque couleur), thème Design system, clair puis sombre,
   Quand on lit les 7 barres,
   Alors, pour chacune des 6 classes `c` : l'hôte a la classe `c` ; `--mat-progress-bar-active-indicator-color` vaut `fg` et `--mat-progress-bar-track-color` vaut `container` (jetons posés) ; l'indicateur a la couleur résolue de `fg` et la barre de piste celle de `container` ;
   et pour `primary` (aucune classe) : les 2 jetons sont **vides** sur l'hôte, l'indicateur a la couleur résolue de `--mat-sys-primary` et la piste celle de `--mat-sys-surface-variant` ;
   et un hôte de classe `primary` ajoutée à la main rend la même chose que sans classe (aucune règle `.primary`) ;
   et les 7 indicateurs ont 7 couleurs **différentes**, ainsi que les 7 pistes.
   Valeurs actuelles dans le thème `app` (rgb, indicateur / piste) :

   | Couleur | Clair | Sombre |
   |---|---|---|
   | primary | 134, 163, 21 / 229, 231, 220 | 188, 208, 120 / 70, 72, 63 |
   | secondary | 65, 84, 0 / 217, 223, 188 | 189, 197, 154 / 65, 72, 44 |
   | tertiary | 60, 241, 154 / 175, 242, 196 | 139, 215, 168 / 7, 91, 59 |
   | error | 179, 38, 30 / 249, 222, 220 | 255, 180, 171 / 147, 0, 10 |
   | success | 71, 122, 20 / 221, 243, 196 | 165, 214, 106 / 54, 94, 10 |
   | info | 0, 102, 255 / 220, 232, 255 | 173, 198, 255 / 0, 68, 148 |
   | warning | 168, 95, 0 / 255, 226, 184 | 255, 185, 92 / 106, 61, 0 |

   Les modes `indeterminate`, `query` et `buffer` du Playground, réglés sur une couleur, ont les mêmes jetons et la même couleur d'indicateur (les couleurs se lisent à l'arrêt de l'animation : propriété `border-top-color` du `span`, non animée).

10. **Limites : thèmes Material**
    Étant donné `Colors` ouverte avec `globals=theme:azur;scheme:light` (palette Material),
    Quand on lit les 7 barres,
    Alors les 2 jetons `--mat-progress-bar-*` de couleur sont vides sur chacune d'elles et les 7 barres ont le même rendu : indicateur = couleur résolue de `--mat-sys-primary` du thème `azur` (`rgb(0, 92, 187)`), piste = celle de `--mat-sys-surface-variant` (`rgb(224, 226, 236)`) : les classes n'ont d'effet que sous un thème du design system, comme `button.scss`.

11. **`play` : exactement trois stories, et elles passent**
    Étant donné le fichier de stories,
    Quand on cherche les fonctions `play`,
    Alors exactement `Modes`, `Limits` et `Colors` en ont une ; `Playground` n'en a pas ; les 4 stories se terminent sans erreur (Design system clair et sombre) ; le fichier ne contient aucune de ces chaînes : `.mat-`, `.mdc-`, `mat-mdc-`, `mdc-`, `--mat-progress-bar-`, `::ng-deep` (aucun sélecteur sur une classe interne de Material, aucun jeton écrit en dur) ;
    et le `play` de `Modes` vérifie, avec `expect` et `canvas` de `storybook/test` (barres trouvées par `canvas.getAllByRole('progressbar', { name: 'Chargement' })`, au nombre de 4) : chacune a `aria-valuemin="0"` et `aria-valuemax="100"` (`toHaveAttribute`) ; la 1ʳᵉ a `aria-valuenow="60"`, la 2ᵉ (indéterminé) et la 4ᵉ (requête) n'ont **pas** d'attribut `aria-valuenow` (`not.toHaveAttribute('aria-valuenow')`), la 3ᵉ (tampon) a `aria-valuenow="40"` ;
    et le `play` de `Limits` vérifie sur les 2 barres `aria-valuemin="0"`, `aria-valuemax="100"`, puis `aria-valuenow="0"` pour la 1ʳᵉ et `aria-valuenow="100"` pour la 2ᵉ ;
    et le `play` de `Colors` vérifie que les 7 barres ont le rôle `progressbar` (`getAllByRole`, 7 résultats), le nom « Chargement », `aria-valuemin="0"`, `aria-valuemax="100"` et `aria-valuenow="60"` (la couleur n'est **pas** vérifiée par le `play` : c'est le critère 9) ;
    et chaque `play` vérifie aussi que la barre n'est pas dans l'ordre de tabulation (`tabindex="-1"`).
    Contre-épreuve du test d'acceptation, hors `play` : en remplaçant dans une copie du fichier l'attendu `"40"` du `play` de `Modes` par un autre texte, puis, dans une autre copie, l'attendu `"100"` du `play` de `Limits` par un autre texte, l'événement `playFunctionThrewException` est émis à chaque fois (preuve que ces `play` s'exécutent et vérifient).

12. **Accessibilité : axe sans violation, Design system clair et sombre**
    Étant donné le Storybook construit,
    Quand on ouvre chacune des 4 stories avec `globals=theme:app;scheme:light` puis `globals=theme:app;scheme:dark`, qu'on attend la fin de la story (y compris `play`), puis qu'on lance axe-core (version de `devDependencies`, toutes règles par défaut) sur `#storybook-root`,
    Alors les 8 analyses renvoient **0 violation** (mesuré : 0 violation et 0 `incomplete` sur 24 barres nommées, 7 couleurs et 4 modes, dans les deux thèmes), et `document.documentElement` porte `theme-app` et `scheme-light`, respectivement `scheme-dark`, pendant l'analyse. Le même contrôle, sur le Playground réglé successivement sur chacun des 4 `mode` et chacune des 7 `color` (11 configurations, les autres args à leur défaut) puis sur `ariaLabel: ''` (repli « Chargement »), donne **0 violation** dans les deux thèmes (non mesuré sur le Playground lui-même, mais sur les mêmes éléments `mat-progress-bar` du prototype). Le test consigne le nombre de résultats `incomplete` sans le compter comme échec. Le critère **ne couvre pas** le contraste non textuel indicateur / piste (voir Risques) : axe ne le contrôle pas.

13. **Inventaire : carte « Barre de progression » passée en « Stories »**
    Étant donné `.storybook/inventaire.ts`,
    Quand on lit `INVENTAIRE`,
    Alors l'entrée « Barre de progression » de la famille sans libellé de « Boutons et indicateurs » vaut exactement `{ label: 'Barre de progression', icon: 'linear_scale', api: 'mat-progress-bar', story: 'boutons-et-indicateurs-barre-de-progression--playground' }`, cet id existe dans `storybook-static/index.json`, l'inventaire compte toujours 37 cartes, dont **7** avec `story` (30 « À venir ») ; `git diff --numstat origin/main...HEAD -- .storybook/inventaire.ts` donne une ligne ajoutée et une ligne retirée.
    Et quand on ouvre `iframe.html?id=introduction--docs&viewMode=docs`, la carte « Barre de progression » est un lien dont le `href` se termine par `?path=/docs/boutons-et-indicateurs-barre-de-progression--docs`, avec le badge « Stories » (plus « À venir »), et l'en-tête de « Boutons et indicateurs » affiche « 5 / 9 avec stories » (celui de « Formulaires » reste « 2 / 10 »).

14. **Feuille de styles : forme (source et CSS compilé)**
    Étant donné `src/styles/material-angular/progress-bar.scss` et `src/styles.scss`,
    Quand on lit le **source** de ces deux fichiers, puis qu'on **compile** `src/styles.scss` en CSS (`npx sass --no-source-map --load-path=node_modules src/styles.scss`, ou `sass.compile('src/styles.scss', { loadPaths: ['node_modules'] })` depuis un test ; mesuré sur `main` et avec le prototype : code de sortie 0, aucun message),
    Alors, **dans le source** : `progress-bar.scss` expose un `@mixin theme()` ; `styles.scss` fait `@use './styles/material-angular/progress-bar' as material-progress-bar;` (après `material-badge`) et inclut `material-progress-bar.theme()` **dans le bloc** `:is(#{$selecteurs-themes-app}) { … }` qui inclut déjà `material-button.theme()` et les cinq autres mixins de feuilles (`fab`, `icon-button`, `checkbox`, `slide-toggle`, `badge` : six `@include` avant celui de la barre ; pas dans un thème Material prédéfini) ;
    et **dans le source** de `progress-bar.scss`, aucune de ces chaînes (vérifiée par expression régulière sur le fichier) : `.mat-`, `.mdc-`, `.cdk-`, `::ng-deep`, `[class*`, `!important`, ni couleur en dur (`#` suivi de 3 à 8 chiffres hexadécimaux, `rgb(`, `rgba(`, `hsl(`, `oklch(`) ; le fichier **réutilise** le mixin `roles.progress-bar()` de `src/styles/_roles.scss` (laissé inchangé) : son source contient `@use` de `_roles` (`'../roles'`) et au moins un appel `roles.progress-bar(`, **sans** redéfinir de mixin `progress-bar` (aucune occurrence de `@mixin progress-bar`) ;
    et **dans le CSS compilé**, les règles dont le **sélecteur** contient `mat-progress-bar` sont toutes :
    - dans `@layer material-angular` (aucune hors couche) ;
    - de sélecteur `<préfixe> mat-progress-bar.<classe>` où `<préfixe>` est **le même** `:is(html.theme-importe, html.theme-app, …)` que celui de la règle `[matButton].secondary` du même CSS compilé, et `<classe>` l'une des 6 : jamais une classe nue, jamais `.primary`, jamais un autre élément ;
    - présentes pour chacune des 6 classes ;
    - et l'**ensemble** des déclarations de ses règles pour une classe de variables `fg` et `container` est exactement, aux espaces près : `--mat-progress-bar-active-indicator-color: var(<fg>)` et `--mat-progress-bar-track-color: var(<container>)` ; avec `secondary` → `--mat-sys-secondary` / `--mat-sys-secondary-container`, `tertiary` et `error` de même, `success` → `--app-color-success` / `--app-color-success-container`, `info` et `warning` de même. **Aucun autre jeton** : ni hauteur, ni forme.
    Et le CSS compilé ne contient aucune autre propriété `--mat-progress-bar-` que ces 12 déclarations (6 classes × 2 jetons ; 0 sur `main`).

15. **Périmètre des fichiers**
    Étant donné la branche d'implémentation,
    Quand on lance `git diff --name-status origin/main...HEAD` (base commune avec `main`), hors `specs/` et `src/tests/`,
    Alors on obtient `A src/styles/material-angular/progress-bar.scss`, `M src/styles.scss`, `A .storybook/stories/barre-progression.stories.ts`, `M .storybook/inventaire.ts`, et **rien d'autre**, à l'exception facultative de fichiers de `docs/` et de `CLAUDE.md` (mise à jour de passages devenus inexacts, voir Risques) ;
    et `git diff origin/main...HEAD -- src/styles.scss` ajoute exactement 2 lignes (1 `@use`, 1 `@include`) et n'en retire aucune ;
    et `git diff --quiet origin/main...HEAD` sort avec le code 0 pour `src/styles/material-angular/button.scss`, `fab.scss`, `icon-button.scss`, `checkbox.scss`, `slide-toggle.scss`, `badge.scss`, `src/styles/_roles.scss`, `src/styles/themes-app/`, `tokens/`, `TOKENS-*.md`, `.storybook/preview.ts`, `.storybook/preview-head.html`, `.storybook/main.ts`, `.storybook/stories/introduction.mdx`, les autres fichiers de `.storybook/stories/`, `src/app/` (dont `barre-progression.page.ts` et `carte.page.ts`), `projects/`, `package.json`, `package-lock.json` et `angular.json`.

16. **Page du catalogue et autres composants inchangés**
    Étant donné la branche d'implémentation,
    Quand on cherche les barres du code existant,
    Alors la regex `/<mat-progress-bar\b[^>]*\bclass="[^"]*\b(?:primary|secondary|tertiary|error|success|info|warning)\b/` n'a aucune occurrence dans les fichiers versionnés de `src/app` et de `projects` (aucune barre existante ne reçoit une nouvelle règle ; 0 occurrence mesurée sur `main`) ;
    et, pour `/composants/barre-progression` et `/composants/carte` (les deux seules pages qui ont une barre), pour les thèmes `app` et `azur`, en clair et en sombre, l'instantané suivant est **identique** à celui d'une copie jetable de `origin/main` (`git worktree add` dans un dossier temporaire, `npm ci`, `ng serve --port 4301`, atteinte par `BASE_URL=http://localhost:4301`) : pour chaque élément de `main` et chaque descendant de `mat-progress-bar`, les propriétés calculées `color`, `background-color`, `border-top-color`, `border-top-width`, `border-radius`, `height`, `width`, `display`, `opacity` et les jetons `--mat-progress-bar-*` de l'hôte (les propriétés animées des modes `indeterminate`, `query` et `buffer` — `transform`, `left`, `right` — sont **exclues**) ;
    et `npm run captures -- --routes=carte --themes=app,azur --schemes=light,dark --out=<dossier>` (options vérifiées dans `scripts/captures.mjs` ; `CHROME_PATH` si Chrome n'est pas au chemin habituel ; **toujours passer les thèmes explicitement** : `--themes=tous` donne une liste vide) produit 4 PNG identiques octet par octet à ceux de la copie de `origin/main` (mesuré : les PNG de `carte` sont stables d'une exécution à l'autre ; ceux de `barre-progression` **ne le sont pas** à cause des animations, ils ne sont donc **pas** comparés octet par octet : l'instantané de styles fait foi pour cette page, et la comparaison visuelle est manuelle, critère 19).

17. **Budget du bundle**
    Étant donné la branche d'implémentation,
    Quand on lance `npm run build`,
    Alors la commande sort avec le code 0, sans avertissement ni erreur de budget, `Initial total` est **≤ 870 kB** (seuil d'avertissement `880kB` moins les 10 kB de la spec #22 ; `main` à `61cd2ac` : 838,40 kB ; prototype : 840,12 kB, soit +1,72 kB, mesurés avec `npm ci` puis `npm run build`, et `ng build --stats-json` donne le même total) et `angular.json` n'est pas modifié.

18. **Contrôles du projet au vert**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run lint` (couvre `.storybook/**/*.ts`), `npm run build`, `npm test -- --watch=false`, `npm run build-storybook` et `npm run a11y -- --console` (erreurs console sur toutes les pages, sans axe : ne pas lancer axe-core sur toutes les pages ni sur plusieurs thèmes),
    Alors les cinq commandes sortent avec le code 0 ; et `npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/46-progress-bar-stories` passe, ainsi que les dossiers `28-storybook-storysort`, `30-interrupteur-stories`, `34-case-a-cocher-stories`, `38-stories-couleur-interrupteur-case` et `40-badge-stories` (et, **si #43 est fusionnée avant #46**, `43-banniere-non-compare-figma`) **après leur mise à jour par le bot tests**, hors les tests déjà en échec sur `main` (voir Risques). La suite d'acceptation entière n'est pas exigée : des tests échouent déjà sur `main`.

19. **Vérifications manuelles (non automatisables)**
    Étant donné `npm run storybook` lancé, Design system clair puis sombre,
    Quand on ouvre `http://localhost:6006/?path=/docs/boutons-et-indicateurs-barre-de-progression--docs`,
    Alors : « Show code » de chaque story affiche le HTML lisible des critères 5 et 8 ; le tableau de contrôles n'a que les 5 contrôles ; le panneau « Interactions » de `Modes`, `Limits` et `Colors` montre des étapes toutes passées ; le panneau « Accessibility » ne signale aucune violation sur les 4 stories ; dans le Manifest Debugger (`/manifests/components.html`), seul le Playground peut apparaître « incomplete » (limite connue, règle `storybook-code-integration.md`) ; la carte « Barre de progression » de l'Introduction ouvre cette page Docs ; l'aspect (épaisseur de 4 px, indicateur et piste, 4 modes, 7 couleurs) correspond à la page `/composants/barre-progression` du catalogue, y compris pour `secondary`, `tertiary` et `error`, qui reprennent les rôles de la section « Rôles de couleur » ; avec `npm run captures -- --routes=barre-progression --themes=app --schemes=light,dark`, la page du catalogue est inchangée à l'œil. **La bannière « Non comparé à Figma » ne s'affichera qu'une fois #43 livrée** : son absence n'est pas un défaut de cette issue.

## Hors périmètre

- Familles `--app-color-*` détectées automatiquement (`perso`), `ColorFamilyScope`, sections « Personnalisation (jetons) » (dont « Épaisse et arrondie » : `active-indicator-height`, `track-height`, `track-shape`) et « Couleurs personnalisées » de la page, classes locales `.secondaire`, `.tertiaire`, `.erreur`, `.perso`, `.epaisse` (en français, locales, inchangées).
- Toute surcharge de taille, de forme ou d'épaisseur (aucun écart mesuré : 4 px, forme carrée par défaut de Material) ; couleur d'une barre sous une palette Material (`azur`…), comme `button.scss`.
- Modifier la page du catalogue pour qu'elle utilise les classes globales.
- `color` de `MatProgressBar` (sans effet en M3), `animationEnd`, intégration à un formulaire (Signal Forms), barres dans une carte ou une liste.
- Afficher la bannière « Non comparé à Figma » (#43) : seul le tag est posé.
- Toute modification de `tokens/`, `TOKENS-*.md`, `src/styles/themes-*/`, `_roles.scss`, `button.scss`, `fab.scss`, `icon-button.scss`, `checkbox.scss`, `slide-toggle.scss`, `badge.scss`, `storySorts`, `.claude/rules/`, `package.json`.
- Brancher `/test-stories` (`@storybook/addon-vitest`) : nouvelle dépendance, à traiter à part si on la veut.
- Stories pour la densité ou les autres thèmes (la barre d'outils les couvre).
- Toute comparaison dans Figma (aucun MCP) ; la comparaison est celle de la page du catalogue.

## Impact technique

**Fichiers livrés par le dev** (aucun protégé) :

| Fichier | Changement |
|---|---|
| `src/styles/material-angular/progress-bar.scss` (nouveau) | Mixin `theme()` : pour les 6 classes, `mat-progress-bar.<classe>` dans `@layer material-angular`, avec les 2 jetons de couleur (`active-indicator-color`, `track-color`) via **`roles.progress-bar($indicateur, $piste)`** de `src/styles/_roles.scss` (inchangé ; `@use '../roles';`, pas de redéfinition). `secondary`, `tertiary`, `error` lisent `--mat-sys-*` et `--mat-sys-*-container`, `success`, `info`, `warning` lisent `--app-color-*` et `--app-color-*-container` (même répartition que `slide-toggle.scss`). Faisable et mesuré : `roles.progress-bar` n'émet que 2 déclarations de jetons dans le sélecteur courant, et `_roles.scss` n'a aucune règle de premier niveau. Le CSS compilé doit être celui du critère 14. En-tête : source de vérité (page `/composants/barre-progression`, section « Rôles de couleur »), portée (thèmes du design system), `primary` = défaut sans classe, le sélecteur est l'élément `mat-progress-bar` (marche aussi avec `[mode]` et `[value]` liés). |
| `src/styles.scss` | 1 `@use` (alias `material-progress-bar`) et 1 `@include material-progress-bar.theme();` dans le bloc `:is(#{$selecteurs-themes-app})`, après `material-badge`. |
| `.storybook/stories/barre-progression.stories.ts` (nouveau) | Méta (critère 1, tag `non-compare-figma` compris) ; `Playground` (5 contrôles du critère 4, une fonction pure partagée par `render` et `docs.source.transform`, liste blanche pour `color` et `mode`, bornes 0–100, repli du nom, échappement `&`, `"`, `<`, `>` et neutralisation de `{{` pour `ariaLabel`) ; `Modes`, `Limits`, `Colors` avec `docs.source.code` littéral ; 3 `play` (`Modes`, `Limits`, `Colors`) écrits avec `expect` et `canvas` de `storybook/test`. Import Material : `MatProgressBar`. Textes en français ; chaque barre dans une boîte de 320 px (mise en page seule), libellés visibles. JSDoc du Playground : thèmes du design system uniquement pour les classes de couleur ; `value` sans effet visible en `indeterminate` et `query`, `bufferValue` seulement en `buffer`. |
| `.storybook/inventaire.ts` | `story: 'boutons-et-indicateurs-barre-de-progression--playground'` sur la carte « Barre de progression ». |

**Tests d'acceptation** (bot tests, `src/tests/acceptance/46-progress-bar-stories/`, lancés par `npx vitest run --config src/tests/vitest.acceptance.config.mts`, environnement Node) :

- critères 1, 4 (déclaration), 5 (même fonction, tableau du `transform` appelé sur le source), 11 (texte), 13 (données), 15 : lecture de fichiers et `git diff origin/main...HEAD` (base commune avec `main`, jamais la pointe de `main`) ;
- critère 14 : lecture du source et **compilation de `src/styles.scss`** par l'API JS de `sass` ; le CSS obtenu est analysé par un petit découpage de texte (règles, sélecteur, couche, déclarations) sans ajouter de dépendance ;
- critères 2, 3 : `storybook-static/index.json` ou `buildIndex` ;
- critères 4 à 13 (rendu), 16 (instantané) : `puppeteer-core` sur `storybook-static` servi en local ; les outils de `src/tests/acceptance/30-interrupteur-stories/outils.mts`, `34-case-a-cocher-stories/outils.mts`, `38-stories-couleur-interrupteur-case/outils.mts` et `40-badge-stories/outils.mts` (serveur, canal, `changerArgs`, `bilanFin`, analyse du CSS compilé, sondes de couleur, axe-core injecté dans l'iframe) conviennent ;
- critère 8 : page Docs et `npx storybook tools docs show-story` ; critère 16 (captures) : `scripts/captures.mjs` et un script d'instantané ; critères 17 et 18 : `npm run build` (voir `budget-initial.acceptance.test.mts`) et scripts de `package.json` ; critère 19 : manuel.

**Données stockées** : aucune (pas de `localStorage`, aucun format modifié). **Dépendances** : aucune ajoutée (`puppeteer-core`, `axe-core`, `sass`, `vitest`, `storybook` 11.0.3 déjà en `devDependencies`) ; pas de dépendance runtime.

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) :
  - `open-questions` : non déclenchée, section vide ; le seul point laissé par l'issue (rang de `Colors`) est **tranché** (écart 2) ;
  - `user-data` : non déclenchée, aucune donnée stockée ;
  - `new-dependency` : non déclenchée, aucune dépendance (on renonce à `@storybook/addon-vitest`) ;
  - `security` : **à apprécier par le gatekeeper**. Le contrôle texte `ariaLabel` est réécrit dans un gabarit Angular (attribut `aria-label`) : l'échappement de `&`, `"`, `<`, `>` et la neutralisation de `{{` sont exigés et testés (critères 5 et 6), la liste blanche de `color` et de `mode` aussi (jamais écrits hors de leurs valeurs connues) ; Storybook limite déjà les args texte passés par l'URL à `/^[a-zA-Z0-9 _-]*$/` (vérifié dans `storybook/dist` par #30). Ni authentification, ni lien externe, ni secret ; `tokens/` et `src/styles/themes-*/` ne sont pas touchés.
- **Tests d'acceptation existants que cette issue fait échouer par construction** (lus **et exécutés** sur `main` à `61cd2ac` le 17/12/2026 : ils passent aujourd'hui) : leur mise à jour revient au **bot tests** (le rôle tests est limité à `src/tests/` : factory-guard) ; si une correction d'un `*.spec.ts` hors de `src/tests/` s'avérait nécessaire, elle revient au dev, qui ne doit pas modifier `src/tests/` : le signaler plutôt que le modifier.

  | Test | Attendu aujourd'hui | À attendre |
  |---|---|---|
  | `28-storybook-storysort/storysort.acceptance.test.mts`, AC6 (`buildIndex` : ordre effectif) | 10 titres | les 11 titres du critère 3 |
  | `30-interrupteur-stories/fichiers.acceptance.test.mts`, AC3 (titres distincts) | 10 titres | les 11 titres du critère 3 |
  | `30-interrupteur-stories/fichiers.acceptance.test.mts`, AC16 (données) | 37 cartes, 6 avec `story`, 31 sans | 7 et 30 |
  | `34-case-a-cocher-stories/fichiers.acceptance.test.mts`, AC3 | 10 titres | les 11 titres du critère 3 |
  | `34-case-a-cocher-stories/fichiers.acceptance.test.mts`, AC15 (données) | 6 avec `story`, 31 sans | 7 et 30 |
  | `38-stories-couleur-interrupteur-case/fichiers.acceptance.test.mts`, AC12 (« les 10 titres distincts … sont inchangés ») | 10 titres | les 11 titres du critère 3 |
  | `38-stories-couleur-interrupteur-case/fichiers.acceptance.test.mts`, AC1 (`toEqual` sur la liste des `@include` du bloc `:is(#{$selecteurs-themes-app})`) | `material-button`, `material-fab`, `material-icon-button`, `material-checkbox`, `material-slide-toggle`, `material-badge` | les mêmes, puis `material-progress-bar` en dernier |
  | `40-badge-stories/fichiers.acceptance.test.mts`, AC3 (deux tests : `buildIndex` et `index.json`, « les 10 titres distincts ») | 10 titres | les 11 titres du critère 3 |
  | `40-badge-stories/fichiers.acceptance.test.mts`, AC15 (données : 37 cartes, 6 avec `story`) | 6 et 31 | 7 et 30 |
  | `40-badge-stories/fichiers.acceptance.test.mts`, AC16 (`toEqual` sur la liste des `@include`) | …, `material-slide-toggle`, `material-badge` | les mêmes, puis `material-progress-bar` en dernier |
  | `40-badge-stories/stories.acceptance.test.mts`, AC15 (rendu de l'Introduction : en-tête de « Boutons et indicateurs ») | `4 / 9 avec stories` | `5 / 9 avec stories` |

  **Si #43 est fusionnée avant #46** (cas attendu), ses tests d'acceptation (`src/tests/acceptance/43-banniere-non-compare-figma/`, spec de la PR #75) cassent aussi par construction ; leur mise à jour revient également au **bot tests**, pas au dev (jamais « sans test ajouté ») :

  | Test | Attendu aujourd'hui | À attendre |
  |---|---|---|
  | `43-banniere-non-compare-figma`, AC4 (suite des `title` distincts, variable `STORIES_DEMO` absente, à `0` ou vide) | exactement les 10 titres de l'index d'aujourd'hui (et, avec `STORIES_DEMO=1`, ces 10 puis les 4 `Fixtures/…`, 14 au total) | les 11 titres du critère 3 (et 15 avec `STORIES_DEMO=1`) |
  | `43-banniere-non-compare-figma`, AC8 (pages Docs existantes inchangées : 0 `[role="note"]`, aucune entrée taguée, 7 entrées `type: 'docs'` de l'`index.json`) | 7 entrées Docs, aucune taguée, 0 bannière | **8** entrées `type: 'docs'` : la page Docs de la barre de progression (`boutons-et-indicateurs-barre-de-progression--docs`) porte le tag `non-compare-figma`, donc elle contient **1** `[role="note"]` (la bannière), les 7 autres 0 ; le test ne doit plus exiger « aucune entrée taguée » ni « 0 bannière » pour cette page |

  Si #46 est fusionnée avant #43, ces deux lignes ne s'appliquent pas à #46 : #43 les intègre à ses propres attendus (voir Contexte).

  Les en-têtes « Formulaires : 2 / 10 avec stories » (#30 AC16 et #34 AC15, rendu) ne changent pas. Ces lignes sont **celles repérées par lecture et exécution** ; le bot tests lance les dossiers entiers et corrige tout autre échec causé par cette issue. Le test de budget (`budget-initial.acceptance.test.mts`, `≤ 870 kB`) reste vert avec les 840,12 kB mesurés.
- **Tests déjà en échec sur `main`**, sans lien avec cette issue (**mesurés le 17/12/2026** sur `main` à `61cd2ac`, `storybook-static/` reconstruit) : #28 AC11, #30 AC16 (diff de l'inventaire) et AC17, #31 AC16, #34 AC15 (`--numstat` de l'inventaire) et AC16, #38 AC2 (les deux tests `git diff origin/main...HEAD`), #40 AC15 (`--numstat`) et AC17 (les deux tests `git diff`). Ils comparent le diff de leur propre branche, vide depuis la fusion, et verraient les fichiers de #46 sur sa branche. Le critère 18 exige donc les dossiers 28, 30, 34, 38 et 40 « après mise à jour », **hors ces tests-là**, pas la suite entière.
- **Contraste non textuel entre l'indicateur et la piste** (WCAG 1.4.11, 3:1 attendu entre l'indicateur et ce qui l'entoure) : **axe ne le contrôle pas**. Rapports mesurés entre l'indicateur et la piste (tableau du Contexte) : en clair, `tertiary` **1,15:1** (indicateur `#3cf19a` sur piste `#aff2c4`, presque indiscernables) et `primary` 2,31:1 (défaut de Material, piste `surface-variant`) sont sous 3:1 ; `success` 4,36, `info` 3,92 et `warning` 3,91 sont au-dessus ; en sombre, les 7 sont à 4,50:1 ou plus. Ces couleurs viennent des familles du design system (`--mat-sys-tertiary` et `-container`, générées par `npm run themes`, hors périmètre) et la page du catalogue (`.tertiaire`) a **déjà** ce défaut. Corriger les jetons relève d'une autre issue ; le critère 19 garde un contrôle à l'œil, que la story `Colors` rend visible.
- **Largeur du conteneur** : sans boîte de largeur fixe, une barre `display: block` d'une story `layout: 'centered'` s'effondre (la page, elle, impose `min-width: 160px`). La boîte de 320 px est donc obligatoire (critères 6 et 7 mesurent 320 × 4).
- **Animations et captures** : les modes `indeterminate`, `query` et `buffer` sont animés en continu ; les PNG de `barre-progression` ne sont pas déterministes (mesuré, critère 16). Le critère 16 compare des propriétés calculées non animées, dont la liste est à valider par le bot tests (non mesurée comme instantané : seule l'instabilité des PNG l'est) ; si une propriété de la liste variait d'une exécution à l'autre sur `origin/main` seul, la retirer plutôt que de comparer des PNG.
- **Structure interne lue par les tests** : les critères 6, 7 et 9 lisent la barre active, la barre de piste et les points par leur **position** (`:scope > div:nth-of-type(n)`) et non par un nom de classe, ce qui évite les sélecteurs internes dans le code livré mais lie les tests à la structure de `progress-bar.mjs` de Material 22.3.0. Une montée de version qui changerait ce gabarit fera échouer ces mesures avant tout autre signe : à corriger dans les tests, pas dans les stories.
- **Dépendance à #43** : sans #43, le tag `non-compare-figma` n'affiche rien (critère 2 ne teste que sa présence dans l'index). À sa livraison, aucune modification de cette issue n'est attendue ; le jour où le composant est comparé à Figma, on retire le tag.
- **Classe de couleur sur d'autres éléments** : les classes `secondary`, `tertiary`, `error`, `success`, `info`, `warning` ne sont **que** sur `mat-progress-bar` (sélecteur à l'élément, critère 14) ; elles ne touchent ni `button.scss` (`[matButton].<classe>`), ni `badge.scss` (`[matBadge].<classe>`), ni les cases et interrupteurs (`mat-checkbox.<classe>`, `mat-slide-toggle.<classe>`). Une classe de page de même nom (`.secondaire`… en français) n'entre pas en collision : la page n'emploie aucun nom anglais (0 occurrence), et ses règles locales, hors couche, l'emporteraient de toute façon sur la couche `material-angular`.
- **Documentation devenue inexacte** (non testée, hors liste du critère 15 sauf mise à jour facultative) : `docs/ajouter-un-composant.md` (§5, « pas de classe globale, elles toucheraient tous les composants »), `docs/themes-et-styles.md` (liste des feuilles de `material-angular/`), `docs/fonctionnel.md` (ligne Barre de progression), `CLAUDE.md` (« bundle initial ≈ 825,28 kB, marge 54,72 kB » : `main` pèse déjà 838,40 kB, soit une marge de 41,60 kB avant l'avertissement à 880 kB, et 840,12 kB avec la barre, soit 39,88 kB). À mettre à jour dans la même PR si le dev le juge utile.
- **Tests de rendu dépendants de Chrome** : sans Chrome, ils sont « skipped » ; le critère 19 est le repli manuel.
- **Montée de version de Material ou de Storybook** : rendu, jetons et comportements mesurés avec Material 22.3.0, Storybook 11.0.3 et axe-core 4.14.1 ; les critères 6 à 9 détecteraient un changement (notamment un `aria-valuenow` posé en `indeterminate`, un autre arrondi de `value`, ou une piste de `primary` qui deviendrait un `container`).

## Questions ouvertes

_(aucune)_
