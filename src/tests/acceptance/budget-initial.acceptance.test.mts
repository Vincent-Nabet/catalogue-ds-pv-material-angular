// Spec #22, critères 1 à 5 : build de production, budgets et seuil d'avertissement.
// Un seul `npm run build -- --stats-json` (configuration production) pour tout le fichier ;
// `--stats-json` ne change ni le bundle ni les budgets, il écrit `browser-stats.json`.
import { beforeAll, describe, expect, it } from 'vitest';
import {
  type Execution,
  MARGE_KB,
  budgetsProduction,
  executer,
  lire,
  lireSurMain,
  seuilAvertissement,
  tailleEnKb,
  totalInitialDepuisSortie,
  totalInitialDepuisStats,
} from './helpers.mts';

let build: Execution;
let T: number;

beforeAll(() => {
  build = executer('npm', ['run', 'build', '--', '--stats-json'], 900_000);
  T = totalInitialDepuisSortie(build.sortie);
}, 900_000);

describe('Spec #22 — build de production et budgets', () => {
  it('AC1 — npm run build sort avec le code 0 sans avertissement de budget initial', () => {
    expect(build.code, build.sortie).toBe(0);
    const lignes = build.sortie.split('\n').filter((l) => /bundle initial exceeded maximum budget/.test(l));
    expect(lignes).toEqual([]);
  });

  it('AC2 — la sortie du build ne contient aucun avertissement ni erreur de budget, quel qu’en soit le type', () => {
    const lignes = build.sortie
      .split('\n')
      .filter((l) => /\[WARNING\].*budget/i.test(l) || /\[ERROR\].*budget/i.test(l));
    expect(lignes).toEqual([]);
  });

  it('AC3 — la taille initiale T (sortie du build et browser-stats.json) est ≤ W − 10 kB', () => {
    // T lu dans « Initial total » et recalculé depuis browser-stats.json : les deux concordent.
    expect(Math.abs(totalInitialDepuisStats() - T)).toBeLessThan(0.01);
    const W = seuilAvertissement().kb;
    expect(T, `T = ${T} kB, W = ${W} kB`).toBeLessThanOrEqual(W - MARGE_KB);
  });

  it('AC4 — W reste 880kB (T ≤ 870 kB) ou est relevé au plus petit multiple de 10 kB tel que T ≤ W − 10 kB, sous 1 MB', () => {
    const { brut, kb: W } = seuilAvertissement();
    if (brut === '880kB') {
      // (a) seuil inchangé : la réduction suffit.
      expect(T, `T = ${T} kB`).toBeLessThanOrEqual(870);
      return;
    }
    // (b) seuil relevé.
    // La réduction invisible ne suffit pas : T > 870 kB (sinon 880kB conviendrait).
    expect(T, `seuil relevé à ${brut} alors que T = ${T} kB ≤ 870 kB`).toBeGreaterThan(870);
    expect(W, `W = ${brut} doit être relevé, pas abaissé`).toBeGreaterThan(880);
    expect(Number.isInteger(W) && W % 10 === 0, `W = ${brut} doit être un multiple de 10 kB`).toBe(true);
    expect(T, `T = ${T} kB doit respecter T ≤ W − 10`).toBeLessThanOrEqual(W - MARGE_KB);
    // Plus petit multiple de 10 kB : W − 10 kB ne respecterait plus la marge.
    expect(T, `W = ${brut} n'est pas le plus petit multiple de 10 kB`).toBeGreaterThan(W - 10 - MARGE_KB);
    expect(W).toBeLessThan(1000);
  });

  it('AC5 — seuil d’erreur 1MB et budget anyComponentStyle inchangés, 2 budgets seulement', () => {
    const budgets = budgetsProduction(lire('angular.json'));
    expect(budgets.map((b) => b.type)).toEqual(['initial', 'anyComponentStyle']);
    const [initial, styles] = budgets;
    expect(Object.keys(initial).sort()).toEqual(['maximumError', 'maximumWarning', 'type']);
    expect(initial.maximumError).toBe('1MB');
    expect(styles).toEqual({ type: 'anyComponentStyle', maximumWarning: '5kB', maximumError: '8kB' });
    expect(tailleEnKb(initial.maximumWarning as string)).toBeLessThan(1000);

    // Avant/après : seule la valeur maximumWarning du budget initial peut différer de main.
    const surMain = lireSurMain('angular.json');
    if (surMain) {
      const avant = budgetsProduction(surMain);
      const neutraliser = (b: typeof budgets) =>
        b.map((x) => (x.type === 'initial' ? { ...x, maximumWarning: '*' } : x));
      expect(neutraliser(budgets)).toEqual(neutraliser(avant));
    }
  });
});
