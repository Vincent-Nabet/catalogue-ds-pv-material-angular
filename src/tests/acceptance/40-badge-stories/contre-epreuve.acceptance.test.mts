// Spec #40 — critère 13, contre-épreuve hors `play` : les `play` de `Content` et de `Positions` s'exécutent et
// vérifient vraiment. Le fichier de stories est copié dans une copie jetable de `.storybook/` (à la racine du
// dépôt, pour que les chemins relatifs et `node_modules` se résolvent), où l'attendu « Dont 1 non lu » du play de
// `Content` et l'attendu « 8 » du play de `Positions` sont remplacés ; la copie est construite
// (`ng run poc-ds-isagri:build-storybook --config-dir=… --output-dir=…`), servie, et l'événement
// `playFunctionThrewException` doit être émis pour ces deux stories (et pas pour `States`, laissée intacte).
// Tout est supprimé en fin de fichier. Sans Chrome : « skipped ».
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser } from 'puppeteer-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  FICHIER_STORIES,
  RACINE,
  STORIES,
  type Serveur,
  avecChrome,
  blocExport,
  executer,
  lancerChrome,
  lire,
  ouvrirDansBase,
  servirDossier,
  titre,
} from './outils.mts';

const COPIE = '.storybook-contre-epreuve';
let sortie = '';
let serveur: Serveur | undefined;
let navigateur: Browser | undefined;
let erreurMutation = '';

/**
 * Remplace `motif` dans le seul `play` du bloc `export const <nom>` (du mot `play` à la fin du bloc : le gabarit et
 * le code affiché de la story ne sont pas touchés) ; renvoie le source modifié ou lève.
 */
function muter(source: string, nom: string, motif: RegExp, remplacement: string): string {
  const bloc = blocExport(source, nom);
  if (!bloc) throw new Error(`export ${nom} absent`);
  const debutPlay = bloc.search(/\bplay\s*[:(]/);
  if (debutPlay < 0) throw new Error(`mutation inapplicable : ${nom} n'a pas de play`);
  const avant = bloc.slice(0, debutPlay);
  const play = bloc.slice(debutPlay);
  if (!new RegExp(motif.source, motif.flags.replace('g', '')).test(play)) throw new Error(`mutation inapplicable : ${motif} introuvable dans le play de ${nom}`);
  return source.replace(bloc, avant + play.replace(motif, remplacement));
}

beforeAll(async () => {
  if (!avecChrome) return;
  const copie = resolve(RACINE, COPIE);
  rmSync(copie, { recursive: true, force: true });
  cpSync(resolve(RACINE, '.storybook'), copie, { recursive: true });
  const fichier = resolve(copie, 'stories/badge.stories.ts');
  if (!existsSync(fichier)) throw new Error(`${FICHIER_STORIES} absent : rien à muter`);
  let source = lire(FICHIER_STORIES);
  try {
    // Content : l'attendu de description accessible. Positions : l'attendu « 8 » (texte des badges des boutons).
    source = muter(source, 'Content', /(toHaveAccessibleDescription\(\s*)(['"`])Dont 1 non lu\2/, "$1'Autre texte'");
    source = muter(source, 'Positions', /(['"`])8\1/g, "'9'");
  } catch (e) {
    erreurMutation = (e as Error).message;
    return;
  }
  writeFileSync(fichier, source);
  sortie = mkdtempSync(join(tmpdir(), 'badge-contre-epreuve-'));
  const r = executer('npx', ['ng', 'run', 'poc-ds-isagri:build-storybook', `--config-dir=${COPIE}`, `--output-dir=${sortie}`], 1_200_000);
  if (r.code !== 0) throw new Error(`construction de la copie mutée échouée (code ${r.code}) :\n${r.sortie.slice(-3000)}`);
  serveur = await servirDossier(sortie);
  navigateur = await lancerChrome();
}, 1_500_000);

afterAll(async () => {
  await navigateur?.close();
  await serveur?.fermer();
  rmSync(resolve(RACINE, COPIE), { recursive: true, force: true });
  if (sortie) rmSync(sortie, { recursive: true, force: true });
});

describe.skipIf(!avecChrome)(titre('AC13 : contre-épreuve, les play de Content et de Positions vérifient vraiment'), () => {
  const ouvrir = async (id: string) => {
    expect(erreurMutation, 'mutation du fichier de stories').toBe('');
    if (!navigateur || !serveur) throw new Error('banc de la contre-épreuve non démarré');
    return ouvrirDansBase(navigateur, serveur.url, id);
  };
  const exceptions = (evts: { type: string }[]) => evts.filter((e) => e.type === 'playFunctionThrewException');

  it('AC13 — Content, attendu « Dont 1 non lu » remplacé : playFunctionThrewException est émis', async () => {
    const { evenements } = await ouvrir(STORIES.Content);
    expect(exceptions(evenements), JSON.stringify(evenements).slice(0, 1500)).not.toHaveLength(0);
  }, 180_000);

  it('AC13 — Positions, attendu « 8 » remplacé : playFunctionThrewException est émis', async () => {
    const { evenements } = await ouvrir(STORIES.Positions);
    expect(exceptions(evenements), JSON.stringify(evenements).slice(0, 1500)).not.toHaveLength(0);
  }, 180_000);

  it('AC13 — garde-fou : States, laissée intacte dans la copie, se termine sans exception de play', async () => {
    const { evenements } = await ouvrir(STORIES.States);
    expect(exceptions(evenements)).toHaveLength(0);
    expect(evenements.some((e) => e.type === 'storyFinished')).toBe(true);
  }, 180_000);
});
