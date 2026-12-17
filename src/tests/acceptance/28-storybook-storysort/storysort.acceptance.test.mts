// Spec #28: the Storybook menu follows the catalogue order (`storySorts` in `.storybook/main.ts`).
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/28-storybook-storysort
// AC13 (menu displayed in the browser) is a manual check: no test here.
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MAIN_TS,
  ORDRE_ATTENDU,
  PREVIEW_TS,
  RACINE,
  REGLE,
  chaines,
  configuration,
  executer,
  git,
  lire,
  listeDeTri,
  paragraphes,
  refMain,
  registre,
  sectionH2,
  sousTableau,
  titresDesStories,
  toutesLesChaines,
} from './outils.mts';

const CATEGORIES_ATTENDUES = [
  'Fondations',
  'Boutons et indicateurs',
  'Formulaires',
  'Navigation',
  'Mise en page',
  'Popups et modales',
  'Données',
];

const TITRES_INDEX_ATTENDUS = [
  'Introduction',
  'Fondations/Couleurs',
  'Fondations/Typographie',
  'Fondations/Formes et espacements',
  'Boutons et indicateurs/Boutons/Bouton',
  'Boutons et indicateurs/Boutons/Bouton icône',
  'Boutons et indicateurs/Boutons/FAB',
  // Ajouté par la spec #40 (badge) : critère 3, entre FAB et les Formulaires.
  'Boutons et indicateurs/Badge',
  // Ajouté par la spec #46 (barre de progression) : critère 3, entre Badge et les Formulaires.
  'Boutons et indicateurs/Barre de progression',
  // Ajoutés par les specs #34 (case à cocher) et #30 (interrupteur) : liste de leur critère 3.
  'Formulaires/Case à cocher',
  'Formulaires/Interrupteur',
];

describe('Spec #28 — AC1 : tri déclaré dans main.ts, liste écrite en dur', () => {
  it('AC1 — storySorts contient exactement 1 objet dont la seule clé est order (tableau)', async () => {
    const config = await configuration();
    const storySorts = config['storySorts'];
    expect(Array.isArray(storySorts), `${MAIN_TS} : storySorts absent ou pas un tableau`).toBe(true);
    const liste = storySorts as unknown[];
    expect(liste).toHaveLength(1);
    const tri = liste[0] as Record<string, unknown>;
    expect(typeof tri === 'object' && tri !== null && !Array.isArray(tri), 'storySorts[0] doit être un objet').toBe(true);
    expect(Object.keys(tri)).toEqual(['order']);
    expect(Array.isArray(tri['order'])).toBe(true);
  });

  it('AC1 — le texte de main.ts contient chaque libellé de l’ordre attendu en littéral, sans importer registre, inventaire ni src/', () => {
    const source = lire(MAIN_TS);
    const libelles = toutesLesChaines(ORDRE_ATTENDU);
    // 'Introduction' + 7 categories + 41 lower-level strings.
    expect(libelles).toHaveLength(1 + 7 + 41);
    const absents = libelles.filter((l) => !source.includes(`'${l}'`));
    expect(absents, `libellés absents en littéral de ${MAIN_TS}`).toEqual([]);

    const imports = source
      .split('\n')
      .filter((l) => /\bimport\b|\brequire\s*\(/.test(l))
      .filter((l) => /catalog\.registry|inventaire|['"`](?:\.\.\/)+src\/|['"`]src\//.test(l));
    expect(imports, `imports interdits dans ${MAIN_TS}`).toEqual([]);
  });
});

describe('Spec #28 — AC2 : Introduction en tête, 7 catégories dans l’ordre du registre', () => {
  it('AC2 — les chaînes de premier niveau sont Introduction puis les 7 catégories du registre, sans « * »', async () => {
    const ordre = await listeDeTri();
    const { categories } = await registre();
    expect(categories.map((c) => c.label)).toEqual(CATEGORIES_ATTENDUES);
    expect(chaines(ordre)).toEqual(['Introduction', ...categories.map((c) => c.label)]);

    const iIntro = ordre.indexOf('Introduction');
    expect(Array.isArray(ordre[iIntro + 1]), 'Introduction ne doit être suivie d’aucun tableau').toBe(false);
    for (const c of CATEGORIES_ATTENDUES) {
      expect(Array.isArray(ordre[ordre.indexOf(c) + 1]), `« ${c} » doit être suivie d’un tableau`).toBe(true);
    }
    expect(toutesLesChaines(ordre)).not.toContain('*');
  });
});

describe('Spec #28 — AC3 : 38 pages, mêmes libellés et même ordre que le registre', () => {
  it('AC3 — les 38 pages ont les mêmes libellés et le même ordre que le registre', async () => {
    const ordre = await listeDeTri();
    const { categories, entrees } = await registre();
    expect(entrees).toHaveLength(38);

    const tailles: number[] = [];
    for (const c of categories) {
      const attendues = entrees.filter((e) => e.category === c.id).map((e) => (e.label === 'Bouton' ? 'Boutons' : e.label));
      const sous = sousTableau(ordre, c.label);
      expect(sous, `pas de tableau après « ${c.label} »`).toBeDefined();
      const pages = chaines(sous ?? []);
      expect(pages, `pages de « ${c.label} »`).toEqual(attendues);
      tailles.push(pages.length);
    }
    expect(tailles).toEqual([3, 7, 10, 4, 7, 4, 3]);
    expect(tailles.reduce((a, b) => a + b, 0)).toBe(38);

    const formulaires = chaines(sousTableau(ordre, 'Formulaires') ?? []);
    const navigation = chaines(sousTableau(ordre, 'Navigation') ?? []);
    expect(formulaires).toContain('Sélecteur d’heure');
    expect(formulaires).not.toContain("Sélecteur d'heure");
    expect(navigation).toContain('Barre d’outils');
    expect(navigation).not.toContain("Barre d'outils");
    expect(chaines(sousTableau(ordre, 'Boutons et indicateurs') ?? [])).not.toContain('Bouton');
  });
});

describe('Spec #28 — AC4 : dossier Boutons en tête de « Boutons et indicateurs »', () => {
  it('AC4 — le tableau de « Boutons et indicateurs » commence par « Boutons » puis [Bouton, Bouton icône, FAB] ; aucun autre sous-tableau imbriqué', async () => {
    const ordre = await listeDeTri();
    const boutons = sousTableau(ordre, 'Boutons et indicateurs');
    expect(boutons, 'pas de tableau après « Boutons et indicateurs »').toBeDefined();
    expect(boutons?.[0]).toBe('Boutons');
    expect(boutons?.[1]).toEqual(['Bouton', 'Bouton icône', 'FAB']);
    expect((boutons ?? []).slice(2).filter((e) => typeof e !== 'string'), 'autres sous-tableaux dans Boutons et indicateurs').toEqual([]);

    for (const c of CATEGORIES_ATTENDUES.filter((x) => x !== 'Boutons et indicateurs')) {
      const sous = sousTableau(ordre, c) ?? [];
      expect(sous.length, `tableau de « ${c} » vide ou absent`).toBeGreaterThan(0);
      expect(sous.every((e) => typeof e === 'string'), `« ${c} » ne doit contenir que des chaînes`).toBe(true);
    }
  });
});

describe('Spec #28 — AC5 : chaque title existant est cité dans la liste', () => {
  it('AC5 — chaque segment du title de chaque fichier de stories est trouvé au bon niveau de la liste', async () => {
    const titres = titresDesStories();
    expect(titres.length).toBeGreaterThanOrEqual(7);
    expect(titres.filter((t) => t.titre === null).map((t) => t.fichier), 'fichiers sans title').toEqual([]);
    const ordre = await listeDeTri();
    const introuvables: string[] = [];
    for (const { fichier, titre } of titres) {
      let niveau: readonly unknown[] | undefined = ordre;
      for (const [i, segment] of (titre as string).split(/\s*\/\s*/).entries()) {
        if (!niveau || !chaines(niveau).includes(segment)) {
          introuvables.push(`${fichier} : segment ${i + 1} « ${segment} » introuvable`);
          break;
        }
        niveau = sousTableau(niveau, segment);
      }
    }
    expect(introuvables).toEqual([]);
  });
});

describe('Spec #28 — AC6 : ordre effectif de l’index de Storybook', () => {
  it('AC6 — buildIndex donne Introduction, Fondations (Couleurs, Typographie, Formes et espacements) puis Boutons (Bouton, Bouton icône, FAB), puis Badge (spec #40), puis Formulaires/Case à cocher (spec #34) et Formulaires/Interrupteur (spec #30)', async () => {
    const { buildIndex } = await import('storybook/internal/core-server');
    const index = await buildIndex({ configDir: resolve(RACINE, '.storybook'), packageJson: {} } as Parameters<typeof buildIndex>[0]);
    const titres: string[] = [];
    for (const entree of Object.values(index.entries)) {
      if (!titres.includes(entree.title)) titres.push(entree.title);
    }
    expect(titres).toEqual(TITRES_INDEX_ATTENDUS);
  }, 180_000);
});

describe('Spec #28 — AC7 : une nouvelle story se range seule (comparateur de Storybook)', () => {
  async function trier(titres: string[]): Promise<string[]> {
    const order = await listeDeTri();
    const { sortStoriesV7 } = await import('storybook/preview-api');
    const entrees = titres.map((title, i) => ({
      type: 'story' as const,
      id: `entree-${i}--story`,
      name: 'Story',
      title,
      importPath: `./stories/entree-${i}.stories.ts`,
    }));
    const tri = sortStoriesV7(
      entrees as Parameters<typeof sortStoriesV7>[0],
      { order } as Parameters<typeof sortStoriesV7>[1],
      entrees.map((e) => e.importPath),
    );
    return tri.map((e) => e.title);
  }

  const DIX = [
    'Données/Pagination',
    'Zzz/Essai',
    'Formulaires/Chips',
    'Boutons et indicateurs/Ripple',
    'Formulaires/Champ de saisie',
    'Boutons et indicateurs/Boutons/FAB',
    'Navigation/Barre d’outils',
    'Introduction',
    'Boutons et indicateurs/Badge',
    'Fondations/Couleurs',
  ];

  it('AC7 — 10 entrées dans le désordre sont rangées dans l’ordre du catalogue, catégorie non citée en dernier', async () => {
    expect(await trier(DIX)).toEqual([
      'Introduction',
      'Fondations/Couleurs',
      'Boutons et indicateurs/Boutons/FAB',
      'Boutons et indicateurs/Badge',
      'Boutons et indicateurs/Ripple',
      'Formulaires/Champ de saisie',
      'Formulaires/Chips',
      'Navigation/Barre d’outils',
      'Données/Pagination',
      'Zzz/Essai',
    ]);
  });

  it('AC7 — cas limites : page non citée en fin de sa catégorie, apostrophe droite traitée comme non citée', async () => {
    expect(await trier([...DIX, 'Formulaires/Inconnu', "Navigation/Barre d'outils", 'Navigation/Onglets'])).toEqual([
      'Introduction',
      'Fondations/Couleurs',
      'Boutons et indicateurs/Boutons/FAB',
      'Boutons et indicateurs/Badge',
      'Boutons et indicateurs/Ripple',
      'Formulaires/Champ de saisie',
      'Formulaires/Chips',
      'Formulaires/Inconnu',
      'Navigation/Barre d’outils',
      'Navigation/Onglets',
      "Navigation/Barre d'outils",
      'Données/Pagination',
      'Zzz/Essai',
    ]);
  });
});

describe('Spec #28 — AC8 : preview.ts sans storySort', () => {
  it('AC8 — preview.ts ne contient pas storySort et n’est pas modifié par rapport à main', () => {
    expect(lire(PREVIEW_TS)).not.toContain('storySort');
    const diff = git(['diff', refMain(), '--', PREVIEW_TS]);
    expect(diff.code).toBe(0);
    expect(diff.sortie.trim()).toBe('');
  });
});

describe('Spec #28 — AC9 : règle d’arborescence, storySorts 3ᵉ endroit à tenir aligné', () => {
  const regle = () => lire(REGLE);

  it('AC9 — les sections « Conventions » et « Inventaire » citent storySorts, .storybook/main.ts, catalog.registry.ts et inventaire.ts', () => {
    const conventions = sectionH2(regle(), /^##\s+Conventions\b/);
    const inventaire = sectionH2(regle(), /^##\s+Inventaire\b/, true);
    expect(conventions, 'section Conventions introuvable').not.toBe('');
    expect(inventaire, 'section Inventaire introuvable').not.toBe('');
    for (const [nom, texte] of [['Conventions', conventions], ['Inventaire', inventaire]] as const) {
      for (const chaine of ['storySorts', '.storybook/main.ts', 'catalog.registry.ts', 'inventaire.ts']) {
        expect(texte.includes(chaine), `section ${nom} : « ${chaine} » absent`).toBe(true);
      }
    }
  });

  it('AC9 — « Conventions » demande de mettre storySorts à jour dans la même tâche quand le registre ajoute, renomme ou déplace une catégorie ou une page', () => {
    const conventions = sectionH2(regle(), /^##\s+Conventions\b/);
    const consigne = paragraphes(conventions).find(
      (p) => p.includes('storySorts') && /même tâche/i.test(p) && /registre/i.test(p) && /ajout|renomm|déplac/i.test(p),
    );
    expect(consigne, `aucune consigne « storySorts … même tâche » liée au registre dans :\n${conventions}`).toBeDefined();
  });

  it('AC9 — aucune ligne de la règle ne contient à la fois storySort et preview.ts', () => {
    const lignes = regle()
      .split('\n')
      .filter((l) => l.includes('storySort') && l.includes('preview.ts'));
    expect(lignes).toEqual([]);
  });
});

describe('Spec #28 — AC10 : règle d’arborescence, tableau des Boutons dans l’ordre décidé, chargement sur main.ts', () => {
  it('AC10 — les 4 premières lignes du tableau « Arbre cible » : Bouton, Bouton icône, FAB (sélecteurs inchangés) puis Bouton bascule', () => {
    const arbre = sectionH2(lire(REGLE), /^##\s+Arbre cible\b/);
    const lignes = arbre.split('\n').filter((l) => l.trim().startsWith('|'));
    const donnees = lignes.slice(2).map((l) =>
      l
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim()),
    );
    const resume = donnees.slice(0, 4).map((cells) => [cells[2], cells[3]]);
    expect(resume).toEqual([
      ['`Boutons et indicateurs/Boutons/Bouton`', '`matButton`'],
      ['`Boutons et indicateurs/Boutons/Bouton icône`', '`matIconButton`'],
      ['`Boutons et indicateurs/Boutons/FAB`', '`matFab`, `matMiniFab`'],
      ['`Boutons et indicateurs/Bouton bascule`', '`mat-button-toggle`'],
    ]);
  });

  it('AC10 — la liste paths: de l’en-tête YAML contient .storybook/main.ts en plus des deux chemins actuels', () => {
    const entete = /^---\n([\s\S]*?)\n---/.exec(lire(REGLE));
    expect(entete, 'en-tête YAML introuvable').not.toBeNull();
    const chemins = [...(entete?.[1] ?? '').matchAll(/^\s*-\s*"([^"]+)"\s*$/gm)].map((m) => m[1]);
    expect(chemins).toEqual(expect.arrayContaining(['.storybook/stories/**', '.storybook/inventaire.ts', '.storybook/main.ts']));
  });
});

describe('Spec #28 — AC11 : rien d’autre ne bouge', () => {
  it('AC11 — hors src/tests/ et specs/, seuls .storybook/main.ts et la règle d’arborescence sont modifiés', () => {
    const diff = git(['diff', '--name-only', refMain()]);
    expect(diff.code).toBe(0);
    const modifies = diff.sortie
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .filter((f) => !f.startsWith('src/tests/') && !f.startsWith('specs/'))
      .sort();
    expect(modifies).toEqual([REGLE, MAIN_TS].sort());
  });
});

describe('Spec #28 — AC12 : contrôles du projet au vert', () => {
  const extrait = (sortie: string) =>
    sortie
      .split('\n')
      .filter((l) => /error|FAIL|×|✖|Expected|Received/i.test(l))
      .join('\n') || sortie.slice(-4000);

  it('AC12 — npm run lint sort avec le code 0', () => {
    const r = executer('npm', ['run', 'lint'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC12 — npm run build sort avec le code 0', () => {
    const r = executer('npm', ['run', 'build'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC12 — npm test -- --watch=false sort avec le code 0', () => {
    const r = executer('npm', ['test', '--', '--watch=false'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC12 — npm run build-storybook sort avec le code 0', () => {
    const r = executer('npm', ['run', 'build-storybook'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);
});
