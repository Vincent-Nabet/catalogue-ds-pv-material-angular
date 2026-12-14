// Outils des tests d'acceptation de la spec #24 (libellé du thème par défaut), exécutés dans Node.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = fileURLToPath(new URL('../../../..', import.meta.url));

/** Libellé par défaut de la spec. */
export const LIBELLE_DEFAUT = 'Design system';
/** Annonce attendue de la spec. */
export const ANNONCE_ATTENDUE = 'Thème « Premier » supprimé. Retour au thème Design system.';
/**
 * Ancienne annonce (attente périmée du test). Écrite en deux morceaux : le critère 7 cherche
 * cette formulation dans tout `src/`, `src/tests/` compris.
 */
export const ANCIENNE_ANNONCE = 'Thème « Premier » supprimé. Retour au thème Design system,' + ' contraste moyen.';

/**
 * Les huit formulations périmées du critère 7, dans l'ordre de la spec. Chacune est coupée par
 * un `§` (retiré à l'exécution) pour que ce fichier ne soit pas lui-même trouvé par la recherche
 * du critère 7, qui porte sur tout `src/`, `src/tests/` compris.
 */
export const FORMULATIONS_PERIMEES: readonly string[] = [
  'Retour au thème Design system,§ contraste moyen',
  '« contraste moyen »§ du design system',
  '| Design system,§ contraste moyen |',
  '« Thème : Design system,§ contraste moyen »',
  'valeurs par défaut :§ `app-medium-contrast`',
  'Thème par défaut :§ `app-medium-contrast`',
  '(`theme-app-medium-contrast`,§ `scheme-light`',
  'Défaut : Design system§ contraste moyen',
].map((f) => f.replace('§', ''));

export interface Execution {
  code: number | null;
  sortie: string;
}

export function sansAnsi(texte: string): string {
  // eslint-disable-next-line no-control-regex
  return texte.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
}

/** Lance une commande à la racine du dépôt ; sortie = stdout + stderr, codes ANSI retirés. */
export function executer(commande: string, args: string[], timeoutMs = 600_000): Execution {
  const r = spawnSync(commande, args, {
    cwd: RACINE,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1', NG_CLI_ANALYTICS: 'false' },
    shell: process.platform === 'win32',
  });
  return { code: r.status, sortie: sansAnsi(`${r.stdout ?? ''}\n${r.stderr ?? ''}`) };
}

/** Lance une ligne de commande shell (pour reproduire à l'identique les commandes de la spec). */
export function shell(ligne: string): Execution {
  return executer('bash', ['-c', ligne]);
}

export function lire(chemin: string): string {
  return readFileSync(resolve(RACINE, chemin), 'utf8');
}

/**
 * Référence de `main` pour les comparaisons « avant/après » : base commune de `origin/main`
 * et de HEAD (surchargeable par `ACCEPTANCE_MAIN_REF`).
 */
export function refMain(): string {
  const env = process.env['ACCEPTANCE_MAIN_REF'];
  if (env) return env;
  const r = spawnSync('git', ['merge-base', 'origin/main', 'HEAD'], { cwd: RACINE, encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error('origin/main introuvable : lancer « git fetch origin main » (ou définir ACCEPTANCE_MAIN_REF).');
  }
  return r.stdout.trim();
}

export function git(args: string[]): Execution {
  const r = spawnSync('git', args, { cwd: RACINE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}
