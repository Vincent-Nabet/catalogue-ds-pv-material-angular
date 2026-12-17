---
name: issue-stories
description: Rédige l'issue GitHub des stories Storybook d'un composant Material du catalogue, sur le modèle de l'issue #30 (collecte du contexte, comparaison avec Figma, questions propres au composant), et ne la crée qu'après un go explicite. À lancer pour « crée l'issue des stories du composant <libellé> » ou /issue-stories <composant>.
argument-hint: <composant (id du registre ou libellé)>
---

# Rédiger l'issue des stories d'un composant

## Appel

`/issue-stories <composant>`, où `<composant>` est l'`id` d'une entrée du registre (`interrupteur`, `case-a-cocher`…) ou son libellé (« Case à cocher »). La casse et les accents du libellé sont tolérés ; si le composant ne correspond à aucune entrée du registre, ou à plusieurs, s'arrêter et demander lequel est visé.

Le résultat est une issue rédigée sur le gabarit `modele-issue.md` (dans ce dossier), tiré de l'issue #30 : mêmes sections, même périmètre, mêmes critères, avec les valeurs propres au composant. Le skill ne pose que les questions propres au composant : tout le reste est fixé ci-dessous.

## Décisions figées

Ces décisions valent pour toutes les issues de stories ; ne pas les remettre en question auprès de l'utilisateur.

1. **Langue** : l'issue est rédigée en français (seuls les titres de section du gabarit, `What is the problem?` et `Evidence`, restent en anglais), comme les règles `.claude/rules/`.
2. **Couleur dans le périmètre** : chaque issue ajoute les classes de couleur globales du composant, sur le modèle de `src/styles/material-angular/button.scss` (déjà faits : `slide-toggle.scss`, `checkbox.scss`, `badge.scss`) : `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`, le défaut de Material pour le composant restant **sans classe** (le chercher dans `_m3-<composant>.scss`, ne pas le supposer : il vaut `primary`, mais aussi `secondary`, `error`, un neutre `surface`…). Jetons uniquement (décision 3), repris du mixin du composant dans `src/styles/_roles.scss` quand il existe ; `secondary`, `tertiary`, `error` lisent `--mat-sys-*`, `success`, `info`, `warning` lisent `--app-color-*`. L'issue demande aussi le contrôle `color` du Playground et une story `Colors` au code d'intégration littéral. Hors périmètre : les familles personnalisées `--app-color-*` détectées automatiquement (classe `perso`, `ColorFamilyScope`) et la refonte de la page du catalogue (ses classes locales restent). Seule exception : un composant sans aucune couleur (la page n'en montre aucune, aucun mixin dans `_roles.scss`, aucun jeton d'accent dans `_m3-<composant>.scss`), à prouver dans l'issue. Figma ne définit pas les couleurs nommées ; un écart de couleur avec la maquette est noté dans « Hors périmètre », jamais corrigé.
3. **Jetons uniquement** : un écart de taille ou de forme ne se corrige que par les jetons `mat.<composant>-overrides`, selon `.claude/rules/material-angular-selecteurs.md` (jamais de classe interne `.mat-mdc-*` ni `::ng-deep`). Si les jetons ne suffisent pas, s'arrêter et demander.
4. **Figma par le MCP desktop seulement** : la maquette se lit avec le serveur MCP Figma desktop (fichier du design system ouvert chez l'utilisateur). Si le MCP est inaccessible, si la sélection est vide ou si le nœud du composant est introuvable, s'arrêter et alerter l'utilisateur : pas d'autre source (ni capture, ni URL, ni MCP distant, ni mémoire).
5. **Aucune création sans go explicite** : l'issue n'est créée qu'après un go explicite de l'utilisateur sur le brouillon (« go », « crée-la »…). Une absence de réponse, une remarque ou une question n'est pas un go.

## Procédure

Suivre les étapes dans l'ordre. Ne rien écrire dans le dépôt : le skill lit, compare, demande, rédige et crée l'issue.

### 1. Collecte du contexte

Lire, pour le composant visé :

- **Registre** `src/app/core/catalog/catalog.registry.ts` : `id`, `label`, catégorie (son `label` exact), `api` (sélecteur Material), icône.
- **Page du catalogue** `src/app/pages/composants/<id>/<id>.page.ts` : les sections (`app-specimen-section`, `title`) et leurs exemples (`app-specimen`, `label`, `api`), qui deviennent les stories ; la section « Personnalisation (jetons) » éventuelle ; les entrées publiques utilisées, qui deviennent les contrôles du Playground.
- **Inventaire** `.storybook/inventaire.ts` : l'entrée du composant (son `label`) et l'absence de champ `story`. Si le champ `story` est déjà renseigné, s'arrêter et le signaler.
- **Stories existantes** `.storybook/stories/` : vérifier qu'aucun fichier ne couvre déjà le composant ; `bouton.stories.ts` sert de modèle.
- **Règles** :
  - `.claude/rules/storybook-arborescence.md` : le titre Storybook (`<catégorie>/<composant>` ou `<catégorie>/<famille>/<composant>`) d'après l'arbre cible ;
  - `.claude/rules/storybook-code-integration.md` : `autodocs`, Playground, code d'intégration en littéral, `controls.include` ;
  - `.claude/rules/material-angular-selecteurs.md` : surcharges par jetons uniquement.
- **Jetons de Material** : `node_modules/@angular/material/<composant>/_m3-<composant>.scss` (tailles, formes, épaisseurs par défaut) et la classe Material du composant (`MatSlideToggle`, `MatCheckbox`…) dans `node_modules/@angular/material/<composant>/`.
- **Surcharges existantes** : `src/styles/material-angular/` (un fichier par composant), pour savoir si une surcharge existe déjà.
- **Couleur** : le mixin du composant dans `src/styles/_roles.scss` (`roles.<composant>(…)`, ce que la page du catalogue pose pour chaque rôle), les classes de couleur locales de la page (`.secondaire`, `.tertiaire`, `.perso`…) et le défaut de couleur du composant dans `_m3-<composant>.scss`. Pour un composant à overlay, la façon dont la classe atteint le panneau par l'API publique (`panelClass`, `class` du menu, `matTooltipClass`).

Repérer les cas particuliers qui changent le périmètre ou les tests :

- composant à **overlay** (menu, liste déroulante, autocomplétion, sélecteur de date, infobulle, boîte de dialogue…) : le panneau s'ouvre hors du canvas, les tests `play` doivent l'ouvrir et le chercher dans le document ;
- composant de **formulaire** (champ, case à cocher, bouton radio, curseur…) : l'intégration à un formulaire (Signal Forms) est hors périmètre par défaut ;
- composant qui demande des fournisseurs (libellés français de `core/i18n/intl-fr.ts`, adaptateur de dates) ou des données (tableau, arbre) ;
- composant sans entrée dédiée au registre, ou famille de composants (règle d'arborescence).

### 2. Comparaison avec Figma

Avec le serveur MCP Figma desktop uniquement :

1. Demander à l'utilisateur de sélectionner le composant dans le fichier du design system ouvert dans Figma, ou de donner son nœud (`<nombre>:<nombre>`) ; ne jamais réutiliser un nœud d'une autre issue.
2. `get_metadata` sur la sélection ou le nœud : nom du composant, liste des variantes (propriétés et valeurs).
3. `get_design_context` (et `get_screenshot` au besoin) sur le nœud : dimensions, arrondis, contours, espacements, tailles d'icône et de halo.
4. Comparer aux jetons par défaut du fichier `_m3-<composant>.scss` :
   - **taille** (hauteur, largeur, poignée, icône, halo d'état) ;
   - **forme** (arrondis, contour, épaisseur) ;
   - **couleur** : relever les écarts seulement pour les citer en « Hors périmètre » (décision figée 2).
5. Dresser la liste des écarts de taille et de forme, valeur Figma contre valeur Material.

Si le MCP est inaccessible, si la sélection est vide ou si le nœud est introuvable : s'arrêter et alerter l'utilisateur, sans continuer avec une autre source.

Le nœud n'est jamais écrit dans ce skill ni dans le gabarit : il est propre à chaque issue et va dans `{{noeud-figma}}`.

**Sans Figma, seulement si l'utilisateur le demande** (« sur le catalogue uniquement », « non comparé à Figma ») : sauter cette étape et la décision figée 4, ne pas appeler le MCP. Dans le gabarit, retirer les phrases de comparaison et le nœud (`{{noeud-figma}}`, `{{nom-figma}}`, `{{variantes-figma}}`, `{{bilan-comparaison}}`, la puce Figma d'« Evidence »), mettre en tête du corps une bannière « ⚠️ **Non comparé à Figma.** … » et le tag `non-compare-figma` dans les `tags` de la meta du fichier de stories (la page Docs affiche la bannière toute seule à partir de ce tag, via `.storybook/docs-container.ts`), et reprendre la mention dans « Hors périmètre » et « Evidence ».

### 3. Questions à l'utilisateur

Poser en un seul tour, avec un seul appel `AskUserQuestion` (4 questions au plus), uniquement les questions propres au composant que la collecte et Figma n'ont pas tranchées :

- pour chaque écart de taille ou de forme : le corriger par jetons `mat.<composant>-overrides` (fichier `src/styles/material-angular/<composant>.scss`) ou le laisser hors périmètre ;
- les contrôles du Playground quand le choix n'est pas évident (entrées secondaires, états) ;
- les stories à reprendre quand une section de la page ne se transpose pas (exemple dépendant du site, overlay, données) ;
- un cas particulier repéré à la collecte (formulaire, fournisseurs, famille).

Recommander une option par question (la première, marquée « (Recommandé) »). Sans écart ni doute, ne poser aucune question et le dire. Ne pas redemander ce que les décisions figées tranchent.

### 4. Rédaction du brouillon

Partir de `modele-issue.md` :

- remplacer chaque placeholder `{{…}}` par la valeur du composant, par exemple `{{libelle}}` (libellé du registre), `{{id}}` (id du registre), `{{api}}` (sélecteur Material), `{{titre-storybook}}` (titre selon la règle d'arborescence), `{{noeud-figma}}` (nœud Figma), `{{fichier-jetons}}` (chemin `@angular/material/<composant>/_m3-<composant>.scss`), `{{classe-material}}`, `{{fichier-material}}`, `{{nom-figma}}`, `{{variantes-figma}}`, `{{bilan-comparaison}}`, `{{article-libelle}}` (libellé en minuscules précédé de « de l' », « de la » ou « du » selon le genre, ou de « des » pour un libellé au pluriel, pour le titre : « de l'interrupteur », « de la case à cocher », « des onglets »), `{{le-libelle}}` (libellé en minuscules précédé de l'article défini « l' », « la », « le » ou, pour un libellé au pluriel, « les », au milieu de la phrase d'ouverture : « l'interrupteur », « la case à cocher », « les onglets ») ;
- les libellés au pluriel du registre (« Onglets », « Étapes », « Chips ») gardent le pluriel partout : les phrases du gabarit sont tournées pour rester invariables en nombre (« Storybook affiche … », « la page du catalogue ») ; relire le brouillon pour qu'aucun accord (verbe, possessif, adjectif) ne suppose un singulier ;
- remplacer chaque consigne entre crochets par le texte du composant, d'après la collecte, Figma et les réponses ;
- garder les sections dans l'ordre et sans les renommer ; ne retirer que le commentaire d'en-tête ;
- vérifier qu'aucun `{{` ni `[` de consigne ne reste.

Montrer à l'utilisateur le titre et le corps complets du brouillon, puis attendre.

### 5. Création de l'issue

Seulement après un go explicite sur le brouillon (les corrections demandées sont appliquées et le brouillon remontré avant) :

```sh
gh issue create --label enhancement --label factory:intake --title "Ajouter les stories {{article-libelle}} ({{titre-storybook}})" --body-file <fichier du brouillon>
```

Le titre est celui du commentaire d'en-tête de `modele-issue.md`, placeholders remplacés : « Ajouter les stories de l'interrupteur (Formulaires/Interrupteur) ». Écrire le corps dans un fichier temporaire du répertoire de travail de la session (hors dépôt) et le passer par `--body-file`. Le label `factory:intake` fait entrer l'issue dans la prochaine boucle de la factory : sans lui, elle n'est pas traitée. Ne poser aucun autre label (les autres `factory:*` et les `human:*` sont gérés par la factory et le mainteneur) et ne pas modifier l'issue ensuite. Donner le lien de l'issue créée.

## Limites

- Le skill n'écrit pas les stories : aucun fichier sous `.storybook/stories/`, ni `.storybook/inventaire.ts`, ni surcharge de styles. Ces changements sont l'objet de l'issue.
- Il ne modifie pas les règles `.claude/rules/` ni les autres skills ; une règle qui manque se signale à l'utilisateur.
- Il ne traite qu'un composant par appel.
- Sans le MCP Figma desktop, il ne peut pas aboutir (décision figée 4).
- Il ne commite rien et ne crée pas de branche.
