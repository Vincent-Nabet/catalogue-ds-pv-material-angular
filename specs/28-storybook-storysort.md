# Spec #28 : le menu de Storybook suit l'ordre du catalogue

## Contexte

Issue : [#28 « Le menu de Storybook ne suit pas l'ordre du catalogue ds-m3.isagri-pv.fr »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/28).

La règle `.claude/rules/storybook-arborescence.md` demande que le menu de Storybook reprenne l'arborescence du catalogue (https://ds-m3.isagri-pv.fr/, identique à `CATALOG_CATEGORIES` et `CATALOG` dans `src/app/core/catalog/catalog.registry.ts`) : mêmes catégories, mêmes pages, **même ordre**. Les `title` des stories sont justes, mais rien n'impose l'ordre : Storybook range les entrées dans l'ordre de découverte des fichiers.

**Décision humaine** (relayée sur l'issue) : **Go**. Dans le dossier `Boutons`, l'ordre est **Bouton, Bouton icône, FAB** (comme l'issue) ; le tableau de `.claude/rules/storybook-arborescence.md` (qui liste aujourd'hui Bouton, FAB, Bouton icône) est aligné sur cet ordre.

### Constat (`main` à `2327867`, après `npm ci`, le 15/12/2026)

Index actuel, obtenu avec `buildIndex({ configDir: '.storybook', packageJson: {} })` de `storybook/internal/core-server` (titres dans l'ordre des entrées de l'index) :

```
Introduction
Boutons et indicateurs/Boutons/Bouton icône
Boutons et indicateurs/Boutons/Bouton
Boutons et indicateurs/Boutons/FAB
Fondations/Couleurs
Fondations/Formes et espacements
Fondations/Typographie
```

C'est l'ordre alphabétique des fichiers (`bouton-icone`, `bouton`, `fab`, `fondations-couleurs`, `fondations-formes-espacements`, `fondations-typographie`) : « Fondations » sort après « Boutons et indicateurs », et Typographie après Formes et espacements.

Les 7 `title` existants (vérifiés dans le code) :

| Fichier | `title` |
|---|---|
| `.storybook/stories/introduction.mdx` | `Introduction` (`<Meta title="Introduction" />`) |
| `.storybook/stories/fondations-couleurs.stories.ts` | `Fondations/Couleurs` |
| `.storybook/stories/fondations-typographie.stories.ts` | `Fondations/Typographie` |
| `.storybook/stories/fondations-formes-espacements.stories.ts` | `Fondations/Formes et espacements` |
| `.storybook/stories/bouton.stories.ts` | `Boutons et indicateurs/Boutons/Bouton` |
| `.storybook/stories/bouton-icone.stories.ts` | `Boutons et indicateurs/Boutons/Bouton icône` |
| `.storybook/stories/fab.stories.ts` | `Boutons et indicateurs/Boutons/FAB` |

### Où se règle le tri dans Storybook 11.0.3 (vérifié)

L'issue prévoyait `parameters.options.storySort` dans `.storybook/preview.ts`, « lu sans exécuter le code de `preview.ts` (à confirmer) ». **Ce n'est plus le cas dans Storybook 11.0.3 : ce paramètre est ignoré.** Vérifications faites dans `node_modules/storybook` (version `11.0.3`) :

1. Le menu affiche l'index tel que le serveur le trie. Le tri a lieu dans `StoryIndexGenerator.getIndexAndStats()` (`dist/_node-chunks/chunk-ASMPHQ6L.js`) : `sortStories(indexEntries, combineStorySorts(this.options.storySorts ?? []))`.
2. `storySorts` vient **uniquement** du preset `storySorts` : `options.presets.apply("storySorts", [])` (`dist/core-server/presets/common-preset.js`, générateur du serveur de dev ; `dist/core-server/index.js`, `buildIndex`). Aucun fichier de `storybook` ni de `@storybook/*` ne lit `parameters.options.storySort` (plus de `getStorySortParameter` ni d'analyse statique de `preview.ts`). Le type `StorybookConfig` (`dist/chunk-CYEXfUw2.d.ts`) documente : « `storySorts` : Sort the stories in the sidebar. Each sorter is a comparator function, a sort object such as `{ order: ['Intro', '*'] }`, or an order array, and breaks the ties of the sorters before it. »
3. **Essai** : un `storySort` ajouté dans `parameters.options` de `preview.ts` laisse l'index inchangé (ordre du constat ci-dessus). Le même `order` déclaré dans `.storybook/main.ts` sous `storySorts: [{ order: [...] }]` donne `Introduction`, `Fondations/Couleurs`, `Fondations/Typographie`, `Fondations/Formes et espacements`, `…/Boutons/Bouton`, `…/Boutons/Bouton icône`, `…/Boutons/FAB`. Les deux essais ont été annulés (`git checkout`).

Le tri se déclare donc dans **`.storybook/main.ts`, clé `storySorts`** (exécuté par Node au démarrage de Storybook). Le but de l'issue ne change pas ; seul l'emplacement change.

**Règles du tri** (`storySort` de `dist/_node-chunks/chunk-ASMPHQ6L.js`, même code exporté par `storybook/preview-api` sous `sortStoriesV7`) :

- Le `title` est coupé sur `/` (espaces autour ignorés). La comparaison est **hiérarchique** : niveau 1 (catégorie), puis, si égal, niveau 2 avec le sous-tableau qui suit le nom dans `order`, etc.
- La comparaison des noms est **exacte** (`order.indexOf(nom)`) : accents, casse et `’` (U+2019) comptent ; un nom qui ne correspond pas n'est pas une erreur, l'entrée est traitée comme non citée.
- Entrée non citée : placée à la position de `'*'` s'il figure dans le tableau du niveau, sinon **après toutes les entrées citées** de ce niveau. Deux entrées non citées gardent l'ordre de découverte des fichiers (`method` par défaut `'configure'`, tri stable).
- Les stories d'un même fichier (même `title`) gardent leur ordre de déclaration.

## User story

En tant que designer ou intégrateur qui passe du catalogue (https://ds-m3.isagri-pv.fr/) à Storybook,
je veux que le menu de Storybook présente Introduction puis les catégories et les pages dans l'ordre du menu du catalogue,
afin de retrouver le même parcours, et que chaque nouvelle story se range seule au bon endroit sans retoucher la configuration.

## Critères d'acceptation

Définitions communes :

- **Configuration** : l'export par défaut de `.storybook/main.ts` (`defineMain(...)` renvoie l'objet tel quel ; importable depuis un test Node).
- **Liste de tri** : `configuration.storySorts[0].order`.
- **Ordre attendu** (`order` exact, à reproduire tel quel ; `’` = U+2019) :

```ts
[
  'Introduction',
  'Fondations',
  ['Couleurs', 'Typographie', 'Formes et espacements'],
  'Boutons et indicateurs',
  [
    'Boutons',
    ['Bouton', 'Bouton icône', 'FAB'],
    'Bouton bascule', 'Badge', 'Icône', 'Barre de progression', 'Indicateur circulaire', 'Ripple',
  ],
  'Formulaires',
  [
    'Champ de saisie', 'Autocomplétion', 'Liste déroulante', 'Case à cocher', 'Bouton radio',
    'Interrupteur', 'Curseur', 'Sélecteur de date', 'Sélecteur d’heure', 'Chips',
  ],
  'Navigation',
  ['Barre d’outils', 'Menu latéral', 'Menu', 'Onglets'],
  'Mise en page',
  ['Carte', 'Séparateur', 'Liste', 'Grille', 'Panneau extensible', 'Étapes', 'Arbre'],
  'Popups et modales',
  ['Boîte de dialogue', 'Feuille du bas', 'Snackbar', 'Infobulle'],
  'Données',
  ['Tableau', 'Tri', 'Pagination'],
]
```

- **Pages d'une catégorie dans la liste** : les chaînes du sous-tableau qui suit la catégorie, sans les tableaux imbriqués. Pour « Boutons et indicateurs », le dossier `Boutons` tient la place de la page « Bouton » du registre (au catalogue, une seule page « Bouton » regroupe les sections Boutons, Boutons icône, FAB).

1. **Tri déclaré dans `main.ts`, liste écrite en dur**
   Étant donné `.storybook/main.ts`,
   Quand on importe la configuration,
   Alors `configuration.storySorts` est un tableau d'**exactement 1** élément, un objet dont la clé `order` est un tableau ; aucune autre clé que `order` n'est posée (`method`, `includeNames`, `locales` absents) ; et le texte source de `.storybook/main.ts` contient `'Introduction'`, chacune des 7 catégories et chacune des 41 chaînes de niveaux inférieurs de l'ordre attendu (38 pages, dossier `Boutons` compris, et les 3 composants de ce dossier) **en littéral** (entre apostrophes droites `'…'`), sans `import` de `catalog.registry`, d'`inventaire` ni de `src/`.

2. **Introduction en tête, 7 catégories dans l'ordre du registre**
   Étant donné la liste de tri,
   Quand on garde ses seules chaînes de premier niveau,
   Alors on obtient exactement `['Introduction', ...CATALOG_CATEGORIES.map((c) => c.label)]`, soit `['Introduction', 'Fondations', 'Boutons et indicateurs', 'Formulaires', 'Navigation', 'Mise en page', 'Popups et modales', 'Données']` (8 chaînes) ; `'Introduction'` n'est suivie d'aucun tableau ; chacune des 7 catégories est suivie immédiatement d'un tableau ; la liste ne contient pas `'*'`.

3. **38 pages, mêmes libellés et même ordre que le registre**
   Étant donné la liste de tri et `CATALOG` (`src/app/core/catalog/catalog.registry.ts`, 38 entrées),
   Quand, pour chaque catégorie `c` de `CATALOG_CATEGORIES`, on compare les pages de `c` dans la liste à `CATALOG.filter((e) => e.category === c.id).map((e) => e.label)` en remplaçant `'Bouton'` par `'Boutons'`,
   Alors les deux tableaux sont égaux (même longueur, mêmes chaînes au caractère près, même ordre) pour les 7 catégories : 3, 7, 10, 4, 7, 4, 3 pages, soit 38 au total. En particulier `'Sélecteur d’heure'` et `'Barre d’outils'` contiennent U+2019 et non une apostrophe droite, et `'Bouton'` n'apparaît pas au niveau des pages de « Boutons et indicateurs ».

4. **Dossier `Boutons` en tête de « Boutons et indicateurs », dans l'ordre décidé**
   Étant donné le tableau qui suit `'Boutons et indicateurs'`,
   Quand on lit ses deux premiers éléments,
   Alors le premier est `'Boutons'` et le second est exactement `['Bouton', 'Bouton icône', 'FAB']` (3 chaînes, sans `'*'`) ; aucun autre sous-tableau n'est imbriqué dans les catégories (Fondations, Formulaires, Navigation, Mise en page, Popups et modales, Données ne contiennent que des chaînes).

5. **Chaque `title` existant est cité dans la liste**
   Étant donné tous les fichiers `.storybook/stories/**/*.stories.ts` et `.storybook/stories/**/*.mdx` (aujourd'hui 6 + 1),
   Quand on extrait leur titre (`title: '…'` dans un `.stories.ts`, `<Meta title="…" />` dans un `.mdx`) et qu'on le coupe sur `/`,
   Alors chaque segment est trouvé dans la liste au niveau correspondant : segment 1 parmi les chaînes de premier niveau, segment 2 parmi les chaînes du tableau qui suit le segment 1, segment 3 parmi les chaînes du tableau qui suit le segment 2. Le test échoue en nommant le fichier et le segment introuvable. Les 7 titres du tableau du Contexte passent.

6. **Ordre effectif de l'index de Storybook**
   Étant donné le dépôt après `npm ci`,
   Quand on construit l'index avec `buildIndex({ configDir: '.storybook', packageJson: {} })` (import `storybook/internal/core-server`, depuis la racine du dépôt), ou avec `npm run build-storybook` puis lecture de `storybook-static/index.json`,
   Alors la suite des `title` distincts, dans l'ordre des entrées de `index.entries`, est exactement :
   `Introduction`, `Fondations/Couleurs`, `Fondations/Typographie`, `Fondations/Formes et espacements`, `Boutons et indicateurs/Boutons/Bouton`, `Boutons et indicateurs/Boutons/Bouton icône`, `Boutons et indicateurs/Boutons/FAB`.

7. **Une nouvelle story se range seule (comparateur de Storybook)**
   Étant donné la liste de tri passée à `sortStoriesV7(entrées, { order }, fichiers)` de `storybook/preview-api`,
   Quand on trie des entrées fictives données dans le désordre (`{ title, importPath }`) :
   `Données/Pagination`, `Zzz/Essai`, `Formulaires/Chips`, `Boutons et indicateurs/Ripple`, `Formulaires/Champ de saisie`, `Boutons et indicateurs/Boutons/FAB`, `Navigation/Barre d’outils`, `Introduction`, `Boutons et indicateurs/Badge`, `Fondations/Couleurs`,
   Alors l'ordre obtenu est `Introduction`, `Fondations/Couleurs`, `Boutons et indicateurs/Boutons/FAB`, `Boutons et indicateurs/Badge`, `Boutons et indicateurs/Ripple`, `Formulaires/Champ de saisie`, `Formulaires/Chips`, `Navigation/Barre d’outils`, `Données/Pagination`, `Zzz/Essai` (catégorie non citée en dernier) ; et, cas limites, en ajoutant à ces 10 entrées `Formulaires/Inconnu`, `Navigation/Barre d'outils` (apostrophe droite) et `Navigation/Onglets`, l'ordre devient `Introduction`, `Fondations/Couleurs`, `Boutons et indicateurs/Boutons/FAB`, `Boutons et indicateurs/Badge`, `Boutons et indicateurs/Ripple`, `Formulaires/Champ de saisie`, `Formulaires/Chips`, `Formulaires/Inconnu`, `Navigation/Barre d’outils`, `Navigation/Onglets`, `Navigation/Barre d'outils`, `Données/Pagination`, `Zzz/Essai` (page non citée en fin de sa catégorie ; apostrophe droite traitée comme non citée).

8. **`preview.ts` sans `storySort`**
   Étant donné `.storybook/preview.ts`,
   Quand on cherche `storySort` dans son texte,
   Alors il n'y en a aucune occurrence (le paramètre est ignoré par Storybook 11.0.3 : ne pas laisser une configuration morte). `git diff origin/main -- .storybook/preview.ts` est vide.

9. **Règle d'arborescence : `storySorts`, 3ᵉ endroit à tenir aligné**
   Étant donné `.claude/rules/storybook-arborescence.md`,
   Quand on lit ses sections « Conventions » (du titre `## Conventions` au titre `##` suivant) et « Inventaire de la page Introduction » (du titre `## Inventaire` à la fin du fichier),
   Alors **chacune** des deux sections contient les chaînes `storySorts` et `.storybook/main.ts`, et nomme les deux autres endroits à aligner, `catalog.registry.ts` et `inventaire.ts` ; la section « Conventions » dit que, quand le registre ou le menu du catalogue ajoute, renomme ou déplace une catégorie ou une page, `storySorts` est mis à jour **dans la même tâche** ; le fichier ne contient plus « `storySort` dans `preview.ts` » ni de consigne d'écrire le tri dans `preview.ts` (aucune ligne ne contient à la fois `storySort` et `preview.ts`).

10. **Règle d'arborescence : tableau des Boutons dans l'ordre décidé, chargement sur `main.ts`**
    Étant donné `.claude/rules/storybook-arborescence.md`,
    Quand on lit le tableau de la section « Arbre cible »,
    Alors ses trois premières lignes de données citent, dans cet ordre, `Boutons et indicateurs/Boutons/Bouton`, `Boutons et indicateurs/Boutons/Bouton icône`, `Boutons et indicateurs/Boutons/FAB` (avec leurs sélecteurs inchangés : `matButton` ; `matIconButton` ; `matFab`, `matMiniFab`), suivies de `Boutons et indicateurs/Bouton bascule` ; et la liste `paths:` de l'en-tête YAML contient `".storybook/main.ts"` en plus des deux chemins actuels.

11. **Rien d'autre ne bouge**
    Étant donné la branche d'implémentation,
    Quand on lance `git diff --name-only origin/main`,
    Alors, hors `src/tests/` et `specs/`, seuls `.storybook/main.ts` et `.claude/rules/storybook-arborescence.md` sont modifiés : aucun `title`, aucun fichier de `.storybook/stories/`, ni `.storybook/inventaire.ts`, ni `src/app/` ne change.

12. **Contrôles du projet au vert**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run lint`, `npm run build`, `npm test -- --watch=false` et `npm run build-storybook`,
    Alors les quatre commandes sortent avec le code 0 (le lint couvre `.storybook/**/*.ts`, donc `main.ts`).

13. **Menu affiché (vérification manuelle)**
    Étant donné `npm run storybook` lancé,
    Quand on ouvre http://localhost:6006,
    Alors la barre latérale affiche Introduction, puis Fondations (Couleurs, Typographie, Formes et espacements), puis Boutons et indicateurs > Boutons (Bouton, Bouton icône, FAB). Contrôle visuel non automatisable ; les critères 6 et 7 en couvrent la logique.

## Hors périmètre

- Renommer, déplacer, créer ou supprimer une story ; changer un `title` ou un id de story.
- Décider du maintien du dossier `Boutons/` propre à Storybook (question séparée).
- Générer la liste depuis `INVENTAIRE` ou depuis le registre : elle reste écrite en dur (`main.ts` est exécuté par Node et pourrait importer du code, mais le registre importe Angular et les pages ; un import créerait un couplage que l'issue écarte).
- Réordonner `.storybook/inventaire.ts` : son dossier `Boutons` liste aujourd'hui Bouton, FAB, Bouton icône, ce qui diffère de l'ordre décidé ; la page Introduction n'est pas le menu. À traiter dans une issue à part si on veut l'aligner.
- `docs/` et `CLAUDE.md` : ils ne parlent pas aujourd'hui de tri du menu Storybook (`grep -rn storySort` hors `node_modules` : aucun résultat) ; rien à corriger.
- Tri des stories à l'intérieur d'un fichier (ordre de déclaration conservé, `includeNames` non utilisé).

## Impact technique

**Fichiers modifiés par le dev** (aucun n'est protégé : ni `.github/`, ni `.factory/`, ni `tokens/`, ni `TOKENS-`) :

| Fichier | Changement |
|---|---|
| `.storybook/main.ts` | clé `storySorts: [{ order: [...] }]` dans `defineMain({...})`, avec l'ordre attendu en littéral, précédée d'un commentaire en français : la liste suit `CATALOG_CATEGORIES`/`CATALOG` et le menu du catalogue, est à mettre à jour avec eux et `inventaire.ts`, et `parameters.options.storySort` de `preview.ts` est ignoré par Storybook 11. |
| `.claude/rules/storybook-arborescence.md` | `paths:` + `.storybook/main.ts` ; tableau « Arbre cible » réordonné (Bouton, Bouton icône, FAB) ; sections « Conventions » et « Inventaire » : `storySorts` de `.storybook/main.ts` est le 3ᵉ endroit à aligner. |

`.storybook/preview.ts` **n'est pas modifié** (contrairement à ce que prévoyaient l'issue et le brief : voir Contexte, « Où se règle le tri »).

**Tests d'acceptation** (bot tests, dans `src/tests/acceptance/`, lancés par `npx vitest run --config src/tests/vitest.acceptance.config.mts`, environnement Node) :

- critères 1 à 5 : import de `.storybook/main.ts` (vérifié : `await import('./.storybook/main.ts')` fonctionne sous Node 24, `defineMain` renvoie l'objet tel quel) et de `src/app/core/catalog/catalog.registry.ts` (il importe `@angular/core` et des `import()` paresseux de pages, non exécutés à l'import ; si l'import pose problème sous Vitest, lire le fichier comme texte) ; lecture des fichiers `.storybook/stories/**` ;
- critère 6 : `buildIndex` de `storybook/internal/core-server` (quelques secondes, sans build Angular ; vérifié) ou `npm run build-storybook` + `storybook-static/index.json` (déjà utilisé par les tests d'acceptation existants) ;
- critère 7 : `sortStoriesV7` de `storybook/preview-api` (vérifié : importable et utilisable sous Node) ;
- critères 8 à 11 : lecture de fichiers et `git diff` ; critère 12 : commandes de `package.json` (`lint`, `build`, `test`, `build-storybook`).

**Données stockées** : aucune (pas de `localStorage`, pas de format modifié).

**Dépendances** : aucune ajoutée ; `storybook` 11.0.3 est déjà en `devDependencies`.

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) : `open-questions` ne s'applique pas (section vide) ; `user-data` non (aucune donnée stockée) ; `new-dependency` non (aucune dépendance) ; `security` non (configuration de Storybook en développement, aucune saisie utilisateur réaffichée, pas d'authentification, de lien externe ni de secret).
- **Écart avec l'issue et le brief** : le fichier à modifier est `.storybook/main.ts` (`storySorts`), pas `.storybook/preview.ts` (`parameters.options.storySort`), ignoré par Storybook 11.0.3 (vérifié par lecture du code installé et par essai). Le but et le périmètre décidés ne changent pas. Si la relecture conteste ce constat, refaire l'essai décrit dans le Contexte.
- **Changement de version de Storybook** : l'API `storySorts` est propre à cette version ; une montée de version peut la renommer. Les critères 6 et 7 (ordre effectif) le détecteraient.
- **Dérive de la liste** : écrite en dur, elle peut diverger du registre ; les critères 3 et 5 le détectent (page ajoutée au registre ou story dont le titre n'est pas cité).
- **Libellés** : un accent ou une apostrophe (`’` U+2019 contre `'`) qui ne correspond pas range l'entrée en fin de niveau sans erreur ; couvert par les critères 3, 5 et 7.
- **Emplacement des tests** : tous les tests d'acceptation vivent dans `src/tests/` ; aucun `*.spec.ts` existant n'est à modifier.

## Questions ouvertes

_(aucune)_
