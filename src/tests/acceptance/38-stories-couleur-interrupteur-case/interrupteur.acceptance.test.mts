// Spec #38 : interrupteur (mat-slide-toggle), critères de rendu vérifiés dans le Storybook construit
// (`storybook-static/`, servi en local) avec Chrome piloté par puppeteer-core : 5 (état allumé),
// 9 (Playground selon `color`), 11 (story Colors, rendu).
// Sans Chrome : tests « skipped » avec la raison.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { avecChrome, creerBanc, titre } from './banc.mts';
import {
  CLASSES,
  COULEURS,
  INTERRUPTEUR,
  JETONS_INTERRUPTEUR,
  TABLEAU,
  type Classe,
  bilanFin,
  centreInteractif,
  classesCouleur,
  classesHote,
  couleursResolues,
  interrupteurs,
  jetons,
  jetonsAttendus,
  mesurerInterrupteur,
  nombreHotes,
  pause,
  regler,
  tousVides,
  variablesHtml,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const MODES = ['light', 'dark'] as const;
const JETONS = JETONS_INTERRUPTEUR.map(([nom]) => nom);
const T = 180_000;
const I = INTERRUPTEUR;

type Mesure = Awaited<ReturnType<typeof mesurerInterrupteur>>;
/** Couleurs visibles d'un interrupteur éteint : piste éteinte, poignée, libellé. */
const eteint = (m: Mesure) => ({ piste: m.pisteEteinte, poignee: m.poignee, libelle: m.libelle });
/** Couleurs visibles d'un interrupteur allumé : piste allumée, poignée, libellé. */
const allume = (m: Mesure) => ({ piste: m.pisteAllumee, poignee: m.poignee, libelle: m.libelle });

describe.skipIf(!avecChrome).each(MODES)(titre('AC5 : interrupteur, couleurs de l’état allumé, %s'), (scheme) => {
  it.each(CLASSES)('AC5 — %s : 12 jetons, piste allumée = fg, poignée = on-fg, poignée au survol = container', async (classe) => {
    const page = await banc.playground(I, scheme);
    const v = await variablesHtml(page, classe);
    const r = await couleursResolues(page, classe);
    await regler(page, I, { color: classe, checked: true });
    expect(await classesHote(page, I, 0)).toContain(classe);
    expect(await jetons(page, I, 0, JETONS)).toEqual(jetonsAttendus(JETONS_INTERRUPTEUR, v));
    const m = await mesurerInterrupteur(page);
    expect({ piste: m.pisteAllumee, poignee: m.poignee }).toEqual({ piste: r.fg, poignee: r.onFg });
    const { x, y } = await centreInteractif(page, I);
    await page.mouse.move(x, y);
    await pause(500);
    expect((await mesurerInterrupteur(page)).poignee, 'poignée au survol').toBe(r.container);
    await page.mouse.move(0, 0);
    await pause(300);
  }, T);

  it.each(CLASSES)('AC5 — %s : valeurs du tableau des mesures (piste = carré, poignée = coche) pour le thème app', async (classe) => {
    const page = await banc.playground(I, scheme);
    await regler(page, I, { color: classe, checked: true });
    const m = await mesurerInterrupteur(page);
    expect([m.pisteAllumee, m.poignee]).toEqual(TABLEAU[classe][scheme]);
  }, T);

  it.each(CLASSES)('AC5 — %s : éteint et désactivé (allumé ou non, avec ou sans disabledInteractive) : piste, poignée et libellé comme sans classe', async (classe) => {
    const page = await banc.playground(I, scheme);
    const cas: [string, Record<string, unknown>, (m: Mesure) => unknown][] = [
      ['éteint', { checked: false }, eteint],
      ['désactivé éteint', { checked: false, state: 'disabled' }, eteint],
      ['désactivé allumé', { checked: true, state: 'disabled' }, allume],
      ['désactivé focalisable éteint', { checked: false, state: 'disabled (focusable)' }, eteint],
      ['désactivé focalisable allumé', { checked: true, state: 'disabled (focusable)' }, allume],
    ];
    for (const [nom, args, mesure] of cas) {
      await regler(page, I, { color: 'primary', ...args });
      const sansClasse = mesure(await mesurerInterrupteur(page));
      await regler(page, I, { color: classe, ...args });
      expect(mesure(await mesurerInterrupteur(page)), `${classe}, ${nom}`).toEqual(sansClasse);
    }
  }, T);

  it('AC5 — primary (sans classe) : aucune classe de couleur et les 12 jetons sont vides', async () => {
    const page = await banc.playground(I, scheme);
    await regler(page, I, { color: 'primary', checked: true });
    expect(classesCouleur(await classesHote(page, I, 0))).toEqual([]);
    expect(await jetons(page, I, 0, JETONS)).toEqual(tousVides(JETONS));
  }, T);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome).each(MODES)(titre('AC9 : Playground de l’interrupteur selon color, %s'), (scheme) => {
  it.each(COULEURS)('AC9 — color: %s, checked: true : un seul composant, classe, jetons et rendu du critère 5', async (couleur) => {
    const page = await banc.playground(I, scheme);
    await regler(page, I, { color: couleur, checked: true });
    expect(await nombreHotes(page, I)).toBe(1);
    expect(classesCouleur(await classesHote(page, I, 0))).toEqual(couleur === 'primary' ? [] : [couleur]);
    if (couleur === 'primary') {
      expect(await jetons(page, I, 0, JETONS)).toEqual(tousVides(JETONS));
      return;
    }
    const v = await variablesHtml(page, couleur);
    const r = await couleursResolues(page, couleur);
    expect(await jetons(page, I, 0, JETONS)).toEqual(jetonsAttendus(JETONS_INTERRUPTEUR, v));
    const m = await mesurerInterrupteur(page);
    expect([m.pisteAllumee, m.poignee]).toEqual([r.fg, r.onFg]);
  }, T);

  it('AC9 — revenir à color: primary retire la classe et vide les jetons (warning → primary)', async () => {
    const page = await banc.playground(I, scheme);
    await regler(page, I, { color: 'warning', checked: true });
    expect(classesCouleur(await classesHote(page, I, 0))).toEqual(['warning']);
    await regler(page, I, { color: 'primary', checked: true });
    expect(classesCouleur(await classesHote(page, I, 0))).toEqual([]);
    expect(await jetons(page, I, 0, JETONS)).toEqual(tousVides(JETONS));
    expect(await nombreHotes(page, I)).toBe(1);
  }, T);
});

// ---------------------------------------------------------------------------------------------
describe.skipIf(!avecChrome).each(MODES)(titre('AC11 : story Colors de l’interrupteur (rendu), %s'), (scheme) => {
  it('AC11 — exactement 7 interrupteurs, dans l’ordre de COLORS, tous allumés, actifs, libellé après, noms primary… warning', async () => {
    const { page, evenements } = await banc.ouvrir(I.colors, { scheme });
    expect(await bilanFin(page, I.colors, evenements)).toBe('');
    await pause(400);
    expect(await nombreHotes(page, I)).toBe(7);
    const liste = await interrupteurs(page);
    expect(liste.map((s) => [s.nom, s.checked, s.disabled, s.ariaDisabled, s.texteAvant])).toEqual(COULEURS.map((c) => [c, 'true', false, null, false]));
  }, T);

  it('AC11 — chaque interrupteur porte la classe de son nom (aucune pour primary), jetons et rendu du critère 5', async () => {
    const { page } = await banc.ouvrir(I.colors, { scheme });
    await pause(700);
    for (const [rang, couleur] of COULEURS.entries()) {
      expect(classesCouleur(await classesHote(page, I, rang)), couleur).toEqual(couleur === 'primary' ? [] : [couleur]);
      if (couleur === 'primary') {
        expect(await jetons(page, I, rang, JETONS), 'primary : jetons').toEqual(tousVides(JETONS));
        continue;
      }
      const classe = couleur as Classe;
      const v = await variablesHtml(page, classe);
      const r = await couleursResolues(page, classe);
      expect(await jetons(page, I, rang, JETONS), `${classe} : jetons`).toEqual(jetonsAttendus(JETONS_INTERRUPTEUR, v));
      const m = await mesurerInterrupteur(page, rang);
      expect([m.pisteAllumee, m.poignee], classe).toEqual([r.fg, r.onFg]);
    }
  }, T);
});
