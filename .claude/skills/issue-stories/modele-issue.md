<!--
Gabarit de l'issue de stories d'un composant, tiré de l'issue #30 (texte du 15/12/2026).
Chaque {{placeholder}} est remplacé par la valeur propre au composant (voir SKILL.md, « Rédaction »).
Les blocs entre [crochets] sont des consignes de rédaction : les remplacer par le texte du composant, puis les retirer.
Titre de l'issue : « Ajouter les stories {{article-libelle}} ({{titre-storybook}}) ».
-->

### What is the problem?

Storybook affiche {{le-libelle}} (`{{api}}`) « À venir » dans l'Introduction, alors que la page du catalogue existe (https://ds-m3.isagri-pv.fr/composants/{{id}}).

**Périmètre : les stories, plus des classes de couleur globales.** Le composant « {{nom-figma}} » de Figma (nœud `{{noeud-figma}}`) a été comparé aux jetons par défaut de Material 22 (`{{fichier-jetons}}`) : {{bilan-comparaison}} La couleur fait partie de cette issue : [citer les classes de couleur locales de la page `{{id}}.page.ts`] ne sont que dans la page du catalogue, Storybook ne les voit pas, il faut des classes globales sur le modèle de `src/styles/material-angular/button.scss`. [Sans écart de taille ni de forme retenu : « **Aucune surcharge de taille ou de forme n'est à créer.** » Avec un écart corrigé : décrire les jetons `mat.{{fichier-material}}-overrides` de taille ou de forme à poser dans le même fichier. Composant sans aucune couleur (décision figée 2) : retirer la phrase sur la couleur et écrire « **Aucune classe de couleur** » avec la preuve.] Si un écart apparaissait au rendu, la règle `.claude/rules/material-angular-selecteurs.md` s'applique : jetons `mat.{{fichier-material}}-overrides` uniquement, sinon s'arrêter et demander.

#### Attendu

1. **Classes de couleur globales** : `src/styles/material-angular/{{fichier-material}}.scss`, exposé comme `button.scss` et inclus dans `src/styles.scss` :
   - [classes `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning` ; le défaut de Material pour le composant (à lire dans `{{fichier-jetons}}`) reste **sans classe** ;]
   - jetons uniquement (`mat.{{fichier-material}}-overrides`), sélecteurs scopés par l'élément ou l'attribut public du composant (`{{api}}.secondary`), règles dans `@layer material-angular`, aucune classe interne de Material (règle `.claude/rules/material-angular-selecteurs.md`) ;
   - [jetons repris du mixin `roles.<composant>()` de `src/styles/_roles.scss` quand il existe, sinon des classes locales de la page ; ce qui est coloré, et à quel état ; pour un overlay, comment la classe atteint le panneau (`panelClass`…)] ; `secondary`, `tertiary`, `error` lisent `--mat-sys-*`, `success`, `info`, `warning` lisent `--app-color-*`.
2. Fichier `.storybook/stories/{{id}}.stories.ts`, titre `{{titre-storybook}}`, `component: {{classe-material}}`, `tags: ['autodocs']`, selon les règles `.claude/rules/storybook-arborescence.md` et `.claude/rules/storybook-code-integration.md`.
3. **Playground**, avec les contrôles :
   - [un point par contrôle : entrées publiques du composant, états (actif / désactivé / désactivé focalisable s'il existe), libellé] ;
   - `color` : `select`, le défaut sans classe puis les autres couleurs, `table: { category: '' }`, classe posée sur l'élément du composant (rien pour le défaut) ;

   `docs.source.transform` et `render` partagent la même fonction ; `controls.include` est aligné sur les `argTypes`.
4. **Stories** calquées sur les sections de la page du catalogue (`src/app/pages/composants/{{id}}/{{id}}.page.ts`) :
   - [une story par section, nom en anglais (`States`, `Variants`, `Disabled`, `Options`…) : liste des exemples repris] ;
   - `Colors` : une ligne par couleur, dans l'état où la couleur se voit [décrire lequel : coché, plein, ouvert…], code d'intégration **littéral** avec le commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS » ;

   Code d'intégration en littéral si le template est généré.
5. **Tests d'interaction (`play`)** :
   - [comportement clavier et souris attendu, avec les rôles et attributs ARIA vérifiés] ;
   - [l'état désactivé ne réagit pas ; le désactivé focalisable reçoit le focus au Tab sans réagir, s'il existe].
6. Champ `story` renseigné pour « {{libelle}} » dans `.storybook/inventaire.ts`.

#### Hors périmètre

- Les familles personnalisées `--app-color-*` détectées automatiquement (section « Couleurs personnalisées » de la page, classe `perso`, `ColorFamilyScope`) : seules les sept couleurs nommées sont reprises.
- La refonte de la page du catalogue pour qu'elle utilise les nouvelles classes globales : ses classes locales restent telles quelles.
- [Cas particuliers écartés : intégration à un formulaire (Signal Forms), panneau en overlay…]
- [Écarts avec Figma laissés de côté, avec les valeurs (Figma / Material) et la raison.]

#### Critères d'acceptation

- `{{titre-storybook}}` se range au bon endroit du menu.
- Chaque story `Colors` s'affiche avec la couleur attendue pour chacune des sept couleurs, en thème Design system clair et sombre ; le contrôle `color` du Playground change le rendu **et** le code de « Show code » (`class="secondary"`, rien pour le défaut) ; les classes n'ont aucun effet hors de l'élément du composant, les autres composants et la page du catalogue sont rendus à l'identique.
- « Show code » affiche du HTML d'intégration lisible pour chaque story (pas de `NgComponentOutlet`) ; le tableau de contrôles ne liste aucune propriété interne.
- `npx storybook tools docs show-story` renvoie le HTML des stories autres que le Playground.
- `/test-stories` passe au vert, tests `play` et axe compris, en thème Design system clair et sombre.
- `ng build`, `ng lint`, `ng test --watch=false` et le build Storybook passent.

### Evidence

- Catalogue : https://ds-m3.isagri-pv.fr/composants/{{id}} (`src/app/pages/composants/{{id}}/{{id}}.page.ts`).
- **Figma (référence d'implémentation)** : composant « {{nom-figma}} », nœud **`{{noeud-figma}}`** ({{variantes-figma}}). À consulter avec le serveur MCP Figma desktop (`get_design_context` / `get_screenshot` avec `nodeId: "{{noeud-figma}}"`), le fichier du design system ouvert dans Figma. **Si le MCP est inaccessible ou si le nœud est introuvable, s'arrêter et alerter l'utilisateur**, au lieu de continuer sans la maquette ou de s'appuyer sur une autre source.
- Jetons de Material : `{{fichier-jetons}}`.
- Modèles : `.storybook/stories/bouton.stories.ts` (`COLORS`, contrôle `color`, story `Colors`) et `src/styles/material-angular/button.scss` (`$roles`) ; mixin `roles.<composant>()` de `src/styles/_roles.scss`.
