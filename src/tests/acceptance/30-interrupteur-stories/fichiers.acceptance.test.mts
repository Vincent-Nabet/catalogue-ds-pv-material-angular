// Spec #30 : stories de l'interrupteur (Formulaires/Interrupteur), mises à jour par la spec #38 (contrôle `color`,
// story `Colors`, feuille `slide-toggle.scss`). Critères lus dans les fichiers,
// l'index de Storybook et git (sans navigateur) : 1, 2, 3, 4 (texte), 5 (même fonction), 12 (texte),
// 13 (sélecteurs), 14, 16 (données), 17. Le critère 19 est manuel.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/30-interrupteur-stories
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { ecartMainTsHorsStories } from '../helpers.mts';
import {
  FICHIER_STORIES,
  INVENTAIRE_TS,
  PREFIXE,
  RACINE,
  STORIES,
  TITRE,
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

// Spec #38, critère 8 : `color` en 2ᵉ position (8 contrôles).
const CONTROLES = ['checked', 'color', 'state', 'hideIcon', 'labelPosition', 'fullWidth', 'label', 'ariaLabel'];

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

beforeAll(() => {
  assurerStorybookConstruit();
}, 1_200_000);

describe('Spec #30 — AC1 : fichier, titre et méta', () => {
  it('AC1 — le fichier .storybook/stories/interrupteur.stories.ts existe', () => {
    expect(existe(FICHIER_STORIES), `${FICHIER_STORIES} absent`).toBe(true);
  });

  it('AC1 — import preview from \'../preview\' et MatSlideToggle importé de @angular/material/slide-toggle', () => {
    const source = sourceStories();
    expect(source).toMatch(/^import preview from '\.\.\/preview';?$/m);
    expect(source).toMatch(/^import \{[^}]*\bMatSlideToggle\b[^}]*\} from '@angular\/material\/slide-toggle';?$/m);
  });

  it('AC1 — la méta a title exactement « Formulaires/Interrupteur », component MatSlideToggle et tags avec autodocs', () => {
    const meta = texteMeta(sourceStories());
    expect(/\btitle:\s*'([^']*)'/.exec(meta)?.[1]).toBe(TITRE);
    expect(meta).toMatch(/\bcomponent:\s*MatSlideToggle\b\s*,?/);
    const tags = /\btags:\s*\[([^\]]*)\]/.exec(meta);
    expect(tags, 'tags absent de la méta').not.toBeNull();
    expect(chainesDuTableau(tags?.[1] ?? '')).toContain('autodocs');
    // Vérification croisée dans l'index construit.
    const docs = indexStatique().find((e) => e.id === 'formulaires-interrupteur--docs');
    expect(docs?.tags ?? [], 'tags de formulaires-interrupteur--docs dans index.json').toContain('autodocs');
  });

  it('AC1 — decorators de la méta : moduleMetadata({ imports: [...] }) contenant MatSlideToggle', () => {
    const meta = texteMeta(sourceStories());
    const i = meta.search(/\bdecorators:\s*\[/);
    expect(i, 'decorators absent de la méta').toBeGreaterThanOrEqual(0);
    const decorators = entreDelimiteurs(meta, i, '[');
    expect(decorators).toMatch(/moduleMetadata\(\s*\{\s*imports:\s*\[[^\]]*\bMatSlideToggle\b[^\]]*\]/);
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
    const imports = sourceStories()
      .split('\n')
      .filter((l) => /\bimport\b|\brequire\s*\(/.test(l))
      .filter((l) => /src\/app\//.test(l));
    expect(imports).toEqual([]);
  });
});

describe('Spec #30 — AC2 : stories, dans cet ordre (sept depuis la spec #38)', () => {
  it('AC2 — index.json : stories de « Formulaires/Interrupteur » = Playground, Colors, States, Variants, Disabled, Options, Square Shape (ids attendus)', () => {
    const stories = indexStatique().filter((e) => e.type === 'story' && e.title === TITRE);
    expect(stories.map((e) => e.name)).toEqual(['Playground', 'Colors', 'States', 'Variants', 'Disabled', 'Options', 'Square Shape']);
    expect(stories.map((e) => e.id)).toEqual(IDS);
  });

  it('AC2 — index.json : l’entrée docs formulaires-interrupteur--docs existe', () => {
    const docs = indexStatique().find((e) => e.id === 'formulaires-interrupteur--docs');
    expect(docs, 'entrée formulaires-interrupteur--docs absente de index.json').toBeDefined();
    expect(docs?.type).toBe('docs');
  });
});

describe('Spec #30 — AC3 : rang dans le menu', () => {
  it('AC3 — buildIndex : titres distincts = Introduction, 3 Fondations, 3 Boutons, Boutons et indicateurs/Badge (spec #40), Boutons et indicateurs/Barre de progression (spec #46), Formulaires/Case à cocher (spec #34), Formulaires/Interrupteur', async () => {
    const { buildIndex } = await import('storybook/internal/core-server');
    const index = await buildIndex({ configDir: resolve(RACINE, '.storybook'), packageJson: {} } as Parameters<typeof buildIndex>[0]);
    const titres: string[] = [];
    for (const entree of Object.values(index.entries)) {
      if (!titres.includes(entree.title)) titres.push(entree.title);
    }
    expect(titres).toEqual([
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

describe('Spec #30 — AC4 : contrôles du Playground (texte source)', () => {
  it('AC4 — les argTypes déclarés du Playground ont exactement les 8 clés de controls.include (spec #38)', () => {
    const bloc = blocExport(sourceStories(), 'Playground');
    expect(bloc, 'export Playground absent').not.toBe('');
    const i = bloc.search(/\bargTypes:\s*\{/);
    expect(i, 'argTypes absent du Playground').toBeGreaterThanOrEqual(0);
    expect([...clesDePremierNiveau(entreDelimiteurs(bloc, i, '{'))].sort()).toEqual([...CONTROLES].sort());
  });
});

describe('Spec #30 — AC5 : render et transform construits par la même fonction', () => {
  it('AC5 — une fonction du fichier est appelée à la fois dans le render et dans le transform du Playground', () => {
    const source = sourceStories();
    const bloc = blocExport(source, 'Playground');
    expect(bloc, 'export Playground absent').not.toBe('');
    const iTransform = bloc.search(/\btransform\s*[:(]/);
    const iRender = bloc.search(/\brender\s*[:(]/);
    expect(iTransform, 'transform absent du Playground').toBeGreaterThanOrEqual(0);
    expect(iRender, 'render absent du Playground').toBeGreaterThanOrEqual(0);
    const fin = (debut: number, autre: number) => (autre > debut ? autre : bloc.length);
    const transform = bloc.slice(iTransform, fin(iTransform, iRender));
    const render = bloc.slice(iRender, fin(iRender, iTransform));
    const fonctions = [
      ...source.matchAll(/^(?:export\s+)?function\s+(\w+)/gm),
      ...source.matchAll(/^(?:export\s+)?const\s+(\w+)\s*=\s*(?:\([^)]*\)|\w+)\s*(?::[^=]+)?=>/gm),
    ].map((m) => m[1]);
    const communes = fonctions.filter((f) => new RegExp(`\\b${f}\\(`).test(transform) && new RegExp(`\\b${f}\\(`).test(render));
    expect(communes, `fonctions du fichier : ${fonctions.join(', ')}`).not.toEqual([]);
  });
});

describe('Spec #30 — AC12 : seules States, Disabled et Options ont un play (texte source)', () => {
  it('AC12 — States, Disabled et Options déclarent play ; Playground, Variants et SquareShape n’en ont pas', () => {
    const source = sourceStories();
    const avecPlay = Object.keys(STORIES).filter((nom) => {
      const bloc = blocExport(source, nom);
      expect(bloc, `export ${nom} absent`).not.toBe('');
      return /\bplay\s*[:(]/.test(bloc);
    });
    expect(avecPlay).toEqual(['States', 'Disabled', 'Options']);
  });

  it('AC12 — les play utilisent expect de storybook/test', () => {
    expect(sourceStories()).toMatch(/^import \{[^}]*\bexpect\b[^}]*\} from 'storybook\/test';?$/m);
  });
});

describe('Spec #30 — AC13 : forme carrée par mat.slide-toggle-overrides, sans sélecteur interne', () => {
  it('AC13 — la surcharge passe par mat.slide-toggle-overrides (ou, en repli, par les deux propriétés --mat-slide-toggle-*-shape)', () => {
    const source = sourceStories();
    const mixin = /mat\.slide-toggle-overrides\(/.test(source) && /track-shape:\s*var\(--mat-sys-corner-small\)/.test(source);
    const repli =
      /--mat-slide-toggle-track-shape:\s*var\(--mat-sys-corner-small\)/.test(source) &&
      /--mat-slide-toggle-handle-shape:\s*var\(--mat-sys-corner-extra-small\)/.test(source);
    expect(mixin || repli).toBe(true);
  });

  it('AC13 — aucun sélecteur .mat-mdc-*, .mdc-*, ::ng-deep, :root, html ni body dans le fichier de stories', () => {
    const source = sourceStories();
    const interdits = [/\.mat-mdc-/, /\.mdc-/, /::ng-deep/, /:root\b/, /(^|[\s,}])(html|body)\s*[{,]/m].filter((re) => re.test(source));
    expect(interdits.map(String)).toEqual([]);
  });
});

// Remplace les trois tests de la spec #30 qui interdisaient toute surcharge globale : la spec #38 livre
// `slide-toggle.scss` (critère 2). Restent interdits : les sélecteurs internes de Material, `::ng-deep` et les
// jetons de forme (critère 7 de la spec #38) ; les fichiers existants du design system restent inchangés.
describe('Spec #30 — AC14 (mis à jour par la spec #38) : feuille de l’interrupteur, sans fuite de forme ni de sélecteur interne', () => {
  it('AC14 — lignes ajoutées du diff (hors specs, src/tests, docs/, CLAUDE.md) sans track-shape, handle-shape, .mat-mdc-, .mdc- ni ::ng-deep', () => {
    const r = git(['diff', plageMain(), '--', '.', ':(exclude)specs', ':(exclude)src/tests', ':(exclude)docs', ':(exclude)CLAUDE.md']);
    expect(r.code, r.sortie).toBe(0);
    const ajoutees = r.sortie
      .split('\n')
      .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
      .filter((l) => /track-shape|handle-shape|\.mat-mdc-|\.mdc-|::ng-deep/.test(l));
    expect(ajoutees).toEqual([]);
  });

  it('AC14 — _roles.scss, button.scss, fab.scss, icon-button.scss, preview.ts et preview-head.html inchangés (git diff --quiet)', () => {
    const r = git([
      'diff',
      '--quiet',
      plageMain(),
      '--',
      'src/styles/_roles.scss',
      'src/styles/material-angular/button.scss',
      'src/styles/material-angular/fab.scss',
      'src/styles/material-angular/icon-button.scss',
      '.storybook/preview.ts',
      '.storybook/preview-head.html',
    ]);
    expect(r.code, r.sortie).toBe(0);
  });

  it('AC14 — src/styles/material-angular/slide-toggle.scss existe (spec #38, critère 2)', () => {
    expect(existe('src/styles/material-angular/slide-toggle.scss')).toBe(true);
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
  familles: readonly { label: string; composants: readonly Carte[] }[];
}

describe('Spec #30 — AC16 : inventaire, carte « Interrupteur » passée en « Stories » (données)', () => {
  const inventaire = async () =>
    ((await import(pathToFileURL(resolve(RACINE, INVENTAIRE_TS)).href)) as { INVENTAIRE: readonly Categorie[] }).INVENTAIRE;

  it('AC16 — l’entrée « Interrupteur » de « Formulaires » vaut exactement { label, icon, api, story: formulaires-interrupteur--playground }', async () => {
    const formulaires = (await inventaire()).find((c) => c.label === 'Formulaires');
    const carte = formulaires?.familles.flatMap((f) => f.composants).find((c) => c.label === 'Interrupteur');
    expect(carte).toEqual({ label: 'Interrupteur', icon: 'toggle_off', api: 'mat-slide-toggle', story: 'formulaires-interrupteur--playground' });
  });

  it('AC16 — l’id formulaires-interrupteur--playground existe dans storybook-static/index.json', () => {
    expect(indexStatique().some((e) => e.id === 'formulaires-interrupteur--playground')).toBe(true);
  });

  it('AC16 — 37 cartes, dont 7 avec story (30 « À venir »), depuis la spec #46', async () => {
    const cartes = (await inventaire()).flatMap((c) => c.familles.flatMap((f) => f.composants));
    expect(cartes).toHaveLength(37);
    expect(cartes.filter((c) => c.story).length).toBe(7);
    expect(cartes.filter((c) => !c.story).length).toBe(30);
  });

  it('AC16 — git diff origin/main...HEAD -- .storybook/inventaire.ts : une ligne retirée, une ligne ajoutée', () => {
    const r = git(['diff', '--numstat', plageMain(), '--', INVENTAIRE_TS]);
    expect(r.code, r.sortie).toBe(0);
    expect(r.sortie.trim()).toBe(`1\t1\t${INVENTAIRE_TS}`);
  });
});

describe('Spec #30 — AC17 : périmètre des fichiers', () => {
  it('AC17 — hors specs/ et src/tests/, seuls interrupteur.stories.ts (créé) et inventaire.ts sont modifiés', () => {
    const r = git(['diff', '--name-status', plageMain()]);
    expect(r.code, r.sortie).toBe(0);
    const modifies = r.sortie
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => l.split('\t'))
      .filter(([, f]) => !f.startsWith('specs/') && !f.startsWith('src/tests/'))
      .map(([statut, f]) => `${statut[0]} ${f}`)
      .sort();
    expect(modifies).toEqual([`A ${FICHIER_STORIES}`, `M ${INVENTAIRE_TS}`]);
  });
});

describe('Spec #30 — AC19 : vérifications manuelles', () => {
  it.todo('AC19 — manuel (npm run storybook) : Show code, tableau de contrôles, panneaux Interactions et Accessibility, Manifest Debugger, carte de l’Introduction, aspect comparé au catalogue');
});
