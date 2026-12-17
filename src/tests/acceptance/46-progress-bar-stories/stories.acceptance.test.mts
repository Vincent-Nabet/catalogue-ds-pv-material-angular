// Spec #46 : critères transversaux des stories de la barre de progression, vérifiés dans le Storybook construit :
// 8 (code affiché : page Docs et outils d'IA), 11 (les 4 stories se terminent sans erreur, play présent ou non),
// 12 (axe-core, clair et sombre, Playground compris), 13 (carte « Barre de progression » de l'Introduction).
// Les contrôles de `show-story` (critère 8) tournent sans Chrome ; le reste est « skipped » sans Chrome.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/46-progress-bar-stories
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  COULEURS,
  DOCS,
  IDS,
  LIBELLES,
  LIGNES_PAR_STORY,
  MODES,
  MODES_BARRE,
  NOMS,
  STORIES,
  TROIS,
  analyserAxe,
  avecChrome,
  bilanFin,
  codeDeLaPageDocs,
  codeDeShowStory,
  creerBanc,
  lignesDe,
  regler,
  storyDuStore,
  titre,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const T = 180_000;

// ============================================================================================
// Critère 8 : code affiché des 3 stories
// ============================================================================================
/**
 * Vérifie qu'un code affiché contient chacune des lignes attendues, au caractère près, sans NgComponentOutlet, `<div`,
 * `style="`, ni élément de mise en page ni libellé visible.
 */
function verifierCode(code: string, nom: (typeof TROIS)[number]): void {
  expect(code).not.toMatch(/NgComponentOutlet|<div|style="/);
  const lignes = lignesDe(code);
  const manquantes = LIGNES_PAR_STORY[nom].filter((attendue) => !lignes.includes(attendue));
  expect(manquantes, `lignes manquantes dans le code affiché de ${nom} :\n${code}`).toEqual([]);
  if (nom === 'Colors') {
    // Les libellés (primary, secondary…) sont aussi les valeurs de class="…" : on vérifie les éléments de mise en page.
    expect(code).not.toMatch(/<span|<label|<div/);
  } else {
    for (const libelle of LIBELLES[nom]) expect(code, `libellé visible « ${libelle} » dans le code`).not.toContain(libelle);
  }
}

describe.each(TROIS)('Spec #46 — AC8 : code affiché de %s, outils d’IA (npx storybook tools docs show-story)', (nom) => {
  it(`AC8 — show-story ${nom} : contient les lignes attendues, sans NgComponentOutlet, <div ni style="`, () => {
    verifierCode(codeDeShowStory(STORIES[nom]), nom);
  }, 200_000);
});

describe.skipIf(!avecChrome)(titre('AC8 : code affiché des 3 stories, « Show code » de la page Docs'), () => {
  it.each(TROIS)('AC8 — « Show code » de %s : contient les lignes attendues, sans NgComponentOutlet, <div ni style="', async (nom) => {
    const page = await banc.docs(DOCS);
    verifierCode(await codeDeLaPageDocs(page, STORIES[nom]), nom);
  }, T);

  it('AC8 — Colors : exactement 7 lignes de barre ; Modes : 4 ; Limits : 2', async () => {
    const page = await banc.docs(DOCS);
    for (const [nom, n] of [['Colors', 7], ['Modes', 4], ['Limits', 2]] as const) {
      const code = await codeDeLaPageDocs(page, STORIES[nom]);
      expect(lignesDe(code).filter((l) => l.startsWith('<mat-progress-bar')), nom).toHaveLength(n);
    }
  }, T);
});

// ============================================================================================
// Critère 11 : les 4 stories se terminent sans erreur, play présent ou non
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC11 : 4 stories terminées sans erreur, play seulement sur Modes, Limits et Colors'), () => {
  const ANALYSES = MODES.flatMap((scheme) => NOMS.map((nom) => [scheme, nom] as const));

  it.each(ANALYSES)('AC11 — scheme %s, %s : terminée sans erreur (storyFinished success, aucun événement d’erreur, pas de sb-show-errordisplay)', async (scheme, nom) => {
    const id = STORIES[nom];
    const { page, evenements } = await banc.ouvrir(id, { scheme });
    expect(await bilanFin(page, id, evenements)).toBe('');
  }, T);

  it.each(NOMS)('AC11 — %s : play présent seulement pour Modes, Limits et Colors (story chargée par le store)', async (nom) => {
    const { page } = await banc.ouvrir(STORIES[nom]);
    expect((await storyDuStore(page, STORIES[nom])).aUnPlay, `${nom} : play`).toBe((TROIS as readonly string[]).includes(nom));
  }, T);
});

// ============================================================================================
// Critère 12 : axe-core sur les 4 stories et sur le Playground, clair et sombre
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC12 : axe sans violation sur les 4 stories et le Playground, Design system clair et sombre'), () => {
  const ANALYSES = MODES.flatMap((scheme) => IDS.map((id) => [scheme, id] as const));

  it.each(ANALYSES)('AC12 — scheme %s, %s : 0 violation axe sur #storybook-root, <html> porte theme-app et scheme-*', async (scheme, id) => {
    const { page, evenements } = await banc.ouvrir(id, { scheme });
    expect(await bilanFin(page, id, evenements)).toBe('');
    const bilan = await analyserAxe(page);
    expect(bilan.classes).toContain('theme-app');
    expect(bilan.classes).toContain(`scheme-${scheme}`);
    // Les résultats « incomplete » ne sont ni des violations ni des échecs : consignés.
    console.info(`AC12 — ${scheme}, ${id} : ${bilan.incomplete} résultat(s) incomplete`);
    expect(bilan.violations).toEqual([]);
  }, 90_000);

  it.each(MODES)('AC12 — Playground, scheme %s, réglé sur chacun des 4 modes, chacune des 7 couleurs puis ariaLabel vide : 0 violation axe', async (scheme) => {
    const page = await banc.playground(scheme);
    const configurations: [string, Record<string, unknown>][] = [
      ...MODES_BARRE.map((mode) => [`mode ${mode}`, { mode }] as [string, Record<string, unknown>]),
      ...COULEURS.map((color) => [`color ${color}`, { color }] as [string, Record<string, unknown>]),
      ['ariaLabel vide', { ariaLabel: '' }],
    ];
    const echecs: string[] = [];
    for (const [nom, args] of configurations) {
      await regler(page, args);
      const bilan = await analyserAxe(page);
      expect(bilan.classes).toContain(`scheme-${scheme}`);
      console.info(`AC12 — Playground ${scheme}, ${nom} : ${bilan.incomplete} résultat(s) incomplete`);
      echecs.push(...bilan.violations.map((v) => `${nom} : ${v}`));
    }
    expect(echecs).toEqual([]);
  }, 300_000);
});

// ============================================================================================
// Critère 13 : carte « Barre de progression » de l'Introduction
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC13 : carte « Barre de progression » de l’Introduction'), () => {
  it('AC13 — la carte est un lien vers ?path=/docs/boutons-et-indicateurs-barre-de-progression--docs, badge « Stories » ; « Boutons et indicateurs » : 5 / 9 avec stories, « Formulaires » : 2 / 10', async () => {
    const { page, base } = await banc.nouvellePage();
    await page.goto(`${base}/iframe.html?id=introduction--docs&viewMode=docs`, { waitUntil: 'load' });
    await page.waitForSelector('.intro-card', { timeout: 30_000 });
    const r = await page.evaluate(() => {
      const carte = [...document.querySelectorAll('.intro-card')].find((c) => c.querySelector('strong')?.textContent?.trim() === 'Barre de progression');
      const compteur = (categorie: string) =>
        [...document.querySelectorAll('.intro-cat')]
          .find((s) => s.querySelector('h2')?.textContent?.trim() === categorie)
          ?.querySelector('.intro-cat-count')
          ?.textContent?.replace(/\s+/g, ' ')
          .trim();
      return {
        balise: carte?.tagName.toLowerCase(),
        href: carte?.getAttribute('href') ?? null,
        badge: carte?.querySelector('.intro-badge')?.textContent?.trim(),
        boutons: compteur('Boutons et indicateurs'),
        formulaires: compteur('Formulaires'),
      };
    });
    expect(r.balise).toBe('a');
    expect(r.href ?? '').toMatch(/\?path=\/docs\/boutons-et-indicateurs-barre-de-progression--docs$/);
    expect(r.badge).toBe('Stories');
    expect(r.boutons).toBe('5 / 9 avec stories');
    expect(r.formulaires).toBe('2 / 10 avec stories');
  }, T);
});

// ============================================================================================
// Critère 19 : vérifications manuelles
// ============================================================================================
describe('Spec #46 — AC19 : vérifications manuelles', () => {
  it.todo(
    'AC19 — manuel (npm run storybook) : Show code des critères 5 et 8, tableau de 5 contrôles, panneaux Interactions et Accessibility, Manifest Debugger (seul le Playground « incomplete »), carte de l’Introduction, aspect comparé à /composants/barre-progression (secondary, tertiary, error), contraste de l’indicateur sur la piste (tertiary clair 1,15:1), captures de la page du catalogue ; la bannière « Non comparé à Figma » dépend de #43',
  );
});
