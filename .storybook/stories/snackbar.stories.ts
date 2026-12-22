import { Component, inject, input } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import {
  MatSnackBar,
  MatSnackBarAction,
  MatSnackBarActions,
  MatSnackBarConfig,
  MatSnackBarLabel,
  MatSnackBarRef,
} from '@angular/material/snack-bar';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../preview';

/** Contenu personnalisé ouvert par `openFromComponent`, équivalent à celui de la page du catalogue. */
@Component({
  selector: 'app-message-snack',
  imports: [MatButton, MatIcon, MatSnackBarAction, MatSnackBarActions, MatSnackBarLabel],
  template: `
    <span matSnackBarLabel class="message"><mat-icon>check_circle</mat-icon>Fichier envoyé</span>
    <span matSnackBarActions>
      <button matButton matSnackBarAction (click)="ref.dismissWithAction()">Voir</button>
    </span>
  `,
  // Le SCSS inline n'est pas compilé dans `.storybook/` : CSS simple.
  styles: `
    :host {
      display: flex;
    }

    .message {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  `,
})
class MessageSnack {
  protected readonly ref = inject<MatSnackBarRef<MessageSnack>>(MatSnackBarRef);
}

/** Un appel au service : `open(message, action, config)`, ou `openFromComponent(MessageSnack, config)`. */
interface SnackBarExample {
  label?: string;
  message?: string;
  action?: string;
  config?: MatSnackBarConfig;
  fromComponent?: boolean;
}

let nextId = 0;

/** Bouton de démonstration « Afficher », précédé du libellé de l'exemple (qui le décrit). */
@Component({
  selector: 'app-snack-bar-demo',
  imports: [MatButton],
  template: `
    @if (example().label; as label) {
      <span class="label" [id]="labelId">{{ label }}</span>
    }
    <button matButton="outlined" [attr.aria-describedby]="example().label ? labelId : null" (click)="show()">Afficher</button>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .label {
      font: var(--mat-sys-label-medium);
    }
  `,
})
class SnackBarDemo {
  readonly example = input.required<SnackBarExample>();
  private readonly snackBar = inject(MatSnackBar);
  protected readonly labelId = `snack-bar-demo-${nextId++}`;

  protected show(): void {
    const { message = '', action, config, fromComponent } = this.example();
    if (fromComponent) {
      this.snackBar.openFromComponent(MessageSnack, config);
    } else {
      this.snackBar.open(message, action, config);
    }
  }
}

/**
 * Snackbar (`MatSnackBar`) : mêmes exemples que la page `/composants/snackbar` du catalogue.
 * `MatSnackBar` est un service : chaque exemple est un bouton « Afficher » qui l'appelle. La snackbar s'affiche dans la
 * surcouche du document, hors du canvas, une seule à la fois (la suivante remplace la précédente).
 * Couleur : `panelClass` `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/snack-bar.scss`), sur les thèmes du design system uniquement ; sans classe, le rendu de
 * Material (surface inversée). Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 * Le message est annoncé par une région `aria-live` : `polite` par défaut, `assertive` avec `politeness: 'assertive'`.
 */
const meta = preview.meta({
  title: 'Popups et modales/Snackbar',
  component: MatSnackBar,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [SnackBarDemo] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatSnackBar.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['color', 'message', 'action', 'duration', 'horizontalPosition', 'verticalPosition', 'politeness'] },
    // Le code d'intégration est l'appel au service, pas du HTML.
    docs: { source: { language: 'typescript' } },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : rendu de Material, sans classe. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const HORIZONTAL_POSITIONS = ['start', 'center', 'end'] as const;
const VERTICAL_POSITIONS = ['top', 'bottom'] as const;
const POLITENESS = ['polite', 'assertive'] as const;

const DEFAULT_MESSAGE = 'Élément enregistré';
const DEFAULT_ACTION = 'Annuler';
const DEFAULT_DURATION = 5000;

interface PlaygroundArgs {
  color: (typeof COLOR_OPTIONS)[number];
  message: string;
  action: string;
  duration: number;
  horizontalPosition: (typeof HORIZONTAL_POSITIONS)[number];
  verticalPosition: (typeof VERTICAL_POSITIONS)[number];
  politeness: (typeof POLITENESS)[number];
}

/**
 * Appel construit depuis les contrôles : sert au rendu, au code d'intégration et au `play`. Seules les valeurs qui
 * diffèrent de celles de Material sont écrites : pas de `duration` à 0 (persistante), ni de `panelClass` pour `default`.
 */
function playgroundExample(args: Partial<PlaygroundArgs>) {
  const { color, message, action, duration, horizontalPosition, verticalPosition, politeness } = args;
  const config: MatSnackBarConfig = {};
  if (typeof duration === 'number' && Number.isFinite(duration) && duration > 0) {
    config.duration = duration;
  }
  if (horizontalPosition === 'start' || horizontalPosition === 'end') {
    config.horizontalPosition = horizontalPosition;
  }
  if (verticalPosition === 'top') {
    config.verticalPosition = verticalPosition;
  }
  if (politeness === 'assertive') {
    config.politeness = politeness;
  }
  const known = COLORS.find((candidate) => candidate === color);
  if (known) {
    config.panelClass = known;
  }
  return {
    message: (typeof message === 'string' && message.trim()) || DEFAULT_MESSAGE,
    action: (typeof action === 'string' && action.trim()) || undefined,
    config,
  };
}

/** Chaîne TypeScript entre apostrophes. */
function quote(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
}

/** Code d'intégration du Playground : l'appel `open()` avec les seuls arguments utiles. */
function playgroundCode(args: Partial<PlaygroundArgs>): string {
  const { message, action, config } = playgroundExample(args);
  const entries = Object.entries(config).map(([key, value]) => `  ${key}: ${typeof value === 'string' ? quote(value) : value},`);
  const parameters = [quote(message)];
  if (action || entries.length > 0) {
    parameters.push(action ? quote(action) : 'undefined');
  }
  if (entries.length > 0) {
    parameters.push(`{\n${entries.join('\n')}\n}`);
  }
  return `this.snackBar.open(${parameters.join(', ')});`;
}

const CONTAINER = 'mat-snack-bar-container';

/**
 * Attend la région `aria-live` qui contient le message : Material pose d'abord le contenu dans un bloc `aria-hidden`,
 * puis le recopie un court instant après dans cette région. La snackbar est hors du canvas : on la cherche dans le document.
 */
function announced(message: string): Promise<HTMLElement> {
  return waitFor(
    () => {
      const regions = Array.from(document.body.querySelectorAll<HTMLElement>(`${CONTAINER} [aria-live]`));
      const region = regions.find((candidate) => candidate.textContent?.includes(message));
      if (!region) {
        throw new Error(`Snackbar « ${message} » non annoncée`);
      }
      return region;
    },
    { timeout: 3000 },
  );
}

/** Attend la disparition de toute snackbar. */
function closed(): Promise<void> {
  return waitFor(() => expect(document.body.querySelector(CONTAINER)).toBeNull(), { timeout: 3000 });
}

/** Le conteneur porte la classe demandée, et elle seule parmi les sept. */
async function expectColor(region: HTMLElement, color: string | string[] | undefined): Promise<void> {
  const container = region.closest(CONTAINER);
  for (const candidate of COLORS) {
    if (candidate === color) {
      await expect(container).toHaveClass(candidate);
    } else {
      await expect(container).not.toHaveClass(candidate);
    }
  }
}

/**
 * Message, action, durée, position, annonce et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la
 * page Docs. Action vide : pas de bouton d'action. Durée 0 : persistante. Les classes de couleur n'agissent que sous un
 * thème du design system.
 */
export const Playground = meta.story({
  args: {
    color: 'default',
    message: DEFAULT_MESSAGE,
    action: DEFAULT_ACTION,
    duration: DEFAULT_DURATION,
    horizontalPosition: 'center',
    verticalPosition: 'bottom',
    politeness: 'polite',
  } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: COLOR_OPTIONS, description: 'Classe de couleur passée à panelClass (default : aucune)', table: { category: '' } },
    message: { control: 'text', description: 'Message (vide : « Élément enregistré »)' },
    action: { control: 'text', description: 'Texte du bouton d’action (vide : pas d’action)' },
    duration: { control: { type: 'number', min: 0, step: 500 }, description: 'Durée en millisecondes (0 : persistante)' },
    horizontalPosition: { control: 'inline-radio', options: HORIZONTAL_POSITIONS },
    verticalPosition: { control: 'inline-radio', options: VERTICAL_POSITIONS },
    politeness: { control: 'inline-radio', options: POLITENESS, description: 'Urgence de l’annonce aux lecteurs d’écran' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundCode(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({
    props: { example: playgroundExample(args as unknown as Partial<PlaygroundArgs>) },
    template: '<app-snack-bar-demo [example]="example" />',
  }),
  // Suit les contrôles : avec une durée courte (1000 ms au plus), la snackbar doit disparaître d'elle-même ; sans durée,
  // rester affichée. Sinon le test la referme par son action (sans action, elle reste jusqu'à la fin de sa durée).
  play: async ({ args, canvas, userEvent }) => {
    const { message, action, config } = playgroundExample(args as unknown as Partial<PlaygroundArgs>);
    const button = canvas.getByRole('button', { name: 'Afficher' });
    await userEvent.click(button);
    const region = await announced(message);
    await expect(region).toHaveAttribute('aria-live', config.politeness ?? 'polite');
    await expectColor(region, config.panelClass);
    if (config.duration && config.duration <= 1000) {
      await closed();
    } else {
      if (!config.duration) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await expect(region).toBeInTheDocument();
      }
      if (action) {
        await userEvent.click(within(region).getByRole('button', { name: action }));
        await closed();
      }
    }
    button.blur();
  },
});

const MESSAGES: SnackBarExample[] = [
  { label: 'Simple', message: 'Élément enregistré', config: { duration: 3000 } },
  { label: 'Avec action', message: 'Élément supprimé', action: 'Annuler', config: { duration: 5000 } },
  { label: 'Durée longue', message: 'Synchronisation en cours…', action: 'Fermer', config: { duration: 10000 } },
  { label: 'Persistante', message: 'Connexion perdue', action: 'Réessayer' },
];

/** Section « Messages » du catalogue : sans action, avec action, durée longue et persistante (sans `duration`). */
export const Messages = meta.story({
  parameters: {
    docs: {
      source: {
        code: `private readonly snackBar = inject(MatSnackBar);

// Simple
this.snackBar.open('Élément enregistré', undefined, { duration: 3000 });

// Avec action
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000 });

// Durée longue
this.snackBar.open('Synchronisation en cours…', 'Fermer', { duration: 10000 });

// Persistante (sans duration)
this.snackBar.open('Connexion perdue', 'Réessayer');`,
      },
    },
  },
  render: () => ({
    props: { examples: MESSAGES },
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 24px; justify-content: center">
        @for (example of examples; track example.label) {
          <app-snack-bar-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const trigger = (label: string) => canvas.getByRole('button', { name: 'Afficher', description: label });

    await userEvent.click(trigger('Simple'));
    const simple = await announced('Élément enregistré');
    await expect(simple).toHaveAttribute('aria-live', 'polite');
    await expect(within(simple).queryByRole('button')).toBeNull();

    // Sans action à cliquer (et sans attendre ses 3 s), la snackbar suivante la remplace.
    await userEvent.click(trigger('Avec action'));
    const withAction = await announced('Élément supprimé');
    await waitFor(() => expect(simple).not.toBeInTheDocument(), { timeout: 3000 });
    await userEvent.click(within(withAction).getByRole('button', { name: 'Annuler' }));
    await closed();

    await userEvent.click(trigger('Durée longue'));
    const long = await announced('Synchronisation en cours…');
    await userEvent.click(within(long).getByRole('button', { name: 'Fermer' }));
    await closed();

    await userEvent.click(trigger('Persistante'));
    const persistent = await announced('Connexion perdue');
    await userEvent.click(within(persistent).getByRole('button', { name: 'Réessayer' }));
    await closed();
    trigger('Persistante').blur();
  },
});

const POSITION: SnackBarExample = {
  label: 'En haut à droite',
  message: 'Notification en haut',
  action: 'Fermer',
  config: { duration: 4000, verticalPosition: 'top', horizontalPosition: 'end' },
};

/** Section « Position » du catalogue : en haut à droite. */
export const Position = meta.story({
  parameters: {
    docs: {
      source: {
        code: `this.snackBar.open('Notification en haut', 'Fermer', {
  duration: 4000,
  verticalPosition: 'top',
  horizontalPosition: 'end',
});`,
      },
    },
  },
  render: () => ({ props: { example: POSITION }, template: '<app-snack-bar-demo [example]="example" />' }),
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Afficher', description: 'En haut à droite' });
    await userEvent.click(button);
    const region = await announced('Notification en haut');
    const container = region.closest(CONTAINER)!;
    // Collée en haut et à droite de la fenêtre, à la marge de la snackbar près.
    await waitFor(async () => {
      const { top, right } = container.getBoundingClientRect();
      await expect(top).toBeLessThanOrEqual(16);
      await expect(right).toBeGreaterThanOrEqual(document.documentElement.clientWidth - 16);
    });
    await userEvent.click(within(region).getByRole('button', { name: 'Fermer' }));
    await closed();
    button.blur();
  },
});

const POSITION_AND_CONTENT: SnackBarExample[] = [
  {
    label: 'En bas à gauche',
    message: 'En bas à gauche',
    action: 'Fermer',
    config: { duration: 4000, horizontalPosition: 'start', verticalPosition: 'bottom' },
  },
  {
    label: 'En haut au centre',
    message: 'En haut au centre',
    action: 'Fermer',
    config: { duration: 4000, horizontalPosition: 'center', verticalPosition: 'top' },
  },
  { label: 'Composant personnalisé', fromComponent: true, config: { duration: 5000 } },
  { label: 'Annonce assertive', message: 'Erreur de connexion', action: 'Réessayer', config: { politeness: 'assertive' } },
];

/** Section « Position et contenu » du catalogue : autres positions, composant personnalisé et annonce assertive. */
export const PositionAndContent = meta.story({
  parameters: {
    docs: {
      source: {
        code: `// En bas à gauche
this.snackBar.open('En bas à gauche', 'Fermer', {
  duration: 4000,
  horizontalPosition: 'start',
  verticalPosition: 'bottom',
});

// En haut au centre
this.snackBar.open('En haut au centre', 'Fermer', {
  duration: 4000,
  horizontalPosition: 'center',
  verticalPosition: 'top',
});

// Composant personnalisé : le composant affiché dans la snackbar
@Component({
  imports: [MatButton, MatIcon, MatSnackBarAction, MatSnackBarActions, MatSnackBarLabel],
  template: \`
    <span matSnackBarLabel class="message"><mat-icon>check_circle</mat-icon>Fichier envoyé</span>
    <span matSnackBarActions>
      <button matButton matSnackBarAction (click)="ref.dismissWithAction()">Voir</button>
    </span>
  \`,
  styles: \`
    :host { display: flex; }
    .message { display: flex; align-items: center; gap: 8px; }
  \`,
})
export class MessageSnack {
  protected readonly ref = inject<MatSnackBarRef<MessageSnack>>(MatSnackBarRef);
}

this.snackBar.openFromComponent(MessageSnack, { duration: 5000 });

// Annonce assertive (annonce immédiate par les lecteurs d’écran)
this.snackBar.open('Erreur de connexion', 'Réessayer', { politeness: 'assertive' });`,
      },
    },
  },
  render: () => ({
    props: { examples: POSITION_AND_CONTENT },
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 24px; justify-content: center">
        @for (example of examples; track example.label) {
          <app-snack-bar-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const trigger = (label: string) => canvas.getByRole('button', { name: 'Afficher', description: label });
    const viewport = document.documentElement;

    await userEvent.click(trigger('En bas à gauche'));
    const bottomLeft = await announced('En bas à gauche');
    await waitFor(async () => {
      const { left, bottom } = bottomLeft.closest(CONTAINER)!.getBoundingClientRect();
      await expect(left).toBeLessThanOrEqual(16);
      await expect(bottom).toBeGreaterThanOrEqual(viewport.clientHeight - 16);
    });
    await userEvent.click(within(bottomLeft).getByRole('button', { name: 'Fermer' }));
    await closed();

    await userEvent.click(trigger('En haut au centre'));
    const topCenter = await announced('En haut au centre');
    await waitFor(async () => {
      const { top, left, right } = topCenter.closest(CONTAINER)!.getBoundingClientRect();
      await expect(top).toBeLessThanOrEqual(16);
      await expect(Math.abs((left + right) / 2 - viewport.clientWidth / 2)).toBeLessThanOrEqual(8);
    });
    await userEvent.click(within(topCenter).getByRole('button', { name: 'Fermer' }));
    await closed();

    await userEvent.click(trigger('Composant personnalisé'));
    const custom = await announced('Fichier envoyé');
    await expect(within(custom).getByText('check_circle')).toHaveAttribute('aria-hidden', 'true');
    await userEvent.click(within(custom).getByRole('button', { name: 'Voir' }));
    await closed();

    await userEvent.click(trigger('Annonce assertive'));
    const assertive = await announced('Erreur de connexion');
    await expect(assertive).toHaveAttribute('aria-live', 'assertive');
    await userEvent.click(within(assertive).getByRole('button', { name: 'Réessayer' }));
    await closed();
    trigger('Annonce assertive').blur();
  },
});

const COLOR_EXAMPLES: SnackBarExample[] = COLOR_OPTIONS.map((color) => ({
  label: color,
  message: 'Élément supprimé',
  action: 'Annuler',
  config: color === 'default' ? { duration: 5000 } : { duration: 5000, panelClass: color },
}));

/**
 * Le rendu sans classe (`default`) puis les 7 couleurs : une snackbar « Avec action » par bouton (une seule à la fois). La
 * classe colore le fond, le texte et le bouton d'action.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000 });
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000, panelClass: 'primary' });
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000, panelClass: 'secondary' });
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000, panelClass: 'tertiary' });
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000, panelClass: 'error' });
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000, panelClass: 'success' });
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000, panelClass: 'info' });
this.snackBar.open('Élément supprimé', 'Annuler', { duration: 5000, panelClass: 'warning' });`,
      },
    },
  },
  render: () => ({
    props: { examples: COLOR_EXAMPLES },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 96px); gap: 24px; justify-content: center; width: min(456px, 90vw)">
        @for (example of examples; track example.label) {
          <app-snack-bar-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    for (const color of COLOR_OPTIONS) {
      const button = canvas.getByRole('button', { name: 'Afficher', description: color });
      await userEvent.click(button);
      const region = await announced('Élément supprimé');
      await expectColor(region, color);
      await userEvent.click(within(region).getByRole('button', { name: 'Annuler' }));
      await closed();
      button.blur();
    }
  },
});
