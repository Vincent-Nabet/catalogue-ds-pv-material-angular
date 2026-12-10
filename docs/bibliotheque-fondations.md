# Bibliothèque `@isagri/catalogue-fondations`

Les pages **Fondations** (Couleurs, Typographie, Formes et espacements) et tout ce dont elles ont besoin vivent dans une **bibliothèque Angular buildable et publiable**, `projects/fondations/`. Le catalogue (`localhost:4200`) et Storybook l'utilisent tous les deux : la source est écrite une seule fois.

## Pourquoi

Les stories Fondations de Storybook doivent pouvoir changer d'outil sans emporter le code de l'application. La bibliothèque ne connaît donc ni `ThemeService`, ni le registre, ni le shell, ni la liste des thèmes du site. **Seules les feuilles de styles** sont une dépendance de l'hôte (voir « Ce que l'hôte doit fournir »).

## Points d'entrée

Quatre points d'entrée (ng-packagr), déclarés dans le champ `exports` de `projects/fondations/package.json`. Importer le bon : un point d'entrée est chargé en entier, et le point d'entrée principal ne doit pas aspirer les pages dans le bundle initial du site.

| Import | Contenu | Dossier |
|---|---|---|
| `@isagri/catalogue-fondations` | Contrat de thème : `FONDATIONS_THEME`, `FondationsTheme`, `provideHtmlClassTheme()`, `injectThemeKey()`, `injectIsDesignSystem()` | `src/lib/theme-key.ts` |
| `@isagri/catalogue-fondations/tokens` | `color-roles`, `contrast` (WCAG 2.x), `contrast-status`, `discover-tokens`, `read-css`, `TokenCatalog` | `tokens/` |
| `@isagri/catalogue-fondations/shared` | `Specimen`, `SpecimenSection`, `TokenBadge`, `MissingTokens`, `SnippetDialog` | `shared/` |
| `@isagri/catalogue-fondations/pages` | `CouleursPage`, `TypographiePage`, `FormesEspacementsPage` | `pages/` |

Les alias de chemin du dépôt (`tsconfig.json`, `paths`) pointent vers **la source** de chaque point d'entrée : le site et Storybook n'ont pas besoin de construire la bibliothèque pour la lire.

**Mesure à refaire à chaque changement de frontière** : importer le point d'entrée principal depuis le shell est sans danger, mais importer `…/shared` ou `…/pages` depuis du code du bundle initial les y embarque. Sur `main`, le bundle initial de l'application pesait 805,5 kB (`main`) avant la bibliothèque ; un point d'entrée unique le faisait passer à 885 kB, d'où le découpage.

## Ce que l'hôte doit fournir

1. **Le thème** : un fournisseur pour `FONDATIONS_THEME` (`{ key, isDesignSystem }`, deux signaux).
   - Catalogue : `src/app/core/theme/fondations-theme.ts`, branché dans `app.config.ts`, lit `ThemeService`.
   - Storybook : `provideHtmlClassTheme({ isDesignSystem })`, déclaré dans `.storybook/preview.ts`. Il lit les classes `theme-*`, `scheme-*`, `density-*` de `<html>` (`MutationObserver`).
2. **Les feuilles de styles** : `styles.scss` (classe globale `.page-intro`, classes de page Fondations, rôles `--mat-sys-*`) et le thème du design system (`styles/themes-app/`). Elles restent dans `src/` : l'hôte peut pointer vers un autre jeu.
3. **Les polices et icônes** : Poppins et Material Symbols (les composants emploient `<mat-icon>`).

Dépendances de pair : `@angular/core`, `@angular/common`, `@angular/material`, `@angular/cdk` (`^22.3.0`).

## Commandes

```bash
ng build fondations          # construit le paquet dans dist/fondations/ (4 points d'entrée)
ng test fondations --watch=false
ng lint fondations
```

Publication éventuelle : `cd dist/fondations && npm publish`. Rien n'est automatisé.

## Limites connues

- **Préfixe de sélecteur `app-`** : les composants gardent leurs sélecteurs (`app-specimen`, `app-couleurs-page`…) pour ne pas modifier les 35 pages de composants. Avant une publication, renommer le préfixe évite les collisions avec les `app-*` d'une application cliente.
- Les composants ont leur texte en **français** (interface uniquement en français, comme le reste du projet).
- La page « Matrice de contraste » (débranchée) et `color-families` restent dans le site : ils dépendent de la liste des thèmes.
- Le `README.md` de `projects/fondations/` est celui que génère Angular, à réécrire avant publication.
