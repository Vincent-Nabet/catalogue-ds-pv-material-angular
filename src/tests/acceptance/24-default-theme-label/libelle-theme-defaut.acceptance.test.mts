// Spec #24 : libellé du thème par défaut (test, commentaire et documentation).
//   npx vitest run --config src/tests/vitest.acceptance.config.mts
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_ID, themeInfo } from '../../../app/core/theme/themes';
import {
  ANCIENNE_ANNONCE,
  ANNONCE_ATTENDUE,
  FORMULATIONS_PERIMEES,
  LIBELLE_DEFAUT,
  executer,
  git,
  lire,
  refMain,
  shell,
} from './outils.mts';

const THEMES_TS = 'src/app/core/theme/themes.ts';
const SPEC_LISTE = 'src/app/pages/themes-importes/imported-themes-list.spec.ts';
const LISTE_TS = 'src/app/pages/themes-importes/imported-themes-list.ts';
const NOM_TEST_ANNONCE = 'should announce the return to the default theme when the active theme is deleted';
const LIGNE_DEFAULT_THEME_ID =
  "export const DEFAULT_THEME_ID: ThemeId = (DESIGN_SYSTEM_THEMES.find((t) => t.id === 'app') ?? DESIGN_SYSTEM_THEMES[0]).id;";

/** Bloc `it(...)` du test d'annonce dans `imported-themes-list.spec.ts`. */
function blocTestAnnonce(): string {
  const source = lire(SPEC_LISTE);
  const debut = source.indexOf(NOM_TEST_ANNONCE);
  if (debut < 0) throw new Error(`Test « ${NOM_TEST_ANNONCE} » introuvable dans ${SPEC_LISTE}`);
  const suite = source.slice(debut);
  const fin = suite.search(/\n\s*(it|describe)\(/);
  return fin < 0 ? suite : suite.slice(0, fin);
}

describe('Spec #24 — AC1 : le thème par défaut ne change pas', () => {
  it('AC1 — la ligne de DEFAULT_THEME_ID est présente et inchangée par rapport à main', () => {
    expect(lire(THEMES_TS).split('\n')).toContain(LIGNE_DEFAULT_THEME_ID);
    const diff = git(['diff', '-U0', refMain(), '--', THEMES_TS]);
    expect(diff.code).toBe(0);
    const touchees = diff.sortie.split('\n').filter((l) => /^[+-](?![+-])/.test(l) && l.includes('export const DEFAULT_THEME_ID'));
    expect(touchees, 'ligne DEFAULT_THEME_ID modifiée').toEqual([]);
  });

  it('AC1 — rien n’est modifié sous src/styles/ par rapport à main', () => {
    const diff = git(['diff', '--name-only', refMain(), '--', 'src/styles/']);
    expect(diff.code).toBe(0);
    expect(diff.sortie.split('\n').filter(Boolean)).toEqual([]);
  });

  it('AC1 — DEFAULT_THEME_ID vaut « app » et son libellé exactement « Design system »', () => {
    expect(DEFAULT_THEME_ID).toBe('app');
    expect(themeInfo(DEFAULT_THEME_ID)?.label).toBe(LIBELLE_DEFAUT);
  });
});

describe('Spec #24 — AC2 : annonce de retour au thème par défaut', () => {
  it('AC2 — l’annonce produite vaut exactement « Thème « Premier » supprimé. Retour au thème Design system. »', () => {
    // Le composant construit l'annonce avec ce gabarit (vérifié dans le code de production).
    expect(lire(LISTE_TS)).toContain('Retour au thème ${themeInfo(DEFAULT_THEME_ID)?.label}.');
    const annonce = `Thème « Premier » supprimé. Retour au thème ${themeInfo(DEFAULT_THEME_ID)?.label}.`;
    expect(annonce).toBe(ANNONCE_ATTENDUE);
  });

  it('AC2 — le test d’annonce de imported-themes-list.spec.ts attend « Thème « Premier » supprimé. Retour au thème Design system. »', () => {
    const bloc = blocTestAnnonce();
    expect(bloc, 'ancienne attente encore présente').not.toContain(ANCIENNE_ANNONCE);
    expect(bloc).not.toMatch(/contraste moyen/i);
    const enLitteral = bloc.includes(`'${ANNONCE_ATTENDUE}'`);
    const calculee = /Retour au thème \$\{themeInfo\(DEFAULT_THEME_ID\)\?\.label\}\./.test(bloc);
    expect(enLitteral || calculee, `attente du test :\n${bloc}`).toBe(true);
    expect(bloc).toContain('expect(service.theme()).toBe(DEFAULT_THEME_ID)');
  });

  it('AC2 — le test « should announce the return to the default theme when the active theme is deleted » passe', () => {
    const r = executer(
      'npx',
      ['ng', 'test', 'poc-ds-isagri', '--watch=false', '--include', 'app/pages/themes-importes/imported-themes-list.spec.ts', '--filter', NOM_TEST_ANNONCE],
      600_000,
    );
    const echecs = r.sortie.split('\n').filter((l) => /FAIL|Expected|Received|×/.test(l));
    expect(r.code, echecs.join('\n') || r.sortie.slice(-3000)).toBe(0);
    expect(r.sortie).toMatch(/Tests\s+1 passed/);
  }, 600_000);
});

describe('Spec #24 — AC3 : suite de tests au vert', () => {
  it('AC3 — npm test -- --watch=false sort avec le code 0', () => {
    const r = executer('npm', ['test', '--', '--watch=false'], 900_000);
    const echecs = r.sortie.split('\n').filter((l) => /FAIL|Expected|Received|×/.test(l));
    expect(r.code, echecs.join('\n') || r.sortie.slice(-4000)).toBe(0);
    expect(r.sortie).not.toMatch(/Tests\s+\d+ failed/);
  }, 900_000);

  it('AC3 — aucun test existant supprimé ni ignoré (skip, todo, only) par rapport à main', () => {
    const base = refMain();
    const supprimes = git(['diff', '--name-only', '--diff-filter=D', base, '--', '*.spec.ts']);
    expect(supprimes.code).toBe(0);
    expect(supprimes.sortie.split('\n').filter(Boolean), 'fichiers de test supprimés').toEqual([]);

    const diff = git(['diff', '-U0', base, '--', '*.spec.ts']);
    expect(diff.code).toBe(0);
    const ajouts = diff.sortie.split('\n').filter((l) => /^\+(?!\+\+)/.test(l));
    const ignores = ajouts.filter((l) => /\.(skip|only|todo)\b|\bx(it|describe)\(|\bf(it|describe)\(/.test(l));
    expect(ignores, 'tests ignorés ajoutés').toEqual([]);
    const retraits = diff.sortie.split('\n').filter((l) => /^-(?!--)/.test(l));
    const itRetires = retraits.filter((l) => /\b(it|describe|test)\(/.test(l));
    expect(itRetires, 'tests retirés').toEqual([]);
  });

  it('AC3 — seule l’attente de l’annonce (l. 198 de imported-themes-list.spec.ts) change parmi les tests existants', () => {
    const base = refMain();
    const fichiers = git(['diff', '--name-only', base, '--', '*.spec.ts']);
    expect(fichiers.code).toBe(0);
    expect(fichiers.sortie.split('\n').filter(Boolean), 'specs modifiés').toEqual([SPEC_LISTE]);

    const diff = git(['diff', '-U0', base, '--', SPEC_LISTE]);
    const lignes = diff.sortie.split('\n').filter((l) => /^[+-](?![+-])/.test(l));
    const horsAttente = lignes.filter(
      (l) => !/expect\(status\(\)\)\.toBe\(|Retour au thème|^[+-]\s*\);?\s*$|themeInfo|DEFAULT_THEME_ID/.test(l),
    );
    expect(horsAttente, 'lignes modifiées hors de l’attente de l’annonce').toEqual([]);
    expect(lignes.filter((l) => l.startsWith('-')).join('\n')).toContain(ANCIENNE_ANNONCE);
  });
});

describe('Spec #24 — AC4 : commentaire de DEFAULT_THEME_ID', () => {
  it('AC4 — le commentaire qui précède DEFAULT_THEME_ID contient « Standard » et « `app` », sans « contraste moyen »', () => {
    const r = shell(`grep -B1 "^export const DEFAULT_THEME_ID" ${THEMES_TS}`);
    expect(r.code).toBe(0);
    const [commentaire] = r.sortie.split('\n');
    expect(commentaire).toContain('Standard');
    expect(commentaire).toContain('`app`');
    expect(commentaire).not.toContain('contraste moyen');
  });

  it('AC4 — grep -n "contraste moyen" src/app/core/theme/themes.ts ne renvoie rien (code 1)', () => {
    const r = shell(`grep -n "contraste moyen" ${THEMES_TS}`);
    expect(r.sortie.trim()).toBe('');
    expect(r.code).toBe(1);
  });
});

describe('Spec #24 — AC5 : documentation fonctionnelle', () => {
  it('AC5 — la ligne « | Thème | » de docs/fonctionnel.md se termine exactement par « | Design system | »', () => {
    const r = shell('grep -n "^| Thème |" docs/fonctionnel.md');
    expect(r.code).toBe(0);
    const lignes = r.sortie.split('\n').filter(Boolean);
    expect(lignes).toHaveLength(1);
    expect(lignes[0].endsWith('| Design system |'), lignes[0]).toBe(true);
  });

  it('AC5 — docs/fonctionnel.md contient au moins une fois « « Thème : Design system » »', () => {
    const r = shell('grep -c "« Thème : Design system »" docs/fonctionnel.md');
    expect(Number(r.sortie.trim())).toBeGreaterThanOrEqual(1);
  });
});

describe('Spec #24 — AC6 : autres documents décrivant le défaut', () => {
  const commandes: [string, string][] = [
    ['docs/architecture.md', "grep -cF 'valeurs par défaut : `app`, `light`, `0`' docs/architecture.md"],
    [
      'docs/generation-themes.md',
      "grep -cF 'Thème par défaut : `app` (famille Standard) si elle existe, sinon la première famille générée (`DEFAULT_THEME_ID`).' docs/generation-themes.md",
    ],
    ['docs/qualite-et-accessibilite.md', "grep -cF '(`theme-app`, `scheme-light`, `density-0`)' docs/qualite-et-accessibilite.md"],
    ['CLAUDE.md', "grep -cF 'Défaut : Design system Standard (`app`), **clair**, densité 0.' CLAUDE.md"],
  ];
  for (const [fichier, commande] of commandes) {
    it(`AC6 — ${fichier} décrit le défaut réel (${commande} renvoie au moins 1)`, () => {
      const r = shell(commande);
      expect(Number(r.sortie.trim()), r.sortie).toBeGreaterThanOrEqual(1);
    });
  }
});

describe('Spec #24 — AC7 : plus aucune mention de « contraste moyen » comme défaut', () => {
  it('AC7 — la recherche des huit formulations périmées dans src, docs et CLAUDE.md ne renvoie aucune ligne (code 1)', () => {
    expect(FORMULATIONS_PERIMEES).toHaveLength(8);
    // Commande de la spec : grep -rnF -e '<formulation>' … src docs CLAUDE.md
    const r = executer('grep', ['-rnF', ...FORMULATIONS_PERIMEES.flatMap((f) => ['-e', f]), 'src', 'docs', 'CLAUDE.md']);
    expect(r.sortie.trim(), 'mentions périmées').toBe('');
    expect(r.code).toBe(1);
  });
});

describe('Spec #24 — AC8 : mentions légitimes conservées', () => {
  it('AC8 — grep -rniE "contraste moyen|medium-contrast" src/app docs CLAUDE.md | wc -l vaut exactement 64 (71 sur main moins 7)', () => {
    const base = refMain();
    const surMain = git(['grep', '-niE', 'contraste moyen|medium-contrast', base, '--', 'src/app', 'docs', 'CLAUDE.md']);
    const compteMain = surMain.sortie.split('\n').filter(Boolean).length;
    // Règle de la spec : 71 sur main (7bd990f) moins 7 = 64 ; si main a bougé, recompter et retirer 7.
    const attendu = compteMain - 7;
    const r = shell('grep -rniE "contraste moyen|medium-contrast" src/app docs CLAUDE.md | wc -l');
    expect(Number(r.sortie.trim()), `main (${base.slice(0, 7)}) : ${compteMain} lignes`).toBe(attendu);
    if (compteMain === 71) expect(attendu).toBe(64);
  });
});

describe('Spec #24 — AC9 : lint au vert', () => {
  it('AC9 — npm run lint sort avec le code 0 et affiche « All files pass linting. »', () => {
    const r = executer('npm', ['run', 'lint'], 600_000);
    expect(r.code, r.sortie.slice(-4000)).toBe(0);
    expect(r.sortie).toContain('All files pass linting.');
  }, 600_000);
});
