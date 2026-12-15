// Tools for the acceptance tests of spec #28 (Storybook menu follows the catalogue order), run in Node.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const RACINE = fileURLToPath(new URL('../../../..', import.meta.url));

export const MAIN_TS = '.storybook/main.ts';
export const PREVIEW_TS = '.storybook/preview.ts';
export const REGLE = '.claude/rules/storybook-arborescence.md';
export const REGISTRE = 'src/app/core/catalog/catalog.registry.ts';

/** Expected `order` of the spec (exact; `’` = U+2019). */
export const ORDRE_ATTENDU: readonly unknown[] = [
  'Introduction',
  'Fondations',
  ['Couleurs', 'Typographie', 'Formes et espacements'],
  'Boutons et indicateurs',
  [
    'Boutons',
    ['Bouton', 'Bouton icône', 'FAB'],
    'Bouton bascule', 'Badge', 'Icône', 'Barre de progression', 'Indicateur circulaire', 'Ripple',
  ],
  'Formulaires',
  [
    'Champ de saisie', 'Autocomplétion', 'Liste déroulante', 'Case à cocher', 'Bouton radio',
    'Interrupteur', 'Curseur', 'Sélecteur de date', 'Sélecteur d’heure', 'Chips',
  ],
  'Navigation',
  ['Barre d’outils', 'Menu latéral', 'Menu', 'Onglets'],
  'Mise en page',
  ['Carte', 'Séparateur', 'Liste', 'Grille', 'Panneau extensible', 'Étapes', 'Arbre'],
  'Popups et modales',
  ['Boîte de dialogue', 'Feuille du bas', 'Snackbar', 'Infobulle'],
  'Données',
  ['Tableau', 'Tri', 'Pagination'],
];

export type Ordre = readonly unknown[];

export interface Execution {
  code: number | null;
  sortie: string;
}

export function sansAnsi(texte: string): string {
  // eslint-disable-next-line no-control-regex
  return texte.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
}

/** Runs a command at the repository root; output = stdout + stderr, ANSI codes removed. */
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
  return executer('git', args, 120_000);
}

export function lire(chemin: string): string {
  return readFileSync(resolve(RACINE, chemin), 'utf8');
}

/**
 * Reference of `main` for the diffs: merge base of `origin/main` and HEAD (equal to
 * `origin/main` while main has not moved; overridable with `ACCEPTANCE_MAIN_REF`).
 */
export function refMain(): string {
  const env = process.env['ACCEPTANCE_MAIN_REF'];
  if (env) return env;
  const r = spawnSync('git', ['merge-base', 'origin/main', 'HEAD'], { cwd: RACINE, encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error('origin/main not found: run "git fetch origin main" (or set ACCEPTANCE_MAIN_REF).');
  }
  return r.stdout.trim();
}

// ---------- Storybook configuration ----------

/** Default export of `.storybook/main.ts` (`defineMain(...)` returns the object as is). */
export async function configuration(): Promise<Record<string, unknown>> {
  const module = (await import(pathToFileURL(resolve(RACINE, MAIN_TS)).href)) as { default: Record<string, unknown> };
  return module.default;
}

/**
 * Sort list: `configuration.storySorts[0].order`. Fails with an explicit message (and not with
 * a TypeError) when `storySorts` or `order` is missing.
 */
export async function listeDeTri(): Promise<Ordre> {
  const config = await configuration();
  const storySorts = config['storySorts'];
  if (!Array.isArray(storySorts)) {
    throw new Error(`${MAIN_TS}: \`storySorts\` is missing or is not an array (got ${JSON.stringify(storySorts)})`);
  }
  const premier = storySorts[0] as { order?: unknown } | undefined;
  if (!premier || typeof premier !== 'object' || !Array.isArray(premier.order)) {
    throw new Error(`${MAIN_TS}: \`storySorts[0].order\` is missing or is not an array`);
  }
  return premier.order;
}

/** First-level strings of a level (arrays skipped). */
export function chaines(niveau: Ordre): string[] {
  return niveau.filter((e): e is string => typeof e === 'string');
}

/** Array that immediately follows `nom` in `niveau`, or undefined. */
export function sousTableau(niveau: Ordre, nom: string): Ordre | undefined {
  const i = niveau.indexOf(nom);
  if (i < 0) return undefined;
  const suivant = niveau[i + 1];
  return Array.isArray(suivant) ? suivant : undefined;
}

/** All the strings of a nested list, at every level. */
export function toutesLesChaines(niveau: Ordre): string[] {
  return niveau.flatMap((e) => (Array.isArray(e) ? toutesLesChaines(e) : typeof e === 'string' ? [e] : []));
}

// ---------- catalogue registry ----------

export interface Categorie {
  id: string;
  label: string;
}
export interface Entree {
  id: string;
  label: string;
  category: string;
}

/**
 * `CATALOG_CATEGORIES` and `CATALOG` of the registry: imported (it imports `@angular/core` and
 * lazy `import()` of pages, not executed on import); text parsing as a fallback.
 */
export async function registre(): Promise<{ categories: Categorie[]; entrees: Entree[] }> {
  try {
    const m = (await import(pathToFileURL(resolve(RACINE, REGISTRE)).href)) as {
      CATALOG_CATEGORIES: readonly Categorie[];
      CATALOG: readonly Entree[];
    };
    return {
      categories: m.CATALOG_CATEGORIES.map(({ id, label }) => ({ id, label })),
      entrees: m.CATALOG.map(({ id, label, category }) => ({ id, label, category })),
    };
  } catch {
    return registreDepuisTexte(lire(REGISTRE));
  }
}

function registreDepuisTexte(source: string): { categories: Categorie[]; entrees: Entree[] } {
  const bloc = (nom: string) => {
    const debut = source.indexOf(`export const ${nom}`);
    if (debut < 0) throw new Error(`${REGISTRE}: ${nom} not found`);
    const fin = source.indexOf('\n];', debut);
    return source.slice(debut, fin);
  };
  const categories = [...bloc('CATALOG_CATEGORIES').matchAll(/\{\s*id:\s*'([^']+)',\s*label:\s*'([^']+)'/g)].map(
    ([, id, label]) => ({ id, label }),
  );
  const entrees = [
    ...bloc('CATALOG:').matchAll(/id:\s*'([^']+)',\s*label:\s*'([^']+)',\s*category:\s*'([^']+)'/g),
  ].map(([, id, label, category]) => ({ id, label, category }));
  return { categories, entrees };
}

// ---------- stories ----------

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

/** Titles of `.storybook/stories/**\/*.stories.ts` and `**\/*.mdx`, with their file. */
export function titresDesStories(): { fichier: string; titre: string | null }[] {
  return fichiers(resolve(RACINE, '.storybook/stories'))
    .filter((f) => f.endsWith('.stories.ts') || f.endsWith('.mdx'))
    .sort()
    .map((f) => {
      const source = readFileSync(f, 'utf8');
      const m = f.endsWith('.mdx')
        ? /<Meta\b[^>]*\btitle="([^"]+)"/.exec(source)
        : /\btitle:\s*'([^']+)'/.exec(source);
      return { fichier: relative(RACINE, f), titre: m ? m[1] : null };
    });
}

// ---------- Markdown ----------

/** Lines from the `##` heading matching `titre` to the next `##` heading (or to the end with `jusquALaFin`). */
export function sectionH2(markdown: string, titre: RegExp, jusquALaFin = false): string {
  const lignes = markdown.split('\n');
  const debut = lignes.findIndex((l) => /^##\s/.test(l) && titre.test(l));
  if (debut < 0) return '';
  if (jusquALaFin) return lignes.slice(debut).join('\n');
  const fin = lignes.findIndex((l, i) => i > debut && /^##?\s/.test(l));
  return lignes.slice(debut, fin < 0 ? undefined : fin).join('\n');
}

/** Bullets (a `- ` line and its continuation lines) and paragraphs of a section. */
export function paragraphes(texte: string): string[] {
  const blocs: string[] = [];
  let courant: string[] = [];
  const pousser = () => {
    if (courant.length) blocs.push(courant.join(' '));
    courant = [];
  };
  for (const ligne of texte.split('\n')) {
    if (!ligne.trim()) pousser();
    else if (/^\s*([-*]|\d+\.)\s/.test(ligne)) {
      pousser();
      courant.push(ligne);
    } else courant.push(ligne);
  }
  pousser();
  return blocs;
}
