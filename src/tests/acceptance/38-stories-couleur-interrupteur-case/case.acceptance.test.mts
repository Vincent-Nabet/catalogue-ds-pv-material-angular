// Spec #38 : case à cocher (mat-checkbox), critères de rendu vérifiés dans le Storybook construit
// (`storybook-static/`, servi en local) avec Chrome piloté par puppeteer-core : 3 (état sélectionné),
// 4 (`error` : décochée, libellé, désactivées ; les 5 autres classes ne colorent pas la décochée),
// 9 (Playground selon `color`), 10 (story Colors, rendu), 14 (axe, 6 configurations `error`).
// Sans Chrome : tests « skipped » avec la raison.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { avecChrome, creerBanc, titre, violationsAxe } from './banc.mts';
import {
  CASE,
  CLASSES,
  COULEURS,
  JETONS_CASE_ERREUR,
  JETONS_CASE_SELECTIONNE,
  TABLEAU,
  type Classe,
  attendue,
  bilanFin,
  cases,
  centreInteractif,
  classesCouleur,
  classesHote,
  couleursResolues,
  jetons,
  jetonsAttendus,
  mesurerCase,
  nombreHotes,
  pause,
  regler,
  resoudre,
  scriptAxe,
  tousVides,
  variablesHtml,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const MODES = ['light', 'dark'] as const;
const SELECTIONNES = JETONS_CASE_SELECTIONNE.map(([nom]) => nom);
const NON_SELECTIONNES = [...JETONS_CASE_ERREUR];
const TRANSPARENT = 'rgba(0, 0, 0, 0)';
const T = 180_000;

/** Couleurs d'une case décochée : carré et libellé (la coche, masquée, n'est pas rendue). */
const decochee = (m: Awaited<ReturnType<typeof mesurerCase>>) => ({ carreFond: m.carreFond, carreContour: m.carreContour, libelle: m.libelle });

describe.skipIf(!avecChrome).each(MODES)(titre('AC3 : case à cocher, couleurs de l’état sélectionné, %s'), (scheme) => {
  it.each(CLASSES)('AC3 — %s : 7 jetons selected-*, carré et coche (cochée), carré et barre (indéterminée) aux couleurs de la classe', async (classe) => {
    const page = await banc.playground(CASE, scheme);
    const v = await variablesHtml(page, classe);
    const r = await couleursResolues(page, classe);

    await regler(page, CASE, { color: classe, checked: true });
    expect(await classesHote(page, CASE, 0)).toContain(classe);
    expect(await jetons(page, CASE, 0, SELECTIONNES), `${classe} cochée : jetons`).toEqual(jetonsAttendus(JETONS_CASE_SELECTIONNE, v));
    const cochee = await mesurerCase(page);
    expect({ fond: cochee.carreFond, contour: cochee.carreContour, coche: cochee.coche }, `${classe} cochée : rendu`).toEqual({ fond: r.fg, contour: r.fg, coche: r.onFg });

    await regler(page, CASE, { color: classe, indeterminate: true });
    expect(await jetons(page, CASE, 0, SELECTIONNES), `${classe} indéterminée : jetons`).toEqual(jetonsAttendus(JETONS_CASE_SELECTIONNE, v));
    const indeterminee = await mesurerCase(page);
    expect({ fond: indeterminee.carreFond, contour: indeterminee.carreContour, barre: indeterminee.barre }, `${classe} indéterminée : rendu`).toEqual({ fond: r.fg, contour: r.fg, barre: r.onFg });
  }, T);

  it.each(CLASSES)('AC3 — %s : valeurs du tableau des mesures (carré, coche) pour le thème app', async (classe) => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: classe, checked: true });
    const m = await mesurerCase(page);
    expect([m.carreFond, m.coche]).toEqual(TABLEAU[classe][scheme]);
  }, T);

  it('AC3 — primary (sans classe) : aucune classe de couleur, 7 jetons vides, carré et coche du tableau', async () => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'primary', checked: true });
    expect(classesCouleur(await classesHote(page, CASE, 0))).toEqual([]);
    expect(await jetons(page, CASE, 0, SELECTIONNES)).toEqual(tousVides(SELECTIONNES));
    const m = await mesurerCase(page);
    expect([m.carreFond, m.coche]).toEqual(TABLEAU.primary[scheme]);
    expect(m.carreFond).toBe(scheme === 'light' ? 'rgb(134, 163, 21)' : 'rgb(188, 208, 120)');
  }, T);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome).each(MODES)(titre('AC4 : case à cocher « error » (décochée, libellé, désactivées), %s'), (scheme) => {
  it('AC4 — error : les 7 jetons unselected-* et label-text-color valent --mat-sys-error', async () => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'error' });
    const { fg } = await variablesHtml(page, 'error');
    expect(await jetons(page, CASE, 0, NON_SELECTIONNES)).toEqual(Object.fromEntries(NON_SELECTIONNES.map((n) => [n, fg])));
  }, T);

  it('AC4 — error décochée : contour = couleur résolue de --mat-sys-error, fond transparent, libellé de la même couleur', async () => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'error' });
    const erreur = await resoudre(page, '--mat-sys-error');
    expect(erreur).toBe(TABLEAU.error[scheme][0]);
    expect(await mesurerCase(page)).toMatchObject({ carreContour: erreur, carreFond: TRANSPARENT, libelle: erreur });
  }, T);

  it('AC4 — error décochée : la souris posée sur la case, puis le focus clavier (Tab), ne changent pas le contour', async () => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'error' });
    const repos = await mesurerCase(page);
    const { x, y } = await centreInteractif(page, CASE);
    await page.mouse.move(x, y);
    await pause(500);
    expect(await mesurerCase(page), 'au survol').toEqual(repos);
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Tab');
    await pause(500);
    expect(await page.evaluate(() => document.activeElement?.getAttribute('type')), 'le focus doit être sur la case').toBe('checkbox');
    expect(await mesurerCase(page), 'au focus clavier').toEqual(repos);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  }, T);

  it.each([
    ['décochée', {}],
    ['cochée', { checked: true }],
    ['indéterminée', { indeterminate: true }],
  ] as const)('AC4 — error %s : le libellé est de la couleur de --mat-sys-error', async (_etat, args) => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'error', ...args });
    expect((await mesurerCase(page)).libelle).toBe(await resoudre(page, '--mat-sys-error'));
  }, T);

  it.each([
    ['décochée', {}],
    ['cochée', { checked: true }],
    ['indéterminée', { indeterminate: true }],
  ] as const)('AC4 — error %s et désactivée (avec ou sans disabledInteractive) : couleurs de la même case sans classe, libellé compris', async (_etat, args) => {
    const page = await banc.playground(CASE, scheme);
    for (const state of ['disabled', 'disabled (focusable)']) {
      await regler(page, CASE, { color: 'primary', state, ...args });
      const sansClasse = await mesurerCase(page);
      await regler(page, CASE, { color: 'error', state, ...args });
      expect(await mesurerCase(page), `error, ${state}`).toEqual(sansClasse);
    }
  }, T);

  it.each(['secondary', 'tertiary', 'success', 'info', 'warning'] as Classe[])('AC4 — %s : jetons unselected-* et label-text-color vides, case décochée et libellé comme sans classe', async (classe) => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'primary' });
    const sansClasse = decochee(await mesurerCase(page));
    await regler(page, CASE, { color: classe });
    expect(await jetons(page, CASE, 0, NON_SELECTIONNES)).toEqual(tousVides(NON_SELECTIONNES));
    expect(decochee(await mesurerCase(page))).toEqual(sansClasse);
  }, T);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome).each(MODES)(titre('AC9 : Playground de la case à cocher selon color, %s'), (scheme) => {
  it.each(COULEURS)('AC9 — color: %s, checked: true : un seul composant, classe, jetons et rendu des critères 3', async (couleur) => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: couleur, checked: true });
    expect(await nombreHotes(page, CASE)).toBe(1);
    const classes = classesCouleur(await classesHote(page, CASE, 0));
    expect(classes).toEqual(couleur === 'primary' ? [] : [couleur]);
    if (couleur === 'primary') {
      expect(await jetons(page, CASE, 0, SELECTIONNES)).toEqual(tousVides(SELECTIONNES));
      expect((await mesurerCase(page)).carreFond).toBe(TABLEAU.primary[scheme][0]);
      return;
    }
    const v = await variablesHtml(page, couleur);
    const r = await couleursResolues(page, couleur);
    expect(await jetons(page, CASE, 0, SELECTIONNES)).toEqual(jetonsAttendus(JETONS_CASE_SELECTIONNE, v));
    const m = await mesurerCase(page);
    expect([m.carreFond, m.carreContour, m.coche]).toEqual([r.fg, r.fg, r.onFg]);
  }, T);

  it('AC9 — color: error : checked: false (décochée) puis indeterminate: true donnent les rendus du critère 4 et du critère 3', async () => {
    const page = await banc.playground(CASE, scheme);
    const r = await couleursResolues(page, 'error');
    await regler(page, CASE, { color: 'error', checked: false });
    expect(await mesurerCase(page)).toMatchObject({ carreContour: r.fg, carreFond: TRANSPARENT, libelle: r.fg });
    await regler(page, CASE, { color: 'error', indeterminate: true });
    expect(await mesurerCase(page)).toMatchObject({ carreFond: r.fg, carreContour: r.fg, barre: r.onFg, libelle: r.fg });
  }, T);

  it('AC9 — revenir à color: primary retire la classe et vide les jetons (error → primary)', async () => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'error', checked: true });
    expect(classesCouleur(await classesHote(page, CASE, 0))).toEqual(['error']);
    await regler(page, CASE, { color: 'primary', checked: true });
    expect(classesCouleur(await classesHote(page, CASE, 0))).toEqual([]);
    expect(await jetons(page, CASE, 0, [...SELECTIONNES, ...NON_SELECTIONNES])).toEqual(tousVides([...SELECTIONNES, ...NON_SELECTIONNES]));
    expect(await nombreHotes(page, CASE)).toBe(1);
  }, T);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome).each(MODES)(titre('AC10 : story Colors de la case à cocher (rendu), %s'), (scheme) => {
  const NOMS_COCHEES = [...COULEURS];
  const attendues = COULEURS.flatMap((couleur) => [attendue(couleur, 'cochée'), attendue(`${couleur} (indéterminée)`, 'indéterminée')]);

  it('AC10 — exactement 14 cases, cochée puis indéterminée pour chaque couleur dans l’ordre, noms accessibles, actives, non requises, libellé après', async () => {
    const { page, evenements } = await banc.ouvrir(CASE.colors, { scheme });
    expect(await bilanFin(page, CASE.colors, evenements)).toBe('');
    await pause(400);
    expect(await nombreHotes(page, CASE)).toBe(14);
    expect(await cases(page)).toEqual(attendues);
    expect(attendues.filter((a) => a.etat === 'cochée').map((a) => a.nom)).toEqual(NOMS_COCHEES);
  }, T);

  it('AC10 — chaque case porte la classe de sa couleur (aucune pour primary)', async () => {
    const { page } = await banc.ouvrir(CASE.colors, { scheme });
    await pause(400);
    const classes: string[][] = [];
    for (let i = 0; i < 14; i++) classes.push(classesCouleur(await classesHote(page, CASE, i)));
    expect(classes).toEqual(COULEURS.flatMap((c) => (c === 'primary' ? [[], []] : [[c], [c]])));
  }, T);

  it('AC10 — toutes rendues comme au critère 3 : cochée (carré, coche) et indéterminée (même carré, barre), jetons selected-*', async () => {
    const { page } = await banc.ouvrir(CASE.colors, { scheme });
    await pause(700);
    for (const [k, couleur] of COULEURS.entries()) {
      for (const [decalage, etat] of [[0, 'cochée'], [1, 'indéterminée']] as const) {
        const rang = 2 * k + decalage;
        const m = await mesurerCase(page, rang);
        const quoi = `${couleur} ${etat}`;
        if (couleur === 'primary') {
          expect(await jetons(page, CASE, rang, SELECTIONNES), `${quoi} : jetons`).toEqual(tousVides(SELECTIONNES));
          expect([m.carreFond, m.carreContour], quoi).toEqual([TABLEAU.primary[scheme][0], TABLEAU.primary[scheme][0]]);
          continue;
        }
        const r = await couleursResolues(page, couleur);
        const v = await variablesHtml(page, couleur);
        expect(await jetons(page, CASE, rang, SELECTIONNES), `${quoi} : jetons`).toEqual(jetonsAttendus(JETONS_CASE_SELECTIONNE, v));
        expect([m.carreFond, m.carreContour, etat === 'cochée' ? m.coche : m.barre], quoi).toEqual([r.fg, r.fg, r.onFg]);
      }
    }
  }, T);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome)(titre('AC14 : axe, case à cocher « error », 6 configurations × clair et sombre'), () => {
  const CONFIGS: [string, Record<string, unknown>][] = [
    ['décochée', { checked: false, indeterminate: false }],
    ['cochée', { checked: true }],
    ['indéterminée', { indeterminate: true }],
  ];
  const LIBELLES: [string, Record<string, unknown>][] = [
    ['libellé par défaut', {}],
    ["label: '' (nom par aria-label)", { label: '' }],
  ];
  const CAS = MODES.flatMap((scheme) => CONFIGS.flatMap(([etat, a]) => LIBELLES.map(([libelle, b]) => [scheme, etat, libelle, { ...a, ...b }] as const)));

  it.each(CAS)('AC14 — error, %s, %s, %s : 0 violation axe, <html> porte theme-app et scheme-*', async (scheme, _etat, _libelle, args) => {
    const page = await banc.playground(CASE, scheme);
    await regler(page, CASE, { color: 'error', ...args });
    const classes = await page.evaluate(() => [...document.documentElement.classList]);
    expect(classes).toContain('theme-app');
    expect(classes).toContain(`scheme-${scheme}`);
    expect(await violationsAxe(page, scriptAxe())).toEqual([]);
  }, T);
});
