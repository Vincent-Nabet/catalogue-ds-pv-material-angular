<!--
Gabarit de l'issue de stories d'un composant, tiré de l'issue #30 (texte du 15/12/2026).
Chaque {{placeholder}} est remplacé par la valeur propre au composant (voir SKILL.md, « Rédaction »).
Les blocs entre [crochets] sont des consignes de rédaction : les remplacer par le texte du composant, puis les retirer.
Titre de l'issue : « Ajouter les stories {{article-libelle}} ({{titre-storybook}}) ».
-->

### What is the problem?

Storybook ne propose pas encore {{article-libelle}} (`{{api}}`) : il apparaît « À venir » dans l'Introduction, alors que sa page existe au catalogue (https://ds-m3.isagri-pv.fr/composants/{{id}}).

**Périmètre : les stories seulement.** Le composant « {{nom-figma}} » de Figma (nœud `{{noeud-figma}}`) a été comparé aux jetons par défaut de Material 22 (`{{fichier-jetons}}`) : {{bilan-comparaison}} Les couleurs restent celles du thème intégré au catalogue. [Sans écart retenu : « **Aucune surcharge de styles n'est donc à créer** (pas de `src/styles/material-angular/{{fichier-material}}.scss`). » Avec un écart corrigé : décrire le fichier `src/styles/material-angular/{{fichier-material}}.scss` et les jetons `mat.{{fichier-material}}-overrides` à poser.] Si un écart apparaissait au rendu, la règle `.claude/rules/material-angular-selecteurs.md` s'applique : jetons `mat.{{fichier-material}}-overrides` uniquement, sinon s'arrêter et demander.

#### Attendu

1. Fichier `.storybook/stories/{{id}}.stories.ts`, titre `{{titre-storybook}}`, `component: {{classe-material}}`, `tags: ['autodocs']`, selon les règles `.claude/rules/storybook-arborescence.md` et `.claude/rules/storybook-code-integration.md`.
2. **Playground**, avec les contrôles :
   - [un point par contrôle : entrées publiques du composant, états (actif / désactivé / désactivé focalisable s'il existe), libellé] ;

   `docs.source.transform` et `render` partagent la même fonction ; `controls.include` est aligné sur les `argTypes`.
3. **Stories** calquées sur les sections de la page du catalogue (`src/app/pages/composants/{{id}}/{{id}}.page.ts`) :
   - [une story par section, nom en anglais (`States`, `Variants`, `Disabled`, `Options`…) : liste des exemples repris] ;

   Code d'intégration en littéral si le template est généré.
4. **Tests d'interaction (`play`)** :
   - [comportement clavier et souris attendu, avec les rôles et attributs ARIA vérifiés] ;
   - [l'état désactivé ne réagit pas ; le désactivé focalisable reçoit le focus au Tab sans réagir, s'il existe].
5. Champ `story` renseigné pour « {{libelle}} » dans `.storybook/inventaire.ts`.

#### Hors périmètre

- La couleur : pas de classes `secondary`, `success`…, ni de reprise des familles `--app-color-*`.
- [Cas particuliers écartés : intégration à un formulaire (Signal Forms), panneau en overlay…]
- [Écarts avec Figma laissés de côté, avec les valeurs (Figma / Material) et la raison.]

#### Critères d'acceptation

- `{{titre-storybook}}` se range au bon endroit du menu.
- « Show code » affiche du HTML d'intégration lisible pour chaque story (pas de `NgComponentOutlet`) ; le tableau de contrôles ne liste aucune propriété interne.
- `npx storybook tools docs show-story` renvoie le HTML des stories autres que le Playground.
- `/test-stories` passe au vert, tests `play` et axe compris, en thème Design system clair et sombre.
- `ng build`, `ng lint`, `ng test --watch=false` et le build Storybook passent.

### Evidence

- Catalogue : https://ds-m3.isagri-pv.fr/composants/{{id}} (`src/app/pages/composants/{{id}}/{{id}}.page.ts`).
- **Figma (référence d'implémentation)** : composant « {{nom-figma}} », nœud **`{{noeud-figma}}`** ({{variantes-figma}}). À consulter avec le serveur MCP Figma desktop (`get_design_context` / `get_screenshot` avec `nodeId: "{{noeud-figma}}"`), le fichier du design system ouvert dans Figma. **Si le MCP est inaccessible ou si le nœud est introuvable, s'arrêter et alerter l'utilisateur**, au lieu de continuer sans la maquette ou de s'appuyer sur une autre source.
- Jetons de Material : `{{fichier-jetons}}`.
- Modèle : `.storybook/stories/bouton.stories.ts`.
