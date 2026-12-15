// Spec #30 — AC18 : contrôles du projet au vert (dépôt propre après `npm ci`).
// La dernière partie du critère (« npx vitest run --config src/tests/vitest.acceptance.config.mts
// passe ») est vérifiée par l'exécution même de cette suite : elle n'est pas relancée ici (pas
// d'exécution imbriquée de la suite d'acceptation dans elle-même).
import { describe, expect, it } from 'vitest';
import { executer } from './outils.mts';

const extrait = (sortie: string) =>
  sortie
    .split('\n')
    .filter((l) => /error|FAIL|×|✖|Expected|Received/i.test(l))
    .join('\n') || sortie.slice(-4000);

describe('Spec #30 — AC18 : contrôles du projet au vert', () => {
  it('AC18 — npm run lint sort avec le code 0', () => {
    const r = executer('npm', ['run', 'lint'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC18 — npm run build sort avec le code 0', () => {
    const r = executer('npm', ['run', 'build'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC18 — npm test -- --watch=false sort avec le code 0', () => {
    const r = executer('npm', ['test', '--', '--watch=false'], 900_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 900_000);

  it('AC18 — npm run build-storybook sort avec le code 0', () => {
    const r = executer('npm', ['run', 'build-storybook'], 1_200_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 1_200_000);
});
