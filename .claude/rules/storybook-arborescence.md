---
paths:
  - ".storybook/stories/**"
---

# Arborescence des stories

Le menu de Storybook reprend celui du catalogue (`localhost:4200`), sans dossier « Composants ». Tous les composants sont des composants **Angular Material**.

**Cette règle prime sur le skill `/write-stories`** : `title` est **obligatoire** dans chaque fichier de stories. Le titre déduit du chemin n'aurait ni accents ni majuscules.

## Forme du titre

`<catégorie>/<composant>` ou, si la famille en a besoin, `<catégorie>/<famille>/<composant>`.

- **Catégorie** : le `label` exact de `CATALOG_CATEGORIES` dans `src/app/core/catalog/catalog.registry.ts` (« Boutons et indicateurs », « Formulaires », « Navigation », « Mise en page », « Popups et modales », « Données »). « Fondations » n'a pas de composant Material : pas de stories.
- **Composant** : le `label` de l'entrée du registre (« Bouton bascule », « Barre d’outils »…), ou le nom du composant Material quand le registre n'a pas d'entrée dédiée (ex. « FAB »).
- **Famille** : un dossier intermédiaire **uniquement** quand plusieurs composants distincts relèvent d'un même type. Aujourd'hui, une seule : **Boutons**. Ne pas créer un dossier pour un composant seul. Une nouvelle famille se décide avec l'utilisateur et s'ajoute à ce tableau.

## Arbre cible

| Catégorie | Famille | Composant (titre complet) | Selecteur Material |
|---|---|---|---|
| Boutons et indicateurs | Boutons | `Boutons et indicateurs/Boutons/Bouton` | `matButton` |
| | | `Boutons et indicateurs/Boutons/FAB` | `matFab`, `matMiniFab` |
| | | `Boutons et indicateurs/Boutons/Bouton icône` | `matIconButton` |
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

Le dossier « Boutons » ne contient que les trois types de boutons (simple, FAB, icône) : au catalogue, ce sont trois sections de l'unique page « Bouton » (« Boutons », « Boutons icône », « Boutons d’action flottants (FAB) »). « Bouton bascule » reste à côté, au niveau de la catégorie : c'est un composant Material à part, avec sa propre page au catalogue.

## Conventions

- Un fichier par entrée de l'arbre, dans `.storybook/stories/`, nommé d'après le composant en kebab-case sans accent (`bouton.stories.ts`, `fab.stories.ts`, `bouton-icone.stories.ts`).
- Un fichier peut regrouper les directives d'un même composant Material (`matFab` et `matMiniFab` dans `fab.stories.ts`).
- Changer un `title` change l'id de la story (`boutons-et-indicateurs-boutons-bouton`) : chercher les anciennes références avant de renommer.
- Si le registre ajoute, renomme ou déplace une catégorie ou une page, mettre à jour ce tableau et les titres concernés.
