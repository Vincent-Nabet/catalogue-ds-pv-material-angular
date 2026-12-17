// Spec #38 : couleurs des stories de l'interrupteur et de la case à cocher. Critères lus dans les
// fichiers, le CSS compilé, l'index de Storybook et git (sans navigateur) : 1, 2, 8 (déclarations,
// même fonction), 10 et 11 (littéral, commentaire, pas de play), 12 (index.json).
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/38-stories-couleur-interrupteur-case
import { beforeAll, describe, expect, it } from 'vitest';
import { ecartMainTsHorsStories } from '../helpers.mts';
import {
  CASE,
  CLASSES,
  COMPOSANTS,
  COULEURS,
  INTERRUPTEUR,
  JETONS_CASE_ERREUR,
  JETONS_CASE_SELECTIONNE,
  JETONS_INTERRUPTEUR,
  type Classe,
  type Composant,
  type RegleCss,
  type Role,
  analyserCss,
  assurerStorybookConstruit,
  blocExport,
  clesDePremierNiveau,
  compilerStyles,
  entreDelimiteurs,
  existe,
  git,
  idsStories,
  indexStatique,
  lire,
  plageMain,
  selecteurs,
  sourceStories,
  variables,
} from './outils.mts';

const STYLES_SCSS = 'src/styles.scss';
const CHEMIN_SCSS = { case: 'src/styles/material-angular/checkbox.scss', interrupteur: 'src/styles/material-angular/slide-toggle.scss' } as const;

/** Source d'un des deux fichiers SCSS ; échec explicite s'il manque. */
function sourceScss(c: Composant): string {
  if (!existe(CHEMIN_SCSS[c.nom])) throw new Error(`${CHEMIN_SCSS[c.nom]} absent`);
  return lire(CHEMIN_SCSS[c.nom]);
}

// ============================================================================================
// Critère 1 : feuilles de styles
// ============================================================================================
describe('Spec #38 — AC1 : feuilles de styles, source', () => {
  it.each(COMPOSANTS)('AC1 — $nom : le fichier SCSS existe et expose un @mixin theme()', (c) => {
    expect(existe(CHEMIN_SCSS[c.nom]), `${CHEMIN_SCSS[c.nom]} absent`).toBe(true);
    expect(sourceScss(c)).toMatch(/@mixin\s+theme\s*\(\s*\)/);
  });

  it('AC1 — styles.scss fait @use des deux feuilles (alias material-checkbox, material-slide-toggle) après material-icon-button', () => {
    const source = lire(STYLES_SCSS);
    const utilise = [...source.matchAll(/^@use\s+['"]([^'"]+)['"](?:\s+as\s+([\w-]+))?\s*;/gm)].map((m) => [m[1].replace(/^\.\//, ''), m[2]] as const);
    const rang = (alias: string) => utilise.findIndex(([, a]) => a === alias);
    expect(utilise).toContainEqual(['styles/material-angular/checkbox', 'material-checkbox']);
    expect(utilise).toContainEqual(['styles/material-angular/slide-toggle', 'material-slide-toggle']);
    expect(rang('material-checkbox')).toBeGreaterThan(rang('material-icon-button'));
    expect(rang('material-slide-toggle')).toBeGreaterThan(rang('material-icon-button'));
  });

  it('AC1 — styles.scss inclut material-checkbox.theme() puis material-slide-toggle.theme() dans le bloc :is(#{$selecteurs-themes-app}) des trois autres, puis material-badge.theme() (spec #40) et material-progress-bar.theme() en dernier (spec #46)', () => {
    const source = lire(STYLES_SCSS);
    const ouverture = ':is(#{$selecteurs-themes-app})';
    const debut = source.indexOf(ouverture);
    expect(debut, 'bloc :is(#{$selecteurs-themes-app}) absent').toBeGreaterThanOrEqual(0);
    // Le bloc commence à l'accolade qui suit la parenthèse fermante (et non à l'interpolation `#{`).
    const bloc = entreDelimiteurs(source, debut + ouverture.length, '{');
    const inclusions = [...bloc.matchAll(/@include\s+([\w-]+)\.theme\(\s*\)/g)].map((m) => m[1]);
    expect(inclusions).toEqual(['material-button', 'material-fab', 'material-icon-button', 'material-checkbox', 'material-slide-toggle', 'material-badge', 'material-progress-bar']);
    // Et nulle part ailleurs dans le fichier.
    expect(source.match(/material-checkbox\.theme\(/g) ?? []).toHaveLength(1);
    expect(source.match(/material-slide-toggle\.theme\(/g) ?? []).toHaveLength(1);
  });

  it.each(COMPOSANTS)('AC1 — $nom : le source n’a ni .mat-mdc-, .mdc-, ::ng-deep, [class*, !important, ni couleur en dur', (c) => {
    const source = sourceScss(c);
    const interdits: [string, RegExp][] = [
      ['.mat-mdc-', /\.mat-mdc-/],
      ['.mdc-', /\.mdc-/],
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

  for (const [c, mots] of [
    [INTERRUPTEUR, ['shape', 'size', 'width', 'height', 'opacity']],
    [CASE, ['shape', 'size', 'opacity']],
  ] as const) {
    it(`AC1 — ${c.nom} : le source ne contient aucun jeton de forme, de taille ou d’opacité (${mots.join(', ')})`, () => {
      const source = sourceScss(c);
      expect(mots.filter((m) => source.includes(m))).toEqual([]);
    });
  }
});

// ---------------------------------------------------------------------------------------------
describe('Spec #38 — AC1 : feuilles de styles, CSS compilé de src/styles.scss', () => {
  let regles: RegleCss[] = [];
  let prefixe = '';

  beforeAll(async () => {
    regles = analyserCss(await compilerStyles());
    // `<préfixe>` = celui de la règle `[matButton].secondary` du même CSS compilé.
    const bouton = regles.find((r) => /^(.*) \[matButton\]\.secondary$/.test(r.selecteur));
    prefixe = /^(.*) \[matButton\]\.secondary$/.exec(bouton?.selecteur ?? '')?.[1] ?? '';
  }, 120_000);

  const concernees = (c: Composant) => regles.filter((r) => r.selecteur.includes(c.hote));

  /** Classe(s) visée(s) par un sélecteur `<préfixe> <hôte>.<classe>`, sinon undefined. */
  const classeDe = (c: Composant, sel: string): string | undefined => new RegExp(`^${escapeRe(prefixe)} ${c.hote}\\.([\\w-]+)$`).exec(sel)?.[1];

  it('AC1 — garde-fou : la règle [matButton].secondary existe, sous un préfixe :is(html.theme-importe, …) (sert de référence)', () => {
    expect(prefixe).toMatch(/^:is\(html\.theme-importe, html\.theme-app/);
  });

  it.each(COMPOSANTS)('AC1 — $nom : le CSS compilé contient des règles dont le sélecteur est <hôte>.<classe>', (c) => {
    expect(concernees(c).length, `aucune règle de sélecteur ${c.hote} dans le CSS compilé de src/styles.scss`).toBeGreaterThan(0);
  });

  it.each(COMPOSANTS)('AC1 — $nom : toutes les règles sont dans @layer material-angular, sans autre bloc @', (c) => {
    const horsCouche = concernees(c).filter((r) => r.contexte.join(' > ') !== '@layer material-angular');
    expect(horsCouche.map((r) => `${r.contexte.join(' > ') || '(hors couche)'} : ${r.selecteur}`)).toEqual([]);
  });

  it.each(COMPOSANTS)('AC1 — $nom : chaque sélecteur est « <préfixe> <hôte>.<classe> », une des 6 classes, jamais une classe nue ni un autre élément', (c) => {
    const invalides = concernees(c).flatMap((r) =>
      selecteurs(r).filter((s) => !(CLASSES as readonly string[]).includes(classeDe(c, s) ?? '')).map((s) => s),
    );
    expect(invalides).toEqual([]);
  });

  it.each(COMPOSANTS)('AC1 — $nom : les 6 classes ont au moins une règle', (c) => {
    const presentes = new Set(concernees(c).flatMap((r) => selecteurs(r).map((s) => classeDe(c, s))));
    expect(CLASSES.filter((cl) => !presentes.has(cl))).toEqual([]);
  });

  it.each(COMPOSANTS)('AC1 — $nom : seules des propriétés à jeton du composant, valeur exactement var(--mat-sys-…) ou var(--app-color-…)', (c) => {
    const fautives = concernees(c).flatMap((r) =>
      r.declarations
        .filter(([p, v]) => !p.startsWith(c.jeton) || !/^var\(--(?:mat-sys|app-color)-[\w-]+\)$/.test(v))
        .map(([p, v]) => `${r.selecteur} { ${p}: ${v} }`),
    );
    expect(fautives).toEqual([]);
  });

  it.each(COMPOSANTS)('AC1 — $nom : sys pour secondary, tertiary, error ; app-color pour success, info, warning (même répartition que button.scss)', (c) => {
    const faux: string[] = [];
    for (const r of concernees(c)) {
      for (const s of selecteurs(r)) {
        const cl = classeDe(c, s) as Classe | undefined;
        if (!cl) continue;
        const attendu = ['secondary', 'tertiary', 'error'].includes(cl) ? '--mat-sys-' : '--app-color-';
        for (const [p, v] of r.declarations) if (!v.startsWith(`var(${attendu}`)) faux.push(`${cl} ${p}: ${v}`);
      }
    }
    expect(faux).toEqual([]);
  });

  /** Déclarations fusionnées d'une classe (propriété sans préfixe → valeurs, dédoublonnées). */
  function fusionnees(c: Composant, classe: Classe): Record<string, string[]> {
    const fusion: Record<string, string[]> = {};
    for (const r of concernees(c)) {
      if (!selecteurs(r).some((s) => classeDe(c, s) === classe)) continue;
      for (const [p, v] of r.declarations) {
        const nom = p.startsWith(c.jeton) ? p.slice(c.jeton.length) : p;
        (fusion[nom] ??= []).includes(v) || fusion[nom].push(v);
      }
    }
    return fusion;
  }

  /** Jetons attendus d'une classe, valeur = `var(<variable>)`. */
  function attendus(c: Composant, classe: Classe): Record<string, string> {
    const v = variables(classe);
    const var_ = (role: Role) => `var(${v[role]})`;
    const table = c.nom === 'case' ? JETONS_CASE_SELECTIONNE : JETONS_INTERRUPTEUR;
    const attendu = Object.fromEntries(table.map(([nom, role]) => [nom, var_(role)]));
    if (c.nom === 'case' && classe === 'error') for (const nom of JETONS_CASE_ERREUR) attendu[nom] = `var(${variables('error').fg})`;
    return attendu;
  }

  describe.each(COMPOSANTS)('$nom : ensemble des déclarations par classe', (c) => {
    it.each(CLASSES)('AC1 — %s : exactement les jetons attendus, chacun égal à la variable de la classe', (classe) => {
      const fusion = fusionnees(c, classe);
      const attendu = attendus(c, classe);
      // Toléré : `selected-pressed-icon-color` valant `fg` (posé par roles.checkbox, non lu par Material 22.3.0).
      if (c.nom === 'case' && fusion['selected-pressed-icon-color']) {
        expect(fusion['selected-pressed-icon-color']).toEqual([`var(${variables(classe).fg})`]);
        delete fusion['selected-pressed-icon-color'];
      }
      expect(Object.keys(fusion).sort(), `jetons de ${c.hote}.${classe}`).toEqual(Object.keys(attendu).sort());
      const differents = Object.entries(attendu).filter(([nom, valeur]) => fusion[nom]?.length !== 1 || fusion[nom][0] !== valeur);
      expect(differents.map(([nom, valeur]) => `${nom} : attendu ${valeur}, lu ${JSON.stringify(fusion[nom])}`)).toEqual([]);
    });
  });
});

function escapeRe(t: string): string {
  return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================================================================
// Critère 2 : périmètre des fichiers
// ============================================================================================
describe('Spec #38 — AC2 : périmètre des fichiers', () => {
  const horsSpecsEtTests = (f: string) => !f.startsWith('specs/') && !f.startsWith('src/tests/');

  it('AC2 — git diff --name-status origin/main...HEAD (hors specs/ et src/tests/) : A checkbox.scss, A slide-toggle.scss, M styles.scss, M les deux fichiers de stories, rien d’autre (hors docs/ et CLAUDE.md)', () => {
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
      [
        'A src/styles/material-angular/checkbox.scss',
        'A src/styles/material-angular/slide-toggle.scss',
        'M src/styles.scss',
        'M .storybook/stories/case-a-cocher.stories.ts',
        'M .storybook/stories/interrupteur.stories.ts',
      ].sort(),
    );
  });

  it('AC2 — git diff origin/main...HEAD -- src/styles.scss : 4 lignes ajoutées (2 @use, 2 @include), aucune retirée', () => {
    const num = git(['diff', '--numstat', plageMain(), '--', STYLES_SCSS]);
    expect(num.code, num.sortie).toBe(0);
    expect(num.sortie.trim()).toBe(`4\t0\t${STYLES_SCSS}`);
    const diff = git(['diff', '--unified=0', plageMain(), '--', STYLES_SCSS]);
    const ajoutees = diff.sortie.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1).trim());
    expect(ajoutees.filter((l) => l.startsWith('@use'))).toHaveLength(2);
    expect(ajoutees.filter((l) => l.startsWith('@include'))).toHaveLength(2);
  });

  // Garde-fou : vert avant l'implémentation, il doit le rester.
  it('AC2 — garde-fou : button.scss, fab.scss, icon-button.scss, _roles.scss, themes-app/, tokens/, TOKENS-*.md, preview, main.ts (hors liste stories, spec #43), src/app/ (inventaire.ts retiré depuis la spec #40), projects/, package*.json et angular.json inchangés', () => {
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
// Critère 8 : contrôle `color` du Playground (texte source)
// ============================================================================================
function texteMeta(source: string): string {
  const i = source.indexOf('preview.meta(');
  expect(i, 'preview.meta( introuvable').toBeGreaterThanOrEqual(0);
  return entreDelimiteurs(source, i, '(');
}

const chaines = (texte: string): string[] => [...texte.matchAll(/'([^']*)'|"([^"]*)"/g)].map((m) => m[1] ?? m[2]);

describe.each(COMPOSANTS)('Spec #38 — AC8 : $nom, contrôle color (texte source)', (c) => {
  it('AC8 — parameters.controls.include de la méta vaut exactement les 8 contrôles, dans l’ordre, color en 2ᵉ ou 3ᵉ position', () => {
    const meta = texteMeta(sourceStories(c));
    const controls = entreDelimiteurs(meta, meta.search(/\bcontrols:\s*\{/), '{');
    const include = entreDelimiteurs(controls, controls.search(/\binclude:\s*\[/), '[');
    expect(chaines(include)).toEqual(c.controles);
  });

  it('AC8 — les argTypes déclarés du Playground ont exactement les 8 clés', () => {
    const bloc = blocExport(sourceStories(c), 'Playground');
    expect(bloc, 'export Playground absent').not.toBe('');
    const i = bloc.search(/\bargTypes:\s*\{/);
    expect(i, 'argTypes absent du Playground').toBeGreaterThanOrEqual(0);
    expect(clesDePremierNiveau(entreDelimiteurs(bloc, i, '{')).sort()).toEqual([...c.controles].sort());
  });

  it('AC8 — color : select, description non vide, défaut primary, table: { category: \'\' }, options = COLORS', () => {
    const source = sourceStories(c);
    const bloc = blocExport(source, 'Playground');
    const argTypes = entreDelimiteurs(bloc, bloc.search(/\bargTypes:\s*\{/), '{');
    const color = entreDelimiteurs(argTypes, argTypes.search(/\bcolor:\s*\{/), '{');
    expect(color).toMatch(/\bcontrol:\s*['"]select['"]/);
    expect(color).toMatch(/\bdescription:\s*['"`][^'"`]+['"`]/);
    expect(color).toMatch(/\btable:\s*\{\s*category:\s*(?:''|"")\s*\}/);
    expect(color).toMatch(/\boptions:\s*(?:COLORS|\[[^\]]+\])/);
    const args = entreDelimiteurs(bloc, bloc.search(/\bargs:\s*\{/), '{');
    expect(args).toMatch(/\bcolor:\s*['"]primary['"]/);
    // COLORS : 7 valeurs, dans l'ordre, déclarées une fois dans le fichier.
    const colors = /\bconst COLORS\s*=\s*\[([^\]]*)\]/.exec(source);
    expect(colors, 'const COLORS = [...] absent').not.toBeNull();
    expect(chaines(colors?.[1] ?? '')).toEqual([...COULEURS]);
  });

  it('AC8 — render et parameters.docs.source.transform du Playground appellent la même fonction du fichier', () => {
    const source = sourceStories(c);
    const bloc = blocExport(source, 'Playground');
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
// Critères 10 et 11 : story Colors (texte source)
// ============================================================================================
describe.each(COMPOSANTS)('Spec #38 — AC10/AC11 : $nom, story Colors (texte source)', (c) => {
  const critere = c.nom === 'case' ? 'AC10' : 'AC11';

  it(`${critere} — export Colors après Playground, sans play`, () => {
    const source = sourceStories(c);
    const bloc = blocExport(source, 'Colors');
    expect(bloc, 'export Colors absent').not.toBe('');
    expect(source.indexOf('export const Colors')).toBeGreaterThan(source.indexOf('export const Playground'));
    expect(/\bplay\s*[:(]/.test(bloc), 'Colors ne doit pas avoir de play').toBe(false);
  });

  /** Littéral `code: \`…\`` (ou chaîne simple) du bloc de la story, lu sans analyser les commentaires (apostrophes). */
  const codeLitteral = (bloc: string): { code: string | undefined; debut: number } => {
    const m = /\bcode:\s*(?:`([^`]*)`|'([^'\n]*)'|"([^"\n]*)")\s*,?\s*$/m.exec(bloc.slice(bloc.search(/\bcode:/)));
    return { code: m ? (m[1] ?? m[2] ?? m[3]) : undefined, debut: bloc.search(/\bcode:/) };
  };

  it(`${critere} — docs.source.code est un littéral (aucun \${}), précédé du commentaire « Littéral (et non construit depuis COLORS) … Garder aligné sur COLORS »`, () => {
    const bloc = blocExport(sourceStories(c), 'Colors');
    expect(bloc).toMatch(/\bsource:\s*\{/);
    const { code, debut } = codeLitteral(bloc);
    expect(code, 'docs.source.code absent ou pas écrit en littéral').toBeDefined();
    expect(code).not.toContain('${');
    expect(bloc).toMatch(/\/\/\s*Littéral \(et non construit depuis COLORS\)/);
    expect(bloc).toMatch(/Garder aligné sur COLORS/);
    expect(bloc.indexOf('Littéral (et non construit')).toBeLessThan(debut);
  });

  it(`${critere} — le code littéral compte exactement ${c.nom === 'case' ? 15 : 8} lignes et ne contient ni NgComponentOutlet, ni <div, ni style="`, () => {
    const code = codeLitteral(blocExport(sourceStories(c), 'Colors')).code ?? '';
    expect(code.split('\n')).toHaveLength(c.nom === 'case' ? 15 : 8);
    expect(code).not.toMatch(/NgComponentOutlet|<div|style="/);
  });
});

// ============================================================================================
// Critère 12 : index.json, ordre des stories, SquareShape inchangée
// ============================================================================================
describe('Spec #38 — AC12 : index.json et stories existantes', () => {
  beforeAll(() => {
    assurerStorybookConstruit();
  }, 1_200_000);

  it.each(COMPOSANTS)('AC12 — $nom : 7 stories, noms dans l’ordre, ids attendus', (c) => {
    const stories = indexStatique().filter((e) => e.type === 'story' && e.title === c.titre);
    expect(stories.map((e) => e.name)).toEqual(c.stories);
    expect(stories.map((e) => e.id)).toEqual(idsStories(c));
  });

  it.each(COMPOSANTS)('AC12 — $nom : l’entrée docs existe', (c) => {
    expect(indexStatique().find((e) => e.id === c.docs)?.type, `${c.docs} absente`).toBe('docs');
  });

  it('AC12 — les 11 titres distincts du critère 3 de la spec #46 (les 10 de la spec #40 plus « Boutons et indicateurs/Barre de progression ») sont inchangés, dans l’ordre', () => {
    expect([...new Set(indexStatique().map((e) => e.title))]).toEqual([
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
  });

  it.each(COMPOSANTS)('AC12 — $nom : seules States, Disabled et Options ont un play (texte source) ; Colors n’en a pas', (c) => {
    const source = sourceStories(c);
    const avecPlay = c.exports.filter((nom) => /\bplay\s*[:(]/.test(blocExport(source, nom)));
    expect(avecPlay).toEqual(['States', 'Disabled', 'Options']);
  });

  it('AC12 — la story SquareShape et le composant InterrupteurCarre sont identiques à ceux de origin/main', () => {
    const avant = git(['show', `${process.env['ACCEPTANCE_MAIN_REF'] ?? 'origin/main'}:${INTERRUPTEUR.fichier}`]);
    expect(avant.code, avant.sortie).toBe(0);
    const composant = (s: string) => /@Component\(\{\s*selector: 'app-interrupteur-carre'[\s\S]*?\nclass InterrupteurCarre \{\}/.exec(s)?.[0] ?? '';
    const story = (s: string) => blocExport(s, 'SquareShape');
    const maintenant = sourceStories(INTERRUPTEUR);
    expect(composant(maintenant), 'InterrupteurCarre introuvable').not.toBe('');
    expect(composant(maintenant)).toBe(composant(avant.sortie));
    expect(story(maintenant), 'SquareShape introuvable').not.toBe('');
    expect(story(maintenant)).toBe(story(avant.sortie));
  });
});
