import { DESIGN_SYSTEM_FAMILIES } from '../src/styles/themes-app/families';

/**
 * Thèmes, modes et densités de la barre d'outils. Storybook ne dépend du site que par ses feuilles de styles :
 * les familles du design system viennent du `families.ts` généré avec elles (`src/styles/themes-app/`), et les
 * classes `theme-*`, `scheme-*`, `density-*` posées sur `<html>` sont celles que ces feuilles attendent.
 */
export interface Choix {
  id: string;
  label: string;
}

/** Palettes Angular Material de `src/styles.scss` (classe `theme-<id>`). */
const PALETTES_MATERIAL: readonly Choix[] = [
  { id: 'azur', label: 'Azur' },
  { id: 'violet', label: 'Violet' },
  { id: 'rose', label: 'Rose' },
  { id: 'vert', label: 'Vert' },
  { id: 'orange', label: 'Orange' },
  { id: 'cyan', label: 'Cyan' },
];

const FAMILLES_DESIGN_SYSTEM: readonly Choix[] = DESIGN_SYSTEM_FAMILIES.map((famille) => ({
  id: famille.id,
  label: famille.isDefault ? 'Design system' : `Design system, ${famille.label.toLowerCase()}`,
}));

export const THEMES: readonly Choix[] = [...FAMILLES_DESIGN_SYSTEM, ...PALETTES_MATERIAL];
export const DEFAULT_THEME_ID = (DESIGN_SYSTEM_FAMILIES.find((f) => f.id === 'app') ?? DESIGN_SYSTEM_FAMILIES[0]).id;

export const SCHEMES: readonly Choix[] = [
  { id: 'light', label: 'Clair' },
  { id: 'dark', label: 'Sombre' },
  { id: 'system', label: 'Système' },
];

export const DENSITIES: readonly number[] = [0, 1, 2, 3, 4];

/** Vrai quand les classes de `<html>` désignent une famille du design system. */
export const estDesignSystem = (classes: DOMTokenList): boolean =>
  DESIGN_SYSTEM_FAMILIES.some((famille) => classes.contains(`theme-${famille.id}`));
