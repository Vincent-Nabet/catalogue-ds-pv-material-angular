// Spec #40 : stories du badge (Boutons et indicateurs/Badge) et feuille `badge.scss`. Critères lus dans les
// fichiers, le CSS compilé, l'index de Storybook et git (sans navigateur) : 1, 2, 3, 4 (déclaration),
// 5 (même fonction), 8 (littéraux), 13 (texte), 15 (données), 16, 17.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/40-badge-stories
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { ecartMainTsHorsStories } from '../helpers.mts';
import {
  CLASSES,
  CONTROLES,
  CONTROLES_A_CATEGORIE_VIDE,
  COULEURS,
  FICHIER_STORIES,
  IDS,
  INVENTAIRE_TS,
  NOMS,
  POSITIONS,
  PREFIXE,
  RACINE,
  SCSS_BADGE,
  STORIES,
  STYLES_SCSS,
  TITRE,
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
describe('Spec #40 — AC1 : fichier, titre et méta', () => {
  it('AC1 — le fichier .storybook/stories/badge.stories.ts existe', () => {
    expect(existe(FICHIER_STORIES), `${FICHIER_STORIES} absent`).toBe(true);
  });

  it("AC1 — import preview from '../preview' et MatBadge importé de @angular/material/badge", () => {
    const source = sourceStories();
    expect(source).toMatch(/^import preview from '\.\.\/preview';?$/m);
    expect(source).toMatch(/^import \{[^}]*\bMatBadge\b[^}]*\} from '@angular\/material\/badge';?$/m);
  });

  it('AC1 — title exactement « Boutons et indicateurs/Badge », component MatBadge, tags avec autodocs', () => {
    const meta = texteMeta(sourceStories());
    expect(/\btitle:\s*'([^']*)'/.exec(meta)?.[1]).toBe(TITRE);
    expect(meta).toMatch(/\bcomponent:\s*MatBadge\b\s*,?/);
    const tags = /\btags:\s*\[([^\]]*)\]/.exec(meta);
    expect(tags, 'tags absent de la méta').not.toBeNull();
    expect(chaines(tags?.[1] ?? '')).toContain('autodocs');
  });

  it('AC1 — decorators : moduleMetadata({ imports: [...] }) contenant MatBadge', () => {
    const meta = texteMeta(sourceStories());
    const i = meta.search(/\bdecorators:\s*\[/);
    expect(i, 'decorators absent de la méta').toBeGreaterThanOrEqual(0);
    expect(entreDelimiteurs(meta, i, '[')).toMatch(/moduleMetadata\(\s*\{\s*imports:\s*\[[^\]]*\bMatBadge\b[^\]]*\]/);
  });

  it("AC1 — parameters.layout vaut 'centered'", () => {
    const parametres = blocDe(texteMeta(sourceStories()), 'parameters');
    expect(/\blayout:\s*['"]([^'"]*)['"]/.exec(parametres)?.[1]).toBe('centered');
  });

  it('AC1 — parameters.controls.include vaut exactement les 8 contrôles, dans l’ordre', () => {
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
// Critère 2 : six stories, dans cet ordre
// ============================================================================================
describe('Spec #40 — AC2 : six stories, dans cet ordre', () => {
  it('AC2 — index.json : stories de « Boutons et indicateurs/Badge » = Playground, Sizes, Positions, Colors, States, Content, ids attendus', () => {
    const stories = indexStatique().filter((e) => e.type === 'story' && e.title === TITRE);
    expect(stories.map((e) => e.name)).toEqual(NOMS);
    expect(stories.map((e) => e.id)).toEqual(IDS);
  });

  it('AC2 — index.json : l’entrée docs boutons-et-indicateurs-badge--docs existe', () => {
    expect(indexStatique().find((e) => e.id === `${PREFIXE}--docs`)?.type, 'entrée docs absente').toBe('docs');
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

describe('Spec #40 — AC3 : rang dans le menu', () => {
  it('AC3 — buildIndex : les 11 titres distincts, dans l’ordre (Badge entre FAB et Barre de progression, spec #46)', async () => {
    const { buildIndex } = await import('storybook/internal/core-server');
    const index = await buildIndex({ configDir: resolve(RACINE, '.storybook'), packageJson: {} } as Parameters<typeof buildIndex>[0]);
    expect([...new Set(Object.values(index.entries).map((e) => e.title))]).toEqual(TITRES_ATTENDUS);
  }, 180_000);

  it('AC3 — storybook-static/index.json : les mêmes 11 titres, dans l’ordre', () => {
    expect([...new Set(indexStatique().map((e) => e.title))]).toEqual(TITRES_ATTENDUS);
  });

  // Spec #43 : `main.ts` gagne la liste `stories` des fixtures de démonstration (derrière STORIES_DEMO=1) ;
  // le reste du fichier (storySorts, addons, framework, core) reste identique à main.
  it('AC3 — .storybook/main.ts n’est pas modifié hors de la liste stories (storySorts, addons, framework, core identiques à main ; spec #43)', () => {
    expect(ecartMainTsHorsStories()).toBe('');
  });
});

// ============================================================================================
// Critère 4 : contrôles du Playground (déclaration)
// ============================================================================================
describe('Spec #40 — AC4 : contrôles du Playground (texte source)', () => {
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

  it('AC4 — les argTypes déclarés du Playground ont exactement les 8 clés de controls.include', () => {
    expect([...clesDePremierNiveau(argTypes())].sort()).toEqual([...CONTROLES].sort());
  });

  it('AC4 — aucun contrôle hidden, disabled ni matBadgeColor', () => {
    const cles = clesDePremierNiveau(argTypes());
    expect(cles.filter((c) => ['hidden', 'disabled', 'matBadgeColor'].includes(c))).toEqual([]);
  });

  it.each([
    ['content', 'text'],
    ['description', 'text'],
    ['color', 'select'],
    ['size', 'inline-radio'],
    ['position', 'select'],
    ['overlap', 'boolean'],
    ['state', 'inline-radio'],
    ['host', 'inline-radio'],
  ])('AC4 — %s : contrôle « %s »', (cle, controle) => {
    expect(argType(cle)).toMatch(new RegExp(`\\bcontrol:\\s*['"]${controle}['"]`));
  });

  it.each(CONTROLES_A_CATEGORIE_VIDE)('AC4 — %s (nom d’une entrée de MatBadge) : table: { category: \'\' }', (cle) => {
    expect(argType(cle)).toMatch(/\btable:\s*\{\s*category:\s*(?:''|"")\s*\}/);
  });

  it('AC4 — options : COLORS (7 valeurs dans l’ordre, déclarées une fois), tailles, positions, états, hôtes', () => {
    const source = sourceStories();
    const colors = /\bconst COLORS\s*=\s*\[([^\]]*)\]/.exec(source);
    expect(colors, 'const COLORS = [...] absent').not.toBeNull();
    expect(chaines(colors?.[1] ?? '')).toEqual([...COULEURS]);
    expect(argType('color')).toMatch(/\boptions:\s*(?:COLORS|\[[^\]]+\])/);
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
    expect(options('size')).toEqual(['small', 'medium', 'large']);
    expect(options('position')).toEqual([...POSITIONS]);
    expect(options('state')).toEqual(['enabled', 'disabled', 'hidden']);
    expect(options('host')).toEqual(['icon', 'button']);
  });
});

// ============================================================================================
// Critère 5 : render et transform construits par la même fonction
// ============================================================================================
describe('Spec #40 — AC5 : render et transform du Playground appellent la même fonction', () => {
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
describe('Spec #40 — AC8 : docs.source.code littéral des 5 stories (texte source)', () => {
  const CINQ = NOMS.filter((n) => n !== 'Playground');

  it.each(CINQ)('AC8 — %s : docs.source.code est un littéral (aucun ${}), sans .map(), NgComponentOutlet, <div ni style="', (nom) => {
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

  it('AC8 — Playground : docs.source.transform présent (le code dépend des contrôles)', () => {
    expect(blocExport(sourceStories(), 'Playground')).toMatch(/\btransform\s*[:(]/);
  });
});

// ============================================================================================
// Critère 13 : play (texte source)
// ============================================================================================
describe('Spec #40 — AC13 : exactement Positions, States et Content ont un play (texte source)', () => {
  it('AC13 — Positions, States et Content déclarent play ; Playground, Sizes et Colors n’en ont pas', () => {
    const source = sourceStories();
    const avecPlay = NOMS.filter((nom) => {
      const bloc = blocExport(source, nom);
      expect(bloc, `export ${nom} absent`).not.toBe('');
      return /\bplay\s*[:(]/.test(bloc);
    });
    expect(avecPlay).toEqual(['Positions', 'States', 'Content']);
  });

  it('AC13 — les play utilisent expect de storybook/test', () => {
    expect(sourceStories()).toMatch(/^import \{[^}]*\bexpect\b[^}]*\} from 'storybook\/test';?$/m);
  });

  it('AC13 — le fichier ne contient aucune de ces chaînes : .mat-, .mdc-, mat-badge-, mat-mdc-, mdc-', () => {
    const source = sourceStories();
    expect(['.mat-', '.mdc-', 'mat-badge-', 'mat-mdc-', 'mdc-'].filter((c) => source.includes(c))).toEqual([]);
  });

  it('AC13 — play de Positions : getByRole img et button, présence et visibilité des badges, textes « 1 » et « 8 », badge lu par :scope > span[aria-hidden="true"]', () => {
    const play = blocExport(sourceStories(), 'Positions');
    expect(play).toMatch(/getByRole\(\s*'img'/);
    expect(play).toMatch(/getByRole\(\s*'button'/);
    expect(play).toContain('toBeInTheDocument()');
    expect(play).toContain('toBeVisible()');
    // Le badge est lu par `:scope > span[aria-hidden="true"]` (éventuellement dans une fonction d'aide du fichier).
    expect(sourceStories()).toMatch(/:scope\s*>\s*span\[aria-hidden="true"\]/);
    expect(play).toMatch(/['"`]1['"`]/);
    expect(play).toMatch(/['"`]8['"`]/);
  });

  it('AC13 — play de States : badge actif visible, masqué non visible (not.toBeVisible), désactivé visible', () => {
    const play = blocExport(sourceStories(), 'States');
    expect(play).toMatch(/getByRole\(\s*'img'/);
    expect(play).toContain('toBeVisible()');
    expect(play).toContain('not.toBeVisible()');
    for (const nom of ['3 messages, badge actif', '3 messages, badge masqué', '3 messages, badge désactivé']) expect(play, nom).toContain(nom);
  });

  it('AC13 — play de Content : toHaveAccessibleDescription(\'Dont 1 non lu\'), icône « Notifications » visible, toHaveTextContent(\'99+\')', () => {
    const play = blocExport(sourceStories(), 'Content');
    expect(play).toMatch(/toHaveAccessibleDescription\(\s*['"`]Dont 1 non lu['"`]\s*\)/);
    expect(play).toMatch(/toHaveTextContent\(\s*['"`]99\+['"`]\s*\)/);
    expect(play).toContain('toBeVisible()');
    expect(play).toContain('Notifications');
    expect(play).toContain('3 messages');
  });
});

// ============================================================================================
// Critère 15 : inventaire (données)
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

describe('Spec #40 — AC15 : inventaire, carte « Badge » passée en « Stories » (données)', () => {
  const inventaire = async () => ((await import(pathToFileURL(resolve(RACINE, INVENTAIRE_TS)).href)) as { INVENTAIRE: readonly Categorie[] }).INVENTAIRE;

  it('AC15 — l’entrée « Badge » de la famille sans libellé de « Boutons et indicateurs » vaut exactement { label, icon, api, story }', async () => {
    const categorie = (await inventaire()).find((c) => c.label === 'Boutons et indicateurs');
    const famille = categorie?.familles.find((f) => f.label === '');
    const carte = famille?.composants.find((c) => c.label === 'Badge');
    expect(carte).toEqual({ label: 'Badge', icon: 'notification_important', api: 'matBadge', story: STORIES.Playground });
  });

  it('AC15 — l’id boutons-et-indicateurs-badge--playground existe dans storybook-static/index.json', () => {
    expect(indexStatique().some((e) => e.id === STORIES.Playground)).toBe(true);
  });

  it('AC15 — l’inventaire compte toujours 37 cartes, dont 7 avec story (30 « À venir », depuis la spec #46)', async () => {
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

// ============================================================================================
// Critère 16 : feuille de styles, forme
// ============================================================================================
describe('Spec #40 — AC16 : feuille de styles, source', () => {
  it('AC16 — badge.scss existe et expose un @mixin theme()', () => {
    expect(existe(SCSS_BADGE), `${SCSS_BADGE} absent`).toBe(true);
    expect(sourceScss()).toMatch(/@mixin\s+theme\s*\(\s*\)/);
  });

  it('AC16 — styles.scss fait @use de ./styles/material-angular/badge as material-badge, après material-slide-toggle', () => {
    const source = lire(STYLES_SCSS);
    const utilise = [...source.matchAll(/^@use\s+['"]([^'"]+)['"](?:\s+as\s+([\w-]+))?\s*;/gm)].map((m) => [m[1].replace(/^\.\//, ''), m[2]] as const);
    expect(utilise).toContainEqual(['styles/material-angular/badge', 'material-badge']);
    const rang = (alias: string) => utilise.findIndex(([, a]) => a === alias);
    expect(rang('material-badge')).toBeGreaterThan(rang('material-slide-toggle'));
    expect(source.match(/@use\s+['"]\.\/styles\/material-angular\/badge['"]\s+as\s+material-badge\s*;/g) ?? []).toHaveLength(1);
  });

  it('AC16 — styles.scss inclut material-badge.theme() dans le bloc :is(#{$selecteurs-themes-app}), après les cinq autres feuilles (et avant material-progress-bar, spec #46)', () => {
    const source = lire(STYLES_SCSS);
    const ouverture = ':is(#{$selecteurs-themes-app})';
    const debut = source.indexOf(ouverture);
    expect(debut, 'bloc :is(#{$selecteurs-themes-app}) absent').toBeGreaterThanOrEqual(0);
    const bloc = entreDelimiteurs(source, debut + ouverture.length, '{');
    const inclusions = [...bloc.matchAll(/@include\s+([\w-]+)\.theme\(\s*\)/g)].map((m) => m[1]);
    expect(inclusions).toEqual(['material-button', 'material-fab', 'material-icon-button', 'material-checkbox', 'material-slide-toggle', 'material-badge', 'material-progress-bar']);
    expect(source.match(/material-badge\.theme\(/g) ?? []).toHaveLength(1);
  });

  it('AC16 — badge.scss n’a ni .mat-, .mdc-, .cdk-, ::ng-deep, [class*, !important, ni couleur en dur', () => {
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

  it('AC16 — badge.scss réutilise roles.badge() de _roles.scss (@use ../roles, au moins un appel, aucun @mixin badge) et pose les jetons désactivés avec mat.badge-overrides', () => {
    const source = sourceScss();
    expect(source).toMatch(/@use\s+['"]\.\.\/roles['"]/);
    expect(source).toMatch(/\broles\.badge\(/);
    expect(source).not.toMatch(/@mixin\s+badge\b/);
    expect(source).toMatch(/\bmat\.badge-overrides\(/);
  });
});

describe('Spec #40 — AC16 : feuille de styles, CSS compilé de src/styles.scss', () => {
  let regles: RegleCss[] = [];
  let prefixe = '';

  beforeAll(async () => {
    regles = analyserCss(await compilerStyles());
    const bouton = regles.find((r) => /^(.*) \[matButton\]\.secondary$/.test(r.selecteur));
    prefixe = /^(.*) \[matButton\]\.secondary$/.exec(bouton?.selecteur ?? '')?.[1] ?? '';
  }, 120_000);

  const concernees = () => regles.filter((r) => r.selecteur.includes('matBadge'));
  const echapper = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const classeDe = (sel: string): string | undefined => new RegExp(`^${echapper(prefixe)} \\[matBadge\\]\\.([\\w-]+)$`).exec(sel)?.[1];
  const sansEspaces = (t: string): string => t.replace(/\s+/g, '');

  it('AC16 — garde-fou : la règle [matButton].secondary existe, sous un préfixe :is(html.theme-importe, …) (sert de référence)', () => {
    expect(prefixe).toMatch(/^:is\(html\.theme-importe, html\.theme-app/);
  });

  it('AC16 — le CSS compilé contient des règles dont le sélecteur contient matBadge', () => {
    expect(concernees().length, 'aucune règle de sélecteur matBadge dans le CSS compilé de src/styles.scss').toBeGreaterThan(0);
  });

  it('AC16 — toutes ces règles sont dans @layer material-angular, sans autre bloc @', () => {
    const horsCouche = concernees().filter((r) => r.contexte.join(' > ') !== '@layer material-angular');
    expect(horsCouche.map((r) => `${r.contexte.join(' > ') || '(hors couche)'} : ${r.selecteur}`)).toEqual([]);
  });

  it('AC16 — chaque sélecteur est « <préfixe> [matBadge].<classe> », une des 6 classes, jamais une classe nue, .error ni un autre élément', () => {
    const invalides = concernees().flatMap((r) => selecteurs(r).filter((s) => !(CLASSES as readonly string[]).includes(classeDe(s) ?? '')));
    expect(invalides).toEqual([]);
  });

  it('AC16 — les 6 classes ont au moins une règle', () => {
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

  it.each(CLASSES)('AC16 — %s : exactement les 4 jetons de couleur, fg / on-fg, désactivé à 38 % (color-mix), aucun autre jeton', (classe) => {
    const v = variables(classe);
    const attendu: Record<string, string> = {
      '--mat-badge-background-color': `var(${v.fg})`,
      '--mat-badge-text-color': `var(${v.onFg})`,
      '--mat-badge-disabled-state-background-color': `color-mix(in srgb, var(${v.fg}) 38%, transparent)`,
      '--mat-badge-disabled-state-text-color': `var(${v.onFg})`,
    };
    const fusion = fusionnees(classe);
    expect(Object.keys(fusion).sort(), `propriétés de [matBadge].${classe}`).toEqual(Object.keys(attendu).sort());
    const differents = Object.entries(attendu).filter(([p, valeur]) => fusion[p]?.length !== 1 || sansEspaces(fusion[p][0]) !== sansEspaces(valeur));
    expect(differents.map(([p, valeur]) => `${p} : attendu ${valeur}, lu ${JSON.stringify(fusion[p])}`)).toEqual([]);
  });

  it('AC16 — primary, secondary, tertiary lisent --mat-sys-* ; success, info, warning lisent --app-color-*', () => {
    expect(CLASSES.map((c) => [c, variables(c).fg])).toEqual([
      ['primary', '--mat-sys-primary'],
      ['secondary', '--mat-sys-secondary'],
      ['tertiary', '--mat-sys-tertiary'],
      ['success', '--app-color-success'],
      ['info', '--app-color-info'],
      ['warning', '--app-color-warning'],
    ]);
    const faux: string[] = [];
    for (const r of concernees()) {
      for (const s of selecteurs(r)) {
        const cl = classeDe(s) as Classe | undefined;
        if (!cl) continue;
        const base = ['primary', 'secondary', 'tertiary'].includes(cl) ? '--mat-sys-' : '--app-color-';
        for (const [p, v] of r.declarations) if (!v.includes(`var(${base}`)) faux.push(`${cl} ${p}: ${v}`);
      }
    }
    expect(faux).toEqual([]);
  });

  it('AC16 — le CSS compilé ne contient aucune autre propriété --mat-badge- que ces 24 déclarations (6 classes × 4 jetons)', () => {
    const toutes = regles.flatMap((r) => r.declarations.filter(([p]) => p.startsWith('--mat-badge-')).map(([p]) => `${r.selecteur} { ${p} }`));
    expect(toutes).toHaveLength(24);
    const horsBadge = regles.filter((r) => !r.selecteur.includes('matBadge') && r.declarations.some(([p]) => p.startsWith('--mat-badge-')));
    expect(horsBadge.map((r) => r.selecteur)).toEqual([]);
  });
});

// ============================================================================================
// Critère 17 : périmètre des fichiers
// ============================================================================================
describe('Spec #40 — AC17 : périmètre des fichiers', () => {
  const horsSpecsEtTests = (f: string) => !f.startsWith('specs/') && !f.startsWith('src/tests/');

  it('AC17 — git diff --name-status origin/main...HEAD (hors specs/ et src/tests/) : A badge.scss, M styles.scss, A badge.stories.ts, M inventaire.ts, rien d’autre (hors docs/ et CLAUDE.md)', () => {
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
    expect(lignes).toEqual(['A src/styles/material-angular/badge.scss', 'M src/styles.scss', 'A .storybook/stories/badge.stories.ts', 'M .storybook/inventaire.ts'].sort());
  });

  it('AC17 — git diff origin/main...HEAD -- src/styles.scss : 2 lignes ajoutées (1 @use, 1 @include), aucune retirée', () => {
    const num = git(['diff', '--numstat', plageMain(), '--', STYLES_SCSS]);
    expect(num.code, num.sortie).toBe(0);
    expect(num.sortie.trim()).toBe(`2\t0\t${STYLES_SCSS}`);
    const diff = git(['diff', '--unified=0', plageMain(), '--', STYLES_SCSS]);
    const ajoutees = diff.sortie.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1).trim());
    expect(ajoutees.filter((l) => l.startsWith('@use'))).toHaveLength(1);
    expect(ajoutees.filter((l) => l.startsWith('@include'))).toHaveLength(1);
  });

  // Garde-fou : vert avant l'implémentation, il doit le rester.
  it('AC17 — garde-fou : button.scss, fab.scss, icon-button.scss, _roles.scss, themes-app/, tokens/, TOKENS-*.md, preview, main.ts (hors liste stories, spec #43), introduction.mdx, src/app/, projects/, package*.json et angular.json inchangés', () => {
    const r = git([
      'diff',
      '--quiet',
      plageMain(),
      '--',
      'src/styles/material-angular/button.scss',
      'src/styles/material-angular/fab.scss',
      'src/styles/material-angular/icon-button.scss',
      'src/styles/_roles.scss',
      'src/styles/themes-app/',
      'tokens/',
      ':(glob)TOKENS-*.md',
      '.storybook/preview.ts',
      '.storybook/preview-head.html',
      '.storybook/stories/introduction.mdx',
      'src/app/',
      'projects/',
      'package.json',
      'package-lock.json',
      'angular.json',
    ]);
    expect(r.code, r.sortie).toBe(0);
    // Spec #43 : seule la liste `stories` de main.ts peut changer (fixtures derrière STORIES_DEMO=1).
    expect(ecartMainTsHorsStories()).toBe('');
  });
});

// ============================================================================================
// Critère 18 : aucun badge existant ne reçoit une nouvelle règle (regex sur les fichiers versionnés)
// ============================================================================================
describe('Spec #40 — AC18 : hôtes de badge du code existant', () => {
  const COULEUR = '(?:primary|secondary|tertiary|success|info|warning)';
  const CLASSE_APRES = new RegExp(`<[^<>]*\\bmatBadge\\b[^<>]*\\bclass="[^"]*\\b${COULEUR}\\b`);
  const CLASSE_AVANT = new RegExp(`<[^<>]*\\bclass="[^"]*\\b${COULEUR}\\b[^"]*"[^<>]*\\bmatBadge\\b`);

  it('AC18 — aucun fichier versionné de src/app et de projects n’a un hôte matBadge avec une classe de couleur anglaise (class avant ou après matBadge)', () => {
    const r = git(['ls-files', 'src/app', 'projects']);
    expect(r.code, r.sortie).toBe(0);
    const fichiers = r.sortie.split('\n').filter((f) => /\.(ts|html)$/.test(f));
    expect(fichiers.length, 'aucun fichier listé').toBeGreaterThan(10);
    const fautifs = fichiers.filter((f) => {
      const t = lire(f);
      return CLASSE_APRES.test(t) || CLASSE_AVANT.test(t);
    });
    expect(fautifs).toEqual([]);
  });
});
