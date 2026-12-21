# Documentation du projet

Catalogue visuel des composants **Angular Material 22**, destiné aux designers et intégrateurs, et outillage de **génération de thèmes** depuis les tokens du design system. Cette documentation décrit le projet assez en détail pour travailler dessus sans relire tout le code.

## Index

### Catalogue (site)

| Fichier | Contenu | À lire quand… |
|---|---|---|
| [fonctionnel.md](fonctionnel.md) | Ce que fait l'application : pages, sélecteur de thème, snippets, liste des composants et variantes couvertes | on doit comprendre le produit ou décider du contenu d'une page |
| [architecture.md](architecture.md) | Arborescence, registre, routage, shell, services, composants partagés, build et budgets | on touche à la structure, au routage ou au shell |
| [ajouter-un-composant.md](ajouter-un-composant.md) | Pas-à-pas pour ajouter une page ou une variante, gabarit, pièges de template | on ajoute ou modifie une page de composant |
| [themes-et-styles.md](themes-et-styles.md) | Thèmes Material, modes, densité, polices, icônes, jetons CSS, styles du shell | on touche aux couleurs, à la typographie ou à `styles.scss` |
| [qualite-et-accessibilite.md](qualite-et-accessibilite.md) | Lint, tests, budgets, accessibilité (axe-core), scripts `a11y` et `captures` | on valide un changement ou on corrige une violation |
| [decisions-et-limites.md](decisions-et-limites.md) | Décisions prises, particularités d'Angular Material 22, limites connues, hors périmètre | on s'étonne d'un choix ou on rencontre un comportement inattendu |
| [bibliotheque-fondations.md](bibliotheque-fondations.md) | Bibliothèque Angular `@isagri/catalogue-fondations` (pages Fondations, jetons, composants de présentation) : points d'entrée, ce que l'hôte fournit, build, limites | on touche aux pages Fondations, aux calculs de jetons ou aux composants `Specimen` |
| [inspecteur-contraste.md](inspecteur-contraste.md) | Mode qui affiche le rapport de contraste de chaque texte (axe-core dans le navigateur) : usage, lecture des badges, fonctionnement, limites | on veut voir l'effet d'un thème sur le contraste, écran par écran |

### Storybook

| Fichier | Contenu | À lire quand… |
|---|---|---|
| [integration-storybook.md](integration-storybook.md) | Intégration des composants dans Storybook : ce qui est livré, recette (stories, couleurs, inventaire), pièges, issues restantes dans l'ordre conseillé | on intègre un composant dans Storybook ou on reprend ce chantier dans une nouvelle session |

### Construction des thèmes

| Fichier | Contenu | À lire quand… |
|---|---|---|
| [generation-themes.md](generation-themes.md) | Script `npm run themes` : tokens (ancien format, dossier ou zip, ou export natif de Figma `Primitives.zip` + `Semantics.zip`) → variables CSS MD3 + custom et thème Angular Material ; options, formats d'entrée, fichiers produits, correspondance, choix ; import d'un ou deux zips dans le navigateur (mêmes modules) | on régénère les thèmes, on change de source de tokens, on branche les fichiers générés ou on touche à l'import dans le navigateur |

Analyses de référence à la racine du dépôt (lecture seule) : `TOKENS-MD3.md` et `TOKENS-NON-APPLICABLES-MD3.md`.

## En une minute

- Angular 22.3, Angular Material et CDK 22.3.4, application **zoneless**, SCSS, Vitest, ESLint (angular-eslint).
- **Interface uniquement en français.**
- 38 pages (3 pages Fondations + 35 pages de composants), 7 catégories, lazy loading, générées depuis un registre unique (`src/app/core/catalog/catalog.registry.ts`).
- Chaque page présente des **specimens** (variantes et états) avec un bouton `</>` qui ouvre le code dans une boîte de dialogue avec bouton « Copier ».
- 6 thèmes Material prédéfinis + 4 thèmes du design system (générés depuis `tokens/`) × 3 modes (clair, sombre, système) × 5 densités, modifiables en direct et mémorisés dans `localStorage`.
- Police **Poppins**, icônes **Material Symbols Outlined** (les deux via Google Fonts).
- Un **inspecteur de contraste** (bouton de la barre d'outils) affiche le rapport de contraste de chaque texte et signale ceux qui sont sous WCAG AA.
- Les thèmes du design system sont **générés** par `npm run themes` dans `src/styles/themes-app/`  et branchés au sélecteur de thème du catalogue.
- Un designer peut **importer un zip de tokens, ou les deux zips de l'export natif de Figma, dans le navigateur** (page `/themes-importes`, stockage local) et voir ses propres tokens dans tout le catalogue : voir [fonctionnel.md](fonctionnel.md#thèmes-importés).

## Commandes

```bash
npm start            # ng serve, http://localhost:4200
npm run build        # ng build (production, budgets appliqués)
npx ng build fondations   # construit la bibliothèque @isagri/catalogue-fondations (dist/fondations/)
npm run lint         # ng lint
npm test             # ng test (Vitest) ; ajouter -- --watch=false pour un seul passage
npm run a11y -- --console   # erreurs console sur toutes les pages (rapide) ; sans --console : + audit axe-core, long, ciblé ou à la demande
npm run captures     # captures pleine page par thème et mode (dossier captures/)
npm run themes       # génère les thèmes depuis tokens/ (ou --source design.zip --nom <nom>, ou --source Primitives.zip --source Semantics.zip)
node --test "scripts/themes/*.test.mjs"   # tests du script de génération (les guillemets : la forme dossier échoue sous Node 24)
```

Avant tout commit : `ng build`, `ng lint` et `ng test --watch=false` doivent passer.

## Hors périmètre

Le dossier `tokens/` et les fichiers `TOKENS-MD3.md` / `TOKENS-NON-APPLICABLES-MD3.md` concernent un design system distinct (tokens au format DTCG). L'application elle-même s'appuie uniquement sur les palettes Material prédéfinies ; seul le script `npm run themes` lit `tokens/` (en lecture seule). Ne jamais les modifier ni les committer dans le cadre du catalogue ou de la génération des thèmes.
