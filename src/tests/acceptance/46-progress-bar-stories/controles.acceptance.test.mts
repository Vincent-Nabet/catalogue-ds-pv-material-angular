// Spec #46 : contrôles du Playground de la barre de progression, vérifiés dans le Storybook construit (store de la
// preview, page Docs, `transform` appelé dans la preview) : critères 4 (argTypes, tableau de contrôles) et 5 (forme
// exacte du code d'intégration). Sans Chrome : « skipped ».
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/46-progress-bar-stories
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  CONTROLES,
  CONTROLES_A_CATEGORIE_VIDE,
  COULEURS,
  DEFAUTS,
  DOCS,
  MODES_BARRE,
  PLAYGROUND,
  avecChrome,
  codeDeLaPageDocs,
  creerBanc,
  storyDuStore,
  titre,
  transformer,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const T = 180_000;

// ============================================================================================
// Critère 4 : argTypes dans le store et tableau de contrôles de la page Docs
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC4 : argTypes du Playground et tableau de contrôles'), () => {
  it('AC4 — argTypes : exactement les 5 clés ; args initiaux = les défauts de la spec', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    const s = await storyDuStore(page, PLAYGROUND);
    expect(Object.keys(s.argTypes).sort()).toEqual([...CONTROLES].sort());
    expect(s.initialArgs).toEqual(DEFAUTS);
  }, T);

  it('AC4 — types de contrôle et options : inline-radio (4 modes), range, range, text, select (7 couleurs dans l’ordre)', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    const a = (await storyDuStore(page, PLAYGROUND)).argTypes;
    const type = (cle: string): unknown => (typeof a[cle].control === 'string' ? a[cle].control : (a[cle].control as { type?: string } | undefined)?.type);
    expect(CONTROLES.map((c) => [c, type(c)])).toEqual([
      ['mode', 'inline-radio'],
      ['value', 'range'],
      ['bufferValue', 'range'],
      ['ariaLabel', 'text'],
      ['color', 'select'],
    ]);
    expect(a['mode'].options).toEqual([...MODES_BARRE]);
    expect(a['color'].options).toEqual([...COULEURS]);
    for (const cle of ['value', 'bufferValue']) {
      expect(a[cle].control, cle).toMatchObject({ type: 'range', min: 0, max: 100, step: 1 });
    }
  }, T);

  it('AC4 — descriptions : value sans effet en indeterminate et query, bufferValue seulement en buffer', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    const a = (await storyDuStore(page, PLAYGROUND)).argTypes;
    expect(a['value'].description ?? '').toMatch(/indeterminate/);
    expect(a['value'].description ?? '').toMatch(/query/);
    expect(a['bufferValue'].description ?? '').toMatch(/buffer/);
  }, T);

  it.each(CONTROLES_A_CATEGORIE_VIDE)('AC4 — %s : table.category vaut « » (le contrôle porte le nom d’une entrée de MatProgressBar)', async (cle) => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    expect((await storyDuStore(page, PLAYGROUND)).argTypes[cle].table?.category).toBe('');
  }, T);

  it('AC4 — le tableau de contrôles de la page Docs affiche exactement les 5 lignes, sans section « properties » ni « methods » ni propriété interne', async () => {
    const page = await banc.docs(DOCS);
    await page.waitForSelector('.docblock-argstable tbody tr', { timeout: 30_000 });
    const lignes = await page.$$eval('.docblock-argstable', (tables) =>
      [...tables[0].querySelectorAll('tbody tr')].map((tr) => {
        const cellules = tr.querySelectorAll('td');
        return cellules.length > 1 ? (cellules[0].textContent ?? '').replace(/\*$/, '').trim() : `(en-tête) ${(tr.textContent ?? '').trim()}`;
      }),
    );
    expect([...lignes].sort()).toEqual([...CONTROLES].sort());
  }, T);

  it('AC4 — « Show code » du Playground sur la page Docs affiche la ligne des défauts', async () => {
    const page = await banc.docs(DOCS);
    expect(await codeDeLaPageDocs(page, PLAYGROUND)).toBe('<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />');
  }, T);
});

// ============================================================================================
// Critère 5 : forme exacte du code du Playground
// ============================================================================================
const LIGNE = (attrs: string, nom = 'Chargement'): string => `<mat-progress-bar ${attrs} aria-label="${nom}" />`;
const DET = 'mode="determinate" value="60"';

type Cas = [string, Record<string, unknown>, string, string[]?];

const CAS: Cas[] = [
  ['défauts', {}, LIGNE(DET)],
  ["mode: 'indeterminate'", { mode: 'indeterminate' }, LIGNE('mode="indeterminate"')],
  ["mode: 'query'", { mode: 'query' }, LIGNE('mode="query"')],
  ["mode: 'buffer'", { mode: 'buffer' }, LIGNE('mode="buffer" value="60" bufferValue="70"')],
  ["mode: 'buffer', value: 40", { mode: 'buffer', value: 40 }, LIGNE('mode="buffer" value="40" bufferValue="70"')],
  ["bufferValue: 30 (mode determinate)", { bufferValue: 30 }, LIGNE(DET)],
  ["mode: 'indeterminate', value: 10, bufferValue: 20", { mode: 'indeterminate', value: 10, bufferValue: 20 }, LIGNE('mode="indeterminate"')],
  ["color: 'secondary'", { color: 'secondary' }, LIGNE(`${DET} class="secondary"`)],
  ["color: 'warning', mode: 'buffer', value: 40", { color: 'warning', mode: 'buffer', value: 40 }, LIGNE('mode="buffer" value="40" bufferValue="70" class="warning"')],
  ['value: 0', { value: 0 }, LIGNE('mode="determinate" value="0"')],
  ['value: 100', { value: 100 }, LIGNE('mode="determinate" value="100"')],
  ['value: 150', { value: 150 }, LIGNE('mode="determinate" value="100"')],
  ['value: -10', { value: -10 }, LIGNE('mode="determinate" value="0"')],
  ['value: 42.5', { value: 42.5 }, LIGNE('mode="determinate" value="42.5"')],
  ["mode: 'buffer', bufferValue: 150", { mode: 'buffer', bufferValue: 150 }, LIGNE('mode="buffer" value="60" bufferValue="100"')],
  ['value: NaN', { value: Number.NaN }, LIGNE(DET)],
  ['value: Infinity', { value: Number.POSITIVE_INFINITY }, LIGNE(DET)],
  ["value: 'abc' (chaîne)", { value: 'abc' }, LIGNE(DET)],
  ['bufferValue: NaN (mode buffer)', { mode: 'buffer', bufferValue: Number.NaN }, LIGNE('mode="buffer" value="60" bufferValue="70"')],
  ["ariaLabel: 'Envoi du fichier'", { ariaLabel: 'Envoi du fichier' }, LIGNE(DET, 'Envoi du fichier')],
  ["ariaLabel: ''", { ariaLabel: '' }, LIGNE(DET)],
  ["ariaLabel: '   '", { ariaLabel: '   ' }, LIGNE(DET)],
  ["ariaLabel: '  Envoi  '", { ariaLabel: '  Envoi  ' }, LIGNE(DET, 'Envoi')],
  ["ariaLabel: 'Tom & Jerry <b> \"x\"'", { ariaLabel: 'Tom & Jerry <b> "x"' }, LIGNE(DET, 'Tom &amp; Jerry &lt;b&gt; &quot;x&quot;')],
  ["ariaLabel: '{{1+1}}'", { ariaLabel: '{{1+1}}' }, LIGNE(DET, '{ {1+1}}')],
  ["ariaLabel: '{{{1+1}}}'", { ariaLabel: '{{{1+1}}}' }, LIGNE(DET, '{ { {1+1}}}')],
  ["ariaLabel: '{a} @if }}'", { ariaLabel: '{a} @if }}' }, LIGNE(DET, '{a} @if }}')],
  [
    "mode: 'buffer', value: 40, color: 'info', ariaLabel: 'Envoi'",
    { mode: 'buffer', value: 40, color: 'info', ariaLabel: 'Envoi' },
    LIGNE('mode="buffer" value="40" bufferValue="70" class="info"', 'Envoi'),
  ],
  // Un arg absent vaut son défaut (jamais class="undefined").
  ['args vides ({ args: {} }) : la ligne des défauts', {}, LIGNE(DET), [...CONTROLES]],
  ['color absent : aucune classe', {}, LIGNE(DET), ['color']],
  ['mode absent : determinate', {}, LIGNE(DET), ['mode']],
  ["color: 'primary' : jamais d'attribut class", { color: 'primary' }, LIGNE(DET)],
  ['liste blanche : color: \'x" onclick="y\'', { color: 'x" onclick="y' }, LIGNE(DET)],
  ["liste blanche : color: 'Secondary'", { color: 'Secondary' }, LIGNE(DET)],
  ["liste blanche : color: 'primary secondary'", { color: 'primary secondary' }, LIGNE(DET)],
  ["liste blanche : mode: 'autre'", { mode: 'autre' }, LIGNE(DET)],
  ['liste blanche : mode: \'x" onclick="y\'', { mode: 'x" onclick="y' }, LIGNE(DET)],
];

describe.skipIf(!avecChrome)(titre('AC5 : transform du Playground, forme exacte'), () => {
  it.each(CAS)('AC5 — %s', async (_nom, args, attendu, absents) => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    expect(await transformer(page, args, absents)).toBe(attendu);
  }, T);

  it('AC5 — une seule ligne, jamais « {{ », jamais class="undefined" ni class="primary", pour chaque mode et chaque couleur', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    for (const mode of MODES_BARRE) {
      for (const color of COULEURS) {
        const code = (await transformer(page, { mode, color })) as string;
        expect(code.split('\n'), `${mode} ${color}`).toHaveLength(1);
        expect(code).not.toContain('{{');
        expect(code).not.toMatch(/class="(?:undefined|primary)"/);
        if (color === 'primary') expect(code).not.toContain('class=');
        else expect(code).toContain(` class="${color}"`);
        expect(code).not.toMatch(/\[value\]|\[bufferValue\]|\{\{/);
      }
    }
    for (const texte of ['{{1+1}}', '{{{1+1}}}', '{a} @if }}', '{{ x', '}}{{']) {
      const code = (await transformer(page, { ariaLabel: texte })) as string;
      expect(code.split('\n'), texte).toHaveLength(1);
      expect(code, texte).not.toContain('{{');
    }
  }, T);

  it('AC5 — attributs dans l’ordre mode, value, bufferValue, class, aria-label ; mode toujours écrit, aria-label toujours écrit', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    const code = (await transformer(page, { mode: 'buffer', value: 40, color: 'info', ariaLabel: 'Envoi' })) as string;
    const ordre = ['mode=', 'value=', 'bufferValue=', 'class=', 'aria-label='].map((a) => code.indexOf(a));
    expect(ordre.every((i) => i >= 0)).toBe(true);
    expect([...ordre].sort((x, y) => x - y)).toEqual(ordre);
    expect(code.startsWith('<mat-progress-bar ')).toBe(true);
    expect(code.endsWith(' />')).toBe(true);
  }, T);
});
