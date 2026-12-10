# Code d'intégration dans les stories

Le code à copier pour intégrer un composant s'affiche dans **« Show code » de la page Docs** (`autodocs`), jamais dans le canvas : pas de `<pre>` ni de `props: { code }` dans un `render`. Le canvas ne montre que le composant.

## Dans chaque fichier de stories

- `tags: ['autodocs']` dans le `preview.meta({...})`.
- **Playground** : `parameters.docs.source.transform: (_code, { args }) => …` qui reconstruit le HTML d'intégration depuis les contrôles, avec la **même fonction** que le `render` (`playgroundParts` dans `bouton.stories.ts`) pour que le rendu et le code ne divergent jamais. Le `render` se réduit à `{ template }`.
- **Story à template généré** (grille construite par `.map()` : `Colors`, `Sizes`…) : l'extraction automatique est inutilisable (elle affiche un `NgComponentOutlet`). Écrire `parameters.docs.source.code` : une ligne par valeur, en **littéral** (chaîne ou gabarit sans `${}`), jamais construit par `.map()` : Storybook ne lit que du code statique, sinon les outils d'IA (`npx storybook tools docs show-story`) ne reçoivent qu'un `NgComponentOutlet` générique. Ajouter au-dessus le commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS » : **quand on ajoute une valeur à la liste, mettre le littéral à jour**.
- **Story à template écrit à la main** : laisser l'extraction automatique si elle est lisible, sinon `docs.source.code`.
- **Tableau de contrôles** : ne garder que les contrôles déclarés dans les `argTypes` du Playground, avec `parameters: { controls: { include: [...] } }` dans le `meta` (liste alignée sur ces `argTypes`). Cela masque les sections « properties » et « methods » que Compodoc déduit du composant, y compris ses propriétés internes (`_appearance`, `_isFab`, `_options`…). Un contrôle qui porte le nom d'une entrée de Material (`color`) reste classé « properties » par Compodoc : lui ajouter `table: { category: '' }` pour supprimer l'en-tête, et il s'affiche en dernier quel que soit son rang dans les `argTypes`.

## Garder `component` dans la meta, malgré l'alerte « Incomplete snippet »

Garder `component` dans `preview.meta({...})` : c'est lui qui donne aux outils d'IA (`npx storybook tools docs`) le nom du composant (`MatFabButton`) et l'extrait de code des stories à template écrit à la main.

- **Alerte acceptée** : le serveur de snippets de Storybook 11 affiche une icône « Incomplete snippet » sous les exemples (statut standalone des composants Material non détecté, contrôles du Playground qui ne sont pas des entrées du composant). Le code de « Show code » reste correct : ne pas modifier les stories pour la faire disparaître.
- **Limites des outils d'IA, avec ou sans `component`** : pour le Playground, `docs show-story` renvoie un `NgComponentOutlet` générique (son code dépend des contrôles, donc impossible en littéral : un `code` littéral écraserait le `transform`) ; `docs show` ne donne pas de prop types.
- **Essayé et abandonné** : retirer `component` supprime l'alerte, mais `docs list` n'affiche plus que des ids bruts et `docs show-story` répond « No code snippet was extracted », même pour les stories à template écrit à la main. Désactiver `features.docgenServer` ferait disparaître les composants de `npx storybook tools docs`.

## À ne pas faire

- **`tags: ['!autodocs']` sur le Playground** pour éviter le doublon dans la liste « Stories » : ça casse sa source (retombe sur `NgComponentOutlet`). Le Playground apparaît donc deux fois sur la page Docs (aperçu principal puis liste) : accepté.
- Écrire une taille, une police ou une couleur en dur pour afficher du code : on n'affiche plus de code dans le canvas.

## Vérifier

Ouvrir `http://localhost:6006/?path=/docs/<id-du-composant>--docs`, déplier « Show code » de chaque story et contrôler que le code est de l'HTML d'intégration lisible (pas de `NgComponentOutlet`), et que le tableau de contrôles ne liste aucune propriété interne.

Contrôler aussi ce que voient les outils d'IA : `npx storybook tools docs show-story --storyId <id-de-la-story>` doit renvoyer le HTML des stories `Colors`, `Sizes` et à template écrit à la main (le Playground renvoie un `NgComponentOutlet` : limite connue). Le Manifest Debugger (`http://localhost:6006/manifests/components.html`) liste les stories « incomplete » : seuls les Playground et « Color And Size » (alerte standalone, extrait correct) sont attendus.
