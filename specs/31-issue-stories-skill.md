# Spec #31 : skill `/issue-stories` pour rédiger les issues de stories des composants

## Contexte

Issue : [#31 « Créer le skill /issue-stories pour rédiger les issues de stories des composants »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/31).

Gabarit de référence : [#30 « Ajouter les stories de l'interrupteur (Formulaires/Interrupteur) »](https://github.com/Vincent-Nabet/catalogue-ds-pv-material-angular/issues/30), encore ouverte. Le gabarit est extrait de son texte **tel qu'il est le 15/12/2026** (réponse par défaut du po à sa question 1) : si #30 change avant le merge, `modele-issue.md` est recalé sur la nouvelle structure.

Rédiger #30 a demandé un long échange (collecte du contexte, comparaison avec Figma, décisions de périmètre, rédaction). Ces étapes sont répétables et 32 composants restent à traiter. Le skill de projet `/issue-stories <composant>` (composant = id du registre ou libellé) les décrit et ne pose que les questions propres à chaque composant.

**Décision humaine** (relayée sur l'issue) : **Go**. `CLAUDE.md` et `docs/` ne mentionnent pas le skill (réponse par défaut du po à sa question 2 : non).

### Constat (`main` à `bd271b9`)

- `.claude/skills/` est versionné et contient 7 skills (`angular-developer`, `component-docs`, `storybook-setup`, `storybook-upgrade`, `test-stories`, `ui-review`, `write-stories`). Convention commune : un dossier `<nom>/` contenant `SKILL.md`, qui commence par un en-tête YAML délimité par `---` avec `name: <nom du dossier>` et une `description:` sur une ligne qui dit quand déclencher le skill. Aucun ne rédige une issue.
- Structure de #30 (titres, dans l'ordre) : `### What is the problem?` (avec un paragraphe **Périmètre**), `#### Attendu` (5 points : fichier de stories, Playground, stories calquées sur les sections, tests `play`, champ `story` de `inventaire.ts`), `#### Hors périmètre`, `#### Critères d'acceptation`, `### Evidence` (catalogue, nœud Figma sans URL avec la consigne d'alerter si le MCP est inaccessible, jetons Material, modèle de stories).
- Règles à suivre par les issues produites : `.claude/rules/storybook-arborescence.md`, `.claude/rules/storybook-code-integration.md`, `.claude/rules/material-angular-selecteurs.md`.
- `CLAUDE.md` exclut des commits : `.mcp.json`, `.mcp.json.tmp`, `.agents/`, `skills-lock.json`, `.claude/settings.local.json`, et tout secret ; `tokens/` et `TOKENS-*.md` sont hors périmètre.

## User story

En tant que mainteneur du catalogue qui fait couvrir les composants Material par Storybook,
je veux lancer `/issue-stories <composant>` pour que Claude collecte le contexte du composant, le compare à Figma, me pose en un seul tour les questions propres au composant, puis rédige l'issue sur le modèle de #30 et ne la crée qu'après mon go,
afin que les 32 issues restantes se rédigent vite et avec une structure identique.

## Critères d'acceptation

Définitions communes :

- **SKILL** : texte de `.claude/skills/issue-stories/SKILL.md` ; **MODÈLE** : texte de `.claude/skills/issue-stories/modele-issue.md` (lus en UTF-8).
- **En-tête** : le bloc entre la première ligne `---` (ligne 1 du fichier) et la ligne `---` suivante ; **corps** : le reste du fichier.
- **Titre** : une ligne qui commence par 1 à 6 `#` suivis d'un espace. **Section « X »** : le texte qui va du premier titre contenant X (casse ignorée) jusqu'au titre suivant de niveau égal ou supérieur (ou la fin du fichier).
- Sauf mention contraire, les recherches de chaînes sont **sensibles à la casse et aux accents**, et une chaîne entre `` ` `` dans ce document est cherchée sans les `` ` ``. Les apostrophes droites `'` et typographiques `’` sont équivalentes pour les recherches de texte français (normaliser `’` en `'` avant de chercher).

### Fichiers et en-tête

1. **Deux fichiers, et seulement eux**
   Étant donné la branche d'implémentation,
   Quand on liste `git ls-files .claude/skills/issue-stories/`,
   Alors on obtient exactement `SKILL.md` et `modele-issue.md` (2 fichiers), chacun non vide (au moins 1 caractère hors espaces), et SKILL compte **au plus 500 lignes**.

2. **En-tête YAML conforme à la convention**
   Étant donné SKILL,
   Quand on lit son en-tête,
   Alors la ligne 1 est exactement `---` ; l'en-tête contient une ligne `name: issue-stories` (exactement, sans guillemets) et une seule ligne qui commence par `description: ` suivie d'une valeur sur cette ligne, non vide, d'au plus 1 024 caractères, qui contient (casse ignorée) `issue`, `stories` et `composant` ; aucune autre clé que `name`, `description` et, facultativement, `argument-hint` n'est posée.

3. **Appel et lien vers le gabarit**
   Étant donné le corps de SKILL,
   Quand on y cherche les références,
   Alors il contient `/issue-stories`, `modele-issue.md`, `registre` et `libellé` (le composant passé en argument est un id du registre ou un libellé).

### Décisions figées

4. **Section « Décisions figées » avec les 5 décisions**
   Étant donné SKILL,
   Quand on lit sa section « Décisions figées » (titre contenant `Décisions figées`),
   Alors cette section existe, compte au moins 5 éléments de liste (lignes commençant par `- `, `* ` ou `<n>. `), et contient, casse ignorée :
   - a. **français** : `français` ;
   - b. **couleurs** : `couleur` et `hors périmètre` ;
   - c. **jetons uniquement** : `jetons`, `-overrides` et `.claude/rules/material-angular-selecteurs.md` ;
   - d. **Figma via le MCP desktop seulement** : `MCP`, `desktop`, `arrêter` (couvre « s'arrêter »), `alerter`, `inaccessible` et `introuvable` ;
   - e. **aucune création sans go** : `go explicite`.

### Procédure

5. **Étapes dans l'ordre**
   Étant donné les titres de SKILL,
   Quand on relève, pour chacun des mots `Collecte`, `Figma`, `Questions`, `Rédaction`, `Création` (casse ignorée), l'indice du premier titre qui le contient (hors titre « Décisions figées »),
   Alors les 5 mots sont trouvés et leurs indices sont croissants au sens large (un même titre peut porter « Rédaction et création »).

6. **Collecte : sources nommées**
   Étant donné la section « Collecte » de SKILL,
   Quand on y cherche les sources,
   Alors elle contient `src/app/core/catalog/catalog.registry.ts`, `src/app/pages/composants/`, `.storybook/inventaire.ts`, `.storybook/stories/`, `.claude/rules/storybook-arborescence.md`, `.claude/rules/storybook-code-integration.md`, `.claude/rules/material-angular-selecteurs.md`, `_m3-`, `node_modules`, `overlay` et `formulaire` (cas particuliers à repérer).

7. **Figma : outils du MCP, sans URL**
   Étant donné la section « Figma » de SKILL,
   Quand on y cherche les outils et le périmètre de comparaison,
   Alors elle contient `get_metadata`, `get_design_context`, `taille`, `forme`, `couleur` et `arrêter` (casse ignorée pour les quatre derniers) ;
   et, dans SKILL comme dans MODÈLE, l'expression `https?://[^\s)]*figma\.com` (casse ignorée) n'a **aucune** correspondance, ni `54446` (aucun nœud écrit en dur).

8. **Questions : `AskUserQuestion`, un seul tour**
   Étant donné la section « Questions » de SKILL,
   Quand on y cherche l'outil et la consigne,
   Alors elle contient `AskUserQuestion`, `un seul tour` et `-overrides` (choix : corriger un écart par jetons ou le laisser hors périmètre).

9. **Création : `gh issue create --label enhancement --label factory:intake` après un go explicite, sans autre label `factory:`**
   Étant donné SKILL,
   Quand on cherche les commandes `gh`,
   Alors la section « Création » contient `gh issue create` et `go explicite` ; **chaque** ligne de SKILL qui contient `gh issue create` contient aussi `--label enhancement` et `--label factory:intake` ; et ni SKILL ni MODÈLE n'ont de correspondance pour `--(add-)?label[ =]+["'\x60]?factory:(?!intake\b)` (casse ignorée : aucun autre label `factory:`), `gh issue edit` ni `gh label`.

10. **Limites du skill**
    Étant donné SKILL,
    Quand on lit sa section « Limites » (titre contenant `Limites`),
    Alors elle contient `.storybook/stories/` (le skill n'écrit pas les stories) et `.claude/rules/` (il ne modifie pas les règles).

### Gabarit

11. **Structure de #30, dans l'ordre**
    Étant donné MODÈLE,
    Quand on relève ses titres,
    Alors on y trouve, dans cet ordre et exactement (au caractère près, apostrophe droite), les lignes `### What is the problem?`, `#### Attendu`, `#### Hors périmètre`, `#### Critères d'acceptation`, `### Evidence` ; et le texte entre `### What is the problem?` et `#### Attendu` contient `**Périmètre`.

12. **Placeholders génériques**
    Étant donné MODÈLE,
    Quand on cherche les placeholders (expression `\{\{[a-z0-9-]+\}\}`),
    Alors on trouve au moins `{{libelle}}`, `{{id}}`, `{{api}}`, `{{titre-storybook}}`, `{{noeud-figma}}` et `{{fichier-jetons}}` ; et SKILL explique la notation (il contient `{{`).

13. **Contenu attendu du gabarit**
    Étant donné MODÈLE,
    Quand on lit ses sections,
    Alors la section « Attendu » contient `Playground`, `play`, `.storybook/inventaire.ts`, `.claude/rules/storybook-arborescence.md` et `.claude/rules/storybook-code-integration.md` ; la section « Critères d'acceptation » contient `/test-stories`, `ng build`, `ng lint`, `ng test --watch=false`, `show-story` et `Show code` ; la section « Evidence » contient `https://ds-m3.isagri-pv.fr/composants/{{id}}`, `{{noeud-figma}}`, `get_design_context`, `MCP`, `desktop` et `alerter`.

14. **Rien de propre à l'interrupteur**
    Étant donné MODÈLE,
    Quand on y cherche, casse ignorée, `interrupteur`, `slide-toggle`, `slidetoggle`, `54446` et `switch`,
    Alors aucune de ces chaînes n'apparaît.

### Sécurité et périmètre

15. **Aucun secret, aucun fichier exclu**
    Étant donné SKILL et MODÈLE,
    Quand on cherche les motifs `ghp_[A-Za-z0-9]{20,}`, `gho_[A-Za-z0-9]{20,}`, `github_pat_[A-Za-z0-9_]{20,}`, `\bsk-[A-Za-z0-9_-]{16,}`, `Bearer\s+[A-Za-z0-9._~+/=-]{16,}`, `xox[abpr]-`, `AKIA[0-9A-Z]{16}`, `-----BEGIN` et les chaînes `settings.local.json`, `.mcp.json`, `skills-lock.json`, `.agents/`,
    Alors aucun n'a de correspondance.

16. **Périmètre du diff**
    Étant donné la branche d'implémentation,
    Quand on lance `git diff --name-only origin/main...HEAD`,
    Alors, hors `src/tests/` et `specs/`, la liste est exactement `.claude/skills/issue-stories/SKILL.md` et `.claude/skills/issue-stories/modele-issue.md` ; en particulier `CLAUDE.md`, `docs/`, `.claude/rules/`, les autres dossiers de `.claude/skills/`, `.storybook/`, `src/app/`, `tokens/`, `TOKENS-*`, `.github/`, `.factory/` et les fichiers exclus du critère 15 ne changent pas.

### Vérifications manuelles (relecture, non automatisables)

Ces points exigent le MCP Figma desktop (fichier ouvert chez l'utilisateur), une session interactive et les réponses de l'utilisateur : ils sont vérifiés par relecture à la revue, puis par le premier usage réel sur le prochain composant. Ils ne sont pas couverts par les tests d'acceptation.

17. **Déclenchement (manuel)** : dans une session Claude Code ouverte sur le dépôt, `/issue-stories` apparaît dans la liste des skills, et la demande « crée l'issue des stories du composant <libellé> » le déclenche.
18. **Équivalence avec #30 (manuel)** : la procédure suivie à la lettre pour l'interrupteur, sans créer d'issue, produit un brouillon équivalent à #30 (mêmes sections, même périmètre, mêmes critères ; libellés propres au composant remplacés).
19. **Déroulé interactif (manuel)** : MCP desktop arrêté ou sélection vide → le skill s'arrête et alerte, sans autre source ; questions posées en un seul appel `AskUserQuestion` ; aucune `gh issue create` avant un go explicite.
20. **Qualité du français (manuel)** : SKILL et MODÈLE sont rédigés en français correct, conformes au ton des règles `.claude/rules/`.

## Hors périmètre

- Écrire les stories d'un composant, ou créer une issue de stories (le premier usage réel viendra après le merge).
- Modifier les règles existantes (`.claude/rules/*.md`) ou les autres skills.
- Mentionner `/issue-stories` dans `CLAUDE.md` ou `docs/`.
- Test de bout en bout du skill (MCP Figma desktop, utilisateur) : vérifications manuelles 17 à 20.
- Couleurs des composants, surcharges de styles, `tokens/`, thèmes générés.

## Impact technique

**Fichiers créés par le dev** (aucun chemin protégé : ni `.github/`, ni `.factory/`, ni `tokens/`, ni `TOKENS-`) :

| Fichier | Contenu |
|---|---|
| `.claude/skills/issue-stories/SKILL.md` | En-tête YAML (`name`, `description`, facultativement `argument-hint`), puis en français : appel, décisions figées, procédure (collecte, Figma, questions, rédaction, création), limites, renvoi à `modele-issue.md`. |
| `.claude/skills/issue-stories/modele-issue.md` | Gabarit de l'issue tiré de #30, avec placeholders `{{…}}`. |

**Tests d'acceptation** (bot tests, dans `src/tests/acceptance/31-issue-stories-skill/`, lancés par `npx vitest run --config src/tests/vitest.acceptance.config.mts`, environnement Node) : lecture des deux fichiers avec `readFileSync` (racine `RACINE` de `src/tests/acceptance/helpers.mts`), expressions régulières, `git ls-files` et `git diff --name-only` via `executer` du même fichier. Pas de build ni de navigateur.

**Données stockées** : aucune.

**Dépendances** : aucune.

## Risques

- **Policy** (`/home/orca/.squad/policy.yaml`, règles `spec`) : `open-questions` ne s'applique pas (section vide) ; `user-data` non (aucune donnée stockée) ; `new-dependency` non (aucune dépendance) ; `security` non au sens de la règle (ni saisie réaffichée, ni authentification, ni permission, ni secret) : le skill exécute `gh issue create` sur le dépôt, mais seulement après un go explicite (critères 4e et 9), et ne contient aucun secret (critère 15). Le lien du catalogue `https://ds-m3.isagri-pv.fr/` est déjà dans #30 et `CLAUDE.md`.
- **factory-guard** : le rôle tests est limité à `src/tests/`, le rôle spec à `specs/`, le dev à tout le reste hors chemins protégés ; `.claude/skills/` est du ressort du dev.
- **Dérive de #30** : #30 est encore ouverte ; si sa structure change avant le merge, recaler MODÈLE et le critère 11.
- **Rigidité des mots-clés** : les critères 4 à 13 imposent des chaînes précises ; le dev doit les employer telles quelles (une reformulation fait échouer le test sans changer le sens).
- **Fiabilité limitée par la relecture** : le comportement réel (Figma, questions, go) n'est vérifiable qu'à la main (17 à 20).

## Questions ouvertes

_(aucune)_
