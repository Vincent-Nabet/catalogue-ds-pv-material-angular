// Outils des tests d'acceptation de la spec #30 (stories de l'interrupteur), exécutés dans Node.
// Repris de 28-storybook-storysort/outils.mts (commandes, git) et de rendu-captures (recherche de
// Chrome) ; serveur HTTP local et pilotage de la preview de Storybook par puppeteer-core.
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { homedir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'puppeteer-core';

export const RACINE = fileURLToPath(new URL('../../../..', import.meta.url));

export const FICHIER_STORIES = '.storybook/stories/interrupteur.stories.ts';
export const INVENTAIRE_TS = '.storybook/inventaire.ts';
export const MAIN_TS = '.storybook/main.ts';
export const STATIQUE = resolve(RACINE, 'storybook-static');
export const TITRE = 'Formulaires/Interrupteur';
export const PREFIXE = 'formulaires-interrupteur';

/** Les 6 stories de la spec, dans l'ordre : export → id. */
export const STORIES = {
  Playground: `${PREFIXE}--playground`,
  States: `${PREFIXE}--states`,
  Variants: `${PREFIXE}--variants`,
  Disabled: `${PREFIXE}--disabled`,
  Options: `${PREFIXE}--options`,
  SquareShape: `${PREFIXE}--square-shape`,
} as const;
export type NomStory = keyof typeof STORIES;

export interface Execution {
  code: number | null;
  sortie: string;
}

export function sansAnsi(texte: string): string {
  // eslint-disable-next-line no-control-regex
  return texte.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
}

/** Lance une commande à la racine du dépôt ; sortie = stdout + stderr, codes ANSI retirés. */
export function executer(commande: string, args: string[], timeoutMs = 600_000): Execution {
  const r = spawnSync(commande, args, {
    cwd: RACINE,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1', NG_CLI_ANALYTICS: 'false' },
    shell: process.platform === 'win32',
  });
  return { code: r.status, sortie: sansAnsi(`${r.stdout ?? ''}\n${r.stderr ?? ''}`) };
}

export function git(args: string[]): Execution {
  const r = spawnSync('git', args, { cwd: RACINE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/**
 * Plage des diffs de la spec : `origin/main...HEAD` (base commune avec main, jamais la pointe de
 * main). `ACCEPTANCE_MAIN_REF` remplace `origin/main` si besoin.
 */
export function plageMain(): string {
  return `${process.env['ACCEPTANCE_MAIN_REF'] ?? 'origin/main'}...HEAD`;
}

export function lire(chemin: string): string {
  return readFileSync(resolve(RACINE, chemin), 'utf8');
}

export function existe(chemin: string): boolean {
  return existsSync(resolve(RACINE, chemin));
}

/** Texte du fichier de stories ; échec explicite s'il n'existe pas. */
export function sourceStories(): string {
  if (!existe(FICHIER_STORIES)) throw new Error(`${FICHIER_STORIES} absent`);
  return lire(FICHIER_STORIES);
}

// ---------- découpage du texte source ----------

/** Texte de l'export `export const <nom> = …` jusqu'au prochain `export` de premier niveau (ou la fin). */
export function blocExport(source: string, nom: string): string {
  const re = new RegExp(`^export const ${nom}\\b`, 'm');
  const m = re.exec(source);
  if (!m) return '';
  const reste = source.slice(m.index + m[0].length);
  const suivant = /^(?:export\s|@Component|class\s|function\s|const\s)/m.exec(reste);
  return source.slice(m.index, m.index + m[0].length + (suivant ? suivant.index : reste.length));
}

/** Contenu (sans les délimiteurs) du premier `{…}`, `[…]` ou `(…)` qui suit `debut` dans `texte`. */
export function entreDelimiteurs(texte: string, debut: number, ouvrant = '{'): string {
  const fermant = ({ '{': '}', '[': ']', '(': ')' } as Record<string, string>)[ouvrant];
  const i = texte.indexOf(ouvrant, debut);
  if (i < 0) return '';
  let profondeur = 0;
  let chaine: string | null = null;
  for (let j = i; j < texte.length; j++) {
    const c = texte[j];
    if (chaine) {
      if (c === '\\') j++;
      else if (c === chaine) chaine = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') chaine = c;
    else if (c === ouvrant) profondeur++;
    else if (c === fermant && --profondeur === 0) return texte.slice(i + 1, j);
  }
  return '';
}

/** Clés de premier niveau d'un littéral objet (texte entre accolades). */
export function clesDePremierNiveau(objet: string): string[] {
  const cles: string[] = [];
  let profondeur = 0;
  let chaine: string | null = null;
  let debutSegment = 0;
  const segments: string[] = [];
  for (let j = 0; j < objet.length; j++) {
    const c = objet[j];
    if (chaine) {
      if (c === '\\') j++;
      else if (c === chaine) chaine = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') chaine = c;
    else if ('{[('.includes(c)) profondeur++;
    else if ('}])'.includes(c)) profondeur--;
    else if (c === ',' && profondeur === 0) {
      segments.push(objet.slice(debutSegment, j));
      debutSegment = j + 1;
    }
  }
  segments.push(objet.slice(debutSegment));
  for (const s of segments) {
    const m = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*['"]?([\w$-]+)['"]?\s*:/.exec(s);
    if (m) cles.push(m[1]);
  }
  return cles;
}

// ---------- Storybook construit ----------

/** Date de dernière modification la plus récente d'un dossier (le dossier lui-même compris : ajout ou suppression de fichier). */
function dernierChangement(dossier: string): number {
  let max = statSync(dossier).mtimeMs;
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    const s = statSync(chemin);
    max = Math.max(max, s.isDirectory() ? dernierChangement(chemin) : s.mtimeMs);
  }
  return max;
}

/**
 * Construit `storybook-static/` (`npm run build-storybook`) s'il est absent ou plus ancien qu'un
 * fichier de `.storybook/` (sinon les tests liraient un Storybook périmé). `REBUILD_STORYBOOK=1`
 * force la construction.
 */
export function assurerStorybookConstruit(): void {
  const index = resolve(STATIQUE, 'index.json');
  const perime =
    process.env['REBUILD_STORYBOOK'] === '1' ||
    !existsSync(index) ||
    statSync(index).mtimeMs < dernierChangement(resolve(RACINE, '.storybook'));
  if (!perime) return;
  const r = executer('npm', ['run', 'build-storybook'], 1_200_000);
  if (r.code !== 0) throw new Error(`npm run build-storybook a échoué (code ${r.code}) :\n${r.sortie.slice(-4000)}`);
}

export interface EntreeIndex {
  id: string;
  title: string;
  name: string;
  type: 'story' | 'docs';
  tags?: string[];
  importPath?: string;
}

export function indexStatique(): EntreeIndex[] {
  const json = JSON.parse(readFileSync(resolve(STATIQUE, 'index.json'), 'utf8')) as { entries: Record<string, EntreeIndex> };
  return Object.values(json.entries);
}

/** Échec explicite si l'id n'est pas dans `storybook-static/index.json` (story pas encore écrite). */
export function exigerDansIndex(id: string): void {
  if (!indexStatique().some((e) => e.id === id)) {
    throw new Error(`entrée ${id} absente de storybook-static/index.json`);
  }
}

// ---------- Chrome ----------

/** Chrome comme dans rendu-captures (CHROME_PATH ou chemins connus), plus celui d'agent-browser s'il est installé. */
export function cheminChrome(): string | undefined {
  const candidats = [
    process.env['CHROME_PATH'],
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ].filter((c): c is string => !!c);
  const agentBrowser = join(homedir(), '.agent-browser', 'browsers');
  if (existsSync(agentBrowser)) {
    for (const d of readdirSync(agentBrowser).sort().reverse()) candidats.push(join(agentBrowser, d, 'chrome'));
  }
  return candidats.find((c) => existsSync(c));
}

export const CHROME = cheminChrome();
export const RAISON_SANS_CHROME = 'Chrome introuvable (définir CHROME_PATH) : critères de rendu non vérifiés';

// ---------- serveur HTTP local ----------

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

export interface Serveur {
  url: string;
  fermer(): Promise<void>;
}

/** Sert `storybook-static/` sur 127.0.0.1, port libre. */
export async function servirStatique(): Promise<Serveur> {
  const serveur: Server = createServer((req, res) => {
    const chemin = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    let fichier = normalize(join(STATIQUE, chemin));
    if (!fichier.startsWith(STATIQUE)) {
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
  return {
    url: `http://127.0.0.1:${port}`,
    fermer: () => new Promise<void>((ok) => serveur.close(() => ok())),
  };
}

export async function lancerChrome(): Promise<Browser> {
  const { launch } = await import('puppeteer-core');
  return launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,900', '--force-prefers-reduced-motion'],
    defaultViewport: { width: 1280, height: 900 },
  });
}

// ---------- preview de Storybook ----------

/**
 * Script injecté avant le chargement de la preview : capte l'affectation de
 * `globalThis.__STORYBOOK_ADDONS_CHANNEL__` et enregistre les événements du canal utiles à la spec.
 */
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

export interface Evenement {
  type: string;
  charge: unknown;
}

export interface OptionsStory {
  scheme?: 'light' | 'dark';
  /** Valeur brute du paramètre d'URL `args` (ex. `checked:!true`). */
  args?: string;
}

export interface StoryOuverte {
  page: Page;
  evenements: Evenement[];
}

export function urlStory(base: string, id: string, { scheme = 'light', args }: OptionsStory = {}): string {
  return `${base}/iframe.html?id=${id}&viewMode=story&globals=theme:app;scheme:${scheme}${args ? `&args=${args}` : ''}`;
}

/** Événements du canal reçus jusqu'ici. */
export async function evenements(page: Page): Promise<Evenement[]> {
  return page.evaluate(() => (window as unknown as { __evenementsAcceptation: Evenement[] }).__evenementsAcceptation ?? []);
}

const ERREURS = ['playFunctionThrewException', 'storyThrewException', 'storyErrored', 'storyMissing'];

/**
 * Attend la fin de la story `id` : `storyFinished` (ou un événement d'erreur). Renvoie les
 * événements reçus. `depuis` : nombre d'événements déjà vus (pour attendre un nouveau rendu).
 */
export async function attendreFin(page: Page, id: string, depuis = 0, delaiMs = 30_000): Promise<Evenement[]> {
  const limite = Date.now() + delaiMs;
  for (;;) {
    const tous = await evenements(page);
    const recents = tous.slice(depuis);
    const fin = recents.some(
      (e) => (e.type === 'storyFinished' && (e.charge as { storyId?: string })?.storyId === id) || ERREURS.includes(e.type),
    );
    if (fin) {
      // Laisse partir un éventuel événement d'erreur émis juste après.
      await new Promise((r) => setTimeout(r, 150));
      return (await evenements(page)).slice(depuis);
    }
    if (Date.now() > limite) return recents;
    await new Promise((r) => setTimeout(r, 100));
  }
}

/**
 * Ouvre une story dans une nouvelle page et attend sa fin. Échoue explicitement si la story n'est
 * pas dans l'index (avant implémentation).
 */
export async function ouvrirStory(navigateur: Browser, base: string, id: string, options: OptionsStory = {}): Promise<StoryOuverte> {
  exigerDansIndex(id);
  const page = await navigateur.newPage();
  await page.evaluateOnNewDocument(ECOUTE_CANAL);
  await page.goto(urlStory(base, id, options), { waitUntil: 'load' });
  const evts = await attendreFin(page, id);
  return { page, evenements: evts };
}

/** Résumé « story terminée sans erreur » de la spec ; chaîne vide si tout va bien. */
export async function bilanFin(page: Page, id: string, evts: Evenement[]): Promise<string> {
  const problemes: string[] = [];
  const fin = evts.filter((e) => e.type === 'storyFinished' && (e.charge as { storyId?: string })?.storyId === id);
  if (fin.length === 0) problemes.push(`aucun storyFinished pour ${id}`);
  else if (!fin.every((e) => (e.charge as { status?: string }).status === 'success')) {
    problemes.push(`storyFinished avec status ${JSON.stringify(fin.map((e) => (e.charge as { status?: string }).status))}`);
  }
  const erreurs = evts.filter((e) => ERREURS.includes(e.type));
  if (erreurs.length) problemes.push(`événements d'erreur : ${JSON.stringify(erreurs).slice(0, 1500)}`);
  const affichageErreur = await page.evaluate(() => document.body.classList.contains('sb-show-errordisplay'));
  if (affichageErreur) problemes.push('<body> a la classe sb-show-errordisplay');
  return problemes.join(' ; ');
}

/** Met à jour des args par le canal (`updateStoryArgs`) et attend le nouveau rendu. */
export async function changerArgs(page: Page, id: string, args: Record<string, unknown>): Promise<void> {
  const avant = (await evenements(page)).length;
  await page.evaluate(
    (storyId, updatedArgs) => {
      const canal = (globalThis as unknown as { __STORYBOOK_ADDONS_CHANNEL__: { emit(t: string, p: unknown): void } })
        .__STORYBOOK_ADDONS_CHANNEL__;
      canal.emit('updateStoryArgs', { storyId, updatedArgs });
    },
    id,
    args,
  );
  await attendreFin(page, id, avant, 15_000);
  // Laisse Angular appliquer le nouveau gabarit.
  await new Promise((r) => setTimeout(r, 300));
}

export interface Interrupteur {
  nom: string;
  checked: string | null;
  disabled: boolean;
  ariaDisabled: string | null;
  svg: number;
  /** Texte visible de l'hôte `mat-slide-toggle` (sans espaces superflus). */
  texte: string;
  /** Vrai si le texte du `<label>` est affiché avant (à gauche du) bouton. */
  texteAvant: boolean;
}

/**
 * Les éléments de rôle `switch` de `#storybook-root`, dans l'ordre du document, avec leur nom
 * accessible calculé par Chrome (arbre d'accessibilité).
 */
export async function interrupteurs(page: Page): Promise<Interrupteur[]> {
  const boutons = await page.$$('#storybook-root [role="switch"]');
  const resultat: Interrupteur[] = [];
  for (const b of boutons) {
    const ax = await page.accessibility.snapshot({ root: b, interestingOnly: false });
    const infos = await b.evaluate((el) => {
      const hote = el.closest('mat-slide-toggle');
      const label = hote?.querySelector('label');
      const texteLabel = (label?.textContent ?? '').trim();
      // « Le texte précède le bouton » : mesuré dans l'ordre de lecture affiché (gauche → droite).
      // Material 22.3.0 garde le <label> APRÈS le bouton dans le DOM pour labelPosition="before"
      // (classe mdc-form-field--align-end, row-reverse) : l'ordre des nœuds ne change pas.
      let texteAvant = false;
      const noeud = label ? [...label.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim()) : undefined;
      if (noeud && texteLabel) {
        const range = document.createRange();
        range.selectNodeContents(noeud);
        texteAvant = range.getBoundingClientRect().right <= el.getBoundingClientRect().left + 1;
      }
      return {
        checked: el.getAttribute('aria-checked'),
        disabled: el.hasAttribute('disabled'),
        ariaDisabled: el.getAttribute('aria-disabled'),
        svg: el.querySelectorAll('svg').length,
        texte: ((hote as HTMLElement | null)?.innerText ?? '').replace(/\s+/g, ' ').trim(),
        texteAvant,
      };
    });
    resultat.push({ nom: ax?.name ?? '', ...infos });
  }
  return resultat;
}

/** Texte de axe-core (version installée, `devDependencies`). */
export function scriptAxe(): string {
  return readFileSync(resolve(RACINE, 'node_modules/axe-core/axe.min.js'), 'utf8');
}

export const DESCRIPTION_CHROME = CHROME ? `Chrome : ${CHROME}` : RAISON_SANS_CHROME;
