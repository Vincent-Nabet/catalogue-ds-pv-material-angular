---
description: Pas de style inline sur un composant Material : le factoriser en classe modificatrice dans sa feuille de surcharge
paths:
  - ".storybook/stories/**"
  - "src/styles/material-angular/**"
  - "src/app/pages/composants/**"
---

# Pas de `style` en ligne sur un composant Material

Le catalogue web a beaucoup de styles posés par l'attribut `style` sur la balise d'un composant (`font-variation-settings` de `mat-icon`, `font-size` / `width` / `height`, `display: flex` d'un groupe…). On ne reproduit pas ce défaut : un `style="…"` sur une balise de composant Material (élément `mat-*` ou hôte de directive : `matButton`, `matBadge`…) est **à factoriser dans une classe** de la feuille de surcharge du composant.

## Règle

- **Stories** (`.storybook/stories/`) : **interdit**. Aucun `style` sur une balise de composant, ni dans le rendu, ni dans le Playground, ni dans le code d'intégration de « Show code ». Si l'exemple du catalogue en a un, on trouve l'équivalent propre dans la feuille du composant.
- **Pages du catalogue** (`src/app/pages/composants/`) : quand on touche une page et qu'on y trouve un style en ligne sur un composant, le factoriser de la même façon. Pas de refonte opportuniste d'une page qu'on n'a pas à modifier (voir `docs/integration-storybook.md` § 4.1).

## Comment

1. Une **classe modificatrice scopée par l'élément du composant** (`mat-icon.filled`, `mat-icon.size-48`, `mat-radio-group.vertical`), jamais une classe nue, dans `src/styles/material-angular/<composant>.scss`, dans `@layer material-angular`, exposée par le mixin `theme()`.
2. Jetons d'abord (`mat.<composant>-overrides`), sinon propriété CSS standard posée sur l'élément public. Mêmes interdits que `material-angular-selecteurs.md` : aucune classe interne `.mat-mdc-*`, aucun `::ng-deep`.
3. Noms courts, en anglais, cohérents avec l'existant (`small | large` dans `button.scss`). Les classes se combinent entre elles (`class="filled size-48 primary"`) : vérifier que deux classes ne s'écrasent pas sur la même propriété (par exemple en passant par des variables CSS lues par une règle unique).
4. Le code d'intégration (« Show code ») n'écrit que la classe.
5. **Portée** : comme les classes de couleur et les tailles de bouton, dans `theme()` : sous les thèmes du design system seulement, sans effet sous une palette Material (`azur`…).

## Ce qui n'est pas concerné

Les `style` des `<div>` et `<span>` de mise en page qui entourent les exemples dans le rendu d'une story (grille, espacement, largeur de démo) : ils ne sont pas sur un composant.

## Vérifier

`grep -n '<mat-[^>]*style=' .storybook/stories/<composant>.stories.ts` ne trouve rien (penser aussi aux hôtes de directive : `<button matButton … style=`, `<mat-icon matBadge … style=`).
