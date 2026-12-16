import { moduleMetadata } from '@storybook/angular-vite';
import { MatCheckbox } from '@angular/material/checkbox';
import { expect, waitFor } from 'storybook/test';
import preview from '../preview';

/**
 * Case à cocher (`mat-checkbox`) : mêmes exemples que la page `/composants/case-a-cocher` du catalogue, sans les couleurs.
 * Aucune surcharge de styles : l'apparence vient du thème.
 */
const meta = preview.meta({
  title: 'Formulaires/Case à cocher',
  component: MatCheckbox,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatCheckbox] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatCheckbox.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['checked', 'indeterminate', 'state', 'labelPosition', 'required', 'label', 'ariaLabel'] },
  },
});

const STATES = ['enabled', 'disabled', 'disabled (focusable)'] as const;
const LABEL_POSITIONS = ['after', 'before'] as const;

interface PlaygroundArgs {
  checked: boolean;
  indeterminate: boolean;
  state: (typeof STATES)[number];
  labelPosition: (typeof LABEL_POSITIONS)[number];
  required: boolean;
  label: string;
  ariaLabel: string;
}

/**
 * Échappe le texte pour un gabarit Angular (HTML, interpolation et blocs de contrôle).
 * Angular décode les entités avant de chercher les interpolations : une suite d'accolades ouvrantes
 * (`{{`) doit donc être écrite comme une chaîne interpolée, pas en `&#123;&#123;`.
 */
function escapeTemplate(text: string): string {
  return text.replace(/\{{2,}|[&<>"{}@]/g, (match) => {
    switch (match) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case '{':
        return '&#123;';
      case '}':
        return '&#125;';
      case '@':
        return '&#64;';
      default:
        return `{{ '${match}' }}`;
    }
  });
}

/**
 * HTML de la case, sur une ligne : sert au rendu et au code d'intégration de la page Docs.
 * `after` est la position par défaut (aucun attribut) ; sans libellé visible, la case est nommée par `aria-label`.
 */
function playgroundHtml({ checked, indeterminate, state, labelPosition, required, label, ariaLabel }: PlaygroundArgs): string {
  const text = label.trim();
  const attributes = [
    checked ? 'checked' : '',
    indeterminate ? '[indeterminate]="true"' : '',
    labelPosition === 'before' ? 'labelPosition="before"' : '',
    required ? 'required' : '',
    state === 'disabled' ? 'disabled' : state === 'disabled (focusable)' ? '[disabledInteractive]="true" disabled' : '',
    text ? '' : `aria-label="${escapeTemplate(ariaLabel.trim() || 'Case à cocher')}"`,
  ]
    .filter(Boolean)
    .map((attribute) => ` ${attribute}`)
    .join('');
  return text ? `<mat-checkbox${attributes}>${escapeTemplate(text)}</mat-checkbox>` : `<mat-checkbox${attributes} />`;
}

/**
 * Tous les réglages en contrôles. Le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * Les états survol, appui et focus ne peuvent pas être forcés par Storybook : survoler, cliquer ou tabuler la case.
 */
export const Playground = meta.story({
  args: {
    checked: false,
    indeterminate: false,
    state: 'enabled',
    labelPosition: 'after',
    required: false,
    label: 'Libellé',
    ariaLabel: 'Tout sélectionner',
  } as PlaygroundArgs,
  argTypes: {
    checked: { control: 'boolean', description: 'Cochée', table: { category: '' } },
    indeterminate: { control: 'boolean', description: 'Indéterminée : sélection partielle (prime sur checked à l’affichage)', table: { category: '' } },
    state: { control: 'inline-radio', options: STATES, description: 'disabled, ou disabled avec disabledInteractive' },
    labelPosition: { control: 'inline-radio', options: LABEL_POSITIONS, description: 'Position du libellé (after : aucun attribut)', table: { category: '' } },
    required: { control: 'boolean', description: 'Requise (sans changement visible)', table: { category: '' } },
    label: { control: 'text', description: 'Texte visible (vide : case sans libellé visible, nommée par ariaLabel)' },
    ariaLabel: { control: 'text', description: 'Nom accessible, utilisé seulement quand label est vide', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as PlaygroundArgs),
      },
    },
  },
  render: (args) => ({ template: playgroundHtml(args as unknown as PlaygroundArgs) }),
});

/** Décochée, cochée et indéterminée : clic et Espace basculent la case, Entrée ne fait rien. */
export const States = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-checkbox>Décochée</mat-checkbox>
<mat-checkbox checked>Cochée</mat-checkbox>
<mat-checkbox [indeterminate]="true">Indéterminée</mat-checkbox>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 16px">
        <mat-checkbox>Décochée</mat-checkbox>
        <mat-checkbox checked>Cochée</mat-checkbox>
        <mat-checkbox [indeterminate]="true">Indéterminée</mat-checkbox>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const unchecked = canvas.getByRole('checkbox', { name: 'Décochée' });
    const checked = canvas.getByRole('checkbox', { name: 'Cochée' });
    const indeterminate = canvas.getByRole('checkbox', { name: 'Indéterminée' });
    await expect(unchecked).not.toBeChecked();
    await expect(checked).toBeChecked();
    await expect(indeterminate).not.toBeChecked();
    await expect(indeterminate).toHaveAttribute('aria-checked', 'mixed');

    await userEvent.click(unchecked);
    await expect(unchecked).toBeChecked();

    unchecked.focus();
    await userEvent.keyboard(' ');
    await expect(unchecked).not.toBeChecked();

    // Material retire l'état indéterminé de façon asynchrone.
    await userEvent.click(indeterminate);
    await waitFor(() => expect(indeterminate).not.toHaveAttribute('aria-checked'));
    await expect(indeterminate).toBeChecked();

    await expect(checked).toBeChecked();
  },
});

/** Section « Désactivées » du catalogue, et l'indéterminée : une case désactivée ne bascule pas et ne prend pas le focus. */
export const Disabled = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-checkbox disabled>Décochée</mat-checkbox>
<mat-checkbox checked disabled>Cochée</mat-checkbox>
<mat-checkbox [indeterminate]="true" disabled>Indéterminée</mat-checkbox>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 16px">
        <mat-checkbox disabled>Décochée</mat-checkbox>
        <mat-checkbox checked disabled>Cochée</mat-checkbox>
        <mat-checkbox [indeterminate]="true" disabled>Indéterminée</mat-checkbox>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const unchecked = canvas.getByRole('checkbox', { name: 'Décochée' });
    const checked = canvas.getByRole('checkbox', { name: 'Cochée' });
    const indeterminate = canvas.getByRole('checkbox', { name: 'Indéterminée' });
    await expect(unchecked).toBeDisabled();
    await expect(checked).toBeDisabled();
    await expect(indeterminate).toBeDisabled();

    // userEvent refuse d'agir sur une case désactivée, et un événement synthétique la basculerait :
    // seule la méthode native click() respecte `disabled`.
    unchecked.click();
    checked.click();
    indeterminate.click();
    await expect(unchecked).not.toBeChecked();
    await expect(checked).toBeChecked();
    await expect(indeterminate).not.toBeChecked();
    await expect(indeterminate).toHaveAttribute('aria-checked', 'mixed');

    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.tab();
    await expect(unchecked).not.toHaveFocus();
    await expect(checked).not.toHaveFocus();
    await expect(indeterminate).not.toHaveFocus();
  },
});

/** Libellé avant la case, et case requise (attribut natif `required`, sans astérisque). */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-checkbox labelPosition="before">Libellé avant</mat-checkbox>
<mat-checkbox required>J’accepte les conditions</mat-checkbox>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 16px">
        <mat-checkbox labelPosition="before">Libellé avant</mat-checkbox>
        <mat-checkbox required>J’accepte les conditions</mat-checkbox>
      </div>
    `,
  }),
});

/** Désactivée mais focalisable, et sans ondulation à l'appui. */
export const Options = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-checkbox [disabledInteractive]="true" disabled>Désactivée, focalisable</mat-checkbox>
<mat-checkbox [disableRipple]="true">Sans effet d’ondulation</mat-checkbox>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 16px">
        <mat-checkbox [disabledInteractive]="true" disabled>Désactivée, focalisable</mat-checkbox>
        <mat-checkbox [disableRipple]="true">Sans effet d’ondulation</mat-checkbox>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const focusable = canvas.getByRole('checkbox', { name: 'Désactivée, focalisable' });
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.tab();
    await expect(focusable).toHaveFocus();
    await expect(focusable).toHaveAttribute('aria-disabled', 'true');
    await expect(focusable).not.toHaveAttribute('disabled');

    await userEvent.keyboard(' ');
    await expect(focusable).not.toBeChecked();
    await userEvent.click(focusable);
    await expect(focusable).not.toBeChecked();
  },
});

/** Cases imbriquées, exemple statique : la logique entre « Tout sélectionner » et les cases enfants reste à écrire dans l'application. */
export const Nested = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-checkbox [indeterminate]="true">Tout sélectionner</mat-checkbox>
<ul>
  <li><mat-checkbox checked>Premier</mat-checkbox></li>
  <li><mat-checkbox>Second</mat-checkbox></li>
</ul>`,
      },
    },
  },
  render: () => ({
    template: `
      <mat-checkbox [indeterminate]="true">Tout sélectionner</mat-checkbox>
      <ul style="margin: 0; padding: 0; padding-inline-start: 32px; list-style: none">
        <li><mat-checkbox checked>Premier</mat-checkbox></li>
        <li><mat-checkbox>Second</mat-checkbox></li>
      </ul>
    `,
  }),
});
