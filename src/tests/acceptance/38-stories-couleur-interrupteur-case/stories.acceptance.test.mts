// Spec #38 : critères transversaux vérifiés dans le Storybook construit (`storybook-static/`, servi
// en local) avec Chrome piloté par puppeteer-core, et par les outils d'IA de Storybook :
// 6 (palette Material : classes sans effet), 7 (jetons de forme inchangés), 8 (store, page Docs,
// `transform` appelé dans la preview), 10 et 11 (code affiché de Colors), 12 (stories terminées sans
// erreur, Colors sans play), 14 (axe-core sur les 14 stories, clair et sombre).
// Les critères 8, 10 et 11 côté `show-story` tournent sans Chrome. Sans Chrome : le reste est « skipped ».
import type { Page } from 'puppeteer-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { avecChrome, codeDeLaPageDocs, creerBanc, storyDuStore, titre, transformer, violationsAxe } from './banc.mts';
import {
  CASE,
  COMPOSANTS,
  COULEURS,
  INTERRUPTEUR,
  JETONS_CASE_ERREUR,
  JETONS_CASE_SELECTIONNE,
  JETONS_INTERRUPTEUR,
  type Composant,
  bilanFin,
  executer,
  exigerDansIndex,
  idStory,
  idsStories,
  jetons,
  mesurerCase,
  mesurerInterrupteur,
  nombreHotes,
  pause,
  scriptAxe,
  tousVides,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const MODES = ['light', 'dark'] as const;
const T = 180_000;
const SELECTIONNES = JETONS_CASE_SELECTIONNE.map(([n]) => n);
const NON_SELECTIONNES = [...JETONS_CASE_ERREUR];
const JETONS_SW = JETONS_INTERRUPTEUR.map(([n]) => n);

// ============================================================================================
// Critère 6 : thème Material (azur), classes sans effet
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC6 : palette Material (azur), les classes n’ont aucun effet'), () => {
  it('AC6 — case, story Colors : jetons vides sur les 14 hôtes, chaque rendu identique à celui sans classe (carré coché rgb(0, 92, 187))', async () => {
    const { page } = await banc.ouvrir(CASE.colors, { scheme: 'light', theme: 'azur' });
    await pause(700);
    expect(await page.evaluate(() => document.documentElement.classList.contains('theme-azur'))).toBe(true);
    expect(await nombreHotes(page, CASE)).toBe(14);
    const cochee0 = await mesurerCase(page, 0);
    const indeterminee0 = await mesurerCase(page, 1);
    expect(cochee0.carreFond).toBe('rgb(0, 92, 187)');
    for (let rang = 0; rang < 14; rang++) {
      expect(await jetons(page, CASE, rang, [...SELECTIONNES, ...NON_SELECTIONNES]), `case n° ${rang + 1} : jetons`).toEqual(tousVides([...SELECTIONNES, ...NON_SELECTIONNES]));
      expect(await mesurerCase(page, rang), `case n° ${rang + 1} (${COULEURS[Math.floor(rang / 2)]})`).toEqual(rang % 2 === 0 ? cochee0 : indeterminee0);
    }
  }, T);

  it('AC6 — interrupteur, story Colors : jetons vides sur les 7 hôtes, chaque rendu identique à celui sans classe', async () => {
    const { page } = await banc.ouvrir(INTERRUPTEUR.colors, { scheme: 'light', theme: 'azur' });
    await pause(700);
    expect(await nombreHotes(page, INTERRUPTEUR)).toBe(7);
    const primary = await mesurerInterrupteur(page, 0);
    for (let rang = 0; rang < 7; rang++) {
      expect(await jetons(page, INTERRUPTEUR, rang, JETONS_SW), `interrupteur n° ${rang + 1} : jetons`).toEqual(tousVides(JETONS_SW));
      expect(await mesurerInterrupteur(page, rang), COULEURS[rang]).toEqual(primary);
    }
  }, T);
});

// ============================================================================================
// Critère 7 : jetons de forme inchangés
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC7 : --mat-slide-toggle-*-shape vides hors SquareShape'), () => {
  async function formes(page: Page) {
    return page.evaluate(() => {
      const v = (el: Element, p: string) => getComputedStyle(el).getPropertyValue(p).trim();
      return {
        hotes: [...document.querySelectorAll('#storybook-root mat-slide-toggle, #storybook-root mat-checkbox')].map((h) => ({
          track: v(h, '--mat-slide-toggle-track-shape'),
          handle: v(h, '--mat-slide-toggle-handle-shape'),
        })),
        petit: v(document.documentElement, '--mat-sys-corner-small'),
        tresPetit: v(document.documentElement, '--mat-sys-corner-extra-small'),
      };
    });
  }

  const CAS = MODES.flatMap((scheme) => COMPOSANTS.flatMap((c) => idsStories(c).filter((id) => !id.endsWith('--square-shape')).map((id) => [scheme, id] as const)));

  it.each(CAS)('AC7 — %s, %s : track-shape et handle-shape vides sur chaque hôte', async (scheme, id) => {
    const { page } = await banc.ouvrir(id, { scheme });
    const f = await formes(page);
    expect(f.hotes.length, 'aucun hôte').toBeGreaterThan(0);
    expect(f.hotes.filter((h) => h.track !== '' || h.handle !== '')).toEqual([]);
  }, T);

  it('AC7 — SquareShape garde --mat-sys-corner-small et --mat-sys-corner-extra-small sur ses 2 interrupteurs', async () => {
    const { page } = await banc.ouvrir(idStory(INTERRUPTEUR, 'SquareShape'));
    const f = await formes(page);
    expect(f.petit).not.toBe('');
    expect(f.hotes).toEqual([
      { track: f.petit, handle: f.tresPetit },
      { track: f.petit, handle: f.tresPetit },
    ]);
  }, T);
});

// ============================================================================================
// Critère 8 : contrôle color (store, page Docs, transform)
// ============================================================================================
describe.skipIf(!avecChrome).each(COMPOSANTS)(titre('AC8 : $nom, argTypes, tableau de contrôles et transform du Playground'), (c) => {
  it('AC8 — argTypes du Playground : exactement les 8 clés ; color : select, 7 options dans l’ordre, défaut primary, category « », description non vide', async () => {
    const { page } = await banc.ouvrir(c.playground);
    const s = await storyDuStore(page, c.playground);
    expect(Object.keys(s.argTypes).sort()).toEqual([...c.controles].sort());
    expect(s.argTypes['color'].control?.type).toBe('select');
    expect(s.argTypes['color'].options).toEqual([...COULEURS]);
    expect(s.argTypes['color'].table?.category).toBe('');
    expect((s.argTypes['color'].description ?? '').trim()).not.toBe('');
    expect(s.initialArgs['color']).toBe('primary');
    expect(s.initialArgs).toEqual(c.defauts);
  }, T);

  it('AC8 — le tableau de contrôles de la page Docs affiche 8 lignes, dont color, sans section « properties » ni « methods » ni propriété interne', async () => {
    const page = await banc.docs(c);
    await page.waitForSelector('.docblock-argstable tbody tr', { timeout: 30_000 });
    const lignes = await page.$$eval('.docblock-argstable', (tables) =>
      [...tables[0].querySelectorAll('tbody tr')].map((tr) => {
        const cellules = tr.querySelectorAll('td');
        return cellules.length > 1 ? (cellules[0].textContent ?? '').replace(/\*$/, '').trim() : `(en-tête) ${(tr.textContent ?? '').trim()}`;
      }),
    );
    expect(lignes).toHaveLength(8);
    expect([...lignes].sort()).toEqual([...c.controles].sort());
    expect(lignes).toContain('color');
  }, T);
});

describe.skipIf(!avecChrome)(titre('AC8 : transform du Playground de la case à cocher, forme exacte'), () => {
  const CAS: [string, Record<string, unknown>, string, string[]?][] = [
    ['défauts', {}, '<mat-checkbox>Libellé</mat-checkbox>'],
    ["color: 'secondary'", { color: 'secondary' }, '<mat-checkbox class="secondary">Libellé</mat-checkbox>'],
    ["color: 'primary'", { color: 'primary' }, '<mat-checkbox>Libellé</mat-checkbox>'],
    ['color absent', {}, '<mat-checkbox>Libellé</mat-checkbox>', ['color']],
    ["color: ''", { color: '' }, '<mat-checkbox>Libellé</mat-checkbox>'],
    [
      "color: 'error' et tous les autres attributs, dans l'ordre (class en premier)",
      { color: 'error', checked: true, indeterminate: true, labelPosition: 'before', required: true, state: 'disabled (focusable)', label: 'Conditions' },
      '<mat-checkbox class="error" checked [indeterminate]="true" labelPosition="before" required [disabledInteractive]="true" disabled>Conditions</mat-checkbox>',
    ],
    ["color: 'warning', label: ''", { color: 'warning', label: '' }, '<mat-checkbox class="warning" aria-label="Tout sélectionner" />'],
    ["color: 'success', label échappé", { color: 'success', label: 'Tom & Jerry <b>' }, '<mat-checkbox class="success">Tom &amp; Jerry &lt;b&gt;</mat-checkbox>'],
    ['liste blanche : color: \'x" onclick="y\'', { color: 'x" onclick="y' }, '<mat-checkbox>Libellé</mat-checkbox>'],
    ["liste blanche : color: 'Secondary'", { color: 'Secondary' }, '<mat-checkbox>Libellé</mat-checkbox>'],
    ["liste blanche : color: 'primary secondary'", { color: 'primary secondary' }, '<mat-checkbox>Libellé</mat-checkbox>'],
  ];

  it.each(CAS)('AC8 — case, %s', async (_nom, args, attendu, absents) => {
    const { page } = await banc.ouvrir(CASE.playground);
    expect(await transformer(page, CASE.playground, args, absents)).toBe(attendu);
  }, T);

  it('AC8 — case : une seule ligne, class en premier, quelle que soit la couleur', async () => {
    const { page } = await banc.ouvrir(CASE.playground);
    for (const color of COULEURS) {
      const code = (await transformer(page, CASE.playground, { color, checked: true, required: true })) as string;
      expect(code.split('\n'), color).toHaveLength(1);
      if (color !== 'primary') expect(code.startsWith(`<mat-checkbox class="${color}" `), code).toBe(true);
    }
  }, T);

  it('AC8 — case : « Show code » du Playground sur la page Docs affiche <mat-checkbox>Libellé</mat-checkbox> (défauts)', async () => {
    expect(await codeDeLaPageDocs(await banc.docs(CASE), CASE.playground)).toBe('<mat-checkbox>Libellé</mat-checkbox>');
  }, T);
});

describe.skipIf(!avecChrome)(titre('AC8 : transform du Playground de l’interrupteur, forme exacte'), () => {
  const CAS: [string, Record<string, unknown>, string, string[]?][] = [
    ['défauts', {}, '<mat-slide-toggle>Libellé</mat-slide-toggle>'],
    ["color: 'tertiary'", { color: 'tertiary' }, '<mat-slide-toggle class="tertiary">Libellé</mat-slide-toggle>'],
    ['color absent', {}, '<mat-slide-toggle>Libellé</mat-slide-toggle>', ['color']],
    ["color: ''", { color: '' }, '<mat-slide-toggle>Libellé</mat-slide-toggle>'],
    ["color: 'primary'", { color: 'primary' }, '<mat-slide-toggle>Libellé</mat-slide-toggle>'],
    [
      "color: 'error' et tous les autres attributs, dans l'ordre (class en premier)",
      { color: 'error', checked: true, hideIcon: true, labelPosition: 'before', fullWidth: true, state: 'disabled (focusable)', label: 'Mode' },
      '<mat-slide-toggle class="error" checked hideIcon labelPosition="before" [fullWidth]="true" [disabledInteractive]="true" disabled>Mode</mat-slide-toggle>',
    ],
    ["color: 'info', label: ''", { color: 'info', label: '' }, '<mat-slide-toggle class="info" aria-label="Mode avion" />'],
    ['liste blanche : color: \'x" onclick="y\'', { color: 'x" onclick="y' }, '<mat-slide-toggle>Libellé</mat-slide-toggle>'],
    ["liste blanche : color: 'Secondary'", { color: 'Secondary' }, '<mat-slide-toggle>Libellé</mat-slide-toggle>'],
  ];

  it.each(CAS)('AC8 — interrupteur, %s', async (_nom, args, attendu, absents) => {
    const { page } = await banc.ouvrir(INTERRUPTEUR.playground);
    expect(await transformer(page, INTERRUPTEUR.playground, args, absents)).toBe(attendu);
  }, T);

  it('AC8 — interrupteur : une seule ligne, class en premier, quelle que soit la couleur', async () => {
    const { page } = await banc.ouvrir(INTERRUPTEUR.playground);
    for (const color of COULEURS) {
      const code = (await transformer(page, INTERRUPTEUR.playground, { color, checked: true, hideIcon: true })) as string;
      expect(code.split('\n'), color).toHaveLength(1);
      if (color !== 'primary') expect(code.startsWith(`<mat-slide-toggle class="${color}" `), code).toBe(true);
    }
  }, T);

  it('AC8 — interrupteur : « Show code » du Playground sur la page Docs affiche <mat-slide-toggle>Libellé</mat-slide-toggle> (défauts)', async () => {
    expect(await codeDeLaPageDocs(await banc.docs(INTERRUPTEUR), INTERRUPTEUR.playground)).toBe('<mat-slide-toggle>Libellé</mat-slide-toggle>');
  }, T);
});

// ============================================================================================
// Critères 10 et 11 : code affiché de Colors
// ============================================================================================
const CODE_CASE = [
  '<!-- Cochée, puis indéterminée. error colore aussi la case décochée et son libellé -->',
  '<mat-checkbox checked>primary</mat-checkbox>',
  '<mat-checkbox [indeterminate]="true">primary (indéterminée)</mat-checkbox>',
  ...COULEURS.slice(1).flatMap((c) => [
    `<mat-checkbox class="${c}" checked>${c}</mat-checkbox>`,
    `<mat-checkbox class="${c}" [indeterminate]="true">${c} (indéterminée)</mat-checkbox>`,
  ]),
].join('\n');

const CODE_INTERRUPTEUR = [
  '<!-- Seul l’état allumé est coloré ; éteint et désactivé gardent le rendu du thème -->',
  '<mat-slide-toggle checked>primary</mat-slide-toggle>',
  ...COULEURS.slice(1).map((c) => `<mat-slide-toggle class="${c}" checked>${c}</mat-slide-toggle>`),
].join('\n');

const CODES: { c: Composant; critere: string; code: string }[] = [
  { c: CASE, critere: 'AC10', code: CODE_CASE },
  { c: INTERRUPTEUR, critere: 'AC11', code: CODE_INTERRUPTEUR },
];

describe.each(CODES)('Spec #38 — code affiché de Colors, outils d’IA (npx storybook tools docs show-story) : $c.nom', ({ c, critere, code }) => {
  it(`${critere} — show-story renvoie exactement ces ${code.split('\n').length} lignes, sans NgComponentOutlet, <div ni style="`, () => {
    exigerDansIndex(c.colors);
    const r = executer('npx', ['storybook', 'tools', 'docs', 'show-story', '--storyId', c.colors], 180_000);
    expect(r.code, r.sortie.slice(-2000)).toBe(0);
    const bloc = /```[^\n]*\n([\s\S]*?)\n?```/.exec(r.sortie);
    expect(bloc, `aucun bloc de code dans la sortie :\n${r.sortie.slice(-2000)}`).not.toBeNull();
    expect(bloc?.[1]).toBe(code);
    expect(bloc?.[1]).not.toMatch(/NgComponentOutlet|<div|style="/);
  }, 200_000);
});

describe.skipIf(!avecChrome).each(CODES)(titre('code affiché de Colors, « Show code » de la page Docs : $c.nom'), ({ c, critere, code }) => {
  it(`${critere} — « Show code » affiche exactement ces ${code.split('\n').length} lignes, sans NgComponentOutlet, <div ni style="`, async () => {
    const affiche = await codeDeLaPageDocs(await banc.docs(c), c.colors);
    expect(affiche).toBe(code);
    expect(affiche).not.toMatch(/NgComponentOutlet|<div|style="/);
  }, T);
});

// ============================================================================================
// Critère 12 : les 7 stories de chaque fichier se terminent sans erreur, Colors sans play
// ============================================================================================
describe.skipIf(!avecChrome).each(COMPOSANTS)(titre('AC12 : $nom, 7 stories terminées sans erreur, play seulement sur States, Disabled et Options'), (c) => {
  it.each(c.exports)('AC12 — %s : terminée sans erreur, play présent ou non selon la spec', async (nom) => {
    const id = idStory(c, nom);
    const { page, evenements } = await banc.ouvrir(id);
    expect(await bilanFin(page, id, evenements)).toBe('');
    expect((await storyDuStore(page, id)).aUnPlay, `${nom} : play`).toBe(['States', 'Disabled', 'Options'].includes(nom));
  }, T);
});

// ============================================================================================
// Critère 14 : axe-core sur les 14 stories, clair et sombre
// ============================================================================================
const ANALYSES = MODES.flatMap((scheme) => COMPOSANTS.flatMap((c) => idsStories(c).map((id) => [scheme, id] as const)));

describe.skipIf(!avecChrome)(titre('AC14 : axe sans violation sur les 14 stories, Design system clair et sombre'), () => {
  it.each(ANALYSES)('AC14 — scheme %s, %s : 0 violation axe sur #storybook-root, <html> porte theme-app et scheme-*', async (scheme, id) => {
    const { page, evenements } = await banc.ouvrir(id, { scheme });
    expect(await bilanFin(page, id, evenements)).toBe('');
    const classes = await page.evaluate(() => [...document.documentElement.classList]);
    expect(classes).toContain('theme-app');
    expect(classes).toContain(`scheme-${scheme}`);
    expect(await violationsAxe(page, scriptAxe())).toEqual([]);
  }, 90_000);
});

