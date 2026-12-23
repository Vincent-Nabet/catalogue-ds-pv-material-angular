# Feuille de route : poids du design system dans le bundle initial

> Document de passation pour une session dédiée. Il est volontairement séparé de `docs/integration-storybook.md` : le chantier d'intégration des stories ne doit plus être pollué par ce sujet. État décrit : **2026-12-21**, branche `feat/stories-composants-restants`, après les stories du champ de saisie (#49) et du curseur (#54) (livrées dans l'arbre de travail, en attente de vérification et de commit par le mainteneur). **Rien n'a encore été modifié pour ce sujet** : tout ce qui suit est un constat, une hypothèse ou un plan.

## 1. Le problème en une phrase

Chaque feuille de surcharge du design system (`src/styles/material-angular/<composant>.scss`) ajoute du CSS au bundle initial du catalogue ; avec 24 composants encore à livrer, le budget actuel (avertissement 880 kB, test d'acceptation #22 : T ≤ 870 kB) sera dépassé dès la prochaine paire. Il faut décider comment faire entrer le design system dans le budget, ou comment changer le budget, **sans casser le rôle de ces feuilles**.

## 2. Ce qui est établi (à ne pas remettre en cause sans raison)

Décisions du mainteneur, dans cette conversation :

1. **Le design system sera utilisé dans de vrais sites Angular, pas seulement dans Storybook.** Les feuilles `src/styles/material-angular/*.scss` sont donc **le livrable**. Les charger uniquement dans Storybook est exclu : le catalogue ne montrerait plus ce qu'un vrai site obtient.
2. **Dans un vrai site, les classes de thème seront posées sur `<html>`**, comme dans le catalogue (`html.theme-app…`, `html.theme-importe`). Le contrat de scope actuel (voir § 3) reste donc valable.
3. **Les classes de couleur, de taille et d'axes (`secondary`, `vertical`, `size-48`…) n'ont d'effet que sous un thème du design system**, pas sous une palette Material (`azur`). Décision déjà prise (`docs/integration-storybook.md` § 7) ; elle devra figurer dans la documentation destinée aux consommateurs.
4. Les règles du projet restent : jetons uniquement (`mat.<composant>-overrides`), aucune classe interne `.mat-mdc-*` / `.mdc-*`, aucun `::ng-deep` (`.claude/rules/material-angular-selecteurs.md`), pas de `style` en ligne sur un composant (`.claude/rules/material-angular-pas-de-style-inline.md`), `src/styles/themes-*/` et `tokens/` **ne se modifient pas à la main**, un budget ne se relève qu'avec mesure et justification (`CLAUDE.md`).

## 3. Comment les feuilles sont branchées aujourd'hui

- `angular.json`, cible `build` : `styles = ['src/styles.scss', 'src/styles/themes-app/index.css']` ; budgets `initial` 880 kB (avertissement) / 1 MB (erreur), `anyComponentStyle` 5 kB / 8 kB. Les cibles `storybook` et `build-storybook` n'ont **pas** d'option `styles` (Storybook reprend probablement celles de `build` ; **non vérifié**).
- `src/styles.scss` : `@use './styles/material-angular/<x>' as material-<x>;` pour chaque feuille, puis, dans un bloc unique :

  ```scss
  :is(#{$selecteurs-themes-app}) {   // 'html.theme-importe, html.theme-app, html.theme-app-…' (construit depuis themes-app.$classes)
    @include material-button.theme();
    …
  }
  ```

  Le scope par thème vient donc **de `styles.scss`**, pas des feuilles : un site peut inclure les mixins dont il a besoin dans son propre bloc, avec ses classes.
- Chaque feuille expose `@mixin theme()`, dont les règles sont dans `@layer material-angular`, scopées par l'élément public (`mat-form-field.secondary`) et posées avec `mat.<composant>-overrides` (jetons). Couleurs : `--mat-sys-*` (`secondary`, `tertiary`, `error`) et `--app-color-*` (`success`, `info`, `warning`, avec variantes `-container`). Le défaut de Material reste **sans classe** ; quand il est neutre, le contrôle Storybook a la valeur `default`.
- 13 feuilles existent : `badge`, `button`, `button-toggle`, `checkbox`, `fab`, `form-field`, `icon`, `icon-button`, `progress-bar`, `progress-spinner`, `radio`, `slide-toggle`, `slider`.
- `src/styles/_roles.scss` contient des mixins par composant (`roles.form-field()`, `roles.slider()`, `roles.radio()`…) **utilisés par les pages du catalogue** (classes locales `.secondaire`, `.perso`…). Ils ne couvrent en général que `secondary`, `tertiary`, `error` (et `custom`) : pour `success`, `info`, `warning`, chaque feuille globale réécrit **les mêmes jetons** dans un mixin local sur une table `$roles`. C'est une duplication, et une piste de factorisation.

## 4. Mesures disponibles

`npm run build` (≈ 20 s), ligne `Initial total` :

| Date | Étape | Bundle initial |
|---|---|---|
| (livraison de #22) | référence | 825,28 kB |
| 2026-12-21 | après #47 + #53 | 842,56 → 847,58 kB (+5,02) |
| | après #44 + #45 | → 850,96 kB (+3,38) |
| | classes modificatrices (remplacent les `style` en ligne) | → 853,41 kB (+2,45) |
| | après #49 + #54 | → **867,80 kB (+14,39)** |

État actuel : `main` 730,11 kB, `styles` **137,69 kB bruts**, total 867,80 kB bruts pour **155,19 kB transférés** (`styles` : 9,68 kB transférés). Marge : 12,20 kB sous l'avertissement à 880 kB, **2,20 kB** sous la limite de 870 kB du test d'acceptation #22.

Estimation grossière du CSS compilé par feuille (mesure faite avec **un seul** sélecteur de thème en préfixe, donc **sans** la multiplication du préfixe `:is(...)` du catalogue) : `form-field` ≈ 7,6 kB, `slider` ≈ 5,3 kB, `radio` ≈ 2,5 kB, `progress-bar` ≈ 1,1 kB. Le coût dépend du nombre de jetons posés × 7 couleurs (noms de jetons très longs, par exemple `--mat-form-field-outlined-hover-outline-color`).

Méthode de mesure par feuille, sans toucher au projet : écrire dans un dossier temporaire un fichier `@use 'styles/material-angular/<x>' as m; :is(html.theme-app) { @include m.theme(); }` puis `npx sass --load-path=src --load-path=node_modules --style=compressed <fichier> | wc -c`.

**À savoir** : le budget Angular compte la **taille brute**. Le CSS se compresse environ 14 fois ici (137,69 → 9,68 kB) : +14 kB bruts ≈ +1 kB sur le réseau. À ma connaissance Angular n'offre pas de budget sur la taille compressée (**non vérifié**).

## 5. Contraintes de test à connaître avant de changer un chiffre

- `src/tests/acceptance/budget-initial.acceptance.test.mts` et `documentation.acceptance.test.mts` vérifient que **T, W et la marge** écrits dans `CLAUDE.md`, `docs/architecture.md` et `docs/decisions-et-limites.md` (§ Budget initial) correspondent à la mesure. Après toute mesure : mettre les trois fichiers à jour, puis `npx vitest run src/tests/acceptance/budget-initial.acceptance.test.mts src/tests/acceptance/documentation.acceptance.test.mts`.
- Le test d'acceptation de #22 (AC4) exige T ≤ 870 kB tant que W vaut 880 kB. Relever W oblige à décider aussi de ce test.
- Les autres tests d'acceptation des anciennes livraisons (listes exactes d'`@include`, périmètre `git diff origin/main`, comptes figés) échouent déjà et sont périmés : ne pas les prendre pour des régressions de ce chantier.

## 6. Pistes, avec leur statut

### A. Factoriser les feuilles (piste principale)
Profite à tous les consommateurs du design system, pas seulement au catalogue. Idées à prototyper :
- poser **une fois par couleur** quelques variables génériques (rôle, conteneur, texte sur conteneur), et que chaque composant ne fasse que s'y référer : le coût passe de « couleurs × jetons » à « jetons + couleurs » ;
- **une seule table de rôles** partagée (au lieu d'une table `$roles` et d'un mixin local par feuille), éventuellement rapprochée de `_roles.scss`, que les pages du catalogue utilisent aussi ;
- vérifier que le **rendu sans classe reste celui de Material** (le défaut ne doit pas changer) et que le comportement « classe sans effet hors de son composant » est conservé (`mat-slider.secondary` ne colore que `mat-slider`).

Risques : le contrat « jetons seulement, scopé par l'élément public » doit rester ; si une variable générique est posée sur n'importe quel élément portant `.secondary`, vérifier qu'aucun autre composant ne la lit par accident (un précédent existe : « une classe partagée par deux feuilles colore les deux », `docs/integration-storybook.md` § 7).

### B. Différer le chargement des thèmes non actifs (propre au catalogue)
Un vrai site utilise un thème ; le catalogue embarque les quatre `app*`, les palettes Material et le sélecteur. Charger les thèmes à la demande ne touche pas les consommateurs. Précédent dans le projet : `ImportedThemes` injecte un `<style id="catalogue-theme-importe">` à l'exécution. **À mesurer d'abord** : la part des thèmes dans les 137,69 kB, par rapport aux feuilles `material-angular`. Impacts à étudier : `ThemeService`, `angular.json` (feuille globale avec `inject: false` et `bundleName`), Storybook (`provideHtmlClassTheme`), flash de style au chargement.

### C. Charger à la demande les feuilles de composants tardifs
Réservé aux composants qui n'apparaissent pas au premier affichage (dialogue, snackbar, infobulle, menu, onglets de routes différées) : les surcharges d'un composant visible au premier affichage doivent rester dans le CSS initial, sinon flash de style. Faisabilité à étudier (le mixin `theme()` par composant le permet en principe).

### D. Budget et mesure
Le catalogue charge **toutes** les feuilles du design system : c'est le pire cas, pas le coût d'un site type. Relever le seuil avec justification (CSS brut vs transféré, catalogue = tout le design system) est défendable, mais **seulement après les mesures** (règle de `CLAUDE.md`). Éventuellement redéfinir ce qui est mesuré (par exemple séparer le CSS du design system du reste), à condition de ne pas masquer le poids.

### Écartée
- **Charger les feuilles seulement dans Storybook** : contraire à la décision 1 du § 2.

## 7. Plan proposé

Chaque étape se termine par un point avec le mainteneur.

1. **Mesurer (lecture seule).**
   - Composition de `styles` (thèmes, palettes, feuilles `material-angular`) : par exemple compiler `src/styles.scss` en retirant tour à tour les blocs, ou analyser la sortie de `ng build --stats-json`.
   - Coût réel du préfixe `:is(...)` répété (compiler la même feuille avec 1 puis avec toutes les classes de thème).
   - Vérifier comment Storybook reçoit ses styles (cibles sans `styles` dans `angular.json`).
2. **Prototyper la factorisation sur une feuille** (le champ de saisie, la plus lourde, ou le curseur), **hors de l'arbre de travail** (copie ou branche dédiée). Critères : taille compilée avant/après ; couleurs calculées identiques, 7 couleurs, thème `app` clair et sombre, `azur` sans effet ; rendu sans classe inchangé ; `npx eslint` ; stories du composant toujours vertes. Méthode de mesure des couleurs au rendu : `docs/integration-storybook.md` § 5 et § 7.
3. **Décider** avec le mainteneur : forme définitive des feuilles, chargement différé des thèmes, seuil du budget.
4. **Appliquer** aux 13 feuilles existantes, vérifier chacune comme à l'étape 2, puis `ng lint`, `ng build`, `ng test --watch=false`, `npm run build-storybook`, `npm run a11y -- --console` (78 pages, 0 échec attendu), mettre à jour les chiffres (§ 5).
5. **Documenter** : forme des feuilles pour les consommateurs (inclusion des mixins dans un bloc scopé par les classes de thème posées sur `<html>`, classes sans effet hors thème du design system), et mettre à jour la recette de `docs/integration-storybook.md` § 4.4 pour les composants restants.

## 8. Articulation avec l'intégration des stories

- Le chantier des stories avance par paires, un sous-agent par composant, sur la même branche. **Il est en pause à la fin de la paire 3** (#49, #54) tant que la question du budget n'est pas tranchée.
- **Séquencement à décider** : changer la forme des feuilles **avant** d'écrire les 24 restantes évite de les réécrire ; l'inverse oblige à refaire 13 puis 37 feuilles. Si le mainteneur relance les stories avant la fin de ce chantier, chaque nouvelle feuille devra suivre la forme retenue ou être marquée « à refactoriser ».
- Ne pas modifier `src/styles.scss` ni les feuilles existantes depuis une session de stories : ce sont les fichiers de ce chantier.

## 9. Questions ouvertes pour le mainteneur

- Séquencement : optimiser avant la paire 4, ou continuer les stories et refactoriser ensuite ?
- Le catalogue doit-il continuer à charger tous ses thèmes dans le bundle initial ?
- Seuil : relever W (et le test #22) si les mesures le justifient, ou tenir 880 / 870 kB ?
- Documentation destinée aux sites consommateurs : où la mettre, et quel format (extrait de `styles.scss`, liste des feuilles, rappel que les classes exigent un thème du design system sur `<html>`) ?
