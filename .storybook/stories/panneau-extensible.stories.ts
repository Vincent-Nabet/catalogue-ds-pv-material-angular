import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import {
  MatAccordion,
  MatExpansionPanel,
  MatExpansionPanelActionRow,
  MatExpansionPanelContent,
  MatExpansionPanelDescription,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle,
} from '@angular/material/expansion';
import { expect, userEvent, waitFor } from 'storybook/test';
import preview from '../preview';

/**
 * Panneau extensible (`mat-expansion-panel`, seul ou dans un `mat-accordion`) : mêmes exemples que la page
 * `/composants/panneau-extensible` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/expansion.scss`), sur `mat-expansion-panel`, thèmes du design system uniquement. Le défaut de
 * Material est neutre (surface) : il reste sans classe (valeur `default` du contrôle). La classe colore le fond, le contenu, le
 * titre, la description, l'indicateur et les voiles de survol et de focus de l'en-tête. Sous une palette Material (`azur`…), le
 * panneau garde le rendu du thème.
 * L'en-tête a `role="button"` ; Entrée et Espace l'ouvrent et le referment. Dans un accordéon, les flèches haut et bas, Début et
 * Fin passent d'un en-tête à l'autre.
 * Les panneaux prennent toute la largeur de leur conteneur (420 px dans les exemples, comme la colonne de la page).
 */
const meta = preview.meta({
  title: 'Mise en page/Panneau extensible',
  component: MatExpansionPanel,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [
        MatExpansionPanel,
        MatExpansionPanelHeader,
        MatExpansionPanelTitle,
        MatExpansionPanelDescription,
        MatAccordion,
        MatExpansionPanelActionRow,
        MatExpansionPanelContent,
        MatButton,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatExpansionPanel.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['expanded', 'disabled', 'hideToggle', 'togglePosition', 'title', 'description', 'color'] },
  },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const TOGGLE_POSITIONS = ['after', 'before'] as const;

const DEFAULT_TITLE = 'Informations';
const DEFAULT_DESCRIPTION = 'Détails du compte';

interface PlaygroundArgs {
  expanded: boolean;
  disabled: boolean;
  hideToggle: boolean;
  togglePosition: (typeof TOGGLE_POSITIONS)[number];
  title: string;
  description: string;
  color: (typeof COLORS)[number];
}

/**
 * Échappe un texte libre injecté en contenu de gabarit : HTML, `{`, `}`, `@` en entités (sinon le gabarit ne compile pas), et `{{`
 * neutralisé en `{ {` : Angular décode les entités avant de chercher une interpolation, `&#123;&#123; b &#125;&#125;` serait évalué.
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
 * HTML du panneau, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `default` n'écrit aucune classe, `after` aucun `togglePosition` ; un titre vide vaut « Informations » (l'en-tête a besoin d'un
 * nom) ; une description vide n'écrit pas `mat-panel-description`.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { expanded, disabled, hideToggle, togglePosition, title, description, color } = args;
  const titleText = escapeText((typeof title === 'string' ? title.trim() : '') || DEFAULT_TITLE);
  const descriptionText = escapeText((typeof description === 'string' ? description : DEFAULT_DESCRIPTION).trim());
  const attributes = [
    expanded === true ? 'expanded' : '',
    disabled === true ? 'disabled' : '',
    hideToggle === true ? 'hideToggle' : '',
    togglePosition === 'before' ? 'togglePosition="before"' : '',
    COLORS.some((candidate) => candidate === color) && color !== 'default' ? `class="${color}"` : '',
  ].filter(Boolean);
  return [
    `<mat-expansion-panel${attributes.map((attribute) => ` ${attribute}`).join('')}>`,
    '  <mat-expansion-panel-header>',
    `    <mat-panel-title>${titleText}</mat-panel-title>`,
    descriptionText ? `    <mat-panel-description>${descriptionText}</mat-panel-description>` : '',
    '  </mat-expansion-panel-header>',
    '  <p>Contenu du panneau.</p>',
    '</mat-expansion-panel>',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Touche envoyée avec son `keyCode` : Material ne lit que lui (Entrée, Espace, flèches, Début, Fin). */
function press(element: Element, key: string, keyCode: number): void {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }));
}

const KEYS = { enter: ['Enter', 13], space: [' ', 32], end: ['End', 35], home: ['Home', 36], up: ['ArrowUp', 38], down: ['ArrowDown', 40] } as const;

/** Vérifie les attributs de l'en-tête, puis l'ouvre et le referme au clic, à Entrée et à Espace (panneau fermé au départ). */
async function checkToggle(header: HTMLElement): Promise<void> {
  await expect(header).toHaveAttribute('aria-expanded', 'false');
  const region = header.ownerDocument.getElementById(header.getAttribute('aria-controls') ?? '') as HTMLElement;
  await expect(region).toHaveAttribute('role', 'region');
  await expect(region).toHaveAttribute('aria-labelledby', header.id);
  await expect(region).not.toBeVisible();

  await userEvent.click(header);
  await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'true'));
  await waitFor(() => expect(region).toBeVisible());
  await userEvent.click(header);
  await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'false'));

  for (const [key, keyCode] of [KEYS.enter, KEYS.space]) {
    press(header, key, keyCode);
    await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'true'));
    press(header, key, keyCode);
    await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'false'));
  }
  await waitFor(() => expect(region).not.toBeVisible());
  header.blur();
}

/**
 * État, indicateur, textes et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * Un clic sur l'en-tête ouvre le panneau sans changer le contrôle `expanded`. Les classes de couleur n'agissent que sous un
 * thème du design system.
 */
export const Playground = meta.story({
  args: {
    expanded: false,
    disabled: false,
    hideToggle: false,
    togglePosition: 'after',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    color: 'default',
  } as PlaygroundArgs,
  argTypes: {
    expanded: { control: 'boolean', description: 'Panneau ouvert', table: { category: '' } },
    disabled: { control: 'boolean', description: 'Panneau désactivé (l’indicateur disparaît)', table: { category: '' } },
    hideToggle: { control: 'boolean', description: 'Masque l’indicateur', table: { category: '' } },
    togglePosition: {
      control: 'inline-radio',
      options: TOGGLE_POSITIONS,
      description: 'Position de l’indicateur : after (défaut) ou before',
      table: { category: '' },
    },
    title: { control: 'text', description: 'Titre (mat-panel-title) ; vide : « Informations »', table: { category: '' } },
    description: { control: 'text', description: 'Description (mat-panel-description) ; vide : pas de description', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : aucune)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: `<div style="width: 420px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>` }),
});

/** Section « Panneaux » du catalogue : simple, ouvert (`expanded`), sans indicateur (`hideToggle`) et désactivé (`disabled`). */
export const Panels = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<mat-expansion-panel>
  <mat-expansion-panel-header>
    <mat-panel-title>Informations</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>

<!-- Ouvert -->
<mat-expansion-panel expanded>
  <mat-expansion-panel-header>
    <mat-panel-title>Informations</mat-panel-title>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>

<!-- Sans indicateur -->
<mat-expansion-panel hideToggle>
  <mat-expansion-panel-header>
    <mat-panel-title>Sans indicateur</mat-panel-title>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>

<!-- Désactivé -->
<mat-expansion-panel disabled>
  <mat-expansion-panel-header>
    <mat-panel-title>Désactivé</mat-panel-title>
  </mat-expansion-panel-header>
</mat-expansion-panel>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 420px">
        <mat-expansion-panel>
          <mat-expansion-panel-header>
            <mat-panel-title>Informations</mat-panel-title>
            <mat-panel-description>Détails du compte</mat-panel-description>
          </mat-expansion-panel-header>
          <p>Contenu du panneau.</p>
        </mat-expansion-panel>
        <mat-expansion-panel expanded>
          <mat-expansion-panel-header>
            <mat-panel-title>Informations</mat-panel-title>
          </mat-expansion-panel-header>
          <p>Contenu du panneau.</p>
        </mat-expansion-panel>
        <mat-expansion-panel hideToggle>
          <mat-expansion-panel-header>
            <mat-panel-title>Sans indicateur</mat-panel-title>
          </mat-expansion-panel-header>
          <p>Contenu du panneau.</p>
        </mat-expansion-panel>
        <mat-expansion-panel disabled>
          <mat-expansion-panel-header>
            <mat-panel-title>Désactivé</mat-panel-title>
          </mat-expansion-panel-header>
        </mat-expansion-panel>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const simple = canvas.getByRole('button', { name: /^Informations\s*Détails du compte$/ });
    const open = canvas.getByRole('button', { name: 'Informations' });
    const hidden = canvas.getByRole('button', { name: 'Sans indicateur' });
    const disabled = canvas.getByRole('button', { name: 'Désactivé' });

    await expect(open).toHaveAttribute('aria-expanded', 'true');
    await expect(open.querySelector('svg')).not.toBeNull();
    await expect(hidden.querySelector('svg')).toBeNull();
    await expect(simple.querySelector('svg')).not.toBeNull();

    // Désactivé : ni indicateur, ni clic, ni clavier, ni Tab.
    await expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await expect(disabled).toHaveAttribute('tabindex', '-1');
    await expect(disabled.querySelector('svg')).toBeNull();
    await userEvent.click(disabled);
    press(disabled, ...KEYS.enter);
    press(disabled, ...KEYS.space);
    await expect(disabled).toHaveAttribute('aria-expanded', 'false');
    hidden.focus();
    await userEvent.tab();
    await expect(disabled).not.toHaveFocus();
    (disabled.ownerDocument.activeElement as HTMLElement | null)?.blur();

    await checkToggle(simple);
    await checkToggle(hidden);
  },
});

/** Section « Accordéons » du catalogue : un panneau à la fois (`mat-accordion`) ou plusieurs ouverts (`multi`). */
export const Accordions = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Un panneau à la fois -->
<mat-accordion>
  <mat-expansion-panel>
    <mat-expansion-panel-header>
      <mat-panel-title>Premier</mat-panel-title>
    </mat-expansion-panel-header>
    <p>Contenu du premier panneau.</p>
  </mat-expansion-panel>
  <mat-expansion-panel>
    <mat-expansion-panel-header>
      <mat-panel-title>Second</mat-panel-title>
    </mat-expansion-panel-header>
    <p>Contenu du second panneau.</p>
  </mat-expansion-panel>
</mat-accordion>

<!-- Plusieurs panneaux ouverts -->
<mat-accordion multi>
  <mat-expansion-panel expanded>
    <mat-expansion-panel-header>
      <mat-panel-title>Premier</mat-panel-title>
    </mat-expansion-panel-header>
    <p>Contenu du premier panneau.</p>
  </mat-expansion-panel>
  <mat-expansion-panel expanded>
    <mat-expansion-panel-header>
      <mat-panel-title>Second</mat-panel-title>
    </mat-expansion-panel-header>
    <p>Contenu du second panneau.</p>
  </mat-expansion-panel>
</mat-accordion>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 420px">
        <div>
          <span style="display: block; margin-bottom: 8px">Un panneau à la fois</span>
          <mat-accordion>
            <mat-expansion-panel>
              <mat-expansion-panel-header>
                <mat-panel-title>Premier</mat-panel-title>
              </mat-expansion-panel-header>
              <p>Contenu du premier panneau.</p>
            </mat-expansion-panel>
            <mat-expansion-panel>
              <mat-expansion-panel-header>
                <mat-panel-title>Second</mat-panel-title>
              </mat-expansion-panel-header>
              <p>Contenu du second panneau.</p>
            </mat-expansion-panel>
          </mat-accordion>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Plusieurs panneaux ouverts</span>
          <mat-accordion multi>
            <mat-expansion-panel expanded>
              <mat-expansion-panel-header>
                <mat-panel-title>Premier</mat-panel-title>
              </mat-expansion-panel-header>
              <p>Contenu du premier panneau.</p>
            </mat-expansion-panel>
            <mat-expansion-panel expanded>
              <mat-expansion-panel-header>
                <mat-panel-title>Second</mat-panel-title>
              </mat-expansion-panel-header>
              <p>Contenu du second panneau.</p>
            </mat-expansion-panel>
          </mat-accordion>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const [first, multiFirst] = canvas.getAllByRole('button', { name: 'Premier' });
    const [second, multiSecond] = canvas.getAllByRole('button', { name: 'Second' });

    // Un panneau à la fois : ouvrir « Second » referme « Premier ».
    await userEvent.click(first);
    await waitFor(() => expect(first).toHaveAttribute('aria-expanded', 'true'));
    await userEvent.click(second);
    await waitFor(() => expect(second).toHaveAttribute('aria-expanded', 'true'));
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(second);
    await waitFor(() => expect(second).toHaveAttribute('aria-expanded', 'false'));

    // `multi` : les deux restent ouverts, et fermer l'un laisse l'autre.
    await expect(multiFirst).toHaveAttribute('aria-expanded', 'true');
    await expect(multiSecond).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(multiFirst);
    await waitFor(() => expect(multiFirst).toHaveAttribute('aria-expanded', 'false'));
    await expect(multiSecond).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(multiFirst);
    await waitFor(() => expect(multiFirst).toHaveAttribute('aria-expanded', 'true'));
    await expect(multiSecond).toHaveAttribute('aria-expanded', 'true');

    // Flèches, Début et Fin : le focus passe d'un en-tête à l'autre du même accordéon, en bouclant.
    first.focus();
    const moves = [
      [KEYS.down, second],
      [KEYS.down, first],
      [KEYS.up, second],
      [KEYS.home, first],
      [KEYS.end, second],
    ] as const;
    for (const [[key, keyCode], target] of moves) {
      press(first.ownerDocument.activeElement as Element, key, keyCode);
      await expect(target).toHaveFocus();
    }
    second.blur();
  },
});

/**
 * Section « Autres variantes » du catalogue : indicateur avant le titre, accordéon plat, barre d'actions, hauteurs d'en-tête et
 * contenu différé. Dans la barre d'actions, les deux boutons referment le panneau.
 */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Indicateur avant le titre -->
<mat-expansion-panel togglePosition="before">
  <mat-expansion-panel-header>
    <mat-panel-title>Indicateur avant le titre</mat-panel-title>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>

<!-- Accordéon plat -->
<mat-accordion displayMode="flat">
  <mat-expansion-panel>
    <mat-expansion-panel-header>
      <mat-panel-title>Premier</mat-panel-title>
    </mat-expansion-panel-header>
    <p>Contenu.</p>
  </mat-expansion-panel>
  <mat-expansion-panel>
    <mat-expansion-panel-header>
      <mat-panel-title>Second</mat-panel-title>
    </mat-expansion-panel-header>
    <p>Contenu.</p>
  </mat-expansion-panel>
</mat-accordion>

<!-- Barre d’actions -->
<mat-expansion-panel #actions="matExpansionPanel" expanded>
  <mat-expansion-panel-header>
    <mat-panel-title>Avec actions</mat-panel-title>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
  <mat-action-row>
    <button matButton (click)="actions.close()">Annuler</button>
    <button matButton="filled" (click)="actions.close()">Valider</button>
  </mat-action-row>
</mat-expansion-panel>

<!-- Hauteurs d’en-tête -->
<mat-expansion-panel>
  <mat-expansion-panel-header collapsedHeight="64px" expandedHeight="80px">
    <mat-panel-title>En-tête plus haut</mat-panel-title>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>

<!-- Contenu différé -->
<mat-expansion-panel>
  <mat-expansion-panel-header>
    <mat-panel-title>Contenu différé</mat-panel-title>
  </mat-expansion-panel-header>
  <ng-template matExpansionPanelContent>
    <p>Rendu à la première ouverture.</p>
  </ng-template>
</mat-expansion-panel>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 420px">
        <mat-expansion-panel togglePosition="before">
          <mat-expansion-panel-header>
            <mat-panel-title>Indicateur avant le titre</mat-panel-title>
          </mat-expansion-panel-header>
          <p>Contenu du panneau.</p>
        </mat-expansion-panel>
        <mat-accordion displayMode="flat">
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title>Premier</mat-panel-title>
            </mat-expansion-panel-header>
            <p>Contenu.</p>
          </mat-expansion-panel>
          <mat-expansion-panel>
            <mat-expansion-panel-header>
              <mat-panel-title>Second</mat-panel-title>
            </mat-expansion-panel-header>
            <p>Contenu.</p>
          </mat-expansion-panel>
        </mat-accordion>
        <mat-expansion-panel #actions="matExpansionPanel" expanded>
          <mat-expansion-panel-header>
            <mat-panel-title>Avec actions</mat-panel-title>
          </mat-expansion-panel-header>
          <p>Contenu du panneau.</p>
          <mat-action-row>
            <button matButton (click)="actions.close()">Annuler</button>
            <button matButton="filled" (click)="actions.close()">Valider</button>
          </mat-action-row>
        </mat-expansion-panel>
        <mat-expansion-panel>
          <mat-expansion-panel-header collapsedHeight="64px" expandedHeight="80px">
            <mat-panel-title>En-tête plus haut</mat-panel-title>
          </mat-expansion-panel-header>
          <p>Contenu du panneau.</p>
        </mat-expansion-panel>
        <mat-expansion-panel>
          <mat-expansion-panel-header>
            <mat-panel-title>Contenu différé</mat-panel-title>
          </mat-expansion-panel-header>
          <ng-template matExpansionPanelContent>
            <p>Rendu à la première ouverture.</p>
          </ng-template>
        </mat-expansion-panel>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Contenu différé : absent du DOM tant que le panneau n'a pas été ouvert, conservé ensuite.
    const deferred = canvas.getByRole('button', { name: 'Contenu différé' });
    await expect(canvas.queryByText('Rendu à la première ouverture.')).toBeNull();
    await userEvent.click(deferred);
    await waitFor(() => expect(canvas.getByText('Rendu à la première ouverture.')).toBeVisible());
    await userEvent.click(deferred);
    await waitFor(() => expect(deferred).toHaveAttribute('aria-expanded', 'false'));
    await expect(canvas.getByText('Rendu à la première ouverture.')).not.toBeVisible();
    deferred.blur();

    // Hauteurs d'en-tête : 64 px fermé, 80 px ouvert.
    const tall = canvas.getByRole('button', { name: 'En-tête plus haut' });
    await waitFor(() => expect(tall).toHaveStyle({ height: '64px' }));
    await userEvent.click(tall);
    await waitFor(() => expect(tall).toHaveStyle({ height: '80px' }));
    await userEvent.click(tall);
    await waitFor(() => expect(tall).toHaveStyle({ height: '64px' }));
    tall.blur();

    // Barre d'actions : « Annuler » et « Valider » referment le panneau.
    const actions = canvas.getByRole('button', { name: 'Avec actions' });
    for (const name of ['Annuler', 'Valider']) {
      // `findByRole` : après réouverture, les boutons ne redeviennent visibles qu'avec la transition.
      await userEvent.click(await canvas.findByRole('button', { name }));
      await waitFor(() => expect(actions).toHaveAttribute('aria-expanded', 'false'));
      await userEvent.click(actions);
      await waitFor(() => expect(actions).toHaveAttribute('aria-expanded', 'true'));
    }
    actions.blur();
  },
});

/** Sans classe (`default`, surface) puis les 7 couleurs, panneaux ouverts : fond, texte, description et indicateur. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-expansion-panel expanded>
  <mat-expansion-panel-header>
    <mat-panel-title>default</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>
<mat-expansion-panel expanded class="primary">
  <mat-expansion-panel-header>
    <mat-panel-title>primary</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>
<mat-expansion-panel expanded class="secondary">
  <mat-expansion-panel-header>
    <mat-panel-title>secondary</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>
<mat-expansion-panel expanded class="tertiary">
  <mat-expansion-panel-header>
    <mat-panel-title>tertiary</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>
<mat-expansion-panel expanded class="error">
  <mat-expansion-panel-header>
    <mat-panel-title>error</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>
<mat-expansion-panel expanded class="success">
  <mat-expansion-panel-header>
    <mat-panel-title>success</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>
<mat-expansion-panel expanded class="info">
  <mat-expansion-panel-header>
    <mat-panel-title>info</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>
<mat-expansion-panel expanded class="warning">
  <mat-expansion-panel-header>
    <mat-panel-title>warning</mat-panel-title>
    <mat-panel-description>Détails du compte</mat-panel-description>
  </mat-expansion-panel-header>
  <p>Contenu du panneau.</p>
</mat-expansion-panel>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 420px">${COLORS.map(
        (color) => `
        <mat-expansion-panel expanded${color === 'default' ? '' : ` class="${color}"`}>
          <mat-expansion-panel-header>
            <mat-panel-title>${color}</mat-panel-title>
            <mat-panel-description>Détails du compte</mat-panel-description>
          </mat-expansion-panel-header>
          <p>Contenu du panneau.</p>
        </mat-expansion-panel>`,
      ).join('')}
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // La classe de couleur ne change ni le rôle ni les attributs ARIA : chaque panneau se referme et se rouvre.
    for (const color of COLORS) {
      const header = canvas.getByRole('button', { name: new RegExp(`^${color}\\s*Détails du compte$`) });
      await expect(header).toHaveAttribute('aria-expanded', 'true');
      await expect(header).toHaveAttribute('tabindex', '0');
      await expect(header).not.toHaveAttribute('aria-disabled', 'true');
      const region = header.ownerDocument.getElementById(header.getAttribute('aria-controls') ?? '') as HTMLElement;
      await expect(region).toHaveAttribute('role', 'region');
      await expect(region).toHaveAttribute('aria-labelledby', header.id);
      await userEvent.click(header);
      await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'false'));
      press(header, ...KEYS.enter);
      await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'true'));
      header.blur();
    }
  },
});
