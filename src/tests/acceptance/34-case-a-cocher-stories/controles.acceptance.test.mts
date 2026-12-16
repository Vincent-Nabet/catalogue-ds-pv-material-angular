// Spec #34 — AC17 : contrôles du projet au vert (dépôt propre après `npm ci`).
// La fin du critère (« la suite 34-case-a-cocher-stories passe ») est vérifiée par l'exécution même
// de cette suite : elle n'est pas relancée ici.
// Garde-fou : ces tests sont verts avant l'implémentation et doivent le rester.
import { describe, expect, it } from 'vitest';
import { executer } from './outils.mts';

const extrait = (sortie: string) =>
  sortie
    .split('\n')
    .filter((l) => /error|FAIL|×|✖|Expected|Received/i.test(l))
    .join('\n') || sortie.slice(-4000);

describe('Spec #34 — AC17 : contrôles du projet au vert', () => {
  it.each([
    ['npm run lint', ['run', 'lint']],
    ['npm run build', ['run', 'build']],
    ['npm test -- --watch=false', ['test', '--', '--watch=false']],
    ['npm run build-storybook', ['run', 'build-storybook']],
  ])('AC17 — %s sort avec le code 0', (_nom, args) => {
    const r = executer('npm', args, 1_200_000);
    expect(r.code, extrait(r.sortie)).toBe(0);
  }, 1_200_000);
});
