import { ColorPair } from './color-roles';
import { meetsMinimum } from './contrast';

export type CellStatus = 'ok' | 'echec' | 'sans-seuil' | 'absent';

/** Icône et texte d'un statut : il n'est jamais porté par la couleur seule. */
export const STATUS_VIEW: Record<CellStatus, { icon: string; text: string }> = {
  ok: { icon: 'check_circle', text: 'Conforme' },
  echec: { icon: 'error', text: 'Insuffisant' },
  'sans-seuil': { icon: 'remove_circle', text: 'Décoratif' },
  absent: { icon: 'help', text: 'Indisponible' },
};

/** Statut d'une paire pour un rapport brut (`null` : une des deux couleurs est absente). */
export function pairStatus(ratio: number | null, pair: ColorPair): CellStatus {
  if (ratio === null) {
    return 'absent';
  }
  if (pair.min === null) {
    return 'sans-seuil';
  }
  return meetsMinimum(ratio, pair.min) ? 'ok' : 'echec';
}
