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
  decorators: [moduleMetadata({ imports: [MatFabButton, MatMiniFabButton, MatIcon] })],
  parameters: { layout: 'centered' },
});

const COLORS = ['', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const VARIANTS = ['fab', 'mini', 'extended'] as const;

interface PlaygroundArgs {
  variant: (typeof VARIANTS)[number];
  color: 'primary' | Exclude<(typeof COLORS)[number], ''>;
  label: string;
  iconName: string;
}

/** Morceaux du HTML du FAB : `primary` est le défaut du thème, donc sans classe. `label` n'existe que pour `extended`. */
function playgroundParts({ variant, color, label, iconName }: PlaygroundArgs) {
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const attributes = [variant === 'mini' ? 'matMiniFab' : variant === 'extended' ? 'matFab extended' : 'matFab'];
  if (color !== 'primary') attributes.push(`class="${color}"`);
  if (variant !== 'extended') attributes.push(`aria-label="${escape(label)}"`);
  return {
    open: `<button ${attributes.join(' ')}>`,
    icon: `<mat-icon>${escape(iconName)}</mat-icon>`,
    label: variant === 'extended' ? escape(label) : '',
  };
}

/**
 * Variante, couleur, libellé et icône en contrôles ; le code d'intégration s'affiche dessous.
 * Sans le thème « Design system » (barre d'outils), Material applique son rendu par défaut.
 */
export const Playground = meta.story({
  args: { variant: 'fab', color: 'primary', label: 'Modifier', iconName: 'edit' } as PlaygroundArgs,
  argTypes: {
    variant: { control: 'inline-radio', options: VARIANTS, description: 'matFab, matMiniFab ou matFab extended' },
    color: { control: 'select', options: ['primary', ...COLORS.filter(Boolean)], description: 'Classe de couleur (primary : aucune)' },
    label: { control: 'text', description: 'Texte du FAB étendu, nom accessible des autres' },
    iconName: { control: 'text', description: 'Nom Material Symbols' },
  },
  render: (args) => {
    const { open, icon, label } = playgroundParts(args as unknown as PlaygroundArgs);
    return {
      props: { code: [open, `  ${icon}`, label && `  ${label}`, '</button>'].filter(Boolean).join('\n') },
      template: `
        <div style="display: grid; gap: 24px; justify-items: center; min-width: 360px">
          ${open}${icon}${label}</button>
          <pre style="justify-self: stretch; margin: 0; padding: 12px 16px; overflow: auto; border-radius: var(--mat-sys-corner-small); background: var(--mat-sys-surface-container); color: var(--mat-sys-on-surface); font: 13px/1.5 ui-monospace, Consolas, monospace"><code>{{ code }}</code></pre>
        </div>
      `,
    };
  },
});

/** Une ligne par couleur, une colonne par variante. La première ligne (primary) n'a aucune classe. */
export const Colors = meta.story({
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
