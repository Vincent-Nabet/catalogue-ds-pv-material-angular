import { Component, inject, input, Type } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatBottomSheet, MatBottomSheetConfig, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatListItem, MatListItemIcon, MatListItemTitle, MatNavList } from '@angular/material/list';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../preview';

/** Contenu de démonstration : liste d'actions, équivalent à `ActionsFeuille` de la page du catalogue. */
@Component({
  selector: 'app-actions-feuille',
  imports: [MatIcon, MatListItem, MatListItemIcon, MatListItemTitle, MatNavList],
  template: `
    <mat-nav-list>
      <a mat-list-item href="#" (click)="close($event)">
        <mat-icon matListItemIcon>share</mat-icon>
        <span matListItemTitle>Partager</span>
      </a>
      <a mat-list-item href="#" (click)="close($event)">
        <mat-icon matListItemIcon>link</mat-icon>
        <span matListItemTitle>Copier le lien</span>
      </a>
      <a mat-list-item href="#" (click)="close($event)">
        <mat-icon matListItemIcon>download</mat-icon>
        <span matListItemTitle>Télécharger</span>
      </a>
    </mat-nav-list>
  `,
})
class ActionsFeuille {
  private readonly ref = inject<MatBottomSheetRef<ActionsFeuille>>(MatBottomSheetRef);

  protected close(event: MouseEvent): void {
    event.preventDefault();
    this.ref.dismiss();
  }
}

/** Contenu de démonstration : contenu libre, équivalent à `TexteFeuille` de la page du catalogue. */
@Component({
  selector: 'app-texte-feuille',
  template: `
    <h2>Détails</h2>
    <p>Contenu libre de la feuille du bas. Elle se ferme avec Échap ou un clic à l’extérieur.</p>
  `,
})
class TexteFeuille {}

const CONTENTS = ['actions', 'texte'] as const;
type Contenu = (typeof CONTENTS)[number];

const COMPONENTS: Record<Contenu, Type<unknown>> = { actions: ActionsFeuille, texte: TexteFeuille };
/** Nom accessible de la feuille (`ariaLabel`) : Material lui donne `role="dialog"`, sans nom. */
const NAMES: Record<Contenu, string> = { actions: 'Actions', texte: 'Détails' };

/** Un appel `open(contenu, config)`. */
interface SheetExample {
  label?: string;
  contenu: Contenu;
  config: MatBottomSheetConfig;
}

function sheetExample(label: string | undefined, contenu: Contenu, config: MatBottomSheetConfig = {}): SheetExample {
  return { label, contenu, config: { ariaLabel: NAMES[contenu], ...config } };
}

let nextId = 0;

/** Bouton de démonstration « Ouvrir », précédé du libellé de l'exemple (qui le décrit). */
@Component({
  selector: 'app-bottom-sheet-demo',
  imports: [MatButton],
  template: `
    @if (example().label; as label) {
      <span class="label" [id]="labelId">{{ label }}</span>
    }
    <button matButton="outlined" [attr.aria-describedby]="example().label ? labelId : null" (click)="open()">Ouvrir</button>
  `,
  // Le SCSS inline n'est pas compilé dans `.storybook/` : CSS simple.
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
class BottomSheetDemo {
  readonly example = input.required<SheetExample>();
  private readonly bottomSheet = inject(MatBottomSheet);
  protected readonly labelId = `bottom-sheet-demo-${nextId++}`;

  protected open(): void {
    const { contenu, config } = this.example();
    this.bottomSheet.open(COMPONENTS[contenu], config);
  }
}

/**
 * Feuille du bas (`MatBottomSheet`) : mêmes exemples que la page `/composants/feuille-du-bas` du catalogue.
 * `MatBottomSheet` est un service : chaque exemple est un bouton « Ouvrir » qui l'appelle. La feuille s'ouvre dans la
 * surcouche du document, hors du canvas ; Échap, un clic à l'extérieur ou `MatBottomSheetRef.dismiss()` la ferment.
 * Couleur : `panelClass` `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/bottom-sheet.scss`), sur les thèmes du design system uniquement ; sans classe, le rendu de
 * Material (`surface-container-low`). Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 * La feuille est une boîte de dialogue (`role="dialog"`) sans nom : lui en donner un avec `ariaLabel`.
 */
const meta = preview.meta({
  title: 'Popups et modales/Feuille du bas',
  component: MatBottomSheet,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [BottomSheetDemo] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatBottomSheet.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['color', 'contenu', 'hasBackdrop', 'disableClose'] },
    // Le code d'intégration est le composant ouvert dans la feuille et l'appel au service.
    docs: { source: { language: 'typescript' } },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : rendu de Material, sans classe. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;

interface PlaygroundArgs {
  color: (typeof COLOR_OPTIONS)[number];
  contenu: Contenu;
  hasBackdrop: boolean;
  disableClose: boolean;
}

/**
 * Exemple construit depuis les contrôles : sert au rendu, au code d'intégration et au `play`. Un arg absent vaut son
 * défaut. La configuration ne contient que le nom accessible et ce qui diffère de Material : pas de `panelClass` pour
 * `default`. `disableClose` ne vaut que pour la liste d'actions : le contenu libre n'a rien pour fermer la feuille.
 */
function playgroundExample(args: Partial<PlaygroundArgs>): SheetExample {
  const { color, contenu, hasBackdrop, disableClose } = args;
  const content = CONTENTS.find((candidate) => candidate === contenu) ?? 'actions';
  const config: MatBottomSheetConfig = {};
  const known = COLORS.find((candidate) => candidate === color);
  if (known) {
    config.panelClass = known;
  }
  if (hasBackdrop === false) {
    config.hasBackdrop = false;
  }
  if (disableClose === true && content === 'actions') {
    config.disableClose = true;
  }
  return sheetExample(undefined, content, config);
}

const ACTIONS_CODE = `// Composant ouvert dans la feuille
@Component({
  imports: [MatNavList, MatListItem, MatListItemIcon, MatListItemTitle, MatIcon],
  template: \`
    <mat-nav-list>
      <a mat-list-item href="#" (click)="fermer($event)">
        <mat-icon matListItemIcon>share</mat-icon>
        <span matListItemTitle>Partager</span>
      </a>
      <a mat-list-item href="#" (click)="fermer($event)">
        <mat-icon matListItemIcon>link</mat-icon>
        <span matListItemTitle>Copier le lien</span>
      </a>
      <a mat-list-item href="#" (click)="fermer($event)">
        <mat-icon matListItemIcon>download</mat-icon>
        <span matListItemTitle>Télécharger</span>
      </a>
    </mat-nav-list>
  \`,
})
export class MesActions {
  private readonly ref = inject(MatBottomSheetRef);

  fermer(event: MouseEvent) {
    event.preventDefault();
    this.ref.dismiss();
  }
}`;

const TEXT_CODE = `// Composant ouvert dans la feuille
@Component({
  template: \`
    <h2>Détails</h2>
    <p>Contenu libre de la feuille du bas. Elle se ferme avec Échap ou un clic à l’extérieur.</p>
  \`,
})
export class MonContenu {}`;

/** Code d'intégration du Playground : le composant ouvert, puis l'appel `open()` avec les seules options utiles. */
function playgroundCode(args: Partial<PlaygroundArgs>): string {
  const { contenu, config } = playgroundExample(args);
  const entries = Object.entries(config).map(([key, value]) => `  ${key}: ${typeof value === 'string' ? `'${value}'` : value},`);
  return [
    contenu === 'actions' ? ACTIONS_CODE : TEXT_CODE,
    '',
    '// Ouverture',
    'private readonly feuille = inject(MatBottomSheet);',
    '',
    `this.feuille.open(${contenu === 'actions' ? 'MesActions' : 'MonContenu'}, {\n${entries.join('\n')}\n});`,
  ].join('\n');
}

/**
 * Attend la feuille ouverte et la rend : elle est hors du canvas, on la cherche dans le document, par son rôle et son nom.
 */
function opened(name: string): Promise<HTMLElement> {
  return screen.findByRole('dialog', { name }, { timeout: 3000 });
}

/** Attend le retrait de toute feuille. */
function closed(): Promise<void> {
  return waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3000 });
}

/** Attend le focus : Material le déplace à l'ouverture, et le rend à la fin de la fermeture. */
function focused(element: HTMLElement): Promise<void> {
  return waitFor(() => expect(element).toHaveFocus(), { timeout: 3000 });
}

/** La feuille reste ouverte : on attend plus longtemps que l'animation de fermeture. */
async function stillOpen(sheet: HTMLElement): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  await expect(sheet).toBeInTheDocument();
}

/** Échap : Material lit `event.keyCode`, que `userEvent.keyboard` ne renseigne pas. */
function pressEscape(): void {
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }),
  );
}

/** L'élément situé sous le coin haut gauche de la fenêtre : l'arrière-plan s'il y en a un, sinon la page. */
function corner(): Element {
  return document.elementFromPoint(1, 1)!;
}

/** Vrai si un élément étranger à la page de la story (l'arrière-plan de la surcouche) la recouvre. */
function covered(canvasElement: HTMLElement): boolean {
  const element = corner();
  return !element.contains(canvasElement) && !canvasElement.contains(element);
}

/**
 * Contenu attendu et focus : la liste d'actions prend le focus sur son premier lien ; le contenu libre, qui n'a aucun
 * élément tabulable, le laisse à la feuille.
 */
async function expectContent(sheet: HTMLElement, contenu: Contenu): Promise<void> {
  if (contenu === 'actions') {
    const links = within(sheet).getAllByRole('link');
    await expect(links).toHaveLength(3);
    await expect(links[0]).toHaveAccessibleName('Partager');
    await expect(links[1]).toHaveAccessibleName('Copier le lien');
    await expect(links[2]).toHaveAccessibleName('Télécharger');
    await focused(links[0]);
  } else {
    await expect(within(sheet).getByRole('heading', { name: 'Détails' })).toBeVisible();
    await expect(within(sheet).queryByRole('link')).toBeNull();
    await focused(sheet);
  }
}

/** Material pose `panelClass` sur le panneau, parent de la feuille : la classe demandée, et elle seule parmi les sept. */
async function expectColor(sheet: HTMLElement, color: string | string[] | undefined): Promise<void> {
  for (const candidate of COLORS) {
    if (candidate === color) {
      await expect(sheet.parentElement).toHaveClass(candidate);
    } else {
      await expect(sheet.parentElement).not.toHaveClass(candidate);
    }
  }
}

/**
 * Couleur, contenu, arrière-plan et fermeture en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page
 * Docs. `disableClose` n'est proposé qu'avec la liste d'actions, dont les liens ferment la feuille. Les classes de couleur
 * n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    color: 'default',
    contenu: 'actions',
    hasBackdrop: true,
    disableClose: false,
  } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: COLOR_OPTIONS, description: 'Classe de couleur passée à panelClass (default : aucune)', table: { category: '' } },
    contenu: { control: 'inline-radio', options: CONTENTS, description: 'Contenu de démonstration : liste d’actions ou texte libre' },
    hasBackdrop: { control: 'boolean', description: 'Arrière-plan derrière la feuille (un clic dessus la ferme)' },
    disableClose: {
      control: 'boolean',
      description: 'Ni Échap ni un clic à l’extérieur ne ferment la feuille',
      if: { arg: 'contenu', eq: 'actions' },
    },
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
    template: '<app-bottom-sheet-demo [example]="example" />',
  }),
  // Suit les contrôles : ouverture, contenu, focus, couleur et arrière-plan, puis fermeture par Échap (ou refus avec
  // `disableClose`, et fermeture par un lien).
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const { contenu, config } = playgroundExample(args as unknown as Partial<PlaygroundArgs>);
    const button = canvas.getByRole('button', { name: 'Ouvrir' });
    const open = async () => {
      await userEvent.click(button);
      const sheet = await opened(config.ariaLabel!);
      await expectContent(sheet, contenu);
      return sheet;
    };

    const sheet = await open();
    await expectColor(sheet, config.panelClass);
    await waitFor(() => expect(covered(canvasElement)).toBe(config.hasBackdrop !== false));
    pressEscape();
    if (config.disableClose) {
      await stillOpen(sheet);
      if (config.hasBackdrop !== false) {
        await userEvent.click(corner());
        await stillOpen(sheet);
      }
      await userEvent.click(within(sheet).getByRole('link', { name: 'Partager' }));
    }
    await closed();
    await focused(button);
    button.blur();
  },
});

const SHEETS: SheetExample[] = [
  sheetExample('Liste d’actions', 'actions'),
  sheetExample('Contenu libre', 'texte'),
  sheetExample('Sans fond', 'actions', { hasBackdrop: false }),
];

/** Section « Feuilles » du catalogue : liste d'actions, contenu libre et sans fond (`hasBackdrop: false`). */
export const Sheets = meta.story({
  parameters: {
    docs: {
      source: {
        code: `// Liste d'actions : le composant ouvert dans la feuille
@Component({
  imports: [MatNavList, MatListItem, MatListItemIcon, MatListItemTitle, MatIcon],
  template: \`
    <mat-nav-list>
      <a mat-list-item href="#" (click)="fermer($event)">
        <mat-icon matListItemIcon>share</mat-icon>
        <span matListItemTitle>Partager</span>
      </a>
      <a mat-list-item href="#" (click)="fermer($event)">
        <mat-icon matListItemIcon>link</mat-icon>
        <span matListItemTitle>Copier le lien</span>
      </a>
      <a mat-list-item href="#" (click)="fermer($event)">
        <mat-icon matListItemIcon>download</mat-icon>
        <span matListItemTitle>Télécharger</span>
      </a>
    </mat-nav-list>
  \`,
})
export class MesActions {
  private readonly ref = inject(MatBottomSheetRef);

  fermer(event: MouseEvent) {
    event.preventDefault();
    this.ref.dismiss();
  }
}

// Ouverture
private readonly feuille = inject(MatBottomSheet);

ouvrir() {
  this.feuille.open(MesActions, { ariaLabel: 'Actions' });
}

// Contenu libre : le composant ouvert dans la feuille
@Component({
  template: \`
    <h2>Détails</h2>
    <p>Contenu libre de la feuille du bas. Elle se ferme avec Échap ou un clic à l’extérieur.</p>
  \`,
})
export class MonContenu {}

this.feuille.open(MonContenu, { ariaLabel: 'Détails' });

// Sans fond
this.feuille.open(MesActions, { ariaLabel: 'Actions', hasBackdrop: false });`,
      },
    },
  },
  render: () => ({
    props: { examples: SHEETS },
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 24px; justify-content: center">
        @for (example of examples; track example.label) {
          <app-bottom-sheet-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = (label: string) => canvas.getByRole('button', { name: 'Ouvrir', description: label });

    // Liste d'actions : focus sur le premier lien, Échap ferme et rend le focus ; un clic sur un lien ferme aussi.
    await userEvent.click(trigger('Liste d’actions'));
    const actions = await opened('Actions');
    await expect(actions).toHaveAttribute('aria-modal', 'false');
    await expectContent(actions, 'actions');
    await waitFor(() => expect(covered(canvasElement)).toBe(true));
    pressEscape();
    await closed();
    await focused(trigger('Liste d’actions'));
    await userEvent.click(trigger('Liste d’actions'));
    await userEvent.click(within(await opened('Actions')).getByRole('link', { name: 'Copier le lien' }));
    await closed();
    await focused(trigger('Liste d’actions'));

    // Contenu libre : un clic sur l'arrière-plan ferme la feuille.
    await userEvent.click(trigger('Contenu libre'));
    const text = await opened('Détails');
    await expectContent(text, 'texte');
    await waitFor(() => expect(covered(canvasElement)).toBe(true));
    await userEvent.click(corner());
    await closed();
    await focused(trigger('Contenu libre'));

    // Sans fond : rien ne recouvre la page, un clic à l'extérieur laisse la feuille ouverte, Échap la ferme.
    await userEvent.click(trigger('Sans fond'));
    const open = await opened('Actions');
    await expectContent(open, 'actions');
    await expect(covered(canvasElement)).toBe(false);
    await userEvent.click(corner());
    await stillOpen(open);
    within(open).getAllByRole('link')[0].focus();
    pressEscape();
    await closed();
    await focused(trigger('Sans fond'));
    trigger('Sans fond').blur();
  },
});

const BLOCKED: SheetExample = sheetExample('Fermeture bloquée', 'actions', { disableClose: true });

/** Section « Comportement » du catalogue : fermeture bloquée (`disableClose`). Un lien de la liste ferme la feuille. */
export const Behavior = meta.story({
  parameters: {
    docs: {
      source: {
        code: `// Échap et le clic à l'extérieur ne ferment plus la feuille.
this.feuille.open(MesActions, { ariaLabel: 'Actions', disableClose: true });

// Dans MesActions : seul le composant ouvert peut alors fermer la feuille
private readonly ref = inject(MatBottomSheetRef);

fermer(event: MouseEvent) {
  event.preventDefault();
  this.ref.dismiss();
}`,
      },
    },
  },
  render: () => ({ props: { example: BLOCKED }, template: '<app-bottom-sheet-demo [example]="example" />' }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Ouvrir', description: 'Fermeture bloquée' });
    await userEvent.click(button);
    const sheet = await opened('Actions');
    await expectContent(sheet, 'actions');
    pressEscape();
    await stillOpen(sheet);
    await waitFor(() => expect(covered(canvasElement)).toBe(true));
    await userEvent.click(corner());
    await stillOpen(sheet);
    await userEvent.click(within(sheet).getByRole('link', { name: 'Télécharger' }));
    await closed();
    await focused(button);
    button.blur();
  },
});

const COLOR_EXAMPLES: SheetExample[] = COLOR_OPTIONS.map((color) =>
  sheetExample(color, 'texte', color === 'default' ? {} : { panelClass: color }),
);

/**
 * Le rendu sans classe (`default`) puis les 7 couleurs : une feuille « Contenu libre » par bouton (une seule à la fois). La
 * classe colore le fond et le texte.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `this.feuille.open(MonContenu, { ariaLabel: 'Détails' });
this.feuille.open(MonContenu, { ariaLabel: 'Détails', panelClass: 'primary' });
this.feuille.open(MonContenu, { ariaLabel: 'Détails', panelClass: 'secondary' });
this.feuille.open(MonContenu, { ariaLabel: 'Détails', panelClass: 'tertiary' });
this.feuille.open(MonContenu, { ariaLabel: 'Détails', panelClass: 'error' });
this.feuille.open(MonContenu, { ariaLabel: 'Détails', panelClass: 'success' });
this.feuille.open(MonContenu, { ariaLabel: 'Détails', panelClass: 'info' });
this.feuille.open(MonContenu, { ariaLabel: 'Détails', panelClass: 'warning' });`,
      },
    },
  },
  render: () => ({
    props: { examples: COLOR_EXAMPLES },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 96px); gap: 24px; justify-content: center; width: min(456px, 90vw)">
        @for (example of examples; track example.label) {
          <app-bottom-sheet-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    for (const color of COLOR_OPTIONS) {
      const button = canvas.getByRole('button', { name: 'Ouvrir', description: color });
      await userEvent.click(button);
      const sheet = await opened('Détails');
      await expectColor(sheet, color);
      await focused(sheet);
      pressEscape();
      await closed();
      await focused(button);
      button.blur();
    }
  },
});
