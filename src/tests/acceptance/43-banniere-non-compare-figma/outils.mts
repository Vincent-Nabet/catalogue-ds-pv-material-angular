// Outils des tests d'acceptation de la spec #43 (bannière « Non comparé à Figma » dans les pages Docs de
// Storybook), exécutés dans Node. Les outils génériques (commandes, git, découpage du texte source,
// Chrome) viennent de 30-interrupteur-stories/outils.mts ; ici : les données de la
// spec, le source sans commentaires, le build de démonstration (dossier temporaire, jamais storybook-static/),
// le serveur d'un dossier quelconque, les mesures d'une page Docs et le calcul de contraste WCAG.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import type { Browser, Page } from 'puppeteer-core';
import {
  CHROME,
  type EntreeIndex,
  type Execution,
  RACINE,
  RAISON_SANS_CHROME,
  type Serveur,
  blocExport,
  entreDelimiteurs,
  executer,
  existe,
  git,
  indexStatique,
  lancerChrome,
  lire,
  plageMain,
  sansAnsi,
  scriptAxe,
} from '../30-interrupteur-stories/outils.mts';

export {
  CHROME,
  RACINE,
  RAISON_SANS_CHROME,
  type EntreeIndex,
  type Execution,
  type Serveur,
  blocExport,
  entreDelimiteurs,
  executer,
  existe,
  git,
  indexStatique,
  lancerChrome,
  lire,
  plageMain,
  sansAnsi,
  scriptAxe,
};

// La variable de démonstration ne doit jamais fuiter dans les builds « ordinaires » lancés par les outils génériques.
delete process.env['STORIES_DEMO'];

// ---------- données de la spec ----------

export const TAG = 'non-compare-figma';
export const CONTENEUR = '.storybook/docs-container.ts';
export const MAIN_TS = '.storybook/main.ts';
export const SKILL = '.claude/skills/issue-stories/SKILL.md';
export const DOSSIER_FIXTURES = '.storybook/fixtures';

/** Texte de la bannière (phrase de l'issue, apostrophe droite). */
export const PREMIERE_PHRASE = 'Non comparé à Figma.';
export const TEXTE_BANNIERE = `${PREMIERE_PHRASE} Ce composant reprend la page du catalogue ; ses tailles, formes et couleurs n'ont pas été vérifiées contre la maquette Figma.`;

export interface Demo {
  fichier: string;
  title: string;
  /** Tags de la meta, dans l'ordre. */
  tags: string[];
  docs: string;
  exemple: string;
  /** Titre affiché dans le `<h1>`. */
  h1: string;
}

export const DEMOS: Demo[] = [
  { fichier: 'meta-avec-tag.stories.ts', title: 'Fixtures/Meta avec le tag', tags: ['autodocs', TAG], docs: 'fixtures-meta-avec-le-tag--docs', exemple: 'fixtures-meta-avec-le-tag--exemple', h1: 'Meta avec le tag' },
  { fichier: 'meta-sans-tag.stories.ts', title: 'Fixtures/Meta sans le tag', tags: ['autodocs'], docs: 'fixtures-meta-sans-le-tag--docs', exemple: 'fixtures-meta-sans-le-tag--exemple', h1: 'Meta sans le tag' },
  { fichier: 'tag-sur-story.stories.ts', title: 'Fixtures/Tag sur une story', tags: ['autodocs'], docs: 'fixtures-tag-sur-une-story--docs', exemple: 'fixtures-tag-sur-une-story--exemple', h1: 'Tag sur une story' },
  { fichier: 'tag-retire.stories.ts', title: 'Fixtures/Tag retire', tags: ['autodocs', TAG, `!${TAG}`], docs: 'fixtures-tag-retire--docs', exemple: 'fixtures-tag-retire--exemple', h1: 'Tag retire' },
];
export const AVEC_TAG = DEMOS[0];
export const SANS_BANNIERE = DEMOS.slice(1);

/** Les 10 titres de l'index d'aujourd'hui, dans l'ordre. */
export const TITRES_ACTUELS = [
  'Introduction',
  'Fondations/Couleurs',
  'Fondations/Typographie',
  'Fondations/Formes et espacements',
  'Boutons et indicateurs/Boutons/Bouton',
  'Boutons et indicateurs/Boutons/Bouton icône',
  'Boutons et indicateurs/Boutons/FAB',
  'Boutons et indicateurs/Badge',
  'Formulaires/Case à cocher',
  'Formulaires/Interrupteur',
];

export const THEMES = ['app', 'app-medium-contrast', 'app-high-contrast', 'app-monochrome', 'azur', 'violet', 'rose', 'vert', 'orange', 'cyan'] as const;
export const MODES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export type Mode = (typeof MODES)[number];
export const COMBINAISONS: { theme: Theme; mode: Mode }[] = THEMES.flatMap((theme) => MODES.map((mode) => ({ theme, mode })));

// ---------- texte source ----------

/**
 * Source sans commentaires (`/* … *\/`, JSDoc compris, et `// …`), en respectant les chaînes et gabarits :
 * un `//` dans une chaîne n'est pas un commentaire.
 */
export function sansCommentaires(source: string): string {
  let sortie = '';
  let chaine: string | null = null;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (chaine) {
      sortie += c;
      if (c === '\\') sortie += source[++i] ?? '';
      else if (c === chaine) chaine = null;
      continue;
    }
    if (c === '/' && source[i + 1] === '/') {
      const fin = source.indexOf('\n', i);
      i = fin < 0 ? source.length : fin - 1;
    } else if (c === '/' && source[i + 1] === '*') {
      const fin = source.indexOf('*/', i + 2);
      i = fin < 0 ? source.length : fin + 1;
    } else {
      if (c === "'" || c === '"' || c === '`') chaine = c;
      sortie += c;
    }
  }
  return sortie;
}

export function sourceConteneur(): string {
  if (!existe(CONTENEUR)) throw new Error(`${CONTENEUR} absent`);
  return lire(CONTENEUR);
}

/** Chaînes littérales (entre `'` ou `"`) d'un source, sans les délimiteurs. */
export const chainesDe = (source: string): string[] => [...source.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1] ?? m[2]);

/** Texte entre les parenthèses de `preview.meta(…)`. */
export function texteMeta(source: string): string {
  const i = source.indexOf('preview.meta(');
  if (i < 0) throw new Error('preview.meta( introuvable');
  return entreDelimiteurs(source, i, '(');
}

/** Éléments de la liste `tags: […]` d'un texte (premier littéral trouvé) ; `undefined` s'il n'y en a pas. */
export function tagsDe(texte: string): string[] | undefined {
  const m = /\btags:\s*\[([^\]]*)\]/.exec(texte);
  return m ? chainesDe(m[1]) : undefined;
}

// ---------- git ----------

/** Plage `origin/main...HEAD` privée de `specs/` et `src/tests/` : lignes `statut\tchemin`. */
export function diffHorsSpecsEtTests(): string[] {
  const r = git(['diff', '--name-status', plageMain()]);
  if (r.code !== 0) throw new Error(`git diff --name-status ${plageMain()} : ${r.sortie}`);
  return r.sortie
    .split('\n')
    .filter(Boolean)
    .filter((l) => {
      const chemin = l.split('\t').slice(1).join('\t');
      return !chemin.startsWith('specs/') && !chemin.startsWith('src/tests/');
    })
    .sort();
}

// ---------- build de démonstration ----------

/** Dossier du build de démonstration : hors dépôt, jamais `storybook-static/` (que les autres tests lisent). */
/** Suffixe propre au dépôt : deux copies de travail ne partagent pas leurs builds. */
const SUFFIXE = createHash('sha1').update(RACINE).digest('hex').slice(0, 8);
export const DOSSIER_DEMO = join(tmpdir(), `acceptance-43-storybook-demo-${SUFFIXE}`);
/** Dossier du build ordinaire utilisé par le critère 8. */
export const DOSSIER_ORDINAIRE = join(tmpdir(), `acceptance-43-storybook-ordinaire-${SUFFIXE}`);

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
 * `npm run build-storybook -- --output-dir=<dossier>`, avec `STORIES_DEMO=1` pour la démonstration et sans la
 * variable pour le build ordinaire. `NODE_ENV` est retiré de l'environnement : Vitest le pose à `test`, ce qui
 * ferait construire Storybook avec la version de développement de React (avertissements de console que le
 * build d'un shell ordinaire n'émet pas, par exemple sur l'Introduction).
 */
export function construireStorybook(dossier: string, demo: boolean): Execution {
  const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1', NG_CLI_ANALYTICS: 'false' };
  delete env['NODE_ENV'];
  delete env['STORIES_DEMO'];
  if (demo) env['STORIES_DEMO'] = '1';
  const r = spawnSync('npm', ['run', 'build-storybook', '--', `--output-dir=${dossier}`], {
    cwd: RACINE,
    encoding: 'utf8',
    timeout: 1_200_000,
    maxBuffer: 64 * 1024 * 1024,
    env,
    shell: process.platform === 'win32',
  });
  return { code: r.status, sortie: sansAnsi(`${r.stdout ?? ''}\n${r.stderr ?? ''}`) };
}

/** Build de démonstration (`STORIES_DEMO=1`) dans le dossier donné. */
export const construireDemo = (dossier: string = DOSSIER_DEMO): Execution => construireStorybook(dossier, true);

/** Construit dans `dossier` s'il est absent ou plus ancien qu'un fichier de `.storybook/` (`REBUILD_STORYBOOK=1` force). */
function assurerConstruit(dossier: string, demo: boolean): void {
  const index = join(dossier, 'index.json');
  const perime =
    process.env['REBUILD_STORYBOOK'] === '1' || !existsSync(index) || statSync(index).mtimeMs < dernierChangement(resolve(RACINE, '.storybook'));
  if (!perime) return;
  const r = construireStorybook(dossier, demo);
  if (r.code !== 0) throw new Error(`${demo ? 'STORIES_DEMO=1 ' : ''}npm run build-storybook a échoué (code ${r.code}) :\n${r.sortie.slice(-4000)}`);
}

export const assurerDemoConstruite = (): void => assurerConstruit(DOSSIER_DEMO, true);
/** Build ordinaire (sans la variable) dans un dossier temporaire : identique à `storybook-static/` mais construit sans `NODE_ENV=test`. */
export const assurerOrdinaireConstruit = (): void => assurerConstruit(DOSSIER_ORDINAIRE, false);

export function indexDe(dossier: string): EntreeIndex[] {
  const json = JSON.parse(readFileSync(join(dossier, 'index.json'), 'utf8')) as { entries: Record<string, EntreeIndex> };
  return Object.values(json.entries);
}

export const indexDemo = (): EntreeIndex[] => indexDe(DOSSIER_DEMO);

/** Échec explicite si l'id n'est pas dans l'index du dossier (fixtures pas encore écrites ou pas branchées). */
export function exigerId(entrees: EntreeIndex[], id: string, quoi: string): void {
  if (!entrees.some((e) => e.id === id)) throw new Error(`entrée ${id} absente de l'index.json de ${quoi}`);
}

// ---------- index de Storybook dans un processus Node distinct ----------

/** Titres distincts de `buildIndex`, dans l'ordre, pour une valeur de `STORIES_DEMO` (`undefined` = variable absente). */
export function titresDeLIndex(demo: string | undefined): string[] {
  const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1' };
  delete env['STORIES_DEMO'];
  if (demo !== undefined) env['STORIES_DEMO'] = demo;
  const script = `
    import { buildIndex } from 'storybook/internal/core-server';
    const index = await buildIndex({ configDir: '.storybook', packageJson: {} });
    const titres = [];
    for (const e of Object.values(index.entries)) if (!titres.includes(e.title)) titres.push(e.title);
    process.stdout.write('\\n@@TITRES@@' + JSON.stringify(titres) + '@@FIN@@\\n');
  `;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: RACINE, encoding: 'utf8', env, timeout: 170_000, maxBuffer: 64 * 1024 * 1024 });
  const m = /@@TITRES@@(.*)@@FIN@@/.exec(r.stdout ?? '');
  if (r.status !== 0 || !m) {
    throw new Error(`buildIndex (STORIES_DEMO=${demo === undefined ? '<absente>' : JSON.stringify(demo)}) a échoué (code ${r.status}) :\n${sansAnsi(`${r.stdout}\n${r.stderr}`).slice(-3000)}`);
  }
  return JSON.parse(m[1]) as string[];
}

// ---------- serveur HTTP d'un dossier ----------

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
  const racine = normalize(dossier);
  const serveur = createServer((req, res) => {
    const chemin = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    let fichier = normalize(join(racine, chemin));
    if (!fichier.startsWith(racine)) {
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

// ---------- pages Docs ----------

export const avecChrome = !!CHROME;
export const titre = (t: string): string => `Spec #43 — ${t}${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`;
export const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export interface Bancs {
  /** Navigateur et URL du Storybook de démonstration (`STORIES_DEMO=1`, dossier temporaire). */
  demo: { navigateur: Browser; base: string };
  /** Navigateur et URL du build ordinaire (sans `STORIES_DEMO`, dossier temporaire). */
  statique: { navigateur: Browser; base: string };
  fermer(): Promise<void>;
}

/** Construit (si besoin) les deux Storybook, les sert en local et lance Chrome. Sans Chrome : renvoie `undefined`. */
export async function demarrerBancs(): Promise<Bancs | undefined> {
  assurerDemoConstruite();
  assurerOrdinaireConstruit();
  if (!avecChrome) return undefined;
  const sDemo = await servirDossier(DOSSIER_DEMO);
  const sStatique = await servirDossier(DOSSIER_ORDINAIRE);
  const navigateur = await lancerChrome();
  return {
    demo: { navigateur, base: sDemo.url },
    statique: { navigateur, base: sStatique.url },
    async fermer() {
      await navigateur.close();
      await sDemo.fermer();
      await sStatique.fermer();
    },
  };
}

export interface Ouverture {
  page: Page;
  /** Erreurs de console (`console.error`) et `pageerror`, dans l'ordre. */
  erreurs: string[];
}

/**
 * Ouvre une page Docs (`iframe.html?viewMode=docs&id=…&globals=theme:…;scheme:…`), attend `.sbdocs-content`
 * puis 1,5 s. Les requêtes vers l'extérieur (Google Fonts) reçoivent une réponse vide : le résultat ne dépend
 * pas du réseau et aucune erreur de chargement n'est comptée comme erreur de console.
 */
export async function ouvrirDocs(
  banc: { navigateur: Browser; base: string },
  id: string,
  theme: string = 'app',
  mode: Mode = 'light',
  vue: 'docs' | 'story' = 'docs',
): Promise<Ouverture> {
  const page = await banc.navigateur.newPage();
  const erreurs: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') erreurs.push(`console.error : ${m.text()}`);
  });
  page.on('pageerror', (e) => erreurs.push(`pageerror : ${e instanceof Error ? e.message : String(e)}`));
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    if (req.url().startsWith(banc.base) || req.url().startsWith('data:') || req.url().startsWith('blob:')) void req.continue();
    else void req.respond({ status: 200, contentType: 'text/css', headers: { 'Access-Control-Allow-Origin': '*' }, body: '' });
  });
  await page.goto(`${banc.base}/iframe.html?viewMode=${vue}&id=${encodeURIComponent(id)}&globals=theme:${theme};scheme:${mode}`, { waitUntil: 'load' });
  if (vue === 'docs') {
    await page.waitForSelector('.sbdocs-content', { timeout: 30_000 });
  } else {
    await page.waitForSelector('#storybook-root button', { timeout: 30_000 }).catch(() => undefined);
  }
  await pause(1500);
  return { page, erreurs };
}

export interface ResumePage {
  notes: number;
  /** `.sbdocs-content` présent. */
  contenu: boolean;
  premier: { balise: string; classe: string; role: string | null } | null;
  /** Texte de la première bannière, `textContent` brut. */
  texteNote: string | null;
  /** Premier élément enfant de la première bannière. */
  enfantNote: { balise: string; texte: string } | null;
  /** Frère suivant du premier enfant de `.sbdocs-content`. */
  suivant: { balise: string; classe: string; texte: string } | null;
  bas: number | null;
  haut: number | null;
}

/** Résumé DOM d'une page Docs : bannières et début de `.sbdocs-content`. */
export async function resumer(page: Page): Promise<ResumePage> {
  return page.evaluate((): ResumePage => {
    const notes = [...document.querySelectorAll('[role="note"]')];
    const contenu = document.querySelector('.sbdocs-content');
    const premier = contenu?.firstElementChild ?? null;
    const note = notes[0] ?? null;
    const suivant = premier?.nextElementSibling ?? null;
    const enfant = note?.firstElementChild ?? null;
    return {
      notes: notes.length,
      contenu: !!contenu,
      premier: premier ? { balise: premier.tagName.toLowerCase(), classe: premier.className, role: premier.getAttribute('role') } : null,
      texteNote: note ? (note.textContent ?? '') : null,
      enfantNote: enfant ? { balise: enfant.tagName.toLowerCase(), texte: enfant.textContent ?? '' } : null,
      suivant: suivant ? { balise: suivant.tagName.toLowerCase(), classe: suivant.className, texte: (suivant.textContent ?? '').trim() } : null,
      bas: premier ? premier.getBoundingClientRect().bottom : null,
      haut: suivant ? suivant.getBoundingClientRect().top : null,
    };
  });
}

/** Ouvre une page Docs, la résume, la ferme ; renvoie le résumé et les erreurs de console. */
export async function resumeDocs(
  banc: { navigateur: Browser; base: string },
  id: string,
  theme: string = 'app',
  mode: Mode = 'light',
): Promise<{ resume: ResumePage; erreurs: string[] }> {
  const { page, erreurs } = await ouvrirDocs(banc, id, theme, mode);
  try {
    return { resume: await resumer(page), erreurs };
  } finally {
    await page.close();
  }
}

// ---------- mesures de la bannière (critères 10 et 11) ----------

export interface MesureBanniere {
  trouvee: boolean;
  fond: string;
  texte: string;
  contour: string;
  largeurContour: string;
  styleContour: string;
  taillePolice: string;
  fondTemoin: string;
  texteTemoin: string;
  contourTemoin: string;
  /** Fond opaque de la page Docs (`.sbdocs-wrapper`, ou le premier ancêtre opaque). */
  fondPage: string;
  axe: { violations: string[]; incompletes: string[] } | null;
}

const OPTIONS_AXE = { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] };

/** Mesure la bannière de la page Docs `id` dans un thème et un mode ; `axe` : résultat d'axe-core limité à `[role="note"]`. */
export async function mesurerBanniere(banc: { navigateur: Browser; base: string }, id: string, theme: Theme, mode: Mode): Promise<MesureBanniere> {
  const { page } = await ouvrirDocs(banc, id, theme, mode);
  try {
    const mesure = await page.evaluate((): Omit<MesureBanniere, 'axe'> => {
      const note = document.querySelector('[role="note"]');
      const temoin = document.createElement('div');
      temoin.setAttribute('style', 'background-color: var(--mat-sys-secondary-container); color: var(--mat-sys-on-secondary-container); border: 1px solid var(--mat-sys-outline)');
      document.body.appendChild(temoin);
      const t = getComputedStyle(temoin);
      const vide = { trouvee: false, fond: '', texte: '', contour: '', largeurContour: '', styleContour: '', taillePolice: '' };
      let fondPage = '';
      let e: Element | null = document.querySelector('.sbdocs-wrapper');
      while (e) {
        const c = getComputedStyle(e).backgroundColor;
        if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') {
          fondPage = c;
          break;
        }
        e = e.parentElement;
      }
      const s = note ? getComputedStyle(note) : null;
      const resultat = {
        ...(s
          ? {
              trouvee: true,
              fond: s.backgroundColor,
              texte: s.color,
              contour: s.borderTopColor,
              largeurContour: s.borderTopWidth,
              styleContour: s.borderTopStyle,
              taillePolice: s.fontSize,
            }
          : vide),
        fondTemoin: t.backgroundColor,
        texteTemoin: t.color,
        contourTemoin: t.borderTopColor,
        fondPage,
      };
      temoin.remove();
      return resultat;
    });
    let axe: MesureBanniere['axe'] = null;
    if (mesure.trouvee) {
      await page.evaluate(scriptAxe());
      axe = await page.evaluate(async (options) => {
        const lib = (globalThis as unknown as { axe: { run(contexte: string, options: unknown): Promise<{ violations: { id: string; nodes: unknown[] }[]; incomplete: { id: string; nodes: unknown[] }[] }> } }).axe;
        const r = await lib.run('[role="note"]', options);
        return {
          violations: r.violations.map((v) => `${v.id} (${v.nodes.length})`),
          incompletes: r.incomplete.map((v) => `${v.id} (${v.nodes.length})`),
        };
      }, OPTIONS_AXE);
    }
    return { ...mesure, axe };
  } finally {
    await page.close();
  }
}

// ---------- contraste WCAG ----------

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Couleur calculée par Chrome : `rgb(…)`, `rgba(…)` ou `color(srgb …)`. Lève une erreur sur un autre format. */
export function analyserCouleur(css: string): Rgba {
  const rgb = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(css.trim());
  if (rgb) {
    const alpha = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? Number.parseFloat(rgb[4]) / 100 : Number(rgb[4]);
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: alpha };
  }
  const srgb = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/.exec(css.trim());
  if (srgb) {
    const alpha = srgb[4] === undefined ? 1 : srgb[4].endsWith('%') ? Number.parseFloat(srgb[4]) / 100 : Number(srgb[4]);
    return { r: Number(srgb[1]) * 255, g: Number(srgb[2]) * 255, b: Number(srgb[3]) * 255, a: alpha };
  }
  throw new Error(`couleur calculée illisible : « ${css} »`);
}

function luminance({ r, g, b }: Rgba): number {
  const lin = (v: number): number => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Rapport de contraste WCAG entre deux couleurs calculées (luminance relative des composantes sRGB). */
export function contraste(a: string, b: string): number {
  const la = luminance(analyserCouleur(a));
  const lb = luminance(analyserCouleur(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Couleur opaque : alpha 1 et pas `rgba(0, 0, 0, 0)`. */
export const estOpaque = (css: string): boolean => {
  try {
    return analyserCouleur(css).a === 1;
  } catch {
    return false;
  }
};
