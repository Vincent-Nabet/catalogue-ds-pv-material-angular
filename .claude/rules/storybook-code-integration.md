# Code d'intégration dans les stories

Le code à copier pour intégrer un composant s'affiche dans **« Show code » de la page Docs** (`autodocs`), jamais dans le canvas : pas de `<pre>` ni de `props: { code }` dans un `render`. Le canvas ne montre que le composant.

## Dans chaque fichier de stories

- `tags: ['autodocs']` dans le `preview.meta({...})`.
- **Playground** : `parameters.docs.source.transform: (_code, { args }) => …` qui reconstruit le HTML d'intégration depuis les contrôles, avec la **même fonction** que le `render` (`playgroundParts` dans `bouton.stories.ts`) pour que le rendu et le code ne divergent jamais. Le `render` se réduit à `{ template }`.
- **Story à template généré** (grille construite par `.map()` : `Colors`, `Sizes`…) : l'extraction automatique est inutilisable (elle affiche un `NgComponentOutlet`). Écrire `parameters.docs.source.code` : une ligne par valeur, construite depuis les mêmes listes (`COLORS`, `SIZES`…) que la story.
- **Story à template écrit à la main** : laisser l'extraction automatique si elle est lisible, sinon `docs.source.code`.
- **Tableau de contrôles** : ne garder que les contrôles déclarés dans les `argTypes` du Playground, avec `parameters: { controls: { include: [...] } }` dans le `meta` (liste alignée sur ces `argTypes`). Cela masque les sections « properties » et « methods » que Compodoc déduit du composant, y compris ses propriétés internes (`_appearance`, `_isFab`, `_options`…). Un contrôle qui porte le nom d'une entrée de Material (`color`) reste classé « properties » par Compodoc : lui ajouter `table: { category: '' }` pour supprimer l'en-tête, et il s'affiche en dernier quel que soit son rang dans les `argTypes`.

## À ne pas faire

- **`tags: ['!autodocs']` sur le Playground** pour éviter le doublon dans la liste « Stories » : ça casse sa source (retombe sur `NgComponentOutlet`). Le Playground apparaît donc deux fois sur la page Docs (aperçu principal puis liste) : accepté.
- Écrire une taille, une police ou une couleur en dur pour afficher du code : on n'affiche plus de code dans le canvas.

## Vérifier

Ouvrir `http://localhost:6006/?path=/docs/<id-du-composant>--docs`, déplier « Show code » de chaque story et contrôler que le code est de l'HTML d'intégration lisible (pas de `NgComponentOutlet`), et que le tableau de contrôles ne liste aucune propriété interne.
