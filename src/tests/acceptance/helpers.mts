// Outils partagés des tests d'acceptation de la spec #22 (exécutés dans Node).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = fileURLToPath(new URL('../../..', import.meta.url));
export const PROJET = 'poc-ds-isagri';
export const STATS = resolve(RACINE, 'dist', PROJET, 'browser-stats.json');

/** Marge minimale `M` de la spec, en kB. */
export const MARGE_KB = 10;
/** Mesure de départ de la spec (main du 14/12/2026), en kB. */
export const MESURE_DEPART_KB = 903.57;

/** Référence git de `main` pour les comparaisons « avant/après » (surchargeable). */
export const REF_MAIN = process.env['ACCEPTANCE_MAIN_REF'] ?? 'origin/main';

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

export function lire(chemin: string): string {
  return readFileSync(resolve(RACINE, chemin), 'utf8');
}

export function existe(chemin: string): boolean {
  return existsSync(resolve(RACINE, chemin));
}

/** Contenu d'un fichier sur `main` (git show), ou null si la référence est absente. */
export function lireSurMain(chemin: string): string | null {
  const r = spawnSync('git', ['show', `${REF_MAIN}:${chemin}`], { cwd: RACINE, encoding: 'utf8' });
  return r.status === 0 ? r.stdout : null;
}

// ---------- angular.json ----------

export interface Budget {
  type: string;
  maximumWarning?: string;
  maximumError?: string;
}

export function budgetsProduction(texteAngularJson: string): Budget[] {
  const json = JSON.parse(texteAngularJson);
  return json.projects[PROJET].architect.build.configurations.production.budgets;
}

/** Convertit une taille de budget Angular (`880kB`, `1MB`, `500b`) en kB (1 kB = 1000 octets). */
export function tailleEnKb(valeur: string): number {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?\s*$/i.exec(valeur);
  if (!m) throw new Error(`Taille de budget illisible : « ${valeur} »`);
  const n = Number(m[1]);
  switch ((m[2] ?? 'b').toLowerCase()) {
    case 'gb':
      return n * 1_000_000;
    case 'mb':
      return n * 1000;
    case 'kb':
      return n;
    default:
      return n / 1000;
  }
}

/** `W` : `maximumWarning` du budget `initial` de la configuration production. */
export function seuilAvertissement(): { brut: string; kb: number } {
  const initial = budgetsProduction(lire('angular.json')).find((b) => b.type === 'initial');
  if (!initial?.maximumWarning) throw new Error('Budget initial sans maximumWarning');
  return { brut: initial.maximumWarning, kb: tailleEnKb(initial.maximumWarning) };
}

// ---------- sortie du build ----------

/** `T` lu dans la ligne « Initial total » (colonne Raw size) de la sortie du build. */
export function totalInitialDepuisSortie(sortie: string): number {
  const m = /Initial total\s*\|\s*([\d.,]+)\s*(kB|MB|bytes|B)\b/.exec(sortie);
  if (!m) throw new Error('Ligne « Initial total » introuvable dans la sortie du build');
  const n = Number(m[1].replace(',', '.'));
  if (m[2] === 'MB') return n * 1000;
  if (m[2] === 'kB') return n;
  return n / 1000;
}

interface SortieMetafile {
  bytes: number;
  entryPoint?: string;
  imports?: { path: string; kind: string }[];
}

/**
 * `T` recalculé depuis `browser-stats.json` : octets du chunk `main` (point d'entrée
 * `src/main.ts`), des styles globaux et des chunks importés statiquement par eux.
 */
export function totalInitialDepuisStats(): number {
  const stats = JSON.parse(readFileSync(STATS, 'utf8')) as { outputs: Record<string, SortieMetafile> };
  const sorties = stats.outputs;
  const nom = (chemin: string) => chemin.replace(/^.*\//, '');
  const parNom = new Map(Object.entries(sorties).map(([k, v]) => [nom(k), v] as const));
  const initiaux = new Set(
    Object.entries(sorties)
      .filter(([, v]) => v.entryPoint === 'src/main.ts' || /^angular:styles\/global/.test(v.entryPoint ?? ''))
      .map(([k]) => nom(k)),
  );
  const file = [...initiaux];
  while (file.length) {
    const courant = parNom.get(file.pop() as string);
    for (const imp of courant?.imports ?? []) {
      const n = nom(imp.path);
      if (imp.kind === 'import-statement' && parNom.has(n) && !initiaux.has(n)) {
        initiaux.add(n);
        file.push(n);
      }
    }
  }
  let octets = 0;
  for (const n of initiaux) octets += parNom.get(n)?.bytes ?? 0;
  return octets / 1000;
}

// ---------- documentation ----------

/** Texte d'une section Markdown, du titre (début de ligne) jusqu'au titre suivant de même niveau ou plus haut. */
export function section(markdown: string, titre: RegExp): string {
  const lignes = markdown.split('\n');
  const debut = lignes.findIndex((l) => /^#{1,6}\s/.test(l) && titre.test(l));
  if (debut < 0) return '';
  const niveau = (/^(#+)/.exec(lignes[debut]) as RegExpExecArray)[1].length;
  const fin = lignes.findIndex((l, i) => i > debut && new RegExp(`^#{1,${niveau}}\\s`).test(l));
  return lignes.slice(debut, fin < 0 ? undefined : fin).join('\n');
}

/**
 * Expression qui reconnaît un nombre de kB écrit en français ou en anglais, arrondi à
 * 2 ou 1 décimale(s) (`903,57`, `903.57`, `903,6`), suivi ou non de « kB ».
 */
export function nombre(valeur: number, avecUnite = false): RegExp {
  const variantes = new Set<string>();
  for (const d of [2, 1]) {
    const s = valeur.toFixed(d);
    variantes.add(s.replace('.', '[,.]'));
  }
  if (Number.isInteger(valeur)) variantes.add(String(valeur));
  const alt = [...variantes].join('|');
  return new RegExp(`(?<![\\d,.])(?:${alt})(?![\\d])${avecUnite ? '\\s*\\**\\s*kB' : ''}`);
}
