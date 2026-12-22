import { moduleMetadata } from '@storybook/angular-vite';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatOptgroup, MatOption } from '@angular/material/core';
import { MatError, MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatSelect, MatSelectTrigger } from '@angular/material/select';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Liste déroulante (`mat-select`) : mêmes exemples que la page `/composants/liste-deroulante` du catalogue.
 * La liste des options s'ouvre dans la surcouche du document, hors du canvas.
 * Couleur du panneau : `panelClass` `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/select.scss` pour le fond, `option.scss` pour les options), sur les thèmes du design system
 * uniquement ; sans classe, le rendu de Material (`surface-container`). Sous une palette Material (`azur`…), les classes
 * n'ont aucun effet. Le champ et le texte du déclencheur ne sont pas colorés.
 * Un champ sans `mat-label` n'a pas de nom : il reçoit un `aria-label`.
 */
const meta = preview.meta({
  title: 'Formulaires/Liste déroulante',
  component: MatSelect,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [
        MatSelect,
        MatSelectTrigger,
        MatOption,
        MatOptgroup,
        MatFormField,
        MatLabel,
        MatError,
        MatPrefix,
        MatIcon,
        ReactiveFormsModule,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatSelect.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: [
        'appearance',
        'color',
        'label',
        'placeholder',
        'multiple',
        'state',
        'hideSingleSelectionIndicator',
        'disableOptionCentering',
      ],
    },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : rendu de Material, sans classe. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const APPEARANCES = ['fill', 'outline'] as const;
const STATES = ['enabled', 'disabled'] as const;

const DEFAULT_LABEL = 'Fruit';

interface PlaygroundArgs {
  appearance: (typeof APPEARANCES)[number];
  color: (typeof COLOR_OPTIONS)[number];
  label: string;
  placeholder: string;
  multiple: boolean;
  state: (typeof STATES)[number];
  hideSingleSelectionIndicator: boolean;
  disableOptionCentering: boolean;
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

/** Échappe le texte écrit en contenu d'un gabarit Angular : HTML, `{`, `}`, `@`, et `{{` neutralisé. */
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
 * HTML du champ, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * Seuls les attributs qui s'écartent du défaut de Material sont écrits (hors `appearance`, toujours écrit) ; `default` n'écrit
 * aucun `panelClass` ; sans libellé, le `mat-select` reçoit un `aria-label`.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const appearance = APPEARANCES.find((candidate) => candidate === args.appearance) ?? 'fill';
  const color = COLORS.find((candidate) => candidate === args.color);
  const label = typeof args.label === 'string' ? args.label.trim() : DEFAULT_LABEL;
  const placeholder = typeof args.placeholder === 'string' ? args.placeholder : '';

  const attributes = [
    color ? `panelClass="${color}"` : '',
    args.multiple ? 'multiple' : '',
    placeholder ? `placeholder="${escapeAttribute(placeholder)}"` : '',
    args.state === 'disabled' ? 'disabled' : '',
    args.hideSingleSelectionIndicator ? 'hideSingleSelectionIndicator' : '',
    args.disableOptionCentering ? 'disableOptionCentering' : '',
    label ? '' : `aria-label="${DEFAULT_LABEL}"`,
  ].filter(Boolean);

  return [
    `<mat-form-field appearance="${appearance}">`,
    label ? `  <mat-label>${escapeText(label)}</mat-label>` : '',
    `  <${['mat-select', ...attributes].join(' ')}>`,
    '    <mat-option value="pomme">Pomme</mat-option>',
    '    <mat-option value="poire">Poire</mat-option>',
    '    <mat-option value="cerise">Cerise</mat-option>',
    '  </mat-select>',
    '</mat-form-field>',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Mise en page autour des exemples, jamais sur un composant. */
const GRID =
  'display: grid; grid-template-columns: repeat(auto-fit, 260px); gap: 16px 24px; justify-content: center; width: min(544px, 90vw)';

/** Un exemple : son libellé au-dessus du champ, qui garde sa largeur naturelle comme sur la page du catalogue. */
function cell(label: string, html: string): string {
  return `<div style="display: flex; flex-direction: column; align-items: flex-start"><span>${label}</span>${html}</div>`;
}

/** Attend le panneau ouvert et le rend : il est hors du canvas, on le cherche dans le document. */
function opened(): Promise<HTMLElement> {
  return screen.findByRole('listbox', {}, { timeout: 3000 });
}

/** Attend le retrait de tout panneau. */
function closed(): Promise<void> {
  return waitFor(() => expect(screen.queryByRole('listbox')).toBeNull(), { timeout: 3000 });
}

/** Touche envoyée au champ : Material lit `event.keyCode`, que `userEvent.keyboard` ne renseigne pas. */
function press(element: HTMLElement, key: 'Enter' | ' ' | 'ArrowDown' | 'Escape'): void {
  const keyCode = { Enter: 13, ' ': 32, ArrowDown: 40, Escape: 27 }[key];
  element.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      code: key === ' ' ? 'Space' : key,
      keyCode,
      bubbles: true,
    }),
  );
}

/**
 * Apparence, couleur, libellé, placeholder, choix multiple, état et comportements en contrôles ; le code d'intégration
 * s'affiche sous l'aperçu, sur la page Docs. Libellé vide : le champ est nommé par `aria-label`.
 * La couleur ne se voit qu'une fois le panneau ouvert, et les classes n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    appearance: 'fill',
    color: 'default',
    label: DEFAULT_LABEL,
    placeholder: '',
    multiple: false,
    state: 'enabled',
    hideSingleSelectionIndicator: false,
    disableOptionCentering: false,
  } as PlaygroundArgs,
  argTypes: {
    appearance: {
      control: 'inline-radio',
      options: APPEARANCES,
      description: 'Apparence du mat-form-field',
    },
    color: {
      control: 'select',
      options: COLOR_OPTIONS,
      description:
        'Classe de couleur passée à panelClass (default : aucune) ; visible panneau ouvert',
      table: { category: '' },
    },
    label: {
      control: 'text',
      description: 'Texte du mat-label (vide : sans libellé, nommé par aria-label)',
    },
    placeholder: {
      control: 'text',
      description: 'Texte affiché dans le champ vide',
      table: { category: '' },
    },
    multiple: { control: 'boolean', description: 'Choix multiple', table: { category: '' } },
    state: { control: 'inline-radio', options: STATES, description: 'Champ activé ou désactivé' },
    hideSingleSelectionIndicator: {
      control: 'boolean',
      description: 'Sans coche sur l’option choisie',
      table: { category: '' },
    },
    disableOptionCentering: {
      control: 'boolean',
      description: 'Ne pas centrer l’option choisie sur le champ',
      table: { category: '' },
    },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) =>
          playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: playgroundHtml(args as unknown as Partial<PlaygroundArgs>) }),
  // Suit les contrôles : nom et état du champ, puis (s'il est activé) ouverture, options, couleur et sélection.
  play: async ({ args, canvas, userEvent }) => {
    const { color, label, multiple, state } = args as unknown as PlaygroundArgs;
    const select = canvas.getByRole('combobox', { name: label?.trim() || DEFAULT_LABEL });
    await expect(select).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(select).toHaveAttribute('aria-expanded', 'false');
    await expect(select).toHaveAttribute('aria-disabled', String(state === 'disabled'));

    await userEvent.click(select);
    if (state === 'disabled') {
      await expect(select).toHaveAttribute('aria-expanded', 'false');
      await expect(screen.queryByRole('listbox')).toBeNull();
      return;
    }

    const panel = await opened();
    await expect(select).toHaveAttribute('aria-expanded', 'true');
    await expect(within(panel).getAllByRole('option')).toHaveLength(3);
    await expect(panel).toHaveAttribute('aria-multiselectable', String(Boolean(multiple)));
    for (const candidate of COLORS) {
      if (candidate === color) {
        await expect(panel).toHaveClass(candidate);
      } else {
        await expect(panel).not.toHaveClass(candidate);
      }
    }

    await userEvent.click(within(panel).getByRole('option', { name: 'Poire' }));
    if (multiple) {
      press(select, 'Escape');
    }
    await closed();
    await expect(select).toHaveTextContent('Poire');
    select.blur();
  },
});

/** Section « Sélection » du catalogue : simple, contour avec valeur, choix multiple et groupes. */
export const Selection = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select>
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
    <mat-option value="cerise">Cerise</mat-option>
  </mat-select>
</mat-form-field>

<!-- Contour, avec valeur -->
<mat-form-field appearance="outline">
  <mat-label>Fruit</mat-label>
  <mat-select value="poire">
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
  </mat-select>
</mat-form-field>

<!-- Choix multiple -->
<mat-form-field>
  <mat-label>Fruits</mat-label>
  <mat-select multiple [value]="['pomme', 'cerise']">
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
    <mat-option value="cerise">Cerise</mat-option>
  </mat-select>
</mat-form-field>

<!-- Groupes -->
<mat-form-field>
  <mat-label>Aliment</mat-label>
  <mat-select>
    <mat-optgroup label="Fruits">
      <mat-option value="pomme">Pomme</mat-option>
    </mat-optgroup>
    <mat-optgroup label="Légumes">
      <mat-option value="carotte">Carotte</mat-option>
    </mat-optgroup>
  </mat-select>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${cell(
          'Simple',
          `<mat-form-field>
            <mat-label>Fruit</mat-label>
            <mat-select>
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
              <mat-option value="cerise">Cerise</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Contour, avec valeur',
          `<mat-form-field appearance="outline">
            <mat-label>Fruit</mat-label>
            <mat-select value="poire">
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Choix multiple',
          `<mat-form-field>
            <mat-label>Fruits</mat-label>
            <mat-select multiple [value]="['pomme', 'cerise']">
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
              <mat-option value="cerise">Cerise</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Groupes',
          `<mat-form-field>
            <mat-label>Aliment</mat-label>
            <mat-select>
              <mat-optgroup label="Fruits">
                <mat-option value="pomme">Pomme</mat-option>
              </mat-optgroup>
              <mat-optgroup label="Légumes">
                <mat-option value="carotte">Carotte</mat-option>
              </mat-optgroup>
            </mat-select>
          </mat-form-field>`,
        )}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const [simple, outline] = canvas.getAllByRole('combobox', { name: 'Fruit' });
    const multiple = canvas.getByRole('combobox', { name: 'Fruits' });
    const groups = canvas.getByRole('combobox', { name: 'Aliment' });
    const option = (panel: HTMLElement, name: string) =>
      within(panel).getByRole('option', { name });

    // Clic : le panneau s'ouvre, l'option choisie s'affiche dans le champ et le panneau se ferme.
    await expect(simple).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(simple).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(simple);
    let panel = await opened();
    await expect(simple).toHaveAttribute('aria-expanded', 'true');
    await expect(within(panel).getAllByRole('option')).toHaveLength(3);
    // Largeur par défaut (`auto`) : celle du champ.
    await expect(panel.getBoundingClientRect().width).toBeCloseTo(
      simple.closest('mat-form-field')!.getBoundingClientRect().width,
      0,
    );
    await userEvent.click(option(panel, 'Poire'));
    await closed();
    await expect(simple).toHaveTextContent('Poire');
    await userEvent.click(simple);
    panel = await opened();
    await expect(option(panel, 'Poire')).toHaveAttribute('aria-selected', 'true');
    await expect(option(panel, 'Pomme')).toHaveAttribute('aria-selected', 'false');
    press(simple, 'Escape');
    await closed();
    await expect(simple).toHaveAttribute('aria-expanded', 'false');

    // Clavier, champ fermé : la flèche change la sélection sans ouvrir ; Entrée et Espace ouvrent.
    press(simple, 'ArrowDown');
    await waitFor(() => expect(simple).toHaveTextContent('Cerise'));
    await expect(screen.queryByRole('listbox')).toBeNull();
    press(simple, ' ');
    await opened();
    press(simple, 'Escape');
    await closed();

    // Panneau ouvert : les flèches déplacent l'option active, Entrée la choisit.
    await expect(outline).toHaveTextContent('Poire');
    await userEvent.click(outline);
    press(outline, 'Escape');
    await closed();
    press(outline, 'Enter');
    panel = await opened();
    await waitFor(() =>
      expect(outline).toHaveAttribute('aria-activedescendant', option(panel, 'Poire').id),
    );
    press(outline, 'Escape');
    await closed();
    press(simple, 'Enter');
    panel = await opened();
    await waitFor(() =>
      expect(simple).toHaveAttribute('aria-activedescendant', option(panel, 'Cerise').id),
    );
    // Retour au début de la liste, puis une option plus bas.
    simple.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', code: 'Home', keyCode: 36, bubbles: true }),
    );
    await waitFor(() =>
      expect(simple).toHaveAttribute('aria-activedescendant', option(panel, 'Pomme').id),
    );
    press(simple, 'ArrowDown');
    await waitFor(() =>
      expect(simple).toHaveAttribute('aria-activedescendant', option(panel, 'Poire').id),
    );
    press(simple, 'Enter');
    await closed();
    await expect(simple).toHaveTextContent('Poire');

    // Choix multiple : la flèche ouvre le panneau, un clic ajoute sans le fermer.
    press(multiple, 'ArrowDown');
    panel = await opened();
    await expect(panel).toHaveAttribute('aria-multiselectable', 'true');
    await expect(option(panel, 'Pomme')).toHaveAttribute('aria-selected', 'true');
    await expect(option(panel, 'Poire')).toHaveAttribute('aria-selected', 'false');
    await expect(option(panel, 'Cerise')).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(option(panel, 'Poire'));
    await waitFor(() => expect(option(panel, 'Poire')).toHaveAttribute('aria-selected', 'true'));
    await expect(multiple).toHaveAttribute('aria-expanded', 'true');
    await expect(multiple).toHaveTextContent('Pomme, Poire, Cerise');
    press(multiple, 'Escape');
    await closed();

    // Groupes nommés.
    await userEvent.click(groups);
    panel = await opened();
    await expect(within(panel).getByRole('group', { name: 'Fruits' })).toContainElement(
      option(panel, 'Pomme'),
    );
    await expect(within(panel).getByRole('group', { name: 'Légumes' })).toContainElement(
      option(panel, 'Carotte'),
    );
    press(groups, 'Escape');
    await closed();
    groups.blur();
  },
});

/** Section « États » du catalogue : option désactivée, champ désactivé et champ en erreur. */
export const States = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Option désactivée -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select>
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire" disabled>Poire (épuisée)</mat-option>
  </mat-select>
</mat-form-field>

<!-- Désactivé -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select disabled>
    <mat-option value="pomme">Pomme</mat-option>
  </mat-select>
</mat-form-field>

<!-- Avec erreur : fruit est un FormControl obligatoire, marqué « touché » -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select [formControl]="fruit">
    <mat-option value="pomme">Pomme</mat-option>
  </mat-select>
  <mat-error>Le fruit est obligatoire.</mat-error>
</mat-form-field>`,
      },
    },
  },
  render: () => {
    // Même contrôle que la page du catalogue : obligatoire, vide et touché, donc en erreur dès l'affichage.
    const fruit = new FormControl('', { nonNullable: true, validators: Validators.required });
    fruit.markAsTouched();
    return {
      props: { fruit },
      template: `
        <div style="${GRID}">
          ${cell(
            'Option désactivée',
            `<mat-form-field>
              <mat-label>Fruit</mat-label>
              <mat-select>
                <mat-option value="pomme">Pomme</mat-option>
                <mat-option value="poire" disabled>Poire (épuisée)</mat-option>
              </mat-select>
            </mat-form-field>`,
          )}
          ${cell(
            'Désactivé',
            `<mat-form-field>
              <mat-label>Fruit</mat-label>
              <mat-select disabled>
                <mat-option value="pomme">Pomme</mat-option>
              </mat-select>
            </mat-form-field>`,
          )}
          ${cell(
            'Avec erreur',
            `<mat-form-field>
              <mat-label>Fruit</mat-label>
              <mat-select [formControl]="fruit">
                <mat-option value="pomme">Pomme</mat-option>
              </mat-select>
              <mat-error>Le fruit est obligatoire.</mat-error>
            </mat-form-field>`,
          )}
        </div>
      `,
    };
  },
  play: async ({ canvas, userEvent }) => {
    const [withDisabledOption, disabled, invalid] = canvas.getAllByRole('combobox', {
      name: 'Fruit',
    });

    await userEvent.click(withDisabledOption);
    const panel = await opened();
    const soldOut = within(panel).getByRole('option', { name: 'Poire (épuisée)' });
    await expect(soldOut).toHaveAttribute('aria-disabled', 'true');
    soldOut.click();
    await new Promise((resolve) => setTimeout(resolve, 300));
    await expect(soldOut).toHaveAttribute('aria-selected', 'false');
    await expect(withDisabledOption).toHaveAttribute('aria-expanded', 'true');
    press(withDisabledOption, 'Escape');
    await closed();
    // Rien n’est choisi : le champ fermé reste vide.
    await expect(withDisabledOption.textContent?.trim()).toBe('');
    withDisabledOption.blur();

    await expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await expect(disabled).toHaveAttribute('tabindex', '-1');
    disabled.click();
    press(disabled, 'Enter');
    await new Promise((resolve) => setTimeout(resolve, 300));
    await expect(disabled).toHaveAttribute('aria-expanded', 'false');
    await expect(screen.queryByRole('listbox')).toBeNull();

    await expect(invalid).toHaveAttribute('aria-invalid', 'true');
    await expect(invalid).toHaveAttribute('aria-required', 'true');
    await expect(invalid).toHaveAccessibleDescription('Le fruit est obligatoire.');
    await expect(canvas.getByText('Le fruit est obligatoire.')).toBeVisible();
    await expect(withDisabledOption).toHaveAttribute('aria-invalid', 'false');
  },
});

/** Section « Présentation et comportements » du catalogue. */
export const Options = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Placeholder seul -->
<mat-form-field>
  <mat-select placeholder="Choisir un fruit" aria-label="Fruit">
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
  </mat-select>
</mat-form-field>

<!-- Avec icône préfixe -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-icon matPrefix>nutrition</mat-icon>
  <mat-select>
    <mat-option value="pomme">Pomme</mat-option>
  </mat-select>
</mat-form-field>

<!-- Déclencheur personnalisé -->
<mat-form-field>
  <mat-label>Fruits</mat-label>
  <mat-select multiple [value]="['pomme', 'cerise']">
    <mat-select-trigger>Pomme (+1 autre)</mat-select-trigger>
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
    <mat-option value="cerise">Cerise</mat-option>
  </mat-select>
</mat-form-field>

<!-- Sans coche de sélection -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select value="pomme" hideSingleSelectionIndicator>
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
  </mat-select>
</mat-form-field>

<!-- Panneau sous le champ -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select disableOptionCentering>
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
  </mat-select>
</mat-form-field>

<!-- Option vide sélectionnable -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select [canSelectNullableOptions]="true" value="pomme">
    <mat-option [value]="null">Aucun</mat-option>
    <mat-option value="pomme">Pomme</mat-option>
  </mat-select>
</mat-form-field>

<!-- Panneau à largeur du contenu -->
<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select [panelWidth]="null">
    <mat-option value="pomme">Pomme golden bien mûre</mat-option>
    <mat-option value="poire">Poire</mat-option>
  </mat-select>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${cell(
          'Placeholder seul',
          `<mat-form-field>
            <mat-select placeholder="Choisir un fruit" aria-label="Fruit">
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Avec icône préfixe',
          `<mat-form-field>
            <mat-label>Fruit</mat-label>
            <mat-icon matPrefix>nutrition</mat-icon>
            <mat-select>
              <mat-option value="pomme">Pomme</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Déclencheur personnalisé',
          `<mat-form-field>
            <mat-label>Fruits</mat-label>
            <mat-select multiple [value]="['pomme', 'cerise']">
              <mat-select-trigger>Pomme (+1 autre)</mat-select-trigger>
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
              <mat-option value="cerise">Cerise</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Sans coche de sélection',
          `<mat-form-field>
            <mat-label>Fruit</mat-label>
            <mat-select value="pomme" hideSingleSelectionIndicator>
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Panneau sous le champ',
          `<mat-form-field>
            <mat-label>Fruit</mat-label>
            <mat-select disableOptionCentering>
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Option vide sélectionnable',
          `<mat-form-field>
            <mat-label>Fruit</mat-label>
            <mat-select [canSelectNullableOptions]="true" value="pomme">
              <mat-option [value]="null">Aucun</mat-option>
              <mat-option value="pomme">Pomme</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
        ${cell(
          'Panneau à largeur du contenu',
          `<mat-form-field>
            <mat-label>Fruit</mat-label>
            <mat-select [panelWidth]="null">
              <mat-option value="pomme">Pomme golden bien mûre</mat-option>
              <mat-option value="poire">Poire</mat-option>
            </mat-select>
          </mat-form-field>`,
        )}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Dans l'ordre de la grille ; « Déclencheur personnalisé » est le seul nommé « Fruits ».
    const [placeholder, prefix, noCheck, below, nullable, contentWidth] = canvas.getAllByRole(
      'combobox',
      { name: 'Fruit' },
    );
    const width = (element: Element) => element.getBoundingClientRect().width;
    const fieldWidth = (select: HTMLElement) => width(select.closest('mat-form-field')!);
    const open = async (select: HTMLElement) => {
      await userEvent.click(select);
      return opened();
    };
    const close = async (select: HTMLElement) => {
      press(select, 'Escape');
      await closed();
      select.blur();
    };

    await expect(placeholder).toHaveTextContent('Choisir un fruit');
    await expect(prefix.closest('mat-form-field')).toHaveTextContent('nutrition');
    await expect(canvas.getByRole('combobox', { name: 'Fruits' })).toHaveTextContent(
      'Pomme (+1 autre)',
    );

    // Sans coche : l'option choisie n'a pas de `mat-pseudo-checkbox`.
    let panel = await open(noCheck);
    let chosen = within(panel).getByRole('option', { name: 'Pomme' });
    await expect(chosen).toHaveAttribute('aria-selected', 'true');
    await expect(chosen.querySelector('mat-pseudo-checkbox')).toBeNull();
    await close(noCheck);

    panel = await open(below);
    await expect(within(panel).getAllByRole('option')).toHaveLength(2);
    await expect(panel.getBoundingClientRect().top).toBeGreaterThan(
      below.getBoundingClientRect().bottom,
    );
    await close(below);

    // Option vide : « Aucun » est accepté et s'affiche, avec la coche.
    await expect(nullable).toHaveTextContent('Pomme');
    panel = await open(nullable);
    await userEvent.click(within(panel).getByRole('option', { name: 'Aucun' }));
    await closed();
    await expect(nullable).toHaveTextContent('Aucun');
    await expect(nullable).not.toHaveTextContent('Pomme');
    panel = await open(nullable);
    chosen = within(panel).getByRole('option', { name: 'Aucun' });
    await expect(chosen).toHaveAttribute('aria-selected', 'true');
    await expect(chosen.querySelector('mat-pseudo-checkbox')).not.toBeNull();
    await close(nullable);

    // `[panelWidth]="null"` : le panneau suit son contenu, ici plus large que le champ.
    panel = await open(contentWidth);
    await waitFor(() => expect(width(panel)).toBeGreaterThan(fieldWidth(contentWidth)));
    await close(contentWidth);
  },
});

/**
 * Le rendu sans classe (`default`) puis les 7 couleurs, une liste par ligne avec « Pomme » choisie. La couleur du panneau
 * (fond, texte des options, option choisie) ne se voit qu'une fois la liste ouverte, donc une à la fois.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-form-field>
  <mat-label>Fruit</mat-label>
  <mat-select value="pomme">
    <mat-option value="pomme">Pomme</mat-option>
    <mat-option value="poire">Poire</mat-option>
    <mat-option value="cerise">Cerise</mat-option>
  </mat-select>
</mat-form-field>

<!-- Couleurs : même champ et mêmes options, seul le panelClass change -->
<mat-select value="pomme" panelClass="primary">…</mat-select>
<mat-select value="pomme" panelClass="secondary">…</mat-select>
<mat-select value="pomme" panelClass="tertiary">…</mat-select>
<mat-select value="pomme" panelClass="error">…</mat-select>
<mat-select value="pomme" panelClass="success">…</mat-select>
<mat-select value="pomme" panelClass="info">…</mat-select>
<mat-select value="pomme" panelClass="warning">…</mat-select>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 8px">
        ${COLOR_OPTIONS.map(
          (
            color,
          ) => `<div style="display: grid; grid-template-columns: 80px auto; align-items: baseline; gap: 16px">
          <span>${color}</span>
          <mat-form-field>
            <mat-label>Fruit</mat-label>
            <mat-select value="pomme"${color === 'default' ? '' : ` panelClass="${color}"`}>
              <mat-option value="pomme">Pomme</mat-option>
              <mat-option value="poire">Poire</mat-option>
              <mat-option value="cerise">Cerise</mat-option>
            </mat-select>
          </mat-form-field>
        </div>`,
        ).join('')}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const selects = canvas.getAllByRole('combobox', { name: 'Fruit' });
    await expect(selects).toHaveLength(COLOR_OPTIONS.length);
    // Les classes n'agissent que sous un thème du design system.
    const designSystem = /\btheme-app/.test(document.documentElement.className);
    /** Couleur calculée d'une variable du thème. */
    const resolve = (variable: string) => {
      const probe = document.body.appendChild(document.createElement('div'));
      probe.style.backgroundColor = `var(${variable})`;
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    };

    let neutral = '';
    for (const [index, color] of COLOR_OPTIONS.entries()) {
      await userEvent.click(selects[index]);
      const panel = await opened();
      await expect(within(panel).getByRole('option', { name: 'Pomme' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      const background = getComputedStyle(panel).backgroundColor;
      if (color === 'default') {
        neutral = background;
        await expect(background).toBe(resolve('--mat-sys-surface-container'));
      } else if (designSystem) {
        const family = ['success', 'info', 'warning'].includes(color) ? 'app-color' : 'mat-sys';
        await expect(background).not.toBe(neutral);
        await expect(background).toBe(resolve(`--${family}-${color}-container`));
      } else {
        await expect(background).toBe(neutral);
      }
      press(selects[index], 'Escape');
      await closed();
      selects[index].blur();
    }
  },
});
