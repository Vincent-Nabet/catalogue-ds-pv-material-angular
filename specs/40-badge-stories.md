# Spec #40 : stories du badge (Boutons et indicateurs/Badge)

## Contexte

Issue : [#40 « Ajouter les stories du badge (Boutons et indicateurs/Badge) »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/40).

**Décision humaine** (relayée sur l'issue) : **Go**, taille M. Périmètre du brief du PO : une feuille de styles globale `src/styles/material-angular/badge.scss` (jetons uniquement, `@layer material-angular`) qui donne au badge les classes de couleur `primary`, `secondary`, `tertiary`, `success`, `info`, `warning` (`error` reste le défaut, sans classe), un fichier de stories (Playground, `Sizes`, `Positions`, `Colors`, `States`, `Content`, tests `play`) et le champ `story` de l'inventaire. Hors périmètre du brief : familles `--app-color-*` automatiques (`perso`), les deux démos de personnalisation de la page (forme, grande taille), refonte de la page du catalogue, `tokens/`, thèmes générés, Figma. Un seul point était laissé à la spec : la couleur des jetons `disabled-state-*` (tranché plus bas).

Les comportements « mesurés » ci-dessous l'ont été dans Chrome (`chrome-159`), avec axe-core 4.14.1, sur un Storybook construit avec un prototype jetable (non livré, retiré du dépôt) : la feuille de styles, un fichier de stories et les deux lignes de `styles.scss`.

### Constat (`main` à `9a916f6`, le 16/12/2026, #38 fusionnée)

- Storybook a 9 titres : `Introduction`, 3 `Fondations/*`, 3 `Boutons et indicateurs/Boutons/*`, `Formulaires/Case à cocher`, `Formulaires/Interrupteur`. Aucun fichier `.storybook/stories/badge.stories.ts`.
- `.storybook/inventaire.ts` : 37 cartes, dont 5 avec `story`, donc 32 « À venir ». La carte `{ label: 'Badge', icon: 'notification_important', api: 'matBadge' }` (ligne 49) n'a pas de `story` ; « Boutons et indicateurs » affiche « 3 / 9 avec stories ». L'Introduction (`introduction.mdx`) se construit depuis l'inventaire : « Badge n'est plus À venir » ne demande que ce champ.
- `.storybook/main.ts` (`storySorts`) cite déjà `'Badge'` dans « Boutons et indicateurs », après `'Bouton bascule'` : aucun changement de tri. Index mesuré avec le prototype : `Boutons et indicateurs/Badge` arrive **après** `…/Boutons/FAB` et **avant** `Formulaires/Case à cocher` (10 titres).
- `src/styles/material-angular/` contient `button.scss`, `fab.scss`, `icon-button.scss`, `checkbox.scss` et `slide-toggle.scss` (ces deux derniers viennent de #38), pas de `badge.scss`. `src/styles.scss` les `@use` (lignes 8 à 12 : `button`, `fab`, `icon-button`, `checkbox`, `slide-toggle`) et inclut leurs 5 mixins `theme()` dans le bloc `:is(#{$selecteurs-themes-app}) { … }` (lignes 85 à 89) : les classes ne s'appliquent donc **qu'aux thèmes du design system** (`html.theme-app*`, `html.theme-importe`).
- `src/styles/_roles.scss` a déjà `@mixin badge($fond, $texte)` (jetons `background-color` et `text-color` seulement, à valeurs passées en paramètres) ; la page `badge.page.ts` l'inclut sur des classes **locales** en français (`.primaire`, `.secondaire`, `.tertiaire`, `.perso`). `matBadge` n'est utilisé nulle part ailleurs dans le code (`badge.page.ts` seulement) et aucun hôte de badge ne porte une classe anglaise de couleur (vérifié par regex sur `src/app` et `projects` : 0 occurrence).
- Page du catalogue : `src/app/pages/composants/badge/badge.page.ts`.

| Section du catalogue | Spécimens (hôte, API) |
|---|---|
| Tailles et formes | Tailles : 3 `mat-icon` `mail`, `matBadge="4"`, `matBadgeSize` `small` / `medium` / `large` ; Pastille sans contenu : `<mat-icon matBadge matBadgeSize="small">` (icône `notifications`) |
| Placement | Positions : 4 `mat-icon` `matBadge="1"`, `matBadgePosition` `above after`, `above before`, `below after`, `below before` ; Sur un bouton : `<button matButton="tonal" matBadge="8" matBadgeOverlap="false">Messages</button>` |
| États | Masqué (`matBadgeHidden="true"`) ; Désactivé (`matBadgeDisabled`), `matBadge="3"` |
| Contenu et accessibilité | Description accessible (`matBadgeDescription="3 messages non lus"` sur un `mat-icon`) ; Texte long : `matBadge="99+"` en `large` |
| Personnalisation (jetons), Couleurs personnalisées | hors périmètre |

### `matBadge` installé (vérifié dans `node_modules`)

`@angular/material` **22.3.0** (`package-lock.json` ; `CLAUDE.md` indique encore 22.2.5), `badge/_m3-badge.scss` et `fesm2022/badge.mjs` :

- **Entrées** : `matBadge` (contenu), `matBadgeSize` (`small | medium | large`, défaut `medium`), `matBadgePosition` (défaut `above after`), `matBadgeOverlap` (défaut `true`), `matBadgeHidden`, `matBadgeDisabled`, `matBadgeDescription`, `matBadgeColor` (sans effet en M3 : ses classes `mat-badge-accent` et `mat-badge-warn` ne sont émises que dans la branche M2 de `_badge-theme.scss` ; ne pas l'utiliser).
- **28 jetons** `--mat-badge-*` : 16 de base (décalage, remplissage, forme `container-shape`, taille `container-size` et les variantes `small-size-` / `large-size-` / `legacy-`), 4 de **couleur** (`background-color`, `text-color`, `disabled-state-background-color`, `disabled-state-text-color`) et 8 de typographie. **`mat.theme()` n'en émet aucun** (le CSS compilé de `styles.scss` ne contient aucun `--mat-badge-` sur `main`) : le rendu repose sur les valeurs de repli du CSS de Material, `var(--mat-badge-background-color, var(--mat-sys-error))`. C'est pourquoi `error` est le défaut et n'a pas de classe.
- **Rendu** : `matBadge` ajoute à l'hôte la classe `mat-badge` et un enfant `<span class="mat-badge-content" aria-hidden="true">` ; les jetons posés sur l'hôte sont hérités par ce `span`. Un badge **sans contenu** (`matBadge` sans valeur, ou `matBadge=" "`) ne crée **aucun** `span` et l'hôte reçoit la classe de masquage : **rien ne s'affiche**. La « Pastille sans contenu » de la page du catalogue ne montre donc rien (mesuré sur le même directive, dans Storybook).
- **Tailles** (hôte `mat-icon` de 24 × 24 px) : `small` 6 × 6 px (`font-size: 0` : le texte est invisible, toute valeur non vide donne la pastille), `medium` et `large` **identiques par défaut** : 16 × 16 px minimum, `padding: 0 4px`, `font-size` 11 px, `line-height` 16 px. Le contenu élargit le badge (`99+` : 29,8 px de large dans Chrome headless, hauteur inchangée). Les valeurs `small 6 px` et `large 16 px` de l'issue sont donc celles de Material : **aucune surcharge de taille** à créer.
- **Positions** (badge de 16 px, hôte `H` de 24 × 24 px) : avec `matBadgeOverlap` (défaut) le bord gauche d'un badge `after` est à `H.right − 12`, le bord droit d'un badge `before` à `H.left + 12` ; sans recouvrement, `after` : bord gauche à `H.right`, `before` : bord droit à `H.left`. Verticalement, que le badge recouvre ou non : `above` : bord bas à `H.top + 12` (donc haut à `H.top − 4`), `below` : bord haut à `H.bottom − 12`. Pour `small` : `after` à `H.right − 6`, `above` : bord bas à `H.top + 6`.
- **Hôte `button`** (`matButton="tonal"`) : le bouton de Material est `position: relative` et `overflow: visible` (`fesm2022/button.mjs`), et le badge pose lui-même `overflow: visible` sur son hôte et se place par `bottom`/`top`/`left`/`right: 100%` **relativement à la boîte de l'hôte** avec les mêmes décalages (`-12px 0`, `-12px` au recouvrement) : le badge n'est donc pas rogné et les bords sont ceux du paragraphe « Positions », `H` étant le rectangle du bouton. Mesuré sur le prototype pour `above after` sans recouvrement (bord gauche à `H.right`, bord bas à `H.top + 12`) ; les sept autres combinaisons de position se déduisent des mêmes règles CSS (lues, **non mesurées**) : le critère 9 les mesure.
- **Masqué** : `matBadgeHidden="true"` met `display: none` sur le `span` (il existe encore, rectangle 0 × 0).
- **Désactivé** : `.mat-badge-disabled .mat-badge-content` lit `--mat-badge-disabled-state-background-color` (repli : l'erreur à 38 % d'opacité, `color-mix(in srgb, var(--mat-sys-error) 38%, transparent)`) et `--mat-badge-disabled-state-text-color` (repli : `on-error`). Une classe de couleur qui ne pose que `background-color` et `text-color` laisse donc **tout badge désactivé rouge à 38 %**, quelle que soit sa couleur (déduit du CSS de Material ; mesuré sans classe : `color(srgb 0.70 0.15 0.12 / 0.38)`, soit `rgb(179 38 30 / 0.38)`).
- **Description** : `matBadgeDescription` n'est exposée que sur un hôte **focalisable** (bouton, ou élément avec `tabindex`) : Material pose alors `aria-describedby` vers un message caché, et l'arbre d'accessibilité donne bien `description="…"`. Sur un `mat-icon` non focalisable (cas de la page du catalogue), la description est **perdue** (mesuré : aucun nœud de description, ni `aria-describedby`) : `badge.mjs` (`_updateDescription`, `_isHostInteractive` = `isFocusable` de CDK) ajoute alors un `span` `cdk-visually-hidden` **dans le badge**, lui-même `aria-hidden` (lu dans le code, non mesuré : le `textContent` du badge contient alors aussi la description). Le `span` du badge est toujours `aria-hidden` : le contenu du badge n'est jamais lu, d'où l'`aria-label` posé sur l'hôte.
- **Liaison** : `[matBadge]="x"` et `matBadge="{{x}}"` ne rendent **pas** l'attribut `matbadge` sur l'hôte (mesuré : `hasAttribute('matbadge') === false`) ; seul `matBadge="…"` écrit tel quel le rend. Un sélecteur `[matBadge].secondary` ne cible donc que les badges à attribut statique (mesuré : un badge `[matBadge]="'4'"` de classe `secondary` reste rouge). Même limite que `[matButton].secondary` de `button.scss` (règle `material-angular-selecteurs.md`, option 4).

### Décision : couleur de l'état désactivé

**La feuille pose aussi `disabled-state-background-color` et `disabled-state-text-color` pour chaque classe** : fond = la couleur de la classe à 38 % d'opacité (`color-mix(in srgb, <fg> 38%, transparent)`), texte = `on-<fg>` (même texte que l'état actif). C'est la règle de Material appliquée à la couleur de la classe, au lieu de celle de `error`.

Justification : (1) c'est exactement ce que fait Material pour son défaut (`error` à 38 %) : un badge désactivé reste reconnaissable à sa couleur ; (2) l'alternative (ne pas poser ces jetons) rend un badge `success`, `info` ou `secondary` désactivé **rouge**, couleur qui signifie « erreur » : contresens ; (3) un état désactivé neutre (gris) n'existe pas dans les jetons du badge : il faudrait une couleur en dur, interdite ; (4) la contrepartie est mince : la feuille entière (4 jetons × 6 classes) coûte +2,55 kB (mesuré, voir le critère 18). Vérifié par axe (0 violation, voir le critère 14) : WCAG 1.4.3 exempte d'ailleurs les composants inactifs. La décision est réversible en retirant ces 2 jetons ; elle n'a pas été confrontée à Figma (hors périmètre).

### Écarts assumés avec le catalogue et l'issue

1. **« Pastille sans contenu »** : absente. `matBadge` sans valeur ne rend rien (voir plus haut) ; la pastille de 6 px est `small` avec un contenu non vide, déjà montrée par `Sizes` (voir aussi l'écart 10 pour `Colors`). La page n'est pas modifiée (hors périmètre).
2. **« Description accessible »** : la story `Content` la montre sur un **bouton icône** (`<button matIconButton aria-label="3 messages" matBadge="3" matBadgeDescription="Dont 1 non lu">`), seul cas où elle fonctionne (voir plus haut), au lieu du `mat-icon` du catalogue où elle est perdue ; le contrôle `description` du Playground suit la même règle : **sans effet sur l'hôte `icon`** (non focalisable, la description n'est exposée nulle part), effective sur l'hôte `button` (critère 6). Le nom du bouton est « 3 messages » et non « Messages » : le texte visible du badge (« 3 ») doit figurer dans le nom (axe `label-content-name-mismatch`, mesuré).
3. **Noms accessibles distincts** : le catalogue nomme « 4 notifications » les trois tailles ; les stories donnent un nom propre à chaque hôte (critères 7 et 8), pour les retrouver sans ambiguïté. Le code affiché des `mat-icon` porte les attributs `aria-hidden="false"` et `aria-label` (les snippets `positions`, `masque` et `desactive` du catalogue les omettent) ; les boutons à libellé visible (Positions, hôte `button` du Playground) n'ont **pas** d'`aria-label` (écart 7).
4. **`States`** montre un badge actif, un badge masqué et un badge désactivé (le catalogue n'a pas l'actif).
5. **Ordre des couleurs** : `COLORS` = `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`, comme `bouton.stories.ts` ; contrairement au bouton, le défaut du Playground est `error` et c'est `primary` qui porte une classe.
6. **`state` remplace les booléens `hidden` et `disabled`** : l'issue (attendu 3) liste deux contrôles booléens, `hidden` (`matBadgeHidden`) et `disabled` (`matBadgeDisabled`) ; la spec les remplace par **un seul** contrôle `state` (`inline-radio`, `enabled` / `disabled` / `hidden`, défaut `enabled`), la convention de `interrupteur.stories.ts` (`STATES`). Raisons : (1) les deux états sont exclusifs à l'écran (un badge masqué n'affiche pas son état désactivé : deux booléens autorisent une combinaison sans effet visible) ; (2) même contrôle que dans les stories déjà livrées. Conséquence : le code affiché n'écrit jamais qu'un seul des deux attributs (`matBadgeDisabled` ou `matBadgeHidden="true"`), jamais les deux (critère 5). Aucun critère d'acceptation de l'issue ne cite `hidden` ou `disabled` (seuls `color`, `position`, `host`, `overlap` et `size` y sont cités) : rien à corriger de ce côté ; les deux états restent montrés par `States` et par le contrôle `state`.
7. **`Positions`** : le catalogue montre 4 icônes et **un seul** bouton ; la story montre, comme le demande l'issue (attendu 4, « une ligne par support »), les quatre positions autour d'une icône **et** autour d'un bouton (`matButton="tonal"`, `matBadgeOverlap="false"`), soit 8 hôtes ; les 3 boutons en plus ont chacun un nom propre, donné par le **libellé visible** (« Messages, au-dessus, après »…) et **non** par un `aria-label` : axe lit le texte visible d'un bouton badgé comme le libellé suivi du badge (« Messages8 », sans espace), et la règle `label-content-name-mismatch` signale tout `aria-label` qui ne contient pas ce texte (mesuré : « Messages, au-dessus, après » et même « Messages 8, au-dessus, après » échouent ; seul un nom contenant « Messages8 » passe, illisible pour un lecteur d'écran). Sans `aria-label`, la règle ne s'applique pas.
8. **Classe de couleur sur un hôte `button`** : le contrôle `host` du Playground peut poser `class="secondary"` (ou `tertiary`, `success`…) sur un `<button matButton="tonal">` ; `button.scss` colore alors **aussi le bouton** (`[matButton].secondary` : conteneur tonal de la même famille), en plus du badge. C'est la conséquence normale de deux feuilles qui partagent les mêmes noms de classe, pas un défaut de `badge.scss` (voir Risques). `primary` n'a pas d'effet sur le bouton.
9. **`/test-stories`** : le critère de succès du brief est inatteignable. `npx storybook skills test-stories` répond « This project cannot run story tests: its main config does not list `@storybook/addon-vitest` » (`.storybook/main.ts` : `addon-storybook-sync`, `addon-a11y`, `addon-docs` seulement ; `package.json` sans `addon-vitest`). Même décision que #30, #34 : pas de nouvelle dépendance ; `play` et axe sont vérifiés par les tests d'acceptation (`puppeteer-core` et `axe-core`, déjà installés) sur le Storybook construit, et à la main.
10. **`Colors`** : l'issue (attendu 4) demande une ligne par couleur avec un badge **avec contenu** et une pastille `small` sans contenu ; la story montre pour chaque couleur **(actif, désactivé)**, soit 7 × 2 = 14 hôtes, deux badges avec contenu en taille `medium`. Raisons : (1) la pastille sans contenu ne rend rien (écart 1) ; (2) l'état désactivé par couleur est la décision de cette spec (critère 11), il doit donc être visible dans la story. La pastille `small` avec contenu (6 px) n'est montrée que par `Sizes` ; sa couleur se règle dans le Playground (`size` + `color`, critère 6).

### Pièges mesurés

- **Les ids** sont `boutons-et-indicateurs-badge--<story>` (le titre n'a pas de famille) ; ni accent ni caractère spécial.
- **`{{…}}` dans un attribut** : `matBadge="&#123;&#123;1+1&#125;&#125;"` est décodé puis évalué (le badge affiche « 2 » et l'hôte perd l'attribut `matbadge`, donc sa couleur) ; une suite non fermée (`{{ x`) reste littérale. L'échappement `{{ '{{' }}` de #34 ne convient pas en attribut : c'est une interpolation, et l'attribut n'est plus rendu (mesuré pour `matBadge="{{x}}"`). La story neutralise donc `{{` (critères 5 et 6).
- **axe et le texte court** : sur un badge d'**un seul caractère**, axe classe un contraste insuffisant en `incomplete` (« Element content is too short to determine if it is actual text ») et non en violation ; avec 2 caractères ou plus, c'est une **violation** (mesuré : `success` clair avec « 12 » : 3,36:1, `warning` clair avec « 99+ » : 3,56:1, `error` désactivé avec « 99+ » : 2,03:1). Voir les critères 14 et Risques.

## User story

En tant que designer ou intégrateur qui consulte Storybook,
je veux trouver le badge (`matBadge`) sous `Boutons et indicateurs/Badge`, avec un Playground, les exemples de la page du catalogue (tailles, positions, états, contenu), ses sept couleurs et leur code d'intégration copiable,
afin de régler, comparer et intégrer le badge sans quitter Storybook, sans deviner les classes de couleur que la page du catalogue garde locales, et de voir sa carte de l'Introduction passer de « À venir » à « Stories ».

## Critères d'acceptation

Définitions communes :

- **Fichiers** : stories `.storybook/stories/badge.stories.ts` ; styles `src/styles/material-angular/badge.scss`.
- **Storybook construit** : `storybook-static/` produit par `npm run build-storybook`, servi en HTTP local. Une story est ouverte par `iframe.html?id=<id>&viewMode=story&globals=theme:app;scheme:light` (Design system clair) ou `…scheme:dark` (sombre), ou `theme:azur;scheme:light` (palette Material). Sans précision, les critères de rendu valent pour **clair et sombre**.
- **Ids** (préfixe `boutons-et-indicateurs-badge`) : `--playground`, `--sizes`, `--positions`, `--colors`, `--states`, `--content`.
- **Story terminée sans erreur** : le canal de la preview émet `storyFinished` avec `status: 'success'` pour cette story, sans `playFunctionThrewException`, `storyThrewException` ni `storyErrored` ; `<body>` n'a pas la classe `sb-show-errordisplay` (`storyFinished` peut valoir `success` alors qu'un `play` a levé : vérifier les deux).
- **Hôte « X »** : l'élément de rôle `img` (`mat-icon`) ou `button` dont le nom accessible est `X`. **Badge** de l'hôte : son enfant direct `span[aria-hidden="true"]` ; **texte du badge** : son `textContent`. Un test peut lire ce `span` pour mesurer ; son nom de classe interne est interdit dans le CSS livré et dans le fichier de stories (critères 1 et 13).
- **Rectangle** d'un élément : `getBoundingClientRect()`, tolérance de ± 1 px. `H` = rectangle de l'hôte.
- **COLORS** : les 7 valeurs, dans cet ordre : `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`. **Classes** : les 6 sauf `error`, qui n'a jamais de classe.
- **Variables de couleur** d'une couleur `c`, lues sur `<html>` (`getComputedStyle(document.documentElement).getPropertyValue(…)`, espaces retirés) : `primary`, `secondary`, `tertiary`, `error` : `fg` = `--mat-sys-<c>`, `on-fg` = `--mat-sys-on-<c>` ; `success`, `info`, `warning` : `fg` = `--app-color-<c>`, `on-fg` = `--app-color-on-<c>`.
- **Couleur résolue** d'une variable : couleur calculée (`getComputedStyle(sonde).color`) d'une sonde `<span>` posée sous `#storybook-root` avec `style="color: var(<variable>)"`. Elle sert d'attendu pour toute couleur rendue (le tableau du critère 10 en donne la valeur actuelle dans le thème `app`).
- **Jeton posé** : `getComputedStyle(hôte).getPropertyValue('--mat-badge-<jeton>')`, valeur non vide, égale à celle de la variable attendue lue sur `<html>` (espaces retirés, casse ignorée). **Jeton vide** : `getPropertyValue` renvoie la chaîne vide.
- **Code affiché** d'une story : `parameters.docs.source.code` si présent, sinon le résultat de `parameters.docs.source.transform(code, { args })`, sinon l'extraction automatique ; côté outils d'IA, le bloc entre clôtures de la sortie de `npx storybook tools docs show-story --storyId <id>`.
- **Chrome** : trouvé comme dans les tests d'acceptation existants (`CHROME_PATH` ou chemins connus) ; test « skipped » avec la raison s'il n'y en a pas.

1. **Fichier, titre et méta**
   Étant donné le fichier de stories,
   Quand on lit sa méta (`preview.meta({...})`, import `preview from '../preview'`),
   Alors `title` vaut exactement `'Boutons et indicateurs/Badge'`, `component` vaut `MatBadge` (import `@angular/material/badge`), `tags` contient `'autodocs'`, les `decorators` contiennent `moduleMetadata({ imports: [...] })` avec `MatBadge`, `parameters.layout` vaut `'centered'` et `parameters.controls.include` vaut exactement `['content', 'description', 'color', 'size', 'position', 'overlap', 'state', 'host']`. Le fichier n'importe rien de `src/app/`.

2. **Six stories, dans cet ordre**
   Étant donné `storybook-static/index.json`,
   Quand on filtre les entrées de type `story` dont le `title` est `Boutons et indicateurs/Badge`,
   Alors on obtient exactement, dans cet ordre, les noms `Playground`, `Sizes`, `Positions`, `Colors`, `States`, `Content` et les 6 ids définis plus haut ; l'entrée `docs` `boutons-et-indicateurs-badge--docs` existe.

3. **Rang dans le menu**
   Étant donné l'index de Storybook (`buildIndex({ configDir: '.storybook', packageJson: {} })` de `storybook/internal/core-server`, ou `storybook-static/index.json`),
   Quand on liste les `title` distincts dans l'ordre des entrées,
   Alors on obtient exactement ces 10 titres : `Introduction`, `Fondations/Couleurs`, `Fondations/Typographie`, `Fondations/Formes et espacements`, `Boutons et indicateurs/Boutons/Bouton`, `Boutons et indicateurs/Boutons/Bouton icône`, `Boutons et indicateurs/Boutons/FAB`, `Boutons et indicateurs/Badge`, `Formulaires/Case à cocher`, `Formulaires/Interrupteur` ; `.storybook/main.ts` n'est pas modifié.

4. **Contrôles du Playground**
   Étant donné la story `Playground`,
   Quand on lit ses `args` et `argTypes`,
   Alors les `argTypes` ont exactement les 8 clés de `controls.include` (critère 1) :
   - `content` : `text`, défaut `'4'` (texte du badge ; vide : aucun badge ne s'affiche, comportement de Material) ;
   - `description` : `text`, défaut `''` (description accessible, `matBadgeDescription` ; vide : aucun attribut écrit). Elle n'est exposée que sur l'hôte `button` (focalisable) : **sans effet sur l'hôte `icon`** (non focalisable, écart 2) ;
   - `color` : `select`, options exactement `['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning']`, défaut `'error'` ;
   - `size` : `inline-radio`, options exactement `['small', 'medium', 'large']`, défaut `'medium'` ;
   - `position` : `select`, options exactement `['above after', 'above before', 'below after', 'below before']`, défaut `'above after'` ;
   - `overlap` : `boolean`, défaut `true` ;
   - `state` : `inline-radio`, options exactement `['enabled', 'disabled', 'hidden']`, défaut `'enabled'` (remplace les booléens `hidden` et `disabled` de l'issue : écart 6) ;
   - `host` : `inline-radio`, options exactement `['icon', 'button']`, défaut `'icon'` (élément porteur du badge : `mat-icon` `mail`, ou `<button matButton="tonal">` de libellé « Messages »).

   Les 6 contrôles qui portent le nom d'une entrée de `MatBadge` (`content`, `description`, `color`, `size`, `position`, `overlap`) ont `table: { category: '' }` (règle `storybook-code-integration.md`) ; `state` et `host` n'en portent pas le nom. Aucun contrôle `hidden`, `disabled`, `matBadgeColor`. Le tableau de contrôles de la page Docs affiche exactement ces 8 lignes, sans ordre imposé, et aucune propriété interne ni section « properties » ou « methods ».

5. **Code du Playground : forme exacte**
   Étant donné le `transform` de `parameters.docs.source` du Playground (`(_code, { args }) => …`),
   Quand on l'appelle avec les args suivants (les autres à leur défaut),
   Alors il renvoie exactement une ligne. Pour `host: 'icon'` (défaut), l'hôte est un `mat-icon` `mail` et les attributs sont dans l'ordre `matBadge`, `class`, `matBadgeSize`, `matBadgePosition`, `matBadgeOverlap`, état, `matBadgeDescription`, `aria-hidden="false"`, `aria-label="Messages"`. Pour `host: 'button'`, l'hôte est un `<button>` de libellé `Messages`, avec `matButton="tonal"` en **premier** attribut, puis les mêmes attributs de badge dans le même ordre, **sans** `aria-label` **ni** `aria-hidden` (le libellé visible « Messages » est le nom accessible, le badge `aria-hidden` n'y entre pas : un `aria-label="Messages"` ferait signaler `label-content-name-mismatch` par axe, qui lit le texte visible « Messages4 », voir Risques). `matBadge` et `matBadgeDescription` sont toujours des attributs statiques, jamais `[matBadge]`, `[matBadgeDescription]` ni une interpolation (critère 12).

   | Args | Résultat |
   |---|---|
   | défauts | `<mat-icon matBadge="4" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `color: 'secondary'` | `<mat-icon matBadge="4" class="secondary" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `size: 'small'` | `<mat-icon matBadge="4" matBadgeSize="small" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `position: 'below before'` | `<mat-icon matBadge="4" matBadgePosition="below before" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `overlap: false` | `<mat-icon matBadge="4" matBadgeOverlap="false" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `state: 'disabled'` | `<mat-icon matBadge="4" matBadgeDisabled aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `state: 'hidden'` | `<mat-icon matBadge="4" matBadgeHidden="true" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `content: '99+', color: 'info', size: 'large', position: 'below before', overlap: false, state: 'disabled'` | `<mat-icon matBadge="99+" class="info" matBadgeSize="large" matBadgePosition="below before" matBadgeOverlap="false" matBadgeDisabled aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `host: 'button'` | `<button matButton="tonal" matBadge="4">Messages</button>` |
   | `host: 'button', content: '99+', color: 'info', size: 'large', position: 'below before', overlap: false, state: 'disabled'` | `<button matButton="tonal" matBadge="99+" class="info" matBadgeSize="large" matBadgePosition="below before" matBadgeOverlap="false" matBadgeDisabled>Messages</button>` |
   | `host: 'button', state: 'hidden'` | `<button matButton="tonal" matBadge="4" matBadgeHidden="true">Messages</button>` |
   | `host: 'button', content: '{{1+1}}'` | `<button matButton="tonal" matBadge="{ {1+1}}">Messages</button>` |
   | `description: 'Dont 1 non lu'` | `<mat-icon matBadge="4" matBadgeDescription="Dont 1 non lu" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `host: 'button', description: 'Dont 1 non lu'` | `<button matButton="tonal" matBadge="4" matBadgeDescription="Dont 1 non lu">Messages</button>` |
   | `host: 'button', state: 'disabled', description: 'Dont 1 non lu'` | `<button matButton="tonal" matBadge="4" matBadgeDisabled matBadgeDescription="Dont 1 non lu">Messages</button>` |
   | `description: 'Tom & Jerry <b> "x"'` | `<mat-icon matBadge="4" matBadgeDescription="Tom &amp; Jerry &lt;b&gt; &quot;x&quot;" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `description: '{{1+1}}'` | `<mat-icon matBadge="4" matBadgeDescription="{ {1+1}}" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `content: ''` | `<mat-icon matBadge="" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `content: 'Tom & Jerry <b> "x"'` | `<mat-icon matBadge="Tom &amp; Jerry &lt;b&gt; &quot;x&quot;" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `content: '{{1+1}}'` | `<mat-icon matBadge="{ {1+1}}" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `content: '{{{1+1}}}'` | `<mat-icon matBadge="{ { {1+1}}}" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |
   | `content: '{a} @if }}'` | `<mat-icon matBadge="{a} @if }}" aria-hidden="false" aria-label="Messages">mail</mat-icon>` |

   `color: 'error'` n'écrit jamais d'attribut `class`, `size: 'medium'` jamais `matBadgeSize`, `position: 'above after'` jamais `matBadgePosition`, `overlap: true` jamais `matBadgeOverlap`, `state: 'enabled'` jamais d'attribut d'état, `host: 'icon'` jamais `matButton`, `description: ''` jamais `matBadgeDescription` (à la différence de `content: ''`, qui écrit `matBadge=""`). Un arg absent vaut son défaut : le `transform` appelé avec `{ args: {} }` renvoie la ligne des défauts (jamais `class="undefined"`). Règle de neutralisation (valable pour `content` **et** `description`) : toute accolade ouvrante suivie d'une autre accolade ouvrante est suivie d'une espace (`{{` → `{ {`), de sorte que le code renvoyé ne contient jamais `{{`. `render` et `transform` appellent **la même fonction** du fichier (comme `playgroundParts` de `bouton.stories.ts`) ; le texte source le montre.

6. **Rendu du Playground conforme aux contrôles**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre `boutons-et-indicateurs-badge--playground` puis qu'on règle les args de chaque cas (événement `updateStoryArgs` du canal de la preview, les autres args remis à leur défaut : l'URL n'accepte que `[a-zA-Z0-9 _-]`, ni `+`, ni `<`, ni accolades),
   Alors `#storybook-root` contient un seul hôte nommé « Messages » (`mat-icon` de rôle `img` pour `host: 'icon'`, `button` pour `host: 'button'` ; attribut `matbadge` présent) et, `H` étant le rectangle de cet hôte :
   - défauts : texte du badge « 4 », rectangle 16 × 16, bord gauche à `H.right − 12` et bord bas à `H.top + 12`, fond = couleur résolue de `--mat-sys-error`, texte = celle de `--mat-sys-on-error`, aucune classe de couleur sur l'hôte ;
   - `color: 'secondary'` : l'hôte a la classe `secondary`, fond = couleur résolue de `--mat-sys-secondary`, texte = celle de `--mat-sys-on-secondary` (les 6 classes sont couvertes par le critère 10) ;
   - `size: 'small'` : rectangle 6 × 6, `font-size` `0px`, bord gauche à `H.right − 6` et bord bas à `H.top + 6` ; `size: 'large'` : rectangle 16 × 16, identique à `medium` ;
   - `position` et `overlap` : les bords du critère 9 ;
   - `state: 'disabled'` : fond = couleur de la classe à 38 % (critère 11) ; `state: 'hidden'` : `display: none` sur le badge, rectangle 0 × 0 ;
   - `content: ''` : l'hôte n'a aucun enfant `span[aria-hidden="true"]` (pas de badge) ;
   - `content: 'Tom & Jerry <b> "x"'` : texte du badge exactement `Tom & Jerry <b> "x"`, aucun élément `<b>` sous `#storybook-root` ;
   - `host: 'button'` (les autres args à leur défaut) : l'hôte est un `button` (aucun `mat-icon` sous `#storybook-root` hors du badge), texte du badge « 4 », rectangle 16 × 16, bord gauche à `H.right − 12` et bord bas à `H.top + 12`, fond = couleur résolue de `--mat-sys-error`, texte = celle de `--mat-sys-on-error` ; avec `color: 'secondary'` : l'hôte a la classe `secondary` et le fond du badge est la couleur résolue de `--mat-sys-secondary` (même règle que pour l'icône ; la couleur du bouton lui-même n'est pas contrôlée, écart 8) ; avec `size: 'small'` : 6 × 6, bord gauche à `H.right − 6` ; avec `state: 'disabled'` : fond à 38 % (critère 11) ; avec `state: 'hidden'` : `display: none`, rectangle 0 × 0 ; avec `content: ''` : aucun `span[aria-hidden="true"]` enfant direct ; `position` et `overlap` : bords du critère 9 ;
   - `host: 'button'` avec `description: 'Dont 1 non lu'` : le bouton a l'attribut `aria-describedby`, dont la cible a pour texte « Dont 1 non lu », et sa description accessible calculée par Chrome (arbre d'accessibilité) est « Dont 1 non lu » (`toHaveAccessibleDescription` côté `play`, `page.accessibility.snapshot` côté test) ; avec `description: 'Tom & Jerry <b> "x"'` : description accessible exactement `Tom & Jerry <b> "x"`, aucun élément `<b>` sous `#storybook-root` ; avec `description: '{{1+1}}'` : description `{ {1+1}}` (jamais « 2 ») ; avec `description: ''` : aucun `aria-describedby` ;
   - `host: 'icon'` avec `description: 'Dont 1 non lu'` : **sans effet**, l'hôte n'a pas d'attribut `aria-describedby` et l'arbre d'accessibilité ne lui donne aucune description (constat de l'écart 2) ; le texte du badge n'est pas lu dans ce cas (il contient aussi la description cachée) ;
   - `content: '{{1+1}}'` : texte `{ {1+1}}` (jamais « 2 ») ; `content: '{{{1+1}}}'` : texte `{ { {1+1}}}` ; `content: '{a} @if }}'` : texte `{a} @if }}` ; et dans chacun de ces trois cas l'hôte garde l'attribut `matbadge`, et `color: 'secondary'` y colore encore le badge.

7. **Stories calquées sur le catalogue : rendu**
   Étant donné le Storybook construit, Design system clair,
   Quand on ouvre chaque story (sauf `Colors`, critères 10 et 11),
   Alors elle contient exactement ces hôtes (nom accessible → badge), dans cet ordre :
   - `Sizes` : « 4 notifications, petit badge » → texte « 4 », rectangle 6 × 6, `font-size` `0px` ; « 4 notifications, badge moyen » → « 4 », 16 × 16 ; « 4 notifications, grand badge » → « 4 », 16 × 16, rectangle et `font-size` égaux à ceux du badge moyen (`large` = `medium` par défaut), `font-size` non nul (11 px dans le thème `app`) ;
   - `Positions` : deux lignes, **une par support**, 8 hôtes en tout. Ligne des icônes (`mat-icon`, badge « 1 », recouvrement par défaut) : « Au-dessus, après », « Au-dessus, avant », « En dessous, après », « En dessous, avant ». Puis ligne des boutons (`button`, badge « 8 », `matBadgeOverlap="false"`, **sans `aria-label`** : le nom accessible est le libellé visible du bouton, le badge `aria-hidden` n'y entre pas) : « Messages, au-dessus, après », « Messages, au-dessus, avant », « Messages, en dessous, après », « Messages, en dessous, avant ». Le texte visible que lit axe est ce libellé suivi du badge (« Messages, au-dessus, après8 ») : il contient le nom, ce qui évite `label-content-name-mismatch` (Risques). Les bords sont ceux du critère 9 ;
   - `States` : « 3 messages, badge actif » → badge « 3 » visible (`display` différent de `none`, rectangle 16 × 16) ; « 3 messages, badge masqué » → badge « 3 » avec `display: none`, rectangle 0 × 0 ; « 3 messages, badge désactivé » → badge « 3 » visible dont le fond est à 38 % d'opacité (critère 11) ;
   - `Content` : « Notifications » (`mat-icon`) → badge « 99+ », hauteur 16, largeur **supérieure à 16** (le badge s'élargit avec le texte) ; « 3 messages » (`button`) → badge « 3 », attribut `aria-describedby` présent dont la cible a pour texte « Dont 1 non lu », et description accessible calculée par Chrome (arbre d'accessibilité) « Dont 1 non lu ».
   Après exécution des `play` (critère 13), les états finaux sont ceux décrits ici.

8. **Code d'intégration des 5 stories**
   Étant donné le code affiché (page Docs et `npx storybook tools docs show-story --storyId <id>`),
   Quand on lit celui de chaque story hors Playground,
   Alors il ne contient ni `NgComponentOutlet`, ni `<div`, ni `style="`, et contient chacune des lignes suivantes, au caractère près (des commentaires HTML peuvent s'y ajouter) :
   - `Sizes` :
     ```html
     <mat-icon matBadge="4" matBadgeSize="small" aria-hidden="false" aria-label="4 notifications, petit badge">mail</mat-icon>
     <mat-icon matBadge="4" matBadgeSize="medium" aria-hidden="false" aria-label="4 notifications, badge moyen">mail</mat-icon>
     <mat-icon matBadge="4" matBadgeSize="large" aria-hidden="false" aria-label="4 notifications, grand badge">mail</mat-icon>
     ```
   - `Positions` :
     ```html
     <mat-icon matBadge="1" matBadgePosition="above after" aria-hidden="false" aria-label="Au-dessus, après">mail</mat-icon>
     <mat-icon matBadge="1" matBadgePosition="above before" aria-hidden="false" aria-label="Au-dessus, avant">mail</mat-icon>
     <mat-icon matBadge="1" matBadgePosition="below after" aria-hidden="false" aria-label="En dessous, après">mail</mat-icon>
     <mat-icon matBadge="1" matBadgePosition="below before" aria-hidden="false" aria-label="En dessous, avant">mail</mat-icon>
     <button matButton="tonal" matBadge="8" matBadgePosition="above after" matBadgeOverlap="false">Messages, au-dessus, après</button>
     <button matButton="tonal" matBadge="8" matBadgePosition="above before" matBadgeOverlap="false">Messages, au-dessus, avant</button>
     <button matButton="tonal" matBadge="8" matBadgePosition="below after" matBadgeOverlap="false">Messages, en dessous, après</button>
     <button matButton="tonal" matBadge="8" matBadgePosition="below before" matBadgeOverlap="false">Messages, en dessous, avant</button>
     ```
   - `Colors` : les 14 lignes `<mat-icon matBadge="4" … aria-hidden="false" aria-label="…">mail</mat-icon>`. Pour chaque couleur `c` de `COLORS`, une ligne active `<mat-icon matBadge="4" class="<c>" aria-hidden="false" aria-label="4 notifications, <c>">mail</mat-icon>` et une ligne désactivée `<mat-icon matBadge="4" class="<c>" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, <c>, désactivé">mail</mat-icon>` ; pour `error` seulement, **sans** `class="…"` (donc `<mat-icon matBadge="4" aria-hidden="false" aria-label="4 notifications, error">mail</mat-icon>` et `<mat-icon matBadge="4" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, error, désactivé">mail</mat-icon>`) ;
   - `States` :
     ```html
     <mat-icon matBadge="3" aria-hidden="false" aria-label="3 messages, badge actif">mail</mat-icon>
     <mat-icon matBadge="3" matBadgeHidden="true" aria-hidden="false" aria-label="3 messages, badge masqué">mail</mat-icon>
     <mat-icon matBadge="3" matBadgeDisabled aria-hidden="false" aria-label="3 messages, badge désactivé">mail</mat-icon>
     ```
   - `Content` :
     ```html
     <mat-icon matBadge="99+" matBadgeSize="large" aria-hidden="false" aria-label="Notifications">notifications</mat-icon>
     <button matIconButton aria-label="3 messages" matBadge="3" matBadgeDescription="Dont 1 non lu"><mat-icon>mail</mat-icon></button>
     ```

   Chaque story porte un `docs.source.code` **littéral** (chaîne ou gabarit sans `${}`), jamais construit par `.map()` (l'extraction automatique donne un `NgComponentOutlet` ou le `<div style>` de mise en page) ; la story `Colors` a, au-dessus du littéral, le commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS » (règle `storybook-code-integration.md`). Des styles de mise en page en ligne (`display`, `gap`, `align-items`, `grid-template-columns`) sont permis dans le `render`.

9. **Positions : bords du badge**
   Étant donné les hôtes `mat-icon` (24 × 24 px) de `Positions` et du Playground (`host: 'icon'`), les 4 boutons de `Positions` et le bouton du Playground (`host: 'button'`),
   Quand on mesure le badge (16 × 16 px) par rapport à son hôte `H`,
   Alors, avec recouvrement (défaut) : `after` → bord gauche = `H.right − 12`, `before` → bord droit = `H.left + 12` ; sans recouvrement (`matBadgeOverlap="false"`) : `after` → bord gauche = `H.right`, `before` → bord droit = `H.left` ; dans tous les cas `above` → bord bas = `H.top + 12`, `below` → bord haut = `H.bottom − 12` ; `H` étant, pour un bouton, le rectangle du bouton (sa hauteur est celle de Material et dépend de la densité : le test la lit, il ne la fixe pas). Pour les 4 boutons de `Positions` (sans recouvrement) : `after` → bord gauche = `H.right`, `before` → bord droit = `H.left`, `above` → bord bas = `H.top + 12`, `below` → bord haut = `H.bottom − 12`. Vérifié sur les 4 positions du Playground, avec et sans recouvrement, **pour les deux valeurs de `host`**, et sur les 8 hôtes de `Positions`.

10. **Couleurs : état actif, jetons et rendu**
    Étant donné la story `Colors` (et le Playground réglé sur chaque couleur), thème Design system, clair puis sombre,
    Quand on lit les hôtes actifs « 4 notifications, <c> » et leur badge,
    Alors, pour chacune des 6 classes `c` : l'hôte a la classe `c` ; `--mat-badge-background-color` vaut `fg` et `--mat-badge-text-color` vaut `on-fg` (jetons posés) ; le fond du badge est la couleur résolue de `fg` et son texte celle de `on-fg` ;
    et pour `error` (aucune classe) : les 4 jetons `--mat-badge-*` de couleur sont vides sur l'hôte, le fond du badge est la couleur résolue de `--mat-sys-error`, le texte celle de `--mat-sys-on-error` ;
    et un hôte de classe `error` ajoutée à la main rend la même chose que sans classe (aucune règle `.error`).
    Valeurs actuelles dans le thème `app` (rgb, fond / texte) :

    | Couleur | Clair | Sombre |
    |---|---|---|
    | primary | 134, 163, 21 / 26, 26, 26 | 188, 208, 120 / 38, 48, 0 |
    | secondary | 65, 84, 0 / 255, 255, 255 | 189, 197, 154 / 41, 48, 21 |
    | tertiary | 60, 241, 154 / 0, 56, 33 | 139, 215, 168 / 0, 57, 31 |
    | error | 179, 38, 30 / 255, 255, 255 | 255, 180, 171 / 105, 0, 5 |
    | success | 71, 122, 20 / 26, 26, 26 | 165, 214, 106 / 28, 55, 0 |
    | info | 0, 102, 255 / 255, 255, 255 | 173, 198, 255 / 0, 46, 105 |
    | warning | 168, 95, 0 / 26, 26, 26 | 255, 185, 92 / 72, 41, 0 |

11. **Couleurs : état désactivé**
    Étant donné les hôtes désactivés « 4 notifications, <c>, désactivé » de `Colors`, et « 3 messages, badge désactivé » de `States`, thème Design system, clair puis sombre,
    Quand on lit le badge,
    Alors son fond est la couleur résolue de `fg` à **38 % d'opacité** : `getComputedStyle(badge).backgroundColor` vaut `color(srgb r g b / 0.38)` avec `r`, `g`, `b` égaux aux canaux de la couleur résolue de `fg` divisés par 255 (écart ≤ 0,01), l'alpha valant 0,38 (écart ≤ 0,01) ; son texte est la couleur résolue de `on-fg`, opaque ; cela pour les 7 couleurs (pour `error` et pour les badges de `States` : `fg` = `--mat-sys-error`) ;
    et pour les 6 classes, `--mat-badge-disabled-state-background-color` et `--mat-badge-disabled-state-text-color` sont posés sur l'hôte ; pour `error`, ils sont vides ;
    et les 7 badges désactivés ont 7 fonds **différents** (jamais le rouge de `error` pour une autre classe).

12. **Limites : thèmes Material et liaison**
    Étant donné `Colors` ouverte avec `globals=theme:azur;scheme:light` (palette Material),
    Quand on lit les 14 hôtes,
    Alors les 4 jetons de couleur `--mat-badge-*` sont vides sur chacun d'eux et le fond des badges actifs est celui du badge sans classe, la couleur résolue de `--mat-sys-error` du thème `azur` (`#ba1a1a`, `rgb(186, 26, 26)` : les classes n'ont d'effet que sous un thème du design system, comme `button.scss`) ;
    et dans les 6 stories, ouvertes en Design system clair, **tout hôte de badge** (`mat-icon` ou `button` ayant un badge) porte l'attribut `matbadge` : aucune story n'utilise `[matBadge]` ni une interpolation (limite de Material, voir « `matBadge` installé » et Risques).

13. **`play` : exactement trois stories, et elles passent**
    Étant donné le fichier de stories,
    Quand on cherche les fonctions `play`,
    Alors exactement `Positions`, `States` et `Content` en ont une ; `Playground`, `Sizes` et `Colors` n'en ont pas ; les 6 stories se terminent sans erreur (Design system clair et sombre) ; le fichier ne contient aucune de ces chaînes : `.mat-`, `.mdc-`, `mat-badge-`, `mat-mdc-`, `mdc-` (aucun sélecteur sur une classe interne de Material) ;
    et le `play` de `Positions` vérifie, avec `expect` de `storybook/test`, pour **chacune des deux lignes** (hôtes trouvés par `getByRole('img', { name })` pour les 4 icônes et `getByRole('button', { name })` pour les 4 boutons, noms du critère 7) : les quatre badges de la ligne sont présents (`toBeInTheDocument()`) et visibles (`toBeVisible()`), de texte « 1 » (icônes) et « 8 » (boutons) (le badge est l'enfant direct `span[aria-hidden="true"]` de l'hôte, lu par `:scope > span[aria-hidden="true"]` : aucune classe interne ; le placement n'est pas vérifié par le `play`, c'est le critère 9) ;
    et le `play` de `States` vérifie, avec `expect` de `storybook/test` et des hôtes trouvés par `getByRole('img', { name })` : le badge de « 3 messages, badge actif » est visible (`toBeVisible()`), celui de « …badge masqué » ne l'est pas (`not.toBeVisible()`), celui de « …badge désactivé » est visible ;
    et le `play` de `Content` vérifie que le bouton « 3 messages » a pour description accessible « Dont 1 non lu » (`toHaveAccessibleDescription('Dont 1 non lu')`), que l'icône « Notifications » est visible **et que son badge affiche le texte `99+`** (`toHaveTextContent('99+')`, badge lu comme ci-dessus).
    Contre-épreuve du test d'acceptation, hors `play` : en remplaçant dans une copie du fichier l'attendu « Dont 1 non lu » par un autre texte, puis, dans une autre copie, l'attendu « 8 » du `play` de `Positions` par un autre texte, l'événement `playFunctionThrewException` est émis à chaque fois (preuve que ces `play` s'exécutent et vérifient).

14. **Accessibilité : axe sans violation, Design system clair et sombre**
    Étant donné le Storybook construit,
    Quand on ouvre chacune des 6 stories avec `globals=theme:app;scheme:light` puis `globals=theme:app;scheme:dark`, qu'on attend la fin de la story (y compris `play`), puis qu'on lance axe-core (version de `devDependencies`, toutes règles par défaut, `color-contrast` comprise) sur `#storybook-root`,
    Alors les 12 analyses renvoient **0 violation**, et `document.documentElement` porte `theme-app` et `scheme-light`, respectivement `scheme-dark`, pendant l'analyse. Les résultats `incomplete` (« contenu trop court » : `success` et `warning` clairs, badges désactivés d'un caractère ; mesure : 5 en clair, 7 en sombre sur `Colors`) **ne sont ni des violations ni des échecs** : le test ne les compte pas, mais en consigne le nombre. Les boutons à libellé visible et badge n'ont pas d'`aria-label` (critères 5 et 7) : c'est ce qui rend ce « 0 violation » atteignable (règle `label-content-name-mismatch`, Risques).
    Le critère **ne couvre pas** les configurations du Playground à texte long (voir Risques : contraste des familles du design system).

15. **Inventaire : carte « Badge » passée en « Stories »**
    Étant donné `.storybook/inventaire.ts`,
    Quand on lit `INVENTAIRE`,
    Alors l'entrée « Badge » de la famille sans libellé de « Boutons et indicateurs » vaut exactement `{ label: 'Badge', icon: 'notification_important', api: 'matBadge', story: 'boutons-et-indicateurs-badge--playground' }`, cet id existe dans `storybook-static/index.json`, l'inventaire compte toujours 37 cartes, dont **6** avec `story` (31 « À venir ») ; `git diff --numstat origin/main...HEAD -- .storybook/inventaire.ts` donne une ligne ajoutée et une ligne retirée.
    Et quand on ouvre `iframe.html?id=introduction--docs&viewMode=docs`, la carte « Badge » est un lien dont le `href` se termine par `?path=/docs/boutons-et-indicateurs-badge--docs`, avec le badge « Stories » (plus « À venir »), et l'en-tête de « Boutons et indicateurs » affiche « 4 / 9 avec stories » (celui de « Formulaires » reste « 2 / 10 »).

16. **Feuille de styles : forme (source et CSS compilé)**
    Étant donné `src/styles/material-angular/badge.scss` et `src/styles.scss`,
    Quand on lit le **source** de ces deux fichiers, puis qu'on **compile** `src/styles.scss` en CSS (`npx sass --no-source-map --load-path=node_modules src/styles.scss`, ou `sass.compile('src/styles.scss', { loadPaths: ['node_modules'] })` depuis un test ; mesuré sur `main` et avec le prototype : code de sortie 0, aucun message),
    Alors, **dans le source** : `badge.scss` expose un `@mixin theme()` ; `styles.scss` fait `@use './styles/material-angular/badge' as material-badge;` et inclut `material-badge.theme()` **dans le bloc** `:is(#{$selecteurs-themes-app}) { … }` qui inclut déjà `material-button.theme()` et les quatre autres mixins de feuilles (`fab`, `icon-button`, `checkbox`, `slide-toggle` : cinq `@include` avant celui du badge ; pas dans un thème Material prédéfini) ;
    et **dans le source** de `badge.scss`, aucune de ces chaînes (vérifiée par expression régulière sur le fichier, 0 occurrence mesurée sur le prototype) : `.mat-`, `.mdc-`, `.cdk-`, `::ng-deep`, `[class*`, `!important`, ni couleur en dur (`#` suivi de 3 à 8 chiffres hexadécimaux, `rgb(`, `rgba(`, `hsl(`, `oklch(`) ; le fichier **réutilise** le mixin `roles.badge()` de `src/styles/_roles.scss` (laissé inchangé) : son source contient `@use` de `_roles` (`'../roles'`) et au moins un appel `roles.badge(`, **sans** redéfinir de mixin `badge` (aucune occurrence de `@mixin badge`) ; `roles.badge($fond, $texte)` pose les 2 jetons actifs (`background-color`, `text-color`), les 2 jetons `disabled-state-*` sont posés à côté avec `mat.badge-overrides` (le mixin existant n'en pose pas) ;
    et **dans le CSS compilé**, les règles dont le **sélecteur** contient `matBadge` sont toutes :
    - dans `@layer material-angular` (aucune hors couche) ;
    - de sélecteur `<préfixe> [matBadge].<classe>` où `<préfixe>` est **le même** `:is(html.theme-importe, html.theme-app, …)` que celui de la règle `[matButton].secondary` du même CSS compilé, et `<classe>` l'une des 6 : jamais une classe nue, jamais `.error`, jamais un autre élément ;
    - présentes pour chacune des 6 classes ;
    - et l'**ensemble** des déclarations de ses règles (fusionnées) pour une classe de variables `fg` et `on-fg` est exactement, aux espaces près :
      `--mat-badge-background-color: var(<fg>)`, `--mat-badge-text-color: var(<on-fg>)`, `--mat-badge-disabled-state-background-color: color-mix(in srgb, var(<fg>) 38%, transparent)`, `--mat-badge-disabled-state-text-color: var(<on-fg>)` ; avec `primary` → `--mat-sys-primary` / `--mat-sys-on-primary`, `secondary`, `tertiary` de même, `success` → `--app-color-success` / `--app-color-on-success`, `info`, `warning` de même. **Aucun autre jeton** : ni forme, ni taille, ni décalage, ni remplissage, ni typographie, ni `legacy-`.
    Et le CSS compilé ne contient aucune autre propriété `--mat-badge-` que ces 24 déclarations (6 classes × 4 jetons).

17. **Périmètre des fichiers**
    Étant donné la branche d'implémentation,
    Quand on lance `git diff --name-status origin/main...HEAD` (base commune avec `main`), hors `specs/` et `src/tests/`,
    Alors on obtient `A src/styles/material-angular/badge.scss`, `M src/styles.scss`, `A .storybook/stories/badge.stories.ts`, `M .storybook/inventaire.ts`, et **rien d'autre**, à l'exception facultative de fichiers de `docs/` et de `CLAUDE.md` (mise à jour de passages devenus inexacts, voir Risques) ;
    et `git diff origin/main...HEAD -- src/styles.scss` ajoute exactement 2 lignes (1 `@use`, 1 `@include`) et n'en retire aucune ;
    et `git diff --quiet origin/main...HEAD` sort avec le code 0 pour `src/styles/material-angular/button.scss`, `fab.scss`, `icon-button.scss`, `src/styles/_roles.scss`, `src/styles/themes-app/`, `tokens/`, `TOKENS-*.md`, `.storybook/preview.ts`, `.storybook/preview-head.html`, `.storybook/main.ts`, `.storybook/stories/introduction.mdx`, `src/app/`, `projects/`, `package.json`, `package-lock.json` et `angular.json`.

18. **Page du catalogue et autres composants inchangés ; budget du bundle**
    Étant donné la branche d'implémentation,
    Quand on cherche les hôtes de badge du code existant,
    Alors la regex `/<[^<>]*\bmatBadge\b[^<>]*\bclass="[^"]*\b(?:primary|secondary|tertiary|success|info|warning)\b/` et sa version à `class` avant `matBadge` n'ont aucune occurrence dans les fichiers versionnés de `src/app` et de `projects` (aucun badge existant ne reçoit une nouvelle règle) ;
    et les styles calculés de `/composants/badge` (tous les éléments de `main` et leurs badges, propriétés triées) sont **identiques** à ceux d'une copie jetable de `origin/main` (`git worktree add` dans un dossier temporaire, `npm ci`, `ng serve --port 4301`, atteinte par `BASE_URL=http://localhost:4301`), pour les thèmes `app` et `azur`, en clair et en sombre ;
    et `npm run captures -- --routes=badge --themes=app,azur --schemes=light,dark --out=<dossier>` (options vérifiées dans `scripts/captures.mjs` ; `CHROME_PATH` si Chrome n'est pas au chemin habituel ; **toujours passer les thèmes explicitement** : `--themes=tous` donne une liste vide) produit 4 PNG identiques octet par octet à ceux de la copie de `origin/main` ; mesuré avec le prototype : identiques à `main`, mais un des 4 PNG (`badge-app-light.png`) a différé lors d'une exécution sur 3 : en cas de différence, relancer une fois, et l'instantané de styles calculés fait foi ;
    et `npm run build` sort avec le code 0, sans avertissement ni erreur de budget, `Initial total` est **≤ 870 kB** (seuil d'avertissement `880kB` moins les 10 kB de la spec #22 ; `main` à `9a916f6` : 835,85 kB ; prototype : 838,40 kB, mesurés avec `npm ci` puis `npm run build`) et `angular.json` n'est pas modifié.

19. **Contrôles du projet au vert**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run lint` (couvre `.storybook/**/*.ts`), `npm run build`, `npm test -- --watch=false`, `npm run build-storybook` et `npm run a11y -- --console` (erreurs console sur toutes les pages, sans axe : ne pas lancer axe-core sur toutes les pages ni sur plusieurs thèmes),
    Alors les cinq commandes sortent avec le code 0 ; et `npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/40-badge-stories` passe, ainsi que les dossiers `28-storybook-storysort`, `30-interrupteur-stories`, `34-case-a-cocher-stories` et `38-stories-couleur-interrupteur-case` **après leur mise à jour par le bot tests**, hors les tests déjà en échec sur `main` (voir Risques). La suite d'acceptation entière n'est pas exigée : des tests échouent déjà sur `main` (voir Risques).

20. **Vérifications manuelles (non automatisables)**
    Étant donné `npm run storybook` lancé, Design system clair puis sombre,
    Quand on ouvre `http://localhost:6006/?path=/docs/boutons-et-indicateurs-badge--docs`,
    Alors : « Show code » de chaque story affiche le HTML lisible des critères 5 et 8 ; le tableau de contrôles n'a que les 8 contrôles ; le panneau « Interactions » de `Positions`, `States` et `Content` montre des étapes toutes passées ; le panneau « Accessibility » ne signale aucune violation sur les 6 stories, hors configurations à texte long du Playground (Risques) ; dans le Manifest Debugger (`/manifests/components.html`), seul le Playground peut apparaître « incomplete » (limite connue, règle `storybook-code-integration.md`) ; la carte « Badge » de l'Introduction ouvre cette page Docs ; l'aspect (taille de la pastille, position du badge, 7 couleurs, atténuation du badge désactivé) correspond à la page `/composants/badge` du catalogue, hors « Pastille sans contenu » (écart 1) ; la lisibilité du chiffre sur les badges `success` et `warning` en clair est jugée à l'œil. L'écart de couleur d'un badge `[matBadge]="…"` lié (non coloré) est lu dans le commentaire d'en-tête de `badge.scss` et dans la JSDoc du Playground, qui doivent le mentionner.

## Hors périmètre

- Familles `--app-color-*` détectées automatiquement (`perso`), sections « Personnalisation (jetons) » et « Couleurs personnalisées » de la page, classes locales `.primaire`, `.secondaire`, `.tertiaire`, `.perso`, `.angles-droits`, `.grand` (en français, locales, inchangées).
- Toute surcharge de taille, de forme, de décalage ou de typographie (aucun écart avec Figma selon le brief, `large` = `medium` chez Material) ; couleur d'un badge sous une palette Material (`azur`…), comme `button.scss`.
- Modifier la page du catalogue, y compris ses deux défauts mesurés (« Pastille sans contenu » qui n'affiche rien ; « Description accessible » sans effet sur un `mat-icon` non focalisable) : à traiter dans une autre issue.
- Badge sur d'autres hôtes que `mat-icon`, bouton et bouton icône ; `matBadgeColor` ; liaison `[matBadge]` (voir Risques) ; sorties ou intégration à une liste, à un menu.
- Toute modification de `tokens/`, `TOKENS-*.md`, `src/styles/themes-*/`, `_roles.scss`, `button.scss`, `fab.scss`, `icon-button.scss`, `storySorts`, `.claude/rules/`, `package.json`.
- Brancher `/test-stories` (`@storybook/addon-vitest`) : nouvelle dépendance, à traiter à part si on la veut.
- Stories pour la densité ou les autres thèmes (la barre d'outils les couvre).
- Toute comparaison dans Figma (aucun MCP) ; la couleur du badge désactivé est tranchée sans elle.

## Impact technique

**Fichiers livrés par le dev** (aucun protégé) :

| Fichier | Changement |
|---|---|
| `src/styles/material-angular/badge.scss` (nouveau) | Mixin `theme()` : pour les 6 classes, `[matBadge].<classe>` dans `@layer material-angular`, 4 jetons de couleur (via `mat.badge-overrides`). `primary`, `secondary`, `tertiary` lisent `--mat-sys-*`, `success`, `info`, `warning` lisent `--app-color-*` (même répartition que `button.scss`). **Réutilise** `roles.badge($fond, $texte)` de `src/styles/_roles.scss` (inchangé ; `@use '../roles';`, pas de redéfinition) pour les 2 jetons actifs ; les 2 jetons `disabled-state-*` s'écrivent à côté avec `mat.badge-overrides`. Faisable : `roles.badge` n'émet que des déclarations de jetons `background-color` et `text-color` dans le sélecteur courant, et `_roles.scss` n'a aucune règle de premier niveau (lu). Le CSS compilé doit être celui du critère 16. En-tête : source de vérité, portée (thèmes du design system, attribut `matBadge` statique). |
| `src/styles.scss` | 1 `@use` (alias `material-badge`) et 1 `@include material-badge.theme();` dans le bloc `:is(#{$selecteurs-themes-app})`. |
| `.storybook/stories/badge.stories.ts` (nouveau) | Méta (critère 1) ; `Playground` (8 contrôles du critère 4 dont `host` icône ou bouton et `description`, une fonction pure type `playgroundParts` partagée par `render` et `docs.source.transform`, liste blanche pour `color`, échappement `&`, `"`, `<`, `>` et neutralisation de `{{` pour `content` et `description`) ; `Sizes`, `Positions` (2 lignes : 4 icônes, 4 boutons), `Colors`, `States`, `Content` avec `docs.source.code` littéral ; 3 `play` (`Positions`, `States`, `Content`) écrits avec `expect` et `within` de `storybook/test`. Imports Material nécessaires : `MatBadge`, `MatButton`, `MatIconButton`, `MatIcon`. Textes en français ; dans `Positions`, un espace entre hôtes assez grand pour que les badges `after` et `before` voisins ne se chevauchent pas (mise en page seule). JSDoc du Playground : thèmes du design system uniquement, attribut `matBadge` statique, `description` sans effet sur l'hôte `icon`. |
| `.storybook/inventaire.ts` | `story: 'boutons-et-indicateurs-badge--playground'` sur la carte « Badge ». |

**Tests d'acceptation** (bot tests, `src/tests/acceptance/40-badge-stories/`, lancés par `npx vitest run --config src/tests/vitest.acceptance.config.mts`, environnement Node) :

- critères 1, 4 (déclaration), 5 (même fonction, tableau du `transform` appelé sur le source), 13 (texte), 15 (données), 17 : lecture de fichiers et `git diff origin/main...HEAD` (base commune avec `main`, jamais la pointe de `main`) ;
- critère 16 : lecture du source et **compilation de `src/styles.scss`** par l'API JS de `sass` ; le CSS obtenu est analysé par un petit découpage de texte (règles, sélecteur, couche, déclarations) sans ajouter de dépendance ;
- critères 2, 3 : `storybook-static/index.json` ou `buildIndex` ;
- critères 4 à 15 (rendu), 18 (instantané) : `puppeteer-core` sur `storybook-static` servi en local ; les outils de `src/tests/acceptance/30-interrupteur-stories/outils.mts` et `34-case-a-cocher-stories/outils.mts` (serveur, canal, `changerArgs`, `bilanFin`) conviennent ; sondes de couleur ; description accessible lue par `page.accessibility.snapshot` ; axe-core injecté dans l'iframe, `incomplete` compté à part ;
- critère 8 : page Docs et `npx storybook tools docs show-story` ; critère 18 (captures) : `scripts/captures.mjs` et un script d'instantané, `npm run build` (voir `budget-initial.acceptance.test.mts`) ; critère 19 : scripts de `package.json` ; critère 20 : manuel.

**Données stockées** : aucune (pas de `localStorage`, aucun format modifié). **Dépendances** : aucune ajoutée (`puppeteer-core`, `axe-core`, `sass`, `vitest`, `storybook` 11.0.3 déjà en `devDependencies`) ; pas de dépendance runtime.

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) :
  - `open-questions` : non déclenchée, section vide ; la question laissée par le PO (jetons `disabled-state-*`) est **tranchée** plus haut ;
  - `user-data` : non déclenchée, aucune donnée stockée ;
  - `new-dependency` : non déclenchée, aucune dépendance (on renonce à `@storybook/addon-vitest`) ;
  - `security` : **à apprécier par le gatekeeper**. Le contrôle texte `content` est réécrit dans un gabarit Angular (attribut `matBadge`) : l'échappement de `&`, `"`, `<`, `>` et la neutralisation de `{{` sont exigés et testés (critères 5 et 6), la liste blanche des couleurs aussi (`color` est un `select`, jamais écrit hors des 6 classes) ; Storybook limite déjà les args texte passés par l'URL à `/^[a-zA-Z0-9 _-]*$/` (vérifié dans `storybook/dist` par #30). Ni authentification, ni lien externe, ni secret ; `tokens/` et `src/styles/themes-*/` ne sont pas touchés.
- **Tests d'acceptation existants que cette issue fait échouer par construction** (mesure par lecture des tests sur `main` à `9a916f6`) : leur mise à jour revient au **bot tests** (le rôle tests est limité à `src/tests/`) ; si une correction d'un `*.spec.ts` hors de `src/tests/` s'avérait nécessaire, elle revient au dev. factory-guard interdit au dev de toucher `src/tests/` : le signaler plutôt que le modifier.

  | Test | Attendu aujourd'hui | À attendre |
  |---|---|---|
  | `28-storybook-storysort/storysort.acceptance.test.mts`, AC6 (`TITRES_INDEX_ATTENDUS`) | 9 titres | les 10 titres du critère 3 |
  | `30-interrupteur-stories/fichiers.acceptance.test.mts`, AC3 | 9 titres | les 10 titres du critère 3 |
  | `30-interrupteur-stories/fichiers.acceptance.test.mts`, AC16 (données) | 37 cartes, 5 avec `story`, 32 sans | 6 et 31 |
  | `34-case-a-cocher-stories/fichiers.acceptance.test.mts`, AC3 | 9 titres | les 10 titres du critère 3 |
  | `34-case-a-cocher-stories/fichiers.acceptance.test.mts`, AC15 (données) | 5 avec `story`, 32 sans | 6 et 31 |
| `38-stories-couleur-interrupteur-case/fichiers.acceptance.test.mts`, AC12 (« les 9 titres distincts de la spec #34 (critère 3) sont inchangés ») | 9 titres | les 10 titres du critère 3 |
| `38-stories-couleur-interrupteur-case/fichiers.acceptance.test.mts`, AC1 (« styles.scss inclut `material-checkbox.theme()` puis `material-slide-toggle.theme()` dans le bloc `:is(#{$selecteurs-themes-app})` », `toEqual` sur la liste des `@include`) | `material-button`, `material-fab`, `material-icon-button`, `material-checkbox`, `material-slide-toggle` | les mêmes, puis `material-badge` en dernier |
| `38-stories-couleur-interrupteur-case/fichiers.acceptance.test.mts`, AC2 (garde-fou : `git diff --quiet origin/main...HEAD` sur `button.scss`, …, `.storybook/inventaire.ts`, …) | `.storybook/inventaire.ts` dans la liste des fichiers inchangés | `.storybook/inventaire.ts` retiré de cette liste (le critère 15 le modifie) |

  Les en-têtes « Formulaires : 2 / 10 avec stories » (#30 AC16 et #34 AC15, rendu) ne changent pas. Ces trois lignes de #38 (AC12, AC1, garde-fou AC2) sont **les seules** repérées par lecture des tests de `38-stories-couleur-interrupteur-case/` ; le bot tests lance le dossier entier et corrige tout autre échec causé par cette issue. Son budget (`≤ 870 kB`) reste vert avec les 838,40 kB mesurés.
- **Tests déjà en échec sur `main`**, sans lien avec cette issue (liste de la spec #38, non remesurée ici) : #28 AC11, #30 AC16 (diff de l'inventaire) et AC17, #31 AC16, #34 AC15 (`--numstat` de l'inventaire) et AC16, et, dans #38, les deux tests AC2 « périmètre des fichiers » et « 4 lignes de `styles.scss` » (`git diff origin/main...HEAD`, vide sur `main`, et qui verraient les fichiers de #40 sur sa branche). Ils comparent le diff de leur propre branche, vide depuis la fusion. Le critère 19 exige donc les dossiers 28, 30, 34 et 38 « après mise à jour », **hors ces tests-là**, pas la suite entière.
- **Contraste du texte du badge** : `success` (3,37:1) et `warning` (3,57:1) **en clair** sont sous les 4,5:1 d'un texte de 11 px ; en sombre les 7 couleurs sont à 7,6:1 ou plus. Ces paires viennent de `--app-color-on-success` et `--app-color-on-warning`, familles du design system générées par `npm run themes` (hors périmètre), les mêmes que celles du bouton `success` / `warning` rempli. axe ne le détecte que pour un contenu d'**au moins 2 caractères** (violation) ; avec 1 caractère, c'est un `incomplete`. Le Playground réglé en clair sur `success` ou `warning` avec « 12 » ou « 99+ » **sera donc signalé** par le panneau « Accessibility » de Storybook, de même que tout badge désactivé à texte long (2,03:1, composant inactif : exempté par WCAG 1.4.3). Les 6 stories livrées n'ont aucun texte long sur `success` ou `warning`, d'où 0 violation (critère 14). Corriger les jetons du design system relève d'une autre issue ; le critère 20 garde un contrôle à l'œil.
- **Limite des classes : attribut statique et thèmes du design system** : `[matBadge].<classe>` ne cible que `matBadge="…"` écrit tel quel ; `[matBadge]="n"` et `matBadge="{{n}}"` (la forme courante pour un compteur dynamique) ne reçoivent **pas** la couleur (mesuré : badge rouge). C'est la limite connue de la règle `material-angular-selecteurs.md` (option 4) déjà acceptée pour `[matButton]` ; la seule alternative (`.mat-badge.<classe>`) est un sélecteur interne, **dernier recours soumis à l'accord de l'utilisateur** : non retenu ici, à décider à part si l'on veut couvrir les badges liés. Contournement pour un intégrateur : poser une classe locale avec `mat.badge-overrides` (comme la page du catalogue). Même chose sous un thème Material (critère 12). Les stories écrivent donc `matBadge` en attribut statique et le disent dans leur JSDoc.
- **Classe de couleur sur un bouton (contrôle `host`)** : `button.scss` et `badge.scss` partagent les noms `secondary`, `tertiary`, `success`, `info`, `warning` : `class="secondary"` sur `<button matButton="tonal" matBadge="4">` colore le badge **et** le bouton (conteneur tonal de la même famille ; lu dans `button.scss`, `[matButton].<classe>`, non mesuré). Sans conséquence sur les critères (le fond du badge se lit sur le badge), mais le rendu du Playground en `host: 'button'` n'est donc pas « un bouton neutre avec un badge coloré » ; à juger à l'œil (critère 20). Le contraste entre le badge et le fond tonal du même bouton (non-texte, WCAG 1.4.11) n'est pas contrôlé par axe.
- **axe `label-content-name-mismatch` sur un bouton badgé (tour 4)** : pour un bouton qui a un `aria-label`, axe 4.14.1 compare ce nom au **texte visible** du bouton, et lit celui-ci comme le libellé suivi du badge **sans espace** (« Messages8 » ; le badge est un `span aria-hidden`, que cette règle ne neutralise pas). Mesuré sur un prototype jetable (Material 22.3.0, axe-core 4.14.1, Chrome 159, polices d'icônes chargées, Design system clair et sombre) :

  | Noms essayés pour les 4 boutons de `Positions` | Violations `label-content-name-mismatch` |
  |---|---|
  | `aria-label="Messages, au-dessus, après"`… (spec jusqu'au tour 3) | **4** (les 4 boutons), clair et sombre ; en plus **4** sur le bouton du Playground (`host: 'button'`, `aria-label="Messages"` : par défaut, avec description, désactivé, `99+`) |
  | `aria-label="Messages 8, au-dessus, après"`… | **4** (« Messages 8 » ne contient pas « Messages8 ») |
  | `aria-label="Messages8, au-dessus, après"`… | 0 sur `Positions`, mais le nom est illisible pour un lecteur d'écran, et le bouton du Playground échoue encore |
  | **sans `aria-label`, libellé visible « Messages, au-dessus, après »…** (retenu) | **0**, clair et sombre (10 boutons analysés : les 4 de `Positions`, le bouton icône de `Content`, les 5 variantes du Playground avec `host: 'button'`) |

  Le nom accessible est alors celui d'avant (« Messages, au-dessus, après »… lu dans l'arbre d'accessibilité de Chrome ; « Messages » pour le Playground), la description « Dont 1 non lu » reste exposée, et les noms des autres hôtes (icônes, bouton icône « 3 messages ») ne changent pas et ne donnent aucune violation. Le seul résultat `incomplete` du prototype est `color-contrast` (non compté, critère 14). **Les tests d'acceptation `src/tests/acceptance/40-badge-stories/` écrits au tour précédent (commit `0f8ac37`) doivent être ajustés par le bot tests à ces noms** : AC7 et AC8 (les quatre lignes `<button … aria-label="Messages, …">Messages</button>` de `Positions` deviennent `<button … matBadgeOverlap="false">Messages, …</button>`), AC4 et AC5 (le code du Playground pour `host: 'button'` n'a plus `aria-label="Messages"` : constante `BOUTON` et test « `aria-label="Messages"` en dernier »), AC14 (la story `positions` doit passer à 0 violation) ; AC6, AC7 et AC9 : les sondes `mesurerHote` et `hotesDeBadge` identifient un hôte par son **attribut** `aria-label`, ce que les boutons n'ont plus : elles doivent lire le nom accessible calculé (arbre d'accessibilité de Chrome) ou le libellé visible du bouton ; le `play` de `Positions` (critère 13) retrouve les boutons par `getByRole('button', { name })`, sans changement.
- **Mesures du prototype** : le prototype de la spec ne montrait qu'un bouton (`above after`, sans recouvrement) ; les bords des 4 boutons de `Positions`, du contrôle `host`, et la lecture du badge dans leur `play` n'ont **pas** été mesurés (critères 9 et 13). axe, en revanche, a été mesuré sur les quatre boutons de `Positions` et sur les variantes du bouton du Playground (voir le risque suivant : 0 violation). L'analyse du CSS de Material (« Hôte `button` ») laisse attendre que les bords passent ; les critères 9 et 13 le tranchent.
- **Décision `disabled-state-*` non confrontée à Figma** : rien n'indique que Figma colore le badge désactivé comme la classe ; si le design veut un gris unique, retirer 2 jetons par classe et ajuster le critère 11.
- **Taille du bundle** : +2,55 kB mesurés sur `main` à `9a916f6` (`styles` 108,19 → 110,74 kB, `Initial total` 835,85 → 838,40 kB), car la liste `:is()` des thèmes précède chacune des 6 règles. Marge d'environ 31,6 kB avant les 870 kB du critère 18 (41,6 kB avant l'avertissement à 880 kB). Le dev peut réduire cette taille ; le critère 18 tranche.
- **Documentation devenue inexacte** (non testée, hors liste du critère 17 sauf mise à jour facultative) : `docs/ajouter-un-composant.md` (§5, « pas de classe globale, elles toucheraient tous les composants »), `docs/themes-et-styles.md` (liste des feuilles de `material-angular/`), `docs/fonctionnel.md` (ligne Badge), `CLAUDE.md` (« bundle initial ≈ 825,28 kB, marge 54,72 kB » : `main` pèse déjà 835,85 kB depuis #38, soit une marge de 44,15 kB, et 838,40 kB avec le badge, soit 41,60 kB). À mettre à jour dans la même PR si le dev le juge utile.
- **Tests de rendu dépendants de Chrome** : sans Chrome, ils sont « skipped » ; le critère 20 est le repli manuel. Les PNG de page ne sont pas toujours déterministes (critère 18) : l'instantané de styles calculés fait foi.
- **Montée de version de Material ou de Storybook** : rendu, jetons et comportements mesurés avec Material 22.3.0, Storybook 11.0.3 et axe-core 4.14.1 ; les critères 6 à 11 détecteraient un changement (notamment un `medium` et un `large` qui divergeraient, ou une description exposée sur un hôte non focalisable).

## Questions ouvertes

_(aucune)_
