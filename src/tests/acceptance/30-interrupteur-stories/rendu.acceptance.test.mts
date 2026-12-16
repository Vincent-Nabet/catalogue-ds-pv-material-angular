// Spec #30 : stories de l'interrupteur, critères vérifiés dans le Storybook construit
// (`storybook-static/`, servi en HTTP local) avec Chrome piloté par puppeteer-core :
// 4 (store et tableau de la page Docs), 5 (transform), 6, 7, 8 (page Docs + outils d'IA), 9 à 13,
// 15 (axe-core), 16 (page Introduction).
//
// Critère 5 : le `transform` du Playground est appelé DANS la preview, depuis le store de
// Storybook (`__STORYBOOK_PREVIEW__.storyStoreValue.loadStory`), avec les args du cas fusionnés aux
// args initiaux : c'est la voie la plus robuste (pas de saisie dans les contrôles, et les cas
// d'échappement `&`, `<`, `"` sont refusés par les args d'URL). La page Docs (« Show code ») est
// contrôlée en plus pour les args par défaut.
// Critère 8 : `npx storybook tools docs show-story --storyId <id>` (fonctionne sans serveur, lit
// les fichiers de stories) et « Show code » de la page Docs construite (bouton de chaque story).
// Sans Chrome : tests de rendu « skipped » avec la raison ; ceux du critère 8 côté outils d'IA
// tournent quand même.
import type { Browser, Page } from 'puppeteer-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  CHROME,
  RAISON_SANS_CHROME,
  STORIES,
  type NomStory,
  type Serveur,
  assurerStorybookConstruit,
  attendreFin,
  bilanFin,
  changerArgs,
  evenements,
  exigerDansIndex,
  executer,
  interrupteurs,
  lancerChrome,
  ouvrirStory,
  scriptAxe,
  servirStatique,
} from './outils.mts';

const avecChrome = !!CHROME;
const PLAYGROUND = STORIES.Playground;

let serveur: Serveur | undefined;
let navigateur: Browser | undefined;
const pages: Page[] = [];

beforeAll(async () => {
  assurerStorybookConstruit();
  if (!avecChrome) return;
  serveur = await servirStatique();
  navigateur = await lancerChrome();
}, 1_200_000);

afterAll(async () => {
  await navigateur?.close();
  await serveur?.fermer();
});

/** Ouvre une story (Design system, clair par défaut) ; la page est fermée en fin de fichier. */
async function ouvrir(id: string, options: { scheme?: 'light' | 'dark'; args?: string } = {}) {
  if (!navigateur || !serveur) throw new Error('navigateur non démarré');
  const r = await ouvrirStory(navigateur, serveur.url, id, options);
  pages.push(r.page);
  return r;
}

afterAll(async () => {
  await Promise.all(pages.map((p) => p.close().catch(() => undefined)));
});

/** Story chargée par le store de la preview (args, argTypes, paramètres, play). */
interface StoryDuStore {
  initialArgs: Record<string, unknown>;
  argTypes: Record<string, { control?: { type?: string }; options?: unknown[]; table?: { category?: string }; description?: string }>;
  layout: unknown;
  aUnPlay: boolean;
}

async function storyDuStore(page: Page, id: string): Promise<StoryDuStore> {
  return page.evaluate(async (storyId) => {
    const preview = (window as unknown as { __STORYBOOK_PREVIEW__: { storyStoreValue: { loadStory(o: { storyId: string }): Promise<Record<string, unknown>> } } })
      .__STORYBOOK_PREVIEW__;
    const s = await preview.storyStoreValue.loadStory({ storyId });
    const parametres = s['parameters'] as Record<string, unknown>;
    return {
      initialArgs: s['initialArgs'] as Record<string, unknown>,
      argTypes: JSON.parse(JSON.stringify(s['argTypes'])) as StoryDuStore['argTypes'],
      layout: parametres['layout'],
      aUnPlay: typeof s['playFunction'] === 'function',
    };
  }, id);
}

/** Appelle `parameters.docs.source.transform('', { args })` du Playground dans la preview. */
async function transformer(page: Page, args: Record<string, unknown>): Promise<unknown> {
  return page.evaluate(
    async (storyId, cas) => {
      const preview = (window as unknown as { __STORYBOOK_PREVIEW__: { storyStoreValue: { loadStory(o: { storyId: string }): Promise<Record<string, unknown>> } } })
        .__STORYBOOK_PREVIEW__;
      const s = await preview.storyStoreValue.loadStory({ storyId });
      const docs = (s['parameters'] as { docs?: { source?: { transform?: unknown } } }).docs;
      const transform = docs?.source?.transform;
      if (typeof transform !== 'function') return { erreur: 'parameters.docs.source.transform absent du Playground' };
      const args = { ...(s['initialArgs'] as Record<string, unknown>), ...cas };
      return (transform as (code: string, ctx: unknown) => unknown)('', { args, initialArgs: s['initialArgs'], id: storyId, parameters: s['parameters'] });
    },
    PLAYGROUND,
    args,
  );
}

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(`Spec #30 — AC4 : contrôles du Playground (preview et page Docs)${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  it('AC4 — argTypes du Playground : exactement les 8 clés (spec #38 : color), types, options, défauts et category « » attendus', async () => {
    const { page } = await ouvrir(PLAYGROUND);
    const s = await storyDuStore(page, PLAYGROUND);
    expect(Object.keys(s.argTypes).sort()).toEqual(['ariaLabel', 'checked', 'color', 'fullWidth', 'hideIcon', 'label', 'labelPosition', 'state']);
    const types = Object.fromEntries(Object.entries(s.argTypes).map(([k, v]) => [k, v.control?.type]));
    expect(types).toEqual({
      checked: 'boolean',
      color: 'select',
      state: 'inline-radio',
      hideIcon: 'boolean',
      labelPosition: 'inline-radio',
      fullWidth: 'boolean',
      label: 'text',
      ariaLabel: 'text',
    });
    expect(s.argTypes['state'].options).toEqual(['enabled', 'disabled', 'disabled (focusable)']);
    expect(s.argTypes['labelPosition'].options).toEqual(['after', 'before']);
    expect(s.argTypes['color'].options).toEqual(['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning']);
    expect(s.initialArgs).toEqual({
      checked: false,
      color: 'primary',
      state: 'enabled',
      hideIcon: false,
      labelPosition: 'after',
      fullWidth: false,
      label: 'Libellé',
      ariaLabel: 'Mode avion',
    });
    for (const k of ['checked', 'color', 'hideIcon', 'labelPosition', 'fullWidth', 'ariaLabel']) {
      expect(s.argTypes[k].table?.category, `${k} : table.category`).toBe('');
    }
    expect(s.argTypes['label'].description ?? '', 'description de label').toMatch(/visible/i);
  });

  it('AC4 — le tableau de contrôles de la page Docs n’affiche que les 8 contrôles (spec #38 : color)', async () => {
    exigerDansIndex('formulaires-interrupteur--docs');
    if (!navigateur || !serveur) throw new Error('navigateur non démarré');
    const page = await navigateur.newPage();
    pages.push(page);
    await page.goto(`${serveur.url}/iframe.html?id=formulaires-interrupteur--docs&viewMode=docs&globals=theme:app;scheme:light`, { waitUntil: 'load' });
    await page.waitForSelector('.docblock-argstable tbody tr', { timeout: 30_000 });
    const lignes = await page.$$eval('.docblock-argstable', (tables) =>
      [...tables[0].querySelectorAll('tbody tr')].map((tr) => {
        const cellules = tr.querySelectorAll('td');
        return cellules.length > 1 ? (cellules[0].textContent ?? '').replace(/\*$/, '').trim() : `(en-tête) ${(tr.textContent ?? '').trim()}`;
      }),
    );
    expect([...lignes].sort()).toEqual(['ariaLabel', 'checked', 'color', 'fullWidth', 'hideIcon', 'label', 'labelPosition', 'state']);
  });
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(`Spec #30 — AC5 : code du Playground, forme exacte (transform appelé dans la preview)${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  // Page ouverte au premier test (et non en beforeAll : avant implémentation, chaque test échoue
  // lui-même sur l'absence de la story au lieu d'être marqué « skipped »).
  let ouverte: Page | undefined;
  const playground = async () => (ouverte ??= (await ouvrir(PLAYGROUND)).page);

  const cas: [string, Record<string, unknown>, string][] = [
    ['défauts', {}, '<mat-slide-toggle>Libellé</mat-slide-toggle>'],
    [
      'checked, hideIcon, before, fullWidth, disabled (focusable), Wi-Fi',
      { checked: true, hideIcon: true, labelPosition: 'before', fullWidth: true, state: 'disabled (focusable)', label: 'Wi-Fi' },
      '<mat-slide-toggle checked hideIcon labelPosition="before" [fullWidth]="true" [disabledInteractive]="true" disabled>Wi-Fi</mat-slide-toggle>',
    ],
    ["state: 'disabled'", { state: 'disabled' }, '<mat-slide-toggle disabled>Libellé</mat-slide-toggle>'],
    ["label: '' (vide)", { label: '' }, '<mat-slide-toggle aria-label="Mode avion" />'],
    ["label: '   ' (que des espaces)", { label: '   ' }, '<mat-slide-toggle aria-label="Mode avion" />'],
    ["label: '', ariaLabel: '' → nom de repli", { label: '', ariaLabel: '' }, '<mat-slide-toggle aria-label="Interrupteur" />'],
    ["label: 'Wi-Fi', ariaLabel: 'Autre' → pas d'aria-label", { label: 'Wi-Fi', ariaLabel: 'Autre' }, '<mat-slide-toggle>Wi-Fi</mat-slide-toggle>'],
    ["label: 'Tom & Jerry <b>' → échappé", { label: 'Tom & Jerry <b>' }, '<mat-slide-toggle>Tom &amp; Jerry &lt;b&gt;</mat-slide-toggle>'],
    ['label vide, ariaLabel: \'Dire "oui"\' → échappé', { label: '', ariaLabel: 'Dire "oui"' }, '<mat-slide-toggle aria-label="Dire &quot;oui&quot;" />'],
  ];

  it.each(cas)('AC5 — %s', async (_nom, args, attendu) => {
    expect(await transformer(await playground(), args)).toBe(attendu);
  });

  it("AC5 — labelPosition: 'after' n'écrit jamais d'attribut labelPosition", async () => {
    const combinaisons: Record<string, unknown>[] = [
      { labelPosition: 'after' },
      { labelPosition: 'after', checked: true, hideIcon: true, fullWidth: true, state: 'disabled' },
      { labelPosition: 'after', label: '', state: 'disabled (focusable)' },
    ];
    for (const args of combinaisons) {
      const code = await transformer(await playground(), args);
      expect(typeof code).toBe('string');
      expect(code as string, JSON.stringify(args)).not.toContain('labelPosition');
    }
  });

  it('AC5 — « Show code » du Playground sur la page Docs affiche <mat-slide-toggle>Libellé</mat-slide-toggle>', async () => {
    const codes = await codesDeLaPageDocs();
    expect(codes[PLAYGROUND]).toBe('<mat-slide-toggle>Libellé</mat-slide-toggle>');
  });
});

/** Code de « Show code » de chaque story de la page Docs (id → texte), mis en cache. */
let cacheCodes: Record<string, string> | undefined;
async function codesDeLaPageDocs(): Promise<Record<string, string>> {
  if (cacheCodes) return cacheCodes;
  exigerDansIndex('formulaires-interrupteur--docs');
  if (!navigateur || !serveur) throw new Error('navigateur non démarré');
  const page = await navigateur.newPage();
  pages.push(page);
  await page.goto(`${serveur.url}/iframe.html?id=formulaires-interrupteur--docs&viewMode=docs&globals=theme:app;scheme:light`, { waitUntil: 'load' });
  const codes: Record<string, string> = {};
  for (const id of Object.values(STORIES)) {
    const bouton = await page.waitForSelector(`#anchor--${id} ::-p-text(Show code)`, { timeout: 30_000 });
    // Clic programmatique : la page Docs (7 stories) se met en page de façon asynchrone, un clic de souris sur un nœud
    // pas encore placé échoue (« Node is either not clickable »).
    await bouton?.evaluate((el) => (el as HTMLElement).click());
    await page.waitForSelector(`#anchor--${id} pre`, { timeout: 10_000 });
    codes[id] = await page.$eval(`#anchor--${id}`, (a) => [...a.querySelectorAll('pre')].map((p) => p.textContent ?? '').join('\n').trim());
  }
  cacheCodes = codes;
  return codes;
}

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(`Spec #30 — AC6 : rendu du Playground conforme aux contrôles${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  it('AC6 — défauts : un seul switch « Libellé », aria-checked="false", ni disabled ni aria-disabled, 2 svg', async () => {
    const { page } = await ouvrir(PLAYGROUND);
    expect(await interrupteurs(page)).toEqual([
      { nom: 'Libellé', checked: 'false', disabled: false, ariaDisabled: null, svg: 2, texte: 'Libellé', texteAvant: false },
    ]);
  });

  it('AC6 — checked:!true → aria-checked="true"', async () => {
    const { page } = await ouvrir(PLAYGROUND, { args: 'checked:!true' });
    const [s] = await interrupteurs(page);
    expect(s?.checked).toBe('true');
  });

  it('AC6 — hideIcon:!true → 0 svg dans le bouton', async () => {
    const { page } = await ouvrir(PLAYGROUND, { args: 'hideIcon:!true' });
    const [s] = await interrupteurs(page);
    expect(s?.svg).toBe(0);
  });

  it('AC6 — labelPosition:before → le texte « Libellé » précède le bouton', async () => {
    const { page } = await ouvrir(PLAYGROUND, { args: 'labelPosition:before' });
    const [s] = await interrupteurs(page);
    expect(s?.nom).toBe('Libellé');
    expect(s?.texteAvant).toBe(true);
  });

  it('AC6 — state:disabled → attribut disabled sur le bouton', async () => {
    const { page } = await ouvrir(PLAYGROUND, { args: 'state:disabled' });
    const [s] = await interrupteurs(page);
    expect(s?.disabled).toBe(true);
  });

  it('AC6 — state « disabled (focusable) » (updateStoryArgs) → pas d’attribut disabled, aria-disabled="true"', async () => {
    const { page } = await ouvrir(PLAYGROUND);
    await changerArgs(page, PLAYGROUND, { state: 'disabled (focusable)' });
    const [s] = await interrupteurs(page);
    expect(s?.disabled).toBe(false);
    expect(s?.ariaDisabled).toBe('true');
  });

  it('AC6 — label: (vide) → nom accessible « Mode avion », aucun texte visible', async () => {
    const { page } = await ouvrir(PLAYGROUND);
    await changerArgs(page, PLAYGROUND, { label: '' });
    const liste = await interrupteurs(page);
    expect(liste).toHaveLength(1);
    expect(liste[0].nom).toBe('Mode avion');
    expect(liste[0].texte).toBe('');
  });

  it('AC6 — fullWidth:!true → largeur de mat-slide-toggle = largeur de #storybook-root (± 1 px), Playground en layout padded', async () => {
    const { page } = await ouvrir(PLAYGROUND, { args: 'fullWidth:!true' });
    expect((await storyDuStore(page, PLAYGROUND)).layout).toBe('padded');
    const largeurs = await page.evaluate(() => ({
      hote: document.querySelector('#storybook-root mat-slide-toggle')?.getBoundingClientRect().width ?? -1,
      racine: document.querySelector('#storybook-root')?.getBoundingClientRect().width ?? -2,
    }));
    expect(Math.abs(largeurs.hote - largeurs.racine), JSON.stringify(largeurs)).toBeLessThanOrEqual(1);
  });

  it('AC6 — label « Tom & Jerry <b> » (updateStoryArgs) → aucun élément <b> dans le rendu', async () => {
    const { page } = await ouvrir(PLAYGROUND);
    await changerArgs(page, PLAYGROUND, { label: 'Tom & Jerry <b>' });
    expect(await page.$$eval('#storybook-root b', (b) => b.length)).toBe(0);
    const [s] = await interrupteurs(page);
    expect(s?.nom).toBe('Tom & Jerry <b>');
  });
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(`Spec #30 — AC7 : stories calquées sur le catalogue, rendu${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  /** Rendu initial : la story est ouverte, ses éventuels `play` exécutés ; on lit les noms et les états initiaux attendus après play. */
  it('AC7 — States : « Désactivé » (false), « Activé » (true) ; après play : les deux à true (critère 9)', async () => {
    const { page } = await ouvrir(STORIES.States);
    const liste = await interrupteurs(page);
    expect(liste.map((s) => s.nom)).toEqual(['Désactivé', 'Activé']);
    expect(liste.map((s) => s.checked)).toEqual(['true', 'true']);
  });

  it('AC7 — Variants : « Sans icône » (true, 0 svg), « Libellé avant » (false, texte avant le bouton)', async () => {
    const { page } = await ouvrir(STORIES.Variants);
    const liste = await interrupteurs(page);
    expect(liste.map((s) => s.nom)).toEqual(['Sans icône', 'Libellé avant']);
    expect(liste.map((s) => s.checked)).toEqual(['true', 'false']);
    expect(liste[0].svg).toBe(0);
    expect(liste[1].texteAvant).toBe(true);
  });

  it('AC7 — Disabled : « Désactivé » (false, disabled), « Activé » (true, disabled)', async () => {
    const { page } = await ouvrir(STORIES.Disabled);
    const liste = await interrupteurs(page);
    expect(liste.map((s) => [s.nom, s.checked, s.disabled])).toEqual([
      ['Désactivé', 'false', true],
      ['Activé', 'true', true],
    ]);
  });

  it('AC7 — Options : 4 interrupteurs dans l’ordre, états et attributs attendus', async () => {
    const { page } = await ouvrir(STORIES.Options);
    const liste = await interrupteurs(page);
    expect(liste.map((s) => s.nom)).toEqual(['Libellé, interrupteur à l’extrémité', 'Mode avion', 'Désactivé, focalisable', 'Sans ondulation']);
    expect(liste.map((s) => s.checked)).toEqual(['false', 'false', 'false', 'false']);
    expect(liste[1].texte, '« Mode avion » sans texte visible').toBe('');
    const nommeParAriaLabel = await page.$$eval('#storybook-root [role="switch"]', (b) => b[1]?.getAttribute('aria-label'));
    expect(nommeParAriaLabel).toBe('Mode avion');
    expect(liste[2].ariaDisabled).toBe('true');
    expect(liste[2].disabled).toBe(false);
  });

  it('AC7 — Options : pleine largeur ≥ 320 px, bouton à gauche (± 1 px), fin du texte du libellé à droite (± 1 px)', async () => {
    const { page } = await ouvrir(STORIES.Options);
    const mesures = await page.evaluate(() => {
      const bouton = document.querySelectorAll('#storybook-root [role="switch"]')[0] as HTMLElement | undefined;
      const hote = bouton?.closest('mat-slide-toggle');
      const label = hote?.querySelector('label');
      const texte = [...(label?.childNodes ?? [])].find((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim());
      if (!bouton || !hote || !texte) return null;
      const range = document.createRange();
      range.selectNodeContents(texte);
      const h = hote.getBoundingClientRect();
      return {
        largeur: h.width,
        ecartGauche: Math.abs(bouton.getBoundingClientRect().left - h.left),
        ecartDroite: Math.abs(range.getBoundingClientRect().right - h.right),
      };
    });
    expect(mesures, 'interrupteur pleine largeur ou texte du libellé introuvable').not.toBeNull();
    expect(mesures?.largeur).toBeGreaterThanOrEqual(320);
    expect(mesures?.ecartGauche).toBeLessThanOrEqual(1);
    expect(mesures?.ecartDroite).toBeLessThanOrEqual(1);
  });

  it('AC7 — SquareShape : « Éteint » (false), « Allumé » (true)', async () => {
    const { page } = await ouvrir(STORIES.SquareShape);
    const liste = await interrupteurs(page);
    expect(liste.map((s) => [s.nom, s.checked])).toEqual([
      ['Éteint', 'false'],
      ['Allumé', 'true'],
    ]);
  });
});

// ---------------------------------------------------------------------------------------------
const LIGNES_CODE: Record<Exclude<NomStory, 'Playground'>, string[]> = {
  States: ['<mat-slide-toggle>Désactivé</mat-slide-toggle>', '<mat-slide-toggle checked>Activé</mat-slide-toggle>'],
  Variants: [
    '<mat-slide-toggle checked hideIcon>Sans icône</mat-slide-toggle>',
    '<mat-slide-toggle labelPosition="before">Libellé avant</mat-slide-toggle>',
  ],
  Disabled: ['<mat-slide-toggle disabled>Désactivé</mat-slide-toggle>', '<mat-slide-toggle checked disabled>Activé</mat-slide-toggle>'],
  Options: [
    '<mat-slide-toggle [fullWidth]="true">Libellé, interrupteur à l’extrémité</mat-slide-toggle>',
    '<mat-slide-toggle aria-label="Mode avion" />',
    '<mat-slide-toggle [disabledInteractive]="true" disabled>Désactivé, focalisable</mat-slide-toggle>',
    '<mat-slide-toggle [disableRipple]="true">Sans ondulation</mat-slide-toggle>',
  ],
  SquareShape: [
    '<mat-slide-toggle class="carre">Éteint</mat-slide-toggle>',
    '<mat-slide-toggle class="carre" checked>Allumé</mat-slide-toggle>',
    "@use '@angular/material' as mat;",
    '@include mat.slide-toggle-overrides((',
    'track-shape: var(--mat-sys-corner-small),',
    'handle-shape: var(--mat-sys-corner-extra-small),',
  ],
};

/** Contrôles communs du critère 8 sur un texte de code. */
function verifierCode(nom: string, code: string, lignes: string[]): void {
  const presentes = code.split('\n').map((l) => l.trim());
  expect(code, `${nom} : NgComponentOutlet`).not.toContain('NgComponentOutlet');
  const absentes = lignes.filter((l) => !presentes.includes(l));
  expect(absentes, `${nom} : lignes absentes du code affiché :\n${code}`).toEqual([]);
  expect(code, `${nom} : style="`).not.toContain('style="');
  expect(code, `${nom} : <div`).not.toContain('<div');
  // Ni taille ni couleur en dur.
  expect(code, `${nom} : taille en dur`).not.toMatch(/\b\d+(?:\.\d+)?(?:px|rem|em)\b/);
  expect(code, `${nom} : couleur en dur`).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
}

describe('Spec #30 — AC8 : code d’intégration des 5 stories, outils d’IA (npx storybook tools docs show-story)', () => {
  it.each(Object.keys(LIGNES_CODE) as Exclude<NomStory, 'Playground'>[])('AC8 — %s : show-story contient les lignes attendues, ni NgComponentOutlet, ni style=", ni <div', (nom) => {
    const r = executer('npx', ['storybook', 'tools', 'docs', 'show-story', '--storyId', STORIES[nom]], 180_000);
    expect(r.code, r.sortie.slice(-2000)).toBe(0);
    const bloc = /```[^\n]*\n([\s\S]*?)```/.exec(r.sortie);
    expect(bloc, `aucun bloc de code dans la sortie :\n${r.sortie.slice(-2000)}`).not.toBeNull();
    verifierCode(nom, bloc?.[1] ?? '', LIGNES_CODE[nom]);
  }, 200_000);
});

describe.skipIf(!avecChrome)(`Spec #30 — AC8 : code d’intégration des 5 stories, « Show code » de la page Docs${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  it.each(Object.keys(LIGNES_CODE) as Exclude<NomStory, 'Playground'>[])('AC8 — %s : « Show code » contient les lignes attendues, ni NgComponentOutlet, ni style=", ni <div', async (nom) => {
    const codes = await codesDeLaPageDocs();
    verifierCode(nom, codes[STORIES[nom]] ?? '', LIGNES_CODE[nom]);
  });
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(`Spec #30 — AC9 à AC12 : fonctions play${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  it('AC9 — States : la story se termine sans erreur et les deux interrupteurs finissent à aria-checked="true"', async () => {
    const { page, evenements: evts } = await ouvrir(STORIES.States);
    expect(await bilanFin(page, STORIES.States, evts)).toBe('');
    expect((await storyDuStore(page, STORIES.States)).aUnPlay, 'States sans play').toBe(true);
    const liste = await interrupteurs(page);
    expect(liste.map((s) => [s.nom, s.checked])).toEqual([
      ['Désactivé', 'true'],
      ['Activé', 'true'],
    ]);
  });

  it('AC10 — Disabled : terminée sans erreur, boutons disabled, états inchangés après clic, aucun focus par tabulation', async () => {
    const { page, evenements: evts } = await ouvrir(STORIES.Disabled);
    expect(await bilanFin(page, STORIES.Disabled, evts)).toBe('');
    expect((await storyDuStore(page, STORIES.Disabled)).aUnPlay, 'Disabled sans play').toBe(true);
    let liste = await interrupteurs(page);
    expect(liste.map((s) => [s.nom, s.checked, s.disabled])).toEqual([
      ['Désactivé', 'false', true],
      ['Activé', 'true', true],
    ]);
    // Contre-épreuve hors play : clic sur chacun, puis tabulation depuis le début du canvas.
    for (const b of await page.$$('#storybook-root [role="switch"]')) await b.evaluate((el) => (el as HTMLElement).click());
    liste = await interrupteurs(page);
    expect(liste.map((s) => s.checked)).toEqual(['false', 'true']);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Tab');
    const focusSurUnInterrupteur = await page.evaluate(() => document.activeElement?.getAttribute('role') === 'switch');
    expect(focusSurUnInterrupteur).toBe(false);
  });

  it('AC11 — Options : terminée sans erreur ; Tab depuis « Mode avion » focalise « Désactivé, focalisable », qui ne bascule ni à l’Espace ni au clic', async () => {
    const { page, evenements: evts } = await ouvrir(STORIES.Options);
    expect(await bilanFin(page, STORIES.Options, evts)).toBe('');
    expect((await storyDuStore(page, STORIES.Options)).aUnPlay, 'Options sans play').toBe(true);
    // Contre-épreuve hors play.
    await page.evaluate(() => (document.querySelectorAll('#storybook-root [role="switch"]')[1] as HTMLElement).focus());
    await page.keyboard.press('Tab');
    const actif = await page.evaluate(() => {
      const el = document.activeElement;
      return { nom: el?.closest('mat-slide-toggle')?.textContent?.trim(), ariaDisabled: el?.getAttribute('aria-disabled'), disabled: el?.hasAttribute('disabled') };
    });
    expect(actif).toEqual({ nom: 'Désactivé, focalisable', ariaDisabled: 'true', disabled: false });
    await page.keyboard.press('Space');
    await page.evaluate(() => (document.activeElement as HTMLElement).click());
    const liste = await interrupteurs(page);
    expect(liste[2]?.checked).toBe('false');
  });

  it.each(['Playground', 'Variants', 'SquareShape'] as NomStory[])('AC12 — %s : pas de play, et la story se termine sans erreur', async (nom) => {
    const { page, evenements: evts } = await ouvrir(STORIES[nom]);
    expect(await bilanFin(page, STORIES[nom], evts)).toBe('');
    expect((await storyDuStore(page, STORIES[nom])).aUnPlay).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(`Spec #30 — AC13 : SquareShape, jetons de forme appliqués, et seulement là${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  async function formes(page: Page) {
    return page.evaluate(() => {
      const v = (el: Element, p: string) => getComputedStyle(el).getPropertyValue(p).trim();
      const racine = document.querySelector('#storybook-root') as Element;
      return {
        hotes: [...document.querySelectorAll('#storybook-root mat-slide-toggle')].map((h) => ({
          track: v(h, '--mat-slide-toggle-track-shape'),
          handle: v(h, '--mat-slide-toggle-handle-shape'),
        })),
        cornerSmall: v(document.documentElement, '--mat-sys-corner-small'),
        cornerExtraSmall: v(document.documentElement, '--mat-sys-corner-extra-small'),
        html: [v(document.documentElement, '--mat-slide-toggle-track-shape'), v(document.documentElement, '--mat-slide-toggle-handle-shape')],
        root: [v(racine, '--mat-slide-toggle-track-shape'), v(racine, '--mat-slide-toggle-handle-shape')],
      };
    });
  }

  it('AC13 — SquareShape : track-shape = --mat-sys-corner-small, handle-shape = --mat-sys-corner-extra-small sur les 2 hôtes ; vides sur html et #storybook-root', async () => {
    const { page } = await ouvrir(STORIES.SquareShape);
    const f = await formes(page);
    expect(f.cornerSmall, '--mat-sys-corner-small vide').not.toBe('');
    expect(f.cornerExtraSmall, '--mat-sys-corner-extra-small vide').not.toBe('');
    expect(f.hotes).toEqual([
      { track: f.cornerSmall, handle: f.cornerExtraSmall },
      { track: f.cornerSmall, handle: f.cornerExtraSmall },
    ]);
    expect(f.html).toEqual(['', '']);
    expect(f.root).toEqual(['', '']);
  });

  it.each(['Playground', 'States', 'Variants', 'Disabled', 'Options'] as NomStory[])('AC13 — %s : --mat-slide-toggle-track-shape et handle-shape vides sur chaque mat-slide-toggle', async (nom) => {
    const { page } = await ouvrir(STORIES[nom]);
    const f = await formes(page);
    expect(f.hotes.length, 'aucun mat-slide-toggle').toBeGreaterThan(0);
    expect(f.hotes.filter((h) => h.track !== '' || h.handle !== '')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
const ANALYSES = (Object.keys(STORIES) as NomStory[]).flatMap((nom) => (['light', 'dark'] as const).map((scheme) => [nom, scheme] as const));

describe.skipIf(!avecChrome)(`Spec #30 — AC15 : axe sans violation, Design system clair et sombre${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  it.each(ANALYSES)('AC15 — %s, scheme %s : 0 violation axe sur #storybook-root, <html> porte theme-app et scheme-*', async (nom, scheme) => {
    const id = STORIES[nom];
    const { page, evenements: evts } = await ouvrir(id, { scheme });
    expect(await bilanFin(page, id, evts)).toBe('');
    await page.addScriptTag({ content: scriptAxe() });
    const r = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run(ctx: string): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }> } }).axe;
      const resultat = await axe.run('#storybook-root');
      return {
        classes: [...document.documentElement.classList],
        violations: resultat.violations.map((v) => `${v.id} : ${v.nodes.map((n) => JSON.stringify(n.target)).join(', ')}`),
      };
    });
    expect(r.classes).toContain('theme-app');
    expect(r.classes).toContain(`scheme-${scheme}`);
    expect(r.violations).toEqual([]);
  }, 90_000);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(`Spec #30 — AC16 : carte « Interrupteur » de l’Introduction${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  it('AC16 — la carte est un lien vers ?path=/docs/formulaires-interrupteur--docs, badge « Stories », « Formulaires » : 2 / 10 avec stories', async () => {
    if (!navigateur || !serveur) throw new Error('navigateur non démarré');
    const page = await navigateur.newPage();
    pages.push(page);
    await page.goto(`${serveur.url}/iframe.html?id=introduction--docs&viewMode=docs`, { waitUntil: 'load' });
    await page.waitForSelector('.intro-card', { timeout: 30_000 });
    const r = await page.evaluate(() => {
      const carte = [...document.querySelectorAll('.intro-card')].find((c) => c.querySelector('strong')?.textContent?.trim() === 'Interrupteur');
      const section = [...document.querySelectorAll('.intro-cat')].find((s) => s.querySelector('h2')?.textContent?.trim() === 'Formulaires');
      return {
        balise: carte?.tagName.toLowerCase(),
        href: carte?.getAttribute('href') ?? null,
        badge: carte?.querySelector('.intro-badge')?.textContent?.trim(),
        compteur: section?.querySelector('.intro-cat-count')?.textContent?.replace(/\s+/g, ' ').trim(),
      };
    });
    expect(r.balise).toBe('a');
    expect(r.href ?? '').toMatch(/\?path=\/docs\/formulaires-interrupteur--docs$/);
    expect(r.badge).toBe('Stories');
    expect(r.compteur).toBe('2 / 10 avec stories');
  });
});

// Garde-fou : la page est bien la preview (évite un faux vert si l'URL change).
describe.skipIf(!avecChrome)(`Spec #30 — outils : preview joignable${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  it('la preview de Storybook émet des événements pour une story existante (contrôle des outils de test)', async () => {
    if (!navigateur || !serveur) throw new Error('navigateur non démarré');
    const { page } = await ouvrirStory(navigateur, serveur.url, 'boutons-et-indicateurs-boutons-bouton--playground');
    pages.push(page);
    const evts = await attendreFin(page, 'boutons-et-indicateurs-boutons-bouton--playground');
    expect(evts.some((e) => e.type === 'storyFinished')).toBe(true);
    expect((await evenements(page)).length).toBeGreaterThan(0);
  });
});
