// Spec #22, critère 7 : aucun changement visible du shell ni de la navigation
// (garde-fou de non-régression : passe déjà sur main).
import { describe, expect, it } from 'vitest';
import { lire, lireSurMain } from './helpers.mts';

/** Identifiants de CATALOG, dans l'ordre du registre, lus dans le source (tableau `export const CATALOG`). */
function idsDuRegistre(source: string): string[] {
  const debut = source.indexOf('export const CATALOG:');
  expect(debut, 'export const CATALOG introuvable').toBeGreaterThanOrEqual(0);
  const fin = source.indexOf('\n];', debut);
  const bloc = source.slice(debut, fin < 0 ? undefined : fin);
  return [...bloc.matchAll(/\bid:\s*'([^']+)'/g)].map((m) => m[1]);
}

describe('Spec #22 — shell et navigation inchangés', () => {
  it('AC7 — le shell importe toujours MatNavList et MatListItem depuis @angular/material/list', () => {
    const ts = lire('src/app/layout/shell/shell.ts');
    const imp = /import\s*\{([^}]*)\}\s*from\s*'@angular\/material\/list'/.exec(ts);
    expect(imp, 'import depuis @angular/material/list absent').not.toBeNull();
    const noms = (imp as RegExpExecArray)[1].split(',').map((s) => s.trim());
    expect(noms).toContain('MatNavList');
    expect(noms).toContain('MatListItem');
    // ... et les déclare dans `imports` du composant.
    const decl = /imports:\s*\[([\s\S]*?)\]/.exec(ts);
    expect(decl?.[1]).toMatch(/\bMatNavList\b/);
    expect(decl?.[1]).toMatch(/\bMatListItem\b/);
  });

  it('AC7 — le template du shell contient mat-nav-list, mat-sidenav-container, mat-toolbar et le sélecteur de thème', () => {
    const html = lire('src/app/layout/shell/shell.html');
    for (const balise of ['mat-nav-list', 'mat-sidenav-container', 'mat-toolbar', 'app-theme-picker']) {
      expect(html, balise).toMatch(new RegExp(`<${balise}[\\s/>]`));
    }
    expect(lire('src/app/layout/shell/shell.ts')).toMatch(/\bThemePicker\b/);
  });

  it('AC7 — routes : même liste ordonnée de path que sur main, pages en lazy loadComponent, ** redirige vers ""', async () => {
    const { routes } = await import('../../app/app.routes');
    const { CATALOG } = await import('../../app/core/catalog/catalog.registry');

    const attendus = ['', ...CATALOG.map((e) => `composants/${e.id}`), 'themes-importes', '**'];
    expect(routes.map((r) => r.path)).toEqual(attendus);

    // Le registre (donc la liste des routes) est le même que sur main.
    const registreMain = lireSurMain('src/app/core/catalog/catalog.registry.ts');
    if (registreMain) {
      expect(CATALOG.map((e) => e.id)).toEqual(idsDuRegistre(registreMain));
    }
    expect(CATALOG.map((e) => e.id)).toEqual(idsDuRegistre(lire('src/app/core/catalog/catalog.registry.ts')));

    for (const r of routes.slice(0, -1)) {
      expect(typeof r.loadComponent, `route « ${r.path} » sans loadComponent`).toBe('function');
      expect(r.component, `route « ${r.path} » non lazy`).toBeUndefined();
    }
    const joker = routes[routes.length - 1];
    expect(joker).toEqual({ path: '**', redirectTo: '' });
  });

  it('AC7 — src/app/app.spec.ts (création de l’application, titre du shell) est inchangé par rapport à main', () => {
    const surMain = lireSurMain('src/app/app.spec.ts');
    if (surMain === null) return; // référence main absente : vérifié par AC9 (git diff)
    expect(lire('src/app/app.spec.ts')).toBe(surMain);
    expect(surMain).toMatch(/should create the app/);
    expect(surMain).toMatch(/should render the shell title/);
  });
});
