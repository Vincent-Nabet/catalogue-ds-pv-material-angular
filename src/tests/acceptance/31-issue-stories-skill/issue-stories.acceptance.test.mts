// Spec #31: project skill `/issue-stories` (`.claude/skills/issue-stories/SKILL.md` + `modele-issue.md`).
//   npx vitest run --config src/tests/vitest.acceptance.config.mts src/tests/acceptance/31-issue-stories-skill
// AC17 to AC20 (triggering, equivalence with #30, interactive flow, quality of the French) are
// manual checks (Figma desktop MCP, interactive session): no test here.
// Every test reads the skill files itself: while a file is missing, the test fails with
// « <chemin> introuvable » (never passes empty).
import { describe, expect, it } from 'vitest';
import { REF_MAIN, executer } from '../helpers.mts';
import {
  DOSSIER,
  MODELE_MD,
  SKILL_MD,
  enTete,
  lignes,
  modele,
  normaliser,
  section,
  skill,
  titres,
} from './outils.mts';

/** Asserts that `texte` contains every string of `chaines` (case-sensitive, `’` normalised). */
function contientTout(texte: string, chaines: readonly string[], ou: string, casseIgnoree = false): void {
  const t = casseIgnoree ? normaliser(texte).toLowerCase() : normaliser(texte);
  for (const c of chaines) {
    const cherche = casseIgnoree ? normaliser(c).toLowerCase() : normaliser(c);
    expect(t.includes(cherche), `${ou} : « ${c} » absent${casseIgnoree ? ' (casse ignorée)' : ''}`).toBe(true);
  }
}

/** Non-empty section « X » of a file (fails with an explicit message when it is missing). */
function sectionNonVide(texte: string, x: string, fichier: string): string {
  const s = section(normaliser(texte), normaliser(x));
  expect(s, `${fichier} : aucun titre ne contient « ${x} » (section absente)`).not.toBe('');
  return s;
}

const FICHIERS_ATTENDUS = [`${DOSSIER}SKILL.md`, `${DOSSIER}modele-issue.md`].sort();

describe('Spec #31 — Fichiers et en-tête', () => {
  it('AC1 — Deux fichiers, et seulement eux', () => {
    const r = executer('git', ['ls-files', DOSSIER]);
    expect(r.code, r.sortie).toBe(0);
    const suivis = r.sortie.split('\n').map((l) => l.trim()).filter(Boolean).sort();
    expect(suivis, `git ls-files ${DOSSIER} : exactement SKILL.md et modele-issue.md attendus`).toEqual(FICHIERS_ATTENDUS);
    const s = skill();
    const m = modele();
    expect(/\S/.test(s), `${SKILL_MD} vide`).toBe(true);
    expect(/\S/.test(m), `${MODELE_MD} vide`).toBe(true);
    expect(lignes(s).length, `${SKILL_MD} : plus de 500 lignes`).toBeLessThanOrEqual(500);
  });

  it('AC2 — En-tête YAML conforme à la convention', () => {
    const { entete } = enTete(skill());
    expect(entete, 'en-tête : ligne « name: issue-stories » absente').toContain('name: issue-stories');
    const descriptions = entete.filter((l) => l.startsWith('description: '));
    expect(descriptions, 'en-tête : exactement une ligne « description: » attendue').toHaveLength(1);
    const valeur = descriptions[0].slice('description: '.length);
    expect(valeur.trim(), 'description vide').not.toBe('');
    expect(valeur.length, 'description de plus de 1 024 caractères').toBeLessThanOrEqual(1024);
    contientTout(valeur, ['issue', 'stories', 'composant'], 'description', true);
    const cles = entete.map((l) => /^([^\s#][^:]*):/.exec(l)?.[1]).filter((c): c is string => c !== undefined);
    const autorisees = ['name', 'description', 'argument-hint'];
    for (const c of cles) expect(autorisees, `en-tête : clé « ${c} » non autorisée`).toContain(c);
  });

  it('AC3 — Appel et lien vers le gabarit', () => {
    const { corps } = enTete(skill());
    contientTout(corps, ['/issue-stories', 'modele-issue.md', 'registre', 'libellé'], `corps de ${SKILL_MD}`);
  });
});

describe('Spec #31 — Décisions figées', () => {
  it('AC4 — Section « Décisions figées » avec les 5 décisions', () => {
    const s = sectionNonVide(skill(), 'Décisions figées', SKILL_MD);
    const elements = lignes(s).filter((l) => /^(- |\* |\d+\. )/.test(l));
    expect(elements.length, 'section « Décisions figées » : moins de 5 éléments de liste').toBeGreaterThanOrEqual(5);
    contientTout(
      s,
      [
        'français',
        'couleur',
        'hors périmètre',
        'jetons',
        '-overrides',
        '.claude/rules/material-angular-selecteurs.md',
        'MCP',
        'desktop',
        'arrêter',
        'alerter',
        'inaccessible',
        'introuvable',
        'go explicite',
      ],
      'section « Décisions figées »',
      true,
    );
  });
});

describe('Spec #31 — Procédure', () => {
  it('AC5 — Étapes dans l\'ordre', () => {
    const t = titres(normaliser(skill()))
      .map((h) => h.texte.toLowerCase())
      .filter((h) => !h.includes('décisions figées'));
    const mots = ['Collecte', 'Figma', 'Questions', 'Rédaction', 'Création'];
    const indices = mots.map((m) => t.findIndex((h) => h.includes(m.toLowerCase())));
    mots.forEach((m, i) => expect(indices[i], `${SKILL_MD} : aucun titre ne contient « ${m} »`).toBeGreaterThanOrEqual(0));
    for (let i = 1; i < indices.length; i++) {
      expect(indices[i], `« ${mots[i]} » apparaît avant « ${mots[i - 1]} » dans les titres`).toBeGreaterThanOrEqual(indices[i - 1]);
    }
  });

  it('AC6 — Collecte : sources nommées', () => {
    const s = sectionNonVide(skill(), 'Collecte', SKILL_MD);
    contientTout(
      s,
      [
        'src/app/core/catalog/catalog.registry.ts',
        'src/app/pages/composants/',
        '.storybook/inventaire.ts',
        '.storybook/stories/',
        '.claude/rules/storybook-arborescence.md',
        '.claude/rules/storybook-code-integration.md',
        '.claude/rules/material-angular-selecteurs.md',
        '_m3-',
        'node_modules',
        'overlay',
        'formulaire',
      ],
      'section « Collecte »',
    );
  });

  it('AC7 — Figma : outils du MCP, sans URL', () => {
    const s = skill();
    const m = modele();
    const f = sectionNonVide(s, 'Figma', SKILL_MD);
    contientTout(f, ['get_metadata', 'get_design_context'], 'section « Figma »');
    contientTout(f, ['taille', 'forme', 'couleur', 'arrêter'], 'section « Figma »', true);
    for (const [nom, texte] of [[SKILL_MD, s], [MODELE_MD, m]] as const) {
      expect(texte.match(/https?:\/\/[^\s)]*figma\.com/gi), `${nom} : URL Figma écrite en dur`).toBeNull();
      expect(texte.includes('54446'), `${nom} : nœud « 54446 » écrit en dur`).toBe(false);
    }
  });

  it('AC8 — Questions : AskUserQuestion, un seul tour', () => {
    const s = sectionNonVide(skill(), 'Questions', SKILL_MD);
    contientTout(s, ['AskUserQuestion', 'un seul tour', '-overrides'], 'section « Questions »');
  });

  it('AC9 — Création : gh issue create --label enhancement --label factory:intake après un go explicite, sans autre label factory:', () => {
    const s = skill();
    const m = modele();
    const c = sectionNonVide(s, 'Création', SKILL_MD);
    contientTout(c, ['gh issue create', 'go explicite'], 'section « Création »');
    for (const l of lignes(s).filter((x) => x.includes('gh issue create'))) {
      expect(l.includes('--label enhancement'), `ligne sans « --label enhancement » : ${l}`).toBe(true);
      expect(l.includes('--label factory:intake'), `ligne sans « --label factory:intake » : ${l}`).toBe(true);
    }
    for (const [nom, texte] of [[SKILL_MD, s], [MODELE_MD, m]] as const) {
      expect(texte.match(/--(add-)?label[ =]+["'\x60]?factory:(?!intake\b)/gi), `${nom} : autre label factory: posé`).toBeNull();
      expect(texte.includes('gh issue edit'), `${nom} : « gh issue edit » présent`).toBe(false);
      expect(texte.includes('gh label'), `${nom} : « gh label » présent`).toBe(false);
    }
  });

  it('AC10 — Limites du skill', () => {
    const s = sectionNonVide(skill(), 'Limites', SKILL_MD);
    contientTout(s, ['.storybook/stories/', '.claude/rules/'], 'section « Limites »');
  });
});

describe('Spec #31 — Gabarit', () => {
  it('AC11 — Structure de #30, dans l\'ordre', () => {
    const l = lignes(modele()); // raw: straight apostrophe required, no normalisation
    const attendus = [
      '### What is the problem?',
      '#### Attendu',
      '#### Hors périmètre',
      "#### Critères d'acceptation",
      '### Evidence',
    ];
    const indices = attendus.map((a) => l.indexOf(a));
    attendus.forEach((a, i) => expect(indices[i], `${MODELE_MD} : ligne « ${a} » absente`).toBeGreaterThanOrEqual(0));
    for (let i = 1; i < indices.length; i++) {
      expect(indices[i], `« ${attendus[i]} » avant « ${attendus[i - 1]} »`).toBeGreaterThan(indices[i - 1]);
    }
    const probleme = l.slice(indices[0], indices[1]).join('\n');
    expect(probleme.includes('**Périmètre'), 'pas de « **Périmètre » entre What is the problem? et Attendu').toBe(true);
  });

  it('AC12 — Placeholders génériques', () => {
    const m = modele();
    const trouves = new Set(m.match(/\{\{[a-z0-9-]+\}\}/g) ?? []);
    for (const p of ['{{libelle}}', '{{id}}', '{{api}}', '{{titre-storybook}}', '{{noeud-figma}}', '{{fichier-jetons}}']) {
      expect(trouves.has(p), `${MODELE_MD} : placeholder ${p} absent`).toBe(true);
    }
    expect(skill().includes('{{'), `${SKILL_MD} : la notation {{…}} n'est pas expliquée`).toBe(true);
  });

  it('AC13 — Contenu attendu du gabarit', () => {
    const m = modele();
    contientTout(
      sectionNonVide(m, 'Attendu', MODELE_MD),
      ['Playground', 'play', '.storybook/inventaire.ts', '.claude/rules/storybook-arborescence.md', '.claude/rules/storybook-code-integration.md'],
      'section « Attendu »',
    );
    contientTout(
      sectionNonVide(m, "Critères d'acceptation", MODELE_MD),
      ['/test-stories', 'ng build', 'ng lint', 'ng test --watch=false', 'show-story', 'Show code'],
      "section « Critères d'acceptation »",
    );
    contientTout(
      sectionNonVide(m, 'Evidence', MODELE_MD),
      ['https://ds-m3.isagri-pv.fr/composants/{{id}}', '{{noeud-figma}}', 'get_design_context', 'MCP', 'desktop', 'alerter'],
      'section « Evidence »',
    );
  });

  it('AC14 — Rien de propre à l\'interrupteur', () => {
    const m = modele().toLowerCase();
    for (const c of ['interrupteur', 'slide-toggle', 'slidetoggle', '54446', 'switch']) {
      expect(m.includes(c), `${MODELE_MD} : « ${c} » présent`).toBe(false);
    }
  });
});

describe('Spec #31 — Sécurité et périmètre', () => {
  it('AC15 — Aucun secret, aucun fichier exclu', () => {
    const motifs = [
      /ghp_[A-Za-z0-9]{20,}/,
      /gho_[A-Za-z0-9]{20,}/,
      /github_pat_[A-Za-z0-9_]{20,}/,
      /\bsk-[A-Za-z0-9_-]{16,}/,
      /Bearer\s+[A-Za-z0-9._~+/=-]{16,}/,
      /xox[abpr]-/,
      /AKIA[0-9A-Z]{16}/,
      new RegExp('-'.repeat(5) + 'BEGIN'),
    ];
    const chaines = ['settings.local.json', '.mcp.json', 'skills-lock.json', '.agents/'];
    for (const [nom, texte] of [[SKILL_MD, skill()], [MODELE_MD, modele()]] as const) {
      for (const re of motifs) expect(re.test(texte), `${nom} : motif ${re.source} trouvé`).toBe(false);
      for (const c of chaines) expect(texte.includes(c), `${nom} : « ${c} » présent`).toBe(false);
    }
  });

  it('AC16 — Périmètre du diff', () => {
    const r = executer('git', ['diff', '--name-only', `${REF_MAIN}...HEAD`]);
    expect(r.code, `git diff ${REF_MAIN}...HEAD : ${r.sortie}`).toBe(0);
    const hors = r.sortie
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('src/tests/') && !l.startsWith('specs/'))
      .sort();
    expect(hors, `diff hors src/tests/ et specs/ : exactement ${SKILL_MD} et ${MODELE_MD} attendus`).toEqual(FICHIERS_ATTENDUS);
  });
});
