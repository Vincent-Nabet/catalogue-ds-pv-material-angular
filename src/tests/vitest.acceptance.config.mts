// Configuration Vitest des tests d'acceptation (spec #22 : bundle initial sous le seuil
// d'avertissement de budget).
//
//   npx vitest run --config src/tests/vitest.acceptance.config.mts
//
// Ces tests tournent dans Node (ils lancent `npm run build`, `ng lint`, `ng test`,
// `npm run build-storybook`, lisent `angular.json` et `docs/`) : ils ne font pas partie de
// `ng test` (builder `@angular/build:unit-test`, fichiers `*.spec.ts`). L'extension `.mts`
// les garde aussi hors de `tsconfig.app.json` (`src/**/*.ts`, vérifié par `ng build`) et
// de `ng lint` (`src/**/*.ts`).
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  test: {
    name: 'acceptance',
    environment: 'node',
    include: ['src/tests/acceptance/**/*.acceptance.test.mts'],
    // Les fichiers lancent des builds : pas en parallèle (dist/ partagé).
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 900_000,
  },
});
