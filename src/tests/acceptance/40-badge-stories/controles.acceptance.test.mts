// Spec #40 : contrôles du Playground du badge, vérifiés dans le Storybook construit (store de la preview,
// page Docs, `transform` appelé dans la preview) : critères 4 (argTypes, tableau de contrôles) et 5 (forme
// exacte du code d'intégration). Sans Chrome : « skipped ».
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/40-badge-stories
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  COULEURS,
  CONTROLES,
  CONTROLES_A_CATEGORIE_VIDE,
  DEFAUTS,
  DOCS,
  PLAYGROUND,
  POSITIONS,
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
  it('AC4 — argTypes : exactement les 8 clés ; args initiaux = les défauts de la spec', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    const s = await storyDuStore(page, PLAYGROUND);
    expect(Object.keys(s.argTypes).sort()).toEqual([...CONTROLES].sort());
    expect(s.initialArgs).toEqual(DEFAUTS);
  }, T);

  it('AC4 — types de contrôle et options : text, text, select (7 couleurs dans l’ordre), inline-radio, select (4 positions), boolean, inline-radio, inline-radio', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    const a = (await storyDuStore(page, PLAYGROUND)).argTypes;
    const type = (cle: string): unknown => (typeof a[cle].control === 'string' ? a[cle].control : (a[cle].control as { type?: string } | undefined)?.type);
    expect(CONTROLES.map((c) => [c, type(c)])).toEqual([
      ['content', 'text'],
      ['description', 'text'],
      ['color', 'select'],
      ['size', 'inline-radio'],
      ['position', 'select'],
      ['overlap', 'boolean'],
      ['state', 'inline-radio'],
      ['host', 'inline-radio'],
    ]);
    expect(a['color'].options).toEqual([...COULEURS]);
    expect(a['size'].options).toEqual(['small', 'medium', 'large']);
    expect(a['position'].options).toEqual([...POSITIONS]);
    expect(a['state'].options).toEqual(['enabled', 'disabled', 'hidden']);
    expect(a['host'].options).toEqual(['icon', 'button']);
  }, T);

  it.each(CONTROLES_A_CATEGORIE_VIDE)('AC4 — %s : table.category vaut « » (le contrôle porte le nom d’une entrée de MatBadge)', async (cle) => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    expect((await storyDuStore(page, PLAYGROUND)).argTypes[cle].table?.category).toBe('');
  }, T);

  it('AC4 — le tableau de contrôles de la page Docs affiche exactement les 8 lignes, sans section « properties » ni « methods » ni propriété interne', async () => {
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
    expect(await codeDeLaPageDocs(page, PLAYGROUND)).toBe('<mat-icon matBadge="4" aria-hidden="false" aria-label="Messages">mail</mat-icon>');
  }, T);
});

// ============================================================================================
// Critère 5 : forme exacte du code du Playground
// ============================================================================================
const ICONE = (attrs: string): string => `<mat-icon matBadge="4"${attrs} aria-hidden="false" aria-label="Messages">mail</mat-icon>`;
const BOUTON = (attrs: string): string => `<button matButton="tonal" matBadge="4"${attrs} aria-label="Messages">Messages</button>`;
const TOUT = { content: '99+', color: 'info', size: 'large', position: 'below before', overlap: false, state: 'disabled' };

type Cas = [string, Record<string, unknown>, string, string[]?];

const CAS: Cas[] = [
  ['défauts', {}, ICONE('')],
  ["color: 'secondary'", { color: 'secondary' }, ICONE(' class="secondary"')],
  ["size: 'small'", { size: 'small' }, ICONE(' matBadgeSize="small"')],
  ["position: 'below before'", { position: 'below before' }, ICONE(' matBadgePosition="below before"')],
  ['overlap: false', { overlap: false }, ICONE(' matBadgeOverlap="false"')],
  ["state: 'disabled'", { state: 'disabled' }, ICONE(' matBadgeDisabled')],
  ["state: 'hidden'", { state: 'hidden' }, ICONE(' matBadgeHidden="true"')],
  [
    "content: '99+', color: 'info', size: 'large', position: 'below before', overlap: false, state: 'disabled'",
    TOUT,
    '<mat-icon matBadge="99+" class="info" matBadgeSize="large" matBadgePosition="below before" matBadgeOverlap="false" matBadgeDisabled aria-hidden="false" aria-label="Messages">mail</mat-icon>',
  ],
  ["host: 'button'", { host: 'button' }, BOUTON('')],
  [
    "host: 'button', puis tous les autres réglages",
    { host: 'button', ...TOUT },
    '<button matButton="tonal" matBadge="99+" class="info" matBadgeSize="large" matBadgePosition="below before" matBadgeOverlap="false" matBadgeDisabled aria-label="Messages">Messages</button>',
  ],
  ["host: 'button', state: 'hidden'", { host: 'button', state: 'hidden' }, BOUTON(' matBadgeHidden="true"')],
  ["host: 'button', content: '{{1+1}}'", { host: 'button', content: '{{1+1}}' }, '<button matButton="tonal" matBadge="{ {1+1}}" aria-label="Messages">Messages</button>'],
  ["description: 'Dont 1 non lu'", { description: 'Dont 1 non lu' }, ICONE(' matBadgeDescription="Dont 1 non lu"')],
  ["host: 'button', description: 'Dont 1 non lu'", { host: 'button', description: 'Dont 1 non lu' }, BOUTON(' matBadgeDescription="Dont 1 non lu"')],
  [
    "host: 'button', state: 'disabled', description: 'Dont 1 non lu'",
    { host: 'button', state: 'disabled', description: 'Dont 1 non lu' },
    BOUTON(' matBadgeDisabled matBadgeDescription="Dont 1 non lu"'),
  ],
  [
    "description: 'Tom & Jerry <b> \"x\"'",
    { description: 'Tom & Jerry <b> "x"' },
    ICONE(' matBadgeDescription="Tom &amp; Jerry &lt;b&gt; &quot;x&quot;"'),
  ],
  ["description: '{{1+1}}'", { description: '{{1+1}}' }, ICONE(' matBadgeDescription="{ {1+1}}"')],
  ["content: ''", { content: '' }, '<mat-icon matBadge="" aria-hidden="false" aria-label="Messages">mail</mat-icon>'],
  [
    "content: 'Tom & Jerry <b> \"x\"'",
    { content: 'Tom & Jerry <b> "x"' },
    '<mat-icon matBadge="Tom &amp; Jerry &lt;b&gt; &quot;x&quot;" aria-hidden="false" aria-label="Messages">mail</mat-icon>',
  ],
  ["content: '{{1+1}}'", { content: '{{1+1}}' }, '<mat-icon matBadge="{ {1+1}}" aria-hidden="false" aria-label="Messages">mail</mat-icon>'],
  ["content: '{{{1+1}}}'", { content: '{{{1+1}}}' }, '<mat-icon matBadge="{ { {1+1}}}" aria-hidden="false" aria-label="Messages">mail</mat-icon>'],
  ["content: '{a} @if }}'", { content: '{a} @if }}' }, '<mat-icon matBadge="{a} @if }}" aria-hidden="false" aria-label="Messages">mail</mat-icon>'],
  // Cas d'une même ligne sans réglage : un arg absent vaut son défaut (jamais class="undefined").
  ['args vides ({ args: {} }) : la ligne des défauts', {}, ICONE(''), [...CONTROLES]],
  ["color absent : aucune classe", {}, ICONE(''), ['color']],
  ["color: 'error' : jamais d'attribut class", { color: 'error' }, ICONE('')],
  ["size: 'medium' : jamais matBadgeSize", { size: 'medium' }, ICONE('')],
  ["position: 'above after' : jamais matBadgePosition", { position: 'above after' }, ICONE('')],
  ['overlap: true : jamais matBadgeOverlap', { overlap: true }, ICONE('')],
  ["state: 'enabled' : jamais d'attribut d'état", { state: 'enabled' }, ICONE('')],
  ["host: 'icon' : jamais matButton", { host: 'icon' }, ICONE('')],
  ["description: '' : jamais matBadgeDescription", { description: '' }, ICONE('')],
  ['liste blanche : color: \'x" onclick="y\'', { color: 'x" onclick="y' }, ICONE('')],
  ["liste blanche : color: 'Secondary'", { color: 'Secondary' }, ICONE('')],
  ["liste blanche : color: 'primary secondary'", { color: 'primary secondary' }, ICONE('')],
];

describe.skipIf(!avecChrome)(titre('AC5 : transform du Playground, forme exacte'), () => {
  it.each(CAS)('AC5 — %s', async (_nom, args, attendu, absents) => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    expect(await transformer(page, args, absents)).toBe(attendu);
  }, T);

  it('AC5 — une seule ligne, jamais « {{ », pour chaque couleur, chaque hôte et les contenus à accolades', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    for (const host of ['icon', 'button']) {
      for (const color of COULEURS) {
        const code = (await transformer(page, { host, color })) as string;
        expect(code.split('\n'), `${host} ${color}`).toHaveLength(1);
        expect(code).not.toContain('{{');
        if (color !== 'error') expect(code).toContain(` class="${color}"`);
        else expect(code).not.toContain('class=');
      }
      for (const texte of ['{{1+1}}', '{{{1+1}}}', '{a} @if }}', '{{ x', '}}{{']) {
        for (const cle of ['content', 'description']) {
          const code = (await transformer(page, { host, [cle]: texte })) as string;
          expect(code.split('\n'), `${host} ${cle} ${texte}`).toHaveLength(1);
          expect(code, `${host} ${cle} ${texte}`).not.toContain('{{');
        }
      }
    }
  }, T);

  it('AC5 — host button : matButton="tonal" en premier attribut, aria-label="Messages" en dernier, jamais aria-hidden ; host icon : aria-hidden="false" puis aria-label', async () => {
    const { page } = await banc.ouvrir(PLAYGROUND);
    const bouton = (await transformer(page, { host: 'button', ...TOUT, description: 'Dont 1 non lu' })) as string;
    expect(bouton.startsWith('<button matButton="tonal" ')).toBe(true);
    expect(bouton.endsWith(' aria-label="Messages">Messages</button>')).toBe(true);
    expect(bouton).not.toContain('aria-hidden');
    const icone = (await transformer(page, { host: 'icon', ...TOUT, description: 'Dont 1 non lu' })) as string;
    expect(icone.startsWith('<mat-icon matBadge="99+"')).toBe(true);
    expect(icone.endsWith(' aria-hidden="false" aria-label="Messages">mail</mat-icon>')).toBe(true);
    expect(icone).not.toContain('matButton');
  }, T);
});
