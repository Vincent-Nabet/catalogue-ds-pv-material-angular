import { Component, inject, input } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogActions,
  MatDialogClose,
  MatDialogConfig,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../preview';

type Align = 'start' | 'center' | 'end';

/** Données reçues par la boîte de démonstration (`MAT_DIALOG_DATA`). */
interface DialogData {
  titre: string;
  paragraphes: number;
  actions: boolean;
  align: Align;
}

/** Un appel `open(ContenuDialog, { ...config, data })`. */
interface DialogExample {
  label?: string;
  data: DialogData;
  config?: MatDialogConfig;
}

const PARAGRAPH = 'Ceci est le contenu de la boîte de dialogue. Elle se ferme avec le bouton ou la touche Échap.';

/**
 * Au-delà de ce nombre de paragraphes, le contenu peut défiler : il reçoit `tabindex="0"` pour défiler au clavier
 * (axe `scrollable-region-focusable`). Il prend alors le focus à l'ouverture.
 */
const LONG_CONTENT = 3;

/** Contenu de la boîte, équivalent à `ContenuDialog` de la page du catalogue. */
@Component({
  selector: 'app-contenu-dialog',
  imports: [MatButton, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle],
  template: `
    @if (data.titre) {
      <h2 mat-dialog-title>{{ data.titre }}</h2>
    }
    <mat-dialog-content [attr.tabindex]="defilable ? 0 : null">
      @for (_ of paragraphes; track $index) {
        <p>{{ paragraphe }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions [align]="data.align">
      @if (data.actions) {
        <button matButton mat-dialog-close>Annuler</button>
        <button matButton="filled" mat-dialog-close>Valider</button>
      } @else {
        <button matButton mat-dialog-close>Fermer</button>
      }
    </mat-dialog-actions>
  `,
})
class ContenuDialog {
  protected readonly data = inject<DialogData>(MAT_DIALOG_DATA);
  protected readonly paragraphe = PARAGRAPH;
  protected readonly defilable = this.data.paragraphes > LONG_CONTENT;
  protected readonly paragraphes = Array.from({ length: this.data.paragraphes });
}

let nextId = 0;

/** Bouton de démonstration « Ouvrir », précédé du libellé de l'exemple (qui le décrit). */
@Component({
  selector: 'app-dialog-demo',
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
class DialogDemo {
  readonly example = input.required<DialogExample>();
  private readonly dialog = inject(MatDialog);
  protected readonly labelId = `dialog-demo-${nextId++}`;

  protected open(): void {
    const { data, config } = this.example();
    this.dialog.open(ContenuDialog, { ...config, data });
  }
}

/**
 * Boîte de dialogue (`MatDialog`) : mêmes exemples que la page `/composants/boite-dialogue` du catalogue.
 * `MatDialog` est un service : chaque exemple est un bouton « Ouvrir » qui l'appelle. La boîte s'ouvre dans la surcouche
 * du document, hors du canvas ; Échap, un clic à l'extérieur ou un bouton `mat-dialog-close` la ferment.
 * Couleur : `panelClass` `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/dialog.scss`), sur les thèmes du design system uniquement ; sans classe, le rendu de
 * Material (`surface`). Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 * Le titre (`mat-dialog-title`) nomme la boîte ; sans titre, lui donner un nom avec `ariaLabel`.
 */
const meta = preview.meta({
  title: 'Popups et modales/Boîte de dialogue',
  component: MatDialog,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [DialogDemo] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatDialog.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['color', 'titre', 'paragraphes', 'actions', 'align', 'disableClose', 'width'] },
    // Le code d'intégration est le gabarit de la boîte et l'appel au service.
    docs: { source: { language: 'typescript' } },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : rendu de Material, sans classe. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const ALIGNS = ['start', 'center', 'end'] as const;

const DEFAULT_TITLE = 'Confirmation';
/** Nom accessible d'une boîte sans titre (Playground). */
const UNTITLED_LABEL = 'Information';

interface PlaygroundArgs {
  color: (typeof COLOR_OPTIONS)[number];
  titre: string;
  paragraphes: number;
  actions: boolean;
  align: Align;
  disableClose: boolean;
  width: string;
}

/**
 * Exemple construit depuis les contrôles : sert au rendu, au code d'intégration et au `play`. Un arg absent vaut son
 * défaut. La configuration ne contient que ce qui diffère de Material : pas de `panelClass` pour `default`, `maxWidth`
 * seulement avec `width` (sinon Material limite la boîte à 560 px), `ariaLabel` seulement sans titre.
 */
function playgroundExample(args: Partial<PlaygroundArgs>): { data: DialogData; config: MatDialogConfig } {
  const { color, titre, paragraphes, actions, align, disableClose, width } = args;
  const data: DialogData = {
    titre: typeof titre === 'string' ? titre.trim() : DEFAULT_TITLE,
    paragraphes: typeof paragraphes === 'number' && Number.isFinite(paragraphes) ? Math.min(50, Math.max(1, Math.round(paragraphes))) : 1,
    actions: actions !== false,
    align: ALIGNS.find((candidate) => candidate === align) ?? 'start',
  };
  const config: MatDialogConfig = {};
  const known = COLORS.find((candidate) => candidate === color);
  if (known) {
    config.panelClass = known;
  }
  const size = typeof width === 'string' ? width.trim() : '';
  if (size) {
    config.width = size;
    config.maxWidth = '95vw';
  }
  if (disableClose === true) {
    config.disableClose = true;
  }
  if (!data.titre) {
    config.ariaLabel = UNTITLED_LABEL;
  }
  return { data, config };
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

/** Chaîne TypeScript entre apostrophes. */
function quote(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
}

/** Code d'intégration du Playground : le gabarit de la boîte, puis l'appel `open()` avec les seules options utiles. */
function playgroundCode(args: Partial<PlaygroundArgs>): string {
  const { data, config } = playgroundExample(args);
  const lines = ['<!-- Gabarit de MonDialogue -->'];
  if (data.titre) {
    lines.push(`<h2 mat-dialog-title>${escapeText(data.titre)}</h2>`);
  }
  lines.push(data.paragraphes > LONG_CONTENT ? '<mat-dialog-content tabindex="0">' : '<mat-dialog-content>');
  if (data.paragraphes > 1) {
    lines.push(`  <!-- ${data.paragraphes} paragraphes : la zone défile, titre et actions restent visibles -->`);
  }
  lines.push(`  <p>${PARAGRAPH}</p>`, '</mat-dialog-content>', `<mat-dialog-actions align="${data.align}">`);
  if (data.actions) {
    lines.push('  <button matButton mat-dialog-close>Annuler</button>', '  <button matButton="filled" mat-dialog-close>Valider</button>');
  } else {
    lines.push('  <button matButton mat-dialog-close>Fermer</button>');
  }
  lines.push('</mat-dialog-actions>', '', '// Ouverture');
  const entries = Object.entries(config).map(([key, value]) => `  ${key}: ${typeof value === 'string' ? quote(value) : value},`);
  lines.push(entries.length > 0 ? `this.dialog.open(MonDialogue, {\n${entries.join('\n')}\n});` : 'this.dialog.open(MonDialogue);');
  return lines.join('\n');
}

/**
 * Attend la boîte ouverte et la rend : elle est hors du canvas, on la cherche dans le document. Avec `name`, elle doit
 * porter ce nom accessible.
 */
function opened(name?: string): Promise<HTMLElement> {
  return screen.findByRole('dialog', name === undefined ? {} : { name }, { timeout: 3000 });
}

/** Attend le retrait de toute boîte de dialogue. */
function closed(): Promise<void> {
  return waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3000 });
}

/** Attend le focus : Material le déplace à la fin de l'ouverture, et le rend à la fin de la fermeture. */
function focused(element: HTMLElement): Promise<void> {
  return waitFor(() => expect(element).toHaveFocus(), { timeout: 3000 });
}

/** La boîte reste ouverte : on attend plus longtemps que l'animation de fermeture. */
async function stillOpen(dialog: HTMLElement): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  await expect(dialog).toBeInTheDocument();
}

/** Échap : Material lit `event.keyCode`, que `userEvent.keyboard` ne renseigne pas. */
function pressEscape(): void {
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }),
  );
}

/** L'arrière-plan : l'élément de la surcouche situé sous le coin haut gauche de la fenêtre. */
async function backdrop(dialog: HTMLElement): Promise<Element> {
  const element = document.elementFromPoint(1, 1)!;
  await expect(element.contains(dialog)).toBe(false);
  await expect(dialog.contains(element)).toBe(false);
  return element;
}

/** Material pose `panelClass` sur le panneau, parent de la boîte : la classe demandée, et elle seule parmi les sept. */
async function expectColor(dialog: HTMLElement, color: string | string[] | undefined): Promise<void> {
  for (const candidate of COLORS) {
    if (candidate === color) {
      await expect(dialog.parentElement).toHaveClass(candidate);
    } else {
      await expect(dialog.parentElement).not.toHaveClass(candidate);
    }
  }
}

/**
 * Titre, contenu, actions, fermeture, largeur et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur
 * la page Docs. Titre vide : boîte sans titre, nommée par `ariaLabel`. Largeur vide : celle de Material. Les classes de
 * couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    color: 'default',
    titre: DEFAULT_TITLE,
    paragraphes: 1,
    actions: true,
    align: 'start',
    disableClose: false,
    width: '',
  } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: COLOR_OPTIONS, description: 'Classe de couleur passée à panelClass (default : aucune)', table: { category: '' } },
    titre: { control: 'text', description: 'Titre (vide : boîte sans titre, nommée par ariaLabel)' },
    paragraphes: { control: { type: 'number', min: 1, max: 50, step: 1 }, description: 'Nombre de paragraphes du contenu' },
    actions: { control: 'boolean', description: '« Annuler » et « Valider » ; sinon un seul bouton « Fermer »' },
    align: { control: 'inline-radio', options: ALIGNS, description: 'Alignement de mat-dialog-actions' },
    disableClose: { control: 'boolean', description: 'Ni Échap ni un clic à l’extérieur ne ferment la boîte' },
    width: { control: 'text', description: 'Largeur, par exemple 640px (vide : largeur de Material)' },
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
    template: '<app-dialog-demo [example]="example" />',
  }),
  // Suit les contrôles : ouverture, nom, focus, couleur, puis fermeture par Échap (ou refus avec `disableClose`) et par le
  // bouton de fermeture.
  play: async ({ args, canvas, userEvent }) => {
    const { data, config } = playgroundExample(args as unknown as Partial<PlaygroundArgs>);
    const button = canvas.getByRole('button', { name: 'Ouvrir' });
    const open = async () => {
      await userEvent.click(button);
      const dialog = await opened(data.titre || UNTITLED_LABEL);
      // Premier élément tabulable : le contenu s'il défile, sinon le premier bouton.
      const first =
        data.paragraphes > LONG_CONTENT
          ? dialog.querySelector<HTMLElement>('mat-dialog-content')!
          : within(dialog).getByRole('button', { name: data.actions ? 'Annuler' : 'Fermer' });
      await focused(first);
      return dialog;
    };

    const dialog = await open();
    await expectColor(dialog, config.panelClass);
    pressEscape();
    if (config.disableClose) {
      await stillOpen(dialog);
      await userEvent.click(await backdrop(dialog));
      await stillOpen(dialog);
    } else {
      await closed();
      await focused(button);
      await open();
    }
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: data.actions ? 'Valider' : 'Fermer' }));
    await closed();
    await focused(button);
    button.blur();
  },
});

const DIALOGS: DialogExample[] = [
  { label: 'Simple', data: { titre: 'Dialogue simple', paragraphes: 1, actions: false, align: 'start' } },
  { label: 'Avec actions', data: { titre: 'Confirmation', paragraphes: 1, actions: true, align: 'start' } },
  { label: 'Contenu long', data: { titre: 'Conditions', paragraphes: 12, actions: true, align: 'start' } },
  {
    label: 'Largeur personnalisée',
    data: { titre: 'Dialogue large', paragraphes: 1, actions: false, align: 'start' },
    config: { width: '640px', maxWidth: '95vw' },
  },
  { label: 'Données injectées', data: { titre: 'Titre dynamique', paragraphes: 1, actions: false, align: 'start' } },
];

/** Section « Dialogues » du catalogue : simple, avec actions, contenu long, largeur personnalisée et données injectées. */
export const Dialogs = meta.story({
  parameters: {
    docs: {
      source: {
        code: `// Simple : le composant ouvert dans la boîte de dialogue
@Component({
  imports: [MatButton, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle],
  template: \`
    <h2 mat-dialog-title>Titre</h2>
    <mat-dialog-content>Contenu de la boîte de dialogue.</mat-dialog-content>
    <mat-dialog-actions align="start">
      <button matButton mat-dialog-close>Fermer</button>
    </mat-dialog-actions>
  \`,
})
export class MonDialogue {}

// Ouverture
private readonly dialog = inject(MatDialog);

ouvrir() {
  this.dialog.open(MonDialogue);
}

// Avec actions : gabarit de la boîte
<h2 mat-dialog-title>Confirmation</h2>
<mat-dialog-content>Voulez-vous continuer ?</mat-dialog-content>
<mat-dialog-actions align="start">
  <button matButton mat-dialog-close>Annuler</button>
  <button matButton="filled" [mat-dialog-close]="true">Valider</button>
</mat-dialog-actions>

// Contenu long : gabarit de la boîte
<h2 mat-dialog-title>Conditions</h2>
<!-- tabindex : le contenu défile aussi au clavier -->
<mat-dialog-content tabindex="0">
  <!-- Contenu long : la zone défile, titre et actions restent visibles -->
</mat-dialog-content>
<mat-dialog-actions align="start">
  <button matButton mat-dialog-close>Fermer</button>
</mat-dialog-actions>

// Largeur personnalisée (maxWidth : sans lui, Material limite la boîte à 560px)
this.dialog.open(MonDialogue, { width: '640px', maxWidth: '95vw' });

// Données injectées
this.dialog.open(MonDialogue, { data: { titre: 'Titre dynamique' } });

// Dans MonDialogue
protected readonly data = inject(MAT_DIALOG_DATA);`,
      },
    },
  },
  render: () => ({
    props: { examples: DIALOGS },
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 24px; justify-content: center">
        @for (example of examples; track example.label) {
          <app-dialog-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const trigger = (label: string) => canvas.getByRole('button', { name: 'Ouvrir', description: label });

    // Simple : nommée par son titre, focus dans la boîte, Échap la ferme et le focus revient au bouton.
    await userEvent.click(trigger('Simple'));
    const simple = await opened('Dialogue simple');
    await expect(simple).toHaveAttribute('aria-labelledby', within(simple).getByRole('heading', { name: 'Dialogue simple' }).id);
    await focused(within(simple).getByRole('button', { name: 'Fermer' }));
    pressEscape();
    await closed();
    await focused(trigger('Simple'));

    await userEvent.click(trigger('Avec actions'));
    const actions = await opened('Confirmation');
    await focused(within(actions).getByRole('button', { name: 'Annuler' }));
    await userEvent.click(within(actions).getByRole('button', { name: 'Annuler' }));
    await closed();
    await focused(trigger('Avec actions'));
    await userEvent.click(trigger('Avec actions'));
    await userEvent.click(within(await opened('Confirmation')).getByRole('button', { name: 'Valider' }));
    await closed();

    await userEvent.click(trigger('Contenu long'));
    const long = await opened('Conditions');
    await expect(within(long).getAllByText(PARAGRAPH)).toHaveLength(12);
    const content = long.querySelector<HTMLElement>('mat-dialog-content')!;
    await expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
    await focused(content);
    await userEvent.click(within(long).getByRole('button', { name: 'Valider' }));
    await closed();

    await userEvent.click(trigger('Largeur personnalisée'));
    const large = await opened('Dialogue large');
    // 640 px, ou 95 % de la fenêtre si elle est plus étroite (au pixel d'arrondi près).
    await waitFor(() => expect(Math.abs(large.offsetWidth - Math.min(640, window.innerWidth * 0.95))).toBeLessThanOrEqual(1));
    await userEvent.click(within(large).getByRole('button', { name: 'Fermer' }));
    await closed();

    await userEvent.click(trigger('Données injectées'));
    const injected = await opened('Titre dynamique');
    await userEvent.click(within(injected).getByRole('button', { name: 'Fermer' }));
    await closed();
    await focused(trigger('Données injectées'));
    trigger('Données injectées').blur();
  },
});

const LAYOUTS: DialogExample[] = [
  { label: 'Actions à droite', data: { titre: 'Confirmation', paragraphes: 1, actions: true, align: 'end' } },
  { label: 'Actions centrées', data: { titre: 'Confirmation', paragraphes: 1, actions: true, align: 'center' } },
  { label: 'Sans titre', data: { titre: '', paragraphes: 1, actions: false, align: 'start' }, config: { ariaLabel: UNTITLED_LABEL } },
  { label: 'Fermeture bloquée', data: { titre: 'Fermeture bloquée', paragraphes: 1, actions: true, align: 'start' }, config: { disableClose: true } },
  {
    label: 'Plein écran',
    data: { titre: 'Plein écran', paragraphes: 3, actions: true, align: 'start' },
    config: { width: '100vw', height: '100vh', maxWidth: '100vw', maxHeight: '100vh' },
  },
  { label: 'Position en haut', data: { titre: 'Position en haut', paragraphes: 1, actions: false, align: 'start' }, config: { position: { top: '24px' } } },
];

/**
 * Section « Mise en page et comportement » du catalogue : alignement des actions, boîte sans titre (nommée par
 * `ariaLabel`), fermeture bloquée, plein écran et position en haut.
 */
export const Layout = meta.story({
  parameters: {
    docs: {
      source: {
        code: `// Actions à droite : gabarit de la boîte
<h2 mat-dialog-title>Confirmation</h2>
<mat-dialog-content>Voulez-vous continuer ?</mat-dialog-content>
<mat-dialog-actions align="end">
  <button matButton mat-dialog-close>Annuler</button>
  <button matButton="filled" mat-dialog-close>Valider</button>
</mat-dialog-actions>

// Actions centrées
<mat-dialog-actions align="center">…</mat-dialog-actions>

// Sans titre : gabarit de la boîte, puis ouverture avec un nom accessible
<mat-dialog-content>Boîte de dialogue sans titre.</mat-dialog-content>
<mat-dialog-actions align="start">
  <button matButton mat-dialog-close>Fermer</button>
</mat-dialog-actions>

this.dialog.open(MonDialogue, { ariaLabel: 'Information' });

// Fermeture bloquée : ni Échap ni un clic à l'extérieur ne ferment la boîte
this.dialog.open(MonDialogue, { disableClose: true });

// Plein écran
this.dialog.open(MonDialogue, {
  width: '100vw',
  height: '100vh',
  maxWidth: '100vw',
  maxHeight: '100vh',
});

// Position en haut
this.dialog.open(MonDialogue, { position: { top: '24px' } });`,
      },
    },
  },
  render: () => ({
    props: { examples: LAYOUTS },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 140px); gap: 24px; justify-content: center; width: min(468px, 90vw)">
        @for (example of examples; track example.label) {
          <app-dialog-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const trigger = (label: string) => canvas.getByRole('button', { name: 'Ouvrir', description: label });
    /** Écart entre les actions et les bords de la boîte, à gauche et à droite. */
    const margins = (dialog: HTMLElement) => {
      const box = dialog.getBoundingClientRect();
      const buttons = within(dialog)
        .getAllByRole('button')
        .map((button) => button.getBoundingClientRect());
      return { left: buttons[0].left - box.left, right: box.right - buttons[buttons.length - 1].right };
    };

    await userEvent.click(trigger('Actions à droite'));
    const end = await opened('Confirmation');
    await waitFor(() => expect(margins(end).left).toBeGreaterThan(margins(end).right));
    await userEvent.click(within(end).getByRole('button', { name: 'Annuler' }));
    await closed();

    // Sans `disableClose`, un clic sur l'arrière-plan ferme la boîte.
    await userEvent.click(trigger('Actions centrées'));
    const center = await opened('Confirmation');
    await waitFor(() => expect(Math.abs(margins(center).left - margins(center).right)).toBeLessThanOrEqual(2));
    await userEvent.click(await backdrop(center));
    await closed();

    await userEvent.click(trigger('Sans titre'));
    const untitled = await opened(UNTITLED_LABEL);
    await expect(untitled).not.toHaveAttribute('aria-labelledby');
    await expect(within(untitled).queryByRole('heading')).toBeNull();
    await userEvent.click(within(untitled).getByRole('button', { name: 'Fermer' }));
    await closed();

    await userEvent.click(trigger('Fermeture bloquée'));
    const blocked = await opened('Fermeture bloquée');
    await focused(within(blocked).getByRole('button', { name: 'Annuler' }));
    pressEscape();
    await stillOpen(blocked);
    await userEvent.click(await backdrop(blocked));
    await stillOpen(blocked);
    await userEvent.click(within(blocked).getByRole('button', { name: 'Annuler' }));
    await closed();

    await userEvent.click(trigger('Plein écran'));
    const full = await opened('Plein écran');
    await waitFor(async () => {
      await expect(full.offsetWidth).toBe(window.innerWidth);
      await expect(full.offsetHeight).toBe(window.innerHeight);
    });
    await userEvent.click(within(full).getByRole('button', { name: 'Valider' }));
    await closed();

    await userEvent.click(trigger('Position en haut'));
    const top = await opened('Position en haut');
    // La boîte grandit à l'ouverture : attendre sa place définitive, à 24 px du haut de la fenêtre.
    await waitFor(() => expect(Math.round(top.parentElement!.getBoundingClientRect().top)).toBe(24));
    await userEvent.click(within(top).getByRole('button', { name: 'Fermer' }));
    await closed();
    await focused(trigger('Position en haut'));
    trigger('Position en haut').blur();
  },
});

const COLOR_EXAMPLES: DialogExample[] = COLOR_OPTIONS.map((color) => ({
  label: color,
  data: { titre: 'Confirmation', paragraphes: 1, actions: true, align: 'start' },
  config: color === 'default' ? {} : { panelClass: color },
}));

/**
 * Le rendu sans classe (`default`) puis les 7 couleurs : une boîte « Avec actions » par bouton. La classe colore le fond,
 * le titre, le texte et les boutons.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `this.dialog.open(MonDialogue);
this.dialog.open(MonDialogue, { panelClass: 'primary' });
this.dialog.open(MonDialogue, { panelClass: 'secondary' });
this.dialog.open(MonDialogue, { panelClass: 'tertiary' });
this.dialog.open(MonDialogue, { panelClass: 'error' });
this.dialog.open(MonDialogue, { panelClass: 'success' });
this.dialog.open(MonDialogue, { panelClass: 'info' });
this.dialog.open(MonDialogue, { panelClass: 'warning' });`,
      },
    },
  },
  render: () => ({
    props: { examples: COLOR_EXAMPLES },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 96px); gap: 24px; justify-content: center; width: min(456px, 90vw)">
        @for (example of examples; track example.label) {
          <app-dialog-demo [example]="example" />
        }
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    for (const color of COLOR_OPTIONS) {
      const button = canvas.getByRole('button', { name: 'Ouvrir', description: color });
      await userEvent.click(button);
      const dialog = await opened('Confirmation');
      await expectColor(dialog, color);
      await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
      await closed();
      await focused(button);
      button.blur();
    }
  },
});
