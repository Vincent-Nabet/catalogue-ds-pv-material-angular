// Spec #40 : rendu des stories du badge dans le Storybook construit (`storybook-static/`, servi en local),
// Chrome piloté par puppeteer-core : critères 6 (Playground), 7 (stories calquées sur le catalogue),
// 9 (bords du badge), 10 (couleurs), 11 (état désactivé), 12 (palette Material et liaison).
// Sans Chrome : « skipped » avec la raison.
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/40-badge-stories
import type { Page } from 'puppeteer-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  CLASSES,
  COULEURS,
  IDS,
  JETONS_COULEUR,
  MODES,
  NOM_PLAYGROUND,
  POSITIONS,
  STORIES,
  TABLEAU,
  type Couleur,
  type MesureHote,
  type Mode,
  arbreAccessibilite,
  avecChrome,
  bilanFin,
  couleursResolues,
  creerBanc,
  descriptionAccessible,
  ecartFondDesactive,
  ecartsDeBords,
  elementsB,
  hotesDeBadge,
  mesurerHote,
  nombreDElements,
  pause,
  proche,
  regler,
  resoudre,
  titre,
  variablesHtml,
} from './outils.mts';

const banc = creerBanc();
beforeAll(() => banc.demarrer(), 1_200_000);
afterAll(() => banc.fermer());

const T = 180_000;
const sans = (s: string): string => s.replace(/\s+/g, '').toLowerCase();

/** Rectangle du badge : largeur × hauteur, avec la tolérance de ± 1 px. */
function exigerTaille(m: MesureHote, largeur: number, hauteur: number, contexte = ''): void {
  const r = m.badge?.rect;
  expect(r, `${contexte} aucun badge`).toBeDefined();
  expect(proche(r?.width ?? -1, largeur), `${contexte} largeur ${r?.width} (attendu ${largeur})`).toBe(true);
  expect(proche(r?.height ?? -1, hauteur), `${contexte} hauteur ${r?.height} (attendu ${hauteur})`).toBe(true);
}

// ============================================================================================
// Critère 6 : rendu du Playground conforme aux contrôles
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC6 : rendu du Playground conforme aux contrôles (Design system clair)'), () => {
  const mesure = async (args: Record<string, unknown>): Promise<{ page: Page; m: MesureHote }> => {
    const page = await banc.playground('light');
    await regler(page, args);
    return { page, m: await mesurerHote(page, NOM_PLAYGROUND) };
  };

  describe.each([
    ['icon', 'mat-icon', 'img'],
    ['button', 'button', null],
  ] as const)('hôte %s', (host, balise, role) => {
    const rendre = (args: Record<string, unknown> = {}) => mesure({ host, ...args });

    it('défauts : un seul hôte « Messages », badge « 4 » 16 × 16, bord gauche à H.right − 12, bord bas à H.top + 12, fond --mat-sys-error, texte --mat-sys-on-error, aucune classe de couleur', async () => {
      const { page, m } = await rendre();
      expect(m.balise).toBe(balise);
      if (role) expect(m.role).toBe(role);
      expect(m.aMatbadge).toBe(true);
      if (host === 'button') expect(m.iconesHorsBadge, 'aucun mat-icon sous le bouton hors du badge').toBe(0);
      expect(await nombreDElements(page, '#storybook-root mat-icon')).toBe(host === 'icon' ? 1 : 0);
      expect(m.badge?.texte).toBe('4');
      exigerTaille(m, 16, 16);
      expect(ecartsDeBords(m, 'above after', true)).toEqual([]);
      expect(m.badge?.fond).toBe(await resoudre(page, '--mat-sys-error'));
      expect(m.badge?.couleur).toBe(await resoudre(page, '--mat-sys-on-error'));
      expect(m.classes.filter((c) => (COULEURS as readonly string[]).includes(c))).toEqual([]);
    }, T);

    it("color: 'secondary' : l'hôte a la classe secondary, fond --mat-sys-secondary", async () => {
      const { page, m } = await rendre({ color: 'secondary' });
      expect(m.classes).toContain('secondary');
      expect(m.badge?.fond).toBe(await resoudre(page, '--mat-sys-secondary'));
      if (host === 'icon') expect(m.badge?.couleur).toBe(await resoudre(page, '--mat-sys-on-secondary'));
    }, T);

    it("size: 'small' : rectangle 6 × 6, font-size 0px, bord gauche à H.right − 6 et bord bas à H.top + 6", async () => {
      const { m } = await rendre({ size: 'small' });
      exigerTaille(m, 6, 6);
      expect(m.badge?.fontSize).toBe('0px');
      expect(proche(m.badge?.rect.left ?? -1, m.rect.right - 6), `bord gauche ${m.badge?.rect.left} / H.right ${m.rect.right}`).toBe(true);
      // Bord bas : mesuré sur l'icône seulement (la spec ne le donne pas pour le bouton).
      if (host === 'icon') expect(proche(m.badge?.rect.bottom ?? -1, m.rect.top + 6), `bord bas ${m.badge?.rect.bottom} / H.top ${m.rect.top}`).toBe(true);
    }, T);

    if (host === 'icon') {
      it("size: 'large' : rectangle 16 × 16, identique à medium", async () => {
        const moyen = (await rendre({ size: 'medium' })).m;
        const { m } = await rendre({ size: 'large' });
        exigerTaille(m, 16, 16);
        expect(m.badge?.rect.width).toBeCloseTo(moyen.badge?.rect.width ?? -1, 1);
        expect(m.badge?.fontSize).toBe(moyen.badge?.fontSize);
      }, T);
    }

    it("state: 'disabled' : fond = la couleur de la classe à 38 % (error)", async () => {
      const { page, m } = await rendre({ state: 'disabled' });
      expect(ecartFondDesactive(m.badge?.fond ?? '', await resoudre(page, '--mat-sys-error'))).toBe('');
    }, T);

    it("state: 'hidden' : display none sur le badge, rectangle 0 × 0", async () => {
      const { m } = await rendre({ state: 'hidden' });
      expect(m.badge?.display).toBe('none');
      exigerTaille(m, 0, 0);
    }, T);

    it("content: '' : aucun enfant span[aria-hidden=\"true\"] (pas de badge)", async () => {
      const { m } = await rendre({ content: '' });
      expect(m.badge).toBeNull();
    }, T);

    it("content: 'Tom & Jerry <b> \"x\"' : texte exact, aucun élément <b> sous #storybook-root", async () => {
      const { page, m } = await rendre({ content: 'Tom & Jerry <b> "x"' });
      expect(m.badge?.texte).toBe('Tom & Jerry <b> "x"');
      expect(await elementsB(page)).toBe(0);
    }, T);

    it.each([
      ['{{1+1}}', '{ {1+1}}'],
      ['{{{1+1}}}', '{ { {1+1}}}'],
      ['{a} @if }}', '{a} @if }}'],
    ])('content: %s : texte « %s » (jamais « 2 »), attribut matbadge conservé, color secondary colore encore le badge', async (content, texte) => {
      const { page, m } = await rendre({ content, color: 'secondary' });
      expect(m.badge?.texte).toBe(texte);
      expect(m.aMatbadge).toBe(true);
      expect(m.classes).toContain('secondary');
      expect(m.badge?.fond).toBe(await resoudre(page, '--mat-sys-secondary'));
    }, T);
  });

  describe('description accessible', () => {
    it("host: 'button', description: 'Dont 1 non lu' : aria-describedby vers « Dont 1 non lu », description accessible de Chrome identique", async () => {
      const { page, m } = await mesure({ host: 'button', description: 'Dont 1 non lu' });
      expect(m.describedby, 'aria-describedby absent').not.toBeNull();
      expect(m.cibleDescription).toBe('Dont 1 non lu');
      expect(await descriptionAccessible(page, 'button', NOM_PLAYGROUND)).toBe('Dont 1 non lu');
    }, T);

    it("host: 'button', description: 'Tom & Jerry <b> \"x\"' : description exacte, aucun élément <b>", async () => {
      const { page } = await mesure({ host: 'button', description: 'Tom & Jerry <b> "x"' });
      expect(await descriptionAccessible(page, 'button', NOM_PLAYGROUND)).toBe('Tom & Jerry <b> "x"');
      expect(await elementsB(page)).toBe(0);
    }, T);

    it("host: 'button', description: '{{1+1}}' : description « { {1+1}} » (jamais « 2 »)", async () => {
      const { page } = await mesure({ host: 'button', description: '{{1+1}}' });
      expect(await descriptionAccessible(page, 'button', NOM_PLAYGROUND)).toBe('{ {1+1}}');
    }, T);

    it("host: 'button', description: '' : aucun aria-describedby", async () => {
      const { m } = await mesure({ host: 'button', description: '' });
      expect(m.describedby).toBeNull();
    }, T);

    it("host: 'icon', description: 'Dont 1 non lu' : sans effet (aucun aria-describedby, aucune description dans l'arbre d'accessibilité), le badge reste aria-hidden", async () => {
      const { page, m } = await mesure({ host: 'icon', description: 'Dont 1 non lu' });
      expect(m.describedby).toBeNull();
      expect(await descriptionAccessible(page, 'img', NOM_PLAYGROUND)).toBe('');
      expect(m.badge, 'le badge reste présent et aria-hidden (span[aria-hidden="true"])').not.toBeNull();
    }, T);
  });
});

// ============================================================================================
// Critère 7 : stories calquées sur le catalogue
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC7 : Sizes, Positions, States et Content (Design system clair)'), () => {
  it('AC7 — Sizes : 3 hôtes dans l’ordre ; small 6 × 6 font-size 0px, medium 16 × 16, large identique à medium avec un font-size non nul', async () => {
    const { page, evenements } = await banc.ouvrir(STORIES.Sizes);
    expect(await bilanFin(page, STORIES.Sizes, evenements)).toBe('');
    expect((await hotesDeBadge(page)).map((h) => [h.balise, h.nom])).toEqual([
      ['mat-icon', '4 notifications, petit badge'],
      ['mat-icon', '4 notifications, badge moyen'],
      ['mat-icon', '4 notifications, grand badge'],
    ]);
    const petit = await mesurerHote(page, '4 notifications, petit badge');
    const moyen = await mesurerHote(page, '4 notifications, badge moyen');
    const grand = await mesurerHote(page, '4 notifications, grand badge');
    for (const m of [petit, moyen, grand]) expect(m.badge?.texte).toBe('4');
    exigerTaille(petit, 6, 6);
    expect(petit.badge?.fontSize).toBe('0px');
    exigerTaille(moyen, 16, 16);
    exigerTaille(grand, 16, 16);
    expect(grand.badge?.rect.width).toBeCloseTo(moyen.badge?.rect.width ?? -1, 1);
    expect(grand.badge?.rect.height).toBeCloseTo(moyen.badge?.rect.height ?? -1, 1);
    expect(grand.badge?.fontSize).toBe(moyen.badge?.fontSize);
    expect(grand.badge?.fontSize).not.toBe('0px');
  }, T);

  it('AC7 — Sizes : les hôtes ont le rôle img et un nom accessible propre dans l’arbre d’accessibilité de Chrome', async () => {
    const { page } = await banc.ouvrir(STORIES.Sizes);
    const arbre = await arbreAccessibilite(page);
    for (const nom of ['4 notifications, petit badge', '4 notifications, badge moyen', '4 notifications, grand badge']) {
      expect(arbre.filter((n) => n.role === 'img' && n.name === nom), nom).toHaveLength(1);
    }
  }, T);

  const ICONES = ['Au-dessus, après', 'Au-dessus, avant', 'En dessous, après', 'En dessous, avant'];
  const BOUTONS = ['Messages, au-dessus, après', 'Messages, au-dessus, avant', 'Messages, en dessous, après', 'Messages, en dessous, avant'];

  it('AC7 — Positions : 8 hôtes (4 mat-icon puis 4 button) dans l’ordre, badges « 1 » et « 8 », deux lignes (une par support)', async () => {
    const { page, evenements } = await banc.ouvrir(STORIES.Positions);
    expect(await bilanFin(page, STORIES.Positions, evenements)).toBe('');
    const hotes = await hotesDeBadge(page);
    expect(hotes.map((h) => [h.balise, h.nom])).toEqual([...ICONES.map((n) => ['mat-icon', n]), ...BOUTONS.map((n) => ['button', n])]);
    // Les boutons n'ont pas d'aria-label (le libellé visible est leur nom) ; les icônes en ont un.
    expect(hotes.filter((h) => h.balise === 'button').map((h) => h.aAriaLabel)).toEqual([false, false, false, false]);
    expect(hotes.filter((h) => h.balise === 'mat-icon').map((h) => h.aAriaLabel)).toEqual([true, true, true, true]);
    const icones = [];
    const boutons = [];
    for (const nom of ICONES) icones.push(await mesurerHote(page, nom));
    for (const nom of BOUTONS) boutons.push(await mesurerHote(page, nom));
    for (const m of icones) {
      expect(m.badge?.texte).toBe('1');
      expect(m.role).toBe('img');
    }
    for (const m of boutons) expect(m.badge?.texte).toBe('8');
    // Une ligne par support : les icônes sont alignées en haut, les boutons aussi, et sous les icônes.
    expect(Math.max(...icones.map((m) => m.rect.top)) - Math.min(...icones.map((m) => m.rect.top)), 'icônes alignées').toBeLessThanOrEqual(2);
    expect(Math.max(...boutons.map((m) => m.rect.top)) - Math.min(...boutons.map((m) => m.rect.top)), 'boutons alignés').toBeLessThanOrEqual(2);
    expect(Math.min(...boutons.map((m) => m.rect.top))).toBeGreaterThan(Math.max(...icones.map((m) => m.rect.bottom)) - 1);
  }, T);

  it('AC7 — Positions : le nom accessible des boutons est leur libellé visible « Messages, … » (sans aria-label), le badge aria-hidden n’y entre pas', async () => {
    const { page } = await banc.ouvrir(STORIES.Positions);
    const arbre = await arbreAccessibilite(page);
    for (const nom of BOUTONS) expect(arbre.filter((n) => n.role === 'button' && n.name === nom), nom).toHaveLength(1);
    // Libellé visible : texte du bouton hors badge ; il est identique au nom accessible et le bouton n'a pas d'aria-label.
    const boutons = await page.$$eval('#storybook-root button', (bs) =>
      bs.map((b) => {
        const copie = b.cloneNode(true) as HTMLElement;
        copie.querySelectorAll(':scope > span[aria-hidden="true"]').forEach((e) => e.remove());
        return { libelle: (copie.textContent ?? '').replace(/\s+/g, ' ').trim(), aAriaLabel: b.hasAttribute('aria-label') };
      }),
    );
    expect(boutons.map((b) => b.libelle)).toEqual(BOUTONS);
    expect(boutons.map((b) => b.aAriaLabel)).toEqual([false, false, false, false]);
  }, T);

  it('AC7 — Positions : les badges after et before voisins ne se chevauchent pas (mise en page)', async () => {
    const { page } = await banc.ouvrir(STORIES.Positions);
    for (const noms of [ICONES, BOUTONS]) {
      const mesures = [];
      for (const nom of noms) mesures.push(await mesurerHote(page, nom));
      const rects = mesures.map((m) => m.badge?.rect);
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i];
          const b = rects[j];
          if (!a || !b) continue;
          const chevauche = a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
          expect(chevauche, `badges ${noms[i]} et ${noms[j]}`).toBe(false);
        }
      }
    }
  }, T);

  it('AC7 — States : actif visible 16 × 16, masqué display none 0 × 0, désactivé visible (fond à 38 %)', async () => {
    const { page, evenements } = await banc.ouvrir(STORIES.States);
    expect(await bilanFin(page, STORIES.States, evenements)).toBe('');
    expect((await hotesDeBadge(page)).map((h) => [h.balise, h.nom])).toEqual([
      ['mat-icon', '3 messages, badge actif'],
      ['mat-icon', '3 messages, badge masqué'],
      ['mat-icon', '3 messages, badge désactivé'],
    ]);
    const actif = await mesurerHote(page, '3 messages, badge actif');
    const masque = await mesurerHote(page, '3 messages, badge masqué');
    const desactive = await mesurerHote(page, '3 messages, badge désactivé');
    for (const m of [actif, masque, desactive]) expect(m.badge?.texte).toBe('3');
    expect(actif.badge?.display).not.toBe('none');
    exigerTaille(actif, 16, 16);
    expect(masque.badge?.display).toBe('none');
    exigerTaille(masque, 0, 0);
    expect(desactive.badge?.display).not.toBe('none');
    exigerTaille(desactive, 16, 16);
    expect(ecartFondDesactive(desactive.badge?.fond ?? '', await resoudre(page, '--mat-sys-error'))).toBe('');
  }, T);

  it('AC7 — Content : « Notifications » (mat-icon) badge « 99+ » plus large que haut ; « 3 messages » (button) badge « 3 », description accessible « Dont 1 non lu »', async () => {
    const { page, evenements } = await banc.ouvrir(STORIES.Content);
    expect(await bilanFin(page, STORIES.Content, evenements)).toBe('');
    expect((await hotesDeBadge(page)).map((h) => [h.balise, h.nom])).toEqual([
      ['mat-icon', 'Notifications'],
      ['button', '3 messages'],
    ]);
    const icone = await mesurerHote(page, 'Notifications');
    expect(icone.badge?.texte).toBe('99+');
    expect(proche(icone.badge?.rect.height ?? -1, 16), `hauteur ${icone.badge?.rect.height}`).toBe(true);
    expect(icone.badge?.rect.width ?? 0, 'le badge s’élargit avec le texte').toBeGreaterThan(17);
    const bouton = await mesurerHote(page, '3 messages');
    expect(bouton.badge?.texte).toBe('3');
    expect(bouton.describedby, 'aria-describedby absent').not.toBeNull();
    expect(bouton.cibleDescription).toBe('Dont 1 non lu');
    expect(await descriptionAccessible(page, 'button', '3 messages')).toBe('Dont 1 non lu');
  }, T);
});

// ============================================================================================
// Critère 9 : bords du badge
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC9 : bords du badge selon la position et le recouvrement'), () => {
  it.each(['icon', 'button'] as const)('AC9 — Playground, host %s : 4 positions, avec et sans recouvrement', async (host) => {
    const page = await banc.playground('light');
    const ecarts: string[] = [];
    for (const position of POSITIONS) {
      for (const overlap of [true, false]) {
        await regler(page, { host, position, overlap });
        const m = await mesurerHote(page, NOM_PLAYGROUND);
        ecarts.push(...ecartsDeBords(m, position, overlap).map((e) => `${host}, ${position}, overlap ${overlap} : ${e}`));
      }
    }
    expect(ecarts).toEqual([]);
  }, T);

  it('AC9 — Positions : 4 icônes (recouvrement) et 4 boutons (sans recouvrement) ont les bords attendus', async () => {
    const { page } = await banc.ouvrir(STORIES.Positions);
    const ecarts: string[] = [];
    const icones = ['Au-dessus, après', 'Au-dessus, avant', 'En dessous, après', 'En dessous, avant'];
    const boutons = ['Messages, au-dessus, après', 'Messages, au-dessus, avant', 'Messages, en dessous, après', 'Messages, en dessous, avant'];
    for (const [i, position] of POSITIONS.entries()) {
      ecarts.push(...ecartsDeBords(await mesurerHote(page, icones[i]), position, true).map((e) => `${icones[i]} : ${e}`));
      ecarts.push(...ecartsDeBords(await mesurerHote(page, boutons[i]), position, false).map((e) => `${boutons[i]} : ${e}`));
    }
    expect(ecarts).toEqual([]);
  }, T);
});

// ============================================================================================
// Critère 10 : couleurs, état actif ; critère 11 : état désactivé
// ============================================================================================
const NOM_ACTIF = (c: Couleur): string => `4 notifications, ${c}`;
const NOM_DESACTIVE = (c: Couleur): string => `4 notifications, ${c}, désactivé`;

describe.skipIf(!avecChrome).each(MODES)(titre('AC10 / AC11 : couleurs de la story Colors et du Playground, Design system %s'), (scheme: Mode) => {
  it('AC10 — Colors : 14 hôtes dans l’ordre (actif puis désactivé pour chaque couleur de COLORS), story terminée sans erreur', async () => {
    const { page, evenements } = await banc.ouvrir(STORIES.Colors, { scheme });
    expect(await bilanFin(page, STORIES.Colors, evenements)).toBe('');
    expect((await hotesDeBadge(page)).map((h) => h.nom)).toEqual(COULEURS.flatMap((c) => [NOM_ACTIF(c), NOM_DESACTIVE(c)]));
  }, T);

  it.each(CLASSES)('AC10 — Colors, %s : classe, jetons --mat-badge-background-color et --mat-badge-text-color posés, fond et texte résolus (et valeurs du tableau)', async (c) => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme });
    const m = await mesurerHote(page, NOM_ACTIF(c));
    const html = await variablesHtml(page, c);
    const resolues = await couleursResolues(page, c);
    expect(m.classes).toContain(c);
    expect(m.jetons['background-color']).not.toBe('');
    expect(sans(m.jetons['background-color'])).toBe(sans(html.fg));
    expect(m.jetons['text-color']).not.toBe('');
    expect(sans(m.jetons['text-color'])).toBe(sans(html.onFg));
    expect(m.badge?.fond).toBe(resolues.fg);
    expect(m.badge?.couleur).toBe(resolues.onFg);
    expect([m.badge?.fond, m.badge?.couleur]).toEqual(TABLEAU[c][scheme]);
  }, T);

  it('AC10 — Colors, error (aucune classe) : les 4 jetons de couleur sont vides, fond --mat-sys-error, texte --mat-sys-on-error ; une classe error ajoutée à la main ne change rien', async () => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme });
    const m = await mesurerHote(page, NOM_ACTIF('error'));
    expect(m.classes.filter((c) => (COULEURS as readonly string[]).includes(c))).toEqual([]);
    expect(m.jetons).toEqual(Object.fromEntries(JETONS_COULEUR.map((j) => [j, ''])));
    expect(m.badge?.fond).toBe(await resoudre(page, '--mat-sys-error'));
    expect(m.badge?.couleur).toBe(await resoudre(page, '--mat-sys-on-error'));
    expect([m.badge?.fond, m.badge?.couleur]).toEqual(TABLEAU.error[scheme]);
    await page.evaluate((nom) => {
      document.querySelector(`#storybook-root [aria-label="${nom}"]`)?.classList.add('error');
    }, NOM_ACTIF('error'));
    await pause(100);
    const apres = await mesurerHote(page, NOM_ACTIF('error'));
    expect(apres.classes).toContain('error');
    expect(apres.jetons).toEqual(m.jetons);
    expect([apres.badge?.fond, apres.badge?.couleur]).toEqual([m.badge?.fond, m.badge?.couleur]);
  }, T);

  it('AC10 — Playground réglé sur chacune des 7 couleurs : classe (sauf error), fond et texte résolus, jetons', async () => {
    const page = await banc.playground(scheme);
    const ecarts: string[] = [];
    for (const c of COULEURS) {
      await regler(page, { color: c });
      const m = await mesurerHote(page, NOM_PLAYGROUND);
      const resolues = await couleursResolues(page, c);
      if (c === 'error') {
        if (m.classes.some((k) => (COULEURS as readonly string[]).includes(k))) ecarts.push('error : classe de couleur présente');
        if (JETONS_COULEUR.some((j) => m.jetons[j] !== '')) ecarts.push('error : jetons non vides');
      } else {
        if (!m.classes.includes(c)) ecarts.push(`${c} : classe absente`);
        const html = await variablesHtml(page, c);
        if (sans(m.jetons['background-color']) !== sans(html.fg) || m.jetons['background-color'] === '') ecarts.push(`${c} : jeton de fond ${m.jetons['background-color']}`);
        if (sans(m.jetons['text-color']) !== sans(html.onFg) || m.jetons['text-color'] === '') ecarts.push(`${c} : jeton de texte ${m.jetons['text-color']}`);
      }
      if (m.badge?.fond !== resolues.fg) ecarts.push(`${c} : fond ${m.badge?.fond} ≠ ${resolues.fg}`);
      if (m.badge?.couleur !== resolues.onFg) ecarts.push(`${c} : texte ${m.badge?.couleur} ≠ ${resolues.onFg}`);
    }
    expect(ecarts).toEqual([]);
  }, T);

  // ---- critère 11 ----
  it('AC11 — Colors : le badge désactivé de chacune des 7 couleurs a un fond à 38 % de la couleur résolue, un texte opaque on-fg ; jetons disabled-state-* posés (6 classes) ou vides (error)', async () => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme });
    const ecarts: string[] = [];
    const fonds: string[] = [];
    for (const c of COULEURS) {
      const m = await mesurerHote(page, NOM_DESACTIVE(c));
      const resolues = await couleursResolues(page, c);
      const e = ecartFondDesactive(m.badge?.fond ?? '', resolues.fg);
      if (e) ecarts.push(`${c} : ${e}`);
      if (m.badge?.couleur !== resolues.onFg) ecarts.push(`${c} : texte ${m.badge?.couleur} ≠ ${resolues.onFg}`);
      fonds.push(m.badge?.fond ?? '');
      const poses = [m.jetons['disabled-state-background-color'], m.jetons['disabled-state-text-color']];
      if (c === 'error') {
        if (poses.some((p) => p !== '')) ecarts.push(`error : jetons disabled-state-* non vides (${poses.join(' | ')})`);
      } else if (poses.some((p) => p === '')) ecarts.push(`${c} : jetons disabled-state-* vides`);
    }
    expect(ecarts).toEqual([]);
    expect(new Set(fonds).size, `fonds désactivés : ${fonds.join(' ; ')}`).toBe(7);
  }, T);

  it('AC11 — States : le badge « 3 messages, badge désactivé » est à 38 % de --mat-sys-error, texte --mat-sys-on-error', async () => {
    const { page } = await banc.ouvrir(STORIES.States, { scheme });
    const m = await mesurerHote(page, '3 messages, badge désactivé');
    expect(ecartFondDesactive(m.badge?.fond ?? '', await resoudre(page, '--mat-sys-error'))).toBe('');
    expect(m.badge?.couleur).toBe(await resoudre(page, '--mat-sys-on-error'));
  }, T);

  it('AC11 — Playground réglé sur state: disabled et chacune des 7 couleurs : fond à 38 % de la couleur', async () => {
    const page = await banc.playground(scheme);
    const ecarts: string[] = [];
    for (const c of COULEURS) {
      await regler(page, { color: c, state: 'disabled' });
      const m = await mesurerHote(page, NOM_PLAYGROUND);
      const e = ecartFondDesactive(m.badge?.fond ?? '', (await couleursResolues(page, c)).fg);
      if (e) ecarts.push(`${c} : ${e}`);
    }
    expect(ecarts).toEqual([]);
  }, T);
});

// ============================================================================================
// Critère 12 : thème Material (azur) et liaison
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC12 : palette Material (azur) et attribut matBadge statique'), () => {
  it('AC12 — azur, Colors : les 4 jetons de couleur sont vides sur les 14 hôtes, le fond des badges actifs est celui du badge sans classe (--mat-sys-error, rgb(186, 26, 26))', async () => {
    const { page } = await banc.ouvrir(STORIES.Colors, { scheme: 'light', theme: 'azur' });
    await pause(500);
    expect(await page.evaluate(() => document.documentElement.classList.contains('theme-azur'))).toBe(true);
    const noms = (await hotesDeBadge(page)).map((h) => h.nom);
    expect(noms).toHaveLength(14);
    const erreur = await resoudre(page, '--mat-sys-error');
    expect(erreur).toBe('rgb(186, 26, 26)');
    const ecarts: string[] = [];
    for (const nom of noms) {
      const m = await mesurerHote(page, nom);
      if (JETONS_COULEUR.some((j) => m.jetons[j] !== '')) ecarts.push(`${nom} : jetons ${JSON.stringify(m.jetons)}`);
      if (!nom.endsWith('désactivé') && m.badge?.fond !== erreur) ecarts.push(`${nom} : fond ${m.badge?.fond} ≠ ${erreur}`);
    }
    expect(ecarts).toEqual([]);
  }, T);

  it.each(IDS)('AC12 — %s (Design system clair) : tout hôte de badge porte l’attribut matbadge (aucun [matBadge] ni interpolation)', async (id) => {
    const { page } = await banc.ouvrir(id);
    const hotes = await hotesDeBadge(page);
    expect(hotes.length, 'aucun hôte de badge').toBeGreaterThan(0);
    expect(hotes.filter((h) => !h.aMatbadge).map((h) => h.nom)).toEqual([]);
  }, T);
});
