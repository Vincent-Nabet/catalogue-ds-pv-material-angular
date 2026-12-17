# Spec #43 : bannière « Non comparé à Figma » dans les pages Docs de Storybook

## Contexte

Issue : [#43 « Afficher la bannière « Non comparé à Figma » dans les pages Docs de Storybook »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/43).

**Décision humaine** (relayée sur l'issue) : **Go**, taille S. Périmètre du brief du PO : un mécanisme unique dans `.storybook/` (conteneur Docs ou bloc équivalent), texte en français, `role="note"`, placé au-dessus du titre ; la bannière apparaît quand la `meta` d'un fichier de stories porte le tag `non-compare-figma`, et disparaît quand le tag est retiré, sans liste en dur. Hors périmètre du brief : bannière dans le canvas, modification des stories existantes, page Introduction ou inventaire, toute comparaison réelle à Figma. Le brief laisse à la spec le choix « conteneur ou bloc » : il est tranché plus bas.

Le tag est déjà prévu côté rédaction : `.claude/skills/issue-stories/SKILL.md` (l. 69) demande de le poser dans les `tags` de la meta quand l'utilisateur écrit les stories « sur le catalogue uniquement ». Les 30 issues de stories suivantes (#44 à #74) en dépendent.

Les comportements « mesurés » ci-dessous l'ont été dans Chrome 159 (`chrome-159.0.8154.59`), avec axe-core 4.14.1 et Storybook 11.0.3, sur un prototype jetable (non livré, retiré du dépôt) : le conteneur modifié, 4 fichiers de stories de démonstration, 3 lignes dans `main.ts`, 1 ligne dans `.storybook/tsconfig.json`.

### Constat (`main` à `61cd2ac`, le 17/12/2026, après `npm ci`)

- `.storybook/docs-container.ts` exporte `DocsContainerTheme`, branché par `parameters.docs.container` dans `.storybook/preview.ts` (ligne 68). Il rend `DocsContainer` (`@storybook/addon-docs/blocks`) avec le thème clair ou sombre de Storybook ; il ne fait rien d'autre.
- `git grep -n "non-compare-figma"` hors `specs/` : une seule occurrence, dans `.claude/skills/issue-stories/SKILL.md`. Aucun code ne lit le tag. `git grep -n "role=\"note\""` et `git grep -n "role: 'note'"` dans `.storybook/` : aucun résultat.
- Le dépôt compte **7 entrées Docs** (`type: 'docs'` de `index.json`, après `npm run build-storybook`) : `introduction--docs` (MDX non attaché) et 6 pages automatiques (`tags: ['autodocs']`) : `boutons-et-indicateurs-boutons-bouton--docs`, `…-bouton-icône--docs`, `…-fab--docs`, `boutons-et-indicateurs-badge--docs`, `formulaires-case-à-cocher--docs`, `formulaires-interrupteur--docs` (**ids avec accents**, mesurés : `icône`, `à`). Les 3 pages `Fondations/*` n'ont **pas** de page Docs (elles n'ont qu'une story `--page`, sans `autodocs`) : le brief parle de « 6 familles » dont Fondations ; en fait les 6 pages Docs de composants sont bouton, bouton icône, FAB, badge, case à cocher et interrupteur.
- Aucune de ces 7 entrées ne porte le tag. `[role="note"]` : 0 occurrence dans chacune (mesuré). Dans chacune des 6 pages automatiques, le premier élément de `.sbdocs-content` est le `<h1 class="sbdocs-title …">` du titre.
- `npm run build` : `Initial total` **838,40 kB** (mesuré avec le prototype ; `.storybook/` n'est pas dans `tsconfig.app.json`, qui n'inclut que `src/**/*.ts`, donc inchangé). `ng lint` passe avec le prototype (il couvre `.storybook/**/*.ts`).
- `/test-stories` n'est pas utilisable (`@storybook/addon-vitest` absent, voir spec #30) : contraste et axe sont vérifiés par les tests d'acceptation, avec `puppeteer-core` et `axe-core` (déjà en `devDependencies`) sur le Storybook construit.

### Comment le conteneur Docs lit les tags (vérifié dans `node_modules`, Storybook 11.0.3)

- `DocsContainer` reçoit en prop `context` : un `DocsContextProps` (`storybook/dist/chunk-CYEXfUw2.d.ts`, interface `DocsContextProps$1`). `DocsContainerTheme` le reçoit donc déjà dans `props.context` (le `DocsContainer` d'origine le met aussi dans `DocsContext.Provider` : le hook `useOf` de `@storybook/addon-docs/blocks`, qui appelle la même méthode, marcherait dans un composant enfant).
- **API retenue : `props.context.resolveOf('meta', ['meta'])`**, qui renvoie `{ type: 'meta', csfFile, preparedMeta }` (`DocsContext.resolveOf` dans `storybook/dist/_browser-chunks/chunk-O7EWXBAZ.js`). **`preparedMeta.tags`** est la liste *résolue* (`prepareMeta` → `combineTags(dev, test, [autodocs], tags du projet, tags de la meta, …)`) : les négations `!tag` sont appliquées (`combineTags` retire `tag` sur `!tag`). `csfFile.meta.tags` serait la liste brute, sans les négations : elle n'est pas utilisée.
- Les tags d'une **story** ne sont pas dans `preparedMeta.tags` (ils sont ajoutés par `preparePartialAnnotations` à la story seule). Mesuré : une story taguée dans une meta sans le tag ne déclenche pas la bannière ; la page Docs de ce fichier porte les tags de la meta seule (`index.json` : l'entrée `docs` n'a pas le tag, l'entrée `story` l'a).
- **Page sans fichier de stories attaché** (l'Introduction, MDX non attaché : `<Meta title="Introduction" />`) : `resolveOf('meta')` **lève une exception** (« No CSF file attached to this docs file »). Il faut donc l'appeler dans un `try`/`catch` et traiter l'échec comme « pas de tag ». Mesuré : 0 bannière et 0 erreur de console sur `introduction--docs`.
- Le tag est conservé tel quel dans `index.json` (`tags: [..., "non-compare-figma"]` sur l'entrée `docs` et sur les entrées `story` de la meta) : Storybook n'impose pas de déclarer un tag personnalisé.

### Décision : le conteneur Docs, pas un bloc

- Les pages concernées sont des pages **automatiques** (`tags: ['autodocs']`) : aucun MDX ni `docs.page` à écrire. Un **bloc** (`<NonCompareFigma />`) devrait être inséré par chaque fichier de stories via une page Docs personnalisée, soit 30 fois, et un oubli serait silencieux ; le conteneur est déjà branché au `preview` pour toutes les pages et lit la meta lui-même.
- Rendu : `DocsContainerTheme` passe la bannière en **premier enfant** de `DocsContainer` (avant `props.children`). Mesuré : elle devient le premier élément de `.sbdocs-content`, immédiatement suivi du `<h1 class="sbdocs-title">`, donc **au-dessus du titre**.

### Décision : couleurs `--mat-sys-secondary-container` / `--mat-sys-on-secondary-container`

Les variables `--mat-sys-*` existent dans l'iframe Docs : `preview.ts` importe `src/styles.scss` et `themes-app/index.css`, qui posent `mat.theme()` sur `html` (et `html.theme-*`), avec `light-dark()` selon la classe `scheme-*`. Elles sont lues sur le document : un changement de thème ou de mode (barre d'outils) les met à jour sans état React. Paires essayées sur les 10 thèmes × 2 modes (ratio de contraste texte / fond, mesuré dans le Docs) :

| Paire | Ratio min / max (20 combinaisons) | Verdict |
|---|---|---|
| `tertiary-container` / `on-tertiary-container` | 5,67 / 13,43 | écartée : jaune vif (orange clair), vert fluo (cyan clair), bleu saturé (azur sombre) |
| **`secondary-container` / `on-secondary-container`** | **6,15 / 13,43** | **retenue** : teintes sobres dans tous les thèmes |
| `surface-container-high` / `on-surface` | 11,08 / 14,84 | utilisable, mais ne se détache pas de la page |

Contraste de texte (retenue), thème → clair / sombre : `app` 9,21 / 6,96 ; `app-medium-contrast` 8,35 / 6,15 ; `app-high-contrast` 7,25 / 7,53 ; `app-monochrome` 13,43 / 9,00 ; `azur` 7,21 / 7,21 ; `violet` 7,27 / 7,27 ; `rose` 7,25 / 7,25 ; `vert` 7,24 / 7,24 ; `orange` 7,27 / 7,27 ; `cyan` 7,25 / 7,25. Le contour 1 px `--mat-sys-outline` contre le fond de la page Docs (blanc en clair, `rgb(34, 35, 37)` en sombre) fait **4,38:1 au plus bas** (`app` clair), 10,43:1 au plus haut ; il délimite la bannière. Valeurs calculées du thème `app` : clair `background-color: rgb(217, 223, 188)`, `color: rgb(48, 53, 31)`, contour `rgb(119, 122, 111)` ; sombre `rgb(65, 72, 44)`, `rgb(217, 223, 188)`, `rgb(145, 146, 139)`.

axe-core (`axe.run('[role="note"]', { runOnly: ['wcag2a','wcag2aa','wcag21aa','best-practice'] })`) sur la bannière du prototype : **0 violation et 0 `incomplete`** dans les 20 combinaisons. À l'inverse, axe sur **toute** la page Docs signale déjà des violations sans rapport (mesuré sur `main` comme sur le prototype) : `landmark-one-main`, `region` (aucune page Docs de Storybook n'a de `<main>`) et, selon le thème, `color-contrast` sur le bouton de l'exemple : les critères d'axe ci-dessous sont donc **limités à la bannière** (contexte `[role="note"]`).

### Décision : stories de démonstration derrière une variable d'environnement

Aucun composant du dépôt n'est encore tagué : il faut des fichiers de démonstration (le brief l'accepte : « story ou test sur une meta de démonstration »). Les mettre dans `.storybook/stories/` les ajouterait à l'index **par défaut**, donc au menu et à `index.json`, et casserait les tests qui comptent les titres : #28 AC5 (chaque titre cité dans `storySorts`) et AC6 (liste exacte des titres), #30 AC3, #34 AC3, #38 AC12, #40 AC3 (9 ou 10 titres exactement) ; les citer dans `storySorts` casserait en plus #28 AC2 et AC3. **Décision** : les 4 fichiers de démonstration vivent dans **`.storybook/fixtures/`**, hors des globs par défaut, et `main.ts` les ajoute à `stories` **seulement si `STORIES_DEMO=1`**. Sans la variable (cas de `npm run storybook` et de `npm run build-storybook` ordinaires, donc du déploiement), l'index et le menu sont **identiques** à ceux d'aujourd'hui (mesuré : 12 titres avec le prototype et la variable, 10 sans). Mesuré aussi : la variable d'environnement traverse `ng run` ; `--output-dir=<dossier>` (option du builder, avec un tiret) permet de construire la version de démonstration **à côté** de `storybook-static/`, sans l'écraser.

Titres et ids de la démonstration (ids mesurés, sans accent par choix) :

| Fichier | `title` | Tags de la meta | Entrée Docs |
|---|---|---|---|
| `meta-avec-tag.stories.ts` | `Fixtures/Meta avec le tag` | `['autodocs', 'non-compare-figma']` | `fixtures-meta-avec-le-tag--docs` |
| `meta-sans-tag.stories.ts` | `Fixtures/Meta sans le tag` | `['autodocs']` | `fixtures-meta-sans-le-tag--docs` |
| `tag-sur-story.stories.ts` | `Fixtures/Tag sur une story` | `['autodocs']`, et la story `Exemple` porte `tags: ['non-compare-figma']` | `fixtures-tag-sur-une-story--docs` |
| `tag-retire.stories.ts` | `Fixtures/Tag retire` | `['autodocs', 'non-compare-figma', '!non-compare-figma']` | `fixtures-tag-retire--docs` |

Chaque fichier a une meta `component: MatButton` (avec `moduleMetadata({ imports: [MatButton] })`) et une story `Exemple` au template `<button matButton>Bouton</button>` (id `…--exemple`). Ils importent `preview` depuis `'../preview'`.

## Écarts assumés

Écarts entre l'issue #43 et cette spec, chacun avec sa raison :

- **Lecture du tag (meta seule)** : l'issue dit « la meta du composant (ou de ses stories) » ; la spec lit **la meta seule**. Raison : la page Docs porte les tags de la meta (`preparedMeta.tags`) et pas ceux d'une story (mesuré : une story taguée dans une meta sans le tag ne déclenche pas la bannière) ; le skill de rédaction pose déjà le tag dans la meta ; lire aussi les stories obligerait à parcourir chacune d'elles, pour un cas qui n'existe pas. Le critère 7 teste ce choix.
- **Périmètre (`.claude/skills/issue-stories/SKILL.md`)** : l'issue limite le périmètre à `.storybook/` ; la spec modifie aussi `.claude/skills/issue-stories/SKILL.md` (critères 12 et 13). Raison : le paragraphe « Sans Figma » y dit que « la bannière de la page Docs vient de l'issue qui l'affiche » ; une fois la bannière affichée par la page Docs, cette phrase serait fausse et les 30 issues suivantes (#44 à #74) la recopieraient. Le changement se limite à ce paragraphe.

Le texte de la bannière n'est **plus** un écart : il reprend la phrase de l'issue telle quelle (voir « Définitions communes »).

## User story

En tant que designer ou intégrateur qui lit la page Docs d'un composant dans Storybook,
je veux voir en tête de page, au-dessus du titre, une bannière « Non comparé à Figma » quand les stories ont été écrites d'après le catalogue seul,
afin de ne pas prendre pour référence un rendu que personne n'a vérifié dans la maquette ; et que la bannière disparaisse d'elle-même quand l'équipe retire le tag, sans liste à tenir à jour.

## Critères d'acceptation

Définitions communes :

- **Tag** : la chaîne `non-compare-figma`.
- **Texte de la bannière** : le titre de l'issue, puis la phrase d'explication de l'issue **telle quelle** (apostrophe droite U+0027 dans `n'ont`, espaces ordinaires, un seul espace après « Figma. ») :
  `Non comparé à Figma. Ce composant reprend la page du catalogue ; ses tailles, formes et couleurs n'ont pas été vérifiées contre la maquette Figma.`
  La première phrase, « Non comparé à Figma. », est dans un élément `<strong>`, premier enfant de la bannière ; le reste est le texte qui suit, tel quel.
- **Build de démonstration** : `STORIES_DEMO=1 npm run build-storybook -- --output-dir=<dossier hors storybook-static>`. **Build ordinaire** : `npm run build-storybook` (sans la variable).
- **Page Docs** : `iframe.html?viewMode=docs&id=<id>&globals=theme:<thème>;scheme:<mode>` du Storybook construit, servi en local, ouverte avec `puppeteer-core` (Chrome comme dans `src/tests/acceptance/40-badge-stories/outils.mts` : `CHROME_PATH` ou chemins connus ; sans Chrome, les critères de rendu sont « skipped » avec la raison). Les ids à accents sont passés par `encodeURIComponent`. Attendre la présence de `.sbdocs-content`, puis 1,5 s.
- **Combinaisons** : thèmes `app`, `app-medium-contrast`, `app-high-contrast`, `app-monochrome`, `azur`, `violet`, `rose`, `vert`, `orange`, `cyan` × modes `light`, `dark` (20).

1. **Mécanisme : le conteneur Docs lit les tags de la meta**
   Étant donné `.storybook/docs-container.ts`,
   Quand on lit son texte source **dont les commentaires (`/* … */`, dont le JSDoc, et `// …`) sont retirés** (le JSDoc exigé par « Impact technique » mentionne naturellement `csfFile.meta`, `preparedMeta` ou le tag : seules les occurrences hors commentaire comptent),
   Alors, dans ce source sans commentaires, la chaîne `non-compare-figma` apparaît **exactement une fois** (la constante du tag), et il contient l'appel `resolveOf('meta'` et la propriété `preparedMeta`, `role: 'note'` (ou `role="note"`) et un `try`/`catch` autour de l'appel ; il ne contient ni `dangerouslySetInnerHTML`, ni `csfFile.meta`, ni titre ou id de story (aucune des sous-chaînes `Boutons et indicateurs`, `Formulaires`, `Fondations`, `--docs`), ni `import` depuis `src/` ou `projects/` ; `DocsContainerTheme` reste exporté sous ce nom et `git diff origin/main...HEAD -- .storybook/preview.ts` est vide.

2. **Couleurs : uniquement des jetons `--mat-sys-*`**
   Étant donné le source de `.storybook/docs-container.ts`,
   Quand on cherche les valeurs de couleur,
   Alors il n'y a aucune occurrence de `#` suivi de 3 à 8 chiffres hexadécimaux, de `rgb(`, `rgba(`, `hsl(`, `hsla(`, `oklch(`, `color-mix(`, ni de nom de couleur CSS (`white`, `black`, `red`, …) en valeur de propriété ; chaque `var(--…)` du fichier est de la forme `var(--mat-sys-<nom>)` ; la bannière lit au moins `--mat-sys-secondary-container` (fond), `--mat-sys-on-secondary-container` (texte) et `--mat-sys-outline` (contour 1 px).

3. **Démonstration : 4 fichiers, tags exacts**
   Étant donné le dépôt,
   Quand on lit `.storybook/fixtures/`,
   Alors il contient exactement 4 fichiers `*.stories.ts` aux noms, `title` et tags du tableau de démonstration du Contexte, chacun avec une seule story `Exemple` ; et, dans l'`index.json` du build de démonstration, les entrées de type `docs` ont pour tags : `fixtures-meta-avec-le-tag--docs` inclut `non-compare-figma` ; les 3 autres entrées Docs ne l'incluent pas ; l'entrée `story` `fixtures-tag-sur-une-story--exemple` inclut `non-compare-figma`, les entrées `story` de `fixtures-meta-sans-le-tag` et de `fixtures-tag-retire` ne l'incluent pas.

4. **Démonstration : invisible hors de la variable**
   Étant donné `.storybook/main.ts` et le dépôt après `npm ci`,
   Quand on construit l'index avec `buildIndex({ configDir: '.storybook', packageJson: {} })` de `storybook/internal/core-server` dans **un processus Node distinct par cas** (variable absente ; `STORIES_DEMO=0` ; `STORIES_DEMO=` vide ; `STORIES_DEMO=1`),
   Alors, variable absente, à `0` ou vide, la suite des `title` distincts est exactement les 10 titres de l'index d'aujourd'hui (`Introduction`, `Fondations/Couleurs`, `Fondations/Typographie`, `Fondations/Formes et espacements`, `Boutons et indicateurs/Boutons/Bouton`, `…/Bouton icône`, `…/FAB`, `Boutons et indicateurs/Badge`, `Formulaires/Case à cocher`, `Formulaires/Interrupteur`) ; avec `STORIES_DEMO=1`, ce sont ces 10 titres puis les 4 titres `Fixtures/…` du Contexte (14 au total). Le diff de `.storybook/main.ts` (`git diff origin/main...HEAD -- .storybook/main.ts`) ne retire que la ligne `stories: [...]` et n'ajoute que des lignes de la liste `stories` : le bloc `storySorts`, `addons`, `framework` et `core` est inchangé ; la variable n'est lue que dans `main.ts`.

5. **Bannière présente quand la meta porte le tag**
   Étant donné le build de démonstration,
   Quand on ouvre la page Docs `fixtures-meta-avec-le-tag--docs` (thème `app`, mode `light`, puis `dark`),
   Alors la page contient **exactement 1** élément `[role="note"]` ; son `textContent` vaut exactement le texte de la bannière (sans espace en début ni en fin) ; son premier élément enfant est un `<strong>` dont le texte est `Non comparé à Figma.` ; la page n'émet aucune erreur de console ni `pageerror`.

6. **Bannière au-dessus du titre**
   Étant donné la même page,
   Quand on lit `.sbdocs-content`,
   Alors la bannière en est le **premier élément enfant**, son frère suivant est le `<h1>` du titre (classe `sbdocs-title`, texte `Meta avec le tag`) et `getBoundingClientRect().bottom` de la bannière est inférieur ou égal à `getBoundingClientRect().top` du `<h1>`.

7. **Pas de bannière sans le tag, avec le tag sur une story seulement, ou avec le tag retiré**
   Étant donné le build de démonstration,
   Quand on ouvre les pages Docs `fixtures-meta-sans-le-tag--docs`, `fixtures-tag-sur-une-story--docs` et `fixtures-tag-retire--docs` (thème `app`, `light` puis `dark`),
   Alors chacune contient **0** élément `[role="note"]`, le premier élément enfant de `.sbdocs-content` est le `<h1 class="sbdocs-title …">` du titre, et aucune erreur de console ni `pageerror` n'est émise (le tag d'une story ne compte pas ; `!non-compare-figma` annule le tag de la meta).

8. **Pages Docs existantes inchangées**
   Étant donné le build ordinaire (sans la variable),
   Quand on ouvre chacune des 7 entrées `type: 'docs'` de son `index.json` (`introduction--docs` et les 6 pages de composants listées au Constat ; le test les déduit de l'index et vérifie qu'il y en a 7), en `app` `light` puis `dark`,
   Alors chacune contient **0** élément `[role="note"]`, n'émet aucune erreur de console ni `pageerror`, et, pour les 6 pages de composants, le premier élément enfant de `.sbdocs-content` est le `<h1 class="sbdocs-title …">` ; aucune de leurs entrées d'index n'a le tag, et `git diff --name-only origin/main...HEAD -- .storybook/stories/ .storybook/inventaire.ts .storybook/preview.ts src/app/ projects/` est vide (aucune story, aucune carte d'inventaire, aucune page du site n'est touchée).

9. **Pas de bannière dans le canvas**
   Étant donné le build de démonstration,
   Quand on ouvre `iframe.html?viewMode=story&id=fixtures-meta-avec-le-tag--exemple`,
   Alors la page contient 0 élément `[role="note"]` (la bannière n'est rendue que par le conteneur Docs) et la story affiche le bouton `Bouton`.

10. **La bannière suit le thème et le mode, avec les bons jetons**
    Étant donné la page Docs `fixtures-meta-avec-le-tag--docs` du build de démonstration,
    Quand on l'ouvre dans chacune des 20 combinaisons, et qu'on crée dans le même document un élément témoin `style="background-color: var(--mat-sys-secondary-container); color: var(--mat-sys-on-secondary-container); border: 1px solid var(--mat-sys-outline)"`,
    Alors, sur la bannière, `getComputedStyle` donne le même `background-color`, le même `color` et le même `border-top-color` que le témoin, avec `border-top-width: 1px`, `border-top-style: solid` et `font-size: 14px` ; ces trois couleurs sont des couleurs opaques (jamais `rgba(0, 0, 0, 0)`) ; et le `background-color` de la bannière diffère entre `light` et `dark` pour chaque thème. Valeurs de référence pour `app` : clair `rgb(217, 223, 188)` / `rgb(48, 53, 31)` / `rgb(119, 122, 111)`, sombre `rgb(65, 72, 44)` / `rgb(217, 223, 188)` / `rgb(145, 146, 139)`.

11. **Contraste AA mesuré (texte et contour) et axe**
    Étant donné les 20 combinaisons de la même page,
    Quand on calcule le contraste WCAG (luminance relative des composantes sRGB des `getComputedStyle`) entre `color` et `background-color` de la bannière, puis entre son `border-top-color` et le `background-color` de `.sbdocs-wrapper` (la page Docs), et qu'on injecte `axe-core` pour lancer `axe.run('[role="note"]', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] })`,
    Alors le contraste du texte est **≥ 4,5:1** dans les 20 combinaisons (mesuré : de 6,15 à 13,43) ; celui du contour est **≥ 3:1** (mesuré : de 4,38 à 10,43) ; axe renvoie **0 violation et 0 `incomplete`**. Le test n'examine pas les autres violations de la page Docs (`landmark-one-main`, `region`, `color-contrast` du bouton de l'exemple : elles existent aussi sur `main`).

12. **Périmètre du diff**
    Étant donné la branche d'implémentation,
    Quand on lance `git diff --name-status origin/main...HEAD`, en ignorant `specs/` et `src/tests/`,
    Alors la liste est exactement : `M .storybook/docs-container.ts`, `M .storybook/main.ts`, `M .storybook/tsconfig.json` (ajout de `./fixtures/**/*.ts` à `include`, rien d'autre), `A` pour chacun des 4 fichiers de `.storybook/fixtures/`, et `M .claude/skills/issue-stories/SKILL.md` ; aucun fichier de `tokens/`, `TOKENS-*.md`, `src/styles/themes-*/`, `.github/`, `.factory/`, ni `package.json`, `package-lock.json`, `angular.json` n'est modifié.

13. **Le skill de rédaction ne renvoie plus à « l'issue qui l'affiche »**
    Étant donné `.claude/skills/issue-stories/SKILL.md`,
    Quand on lit le paragraphe qui commence par `**Sans Figma, seulement si l'utilisateur le demande**` (ligne 69 sur `main` à `61cd2ac`, seule ligne du fichier qui contient `non-compare-figma`),
    Alors ce paragraphe contient toujours la sous-chaîne `non-compare-figma` ; il contient les sous-chaînes exactes `toute seule` et `.storybook/docs-container.ts` ; il ne contient plus la sous-chaîne exacte `vient de l'issue qui l'affiche` (aujourd'hui : « (la bannière de la page Docs vient de l'issue qui l'affiche) ») ; le reste du fichier est inchangé : `git diff origin/main...HEAD -- .claude/skills/issue-stories/SKILL.md` ne touche que les lignes de ce paragraphe (aucune ligne ajoutée ou retirée ailleurs). Formulation attendue de la parenthèse, par exemple : « (la page Docs affiche la bannière toute seule à partir de ce tag, via `.storybook/docs-container.ts`) » ; seules les trois sous-chaînes sont imposées.

14. **Contrôles du projet au vert, bundle inchangé**
    Étant donné un dépôt propre après `npm ci`,
    Quand on lance `npm run lint`, `npm run build`, `npm test -- --watch=false` et `npm run build-storybook`,
    Alors les quatre commandes sortent avec le code 0 ; le build affiche `Initial total` **≤ 870 kB** (limite de la spec #22, test `budget-initial.acceptance.test.mts`) et il est identique à celui de `main` à `0,01 kB` près (mesuré : 838,40 kB des deux côtés : le changement ne touche que `.storybook/`) ; le build de démonstration (`STORIES_DEMO=1 npm run build-storybook -- --output-dir=<dossier>`) sort aussi avec le code 0.

15. **Rendu dans Storybook (vérification manuelle)**
    Étant donné `STORIES_DEMO=1 npm run storybook` lancé,
    Quand on ouvre http://localhost:6006/?path=/docs/fixtures-meta-avec-le-tag--docs, puis les trois autres pages `fixtures-*`, et qu'on change de thème et de mode dans la barre d'outils,
    Alors la bannière apparaît seulement sur la première, au-dessus du titre, lisible dans les deux modes et dans au moins deux thèmes (dont un du design system et un Material) ; et, avec `npm run storybook` sans la variable, aucun dossier « Fixtures » n'apparaît dans le menu. Contrôle visuel non automatisable (`scripts/captures.mjs` photographie les pages du catalogue, pas Storybook) ; les critères 4 à 11 en couvrent la logique et les mesures.

## Hors périmètre

- Taguer un composant existant (`bouton`, `badge`, …) : aucun n'est « non comparé », et aucune story existante n'est modifiée (critère 8). Les 30 issues #44 à #74 poseront le tag dans leur propre meta.
- Bannière dans le canvas (page d'une story seule), dans l'Introduction, dans l'inventaire ou dans le menu ; pastille ou filtre dans la barre latérale ; page Docs des 3 pages `Fondations/*` (elles n'ont pas de page Docs ; si l'une est un jour taguée et reçoit un `autodocs`, la bannière suivra sans autre changement).
- Lire le tag sur une story seule (seul le tag de la **meta** compte, comme le prévoit le skill de rédaction).
- Une comparaison réelle à Figma, un autre tag, ou un second texte de bannière (le texte est fixe).
- Brancher `/test-stories` (`@storybook/addon-vitest`) : nouvelle dépendance, déjà écartée par les specs #30 et suivantes.
- Modifier `preview.ts`, `storySorts`, `inventaire.ts`, `introduction.mdx`, `.claude/rules/`, `docs/`, `CLAUDE.md`, le site (`src/app/`), `projects/`, `tokens/`, `TOKENS-*.md`, `src/styles/themes-*/`.

## Impact technique

**Fichiers livrés par le dev** (aucun n'est protégé ; `src/tests/` est interdit au dev par factory-guard) :

| Fichier | Changement |
|---|---|
| `.storybook/docs-container.ts` | `DocsContainerTheme` rend `DocsContainer` avec, avant `props.children`, la bannière quand la meta porte le tag. Une fonction pure `metaNonComparee(context)` (`context.resolveOf('meta', ['meta']).preparedMeta.tags.includes(TAG)` dans un `try`/`catch` qui répond `false`) ; un composant `BanniereNonComparee` (`createElement('div', { role: 'note', style })` : `strong` + texte des définitions communes). Style en ligne, jetons seuls : `boxSizing: 'border-box'`, `margin: '0 0 24px'`, `padding: '12px 16px'`, `border: '1px solid var(--mat-sys-outline)'`, `borderRadius: 'var(--mat-sys-corner-small)'`, `background: 'var(--mat-sys-secondary-container)'`, `color: 'var(--mat-sys-on-secondary-container)'`, `font: 'var(--mat-sys-body-medium)'` (valeurs du prototype mesuré). Commentaire JSDoc en français : tag, origine (`.claude/skills/issue-stories/SKILL.md`), cas « page sans fichier attaché », choix de `preparedMeta`. |
| `.storybook/main.ts` | `stories` : les deux globs existants, plus `...(process.env['STORIES_DEMO'] === '1' ? ['./fixtures/**/*.stories.ts'] : [])`, avec un commentaire en français (démonstration de la bannière, `STORIES_DEMO=1`, hors menu par défaut). Le prototype mesuré utilisait un test de valeur non vide ; la spec impose `=== '1'` (critère 4 : `0` ne charge rien). |
| `.storybook/tsconfig.json` | `include` : ajouter `./fixtures/**/*.ts`. |
| `.storybook/fixtures/*.stories.ts` (4 nouveaux) | Les 4 fichiers du Contexte, avec un commentaire de tête par fichier (ce que le cas démontre). Le format est celui des stories existantes (`preview.meta({...})`, `meta.story({...})`, imports de `@storybook/angular-vite`). |
| `.claude/skills/issue-stories/SKILL.md` | Le paragraphe « Sans Figma » : critère 13. |

**Tests d'acceptation** (bot tests, `src/tests/acceptance/43-banniere-non-compare-figma/`, lancés par `npx vitest run --config src/tests/vitest.acceptance.config.mts`, environnement Node) :

- critères 1, 2, 3 (fichiers), 12, 13 : lecture de fichiers et `git diff origin/main...HEAD` (base commune avec `main`, jamais la pointe de `main`) ;
- critères 3 (index), 4 : `buildIndex` de `storybook/internal/core-server` dans un processus enfant par valeur de la variable (déjà utilisé par les tests de #28) ; le build de démonstration sert aussi à lire son `index.json` ;
- critères 5 à 11 : `puppeteer-core` sur le build de démonstration et sur `storybook-static` servis en local (outils de `src/tests/acceptance/30-interrupteur-stories/outils.mts` : serveur, `assurerStorybookConstruit`, `indexStatique`) ; **le build de démonstration va dans son propre dossier** (`--output-dir=`), jamais dans `storybook-static/`, que les autres tests lisent ; axe-core injecté dans l'iframe ; contraste calculé en test, sans dépendance ;
- critère 14 : scripts de `package.json`, `npm run build` (voir `budget-initial.acceptance.test.mts`).

Le rôle tests est limité à `src/tests/` (factory-guard) : si un `*.spec.ts` existant ailleurs devait changer, la correction revient au dev (aucun n'est concerné ici : le changement ne touche ni `src/app/` ni `projects/`).

**Données stockées** : aucune (pas de `localStorage`, aucun format modifié ; le tag n'est qu'une chaîne dans les `tags` d'une meta). **Dépendances** : aucune ajoutée (`storybook` 11.0.3, `@storybook/addon-docs`, `react`, `puppeteer-core`, `axe-core`, `vitest` déjà présents ; `react` est déjà importé par `docs-container.ts`).

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) : `open-questions` : non déclenchée, section vide (le choix conteneur ou bloc, la paire de couleurs et le texte sont tranchés plus haut) ; `user-data` : non déclenchée, aucune donnée stockée ; `new-dependency` : non déclenchée, aucune dépendance ; `security` : non déclenchée, le texte est une constante, rien n'est réaffiché à partir d'une saisie ou d'un paramètre d'URL (le tag vient du code des stories), pas d'authentification, de lien externe ni de secret.
- **Tests existants que cette issue fait échouer par construction** (repérés par `grep -rn "main.ts" src/tests` et lecture ; leur mise à jour revient au **bot tests**, dans `src/tests/` ; le bot lance les dossiers 28, 30, 31, 34, 38, 40 en entier et corrige tout autre échec que cette issue cause) : ce sont des gardes qui comparent le diff de leur propre branche et exigent que `.storybook/main.ts` soit inchangé, alors que cette issue le modifie (ajout de `fixtures`) :

  | Test | Garde qui échoue |
  |---|---|
  | `30-interrupteur-stories/fichiers.acceptance.test.mts`, AC3 | `git diff --quiet origin/main...HEAD` sur `.storybook/main.ts` |
  | `34-case-a-cocher-stories/fichiers.acceptance.test.mts`, AC3 | idem |
  | `38-stories-couleur-interrupteur-case/fichiers.acceptance.test.mts`, AC2 (garde-fou) | `.storybook/main.ts` dans la liste des fichiers inchangés |
  | `40-badge-stories/fichiers.acceptance.test.mts`, AC3 et AC17 | idem |

  Une sortie plausible : retirer `.storybook/main.ts` de ces gardes ou les limiter à la clé `storySorts`. Les tests de **titres** (#28 AC5 et AC6, #30 AC3, #34 AC3, #38 AC12, #40 AC3) **ne changent pas** grâce à la variable (critère 4) ; si le dev rangeait les fichiers de démonstration dans `.storybook/stories/`, ils échoueraient tous (c'est ce que le critère 4 interdit). Les tests de #28 (AC11 : « seuls `main.ts` et la règle sont modifiés »), #30 AC16 et AC17, #31 AC16, #34 AC15 et AC16, #38 (AC2 « périmètre » et « 4 lignes de `styles.scss` ») comparent aussi le diff de leur branche et sont **déjà** en échec sur toute branche non vide (spec #40, Risques) : le critère 14 n'exige donc pas la suite entière verte, seulement les quatre commandes du projet et les tests de #43.
- **Alerte d'accessibilité de la page Docs** : axe signale déjà `landmark-one-main` et `region` sur toute page Docs (pas de `<main>` dans le HTML de Storybook) ; la bannière ajoute un nœud à `region` (`div[role="note"]`, vu dans la mesure sur la page entière) sans changer le diagnostic. Le critère 11 se limite donc à la bannière ; ne pas « corriger » la page Docs ici.
- **Variable d'environnement oubliée** : sans `STORIES_DEMO=1`, la démonstration n'existe pas ; le critère 4 teste les deux cas, le critère 15 le rappelle. Le test de rendu construit lui-même le Storybook de démonstration (build Vite mesuré à 4 s, plus le démarrage d'Angular), à ranger dans un dossier temporaire.
- **Filtre des tags dans la barre latérale** (non vérifié) : Storybook 11 liste les tags des entrées dans son menu de filtre ; `non-compare-figma` pourrait y apparaître dès qu'une meta le porte. Effet bénéfique ou neutre, sans critère ; à regarder au critère 15 lors du premier composant tagué.
- **Test `resolveOf` sur des pages MDX attachées** : le chemin `<Meta of={…} />` (MDX rattaché à un fichier de stories) n'est pas dans le dépôt aujourd'hui ; `resolveOf('meta')` y réussirait et la bannière s'afficherait, ce qui est le comportement voulu mais non mesuré. L'Introduction (MDX non attaché) est le seul cas MDX mesuré.
- **Montée de version de Storybook** : `DocsContextProps.resolveOf`, `preparedMeta` et le DOM `.sbdocs-content` / `.sbdocs-title` sont mesurés avec 11.0.3 ; les critères 5 à 8 détecteraient un changement. Les classes `sbdocs-*` sont celles de Storybook, pas du projet.
- **Contraste dépendant du design system** : la bannière hérite des paires `secondary-container` / `on-secondary-container` des thèmes générés (`src/styles/themes-app/`, hors périmètre). Une régénération des thèmes qui les rapprocherait passerait sous 4,5:1 (le plus bas mesuré : 6,15:1, `app-medium-contrast` sombre) : le critère 11 le détecterait.
- **Tests de rendu dépendants de Chrome** : sans Chrome, les critères 5 à 11 sont « skipped » ; le critère 15 est le repli manuel.
- **Documentation** : `docs/` ne parle ni du conteneur Docs ni des tags (`git grep -n "docs-container" -- docs CLAUDE.md` : aucun résultat) ; rien à y corriger. `CLAUDE.md` n'est pas modifié (la ligne « bundle initial ≈ 825,28 kB » est déjà périmée depuis #38 : 838,40 kB mesurés ; hors périmètre).

## Questions ouvertes

_(aucune)_
