// Spec #40 : critères transversaux des stories du badge, vérifiés dans le Storybook construit : 8 (code
// affiché : page Docs et outils d'IA), 13 (les 6 stories se terminent sans erreur, play présent ou non),
// 14 (axe-core, clair et sombre), 15 (carte « Badge » de l'Introduction).
// Les contrôles de `show-story` (critère 8) tournent sans Chrome ; le reste est « skipped » sans Chrome.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/40-badge-stories
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  DOCS,
  IDS,
  LIGNES_PAR_STORY,
  MODES,
  NOMS,
  STORIES,
  type NomStory,
  analyserAxe,
  avecChrome,
  bilanFin,
  codeDeLaPageDocs,
  codeDeShowStory,
  creerBanc,
  lignesDe,
  storyDuStore,
  titre,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const T = 180_000;
const CINQ = NOMS.filter((n): n is Exclude<NomStory, 'Playground'> => n !== 'Playground');

// ============================================================================================
// Critère 8 : code affiché des 5 stories
// ============================================================================================
/** Vérifie qu'un code affiché contient chacune des lignes attendues, au caractère près, sans NgComponentOutlet, <div ni style=". */
function verifierCode(code: string, nom: Exclude<NomStory, 'Playground'>): void {
  expect(code).not.toMatch(/NgComponentOutlet|<div|style="/);
  const lignes = lignesDe(code);
  const manquantes = LIGNES_PAR_STORY[nom].filter((attendue) => !lignes.includes(attendue));
  expect(manquantes, `lignes manquantes dans le code affiché de ${nom} :\n${code}`).toEqual([]);
}

describe.each(CINQ)('Spec #40 — AC8 : code affiché de %s, outils d’IA (npx storybook tools docs show-story)', (nom) => {
  it(`AC8 — show-story ${nom} : contient les ${LIGNES_PAR_STORY[nom].length} lignes attendues, sans NgComponentOutlet, <div ni style="`, () => {
    verifierCode(codeDeShowStory(STORIES[nom]), nom);
  }, 200_000);
});

describe.skipIf(!avecChrome)(titre('AC8 : code affiché des 5 stories, « Show code » de la page Docs'), () => {
  it.each(CINQ)('AC8 — « Show code » de %s : contient les lignes attendues, sans NgComponentOutlet, <div ni style="', async (nom) => {
    const page = await banc.docs(DOCS);
    verifierCode(await codeDeLaPageDocs(page, STORIES[nom]), nom);
  }, T);

  it('AC8 — Colors : exactement 14 lignes d’hôte (une active et une désactivée par couleur)', async () => {
    const page = await banc.docs(DOCS);
    const code = await codeDeLaPageDocs(page, STORIES.Colors);
    expect(lignesDe(code).filter((l) => l.startsWith('<mat-icon'))).toHaveLength(14);
  }, T);
});

// ============================================================================================
// Critère 13 : les 6 stories se terminent sans erreur, play présent ou non
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC13 : 6 stories terminées sans erreur, play seulement sur Positions, States et Content'), () => {
  const ANALYSES = MODES.flatMap((scheme) => NOMS.map((nom) => [scheme, nom] as const));

  it.each(ANALYSES)('AC13 — scheme %s, %s : terminée sans erreur (storyFinished success, aucun événement d’erreur, pas de sb-show-errordisplay)', async (scheme, nom) => {
    const id = STORIES[nom];
    const { page, evenements } = await banc.ouvrir(id, { scheme });
    expect(await bilanFin(page, id, evenements)).toBe('');
  }, T);

  it.each(NOMS)('AC13 — %s : play présent seulement pour Positions, States et Content (story chargée par le store)', async (nom) => {
    const { page } = await banc.ouvrir(STORIES[nom]);
    expect((await storyDuStore(page, STORIES[nom])).aUnPlay, `${nom} : play`).toBe(['Positions', 'States', 'Content'].includes(nom));
  }, T);
});

// ============================================================================================
// Critère 14 : axe-core sur les 6 stories, clair et sombre
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC14 : axe sans violation sur les 6 stories, Design system clair et sombre'), () => {
  const ANALYSES = MODES.flatMap((scheme) => IDS.map((id) => [scheme, id] as const));

  it.each(ANALYSES)('AC14 — scheme %s, %s : 0 violation axe sur #storybook-root, <html> porte theme-app et scheme-*', async (scheme, id) => {
    const { page, evenements } = await banc.ouvrir(id, { scheme });
    expect(await bilanFin(page, id, evenements)).toBe('');
    const bilan = await analyserAxe(page);
    expect(bilan.classes).toContain('theme-app');
    expect(bilan.classes).toContain(`scheme-${scheme}`);
    // Les résultats « incomplete » (contenu trop court pour juger le contraste) ne sont ni des violations ni des échecs : consignés.
    console.info(`AC14 — ${scheme}, ${id} : ${bilan.incomplete} résultat(s) incomplete`);
    expect(bilan.violations).toEqual([]);
  }, 90_000);
});

// ============================================================================================
// Critère 15 : carte « Badge » de l'Introduction
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC15 : carte « Badge » de l’Introduction'), () => {
  it('AC15 — la carte est un lien vers ?path=/docs/boutons-et-indicateurs-badge--docs, badge « Stories » ; « Boutons et indicateurs » : 5 / 9 avec stories (spec #46), « Formulaires » : 2 / 10', async () => {
    const { page, base } = await banc.nouvellePage();
    await page.goto(`${base}/iframe.html?id=introduction--docs&viewMode=docs`, { waitUntil: 'load' });
    await page.waitForSelector('.intro-card', { timeout: 30_000 });
    const r = await page.evaluate(() => {
      const carte = [...document.querySelectorAll('.intro-card')].find((c) => c.querySelector('strong')?.textContent?.trim() === 'Badge');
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
    expect(r.href ?? '').toMatch(/\?path=\/docs\/boutons-et-indicateurs-badge--docs$/);
    expect(r.badge).toBe('Stories');
    expect(r.boutons).toBe('5 / 9 avec stories');
    expect(r.formulaires).toBe('2 / 10 avec stories');
  }, T);
});

// ============================================================================================
// Critère 20 : vérifications manuelles
// ============================================================================================
describe('Spec #40 — AC20 : vérifications manuelles', () => {
  it.todo('AC20 — manuel (npm run storybook) : Show code, tableau de contrôles de 8 lignes, panneaux Interactions et Accessibility, Manifest Debugger, carte de l’Introduction, aspect comparé au catalogue, JSDoc du Playground et en-tête de badge.scss (limite de [matBadge]="…" lié)');
});
