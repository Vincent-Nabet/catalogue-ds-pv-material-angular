import { moduleMetadata } from '@storybook/angular-vite';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import preview from '../preview';

/**
 * Surcharges du bouton icône (`src/styles/material-angular/icon-button.scss`), thèmes du design system uniquement :
 * couleurs `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (primary = défaut du thème) et
 * tailles `small` (32 px, icône 18 px), `large` (56 px, icône 32 px) ; medium (40 px, icône 24 px) = défaut de Material.
 * Un bouton icône n'a pas de libellé visible : `aria-label` est obligatoire.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Boutons/Bouton icône',
  component: MatIconButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatIconButton, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatIconButton.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['color', 'size', 'state', 'iconName', 'ariaLabel'] } },
});

const COLORS = ['', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const SIZES = ['small', '', 'large'] as const;

const label = (value: string, fallback: string) => value || fallback;

const STATES = ['enabled', 'disabled', 'disabled (focusable)'] as const;

interface PlaygroundArgs {
  color: 'primary' | Exclude<(typeof COLORS)[number], ''>;
  size: 'small' | 'medium' | 'large';
  state: (typeof STATES)[number];
  iconName: string;
  ariaLabel: string;
}

/** HTML du bouton icône : `primary` et `medium` sont les défauts du thème, donc sans classe. */
function playgroundHtml({ color, size, state, iconName, ariaLabel }: PlaygroundArgs) {
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const classes = [color === 'primary' ? '' : color, size === 'medium' ? '' : size].filter(Boolean).join(' ');
  const disabled = state === 'disabled' ? ' disabled' : state === 'disabled (focusable)' ? ' disabledInteractive disabled' : '';
  return {
    open: `<button matIconButton${classes ? ` class="${classes}"` : ''} aria-label="${escape(ariaLabel)}"${disabled}>`,
    icon: `<mat-icon>${escape(iconName)}</mat-icon>`,
  };
}

/**
 * Couleur, taille, état et icône en contrôles ; le code d'intégration s'affiche dans « Show code » de la page Docs.
 * Les états survol, appui et focus ne peuvent pas être forcés par Storybook : survoler, cliquer ou tabuler le bouton.
 * Sans le thème « Design system » (barre d'outils), Material applique son rendu par défaut.
 */
export const Playground = meta.story({
  args: { color: 'primary', size: 'medium', state: 'enabled', iconName: 'favorite', ariaLabel: 'Favori' } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: ['primary', ...COLORS.filter(Boolean)], description: 'Classe de couleur (primary : aucune)', table: { category: '' } },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'], description: 'Classe de taille (medium : aucune)' },
    state: { control: 'inline-radio', options: STATES },
    iconName: { control: 'text', description: 'Nom Material Symbols' },
    ariaLabel: { control: 'text', description: 'Nom accessible du bouton (action, pas le nom de l’icône)' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => {
          const { open, icon } = playgroundHtml(args as PlaygroundArgs);
          return [open, `  ${icon}`, '</button>'].join('\n');
        },
      },
    },
  },
  render: (args) => {
    const { open, icon } = playgroundHtml(args as unknown as PlaygroundArgs);
    return { template: `${open}${icon}</button>` };
  },
});

/** Une ligne par couleur, en état normal et désactivé. La première ligne (primary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<button matIconButton aria-label="Favori primary"><mat-icon>favorite</mat-icon></button>
<button matIconButton class="secondary" aria-label="Favori secondary"><mat-icon>favorite</mat-icon></button>
<button matIconButton class="tertiary" aria-label="Favori tertiary"><mat-icon>favorite</mat-icon></button>
<button matIconButton class="error" aria-label="Favori error"><mat-icon>favorite</mat-icon></button>
<button matIconButton class="success" aria-label="Favori success"><mat-icon>favorite</mat-icon></button>
<button matIconButton class="info" aria-label="Favori info"><mat-icon>favorite</mat-icon></button>
<button matIconButton class="warning" aria-label="Favori warning"><mat-icon>favorite</mat-icon></button>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: auto repeat(2, auto); gap: 16px 32px; align-items: center">
        ${COLORS.map((color) => {
          const cls = color ? ` class="${color}"` : '';
          const name = label(color, 'primary');
          return (
            `<span style="font: var(--mat-sys-label-medium)">${name}</span>` +
            `<span><button matIconButton${cls} aria-label="Favori ${name}"><mat-icon>favorite</mat-icon></button></span>` +
            `<span><button matIconButton${cls} aria-label="Favori ${name} désactivé" disabled><mat-icon>favorite</mat-icon></button></span>`
          );
        }).join('')}
      </div>
    `,
  }),
});

/** Une ligne par taille. La taille medium n'a aucune classe. */
export const Sizes = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis SIZES) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur SIZES.
        code: `<button matIconButton class="small" aria-label="Favori small"><mat-icon>favorite</mat-icon></button>
<button matIconButton aria-label="Favori medium"><mat-icon>favorite</mat-icon></button>
<button matIconButton class="large" aria-label="Favori large"><mat-icon>favorite</mat-icon></button>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: auto auto; gap: 16px 32px; align-items: center">
        ${SIZES.map((size) => {
          const name = label(size, 'medium');
          return (
            `<span style="font: var(--mat-sys-label-medium)">${name}</span>` +
            `<span><button matIconButton${size ? ` class="${size}"` : ''} aria-label="Favori ${name}"><mat-icon>favorite</mat-icon></button></span>`
          );
        }).join('')}
      </div>
    `,
  }),
});

/** Couleur et taille se combinent ; les états désactivés restent ceux de Material. */
export const ColorAndSize = meta.story({
  render: () => ({
    template: `
      <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center">
        <button matIconButton class="error large" aria-label="Supprimer"><mat-icon>delete</mat-icon></button>
        <button matIconButton class="success small" aria-label="Valider"><mat-icon>check</mat-icon></button>
        <button matIconButton class="warning" aria-label="Attention"><mat-icon>warning</mat-icon></button>
        <button matIconButton class="info" aria-label="Information" disabled><mat-icon>info</mat-icon></button>
        <button matIconButton class="info" aria-label="Information focalisable" disabledInteractive disabled><mat-icon>info</mat-icon></button>
      </div>
    `,
  }),
});
