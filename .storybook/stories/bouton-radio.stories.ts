import { moduleMetadata } from '@storybook/angular-vite';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { expect, within } from 'storybook/test';
import preview from '../preview';

/**
 * Bouton radio (`mat-radio-group` et `mat-radio-button`) : mêmes exemples que la page `/composants/bouton-radio` du catalogue.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/radio.scss`),
 * sur `mat-radio-group` ou `mat-radio-button`, thèmes du design system uniquement ; `primary` est le défaut de Material (aucune classe).
 * Seul le bouton coché est coloré (cercle, point, ondulation, halo) ; décoché et désactivé gardent le rendu du thème.
 * Disposition : la classe `vertical` (même feuille) empile les boutons d'un groupe en colonne, sans style en ligne ; elle se combine
 * avec la couleur (`class="secondary vertical"`).
 * Le groupe est nommé par un `aria-label` (Material lui donne `role="radiogroup"`) ; chaque option est un `input type="radio"` natif.
 */
const meta = preview.meta({
  title: 'Formulaires/Bouton radio',
  component: MatRadioGroup,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatRadioGroup, MatRadioButton] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatRadioGroup.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['value', 'color', 'orientation', 'state', 'labelPosition', 'disableRipple', 'label'] } },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const VALUES = ['s', 'm', 'l'] as const;
const STATES = ['enabled', 'disabled', 'disabled (focusable)'] as const;
const ORIENTATIONS = ['vertical', 'horizontal'] as const;
const LABEL_POSITIONS = ['after', 'before'] as const;

const OPTIONS: Record<(typeof VALUES)[number], string> = { s: 'Petite', m: 'Moyenne', l: 'Grande' };
const DEFAULT_LABEL = 'Taille';


interface PlaygroundArgs {
  value: (typeof VALUES)[number];
  color: (typeof COLORS)[number];
  orientation: (typeof ORIENTATIONS)[number];
  state: (typeof STATES)[number];
  labelPosition: (typeof LABEL_POSITIONS)[number];
  disableRipple: boolean;
  label: string;
}

/** Échappe le texte pour un attribut de gabarit Angular : HTML, et `{{` neutralisé (sinon décodé puis évalué comme une interpolation). */
function escapeAttribute(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\{(?=\{)/g, '{ ');
}

/**
 * HTML du groupe, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `primary` n'écrit aucune classe de couleur, `after` aucun attribut ; `state` est posé sur le groupe, `disableRipple` sur chaque bouton.
 * `orientation` : `vertical` écrit la classe `vertical` de `radio.scss`, après la couleur (`class="secondary vertical"`) ;
 * `horizontal` (défaut de Material) n'écrit aucune classe de disposition, et pas d'attribut `class` s'il n'y a pas de couleur.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { value, color, orientation, state, labelPosition, disableRipple, label } = args;
  const known = VALUES.find((candidate) => candidate === value) ?? 'm';
  const name = typeof label === 'string' ? label.trim() : '';
  const colorName = COLORS.some((candidate) => candidate === color) && color !== 'primary' ? color : '';
  const classes = [colorName, orientation === 'horizontal' ? '' : 'vertical'].filter(Boolean).join(' ');
  const attributes = [
    `aria-label="${escapeAttribute(name || DEFAULT_LABEL)}"`,
    `value="${known}"`,
    classes ? `class="${classes}"` : '',
    labelPosition === 'before' ? 'labelPosition="before"' : '',
    state === 'disabled' ? 'disabled' : state === 'disabled (focusable)' ? '[disabledInteractive]="true" disabled' : '',
  ].filter(Boolean);
  const ripple = disableRipple ? ' [disableRipple]="true"' : '';
  const buttons = VALUES.map((option) => `  <mat-radio-button value="${option}"${ripple}>${OPTIONS[option]}</mat-radio-button>`).join('\n');
  return `<mat-radio-group ${attributes.join(' ')}>\n${buttons}\n</mat-radio-group>`;
}

/**
 * Option cochée, couleur, disposition, état, position du libellé, ondulation et nom accessible du groupe en contrôles ; le code d'intégration
 * s'affiche sous l'aperçu, sur la page Docs. Les classes de couleur n'agissent que sous un thème du design system ; seule
 * l'option cochée est colorée. `state` est posé sur le groupe.
 */
export const Playground = meta.story({
  args: { value: 'm', color: 'primary', orientation: 'vertical', state: 'enabled', labelPosition: 'after', disableRipple: false, label: DEFAULT_LABEL } as PlaygroundArgs,
  argTypes: {
    value: { control: 'inline-radio', options: VALUES, description: 'Option cochée du groupe : s (Petite), m (Moyenne) ou l (Grande)', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur du bouton coché (primary : aucune)', table: { category: '' } },
    orientation: {
      control: 'inline-radio',
      options: ORIENTATIONS,
      description: 'Disposition du groupe : vertical (classe vertical, boutons en colonne) ou horizontal (aucune classe, boutons en ligne)',
    },
    state: { control: 'inline-radio', options: STATES, description: 'disabled, ou disabled avec disabledInteractive (posé sur le groupe)' },
    labelPosition: { control: 'inline-radio', options: LABEL_POSITIONS, description: 'Position du libellé (after : aucun attribut)', table: { category: '' } },
    disableRipple: { control: 'boolean', description: 'Sans ondulation (posé sur chaque bouton radio)', table: { category: '' } },
    label: { control: 'text', description: 'Nom accessible du groupe (aria-label ; vide : « Taille »)' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: playgroundHtml(args as unknown as Partial<PlaygroundArgs>) }),
});

/** Section « Groupes » du catalogue : vertical, horizontal et libellé avant. Cliquer ou les flèches déplacent la sélection. */
export const Groups = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Vertical -->
<mat-radio-group aria-label="Taille" value="m" class="vertical">
  <mat-radio-button value="s">Petite</mat-radio-button>
  <mat-radio-button value="m">Moyenne</mat-radio-button>
  <mat-radio-button value="l">Grande</mat-radio-button>
</mat-radio-group>

<!-- Horizontal (par défaut) -->
<mat-radio-group aria-label="Réponse" value="oui">
  <mat-radio-button value="oui">Oui</mat-radio-button>
  <mat-radio-button value="non">Non</mat-radio-button>
</mat-radio-group>

<!-- Libellé avant -->
<mat-radio-group aria-label="Taille" value="m" labelPosition="before" class="vertical">
  <mat-radio-button value="s">Petite</mat-radio-button>
  <mat-radio-button value="m">Moyenne</mat-radio-button>
</mat-radio-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Vertical</span>
          <mat-radio-group aria-label="Taille" value="m" class="vertical">
            <mat-radio-button value="s">Petite</mat-radio-button>
            <mat-radio-button value="m">Moyenne</mat-radio-button>
            <mat-radio-button value="l">Grande</mat-radio-button>
          </mat-radio-group>
        </div>
        <div>
          <span style="display: block">Horizontal</span>
          <mat-radio-group aria-label="Réponse" value="oui">
            <mat-radio-button value="oui">Oui</mat-radio-button>
            <mat-radio-button value="non">Non</mat-radio-button>
          </mat-radio-group>
        </div>
        <div>
          <span style="display: block">Libellé avant</span>
          <mat-radio-group aria-label="Taille" value="m" labelPosition="before" class="vertical">
            <mat-radio-button value="s">Petite</mat-radio-button>
            <mat-radio-button value="m">Moyenne</mat-radio-button>
          </mat-radio-group>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Deux groupes portent le nom « Taille » (comme la page) : vertical, puis libellé avant.
    const [vertical, labelBefore] = canvas.getAllByRole('radiogroup', { name: 'Taille' });
    const size = within(vertical);
    const answer = within(canvas.getByRole('radiogroup', { name: 'Réponse' }));
    const before = within(labelBefore);
    await expect(size.getAllByRole('radio')).toHaveLength(3);
    await expect(size.getByRole('radio', { name: 'Moyenne' })).toBeChecked();
    await expect(size.getByRole('radio', { name: 'Petite' })).not.toBeChecked();
    await expect(answer.getByRole('radio', { name: 'Oui' })).toBeChecked();
    await expect(before.getByRole('radio', { name: 'Moyenne' })).toBeChecked();

    // Un clic coche l'option et décoche la précédente.
    await userEvent.click(size.getByRole('radio', { name: 'Petite' }));
    await expect(size.getByRole('radio', { name: 'Petite' })).toBeChecked();
    await expect(size.getByRole('radio', { name: 'Moyenne' })).not.toBeChecked();

    // Flèches : comportement natif des boutons radio de même name, Material pose le même name sur tout le groupe.
    await userEvent.keyboard('{ArrowDown}');
    await expect(size.getByRole('radio', { name: 'Moyenne' })).toBeChecked();
    await expect(size.getByRole('radio', { name: 'Petite' })).not.toBeChecked();
    await userEvent.keyboard('{ArrowDown}');
    await expect(size.getByRole('radio', { name: 'Grande' })).toBeChecked();
    await userEvent.keyboard('{ArrowUp}');
    await expect(size.getByRole('radio', { name: 'Moyenne' })).toBeChecked();

    await userEvent.click(answer.getByRole('radio', { name: 'Non' }));
    await userEvent.keyboard('{ArrowLeft}');
    await expect(answer.getByRole('radio', { name: 'Oui' })).toBeChecked();
    await expect(answer.getByRole('radio', { name: 'Non' })).not.toBeChecked();

    // Les autres groupes ne bougent pas.
    await expect(before.getByRole('radio', { name: 'Moyenne' })).toBeChecked();
    await expect(before.getByRole('radio', { name: 'Petite' })).not.toBeChecked();
  },
});

/** Section « États » du catalogue : option désactivée, groupe désactivé. Un bouton désactivé ne se coche pas. */
export const Disabled = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Option désactivée -->
<mat-radio-group aria-label="Taille" value="s" class="vertical">
  <mat-radio-button value="s">Petite</mat-radio-button>
  <mat-radio-button value="m" disabled>Moyenne (indisponible)</mat-radio-button>
</mat-radio-group>

<!-- Groupe désactivé -->
<mat-radio-group aria-label="Taille" value="m" disabled class="vertical">
  <mat-radio-button value="s">Petite</mat-radio-button>
  <mat-radio-button value="m">Moyenne</mat-radio-button>
</mat-radio-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Option désactivée</span>
          <mat-radio-group aria-label="Taille" value="s" class="vertical">
            <mat-radio-button value="s">Petite</mat-radio-button>
            <mat-radio-button value="m" disabled>Moyenne (indisponible)</mat-radio-button>
          </mat-radio-group>
        </div>
        <div>
          <span style="display: block">Groupe désactivé</span>
          <mat-radio-group aria-label="Taille" value="m" disabled class="vertical">
            <mat-radio-button value="s">Petite</mat-radio-button>
            <mat-radio-button value="m">Moyenne</mat-radio-button>
          </mat-radio-group>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Deux groupes portent le nom « Taille » (comme la page) : option désactivée, puis groupe désactivé.
    const [optionGroup, disabledGroup] = canvas.getAllByRole('radiogroup', { name: 'Taille' });
    const option = within(optionGroup);
    const group = within(disabledGroup);
    const small = option.getByRole('radio', { name: 'Petite' });
    const unavailable = option.getByRole('radio', { name: 'Moyenne (indisponible)' });
    await expect(small).not.toBeDisabled();
    await expect(small).toBeChecked();
    await expect(unavailable).toBeDisabled();

    // userEvent refuse d'agir sur un bouton désactivé, et un événement synthétique le cocherait :
    // seule la méthode native click() respecte `disabled`.
    unavailable.click();
    await expect(unavailable).not.toBeChecked();
    await expect(small).toBeChecked();

    const groupSmall = group.getByRole('radio', { name: 'Petite' });
    const groupMedium = group.getByRole('radio', { name: 'Moyenne' });
    await expect(groupSmall).toBeDisabled();
    await expect(groupMedium).toBeDisabled();
    groupSmall.click();
    await expect(groupSmall).not.toBeChecked();
    await expect(groupMedium).toBeChecked();
  },
});

/** Section « Options » du catalogue : désactivé mais focalisable, sans ondulation à l'appui. */
export const Options = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Désactivé mais focalisable -->
<mat-radio-group aria-label="Taille focalisable" value="s" class="vertical">
  <mat-radio-button value="s">Petite</mat-radio-button>
  <mat-radio-button value="m" [disabledInteractive]="true" disabled>Moyenne (focalisable)</mat-radio-button>
</mat-radio-group>

<!-- Sans ondulation -->
<mat-radio-group aria-label="Taille sans ondulation" value="s" class="vertical">
  <mat-radio-button value="s" [disableRipple]="true">Petite</mat-radio-button>
  <mat-radio-button value="m" [disableRipple]="true">Moyenne</mat-radio-button>
</mat-radio-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Désactivé mais focalisable</span>
          <mat-radio-group aria-label="Taille focalisable" value="s" class="vertical">
            <mat-radio-button value="s">Petite</mat-radio-button>
            <mat-radio-button value="m" [disabledInteractive]="true" disabled>Moyenne (focalisable)</mat-radio-button>
          </mat-radio-group>
        </div>
        <div>
          <span style="display: block">Sans ondulation</span>
          <mat-radio-group aria-label="Taille sans ondulation" value="s" class="vertical">
            <mat-radio-button value="s" [disableRipple]="true">Petite</mat-radio-button>
            <mat-radio-button value="m" [disableRipple]="true">Moyenne</mat-radio-button>
          </mat-radio-group>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const group = within(canvas.getByRole('radiogroup', { name: 'Taille focalisable' }));
    const small = group.getByRole('radio', { name: 'Petite' });
    const focusable = group.getByRole('radio', { name: 'Moyenne (focalisable)' });
    await expect(small).toBeChecked();
    await expect(focusable).toHaveAttribute('aria-disabled', 'true');
    await expect(focusable).not.toHaveAttribute('disabled');

    focusable.focus();
    await expect(focusable).toHaveFocus();
    await userEvent.click(focusable);
    await expect(focusable).not.toBeChecked();
    await expect(small).toBeChecked();
  },
});

/** Les 7 couleurs, boutons cochés : seul l'état coché est coloré. La première ligne (primary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- Seul le bouton coché est coloré ; décoché et désactivé gardent le rendu du thème -->
<mat-radio-button checked>primary</mat-radio-button>
<mat-radio-button class="secondary" checked>secondary</mat-radio-button>
<mat-radio-button class="tertiary" checked>tertiary</mat-radio-button>
<mat-radio-button class="error" checked>error</mat-radio-button>
<mat-radio-button class="success" checked>success</mat-radio-button>
<mat-radio-button class="info" checked>info</mat-radio-button>
<mat-radio-button class="warning" checked>warning</mat-radio-button>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 8px">
        <mat-radio-button checked>primary</mat-radio-button>
        <mat-radio-button class="secondary" checked>secondary</mat-radio-button>
        <mat-radio-button class="tertiary" checked>tertiary</mat-radio-button>
        <mat-radio-button class="error" checked>error</mat-radio-button>
        <mat-radio-button class="success" checked>success</mat-radio-button>
        <mat-radio-button class="info" checked>info</mat-radio-button>
        <mat-radio-button class="warning" checked>warning</mat-radio-button>
      </div>
    `,
  }),
});
