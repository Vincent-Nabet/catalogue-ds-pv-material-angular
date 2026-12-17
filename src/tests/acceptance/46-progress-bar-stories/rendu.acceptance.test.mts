// Spec #46 : rendu des stories de la barre de progression dans le Storybook construit (`storybook-static/`, servi en
// local), Chrome piloté par puppeteer-core : critères 6 (Playground), 7 (stories calquées sur le catalogue),
// 9 (couleurs : jetons et rendu), 10 (palette Material). Sans Chrome : « skipped » avec la raison.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/46-progress-bar-stories
import type { Page } from 'puppeteer-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  CLASSES,
  COULEURS,
  LIBELLES,
  MODES,
  NOM,
  STORIES,
  TABLEAU,
  TROIS,
  type Couleur,
  type MesureBarre,
  type Mode,
  avecChrome,
  bilanFin,
  couleursResolues,
  creerBanc,
  ecartsCommuns,
  mesurerBarres,
  nomsAccessibles,
  nombreDElements,
  pause,
  regler,
  resoudre,
  sans,
  texteRacine,
  titre,
  variablesHtml,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const T = 180_000;
const AUCUNE_CLASSE = (b: MesureBarre): string[] => b.classes.filter((c) => (CLASSES as readonly string[]).includes(c));

// ============================================================================================
// Critère 6 : rendu du Playground conforme aux contrôles
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC6 : rendu du Playground conforme aux contrôles (Design system clair)'), () => {
  /** Règle le Playground, vérifie le gabarit commun (une seule barre, 320 × 4, bornes, tabindex, nom) et la renvoie. */
  const mesure = async (args: Record<string, unknown>, nom = NOM): Promise<{ page: Page; b: MesureBarre }> => {
    const page = await banc.playground('light');
    await regler(page, args);
    expect(await nombreDElements(page, '#storybook-root [role="progressbar"]'), 'barres de rôle progressbar').toBe(1);
    const barres = await mesurerBarres(page);
    expect(barres, 'barres mat-progress-bar').toHaveLength(1);
    const b = barres[0];
    expect(ecartsCommuns(b, nom)).toEqual([]);
    if (typeof args['mode'] === 'string') expect(b.mode).toBe(args['mode']);
    return { page, b };
  };

  it('défauts : « Chargement », determinate, aria-valuenow 60, scaleX(0.6), aucune classe de couleur, jetons vides, indicateur --mat-sys-primary, piste --mat-sys-surface-variant, flex-basis 100 %, pas de points', async () => {
    const { page, b } = await mesure({});
    expect(b.mode).toBe('determinate');
    expect(b.valuenow).toBe('60');
    expect(b.transformActive).toBe('scaleX(0.6)');
    expect(AUCUNE_CLASSE(b)).toEqual([]);
    expect([b.jetonIndicateur, b.jetonPiste]).toEqual(['', '']);
    expect(b.indicateur).toBe(await resoudre(page, '--mat-sys-primary'));
    expect(b.piste).toBe(await resoudre(page, '--mat-sys-surface-variant'));
    expect(b.flexBasis).toBe('100%');
    expect(b.points).toBe(false);
    expect(b.enfantsCaches).toBe(true);
  }, T);

  it.each(['indeterminate', 'query'])("mode: '%s', value 60 : aucun attribut aria-valuenow, bornes toujours là, barre active scaleX(1), transform de l'hôte selon le mode", async (mode) => {
    const { b } = await mesure({ mode, value: 60 });
    expect(b.valuenow).toBeNull();
    expect(b.transformActive).toBe('scaleX(1)');
    expect(b.transformHote).toBe(mode === 'query' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'matrix(1, 0, 0, 1, 0, 0)');
  }, T);

  it('transform de l’hôte : matrix(1, 0, 0, 1, 0, 0) en determinate et en buffer (seul query est inversé)', async () => {
    for (const mode of ['determinate', 'buffer']) {
      const { b } = await mesure({ mode });
      expect(b.transformHote, mode).toBe('matrix(1, 0, 0, 1, 0, 0)');
    }
  }, T);

  it("mode: 'buffer', value 40, bufferValue 70 : aria-valuenow 40 (jamais 70), scaleX(0.4), flex-basis 70 %, points présents", async () => {
    const { b } = await mesure({ mode: 'buffer', value: 40, bufferValue: 70 });
    expect(b.valuenow).toBe('40');
    expect(b.transformActive).toBe('scaleX(0.4)');
    expect(b.flexBasis).toBe('70%');
    expect(b.points).toBe(true);
  }, T);

  it("mode: 'buffer', bufferValue 30 et value 80 : flex-basis 30 %, aria-valuenow 80 (aucun lien entre les deux)", async () => {
    const { b } = await mesure({ mode: 'buffer', value: 80, bufferValue: 30 });
    expect(b.flexBasis).toBe('30%');
    expect(b.valuenow).toBe('80');
  }, T);

  it("mode: 'determinate' avec bufferValue 30 : flex-basis 100 %, pas de points (le tampon est ignoré hors buffer)", async () => {
    const { b } = await mesure({ mode: 'determinate', bufferValue: 30 });
    expect(b.flexBasis).toBe('100%');
    expect(b.points).toBe(false);
  }, T);

  it.each([
    [0, '0', 'scaleX(0)'],
    [100, '100', 'scaleX(1)'],
    [150, '100', 'scaleX(1)'],
    [-10, '0', 'scaleX(0)'],
    [42.5, '42.5', 'scaleX(0.425)'],
  ])('value: %s : aria-valuenow « %s », barre active %s', async (value, valuenow, transform) => {
    const { b } = await mesure({ value });
    expect(b.valuenow).toBe(valuenow);
    expect(b.transformActive).toBe(transform);
  }, T);

  it("mode: 'buffer', bufferValue 150 : flex-basis 100 %", async () => {
    const { b } = await mesure({ mode: 'buffer', bufferValue: 150 });
    expect(b.flexBasis).toBe('100%');
  }, T);

  it.each(['determinate', 'buffer', 'indeterminate', 'query'])("color: 'secondary', mode %s : l'hôte a la classe secondary, jetons posés, indicateur et piste de la couleur", async (mode) => {
    const { page, b } = await mesure({ color: 'secondary', mode });
    expect(b.classes).toContain('secondary');
    expect(AUCUNE_CLASSE(b)).toEqual(['secondary']);
    const html = await variablesHtml(page, 'secondary');
    const resolues = await couleursResolues(page, 'secondary');
    expect([sans(b.jetonIndicateur), sans(b.jetonPiste)]).toEqual([sans(html.fg), sans(html.container)]);
    expect(b.jetonIndicateur).not.toBe('');
    expect([b.indicateur, b.piste]).toEqual([resolues.fg, resolues.container]);
  }, T);

  describe('nom accessible', () => {
    it("ariaLabel: 'Envoi du fichier' : une barre de ce nom (arbre d'accessibilité) et aucune de nom « Chargement »", async () => {
      const { page } = await mesure({ ariaLabel: 'Envoi du fichier' }, 'Envoi du fichier');
      expect(await nomsAccessibles(page)).toEqual(['Envoi du fichier']);
    }, T);

    it.each(['', '   '])("ariaLabel: %j : nom « Chargement » (jamais une barre sans nom)", async (ariaLabel) => {
      const { page } = await mesure({ ariaLabel });
      expect(await nomsAccessibles(page)).toEqual(['Chargement']);
    }, T);

    it('ariaLabel: \'Tom & Jerry <b> "x"\' : nom exactement « Tom & Jerry <b> "x" », aucun élément <b> sous #storybook-root', async () => {
      const { page } = await mesure({ ariaLabel: 'Tom & Jerry <b> "x"' }, 'Tom & Jerry <b> "x"');
      expect(await nomsAccessibles(page)).toEqual(['Tom & Jerry <b> "x"']);
      expect(await nombreDElements(page, '#storybook-root b')).toBe(0);
    }, T);

    it("ariaLabel: '{{1+1}}' : nom « { {1+1}} » (jamais « 2 »)", async () => {
      const { page } = await mesure({ ariaLabel: '{{1+1}}' }, '{ {1+1}}');
      expect(await nomsAccessibles(page)).toEqual(['{ {1+1}}']);
    }, T);
  });
});

// ============================================================================================
// Critère 7 : stories calquées sur le catalogue
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC7 : Modes, Limits et Colors (Design system clair)'), () => {
  const ouvrir = async (nom: (typeof TROIS)[number]) => {
    const { page, evenements } = await banc.ouvrir(STORIES[nom]);
    expect(await bilanFin(page, STORIES[nom], evenements)).toBe('');
    const barres = await mesurerBarres(page);
    return { page, barres };
  };

  it('AC7 — Modes : 4 barres « Chargement » 320 × 4 dans l’ordre : determinate (60, scaleX(0.6)), indeterminate (sans aria-valuenow), buffer (40, flex-basis 70 %, points), query (sans aria-valuenow, hôte inversé)', async () => {
    const { barres } = await ouvrir('Modes');
    expect(barres).toHaveLength(4);
    for (const b of barres) expect(ecartsCommuns(b, NOM)).toEqual([]);
    expect(barres.map((b) => b.mode)).toEqual(['determinate', 'indeterminate', 'buffer', 'query']);
    expect(barres.map((b) => b.valuenow)).toEqual(['60', null, '40', null]);
    expect(barres[0].transformActive).toBe('scaleX(0.6)');
    expect(barres[2].flexBasis).toBe('70%');
    expect(barres.map((b) => b.points)).toEqual([false, false, true, false]);
    expect(barres.map((b) => b.transformHote)).toEqual(['matrix(1, 0, 0, 1, 0, 0)', 'matrix(1, 0, 0, 1, 0, 0)', 'matrix(1, 0, 0, 1, 0, 0)', 'matrix(-1, 0, 0, 1, 0, 0)']);
  }, T);

  it('AC7 — Limits : 2 barres determinate « Chargement » 320 × 4 : aria-valuenow 0 (scaleX(0)) puis 100 (scaleX(1))', async () => {
    const { barres } = await ouvrir('Limits');
    expect(barres).toHaveLength(2);
    for (const b of barres) {
      expect(ecartsCommuns(b, NOM)).toEqual([]);
      expect(b.mode).toBe('determinate');
    }
    expect(barres.map((b) => b.valuenow)).toEqual(['0', '100']);
    expect(barres.map((b) => b.transformActive)).toEqual(['scaleX(0)', 'scaleX(1)']);
  }, T);

  it('AC7 — Colors : 7 barres determinate 60 « Chargement » 320 × 4 ; aucune classe pour primary, puis une seule classe par barre dans l’ordre de COLORS', async () => {
    const { barres } = await ouvrir('Colors');
    expect(barres).toHaveLength(7);
    for (const b of barres) {
      expect(ecartsCommuns(b, NOM)).toEqual([]);
      expect(b.mode).toBe('determinate');
      expect(b.valuenow).toBe('60');
      expect(b.transformActive).toBe('scaleX(0.6)');
    }
    expect(barres.map(AUCUNE_CLASSE)).toEqual([[], ...CLASSES.map((c) => [c])]);
  }, T);

  it.each(TROIS)('AC7 — %s : un libellé visible précède chaque barre, dans l’ordre (textContent de #storybook-root)', async (nom) => {
    const { page } = await ouvrir(nom);
    const texte = await texteRacine(page);
    let curseur = -1;
    for (const libelle of LIBELLES[nom]) {
      const i = texte.indexOf(libelle, curseur + 1);
      expect(i, `libellé « ${libelle} » absent ou hors ordre dans « ${texte} »`).toBeGreaterThan(curseur);
      curseur = i;
    }
  }, T);

  it.each(TROIS)('AC7 — %s : les barres sont des enfants de #storybook-root nommés « Chargement » dans l’arbre d’accessibilité de Chrome', async (nom) => {
    const { page, barres } = await ouvrir(nom);
    expect(await nomsAccessibles(page)).toEqual(barres.map(() => 'Chargement'));
  }, T);
});

// ============================================================================================
// Critère 9 : couleurs, jetons et rendu
// ============================================================================================
describe.skipIf(!avecChrome).each(MODES)(titre('AC9 : couleurs de la story Colors et du Playground, Design system %s'), (scheme: Mode) => {
  it.each(CLASSES)('AC9 — Colors, %s : classe, jeton d’indicateur = fg, jeton de piste = container, indicateur et piste résolus (et valeurs du tableau)', async (c) => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme });
    const barres = await mesurerBarres(page);
    const b = barres[COULEURS.indexOf(c)];
    const html = await variablesHtml(page, c);
    const resolues = await couleursResolues(page, c);
    expect(b.classes).toContain(c);
    expect(b.jetonIndicateur).not.toBe('');
    expect(sans(b.jetonIndicateur)).toBe(sans(html.fg));
    expect(b.jetonPiste).not.toBe('');
    expect(sans(b.jetonPiste)).toBe(sans(html.container));
    expect(b.indicateur).toBe(resolues.fg);
    expect(b.piste).toBe(resolues.container);
    expect([b.indicateur, b.piste]).toEqual(TABLEAU[c][scheme]);
  }, T);

  it('AC9 — Colors, primary (aucune classe) : les 2 jetons sont vides, indicateur --mat-sys-primary, piste --mat-sys-surface-variant ; une classe primary ajoutée à la main ne change rien', async () => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme });
    const b = (await mesurerBarres(page))[0];
    expect(AUCUNE_CLASSE(b)).toEqual([]);
    expect([b.jetonIndicateur, b.jetonPiste]).toEqual(['', '']);
    expect(b.indicateur).toBe(await resoudre(page, '--mat-sys-primary'));
    expect(b.piste).toBe(await resoudre(page, '--mat-sys-surface-variant'));
    expect([b.indicateur, b.piste]).toEqual(TABLEAU.primary[scheme]);
    await page.evaluate(() => document.querySelector('#storybook-root mat-progress-bar')?.classList.add('primary'));
    await pause(100);
    const apres = (await mesurerBarres(page))[0];
    expect(apres.classes).toContain('primary');
    expect([apres.jetonIndicateur, apres.jetonPiste, apres.indicateur, apres.piste]).toEqual([b.jetonIndicateur, b.jetonPiste, b.indicateur, b.piste]);
  }, T);

  it('AC9 — Colors : les 7 indicateurs ont 7 couleurs différentes, ainsi que les 7 pistes', async () => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme });
    const barres = await mesurerBarres(page);
    expect(new Set(barres.map((b) => b.indicateur)).size, barres.map((b) => b.indicateur).join(' ; ')).toBe(7);
    expect(new Set(barres.map((b) => b.piste)).size, barres.map((b) => b.piste).join(' ; ')).toBe(7);
  }, T);

  it('AC9 — Playground réglé sur chacune des 7 couleurs (determinate) : classe (sauf primary), jetons, indicateur et piste résolus', async () => {
    const page = await banc.playground(scheme);
    const ecarts: string[] = [];
    for (const c of COULEURS) {
      await regler(page, { color: c });
      const b = (await mesurerBarres(page))[0];
      const resolues = await couleursResolues(page, c);
      if (c === 'primary') {
        if (AUCUNE_CLASSE(b).length) ecarts.push(`primary : classe ${AUCUNE_CLASSE(b)}`);
        if (b.jetonIndicateur !== '' || b.jetonPiste !== '') ecarts.push('primary : jetons non vides');
      } else {
        const html = await variablesHtml(page, c);
        if (!b.classes.includes(c)) ecarts.push(`${c} : classe absente`);
        if (b.jetonIndicateur === '' || sans(b.jetonIndicateur) !== sans(html.fg)) ecarts.push(`${c} : jeton d'indicateur ${b.jetonIndicateur}`);
        if (b.jetonPiste === '' || sans(b.jetonPiste) !== sans(html.container)) ecarts.push(`${c} : jeton de piste ${b.jetonPiste}`);
      }
      if (b.indicateur !== resolues.fg) ecarts.push(`${c} : indicateur ${b.indicateur} ≠ ${resolues.fg}`);
      if (b.piste !== resolues.container) ecarts.push(`${c} : piste ${b.piste} ≠ ${resolues.container}`);
    }
    expect(ecarts).toEqual([]);
  }, T);

  it('AC9 — Playground, modes indeterminate, query et buffer réglés sur chacune des 6 classes : mêmes jetons et même couleur d’indicateur (lue à l’arrêt de l’animation)', async () => {
    const page = await banc.playground(scheme);
    const ecarts: string[] = [];
    for (const mode of ['indeterminate', 'query', 'buffer']) {
      for (const c of CLASSES) {
        await regler(page, { mode, color: c });
        const b = (await mesurerBarres(page))[0];
        const html = await variablesHtml(page, c);
        const resolues = await couleursResolues(page, c);
        if (sans(b.jetonIndicateur) !== sans(html.fg) || b.jetonIndicateur === '') ecarts.push(`${mode} ${c} : jeton d'indicateur ${b.jetonIndicateur}`);
        if (sans(b.jetonPiste) !== sans(html.container) || b.jetonPiste === '') ecarts.push(`${mode} ${c} : jeton de piste ${b.jetonPiste}`);
        if (b.indicateur !== resolues.fg) ecarts.push(`${mode} ${c} : indicateur ${b.indicateur} ≠ ${resolues.fg}`);
        if (mode === 'buffer' && b.piste !== resolues.container) ecarts.push(`${mode} ${c} : piste ${b.piste} ≠ ${resolues.container}`);
      }
    }
    expect(ecarts).toEqual([]);
  }, T);
});

// ============================================================================================
// Critère 10 : palette Material (azur), les classes n'ont aucun effet
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC10 : palette Material (azur), Colors : les 7 barres rendent la même chose'), () => {
  it('AC10 — azur clair, Colors : jetons de couleur vides sur les 7 barres, indicateur rgb(0, 92, 187) (--mat-sys-primary), piste rgb(224, 226, 236) (--mat-sys-surface-variant)', async () => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme: 'light', theme: 'azur' });
    await pause(500);
    expect(await page.evaluate(() => document.documentElement.classList.contains('theme-azur'))).toBe(true);
    const barres = await mesurerBarres(page);
    expect(barres).toHaveLength(7);
    expect(await resoudre(page, '--mat-sys-primary')).toBe('rgb(0, 92, 187)');
    expect(await resoudre(page, '--mat-sys-surface-variant')).toBe('rgb(224, 226, 236)');
    const ecarts: string[] = [];
    barres.forEach((b, i) => {
      const nom: Couleur = COULEURS[i];
      if (b.jetonIndicateur !== '' || b.jetonPiste !== '') ecarts.push(`${nom} : jetons ${b.jetonIndicateur} | ${b.jetonPiste}`);
      if (b.indicateur !== 'rgb(0, 92, 187)') ecarts.push(`${nom} : indicateur ${b.indicateur}`);
      if (b.piste !== 'rgb(224, 226, 236)') ecarts.push(`${nom} : piste ${b.piste}`);
    });
    expect(ecarts).toEqual([]);
  }, T);
});
