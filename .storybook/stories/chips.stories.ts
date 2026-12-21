import { moduleMetadata } from '@storybook/angular-vite';
import {
  MatChip,
  MatChipAvatar,
  MatChipGrid,
  MatChipInput,
  MatChipListbox,
  MatChipOption,
  MatChipRemove,
  MatChipRow,
  MatChipSet,
  MatChipTrailingIcon,
} from '@angular/material/chips';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Chips (`mat-chip-set`, `mat-chip-listbox`, `mat-chip-grid`) : mêmes exemples que la page `/composants/chips` du catalogue.
 * Couleur : classes globales `primary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/chips.scss`),
 * sur chaque `mat-chip-option`, thèmes du design system uniquement ; `secondary` est le défaut de Material (aucune classe).
 * Seul l'état **sélectionné** d'un `mat-chip-option` est coloré (fond et texte ensemble) : un chip non sélectionné, un chip
 * informatif (`mat-chip`) et un chip désactivé gardent le rendu du thème. Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 * Chaque ensemble de chips est nommé par un `aria-label` : `mat-chip-listbox` a `role="listbox"` et ses chips `role="option"`
 * avec `aria-selected` ; `mat-chip-grid` a `role="grid"` et ses chips `role="row"` ; `mat-chip-set` n'a pas de rôle de liste.
 * Les chips amovibles et le champ d'ajout sont statiques : aucun gestionnaire (`matChipInputTokenEnd`, `removed`) n'est branché,
 * la logique d'ajout et de retrait reste à écrire dans l'application.
 */
const meta = preview.meta({
  title: 'Formulaires/Chips',
  component: MatChipSet,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [
        MatChipSet,
        MatChip,
        MatChipAvatar,
        MatChipTrailingIcon,
        MatChipListbox,
        MatChipOption,
        MatChipGrid,
        MatChipRow,
        MatChipInput,
        MatChipRemove,
        MatFormField,
        MatLabel,
        MatIcon,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatChipSet.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['type', 'label', 'icon', 'state', 'highlighted', 'selected', 'color'] } },
});

// Le défaut de Material (`secondary`) est en tête : il n'écrit aucune classe.
const COLORS = ['secondary', 'primary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const TYPES = ['chip-set', 'chip-listbox'] as const;
const ICONS = ['none', 'avatar', 'trailing'] as const;
const STATES = ['enabled', 'disabled'] as const;

const DEFAULT_LABEL = 'Angular';

const KEY_CODES = { ArrowLeft: 37, ArrowRight: 39, Enter: 13 } as const;

/**
 * Appuie sur une touche, sur l'élément focalisé. Le conteneur de chips et le chip modifiable de Material lisent `event.keyCode`,
 * que `userEvent.keyboard('{ArrowRight}')` ne renseigne pas : l'événement `keydown` est donc envoyé à la main, avec son `keyCode`.
 */
function pressKey(key: keyof typeof KEY_CODES): void {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, keyCode: KEY_CODES[key], bubbles: true, cancelable: true }));
}

interface PlaygroundArgs {
  type: (typeof TYPES)[number];
  label: string;
  icon: (typeof ICONS)[number];
  state: (typeof STATES)[number];
  highlighted: boolean;
  selected: boolean;
  color: (typeof COLORS)[number];
}

/**
 * Échappe le texte injecté comme contenu d'un gabarit Angular : HTML, plus `@`, `{` et `}` (bloc de contrôle ou ICU pour Angular : sans
 * entité, le gabarit ne compile pas), et `{{` neutralisé en `{ {` : Angular décode les entités avant de chercher une interpolation,
 * `&#123;&#123; b &#125;&#125;` serait évalué.
 */
function escapeText(text: string): string {
  return text
    .replace(/\{(?=\{)/g, '{ ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/@/g, '&#64;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;');
}

/**
 * HTML du chip, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `highlighted` n'est écrit qu'en `chip-set`, `selected` et la classe de couleur qu'en `chip-listbox` (`secondary` : aucune classe) ;
 * une icône `avatar` précède le libellé, une icône `trailing` le suit.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { type, label, icon, state, highlighted, selected, color } = args;
  const isListbox = type === 'chip-listbox';
  const text = escapeText((typeof label === 'string' ? label.trim() : '') || DEFAULT_LABEL);
  const element = isListbox ? 'mat-chip-option' : 'mat-chip';
  const attributes = [
    isListbox && selected === true ? 'selected' : '',
    isListbox && COLORS.some((candidate) => candidate === color) && color !== 'secondary' ? `class="${color}"` : '',
    !isListbox && highlighted === true ? '[highlighted]="true"' : '',
    state === 'disabled' ? 'disabled' : '',
  ].filter(Boolean);
  const open = attributes.length > 0 ? `<${element} ${attributes.join(' ')}>` : `<${element}>`;
  const content = [
    icon === 'avatar' ? '<mat-icon matChipAvatar>person</mat-icon>' : '',
    text,
    icon === 'trailing' ? '<mat-icon matChipTrailingIcon>info</mat-icon>' : '',
  ]
    .filter(Boolean)
    .map((line) => `    ${line}`)
    .join('\n');
  const container = isListbox ? 'mat-chip-listbox' : 'mat-chip-set';
  return `<${container} aria-label="Chips">
  ${open}
${content}
  </${element}>
</${container}>`;
}

/**
 * Type, libellé, icône, état, mise en évidence, sélection et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu,
 * sur la page Docs. `highlighted` ne concerne que `chip-set`, `selected` et `color` que `chip-listbox` : la couleur ne se voit que
 * sur un chip sélectionné. Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: { type: 'chip-set', label: DEFAULT_LABEL, icon: 'none', state: 'enabled', highlighted: false, selected: false, color: 'secondary' } as PlaygroundArgs,
  argTypes: {
    type: {
      control: 'inline-radio',
      options: TYPES,
      description: 'chip-set : chip informatif (mat-chip) ; chip-listbox : chip à sélectionner (mat-chip-option)',
      table: { category: '' },
    },
    label: { control: 'text', description: 'Texte du chip (vide : « Angular »)', table: { category: '' } },
    icon: { control: 'inline-radio', options: ICONS, description: 'none, avatar (matChipAvatar, avant le texte) ou trailing (matChipTrailingIcon, après)', table: { category: '' } },
    state: { control: 'inline-radio', options: STATES, description: 'enabled ou disabled', table: { category: '' } },
    highlighted: { control: 'boolean', description: 'Chip mis en évidence (chip-set seulement)', table: { category: '' } },
    selected: { control: 'boolean', description: 'Chip sélectionné (chip-listbox seulement)', table: { category: '' } },
    color: {
      control: 'select',
      options: COLORS,
      description: 'Classe de couleur (secondary : aucune) ; ne se voit que sur un chip-listbox sélectionné',
      table: { category: '' },
    },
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

/** Section « Informatifs » du catalogue : ensemble, avec icônes (avatar et icône finale), désactivé. Un chip informatif n'est pas interactif. */
export const Informative = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Ensemble -->
<mat-chip-set aria-label="Technologies">
  <mat-chip>Angular</mat-chip>
  <mat-chip>TypeScript</mat-chip>
  <mat-chip>RxJS</mat-chip>
</mat-chip-set>

<!-- Avec icônes -->
<mat-chip-set aria-label="Avec icônes">
  <mat-chip>
    <mat-icon matChipAvatar>person</mat-icon>
    Avatar
  </mat-chip>
  <mat-chip>
    Icône finale
    <mat-icon matChipTrailingIcon>info</mat-icon>
  </mat-chip>
</mat-chip-set>

<!-- Désactivé -->
<mat-chip-set aria-label="Désactivés">
  <mat-chip disabled>Désactivé</mat-chip>
</mat-chip-set>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Ensemble</span>
          <mat-chip-set aria-label="Technologies">
            <mat-chip>Angular</mat-chip>
            <mat-chip>TypeScript</mat-chip>
            <mat-chip>RxJS</mat-chip>
          </mat-chip-set>
        </div>
        <div>
          <span style="display: block">Avec icônes</span>
          <mat-chip-set aria-label="Avec icônes">
            <mat-chip>
              <mat-icon matChipAvatar>person</mat-icon>
              Avatar
            </mat-chip>
            <mat-chip>
              Icône finale
              <mat-icon matChipTrailingIcon>info</mat-icon>
            </mat-chip>
          </mat-chip-set>
        </div>
        <div>
          <span style="display: block">Désactivé</span>
          <mat-chip-set aria-label="Désactivés">
            <mat-chip disabled>Désactivé</mat-chip>
          </mat-chip-set>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Un chip informatif n'est ni une option ni une ligne : l'ensemble n'a pas de rôle de liste, il est seulement nommé.
    await expect(canvas.queryAllByRole('listbox')).toHaveLength(0);
    await expect(canvas.queryAllByRole('option')).toHaveLength(0);
    const set = within(canvas.getByLabelText('Technologies'));
    await expect(set.getByText('Angular')).toBeVisible();
    await expect(set.getByText('TypeScript')).toBeVisible();
    await expect(set.getByText('RxJS')).toBeVisible();

    // Icônes : l'avatar précède le texte, l'icône finale le suit ; Material les masque aux lecteurs d'écran (aria-hidden).
    const icons = within(canvas.getByLabelText('Avec icônes'));
    await expect(icons.getByText('person')).toHaveAttribute('matchipavatar');
    await expect(icons.getByText('person')).toHaveAttribute('aria-hidden', 'true');
    await expect(icons.getByText('info')).toHaveAttribute('matchiptrailingicon');
    await expect(icons.getByText('info')).toHaveAttribute('aria-hidden', 'true');

    // Désactivé : l'attribut `disabled` est posé sur le chip et `aria-disabled` sur son contenu ; les autres chips restent actifs.
    const disabled = within(canvas.getByLabelText('Désactivés'));
    await expect(disabled.getByText('Désactivé').closest('mat-chip')).toHaveAttribute('disabled');
    await expect(disabled.getByText('Désactivé').closest('[matchipcontent]')).toHaveAttribute('aria-disabled', 'true');
    await expect(set.getByText('Angular').closest('[matchipcontent]')).toHaveAttribute('aria-disabled', 'false');
  },
});

/** Section « Sélection » du catalogue : choix unique, choix multiple, option désactivée. Un clic, Espace ou Entrée changent la sélection. */
export const Selection = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Choix unique -->
<mat-chip-listbox aria-label="Couleur">
  <mat-chip-option>Rouge</mat-chip-option>
  <mat-chip-option selected>Vert</mat-chip-option>
  <mat-chip-option>Bleu</mat-chip-option>
</mat-chip-listbox>

<!-- Choix multiple -->
<mat-chip-listbox aria-label="Options" multiple>
  <mat-chip-option selected>Wi-Fi</mat-chip-option>
  <mat-chip-option selected>Parking</mat-chip-option>
  <mat-chip-option>Piscine</mat-chip-option>
</mat-chip-listbox>

<!-- Option désactivée -->
<mat-chip-listbox aria-label="Couleur désactivée">
  <mat-chip-option>Rouge</mat-chip-option>
  <mat-chip-option disabled>Vert</mat-chip-option>
</mat-chip-listbox>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Choix unique</span>
          <mat-chip-listbox aria-label="Couleur">
            <mat-chip-option>Rouge</mat-chip-option>
            <mat-chip-option selected>Vert</mat-chip-option>
            <mat-chip-option>Bleu</mat-chip-option>
          </mat-chip-listbox>
        </div>
        <div>
          <span style="display: block">Choix multiple</span>
          <mat-chip-listbox aria-label="Options" multiple>
            <mat-chip-option selected>Wi-Fi</mat-chip-option>
            <mat-chip-option selected>Parking</mat-chip-option>
            <mat-chip-option>Piscine</mat-chip-option>
          </mat-chip-listbox>
        </div>
        <div>
          <span style="display: block">Option désactivée</span>
          <mat-chip-listbox aria-label="Couleur désactivée">
            <mat-chip-option>Rouge</mat-chip-option>
            <mat-chip-option disabled>Vert</mat-chip-option>
          </mat-chip-listbox>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Choix unique : listbox nommée, options avec aria-selected.
    const single = canvas.getByRole('listbox', { name: 'Couleur' });
    await expect(single).toHaveAttribute('aria-multiselectable', 'false');
    const choices = within(single);
    const red = choices.getByRole('option', { name: 'Rouge' });
    const green = choices.getByRole('option', { name: 'Vert' });
    const blue = choices.getByRole('option', { name: 'Bleu' });
    await expect(choices.getAllByRole('option')).toHaveLength(3);
    await expect(red).toHaveAttribute('aria-selected', 'false');
    await expect(green).toHaveAttribute('aria-selected', 'true');
    await expect(blue).toHaveAttribute('aria-selected', 'false');
    // Un clic sélectionne « Rouge » et désélectionne « Vert ».
    await userEvent.click(red);
    await waitFor(() => expect(red).toHaveAttribute('aria-selected', 'true'));
    await expect(green).toHaveAttribute('aria-selected', 'false');
    // Espace et Entrée basculent le chip qui a le focus.
    blue.focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(blue).toHaveAttribute('aria-selected', 'true'));
    await expect(red).toHaveAttribute('aria-selected', 'false');
    green.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(green).toHaveAttribute('aria-selected', 'true'));
    await expect(blue).toHaveAttribute('aria-selected', 'false');
    // Les flèches droite et gauche déplacent le focus entre les chips.
    red.focus();
    pressKey('ArrowRight');
    await waitFor(() => expect(green).toHaveFocus());
    pressKey('ArrowLeft');
    await waitFor(() => expect(red).toHaveFocus());

    // Choix multiple : un clic ajoute ou retire « Piscine » sans toucher aux autres.
    const multiple = canvas.getByRole('listbox', { name: 'Options' });
    await expect(multiple).toHaveAttribute('aria-multiselectable', 'true');
    const options = within(multiple);
    const wifi = options.getByRole('option', { name: 'Wi-Fi' });
    const parking = options.getByRole('option', { name: 'Parking' });
    const pool = options.getByRole('option', { name: 'Piscine' });
    await expect(wifi).toHaveAttribute('aria-selected', 'true');
    await expect(parking).toHaveAttribute('aria-selected', 'true');
    await expect(pool).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(pool);
    await waitFor(() => expect(pool).toHaveAttribute('aria-selected', 'true'));
    await expect(wifi).toHaveAttribute('aria-selected', 'true');
    await expect(parking).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(pool);
    await waitFor(() => expect(pool).toHaveAttribute('aria-selected', 'false'));
    await expect(wifi).toHaveAttribute('aria-selected', 'true');
    await expect(parking).toHaveAttribute('aria-selected', 'true');

    // Option désactivée : aria-disabled, et un clic ne change pas sa sélection.
    const disabledChoices = within(canvas.getByRole('listbox', { name: 'Couleur désactivée' }));
    const disabledGreen = disabledChoices.getByRole('option', { name: 'Vert' });
    await expect(disabledGreen).toHaveAttribute('aria-disabled', 'true');
    await expect(disabledChoices.getByRole('option', { name: 'Rouge' })).toHaveAttribute('aria-disabled', 'false');
    await expect(disabledGreen).toHaveAttribute('aria-selected', 'false');
    // userEvent refuse d'agir sur un élément désactivé : seule la méthode native click() est envoyée.
    disabledGreen.click();
    await expect(disabledGreen).toHaveAttribute('aria-selected', 'false');
  },
});

/** Section « Saisie » du catalogue : chips amovibles et champ d'ajout, statiques (aucun gestionnaire d'ajout ni de retrait n'est branché). */
export const Input = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-form-field>
  <mat-label>Étiquettes</mat-label>
  <mat-chip-grid #grille aria-label="Étiquettes">
    <mat-chip-row>
      Angular
      <button matChipRemove aria-label="Retirer Angular">
        <mat-icon>cancel</mat-icon>
      </button>
    </mat-chip-row>
    <mat-chip-row>
      Material
      <button matChipRemove aria-label="Retirer Material">
        <mat-icon>cancel</mat-icon>
      </button>
    </mat-chip-row>
  </mat-chip-grid>
  <input placeholder="Ajouter…" [matChipInputFor]="grille" />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <mat-form-field>
        <mat-label>Étiquettes</mat-label>
        <mat-chip-grid #grille aria-label="Étiquettes">
          <mat-chip-row>
            Angular
            <button matChipRemove aria-label="Retirer Angular">
              <mat-icon>cancel</mat-icon>
            </button>
          </mat-chip-row>
          <mat-chip-row>
            Material
            <button matChipRemove aria-label="Retirer Material">
              <mat-icon>cancel</mat-icon>
            </button>
          </mat-chip-row>
        </mat-chip-grid>
        <input placeholder="Ajouter…" [matChipInputFor]="grille" />
      </mat-form-field>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Le `mat-chip-grid` est une grille nommée, ses chips des lignes, chaque bouton de retrait un bouton nommé.
    const grid = canvas.getByRole('grid', { name: 'Étiquettes' });
    const rows = within(grid).getAllByRole('row');
    await expect(rows).toHaveLength(2);
    await expect(within(rows[0]).getByRole('button', { name: 'Retirer Angular' })).toBeVisible();
    await expect(within(rows[1]).getByRole('button', { name: 'Retirer Material' })).toBeVisible();
    await expect(within(grid).getAllByRole('button')).toHaveLength(2);

    // Le champ « Ajouter… » reçoit le focus et la saisie (rien n'est ajouté : aucun gestionnaire n'est branché).
    const field = canvas.getByPlaceholderText('Ajouter…');
    await userEvent.click(field);
    await expect(field).toHaveFocus();
    await userEvent.type(field, 'Docs');
    await expect(field).toHaveValue('Docs');
    await expect(within(grid).getAllByRole('row')).toHaveLength(2);
    // Le focus ne reste pas dans le champ : le libellé focalisé prendrait la couleur primaire du thème (contraste, axe).
    field.blur();
  },
});

/** Section « Autres variantes » du catalogue : mis en évidence, non sélectionnable, modifiable. */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Mis en évidence -->
<mat-chip-set aria-label="Mis en évidence">
  <mat-chip [highlighted]="true">Mis en évidence</mat-chip>
  <mat-chip>Normal</mat-chip>
</mat-chip-set>

<!-- Non sélectionnable -->
<mat-chip-listbox aria-label="Couleur non sélectionnable" [selectable]="false">
  <mat-chip-option>Rouge</mat-chip-option>
  <mat-chip-option>Vert</mat-chip-option>
</mat-chip-listbox>

<!-- Modifiable -->
<mat-chip-grid aria-label="Chips modifiables">
  <mat-chip-row [editable]="true">Double-clic pour modifier</mat-chip-row>
</mat-chip-grid>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Mis en évidence</span>
          <mat-chip-set aria-label="Mis en évidence">
            <mat-chip [highlighted]="true">Mis en évidence</mat-chip>
            <mat-chip>Normal</mat-chip>
          </mat-chip-set>
        </div>
        <div>
          <span style="display: block">Non sélectionnable</span>
          <mat-chip-listbox aria-label="Couleur non sélectionnable" [selectable]="false">
            <mat-chip-option>Rouge</mat-chip-option>
            <mat-chip-option>Vert</mat-chip-option>
          </mat-chip-listbox>
        </div>
        <div>
          <span style="display: block">Modifiable</span>
          <mat-chip-grid aria-label="Chips modifiables">
            <mat-chip-row [editable]="true">Double-clic pour modifier</mat-chip-row>
          </mat-chip-grid>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Mis en évidence : les deux chips informatifs sont rendus (la mise en évidence est visuelle, sans ARIA).
    const highlighted = within(canvas.getByLabelText('Mis en évidence'));
    await expect(highlighted.getByText('Mis en évidence')).toBeVisible();
    await expect(highlighted.getByText('Normal')).toBeVisible();

    // Non sélectionnable : les options n'ont pas d'aria-selected et un clic ne les sélectionne pas.
    const choices = within(canvas.getByRole('listbox', { name: 'Couleur non sélectionnable' }));
    const red = choices.getByRole('option', { name: 'Rouge' });
    const green = choices.getByRole('option', { name: 'Vert' });
    await expect(red).not.toHaveAttribute('aria-selected');
    await expect(green).not.toHaveAttribute('aria-selected');
    await userEvent.click(red);
    await expect(red).not.toHaveAttribute('aria-selected');
    await expect(red.closest('mat-chip-option')).not.toHaveAttribute('selected');

    // Modifiable : un double-clic ouvre l'édition (un champ de saisie apparaît) ; Entrée la valide.
    const grid = within(canvas.getByRole('grid', { name: 'Chips modifiables' }));
    await expect(grid.getByRole('row')).toBeVisible();
    await expect(grid.queryByRole('textbox')).toBeNull();
    await userEvent.dblClick(grid.getByText('Double-clic pour modifier'));
    const editor = await grid.findByRole('textbox');
    await expect(editor).toHaveTextContent('Double-clic pour modifier');
    pressKey('Enter');
    await waitFor(() => expect(grid.queryByRole('textbox')).toBeNull());
    // Entrée sur le chip focalisé rouvre l'édition.
    grid.getByRole('gridcell').focus();
    pressKey('Enter');
    await expect(await grid.findByRole('textbox')).toBeVisible();
    // On referme l'édition : le champ d'édition de Material n'a pas de nom accessible (axe : aria-input-field-name).
    pressKey('Enter');
    await waitFor(() => expect(grid.queryByRole('textbox')).toBeNull());
  },
});

/** Les 7 couleurs, un chip sélectionné par couleur : la couleur ne se voit qu'à l'état sélectionné. Le premier (secondary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-chip-listbox aria-label="Rôles de couleur" multiple>
  <mat-chip-option selected>secondary</mat-chip-option>
  <mat-chip-option selected class="primary">primary</mat-chip-option>
  <mat-chip-option selected class="tertiary">tertiary</mat-chip-option>
  <mat-chip-option selected class="error">error</mat-chip-option>
  <mat-chip-option selected class="success">success</mat-chip-option>
  <mat-chip-option selected class="info">info</mat-chip-option>
  <mat-chip-option selected class="warning">warning</mat-chip-option>
</mat-chip-listbox>`,
      },
    },
  },
  render: () => ({
    template: `
      <mat-chip-listbox aria-label="Rôles de couleur" multiple>
        <mat-chip-option selected>secondary</mat-chip-option>
        <mat-chip-option selected class="primary">primary</mat-chip-option>
        <mat-chip-option selected class="tertiary">tertiary</mat-chip-option>
        <mat-chip-option selected class="error">error</mat-chip-option>
        <mat-chip-option selected class="success">success</mat-chip-option>
        <mat-chip-option selected class="info">info</mat-chip-option>
        <mat-chip-option selected class="warning">warning</mat-chip-option>
      </mat-chip-listbox>
    `,
  }),
  play: async ({ canvas }) => {
    // Sept chips sélectionnés dans un choix multiple : la couleur ne se voit qu'à l'état sélectionné.
    const listbox = canvas.getByRole('listbox', { name: 'Rôles de couleur' });
    await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    const options = within(listbox).getAllByRole('option');
    await expect(options).toHaveLength(7);
    for (const color of COLORS) {
      await expect(within(listbox).getByRole('option', { name: color })).toHaveAttribute('aria-selected', 'true');
    }
  },
});
