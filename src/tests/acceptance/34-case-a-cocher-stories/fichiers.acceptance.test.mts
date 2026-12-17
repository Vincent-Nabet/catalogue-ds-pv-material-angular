// Spec #34 : stories de la case à cocher (Formulaires/Case à cocher), mises à jour par la spec #38 (contrôle `color`,
// story `Colors`, feuille `checkbox.scss`). Critères lus dans les
// fichiers, l'index de Storybook et git (sans navigateur) : 1, 2, 3, 4 (déclaration), 5 (même
// fonction), 8 (littéraux), 10 et 12 (texte), 13, 15 (données), 16. Le critère 18 est manuel.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/34-case-a-cocher-stories
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { ecartMainTsHorsStories } from '../helpers.mts';
import {
  CONTROLES,
  DOCS,
  FICHIER_STORIES,
  INVENTAIRE_TS,
  PREFIXE,
  RACINE,
  STORIES,
  TITRE,
  type NomStory,
  assurerStorybookConstruit,
  blocExport,
  clesDePremierNiveau,
  entreDelimiteurs,
  existe,
  git,
  indexStatique,
  plageMain,
  sourceStories,
} from './outils.mts';

// Spec #38, critère 12 : `Colors` en 2ᵉ position (7 stories).
const IDS = [STORIES.Playground, `${PREFIXE}--colors`, ...Object.values(STORIES).slice(1)];

/** Texte entre les parenthèses de `preview.meta(…)`. */
function texteMeta(source: string): string {
  const i = source.indexOf('preview.meta(');
  expect(i, `${FICHIER_STORIES} : preview.meta( introuvable`).toBeGreaterThanOrEqual(0);
  return entreDelimiteurs(source, i, '(');
}

/** Chaînes d'un littéral tableau (texte entre crochets). */
function chainesDuTableau(texte: string): string[] {
  return [...texte.matchAll(/'([^']*)'|"([^"]*)"/g)].map((m) => m[1] ?? m[2]);
}

/** Bloc d'un export de story ; échec explicite s'il manque. */
function story(nom: string): string {
  const bloc = blocExport(sourceStories(), nom);
  expect(bloc, `export ${nom} absent de ${FICHIER_STORIES}`).not.toBe('');
  return bloc;
}

beforeAll(() => {
  assurerStorybookConstruit();
}, 1_200_000);

describe('Spec #34 — AC1 : fichier, titre et méta', () => {
  it('AC1 — le fichier .storybook/stories/case-a-cocher.stories.ts existe', () => {
    expect(existe(FICHIER_STORIES), `${FICHIER_STORIES} absent`).toBe(true);
  });

  it("AC1 — import preview from '../preview' et MatCheckbox importé de @angular/material/checkbox", () => {
    const source = sourceStories();
    expect(source).toMatch(/^import preview from '\.\.\/preview';?$/m);
    expect(source).toMatch(/^import \{[^}]*\bMatCheckbox\b[^}]*\} from '@angular\/material\/checkbox';?$/m);
  });

  it('AC1 — la méta a title exactement « Formulaires/Case à cocher », component MatCheckbox et tags avec autodocs', () => {
    const meta = texteMeta(sourceStories());
    expect(/\btitle:\s*'([^']*)'/.exec(meta)?.[1]).toBe(TITRE);
    expect(meta).toMatch(/\bcomponent:\s*MatCheckbox\b/);
    expect(chainesDuTableau(/\btags:\s*\[([^\]]*)\]/.exec(meta)?.[1] ?? '')).toContain('autodocs');
  });

  it('AC1 — decorators de la méta : moduleMetadata({ imports: [...] }) contenant MatCheckbox', () => {
    const meta = texteMeta(sourceStories());
    const i = meta.search(/\bdecorators:\s*\[/);
    expect(i, 'decorators absent de la méta').toBeGreaterThanOrEqual(0);
    expect(entreDelimiteurs(meta, i, '[')).toMatch(/moduleMetadata\(\s*\{\s*imports:\s*\[[^\]]*\bMatCheckbox\b[^\]]*\]/);
  });

  it('AC1 — parameters.controls.include de la méta vaut exactement les 8 contrôles (spec #38), dans l’ordre', () => {
    const meta = texteMeta(sourceStories());
    const i = meta.search(/\bcontrols:\s*\{/);
    expect(i, 'controls absent de la méta').toBeGreaterThanOrEqual(0);
    const controls = entreDelimiteurs(meta, i, '{');
    const j = controls.search(/\binclude:\s*\[/);
    expect(j, 'controls.include absent').toBeGreaterThanOrEqual(0);
    expect(chainesDuTableau(entreDelimiteurs(controls, j, '['))).toEqual(CONTROLES);
  });

  it('AC1 — le fichier n’importe rien de src/app/', () => {
    expect(sourceStories().match(/(?:\bfrom|\bimport|\brequire)\s*\(?\s*['"`][^'"`]*src\/app\/[^'"`]*/g) ?? []).toEqual([]);
  });
});

describe('Spec #34 — AC2 : stories, dans cet ordre (sept depuis la spec #38)', () => {
  it('AC2 — index.json : stories de « Formulaires/Case à cocher » = Playground, Colors, States, Disabled, Variants, Options, Nested, ids avec « à »', () => {
    const stories = indexStatique().filter((e) => e.type === 'story' && e.title === TITRE);
    expect(stories.map((e) => e.name)).toEqual(['Playground', 'Colors', 'States', 'Disabled', 'Variants', 'Options', 'Nested']);
    expect(stories.map((e) => e.id)).toEqual(IDS);
  });

  it('AC2 — index.json : l’entrée docs formulaires-case-à-cocher--docs existe', () => {
    expect(indexStatique().find((e) => e.id === DOCS)?.type, `entrée ${DOCS} absente de index.json`).toBe('docs');
  });
});

describe('Spec #34 — AC3 : rang dans le menu', () => {
  it('AC3 — buildIndex : 11 titres distincts (dont « Boutons et indicateurs/Badge », spec #40, et « Boutons et indicateurs/Barre de progression », spec #46), « Formulaires/Case à cocher » juste avant « Formulaires/Interrupteur »', async () => {
    const { buildIndex } = await import('storybook/internal/core-server');
    const index = await buildIndex({ configDir: resolve(RACINE, '.storybook'), packageJson: {} } as Parameters<typeof buildIndex>[0]);
    expect([...new Set(Object.values(index.entries).map((e) => e.title))]).toEqual([
      'Introduction',
      'Fondations/Couleurs',
      'Fondations/Typographie',
      'Fondations/Formes et espacements',
      'Boutons et indicateurs/Boutons/Bouton',
      'Boutons et indicateurs/Boutons/Bouton icône',
      'Boutons et indicateurs/Boutons/FAB',
      'Boutons et indicateurs/Badge',
      'Boutons et indicateurs/Barre de progression',
      'Formulaires/Case à cocher',
      'Formulaires/Interrupteur',
    ]);
  }, 180_000);

  // Spec #43 : `main.ts` gagne la liste `stories` des fixtures de démonstration (derrière STORIES_DEMO=1) ;
  // le reste du fichier (storySorts, addons, framework, core) reste identique à main.
  it('AC3 — .storybook/main.ts n’est pas modifié hors de la liste stories (storySorts, addons, framework, core identiques à main ; spec #43)', () => {
    expect(ecartMainTsHorsStories()).toBe('');
  });
});

describe('Spec #34 — AC4 : contrôles du Playground (déclaration)', () => {
  it('AC4 — les argTypes déclarés du Playground ont exactement les 8 clés du critère 1 (spec #38)', () => {
    const bloc = story('Playground');
    const i = bloc.search(/\bargTypes:\s*\{/);
    expect(i, 'argTypes absent du Playground').toBeGreaterThanOrEqual(0);
    expect(clesDePremierNiveau(entreDelimiteurs(bloc, i, '{')).sort()).toEqual([...CONTROLES].sort());
  });
});

describe('Spec #34 — AC5 : render et transform appellent la même fonction', () => {
  it('AC5 — une fonction du fichier est appelée à la fois dans le render et dans le transform du Playground', () => {
    const source = sourceStories();
    const bloc = story('Playground');
    const iTransform = bloc.search(/\btransform\s*[:(]/);
    const iRender = bloc.search(/\brender\s*[:(]/);
    expect(iTransform, 'transform absent du Playground').toBeGreaterThanOrEqual(0);
    expect(iRender, 'render absent du Playground').toBeGreaterThanOrEqual(0);
    const portion = (debut: number, autre: number) => bloc.slice(debut, autre > debut ? autre : bloc.length);
    const transform = portion(iTransform, iRender);
    const render = portion(iRender, iTransform);
    const fonctions = [
      ...source.matchAll(/^(?:export\s+)?function\s+(\w+)/gm),
      ...source.matchAll(/^(?:export\s+)?const\s+(\w+)\s*=\s*(?:\([^)]*\)|\w+)\s*(?::[^=]+)?=>/gm),
    ].map((m) => m[1]);
    const communes = fonctions.filter((f) => [transform, render].every((t) => new RegExp(`\\b${f}\\(`).test(t)));
    expect(communes, `fonctions du fichier : ${fonctions.join(', ')}`).not.toEqual([]);
  });
});

describe('Spec #34 — AC8 : docs.source.code littéral', () => {
  it.each(['States', 'Disabled', 'Variants', 'Options', 'Nested'] as NomStory[])('AC8 — %s : docs.source.code est un littéral, sans ${}', (nom) => {
    const bloc = story(nom);
    const i = bloc.search(/\bsource:\s*\{/);
    expect(i, `${nom} : docs.source absent`).toBeGreaterThanOrEqual(0);
    const code = /\bcode:\s*(`[^`]*`|'[^'\n]*'|"[^"\n]*")\s*(?:,|$)/.exec(entreDelimiteurs(bloc, i, '{'));
    expect(code, `${nom} : docs.source.code absent ou pas écrit en littéral`).not.toBeNull();
    expect(code?.[1]).not.toContain('${');
  });
});

describe('Spec #34 — AC10 : pas d’événement synthétique', () => {
  it('AC10 — le fichier de stories ne contient ni fireEvent ni dispatchEvent', () => {
    expect(sourceStories().match(/fireEvent|dispatchEvent/g) ?? []).toEqual([]);
  });
});

describe('Spec #34 — AC12 : seules States, Disabled et Options ont un play (texte source)', () => {
  it('AC12 — States, Disabled et Options déclarent play ; Playground, Variants et Nested n’en ont pas', () => {
    const avecPlay = Object.keys(STORIES).filter((nom) => /\bplay\s*[:(]/.test(story(nom)));
    expect(avecPlay).toEqual(['States', 'Disabled', 'Options']);
  });
});

// Remplace les trois tests de la spec #34 qui interdisaient toute surcharge de styles : la spec #38 livre
// `checkbox.scss` (critère 2). Restent interdits : les sélecteurs internes de Material et `::ng-deep` (critère 1 de la
// spec #38) ; les fichiers existants du design system restent inchangés.
describe('Spec #34 — AC13 (mis à jour par la spec #38) : feuille de la case à cocher, sans sélecteur interne', () => {
  it('AC13 — aucune ligne ajoutée (hors specs, src/tests, docs/, CLAUDE.md) avec .mat-mdc-, .mdc- ni ::ng-deep', () => {
    const r = git(['diff', plageMain(), '--', '.', ':(exclude)specs', ':(exclude)src/tests', ':(exclude)docs', ':(exclude)CLAUDE.md']);
    expect(r.code, r.sortie).toBe(0);
    const interdites = r.sortie
      .split('\n')
      .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
      .filter((l) => /\.mat-mdc-|\.mdc-|::ng-deep/.test(l));
    expect(interdites).toEqual([]);
  });

  it('AC13 — _roles.scss, button.scss, fab.scss, icon-button.scss, themes-app/, preview.ts et preview-head.html inchangés (git diff --quiet)', () => {
    const r = git([
      'diff',
      '--quiet',
      plageMain(),
      '--',
      'src/styles/_roles.scss',
      'src/styles/material-angular/button.scss',
      'src/styles/material-angular/fab.scss',
      'src/styles/material-angular/icon-button.scss',
      'src/styles/themes-app/',
      '.storybook/preview.ts',
      '.storybook/preview-head.html',
    ]);
    expect(r.code, r.sortie).toBe(0);
  });

  it('AC13 — src/styles/material-angular/checkbox.scss existe (spec #38, critère 2)', () => {
    expect(existe('src/styles/material-angular/checkbox.scss')).toBe(true);
  });
});

interface Carte {
  label: string;
  icon: string;
  api: string;
  story?: string;
}
interface Categorie {
  label: string;
  familles: readonly { composants: readonly Carte[] }[];
}

describe('Spec #34 — AC15 : inventaire, carte « Case à cocher » passée en « Stories » (données)', () => {
  const inventaire = async () =>
    ((await import(pathToFileURL(resolve(RACINE, INVENTAIRE_TS)).href)) as { INVENTAIRE: readonly Categorie[] }).INVENTAIRE;

  it('AC15 — l’entrée « Case à cocher » de « Formulaires » vaut exactement { label, icon, api, story: formulaires-case-à-cocher--playground }', async () => {
    const formulaires = (await inventaire()).find((c) => c.label === 'Formulaires');
    const carte = formulaires?.familles.flatMap((f) => f.composants).find((c) => c.label === 'Case à cocher');
    expect(carte).toEqual({ label: 'Case à cocher', icon: 'check_box', api: 'mat-checkbox', story: STORIES.Playground });
  });

  it('AC15 — l’id formulaires-case-à-cocher--playground existe dans storybook-static/index.json', () => {
    expect(indexStatique().map((e) => e.id)).toContain(STORIES.Playground);
  });

  it('AC15 — 37 cartes, dont 7 avec story (30 « À venir », depuis la spec #46)', async () => {
    const cartes = (await inventaire()).flatMap((c) => c.familles.flatMap((f) => f.composants));
    expect(cartes).toHaveLength(37);
    expect(cartes.filter((c) => c.story)).toHaveLength(7);
    expect(cartes.filter((c) => !c.story)).toHaveLength(30);
  });

  it('AC15 — git diff --numstat origin/main...HEAD -- .storybook/inventaire.ts : une ligne ajoutée, une ligne retirée', () => {
    const r = git(['diff', '--numstat', plageMain(), '--', INVENTAIRE_TS]);
    expect(r.code, r.sortie).toBe(0);
    expect(r.sortie.trim()).toBe(`1\t1\t${INVENTAIRE_TS}`);
  });
});

describe('Spec #34 — AC16 : périmètre des fichiers', () => {
  it('AC16 — hors specs/ et src/tests/, exactement A case-a-cocher.stories.ts et M inventaire.ts', () => {
    const r = git(['diff', '--name-status', plageMain()]);
    expect(r.code, r.sortie).toBe(0);
    const modifies = r.sortie
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => l.split('\t'))
      .filter(([, ...f]) => !f.every((x) => x.startsWith('specs/') || x.startsWith('src/tests/')))
      .map((l) => l.join(' '))
      .sort();
    expect(modifies).toEqual([`A ${FICHIER_STORIES}`, `M ${INVENTAIRE_TS}`]);
  });
});
