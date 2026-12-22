import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MatIcon } from '@angular/material/icon';
import { MatContextMenuTrigger, MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Menu (`mat-menu`) : mêmes exemples que la page `/composants/menu` du catalogue.
 * Le panneau s'ouvre dans la surcouche du document, hors du canvas, depuis un bouton (`matMenuTriggerFor`) ou par un clic
 * droit (`matContextMenuTriggerFor`). Au clavier : flèches haut et bas entre les éléments, flèche droite et flèche gauche
 * pour un sous-menu, Entrée pour choisir, Échap pour fermer.
 * Couleur : `class` de `mat-menu` (`primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`,
 * `src/styles/material-angular/menu.scss`), sur les thèmes du design system uniquement ; sans classe, le rendu de Material.
 * Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 */
const meta = preview.meta({
  title: 'Navigation/Menu',
  component: MatMenu,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [MatMenu, MatMenuItem, MatMenuTrigger, MatContextMenuTrigger, MatMenuContent, MatButton, MatIconButton, MatIcon, MatDivider],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatMenu.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['color', 'label', 'icons', 'itemState', 'xPosition', 'yPosition', 'hasBackdrop'] },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : rendu de Material, sans classe. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const ITEM_STATES = ['active', 'disabled', 'disabledInteractive'] as const;
const X_POSITIONS = ['after', 'before'] as const;
const Y_POSITIONS = ['below', 'above'] as const;

const DEFAULT_LABEL = 'Ouvrir';

interface PlaygroundArgs {
  color: (typeof COLOR_OPTIONS)[number];
  label: string;
  icons: boolean;
  itemState: (typeof ITEM_STATES)[number];
  xPosition: (typeof X_POSITIONS)[number];
  yPosition: (typeof Y_POSITIONS)[number];
  hasBackdrop: boolean;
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

/** Valeurs effectives des contrôles : un texte vide ou une valeur inconnue reprennent le défaut. */
function playgroundValues(args: Partial<PlaygroundArgs>) {
  const label = typeof args.label === 'string' ? args.label.replace(/\s+/g, ' ').trim() : '';
  return {
    color: COLORS.find((candidate) => candidate === args.color),
    label: label || DEFAULT_LABEL,
    icons: args.icons === true,
    itemState: ITEM_STATES.find((candidate) => candidate === args.itemState) ?? 'active',
    xPosition: X_POSITIONS.find((candidate) => candidate === args.xPosition) ?? 'after',
    yPosition: Y_POSITIONS.find((candidate) => candidate === args.yPosition) ?? 'below',
    hasBackdrop: args.hasBackdrop !== false,
  };
}

/**
 * HTML du déclencheur et de son menu : sert au rendu et au code d'intégration de la page Docs. Un attribut n'est écrit que
 * s'il diffère du défaut de Material ; `default` n'écrit pas de classe.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { color, label, icons, itemState, xPosition, yPosition, hasBackdrop } = playgroundValues(args);
  const menu = [
    '#menu="matMenu"',
    color ? `class="${color}"` : '',
    xPosition !== 'after' ? `xPosition="${xPosition}"` : '',
    yPosition !== 'below' ? `yPosition="${yPosition}"` : '',
    hasBackdrop ? '' : '[hasBackdrop]="false"',
  ].filter(Boolean);
  const state = { active: '', disabled: ' disabled', disabledInteractive: ' [disabledInteractive]="true" disabled' }[itemState];
  const icon = (name: string) => (icons ? `<mat-icon>${name}</mat-icon>` : '');
  return [
    `<button matButton="outlined" [matMenuTriggerFor]="menu">${escapeText(label)}</button>`,
    `<mat-menu ${menu.join(' ')}>`,
    `  <button mat-menu-item>${icon('edit')}Modifier</button>`,
    `  <button mat-menu-item>${icon('content_copy')}Dupliquer</button>`,
    ...(icons ? ['  <mat-divider />'] : []),
    `  <button mat-menu-item${state}>${icon('delete')}Supprimer</button>`,
    '</mat-menu>',
  ].join('\n');
}

/** Le clic simulé de `userEvent`, seule action de pointeur dont les aides ont besoin. */
interface Clicker {
  click(element: Element): Promise<void>;
}

/** Material lit `keyCode`, que `userEvent.keyboard` ne renseigne pas : l'événement est envoyé à la main. */
function press(key: 'ArrowDown' | 'ArrowUp' | 'ArrowLeft' | 'ArrowRight' | 'Escape'): void {
  const keyCode = { ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, Escape: 27 }[key];
  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, code: key, keyCode, bubbles: true }));
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function focused(element: HTMLElement): Promise<void> {
  return waitFor(() => expect(element).toHaveFocus());
}

/** Éléments d'un panneau, dans l'ordre. */
function itemsOf(panel: HTMLElement): HTMLElement[] {
  return within(panel).getAllByRole('menuitem');
}

/**
 * Attend la fin de l'animation d'ouverture : pendant celle-ci, le panneau refuse le pointeur et le fond n'est pas encore
 * en place.
 */
function settled(panel: HTMLElement): Promise<void> {
  return waitFor(async () => {
    await expect(panel.getAnimations()).toHaveLength(0);
    await expect(getComputedStyle(panel).pointerEvents).not.toBe('none');
  });
}

/** Attend l'ouverture du menu d'un déclencheur et renvoie son panneau (rôle `menu`, désigné par `aria-controls`). */
async function opened(trigger: HTMLElement): Promise<HTMLElement> {
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
  const panel = await waitFor(async () => {
    const element = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    await expect(element).toHaveAttribute('role', 'menu');
    return element as HTMLElement;
  });
  await settled(panel);
  return panel;
}

/** Ouvre le menu d'un bouton au clic : état du déclencheur, panneau, focus sur le premier élément. */
async function open(trigger: HTMLElement, userEvent: Clicker): Promise<HTMLElement> {
  await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(trigger);
  const panel = await opened(trigger);
  await focused(itemsOf(panel)[0]);
  return panel;
}

/** Attend le retrait de tous les panneaux (après l'animation de fermeture). */
function allClosed(): Promise<void> {
  return waitFor(() => expect(screen.queryAllByRole('menu')).toHaveLength(0));
}

/** Échap : le menu se ferme et le focus revient au déclencheur. */
async function escape(trigger: HTMLElement): Promise<void> {
  press('Escape');
  await allClosed();
  await focused(trigger);
  trigger.blur();
}

/** Le panneau porte la classe demandée, et elle seule parmi les sept (aucune pour `default`). */
async function expectColor(panel: HTMLElement, color: string | undefined): Promise<void> {
  for (const candidate of COLORS) {
    if (candidate === color) {
      await expect(panel).toHaveClass(candidate);
    } else {
      await expect(panel).not.toHaveClass(candidate);
    }
  }
}

/** Ce que la fenêtre montre au centre de l'élément : lui-même, ou le fond (invisible) du menu qui le recouvre. */
function isReachable(element: HTMLElement): boolean {
  const { left, top, width, height } = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
}

/**
 * Couleur, libellé, icônes, état du dernier élément, positions et fond en contrôles ; le code d'intégration s'affiche sous
 * l'aperçu, sur la page Docs. Cliquer sur le bouton pour ouvrir le menu. Les classes de couleur n'agissent que sous un
 * thème du design system.
 */
export const Playground = meta.story({
  args: {
    color: 'default',
    label: DEFAULT_LABEL,
    icons: false,
    itemState: 'active',
    xPosition: 'after',
    yPosition: 'below',
    hasBackdrop: true,
  } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: COLOR_OPTIONS, description: 'Classe de couleur de mat-menu (default : aucune)', table: { category: '' } },
    label: { control: 'text', description: 'Texte du bouton déclencheur (vide : « Ouvrir »)' },
    icons: { control: 'boolean', description: 'Icônes sur les éléments et séparateur avant le dernier' },
    itemState: {
      control: { type: 'inline-radio', labels: { active: 'actif', disabled: 'désactivé', disabledInteractive: 'désactivé focalisable' } },
      options: ITEM_STATES,
      description: 'État du dernier élément « Supprimer »',
    },
    xPosition: { control: 'inline-radio', options: X_POSITIONS, description: 'Position horizontale du panneau', table: { category: '' } },
    yPosition: { control: 'inline-radio', options: Y_POSITIONS, description: 'Position verticale du panneau', table: { category: '' } },
    hasBackdrop: { control: 'boolean', description: 'Fond invisible qui capte le clic extérieur', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: playgroundHtml(args as unknown as Partial<PlaygroundArgs>) }),
  // Suit les contrôles : ouverture, couleur, icônes, état du dernier élément, fond, puis fermeture par Échap.
  play: async ({ args, canvas, userEvent }) => {
    const { color, label, icons, itemState, hasBackdrop } = playgroundValues(args as unknown as Partial<PlaygroundArgs>);
    const trigger = canvas.getByRole('button', { name: label });
    const panel = await open(trigger, userEvent);
    await expectColor(panel, color);
    await expect(isReachable(trigger)).toBe(!hasBackdrop);

    const items = itemsOf(panel);
    await expect(items.map((item) => item.querySelector('mat-icon')?.textContent ?? '')).toEqual(
      icons ? ['edit', 'content_copy', 'delete'] : ['', '', ''],
    );
    await expect(within(panel).queryAllByRole('separator')).toHaveLength(icons ? 1 : 0);

    const last = within(panel).getByRole('menuitem', { name: 'Supprimer' });
    if (itemState === 'disabled') {
      await expect(last).toHaveAttribute('disabled');
      await expect(last).toHaveAttribute('tabindex', '-1');
    } else {
      await expect(last).not.toHaveAttribute('disabled');
      await expect(last).toHaveAttribute('tabindex', '0');
    }
    if (itemState === 'disabledInteractive') {
      await expect(last).toHaveAttribute('aria-disabled', 'true');
    } else {
      await expect(last).not.toHaveAttribute('aria-disabled');
    }

    await escape(trigger);
  },
});

/** Un exemple précédé de son libellé, comme les cartes de la page du catalogue. */
function example(label: string, html: string): string {
  return `
    <div style="display: flex; flex-direction: column; align-items: center; gap: 8px">
      <span style="font: var(--mat-sys-label-medium)">${label}</span>
      ${html}
    </div>
  `;
}

function examples(...items: string[]): string {
  return `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 32px; justify-content: center">${items.join('')}</div>`;
}

/** Section « Contenu » du catalogue : menu simple, avec icônes et séparateur, avec sous-menu. */
export const Content = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<button matButton="outlined" [matMenuTriggerFor]="simple">Ouvrir</button>
<mat-menu #simple="matMenu">
  <button mat-menu-item>Modifier</button>
  <button mat-menu-item>Dupliquer</button>
  <button mat-menu-item>Supprimer</button>
</mat-menu>

<!-- Avec icônes et séparateur -->
<button matButton="outlined" [matMenuTriggerFor]="icones">Actions</button>
<mat-menu #icones="matMenu">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<!-- Sous-menu : un second mat-menu, ouvert par un élément du premier -->
<button matButton="outlined" [matMenuTriggerFor]="parent">Ouvrir</button>
<mat-menu #parent="matMenu">
  <button mat-menu-item [matMenuTriggerFor]="export">Exporter</button>
  <button mat-menu-item>Imprimer</button>
</mat-menu>
<mat-menu #export="matMenu">
  <button mat-menu-item>PDF</button>
  <button mat-menu-item>CSV</button>
</mat-menu>`,
      },
    },
  },
  render: () => ({
    template: examples(
      example(
        'Simple',
        `<button matButton="outlined" [matMenuTriggerFor]="simple">Ouvrir</button>
         <mat-menu #simple="matMenu">
           <button mat-menu-item>Modifier</button>
           <button mat-menu-item>Dupliquer</button>
           <button mat-menu-item>Supprimer</button>
         </mat-menu>`,
      ),
      example(
        'Avec icônes et séparateur',
        `<button matButton="outlined" [matMenuTriggerFor]="icones">Actions</button>
         <mat-menu #icones="matMenu">
           <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
           <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
           <mat-divider />
           <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
         </mat-menu>`,
      ),
      example(
        'Sous-menu',
        `<button matButton="outlined" [matMenuTriggerFor]="parent">Ouvrir</button>
         <mat-menu #parent="matMenu">
           <button mat-menu-item [matMenuTriggerFor]="export">Exporter</button>
           <button mat-menu-item>Imprimer</button>
         </mat-menu>
         <mat-menu #export="matMenu">
           <button mat-menu-item>PDF</button>
           <button mat-menu-item>CSV</button>
         </mat-menu>`,
      ),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    const triggers = canvas.getAllByRole('button', { name: 'Ouvrir' });
    await expect(triggers).toHaveLength(2);
    const [simple, parent] = triggers;

    // Simple : les flèches parcourent les éléments en boucle ; Entrée et clic ferment le menu.
    let panel = await open(simple, userEvent);
    const [edit, duplicate, remove] = itemsOf(panel);
    await expect(itemsOf(panel).map((item) => item.textContent?.trim())).toEqual(['Modifier', 'Dupliquer', 'Supprimer']);
    press('ArrowDown');
    await focused(duplicate);
    press('ArrowDown');
    await focused(remove);
    press('ArrowDown');
    await focused(edit);
    press('ArrowUp');
    await focused(remove);
    await userEvent.keyboard('{Enter}');
    await allClosed();
    await expect(simple).toHaveAttribute('aria-expanded', 'false');
    await focused(simple);
    panel = await open(simple, userEvent);
    await userEvent.click(within(panel).getByRole('menuitem', { name: 'Dupliquer' }));
    await allClosed();
    await expect(simple).toHaveAttribute('aria-expanded', 'false');
    // Échap ferme aussi le menu et rend le focus au déclencheur.
    await open(simple, userEvent);
    await escape(simple);

    // Icônes et séparateur : les icônes, décoratives, ne sont pas dans le nom des éléments.
    const actions = canvas.getByRole('button', { name: 'Actions' });
    panel = await open(actions, userEvent);
    for (const name of ['Modifier', 'Dupliquer', 'Supprimer']) {
      await expect(within(panel).getByRole('menuitem', { name }).querySelector('mat-icon')).toHaveAttribute('aria-hidden', 'true');
    }
    await expect(within(panel).getByRole('separator')).toBeInTheDocument();
    await escape(actions);

    // Sous-menu : flèche droite l'ouvre, flèche gauche ou Échap le referment et rendent le focus à « Exporter ».
    panel = await open(parent, userEvent);
    const exporter = within(panel).getByRole('menuitem', { name: 'Exporter' });
    await expect(exporter).toHaveAttribute('aria-haspopup', 'menu');
    await expect(exporter).toHaveAttribute('aria-expanded', 'false');
    press('ArrowRight');
    let submenu = await opened(exporter);
    await expect(itemsOf(submenu).map((item) => item.textContent?.trim())).toEqual(['PDF', 'CSV']);
    await focused(itemsOf(submenu)[0]);
    press('ArrowLeft');
    await waitFor(() => expect(screen.getAllByRole('menu')).toHaveLength(1));
    await focused(exporter);
    await expect(exporter).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(exporter);
    await opened(exporter);
    press('Escape');
    await waitFor(() => expect(screen.getAllByRole('menu')).toHaveLength(1));
    await focused(exporter);
    await expect(parent).toHaveAttribute('aria-expanded', 'true');
    // Choisir un élément du sous-menu ferme les deux menus.
    press('ArrowRight');
    submenu = await opened(exporter);
    await focused(itemsOf(submenu)[0]);
    await userEvent.keyboard('{Enter}');
    await allClosed();
    await expect(parent).toHaveAttribute('aria-expanded', 'false');
    await focused(parent);
    parent.blur();
  },
});

/** Section « Déclencheur et état » du catalogue : bouton icône, option désactivée, position du panneau. */
export const TriggerAndState = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Bouton icône -->
<button matIconButton [matMenuTriggerFor]="plus" aria-label="Plus d’actions">
  <mat-icon>more_vert</mat-icon>
</button>
<mat-menu #plus="matMenu">
  <button mat-menu-item>Modifier</button>
  <button mat-menu-item>Supprimer</button>
</mat-menu>

<!-- Option désactivée -->
<button matButton="outlined" [matMenuTriggerFor]="inactif">Ouvrir</button>
<mat-menu #inactif="matMenu">
  <button mat-menu-item>Modifier</button>
  <button mat-menu-item disabled>Supprimer</button>
</mat-menu>

<!-- Position -->
<button matButton="outlined" [matMenuTriggerFor]="position">Ouvrir</button>
<mat-menu #position="matMenu" xPosition="before" yPosition="above">
  <button mat-menu-item>Modifier</button>
  <button mat-menu-item>Supprimer</button>
</mat-menu>`,
      },
    },
  },
  render: () => ({
    template: examples(
      example(
        'Bouton icône',
        `<button matIconButton [matMenuTriggerFor]="plus" aria-label="Plus d’actions"><mat-icon>more_vert</mat-icon></button>
         <mat-menu #plus="matMenu">
           <button mat-menu-item>Modifier</button>
           <button mat-menu-item>Supprimer</button>
         </mat-menu>`,
      ),
      example(
        'Option désactivée',
        `<button matButton="outlined" [matMenuTriggerFor]="inactif">Ouvrir</button>
         <mat-menu #inactif="matMenu">
           <button mat-menu-item>Modifier</button>
           <button mat-menu-item disabled>Supprimer</button>
         </mat-menu>`,
      ),
      example(
        'Position',
        `<button matButton="outlined" [matMenuTriggerFor]="position">Ouvrir</button>
         <mat-menu #position="matMenu" xPosition="before" yPosition="above">
           <button mat-menu-item>Modifier</button>
           <button mat-menu-item>Supprimer</button>
         </mat-menu>`,
      ),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    const icon = canvas.getByRole('button', { name: 'Plus d’actions' });
    let panel = await open(icon, userEvent);
    await expect(itemsOf(panel)).toHaveLength(2);
    await escape(icon);

    const triggers = canvas.getAllByRole('button', { name: 'Ouvrir' });
    await expect(triggers).toHaveLength(2);
    const [disabled, position] = triggers;

    // Désactivée : hors de l'ordre de tabulation, sautée par les flèches, et un clic ne ferme pas le menu.
    panel = await open(disabled, userEvent);
    const [edit, remove] = itemsOf(panel);
    await expect(remove).toHaveAttribute('disabled');
    await expect(remove).toHaveAttribute('tabindex', '-1');
    press('ArrowDown');
    await sleep(100);
    await expect(edit).toHaveFocus();
    await userEvent.click(remove);
    await sleep(300);
    await expect(disabled).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).toBeInTheDocument();
    edit.focus();
    await escape(disabled);

    // Position : au-dessus du bouton, bord droit aligné ; faute de place, Material replie le panneau.
    panel = await open(position, userEvent);
    await waitFor(async () => {
      const box = panel.getBoundingClientRect();
      const button = position.getBoundingClientRect();
      if (button.top >= box.height) {
        await expect(box.bottom).toBeLessThanOrEqual(button.top + 1);
      }
      if (button.right >= box.width) {
        await expect(Math.abs(box.right - button.right)).toBeLessThanOrEqual(1);
      }
    });
    await escape(position);
  },
});

/** Zone de clic droit de `Variants` : CSS simple, comme la page du catalogue (le SCSS en ligne n'est pas compilé ici). */
const CONTEXT_ZONE_STYLES = `
  .zone-contexte {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 200px;
    height: 80px;
    border: 1px dashed var(--mat-sys-outline);
    border-radius: var(--mat-sys-corner-small);
  }
`;

/** Section « Autres variantes » du catalogue : clic droit, désactivée focalisable, contenu paresseux, sans fond. */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Menu contextuel : clic droit sur la zone -->
<div [matContextMenuTriggerFor]="contexte" tabindex="0">Clic droit ici</div>
<mat-menu #contexte="matMenu">
  <button mat-menu-item>Copier</button>
  <button mat-menu-item>Coller</button>
</mat-menu>

<!-- Option désactivée mais focalisable -->
<button matButton="outlined" [matMenuTriggerFor]="focalisable">Ouvrir</button>
<mat-menu #focalisable="matMenu">
  <button mat-menu-item>Modifier</button>
  <button mat-menu-item [disabledInteractive]="true" disabled>Supprimer</button>
</mat-menu>

<!-- Contenu rendu à l’ouverture -->
<button matButton="outlined" [matMenuTriggerFor]="paresseux">Ouvrir</button>
<mat-menu #paresseux="matMenu">
  <ng-template matMenuContent>
    <button mat-menu-item>Rendu à l’ouverture</button>
  </ng-template>
</mat-menu>

<!-- Sans fond -->
<button matButton="outlined" [matMenuTriggerFor]="sansFond">Ouvrir</button>
<mat-menu #sansFond="matMenu" [hasBackdrop]="false">
  <button mat-menu-item>Modifier</button>
</mat-menu>`,
      },
    },
  },
  render: () => ({
    styles: [CONTEXT_ZONE_STYLES],
    template: examples(
      example(
        'Menu contextuel',
        `<div class="zone-contexte" [matContextMenuTriggerFor]="contexte" tabindex="0">Clic droit ici</div>
         <mat-menu #contexte="matMenu">
           <button mat-menu-item>Copier</button>
           <button mat-menu-item>Coller</button>
         </mat-menu>`,
      ),
      example(
        'Option désactivée mais focalisable',
        `<button matButton="outlined" [matMenuTriggerFor]="focalisable">Ouvrir</button>
         <mat-menu #focalisable="matMenu">
           <button mat-menu-item>Modifier</button>
           <button mat-menu-item [disabledInteractive]="true" disabled>Supprimer</button>
         </mat-menu>`,
      ),
      example(
        'Contenu rendu à l’ouverture',
        `<button matButton="outlined" [matMenuTriggerFor]="paresseux">Ouvrir</button>
         <mat-menu #paresseux="matMenu">
           <ng-template matMenuContent>
             <button mat-menu-item>Rendu à l’ouverture</button>
           </ng-template>
         </mat-menu>`,
      ),
      example(
        'Sans fond',
        `<button matButton="outlined" [matMenuTriggerFor]="sansFond">Ouvrir</button>
         <mat-menu #sansFond="matMenu" [hasBackdrop]="false">
           <button mat-menu-item>Modifier</button>
         </mat-menu>`,
      ),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    // Clic droit : le menu natif est annulé (`preventDefault`), le menu s'ouvre au point cliqué.
    const zone = canvas.getByText('Clic droit ici');
    await expect(zone).toHaveAttribute('tabindex', '0');
    const bounds = zone.getBoundingClientRect();
    const point = { clientX: bounds.left + 20, clientY: bounds.top + 20 };
    const contextMenu = new MouseEvent('contextmenu', { ...point, button: 2, bubbles: true, cancelable: true });
    await expect(zone.dispatchEvent(contextMenu)).toBe(false);
    let panel = await screen.findByRole('menu');
    await expect(itemsOf(panel).map((item) => item.textContent?.trim())).toEqual(['Copier', 'Coller']);
    await focused(itemsOf(panel)[0]);
    await escape(zone);

    const triggers = canvas.getAllByRole('button', { name: 'Ouvrir' });
    await expect(triggers).toHaveLength(3);
    const [focusable, lazy, noBackdrop] = triggers;

    // Désactivée focalisable : les flèches l'atteignent, mais ni Entrée ni le clic ne ferment le menu.
    panel = await open(focusable, userEvent);
    const remove = within(panel).getByRole('menuitem', { name: 'Supprimer' });
    await expect(remove).toHaveAttribute('aria-disabled', 'true');
    await expect(remove).not.toHaveAttribute('disabled');
    press('ArrowDown');
    await focused(remove);
    await userEvent.keyboard('{Enter}');
    await userEvent.click(remove);
    await sleep(300);
    await expect(focusable).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).toBeInTheDocument();
    remove.focus();
    await escape(focusable);

    // Contenu rendu à l'ouverture.
    await expect(screen.queryByRole('menuitem', { name: 'Rendu à l’ouverture' })).not.toBeInTheDocument();
    panel = await open(lazy, userEvent);
    await expect(within(panel).getByRole('menuitem', { name: 'Rendu à l’ouverture' })).toBeInTheDocument();
    // Ce menu a un fond : le bouton est recouvert.
    await expect(isReachable(lazy)).toBe(false);
    await escape(lazy);

    // Sans fond : le bouton reste atteignable au pointeur pendant que le menu est ouvert.
    await open(noBackdrop, userEvent);
    await expect(isReachable(noBackdrop)).toBe(true);
    await escape(noBackdrop);
  },
});

/**
 * Le rendu sans classe (`default`) puis les 7 couleurs : cliquer sur un bouton pour voir son menu, les menus étant fermés
 * au chargement. La classe, posée sur `mat-menu`, colore le fond du panneau (conteneur du rôle), le texte et les icônes.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<button matButton="outlined" [matMenuTriggerFor]="menuDefault">default</button>
<mat-menu #menuDefault="matMenu">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<button matButton="outlined" [matMenuTriggerFor]="menuPrimary">primary</button>
<mat-menu #menuPrimary="matMenu" class="primary">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<button matButton="outlined" [matMenuTriggerFor]="menuSecondary">secondary</button>
<mat-menu #menuSecondary="matMenu" class="secondary">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<button matButton="outlined" [matMenuTriggerFor]="menuTertiary">tertiary</button>
<mat-menu #menuTertiary="matMenu" class="tertiary">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<button matButton="outlined" [matMenuTriggerFor]="menuError">error</button>
<mat-menu #menuError="matMenu" class="error">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<button matButton="outlined" [matMenuTriggerFor]="menuSuccess">success</button>
<mat-menu #menuSuccess="matMenu" class="success">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<button matButton="outlined" [matMenuTriggerFor]="menuInfo">info</button>
<mat-menu #menuInfo="matMenu" class="info">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>

<button matButton="outlined" [matMenuTriggerFor]="menuWarning">warning</button>
<mat-menu #menuWarning="matMenu" class="warning">
  <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
  <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
  <mat-divider />
  <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
</mat-menu>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, auto); gap: 24px 16px; justify-items: center">
        ${COLOR_OPTIONS.map(
          (color) => `
            <button matButton="outlined" [matMenuTriggerFor]="menu_${color}">${color}</button>
            <mat-menu #menu_${color}="matMenu"${color === 'default' ? '' : ` class="${color}"`}>
              <button mat-menu-item><mat-icon>edit</mat-icon>Modifier</button>
              <button mat-menu-item><mat-icon>content_copy</mat-icon>Dupliquer</button>
              <mat-divider />
              <button mat-menu-item><mat-icon>delete</mat-icon>Supprimer</button>
            </mat-menu>
          `,
        ).join('')}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    for (const color of COLOR_OPTIONS) {
      const trigger = canvas.getByRole('button', { name: color });
      const panel = await open(trigger, userEvent);
      await expectColor(panel, color);
      await expect(itemsOf(panel)).toHaveLength(3);
      await escape(trigger);
    }
  },
});
