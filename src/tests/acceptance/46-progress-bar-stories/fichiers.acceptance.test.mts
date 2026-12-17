// Spec #46 : stories de la barre de progression (Boutons et indicateurs/Barre de progression) et feuille
// `progress-bar.scss`. Critères lus dans les fichiers, le CSS compilé, l'index de Storybook et git (sans navigateur) :
// 1, 2, 3, 4 (déclaration), 5 (même fonction), 8 (littéraux), 11 (texte), 13 (données), 14, 15, 16 (regex).
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/46-progress-bar-stories
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CLASSES,
  CONTROLES,
  CONTROLES_A_CATEGORIE_VIDE,
  COULEURS,
  FICHIER_STORIES,
  IDS,
  INVENTAIRE_TS,
  MODES_BARRE,
  NOMS,
  PREFIXE,
  RACINE,
  SCSS_BARRE,
  STORIES,
  STYLES_SCSS,
  TITRE,
  TROIS,
  type Classe,
  type RegleCss,
  analyserCss,
  assurerStorybookConstruit,
  blocExport,
  chaines,
  clesDePremierNiveau,
  codeLitteral,
  compilerStyles,
  entreDelimiteurs,
  existe,
  git,
  indexStatique,
  lire,
  plageMain,
  selecteurs,
  sourceScss,
  sourceStories,
  texteMeta,
  variables,
} from './outils.mts';

beforeAll(() => {
  assurerStorybookConstruit();
}, 1_200_000);

/** Bloc `{…}` de la clé `cle` dans le texte de la méta. */
function blocDe(texte: string, cle: string): string {
  const i = texte.search(new RegExp(`\\b${cle}:\\s*\\{`));
  expect(i, `${cle} absent`).toBeGreaterThanOrEqual(0);
  return entreDelimiteurs(texte, i, '{');
}

// ============================================================================================
// Critère 1 : fichier, titre et méta
// ============================================================================================
describe('Spec #46 — AC1 : fichier, titre et méta', () => {
  it('AC1 — le fichier .storybook/stories/barre-progression.stories.ts existe', () => {
    expect(existe(FICHIER_STORIES), `${FICHIER_STORIES} absent`).toBe(true);
  });

  it("AC1 — import preview from '../preview' et MatProgressBar importé de @angular/material/progress-bar", () => {
    const source = sourceStories();
    expect(source).toMatch(/^import preview from '\.\.\/preview';?$/m);
    expect(source).toMatch(/^import \{[^}]*\bMatProgressBar\b[^}]*\} from '@angular\/material\/progress-bar';?$/m);
  });

  it('AC1 — title exactement « Boutons et indicateurs/Barre de progression », component MatProgressBar', () => {
    const meta = texteMeta(sourceStories());
    expect(/\btitle:\s*'([^']*)'/.exec(meta)?.[1]).toBe(TITRE);
    expect(meta).toMatch(/\bcomponent:\s*MatProgressBar\b\s*,?/);
  });

  it("AC1 — tags vaut exactement ['autodocs', 'non-compare-figma']", () => {
    const meta = texteMeta(sourceStories());
    const tags = /\btags:\s*\[([^\]]*)\]/.exec(meta);
    expect(tags, 'tags absent de la méta').not.toBeNull();
    expect(chaines(tags?.[1] ?? '')).toEqual(['autodocs', 'non-compare-figma']);
  });

  it('AC1 — decorators : moduleMetadata({ imports: [...] }) contenant MatProgressBar', () => {
    const meta = texteMeta(sourceStories());
    const i = meta.search(/\bdecorators:\s*\[/);
    expect(i, 'decorators absent de la méta').toBeGreaterThanOrEqual(0);
    expect(entreDelimiteurs(meta, i, '[')).toMatch(/moduleMetadata\(\s*\{\s*imports:\s*\[[^\]]*\bMatProgressBar\b[^\]]*\]/);
  });

  it("AC1 — parameters.layout vaut 'centered'", () => {
    const parametres = blocDe(texteMeta(sourceStories()), 'parameters');
    expect(/\blayout:\s*['"]([^'"]*)['"]/.exec(parametres)?.[1]).toBe('centered');
  });

  it('AC1 — parameters.controls.include vaut exactement mode, value, bufferValue, ariaLabel, color, dans l’ordre', () => {
    const controls = blocDe(blocDe(texteMeta(sourceStories()), 'parameters'), 'controls');
    const j = controls.search(/\binclude:\s*\[/);
    expect(j, 'controls.include absent').toBeGreaterThanOrEqual(0);
    expect(chaines(entreDelimiteurs(controls, j, '['))).toEqual([...CONTROLES]);
  });

  it('AC1 — le fichier n’importe rien de src/app/', () => {
    const imports = sourceStories()
      .split('\n')
      .filter((l) => /\bimport\b|\brequire\s*\(/.test(l))
      .filter((l) => /src\/app\//.test(l));
    expect(imports).toEqual([]);
  });
});

// ============================================================================================
// Critère 2 : quatre stories, dans cet ordre, et tags
// ============================================================================================
describe('Spec #46 — AC2 : quatre stories, dans cet ordre, et tags', () => {
  const entrees = () => indexStatique().filter((e) => e.title === TITRE);

  it('AC2 — index.json : stories de « Boutons et indicateurs/Barre de progression » = Playground, Modes, Limits, Colors, ids attendus', () => {
    const stories = entrees().filter((e) => e.type === 'story');
    expect(stories.map((e) => e.name)).toEqual(NOMS);
    expect(stories.map((e) => e.id)).toEqual(IDS);
  });

  it('AC2 — index.json : l’entrée docs boutons-et-indicateurs-barre-de-progression--docs existe', () => {
    expect(indexStatique().find((e) => e.id === `${PREFIXE}--docs`)?.type, 'entrée docs absente').toBe('docs');
  });

  it('AC2 — les 4 stories et la page Docs ont toutes le tag non-compare-figma', () => {
    const e = entrees();
    expect(e).toHaveLength(5);
    expect(e.filter((x) => !x.tags?.includes('non-compare-figma')).map((x) => x.id)).toEqual([]);
  });

  it('AC2 — le tag play-fn est sur Modes, Limits et Colors, et pas sur Playground', () => {
    const avecPlay = entrees()
      .filter((e) => e.type === 'story' && e.tags?.includes('play-fn'))
      .map((e) => e.name);
    expect(avecPlay).toEqual(['Modes', 'Limits', 'Colors']);
  });
});

// ============================================================================================
// Critère 3 : rang dans le menu
// ============================================================================================
const TITRES_ATTENDUS = [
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
];

describe('Spec #46 — AC3 : rang dans le menu', () => {
  it('AC3 — buildIndex : les 11 titres distincts, dans l’ordre (Barre de progression entre Badge et Case à cocher)', async () => {
    const { buildIndex } = await import('storybook/internal/core-server');
    const index = await buildIndex({ configDir: resolve(RACINE, '.storybook'), packageJson: {} } as Parameters<typeof buildIndex>[0]);
    expect([...new Set(Object.values(index.entries).map((e) => e.title))]).toEqual(TITRES_ATTENDUS);
  }, 180_000);

  it('AC3 — storybook-static/index.json : les mêmes 11 titres, dans l’ordre', () => {
    expect([...new Set(indexStatique().map((e) => e.title))]).toEqual(TITRES_ATTENDUS);
  });

  // Garde-fou : vert avant l'implémentation, il doit le rester.
  it('AC3 — .storybook/main.ts n’est pas modifié (git diff --quiet origin/main...HEAD)', () => {
    const r = git(['diff', '--quiet', plageMain(), '--', '.storybook/main.ts']);
    expect(r.code, r.sortie).toBe(0);
  });
});

// ============================================================================================
// Critère 4 : contrôles du Playground (déclaration)
// ============================================================================================
describe('Spec #46 — AC4 : contrôles du Playground (texte source)', () => {
  const playground = () => {
    const bloc = blocExport(sourceStories(), 'Playground');
    expect(bloc, 'export Playground absent').not.toBe('');
    return bloc;
  };
  const argTypes = () => {
    const bloc = playground();
    const i = bloc.search(/\bargTypes:\s*\{/);
    expect(i, 'argTypes absent du Playground').toBeGreaterThanOrEqual(0);
    return entreDelimiteurs(bloc, i, '{');
  };
  const argType = (cle: string) => {
    const texte = argTypes();
    const i = texte.search(new RegExp(`\\b${cle}:\\s*\\{`));
    expect(i, `argTypes.${cle} absent`).toBeGreaterThanOrEqual(0);
    return entreDelimiteurs(texte, i, '{');
  };

  it('AC4 — les argTypes déclarés du Playground ont exactement les 5 clés de controls.include', () => {
    expect([...clesDePremierNiveau(argTypes())].sort()).toEqual([...CONTROLES].sort());
  });

  it.each([
    ['mode', 'inline-radio'],
    ['ariaLabel', 'text'],
    ['color', 'select'],
  ])('AC4 — %s : contrôle « %s »', (cle, controle) => {
    expect(argType(cle)).toMatch(new RegExp(`\\bcontrol:\\s*['"]${controle}['"]`));
  });

  it.each(['value', 'bufferValue'])("AC4 — %s : control: { type: 'range', min: 0, max: 100, step: 1 }", (cle) => {
    const t = argType(cle);
    expect(t).toMatch(/\bcontrol:\s*\{[^}]*\btype:\s*['"]range['"]/);
    expect(t).toMatch(/\bmin:\s*0\b/);
    expect(t).toMatch(/\bmax:\s*100\b/);
    expect(t).toMatch(/\bstep:\s*1\b/);
  });

  it('AC4 — les descriptions : value « sans effet » en indeterminate et query ; bufferValue seulement en buffer', () => {
    const valeur = argType('value');
    expect(valeur).toMatch(/\bdescription:/);
    expect(valeur).toMatch(/indeterminate/);
    expect(valeur).toMatch(/query/);
    const tampon = argType('bufferValue');
    expect(tampon).toMatch(/\bdescription:/);
    expect(tampon).toMatch(/buffer/);
  });

  it.each(CONTROLES_A_CATEGORIE_VIDE)('AC4 — %s (nom d’une entrée de MatProgressBar) : table: { category: \'\' }', (cle) => {
    expect(argType(cle)).toMatch(/\btable:\s*\{\s*category:\s*(?:''|"")\s*\}/);
  });

  it('AC4 — options : mode (4 valeurs dans l’ordre) et color (COLORS : 7 valeurs dans l’ordre, déclarées une fois)', () => {
    const source = sourceStories();
    const colors = /\bconst COLORS\s*=\s*\[([^\]]*)\]/.exec(source);
    expect(colors, 'const COLORS = [...] absent').not.toBeNull();
    expect(chaines(colors?.[1] ?? '')).toEqual([...COULEURS]);
    const options = (cle: string) => {
      const m = /\boptions:\s*(\[[^\]]*\]|\w+)/.exec(argType(cle));
      expect(m, `options absentes de ${cle}`).not.toBeNull();
      const valeur = m?.[1] ?? '';
      if (valeur.startsWith('[')) return chaines(valeur);
      // Constante nommée : `const NOM = [...]`.
      const c = new RegExp(`\\bconst ${valeur}\\s*=\\s*\\[([^\\]]*)\\]`).exec(source);
      expect(c, `const ${valeur} = [...] absent`).not.toBeNull();
      return chaines(c?.[1] ?? '');
    };
    expect(options('mode')).toEqual([...MODES_BARRE]);
    expect(options('color')).toEqual([...COULEURS]);
  });
});

// ============================================================================================
// Critère 5 : render et transform construits par la même fonction
// ============================================================================================
describe('Spec #46 — AC5 : render et transform du Playground appellent la même fonction', () => {
  it('AC5 — une fonction du fichier est appelée à la fois dans le render et dans le transform du Playground', () => {
    const source = sourceStories();
    const bloc = blocExport(source, 'Playground');
    expect(bloc, 'export Playground absent').not.toBe('');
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

// ============================================================================================
// Critère 8 : code d'intégration, littéraux (texte source)
// ============================================================================================
describe('Spec #46 — AC8 : docs.source.code littéral de Modes, Limits et Colors (texte source)', () => {
  it.each(TROIS)('AC8 — %s : docs.source.code est un littéral (aucun ${}), sans .map(), NgComponentOutlet, <div ni style="', (nom) => {
    const bloc = blocExport(sourceStories(), nom);
    expect(bloc, `export ${nom} absent`).not.toBe('');
    expect(bloc).toMatch(/\bsource:\s*\{/);
    const { code } = codeLitteral(bloc);
    expect(code, 'docs.source.code absent ou pas écrit en littéral').toBeDefined();
    expect(code).not.toContain('${');
    expect(code).not.toMatch(/NgComponentOutlet|<div|style="/);
    expect(bloc.slice(bloc.search(/\bcode:/)).split('\n')[0]).not.toMatch(/\.map\(|\.join\(/);
  });

  it('AC8 — Colors : commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS » au-dessus du littéral', () => {
    const bloc = blocExport(sourceStories(), 'Colors');
    expect(bloc).toMatch(/Littéral \(et non construit depuis COLORS\)/);
    expect(bloc).toMatch(/Garder aligné sur COLORS/);
    expect(bloc.indexOf('Littéral (et non construit')).toBeLessThan(bloc.search(/\bcode:/));
  });

  it('AC8 — Playground : docs.source.transform présent et aucune propriété docs.source.code (le code dépend des contrôles)', () => {
    const bloc = blocExport(sourceStories(), 'Playground');
    expect(bloc).toMatch(/\btransform\s*[:(]/);
    expect(bloc).not.toMatch(/^\s*code:/m);
  });
});

// ============================================================================================
// Critère 11 : play (texte source)
// ============================================================================================
describe('Spec #46 — AC11 : exactement Modes, Limits et Colors ont un play (texte source)', () => {
  const play = (nom: string): string => {
    const bloc = blocExport(sourceStories(), nom);
    expect(bloc, `export ${nom} absent`).not.toBe('');
    const i = bloc.search(/\bplay\s*[:(]/);
    expect(i, `${nom} : play absent`).toBeGreaterThanOrEqual(0);
    return bloc.slice(i);
  };

  it('AC11 — Modes, Limits et Colors déclarent play ; Playground n’en a pas', () => {
    const source = sourceStories();
    const avecPlay = NOMS.filter((nom) => {
      const bloc = blocExport(source, nom);
      expect(bloc, `export ${nom} absent`).not.toBe('');
      return /\bplay\s*[:(]/.test(bloc);
    });
    expect(avecPlay).toEqual(['Modes', 'Limits', 'Colors']);
  });

  it('AC11 — les play utilisent expect et canvas de storybook/test', () => {
    const source = sourceStories();
    expect(source).toMatch(/^import \{[^}]*\bexpect\b[^}]*\} from 'storybook\/test';?$/m);
    expect(source).toMatch(/\bcanvas\b/);
  });

  it('AC11 — le fichier ne contient aucune de ces chaînes : .mat-, .mdc-, mat-mdc-, mdc-, --mat-progress-bar-, ::ng-deep', () => {
    const source = sourceStories();
    expect(['.mat-', '.mdc-', 'mat-mdc-', 'mdc-', '--mat-progress-bar-', '::ng-deep'].filter((c) => source.includes(c))).toEqual([]);
  });

  it('AC11 — play de Modes : 4 barres « Chargement », bornes, aria-valuenow 60 / absent / 40 / absent, tabindex -1', () => {
    const p = play('Modes');
    expect(p).toMatch(/getAllByRole\(\s*'progressbar'\s*,\s*\{\s*name:\s*'Chargement'\s*\}\s*\)/);
    expect(p).toMatch(/aria-valuemin['"],\s*['"]0['"]/);
    expect(p).toMatch(/aria-valuemax['"],\s*['"]100['"]/);
    expect(p).toMatch(/aria-valuenow['"],\s*['"]60['"]/);
    expect(p).toMatch(/aria-valuenow['"],\s*['"]40['"]/);
    expect(p).toMatch(/not\.toHaveAttribute\(\s*['"]aria-valuenow['"]\s*\)/);
    expect(p).toMatch(/tabindex['"],\s*['"]-1['"]/);
    expect(p).toMatch(/\b4\b/);
  });

  it('AC11 — play de Limits : 2 barres, bornes, aria-valuenow 0 puis 100, tabindex -1', () => {
    const p = play('Limits');
    expect(p).toMatch(/getAllByRole\(\s*'progressbar'\s*,\s*\{\s*name:\s*'Chargement'\s*\}\s*\)/);
    expect(p).toMatch(/aria-valuemin['"],\s*['"]0['"]/);
    expect(p).toMatch(/aria-valuemax['"],\s*['"]100['"]/);
    expect(p).toMatch(/aria-valuenow['"],\s*['"]0['"]/);
    expect(p).toMatch(/aria-valuenow['"],\s*['"]100['"]/);
    expect(p).toMatch(/tabindex['"],\s*['"]-1['"]/);
  });

  it('AC11 — play de Colors : 7 barres de rôle progressbar, nom « Chargement », bornes, aria-valuenow 60, tabindex -1', () => {
    const p = play('Colors');
    expect(p).toMatch(/getAllByRole\(\s*'progressbar'/);
    expect(p).toContain('Chargement');
    expect(p).toMatch(/\b7\b/);
    expect(p).toMatch(/aria-valuemin['"],\s*['"]0['"]/);
    expect(p).toMatch(/aria-valuemax['"],\s*['"]100['"]/);
    expect(p).toMatch(/aria-valuenow['"],\s*['"]60['"]/);
    expect(p).toMatch(/tabindex['"],\s*['"]-1['"]/);
  });
});

// ============================================================================================
// Critère 13 : inventaire (données)
// ============================================================================================
interface Carte {
  label: string;
  icon: string;
  api: string;
  story?: string;
}
interface Categorie {
  label: string;
  familles: readonly { label: string; composants: readonly Carte[] }[];
}

describe('Spec #46 — AC13 : inventaire, carte « Barre de progression » passée en « Stories » (données)', () => {
  const inventaire = async () => ((await import(pathToFileURL(resolve(RACINE, INVENTAIRE_TS)).href)) as { INVENTAIRE: readonly Categorie[] }).INVENTAIRE;

  it('AC13 — l’entrée « Barre de progression » de la famille sans libellé de « Boutons et indicateurs » vaut exactement { label, icon, api, story }', async () => {
    const categorie = (await inventaire()).find((c) => c.label === 'Boutons et indicateurs');
    const famille = categorie?.familles.find((f) => f.label === '');
    const carte = famille?.composants.find((c) => c.label === 'Barre de progression');
    expect(carte).toEqual({ label: 'Barre de progression', icon: 'linear_scale', api: 'mat-progress-bar', story: STORIES.Playground });
  });

  it('AC13 — l’id boutons-et-indicateurs-barre-de-progression--playground existe dans storybook-static/index.json', () => {
    expect(indexStatique().some((e) => e.id === STORIES.Playground)).toBe(true);
  });

  it('AC13 — l’inventaire compte toujours 37 cartes, dont 7 avec story (30 « À venir »)', async () => {
    const cartes = (await inventaire()).flatMap((c) => c.familles.flatMap((f) => f.composants));
    expect(cartes).toHaveLength(37);
    expect(cartes.filter((c) => c.story)).toHaveLength(7);
    expect(cartes.filter((c) => !c.story)).toHaveLength(30);
  });

  it('AC13 — git diff --numstat origin/main...HEAD -- .storybook/inventaire.ts : une ligne ajoutée, une ligne retirée', () => {
    const r = git(['diff', '--numstat', plageMain(), '--', INVENTAIRE_TS]);
    expect(r.code, r.sortie).toBe(0);
    expect(r.sortie.trim()).toBe(`1\t1\t${INVENTAIRE_TS}`);
  });
});

// ============================================================================================
// Critère 14 : feuille de styles, forme
// ============================================================================================
describe('Spec #46 — AC14 : feuille de styles, source', () => {
  it('AC14 — progress-bar.scss existe et expose un @mixin theme()', () => {
    expect(existe(SCSS_BARRE), `${SCSS_BARRE} absent`).toBe(true);
    expect(sourceScss()).toMatch(/@mixin\s+theme\s*\(\s*\)/);
  });

  it('AC14 — styles.scss fait @use de ./styles/material-angular/progress-bar as material-progress-bar, après material-badge', () => {
    const source = lire(STYLES_SCSS);
    const utilise = [...source.matchAll(/^@use\s+['"]([^'"]+)['"](?:\s+as\s+([\w-]+))?\s*;/gm)].map((m) => [m[1].replace(/^\.\//, ''), m[2]] as const);
    expect(utilise).toContainEqual(['styles/material-angular/progress-bar', 'material-progress-bar']);
    const rang = (alias: string) => utilise.findIndex(([, a]) => a === alias);
    expect(rang('material-progress-bar')).toBeGreaterThan(rang('material-badge'));
    expect(source.match(/@use\s+['"]\.\/styles\/material-angular\/progress-bar['"]\s+as\s+material-progress-bar\s*;/g) ?? []).toHaveLength(1);
  });

  it('AC14 — styles.scss inclut material-progress-bar.theme() dans le bloc :is(#{$selecteurs-themes-app}), après les six autres feuilles', () => {
    const source = lire(STYLES_SCSS);
    const ouverture = ':is(#{$selecteurs-themes-app})';
    const debut = source.indexOf(ouverture);
    expect(debut, 'bloc :is(#{$selecteurs-themes-app}) absent').toBeGreaterThanOrEqual(0);
    const bloc = entreDelimiteurs(source, debut + ouverture.length, '{');
    const inclusions = [...bloc.matchAll(/@include\s+([\w-]+)\.theme\(\s*\)/g)].map((m) => m[1]);
    expect(inclusions).toEqual(['material-button', 'material-fab', 'material-icon-button', 'material-checkbox', 'material-slide-toggle', 'material-badge', 'material-progress-bar']);
    expect(source.match(/material-progress-bar\.theme\(/g) ?? []).toHaveLength(1);
  });

  it('AC14 — progress-bar.scss n’a ni .mat-, .mdc-, .cdk-, ::ng-deep, [class*, !important, ni couleur en dur', () => {
    const source = sourceScss();
    const interdits: [string, RegExp][] = [
      ['.mat-', /\.mat-/],
      ['.mdc-', /\.mdc-/],
      ['.cdk-', /\.cdk-/],
      ['::ng-deep', /::ng-deep/],
      ['[class*', /\[class\*/],
      ['!important', /!important/],
      ['couleur hexadécimale', /#[0-9a-fA-F]{3,8}\b/],
      ['rgb(', /\brgb\(/],
      ['rgba(', /\brgba\(/],
      ['hsl(', /\bhsl\(/],
      ['oklch(', /\boklch\(/],
    ];
    expect(interdits.filter(([, re]) => re.test(source)).map(([nom]) => nom)).toEqual([]);
  });

  it('AC14 — progress-bar.scss réutilise roles.progress-bar() de _roles.scss (@use ../roles, au moins un appel, aucun @mixin progress-bar)', () => {
    const source = sourceScss();
    expect(source).toMatch(/@use\s+['"]\.\.\/roles['"]/);
    expect(source).toMatch(/\broles\.progress-bar\(/);
    expect(source).not.toMatch(/@mixin\s+progress-bar\b/);
  });
});

describe('Spec #46 — AC14 : feuille de styles, CSS compilé de src/styles.scss', () => {
  let regles: RegleCss[] = [];
  let prefixe = '';

  beforeAll(async () => {
    regles = analyserCss(await compilerStyles());
    const bouton = regles.find((r) => /^(.*) \[matButton\]\.secondary$/.test(r.selecteur));
    prefixe = /^(.*) \[matButton\]\.secondary$/.exec(bouton?.selecteur ?? '')?.[1] ?? '';
  }, 120_000);

  const concernees = () => regles.filter((r) => r.selecteur.includes('mat-progress-bar'));
  const echapper = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const classeDe = (sel: string): string | undefined => new RegExp(`^${echapper(prefixe)} mat-progress-bar\\.([\\w-]+)$`).exec(sel)?.[1];
  const sansEspaces = (t: string): string => t.replace(/\s+/g, '');

  it('AC14 — garde-fou : la règle [matButton].secondary existe, sous un préfixe :is(html.theme-importe, …) (sert de référence)', () => {
    expect(prefixe).toMatch(/^:is\(html\.theme-importe, html\.theme-app/);
  });

  it('AC14 — le CSS compilé contient des règles dont le sélecteur contient mat-progress-bar', () => {
    expect(concernees().length, 'aucune règle de sélecteur mat-progress-bar dans le CSS compilé de src/styles.scss').toBeGreaterThan(0);
  });

  it('AC14 — toutes ces règles sont dans @layer material-angular, sans autre bloc @', () => {
    expect(concernees().length, 'aucune règle mat-progress-bar à contrôler').toBeGreaterThan(0);
    const horsCouche = concernees().filter((r) => r.contexte.join(' > ') !== '@layer material-angular');
    expect(horsCouche.map((r) => `${r.contexte.join(' > ') || '(hors couche)'} : ${r.selecteur}`)).toEqual([]);
  });

  it('AC14 — chaque sélecteur est « <préfixe> mat-progress-bar.<classe> », une des 6 classes, jamais une classe nue, .primary ni un autre élément', () => {
    expect(concernees().length, 'aucune règle mat-progress-bar à contrôler').toBeGreaterThan(0);
    const invalides = concernees().flatMap((r) => selecteurs(r).filter((s) => !(CLASSES as readonly string[]).includes(classeDe(s) ?? '')));
    expect(invalides).toEqual([]);
  });

  it('AC14 — les 6 classes ont au moins une règle', () => {
    const presentes = new Set(concernees().flatMap((r) => selecteurs(r).map((s) => classeDe(s))));
    expect(CLASSES.filter((cl) => !presentes.has(cl))).toEqual([]);
  });

  /** Déclarations fusionnées d'une classe : propriété → valeurs distinctes. */
  function fusionnees(classe: Classe): Record<string, string[]> {
    const fusion: Record<string, string[]> = {};
    for (const r of concernees()) {
      if (!selecteurs(r).some((s) => classeDe(s) === classe)) continue;
      for (const [p, v] of r.declarations) (fusion[p] ??= []).includes(v) || fusion[p].push(v);
    }
    return fusion;
  }

  it.each(CLASSES)('AC14 — %s : exactement les 2 jetons de couleur, var(fg) et var(container), aucun autre jeton (ni hauteur, ni forme)', (classe) => {
    const v = variables(classe);
    const attendu: Record<string, string> = {
      '--mat-progress-bar-active-indicator-color': `var(${v.fg})`,
      '--mat-progress-bar-track-color': `var(${v.container})`,
    };
    const fusion = fusionnees(classe);
    expect(Object.keys(fusion).sort(), `propriétés de mat-progress-bar.${classe}`).toEqual(Object.keys(attendu).sort());
    const differents = Object.entries(attendu).filter(([p, valeur]) => fusion[p]?.length !== 1 || sansEspaces(fusion[p][0]) !== sansEspaces(valeur));
    expect(differents.map(([p, valeur]) => `${p} : attendu ${valeur}, lu ${JSON.stringify(fusion[p])}`)).toEqual([]);
  });

  it('AC14 — secondary, tertiary, error lisent --mat-sys-* ; success, info, warning lisent --app-color-*', () => {
    expect(CLASSES.map((c) => [c, variables(c).fg, variables(c).container])).toEqual([
      ['secondary', '--mat-sys-secondary', '--mat-sys-secondary-container'],
      ['tertiary', '--mat-sys-tertiary', '--mat-sys-tertiary-container'],
      ['error', '--mat-sys-error', '--mat-sys-error-container'],
      ['success', '--app-color-success', '--app-color-success-container'],
      ['info', '--app-color-info', '--app-color-info-container'],
      ['warning', '--app-color-warning', '--app-color-warning-container'],
    ]);
    expect(concernees().length, 'aucune règle mat-progress-bar à contrôler').toBeGreaterThan(0);
    const faux: string[] = [];
    for (const r of concernees()) {
      for (const s of selecteurs(r)) {
        const cl = classeDe(s) as Classe | undefined;
        if (!cl) continue;
        const base = ['secondary', 'tertiary', 'error'].includes(cl) ? '--mat-sys-' : '--app-color-';
        for (const [p, v] of r.declarations) if (!v.includes(`var(${base}`)) faux.push(`${cl} ${p}: ${v}`);
      }
    }
    expect(faux).toEqual([]);
  });

  it('AC14 — le CSS compilé ne contient aucune autre propriété --mat-progress-bar- que ces 12 déclarations (6 classes × 2 jetons)', () => {
    const toutes = regles.flatMap((r) => r.declarations.filter(([p]) => p.startsWith('--mat-progress-bar-')).map(([p]) => `${r.selecteur} { ${p} }`));
    expect(toutes).toHaveLength(12);
    const horsBarre = regles.filter((r) => !r.selecteur.includes('mat-progress-bar') && r.declarations.some(([p]) => p.startsWith('--mat-progress-bar-')));
    expect(horsBarre.map((r) => r.selecteur)).toEqual([]);
  });
});

// ============================================================================================
// Critère 15 : périmètre des fichiers
// ============================================================================================
describe('Spec #46 — AC15 : périmètre des fichiers', () => {
  const horsSpecsEtTests = (f: string) => !f.startsWith('specs/') && !f.startsWith('src/tests/');

  it('AC15 — git diff --name-status origin/main...HEAD (hors specs/ et src/tests/) : A progress-bar.scss, M styles.scss, A barre-progression.stories.ts, M inventaire.ts, rien d’autre (hors docs/ et CLAUDE.md)', () => {
    const r = git(['diff', '--name-status', plageMain()]);
    expect(r.code, r.sortie).toBe(0);
    const lignes = r.sortie
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => l.split('\t'))
      .filter(([, ...f]) => f.some(horsSpecsEtTests))
      .filter(([, f]) => !f.startsWith('docs/') && f !== 'CLAUDE.md')
      .map((l) => l.join(' '))
      .sort();
    expect(lignes).toEqual(
      ['A src/styles/material-angular/progress-bar.scss', 'M src/styles.scss', 'A .storybook/stories/barre-progression.stories.ts', 'M .storybook/inventaire.ts'].sort(),
    );
  });

  it('AC15 — git diff origin/main...HEAD -- src/styles.scss : 2 lignes ajoutées (1 @use, 1 @include), aucune retirée', () => {
    const num = git(['diff', '--numstat', plageMain(), '--', STYLES_SCSS]);
    expect(num.code, num.sortie).toBe(0);
    expect(num.sortie.trim()).toBe(`2\t0\t${STYLES_SCSS}`);
    const diff = git(['diff', '--unified=0', plageMain(), '--', STYLES_SCSS]);
    const ajoutees = diff.sortie.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1).trim());
    expect(ajoutees.filter((l) => l.startsWith('@use'))).toHaveLength(1);
    expect(ajoutees.filter((l) => l.startsWith('@include'))).toHaveLength(1);
  });

  // Garde-fou : vert avant l'implémentation, il doit le rester.
  it('AC15 — garde-fou : les six autres feuilles, _roles.scss, themes-app/, tokens/, TOKENS-*.md, preview, main.ts, les autres stories, src/app/, projects/, package*.json et angular.json inchangés', () => {
    const r = git([
      'diff',
      '--quiet',
      plageMain(),
      '--',
      'src/styles/material-angular/button.scss',
      'src/styles/material-angular/fab.scss',
      'src/styles/material-angular/icon-button.scss',
      'src/styles/material-angular/checkbox.scss',
      'src/styles/material-angular/slide-toggle.scss',
      'src/styles/material-angular/badge.scss',
      'src/styles/_roles.scss',
      'src/styles/themes-app/',
      'tokens/',
      ':(glob)TOKENS-*.md',
      '.storybook/preview.ts',
      '.storybook/preview-head.html',
      '.storybook/main.ts',
      '.storybook/stories/',
      ':(exclude).storybook/stories/barre-progression.stories.ts',
      'src/app/',
      'projects/',
      'package.json',
      'package-lock.json',
      'angular.json',
    ]);
    expect(r.code, r.sortie).toBe(0);
  });
});

// ============================================================================================
// Critère 16 : aucune barre existante ne reçoit une classe de couleur anglaise (regex sur les fichiers versionnés)
// ============================================================================================
describe('Spec #46 — AC16 : barres du code existant', () => {
  const REGEX = /<mat-progress-bar\b[^>]*\bclass="[^"]*\b(?:primary|secondary|tertiary|error|success|info|warning)\b/;

  it('AC16 — aucun fichier versionné de src/app et de projects n’a un mat-progress-bar avec une classe de couleur anglaise', () => {
    const r = git(['ls-files', 'src/app', 'projects']);
    expect(r.code, r.sortie).toBe(0);
    const fichiers = r.sortie.split('\n').filter((f) => /\.(ts|html)$/.test(f));
    expect(fichiers.length, 'aucun fichier listé').toBeGreaterThan(10);
    expect(fichiers.filter((f) => REGEX.test(lire(f)))).toEqual([]);
  });
});
