// Spec #43 : critères 3 (fixtures de démonstration : fichiers et index du build de démonstration),
// 4 (démonstration invisible hors de STORIES_DEMO=1, buildIndex dans un processus Node par cas),
// 12 (périmètre du diff) et 13 (paragraphe « Sans Figma » du skill de rédaction).
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/43-banniere-non-compare-figma
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { ecartMainTsHorsStories, lireSurBase, mainTsHorsStories } from '../helpers.mts';
import {
  AVEC_TAG,
  DEMOS,
  DOSSIER_DEMO,
  DOSSIER_FIXTURES,
  MAIN_TS,
  RACINE,
  SKILL,
  TAG,
  TITRES_ACTUELS,
  assurerDemoConstruite,
  blocExport,
  diffHorsSpecsEtTests,
  existe,
  exigerId,
  git,
  indexDemo,
  lire,
  plageMain,
  tagsDe,
  texteMeta,
  titresDeLIndex,
} from './outils.mts';

// ============================================================================================
// Critère 3 : 4 fichiers de démonstration, tags exacts
// ============================================================================================
describe('Spec #43 — AC3 : fixtures de démonstration (fichiers)', () => {
  it('AC3 — .storybook/fixtures/ contient exactement les 4 fichiers *.stories.ts du tableau de démonstration', () => {
    expect(existe(DOSSIER_FIXTURES), `${DOSSIER_FIXTURES}/ absent`).toBe(true);
    const fichiers = readdirSync(resolve(RACINE, DOSSIER_FIXTURES)).sort();
    expect(fichiers).toEqual(DEMOS.map((d) => d.fichier).sort());
  });

  describe.each(DEMOS)('$fichier', (demo) => {
    const chemin = `${DOSSIER_FIXTURES}/${demo.fichier}`;
    const source = (): string => {
      if (!existe(chemin)) throw new Error(`${chemin} absent`);
      return lire(chemin);
    };

    it(`AC3 — title « ${demo.title} » et tags de la meta ${JSON.stringify(demo.tags)}`, () => {
      const meta = texteMeta(source());
      expect(meta).toMatch(new RegExp(`\\btitle:\\s*'${demo.title}'`));
      expect(tagsDe(meta)).toEqual(demo.tags);
    });

    it('AC3 — une seule story, Exemple, au template <button matButton>Bouton</button>, meta component: MatButton, preview importé de ../preview', () => {
      const s = source();
      expect(s.match(/\bmeta\.story\(/g) ?? []).toHaveLength(1);
      expect(s).toMatch(/^export const Exemple\b/m);
      expect(s.match(/^export const /gm) ?? []).toHaveLength(1);
      expect(s).toContain('<button matButton>Bouton</button>');
      expect(texteMeta(s)).toMatch(/\bcomponent:\s*MatButton\b/);
      expect(s).toMatch(/moduleMetadata\(\s*\{\s*imports:\s*\[\s*MatButton\s*\]/);
      expect(s).toMatch(/from\s+'\.\.\/preview'/);
    });
  });

  it('AC3 — seule la story Exemple de « Tag sur une story » porte le tag non-compare-figma', () => {
    const s = lire(`${DOSSIER_FIXTURES}/tag-sur-story.stories.ts`);
    expect(tagsDe(blocExport(s, 'Exemple'))).toEqual([TAG]);
    for (const demo of DEMOS.filter((d) => d.fichier !== 'tag-sur-story.stories.ts')) {
      expect(tagsDe(blocExport(lire(`${DOSSIER_FIXTURES}/${demo.fichier}`), 'Exemple')), demo.fichier).toBeUndefined();
    }
  });
});

describe('Spec #43 — AC3 : fixtures de démonstration (index.json du build de démonstration)', () => {
  beforeAll(() => assurerDemoConstruite(), 1_200_000);

  it('AC3 — les 4 entrées Docs fixtures-*--docs sont dans l’index ; seule fixtures-meta-avec-le-tag--docs inclut non-compare-figma', () => {
    const entrees = indexDemo();
    for (const d of DEMOS) exigerId(entrees, d.docs, DOSSIER_DEMO);
    for (const d of DEMOS) {
      const e = entrees.find((x) => x.id === d.docs);
      expect(e?.type, d.docs).toBe('docs');
      expect(e?.tags?.includes(TAG), `${d.docs} tags=${JSON.stringify(e?.tags)}`).toBe(d === AVEC_TAG);
    }
  });

  it('AC3 — l’entrée story fixtures-tag-sur-une-story--exemple inclut le tag ; celles de fixtures-meta-sans-le-tag et de fixtures-tag-retire ne l’incluent pas', () => {
    const entrees = indexDemo();
    const tags = (id: string): string[] | undefined => {
      exigerId(entrees, id, DOSSIER_DEMO);
      return entrees.find((e) => e.id === id)?.tags;
    };
    expect(tags('fixtures-tag-sur-une-story--exemple')).toContain(TAG);
    expect(tags('fixtures-meta-sans-le-tag--exemple')).not.toContain(TAG);
    expect(tags('fixtures-tag-retire--exemple')).not.toContain(TAG);
  });
});

// ============================================================================================
// Critère 4 : démonstration invisible hors de la variable
// ============================================================================================
describe('Spec #43 — AC4 : la démonstration n’existe que sous STORIES_DEMO=1 (buildIndex, un processus Node par cas)', () => {
  const FIXTURES = DEMOS.map((d) => d.title);

  it.each([
    ['variable absente', undefined],
    ['STORIES_DEMO=0', '0'],
    ['STORIES_DEMO= (vide)', ''],
  ] as const)('AC4 — %s : exactement les 10 titres de l’index d’aujourd’hui, dans l’ordre', (_nom, valeur) => {
    expect(titresDeLIndex(valeur)).toEqual(TITRES_ACTUELS);
  }, 180_000);

  it('AC4 — STORIES_DEMO=1 : les 10 titres d’aujourd’hui, puis les 4 titres Fixtures/… (14 au total)', () => {
    const titres = titresDeLIndex('1');
    expect(titres).toHaveLength(14);
    expect(titres.slice(0, 10)).toEqual(TITRES_ACTUELS);
    expect(titres.slice(10).sort()).toEqual([...FIXTURES].sort());
  }, 180_000);

  it('AC4 — main.ts : seule la ligne stories: […] est retirée ; storySorts, addons, framework et core sont inchangés', () => {
    const r = git(['diff', '-U0', plageMain(), '--', MAIN_TS]);
    expect(r.code, r.sortie).toBe(0);
    const lignes = r.sortie.split('\n');
    const retirees = lignes.filter((l) => l.startsWith('-') && !l.startsWith('---'));
    expect(retirees, 'lignes retirées de main.ts').toHaveLength(1);
    expect(retirees[0]).toMatch(/^-\s*stories:\s*\[/);
    expect(ecartMainTsHorsStories()).toBe('');
    // La comparaison est elle-même discriminante : un changement ailleurs que dans stories serait vu.
    const base = lireSurBase(MAIN_TS);
    expect(mainTsHorsStories(base.replace("'Introduction',", "'Introduction ',"))).not.toBe(mainTsHorsStories(base));
  });

  it('AC4 — main.ts ne charge les fixtures que si process.env STORIES_DEMO vaut 1 ; la variable n’est lue que dans main.ts', () => {
    expect(lire(MAIN_TS)).toMatch(/STORIES_DEMO['"\]]*\s*===\s*'1'/);
    const r = git(['grep', '-n', 'STORIES_DEMO', '--', '.', ':!specs', ':!src/tests']);
    // `git grep` sort avec 1 quand rien ne correspond : tout va bien tant que seul main.ts lit la variable.
    const lectures = r.sortie
      .split('\n')
      .filter((l) => /process\.env|import\.meta\.env/.test(l))
      .map((l) => l.split(':')[0]);
    expect([...new Set(lectures)]).toEqual([MAIN_TS]);
  });
});

// ============================================================================================
// Critère 12 : périmètre du diff
// ============================================================================================
describe('Spec #43 — AC12 : périmètre du diff', () => {
  it('AC12 — git diff --name-status origin/main...HEAD (hors specs/ et src/tests/) : exactement docs-container, main, tsconfig, les 4 fixtures et le skill', () => {
    const attendu = [
      'M\t.storybook/docs-container.ts',
      'M\t.storybook/main.ts',
      'M\t.storybook/tsconfig.json',
      ...DEMOS.map((d) => `A\t${DOSSIER_FIXTURES}/${d.fichier}`),
      'M\t.claude/skills/issue-stories/SKILL.md',
    ].sort();
    expect(diffHorsSpecsEtTests()).toEqual(attendu);
  });

  it('AC12 — .storybook/tsconfig.json : seul ./fixtures/**/*.ts est ajouté à include, rien d’autre ne change', () => {
    const avant = JSON.parse(lireSurBase('.storybook/tsconfig.json')) as { include: string[] } & Record<string, unknown>;
    const apres = JSON.parse(lire('.storybook/tsconfig.json')) as { include: string[] } & Record<string, unknown>;
    // L'ordre n'est pas imposé : la spec demande l'ajout, pas sa position.
    expect([...apres.include].sort()).toEqual([...avant.include, './fixtures/**/*.ts'].sort());
    expect({ ...apres, include: null }).toEqual({ ...avant, include: null });
  });

  it('AC12 — aucun fichier de tokens/, TOKENS-*.md, src/styles/themes-*/, .github/, .factory/, package.json, package-lock.json ni angular.json n’est modifié', () => {
    const r = git([
      'diff',
      '--name-only',
      plageMain(),
      '--',
      'tokens/',
      ':(glob)TOKENS-*.md',
      ':(glob)src/styles/themes-*/**',
      '.github/',
      '.factory/',
      'package.json',
      'package-lock.json',
      'angular.json',
    ]);
    expect(r.code, r.sortie).toBe(0);
    expect(r.sortie.trim()).toBe('');
  });
});

// ============================================================================================
// Critère 13 : le skill de rédaction ne renvoie plus à « l'issue qui l'affiche »
// ============================================================================================
describe('Spec #43 — AC13 : paragraphe « Sans Figma » du skill issue-stories', () => {
  const DEBUT = "**Sans Figma, seulement si l'utilisateur le demande**";

  /** Paragraphe (lignes consécutives non vides) qui commence par le titre en gras, et le texte sans lui. */
  function decouper(texte: string): { paragraphe: string; reste: string } {
    const lignes = texte.split('\n');
    const debut = lignes.findIndex((l) => l.startsWith(DEBUT));
    if (debut < 0) throw new Error(`paragraphe « ${DEBUT} » introuvable dans ${SKILL}`);
    let fin = debut;
    while (fin + 1 < lignes.length && lignes[fin + 1].trim() !== '') fin++;
    return { paragraphe: lignes.slice(debut, fin + 1).join('\n'), reste: [...lignes.slice(0, debut), '<PARAGRAPHE>', ...lignes.slice(fin + 1)].join('\n') };
  }

  it("AC13 — le paragraphe contient non-compare-figma, `toute seule` et `.storybook/docs-container.ts`, et plus « vient de l'issue qui l'affiche »", () => {
    const { paragraphe } = decouper(lire(SKILL));
    expect(paragraphe).toContain(TAG);
    expect(paragraphe).toContain('toute seule');
    expect(paragraphe).toContain('.storybook/docs-container.ts');
    expect(paragraphe).not.toContain("vient de l'issue qui l'affiche");
  });

  it('AC13 — le reste du fichier est inchangé : aucune ligne ajoutée ou retirée hors de ce paragraphe', () => {
    expect(decouper(lire(SKILL)).reste).toBe(decouper(lireSurBase(SKILL)).reste);
  });

  it('AC13 — le paragraphe est la seule ligne du fichier qui contienne non-compare-figma (sur main comme sur HEAD)', () => {
    for (const texte of [lire(SKILL), lireSurBase(SKILL)]) {
      expect(texte.split('\n').filter((l) => l.includes(TAG))).toHaveLength(1);
    }
  });
});
