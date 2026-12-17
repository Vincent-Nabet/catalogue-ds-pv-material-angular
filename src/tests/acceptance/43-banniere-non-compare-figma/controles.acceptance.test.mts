// Spec #43 : critère 14 (contrôles du projet au vert, bundle inchangé, build de démonstration) et critère 15
// (rendu dans Storybook : vérification manuelle, non automatisable).
// Un seul `npm run build` pour tout le fichier : il sert à la sortie 0 et au budget.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/43-banniere-non-compare-figma
import { join } from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Execution, executer, seuilAvertissement, totalInitialDepuisSortie, totalInitialDepuisStats } from '../helpers.mts';
import { construireDemo } from './outils.mts';

const extrait = (sortie: string): string =>
  sortie
    .split('\n')
    .filter((l) => /error|FAIL|×|✖|Expected|Received|budget/i.test(l))
    .join('\n') || sortie.slice(-4000);

/** `Initial total` mesuré sur `main` (61cd2ac) comme avec le prototype : le changement ne touche que `.storybook/`. */
const TOTAL_MAIN_KB = 838.4;

let build: Execution;
let total: number;

beforeAll(() => {
  build = executer('npm', ['run', 'build', '--', '--stats-json'], 900_000);
  total = build.code === 0 ? totalInitialDepuisSortie(build.sortie) : Number.NaN;
}, 900_000);

describe('Spec #43 — AC14 : contrôles du projet au vert, bundle inchangé', () => {
  it('AC14 — npm run lint sort avec le code 0', () => {
    const r = executer('npm', ['run', 'lint'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC14 — npm run build sort avec le code 0, sans avertissement ni erreur de budget', () => {
    expect(build.code, extrait(build.sortie)).toBe(0);
    const lignes = build.sortie.split('\n').filter((l) => /\[(WARNING|ERROR)\]/i.test(l) && /budget|exceeded/i.test(l));
    expect(lignes).toEqual([]);
  });

  it('AC14 — « Initial total » est ≤ 870 kB et identique à celui de main (838,40 kB) à 0,01 kB près, recalculé aussi depuis browser-stats.json', () => {
    expect(build.code, extrait(build.sortie)).toBe(0);
    expect(Math.abs(totalInitialDepuisStats() - total)).toBeLessThan(0.01);
    expect(total, `Initial total = ${total} kB`).toBeLessThanOrEqual(870);
    expect(Math.abs(total - TOTAL_MAIN_KB), `Initial total = ${total} kB (main : ${TOTAL_MAIN_KB} kB)`).toBeLessThanOrEqual(0.01);
    expect(seuilAvertissement().brut).toBe('880kB');
  });

  it('AC14 — npm test -- --watch=false sort avec le code 0', () => {
    const r = executer('npm', ['test', '--', '--watch=false'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC14 — npm run build-storybook sort avec le code 0', () => {
    const r = executer('npm', ['run', 'build-storybook'], 1_200_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 1_200_000);

  describe('build de démonstration', () => {
    let dossier: string;
    beforeAll(() => {
      dossier = mkdtempSync(join(tmpdir(), 'acceptance-43-ac14-'));
    });
    afterAll(() => rmSync(dossier, { recursive: true, force: true }));

    it('AC14 — STORIES_DEMO=1 npm run build-storybook -- --output-dir=<dossier> sort avec le code 0', () => {
      const r = construireDemo(dossier);
      expect(r.code, extrait(r.sortie)).toBe(0);
    }, 1_200_000);
  });
});

describe('Spec #43 — AC15 : rendu dans Storybook (vérification manuelle)', () => {
  // Contrôle visuel non automatisable : `STORIES_DEMO=1 npm run storybook`, ouvrir
  // http://localhost:6006/?path=/docs/fixtures-meta-avec-le-tag--docs puis les trois autres pages fixtures-*,
  // changer de thème et de mode ; sans la variable, aucun dossier « Fixtures » dans le menu.
  // Les critères 4 à 11 en couvrent la logique et les mesures.
  it.todo('AC15 — (manuel) la bannière apparaît seulement sur fixtures-meta-avec-le-tag--docs, au-dessus du titre, lisible dans les deux modes et dans au moins deux thèmes ; sans STORIES_DEMO=1, aucun dossier « Fixtures » dans le menu');
});
