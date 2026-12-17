// Spec #46 — critère 17 (budget du bundle initial) et critère 18 (contrôles du projet au vert).
// Un seul `npm run build` pour tout le fichier : il sert aux critères 17 et 18.
// La dernière partie du critère 18 (« la suite 46 passe, ainsi que les dossiers 28, 30, 34, 38 et 40 après mise à jour »)
// est vérifiée par l'exécution même de ces suites : elle n'est pas relancée ici (pas d'exécution
// imbriquée de la suite d'acceptation dans elle-même).
import { spawnSync } from 'node:child_process';
import { beforeAll, describe, expect, it } from 'vitest';
import { type Execution, executer, seuilAvertissement, totalInitialDepuisSortie, totalInitialDepuisStats } from '../helpers.mts';
import { CHROME, RACINE, git, plageMain } from './outils.mts';

const extrait = (sortie: string): string =>
  sortie
    .split('\n')
    .filter((l) => /error|FAIL|×|✖|Expected|Received|budget/i.test(l))
    .join('\n') || sortie.slice(-4000);

let build: Execution;
let total: number;

beforeAll(() => {
  build = executer('npm', ['run', 'build', '--', '--stats-json'], 900_000);
  total = build.code === 0 ? totalInitialDepuisSortie(build.sortie) : Number.NaN;
}, 900_000);

describe('Spec #46 — AC17 : budget du bundle initial', () => {
  it('AC17 — npm run build sort avec le code 0, sans avertissement ni erreur de budget', () => {
    expect(build.code, extrait(build.sortie)).toBe(0);
    const lignes = build.sortie.split('\n').filter((l) => /\[(WARNING|ERROR)\]/i.test(l) && /budget|exceeded/i.test(l));
    expect(lignes).toEqual([]);
  });

  it('AC17 — « Initial total » est ≤ 870 kB (seuil 880 kB − 10 kB de la spec #22 ; main 838,40 kB, prototype 840,12 kB), recalculé aussi depuis browser-stats.json', () => {
    expect(Math.abs(totalInitialDepuisStats() - total)).toBeLessThan(0.01);
    expect(total, `Initial total = ${total} kB`).toBeLessThanOrEqual(870);
    expect(seuilAvertissement().brut).toBe('880kB');
  });

  // Garde-fou : vert avant l'implémentation, il doit le rester.
  it('AC17 — angular.json n’est pas modifié (git diff --quiet origin/main...HEAD)', () => {
    const r = git(['diff', '--quiet', plageMain(), '--', 'angular.json']);
    expect(r.code, r.sortie).toBe(0);
  });
});

describe('Spec #46 — AC18 : contrôles du projet au vert', () => {
  it('AC18 — npm run lint sort avec le code 0', () => {
    const r = executer('npm', ['run', 'lint'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC18 — npm run build sort avec le code 0', () => {
    expect(build.code, extrait(build.sortie)).toBe(0);
  });

  it('AC18 — npm test -- --watch=false sort avec le code 0', () => {
    const r = executer('npm', ['test', '--', '--watch=false'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC18 — npm run build-storybook sort avec le code 0', () => {
    const r = executer('npm', ['run', 'build-storybook'], 1_200_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 1_200_000);

  it('AC18 — npm run a11y -- --console sort avec le code 0', () => {
    // Vitest pose `BASE_URL=/` dans l'environnement : le script a11y le prendrait pour un serveur déjà lancé.
    const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1', NG_CLI_ANALYTICS: 'false' };
    delete env['BASE_URL'];
    // Le script lit CHROME_PATH : on lui passe le Chrome trouvé par les outils (agent-browser compris).
    if (CHROME) env['CHROME_PATH'] ??= CHROME;
    const r = spawnSync('npm', ['run', 'a11y', '--', '--console'], { cwd: RACINE, encoding: 'utf8', timeout: 1_800_000, maxBuffer: 64 * 1024 * 1024, env });
    expect(r.status, extrait(`${r.stdout}\n${r.stderr}`)).toBe(0);
  }, 1_800_000);
});
