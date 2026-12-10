import { DOCUMENT } from '@angular/common';
import { DestroyRef, computed, inject, signal } from '@angular/core';
import { type FondationsTheme } from '@isagri/catalogue-fondations';
import { ThemeService } from './theme.service';

/**
 * Thème actif tel que le voient les pages Fondations (`@isagri/catalogue-fondations`) : lu dans `ThemeService`.
 * La clé change dès que les valeurs CSS lues dans le DOM peuvent avoir changé : thème, mode et, en mode
 * « système », préférence de couleur du système d'exploitation. `ThemeService` pose les classes de `<html>` dans un
 * effet racine : la clé est à lire dans la phase `read` d'un `afterRenderEffect`, quand le DOM est à jour.
 */
export function fondationsTheme(): FondationsTheme {
  const service = inject(ThemeService);
  const query = inject(DOCUMENT).defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  const systemDark = signal(query?.matches ?? false);

  if (query) {
    const listener = (event: MediaQueryListEvent) => systemDark.set(event.matches);
    query.addEventListener('change', listener);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', listener));
  }

  return {
    key: computed(() => {
      const scheme = service.scheme();
      return `${service.theme()}|${scheme}|${scheme === 'system' ? systemDark() : ''}`;
    }),
    isDesignSystem: computed(() => ['design-system', 'imported'].includes(service.themeCourant().group)),
  };
}
