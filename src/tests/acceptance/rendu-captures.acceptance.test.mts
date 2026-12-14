// Spec #22, critère 8 : aucun changement visible du rendu.
//
// Ce critère demande deux checkouts (main et la branche), chacun après `npm ci`, le même
// Chrome et aucun serveur sur le port 4300. Il ne peut pas tourner dans un seul checkout :
// ces tests ne font donc que la COMPARAISON, et ne s'exécutent que si les dossiers de
// captures existent (sinon ils sont marqués « skipped » avec la raison).
//
// Préparation (voir la spec, critère 8) :
//   checkout main :     npm ci && npm run a11y -- --console
//                       npm run captures -- --themes=app,azur --schemes=light,dark --routes=accueil,bouton,menu-lateral --out=captures/main
//                       npm run captures -- --themes=app,azur --schemes=light,dark --routes=accueil,bouton,menu-lateral --out=captures/main-bis
//   checkout branche :  npm ci && npm run a11y -- --console
//                       npm run captures -- --themes=app,azur --schemes=light,dark --routes=accueil,bouton,menu-lateral --out=captures/branche
//   copier les trois dossiers dans le `captures/` de ce checkout (ou désigner le dossier
//   parent par CAPTURES_DIR), puis lancer les tests d'acceptation.
//
// Le volet `npm run a11y -- --console` est lancé ici sur le checkout courant si Chrome est
// disponible (CHROME_PATH ou chemins connus de scripts/lib.mjs) et si RUN_A11Y=1 (il démarre
// `ng serve` sur le port 4300). Sur main, il se lance à la main dans l'autre checkout.
//
// Vérification manuelle hors tests : sélecteur de thème ouvert (scripts/captures.mjs
// n'ouvre aucun menu), voir la spec.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RACINE, executer } from './helpers.mts';

const DOSSIER = resolve(RACINE, process.env['CAPTURES_DIR'] ?? 'captures');
const MAIN = resolve(DOSSIER, 'main');
const MAIN_BIS = resolve(DOSSIER, 'main-bis');
const BRANCHE = resolve(DOSSIER, 'branche');

const PAGES = ['accueil', 'bouton', 'menu-lateral'];
const THEMES = ['app', 'azur'];
const MODES = ['light', 'dark'];
const ATTENDUS = PAGES.flatMap((p) => THEMES.flatMap((t) => MODES.map((m) => `${p}-${t}-${m}.png`))).sort();

const capturesPresentes = [MAIN, MAIN_BIS, BRANCHE].every((d) => existsSync(d));

const CHROMES = [
  process.env['CHROME_PATH'],
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].filter((c): c is string => !!c);
const chromeDisponible = CHROMES.some((c) => existsSync(c));

function pngs(dossier: string): string[] {
  return readdirSync(dossier)
    .filter((f) => f.endsWith('.png'))
    .sort();
}

function empreinte(fichier: string): string {
  return createHash('sha256').update(readFileSync(fichier)).digest('hex');
}

function differences(a: string, b: string): string[] {
  return pngs(a).filter((f) => !existsSync(resolve(b, f)) || empreinte(resolve(a, f)) !== empreinte(resolve(b, f)));
}

describe('Spec #22 — rendu inchangé (captures main / branche)', () => {
  it.skipIf(!chromeDisponible || process.env['RUN_A11Y'] !== '1')(
    'AC8 — npm run a11y -- --console sort avec le code 0 sans erreur console (checkout courant ; nécessite Chrome et RUN_A11Y=1)',
    () => {
      const r = executer('npm', ['run', 'a11y', '--', '--console'], 1_800_000);
      expect(r.code, r.sortie).toBe(0);
    },
    1_800_000,
  );

  describe.skipIf(!capturesPresentes)(
    `AC8 — captures (nécessite ${MAIN}, ${MAIN_BIS} et ${BRANCHE})`,
    () => {
      it('AC8 — les dossiers main, main-bis et branche contiennent les mêmes 12 captures <page>-<thème>-<mode>.png', () => {
        expect(pngs(MAIN)).toEqual(ATTENDUS);
        expect(pngs(MAIN_BIS)).toEqual(ATTENDUS);
        expect(pngs(BRANCHE)).toEqual(ATTENDUS);
      });

      it('AC8 — contrôle de déterminisme : deux séries de captures de main sont identiques octet par octet', () => {
        const ecarts = differences(MAIN, MAIN_BIS);
        // Échec = comparaison NON CONCLUANTE (rendu non déterministe) : à signaler dans la PR,
        // sans conclure à une régression ni à son absence.
        expect(ecarts, `rendu non déterministe, comparaison non concluante : ${ecarts.join(', ')}`).toEqual([]);
      });

      it('AC8 — chaque capture de la branche est identique octet par octet (sha256) à son homologue de main', () => {
        expect(differences(MAIN, MAIN_BIS), 'déterminisme non établi : comparaison non concluante').toEqual([]);
        expect(differences(BRANCHE, MAIN)).toEqual([]);
        expect(differences(MAIN, BRANCHE)).toEqual([]);
      });
    },
  );
});
