import { moduleMetadata } from '@storybook/angular-vite';
import { MatFabButton, MatMiniFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import preview from '../preview';

/**
 * Surcharges des FAB (`src/styles/material-angular/fab.scss`), thèmes du design system uniquement :
 * forme totalement ronde (cercle, pilule pour `extended`) et couleurs `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (primary = défaut du thème),
 * pour `matFab`, `matFab extended` et `matMiniFab`.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Boutons/FAB',
  component: MatFabButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatFabButton, MatMiniFabButton, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatFabButton.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['variant', 'color', 'state', 'label', 'iconName'] } },
});

const COLORS = ['', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const VARIANTS = ['fab', 'mini', 'extended'] as const;
const STATES = ['enabled', 'disabled', 'disabled (focusable)'] as const;

interface PlaygroundArgs {
  variant: (typeof VARIANTS)[number];
  color: 'primary' | Exclude<(typeof COLORS)[number], ''>;
  state: (typeof STATES)[number];
  label: string;
  iconName: string;
}

/** Morceaux du HTML du FAB : `primary` est le défaut du thème, donc sans classe. `label` n'existe que pour `extended`. */
function playgroundParts({ variant, color, state, label, iconName }: PlaygroundArgs) {
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const attributes = [variant === 'mini' ? 'matMiniFab' : variant === 'extended' ? 'matFab extended' : 'matFab'];
  if (color !== 'primary') attributes.push(`class="${color}"`);
  if (variant !== 'extended') attributes.push(`aria-label="${escape(label)}"`);
  if (state === 'disabled') attributes.push('disabled');
  else if (state === 'disabled (focusable)') attributes.push('disabledInteractive', 'disabled');
  return {
    open: `<button ${attributes.join(' ')}>`,
    icon: `<mat-icon>${escape(iconName)}</mat-icon>`,
    label: variant === 'extended' ? escape(label) : '',
  };
}

/**
 * Variante, couleur, état, libellé et icône en contrôles ; le code d'intégration s'affiche dans « Show code » de la page Docs.
 * Les états survol, appui et focus ne peuvent pas être forcés par Storybook : survoler, cliquer ou tabuler le FAB.
 * Sans le thème « Design system » (barre d'outils), Material applique son rendu par défaut.
 */
export const Playground = meta.story({
  args: { variant: 'fab', color: 'primary', state: 'enabled', label: 'Modifier', iconName: 'edit' } as PlaygroundArgs,
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS, description: 'matFab, matMiniFab ou matFab extended' },
    color: { control: 'select', options: ['primary', ...COLORS.filter(Boolean)], description: 'Classe de couleur (primary : aucune)', table: { category: '' } },
    state: { control: 'inline-radio', options: STATES },
    label: { control: 'text', description: 'Texte du FAB étendu, nom accessible des autres' },
    iconName: { control: 'text', description: 'Nom Material Symbols' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => {
          const { open, icon, label } = playgroundParts(args as PlaygroundArgs);
          return [open, `  ${icon}`, label && `  ${label}`, '</button>'].filter(Boolean).join('\n');
        },
      },
    },
  },
  render: (args) => {
    const { open, icon, label } = playgroundParts(args as unknown as PlaygroundArgs);
    return { template: `${open}${icon}${label}</button>` };
  },
});

/** Une ligne par couleur, une colonne par variante. La première ligne (primary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<button matFab aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matMiniFab aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matFab extended><mat-icon>edit</mat-icon>Modifier</button>
<button matFab class="secondary" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matMiniFab class="secondary" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matFab extended class="secondary"><mat-icon>edit</mat-icon>Modifier</button>
<button matFab class="tertiary" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matMiniFab class="tertiary" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matFab extended class="tertiary"><mat-icon>edit</mat-icon>Modifier</button>
<button matFab class="error" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matMiniFab class="error" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matFab extended class="error"><mat-icon>edit</mat-icon>Modifier</button>
<button matFab class="success" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matMiniFab class="success" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matFab extended class="success"><mat-icon>edit</mat-icon>Modifier</button>
<button matFab class="info" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matMiniFab class="info" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matFab extended class="info"><mat-icon>edit</mat-icon>Modifier</button>
<button matFab class="warning" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matMiniFab class="warning" aria-label="Modifier"><mat-icon>edit</mat-icon></button>
<button matFab extended class="warning"><mat-icon>edit</mat-icon>Modifier</button>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: auto repeat(3, auto); gap: 16px 32px; align-items: center">
        ${COLORS.map((color) => {
          const cls = color ? ` class="${color}"` : '';
          return (
            `<span style="font: var(--mat-sys-label-medium)">${color || 'primary'}</span>` +
            `<span><button matFab${cls} aria-label="Modifier"><mat-icon>edit</mat-icon></button></span>` +
            `<span><button matMiniFab${cls} aria-label="Modifier"><mat-icon>edit</mat-icon></button></span>` +
            `<span><button matFab extended${cls}><mat-icon>edit</mat-icon>Modifier</button></span>`
          );
        }).join('')}
      </div>
    `,
  }),
});
