import { createElement, useEffect, useState, type ComponentProps } from 'react';
import { DocsContainer } from '@storybook/addon-docs/blocks';
import { themes } from 'storybook/theming';

/**
 * Mode sombre actif d'après `<html>` : `appliquerTheme()` (preview.ts) y pose la classe `scheme-*` choisie dans
 * la barre d'outils, comme `ThemeService` dans le catalogue.
 */
const estSombre = (): boolean => document.documentElement.classList.contains('scheme-dark');

/**
 * Conteneur de la page Docs : le thème de Storybook (fond de la page, blocs « Show code », tableau de contrôles)
 * suit le mode clair/sombre de la barre d'outils. Sans lui, la page Docs reste en thème clair alors que les
 * scénarios s'affichent en sombre. Le thème est relu à chaque changement de classe sur `<html>` (changement de
 * mode, ou rendu d'un scénario qui l'applique après le montage du conteneur).
 */
export function DocsContainerTheme(props: ComponentProps<typeof DocsContainer>) {
  const [sombre, setSombre] = useState(estSombre);

  useEffect(() => {
    const observateur = new MutationObserver(() => setSombre(estSombre()));
    observateur.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    setSombre(estSombre());
    return () => observateur.disconnect();
  }, []);

  return createElement(DocsContainer, { ...props, theme: sombre ? themes.dark : themes.light });
}
