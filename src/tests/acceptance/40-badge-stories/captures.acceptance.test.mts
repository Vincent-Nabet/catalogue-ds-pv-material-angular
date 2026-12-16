// Spec #40 — critère 18 : la page du catalogue `/composants/badge` rend comme sur `origin/main`.
//
// Deux copies du dépôt (la branche et une copie jetable de `origin/main`, avec `npm ci`) et deux `ng serve` :
//   - `git worktree add --detach <dossier temporaire>/main origin/main`, `npm ci`, `ng serve --port 4301` ;
//   - `ng serve --port 4302` sur la branche (les captures passent par `BASE_URL`) ;
//   - `npm run captures -- --routes=badge --themes=app,azur --schemes=light,dark` deux fois sur main (déterminisme),
//     une fois sur la branche, comparaison par `Buffer.equals` (en cas de différence : une seconde exécution de chaque côté) ;
//   - instantané des styles calculés de tous les éléments de `main` de /composants/badge (propriétés triées), thèmes app
//     et azur, clair et sombre : deux fois sur main, une fois sur la branche ; l'instantané fait foi.
// Tout est supprimé en fin de fichier. Sans Chrome : « skipped ».
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CHROME, RACINE, RAISON_SANS_CHROME, git } from './outils.mts';

const avecChrome = !!CHROME;
const REF_MAIN = process.env['ACCEPTANCE_MAIN_REF'] ?? 'origin/main';
const PORT_MAIN = 4301;
const PORT_BRANCHE = 4302;
const ROUTES = ['badge'];
const THEMES = ['app', 'azur'];
const MODES = ['light', 'dark'] as const;
const ATTENDUS = ROUTES.flatMap((r) => THEMES.flatMap((t) => MODES.map((m) => `${r}-${t}-${m}.png`))).sort();

let dossier = '';
let copieMain = '';
const serveurs: ChildProcess[] = [];
let sortieCapturesBranche = '';
const instantanes: Record<'main' | 'mainBis' | 'branche', Record<string, string[]>> = { main: {}, mainBis: {}, branche: {} };

const env = (extra: Record<string, string> = {}) => ({ ...process.env, CHROME_PATH: CHROME ?? '', NO_COLOR: '1', FORCE_COLOR: '0', CI: '1', NG_CLI_ANALYTICS: 'false', ...extra });

function lancer(commande: string, args: string[], cwd: string, extra: Record<string, string> = {}, timeout = 900_000): { code: number | null; sortie: string } {
  const r = spawnSync(commande, args, { cwd, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024, env: env(extra) });
  return { code: r.status, sortie: `${r.stdout ?? ''}\n${r.stderr ?? ''}` };
}

async function repond(url: string): Promise<boolean> {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(2000) })).ok;
  } catch {
    return false;
  }
}

async function servir(cwd: string, port: number): Promise<void> {
  const serveur = spawn('npx', ['ng', 'serve', '--port', String(port)], { cwd, env: env(), stdio: 'ignore', detached: true });
  serveurs.push(serveur);
  const limite = Date.now() + 300_000;
  while (!(await repond(`http://localhost:${port}`))) {
    if (Date.now() > limite) throw new Error(`ng serve (${cwd}) ne répond pas sur le port ${port} après 5 minutes`);
    await new Promise((r) => setTimeout(r, 1000));
  }
}

function captures(base: string, sortie: string): string {
  const r = lancer(
    'npm',
    ['run', 'captures', '--', `--routes=${ROUTES.join(',')}`, `--themes=${THEMES.join(',')}`, `--schemes=${MODES.join(',')}`, `--out=${sortie}`],
    RACINE,
    { BASE_URL: base },
  );
  if (r.code !== 0) throw new Error(`npm run captures a échoué (code ${r.code}) :\n${r.sortie.slice(-3000)}`);
  return r.sortie;
}

/** Instantané des styles calculés de tous les éléments de `main` de /composants/badge (propriétés triées). */
async function instantane(base: string, theme: string, scheme: string): Promise<string[]> {
  const lib = (await import(pathToFileURL(resolve(RACINE, 'scripts/lib.mjs')).href)) as {
    lancerNavigateur(): Promise<{ close(): Promise<void> }>;
    ouvrirPage(n: unknown, o: { theme: string; scheme: string }): Promise<{ page: { evaluate<T>(f: () => T): Promise<T> } }>;
    charger(p: unknown, base: string, route: string): Promise<void>;
  };
  const navigateur = await lib.lancerNavigateur();
  try {
    const { page } = await lib.ouvrirPage(navigateur, { theme, scheme });
    await lib.charger(page, base, 'composants/badge');
    // Laisse finir la transition d'apparition des badges (transform: scale(0.6) puis none en 200 ms).
    await new Promise((r) => setTimeout(r, 1000));
    return await page.evaluate(() =>
      [...document.querySelectorAll('main, main *')].map((el, i) => {
        const style = getComputedStyle(el);
        const proprietes = [...style].sort().map((p) => `${p}:${style.getPropertyValue(p)};`).join('');
        return `${i}|${el.tagName}|${el.className}|${(el.textContent ?? '').trim().slice(0, 40)}|${proprietes}`;
      }),
    );
  } finally {
    await navigateur.close();
  }
}

/** Écarts entre deux instantanés : premiers éléments différents et première propriété qui diffère. */
function ecarts(a: string[], b: string[]): string[] {
  const resultat: string[] = [];
  if (a.length !== b.length) resultat.push(`${a.length} éléments contre ${b.length}`);
  for (let i = 0; i < Math.min(a.length, b.length) && resultat.length < 6; i++) {
    if (a[i] === b[i]) continue;
    const pa = a[i].split('|').slice(4).join('|').split(';');
    const pb = new Set(b[i].split('|').slice(4).join('|').split(';'));
    const diff = pa.filter((p) => !pb.has(p)).slice(0, 3);
    resultat.push(`élément ${a[i].split('|').slice(0, 3).join('|')} : ${diff.join(' ')}`);
  }
  return resultat;
}

function pngs(d: string): string[] {
  return readdirSync(d).filter((f) => f.endsWith('.png')).sort();
}

function differences(a: string, b: string): string[] {
  return pngs(a).filter((f) => !existsSync(join(b, f)) || !readFileSync(join(a, f)).equals(readFileSync(join(b, f))));
}

beforeAll(async () => {
  if (!avecChrome) return;
  dossier = mkdtempSync(join(tmpdir(), 'catalogue-40-'));
  copieMain = join(dossier, 'main');
  const ajout = git(['worktree', 'add', '--detach', copieMain, REF_MAIN]);
  if (ajout.code !== 0) throw new Error(`git worktree add a échoué : ${ajout.sortie}`);
  const ci = lancer('npm', ['ci'], copieMain, {}, 900_000);
  if (ci.code !== 0) throw new Error(`npm ci (copie de main) a échoué :\n${ci.sortie.slice(-3000)}`);
  await servir(copieMain, PORT_MAIN);
  await servir(RACINE, PORT_BRANCHE);
  const base = (port: number) => `http://localhost:${port}`;

  captures(base(PORT_MAIN), join(dossier, 'captures', 'main'));
  captures(base(PORT_MAIN), join(dossier, 'captures', 'main-bis'));
  sortieCapturesBranche = captures(base(PORT_BRANCHE), join(dossier, 'captures', 'branche'));

  for (const [cle, port] of [['main', PORT_MAIN], ['mainBis', PORT_MAIN], ['branche', PORT_BRANCHE]] as const) {
    for (const theme of THEMES) for (const scheme of MODES) instantanes[cle][`${theme}/${scheme}`] = await instantane(base(port), theme, scheme);
  }
}, 2_400_000);

afterAll(() => {
  for (const s of serveurs) {
    try {
      if (s.pid) process.kill(-s.pid);
    } catch {
      // déjà arrêté
    }
  }
  if (copieMain) git(['worktree', 'remove', '--force', copieMain]);
  if (dossier) rmSync(dossier, { recursive: true, force: true });
  git(['worktree', 'prune']);
});

describe.skipIf(!avecChrome)(`Spec #40 — AC18 : /composants/badge rend comme main${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  const dossierCaptures = (nom: string) => join(dossier, 'captures', nom);

  it('AC18 — les trois dossiers contiennent les mêmes 4 captures badge-<thème>-<mode>.png', () => {
    for (const nom of ['main', 'main-bis', 'branche']) expect(pngs(dossierCaptures(nom)), nom).toEqual(ATTENDUS);
  });

  it('AC18 — styles calculés de /composants/badge (app et azur, clair et sombre) : contrôle de déterminisme, deux instantanés de main sont égaux', () => {
    for (const scheme of MODES) for (const theme of THEMES) {
      const cle = `${theme}/${scheme}`;
      expect(instantanes.main[cle].length, `aucun élément (${cle})`).toBeGreaterThan(10);
      expect(ecarts(instantanes.mainBis[cle], instantanes.main[cle]), cle).toEqual([]);
    }
  });

  it.each(THEMES.flatMap((t) => MODES.map((m) => [t, m] as const)))('AC18 — styles calculés de /composants/badge (thème %s, %s) identiques à ceux de main', (theme, scheme) => {
    const cle = `${theme}/${scheme}`;
    expect(ecarts(instantanes.branche[cle], instantanes.main[cle])).toEqual([]);
  });

  it('AC18 — les 4 captures PNG de la branche sont identiques octet par octet à celles de main (une seconde exécution en cas de différence)', () => {
    expect(differences(dossierCaptures('main'), dossierCaptures('main-bis')), 'déterminisme de main non établi').toEqual([]);
    let ecart = differences(dossierCaptures('branche'), dossierCaptures('main'));
    if (ecart.length) {
      // Un PNG a déjà différé une fois sur trois dans la spec : une seconde exécution, des deux côtés.
      captures(`http://localhost:${PORT_MAIN}`, join(dossier, 'captures', 'main-3'));
      captures(`http://localhost:${PORT_BRANCHE}`, join(dossier, 'captures', 'branche-2'));
      ecart = differences(dossierCaptures('branche-2'), dossierCaptures('main-3'));
    }
    expect(ecart).toEqual([]);
  }, 900_000);

  it('AC18 — npm run captures n’affiche aucun message console d’erreur pour cette page', () => {
    expect(sortieCapturesBranche.split('\n').filter((l) => /message\(s\) console/.test(l))).toEqual([]);
  });
});
