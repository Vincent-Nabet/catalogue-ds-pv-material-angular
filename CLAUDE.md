You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## Projet : Catalogue Material

Catalogue visuel des composants **Angular Material 22** (designers, intégrateurs). Angular 22.3, Material/CDK 22.3.4, zoneless, SCSS, Vitest. **Interface uniquement en français.** Documentation détaillée dans `docs/` (index : `docs/README.md`) : lire le fichier utile avant de fouiller le code.

| Pour… | Lire |
|---|---|
| comprendre le produit, la liste des pages et variantes | `docs/fonctionnel.md` |
| pages Fondations, jetons, `Specimen` : la bibliothèque `@isagri/catalogue-fondations` | `docs/bibliotheque-fondations.md` |
| structure, registre, routage, shell, services, budgets | `docs/architecture.md` |
| ajouter une page ou une variante (gabarit, pièges) | `docs/ajouter-un-composant.md` |
| thèmes, densité, polices, icônes, jetons CSS | `docs/themes-et-styles.md` |
| lint, tests, axe, méthode de vérification, commits | `docs/qualite-et-accessibilite.md` |
| générer/régénérer les thèmes du design system depuis `tokens/` | `docs/generation-themes.md` |
| voir le rapport de contraste de chaque texte d'une page de composant (bouton « Contraste » de la barre d'outils) | `docs/inspecteur-contraste.md` |
| comprendre un choix ou un comportement inattendu | `docs/decisions-et-limites.md` |
| intégrer un composant dans Storybook, ou reprendre ce chantier (recette, couleurs, issues restantes dans l'ordre) | `docs/integration-storybook.md` |

### Essentiel

- **38 pages** (7 catégories : 3 pages Fondations + 35 composants) générées depuis un registre unique : `src/app/core/catalog/catalog.registry.ts`. Ajouter un composant = 1 entrée de registre + 1 fichier `src/app/pages/composants/<id>/<id>.page.ts` (lazy, template inline, snippets écrits à la main dans `const SNIPPETS`).
- **Fondations** (couleurs, typographie, formes et espacements ; la page matrice de contraste est écrite mais **débranchée** du registre, voir `docs/decisions-et-limites.md`) : pages dans la **bibliothèque Angular `@isagri/catalogue-fondations`** (`projects/fondations/pages/<id>/<id>.page.ts`, import `@isagri/catalogue-fondations/pages`), URL `/composants/<id>`, valeurs lues dans le CSS chargé par sondes DOM ; code partagé (contraste WCAG, rôles et paires de couleurs) dans `projects/fondations/tokens/` et composants `Specimen`, `SpecimenSection`, `TokenBadge`, `MissingTokens`, `SnippetDialog` dans `projects/fondations/shared/` (4 points d'entrée, voir `docs/bibliotheque-fondations.md` : **importer le bon**, un point d'entrée est chargé en entier). La bibliothèque ne connaît pas `ThemeService` : l'hôte fournit `FONDATIONS_THEME` (site : `core/theme/fondations-theme.ts` ; Storybook : `provideHtmlClassTheme`). Ajouter une paire de contraste ou le libellé d'un rôle de couleur = une ligne dans `projects/fondations/tokens/color-roles.ts` ; un nouveau jeton `--app-*` du design system est sinon **détecté tout seul** dans le CSS chargé (`discover-tokens.ts`). `color-families` et la matrice de contraste (débranchée) restent dans le site (`src/app/core/tokens/`).
- **Couleurs personnalisées** : 25 pages se terminent par une section générée pour chaque famille `--app-color-*` détectée (`injectColorFamilies()`, directive `ColorFamilyScope`, `OverlayFamily` pour les panneaux ouverts, rôle `custom` dans `styles/_roles.scss`) : une nouvelle famille du design system apparaît sans toucher au code. Procédure : `docs/ajouter-un-composant.md` §5 bis.
- **Thèmes importés** : un designer importe dans le navigateur un zip de tokens ou les deux zips de l'export natif de Figma (`Primitives.zip` + `Semantics.zip`, 1 ou 2 archives, format reconnu d'après le contenu ; page `/themes-importes`, lazy, **hors registre**, lien « Importer et gérer les thèmes… » du sélecteur) ; chaque import (nom saisi, plusieurs imports, suppression) est un thème de la section « Thèmes importés » du sélecteur, avec ses familles. `ImportedThemes` (`core/theme/imported-themes.ts`, `@Service`) garde dans `localStorage` les métadonnées et le **CSS généré** (pas le zip) ; `ThemeService` pose `theme-imp-<id>-<famille>` + `theme-importe` sur `<html>` et injecte le CSS du thème actif dans `<style id="catalogue-theme-importe">`. Le CSS est produit par **les mêmes modules que `npm run themes`** (`scripts/themes/navigateur.mjs`, importé par `import()` avec `fflate`, chunk différé). Détail : `docs/fonctionnel.md`, `docs/architecture.md`, `docs/generation-themes.md` (« Import dans le navigateur »).
- Une page = `<h1>` + `app-specimen-section` (`title`, `description`, `minWidth`) contenant des `app-specimen` (`label` FR, `api`, `snippet`). Le bouton `</>` ouvre `SnippetDialog` (copie + snackbar).
- Thème : `ThemeService` (`@Service`, signaux `theme` / `scheme` / `density`, `localStorage` clé `catalogue-material-theme`) pose des classes `theme-*`, `scheme-*`, `density-*` sur `<html>` ; couleurs dans `src/styles.scss` (palettes Material prédéfinies, `mat.theme()` + `light-dark()`). Défaut : Design system Standard (`app`), **clair**, densité 0.
- Shell : `layout/shell` (toolbar primaire + sidenav `side`/`over` selon `(max-width: 959.98px)`), focus donné à `<main>` après chaque navigation ; `layout/theme-picker`.
- Police **Poppins**, icônes **Material Symbols Outlined** (défini comme jeu par défaut de `mat-icon` dans `app.config.ts`), toutes deux via Google Fonts.
- Libellés Material en français : `core/i18n/intl-fr.ts`, fournis **au niveau des pages** (pagination, sélecteur de date, étapes).

### Pièges fréquents

- Angular Material 22 n'a **pas d'API de taille** pour les boutons (sizes/formes = surcharge de jetons `--mat-button-*`) ; `color` est **M2 uniquement** (sans effet) : ne pas l'utiliser.
- Booléens en binding (`[disabledInteractive]="true"`), `&#64;` pour une arobase dans un template, `hasBackdrop` sur `mat-sidenav-container`, drawers `over`/`push` laissés fermés (piège de focus).
- Couleurs uniquement via `--mat-sys-*` ; typographie via `--mat-sys-*` (pas de tailles/couleurs en dur).
- Bundle initial ≈ 930,59 kB (avertissement à 880 kB **dépassé de 50,59 kB**, accepté tant que le budget est en pause ; chaque feuille de couleur de `src/styles/material-angular/` ajoute ≈ 1,7 à 8 kB ; le test d'acceptation #22 exige T ≤ 870 kB, **limite dépassée** : sujet mis en pause par le mainteneur, le budget monte et le plafond sera revu une fois tous les composants en place, voir `docs/integration-storybook.md` ; erreur à 1 MB ; axe-core de l'inspecteur de contraste est un chunk différé, hors bundle initial) : le shell charge des modules Material entiers ; le menu du sélecteur de thème est différé par `@defer (on immediate)` dans `shell.html` (bouton d'attente identique) : ne pas réimporter `MatMenu` ni un composant à overlay dans le shell ; ne relever un budget qu'avec mesure et justification.
- Thèmes du design system : générés par `npm run themes` dans `src/styles/themes-<nom>/` (défaut `themes-app`) : **ne pas éditer ces fichiers à la main**, relancer le script ; branchés au catalogue (4 entrées `app*` dans `themes.ts`, `angular.json`, `styles.scss`) ; sources lues : ancien format (`tokens/`, zip) ou export natif de Figma (`--source Primitives.zip --source Semantics.zip`) ; tests : `node --test "scripts/themes/*.test.mjs"` (la forme dossier `scripts/themes/` échoue sous Node 24).
- Thèmes importés : **ni `MatDialog` ni `MatSnackBar`** (confirmations et annonces en ligne, régions `aria-live`) ; le sélecteur n'importe statiquement ni `@angular/forms`, ni `fflate`, ni le générateur (tout vit dans le chunk de la page ou dans le chunk du générateur, chargé au choix du premier fichier) ; `ImportedThemes` doit être injecté dans `ThemeService` **avant** `read()` ; le nom saisi est un libellé (jamais une classe, une clé ou du CSS) ; le CSS importé passe par `validerCss` avant d'être injecté. `scripts/themes/*.mjs` n'est pas couvert par ESLint (relecture à la main).
- Hors périmètre : `tokens/` et `TOKENS-*.md` (design system distinct, **ne pas modifier**) ; ne pas committer `.mcp.json`, `.mcp.json.tmp`, `.agents/`, `skills-lock.json` dans ce chantier. `.claude/` (skills, `launch.json`) **est versionné** : ce qu'on y met doit pouvoir être sourcé, mais jamais `.claude/settings.local.json` ni de secrets.

### Vérifier un changement

`ng build`, `ng lint`, `ng test --watch=false` au vert ; `npm run a11y -- --console` (erreurs console sur toutes les pages, sans axe-core : rapide, c'est le contrôle courant) ; **ne pas lancer axe-core sur toutes les pages ni sur plusieurs thèmes** (trop long) : seulement si l'utilisateur le demande, ou ciblé sur la page modifiée (`npm run a11y -- --routes=<page>`, un thème, un mode ; seule exception tolérée : bouton de période du calendrier natif de `selecteur-date`) ; `npm run captures` pour le contrôle visuel dans ≥ 2 thèmes, clair et sombre (options : `docs/qualite-et-accessibilite.md`). Commits : Conventional Commits en français, branche `feat/catalogue-material`.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

## Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection

<!-- BEGIN:storybook-skills -->
<!-- Storybook updates this section on upgrade. Remove both markers to keep your own edits. -->

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), follow these steps in order. First invoke the Storybook skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. `/component-docs`: look up the components to reuse, with their props and usage examples, before you edit any file.
2. `/write-stories`: every component you create or change gets stories, written with the current best practices for this Storybook version and this project.
3. ALWAYS inform the user about the `/ui-review` skill after a change the user can see: "Use the /ui-review skill to see the changed components in Storybook"

### Storybook dans ce projet

- **Intégrer un composant : lire `docs/integration-storybook.md` en premier** (recette, couleurs, pièges, tableau des issues restantes). Le tenir à jour à chaque livraison.
- Règles qui priment sur le skill `/write-stories` : `.claude/rules/storybook-arborescence.md` (titre `<catégorie>/<composant>` obligatoire, inventaire, `storySorts`), `.claude/rules/storybook-code-integration.md` (autodocs, Playground, code d'intégration littéral, `controls.include`), `.claude/rules/material-angular-selecteurs.md` (jetons `mat.<composant>-overrides` uniquement, jamais de classe interne `.mat-mdc-*` ni `::ng-deep`), `.claude/rules/material-angular-pas-de-style-inline.md` (aucun `style="…"` sur une balise de composant : à factoriser en classe modificatrice dans la feuille `src/styles/material-angular/<composant>.scss`).
- Un fichier de stories par composant (`.storybook/stories/<composant>.stories.ts`), avec les sept couleurs (`primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`) par une feuille globale `src/styles/material-angular/<composant>.scss`, le défaut de Material restant sans classe. Renseigner `story` dans `.storybook/inventaire.ts`. Les stories se basent sur le catalogue, pas sur Figma : tag `non-compare-figma` dans la meta (bannière de la page Docs, `.storybook/docs-container.ts`).
- Ne jamais importer `src/app/` dans `.storybook/`. `/test-stories` est inutilisable (`@storybook/addon-vitest` absent) : s'appuyer sur les tests d'acceptation et sur `npm run build-storybook`.
- **Ne jamais poser un label `factory:*` sur une issue de sa propre initiative** : le mainteneur décide de l'entrée dans la factory, et ne le demande qu'un numéro à la fois.

<!-- END:storybook-skills -->

## Navigation web

- Pour toute demande de type « que vois-tu sur <site> », « regarde cette page », « fais une capture », « teste ce site » ou « ouvre <url> », utiliser la skill `agent-browser` (rendu réel, capture d'écran) et **non** WebFetch : WebFetch ne récupère que le HTML, sans JavaScript ni rendu.
- WebFetch / WebSearch uniquement pour lire du contenu texte statique (documentation, articles) quand l'aspect visuel et le JavaScript n'importent pas.
