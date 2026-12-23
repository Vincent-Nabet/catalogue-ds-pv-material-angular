import { Injectable } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatStep, MatStepper, MatStepperIcon, MatStepperIntl, MatStepperNext, MatStepperPrevious } from '@angular/material/stepper';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../preview';

/** Libellés français des étapes : garder aligné sur `StepperIntlFr` de `src/app/core/i18n/intl-fr.ts` (rien n'est importé de `src/app/`). */
@Injectable()
class StepperIntlFr extends MatStepperIntl {
  override optionalLabel = 'Optionnel';
  override completedLabel = 'Terminée';
  override editableLabel = 'Modifiable';
}

/**
 * Étapes (`mat-stepper`) : mêmes exemples que la page `/composants/etapes` du catalogue.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/stepper.scss`),
 * sur les thèmes du design system uniquement ; `primary` est le défaut de Material (aucune classe). La couleur touche la pastille
 * des étapes sélectionnée, terminée et modifiable, et le trait de liaison. Sous une palette Material (`azur`…), les étapes
 * gardent la couleur du thème.
 * En horizontal, Material pose `tablist` / `tab` / `tabpanel` ; en vertical, des en-têtes `button` (`aria-expanded`,
 * `aria-current="step"`) et des contenus `region`.
 */
const meta = preview.meta({
  title: 'Mise en page/Étapes',
  component: MatStepper,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [MatStepper, MatStep, MatStepperNext, MatStepperPrevious, MatStepperIcon, MatButton, MatIcon],
      providers: [{ provide: MatStepperIntl, useClass: StepperIntlFr }],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatStepper.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['orientation', 'linear', 'labelPosition', 'headerPosition', 'selectedIndex', 'optional', 'color'] },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const ORIENTATIONS = ['horizontal', 'vertical'] as const;
const LABEL_POSITIONS = ['end', 'bottom'] as const;
const HEADER_POSITIONS = ['top', 'bottom'] as const;

/** 420 px comme le `minWidth` de la page : un minimum, l'en-tête à trois libellés le dépasse de peu (sinon ils sont tronqués). */
const DEMO_WIDTH = 'min-width: 420px; width: max-content';

interface PlaygroundArgs {
  orientation: (typeof ORIENTATIONS)[number];
  linear: boolean;
  labelPosition: (typeof LABEL_POSITIONS)[number];
  headerPosition: (typeof HEADER_POSITIONS)[number];
  selectedIndex: number;
  optional: boolean;
  color: (typeof COLORS)[number];
}

/** Index de l'étape sélectionnée : entier borné à 0–2 (Material refuse un index hors des étapes), 0 par défaut. */
function stepIndex(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(2, Math.max(0, Math.trunc(value))) : 0;
}

/**
 * HTML des trois étapes : sert au rendu et au code d'intégration de la page Docs. Seules les valeurs qui diffèrent du défaut sont
 * écrites ; `labelPosition` et `headerPosition` n'ont d'effet qu'en horizontal ; `primary` n'écrit aucune classe.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { orientation, linear, labelPosition, headerPosition, selectedIndex, optional, color } = args;
  const vertical = orientation === 'vertical';
  const index = stepIndex(selectedIndex);
  const attributes = [
    vertical ? 'orientation="vertical"' : '',
    linear === true ? 'linear' : '',
    !vertical && labelPosition === 'bottom' ? 'labelPosition="bottom"' : '',
    !vertical && headerPosition === 'bottom' ? 'headerPosition="bottom"' : '',
    index > 0 ? `[selectedIndex]="${index}"` : '',
    COLORS.some((candidate) => candidate === color) && color !== 'primary' ? `class="${color}"` : '',
  ].filter(Boolean);
  return `<mat-stepper${attributes.map((attribute) => ` ${attribute}`).join('')}>
  <mat-step label="Identité">
    <p>Saisir l’identité.</p>
    <button matButton matStepperNext>Suivant</button>
  </mat-step>
  <mat-step label="Adresse"${optional === true ? ' optional' : ''}>
    <p>Saisir l’adresse.</p>
    <button matButton matStepperPrevious>Retour</button>
    <button matButton matStepperNext>Suivant</button>
  </mat-step>
  <mat-step label="Validation">
    <p>Vérifier puis valider.</p>
    <button matButton matStepperPrevious>Retour</button>
  </mat-step>
</mat-stepper>`;
}

/** `event.keyCode` des touches lues par Material : `userEvent` ne le renseigne pas pour les flèches. */
const KEY_CODES = { Enter: 13, ' ': 32, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 } as const;

/** Envoie la touche à l'élément qui a le focus. */
function press(key: keyof typeof KEY_CODES): void {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode: KEY_CODES[key], bubbles: true, cancelable: true }));
}

function blur(): void {
  (document.activeElement as HTMLElement | null)?.blur();
}

/** Contenu que l'en-tête désigne par `aria-controls`. */
function contentOf(header: HTMLElement): HTMLElement {
  return document.getElementById(header.getAttribute('aria-controls') ?? '') as HTMLElement;
}

/**
 * Orientation, mode linéaire, position des libellés et de l'en-tête (horizontal seulement), étape sélectionnée, étape facultative
 * et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * En mode linéaire, une étape est considérée comme terminée dès qu'on l'a quittée par « Suivant ».
 * Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    orientation: 'horizontal',
    linear: false,
    labelPosition: 'end',
    headerPosition: 'top',
    selectedIndex: 0,
    optional: false,
    color: 'primary',
  } as PlaygroundArgs,
  argTypes: {
    orientation: { control: 'inline-radio', options: ORIENTATIONS, description: 'Orientation des étapes', table: { category: '' } },
    linear: { control: 'boolean', description: 'Mode linéaire : les étapes suivantes restent verrouillées', table: { category: '' } },
    labelPosition: {
      control: 'inline-radio',
      options: LABEL_POSITIONS,
      description: 'Libellés à côté (end) ou sous les pastilles (bottom)',
      table: { category: '' },
      if: { arg: 'orientation', eq: 'horizontal' },
    },
    headerPosition: {
      control: 'inline-radio',
      options: HEADER_POSITIONS,
      description: 'En-tête au-dessus ou sous le contenu',
      table: { category: '' },
      if: { arg: 'orientation', eq: 'horizontal' },
    },
    selectedIndex: {
      control: { type: 'number', min: 0, max: 2, step: 1 },
      description: 'Étape sélectionnée, de 0 à 2',
      table: { category: '' },
    },
    optional: { control: 'boolean', description: 'Marque l’étape « Adresse » comme facultative', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (primary : aucune)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: `<div style="${DEMO_WIDTH}">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>` }),
});

/** Section « Orientations » du catalogue : horizontale (trois étapes) puis verticale (deux étapes). */
export const Orientations = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Horizontal -->
<mat-stepper>
  <mat-step label="Identité">
    <p>Saisir l’identité.</p>
    <button matButton matStepperNext>Suivant</button>
  </mat-step>
  <mat-step label="Adresse">
    <p>Saisir l’adresse.</p>
    <button matButton matStepperPrevious>Retour</button>
    <button matButton matStepperNext>Suivant</button>
  </mat-step>
  <mat-step label="Validation">
    <p>Vérifier puis valider.</p>
    <button matButton matStepperPrevious>Retour</button>
  </mat-step>
</mat-stepper>

<!-- Vertical -->
<mat-stepper orientation="vertical">
  <mat-step label="Identité">
    <p>Saisir l’identité.</p>
    <button matButton matStepperNext>Suivant</button>
  </mat-step>
  <mat-step label="Adresse">
    <p>Saisir l’adresse.</p>
    <button matButton matStepperPrevious>Retour</button>
  </mat-step>
</mat-stepper>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 32px; ${DEMO_WIDTH}">
        <mat-stepper>
          <mat-step label="Identité">
            <p>Saisir l’identité.</p>
            <button matButton matStepperNext>Suivant</button>
          </mat-step>
          <mat-step label="Adresse">
            <p>Saisir l’adresse.</p>
            <button matButton matStepperPrevious>Retour</button>
            <button matButton matStepperNext>Suivant</button>
          </mat-step>
          <mat-step label="Validation">
            <p>Vérifier puis valider.</p>
            <button matButton matStepperPrevious>Retour</button>
          </mat-step>
        </mat-stepper>
        <mat-stepper orientation="vertical">
          <mat-step label="Identité">
            <p>Saisir l’identité.</p>
            <button matButton matStepperNext>Suivant</button>
          </mat-step>
          <mat-step label="Adresse">
            <p>Saisir l’adresse.</p>
            <button matButton matStepperPrevious>Retour</button>
          </mat-step>
        </mat-stepper>
      </div>
    `,
  }),
  play: async ({ canvasElement, userEvent }) => {
    const [horizontalStepper, verticalStepper] = Array.from(canvasElement.querySelectorAll<HTMLElement>('mat-stepper'));

    // Horizontal : liste d'onglets, un contenu nommé par son en-tête.
    const horizontal = within(horizontalStepper);
    await expect(horizontal.getByRole('tablist')).toHaveAttribute('aria-orientation', 'horizontal');
    const tabs = horizontal.getAllByRole('tab');
    await expect(tabs).toHaveLength(3);
    for (const [index, tab] of tabs.entries()) {
      await expect(tab).toHaveAttribute('aria-posinset', `${index + 1}`);
      await expect(tab).toHaveAttribute('aria-setsize', '3');
      await expect(tab).toHaveAttribute('aria-selected', `${index === 0}`);
      await expect(tab).toHaveAttribute('tabindex', index === 0 ? '0' : '-1');
      await expect(contentOf(tab)).toHaveAttribute('role', 'tabpanel');
      await expect(contentOf(tab)).toHaveAttribute('aria-labelledby', tab.id);
    }
    const panels = tabs.map(contentOf);

    // Tab n'atteint que l'en-tête actif, puis passe au contenu.
    blur();
    await userEvent.tab();
    await expect(tabs[0]).toHaveFocus();
    await userEvent.tab();
    await expect(tabs).not.toContain(document.activeElement);

    // « Suivant » et « Retour ».
    await userEvent.click(within(panels[0]).getByRole('button', { name: 'Suivant' }));
    await waitFor(() => expect(tabs[1]).toHaveAttribute('aria-selected', 'true'));
    await expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(await waitFor(() => within(panels[1]).getByRole('button', { name: 'Retour' })));
    await waitFor(() => expect(tabs[0]).toHaveAttribute('aria-selected', 'true'));

    // Flèches gauche et droite en boucle, Début, Fin ; Entrée et Espace sélectionnent.
    tabs[0].focus();
    for (const [key, target] of [
      ['ArrowRight', 1],
      ['ArrowRight', 2],
      ['ArrowRight', 0],
      ['ArrowLeft', 2],
      ['Home', 0],
      ['End', 2],
    ] as const) {
      press(key);
      await expect(tabs[target]).toHaveFocus();
    }
    await expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    press('Enter');
    await waitFor(() => expect(tabs[2]).toHaveAttribute('aria-selected', 'true'));
    press('Home');
    press(' ');
    await waitFor(() => expect(tabs[0]).toHaveAttribute('aria-selected', 'true'));

    // Vertical : boutons dépliables et régions, sans liste d'onglets.
    const vertical = within(verticalStepper);
    await expect(vertical.queryByRole('tablist')).toBeNull();
    const headers = [vertical.getByRole('button', { name: /Identité$/ }), vertical.getByRole('button', { name: /Adresse$/ })];
    for (const [index, header] of headers.entries()) {
      await expect(header).toHaveAttribute('aria-expanded', `${index === 0}`);
      await expect(header).toHaveAttribute('tabindex', index === 0 ? '0' : '-1');
      await expect(header).not.toHaveAttribute('aria-selected');
      await expect(contentOf(header)).toHaveAttribute('role', 'region');
      await expect(contentOf(header)).toHaveAttribute('aria-labelledby', header.id);
    }
    await expect(headers[0]).toHaveAttribute('aria-current', 'step');
    await expect(headers[1]).not.toHaveAttribute('aria-current');

    headers[0].focus();
    for (const [key, target] of [
      ['ArrowDown', 1],
      ['ArrowDown', 0],
      ['ArrowUp', 1],
      ['Home', 0],
      ['End', 1],
    ] as const) {
      press(key);
      await expect(headers[target]).toHaveFocus();
    }
    press('Enter');
    await waitFor(() => expect(headers[1]).toHaveAttribute('aria-current', 'step'));
    await expect(headers[1]).toHaveAttribute('aria-expanded', 'true');
    await expect(headers[0]).toHaveAttribute('aria-expanded', 'false');
    await expect(headers[0]).not.toHaveAttribute('aria-current');
    press('Home');
    press(' ');
    await waitFor(() => expect(headers[0]).toHaveAttribute('aria-current', 'step'));
    blur();
  },
});

/** Section « Comportements » du catalogue : étape facultative, puis mode linéaire. */
export const Behaviors = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Étape optionnelle -->
<mat-stepper>
  <mat-step label="Identité"><p>Première étape.</p></mat-step>
  <mat-step label="Société" optional><p>Étape facultative.</p></mat-step>
  <mat-step label="Validation"><p>Dernière étape.</p></mat-step>
</mat-stepper>

<!-- Mode linéaire -->
<mat-stepper linear>
  <mat-step label="Identité" [completed]="false">
    <p>Étape à compléter avant de continuer.</p>
  </mat-step>
  <mat-step label="Adresse"><p>Étape suivante verrouillée.</p></mat-step>
</mat-stepper>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 32px; ${DEMO_WIDTH}">
        <mat-stepper>
          <mat-step label="Identité"><p>Première étape.</p></mat-step>
          <mat-step label="Société" optional><p>Étape facultative.</p></mat-step>
          <mat-step label="Validation"><p>Dernière étape.</p></mat-step>
        </mat-stepper>
        <mat-stepper linear>
          <mat-step label="Identité" [completed]="false">
            <p>Étape à compléter avant de continuer.</p>
          </mat-step>
          <mat-step label="Adresse"><p>Étape suivante verrouillée.</p></mat-step>
        </mat-stepper>
      </div>
    `,
  }),
  play: async ({ canvasElement, userEvent }) => {
    const [optional, linear] = Array.from(canvasElement.querySelectorAll<HTMLElement>('mat-stepper'), (stepper) =>
      within(stepper).getAllByRole('tab'),
    );

    await expect(optional[1]).toHaveAccessibleName(/Société\s*Optionnel/);
    await expect(optional[0]).not.toHaveTextContent('Optionnel');
    await expect(optional[2]).not.toHaveTextContent('Optionnel');

    await expect(linear[0]).not.toHaveAttribute('aria-disabled');
    await expect(linear[1]).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(linear[1]);
    // Le clic sur l'autre stepper, qui aboutit, prouve que l'affichage a été rafraîchi avant de constater le refus.
    await userEvent.click(optional[1]);
    await waitFor(() => expect(optional[1]).toHaveAttribute('aria-selected', 'true'));
    await expect(linear[1]).toHaveAttribute('aria-selected', 'false');
    await expect(linear[0]).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(optional[0]);
    await waitFor(() => expect(optional[0]).toHaveAttribute('aria-selected', 'true'));
    blur();
  },
});

/** Section « Présentation des étapes » du catalogue : libellés, en-tête, étapes terminées, verrouillée, icônes personnalisées. */
export const Presentation = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Libellés sous les pastilles -->
<mat-stepper labelPosition="bottom">
  <mat-step label="Identité"><p>Première étape.</p></mat-step>
  <mat-step label="Adresse"><p>Deuxième étape.</p></mat-step>
  <mat-step label="Validation"><p>Dernière étape.</p></mat-step>
</mat-stepper>

<!-- En-tête en bas -->
<mat-stepper headerPosition="bottom">
  <mat-step label="Identité"><p>Première étape.</p></mat-step>
  <mat-step label="Adresse"><p>Deuxième étape.</p></mat-step>
</mat-stepper>

<!-- Étapes terminées -->
<mat-stepper [selectedIndex]="2">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Validation"><p>En cours.</p></mat-step>
</mat-stepper>

<!-- Étape non modifiable -->
<mat-stepper [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true" [editable]="false"><p>Verrouillée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
</mat-stepper>

<!-- Icônes personnalisées -->
<mat-stepper [selectedIndex]="2">
  <ng-template matStepperIcon="done"><mat-icon>check_circle</mat-icon></ng-template>
  <ng-template matStepperIcon="edit"><mat-icon>edit_note</mat-icon></ng-template>
  <mat-step label="Identité" [completed]="true"><p>Terminée, modifiable.</p></mat-step>
  <mat-step label="Adresse" [completed]="true" [editable]="false"><p>Terminée, verrouillée.</p></mat-step>
  <mat-step label="Validation"><p>En cours.</p></mat-step>
</mat-stepper>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 32px; ${DEMO_WIDTH}">
        <mat-stepper labelPosition="bottom">
          <mat-step label="Identité"><p>Première étape.</p></mat-step>
          <mat-step label="Adresse"><p>Deuxième étape.</p></mat-step>
          <mat-step label="Validation"><p>Dernière étape.</p></mat-step>
        </mat-stepper>
        <mat-stepper headerPosition="bottom">
          <mat-step label="Identité"><p>Première étape.</p></mat-step>
          <mat-step label="Adresse"><p>Deuxième étape.</p></mat-step>
        </mat-stepper>
        <mat-stepper [selectedIndex]="2">
          <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
          <mat-step label="Adresse" [completed]="true"><p>Terminée.</p></mat-step>
          <mat-step label="Validation"><p>En cours.</p></mat-step>
        </mat-stepper>
        <mat-stepper [selectedIndex]="1">
          <mat-step label="Identité" [completed]="true" [editable]="false"><p>Verrouillée.</p></mat-step>
          <mat-step label="Adresse"><p>En cours.</p></mat-step>
        </mat-stepper>
        <mat-stepper [selectedIndex]="2">
          <ng-template matStepperIcon="done"><mat-icon>check_circle</mat-icon></ng-template>
          <ng-template matStepperIcon="edit"><mat-icon>edit_note</mat-icon></ng-template>
          <mat-step label="Identité" [completed]="true"><p>Terminée, modifiable.</p></mat-step>
          <mat-step label="Adresse" [completed]="true" [editable]="false"><p>Terminée, verrouillée.</p></mat-step>
          <mat-step label="Validation"><p>En cours.</p></mat-step>
        </mat-stepper>
      </div>
    `,
  }),
  play: async ({ canvasElement, userEvent }) => {
    const [below, bottom, completed, locked, icons] = Array.from(canvasElement.querySelectorAll<HTMLElement>('mat-stepper'), (stepper) =>
      within(stepper),
    );

    // Libellé sous le numéro de la pastille.
    const belowTab = within(below.getAllByRole('tab')[0]);
    await expect(belowTab.getByText('Identité').getBoundingClientRect().top).toBeGreaterThan(
      belowTab.getByText('1').getBoundingClientRect().bottom,
    );
    // En-tête sous le contenu.
    await expect(bottom.getByRole('tablist').getBoundingClientRect().top).toBeGreaterThan(
      contentOf(bottom.getAllByRole('tab')[0]).getBoundingClientRect().top,
    );

    const done = completed.getAllByRole('tab');
    await expect(done[2]).toHaveAttribute('aria-selected', 'true');
    for (const tab of [done[0], done[1]]) {
      await expect(tab).toHaveAccessibleName(/^Modifiable/);
    }

    // Une étape non modifiable ne se rouvre pas ; une étape modifiable, si.
    const lockedTabs = locked.getAllByRole('tab');
    await expect(lockedTabs[0]).toHaveAccessibleName(/^Terminée/);
    await userEvent.click(lockedTabs[0]);
    await userEvent.click(done[0]);
    await waitFor(() => expect(done[0]).toHaveAttribute('aria-selected', 'true'));
    await expect(lockedTabs[0]).toHaveAttribute('aria-selected', 'false');
    await expect(lockedTabs[1]).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(done[2]);
    await waitFor(() => expect(done[2]).toHaveAttribute('aria-selected', 'true'));

    // Icônes personnalisées : modifiable puis verrouillée.
    const iconTabs = icons.getAllByRole('tab');
    await expect(within(iconTabs[0]).getByText('edit_note')).toBeVisible();
    await expect(within(iconTabs[1]).getByText('check_circle')).toBeVisible();
    blur();
  },
});

/** Les 7 couleurs, deuxième étape sélectionnée et première terminée : la première ligne (primary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-stepper [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
  <mat-step label="Validation"><p>À venir.</p></mat-step>
</mat-stepper>
<mat-stepper class="secondary" [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
  <mat-step label="Validation"><p>À venir.</p></mat-step>
</mat-stepper>
<mat-stepper class="tertiary" [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
  <mat-step label="Validation"><p>À venir.</p></mat-step>
</mat-stepper>
<mat-stepper class="error" [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
  <mat-step label="Validation"><p>À venir.</p></mat-step>
</mat-stepper>
<mat-stepper class="success" [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
  <mat-step label="Validation"><p>À venir.</p></mat-step>
</mat-stepper>
<mat-stepper class="info" [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
  <mat-step label="Validation"><p>À venir.</p></mat-step>
</mat-stepper>
<mat-stepper class="warning" [selectedIndex]="1">
  <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
  <mat-step label="Adresse"><p>En cours.</p></mat-step>
  <mat-step label="Validation"><p>À venir.</p></mat-step>
</mat-stepper>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; ${DEMO_WIDTH}">
        ${COLORS.map(
          (color) => `<div>
          <span style="display: block">${color}</span>
          <mat-stepper${color === 'primary' ? '' : ` class="${color}"`} [selectedIndex]="1">
            <mat-step label="Identité" [completed]="true"><p>Terminée.</p></mat-step>
            <mat-step label="Adresse"><p>En cours.</p></mat-step>
            <mat-step label="Validation"><p>À venir.</p></mat-step>
          </mat-stepper>
        </div>`,
        ).join('')}
      </div>
    `,
  }),
  play: async ({ canvasElement, userEvent }) => {
    const steppers = Array.from(canvasElement.querySelectorAll<HTMLElement>('mat-stepper'));
    await expect(steppers).toHaveLength(COLORS.length);
    for (const [index, stepper] of steppers.entries()) {
      const color = COLORS[index];
      if (color === 'primary') {
        for (const other of COLORS) {
          await expect(stepper).not.toHaveClass(other);
        }
      } else {
        await expect(stepper).toHaveClass(color);
      }
      // Mêmes rôles et mêmes attributs ARIA quelle que soit la couleur, et même parcours.
      const tabs = within(stepper).getAllByRole('tab');
      await expect(tabs).toHaveLength(3);
      for (const [position, tab] of tabs.entries()) {
        await expect(tab).toHaveAttribute('aria-posinset', `${position + 1}`);
        await expect(tab).toHaveAttribute('aria-setsize', '3');
        await expect(tab).toHaveAttribute('aria-selected', `${position === 1}`);
        await expect(tab).toHaveAttribute('tabindex', position === 1 ? '0' : '-1');
      }
      await userEvent.click(tabs[0]);
      await waitFor(() => expect(tabs[0]).toHaveAttribute('aria-selected', 'true'));
      // Retour à l'étape de départ : les pastilles reprennent leur aspect initial.
      await userEvent.click(tabs[1]);
      await waitFor(() => expect(tabs[1]).toHaveAttribute('aria-selected', 'true'));
    }
    blur();
  },
});
