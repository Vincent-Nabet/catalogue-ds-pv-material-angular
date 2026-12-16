// Outils des tests d'acceptation de la spec #34 (stories de la case à cocher), exécutés dans Node.
// Les outils génériques (commandes, git, découpage du texte source, Storybook construit, serveur
// HTTP local, Chrome, canal de la preview) viennent de 30-interrupteur-stories/outils.mts ; ici,
// ce qui est propre à la case : ids avec accent, lecture des `input[type=checkbox]`, gestes et
// appels d'une fonction `play`.
import type { Browser, Page } from 'puppeteer-core';
import {
  type Evenement,
  attendreFin,
  changerArgs as changerArgsSansBilan,
  evenements,
  exigerDansIndex,
  existe,
  lire,
} from '../30-interrupteur-stories/outils.mts';

export {
  CHROME,
  INVENTAIRE_TS,
  MAIN_TS,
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
  lancerChrome,
  plageMain,
  scriptAxe,
  servirStatique,
} from '../30-interrupteur-stories/outils.mts';

export const FICHIER_STORIES = '.storybook/stories/case-a-cocher.stories.ts';
export const TITRE = 'Formulaires/Case à cocher';
/** Storybook garde l'accent dans l'id (« Trois pièges mesurés » de la spec). */
export const PREFIXE = 'formulaires-case-à-cocher';
export const DOCS = `${PREFIXE}--docs`;

/** Les 6 stories de la spec, dans l'ordre : export → id. */
export const STORIES = {
  Playground: `${PREFIXE}--playground`,
  States: `${PREFIXE}--states`,
  Disabled: `${PREFIXE}--disabled`,
  Variants: `${PREFIXE}--variants`,
  Options: `${PREFIXE}--options`,
  Nested: `${PREFIXE}--nested`,
} as const;
export type NomStory = keyof typeof STORIES;

/** Les 8 contrôles du critère 1 (spec #38, critère 8 : `color` en 3ᵉ position), dans l'ordre. */
export const CONTROLES = ['checked', 'indeterminate', 'color', 'state', 'labelPosition', 'required', 'label', 'ariaLabel'];

/** Défauts du Playground (critère 4), sans `color` (spec #38 : `color` vaut `primary` par défaut, absent = primary). */
export const DEFAUTS = {
  checked: false,
  indeterminate: false,
  state: 'enabled',
  labelPosition: 'after',
  required: false,
  label: 'Libellé',
  ariaLabel: 'Tout sélectionner',
};

/** Texte du fichier de stories ; échec explicite s'il n'existe pas. */
export function sourceStories(): string {
  if (!existe(FICHIER_STORIES)) throw new Error(`${FICHIER_STORIES} absent`);
  return lire(FICHIER_STORIES);
}

// ---------- preview de Storybook ----------

/**
 * Script injecté avant le chargement de la preview. Il enregistre :
 * - les événements du canal utiles à la spec (même variable que les outils de #30, lue par
 *   `evenements`, `attendreFin` et `bilanFin`), plus les appels de `storybook/test` ;
 * - les gestes reçus par la page : clics et touches (cible comprise), et appels de la méthode
 *   native `click()` sur un `<input>` (elle n'émet aucun événement sur une case désactivée). Ils
 *   vont dans la même liste que les événements, pour garder l'ordre (`deroule`).
 */
const ECOUTE = `(() => {
  const evenements = [];
  window.__evenementsAcceptation = evenements;
  const geste = (type, cible) => evenements.push({ type: 'geste', charge: type + ' ' + nom(cible) });
  const nom = (n) => {
    if (n === document.body || n === document.documentElement) return '<body>';
    const hote = n instanceof Element ? n.closest('mat-checkbox') : null;
    return hote ? (hote.textContent ?? '').trim() : (n && n.nodeName) || '';
  };
  const estCase = (n) => n instanceof HTMLInputElement && n.type === 'checkbox';
  document.addEventListener('click', (e) => { if (estCase(e.target)) geste('clic', e.target); }, true);
  document.addEventListener('keydown', (e) => geste('touche ' + (e.key === ' ' ? 'Espace' : e.key), e.target), true);
  const natif = HTMLElement.prototype.click;
  HTMLElement.prototype.click = function () {
    if (estCase(this)) geste('click()', this);
    return natif.call(this);
  };
  const suivis = ['storyFinished', 'storyRendered', 'playFunctionThrewException', 'storyThrewException', 'storyErrored', 'storyMissing', 'docsRendered', 'storyArgsUpdated', 'storybook/instrumenter/call'];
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
  /** Active l'instrumentation de `storybook/test` hors du gestionnaire (paramètre d'URL `instrument=true`). */
  instrumenter?: boolean;
}

export interface StoryOuverte {
  page: Page;
  evenements: Evenement[];
}

/** Ouvre une story et attend sa fin (play compris) ; échec explicite si elle n'est pas dans l'index. */
export async function ouvrirStory(navigateur: Browser, base: string, id: string, options: OptionsStory = {}): Promise<StoryOuverte> {
  exigerDansIndex(id);
  const page = await navigateur.newPage();
  await page.evaluateOnNewDocument(ECOUTE);
  const suffixe = options.instrumenter ? '&instrument=true' : '';
  await page.goto(`${base}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story&globals=theme:app;scheme:${options.scheme ?? 'light'}${suffixe}`, { waitUntil: 'load' });
  return { page, evenements: await attendreFin(page, id) };
}

/** Règle les args (les autres à leur défaut) par le canal et renvoie les événements du nouveau rendu. */
export async function changerArgs(page: Page, id: string, args: Partial<typeof DEFAUTS>): Promise<Evenement[]> {
  const avant = (await evenements(page)).length;
  await changerArgsSansBilan(page, id, { ...DEFAUTS, ...args });
  return (await evenements(page)).slice(avant);
}

/** Appel d'une fonction de `storybook/test`, publié par l'instrumentation de Storybook. */
interface Appel {
  id: string;
  method: string;
  path: (string | { __callId__: string })[];
  args: unknown[];
  status: string;
}

/**
 * Déroulé d'une fonction `play`, dans l'ordre : gestes reçus par la page (`clic X`, `click() X`,
 * `touche Espace X`), assertions réussies (`X not.toBeChecked()`,
 * `X toHaveAttribute("aria-checked","mixed")`) et `waitFor()`. `X` est le nom donné à
 * `getByRole('checkbox', { name })` : une case trouvée autrement n'est pas nommée. Les assertions
 * demandent une story ouverte avec `instrumenter: true`.
 */
export function deroule(evts: Evenement[]): string[] {
  const appels = new Map<string, Appel>();
  const nommer = (valeur: unknown): string => {
    const v = valeur as { __callId__?: string; __element__?: { localName: string } } | null;
    const appel = v?.__callId__ ? appels.get(v.__callId__) : undefined;
    const [role, options] = (appel?.method === 'getByRole' ? appel.args : []) as [string?, { name?: unknown }?];
    if (role === 'checkbox' && typeof options?.name === 'string') return options.name;
    return v?.__element__ ? `<${v.__element__.localName}>` : JSON.stringify(valeur);
  };
  const trace: string[] = [];
  for (const e of evts) {
    if (e.type === 'geste') trace.push(String(e.charge));
    if (e.type !== 'storybook/instrumenter/call') continue;
    const appel = e.charge as Appel;
    appels.set(appel.id, appel);
    if (appel.status !== 'done') continue;
    if (appel.method === 'waitFor') trace.push('waitFor()');
    const [source, ...modificateurs] = appel.path;
    const attente = typeof source === 'object' ? appels.get(source.__callId__) : undefined;
    if (attente?.method === 'expect') {
      trace.push(`${nommer(attente.args[0])} ${[...modificateurs, appel.method].join('.')}(${appel.args.map(nommer).join(',')})`);
    }
  }
  return trace;
}

/** Première étape absente de `trace`, les étapes étant cherchées dans l'ordre ; chaîne vide si toutes y sont. */
export function etapeManquante(trace: string[], etapes: (string | RegExp)[]): string {
  let i = 0;
  for (const etape of etapes) {
    const suite = trace.slice(i).findIndex((t) => (typeof etape === 'string' ? t === etape : etape.test(t)));
    if (suite < 0) return `étape absente ou mal placée : ${etape}\nDéroulé du play :\n  ${trace.join('\n  ')}`;
    i += suite + 1;
  }
  return '';
}

// ---------- cases ----------

export interface Case {
  nom: string;
  /** « décochée », « cochée », « indéterminée » au sens de la spec ; sinon le détail de l'état incohérent. */
  etat: string;
  /** « active », « désactivée », « désactivée focalisable » au sens de la spec ; sinon le détail. */
  activation: string;
  requise: boolean;
  /** Position affichée du texte du libellé ; « aucun » sans texte visible. */
  libelle: string;
}

/**
 * Les cases de `racine` (défaut : `#storybook-root`), dans l'ordre du document. Le rôle `checkbox`
 * est implicite : on cherche l'`<input>` natif. Le nom accessible est celui que calcule Chrome.
 */
export async function cases(page: Page, racine = '#storybook-root'): Promise<Case[]> {
  const resultat: Case[] = [];
  for (const entree of await page.$$(`${racine} input[type="checkbox"]`)) {
    const ax = await page.accessibility.snapshot({ root: entree, interestingOnly: false });
    const infos = await entree.evaluate((el) => {
      const input = el as HTMLInputElement;
      const ariaChecked = input.getAttribute('aria-checked');
      const brut = `checked=${input.checked} indeterminate=${input.indeterminate} aria-checked=${ariaChecked}`;
      const etats: Record<string, string> = {
        'checked=false indeterminate=false aria-checked=null': 'décochée',
        'checked=true indeterminate=false aria-checked=null': 'cochée',
        'checked=false indeterminate=true aria-checked=mixed': 'indéterminée',
      };

      const disabled = input.hasAttribute('disabled');
      const ariaDisabled = input.getAttribute('aria-disabled');
      let activation = `disabled=${disabled} aria-disabled=${ariaDisabled} tabIndex=${input.tabIndex}`;
      if (!disabled && ariaDisabled === null) activation = 'active';
      else if (disabled && ariaDisabled === null) activation = 'désactivée';
      else if (!disabled && ariaDisabled === 'true' && input.tabIndex === 0) activation = 'désactivée focalisable';

      let libelle = 'aucun';
      const hote = input.closest('mat-checkbox');
      const marcheur = hote ? document.createTreeWalker(hote, NodeFilter.SHOW_TEXT) : null;
      while (marcheur?.nextNode()) {
        if (!(marcheur.currentNode.textContent ?? '').trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(marcheur.currentNode);
        const texte = range.getBoundingClientRect();
        const boite = input.getBoundingClientRect();
        if (texte.right <= boite.left + 1) libelle = 'avant';
        else if (texte.left >= boite.right - 1) libelle = 'après';
        else libelle = `chevauche la case (texte ${texte.left}–${texte.right}, case ${boite.left}–${boite.right})`;
        break;
      }
      return { etat: etats[brut] ?? brut, activation, requise: input.hasAttribute('required'), libelle };
    });
    resultat.push({ nom: ax?.name ?? '', ...infos });
  }
  return resultat;
}

/** Case attendue : active, non requise, libellé après, sauf mention contraire. */
export function attendue(nom: string, etat: string, reste: Partial<Case> = {}): Case {
  return { nom, etat, activation: 'active', requise: false, libelle: 'après', ...reste };
}

/** « nom : état » de chaque case, après un court délai : Material retire l'indéterminé de façon asynchrone. */
export async function etats(page: Page): Promise<string[]> {
  await new Promise((r) => setTimeout(r, 200));
  return (await cases(page)).map((c) => `${c.nom} : ${c.etat}`);
}

/** Centre de l'`<input>` n° `rang` de `#storybook-root`, en coordonnées de la fenêtre. */
export async function centre(page: Page, rang: number): Promise<{ x: number; y: number }> {
  return page.evaluate((i) => {
    const input = document.querySelectorAll('#storybook-root input[type="checkbox"]')[i];
    if (!input) throw new Error(`case n° ${i + 1} absente`);
    const r = input.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, rang);
}
