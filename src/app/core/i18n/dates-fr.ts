import { Provider } from '@angular/core';
import { MAT_DATE_FNS_FORMATS, provideDateFnsAdapter } from '@angular/material-date-fns-adapter';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { fr } from 'date-fns/locale';

/** Nom accessible d'un jour en toutes lettres (« 15 octobre 2026 »), au lieu de « 15 oct. 2026 » par défaut. */
const FORMATS = { ...MAT_DATE_FNS_FORMATS, display: { ...MAT_DATE_FNS_FORMATS.display, dateA11yLabel: 'PPP' } };

/**
 * Dates en français pour les sélecteurs de date et d'heure, à déclarer dans les `providers` de la page (hors bundle initial).
 * L'adaptateur natif de Material ne lit pas la saisie `JJ/MM/AAAA` : on utilise l'adaptateur officiel date-fns.
 */
export const DATES_FR: Provider[] = [provideDateFnsAdapter(FORMATS), { provide: MAT_DATE_LOCALE, useValue: fr }];
