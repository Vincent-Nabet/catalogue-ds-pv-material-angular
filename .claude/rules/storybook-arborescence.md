---
paths:
  - ".storybook/stories/**"
  - ".storybook/inventaire.ts"
  - ".storybook/main.ts"
---

# Arborescence des stories

Le menu de Storybook reprend celui du catalogue (`localhost:4200`), sans dossier « Composants ». Tous les composants sont des composants **Angular Material**.

**Cette règle prime sur le skill `/write-stories`** : `title` est **obligatoire** dans chaque fichier de stories. Le titre déduit du chemin n'aurait ni accents ni majuscules.

## Forme du titre

`<catégorie>/<composant>` ou, si la famille en a besoin, `<catégorie>/<famille>/<composant>`.

- **Catégorie** : le `label` exact de `CATALOG_CATEGORIES` dans `src/app/core/catalog/catalog.registry.ts` (« Boutons et indicateurs », « Formulaires », « Navigation », « Mise en page », « Popups et modales », « Données »). « Fondations » (3 pages : Couleurs, Typographie, Formes et espacements) n'a pas de composant Material mais a ses stories : voir la section « Fondations » ci-dessous.
- **Composant** : le `label` de l'entrée du registre (« Bouton bascule », « Barre d’outils »…), ou le nom du composant Material quand le registre n'a pas d'entrée dédiée (ex. « FAB »).
- **Famille** : un dossier intermédiaire **uniquement** quand plusieurs composants distincts relèvent d'un même type. Aujourd'hui, une seule : **Boutons**. Ne pas créer un dossier pour un composant seul. Une nouvelle famille se décide avec l'utilisateur et s'ajoute à ce tableau.

## Arbre cible

| Catégorie | Famille | Composant (titre complet) | Selecteur Material |
|---|---|---|---|
| Boutons et indicateurs | Boutons | `Boutons et indicateurs/Boutons/Bouton` | `matButton` |
| | | `Boutons et indicateurs/Boutons/Bouton icône` | `matIconButton` |
| | | `Boutons et indicateurs/Boutons/FAB` | `matFab`, `matMiniFab` |
| | | `Boutons et indicateurs/Bouton bascule` | `mat-button-toggle` |
| | | `Boutons et indicateurs/Badge` | `matBadge` |
| | | `Boutons et indicateurs/Icône` | `mat-icon` |
| | | `Boutons et indicateurs/Barre de progression` | `mat-progress-bar` |
| | | `Boutons et indicateurs/Indicateur circulaire` | `mat-progress-spinner` |
| | | `Boutons et indicateurs/Ripple` | `matRipple` |
| Formulaires | | `Formulaires/Champ de saisie`, `Autocomplétion`, `Liste déroulante`, `Case à cocher`, `Bouton radio`, `Interrupteur`, `Curseur`, `Sélecteur de date`, `Sélecteur d’heure`, `Chips` | |
| Navigation | | `Navigation/Barre d’outils`, `Menu latéral`, `Menu`, `Onglets` | |
| Mise en page | | `Mise en page/Carte`, `Séparateur`, `Liste`, `Grille`, `Panneau extensible`, `Étapes`, `Arbre` | |
| Popups et modales | | `Popups et modales/Boîte de dialogue`, `Feuille du bas`, `Snackbar`, `Infobulle` | |
| Données | | `Données/Tableau`, `Tri`, `Pagination` | |

Le dossier « Boutons » ne contient que les trois types de boutons (simple, icône, FAB) : au catalogue, ce sont trois sections de l'unique page « Bouton » (« Boutons », « Boutons icône », « Boutons d’action flottants (FAB) »). « Bouton bascule » reste à côté, au niveau de la catégorie : c'est un composant Material à part, avec sa propre page au catalogue.

## Fondations

Les stories `Fondations/Couleurs`, `Fondations/Typographie` et `Fondations/Formes et espacements` (`fondations-<id>.stories.ts`) rendent les pages de la bibliothèque **`@isagri/catalogue-fondations`** (`projects/fondations/`, voir `docs/bibliotheque-fondations.md`), telles que le catalogue les affiche : pas de copie du code des pages dans `.storybook/`.

- **Storybook ne dépend du site que par ses feuilles de styles** (`src/styles.scss`, `src/styles/themes-app/`, dont `families.ts` pour la liste des familles). Ne rien importer de `src/app/` dans `.storybook/` : le thème vient de `provideHtmlClassTheme()` (déclaré dans `preview.ts`) et la barre d'outils de `.storybook/themes.ts`.
- Un export `Page` par fichier, mise en page `padded`, `render: () => ({ template: '<app-…-page />' })`. Pas de `autodocs` : la page est déjà son propre document.
- Ajouter une famille de couleur, un jeton ou une paire de contraste ne demande **aucune** modification de ces stories.

## Conventions

- Un fichier par entrée de l'arbre, dans `.storybook/stories/`, nommé d'après le composant en kebab-case sans accent (`bouton.stories.ts`, `fab.stories.ts`, `bouton-icone.stories.ts`).
- Un fichier peut regrouper les directives d'un même composant Material (`matFab` et `matMiniFab` dans `fab.stories.ts`).
- Changer un `title` change l'id de la story (`boutons-et-indicateurs-boutons-bouton`) : chercher les anciennes références avant de renommer.
- Si le registre ajoute, renomme ou déplace une catégorie ou une page, mettre à jour dans la même tâche ce tableau, les titres concernés, **l'inventaire** (section suivante) **et `storySorts`** dans `.storybook/main.ts` : trois endroits à garder alignés sur `catalog.registry.ts` (`storySorts`, `inventaire.ts`, ce tableau).
- **Ordre du menu** : `storySorts` de `.storybook/main.ts` (liste écrite en dur, libellés exacts, aucun import du registre) range Introduction, puis les catégories et les pages dans l'ordre de `CATALOG_CATEGORIES` et `CATALOG`. Storybook 11 ne lit pas le tri déclaré dans les paramètres de la preview : ne le déclarer que dans `main.ts`. Une story dont le `title` reprend un libellé de la liste se range seule ; un libellé absent ou mal écrit (accent, apostrophe `’`) range l'entrée en fin de niveau, sans erreur.

## Inventaire de la page Introduction (à tenir à jour)

La page `.storybook/stories/introduction.mdx` affiche l'inventaire de tous les composants avec un lien vers leur **page Docs** (`?path=/docs/<titre-en-kebab>--docs`), pas vers une story : le lien est dérivé de `story` en retirant le suffixe `--<story>`. Elle lit ses données dans **`.storybook/inventaire.ts`** (`INVENTAIRE`) : c'est la source de vérité de ce qui est « Stories » ou « À venir ». Les compteurs de la page sont calculés, ne jamais les écrire à la main.

**Dans la même tâche que la story, et sans attendre qu'on le demande**, mettre `inventaire.ts` à jour :

- **Création d'un fichier de stories** : renseigner `story` sur la carte du composant avec l'id de sa story d'ouverture (en général `Playground`). Cet id est le titre en kebab-case suivi de `--` et de l'export en kebab-case : `Boutons et indicateurs/Boutons/FAB` + `Playground` donne `boutons-et-indicateurs-boutons-fab--playground`. Ne pas le deviner : le lire dans `npx storybook tools docs list` ou dans `http://localhost:6006/index.json`.
- **Composant absent de l'inventaire** (nouvelle page au catalogue, nouvelle famille) : ajouter l'entrée (`label`, `icon` Material Symbols repris du registre, `api` = sélecteur ou API Material réel) à la bonne catégorie, dans l'ordre du menu du catalogue.
- **Renommage ou déplacement d'un `title`, suppression d'un fichier, de l'export d'ouverture** : corriger ou retirer `story`, sinon le lien de la carte est cassé.
- **Renommage d'une catégorie ou d'une page au registre** : aligner `label` et la catégorie.

L'ordre du menu se règle à part, dans `storySorts` de `.storybook/main.ts` : à garder aligné, avec `inventaire.ts`, sur `catalog.registry.ts` (mêmes catégories, mêmes pages, même ordre).

Avant de rendre la main, vérifier le résultat : ouvrir `http://localhost:6006/?path=/docs/introduction--docs`, contrôler que la carte du composant est cliquable (badge « Stories ») et que le clic ouvre la page Docs du bon composant. Dire à l'utilisateur ce qui a changé dans l'inventaire.
