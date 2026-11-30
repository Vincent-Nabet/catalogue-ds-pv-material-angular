import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

const meta: Meta = {
  title: 'Composants/Bouton',
  decorators: [moduleMetadata({ imports: [MatButton, MatIcon] })],
  parameters: { layout: 'centered' },
};
export default meta;

/** Préfixe des classes du design system : doit être celui de `$prefixe` dans `src/styles/material-angular/button.scss`. */
const PREFIX = 'app';

/** Axes de la maquette Figma « Button 2 » (voir `src/styles/material-angular/button.scss`). */
const TYPES = ['Primary', 'Secondary', 'Tertiary', 'Tertiary Light', 'Delete'] as const;
const SIZES = ['Small', 'Medium', 'Large'] as const;
const STATES = ['Enabled', 'Disabled', 'Disabled (focusable)'] as const;
type FigmaType = (typeof TYPES)[number];
type FigmaSize = (typeof SIZES)[number];
type FigmaState = (typeof STATES)[number];

/** Variante Material (attribut `matButton`, écrit en dur : les sélecteurs du design system en dépendent) et classe du type. */
const TYPE_MARKUP: Record<FigmaType, { variant: 'filled' | 'tonal'; className: string }> = {
  Primary: { variant: 'filled', className: '' },
  Secondary: { variant: 'tonal', className: '' },
  Tertiary: { variant: 'filled', className: `${PREFIX}-button-tertiary` },
  'Tertiary Light': { variant: 'tonal', className: `${PREFIX}-button-tertiary-light` },
  Delete: { variant: 'filled', className: `${PREFIX}-button-delete` },
};
/** Medium est la taille par défaut du design system : aucune classe. */
const SIZE_CLASS: Record<FigmaSize, string> = { Small: `${PREFIX}-button-small`, Medium: '', Large: `${PREFIX}-button-large` };
/** Figma ne définit « Outline » que pour ces types. */
const OUTLINE_TYPES: readonly FigmaType[] = ['Primary', 'Tertiary', 'Delete'];

interface ButtonArgs {
  type: FigmaType;
  size: FigmaSize;
  state: FigmaState;
  icon: boolean;
  outline: boolean;
  label: string;
  iconName: string;
}

/** Morceaux du HTML d'un bouton selon les axes Figma. `label` et `iconName` sont du texte brut : échappés ici. */
function buttonParts({ type, size, state, icon, outline, label, iconName }: ButtonArgs) {
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const { variant, className } = TYPE_MARKUP[type];
  const classes = [className, SIZE_CLASS[size], outline && OUTLINE_TYPES.includes(type) ? `${PREFIX}-button-outline` : '']
    .filter(Boolean)
    .join(' ');
  const disabled = state === 'Disabled' ? ' disabled' : state === 'Disabled (focusable)' ? ' disabledInteractive disabled' : '';
  return {
    open: `<button matButton="${variant}"${classes ? ` class="${classes}"` : ''}${disabled}>`,
    icon: icon ? `<mat-icon>${escape(iconName)}</mat-icon>` : '',
    label: escape(label),
  };
}

/** HTML d'un bouton selon les axes Figma. */
function buttonHtml(args: ButtonArgs): string {
  const { open, icon, label } = buttonParts(args);
  return `${open}${icon}${label}</button>`;
}

/** Code d'intégration (template Angular) du même bouton, indenté pour être copié. */
function buttonCode(args: ButtonArgs): string {
  const { open, icon, label } = buttonParts(args);
  return [open, icon && `  ${icon}`, `  ${label}`, '</button>'].filter(Boolean).join('\n');
}

/**
 * Tous les axes de Figma « Button 2 » en contrôles. Les états Hovered, Pressed et Focused ne peuvent pas être
 * forcés par Storybook : survoler, cliquer ou tabuler le bouton pour les voir.
 * « Outline » n'existe pas dans Figma pour Secondary et Tertiary Light (sans effet).
 * Sans le thème « Design system » (barre d'outils), Material applique son rendu par défaut.
 */
export const Playground: StoryObj<ButtonArgs> = {
  args: { type: 'Primary', size: 'Large', state: 'Enabled', icon: true, outline: false, label: 'Label', iconName: 'star' },
  argTypes: {
    type: { control: 'select', options: TYPES, description: 'Figma : Type' },
    size: { control: 'inline-radio', options: SIZES, description: 'Figma : Size (32 / 40 par défaut / 48 px)' },
    state: { control: 'inline-radio', options: STATES, description: 'Figma : State (Disabled)' },
    icon: { control: 'boolean', description: 'Figma : Icon (Leading / None)' },
    outline: { control: 'boolean', description: 'Figma : Outline (Leading / None)' },
    label: { control: 'text', description: 'Figma : Text Label' },
    iconName: { control: 'text', description: 'Figma : Leading icon (nom Material Symbols)' },
  },
  render: (args) => ({
    props: { code: buttonCode(args) },
    template: `
      <div style="display: grid; gap: 24px; justify-items: center; min-width: 360px">
        ${buttonHtml(args)}
        <pre style="justify-self: stretch; margin: 0; padding: 12px 16px; overflow: auto; border-radius: var(--mat-sys-corner-small); background: var(--mat-sys-surface-container); color: var(--mat-sys-on-surface); font: 13px/1.5 ui-monospace, Consolas, monospace"><code>{{ code }}</code></pre>
      </div>
    `,
  }),
};

/** Vue d'ensemble : chaque type en Large, au repos, avec contour, désactivé, puis Medium et Small. */
export const TousLesTypes: Story = {
  render: () => {
    const base = { state: 'Enabled', icon: true, outline: false, label: 'Label', iconName: 'star' } as const;
    const rows = TYPES.map((type) => {
      const cells = [
        { size: 'Large' as const },
        { size: 'Large' as const, outline: true },
        { size: 'Large' as const, state: 'Disabled' as const },
        { size: 'Medium' as const },
        { size: 'Small' as const },
      ].map((cell) => buttonHtml({ ...base, type, ...cell }));
      return `<span style="font: var(--mat-sys-label-medium)">${type}</span>${cells.map((c) => `<span>${c}</span>`).join('')}`;
    });
    const headers = ['Type', 'Large', 'Large + contour', 'Large désactivé', 'Medium', 'Small']
      .map((h) => `<strong style="font: var(--mat-sys-label-medium)">${h}</strong>`)
      .join('');
    return {
      template: `<div style="display: grid; grid-template-columns: repeat(6, auto); gap: 16px 24px; align-items: center">${headers}${rows.join('')}</div>`,
    };
  },
};

type Story = StoryObj;

export const Variantes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 16px; flex-wrap: wrap">
        <button matButton>Texte</button>
        <button matButton="elevated">Élevé</button>
        <button matButton="filled">Rempli</button>
        <button matButton="tonal">Tonal</button>
        <button matButton="outlined">Contour</button>
      </div>
    `,
  }),
};

export const Desactive: Story = {
  render: () => ({
    template: `<button matButton="filled" disabled>Désactivé</button>`,
  }),
};

/**
 * Figma « Button 2 », Type=Primary : au survol, le fond passe de `primary` à `inverse-primary`
 * (surcharge dans `src/styles/material-angular/button.scss`, thèmes du design system uniquement).
 * Combinaisons Icon (Leading / None) et État désactivé de la maquette ; survoler un bouton pour voir le changement.
 */
export const PrimaireSurvol: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
        <button matButton="filled"><mat-icon>star</mat-icon>Avec icône</button>
        <button matButton="filled">Sans icône</button>
        <button matButton="filled" disabled>Désactivé</button>
        <button matButton="filled" disabledInteractive disabled>Désactivé focalisable</button>
      </div>
    `,
  }),
};

/**
 * Garde-fou : une surcharge de jetons hors couche (classe de page, rôle de couleur) garde la main
 * sur la surcharge du design system, y compris au survol.
 */
export const PrimaireSurchargeLocale: Story = {
  render: () => ({
    styles: [
      `.perso { --mat-button-filled-container-color: crimson; --mat-button-filled-label-text-color: white; --mat-button-filled-state-layer-color: white; }`,
    ],
    template: `<button matButton="filled" class="perso">Surcharge locale</button>`,
  }),
};
