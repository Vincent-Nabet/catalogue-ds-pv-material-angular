// Tools for the acceptance tests of spec #31 (project skill `/issue-stories`), run in Node.
// They apply the « Définitions communes » of the spec literally.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { RACINE } from '../helpers.mts';

export const DOSSIER = '.claude/skills/issue-stories/';
export const SKILL_MD = `${DOSSIER}SKILL.md`;
export const MODELE_MD = `${DOSSIER}modele-issue.md`;

/** Reads a file of the repository as UTF-8; fails with an explicit message when it is missing. */
export function lireFichier(chemin: string): string {
  const absolu = resolve(RACINE, chemin);
  if (!existsSync(absolu)) throw new Error(`${chemin} introuvable`);
  return readFileSync(absolu, 'utf8');
}

/** Text of SKILL (raw, UTF-8). */
export const skill = (): string => lireFichier(SKILL_MD);
/** Text of MODÈLE (raw, UTF-8). */
export const modele = (): string => lireFichier(MODELE_MD);

/** Normalises the typographic apostrophe `’` to `'` (French text searches). */
export function normaliser(texte: string): string {
  return texte.replace(/’/g, "'");
}

/** Lines of a text (LF or CRLF), without the empty line after a final newline. */
export function lignes(texte: string): string[] {
  const l = texte.split(/\r?\n/);
  if (l.length > 0 && l[l.length - 1] === '') l.pop();
  return l;
}

const TITRE = /^(#{1,6}) /;

export interface Titre {
  /** Index of the line in the file. */
  ligne: number;
  niveau: number;
  texte: string;
}

/** Headings: lines that start with 1 to 6 `#` followed by a space. */
export function titres(texte: string): Titre[] {
  const resultat: Titre[] = [];
  lignes(texte).forEach((l, i) => {
    const m = TITRE.exec(l);
    if (m) resultat.push({ ligne: i, niveau: m[1].length, texte: l });
  });
  return resultat;
}

/**
 * Section « X »: from the first heading containing X (case ignored) to the next heading of
 * equal or higher level (or the end of the file). Empty string when no heading contains X.
 */
export function section(texte: string, x: string): string {
  const l = lignes(texte);
  const t = titres(texte);
  const cible = x.toLowerCase();
  const debut = t.findIndex((h) => h.texte.toLowerCase().includes(cible));
  if (debut < 0) return '';
  const suivant = t.slice(debut + 1).find((h) => h.niveau <= t[debut].niveau);
  return l.slice(t[debut].ligne, suivant ? suivant.ligne : undefined).join('\n');
}

export interface EnTete {
  /** Header lines (between line 1 `---` and the next `---`). */
  entete: string[];
  /** Rest of the file. */
  corps: string;
}

/** Splits SKILL into header and body; throws when line 1 is not `---` or the header is not closed. */
export function enTete(texte: string): EnTete {
  const l = lignes(texte);
  if (l[0] !== '---') throw new Error(`ligne 1 de ${SKILL_MD} : « ${l[0] ?? ''} » au lieu de « --- »`);
  const fin = l.findIndex((ligne, i) => i > 0 && ligne === '---');
  if (fin < 0) throw new Error(`${SKILL_MD} : en-tête YAML non fermé (pas de seconde ligne « --- »)`);
  return { entete: l.slice(1, fin), corps: l.slice(fin + 1).join('\n') };
}
