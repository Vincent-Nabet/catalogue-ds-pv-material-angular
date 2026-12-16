// Spec #38 — critère 13 : pages du catalogue et boutons au rendu identique à `origin/main`.
//
// Ce critère demande deux copies du dépôt (la branche et une copie jetable de `origin/main`, avec
// `npm ci`) et deux serveurs `ng serve`. Le fichier prépare tout lui-même :
//   - `git worktree add --detach <dossier temporaire>/main origin/main`, `npm ci`, `ng serve --port 4301` ;
//   - `ng serve --port 4302` sur la branche (les captures de la branche passent par `BASE_URL`) ;
//   - `npm run captures -- --routes=case-a-cocher,interrupteur,tableau --themes=app,azur --schemes=light,dark`
//     deux fois sur main (contrôle de déterminisme), une fois sur la branche, puis comparaison par `Buffer.equals` ;
//   - instantané des styles calculés des boutons de /composants/bouton (thème app, clair et sombre), deux fois sur
//     main, une fois sur la branche (les PNG de `bouton` ne sont pas déterministes : mesuré dans la spec).
// Tout est supprimé en fin de fichier (serveurs arrêtés, worktree retiré). Sans Chrome : « skipped ».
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
const ROUTES = ['case-a-cocher', 'interrupteur', 'tableau'];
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

/** Instantané des styles calculés des boutons de /composants/bouton (spec, critère 13). */
async function instantane(base: string, theme: string, scheme: string): Promise<string[]> {
  const lib = (await import(pathToFileURL(resolve(RACINE, 'scripts/lib.mjs')).href)) as {
    lancerNavigateur(): Promise<{ close(): Promise<void> }>;
    ouvrirPage(n: unknown, o: { theme: string; scheme: string }): Promise<{ page: { evaluate<T>(f: () => T): Promise<T> } }>;
    charger(p: unknown, base: string, route: string): Promise<void>;
  };
  const navigateur = await lib.lancerNavigateur();
  try {
    const { page } = await lib.ouvrirPage(navigateur, { theme, scheme });
    await lib.charger(page, base, 'composants/bouton');
    return await page.evaluate(() =>
      [...document.querySelectorAll('[matButton], [matFab], [matMiniFab], [matIconButton]')].map((el) => {
        const style = getComputedStyle(el);
        const proprietes = [...style].sort().map((p) => `${p}:${style.getPropertyValue(p)};`).join('');
        return `${el.tagName}|${el.className}|${(el.textContent ?? '').trim()}|${proprietes}`;
      }),
    );
  } finally {
    await navigateur.close();
  }
}

function pngs(d: string): string[] {
  return readdirSync(d).filter((f) => f.endsWith('.png')).sort();
}

function differences(a: string, b: string): string[] {
  return pngs(a).filter((f) => !existsSync(join(b, f)) || !readFileSync(join(a, f)).equals(readFileSync(join(b, f))));
}

beforeAll(async () => {
  if (!avecChrome) return;
  dossier = mkdtempSync(join(tmpdir(), 'catalogue-38-'));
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
    for (const scheme of MODES) instantanes[cle][scheme] = await instantane(base(port), 'app', scheme);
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

describe.skipIf(!avecChrome)(`Spec #38 — AC13 : rendu identique à main${avecChrome ? '' : ` — ${RAISON_SANS_CHROME}`}`, () => {
  const dossierCaptures = (nom: string) => join(dossier, 'captures', nom);

  it('AC13 — les trois dossiers contiennent les mêmes 12 captures <page>-<thème>-<mode>.png', () => {
    for (const nom of ['main', 'main-bis', 'branche']) expect(pngs(dossierCaptures(nom)), nom).toEqual(ATTENDUS);
  });

  it('AC13 — contrôle de déterminisme : deux exécutions successives sur main donnent des images identiques (sinon comparaison inexploitable)', () => {
    expect(differences(dossierCaptures('main'), dossierCaptures('main-bis'))).toEqual([]);
  });

  it('AC13 — case-a-cocher, interrupteur, tableau (app et azur, clair et sombre) : les 12 images de la branche sont identiques octet par octet à celles de main', () => {
    expect(differences(dossierCaptures('main'), dossierCaptures('main-bis')), 'déterminisme non établi').toEqual([]);
    expect(differences(dossierCaptures('branche'), dossierCaptures('main'))).toEqual([]);
  });

  it.each(MODES)('AC13 — /composants/bouton (thème app, %s) : contrôle de déterminisme, deux instantanés de main sont égaux', (scheme) => {
    expect(instantanes.main[scheme].length, 'aucun bouton trouvé').toBeGreaterThan(0);
    expect(instantanes.mainBis[scheme]).toEqual(instantanes.main[scheme]);
  });

  it.each(MODES)('AC13 — /composants/bouton (thème app, %s) : instantané des styles calculés égal à celui de main', (scheme) => {
    expect(instantanes.branche[scheme]).toEqual(instantanes.main[scheme]);
  });

  it('AC13 — npm run captures n’affiche aucun message console d’erreur pour ces pages', () => {
    expect(sortieCapturesBranche.split('\n').filter((l) => /message\(s\) console/.test(l))).toEqual([]);
  });
});
