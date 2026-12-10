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
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatButton, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatButton.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['style', 'color', 'size', 'state', 'icon', 'label', 'iconName'] } },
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
 * Tous les axes en contrôles : style, couleur, taille, état, icône. Le code d'intégration s'affiche dans « Show code » de la page Docs.
 * Les états survol, appui et focus ne peuvent pas être forcés par Storybook : survoler, cliquer ou tabuler le bouton.
 * Sans le thème « Design system » (barre d'outils), Material applique son rendu par défaut.
 */
export const Playground = meta.story({
  args: { style: 'filled', color: 'primary', size: 'medium', state: 'enabled', icon: true, label: 'Label', iconName: 'star' } as PlaygroundArgs,
  argTypes: {
    style: { control: 'select', options: STYLES, description: 'Valeur de matButton' },
    color: { control: 'select', options: ['primary', ...COLORS.filter(Boolean)], description: 'Classe de couleur (primary : aucune)', table: { category: '' } },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'], description: 'Classe de taille (medium : aucune)' },
    state: { control: 'inline-radio', options: STATES },
    icon: { control: 'boolean' },
    label: { control: 'text' },
    iconName: { control: 'text', description: 'Nom Material Symbols' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => {
          const { open, icon, label } = playgroundParts(args as PlaygroundArgs);
          return [open, icon && `  ${icon}`, `  ${label}`, '</button>'].filter(Boolean).join('\n');
        },
      },
    },
  },
  render: (args) => {
    const { open, icon, label } = playgroundParts(args as unknown as PlaygroundArgs);
    return { template: `${open}${icon}${label}</button>` };
  },
});

/** Une ligne par couleur, une colonne par style. La première ligne (primary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- matButton : text | filled | tonal | elevated | outlined -->
<button matButton="filled">primary</button>
<button matButton="filled" class="secondary">secondary</button>
<button matButton="filled" class="tertiary">tertiary</button>
<button matButton="filled" class="error">error</button>
<button matButton="filled" class="success">success</button>
<button matButton="filled" class="info">info</button>
<button matButton="filled" class="warning">warning</button>`,
      },
    },
  },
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
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis SIZES) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur SIZES.
        code: `<!-- matButton : text | filled | tonal | elevated | outlined -->
<button matButton="filled" class="small"><mat-icon>star</mat-icon>small</button>
<button matButton="filled"><mat-icon>star</mat-icon>medium</button>
<button matButton="filled" class="large"><mat-icon>star</mat-icon>large</button>`,
      },
    },
  },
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
