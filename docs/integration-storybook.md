# Intégration des composants dans Storybook

> **Document de contexte, à tenir à jour à chaque nouvelle intégration** (procédure en fin de page). Il est écrit pour être donné tel quel à une nouvelle session de Claude Code : il doit suffire, avec `CLAUDE.md` et les règles `.claude/rules/`, pour intégrer le composant suivant dans les règles, en prenant pour modèle ceux qui le sont déjà.
> Dernière mise à jour : 2026-12-21, après la livraison de #47 (indicateur circulaire), #53 (bouton radio), #44 (bouton bascule), #45 (icône), #49 (champ de saisie), #54 (curseur), #52 (chips), #60 (onglets), #61 (carte), #62 (séparateur), #57 (barre d’outils) et #63 (liste), intégrés à la main par sous-agents (sans spec ni tests d'acceptation de la factory). **Livrés : 20 composants sur 38 pages. Restent : 18 issues** (tableau de la section 6).

## 1. Objectif

Le catalogue compte 35 pages de composants Angular Material 22. Storybook doit en couvrir autant : un fichier de stories par composant, avec un Playground, les exemples de la page du catalogue, les couleurs du design system et le code d'intégration copiable. Le menu et l'Introduction de Storybook reprennent l'arborescence du catalogue.

Il y a **une issue GitHub par composant** (titre « Ajouter les stories de … »), rédigée avec le skill `/issue-stories`. Elles sont créées. L'intégration se fait soit à la main, soit par la factory (section 3) ; dans les deux cas, ce document donne les règles.

## 2. État d'avancement

### Déjà livré (les modèles à imiter)

| Composant ou chantier | Issue | Fichiers | Ce qu'il apprend |
|---|---|---|---|
| Bouton, FAB, bouton icône | stories initiales | `bouton.stories.ts`, `fab.stories.ts`, `bouton-icone.stories.ts`, `src/styles/material-angular/{button,fab,icon-button}.scss` | Modèle d'origine : Playground, `Sizes`, `Colors`, code littéral, classes de couleur globales |
| Interrupteur | [#30](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/30) | `interrupteur.stories.ts` | Composant de formulaire : `Playground`, `Colors`, `States`, `Variants`, `Disabled`, `Options`, `SquareShape`, tests `play` avec `userEvent` |
| Case à cocher | [#34](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/34) | `case-a-cocher.stories.ts` | Idem, plus la story `Nested` (cases imbriquées) |
| Couleurs de l'interrupteur et de la case | [#38](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/38) | `slide-toggle.scss`, `checkbox.scss` | Principe des sept couleurs par classes globales |
| Badge | [#40](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/40) | `badge.stories.ts`, `badge.scss` | Directive (`matBadge`), contrôle `state`, stories `Sizes`, `Positions`, `Colors`, `States`, `Content`, hôtes multiples |
| Bannière « Non comparé à Figma » | [#43](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/43) | `.storybook/docs-container.ts` | Le tag `non-compare-figma` affiche la bannière dans la page Docs |
| Barre de progression | [#46](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/46) | `barre-progression.stories.ts`, `progress-bar.scss` | **Modèle le plus récent et le plus complet** : sélecteur d'élément, ARIA mesuré, valeurs limites, nom accessible |
| Indicateur circulaire | [#47](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/47) | `indicateur-circulaire.stories.ts`, `progress-spinner.scss` | Sélecteur d'élément (`mat-progress-spinner`), jeton unique `active-indicator-color` posé directement (pas de mixin dans `_roles.scss`), `diameter` et `strokeWidth` en contrôles, `Colors` en grille de 4 colonnes |
| Bouton radio | [#53](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/53) | `bouton-radio.stories.ts`, `radio.scss` | Composant de formulaire à groupe : classe sur `mat-radio-group` **ou** `mat-radio-button`, `play` clic, flèches et états désactivés, classe modificatrice `mat-radio-group.vertical` (remplace `style="display: flex…"`), mixin local `-selected` sur table `$roles` (le mixin `roles.radio()` ne couvre pas `success`, `info`, `warning`) |
| Bouton bascule | [#44](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/44) | `bouton-bascule.stories.ts`, `button-toggle.scss` | Défaut Material = `secondary` (sans classe, contrôle `color` à `secondary` par défaut) ; `primary` en fond plein, les autres en conteneur ; réutilise `roles.button-toggle($fond, $texte)` (qui prend des valeurs) via une table `$roles` ; `play` clavier (flèches envoyées avec `keyCode`) et désactivé focalisable |
| Icône | [#45](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/45) | `icone.stories.ts`, `icon.scss` | **Premier cas à valeur `default`** (couleur héritée, sans classe, `primary` reçoit sa classe) ; `mat-icon.<couleur>:not([matBadge])` pour ne pas colorer l'hôte d'un badge ; classes modificatrices `size-*`, `filled`, `weight-*`, `optical-size-*` (variables CSS `--icon-fill`, `--icon-weight`, `--icon-optical-size` lues par une seule déclaration `font-variation-settings`), tailles hors couche (Material pose `width`/`height` sans couche) ; police Material Symbols détectée par Material 22 depuis `preview-head.html` |
| Champ de saisie | [#49](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/49) | `champ-saisie.stories.ts`, `form-field.scss` | Deux apparences (`outline`, `fill`) : une même classe sur `mat-form-field` pose les jetons `outlined-*` et `filled-*` ; mixin local `-form-field` sur table `$roles` (couleur, conteneur, texte sur conteneur), car `roles.form-field()` ne couvre pas `success`, `info`, `warning` et ne pose que le contour ; Playground à 12 contrôles ; `play` sur `aria-required`, `mat-error` et `aria-describedby` (Material ne pose pas `aria-invalid` sur un champ obligatoire encore vide) ; libellé vide : `aria-label` |
| Curseur | [#54](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/54) | `curseur.stories.ts`, `slider.scss` | Défaut Material = `primary` (sans classe) ; mixin local `-colors` sur table `$roles`, mêmes 11 jetons que `roles.slider()` ; un ou deux `input matSliderThumb` (plage) avec nom accessible par poignée ; `play` par `input.value` + événements `input` / `change` (les flèches ne se testent pas : voir § 7) ; piste active, poignée, étiquette et graduations mesurées |
| Chips | [#52](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/52) | `chips.stories.ts`, `chips.scss` | Défaut Material `secondary` (sans classe) ; classe posée sur **`mat-chip-option`** (pas sur `mat-chip-listbox`) ; seul l'état sélectionné est coloré ; mixin local sur table `$roles` avec les 4 jetons de `roles.chips()` (qui lit `--mat-sys-$role-container` : pas de `success`, `info`, `warning`) ; `play` listbox (`aria-selected`, `aria-disabled`), grille et chip modifiable ; `escapeText` pour un libellé libre en contenu |
| Onglets | [#60](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/60) | `onglets.stories.ts`, `tabs.scss` | Défaut `primary` (sans classe) ; `mat-tab-group.<c>` et `[mat-tab-nav-bar].<c>` ; réutilise `roles.tabs($couleur)` tel quel (couvre les six) ; seul l'indicateur est `primary`, le libellé actif reste `on-surface` ; Playground à 10 contrôles ; `play` ARIA (`tablist`, `tab`, `tabpanel`, `aria-controls`) et clavier (`keyCode`) |
| Carte | [#61](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/61) | `carte.stories.ts`, `card.scss` | Défaut neutre → valeur `default` ; seule l'apparence `filled` change de fond (`raised` et `outlined` : texte seul, comme l'issue et `roles.card()`) ; mixin local `-card` sur table `$roles` (`roles.card()` lit `--mat-sys-$role-container` : pas de `success`, `info`, `warning`) ; pas de sélecteur `[appearance='filled']` (attribut absent si `[appearance]` est lié) ; `play` sur l'ARIA et la position des actions |
| Séparateur | [#62](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/62) | `separateur.stories.ts`, `divider.scss` | Défaut neutre → valeur `default` ; réutilise `roles.divider($couleur)` tel quel via une table `$roles` ; **une classe de couleur passe le trait de 1 px à 2 px** (comportement de la page et de l'issue, à confirmer par le mainteneur) ; séparateur vertical : `align-items: stretch` sur la ligne flex de la démo, sans `style` sur le composant ; id de story avec accent |
| Barre d’outils | [#57](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/57) | `barre-outils.stories.ts`, `toolbar.scss` | Défaut neutre → `default` ; **`primary` en fond plein, les six autres en conteneur** (décision du pilote, suit la page et le bouton bascule) ; réutilise `roles.toolbar($fond, $texte)` via une table `$roles` ; contrôle `variant` (`simple`, `avec actions`, `plusieurs lignes`) ; `styles` du `render` pour l'espace flexible ; les boutons icônes d'une barre colorée suivent son texte (`icon-button-icon-color` posé sur la barre, voir § 7) |
| Liste | [#63](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/63) | `liste.stories.ts`, `list.scss` | Quatre éléments (`mat-list`, `mat-action-list`, `mat-selection-list`, `mat-nav-list`) ; défaut neutre → `default` ; mixin local sur table `$roles` (pas de `roles.list`), jetons des classes `.liste-tertiaire` et `.perso` de la page, plus `list-item-selected-container-color` (ajout au-delà de l'issue, à valider) ; contrôles propres à un type masqués par `if: { arg: 'type', eq }` ; `play` ARIA et clavier (`KeyboardEvent` avec `keyCode`) |
| Fondations (Couleurs, Typographie, Formes et espacements) | | `fondations-*.stories.ts` | Rendent les pages de la bibliothèque `@isagri/catalogue-fondations` ; pas un modèle pour les composants |

Chantiers d'outillage : [#28](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/28) (ordre du menu, `storySorts`), [#31](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/31) et PR #42 (skill `/issue-stories`, couleur dans le périmètre).

Chaque livraison est documentée par sa spec `specs/<n>-<slug>.md` (constat mesuré, écarts assumés, critères d'acceptation) et ses tests `src/tests/acceptance/<n>-<slug>/`. **Lire la spec du composant le plus proche avant d'écrire les stories d'un nouveau** : `specs/46-progress-bar-stories.md` (le plus détaillé), `specs/40-badge-stories.md`.

### Ce qui reste

18 composants, un par issue : voir le tableau de la section 6. Aucune issue restante ne porte encore de label `factory:*`.

## 3. Comment le travail s'enchaîne

### Par la factory

Le dépôt est suivi par une « factory » d'agents (`.factory/project.yaml`, `.factory/policy.yaml`, `.github/workflows/factory-guard.yml`). Pour une issue de stories :

1. Le mainteneur pose le label **`factory:intake`** sur l'issue : c'est ce qui la fait entrer dans la boucle. Sans lui, elle n'est pas traitée.
2. Les agents rédigent la spec (`specs/<n>-….md`, PR « docs: add spec for #n »), les tests d'acceptation (`src/tests/acceptance/<n>-…/`), puis le code (branche `factory/<n>-<slug>`, commit `feat: add … stories and color classes`), relu avant fusion. À la fin, l'issue porte `factory:released` et est fermée.
3. Un agent qui bute pose `factory:needs-human` avec une question ; le mainteneur répond (`human:go` / `human:no-go`).

Garde-fous (`factory-guard`) : le code ne touche pas aux tests ni aux specs, les tests ne touchent pas au code. `.github/`, `.factory/`, `tokens/` et `TOKENS-*` ne sont modifiés par personne. Les thèmes `src/styles/themes-*/` sont générés : ne jamais les éditer.

**Règle de session : ne jamais poser un label `factory:*` de sa propre initiative.** Le mainteneur choisit le moment et l'ordre ; il peut demander à Claude de poser `factory:intake` sur un numéro précis, et seulement alors on le fait (vérifier les labels avant, avec `gh issue view <n> --json labels`).

### À la main (hors factory)

Même contenu que l'issue, mêmes règles ; voir la recette (section 4). Passer par `/component-docs` puis `/write-stories` avant d'éditer (consigne de `CLAUDE.md`), puis informer l'utilisateur du skill `/ui-review`.

## 4. Recette : intégrer un composant

Lire d'abord l'issue du composant (`gh issue view <n>`) : elle contient le périmètre, les contrôles du Playground, les stories, les critères et les points à trancher. Elle prime sur cette recette si elle est plus précise ; cette recette dit ce qui ne change jamais.

### 4.1 Fichiers à créer ou modifier

| Fichier | Action |
|---|---|
| `.storybook/stories/<composant>.stories.ts` | **Créer**, nom en kebab-case sans accent (`barre-progression.stories.ts`) |
| `src/styles/material-angular/<composant>.scss` | **Créer** : classes de couleur, mixin `theme()` (4.4) |
| `src/styles.scss` | `@use './styles/material-angular/<composant>' as material-<composant>;` (en tête, avec les autres) et `@include material-<composant>.theme();` dans le bloc `:is(#{$selecteurs-themes-app}) { … }` |
| `.storybook/inventaire.ts` | Renseigner `story` sur la carte du composant (4.7) |
| `.storybook/main.ts` (`storySorts`) | Normalement **rien** : tous les composants y sont déjà, dans l'ordre du catalogue |
| `docs/integration-storybook.md` | Mettre à jour ce document (section 8) |

Ne pas modifier la page du catalogue (`src/app/pages/composants/<id>/`) : ses classes de couleur locales (`.secondaire`, `.perso`…) restent. Seule exception décidée : la page de la liste déroulante (#51, correction de `panelWidth`).

### 4.2 Le fichier de stories

Écriture de référence : `.storybook/stories/barre-progression.stories.ts` (CSF Next de Storybook 11 : `import preview from '../preview'`, `preview.meta({...})`, `meta.story({...})`).

- **Titre obligatoire** `<catégorie>/<composant>` : libellé exact du registre (`src/app/core/catalog/catalog.registry.ts`), avec accents et apostrophe typographique `’`. Une seule famille existe : « Boutons ». Règle : `.claude/rules/storybook-arborescence.md`.
- **Meta** : `component` (la classe Material, même pour un composant sans classe d'hôte), `tags: ['autodocs', 'non-compare-figma']`, `decorators: [moduleMetadata({ imports: [...] })]`, `parameters: { layout: 'centered', controls: { include: [...] } }`, avec `include` **aligné sur les `argTypes` du Playground**.
- **Playground** : les contrôles sont les entrées publiques que la page utilise. `docs.source.transform` et `render` appellent **la même fonction** qui construit le HTML. Un contrôle qui porte le nom d'une entrée Material (`color`, `mode`, `value`…) a `table: { category: '' }`.
- **Stories** : une par section de la page du catalogue (`Modes`, `Sizes`, `States`…), dans l'ordre de la page, `Colors` selon l'issue.
- **Code d'intégration** (règle `.claude/rules/storybook-code-integration.md`) : jamais dans le canvas ; « Show code » de la page Docs. Template généré (`.map()`) : `docs.source.code` en **littéral**, avec le commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS ».
- **Tests `play`** : on vérifie le rôle, le nom accessible et les attributs ARIA que Material pose réellement (les relever dans le DOM rendu, ne pas les deviner), pas les classes internes. Un nom accessible visible ou posé par `aria-label` est obligatoire quand Material n'en donne pas.
- **Aucun `style="…"` sur une balise de composant** (élément `mat-*` ou hôte de directive). Quand un exemple du catalogue force un style inline (`font-variation-settings` de l'icône, `font-size`/`width`/`height`, `display: flex` d'un groupe…), on écrit l'équivalent dans la feuille SCSS du composant (`src/styles/material-angular/<composant>.scss`) sous forme de **classe modificatrice scopée par l'élément** (`mat-icon.filled`, `mat-icon.size-48`), dans `@layer material-angular`, exposée par `theme()`, jetons d'abord (règle des sélecteurs), sinon propriété CSS standard sur l'élément public. Le Playground et le code d'intégration n'écrivent alors que la classe. Les `style` des `<div>` et `<span>` de mise en page autour des exemples (grille, espacement, largeur) ne sont pas concernés. Même portée que les classes de couleur : dans le `theme()` du composant, donc sous les thèmes du design system seulement, comme les tailles de bouton (`class="small | large"` dans `button.scss`).
- **Ne rien importer de `src/app/`** dans `.storybook/` (règle d'arborescence). Les libellés français (paginateur, étapes, calendrier) sont donc **redéclarés** dans les stories, avec le commentaire « garder aligné sur `src/app/core/i18n/intl-fr.ts` ».
- Ne pas retirer `component` de la meta malgré l'alerte « Incomplete snippet » (acceptée, expliquée dans la règle de code d'intégration). Pas de `tags: ['!autodocs']` sur le Playground.

### 4.3 Les sept couleurs

Chaque composant reçoit, par une feuille globale, la couleur du design system :

- **Sept couleurs** : `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`. Le contrôle `color` du Playground et une story `Colors` (code littéral) les montrent.
- **Le défaut de Material reste sans classe.** Le chercher dans `node_modules/@angular/material/<composant>/_m3-<composant>.scss` (il vaut souvent `primary`, mais aussi `secondary`, `error` ou un neutre `surface`). Quand le défaut n'est pas l'une des sept, le contrôle a une valeur `default` (sans classe) et `primary` reçoit sa classe.
- `secondary`, `tertiary`, `error` lisent `--mat-sys-*` ; `success`, `info`, `warning` lisent `--app-color-*` (valeur et conteneur : `--app-color-<c>`, `--app-color-<c>-container`).
- Les classes ne s'appliquent **qu'aux thèmes du design system** (`html.theme-app*`, `html.theme-importe`). Sous une palette Material (`azur`…), elles n'ont aucun effet : c'est voulu, comme pour `button.scss`.
- Hors périmètre : familles `--app-color-*` détectées automatiquement (classe `perso`, `ColorFamilyScope`) et refonte de la page.
- **Seule exception** : la grille (#64), sans aucune couleur (preuve dans l'issue).

### 4.4 La feuille de couleur `src/styles/material-angular/<composant>.scss`

Modèle : `progress-bar.scss` (sélecteur d'élément), `badge.scss` (directive), `button.scss`.

- **Jetons uniquement** : `mat.<composant>-overrides((…))`, noms validés à la compilation, valeurs `var(--mat-sys-…)` ou `var(--app-color-…)`. Réutiliser le mixin du composant dans `src/styles/_roles.scss` quand il existe (`checkbox`, `radio`, `slide-toggle`, `slider`, `chips`, `card`, `form-field`, `stepper`, `badge`, `toolbar`, `progress-bar`, `tabs`, `ripple`, `divider`, `button-toggle`, `button`, `menu`, `snack-bar`, `datepicker`, `timepicker`) : regarder sa signature et ce que la page du catalogue lui passe pour chaque rôle. Sinon, reprendre les jetons des classes locales de la page.
- **Jamais** de classe interne (`.mat-mdc-*`, `.mdc-*`), de `::ng-deep` ni de `[class*="mat-"]`. Ordre de préférence : jetons, API publique (élément, attribut de directive, `panelClass`), pseudo-classes et ARIA, classe du projet **scopée par l'élément ou l'attribut du composant** (`mat-progress-bar.secondary`, jamais `.secondary` seul), dernier recours seulement après accord. Règle : `.claude/rules/material-angular-selecteurs.md`. Si seul le dernier recours marche : **s'arrêter et poser la question**.
- Règles dans `@layer material-angular` (une surcharge locale hors couche garde la main), exposées par un mixin `theme()`.
- Couleurs uniquement par variables du thème, jamais en dur.
- `color="…"` est **M2 uniquement** : sans effet en M3. Les classes se posent par `class`.

### 4.5 Composants à overlay (menu, listes, sélecteurs, dialogue, infobulle…)

- Le panneau s'ouvre hors du canvas : les tests `play` ouvrent le panneau et le cherchent dans `document.body` (pas dans `canvas`).
- La classe de couleur atteint le panneau par l'API publique : `panelClass` (liste déroulante, dialogue, feuille du bas, sélecteur de date, snackbar), `class` de `mat-menu` et de `mat-autocomplete`, `matTooltipClass`. Le sélecteur exact (par exemple `[role='menu'].<couleur>`, `.<couleur> > mat-dialog-container`) est à **confirmer au rendu** avant de l'écrire.
- Services sans composant (`MatDialog`, `MatBottomSheet`, `MatSnackBar`) et directives (`MatSort`, `MatTooltip`) : `component` de la meta avec un repli décidé à la spec ; les stories ouvrent le service depuis un bouton de démonstration.
- Menus latéraux `over` et `push` : **fermés au chargement** (piège de focus).

### 4.6 Fournisseurs et données

Composants qui en demandent : sélecteur de date (`provideNativeDateAdapter()`, `MAT_DATE_LOCALE` `fr-FR`, `MatDatepickerIntl` français), paginateur (`MatPaginatorIntl`), étapes (`MatStepperIntl`), tableau (`LOCALE_ID` `fr` pour les prix en EUR). Les mettre dans la meta (`applicationConfig` ou `moduleMetadata`).

### 4.7 L'inventaire de l'Introduction

`.storybook/inventaire.ts` : renseigner `story` sur la carte du composant avec l'id de la story d'ouverture (`<titre-en-kebab>--playground`, par exemple `boutons-et-indicateurs-barre-de-progression--playground`). **Ne pas deviner l'id** : le lire dans `npx storybook tools docs list` ou dans `http://localhost:6006/index.json`. Les compteurs de la page sont calculés. Contrôler ensuite `http://localhost:6006/?path=/docs/introduction--docs` : la carte est cliquable (badge « Stories ») et ouvre la bonne page Docs.

### 4.8 Bannière « Non comparé à Figma »

Ces stories se basent **sur le catalogue uniquement, jamais sur Figma**. Le tag `non-compare-figma` dans la meta fait afficher la bannière dans la page Docs (`docs-container.ts`, `role="note"`, jetons `--mat-sys-*`). Le jour où le composant est comparé à Figma : retirer le tag. Chaque issue porte la mention « ⚠️ Non comparé à Figma ». N'utiliser Figma que sur demande explicite.

## 5. Vérifier

| Contrôle | Commande |
|---|---|
| Build, lint, tests unitaires | `ng build`, `ng lint`, `ng test --watch=false` |
| Erreurs console, toutes les pages | `npm run a11y -- --console` (ne pas lancer axe-core partout) |
| Storybook en dev | `npm run storybook` (http://localhost:6006) |
| Build Storybook | `npm run build-storybook` (produit `storybook-static/`) |
| Ce que voient les outils d'IA | `npx storybook tools docs list`, `npx storybook tools docs show-story --storyId <id>` (doit renvoyer le HTML des stories `Colors`, `Sizes` et à template écrit à la main ; le Playground renvoie un `NgComponentOutlet`, limite connue) |
| Tests d'acceptation d'une issue | `npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/<n>-<slug>` |

Contrôles visuels : thème Design system **clair et sombre** (`iframe.html?id=<id>&viewMode=story&globals=theme:app;scheme:dark`), puis un thème Material (`theme:azur`) pour constater que les classes n'ont aucun effet. « Show code » de chaque story doit afficher du HTML lisible, sans `NgComponentOutlet` ; le tableau de contrôles ne liste aucune propriété interne. Informer l'utilisateur du skill `/ui-review`.

## 6. Issues restantes, dans l'ordre conseillé

L'ordre va du plus simple au plus risqué : les composants simples valident la méthode (couleurs, `Colors`, `play`) avant les cas à overlay et ceux qui peuvent bloquer. Pour chaque issue : lien, état du label factory, composant et titre Storybook, points d'attention. Toutes portent `enhancement` ; **aucune n'a de label `factory:*` à ce jour**. Les issues #47, #53, #44, #45, #49, #54, #52, #60, #61, #62, #57 et #63 ont été intégrées sans factory et restent ouvertes tant que le mainteneur n'a pas validé et fermé.

Légende de l'état : `à faire` (pas de label factory), `factory` (`factory:intake` posé, en cours), `livré` (fermée, `factory:released` ; la ligne passe alors à la section 2).

| # | Issue | État | Composant (titre Storybook) | Lot | Points d'attention |
|---|---|---|---|---|---|
| 1 | [#64](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/64) | à faire | Grille (`Mise en page/Grille`) | Intermédiaire | `MatGridList` ; **seule exception : aucune classe de couleur** (preuve dans l'issue) ; sélecteurs d'élément à la place des classes internes `.mat-grid-tile-header/footer` de la page |
| 2 | [#66](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/66) | à faire | Étapes (`Mise en page/Étapes`) | Intermédiaire | `MatStepper` ; défaut `primary` ; pastilles sélectionnée, terminée, modifiable et trait de liaison (`roles.stepper`) ; `MatStepperIntl` français **redéclaré** |
| 3 | [#72](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/72) | à faire | Tableau (`Données/Tableau`) | Intermédiaire | `MatTable` ; `LOCALE_ID` `fr` dans la meta ; classe sur `table[mat-table]` (fond, en-tête, texte des lignes, jetons `*-container`) ; ne pas reprendre `mat-row`, `mat-cell`, `.mat-column-reference` de la page |
| 4 | [#73](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/73) | à faire | Tri (`Données/Tri`) | Intermédiaire | `MatSort` (directive ; repli `MatSortHeader`) ; seul jeton de couleur : `arrow-color`, classe posée sur chaque `<th mat-sort-header>` ; état de tri et fonction `trier` repris de la page (Material ne trie pas) |
| 5 | [#48](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/48) | à faire | Ripple (`Boutons et indicateurs/Ripple`) | Intermédiaire | `MatRipple` (`@angular/material/core`, jetons `core/ripple/_m3-ripple.scss`) ; défaut neutre → `default` + 7 classes ; `matRippleColor` l'emporte sur le jeton ; pas d'ARIA : `play` limité à ce que la page pose |
| 6 | [#70](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/70) | à faire | Snackbar (`Popups et modales/Snackbar`) | Overlay | `MatSnackBar` (service) ; `panelClass` posé sur l'hôte `mat-snack-bar-container` → `mat-snack-bar-container.<couleur>` (cas le plus propre) ; défaut `inverse-surface` ; **à vérifier** : icône du composant personnalisé (police Material Symbols) |
| 7 | [#71](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/71) | à faire | Infobulle (`Popups et modales/Infobulle`) | Overlay | `MatTooltip` (directive) ; classe via `matTooltipClass` ; `mat-tooltip-component .<couleur>` **à confirmer** ; défaut `inverse-surface` ; `role="tooltip"` vient de l'`AriaDescriber` du CDK |
| 8 | [#68](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/68) | à faire | Boîte de dialogue (`Popups et modales/Boîte de dialogue`) | Overlay | `MatDialog` (service ; repli à décider à la spec) ; `panelClass` ; `.<couleur> > mat-dialog-container` **à confirmer** ; défaut surface |
| 9 | [#69](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/69) | à faire | Feuille du bas (`Popups et modales/Feuille du bas`) | Overlay | `MatBottomSheet` (service) ; `panelClass` ; `.<couleur> > mat-bottom-sheet-container` **à confirmer** ; pas de `role` posé par défaut (tests par le contenu) |
| 10 | [#59](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/59) | à faire | Menu (`Navigation/Menu`) | Overlay | `MatMenu` ; classe via `class` de `mat-menu` (alias de `panelClass`) ; `[role='menu'].<couleur>` **à confirmer** ; défaut neutre |
| 11 | [#50](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/50) | à faire | Autocomplétion (`Formulaires/Autocomplétion`) | Overlay | `MatAutocomplete` ; classe via `class` de `mat-autocomplete` ; `[role='listbox'].<couleur>` **à confirmer** ; défaut neutre → `default` + 7 classes |
| 12 | [#51](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/51) | à faire | Liste déroulante (`Formulaires/Liste déroulante`) | Overlay | `MatSelect`, `panelClass` ; **corrige aussi le catalogue** : l'exemple « Panneau à largeur du contenu » utilise `panelWidth="auto"` (= largeur du champ en Material 22), à remplacer par `[panelWidth]="null"` dans la page, le snippet et la story, avec un test de largeur |
| 13 | [#55](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/55) | à faire | Sélecteur de date (`Formulaires/Sélecteur de date`) | Overlay | `MatDatepicker` ; fournisseurs de 4.6 ; classe via `panelClass` sur `mat-calendar` ; défaut `primary` |
| 14 | [#58](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/58) | à faire | Menu latéral (`Navigation/Menu latéral`) | Overlay | `MatSidenav` ; `over` et `push` **fermés au chargement** ; couleur via les jetons de l'exemple « Menu teinté », classe sur `mat-sidenav-container` ; **à vérifier** : nom du jeton `--mat-sidenav-container-width` ; défaut neutre |
| 15 | [#65](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/65) | à faire | Panneau extensible (`Mise en page/Panneau extensible`) | Lisibilité | `MatExpansionPanel` ; défaut `surface` → `default` ; `primary` colore en `primary-container` ; **lisibilité du texte d'en-tête désactivé (38 %) à vérifier** ; `multi` et `displayMode` couverts par les stories, pas par le Playground |
| 16 | [#67](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/67) | à faire | Arbre (`Mise en page/Arbre`) | Lisibilité | `MatTree` ; défaut `surface` → `default` ; fond et texte des nœuds ; Playground à un seul contrôle (`matTreeNodePaddingIndent`) ; **lisibilité des boutons de bascule à vérifier** |
| 17 | [#74](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/74) | à faire | Pagination (`Données/Pagination`) | Lisibilité | `MatPaginator` ; `MatPaginatorIntl` français **redéclaré** ; la liste des tailles (`mat-select`) est en overlay et garde les couleurs du thème ; **lisibilité du champ de taille et contraste des icônes désactivées à vérifier** |
| 18 | [#56](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/56) | à faire | Sélecteur d’heure (`Formulaires/Sélecteur d’heure`) | **Bloquant** | `MatTimepicker` ; **`panelClass` est posé sur le conteneur d'overlay, sans repère public pour scoper un sélecteur** : l'issue demande de s'arrêter et de poser la question avant d'écrire la couleur ; défaut neutre → `default` + 7 classes ; nom accessible du bouton en anglais (hors périmètre) |

### Questions à trancher avant ou pendant les issues concernées

- **Sélecteur de couleur des panneaux en overlay** : #50, #51, #59, #68, #69, #71, et surtout #56. Confirmer le sélecteur au rendu ; sans repère public, s'arrêter et demander (règle de `material-angular-selecteurs.md`).
- **Lisibilité sur conteneurs colorés** : #65, #67, #74.
- **Nom `default`** donné au défaut sans classe quand il n'est pas l'une des sept couleurs : à valider une fois pour toutes (décision de style, premières occurrences : #61, #57, #48).
- **`primary` en fond plein ou en conteneur** pour #44 et #57.
- **À vérifier à la spec** : police Material Symbols dans Storybook (#45, #70) ; `component` d'un service dans la meta (#68, #69, #70, #73) (la question du test clavier du curseur, #54, est tranchée) ; jeton `--mat-sidenav-container-width` (#58).

## 7. Pièges déjà rencontrés

- **`/test-stories` est inutilisable** : `@storybook/addon-vitest` n'est pas installé (`npx storybook skills test-stories` répond « This project cannot run story tests »). Pas de nouvelle dépendance. Les critères « `/test-stories` passe au vert » des issues sont impossibles à la lettre : les `play` et axe sont vérifiés par les tests d'acceptation (`puppeteer-core` + `axe-core`, déjà installés) sur le Storybook construit, et à la main. Les specs livrées l'écrivent comme écart assumé.
- **Budget du bundle initial** : **890,64 kB** mesuré le 2026-12-21 (`npm run build` après #47, #53, #44, #45, #49, #54, #52, #60, #61, #62, #57 et #63 ; avertissement à 880 kB, erreur à 1 MB). Une feuille de couleur ajoute au CSS global : **+1,72 kB** pour la barre de progression, **+5,02 kB** pour la paire indicateur circulaire et bouton radio (→ 847,58 kB), **+3,38 kB** pour la paire bouton bascule et icône (→ 850,96 kB), **+2,45 kB** pour les classes modificatrices (→ 853,41 kB), **+14,39 kB** pour la paire champ de saisie et curseur (→ 867,80 kB) et **+7,18 kB** pour la paire chips et onglets (→ 874,98 kB) et **+3,80 kB** pour la paire carte et séparateur (→ 878,78 kB) et **+11,86 kB** pour la paire barre d'outils et liste (→ 890,64 kB : **l'avertissement à 880 kB s'affiche désormais au build**, de 10,64 kB, accepté) : le coût dépend du nombre de jetons posés. **Décision du mainteneur (2026-12-21) : le sujet du budget est mis en pause.** Il faut tenir pour acquis que le budget montera ; le plafond d'`angular.json` sera relevé si nécessaire et revu une fois tous les composants en place. Les tests d'acceptation de #22 AC3 et AC4 (T ≤ W − 10 kB, soit 870 kB) échouent donc désormais : c'est connu et accepté. Ne pas relever de seuil sans l'accord du mainteneur ; **à surveiller : l'erreur à 1 MB** (18 composants restent). Feuille de route de l'optimisation (factorisation, thèmes différés, seuil) : [optimisation-bundle-design-system.md](optimisation-bundle-design-system.md). Mesurer à chaque livraison. Les chiffres de `CLAUDE.md`, `docs/architecture.md` et `docs/decisions-et-limites.md` § Budget initial sont **vérifiés par des tests d'acceptation** (T, W et marge) : les mettre à jour avec la mesure à chaque livraison.
- **Version de Material** : 22.3.4 (`package.json`, `package-lock.json`) ; `CLAUDE.md` et `docs/` ont été alignés le 2026-12-21. Vérifier les jetons dans `node_modules/@angular/material/`, pas dans la doc.
- **Nom accessible** : une barre de progression sans `aria-label` fait échouer axe (`aria-progressbar-name`). Même réflexe pour tout composant sans nom par défaut : le donner dans chaque exemple.
- **Animations infinies** (barre indéterminée, tampon, requête) : les captures `npm run captures` de ces pages diffèrent d'une exécution à l'autre ; ce n'est pas une régression.
- **`color`** est sans effet en M3 : ne jamais l'utiliser pour les couleurs.
- **Changer un `title` change l'id** de la story : chercher les anciennes références (`inventaire.ts`, MDX) avant de renommer. Un libellé de `storySorts` mal écrit (accent, apostrophe `’`) range l'entrée en fin de niveau, sans erreur.
- **Hôte à liaison dynamique** (`[matButton]="x"`, `[matBadge]`) : l'attribut n'est pas rendu, donc non ciblable en CSS ; un composant à sélecteur d'élément (`mat-progress-bar`) n'a pas ce problème.
- **Une classe de couleur partagée par deux feuilles** colore les deux (un badge posé sur un bouton avec `class="secondary"` colore aussi le bouton) : voir l'écart 8 de `specs/40-badge-stories.md`.
- **Playground apparaît deux fois** dans la page Docs : accepté.
- **`mat-icon` : rôle et ARIA** : Material pose `role="img"` et `aria-hidden="true"` si l'attribut est absent ; le `play` cherche alors l'icône par son texte (`getByText('home')`) ou `getByRole('img', { hidden: true })`. Avec `aria-hidden="false"` et `aria-label`, `getByRole('img', { name })` la trouve (#45).
- **Id de story avec accent** : Storybook garde les accents (`boutons-et-indicateurs-icône--playground`) ; l'encoder (`ic%C3%B4ne`) dans une URL de navigateur, pas dans puppeteer (#45).
- **Police Material Symbols dans Storybook** : Material 22 adopte `material-symbols-outlined` comme jeu par défaut en détectant le lien Google Fonts de `.storybook/preview-head.html` : ne pas le retirer, sinon les icônes s'affichent en texte (#45).
- **Classe de couleur sur un hôte de directive** : `mat-icon.<couleur>` colorerait aussi l'icône hôte d'un `matBadge` (stories du badge) : le sélecteur est `mat-icon.<couleur>:not([matBadge])` (#45). Limite : un `[matBadge]` lié dynamiquement n'est pas rendu en attribut.
- **`userEvent.keyboard('{ArrowRight}')` sans effet sur le groupe de boutons bascule** : Material lit `event.keyCode`, que user-event ne renseigne pas pour les flèches. Dans le `play`, envoyer `new KeyboardEvent('keydown', { key, code, keyCode })` sur l'élément focalisé, puis `waitFor` avant d'asserter (la mise à jour d'`aria-checked` est asynchrone, zoneless). Espace et Entrée passent par `userEvent` (#44).
- **Bouton bascule : ARIA** : choix unique `role="radiogroup"` / `role="radio"` + `aria-checked`, tabindex itinérant (0 sur le sélectionné) ; choix multiple `role="group"` / `role="button"` + `aria-pressed` ; désactivé focalisable `aria-disabled="true"` sans `disabled` (#44). L'apparence `legacy` n'est pas colorée (périmètre de l'issue).
- **Classes modificatrices et `play`** : sous une palette Material (`azur`), les classes de `theme()` n'ont aucun effet : un `play` qui lit la taille ou `font-variation-settings` calculés échoue sous `azur` (#45). **Décision du mainteneur : on laisse** : il est normal que ces classes (couleurs, tailles, axes, `vertical`) soient associées aux thèmes du design system ; sous `azur` elles n'ont aucun effet, y compris la disposition `vertical` du groupe radio (#53). Combiner plusieurs axes de `font-variation-settings` : variables CSS lues par une seule déclaration, sinon la dernière classe écrase les autres (#45).
- **Plusieurs agents en parallèle** : le rechargement à chaud peut détruire le contexte puppeteer d'un autre agent (« Execution context was destroyed ») et `storybook tools docs` imprime « Open-service sync: gap in writer counters » : relancer le script, filtrer avec `grep -v "Open-service"`.
- **Les mixins de `_roles.scss` ne couvrent pas toujours les sept couleurs** : `roles.radio($role)` lit `--mat-sys-$role` et ne sait donc produire ni `success`, `info` ni `warning` (`--app-color-*`). Écrire un mixin local sur une table `$roles` avec les mêmes jetons, comme `radio.scss`, `checkbox.scss` et `progress-bar.scss` (#53). Vérifier la signature du mixin avant de le réutiliser.
- **Classe de couleur sur un groupe ou sur son enfant** : les jetons sont des variables CSS, donc `mat-radio-group.<couleur>` colore ses boutons ; le sélecteur couvre les deux éléments (#53).
- **Contrôle d'une story en ligne de commande** : l'URL `iframe.html?id=…&args=…` refuse les valeurs avec espaces, parenthèses ou balises ; pour ces cas, `__STORYBOOK_ADDONS_CHANNEL__.emit('updateStoryArgs', …)`. L'état d'un `play` se lit par les événements `storyRendered`, `playFunctionThrewException` et `storyRenderPhaseChanged` du même canal (#47, #53).
- **Contrôle numérique vide** (`strokeWidth`) : le contrôle `number` vide donne `undefined` ; la fonction qui construit le HTML l'ignore (#47).
- **Lignes parasites `propertyName*`** dans le tableau de contrôles de la page Docs de l'interrupteur et du bouton radio : déjà présentes avant #53, non expliquées.
- **Contraste de `tertiary` en clair** (`#3CF19A`) : très clair sur fond blanc ; axe ne vérifie pas la bordure d'un cercle de bouton radio. À valider par le design system, pas dans les stories.
- **`.storybook/storybook.lock`** est créé par le serveur de dev, n'est pas ignoré par git : ne jamais le committer.
- **Champ de saisie : ARIA et axe** : Material ne pose pas `aria-invalid` sur un champ obligatoire encore vide (le `play` asserte `aria-required`, le message `mat-error` et `aria-describedby`) ; un champ non obligatoire porte `aria-required="false"` ; `required` n'ajoute pas l'astérisque au nom accessible (`getByRole('textbox', { name: /^Nom/ })`). Un libellé de cellule peut dupliquer le texte d'un indice : `toHaveAccessibleDescription` plutôt que `getByText` (#49).
- **Focus laissé dans un champ `fill` par un `play`** : le libellé focalisé prend le `primary` du design system (clair : `#86a315` sur `#e5e7dc`, contraste 2,31) et axe signale `color-contrast` ; après `blur()`, 0 violation. C'est le défaut de Material, pas une classe de couleur. En `outline` clair, le libellé `tertiary` (`#3CF19A` sur `#FAFAF5`, 1,4:1) échoue aussi : à valider côté design system, comme le contraste de `tertiary` plus haut (#49).
- **Curseur : clavier** : `MatSlider` n'a aucun gestionnaire `keydown`, il laisse les flèches à l'`input type="range"` natif : ni `userEvent.keyboard` ni un `KeyboardEvent` synthétique ne changent la valeur. Les `play` règlent `input.value` puis envoient `input` et `change`, avec `waitFor` (pas un vrai test des flèches : il faudrait des touches de confiance, hors de portée sans `addon-vitest`). Un curseur désactivé garde ses jetons `disabled-*` quelle que soit la classe de couleur : mesurer sur un curseur actif ; les jetons de l'étiquette (`label-container-color`, `label-label-text-color`) se lisent au rendu même quand l'étiquette est masquée (#54).
- **Texte libre dans un gabarit** : en contenu (et non en attribut), `{`, `}` et `@` doivent être des entités (`&#123;`, `&#125;`, `&#64;`) ; un `{` isolé fait échouer la compilation (#52, fonction `escapeText`).
- **Chips** : `mat-chip-set` a `role="presentation"` avec `aria-label` et ses `mat-chip` n'ont aucun rôle ; `mat-chip-listbox` a `role="listbox"`, ses options `role="option"` avec `aria-selected` / `aria-disabled` (absents si `[selectable]="false"`) ; la classe de couleur se pose sur chaque `mat-chip-option`, pas sur le conteneur. Flèches : `KeyboardEvent` avec `keyCode`. Un chip modifiable laissé en édition fait échouer axe (`aria-input-field-name`) : refermer l'édition avant la fin du `play`, et `blur()` du champ `matChipInputFor` pour éviter `color-contrast` (#52).
- **Onglets** : les panneaux inactifs sont vides et `aria-hidden="true"` (`waitFor` après une sélection) ; en barre de navigation, c'est `<nav>` qui porte `role="tablist"`, `<a mat-tab-link>` `role="tab"` et `mat-tab-nav-panel` `role="tabpanel"` ; l'en-tête lit `event.keyCode` ; la couleur du libellé actif change avec une transition d'environ 500 ms (attendre avant de mesurer) ; `mat-tab-group` pose lui-même un `style` (`--mat-tab-*-animation-duration`) sans rapport avec la story ; le contraste du libellé actif `tertiary` en clair est de 1,4:1, comme les autres cas `tertiary` (#60).
- **Texte libre en gabarit : `{{` est évalué même écrit en entités** : Angular décode les entités avant de chercher une interpolation, `&#123;&#123; b &#125;&#125;` serait évalué (un libellé `A {{ b }} x` s'affichait « A x » dans les chips). `escapeText` neutralise d'abord `{{` en `{ {` (carte, chips) (#61, correctif des chips).
- **Carte** : `mat-card` pose des classes internes même sans classe de couleur : le `play` de `Colors` vérifie `not.toHaveClass(<chaque couleur>)` pour `default`, pas l'absence de l'attribut `class`. `updateStoryArgs` en CLI fusionne avec l'état précédent : remettre les args à zéro entre deux mesures (#61).
- **Contraste du texte de bouton `primary` en clair** : le bouton texte `matButton` du design system utilise `--mat-sys-primary` (`#86a315`), 2,1 à 2,8:1 sur les fonds de carte : axe échoue sur `content` et `composition` de la carte en `app` clair (bouton « Annuler »). Défaut du design system, pas d'une classe de la carte : à valider côté design system (#61).
- **Séparateur** : `role="separator"` et `aria-orientation` sur l'hôte, ni `tabindex` ni nom ; `mat-divider-inset` pose `margin-left: 80px` ; un séparateur vertical sans contenu a une hauteur nulle (le faire remplir la ligne par `align-items: stretch` sur le conteneur) ; `divider-width` et `divider-color` passent par `border-top-*` (`border-right-*` en vertical) (#62).
- **Barre d’outils : boutons icônes d'une barre colorée** : Material leur donne `icon-button-icon-color: on-surface-variant`, pensé pour un fond `surface` et indépendant de la barre : sans correction, sur `primary` en sombre ≈ 1,3:1 (icônes presque invisibles) ; axe ne le voit pas (ligatures). Corrigé dans `toolbar.scss` : `mat.icon-button-overrides((icon-color: $texte))` posé sur `mat-toolbar.<couleur>` et hérité par les `matIconButton` qu'elle contient (mesuré au rendu : couleur de l'icône = texte de la barre, contraste 6,0 à 9,2:1 en clair et en sombre, sans effet sous `azur`). Ce n'est pas un problème de palette : les paires fond / texte sont correctes, c'est le jeton du bouton qui ne lit pas la paire. La page du catalogue (`barre-outils.page.ts`) a la même lacune, non corrigée. `mat-toolbar` pose `mat-toolbar-single-row` ou `-multiple-row` : le `play` ne vérifie que les classes du projet ; l'apostrophe `’` d'un titre donne `-d-` dans l'id de story (`navigation-barre-d-outils--playground`).
- **Liste** : `aria-current="page"` est sur l'ancre `<a mat-list-item>`, pas sur l'élément du texte (`closest('a')`) ; `aria-disabled="false"` est posé partout ; les flèches focalisent l'option désactivée (elle ne bascule pas) ; en sélection unique sans coche, l'option sélectionnée lit `list-item-selected-container-color` sans repli : un conteneur coloré la laisserait transparente tant que ce jeton n'est pas posé ; le texte d'un `<a mat-list-item>` est porté par un descendant (mesurer l'élément feuille) ; les contrôles d'un type de liste se masquent par `if: { arg: 'type', eq }` (#63). Ce qui n'est pas coloré : coche ou radio des options, texte de fin, deuxième ligne, pastille d'avatar, états désactivés. **Exception à la règle du style en ligne** : la pastille de l'exemple « Avec avatar » est en `style` sur l'hôte `matListItemAvatar` (décision du mainteneur, #63) : le design system n'a pas de classe d'avatar, « Show code » écrit donc le `style`.
- **Avertissement de budget** : depuis #57 et #63, `npm run build` affiche `bundle initial exceeded maximum budget` (890,64 kB pour 880 kB) ; ce n'est pas une erreur (limite à 1 MB). Accepté par le mainteneur tant que le sujet est en pause. Les tests d'acceptation de documentation et de budget de #22 (AC3, AC4, AC6, AC10 : marge positive, « plus de dépassement de l'avertissement ») échouent donc : connu.
- **Sans la factory, vérifier à la main** : mesurer au rendu la couleur calculée de chaque classe (thème app clair et sombre, puis `azur` sans effet), casser volontairement une assertion de chaque `play` pour prouver qu'il teste quelque chose, axe ciblé sur les stories du composant (la règle `region` ressort sur toutes les pages d'iframe : sans lien avec le composant).

## 8. Mettre à jour ce document

À **chaque livraison** (issue fermée, `factory:released`), dans le même mouvement :

1. Déplacer la ligne de l'issue du tableau de la section 6 vers le tableau de la section 2 (issue, fichiers, ce qu'elle apprend), et renuméroter l'ordre. Mettre à jour les compteurs de l'en-tête (« Livrés : n composants… Restent : n issues »).
2. Mettre à jour la colonne « État » des issues restantes d'après les labels réels : `gh issue list --state all --search "Ajouter les stories" --json number,state,labels`. **GitHub est la source de vérité**, ce tableau est une copie.
3. Reporter dans la section 7 tout piège nouveau mis au jour par la spec de l'issue livrée (`specs/<n>-….md`, rubriques « Constat » et « Écarts assumés »), et le résultat des questions de la section 6 qu'elle a tranchées (sélecteur d'overlay confirmé, nom `default` validé…). Les décisions devenues règles vont dans la recette (section 4).
4. Remesurer le budget du bundle (`npm run build`), noter la valeur en section 7 et reporter T et la marge dans `CLAUDE.md` (ligne « Bundle initial »), `docs/architecture.md` (§ Build et budgets) et `docs/decisions-et-limites.md` (§ Budget initial) : des tests d'acceptation les comparent au build.
5. Si une règle de `.claude/rules/` ou le skill `/issue-stories` change, aligner ce document.
6. Mettre à jour la date de l'en-tête.

## 9. Références

- Règles : `.claude/rules/storybook-arborescence.md` (titres, inventaire, `storySorts`), `.claude/rules/storybook-code-integration.md` (autodocs, Playground, code littéral, `controls.include`), `.claude/rules/material-angular-selecteurs.md` (jetons seulement), `.claude/rules/material-angular-pas-de-style-inline.md` (pas de `style` en ligne sur un composant : classe modificatrice dans sa feuille).
- Skill des issues : `.claude/skills/issue-stories/` (`SKILL.md`, `modele-issue.md`). Variante « sans Figma » : bannière + tag `non-compare-figma`. Le skill pose par défaut `factory:intake` à la création ; les issues de ce chantier ont été créées sans ce label.
- Configuration Storybook : `.storybook/main.ts` (`storySorts`), `.storybook/preview.ts` (thème et mode de la barre d'outils), `.storybook/docs-container.ts` (bannière), `.storybook/inventaire.ts`, `.storybook/stories/introduction.mdx`.
- Catalogue : `src/app/core/catalog/catalog.registry.ts`, pages `src/app/pages/composants/<id>/<id>.page.ts`, `docs/ajouter-un-composant.md`, `docs/themes-et-styles.md`.
- Couleurs : `src/styles/_roles.scss` (mixins par rôle), `src/styles/material-angular/` (une feuille par composant), `src/styles.scss`.
- Catalogue en ligne : <https://ds-m3.isagri-pv.fr/>. Dépôt : <https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular>.
- Liste des issues : `gh issue list --state all --search "Ajouter les stories"` ; texte complet : `gh issue view <n>`.
