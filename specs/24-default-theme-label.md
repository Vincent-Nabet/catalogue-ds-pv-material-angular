# Spec #24 : libellé du thème par défaut (test, commentaire et documentation)

## Contexte

Issue : [#24 « Le test imported-themes-list échoue : libellé du thème par défaut »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/24).

Le commit `f057847` (10/12/2026, `fix(theme): définir le thème standard comme thème par défaut`) a remplacé `app-medium-contrast` par `app` dans `DEFAULT_THEME_ID` (`src/app/core/theme/themes.ts`, l. 66). Le code est correct ; le test, un commentaire et plusieurs documents n'ont pas suivi.

**Décision humaine** (relayée sur l'issue) : Go. Le thème par défaut reste `app` (Standard) ; on aligne le test, le commentaire et la documentation.

**Échec constaté** (`main` à jour, `7bd990f`, `npm ci` puis `npm test -- --watch=false`, le 14/12/2026) : code de sortie **1**, 1 test en échec sur 125 (11 fichiers sur 12 passent).

```
FAIL  src/app/pages/themes-importes/imported-themes-list.spec.ts > ImportedThemesList > inline confirmation
      > should announce the return to the default theme when the active theme is deleted
AssertionError: expected 'Thème « Premier » supprimé. Retour au…' to be 'Thème « Premier » supprimé. Retour au…' // Object.is equality
Expected: "Thème « Premier » supprimé. Retour au thème Design system, contraste moyen."
Received: "Thème « Premier » supprimé. Retour au thème Design system."
```

`npm run lint` sort avec le code 0 (« All files pass linting. »).

**Libellé attendu, vérifié dans le code** : l'annonce est construite dans `src/app/pages/themes-importes/imported-themes-list.ts` (l. 280) avec `themeInfo(DEFAULT_THEME_ID)?.label`. `DEFAULT_THEME_ID` vaut `'app'` ; la famille `app` est déclarée dans `src/styles/themes-app/families.ts` avec `label: 'Standard'` et `isDefault: true` ; `themes.ts` (l. 48) donne alors `label: 'Design system'` (le suffixe `, <famille>` n'est ajouté qu'aux familles qui ne sont pas par défaut). Le libellé du thème par défaut est donc exactement **`Design system`**, et l'annonce exactement **`Thème « Premier » supprimé. Retour au thème Design system.`**

**Inventaire** (`grep -rniE "contraste moyen|medium-contrast" src/app docs CLAUDE.md` : 71 lignes ; les thèmes générés `src/styles/themes-*/` sont hors inventaire) :

Mentions qui décrivent `app-medium-contrast` comme thème **par défaut** (à corriger) :

| Fichier | Ligne | Texte actuel |
|---|---|---|
| `src/app/pages/themes-importes/imported-themes-list.spec.ts` | 198 | `'Thème « Premier » supprimé. Retour au thème Design system, contraste moyen.'` |
| `src/app/core/theme/themes.ts` | 65 | `/** Thème par défaut : « contraste moyen » du design system s'il existe, sinon sa première famille. */` |
| `docs/fonctionnel.md` | 22 | colonne « Défaut » de la ligne « Thème » : `Design system, contraste moyen` |
| `docs/fonctionnel.md` | 26 | exemple de libellé du bouton : `« Thème : Design system, contraste moyen »` |
| `docs/architecture.md` | 112 | `valeurs par défaut : \`app-medium-contrast\`, \`light\`, \`0\`` |
| `docs/generation-themes.md` | 183 | `Thème par défaut : \`app-medium-contrast\` s'il existe, sinon la famille par défaut (\`DEFAULT_THEME_ID\`).` |
| `docs/qualite-et-accessibilite.md` | 22 | `classes par défaut sur \`<html>\` (\`theme-app-medium-contrast\`, …)` (le test `theme.service.spec.ts` vérifie en réalité `theme-${DEFAULT_THEME_ID}`, donc `theme-app`) |
| `CLAUDE.md` | 26 | `Défaut : Design system contraste moyen (\`app-medium-contrast\`), **clair**, densité 0.` |

Les quatre dernières lignes vont au-delà de la liste du brief (test, commentaire, `docs/fonctionnel.md`) mais relèvent du même oubli et du critère de succès du brief (« plus aucune mention de « contraste moyen » comme thème par défaut dans `src/` et `docs/` ») ; `CLAUDE.md` est ajouté pour la même raison (il est lu par toute la squad).

Mentions **légitimes** de la variante « Contraste moyen » (à garder, aucune ne parle du défaut) :

- Données de test d'une famille importée `medium-contrast` / « Contraste moyen » : `imported-themes-list.spec.ts` l. 15, 16, 88, 92 ; `import-form.spec.ts` l. 12, 13, 103 ; `theme-picker.spec.ts` l. 18, 19, 97, 101 ; `core/theme/imported-themes.spec.ts` l. 24, 25, 250, 252, 253, 271, 272, 297, 299, 313 ; `core/theme/theme.service.imported.spec.ts` l. 16, 17, 67, 136, 196, 198, 200.
- Matrice de contraste : `core/tokens/contrast-matrix.ts` l. 18, `core/tokens/contrast-matrix.spec.ts` l. 48 à 97, `pages/fondations/matrice-contraste/matrice-contraste.page.ts` l. 56.
- Commentaire `core/theme/imported-themes.ts` l. 7 (suffixe de classe `medium-contrast`).
- `docs/fonctionnel.md` l. 22 (liste des familles du sous-menu « Design system »), l. 34, l. 44 (format du libellé d'une famille **autre que** la défaut), l. 49, l. 86.
- `docs/generation-themes.md` l. 72, 127, 134, 180, 227 (détection des familles, exemples de classes générées).
- `docs/themes-et-styles.md` l. 83 ; `docs/decisions-et-limites.md` l. 30, 119, 129, 135, 148, 150, 152, 172, 218 (liste des thèmes, audits de contraste par famille).

## User story

En tant que membre de la squad (ou intégrateur) qui lance `npm test` et lit la documentation,
je veux que le test, le commentaire de `DEFAULT_THEME_ID` et la documentation décrivent le thème par défaut réel (Design system Standard, `app`),
afin que `npm test` repasse au vert sur `main` sans dérogation et que personne ne se fie à un défaut périmé.

## Critères d'acceptation

Définitions communes :

- **Libellé par défaut** : `Design system` (valeur de `themeInfo(DEFAULT_THEME_ID)?.label`, voir Contexte).
- **Annonce attendue** : `Thème « Premier » supprimé. Retour au thème Design system.`

1. **Le thème par défaut ne change pas**
   Étant donné la branche d'implémentation,
   Quand on lance `git diff origin/main -- src/app/core/theme/themes.ts src/styles/`,
   Alors la ligne `export const DEFAULT_THEME_ID: ThemeId = (DESIGN_SYSTEM_THEMES.find((t) => t.id === 'app') ?? DESIGN_SYSTEM_THEMES[0]).id;` est inchangée, rien n'est modifié sous `src/styles/`, et `themeInfo(DEFAULT_THEME_ID)?.label` vaut exactement `'Design system'` et `DEFAULT_THEME_ID` vaut `'app'`.

2. **Annonce de retour au thème par défaut**
   Étant donné un thème importé « Premier » actif (`imp-aaaaaa-standard`) sur la page `/themes-importes`,
   Quand l'utilisateur le supprime et confirme « Supprimer »,
   Alors le thème actif devient `app` et la région d'état annonce exactement `Thème « Premier » supprimé. Retour au thème Design system.` ; le test `imported-themes-list.spec.ts` › « should announce the return to the default theme when the active theme is deleted » attend cette chaîne (en littéral ou calculée depuis `themeInfo(DEFAULT_THEME_ID)?.label`) et passe.

3. **Suite de tests au vert**
   Étant donné un dépôt propre après `npm ci`,
   Quand on lance `npm test -- --watch=false`,
   Alors la commande sort avec le code 0, aucun test n'est en échec, et aucun test existant n'est supprimé ni ignoré (`skip`, `todo`, `only`) ; seule l'attente de la l. 198 de `imported-themes-list.spec.ts` change parmi les tests existants.

4. **Commentaire de `DEFAULT_THEME_ID`**
   Étant donné `src/app/core/theme/themes.ts`,
   Quand on lance `grep -B1 "^export const DEFAULT_THEME_ID" src/app/core/theme/themes.ts`,
   Alors la ligne de commentaire qui précède contient `Standard` et `` `app` ``, et ne contient pas `contraste moyen` ; `grep -n "contraste moyen" src/app/core/theme/themes.ts` ne renvoie rien (code de sortie 1).

5. **Documentation fonctionnelle**
   Étant donné `docs/fonctionnel.md`,
   Quand on lance `grep -n "^| Thème |" docs/fonctionnel.md`,
   Alors la ligne obtenue se termine exactement par `| Design system |` ;
   et `grep -c "« Thème : Design system »" docs/fonctionnel.md` renvoie au moins `1` (exemple de libellé du bouton pour le thème par défaut, l. 26).

6. **Autres documents décrivant le défaut**
   Étant donné la branche d'implémentation,
   Quand on lance chacune de ces commandes,
   Alors chacune renvoie au moins `1` :
   - `grep -cF 'valeurs par défaut : `app`, `light`, `0`' docs/architecture.md`
   - `grep -cF 'Thème par défaut : `app` (famille Standard) si elle existe, sinon la première famille générée (`DEFAULT_THEME_ID`).' docs/generation-themes.md`
   - `grep -cF '(`theme-app`, `scheme-light`, `density-0`)' docs/qualite-et-accessibilite.md`
   - `grep -cF 'Défaut : Design system Standard (`app`), **clair**, densité 0.' CLAUDE.md`

7. **Plus aucune mention de « contraste moyen » comme défaut**
   Étant donné la branche d'implémentation,
   Quand on lance :
   ```sh
   grep -rnF \
     -e 'Retour au thème Design system, contraste moyen' \
     -e '« contraste moyen » du design system' \
     -e '| Design system, contraste moyen |' \
     -e '« Thème : Design system, contraste moyen »' \
     -e 'valeurs par défaut : `app-medium-contrast`' \
     -e 'Thème par défaut : `app-medium-contrast`' \
     -e '(`theme-app-medium-contrast`, `scheme-light`' \
     -e 'Défaut : Design system contraste moyen' \
     src docs CLAUDE.md
   ```
   Alors la commande ne renvoie aucune ligne (code de sortie 1).

8. **Mentions légitimes conservées**
   Étant donné la branche d'implémentation,
   Quand on lance `grep -rniE "contraste moyen|medium-contrast" src/app docs CLAUDE.md | wc -l`,
   Alors le nombre vaut exactement `64` : 71 lignes sur `main` (`7bd990f`) moins les 7 lignes du tableau « à corriger » du Contexte, qui ne contiennent plus ni `contraste moyen` ni `medium-contrast` (insensible à la casse) une fois corrigées, sauf `docs/fonctionnel.md` l. 22, qui reste comptée car elle garde « Contraste moyen » dans la liste des familles du sous-menu (7 lignes retirées : `imported-themes-list.spec.ts` l. 198, `themes.ts` l. 65, `docs/fonctionnel.md` l. 26, `docs/architecture.md` l. 112, `docs/generation-themes.md` l. 183, `docs/qualite-et-accessibilite.md` l. 22, `CLAUDE.md` l. 26). Si `main` a bougé avant l'implémentation, recompter sur `main` et retirer 7 : seules les lignes du tableau « à corriger » peuvent disparaître.

9. **Lint au vert**
   Étant donné le code après le changement,
   Quand on lance `npm run lint`,
   Alors la commande sort avec le code 0 et affiche `All files pass linting.`

## Hors périmètre

- Changer le thème par défaut (décision du 10/12/2026, commit `f057847`) ou `DEFAULT_THEME_ID`.
- Toute autre évolution du sélecteur de thème, de la page `/themes-importes` ou de l'annonce de suppression (texte, structure, région `aria-live`).
- Les mentions légitimes de la famille « Contraste moyen » listées dans le Contexte.
- Les thèmes générés `src/styles/themes-*/` (dont `families.ts`), `tokens/`, `TOKENS-*.md`, `.github/`, `.factory/`.

## Impact technique

Fichiers concernés :

- `src/app/pages/themes-importes/imported-themes-list.spec.ts` (l. 198, attente du test).
- `src/app/core/theme/themes.ts` (l. 65, commentaire uniquement).
- `docs/fonctionnel.md` (l. 22 et 26), `docs/architecture.md` (l. 112), `docs/generation-themes.md` (l. 183), `docs/qualite-et-accessibilite.md` (l. 22), `CLAUDE.md` (l. 26).

Aucun changement de comportement ni de code exécuté. Pas de changement de format des données stockées (`localStorage` : clé `catalogue-material-theme` et thèmes importés inchangés). Pas de nouvelle dépendance, ni d'exécution ni de développement.

## Risques

- **Répartition entre rôles** (factory-guard, `.github/workflows/factory-guard.yml`, dossiers lus dans `.factory/project.yaml`) : le dossier des tests de la squad est `src/tests/` ; un commit `Factory-Role: tests` ne peut toucher que `src/tests/`, un commit `Factory-Role: dev` tout sauf `specs/`, `src/tests/` et les chemins protégés. Les `*.spec.ts` existants placés à côté du code ne sont pas dans `src/tests/` (`project.yaml` : « existing *.spec.ts next to the code stay yours »). Conséquence :
  - le bot `tests` écrit ses tests d'acceptation dans `src/tests/` (le dossier n'existe pas encore ; les `*.spec.ts` de `src/` sont tous lancés par `ng test`) ; il **ne peut pas** modifier `imported-themes-list.spec.ts` (le guard rejetterait le commit) ;
  - le bot `dev` corrige l'attente de `imported-themes-list.spec.ts` l. 198 **en même temps** que le commentaire et la documentation : c'est autorisé par le guard (fichier hors `src/tests/`) et c'est la seule voie pour que le critère 3 passe ;
  - tant que la correction du dev n'est pas faite, les tests d'acceptation et `npm test` échouent (Red attendu).
- **Comptage du critère 8** : il dépend de l'état de `main` ; si une autre PR ajoute ou retire une mention légitime avant l'implémentation, recompter selon la règle du critère.
- Règles de `.factory/policy.yaml` :
  - `user-data` : ne s'applique pas, aucun format de donnée stockée n'est modifié et rien ne peut être effacé.
  - `new-dependency` : ne s'applique pas, aucune dépendance n'est ajoutée.
  - `security` : ne s'applique pas ; l'annonce réaffiche le nom saisi d'un thème importé, mais ni son texte ni sa construction ne changent (seule l'attente du test change).

## Questions ouvertes
