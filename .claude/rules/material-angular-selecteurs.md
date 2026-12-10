---
description: Ne jamais cibler les classes internes d'Angular Material dans le CSS/SCSS du projet
paths:
  - "src/**/*.scss"
  - "src/app/**/*.page.ts"
  - ".storybook/**"
---

# Surcharger Angular Material sans classes internes

Les classes générées par Angular Material (`.mat-mdc-*`, `.mdc-*`, `.mat-focus-indicator`, `.mat-mdc-button-persistent-ripple`, etc.) ne font pas partie de l'API publique : elles peuvent être renommées ou supprimées à chaque version. **Ne jamais écrire un sélecteur qui en dépend**, ni `::ng-deep`, ni `[class*="mat-"]`, ni copier un sélecteur trouvé dans les DevTools.

## Ordre de préférence

1. **Jetons** : `mat.<composant>-overrides((…))` (noms validés à la compilation) avec les variables `--mat-sys-*` ou `--md-sys-*` du thème. Pour connaître les jetons d'un composant : `node_modules/@angular/material/<composant>/_m3-<composant>.scss`.
2. **API publique du composant** : entrées et directives (`matButton="filled"`, `disabledInteractive`, `panelClass`…), éléments (`mat-icon`, `mat-grid-tile`), attributs écrits dans le template. Les attributs de directive, y compris les formes historiques (`mat-flat-button`, `mat-fab`…), sont des sélecteurs autorisés.
3. **Pseudo-classes natives et attributs ARIA** pour les états : `:hover`, `:active`, `:disabled`, `[aria-disabled='true']`, `[aria-expanded]`, `[aria-selected]`, `[aria-checked]`. Vérifier dans le DOM rendu (Storybook) quels attributs Material pose, plutôt que deviner.
4. **Classe du projet** posée par le template (`class="secondary"`, `panelClass`), quand le composant n'expose pas d'attribut utilisable (ex. liaison dynamique `[matButton]="x"` qui ne rend pas l'attribut). Pas de préfixe obligatoire (`.secondary`, `.small`…), à condition que le sélecteur reste scopé par l'attribut du composant (`[matButton].secondary`), jamais une classe nue.
5. **Dernier recours** : une classe interne, uniquement après accord de l'utilisateur, isolée en un seul endroit, avec un commentaire qui dit pourquoi aucune option ci-dessus ne marche et quelle version de Material est visée.

Si seul le dernier recours résout le besoin : **s'arrêter et poser la question**, ne pas le faire en silence.

## Convention du dossier `src/styles/material-angular/`

- Un fichier par composant Material officiel (`button.scss`…), qui expose un mixin `theme()`.
- `styles.scss` l'inclut dans le bloc des thèmes du design system, pas dans les thèmes Angular Material prédéfinis.
- Les règles sont dans `@layer material-angular` : une surcharge locale hors couche (classe de page, rôle de couleur) garde la main.
- Couleurs et formes uniquement par variables du thème, jamais en dur.

## Existant

Quelques sélecteurs internes existent déjà (`.mat-mdc-menu-panel` dans `styles.scss`, `.mat-grid-tile-footer` dans la page grille, etc.). Ne pas les étendre ; ne les corriger que si la tâche le demande.
