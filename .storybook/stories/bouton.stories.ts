import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import preview from '../preview';

/**
 * Surcharges simplifiées du bouton (`src/styles/material-angular/button.scss`), thèmes du design system uniquement :
 * couleurs `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (primary = défaut du thème) et
 * tailles `small`, `large` (medium = défaut), sur les 5 styles de `matButton`.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Boutons/Bouton',
  component: MatButton,
  decorators: [moduleMetadata({ imports: [MatButton, MatIcon] })],
  parameters: { layout: 'centered' },
});

const STYLES = ['text', 'filled', 'tonal', 'elevated', 'outlined'] as const;
const COLORS = ['', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const SIZES = ['small', '', 'large'] as const;

const label = (value: string, fallback: string) => value || fallback;

const STATES = ['enabled', 'disabled', 'disabled (focusable)'] as const;

interface PlaygroundArgs {
  style: (typeof STYLES)[number];
  color: 'primary' | Exclude<(typeof COLORS)[number], ''>;
  size: 'small' | 'medium' | 'large';
  state: (typeof STATES)[number];
  icon: boolean;
  label: string;
  iconName: string;
}

/** Morceaux du HTML du bouton : `primary` et `medium` sont les défauts du thème, donc sans classe. */
function playgroundParts({ style, color, size, state, icon, label, iconName }: PlaygroundArgs) {
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const classes = [color === 'primary' ? '' : color, size === 'medium' ? '' : size].filter(Boolean).join(' ');
  const disabled = state === 'disabled' ? ' disabled' : state === 'disabled (focusable)' ? ' disabledInteractive disabled' : '';
  return {
    open: `<button matButton="${style}"${classes ? ` class="${classes}"` : ''}${disabled}>`,
    icon: icon ? `<mat-icon>${escape(iconName)}</mat-icon>` : '',
    label: escape(label),
  };
}

/**
 * Tous les axes en contrôles : style, couleur, taille, état, icône. Le code d'intégration du bouton s'affiche dessous.
 * Les états survol, appui et focus ne peuvent pas être forcés par Storybook : survoler, cliquer ou tabuler le bouton.
 * Sans le thème « Design system » (barre d'outils), Material applique son rendu par défaut.
 */
export const Playground = meta.story({
  args: { style: 'filled', color: 'primary', size: 'medium', state: 'enabled', icon: true, label: 'Label', iconName: 'star' } as PlaygroundArgs,
  argTypes: {
    style: { control: 'select', options: STYLES, description: 'Valeur de matButton' },
    color: { control: 'select', options: ['primary', ...COLORS.filter(Boolean)], description: 'Classe de couleur (primary : aucune)' },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'], description: 'Classe de taille (medium : aucune)' },
    state: { control: 'inline-radio', options: STATES },
    icon: { control: 'boolean' },
    label: { control: 'text' },
    iconName: { control: 'text', description: 'Nom Material Symbols' },
  },
  render: (args) => {
    const { open, icon, label } = playgroundParts(args as unknown as PlaygroundArgs);
    return {
      props: { code: [open, icon && `  ${icon}`, `  ${label}`, '</button>'].filter(Boolean).join('\n') },
      template: `
        <div style="display: grid; gap: 24px; justify-items: center; min-width: 360px">
          ${open}${icon}${label}</button>
          <pre style="justify-self: stretch; margin: 0; padding: 12px 16px; overflow: auto; border-radius: var(--mat-sys-corner-small); background: var(--mat-sys-surface-container); color: var(--mat-sys-on-surface); font: 13px/1.5 ui-monospace, Consolas, monospace"><code>{{ code }}</code></pre>
        </div>
      `,
    };
  },
});

/** Une ligne par couleur, une colonne par style. La première ligne (primary) n'a aucune classe. */
export const Colors = meta.story({
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: auto repeat(5, auto); gap: 16px 24px; align-items: center">
        ${COLORS.map(
          (color) =>
            `<span style="font: var(--mat-sys-label-medium)">${label(color, 'primary')}</span>` +
            STYLES.map((style) => `<span><button matButton="${style}"${color ? ` class="${color}"` : ''}>${style}</button></span>`).join(''),
        ).join('')}
      </div>
    `,
  }),
});

/** Une ligne par taille, une colonne par style, avec icône. La taille medium n'a aucune classe. */
export const Sizes = meta.story({
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: auto repeat(5, auto); gap: 16px 24px; align-items: center">
        ${SIZES.map(
          (size) =>
            `<span style="font: var(--mat-sys-label-medium)">${label(size, 'medium')}</span>` +
            STYLES.map(
              (style) =>
                `<span><button matButton="${style}"${size ? ` class="${size}"` : ''}><mat-icon>star</mat-icon>${style}</button></span>`,
            ).join(''),
        ).join('')}
      </div>
    `,
  }),
});

/** Couleur et taille se combinent ; les états désactivés restent ceux de Material. */
export const ColorAndSize = meta.story({
  render: () => ({
    template: `
      <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
        <button matButton="filled" class="error large"><mat-icon>delete</mat-icon>Supprimer</button>
        <button matButton="tonal" class="success small"><mat-icon>check</mat-icon>Valider</button>
        <button matButton="outlined" class="warning">Attention</button>
        <button matButton="filled" class="info" disabled>Désactivé</button>
        <button matButton="filled" class="info" disabledInteractive disabled>Désactivé focalisable</button>
      </div>
    `,
  }),
});
