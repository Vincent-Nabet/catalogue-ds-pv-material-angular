import { createElement, useEffect, useState, type CSSProperties, type ComponentProps } from 'react';
import { DocsContainer } from '@storybook/addon-docs/blocks';
import { themes } from 'storybook/theming';

/**
 * Mode sombre actif d'après `<html>` : `appliquerTheme()` (preview.ts) y pose la classe `scheme-*` choisie dans
 * la barre d'outils, comme `ThemeService` dans le catalogue.
 */
const estSombre = (): boolean => document.documentElement.classList.contains('scheme-dark');

/**
 * Tag à poser dans les `tags` de la meta d'un fichier de stories écrit « sur le catalogue uniquement »
 * (voir `.claude/skills/issue-stories/SKILL.md`) : la page Docs affiche alors la bannière, et la retire dès que le tag est retiré.
 */
const TAG_NON_COMPARE = 'non-compare-figma';

/** Bannière : jetons `--mat-sys-*` seuls, pour suivre le thème et le mode de la barre d'outils sans état React. */
const STYLE_BANNIERE: CSSProperties = {
  boxSizing: 'border-box',
  margin: '0 0 24px',
  padding: '12px 16px',
  border: '1px solid var(--mat-sys-outline)',
  borderRadius: 'var(--mat-sys-corner-small)',
  background: 'var(--mat-sys-secondary-container)',
  color: 'var(--mat-sys-on-secondary-container)',
  font: 'var(--mat-sys-body-medium)',
};

/**
 * Vrai si la meta du fichier de stories de la page Docs porte le tag. On lit `preparedMeta.tags`, la liste résolue
 * par Storybook (les négations `!tag` sont appliquées), et non `csfFile.meta.tags`, la liste brute. Les tags d'une
 * story seule ne comptent pas : la page Docs porte ceux de la meta. Une page sans fichier de stories attaché
 * (l'Introduction, MDX non attaché) fait lever `resolveOf('meta')` : c'est « pas de tag ».
 */
function metaNonComparee(context: ComponentProps<typeof DocsContainer>['context']): boolean {
  try {
    const resolu = context.resolveOf('meta', ['meta']);
    return resolu.preparedMeta.tags?.includes(TAG_NON_COMPARE) ?? false;
  } catch {
    return false;
  }
}

/** Bannière « Non comparé à Figma », rendue en tête de la page Docs, au-dessus du titre. */
function BanniereNonComparee() {
  return createElement(
    'div',
    { role: 'note', style: STYLE_BANNIERE },
    createElement('strong', null, 'Non comparé à Figma.'),
    " Ce composant reprend la page du catalogue ; ses tailles, formes et couleurs n'ont pas été vérifiées contre la maquette Figma.",
  );
}

/**
 * Conteneur de la page Docs : le thème de Storybook (fond de la page, blocs « Show code », tableau de contrôles)
 * suit le mode clair/sombre de la barre d'outils. Sans lui, la page Docs reste en thème clair alors que les
 * scénarios s'affichent en sombre. Le thème est relu à chaque changement de classe sur `<html>` (changement de
 * mode, ou rendu d'un scénario qui l'applique après le montage du conteneur). Il ajoute aussi la bannière
 * « Non comparé à Figma » avant le contenu quand la meta porte le tag `non-compare-figma`.
 */
export function DocsContainerTheme(props: ComponentProps<typeof DocsContainer>) {
  const [sombre, setSombre] = useState(estSombre);

  useEffect(() => {
    const observateur = new MutationObserver(() => setSombre(estSombre()));
    observateur.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    setSombre(estSombre());
    return () => observateur.disconnect();
  }, []);

  return createElement(
    DocsContainer,
    { ...props, theme: sombre ? themes.dark : themes.light },
    metaNonComparee(props.context) ? createElement(BanniereNonComparee) : null,
    props.children,
  );
}
