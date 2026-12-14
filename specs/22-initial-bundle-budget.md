# Spec #22 : bundle initial sous le seuil d'avertissement de budget

## Contexte

Issue : [#22 « Le bundle initial dépasse le budget d'avertissement de 880 kB »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/22).

À chaque `npm run build` (configuration `production`), le build affiche un avertissement de budget `initial`. L'avertissement est devenu du bruit permanent : un nouveau dépassement, qui signalerait une vraie régression, passerait inaperçu.

**Mesure actuelle** (`main` à jour, `npm ci` puis `ng build --stats-json`, le 14/12/2026, Angular et Material 22.3.0 installés) :

```
main-*.js    | main    | 805.96 kB | 159.42 kB
styles-*.css | styles  |  97.61 kB |   7.83 kB
             | Initial total | 903.57 kB | 167.25 kB

▲ [WARNING] bundle initial exceeded maximum budget. Budget 880.00 kB was not met by 23.57 kB with a total of 903.57 kB.
```

Le dépassement réel est donc de **23,57 kB**, et non de 4,46 kB comme l'indiquent `docs/architecture.md`, `docs/decisions-et-limites.md` et `CLAUDE.md` (884,46 kB, mesure antérieure aux derniers changements de dépendances et de bibliothèque). Le seuil d'exemple de 900 kB évoqué dans l'issue ne suffirait plus.

Principales entrées du chunk `main` (octets en sortie, `dist/poc-ds-isagri/browser-stats.json`) : `@angular/core` (`_debug_node-chunk`) ≈ 138,6 kB, `@angular/material/list` ≈ 132,2 kB, `@angular/router` ≈ 87,1 kB, `@angular/material/button` ≈ 64,0 kB, `@angular/forms` ≈ 55,6 kB (tiré par `list.mjs` pour la liste de sélection, que le shell n'utilise pas), overlay CDK ≈ 52,7 kB, `@angular/material/menu` ≈ 34,4 kB (sélecteur de thème), `@angular/material/sidenav` ≈ 33,0 kB, `rxjs` ≈ 32,6 kB. Le code de l'application (`src/app/layout/*`, `core/catalog`, `core/theme`) pèse ≈ 38 kB au total.

**Historique** : le seuil d'avertissement a déjà été relevé **5 fois** (500 → 600 → 650 → 700 → 850 → 880 kB), à chaque fois avec une justification mesurée (`docs/decisions-et-limites.md` § Budget initial). Pistes déjà notées : déplacer le date adapter vers les pages (≈ −17 kB, abandonné pour garder `app.config.ts` fidèle au plan), remplacer `mat-nav-list` par une navigation maison (≈ −130 kB, rendu moins fidèle : **hors périmètre**).

**Décision humaine** (relayée sur l'issue) : Go. Chercher d'abord une réduction du bundle initial **sans changement visible** ; si aucune réduction invisible ne suffit, relever le **seuil d'avertissement** est accepté, avec une justification mesurée (`ng build --stats-json`) documentée dans `docs/`. La marge minimale est laissée à la spec : elle est fixée ici à **10 kB** (voir critères 3 et 4).

## User story

En tant qu'intégrateur ou membre de la squad qui lance `npm run build`,
je veux que le build se termine sans avertissement de budget tant que le bundle initial n'a pas grossi,
afin qu'un nouvel avertissement de budget redevienne un signal fiable de régression de poids, avec assez de marge pour ne pas revenir sur le sujet à la prochaine mise à jour mineure d'Angular ou de Material.

## Critères d'acceptation

Définitions communes :

- **Taille initiale mesurée** (`T`) : la valeur « Initial total », colonne « Raw size », affichée par `npm run build` (configuration `production`), en kB (1 kB = 1000 octets, unité d'Angular CLI). Elle est égale à la somme des octets des fichiers de sortie marqués `entryPoint` initial (`main-*.js`, `styles-*.css`) de `dist/poc-ds-isagri/browser-stats.json` produit par `ng build --stats-json`.
- **Seuil d'avertissement** (`W`) : `maximumWarning` du budget de `type: "initial"` dans `angular.json` › `projects.poc-ds-isagri.architect.build.configurations.production.budgets`.
- **Marge minimale** (`M`) : **10 kB**.

1. **Aucun avertissement de budget `initial`**
   Étant donné un dépôt propre après `npm ci`,
   Quand on lance `npm run build`,
   Alors la commande sort avec le code 0 et sa sortie (codes ANSI retirés) ne contient aucune ligne correspondant à `/bundle initial exceeded maximum budget/`.

2. **Aucun nouvel avertissement de budget, quel qu'en soit le type**
   Étant donné le même build,
   Quand on filtre sa sortie,
   Alors elle ne contient aucune ligne correspondant à `/\[WARNING\].*budget/i` ni `/\[ERROR\].*budget/i` (ni `initial`, ni `anyComponentStyle`, ni un autre type).

3. **Marge sous le seuil**
   Étant donné `T` lu dans la sortie du build (ou recalculé depuis `browser-stats.json`) et `W` lu dans `angular.json`,
   Quand on compare les deux,
   Alors `T ≤ W − 10 kB`.

4. **Seuil d'avertissement : inchangé, ou relevé seulement si la réduction ne suffit pas**
   Étant donné `angular.json` après le changement,
   Quand on lit `W`,
   Alors l'une des deux situations est vraie :
   - (a) `W` vaut toujours `"880kB"`, et donc `T ≤ 870 kB` (critère 3) ;
   - (b) `W` est relevé, et toutes ces conditions sont vraies : la réduction invisible obtenue ne permet pas d'atteindre `T ≤ 870 kB` ; `W` est un multiple de 10 kB ; `W` est **le plus petit** multiple de 10 kB qui respecte `T ≤ W − 10 kB` (avec `T` = 903,57 kB inchangé, cela donne `W = 920kB`) ; `W < 1MB`.
   Le relèvement ne vise jamais plus que ce plancher : au-delà, l'avertissement perdrait sa valeur d'alerte.

5. **Seuil d'erreur et autres budgets inchangés**
   Étant donné `angular.json` avant et après le changement,
   Quand on compare le tableau `budgets` de la configuration `production`,
   Alors le budget `initial` garde `"maximumError": "1MB"`, le budget `anyComponentStyle` garde exactement `"maximumWarning": "5kB"` et `"maximumError": "8kB"`, aucun budget n'est ajouté ni retiré (toujours 2 entrées, de types `initial` et `anyComponentStyle`), et seule la valeur `maximumWarning` du budget `initial` peut différer.

6. **Réduction tentée avant tout relèvement, et justifiée**
   Étant donné la PR d'implémentation,
   Quand on lit `docs/decisions-et-limites.md` § Budget initial,
   Alors on y trouve : la mesure de départ (903,57 kB), la ou les réductions sans changement visible essayées avec leur gain mesuré en kB (ou la raison mesurée de leur abandon), la mesure finale `T`, la valeur de `W` et la marge `W − T` ; si `W` est relevé (critère 4 b), la justification s'appuie sur une analyse `ng build --stats-json` (entrées principales du chunk `main` et leur poids) et le texte mentionne qu'il s'agit du 6ᵉ relèvement (880 → `W`).

7. **Aucun changement visible : shell et navigation**
   Étant donné le code après le changement,
   Quand on inspecte `src/app/layout/shell/shell.ts` et `shell.html`,
   Alors le shell importe toujours `MatNavList` et `MatListItem` depuis `@angular/material/list`, le template contient toujours `mat-nav-list`, `mat-sidenav-container`, `mat-toolbar` et le sélecteur de thème ; et le tableau `routes` exporté par `src/app/app.routes.ts` a la même liste ordonnée de `path` que sur `main` (`''`, puis `composants/<id>` pour chaque entrée de `CATALOG` dans l'ordre du registre, `themes-importes`, `**` avec `redirectTo: ''`), chaque route de page gardant un `loadComponent` (lazy) ; les tests existants (`src/app/app.spec.ts` : création de l'application et titre du shell) passent sans modification.

8. **Aucun changement visible : rendu**
   Étant donné un checkout de `main` et un checkout de la branche, chacun après `npm ci`, sur la même machine avec le même Chrome (`CHROME_PATH` identique) et aucun serveur déjà lancé sur le port 4300 (le script démarre alors lui-même `ng serve` et l'arrête),
   Quand on lance dans chacun `npm run a11y -- --console`, puis exactement la même commande de captures, avec un dossier de sortie distinct :
   `npm run captures -- --themes=app,azur --schemes=light,dark --routes=accueil,bouton,menu-lateral --out=captures/<main|branche>`
   (thèmes `app` = design system et `azur` = Angular Material, modes clair et sombre, pages accueil, `composants/bouton` et `composants/menu-lateral`, densité 0 et largeur 1280 px par défaut : 12 fichiers `<page>-<thème>-<mode>.png`, chacun montrant aussi le shell, barre d'outils et menu latéral),
   Alors :
   - `npm run a11y -- --console` sort avec le code 0 et ne signale aucune erreur console, sur `main` comme sur la branche ;
   - les deux dossiers contiennent les mêmes 12 noms de fichiers, et chaque PNG de la branche est **identique octet par octet** à son homologue de `main` (tolérance nulle), mesuré sans nouvelle dépendance par `cmp` ou par l'égalité des empreintes `sha256sum` (ou `crypto.createHash('sha256')` de Node) ;
   - **contrôle de déterminisme** : avant la comparaison, la même commande lancée deux fois sur `main` (deux dossiers de sortie) donne des PNG identiques octet par octet. Si ce contrôle échoue (rendu non déterministe sur la machine), la comparaison n'est pas concluante : le signaler dans la PR avec les fichiers concernés, sans conclure à une régression ni à son absence.
   **Vérification manuelle, hors tests automatisés** : `scripts/captures.mjs` n'ouvre aucun menu, le sélecteur de thème ouvert n'est donc pas capturé. Ouvrir à la main le sélecteur de thème (bouton de la barre d'outils) sur `main` et sur la branche, dans les thèmes `app` et `azur`, en clair et en sombre, et constater que le menu, ses sections et le lien « Importer et gérer les thèmes… » s'affichent à l'identique ; le noter dans la PR.

9. **Lint, tests et Storybook au vert**
   Étant donné le code après le changement,
   Quand on lance `ng lint`, `ng test --watch=false` et `npm run build-storybook`,
   Alors les trois sortent avec le code 0 ; aucun test existant n'est supprimé, modifié ni ignoré, et seuls les tests d'acceptation de cette spec sont ajoutés.

10. **Documentation à jour**
    Étant donné la PR d'implémentation,
    Quand on cherche l'ancienne mesure,
    Alors `grep -rn "884,46\|884,5" docs/architecture.md docs/decisions-et-limites.md CLAUDE.md` ne renvoie plus rien ; `docs/architecture.md` § Build et budgets indique dans son tableau la valeur de `W` et `1 MB`, et dans son texte `T` et la marge ; `docs/decisions-et-limites.md` § Budget initial contient la justification du critère 6 ; la ligne « Bundle initial » des « Pièges fréquents » de `CLAUDE.md` donne `T`, `W`, la marge, l'erreur à 1 MB, et ne dit plus que le bundle dépasse l'avertissement.

## Hors périmètre

- Remplacer `mat-nav-list` du shell par une navigation maison, ou tout autre changement visible du shell (barre d'outils, menu latéral, sélecteur de thème, inspecteur de contraste).
- Modifier le seuil d'erreur du budget `initial` (1 MB) ou le budget `anyComponentStyle`.
- Changer les routes, le registre `catalog.registry.ts` ou la navigation.
- Mettre à jour ou retirer une dépendance pour gagner du poids.
- `tokens/`, `TOKENS-MD3.md`, `TOKENS-NON-APPLICABLES-MD3.md`.
- Thèmes générés `src/styles/themes-*/` (et le script `npm run themes`).
- `.github/`, `.factory/`.

## Impact technique

Fichiers probablement concernés :

- `angular.json` : au plus la valeur `maximumWarning` du budget `initial` (critères 4 et 5).
- Selon la réduction retenue, et seulement si elle est invisible : `src/app/app.config.ts` (providers chargés d'emblée), `src/app/layout/shell/shell.ts`, `src/app/layout/theme-picker/*`, `src/app/layout/contrast-inspector/*` (imports déplaçables vers un chunk différé, par exemple du code exécuté seulement après une action de l'utilisateur).
- `docs/architecture.md` (§ Build et budgets), `docs/decisions-et-limites.md` (§ Budget initial), `CLAUDE.md` (ligne « Bundle initial » des « Pièges fréquents ») ; éventuellement `docs/qualite-et-accessibilite.md` § Budgets si la règle de marge y est rappelée.

Pas de changement de format des données stockées (`localStorage` : clé `catalogue-material-theme` et thèmes importés inchangés). Pas de nouvelle dépendance, ni d'exécution ni de développement.

## Risques

- **Régression visible** : déplacer un import du shell ou un provider vers un chunk différé peut changer l'ordre de chargement (styles d'un composant Material appliqués en retard, icône ou date adapter absents au premier rendu, focus après navigation). Couvert par les critères 7 et 8 (captures avant/après, console sans erreur) ; en cas de doute, préférer le relèvement documenté (critère 4 b) à une réduction risquée.
- **Seuil trop haut** : un relèvement au-delà du plancher masquerait les prochaines régressions. Couvert par le critère 4 b (plus petit multiple de 10 kB) et la marge de 10 kB.
- **Mesure instable** : la taille varie avec la version installée d'Angular et de Material (`^22.3.0`). La mesure se fait après `npm ci` sur le `package-lock.json` du dépôt.
- Règles de `.factory/policy.yaml` :
  - `user-data` : ne s'applique pas, aucun format de donnée stockée n'est modifié et rien ne peut être effacé.
  - `new-dependency` : ne s'applique pas, aucune dépendance n'est ajoutée.
  - `security` : ne s'applique pas, la spec ne touche ni aux saisies de l'utilisateur réaffichées, ni à l'authentification, aux permissions, aux liens externes ou aux secrets.

## Questions ouvertes
