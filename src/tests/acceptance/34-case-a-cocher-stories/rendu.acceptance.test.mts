// Spec #34 : stories de la case à cocher, critères vérifiés dans le Storybook construit
// (`storybook-static/`, servi en HTTP local) avec Chrome piloté par puppeteer-core :
// 4 (preview et page Docs), 5 (transform), 6, 7, 8 (page Docs + outils d'IA), 9 à 12, 14 (axe-core),
// 15 (page Introduction).
//
// Critère 5 : le `transform` du Playground est appelé DANS la preview construite, depuis le store de
// Storybook (`__STORYBOOK_PREVIEW__.storyStoreValue.loadStory`), avec les args du cas fusionnés aux
// args initiaux. Pourquoi cette voie : importer le fichier de stories dans Node demanderait le
// compilateur Angular et `../preview` (feuilles de styles comprises), et `&`, `<`, `"`, `{` sont
// refusés dans les args d'URL. Le test ne connaît que le contrat public `parameters.docs.source.transform`,
// pas le nom ni la forme de la fonction du fichier. La page Docs (« Show code ») contrôle en plus les défauts.
//
// Critères 9 à 11 : « la fonction play vérifie… » se contrôle par ce que fait la story, pas par son
// texte : les gestes reçus par la page, et les assertions de `storybook/test` publiées par
// l'instrumentation de Storybook (celle du panneau Interactions, activée par `instrument=true`).
//
// Sans Chrome : tests de rendu « skipped » avec la raison ; ceux du critère 8 côté outils d'IA
// tournent quand même.
import type { Browser, Page } from 'puppeteer-core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  CHROME,
  CONTROLES,
  DEFAUTS,
  DOCS,
  type NomStory,
  type OptionsStory,
  RAISON_SANS_CHROME,
  STORIES,
  type Serveur,
  assurerStorybookConstruit,
  attendue,
  bilanFin,
  cases,
  centre,
  changerArgs,
  deroule,
  etapeManquante,
  etats,
  executer,
  exigerDansIndex,
  lancerChrome,
  ouvrirStory,
  scriptAxe,
  servirStatique,
} from './outils.mts';

const avecChrome = !!CHROME;
const titre = (t: string) => `Spec #34 — ${t}${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`;
const PLAYGROUND = STORIES.Playground;
type StoryHorsPlayground = Exclude<NomStory, 'Playground'>;

let serveur: Serveur | undefined;
let navigateur: Browser | undefined;
let pages: Page[] = [];

beforeAll(async () => {
  assurerStorybookConstruit();
  if (!avecChrome) return;
  serveur = await servirStatique();
  navigateur = await lancerChrome();
}, 1_200_000);

afterEach(async () => {
  await Promise.all(pages.map((p) => p.close().catch(() => undefined)));
  pages = [];
});

afterAll(async () => {
  await navigateur?.close();
  await serveur?.fermer();
});

function outils(): { navigateur: Browser; base: string } {
  if (!navigateur || !serveur) throw new Error('navigateur non démarré');
  return { navigateur, base: serveur.url };
}

/** Ouvre une story (Design system clair par défaut) ; la page est fermée en fin de test. */
async function ouvrir(nom: NomStory, options: OptionsStory = {}) {
  const { navigateur, base } = outils();
  const r = await ouvrirStory(navigateur, base, STORIES[nom], options);
  pages.push(r.page);
  return r;
}

/** Ouvre la page Docs de la case à cocher. */
async function ouvrirDocs(): Promise<Page> {
  exigerDansIndex(DOCS);
  const { navigateur, base } = outils();
  const page = await navigateur.newPage();
  pages.push(page);
  await page.goto(`${base}/iframe.html?id=${encodeURIComponent(DOCS)}&viewMode=docs&globals=theme:app;scheme:light`, { waitUntil: 'load' });
  return page;
}

/** Story chargée par le store de la preview (args, argTypes, présence d'un play). */
interface StoryDuStore {
  initialArgs: Record<string, unknown>;
  argTypes: Record<string, { control?: { type?: string }; options?: unknown[]; table?: { category?: string } }>;
  aUnPlay: boolean;
}
type Preview = { __STORYBOOK_PREVIEW__: { storyStoreValue: { loadStory(o: { storyId: string }): Promise<Record<string, unknown>> } } };

async function storyDuStore(page: Page, nom: NomStory): Promise<StoryDuStore> {
  return page.evaluate(async (storyId) => {
    const s = await (window as unknown as Preview).__STORYBOOK_PREVIEW__.storyStoreValue.loadStory({ storyId });
    return {
      initialArgs: s['initialArgs'] as Record<string, unknown>,
      argTypes: JSON.parse(JSON.stringify(s['argTypes'])) as StoryDuStore['argTypes'],
      aUnPlay: typeof s['playFunction'] === 'function',
    };
  }, STORIES[nom]);
}

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(titre('AC4 : contrôles du Playground (preview et page Docs)'), () => {
  it('AC4 — argTypes et args du Playground : 8 clés (spec #38 : color), types, options, défauts et category « » attendus', async () => {
    const { page } = await ouvrir('Playground');
    const s = await storyDuStore(page, 'Playground');
    expect(Object.fromEntries(Object.entries(s.argTypes).map(([k, v]) => [k, v.control?.type]))).toEqual({
      checked: 'boolean',
      indeterminate: 'boolean',
      color: 'select',
      state: 'inline-radio',
      labelPosition: 'inline-radio',
      required: 'boolean',
      label: 'text',
      ariaLabel: 'text',
    });
    expect(s.argTypes['state'].options).toEqual(['enabled', 'disabled', 'disabled (focusable)']);
    expect(s.argTypes['labelPosition'].options).toEqual(['after', 'before']);
    expect(s.argTypes['color'].options).toEqual(['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning']);
    expect(s.initialArgs).toEqual({ ...DEFAUTS, color: 'primary' });
    for (const k of ['checked', 'indeterminate', 'color', 'labelPosition', 'required', 'ariaLabel']) {
      expect(s.argTypes[k].table?.category, `${k} : table.category`).toBe('');
    }
  });

  it('AC4 — le tableau de contrôles de la page Docs affiche exactement les 8 lignes (spec #38 : color), sans section ni propriété interne', async () => {
    const page = await ouvrirDocs();
    await page.waitForSelector('.docblock-argstable tbody tr', { timeout: 30_000 });
    const lignes = await page.$$eval('.docblock-argstable', (tables) =>
      [...tables[0].querySelectorAll('tbody tr')].map((tr) => {
        const cellules = tr.querySelectorAll('td');
        return cellules.length > 1 ? (cellules[0].textContent ?? '').replace(/\*$/, '').trim() : `(en-tête) ${(tr.textContent ?? '').trim()}`;
      }),
    );
    expect([...lignes].sort()).toEqual([...CONTROLES].sort());
  });
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(titre('AC5 : code du Playground, forme exacte (transform appelé dans la preview)'), () => {
  /** Appelle `parameters.docs.source.transform('', { args })` du Playground dans la preview. */
  async function transformer(page: Page, args: Partial<typeof DEFAUTS>): Promise<unknown> {
    return page.evaluate(
      async (storyId, cas) => {
        const s = await (window as unknown as Preview).__STORYBOOK_PREVIEW__.storyStoreValue.loadStory({ storyId });
        const transform = (s['parameters'] as { docs?: { source?: { transform?: unknown } } }).docs?.source?.transform;
        if (typeof transform !== 'function') return 'parameters.docs.source.transform absent du Playground';
        const args = { ...(s['initialArgs'] as Record<string, unknown>), ...cas };
        return (transform as (code: string, ctx: unknown) => unknown)('', { ...s, args });
      },
      PLAYGROUND,
      args,
    );
  }

  const CAS: [string, Partial<typeof DEFAUTS>, string][] = [
    ['le transform du Playground renvoie <mat-checkbox>Libellé</mat-checkbox> par défaut', {}, '<mat-checkbox>Libellé</mat-checkbox>'],
    ['checked: true', { checked: true }, '<mat-checkbox checked>Libellé</mat-checkbox>'],
    ['indeterminate: true', { indeterminate: true }, '<mat-checkbox [indeterminate]="true">Libellé</mat-checkbox>'],
    ['required: true', { required: true }, '<mat-checkbox required>Libellé</mat-checkbox>'],
    ["state: 'disabled'", { state: 'disabled' }, '<mat-checkbox disabled>Libellé</mat-checkbox>'],
    ["state: 'disabled (focusable)'", { state: 'disabled (focusable)' }, '<mat-checkbox [disabledInteractive]="true" disabled>Libellé</mat-checkbox>'],
    [
      'tous les attributs, dans l’ordre',
      { checked: true, indeterminate: true, labelPosition: 'before', required: true, state: 'disabled (focusable)', label: 'Conditions' },
      '<mat-checkbox checked [indeterminate]="true" labelPosition="before" required [disabledInteractive]="true" disabled>Conditions</mat-checkbox>',
    ],
    ["label: '' → aria-label", { label: '' }, '<mat-checkbox aria-label="Tout sélectionner" />'],
    ["label: '   ' (espaces) → aria-label", { label: '   ' }, '<mat-checkbox aria-label="Tout sélectionner" />'],
    ["label: '', ariaLabel: '' → nom de repli", { label: '', ariaLabel: '' }, '<mat-checkbox aria-label="Case à cocher" />'],
    ["label: 'Conditions', ariaLabel: 'Autre' → pas d'aria-label", { label: 'Conditions', ariaLabel: 'Autre' }, '<mat-checkbox>Conditions</mat-checkbox>'],
    ["label: 'Tom & Jerry <b>' → échappé", { label: 'Tom & Jerry <b>' }, '<mat-checkbox>Tom &amp; Jerry &lt;b&gt;</mat-checkbox>'],
    ["label: '', ariaLabel: 'Dire \"oui\"' → échappé", { label: '', ariaLabel: 'Dire "oui"' }, '<mat-checkbox aria-label="Dire &quot;oui&quot;" />'],
    ["label: '{a} @if' → échappé", { label: '{a} @if' }, '<mat-checkbox>&#123;a&#125; &#64;if</mat-checkbox>'],
    ["label: '{{1+1}}' → accolades ouvrantes en chaîne interpolée", { label: '{{1+1}}' }, "<mat-checkbox>{{ '{{' }}1+1&#125;&#125;</mat-checkbox>"],
  ];

  it.each(CAS)('AC5 — %s', async (_nom, args, attendu) => {
    const { page } = await ouvrir('Playground');
    expect(await transformer(page, args)).toBe(attendu);
  });

  it("AC5 — labelPosition: 'after' n'écrit jamais d'attribut labelPosition, quels que soient les autres args", async () => {
    const { page } = await ouvrir('Playground');
    expect(await transformer(page, { checked: true, required: true, state: 'disabled' })).toBe('<mat-checkbox checked required disabled>Libellé</mat-checkbox>');
    expect(await transformer(page, { label: '', state: 'disabled (focusable)' })).toBe(
      '<mat-checkbox [disabledInteractive]="true" disabled aria-label="Tout sélectionner" />',
    );
  });

  it('AC5 — « Show code » du Playground sur la page Docs affiche <mat-checkbox>Libellé</mat-checkbox>', async () => {
    expect(await codeDeLaPageDocs('Playground')).toBe('<mat-checkbox>Libellé</mat-checkbox>');
  });
});

/** Code affiché par « Show code » pour une story de la page Docs. */
async function codeDeLaPageDocs(nom: NomStory): Promise<string> {
  const page = await ouvrirDocs();
  const ancre = `[id="anchor--${STORIES[nom]}"]`;
  const bouton = await page.waitForSelector(`${ancre} ::-p-text(Show code)`, { timeout: 30_000 });
  // Clic programmatique : la page Docs (7 stories) se met en page de façon asynchrone, un clic de souris sur un nœud
    // pas encore placé échoue (« Node is either not clickable »).
    await bouton?.evaluate((el) => (el as HTMLElement).click());
  await page.waitForSelector(`${ancre} pre`, { timeout: 10_000 });
  return page.$eval(ancre, (a) => [...a.querySelectorAll('pre')].map((p) => p.textContent ?? '').join('\n').trim());
}

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(titre('AC6 : rendu du Playground conforme aux contrôles'), () => {
  /** Règle les args (sauf pour les défauts) et vérifie que le nouveau rendu se termine sans erreur. */
  async function regler(args: Partial<typeof DEFAUTS>): Promise<Page> {
    const { page, evenements } = await ouvrir('Playground');
    expect(await bilanFin(page, PLAYGROUND, evenements)).toBe('');
    if (Object.keys(args).length) expect(await bilanFin(page, PLAYGROUND, await changerArgs(page, PLAYGROUND, args))).toBe('');
    return page;
  }

  /** Texte visible et `aria-label` de l'hôte `mat-checkbox`, propriété `required` et `aria-label` de l'`<input>`. */
  const hote = (page: Page) =>
    page.$eval('#storybook-root mat-checkbox', (h) => {
      const input = h.querySelector('input');
      return {
        texte: (h as HTMLElement).innerText.trim(),
        ariaLabelHote: h.getAttribute('aria-label'),
        ariaLabelInput: input?.getAttribute('aria-label') ?? null,
        required: input?.required,
      };
    });

  it('AC6 — défauts : une seule case « Libellé », décochée, active, non requise, libellé après', async () => {
    const page = await regler({});
    expect(await cases(page)).toEqual([attendue('Libellé', 'décochée')]);
    expect((await hote(page)).required).toBe(false);
  });

  it.each([
    ['checked: true → cochée', { checked: true }, attendue('Libellé', 'cochée')],
    ['indeterminate: true → indéterminée', { indeterminate: true }, attendue('Libellé', 'indéterminée')],
    ["state: 'disabled' → désactivée", { state: 'disabled' }, attendue('Libellé', 'décochée', { activation: 'désactivée' })],
    ["state: 'disabled (focusable)' → désactivée focalisable", { state: 'disabled (focusable)' }, attendue('Libellé', 'décochée', { activation: 'désactivée focalisable' })],
    ["labelPosition: 'before' → libellé avant", { labelPosition: 'before' }, attendue('Libellé', 'décochée', { libelle: 'avant' })],
  ])('AC6 — %s', async (_nom, args, attendu) => {
    expect(await cases(await regler(args))).toEqual([attendu]);
  });

  it('AC6 — required: true → attribut required, nom « Libellé » et texte visible exactement « Libellé » (pas d’astérisque)', async () => {
    const page = await regler({ required: true });
    expect(await cases(page)).toEqual([attendue('Libellé', 'décochée', { requise: true })]);
    expect((await hote(page)).texte).toBe('Libellé');
  });

  it.each([
    ["label: '' → nommée « Tout sélectionner »", { label: '' }, 'Tout sélectionner'],
    ["label: '', ariaLabel: '' → nommée « Case à cocher »", { label: '', ariaLabel: '' }, 'Case à cocher'],
    ["label: '', ariaLabel: '{{1+1}}' → nommée « {{1+1}} »", { label: '', ariaLabel: '{{1+1}}' }, '{{1+1}}'],
  ])('AC6 — %s, aria-label sur l’<input> et non sur mat-checkbox, sans texte visible', async (_nom, args, nom) => {
    const page = await regler(args);
    expect(await cases(page)).toEqual([attendue(nom, 'décochée', { libelle: 'aucun' })]);
    expect(await hote(page)).toEqual({ texte: '', ariaLabelHote: null, ariaLabelInput: nom, required: false });
  });

  it.each(['Tom & Jerry <b>', '{{1+1}}'])('AC6 — label: « %s » → texte visible identique à la saisie, aucun élément <b>', async (label) => {
    const page = await regler({ label });
    expect(await cases(page)).toEqual([attendue(label, 'décochée')]);
    expect((await hote(page)).texte).toBe(label);
    expect(await page.$$eval('#storybook-root b', (b) => b.length)).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(titre('AC7 : stories calquées sur le catalogue, rendu'), () => {
  it('AC7 — States, état initial (page Docs, sans play) : « Décochée », « Cochée », « Indéterminée »', async () => {
    const page = await ouvrirDocs();
    const racine = `[id="anchor--${STORIES.States}"]`;
    await page.waitForSelector(`${racine} mat-checkbox input`, { timeout: 30_000 });
    expect(await cases(page, racine)).toEqual([
      attendue('Décochée', 'décochée'),
      attendue('Cochée', 'cochée'),
      attendue('Indéterminée', 'indéterminée'),
    ]);
  });

  it('AC7 — Disabled : « Décochée », « Cochée », « Indéterminée », toutes désactivées', async () => {
    const { page } = await ouvrir('Disabled');
    expect(await cases(page)).toEqual([
      attendue('Décochée', 'décochée', { activation: 'désactivée' }),
      attendue('Cochée', 'cochée', { activation: 'désactivée' }),
      attendue('Indéterminée', 'indéterminée', { activation: 'désactivée' }),
    ]);
  });

  it('AC7 — Variants : « Libellé avant » (libellé avant), « J’accepte les conditions » (required)', async () => {
    const { page } = await ouvrir('Variants');
    expect(await cases(page)).toEqual([
      attendue('Libellé avant', 'décochée', { libelle: 'avant' }),
      attendue('J’accepte les conditions', 'décochée', { requise: true }),
    ]);
  });

  it('AC7 — Options : « Désactivée, focalisable » (désactivée focalisable), « Sans effet d’ondulation » (active)', async () => {
    const { page } = await ouvrir('Options');
    expect(await cases(page)).toEqual([
      attendue('Désactivée, focalisable', 'décochée', { activation: 'désactivée focalisable' }),
      attendue('Sans effet d’ondulation', 'décochée'),
    ]);
  });

  it('AC7 — Options : bouton de souris enfoncé, aucune ondulation sur « Sans effet d’ondulation » ; une sur « Décochée » de States', async () => {
    const ondulations = async (nom: NomStory, rang: number) => {
      const { page } = await ouvrir(nom);
      const { x, y } = await centre(page, rang);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await new Promise((r) => setTimeout(r, 100));
      const n = await page.$$eval('#storybook-root mat-checkbox', (h, i) => h[i].querySelectorAll('.mat-ripple-element').length, rang);
      await page.mouse.up();
      return n;
    };
    expect(await ondulations('Options', 1)).toBe(0);
    expect(await ondulations('States', 0), 'témoin : une case ordinaire ondule').toBeGreaterThan(0);
  });

  it('AC7 — Nested : « Tout sélectionner » indéterminée, « Premier » cochée, « Second » décochée', async () => {
    const { page } = await ouvrir('Nested');
    expect(await cases(page)).toEqual([
      attendue('Tout sélectionner', 'indéterminée'),
      attendue('Premier', 'cochée'),
      attendue('Second', 'décochée'),
    ]);
  });

  it('AC7 — Nested : parent hors liste et avant un unique <ul> de 2 <li>, sans puce, retrait de 32 px (± 1 px)', async () => {
    const { page } = await ouvrir('Nested');
    const s = await page.evaluate(() => {
      const entrees = [...document.querySelectorAll('#storybook-root input[type="checkbox"]')];
      const listes = [...document.querySelectorAll('#storybook-root ul')];
      const [ul] = listes;
      return {
        listes: listes.length,
        parentDansUneListe: !!entrees[0]?.closest('ul, ol, li, [role="list"]'),
        parentAvantLaListe: !!ul && !!(entrees[0].compareDocumentPosition(ul) & Node.DOCUMENT_POSITION_FOLLOWING),
        enfants: [...(ul?.children ?? [])].map((li) => `${li.tagName} ${[...li.querySelectorAll('mat-checkbox')].map((c) => c.textContent?.trim()).join('+')}`),
        puce: ul ? getComputedStyle(ul).listStyleType : '',
        retrait: (entrees[1]?.getBoundingClientRect().left ?? NaN) - (entrees[0]?.getBoundingClientRect().left ?? NaN),
      };
    });
    expect(s).toMatchObject({ listes: 1, parentDansUneListe: false, parentAvantLaListe: true, enfants: ['LI Premier', 'LI Second'], puce: 'none' });
    expect(Math.abs(s.retrait - 32), `retrait mesuré : ${s.retrait} px`).toBeLessThanOrEqual(1);
  });

  it('AC7 — Nested : un clic sur « Tout sélectionner » la coche sans changer « Premier » ni « Second »', async () => {
    const { page } = await ouvrir('Nested');
    const { x, y } = await centre(page, 0);
    await page.mouse.click(x, y);
    expect(await etats(page)).toEqual(['Tout sélectionner : cochée', 'Premier : cochée', 'Second : décochée']);
  });
});

// ---------------------------------------------------------------------------------------------
const CODES: Record<StoryHorsPlayground, string> = {
  States: `<mat-checkbox>Décochée</mat-checkbox>
<mat-checkbox checked>Cochée</mat-checkbox>
<mat-checkbox [indeterminate]="true">Indéterminée</mat-checkbox>`,
  Disabled: `<mat-checkbox disabled>Décochée</mat-checkbox>
<mat-checkbox checked disabled>Cochée</mat-checkbox>
<mat-checkbox [indeterminate]="true" disabled>Indéterminée</mat-checkbox>`,
  Variants: `<mat-checkbox labelPosition="before">Libellé avant</mat-checkbox>
<mat-checkbox required>J’accepte les conditions</mat-checkbox>`,
  Options: `<mat-checkbox [disabledInteractive]="true" disabled>Désactivée, focalisable</mat-checkbox>
<mat-checkbox [disableRipple]="true">Sans effet d’ondulation</mat-checkbox>`,
  Nested: `<mat-checkbox [indeterminate]="true">Tout sélectionner</mat-checkbox>
<ul>
  <li><mat-checkbox checked>Premier</mat-checkbox></li>
  <li><mat-checkbox>Second</mat-checkbox></li>
</ul>`,
};
const NOMS_CODES = Object.keys(CODES) as StoryHorsPlayground[];

// L'égalité stricte exclut aussi `NgComponentOutlet`, `<div` et `style="`.
describe('Spec #34 — AC8 : code d’intégration des 5 stories, outils d’IA (npx storybook tools docs show-story)', () => {
  it.each(NOMS_CODES)('AC8 — %s : show-story renvoie exactement les lignes attendues', (nom) => {
    exigerDansIndex(STORIES[nom]);
    const r = executer('npx', ['storybook', 'tools', 'docs', 'show-story', '--storyId', STORIES[nom]], 180_000);
    expect(r.code, r.sortie.slice(-2000)).toBe(0);
    const bloc = /```[^\n]*\n([\s\S]*?)\n?```/.exec(r.sortie);
    expect(bloc, `aucun bloc de code dans la sortie :\n${r.sortie.slice(-2000)}`).not.toBeNull();
    expect(bloc?.[1]).toBe(CODES[nom]);
  }, 200_000);
});

describe.skipIf(!avecChrome)(titre('AC8 : code d’intégration des 5 stories, « Show code » de la page Docs'), () => {
  it.each(NOMS_CODES)('AC8 — %s : « Show code » affiche exactement les lignes attendues', async (nom) => {
    expect(await codeDeLaPageDocs(nom)).toBe(CODES[nom]);
  });
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(titre('AC9 à AC12 : fonctions play'), () => {
  const GESTE = /^(clic|click\(\)|touche) /;

  /** Ouvre la story et vérifie qu'elle a un play et se termine sans erreur. */
  async function jouer(nom: NomStory): Promise<Page> {
    const { page, evenements } = await ouvrir(nom);
    expect(await bilanFin(page, STORIES[nom], evenements)).toBe('');
    expect((await storyDuStore(page, nom)).aUnPlay, `${nom} sans play`).toBe(true);
    return page;
  }

  /** Déroulé du play (gestes et assertions), story ouverte avec l'instrumentation. */
  async function derouler(nom: NomStory): Promise<string[]> {
    const { page, evenements } = await ouvrir(nom, { instrumenter: true });
    expect(await bilanFin(page, STORIES[nom], evenements)).toBe('');
    return deroule(evenements);
  }

  it('AC9 — States : le play vérifie clic puis Espace sur « Décochée », clic sur « Indéterminée » (waitFor), « Cochée » cochée au début et à la fin', async () => {
    const trace = await derouler('States');
    expect(
      etapeManquante(trace, ['Décochée not.toBeChecked()', 'clic Décochée', 'Décochée toBeChecked()', 'touche Espace Décochée', 'Décochée not.toBeChecked()']),
    ).toBe('');
    expect(etapeManquante(trace, ['Indéterminée toHaveAttribute("aria-checked","mixed")', 'clic Indéterminée', 'waitFor()'])).toBe('');
    expect(etapeManquante(trace, ['Indéterminée not.toBeChecked()', 'clic Indéterminée', 'Indéterminée toBeChecked()'])).toBe('');
    expect(etapeManquante(trace, ['clic Indéterminée', 'Indéterminée not.toHaveAttribute("aria-checked")'])).toBe('');
    const premierGeste = trace.findIndex((t) => GESTE.test(t));
    const dernierGeste = trace.findLastIndex((t) => GESTE.test(t));
    expect(etapeManquante(trace.slice(0, premierGeste), ['Cochée toBeChecked()']), 'avant le premier geste').toBe('');
    expect(etapeManquante(trace.slice(dernierGeste), ['Cochée toBeChecked()']), 'après le dernier geste').toBe('');
  });

  it('AC9 — States : terminée sans erreur ; état final « Décochée » décochée, « Cochée » cochée, « Indéterminée » cochée', async () => {
    const page = await jouer('States');
    expect(await cases(page)).toEqual([attendue('Décochée', 'décochée'), attendue('Cochée', 'cochée'), attendue('Indéterminée', 'cochée')]);
  });

  it('AC9 — contre-épreuve hors play : Espace réelle coche « Décochée », Entrée la laisse cochée', async () => {
    const page = await jouer('States');
    await page.$eval('#storybook-root input[type="checkbox"]', (el) => (el as HTMLInputElement).focus());
    await page.keyboard.press('Space');
    expect((await etats(page))[0]).toBe('Décochée : cochée');
    await page.keyboard.press('Enter');
    expect((await etats(page))[0]).toBe('Décochée : cochée');
  });

  it('AC10 — Disabled : le play vérifie 3 cases désactivées, inchangées après click() natif, sans focus après une tabulation depuis <body>', async () => {
    const trace = await derouler('Disabled');
    const inchangees: Record<string, string> = {
      Décochée: 'Décochée not.toBeChecked()',
      Cochée: 'Cochée toBeChecked()',
      Indéterminée: 'Indéterminée toHaveAttribute("aria-checked","mixed")',
    };
    for (const [nom, inchangee] of Object.entries(inchangees)) {
      expect(etapeManquante(trace, [`${nom} toBeDisabled()`])).toBe('');
      expect(etapeManquante(trace, [`click() ${nom}`, inchangee])).toBe('');
      // `expect(case).not.toHaveFocus()` ou `expect(document.activeElement).not.toBe(case)`.
      expect(etapeManquante(trace, ['touche Tab <body>', new RegExp(`^${nom} not\\.toHaveFocus\\(\\)$| not\\.toBe\\(${nom}\\)$`)])).toBe('');
    }
  });

  it('AC10 — Disabled : terminée sans erreur ; contre-épreuve hors play : un clic réel de souris ne change aucun état', async () => {
    const page = await jouer('Disabled');
    const attendus = ['Décochée : décochée', 'Cochée : cochée', 'Indéterminée : indéterminée'];
    expect(await etats(page)).toEqual(attendus);
    for (const rang of [0, 1, 2]) {
      const { x, y } = await centre(page, rang);
      await page.mouse.click(x, y);
    }
    expect(await etats(page)).toEqual(attendus);
  });

  it('AC11 — Options : le play vérifie que Tab depuis <body> focalise « Désactivée, focalisable », qui reste non cochée après Espace puis clic', async () => {
    const trace = await derouler('Options');
    const nom = 'Désactivée, focalisable';
    expect(
      etapeManquante(trace, [
        'touche Tab <body>',
        // `expect(case).toHaveFocus()` ou `expect(document.activeElement).toBe(case)`.
        new RegExp(`^${nom} toHaveFocus\\(\\)$| toBe\\(${nom}\\)$`),
        `touche Espace ${nom}`,
        `${nom} not.toBeChecked()`,
        `clic ${nom}`,
        `${nom} not.toBeChecked()`,
      ]),
    ).toBe('');
    expect(etapeManquante(trace, [`${nom} toHaveAttribute("aria-disabled","true")`])).toBe('');
    expect(etapeManquante(trace, [`${nom} not.toHaveAttribute("disabled")`])).toBe('');
  });

  it('AC11 — Options : terminée sans erreur, « Désactivée, focalisable » toujours décochée et désactivée focalisable', async () => {
    const page = await jouer('Options');
    expect((await cases(page))[0]).toEqual(attendue('Désactivée, focalisable', 'décochée', { activation: 'désactivée focalisable' }));
  });

  it.each(['Playground', 'Variants', 'Nested'] as NomStory[])('AC12 — %s : pas de play, et la story se termine sans erreur', async (nom) => {
    const { page, evenements } = await ouvrir(nom);
    expect(await bilanFin(page, STORIES[nom], evenements)).toBe('');
    expect((await storyDuStore(page, nom)).aUnPlay).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
const ANALYSES = (Object.keys(STORIES) as NomStory[]).flatMap((nom) => (['light', 'dark'] as const).map((scheme) => [nom, scheme] as const));

describe.skipIf(!avecChrome)(titre('AC14 : axe sans violation, Design system clair et sombre'), () => {
  it.each(ANALYSES)('AC14 — %s, scheme %s : 0 violation axe sur #storybook-root, <html> porte theme-app et scheme-*', async (nom, scheme) => {
    const { page, evenements } = await ouvrir(nom, { scheme });
    expect(await bilanFin(page, STORIES[nom], evenements)).toBe('');
    await page.addScriptTag({ content: scriptAxe() });
    const r = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run(ctx: string): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }> } }).axe;
      const { violations } = await axe.run('#storybook-root');
      return {
        classes: [...document.documentElement.classList],
        violations: violations.map((v) => `${v.id} : ${v.nodes.map((n) => JSON.stringify(n.target)).join(', ')}`),
      };
    });
    expect(r.classes).toEqual(expect.arrayContaining(['theme-app', `scheme-${scheme}`]));
    expect(r.violations).toEqual([]);
  }, 90_000);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(titre('AC15 : carte « Case à cocher » de l’Introduction'), () => {
  it('AC15 — la carte est un lien vers ?path=/docs/formulaires-case-à-cocher--docs, badge « Stories », « Formulaires » : 2 / 10 avec stories', async () => {
    const { navigateur, base } = outils();
    const page = await navigateur.newPage();
    pages.push(page);
    await page.goto(`${base}/iframe.html?id=introduction--docs&viewMode=docs`, { waitUntil: 'load' });
    await page.waitForSelector('.intro-card', { timeout: 30_000 });
    const r = await page.evaluate(() => {
      const carte = [...document.querySelectorAll('.intro-card')].find((c) => c.querySelector('strong')?.textContent?.trim() === 'Case à cocher');
      const section = [...document.querySelectorAll('.intro-cat')].find((s) => s.querySelector('h2')?.textContent?.trim() === 'Formulaires');
      return {
        balise: carte?.tagName.toLowerCase(),
        href: decodeURIComponent(carte?.getAttribute('href') ?? ''),
        badge: carte?.querySelector('.intro-badge')?.textContent?.trim(),
        compteur: section?.querySelector('.intro-cat-count')?.textContent?.replace(/\s+/g, ' ').trim(),
      };
    });
    expect(r).toEqual({
      balise: 'a',
      href: expect.stringMatching(/\?path=\/docs\/formulaires-case-à-cocher--docs$/),
      badge: 'Stories',
      compteur: '2 / 10 avec stories',
    });
  });
});
