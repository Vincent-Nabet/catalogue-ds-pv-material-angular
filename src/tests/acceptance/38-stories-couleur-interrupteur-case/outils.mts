// Outils des tests d'acceptation de la spec #38 (couleur des stories de l'interrupteur et de la
// case à cocher), exécutés dans Node. Les outils génériques (commandes, git, découpage du texte
// source, Storybook construit, serveur HTTP local, Chrome, canal de la preview) viennent de
// 30-interrupteur-stories/outils.mts et 34-case-a-cocher-stories/outils.mts ; ici : les données de
// la spec (couleurs, variables, jetons), l'analyse du CSS compilé, et les mesures de rendu.
import { resolve } from 'node:path';
import type { Browser, Page } from 'puppeteer-core';
import {
  type Evenement,
  attendreFin,
  changerArgs as changerArgsGenerique,
  evenements,
  exigerDansIndex,
} from '../30-interrupteur-stories/outils.mts';

export {
  CHROME,
  RACINE,
  RAISON_SANS_CHROME,
  type EntreeIndex,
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
  interrupteurs,
  lancerChrome,
  lire,
  plageMain,
  scriptAxe,
  servirStatique,
} from '../30-interrupteur-stories/outils.mts';
export { attendue, cases } from '../34-case-a-cocher-stories/outils.mts';

import { RACINE, existe, lire } from '../30-interrupteur-stories/outils.mts';

// ---------- données de la spec ----------

/** COLORS : les 7 valeurs, dans cet ordre. `primary` n'a jamais de classe. */
export const COULEURS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
export type Couleur = (typeof COULEURS)[number];
/** Les 6 classes. */
export const CLASSES = COULEURS.filter((c): c is Exclude<Couleur, 'primary'> => c !== 'primary');
export type Classe = (typeof CLASSES)[number];

export type Role = 'fg' | 'onFg' | 'container' | 'onContainer';

/** Variables de couleur d'une classe (spec, « Variables de couleur »). */
export function variables(c: Classe): Record<Role, string> {
  const base = ['secondary', 'tertiary', 'error'].includes(c) ? '--mat-sys-' : '--app-color-';
  return {
    fg: `${base}${c}`,
    onFg: `${base}on-${c}`,
    container: `${base}${c}-container`,
    onContainer: `${base}on-${c}-container`,
  };
}

/** Jetons `--mat-checkbox-*` de l'état sélectionné (critère 3) : [nom sans préfixe, rôle]. */
export const JETONS_CASE_SELECTIONNE: readonly (readonly [string, Role])[] = [
  ['selected-icon-color', 'fg'],
  ['selected-hover-icon-color', 'fg'],
  ['selected-focus-icon-color', 'fg'],
  ['selected-checkmark-color', 'onFg'],
  ['selected-hover-state-layer-color', 'fg'],
  ['selected-focus-state-layer-color', 'fg'],
  ['selected-pressed-state-layer-color', 'fg'],
];

/** Jetons `--mat-checkbox-*` de `error` seulement (critère 4) : tous valent `--mat-sys-error`. */
export const JETONS_CASE_ERREUR = [
  'unselected-icon-color',
  'unselected-hover-icon-color',
  'unselected-focus-icon-color',
  'unselected-hover-state-layer-color',
  'unselected-focus-state-layer-color',
  'unselected-pressed-state-layer-color',
  'label-text-color',
] as const;

/** Jetons `--mat-slide-toggle-*` de l'état allumé (critère 5). */
export const JETONS_INTERRUPTEUR: readonly (readonly [string, Role])[] = [
  ['selected-track-color', 'fg'],
  ['selected-hover-track-color', 'fg'],
  ['selected-focus-track-color', 'fg'],
  ['selected-pressed-track-color', 'fg'],
  ['selected-handle-color', 'onFg'],
  ['selected-hover-handle-color', 'container'],
  ['selected-focus-handle-color', 'container'],
  ['selected-pressed-handle-color', 'container'],
  ['selected-icon-color', 'onContainer'],
  ['selected-hover-state-layer-color', 'fg'],
  ['selected-focus-state-layer-color', 'fg'],
  ['selected-pressed-state-layer-color', 'fg'],
];

/** Tableau des mesures (spec, thème `app`) : [carré, coche] en `rgb(...)`, clair puis sombre. */
export const TABLEAU: Record<Couleur, { light: [string, string]; dark: [string, string] }> = {
  primary: { light: ['rgb(134, 163, 21)', 'rgb(26, 26, 26)'], dark: ['rgb(188, 208, 120)', 'rgb(38, 48, 0)'] },
  secondary: { light: ['rgb(65, 84, 0)', 'rgb(255, 255, 255)'], dark: ['rgb(189, 197, 154)', 'rgb(41, 48, 21)'] },
  tertiary: { light: ['rgb(60, 241, 154)', 'rgb(0, 56, 33)'], dark: ['rgb(139, 215, 168)', 'rgb(0, 57, 31)'] },
  error: { light: ['rgb(179, 38, 30)', 'rgb(255, 255, 255)'], dark: ['rgb(255, 180, 171)', 'rgb(105, 0, 5)'] },
  success: { light: ['rgb(71, 122, 20)', 'rgb(26, 26, 26)'], dark: ['rgb(165, 214, 106)', 'rgb(28, 55, 0)'] },
  info: { light: ['rgb(0, 102, 255)', 'rgb(255, 255, 255)'], dark: ['rgb(173, 198, 255)', 'rgb(0, 46, 105)'] },
  warning: { light: ['rgb(168, 95, 0)', 'rgb(26, 26, 26)'], dark: ['rgb(255, 185, 92)', 'rgb(72, 41, 0)'] },
};

export interface Composant {
  nom: 'case' | 'interrupteur';
  fichier: string;
  titre: string;
  prefixe: string;
  hote: 'mat-checkbox' | 'mat-slide-toggle';
  jeton: '--mat-checkbox-' | '--mat-slide-toggle-';
  scss: string;
  playground: string;
  colors: string;
  docs: string;
  /** Contrôles attendus de `controls.include` (critère 8), `color` compris. */
  controles: string[];
  /** Noms de story attendus dans `index.json` (critère 12), dans l'ordre. */
  stories: string[];
  /** Exports correspondants, dans l'ordre. */
  exports: string[];
  /** Args du Playground à leur défaut. */
  defauts: Record<string, unknown>;
}

const CASE_PREFIXE = 'formulaires-case-à-cocher';
const INT_PREFIXE = 'formulaires-interrupteur';

export const CASE: Composant = {
  nom: 'case',
  fichier: '.storybook/stories/case-a-cocher.stories.ts',
  titre: 'Formulaires/Case à cocher',
  prefixe: CASE_PREFIXE,
  hote: 'mat-checkbox',
  jeton: '--mat-checkbox-',
  scss: 'src/styles/material-angular/checkbox.scss',
  playground: `${CASE_PREFIXE}--playground`,
  colors: `${CASE_PREFIXE}--colors`,
  docs: `${CASE_PREFIXE}--docs`,
  controles: ['checked', 'indeterminate', 'color', 'state', 'labelPosition', 'required', 'label', 'ariaLabel'],
  stories: ['Playground', 'Colors', 'States', 'Disabled', 'Variants', 'Options', 'Nested'],
  exports: ['Playground', 'Colors', 'States', 'Disabled', 'Variants', 'Options', 'Nested'],
  defauts: { checked: false, indeterminate: false, color: 'primary', state: 'enabled', labelPosition: 'after', required: false, label: 'Libellé', ariaLabel: 'Tout sélectionner' },
};

export const INTERRUPTEUR: Composant = {
  nom: 'interrupteur',
  fichier: '.storybook/stories/interrupteur.stories.ts',
  titre: 'Formulaires/Interrupteur',
  prefixe: INT_PREFIXE,
  hote: 'mat-slide-toggle',
  jeton: '--mat-slide-toggle-',
  scss: 'src/styles/material-angular/slide-toggle.scss',
  playground: `${INT_PREFIXE}--playground`,
  colors: `${INT_PREFIXE}--colors`,
  docs: `${INT_PREFIXE}--docs`,
  controles: ['checked', 'color', 'state', 'hideIcon', 'labelPosition', 'fullWidth', 'label', 'ariaLabel'],
  stories: ['Playground', 'Colors', 'States', 'Variants', 'Disabled', 'Options', 'Square Shape'],
  exports: ['Playground', 'Colors', 'States', 'Variants', 'Disabled', 'Options', 'SquareShape'],
  defauts: { checked: false, color: 'primary', state: 'enabled', hideIcon: false, labelPosition: 'after', fullWidth: false, label: 'Libellé', ariaLabel: 'Mode avion' },
};

export const COMPOSANTS = [CASE, INTERRUPTEUR] as const;

/** Id d'une story d'un composant : `idStory(CASE, 'Colors')`. */
export const idStory = (c: Composant, nom: string): string => `${c.prefixe}--${nom.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`;

/** Les 7 ids du composant, dans l'ordre de `stories`. */
export const idsStories = (c: Composant): string[] => c.exports.map((e) => idStory(c, e));

export function sourceStories(c: Composant): string {
  if (!existe(c.fichier)) throw new Error(`${c.fichier} absent`);
  return lire(c.fichier);
}

// ---------- analyse du CSS compilé (sans dépendance) ----------

export interface RegleCss {
  /** Sélecteur tel qu'écrit (espaces normalisés). */
  selecteur: string;
  /** Blocs `@…` englobants, du plus externe au plus interne (ex. `@layer material-angular`). */
  contexte: string[];
  declarations: [string, string][];
}

/** Compile `src/styles.scss` avec l'API JS de `sass` (critère 1). */
export async function compilerStyles(): Promise<string> {
  const sass = await import('sass');
  const r = sass.compile(resolve(RACINE, 'src/styles.scss'), { loadPaths: [resolve(RACINE, 'node_modules')], logger: sass.Logger.silent });
  return r.css;
}

const normaliser = (t: string): string => t.replace(/\s+/g, ' ').trim();

/** Positions de `{` ouvrante → index de la `}` fermante correspondante (-1 si absente). */
function finDuBloc(texte: string, ouvrante: number): number {
  let profondeur = 0;
  let chaine: string | null = null;
  for (let j = ouvrante; j < texte.length; j++) {
    const c = texte[j];
    if (chaine) {
      if (c === '\\') j++;
      else if (c === chaine) chaine = null;
    } else if (c === '"' || c === "'") chaine = c;
    else if (c === '{') profondeur++;
    else if (c === '}' && --profondeur === 0) return j;
  }
  return -1;
}

/** Sépare `texte` sur `separateur` hors parenthèses et chaînes. */
export function separerHorsParentheses(texte: string, separateur: string): string[] {
  const morceaux: string[] = [];
  let profondeur = 0;
  let chaine: string | null = null;
  let debut = 0;
  for (let j = 0; j < texte.length; j++) {
    const c = texte[j];
    if (chaine) {
      if (c === '\\') j++;
      else if (c === chaine) chaine = null;
    } else if (c === '"' || c === "'") chaine = c;
    else if (c === '(' || c === '[') profondeur++;
    else if (c === ')' || c === ']') profondeur--;
    else if (c === separateur && profondeur === 0) {
      morceaux.push(texte.slice(debut, j));
      debut = j + 1;
    }
  }
  morceaux.push(texte.slice(debut));
  return morceaux;
}

function declarations(corps: string): [string, string][] {
  const resultat: [string, string][] = [];
  for (const brut of separerHorsParentheses(corps, ';')) {
    const i = brut.indexOf(':');
    if (i < 0 || !brut.trim()) continue;
    resultat.push([brut.slice(0, i).trim(), normaliser(brut.slice(i + 1))]);
  }
  return resultat;
}

const AT_REGLES_GROUPE = /^@(layer|media|supports|container|scope|document)\b/;

/** Découpe un CSS compilé (Dart Sass : règles à plat, sans imbrication) en règles. */
export function analyserCss(css: string): RegleCss[] {
  const texte = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const regles: RegleCss[] = [];
  const lire = (depuis: number, contexte: string[]): number => {
    let i = depuis;
    for (;;) {
      let j = i;
      let profondeur = 0;
      let chaine: string | null = null;
      for (; j < texte.length; j++) {
        const c = texte[j];
        if (chaine) {
          if (c === '\\') j++;
          else if (c === chaine) chaine = null;
        } else if (c === '"' || c === "'") chaine = c;
        else if (c === '(') profondeur++;
        else if (c === ')') profondeur--;
        else if (profondeur === 0 && (c === '{' || c === ';' || c === '}')) break;
      }
      if (j >= texte.length) return j;
      const prelude = normaliser(texte.slice(i, j));
      const c = texte[j];
      if (c === '}') return j + 1;
      if (c === ';') {
        i = j + 1;
        continue;
      }
      if (prelude.startsWith('@')) {
        if (AT_REGLES_GROUPE.test(prelude)) {
          i = lire(j + 1, [...contexte, prelude]);
        } else {
          const fin = finDuBloc(texte, j);
          i = fin < 0 ? texte.length : fin + 1;
        }
      } else {
        const fin = finDuBloc(texte, j);
        if (fin < 0) return texte.length;
        regles.push({ selecteur: prelude, contexte, declarations: declarations(texte.slice(j + 1, fin)) });
        i = fin + 1;
      }
    }
  };
  lire(0, []);
  return regles;
}

/** Sélecteurs d'une règle, séparés sur les virgules de premier niveau (`:is(a, b)` reste entier). */
export function selecteurs(regle: RegleCss): string[] {
  return separerHorsParentheses(regle.selecteur, ',').map(normaliser);
}

// ---------- Storybook : ouverture d'une story ----------

const ECOUTE_CANAL = `(() => {
  const evenements = [];
  window.__evenementsAcceptation = evenements;
  const suivis = ['storyFinished', 'storyRendered', 'playFunctionThrewException', 'storyThrewException', 'storyErrored', 'storyMissing', 'docsRendered', 'storyArgsUpdated'];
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

export interface OptionsStory {
  scheme?: 'light' | 'dark';
  /** `app` (Design system, défaut) ou `azur` (palette Material). */
  theme?: 'app' | 'azur';
}

export interface StoryOuverte {
  page: Page;
  evenements: Evenement[];
}

/** Ouvre une story et attend sa fin (play compris) ; échec explicite si elle n'est pas dans l'index. */
export async function ouvrirStory(navigateur: Browser, base: string, id: string, { scheme = 'light', theme = 'app' }: OptionsStory = {}): Promise<StoryOuverte> {
  exigerDansIndex(id);
  const page = await navigateur.newPage();
  await page.evaluateOnNewDocument(ECOUTE_CANAL);
  await page.goto(`${base}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story&globals=theme:${theme};scheme:${scheme}`, { waitUntil: 'load' });
  return { page, evenements: await attendreFin(page, id) };
}

/** Règle les args par le canal (les autres à leur défaut) et attend le nouveau rendu et les transitions. */
export async function regler(page: Page, c: Composant, args: Record<string, unknown>): Promise<void> {
  await changerArgsGenerique(page, c.playground, { ...c.defauts, ...args });
  await pause(450);
}

export const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export { evenements };

// ---------- sondes et mesures ----------

/** Couleur résolue d'une variable : couleur calculée d'une sonde `<span>` sous `#storybook-root`. */
export async function resoudre(page: Page, variable: string): Promise<string> {
  return page.evaluate((v) => {
    const sonde = document.createElement('span');
    sonde.style.color = `var(${v})`;
    document.querySelector('#storybook-root')?.appendChild(sonde);
    const couleur = getComputedStyle(sonde).color;
    sonde.remove();
    return couleur;
  }, variable);
}

export type Resolues = Record<Role, string>;

/** Couleurs résolues des 4 variables d'une classe. */
export async function couleursResolues(page: Page, c: Classe): Promise<Resolues> {
  const v = variables(c);
  return { fg: await resoudre(page, v.fg), onFg: await resoudre(page, v.onFg), container: await resoudre(page, v.container), onContainer: await resoudre(page, v.onContainer) };
}

/** Valeurs brutes des variables d'une classe lues sur `<html>`, espaces retirés. */
export async function variablesHtml(page: Page, c: Classe): Promise<Record<Role, string>> {
  const v = variables(c);
  return page.evaluate((noms) => {
    const lireVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).replace(/\s+/g, '');
    return { fg: lireVar(noms.fg), onFg: lireVar(noms.onFg), container: lireVar(noms.container), onContainer: lireVar(noms.onContainer) };
  }, v);
}

/** Valeur (espaces retirés) de chaque jeton `<préfixe><nom>` posé sur l'hôte n° `rang`. */
export async function jetons(page: Page, c: Composant, rang: number, noms: readonly string[]): Promise<Record<string, string>> {
  return page.evaluate(
    (hote, indice, prefixe, liste) => {
      const el = document.querySelectorAll(`#storybook-root ${hote}`)[indice];
      if (!el) throw new Error(`${hote} n° ${indice + 1} absent`);
      return Object.fromEntries(liste.map((n) => [n, getComputedStyle(el).getPropertyValue(prefixe + n).replace(/\s+/g, '')]));
    },
    c.hote,
    rang,
    c.jeton,
    [...noms],
  );
}

/** Jetons attendus : nom → valeur brute de la variable du rôle. */
export function jetonsAttendus(table: readonly (readonly [string, Role])[], v: Record<Role, string>): Record<string, string> {
  return Object.fromEntries(table.map(([nom, role]) => [nom, v[role]]));
}

export const tousVides = (noms: readonly string[]): Record<string, string> => Object.fromEntries(noms.map((n) => [n, '']));

/** Classes de l'hôte n° `rang`. */
export async function classesHote(page: Page, c: Composant, rang: number): Promise<string[]> {
  return page.evaluate((hote, i) => [...(document.querySelectorAll(`#storybook-root ${hote}`)[i]?.classList ?? [])], c.hote, rang);
}

export async function nombreHotes(page: Page, c: Composant): Promise<number> {
  return page.evaluate((hote) => document.querySelectorAll(`#storybook-root ${hote}`).length, c.hote);
}

export interface MesureCase {
  carreFond: string;
  carreContour: string;
  coche: string;
  barre: string;
  libelle: string;
}

/** Couleurs rendues de la case n° `rang` (carré : l'élément qui suit l'`<input>`, coche, barre, libellé). */
export async function mesurerCase(page: Page, rang = 0): Promise<MesureCase> {
  return page.evaluate((i) => {
    const input = document.querySelectorAll('#storybook-root mat-checkbox input[type="checkbox"]')[i];
    if (!input) throw new Error(`case n° ${i + 1} absente`);
    const hote = input.closest('mat-checkbox') as Element;
    // Carré : le frère suivant de l'<input> qui contient la coche (svg) : `.mdc-checkbox__background` dans Material 22.3.0
    // (le frère immédiat est l'élément d'ondulation).
    let carre = input.nextElementSibling;
    while (carre && !carre.querySelector('svg')) carre = carre.nextElementSibling;
    const css = (el: Element | null, p: string) => (el ? getComputedStyle(el).getPropertyValue(p) : 'absent');
    let libelle = '';
    const marcheur = document.createTreeWalker(hote, NodeFilter.SHOW_TEXT);
    while (marcheur.nextNode()) {
      if ((marcheur.currentNode.textContent ?? '').trim()) {
        libelle = css(marcheur.currentNode.parentElement, 'color');
        break;
      }
    }
    return {
      carreFond: css(carre, 'background-color'),
      carreContour: css(carre, 'border-top-color'),
      coche: css(carre?.querySelector('.mdc-checkbox__checkmark') ?? null, 'color'),
      barre: css(carre?.querySelector('.mdc-checkbox__mixedmark') ?? null, 'border-top-color'),
      libelle,
    };
  }, rang);
}

export interface MesureInterrupteur {
  /** Piste allumée (`::after` de la piste). */
  pisteAllumee: string;
  /** Piste éteinte (`::before` de la piste). */
  pisteEteinte: string;
  /** Poignée (`::after`). */
  poignee: string;
  libelle: string;
}

/** Couleurs rendues de l'interrupteur n° `rang` (pseudo-éléments de la piste et de la poignée, libellé). */
export async function mesurerInterrupteur(page: Page, rang = 0): Promise<MesureInterrupteur> {
  return page.evaluate((i) => {
    const hote = document.querySelectorAll('#storybook-root mat-slide-toggle')[i];
    if (!hote) throw new Error(`interrupteur n° ${i + 1} absent`);
    const piste = hote.querySelector('.mdc-switch__track');
    const poignee = hote.querySelector('.mdc-switch__handle');
    const fond = (el: Element | null, pseudo: string) => (el ? getComputedStyle(el, pseudo).backgroundColor : 'absent');
    let libelle = '';
    const marcheur = document.createTreeWalker(hote, NodeFilter.SHOW_TEXT);
    while (marcheur.nextNode()) {
      if ((marcheur.currentNode.textContent ?? '').trim()) {
        const parent = marcheur.currentNode.parentElement;
        libelle = parent ? getComputedStyle(parent).color : '';
        break;
      }
    }
    return { pisteAllumee: fond(piste, '::after'), pisteEteinte: fond(piste, '::before'), poignee: fond(poignee, '::after'), libelle };
  }, rang);
}

/** Centre de l'élément interactif (`input` de la case, bouton `switch`) n° `rang`, en coordonnées de la fenêtre. */
export async function centreInteractif(page: Page, c: Composant, rang = 0): Promise<{ x: number; y: number }> {
  return page.evaluate(
    (hote, i) => {
      const el = document.querySelectorAll(`#storybook-root ${hote}`)[i];
      if (!el) throw new Error(`${hote} n° ${i + 1} absent`);
      const r = el.getBoundingClientRect();
      return { x: r.left + Math.min(r.width / 2, 20), y: r.top + r.height / 2 };
    },
    c.hote,
    rang,
  );
}

/** `nom` de chaque classe de l'hôte n° `rang` hors classes d'Angular et de Material. */
export const classesCouleur = (classes: string[]): string[] => classes.filter((k) => (CLASSES as readonly string[]).includes(k));

export type { Evenement };
