// Spec #22, critères 6 et 10 : justification et documentation à jour.
// T est mesuré par un build de production (même définition que les critères 1 à 4) :
// la documentation doit donner la mesure finale réelle, pas une valeur périmée.
import { beforeAll, describe, expect, it } from 'vitest';
import {
  MESURE_DEPART_KB,
  executer,
  lire,
  nombre,
  section,
  seuilAvertissement,
  totalInitialDepuisSortie,
} from './helpers.mts';

let T: number;
let W: number;
let marge: number;
let releve: boolean;

beforeAll(() => {
  const build = executer('npm', ['run', 'build'], 900_000);
  T = totalInitialDepuisSortie(build.sortie);
  const seuil = seuilAvertissement();
  W = seuil.kb;
  marge = Math.round((W - T) * 100) / 100;
  releve = seuil.brut !== '880kB';
}, 900_000);

const budgetInitial = () => section(lire('docs/decisions-et-limites.md'), /Budget initial/);
const buildEtBudgets = () => section(lire('docs/architecture.md'), /Build et budgets/);

/** Contrôles du critère 6 sur `docs/decisions-et-limites.md` § Budget initial. */
function verifierJustification(texte: string): void {
  expect(texte, '§ Budget initial introuvable').not.toBe('');
  expect(texte, 'mesure de départ 903,57 kB absente').toMatch(nombre(MESURE_DEPART_KB, true));
  expect(texte, `mesure finale T = ${T} kB absente`).toMatch(nombre(T, true));
  expect(texte, `seuil W = ${W} kB absent`).toMatch(nombre(W, true));
  expect(texte, `marge W − T = ${marge} kB absente`).toMatch(nombre(marge, true));
  // Réductions tentées et leur gain mesuré : non vérifiable mécaniquement (relecture de la PR).
  if (releve) {
    expect(texte, 'analyse ng build --stats-json absente').toMatch(/--stats-json/);
    expect(texte, 'entrées principales du chunk main absentes').toMatch(/`?main`?/);
    expect(texte, 'poids de @angular/material/list (entrée du chunk main) absent').toMatch(
      /@angular\/material\/list[^\n]*?\d+(?:[,.]\d+)?\s*kB/,
    );
    expect(texte, 'mention du 6ᵉ relèvement absente').toMatch(/(?:6\s*(?:ᵉ|e|ème)|sixième)\s+relèvement/i);
    expect(texte, `relèvement 880 → ${W} absent`).toMatch(new RegExp(`880\\s*(?:kB)?\\s*(?:→|->)\\s*${W}`));
  }
}

describe('Spec #22 — justification et documentation', () => {
  it('AC6 — docs/decisions-et-limites.md § Budget initial donne la mesure de départ, les réductions tentées, T, W et la marge (et le 6ᵉ relèvement si W est relevé)', () => {
    verifierJustification(budgetInitial());
  });

  it('AC10 — l’ancienne mesure 884,46 / 884,5 a disparu de docs/architecture.md, docs/decisions-et-limites.md et CLAUDE.md', () => {
    for (const fichier of ['docs/architecture.md', 'docs/decisions-et-limites.md', 'CLAUDE.md']) {
      const lignes = lire(fichier)
        .split('\n')
        .filter((l) => /884,46|884,5/.test(l));
      expect(lignes, fichier).toEqual([]);
    }
  });

  it('AC10 — docs/architecture.md § Build et budgets : tableau avec W et 1 MB, texte avec T et la marge', () => {
    const texte = buildEtBudgets();
    expect(texte, '§ Build et budgets introuvable').not.toBe('');
    const ligne = texte.split('\n').find((l) => /^\|\s*Bundle initial\s*\|/.test(l));
    expect(ligne, 'ligne « Bundle initial » du tableau absente').toBeDefined();
    const [, avertissement, erreur] = (ligne as string).split('|').slice(1).map((c) => c.trim());
    expect(avertissement).toMatch(nombre(W, true));
    expect(erreur).toMatch(/^\**\s*1\s*MB\s*\**$/);
    const horsTableau = texte
      .split('\n')
      .filter((l) => !l.startsWith('|'))
      .join('\n');
    expect(horsTableau, `T = ${T} kB absent du texte`).toMatch(nombre(T, true));
    expect(horsTableau, `marge ${marge} kB absente du texte`).toMatch(nombre(marge, true));
  });

  it('AC10 — docs/decisions-et-limites.md § Budget initial contient la justification du critère 6', () => {
    verifierJustification(budgetInitial());
  });

  it('AC10 — CLAUDE.md, ligne « Bundle initial » : T, W, marge, erreur à 1 MB, et plus de dépassement de l’avertissement', () => {
    const ligne = lire('CLAUDE.md')
      .split('\n')
      .find((l) => /^\s*-\s*\**Bundle initial/.test(l));
    expect(ligne, 'ligne « Bundle initial » des Pièges fréquents absente').toBeDefined();
    const l = ligne as string;
    expect(l, `T = ${T} kB absent`).toMatch(nombre(T, true));
    expect(l, `W = ${W} kB absent`).toMatch(nombre(W, true));
    expect(l, `marge ${marge} kB absente`).toMatch(nombre(marge, true));
    expect(l, 'erreur à 1 MB absente').toMatch(/1\s*MB/);
    expect(l, 'dit encore que le bundle dépasse l’avertissement').not.toMatch(
      /au-dessus de l['’]avertissement|dépasse[^.;:]*l['’]avertissement/i,
    );
  });
});
