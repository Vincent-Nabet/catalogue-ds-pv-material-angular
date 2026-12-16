// Banc d'essai commun des tests de rendu de la spec #38 : Storybook construit servi en local,
// Chrome piloté par puppeteer-core, pages ouvertes à la demande et fermées en fin de fichier.
// Sans Chrome, les tests de rendu sont « skipped » avec la raison (`avecChrome`).
import type { Browser, Page } from 'puppeteer-core';
import {
  CHROME,
  type Composant,
  type OptionsStory,
  RAISON_SANS_CHROME,
  type Serveur,
  assurerStorybookConstruit,
  exigerDansIndex,
  lancerChrome,
  ouvrirStory,
  servirStatique,
} from './outils.mts';

export const avecChrome = !!CHROME;
export const titre = (t: string): string => `Spec #38 — ${t}${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`;

export interface Banc {
  demarrer(): Promise<void>;
  fermer(): Promise<void>;
  /** Ouvre une story et attend sa fin (play compris). La page est fermée par `fermer()`. */
  ouvrir(id: string, options?: OptionsStory): Promise<{ page: Page; evenements: Awaited<ReturnType<typeof ouvrirStory>>['evenements'] }>;
  /** Ouvre la page Docs d'un composant (`viewMode=docs`). */
  docs(c: Composant): Promise<Page>;
  /** Playground du composant, ouvert une seule fois par mode et réutilisé (les tests règlent tous leurs args). */
  playground(c: Composant, scheme: 'light' | 'dark'): Promise<Page>;
}

export function creerBanc(): Banc {
  let serveur: Serveur | undefined;
  let navigateur: Browser | undefined;
  const pages: Page[] = [];
  const playgrounds = new Map<string, Promise<Page>>();

  const outils = (): { navigateur: Browser; base: string } => {
    if (!navigateur || !serveur) throw new Error('navigateur non démarré');
    return { navigateur, base: serveur.url };
  };

  const banc: Banc = {
    async demarrer() {
      assurerStorybookConstruit();
      if (!avecChrome) return;
      serveur = await servirStatique();
      navigateur = await lancerChrome();
    },
    async fermer() {
      await Promise.all(pages.map((p) => p.close().catch(() => undefined)));
      await navigateur?.close();
      await serveur?.fermer();
    },
    async ouvrir(id, options) {
      const { navigateur, base } = outils();
      const r = await ouvrirStory(navigateur, base, id, options);
      pages.push(r.page);
      return r;
    },
    async docs(c) {
      exigerDansIndex(c.docs);
      const { navigateur, base } = outils();
      const page = await navigateur.newPage();
      pages.push(page);
      await page.goto(`${base}/iframe.html?id=${encodeURIComponent(c.docs)}&viewMode=docs&globals=theme:app;scheme:light`, { waitUntil: 'load' });
      return page;
    },
    playground(c, scheme) {
      const cle = `${c.nom}/${scheme}`;
      let ouverte = playgrounds.get(cle);
      if (!ouverte) {
        ouverte = banc.ouvrir(c.playground, { scheme }).then((r) => r.page);
        playgrounds.set(cle, ouverte);
      }
      return ouverte;
    },
  };
  return banc;
}

/** Code de « Show code » d'une story de la page Docs (id de l'ancre `anchor--<id>`). */
export async function codeDeLaPageDocs(page: Page, idStory: string): Promise<string> {
  const ancre = `[id="anchor--${idStory}"]`;
  const bouton = await page.waitForSelector(`${ancre} ::-p-text(Show code)`, { timeout: 30_000 });
  // Clic programmatique : la page Docs (7 stories) se met en page de façon asynchrone, un clic de souris sur un nœud
    // pas encore placé échoue (« Node is either not clickable »).
    await bouton?.evaluate((el) => (el as HTMLElement).click());
  await page.waitForSelector(`${ancre} pre`, { timeout: 10_000 });
  return page.$eval(ancre, (a) => [...a.querySelectorAll('pre')].map((p) => p.textContent ?? '').join('\n').trim());
}

/** Story chargée par le store de la preview. */
export interface StoryDuStore {
  initialArgs: Record<string, unknown>;
  argTypes: Record<string, { control?: { type?: string }; options?: unknown[]; table?: { category?: string }; description?: string }>;
  aUnPlay: boolean;
}
type Preview = { __STORYBOOK_PREVIEW__: { storyStoreValue: { loadStory(o: { storyId: string }): Promise<Record<string, unknown>> } } };

export async function storyDuStore(page: Page, id: string): Promise<StoryDuStore> {
  return page.evaluate(async (storyId) => {
    const s = await (window as unknown as Preview).__STORYBOOK_PREVIEW__.storyStoreValue.loadStory({ storyId });
    return {
      initialArgs: s['initialArgs'] as Record<string, unknown>,
      argTypes: JSON.parse(JSON.stringify(s['argTypes'])) as StoryDuStore['argTypes'],
      aUnPlay: typeof s['playFunction'] === 'function',
    };
  }, id);
}

/**
 * Appelle `parameters.docs.source.transform('', { args })` du Playground dans la preview. `absents` :
 * args retirés après la fusion avec les args initiaux (« `color` absent »).
 */
export async function transformer(page: Page, id: string, args: Record<string, unknown>, absents: string[] = []): Promise<unknown> {
  return page.evaluate(
    async (storyId, cas, retires) => {
      const s = await (window as unknown as Preview).__STORYBOOK_PREVIEW__.storyStoreValue.loadStory({ storyId });
      const transform = (s['parameters'] as { docs?: { source?: { transform?: unknown } } }).docs?.source?.transform;
      if (typeof transform !== 'function') return 'parameters.docs.source.transform absent du Playground';
      const fusion: Record<string, unknown> = { ...(s['initialArgs'] as Record<string, unknown>), ...cas };
      for (const k of retires) delete fusion[k];
      return (transform as (code: string, ctx: unknown) => unknown)('', { ...s, args: fusion });
    },
    id,
    args,
    absents,
  );
}

/** Violations d'axe-core (version installée) sur `#storybook-root`, sous la forme « règle : cibles ». */
export async function violationsAxe(page: Page, scriptAxe: string): Promise<string[]> {
  const present = await page.evaluate(() => 'axe' in window);
  if (!present) await page.addScriptTag({ content: scriptAxe });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run(ctx: string): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }> } }).axe;
    const resultat = await axe.run('#storybook-root');
    return resultat.violations.map((v) => `${v.id} : ${v.nodes.map((n) => JSON.stringify(n.target)).join(', ')}`);
  });
}
