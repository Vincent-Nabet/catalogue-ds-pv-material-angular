import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { expect, waitFor } from 'storybook/test';
import preview from '../preview';

/**
 * Menu latéral (`mat-sidenav`) : exemples de la page `/composants/menu-lateral` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning` sur
 * `mat-sidenav-container` (`src/styles/material-angular/sidenav.scss`), sur les thèmes du design system uniquement ; elles
 * teintent le panneau du menu (fond et texte). Le défaut de Material est neutre (aucune classe).
 * Un menu `over` ou `push` est fermé au chargement et s'ouvre par un bouton : sinon il piège le focus.
 * `mat-sidenav` ne pose aucun rôle ARIA : les tests le trouvent par son texte.
 */
const meta = preview.meta({
  title: 'Navigation/Menu latéral',
  component: MatSidenav,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatSidenavContainer, MatSidenav, MatSidenavContent, MatButton] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatSidenav.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['color', 'mode', 'position', 'opened', 'hasBackdrop', 'label'] } },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const MODES = ['side', 'over', 'push'] as const;
const POSITIONS = ['start', 'end'] as const;
const BACKDROPS = ['auto', 'vrai', 'faux'] as const;

const DEFAULT_LABEL = 'Menu';

/**
 * Cadre de démonstration (mise en page, pas une surcharge du design system) : 200 px de haut et menu de 100 px, comme la
 * page. La largeur du menu passe par la variable CSS du jeton, héritée par `mat-sidenav`.
 */
const FRAME =
  'display: grid; width: 320px; height: 200px; border: 1px solid var(--mat-sys-outline-variant); --mat-sidenav-container-width: 100px';

/** Entoure un exemple de son cadre de démonstration. */
function framed(html: string): string {
  return `<div style="${FRAME}">${html}</div>`;
}

/** Marge intérieure de démonstration du menu et du contenu : dans le canvas seulement, pas dans le code d'intégration. */
function padded(html: string): string {
  return `<div style="padding: 16px">${html}</div>`;
}

/**
 * Place le bouton à droite du contenu, dans le canvas seulement : là où le menu ouvert ne le masque pas (`over` au début) ou
 * ne le pousse pas hors du cadre (`push` à la fin).
 */
function alignedEnd(html: string): string {
  return `<div style="text-align: right">${html}</div>`;
}

interface PlaygroundArgs {
  color: (typeof COLOR_OPTIONS)[number];
  mode: (typeof MODES)[number];
  position: (typeof POSITIONS)[number];
  opened: boolean;
  hasBackdrop: (typeof BACKDROPS)[number];
  label: string;
}

/** Échappe le texte libre placé en contenu d'un gabarit Angular : HTML, blocs (`@`, accolades) et interpolation (`{{`). */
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
 * HTML du menu : sert au rendu (`demo` : marges et place du bouton) et au code d'intégration de la page Docs. Un arg
 * absent vaut son défaut. `default` n'écrit aucune classe, `start` aucun attribut `position`, `auto` aucun `hasBackdrop`.
 * En `over` et `push`, le menu est fermé, avec son bouton : `opened` est ignoré.
 * En `side`, `hasBackdrop` est ignoré : un fond y rendrait le contenu inerte sans déplacer le focus dans le menu, qui ne
 * se fermerait plus au clavier.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>, demo = false): string {
  const { color, mode, position, opened, hasBackdrop, label } = args;
  const known = MODES.find((candidate) => candidate === mode) ?? 'side';
  const toggled = known !== 'side';
  const backdrop = toggled ? hasBackdrop : 'auto';
  const containerAttributes = [
    COLORS.some((candidate) => candidate === color) ? ` class="${color}"` : '',
    backdrop === 'vrai' ? ' [hasBackdrop]="true"' : backdrop === 'faux' ? ' [hasBackdrop]="false"' : '',
  ].join('');
  const sidenavAttributes = [
    toggled ? ' #menu' : '',
    ` mode="${known}"`,
    position === 'end' ? ' position="end"' : '',
    !toggled && opened !== false ? ' opened' : '',
  ].join('');
  const text = escapeText((typeof label === 'string' ? label : '').trim() || DEFAULT_LABEL);
  const inner = (html: string) => (demo ? padded(html) : html);
  const button = '<button matButton="outlined" (click)="menu.toggle()">Basculer le menu</button>';
  const moved = demo && (known === 'over' ? position !== 'end' : known === 'push' && position === 'end');
  const description = known === 'push' ? 'Le menu pousse le contenu' : 'Le menu recouvre le contenu';
  const content = toggled
    ? `${moved ? alignedEnd(button) : button}\n    <p>${description}</p>`
    : opened !== false
      ? 'Contenu principal'
      : 'Menu fermé';
  return `<mat-sidenav-container${containerAttributes}>
  <mat-sidenav${sidenavAttributes}>${inner(text)}</mat-sidenav>
  <mat-sidenav-content>
    ${inner(content)}
  </mat-sidenav-content>
</mat-sidenav-container>`;
}

/**
 * Couleur, mode, position, ouverture, fond et texte en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page
 * Docs. En `over` et `push`, le menu s'ouvre par le bouton « Basculer le menu » et se ferme par la touche Échap (focus dans
 * le menu), un clic sur le fond ou, sans fond, le même bouton. Les classes de couleur n'agissent que sous un thème du
 * design system.
 */
export const Playground = meta.story({
  args: { color: 'default', mode: 'side', position: 'start', opened: true, hasBackdrop: 'auto', label: DEFAULT_LABEL } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: COLOR_OPTIONS, description: 'Classe de couleur du panneau (default : aucune)', table: { category: '' } },
    mode: { control: 'inline-radio', options: MODES, description: 'Mode : side, over ou push', table: { category: '' } },
    position: { control: 'inline-radio', options: POSITIONS, description: 'Côté : start (début) ou end (fin)', table: { category: '' } },
    opened: {
      control: 'boolean',
      description: 'Menu ouvert, en mode side seulement : en over et push le menu est fermé au chargement (piège de focus)',
      table: { category: '' },
      if: { arg: 'mode', eq: 'side' },
    },
    hasBackdrop: {
      control: 'inline-radio',
      options: BACKDROPS,
      description: 'Fond assombri, en over et push seulement (auto : présent)',
      table: { category: '' },
      if: { arg: 'mode', neq: 'side' },
    },
    label: { control: 'text', description: 'Texte du menu (vide : « Menu »)' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: framed(playgroundHtml(args as unknown as Partial<PlaygroundArgs>, true)) }),
});

/** Un exemple précédé de son libellé, dans son cadre de démonstration. */
function example(label: string, html: string): string {
  return `<div><span style="display: block">${label}</span>${framed(html)}</div>`;
}

/** Plusieurs exemples, à la ligne selon la place. */
function examples(html: string[]): string {
  return `<div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 16px">${html.join('')}</div>`;
}

/** Menu ouvert à côté du contenu (mode `side`), avec la classe de couleur éventuelle. */
function sideExample(color?: string): string {
  return `<mat-sidenav-container${color ? ` class="${color}"` : ''}>
  <mat-sidenav mode="side" opened>${padded('Menu')}</mat-sidenav>
  <mat-sidenav-content>${padded('Contenu principal')}</mat-sidenav-content>
</mat-sidenav-container>`;
}

/** Menu fermé et son bouton, comme la section « Modes » de la page. */
function toggledExample(ref: string, mode: 'over' | 'push', backdrop: boolean, description: string): string {
  const button = `<button matButton="outlined" (click)="${ref}.toggle()">Basculer le menu</button>`;
  // Sans fond, le bouton sert aussi à refermer : en `over`, le menu ne doit pas le masquer.
  const placed = mode === 'over' && !backdrop ? alignedEnd(button) : button;
  return `<mat-sidenav-container${backdrop ? '' : ' [hasBackdrop]="false"'}>
  <mat-sidenav #${ref} mode="${mode}">${padded('Menu')}</mat-sidenav>
  <mat-sidenav-content>${padded(`${placed}<p>${description}</p>`)}</mat-sidenav-content>
</mat-sidenav-container>`;
}

/** Menu (élément public `mat-sidenav`) et contenu de l'exemple qui contient `element`. */
function parts(element: Element): { menu: HTMLElement; content: HTMLElement } {
  const container = element.closest('mat-sidenav-container')!;
  return { menu: container.querySelector('mat-sidenav')!, content: container.querySelector('mat-sidenav-content')! };
}

/** Section « Positions » du catalogue : menu au début, à la fin, et fermé. */
export const Positions = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Au début -->
<mat-sidenav-container>
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<!-- À la fin -->
<mat-sidenav-container>
  <mat-sidenav mode="side" position="end" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<!-- Fermé -->
<mat-sidenav-container>
  <mat-sidenav mode="side">Menu</mat-sidenav>
  <mat-sidenav-content>Menu fermé</mat-sidenav-content>
</mat-sidenav-container>`,
      },
    },
  },
  render: () => ({
    template: examples([
      example('Au début', sideExample()),
      example(
        'À la fin',
        `<mat-sidenav-container>
  <mat-sidenav mode="side" position="end" opened>${padded('Menu')}</mat-sidenav>
  <mat-sidenav-content>${padded('Contenu principal')}</mat-sidenav-content>
</mat-sidenav-container>`,
      ),
      example(
        'Fermé',
        `<mat-sidenav-container>
  <mat-sidenav mode="side">${padded('Menu')}</mat-sidenav>
  <mat-sidenav-content>${padded('Menu fermé')}</mat-sidenav-content>
</mat-sidenav-container>`,
      ),
    ]),
  }),
  play: async ({ canvas }) => {
    const [start, end, closed] = canvas.getAllByText('Menu').map(parts);
    await expect(start.menu).toBeVisible();
    await expect(end.menu).toBeVisible();
    await expect(closed.menu).not.toBeVisible();
    await expect(canvas.getByText('Menu fermé')).toBeVisible();
    // La marge du contenu est posée après le premier rendu.
    await waitFor(() => expect(start.content.getBoundingClientRect().left).toBeGreaterThanOrEqual(start.menu.getBoundingClientRect().right));
    await waitFor(() => expect(end.content.getBoundingClientRect().right).toBeLessThanOrEqual(end.menu.getBoundingClientRect().left));
  },
});

/** Envoie Échap à l'élément focalisé : Material lit `keyCode`, que `userEvent` ne renseigne pas. */
function pressEscape(): void {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
}

/** Section « Modes » du catalogue : recouvrant, poussant et avec fond assombri. Les menus sont fermés au chargement. */
export const Modes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Recouvrant -->
<mat-sidenav-container [hasBackdrop]="false">
  <mat-sidenav #recouvrant mode="over">Menu</mat-sidenav>
  <mat-sidenav-content>
    <button matButton="outlined" (click)="recouvrant.toggle()">Basculer le menu</button>
    <p>Le menu recouvre le contenu</p>
  </mat-sidenav-content>
</mat-sidenav-container>

<!-- Poussant -->
<mat-sidenav-container [hasBackdrop]="false">
  <mat-sidenav #poussant mode="push">Menu</mat-sidenav>
  <mat-sidenav-content>
    <button matButton="outlined" (click)="poussant.toggle()">Basculer le menu</button>
    <p>Le menu pousse le contenu</p>
  </mat-sidenav-content>
</mat-sidenav-container>

<!-- Avec fond assombri -->
<mat-sidenav-container>
  <mat-sidenav #avecFond mode="over">Menu</mat-sidenav>
  <mat-sidenav-content>
    <button matButton="outlined" (click)="avecFond.toggle()">Basculer le menu</button>
    <p>Contenu assombri par le fond</p>
  </mat-sidenav-content>
</mat-sidenav-container>`,
      },
    },
  },
  render: () => ({
    template: examples([
      example('Recouvrant', toggledExample('recouvrant', 'over', false, 'Le menu recouvre le contenu')),
      example('Poussant', toggledExample('poussant', 'push', false, 'Le menu pousse le contenu')),
      example('Avec fond assombri', toggledExample('avecFond', 'over', true, 'Contenu assombri par le fond')),
    ]),
  }),
  play: async ({ canvas, userEvent }) => {
    const buttons = canvas.getAllByRole('button', { name: 'Basculer le menu' });
    await expect(buttons).toHaveLength(3);
    for (const [index, button] of buttons.entries()) {
      const { menu } = parts(button);
      await expect(menu).not.toBeVisible();

      // Ouverture : le focus passe dans le menu (mode autre que `side`), Échap le ferme et rend le focus au bouton.
      await userEvent.click(button);
      await waitFor(() => expect(menu).toBeVisible());
      await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
      pressEscape();
      await waitFor(() => expect(menu).not.toBeVisible());
      await expect(button).toHaveFocus();

      // Sans fond, le bouton reste accessible menu ouvert : un second clic le ferme. Avec fond, il est masqué.
      if (index < 2) {
        await userEvent.click(button);
        await waitFor(() => expect(menu).toBeVisible());
        await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
        // Le menu ouvert ne masque pas le bouton (`userEvent.click` ne le vérifie pas).
        button.scrollIntoView({ block: 'nearest' });
        const box = button.getBoundingClientRect();
        await expect(button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))).toBe(true);
        await userEvent.click(button);
        await waitFor(() => expect(menu).not.toBeVisible());
      }
    }
    // Pas de focus laissé sur le dernier bouton.
    (document.activeElement as HTMLElement).blur();
  },
});

/** Le défaut de Material (aucune classe) puis les 7 couleurs, menu ouvert à côté du contenu : seul le panneau est teinté. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-sidenav-container>
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<mat-sidenav-container class="primary">
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<mat-sidenav-container class="secondary">
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<mat-sidenav-container class="tertiary">
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<mat-sidenav-container class="error">
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<mat-sidenav-container class="success">
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<mat-sidenav-container class="info">
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>

<mat-sidenav-container class="warning">
  <mat-sidenav mode="side" opened>Menu</mat-sidenav>
  <mat-sidenav-content>Contenu principal</mat-sidenav-content>
</mat-sidenav-container>`,
      },
    },
  },
  render: () => ({
    template: examples(COLOR_OPTIONS.map((color) => example(color, sideExample(color === 'default' ? undefined : color)))),
  }),
  play: async ({ canvas }) => {
    const menus = canvas.getAllByText('Menu').map((text) => parts(text).menu);
    await expect(menus).toHaveLength(COLOR_OPTIONS.length);
    for (const [index, color] of COLOR_OPTIONS.entries()) {
      const container = menus[index].closest('mat-sidenav-container');
      await expect(menus[index]).toBeVisible();
      if (color === 'default') {
        for (const other of COLORS) {
          await expect(container).not.toHaveClass(other);
        }
      } else {
        await expect(container).toHaveClass(color);
      }
    }
  },
});
