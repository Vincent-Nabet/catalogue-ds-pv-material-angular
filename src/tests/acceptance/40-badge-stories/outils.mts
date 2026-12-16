// Outils des tests d'acceptation de la spec #40 (stories du badge, feuille `badge.scss`), exécutés
// dans Node. Les outils génériques (commandes, git, découpage du texte source, Storybook construit,
// serveur HTTP local, Chrome, canal de la preview) viennent de 30-interrupteur-stories/outils.mts et
// de 38-stories-couleur-interrupteur-case/outils.mts (analyse du CSS compilé, sondes de couleur) ;
// ici : les données de la spec, les mesures d'un hôte de badge et le banc de rendu.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import type { Browser, Page } from 'puppeteer-core';
import {
  CHROME,
  type Evenement,
  RACINE,
  RAISON_SANS_CHROME,
  type Serveur,
  assurerStorybookConstruit,
  attendreFin,
  bilanFin,
  blocExport,
  changerArgs,
  clesDePremierNiveau,
  entreDelimiteurs,
  executer,
  exigerDansIndex,
  existe,
  git,
  indexStatique,
  lancerChrome,
  lire,
  plageMain,
  scriptAxe,
  servirStatique,
} from '../30-interrupteur-stories/outils.mts';
import { ouvrirStory, pause, resoudre } from '../38-stories-couleur-interrupteur-case/outils.mts';

export {
  CHROME,
  RACINE,
  RAISON_SANS_CHROME,
  type Evenement,
  type Serveur,
  assurerStorybookConstruit,
  bilanFin,
  blocExport,
  clesDePremierNiveau,
  entreDelimiteurs,
  executer,
  exigerDansIndex,
  existe,
  git,
  indexStatique,
  lancerChrome,
  lire,
  pause,
  plageMain,
  resoudre,
  scriptAxe,
};
export { analyserCss, compilerStyles, selecteurs, type RegleCss } from '../38-stories-couleur-interrupteur-case/outils.mts';

// ---------- données de la spec ----------

export const FICHIER_STORIES = '.storybook/stories/badge.stories.ts';
export const SCSS_BADGE = 'src/styles/material-angular/badge.scss';
export const STYLES_SCSS = 'src/styles.scss';
export const INVENTAIRE_TS = '.storybook/inventaire.ts';
export const TITRE = 'Boutons et indicateurs/Badge';
export const PREFIXE = 'boutons-et-indicateurs-badge';

/** Les 6 stories, dans l'ordre : export → id. */
export const STORIES = {
  Playground: `${PREFIXE}--playground`,
  Sizes: `${PREFIXE}--sizes`,
  Positions: `${PREFIXE}--positions`,
  Colors: `${PREFIXE}--colors`,
  States: `${PREFIXE}--states`,
  Content: `${PREFIXE}--content`,
} as const;
export type NomStory = keyof typeof STORIES;
export const NOMS = Object.keys(STORIES) as NomStory[];
export const IDS = Object.values(STORIES);
export const DOCS = `${PREFIXE}--docs`;
export const PLAYGROUND = STORIES.Playground;

/** COLORS : les 7 valeurs, dans cet ordre. `error` n'a jamais de classe. */
export const COULEURS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
export type Couleur = (typeof COULEURS)[number];
/** Les 6 classes. */
export const CLASSES = COULEURS.filter((c): c is Exclude<Couleur, 'error'> => c !== 'error');
export type Classe = (typeof CLASSES)[number];

/** Les 8 contrôles, dans l'ordre de `controls.include`. */
export const CONTROLES = ['content', 'description', 'color', 'size', 'position', 'overlap', 'state', 'host'] as const;
/** Contrôles qui portent le nom d'une entrée de `MatBadge` : `table: { category: '' }`. */
export const CONTROLES_A_CATEGORIE_VIDE = ['content', 'description', 'color', 'size', 'position', 'overlap'] as const;

export const POSITIONS = ['above after', 'above before', 'below after', 'below before'] as const;
export type PositionBadge = (typeof POSITIONS)[number];

/** Args du Playground à leur défaut. */
export const DEFAUTS: Record<string, unknown> = {
  content: '4',
  description: '',
  color: 'error',
  size: 'medium',
  position: 'above after',
  overlap: true,
  state: 'enabled',
  host: 'icon',
};

/** Nom accessible de l'hôte du Playground. */
export const NOM_PLAYGROUND = 'Messages';

export interface Variables {
  fg: string;
  onFg: string;
}

/** Variables de couleur d'une couleur (spec, « Variables de couleur »). */
export function variables(c: Couleur): Variables {
  const base = ['primary', 'secondary', 'tertiary', 'error'].includes(c) ? '--mat-sys-' : '--app-color-';
  return { fg: `${base}${c}`, onFg: `${base}on-${c}` };
}

/** Les 4 jetons de couleur `--mat-badge-*`, sans préfixe. */
export const JETONS_COULEUR = ['background-color', 'text-color', 'disabled-state-background-color', 'disabled-state-text-color'] as const;

/** Tableau du critère 10 (thème `app`) : [fond, texte] en `rgb(...)`, clair puis sombre. */
export const TABLEAU: Record<Couleur, { light: [string, string]; dark: [string, string] }> = {
  primary: { light: ['rgb(134, 163, 21)', 'rgb(26, 26, 26)'], dark: ['rgb(188, 208, 120)', 'rgb(38, 48, 0)'] },
  secondary: { light: ['rgb(65, 84, 0)', 'rgb(255, 255, 255)'], dark: ['rgb(189, 197, 154)', 'rgb(41, 48, 21)'] },
  tertiary: { light: ['rgb(60, 241, 154)', 'rgb(0, 56, 33)'], dark: ['rgb(139, 215, 168)', 'rgb(0, 57, 31)'] },
  error: { light: ['rgb(179, 38, 30)', 'rgb(255, 255, 255)'], dark: ['rgb(255, 180, 171)', 'rgb(105, 0, 5)'] },
  success: { light: ['rgb(71, 122, 20)', 'rgb(26, 26, 26)'], dark: ['rgb(165, 214, 106)', 'rgb(28, 55, 0)'] },
  info: { light: ['rgb(0, 102, 255)', 'rgb(255, 255, 255)'], dark: ['rgb(173, 198, 255)', 'rgb(0, 46, 105)'] },
  warning: { light: ['rgb(168, 95, 0)', 'rgb(26, 26, 26)'], dark: ['rgb(255, 185, 92)', 'rgb(72, 41, 0)'] },
};

export function sourceStories(): string {
  if (!existe(FICHIER_STORIES)) throw new Error(`${FICHIER_STORIES} absent`);
  return lire(FICHIER_STORIES);
}

export function sourceScss(): string {
  if (!existe(SCSS_BADGE)) throw new Error(`${SCSS_BADGE} absent`);
  return lire(SCSS_BADGE);
}

// ---------- texte source ----------

/** Texte entre les parenthèses de `preview.meta(…)`. */
export function texteMeta(source: string): string {
  const i = source.indexOf('preview.meta(');
  if (i < 0) throw new Error(`${FICHIER_STORIES} : preview.meta( introuvable`);
  return entreDelimiteurs(source, i, '(');
}

/** Chaînes d'un littéral (texte entre crochets ou accolades). */
export const chaines = (texte: string): string[] => [...texte.matchAll(/'([^']*)'|"([^"]*)"/g)].map((m) => m[1] ?? m[2]);

/** Littéral `code: \`…\`` (ou chaîne simple) du bloc d'une story ; `undefined` si le code n'est pas un littéral. */
export function codeLitteral(bloc: string): { code: string | undefined; debut: number } {
  const debut = bloc.search(/\bcode:/);
  const m = /\bcode:\s*(?:`([^`]*)`|'([^'\n]*)'|"([^"\n]*)")\s*,?\s*$/m.exec(bloc.slice(Math.max(debut, 0)));
  return { code: debut >= 0 && m ? (m[1] ?? m[2] ?? m[3]) : undefined, debut };
}

// ---------- code d'intégration attendu (critère 8) ----------

const ICONE = (attrs: string, nom: string): string => `<mat-icon matBadge="4"${attrs} aria-hidden="false" aria-label="${nom}">mail</mat-icon>`;

/** Lignes attendues de `Colors` : pour chaque couleur, active puis désactivée. */
export const LIGNES_COLORS: string[] = COULEURS.flatMap((c) => {
  const classe = c === 'error' ? '' : ` class="${c}"`;
  return [ICONE(classe, `4 notifications, ${c}`), ICONE(`${classe} matBadgeDisabled`, `4 notifications, ${c}, désactivé`)];
});

/** Lignes attendues des 4 autres stories (hors Playground). */
export const LIGNES_CODE: Record<Exclude<NomStory, 'Playground' | 'Colors'>, string[]> = {
  Sizes: [
    '<mat-icon matBadge="4" matBadgeSize="small" aria-hidden="false" aria-label="4 notifications, petit badge">mail</mat-icon>',
    '<mat-icon matBadge="4" matBadgeSize="medium" aria-hidden="false" aria-label="4 notifications, badge moyen">mail</mat-icon>',
    '<mat-icon matBadge="4" matBadgeSize="large" aria-hidden="false" aria-label="4 notifications, grand badge">mail</mat-icon>',
  ],
  Positions: [
    '<mat-icon matBadge="1" matBadgePosition="above after" aria-hidden="false" aria-label="Au-dessus, après">mail</mat-icon>',
    '<mat-icon matBadge="1" matBadgePosition="above before" aria-hidden="false" aria-label="Au-dessus, avant">mail</mat-icon>',
    '<mat-icon matBadge="1" matBadgePosition="below after" aria-hidden="false" aria-label="En dessous, après">mail</mat-icon>',
    '<mat-icon matBadge="1" matBadgePosition="below before" aria-hidden="false" aria-label="En dessous, avant">mail</mat-icon>',
    '<button matButton="tonal" matBadge="8" matBadgePosition="above after" matBadgeOverlap="false">Messages, au-dessus, après</button>',
    '<button matButton="tonal" matBadge="8" matBadgePosition="above before" matBadgeOverlap="false">Messages, au-dessus, avant</button>',
    '<button matButton="tonal" matBadge="8" matBadgePosition="below after" matBadgeOverlap="false">Messages, en dessous, après</button>',
    '<button matButton="tonal" matBadge="8" matBadgePosition="below before" matBadgeOverlap="false">Messages, en dessous, avant</button>',
  ],
  States: [
    '<mat-icon matBadge="3" aria-hidden="false" aria-label="3 messages, badge actif">mail</mat-icon>',
    '<mat-icon matBadge="3" matBadgeHidden="true" aria-hidden="false" aria-label="3 messages, badge masqué">mail</mat-icon>',
    '<mat-icon matBadge="3" matBadgeDisabled aria-hidden="false" aria-label="3 messages, badge désactivé">mail</mat-icon>',
  ],
  Content: [
    '<mat-icon matBadge="99+" matBadgeSize="large" aria-hidden="false" aria-label="Notifications">notifications</mat-icon>',
    '<button matIconButton aria-label="3 messages" matBadge="3" matBadgeDescription="Dont 1 non lu"><mat-icon>mail</mat-icon></button>',
  ],
};

export const LIGNES_PAR_STORY: Record<Exclude<NomStory, 'Playground'>, string[]> = { ...LIGNES_CODE, Colors: LIGNES_COLORS };

/** Lignes d'un code affiché, espaces de tête et de fin retirés, lignes vides ignorées. */
export const lignesDe = (code: string): string[] =>
  code
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

// ---------- Storybook : outils d'IA ----------

/** Code de `npx storybook tools docs show-story --storyId <id>` : bloc entre clôtures de la sortie. */
export function codeDeShowStory(id: string): string {
  exigerDansIndex(id);
  const r = executer('npx', ['storybook', 'tools', 'docs', 'show-story', '--storyId', id], 180_000);
  if (r.code !== 0) throw new Error(`show-story ${id} : code ${r.code}\n${r.sortie.slice(-2000)}`);
  const bloc = /```[^\n]*\n([\s\S]*?)\n?```/.exec(r.sortie);
  if (!bloc) throw new Error(`show-story ${id} : aucun bloc de code dans la sortie :\n${r.sortie.slice(-2000)}`);
  return bloc[1];
}

// ---------- banc de rendu ----------

export const avecChrome = !!CHROME;
export const titre = (t: string): string => `Spec #40 — ${t}${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`;
export const MODES = ['light', 'dark'] as const;
export type Mode = (typeof MODES)[number];

export interface OptionsOuverture {
  scheme?: Mode;
  theme?: 'app' | 'azur';
}

export interface Banc {
  demarrer(): Promise<void>;
  fermer(): Promise<void>;
  /** Ouvre une story et attend sa fin (play compris). La page est fermée par `fermer()`. */
  ouvrir(id: string, options?: OptionsOuverture): Promise<{ page: Page; evenements: Evenement[] }>;
  /** Page Docs d'un composant (`viewMode=docs`). */
  docs(id: string): Promise<Page>;
  /** Playground ouvert une seule fois par thème et mode, puis réutilisé (les tests règlent tous leurs args). */
  playground(scheme: Mode, theme?: 'app' | 'azur'): Promise<Page>;
  /** Navigateur et URL de base, pour les tests qui ouvrent autre chose (Introduction). */
  nouvellePage(): Promise<{ page: Page; base: string }>;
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
    async docs(id) {
      exigerDansIndex(id);
      const { navigateur, base } = outils();
      const page = await navigateur.newPage();
      pages.push(page);
      await page.goto(`${base}/iframe.html?id=${encodeURIComponent(id)}&viewMode=docs&globals=theme:app;scheme:light`, { waitUntil: 'load' });
      return page;
    },
    playground(scheme, theme = 'app') {
      const cle = `${theme}/${scheme}`;
      let ouverte = playgrounds.get(cle);
      if (!ouverte) {
        ouverte = banc.ouvrir(PLAYGROUND, { scheme, theme }).then((r) => r.page);
        playgrounds.set(cle, ouverte);
      }
      return ouverte;
    },
    async nouvellePage() {
      const { navigateur, base } = outils();
      const page = await navigateur.newPage();
      pages.push(page);
      return { page, base };
    },
  };
  return banc;
}

/** Règle les args du Playground par le canal (les autres à leur défaut) et attend le nouveau rendu. */
export async function regler(page: Page, args: Record<string, unknown>): Promise<void> {
  await changerArgs(page, PLAYGROUND, { ...DEFAUTS, ...args });
  await pause(150);
}

/** Code de « Show code » d'une story de la page Docs (id de l'ancre `anchor--<id>`). */
export async function codeDeLaPageDocs(page: Page, idStory: string): Promise<string> {
  const ancre = `[id="anchor--${idStory}"]`;
  const bouton = await page.waitForSelector(`${ancre} ::-p-text(Show code)`, { timeout: 30_000 });
  // Clic programmatique : la page Docs se met en page de façon asynchrone.
  await bouton?.evaluate((el) => (el as HTMLElement).click());
  await page.waitForSelector(`${ancre} pre`, { timeout: 10_000 });
  return page.$eval(ancre, (a) => [...a.querySelectorAll('pre')].map((p) => p.textContent ?? '').join('\n').trim());
}

/** Story chargée par le store de la preview. */
export interface StoryDuStore {
  initialArgs: Record<string, unknown>;
  argTypes: Record<string, { control?: { type?: string } | string; options?: unknown[]; table?: { category?: string }; description?: string }>;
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
export async function transformer(page: Page, args: Record<string, unknown>, absents: string[] = []): Promise<unknown> {
  return page.evaluate(
    async (storyId, cas, retires) => {
      const s = await (window as unknown as Preview).__STORYBOOK_PREVIEW__.storyStoreValue.loadStory({ storyId });
      const transform = (s['parameters'] as { docs?: { source?: { transform?: unknown } } }).docs?.source?.transform;
      if (typeof transform !== 'function') return 'parameters.docs.source.transform absent du Playground';
      const fusion: Record<string, unknown> = { ...(s['initialArgs'] as Record<string, unknown>), ...cas };
      for (const k of retires) delete fusion[k];
      return (transform as (code: string, ctx: unknown) => unknown)('', { ...s, args: fusion });
    },
    PLAYGROUND,
    args,
    absents,
  );
}

// ---------- mesures dans la page ----------

export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface MesureBadge {
  texte: string;
  display: string;
  fontSize: string;
  fond: string;
  couleur: string;
  transform: string;
  rect: Rect;
}

export interface MesureHote {
  balise: string;
  role: string | null;
  classes: string[];
  aMatbadge: boolean;
  describedby: string | null;
  /** Texte de l'élément désigné par `aria-describedby` (null si absent). */
  cibleDescription: string | null;
  rect: Rect;
  /** Jetons `--mat-badge-<nom>` posés sur l'hôte (valeur sans espaces, chaîne vide si absent). */
  jetons: Record<string, string>;
  /** Badge : enfant direct `span[aria-hidden="true"]`, `null` s'il n'y en a pas. */
  badge: MesureBadge | null;
  /** Éléments `mat-icon` sous l'hôte hors du badge (hôte `button`). */
  iconesHorsBadge: number;
}


/**
 * Source (évaluée dans la page) du nom accessible d'un hôte de badge : `aria-label` s'il existe, sinon le libellé
 * visible (texte hors enfants `aria-hidden`, espaces normalisés). Les boutons à libellé visible n'ont pas
 * d'`aria-label` (spec #40, critères 5 et 7 : axe `label-content-name-mismatch`).
 */
const NOM_ACCESSIBLE_SRC = `(e) => {
  const aria = e.getAttribute('aria-label');
  if (aria !== null) return aria;
  const copie = e.cloneNode(true);
  copie.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return (copie.textContent || '').replace(/\\s+/g, ' ').trim();
}`;

/**
 * Mesure l'hôte de nom accessible `nom` (élément `mat-icon` ou `button` dont le nom accessible vaut `nom` : `aria-label`, sinon libellé visible) et son
 * badge. Attend la fin de la transition d'apparition du badge (`transform: scale(0.6)` puis `none` en 200 ms)
 * avant de lire les rectangles (remarque de la revue de spec).
 */
export async function mesurerHote(page: Page, nom: string): Promise<MesureHote> {
  const limite = Date.now() + 8000;
  for (;;) {
    const m = await page.evaluate(
      (nomHote, noms, src) => {
        const nomDe = (0, eval)(src) as (e: Element) => string;
        const candidats = [...document.querySelectorAll('#storybook-root mat-icon, #storybook-root button')].filter((e) => nomDe(e) === nomHote);
        if (candidats.length !== 1) return { erreur: `${candidats.length} hôte(s) nommé(s) « ${nomHote} » (attendu : 1)` };
        const hote = candidats[0];
        const rect = (e: Element): Rect => {
          const r = e.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
        };
        const badgeEl = hote.querySelector(':scope > span[aria-hidden="true"]');
        const styleHote = getComputedStyle(hote);
        const describedby = hote.getAttribute('aria-describedby');
        const cible = describedby ? document.getElementById(describedby.split(' ')[0]) : null;
        let badge: MesureBadge | null = null;
        if (badgeEl) {
          const s = getComputedStyle(badgeEl);
          badge = {
            texte: badgeEl.textContent ?? '',
            display: s.display,
            fontSize: s.fontSize,
            fond: s.backgroundColor,
            couleur: s.color,
            transform: s.transform,
            rect: rect(badgeEl),
          };
        }
        return {
          balise: hote.tagName.toLowerCase(),
          role: hote.getAttribute('role'),
          classes: [...hote.classList],
          aMatbadge: hote.hasAttribute('matbadge'),
          describedby,
          cibleDescription: cible ? (cible.textContent ?? '').trim() : null,
          rect: rect(hote),
          jetons: Object.fromEntries(noms.map((n) => [n, styleHote.getPropertyValue(`--mat-badge-${n}`).replace(/\s+/g, '')])),
          badge,
          iconesHorsBadge: [...hote.querySelectorAll('mat-icon')].filter((i) => !badgeEl?.contains(i)).length,
        };
      },
      nom,
      [...JETONS_COULEUR],
      NOM_ACCESSIBLE_SRC,
    );
    if ('erreur' in m) throw new Error(m.erreur);
    const enTransition = !!m.badge && m.badge.display !== 'none' && m.badge.transform !== 'none';
    if (!enTransition || Date.now() > limite) return m;
    await pause(60);
  }
}

/** Valeur (espaces retirés) des variables d'une couleur lues sur `<html>`. */
export async function variablesHtml(page: Page, c: Couleur): Promise<Variables> {
  const v = variables(c);
  return page.evaluate((noms) => {
    const lireVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).replace(/\s+/g, '');
    return { fg: lireVar(noms.fg), onFg: lireVar(noms.onFg) };
  }, v);
}

/** Couleurs résolues (sonde) de `fg` et `on-fg`. */
export async function couleursResolues(page: Page, c: Couleur): Promise<Variables> {
  const v = variables(c);
  return { fg: await resoudre(page, v.fg), onFg: await resoudre(page, v.onFg) };
}

/** Tous les hôtes de badge de `#storybook-root` (éléments portant la classe d'hôte de Material), dans l'ordre du document. */
export async function hotesDeBadge(page: Page): Promise<{ balise: string; nom: string; aMatbadge: boolean; aAriaLabel: boolean }[]> {
  return page.evaluate(
    (src) => {
      const nomDe = (0, eval)(src) as (e: Element) => string;
      return [...document.querySelectorAll('#storybook-root .mat-badge')].map((e) => ({
        balise: e.tagName.toLowerCase(),
        nom: nomDe(e),
        aMatbadge: e.hasAttribute('matbadge'),
        aAriaLabel: e.hasAttribute('aria-label'),
      }));
    },
    NOM_ACCESSIBLE_SRC,
  );
}

export async function nombreDElements(page: Page, selecteur: string): Promise<number> {
  return page.evaluate((s) => document.querySelectorAll(s).length, selecteur);
}

/** Nombre d'éléments `<b>` sous `#storybook-root` (un `<b>` injecté par un texte mal échappé). */
export async function elementsB(page: Page): Promise<number> {
  return nombreDElements(page, '#storybook-root b');
}

interface NoeudAx {
  role?: string;
  name?: string;
  description?: string;
  children?: NoeudAx[];
}

/** Nœuds de l'arbre d'accessibilité de Chrome (rôle, nom, description), à plat. */
export async function arbreAccessibilite(page: Page): Promise<{ role: string; name: string; description: string }[]> {
  const racine = (await page.accessibility.snapshot({ interestingOnly: false })) as NoeudAx | null;
  const plat: { role: string; name: string; description: string }[] = [];
  const parcourir = (n: NoeudAx): void => {
    // Puppeteer nomme « image » le rôle ARIA `img`.
    plat.push({ role: n.role === 'image' ? 'img' : (n.role ?? ''), name: n.name ?? '', description: n.description ?? '' });
    for (const e of n.children ?? []) parcourir(e);
  };
  if (racine) parcourir(racine);
  return plat;
}

/** Description accessible calculée par Chrome pour le nœud de rôle `role` et de nom `nom` ('' si le nœud n'en a pas). */
export async function descriptionAccessible(page: Page, role: 'img' | 'button', nom: string): Promise<string> {
  const noeuds = (await arbreAccessibilite(page)).filter((n) => n.role === role && n.name === nom);
  if (noeuds.length !== 1) throw new Error(`${noeuds.length} nœud(s) ${role} nommé(s) « ${nom} » dans l'arbre d'accessibilité (attendu : 1)`);
  return noeuds[0].description;
}

// ---------- couleurs ----------

/** Canaux 0-255 d'une couleur `rgb(r, g, b)` ou `rgba(r, g, b, a)` ; null sinon. */
export function canauxRgb(couleur: string): [number, number, number] | null {
  const m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(couleur.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** `color(srgb r g b / a)` → canaux 0-1 et alpha ; null sinon. */
export function canauxSrgb(couleur: string): { r: number; g: number; b: number; a: number } | null {
  const m = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\)$/.exec(couleur.trim());
  if (!m) return null;
  const alpha = m[4] === undefined ? 1 : m[4].endsWith('%') ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: alpha };
}

/**
 * Compare un fond désactivé (`color(srgb r g b / 0.38)`) à la couleur résolue de `fg` (critère 11) ;
 * chaîne vide si conforme, sinon la raison.
 */
export function ecartFondDesactive(fond: string, fgResolue: string): string {
  const attendu = canauxRgb(fgResolue);
  const lu = canauxSrgb(fond);
  if (!attendu) return `couleur résolue illisible : ${fgResolue}`;
  if (!lu) return `fond non lisible en color(srgb … / alpha) : ${fond}`;
  const ecarts = [lu.r - attendu[0] / 255, lu.g - attendu[1] / 255, lu.b - attendu[2] / 255].map(Math.abs);
  if (ecarts.some((e) => e > 0.01)) return `canaux ${fond} ≠ ${fgResolue} / 255`;
  if (Math.abs(lu.a - 0.38) > 0.01) return `alpha ${lu.a} ≠ 0,38 (${fond})`;
  return '';
}

// ---------- géométrie du badge (critère 9) ----------

export const TOLERANCE = 1;
export const proche = (a: number, b: number): boolean => Math.abs(a - b) <= TOLERANCE;

/**
 * Écarts entre les bords du badge (16 × 16) et ceux de l'hôte `H` pour une position et un recouvrement ;
 * liste vide si conforme (critère 9).
 */
export function ecartsDeBords(m: MesureHote, position: PositionBadge, recouvrement: boolean): string[] {
  const b = m.badge?.rect;
  if (!b) return ['aucun badge'];
  const h = m.rect;
  const [vertical, horizontal] = position.split(' ');
  const ecarts: string[] = [];
  if (!proche(b.width, 16) || !proche(b.height, 16)) ecarts.push(`rectangle ${b.width} × ${b.height} (attendu 16 × 16)`);
  if (horizontal === 'after') {
    const attendu = recouvrement ? h.right - 12 : h.right;
    if (!proche(b.left, attendu)) ecarts.push(`bord gauche ${b.left} (attendu H.right${recouvrement ? ' − 12' : ''} = ${attendu})`);
  } else {
    const attendu = recouvrement ? h.left + 12 : h.left;
    if (!proche(b.right, attendu)) ecarts.push(`bord droit ${b.right} (attendu H.left${recouvrement ? ' + 12' : ''} = ${attendu})`);
  }
  if (vertical === 'above') {
    if (!proche(b.bottom, h.top + 12)) ecarts.push(`bord bas ${b.bottom} (attendu H.top + 12 = ${h.top + 12})`);
  } else if (!proche(b.top, h.bottom - 12)) ecarts.push(`bord haut ${b.top} (attendu H.bottom − 12 = ${h.bottom - 12})`);
  return ecarts;
}

// ---------- axe ----------

export interface BilanAxe {
  violations: string[];
  incomplete: number;
  classes: string[];
}

/** axe-core (version installée, toutes règles par défaut) sur `#storybook-root` : violations et nombre d'`incomplete`. */
export async function analyserAxe(page: Page): Promise<BilanAxe> {
  const present = await page.evaluate(() => 'axe' in window);
  if (!present) await page.addScriptTag({ content: scriptAxe() });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run(ctx: string): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[]; incomplete: unknown[] }> } }).axe;
    const r = await axe.run('#storybook-root');
    return {
      violations: r.violations.map((v) => `${v.id} : ${v.nodes.map((n) => JSON.stringify(n.target)).join(', ')}`),
      incomplete: r.incomplete.length,
      classes: [...document.documentElement.classList],
    };
  });
}

// ---------- serveur d'un dossier quelconque (contre-épreuve de AC13) ----------

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

/** Sert un dossier statique sur 127.0.0.1, port libre. */
export async function servirDossier(dossier: string): Promise<Serveur> {
  const serveur = createServer((req, res) => {
    const chemin = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    let fichier = normalize(join(dossier, chemin));
    if (!fichier.startsWith(dossier)) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(fichier) && statSync(fichier).isDirectory()) fichier = join(fichier, 'index.html');
    if (!existsSync(fichier)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream' });
    createReadStream(fichier).pipe(res);
  });
  await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', ok));
  const adresse = serveur.address();
  const port = typeof adresse === 'object' && adresse ? adresse.port : 0;
  return { url: `http://127.0.0.1:${port}`, fermer: () => new Promise<void>((ok) => serveur.close(() => ok())) };
}

/** Ouvre une story d'un autre Storybook construit (contre-épreuve) et attend sa fin, jamais d'attente d'index local. */
export async function ouvrirDansBase(navigateur: Browser, base: string, id: string, scheme: Mode = 'light'): Promise<{ page: Page; evenements: Evenement[] }> {
  const page = await navigateur.newPage();
  await page.evaluateOnNewDocument(ECOUTE);
  await page.goto(`${base}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story&globals=theme:app;scheme:${scheme}`, { waitUntil: 'load' });
  return { page, evenements: await attendreFin(page, id) };
}

const ECOUTE = `(() => {
  const evenements = [];
  window.__evenementsAcceptation = evenements;
  const suivis = ['storyFinished', 'storyRendered', 'playFunctionThrewException', 'storyThrewException', 'storyErrored', 'storyMissing'];
  let canal;
  Object.defineProperty(globalThis, '__STORYBOOK_ADDONS_CHANNEL__', {
    configurable: true,
    get() { return canal; },
    set(v) {
      canal = v;
      for (const type of suivis) {
        v.on(type, (charge) => {
          let copie;
          try { copie = JSON.parse(JSON.stringify(charge ?? null)); } catch { copie = String(charge); }
          evenements.push({ type, charge: copie });
        });
      }
    },
  });
})();`;
