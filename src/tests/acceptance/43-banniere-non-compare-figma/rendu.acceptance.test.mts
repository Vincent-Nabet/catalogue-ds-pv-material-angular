// Spec #43 : critères de rendu 5 à 11, dans Chrome piloté par puppeteer-core :
//  - le Storybook de démonstration (`STORIES_DEMO=1 npm run build-storybook -- --output-dir=<tmp>`, jamais dans
//    storybook-static/) pour 5, 6, 7, 9, 10 et 11 ;
//  - le build ordinaire (sans la variable, même commande, dossier temporaire) pour 8 : construit sans NODE_ENV=test
//    (Vitest le pose ; React passerait en mode développement et l'Introduction émettrait un avertissement).
// Les requêtes vers l'extérieur (Google Fonts) reçoivent une réponse vide : aucun résultat ne dépend du réseau.
// Sans Chrome : « skipped » avec la raison (le critère 15 est le repli manuel).
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/43-banniere-non-compare-figma
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  AVEC_TAG,
  COMBINAISONS,
  DOSSIER_DEMO,
  MODES,
  PREMIERE_PHRASE,
  DOSSIER_ORDINAIRE,
  SANS_BANNIERE,
  TAG,
  TEXTE_BANNIERE,
  THEMES,
  type Bancs,
  type MesureBanniere,
  type Mode,
  type Theme,
  contraste,
  demarrerBancs,
  estOpaque,
  exigerId,
  git,
  indexDe,
  indexDemo,
  mesurerBanniere,
  ouvrirDocs,
  plageMain,
  resumeDocs,
  titre,
  avecChrome,
} from './outils.mts';

let bancs: Bancs | undefined;
beforeAll(async () => {
  bancs = await demarrerBancs();
}, 2_400_000);
afterAll(() => bancs?.fermer());

const T = 240_000;
const demo = (): NonNullable<Bancs['demo']> => {
  if (!bancs) throw new Error('Storybook non démarré');
  return bancs.demo;
};
const statique = (): NonNullable<Bancs['statique']> => {
  if (!bancs) throw new Error('Storybook non démarré');
  return bancs.statique;
};

// ============================================================================================
// Critère 5 : bannière présente quand la meta porte le tag
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC5 : bannière présente quand la meta porte le tag'), () => {
  it.each(MODES)('AC5 — fixtures-meta-avec-le-tag--docs (app, %s) : exactement 1 [role="note"], texte exact, premier enfant <strong>, aucune erreur de console', async (mode) => {
    exigerId(indexDemo(), AVEC_TAG.docs, DOSSIER_DEMO);
    const { resume, erreurs } = await resumeDocs(demo(), AVEC_TAG.docs, 'app', mode);
    expect(resume.notes, 'nombre de [role="note"]').toBe(1);
    expect(resume.texteNote?.trim()).toBe(TEXTE_BANNIERE);
    expect(resume.texteNote, 'pas d’espace en début ni en fin').toBe(TEXTE_BANNIERE);
    expect(resume.enfantNote?.balise).toBe('strong');
    expect(resume.enfantNote?.texte).toBe(PREMIERE_PHRASE);
    expect(erreurs).toEqual([]);
  }, T);
});

// ============================================================================================
// Critère 6 : bannière au-dessus du titre
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC6 : bannière au-dessus du titre'), () => {
  it('AC6 — la bannière est le premier enfant de .sbdocs-content, suivie du <h1 class="sbdocs-title"> « Meta avec le tag », et finit au plus tard où le titre commence', async () => {
    exigerId(indexDemo(), AVEC_TAG.docs, DOSSIER_DEMO);
    const { resume } = await resumeDocs(demo(), AVEC_TAG.docs);
    expect(resume.contenu, '.sbdocs-content').toBe(true);
    expect(resume.premier?.role, 'premier enfant de .sbdocs-content').toBe('note');
    expect(resume.suivant?.balise).toBe('h1');
    expect(resume.suivant?.classe).toContain('sbdocs-title');
    expect(resume.suivant?.texte).toBe(AVEC_TAG.h1);
    expect(resume.bas, 'bas de la bannière').not.toBeNull();
    expect(resume.bas as number, `bas ${resume.bas} ≤ haut du titre ${resume.haut}`).toBeLessThanOrEqual(resume.haut as number);
  }, T);
});

// ============================================================================================
// Critère 7 : pas de bannière sans le tag, avec le tag sur une story seulement, ou avec le tag retiré
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC7 : pas de bannière sans le tag de la meta'), () => {
  describe.each(SANS_BANNIERE)('$docs', (d) => {
    it.each(MODES)('AC7 — %s : 0 [role="note"], le premier enfant de .sbdocs-content est le <h1 class="sbdocs-title">, aucune erreur de console', async (mode) => {
      exigerId(indexDemo(), d.docs, DOSSIER_DEMO);
      const { resume, erreurs } = await resumeDocs(demo(), d.docs, 'app', mode);
      expect(resume.notes, 'nombre de [role="note"]').toBe(0);
      expect(resume.premier?.balise).toBe('h1');
      expect(resume.premier?.classe).toContain('sbdocs-title');
      expect(erreurs).toEqual([]);
    }, T);
  });
});

// ============================================================================================
// Critère 8 : pages Docs existantes inchangées (build ordinaire)
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC8 : les 7 pages Docs existantes restent sans bannière (build ordinaire)'), () => {
  const docs = (): string[] =>
    indexDe(DOSSIER_ORDINAIRE)
      .filter((e) => e.type === 'docs')
      .map((e) => e.id);

  it('AC8 — l’index du build ordinaire a exactement 7 entrées Docs, dont introduction--docs, et aucune n’a le tag', () => {
    const entrees = indexDe(DOSSIER_ORDINAIRE);
    const ids = docs();
    expect(ids, `entrées Docs : ${ids.join(', ')}`).toHaveLength(7);
    expect(ids).toContain('introduction--docs');
    expect(entrees.filter((e) => e.tags?.includes(TAG)).map((e) => e.id)).toEqual([]);
  });

  it.each(MODES)('AC8 — app %s : chacune des 7 pages a 0 [role="note"], aucune erreur ; le premier enfant de .sbdocs-content des 6 pages de composants est le <h1 class="sbdocs-title">', async (mode) => {
    const ids = docs();
    expect(ids).toHaveLength(7);
    const problemes: string[] = [];
    for (const id of ids) {
      const { resume, erreurs } = await resumeDocs(statique(), id, 'app', mode);
      if (resume.notes !== 0) problemes.push(`${id} : ${resume.notes} [role="note"]`);
      if (erreurs.length) problemes.push(`${id} : ${erreurs.join(' | ')}`);
      if (id !== 'introduction--docs' && !(resume.premier?.balise === 'h1' && resume.premier.classe.includes('sbdocs-title'))) {
        problemes.push(`${id} : premier enfant de .sbdocs-content = ${JSON.stringify(resume.premier)}`);
      }
    }
    expect(problemes).toEqual([]);
  }, 600_000);
});

describe('Spec #43 — AC8 : aucune story, carte d’inventaire ni page du site n’est touchée', () => {
  it('AC8 — git diff --name-only origin/main...HEAD -- .storybook/stories/ .storybook/inventaire.ts .storybook/preview.ts src/app/ projects/ est vide', () => {
    const r = git(['diff', '--name-only', plageMain(), '--', '.storybook/stories/', '.storybook/inventaire.ts', '.storybook/preview.ts', 'src/app/', 'projects/']);
    expect(r.code, r.sortie).toBe(0);
    expect(r.sortie.trim()).toBe('');
  });
});

// ============================================================================================
// Critère 9 : pas de bannière dans le canvas
// ============================================================================================
describe.skipIf(!avecChrome)(titre('AC9 : pas de bannière dans le canvas'), () => {
  it('AC9 — iframe.html?viewMode=story&id=fixtures-meta-avec-le-tag--exemple : 0 [role="note"] et le bouton « Bouton » est affiché', async () => {
    exigerId(indexDemo(), AVEC_TAG.exemple, DOSSIER_DEMO);
    const { page } = await ouvrirDocs(demo(), AVEC_TAG.exemple, 'app', 'light', 'story');
    try {
      const notes = await page.$$eval('[role="note"]', (n) => n.length);
      expect(notes, 'nombre de [role="note"]').toBe(0);
      const boutons = await page.$$eval('#storybook-root button', (b) => b.map((x) => (x.textContent ?? '').trim()));
      expect(boutons).toContain('Bouton');
    } finally {
      await page.close();
    }
  }, T);
});

// ============================================================================================
// Critères 10 et 11 : thème, mode, jetons, contraste, axe (20 combinaisons)
// ============================================================================================
const mesures = new Map<string, Promise<MesureBanniere>>();
/** Mesure d'une combinaison, faite une seule fois pour les critères 10 et 11. */
function mesure(theme: Theme, mode: Mode): Promise<MesureBanniere> {
  const cle = `${theme}/${mode}`;
  let m = mesures.get(cle);
  if (!m) {
    exigerId(indexDemo(), AVEC_TAG.docs, DOSSIER_DEMO);
    m = mesurerBanniere(demo(), AVEC_TAG.docs, theme, mode);
    mesures.set(cle, m);
  }
  return m;
}

const REFERENCE_APP: Record<Mode, { fond: string; texte: string; contour: string }> = {
  light: { fond: 'rgb(217, 223, 188)', texte: 'rgb(48, 53, 31)', contour: 'rgb(119, 122, 111)' },
  dark: { fond: 'rgb(65, 72, 44)', texte: 'rgb(217, 223, 188)', contour: 'rgb(145, 146, 139)' },
};

describe.skipIf(!avecChrome)(titre('AC10 : la bannière suit le thème et le mode, avec les bons jetons'), () => {
  it.each(COMBINAISONS)('AC10 — $theme $mode : fond, texte et contour égaux à ceux du témoin (jetons secondary-container, on-secondary-container, outline), contour 1 px plein, 14 px, couleurs opaques', async ({ theme, mode }) => {
    const m = await mesure(theme, mode);
    expect(m.trouvee, 'aucun [role="note"] dans la page').toBe(true);
    expect(m.fond).toBe(m.fondTemoin);
    expect(m.texte).toBe(m.texteTemoin);
    expect(m.contour).toBe(m.contourTemoin);
    expect(m.largeurContour).toBe('1px');
    expect(m.styleContour).toBe('solid');
    expect(m.taillePolice).toBe('14px');
    for (const c of [m.fond, m.texte, m.contour]) {
      expect(c).not.toBe('rgba(0, 0, 0, 0)');
      expect(estOpaque(c), `couleur non opaque : ${c}`).toBe(true);
    }
  }, T);

  it.each(MODES)('AC10 — thème app, %s : valeurs de référence de la spec', async (mode) => {
    const m = await mesure('app', mode);
    expect({ fond: m.fond, texte: m.texte, contour: m.contour }).toEqual(REFERENCE_APP[mode]);
  }, T);

  it.each(THEMES)('AC10 — thème %s : le fond de la bannière diffère entre light et dark', async (theme) => {
    const clair = await mesure(theme, 'light');
    const sombre = await mesure(theme, 'dark');
    expect(clair.trouvee && sombre.trouvee, 'aucun [role="note"] dans la page').toBe(true);
    expect(clair.fond).not.toBe(sombre.fond);
  }, T);
});

describe.skipIf(!avecChrome)(titre('AC11 : contraste AA mesuré (texte et contour) et axe, limités à la bannière'), () => {
  it.each(COMBINAISONS)('AC11 — $theme $mode : contraste du texte ≥ 4,5:1, du contour (contre la page Docs) ≥ 3:1', async ({ theme, mode }) => {
    const m = await mesure(theme, mode);
    expect(m.trouvee, 'aucun [role="note"] dans la page').toBe(true);
    expect(contraste(m.texte, m.fond), `texte ${m.texte} sur ${m.fond}`).toBeGreaterThanOrEqual(4.5);
    expect(contraste(m.contour, m.fondPage), `contour ${m.contour} sur la page ${m.fondPage}`).toBeGreaterThanOrEqual(3);
  }, T);

  it.each(COMBINAISONS)('AC11 — $theme $mode : axe.run(\'[role="note"]\') renvoie 0 violation et 0 incomplete', async ({ theme, mode }) => {
    const m = await mesure(theme, mode);
    expect(m.trouvee, 'aucun [role="note"] dans la page').toBe(true);
    expect(m.axe, 'axe non exécuté').not.toBeNull();
    expect(m.axe?.violations).toEqual([]);
    expect(m.axe?.incompletes).toEqual([]);
  }, T);
});
