// Spec #43 : critères 1 (mécanisme : le conteneur Docs lit les tags de la meta) et 2 (couleurs :
// uniquement des jetons --mat-sys-*), lus dans le texte source de `.storybook/docs-container.ts`.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/43-banniere-non-compare-figma
import { describe, expect, it } from 'vitest';
import { CONTENEUR, TAG, chainesDe, git, plageMain, sansCommentaires, sourceConteneur } from './outils.mts';

const source = (): string => sansCommentaires(sourceConteneur());

describe('Spec #43 — AC1 : le conteneur Docs lit les tags de la meta', () => {
  it('AC1 — hors commentaires, la chaîne non-compare-figma apparaît exactement une fois (la constante du tag)', () => {
    const occurrences = source().split(TAG).length - 1;
    expect(occurrences, `${CONTENEUR} : ${occurrences} occurrence(s) de « ${TAG} » hors commentaire`).toBe(1);
  });

  it("AC1 — le source contient l'appel resolveOf('meta' et la propriété preparedMeta", () => {
    const s = source();
    expect(s).toContain("resolveOf('meta'");
    expect(s).toContain('preparedMeta');
  });

  it('AC1 — la bannière a role: \'note\' (ou role="note")', () => {
    expect(source()).toMatch(/role:\s*'note'|role="note"/);
  });

  it("AC1 — l'appel à resolveOf('meta' est dans un try/catch", () => {
    expect(source()).toMatch(/\btry\s*\{[\s\S]*?resolveOf\('meta'[\s\S]*?\}\s*catch\b/);
  });

  it('AC1 — pas de dangerouslySetInnerHTML ni de csfFile.meta (liste brute, sans les négations de tags)', () => {
    const s = source();
    expect(s).not.toContain('dangerouslySetInnerHTML');
    expect(s).not.toContain('csfFile.meta');
  });

  it('AC1 — aucun titre ni id de story en dur : ni « Boutons et indicateurs », « Formulaires », « Fondations » ni « --docs »', () => {
    const s = source();
    for (const interdit of ['Boutons et indicateurs', 'Formulaires', 'Fondations', '--docs']) {
      expect(s, `« ${interdit} » dans ${CONTENEUR}`).not.toContain(interdit);
    }
  });

  it('AC1 — aucun import depuis src/ ou projects/', () => {
    const imports = [...source().matchAll(/\bfrom\s+['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1] ?? m[2]);
    const interdits = imports.filter((i) => /(?:^|\/)(?:src|projects)\//.test(i) || /^(?:src|projects)$/.test(i));
    expect(interdits, `imports de ${CONTENEUR}`).toEqual([]);
  });

  it('AC1 — DocsContainerTheme reste exporté sous ce nom', () => {
    expect(source()).toMatch(/export\s+(?:function|const)\s+DocsContainerTheme\b/);
  });

  it('AC1 — git diff origin/main...HEAD -- .storybook/preview.ts est vide', () => {
    const r = git(['diff', '--quiet', plageMain(), '--', '.storybook/preview.ts']);
    expect(r.code, r.sortie).toBe(0);
  });
});

/** Noms de couleur CSS (couleurs nommées de CSS Color 4) et `transparent`. */
const COULEURS_NOMMEES = new Set(
  (
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue ' +
    'chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey ' +
    'darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray ' +
    'darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen ' +
    'fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender ' +
    'lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey ' +
    'lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen ' +
    'magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen ' +
    'mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange ' +
    'orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple ' +
    'rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue ' +
    'slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow ' +
    'yellowgreen transparent'
  ).split(' '),
);

describe('Spec #43 — AC2 : couleurs uniquement en jetons --mat-sys-*', () => {
  it('AC2 — aucune valeur de couleur en dur : ni #hex (3 à 8 chiffres), rgb(, rgba(, hsl(, hsla(, oklch(, color-mix(', () => {
    const s = source();
    expect(s.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
    expect(s.match(/\b(?:rgba?|hsla?|oklch|color-mix)\s*\(/g) ?? []).toEqual([]);
  });

  it('AC2 — aucun nom de couleur CSS (white, black, red, …) dans les valeurs de propriété', () => {
    // Le texte de la bannière (français, mentionne Figma) n'est pas une valeur de propriété.
    const valeurs = chainesDe(source()).filter((v) => !/Figma/.test(v));
    const fautifs = valeurs.flatMap((v) => v.toLowerCase().split(/[\s,()/]+/).filter((mot) => COULEURS_NOMMEES.has(mot)).map((mot) => `${mot} dans « ${v} »`));
    expect(fautifs).toEqual([]);
  });

  it('AC2 — chaque var(--…) du fichier est de la forme var(--mat-sys-<nom>)', () => {
    const variables = [...source().matchAll(/var\(\s*(--[^,)\s]*)/g)].map((m) => m[1]);
    expect(variables.length, `aucun var(--…) dans ${CONTENEUR}`).toBeGreaterThan(0);
    const fautives = variables.filter((v) => !/^--mat-sys-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v));
    expect(fautives).toEqual([]);
  });

  it('AC2 — la bannière lit --mat-sys-secondary-container (fond), --mat-sys-on-secondary-container (texte) et --mat-sys-outline (contour 1 px)', () => {
    const s = source();
    expect(s).toMatch(/var\(\s*--mat-sys-secondary-container\s*[,)]/);
    expect(s).toMatch(/var\(\s*--mat-sys-on-secondary-container\s*[,)]/);
    expect(s).toMatch(/var\(\s*--mat-sys-outline\s*[,)]/);
  });
});
