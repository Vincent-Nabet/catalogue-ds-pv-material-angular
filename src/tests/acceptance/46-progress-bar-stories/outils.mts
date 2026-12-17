// Outils des tests d'acceptation de la spec #46 (stories de la barre de progression, feuille `progress-bar.scss`),
// exécutés dans Node. Les outils génériques (commandes, git, découpage du texte source, Storybook construit, serveur
// HTTP local, Chrome, canal de la preview) viennent de 30-interrupteur-stories/outils.mts, de
// 38-stories-couleur-interrupteur-case/outils.mts (analyse du CSS compilé, sondes de couleur) et de
// 40-badge-stories/outils.mts (store de la preview, page Docs, show-story, axe, contre-épreuve) ; ici : les données de
// la spec, les mesures d'une barre de progression et le banc de rendu.
import type { Browser, Page } from 'puppeteer-core';
import {
  CHROME,
  type Evenement,
  RACINE,
  RAISON_SANS_CHROME,
  type Serveur,
  assurerStorybookConstruit,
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
import { analyserCss, compilerStyles, ouvrirStory, pause, resoudre, selecteurs, type RegleCss } from '../38-stories-couleur-interrupteur-case/outils.mts';

export {
  CHROME,
  RACINE,
  RAISON_SANS_CHROME,
  type Evenement,
  type RegleCss,
  type Serveur,
  analyserCss,
  assurerStorybookConstruit,
  bilanFin,
  blocExport,
  clesDePremierNiveau,
  compilerStyles,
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
  selecteurs,
};
export {
  type BilanAxe,
  analyserAxe,
  chaines,
  codeDeLaPageDocs,
  codeDeShowStory,
  codeLitteral,
  lignesDe,
  ouvrirDansBase,
  servirDossier,
  storyDuStore,
} from '../40-badge-stories/outils.mts';

// ---------- données de la spec ----------

export const FICHIER_STORIES = '.storybook/stories/barre-progression.stories.ts';
export const SCSS_BARRE = 'src/styles/material-angular/progress-bar.scss';
export const STYLES_SCSS = 'src/styles.scss';
export const INVENTAIRE_TS = '.storybook/inventaire.ts';
export const TITRE = 'Boutons et indicateurs/Barre de progression';
export const PREFIXE = 'boutons-et-indicateurs-barre-de-progression';

/** Les 4 stories, dans l'ordre : export → id. */
export const STORIES = {
  Playground: `${PREFIXE}--playground`,
  Modes: `${PREFIXE}--modes`,
  Limits: `${PREFIXE}--limits`,
  Colors: `${PREFIXE}--colors`,
} as const;
export type NomStory = keyof typeof STORIES;
export const NOMS = Object.keys(STORIES) as NomStory[];
export const IDS = Object.values(STORIES);
export const DOCS = `${PREFIXE}--docs`;
export const PLAYGROUND = STORIES.Playground;
/** Les 3 stories calquées sur le catalogue (code littéral et `play`). */
export const TROIS = ['Modes', 'Limits', 'Colors'] as const;

/** COLORS : les 7 valeurs, dans cet ordre. `primary` n'a jamais de classe. */
export const COULEURS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
export type Couleur = (typeof COULEURS)[number];
/** Les 6 classes. */
export const CLASSES = COULEURS.filter((c): c is Exclude<Couleur, 'primary'> => c !== 'primary');
export type Classe = (typeof CLASSES)[number];

export const MODES_BARRE = ['determinate', 'indeterminate', 'buffer', 'query'] as const;
export type ModeBarre = (typeof MODES_BARRE)[number];

/** Les 5 contrôles, dans l'ordre de `controls.include`. */
export const CONTROLES = ['mode', 'value', 'bufferValue', 'ariaLabel', 'color'] as const;
/** Contrôles qui portent le nom d'une entrée de `MatProgressBar` : `table: { category: '' }`. */
export const CONTROLES_A_CATEGORIE_VIDE = ['mode', 'value', 'bufferValue', 'color'] as const;

/** Args du Playground à leur défaut. */
export const DEFAUTS: Record<string, unknown> = {
  mode: 'determinate',
  value: 60,
  bufferValue: 70,
  ariaLabel: 'Chargement',
  color: 'primary',
};

/** Nom accessible de toutes les barres des stories. */
export const NOM = 'Chargement';

export interface Variables {
  /** Variable de l'indicateur. */
  fg: string;
  /** Variable de la piste. */
  container: string;
}

/** Variables de couleur d'une couleur (spec, « Variables de couleur »). `primary` : piste = `--mat-sys-surface-variant`. */
export function variables(c: Couleur): Variables {
  if (c === 'primary') return { fg: '--mat-sys-primary', container: '--mat-sys-surface-variant' };
  const base = ['secondary', 'tertiary', 'error'].includes(c) ? '--mat-sys-' : '--app-color-';
  return { fg: `${base}${c}`, container: `${base}${c}-container` };
}

/** Tableau du critère 9 (thème `app`) : [indicateur, piste] en `rgb(...)`, clair puis sombre. */
export const TABLEAU: Record<Couleur, { light: [string, string]; dark: [string, string] }> = {
  primary: { light: ['rgb(134, 163, 21)', 'rgb(229, 231, 220)'], dark: ['rgb(188, 208, 120)', 'rgb(70, 72, 63)'] },
  secondary: { light: ['rgb(65, 84, 0)', 'rgb(217, 223, 188)'], dark: ['rgb(189, 197, 154)', 'rgb(65, 72, 44)'] },
  tertiary: { light: ['rgb(60, 241, 154)', 'rgb(175, 242, 196)'], dark: ['rgb(139, 215, 168)', 'rgb(7, 91, 59)'] },
  error: { light: ['rgb(179, 38, 30)', 'rgb(249, 222, 220)'], dark: ['rgb(255, 180, 171)', 'rgb(147, 0, 10)'] },
  success: { light: ['rgb(71, 122, 20)', 'rgb(221, 243, 196)'], dark: ['rgb(165, 214, 106)', 'rgb(54, 94, 10)'] },
  info: { light: ['rgb(0, 102, 255)', 'rgb(220, 232, 255)'], dark: ['rgb(173, 198, 255)', 'rgb(0, 68, 148)'] },
  warning: { light: ['rgb(168, 95, 0)', 'rgb(255, 226, 184)'], dark: ['rgb(255, 185, 92)', 'rgb(106, 61, 0)'] },
};

export const JETON_INDICATEUR = '--mat-progress-bar-active-indicator-color';
export const JETON_PISTE = '--mat-progress-bar-track-color';

export function sourceStories(): string {
  if (!existe(FICHIER_STORIES)) throw new Error(`${FICHIER_STORIES} absent`);
  return lire(FICHIER_STORIES);
}

export function sourceScss(): string {
  if (!existe(SCSS_BARRE)) throw new Error(`${SCSS_BARRE} absent`);
  return lire(SCSS_BARRE);
}

/** Texte entre les parenthèses de `preview.meta(…)`. */
export function texteMeta(source: string): string {
  const i = source.indexOf('preview.meta(');
  if (i < 0) throw new Error(`${FICHIER_STORIES} : preview.meta( introuvable`);
  return entreDelimiteurs(source, i, '(');
}

// ---------- code d'intégration attendu (critère 8) ----------

const BARRE = (attrs: string): string => `<mat-progress-bar ${attrs} aria-label="Chargement" />`;

/** Lignes attendues du code affiché de `Modes`, `Limits` et `Colors`. */
export const LIGNES_PAR_STORY: Record<(typeof TROIS)[number], string[]> = {
  Modes: [
    BARRE('mode="determinate" value="60"'),
    BARRE('mode="indeterminate"'),
    BARRE('mode="buffer" value="40" bufferValue="70"'),
    BARRE('mode="query"'),
  ],
  Limits: [BARRE('mode="determinate" value="0"'), BARRE('mode="determinate" value="100"')],
  Colors: COULEURS.map((c) => BARRE(`mode="determinate" value="60"${c === 'primary' ? '' : ` class="${c}"`}`)),
};

/** Libellés visibles qui précèdent chaque barre (critère 7). */
export const LIBELLES: Record<(typeof TROIS)[number], string[]> = {
  Modes: ['Déterminé', 'Indéterminé', 'Tampon', 'Requête'],
  Limits: ['0 %', '100 %'],
  Colors: [...COULEURS],
};

// ---------- banc de rendu ----------

export const avecChrome = !!CHROME;
export const titre = (t: string): string => `Spec #46 — ${t}${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`;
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
  await pause(300);
}

type Preview = { __STORYBOOK_PREVIEW__: { storyStoreValue: { loadStory(o: { storyId: string }): Promise<Record<string, unknown>> } } };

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

export interface MesureBarre {
  /** Attribut `aria-label` (null s'il est absent). */
  nom: string | null;
  role: string | null;
  mode: string | null;
  valuemin: string | null;
  valuemax: string | null;
  /** `null` si l'attribut est absent (indeterminate, query). */
  valuenow: string | null;
  tabindex: string | null;
  classes: string[];
  /** `transform` calculé de l'hôte (`matrix(-1, 0, 0, 1, 0, 0)` en query). */
  transformHote: string;
  largeur: number;
  hauteur: number;
  /** `style.transform` de la barre active (2ᵉ `div` enfant direct). */
  transformActive: string;
  /** `border-top-color` du `span` de la barre active. */
  indicateur: string;
  /** `background-color` de la barre de piste (1ᵉʳ `div` du conteneur de piste). */
  piste: string;
  /** `style.flexBasis` de la barre de piste. */
  flexBasis: string;
  /** Second `div` du conteneur de piste (points) présent. */
  points: boolean;
  /** Les trois `div` enfants directs sont `aria-hidden="true"`. */
  enfantsCaches: boolean;
  /** Jetons de couleur de l'hôte (espaces retirés, chaîne vide s'ils ne sont pas posés). */
  jetonIndicateur: string;
  jetonPiste: string;
}

/**
 * Mesure toutes les barres (`mat-progress-bar`) de `#storybook-root`, dans l'ordre du document. La structure interne
 * est lue par la position (`:scope > div:nth-of-type(n)`), jamais par un nom de classe (spec, « Structure lue »).
 */
export async function mesurerBarres(page: Page): Promise<MesureBarre[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('#storybook-root mat-progress-bar')].map((hote) => {
      const style = getComputedStyle(hote);
      const rect = hote.getBoundingClientRect();
      const enfants = [...hote.querySelectorAll(':scope > div')];
      const conteneur = hote.querySelector(':scope > div:nth-of-type(1)');
      const active = hote.querySelector(':scope > div:nth-of-type(2)');
      const barrePiste = conteneur?.querySelector(':scope > div:nth-of-type(1)') as HTMLElement | null;
      const indicateur = active?.querySelector(':scope > span') ?? null;
      const sans = (v: string): string => v.replace(/\s+/g, '');
      return {
        nom: hote.getAttribute('aria-label'),
        role: hote.getAttribute('role'),
        mode: hote.getAttribute('mode'),
        valuemin: hote.getAttribute('aria-valuemin'),
        valuemax: hote.getAttribute('aria-valuemax'),
        valuenow: hote.getAttribute('aria-valuenow'),
        tabindex: hote.getAttribute('tabindex'),
        classes: [...hote.classList],
        transformHote: style.transform,
        largeur: rect.width,
        hauteur: rect.height,
        transformActive: (active as HTMLElement | null)?.style.transform ?? '',
        indicateur: indicateur ? getComputedStyle(indicateur).borderTopColor : '',
        piste: barrePiste ? getComputedStyle(barrePiste).backgroundColor : '',
        flexBasis: barrePiste?.style.flexBasis ?? '',
        points: !!conteneur?.querySelector(':scope > div:nth-of-type(2)'),
        enfantsCaches: enfants.length === 3 && enfants.every((e) => e.getAttribute('aria-hidden') === 'true'),
        jetonIndicateur: sans(style.getPropertyValue('--mat-progress-bar-active-indicator-color')),
        jetonPiste: sans(style.getPropertyValue('--mat-progress-bar-track-color')),
      };
    }),
  );
}

/** Noms accessibles (arbre d'accessibilité de Chrome) des nœuds de rôle `progressbar`, dans l'ordre. */
export async function nomsAccessibles(page: Page): Promise<string[]> {
  type Noeud = { role?: string; name?: string; children?: Noeud[] };
  const racine = (await page.accessibility.snapshot({ interestingOnly: false })) as Noeud | null;
  const noms: string[] = [];
  const parcourir = (n: Noeud): void => {
    if (n.role === 'progressbar') noms.push(n.name ?? '');
    for (const e of n.children ?? []) parcourir(e);
  };
  if (racine) parcourir(racine);
  return noms;
}

/** Nombre d'éléments qui correspondent à `selecteur`. */
export async function nombreDElements(page: Page, selecteur: string): Promise<number> {
  return page.evaluate((s) => document.querySelectorAll(s).length, selecteur);
}

/** Valeur (espaces retirés) des variables d'une couleur lues sur `<html>`. */
export async function variablesHtml(page: Page, c: Couleur): Promise<Variables> {
  const v = variables(c);
  return page.evaluate((noms) => {
    const lireVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).replace(/\s+/g, '');
    return { fg: lireVar(noms.fg), container: lireVar(noms.container) };
  }, v);
}

/** Couleurs résolues (sonde) de `fg` et `container`. */
export async function couleursResolues(page: Page, c: Couleur): Promise<Variables> {
  const v = variables(c);
  return { fg: await resoudre(page, v.fg), container: await resoudre(page, v.container) };
}

export const TOLERANCE = 1;
export const proche = (a: number, b: number, tolerance = TOLERANCE): boolean => Math.abs(a - b) <= tolerance;
export const sans = (s: string): string => s.replace(/\s+/g, '').toLowerCase();

/**
 * Écarts d'une barre avec le gabarit commun des critères 6 et 7 (rôle, bornes, tabindex, largeur 320, hauteur 4,
 * nom) ; liste vide si conforme. `nom` : nom attendu.
 */
export function ecartsCommuns(b: MesureBarre, nom: string): string[] {
  const e: string[] = [];
  if (b.role !== 'progressbar') e.push(`role ${b.role}`);
  if (b.nom !== nom) e.push(`aria-label ${JSON.stringify(b.nom)} (attendu ${JSON.stringify(nom)})`);
  if (b.valuemin !== '0') e.push(`aria-valuemin ${b.valuemin}`);
  if (b.valuemax !== '100') e.push(`aria-valuemax ${b.valuemax}`);
  if (b.tabindex !== '-1') e.push(`tabindex ${b.tabindex}`);
  if (!proche(b.largeur, 320)) e.push(`largeur ${b.largeur}`);
  if (!proche(b.hauteur, 4, 0.5)) e.push(`hauteur ${b.hauteur}`);
  return e;
}

/** Texte (espaces normalisés, insécables compris) de `#storybook-root`. */
export async function texteRacine(page: Page): Promise<string> {
  return page.evaluate(() => (document.querySelector('#storybook-root')?.textContent ?? '').replace(/[\s  ]+/g, ' '));
}
