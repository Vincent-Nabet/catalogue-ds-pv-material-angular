// Spec #22, critère 9 : lint, tests et Storybook au vert ; aucun test existant supprimé,
// modifié ni ignoré ; seuls les tests d'acceptation de la spec sont ajoutés.
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { RACINE, REF_MAIN, executer } from './helpers.mts';

/** Fichiers de test (specs Angular et stories Storybook) d'une référence git, ou de l'arbre de travail. */
function fichiersDeTest(ref?: string): string[] | null {
  const args = ref ? ['ls-tree', '-r', '--name-only', ref] : ['ls-files', '--cached', '--others', '--exclude-standard'];
  const r = spawnSync('git', args, { cwd: RACINE, encoding: 'utf8' });
  if (r.status !== 0) return null;
  return r.stdout
    .split('\n')
    .filter((f) => /\.(spec|test)\.[cm]?[jt]s$|\.stories\.[cm]?[jt]s$/.test(f))
    .sort();
}

describe('Spec #22 — lint, tests et Storybook', () => {
  it('AC9 — ng lint sort avec le code 0', () => {
    const r = executer('npx', ['ng', 'lint'], 600_000);
    expect(r.code, r.sortie).toBe(0);
  }, 600_000);

  it('AC9 — ng test --watch=false sort avec le code 0', () => {
    const r = executer('npx', ['ng', 'test', '--watch=false'], 900_000);
    const echecs = r.sortie.split('\n').filter((l) => /FAIL|×/.test(l));
    expect(r.code, echecs.join('\n') || r.sortie).toBe(0);
  }, 900_000);

  it('AC9 — npm run build-storybook sort avec le code 0', () => {
    const r = executer('npm', ['run', 'build-storybook'], 1_200_000);
    expect(r.code, r.sortie.slice(-4000)).toBe(0);
  }, 1_200_000);

  it('AC9 — aucun test existant (spec, stories) n’est supprimé, modifié ni ignoré par rapport à main, seuls des tests d’acceptation sont ajoutés', () => {
    const avant = fichiersDeTest(REF_MAIN);
    if (avant === null) {
      throw new Error(`Référence ${REF_MAIN} introuvable : lancer « git fetch origin main » (ou définir ACCEPTANCE_MAIN_REF).`);
    }
    const apres = fichiersDeTest() as string[];

    // Aucun supprimé.
    expect(avant.filter((f) => !apres.includes(f)), 'tests supprimés').toEqual([]);

    // Aucun modifié (donc aucun .skip / xit / xdescribe ajouté) : diff vide avec main.
    const diff = spawnSync('git', ['diff', '--name-only', REF_MAIN, '--', ...avant], { cwd: RACINE, encoding: 'utf8' });
    expect(diff.status).toBe(0);
    expect(diff.stdout.split('\n').filter(Boolean), 'tests existants modifiés').toEqual([]);

    // Seuls les tests d'acceptation (src/tests/) sont ajoutés.
    const ajoutes = apres.filter((f) => !avant.includes(f));
    expect(ajoutes.filter((f) => !f.startsWith('src/tests/')), 'tests ajoutés hors src/tests/').toEqual([]);
  });
});
