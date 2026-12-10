import { DOCUMENT } from '@angular/common';
import { DestroyRef, InjectionToken, Provider, Signal, computed, inject, signal } from '@angular/core';

/**
 * Ce que les pages Fondations demandent à l'application hôte au sujet du thème actif. La bibliothèque ne
 * connaît ni `ThemeService` ni la liste des thèmes : l'hôte fournit ce contrat (`FONDATIONS_THEME`), soit avec
 * `provideHtmlClassTheme()` (lecture des classes de `<html>`), soit avec sa propre implémentation.
 */
export interface FondationsTheme {
  /**
   * Change dès que les valeurs CSS lues dans le DOM peuvent avoir changé : thème, mode et, en mode « système »,
   * préférence de couleur du système d'exploitation. À lire dans la phase `read` d'un `afterRenderEffect` : le DOM
   * doit déjà porter le nouveau thème (un `effect` ordinaire lirait l'ancien).
   */
  readonly key: Signal<string>;
  /** Vrai quand le thème courant est un thème du design system (les jetons `--app-*` y sont significatifs). */
  readonly isDesignSystem: Signal<boolean>;
}

export const FONDATIONS_THEME = new InjectionToken<FondationsTheme>('FONDATIONS_THEME');

export function injectThemeKey(): Signal<string> {
  return inject(FONDATIONS_THEME).key;
}

export function injectIsDesignSystem(): Signal<boolean> {
  return inject(FONDATIONS_THEME).isDesignSystem;
}

export interface HtmlClassThemeOptions {
  /** Dit si les classes de `<html>` (`theme-*`, `scheme-*`, `density-*`) désignent un thème du design system. */
  isDesignSystem: (classes: DOMTokenList) => boolean;
}

/**
 * `FONDATIONS_THEME` à partir des classes posées sur `<html>` : le thème est celui que porte le document, sans
 * service d'application. La clé suit chaque changement de classe, et la préférence du système d'exploitation
 * quand la classe `scheme-system` est présente.
 */
export function provideHtmlClassTheme(options: HtmlClassThemeOptions): Provider {
  return {
    provide: FONDATIONS_THEME,
    useFactory: (): FondationsTheme => {
      const document = inject(DOCUMENT);
      const root = document.documentElement;
      const classes = signal(root.className);

      const observer = new MutationObserver(() => classes.set(root.className));
      observer.observe(root, { attributes: true, attributeFilter: ['class'] });

      const query = document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
      const systemDark = signal(query?.matches ?? false);
      const listener = (event: MediaQueryListEvent) => systemDark.set(event.matches);
      query?.addEventListener('change', listener);

      inject(DestroyRef).onDestroy(() => {
        observer.disconnect();
        query?.removeEventListener('change', listener);
      });

      return {
        key: computed(() => {
          const current = classes();
          return current.includes('scheme-system') ? `${current}|${systemDark()}` : current;
        }),
        isDesignSystem: computed(() => {
          classes();
          return options.isDesignSystem(root.classList);
        }),
      };
    },
  };
}
