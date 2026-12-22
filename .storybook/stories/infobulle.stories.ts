import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { expect, waitFor } from 'storybook/test';
import preview from '../preview';

/**
 * Infobulle (`matTooltip`) : mêmes exemples que la page `/composants/infobulle` du catalogue.
 * `matTooltip` est une directive posée sur un déclencheur ; l'infobulle s'affiche dans la surcouche du document, hors du
 * canvas, au survol ou au focus clavier. Échap la masque. Le déclencheur la référence par `aria-describedby` (sauf si
 * son `aria-label` dit déjà la même chose).
 * Couleur : `matTooltipClass` `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/tooltip.scss`), sur les thèmes du design system uniquement ; sans classe, le rendu de
 * Material (surface inversée). Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 */
const meta = preview.meta({
  title: 'Popups et modales/Infobulle',
  component: MatTooltip,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatTooltip, MatButton, MatIconButton, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatTooltip.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: [
        'color',
        'matTooltip',
        'matTooltipPosition',
        'matTooltipShowDelay',
        'matTooltipHideDelay',
        'matTooltipDisabled',
        'matTooltipPositionAtOrigin',
        'label',
      ],
    },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : rendu de Material, sans classe. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const POSITIONS = ['above', 'below', 'left', 'right', 'before', 'after'] as const;

const DEFAULT_MESSAGE = 'Enregistrer le document';
const DEFAULT_LABEL = 'Enregistrer';

interface PlaygroundArgs {
  color: (typeof COLOR_OPTIONS)[number];
  matTooltip: string;
  matTooltipPosition: (typeof POSITIONS)[number];
  matTooltipShowDelay: number;
  matTooltipHideDelay: number;
  matTooltipDisabled: boolean;
  matTooltipPositionAtOrigin: boolean;
  label: string;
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

/** Valeurs effectives des contrôles : texte vide ou nombre absent reprennent le défaut. */
function playgroundValues(args: Partial<PlaygroundArgs>) {
  const text = (value: unknown, fallback: string) => (typeof value === 'string' && value.replace(/\s+/g, ' ').trim()) || fallback;
  const delay = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0);
  return {
    message: text(args.matTooltip, DEFAULT_MESSAGE),
    label: text(args.label, DEFAULT_LABEL),
    position: POSITIONS.find((candidate) => candidate === args.matTooltipPosition) ?? 'below',
    showDelay: delay(args.matTooltipShowDelay),
    hideDelay: delay(args.matTooltipHideDelay),
    disabled: args.matTooltipDisabled === true,
    atOrigin: args.matTooltipPositionAtOrigin === true,
    color: COLORS.find((candidate) => candidate === args.color),
  };
}

/**
 * HTML du déclencheur, sur une ligne : sert au rendu et au code d'intégration de la page Docs. Un attribut n'est écrit que
 * s'il diffère du défaut de Material ; `default` n'écrit pas de `matTooltipClass`.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { message, label, position, showDelay, hideDelay, disabled, atOrigin, color } = playgroundValues(args);
  const attributes = [
    'matButton="outlined"',
    `matTooltip="${escapeAttribute(message)}"`,
    position !== 'below' ? `matTooltipPosition="${position}"` : '',
    showDelay ? `[matTooltipShowDelay]="${showDelay}"` : '',
    hideDelay ? `[matTooltipHideDelay]="${hideDelay}"` : '',
    disabled ? '[matTooltipDisabled]="true"' : '',
    atOrigin ? '[matTooltipPositionAtOrigin]="true"' : '',
    color ? `matTooltipClass="${color}"` : '',
  ].filter(Boolean);
  return `<button ${attributes.join(' ')}>${escapeText(label)}</button>`;
}

const TOOLTIP = 'mat-tooltip-component';

/**
 * Infobulles ouvertes qui portent ce texte : l'élément visuel, enfant de `mat-tooltip-component`, dans la surcouche du
 * document (hors du canvas). Le texte existe aussi dans la description masquée lue par `aria-describedby`.
 */
function tooltips(message: string): HTMLElement[] {
  return Array.from(document.body.querySelectorAll(TOOLTIP))
    .map((host) => host.firstElementChild as HTMLElement)
    .filter((tooltip) => tooltip.textContent?.trim() === message);
}

/** Affichée : Material la garde à l'échelle 0 tant que le délai d'apparition n'est pas écoulé. */
function isShown(message: string): boolean {
  return tooltips(message).some((tooltip) => tooltip.getBoundingClientRect().width > 0);
}

/** Attend l'affichage de l'infobulle et la renvoie. */
function shown(message: string, timeout = 2000): Promise<HTMLElement> {
  return waitFor(
    () => {
      if (!isShown(message)) {
        throw new Error(`Infobulle « ${message} » non affichée`);
      }
      return tooltips(message)[0];
    },
    { timeout },
  );
}

/** Attend le retrait de l'infobulle. */
function hidden(message: string, timeout = 2000): Promise<void> {
  return waitFor(() => expect(tooltips(message)).toHaveLength(0), { timeout });
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Le déclencheur est décrit par un élément `role="tooltip"` qui porte le texte (posé par le `AriaDescriber` du CDK). */
function described(trigger: HTMLElement, message: string): Promise<void> {
  return waitFor(async () => {
    await expect(trigger).toHaveAccessibleDescription(message);
    const description = document.getElementById(trigger.getAttribute('aria-describedby') ?? '');
    await expect(description).toHaveAttribute('role', 'tooltip');
    await expect(description).toHaveTextContent(message);
  });
}

const OPPOSITE = { above: 'below', below: 'above', left: 'right', right: 'left' } as const;

/**
 * Attend l'infobulle du côté demandé du déclencheur. Faute de place dans la fenêtre (marge de 8 px et écart de 8 px), Material
 * la replie du côté opposé : c'est alors ce côté qui est attendu.
 */
function placed(tooltip: HTMLElement, trigger: HTMLElement, side: keyof typeof OPPOSITE): Promise<void> {
  return waitFor(async () => {
    const box = tooltip.getBoundingClientRect();
    const button = trigger.getBoundingClientRect();
    const room = { above: button.top, below: window.innerHeight - button.bottom, left: button.left, right: window.innerWidth - button.right }[side];
    const size = side === 'above' || side === 'below' ? tooltip.offsetHeight : tooltip.offsetWidth;
    const expected = room >= size + 16 ? side : OPPOSITE[side];
    const gap = { above: button.top - box.bottom, below: box.top - button.bottom, left: button.left - box.right, right: box.left - button.right }[expected];
    await expect(gap).toBeGreaterThanOrEqual(0);
  });
}

/** L'infobulle porte la classe demandée, et elle seule parmi les sept (aucune pour `default`). */
async function expectColor(tooltip: HTMLElement, color: string | undefined): Promise<void> {
  for (const candidate of COLORS) {
    if (candidate === color) {
      await expect(tooltip).toHaveClass(candidate);
    } else {
      await expect(tooltip).not.toHaveClass(candidate);
    }
  }
}

/**
 * Texte, position, délais, désactivation, point d'entrée, couleur et libellé du déclencheur en contrôles ; le code
 * d'intégration s'affiche sous l'aperçu, sur la page Docs. Survoler le bouton ou lui donner le focus au clavier. Les
 * classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    color: 'default',
    matTooltip: DEFAULT_MESSAGE,
    matTooltipPosition: 'below',
    matTooltipShowDelay: 0,
    matTooltipHideDelay: 0,
    matTooltipDisabled: false,
    matTooltipPositionAtOrigin: false,
    label: DEFAULT_LABEL,
  } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: COLOR_OPTIONS, description: 'Classe de couleur passée à matTooltipClass (default : aucune)', table: { category: '' } },
    matTooltip: { control: 'text', description: 'Texte de l’infobulle (vide : « Enregistrer le document »)', table: { category: '' } },
    matTooltipPosition: { control: 'select', options: POSITIONS, description: 'Position autour du déclencheur', table: { category: '' } },
    matTooltipShowDelay: { control: { type: 'number', min: 0, step: 100 }, description: 'Délai avant affichage, en millisecondes', table: { category: '' } },
    matTooltipHideDelay: { control: { type: 'number', min: 0, step: 100 }, description: 'Délai avant masquage, en millisecondes', table: { category: '' } },
    matTooltipDisabled: { control: 'boolean', description: 'Désactive l’infobulle', table: { category: '' } },
    matTooltipPositionAtOrigin: { control: 'boolean', description: 'Place l’infobulle au point d’entrée du curseur', table: { category: '' } },
    label: { control: 'text', description: 'Texte du bouton déclencheur (vide : « Enregistrer »)' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: playgroundHtml(args as unknown as Partial<PlaygroundArgs>) }),
  // Suit les contrôles : survol, affichage (après le délai), couleur, puis masquage ; désactivée, rien ne s'affiche.
  play: async ({ args, canvas, userEvent }) => {
    const { message, label, showDelay, hideDelay, disabled, color } = playgroundValues(args as unknown as Partial<PlaygroundArgs>);
    const button = canvas.getByRole('button', { name: label });
    if (disabled) {
      await userEvent.hover(button);
      await sleep(showDelay + 300);
      await expect(tooltips(message)).toHaveLength(0);
      await expect(button).not.toHaveAttribute('aria-describedby');
      await userEvent.unhover(button);
      return;
    }
    await described(button, message);
    await userEvent.hover(button);
    if (showDelay >= 300) {
      await expect(isShown(message)).toBe(false);
    }
    await expectColor(await shown(message, showDelay + 2000), color);
    await userEvent.unhover(button);
    if (hideDelay >= 300) {
      await expect(isShown(message)).toBe(true);
    }
    await hidden(message, hideDelay + 2000);
  },
});

/** Un exemple précédé de son libellé, comme les cartes de la page du catalogue. */
function example(label: string, html: string): string {
  return `
    <div style="display: flex; flex-direction: column; align-items: center; gap: 8px">
      <span style="font: var(--mat-sys-label-medium)">${label}</span>
      <div style="display: flex; flex-wrap: wrap; gap: 16px; justify-content: center">${html}</div>
    </div>
  `;
}

function examples(...items: string[]): string {
  return `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 32px; justify-content: center">${items.join('')}</div>`;
}

/** Section « Déclenchement » du catalogue : survol ou focus clavier, sur une icône, avec délai, désactivée. */
export const Trigger = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<button matButton="outlined" matTooltip="Enregistrer le document">Enregistrer</button>

<!-- Sur une icône : le nom du bouton reste son aria-label -->
<button matIconButton matTooltip="Supprimer" aria-label="Supprimer">
  <mat-icon>delete</mat-icon>
</button>

<!-- Avec délai -->
<button matButton="outlined" matTooltip="Apparaît après 1 s" [matTooltipShowDelay]="1000">Délai</button>

<!-- Désactivée -->
<button matButton="outlined" matTooltip="Jamais affichée" [matTooltipDisabled]="true">Désactivée</button>`,
      },
    },
  },
  render: () => ({
    template: examples(
      example('Simple', '<button matButton="outlined" matTooltip="Enregistrer le document">Enregistrer</button>'),
      example('Sur une icône', '<button matIconButton matTooltip="Supprimer" aria-label="Supprimer"><mat-icon>delete</mat-icon></button>'),
      example('Avec délai', '<button matButton="outlined" matTooltip="Apparaît après 1 s" [matTooltipShowDelay]="1000">Délai</button>'),
      example('Désactivée', '<button matButton="outlined" matTooltip="Jamais affichée" [matTooltipDisabled]="true">Désactivée</button>'),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    const simple = canvas.getByRole('button', { name: 'Enregistrer' });
    await described(simple, 'Enregistrer le document');

    // Survol : affichée, puis retirée quand le curseur sort.
    await userEvent.hover(simple);
    await shown('Enregistrer le document');
    await userEvent.unhover(simple);
    await hidden('Enregistrer le document');

    // Focus clavier : affichée ; Échap la masque sans déplacer le focus.
    await userEvent.tab();
    await expect(simple).toHaveFocus();
    await shown('Enregistrer le document');
    // Material lit `keyCode`, que `userEvent.keyboard` ne renseigne pas : l'événement est envoyé à la main.
    simple.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    await hidden('Enregistrer le document');
    await expect(simple).toHaveFocus();
    simple.blur();

    // Le texte étant celui de l'aria-label, le CDK n'ajoute pas de description : le nom seul est annoncé.
    const icon = canvas.getByRole('button', { name: 'Supprimer' });
    await expect(icon).toHaveAttribute('aria-label', 'Supprimer');
    await expect(icon).not.toHaveAttribute('aria-describedby');
    await userEvent.hover(icon);
    await shown('Supprimer');
    await userEvent.unhover(icon);
    await hidden('Supprimer');

    // Délai d'une seconde : rien à l'écran tout de suite ni à mi-course.
    const delayed = canvas.getByRole('button', { name: 'Délai' });
    await described(delayed, 'Apparaît après 1 s');
    await userEvent.hover(delayed);
    await expect(isShown('Apparaît après 1 s')).toBe(false);
    await sleep(500);
    await expect(isShown('Apparaît après 1 s')).toBe(false);
    await shown('Apparaît après 1 s', 3000);
    await userEvent.unhover(delayed);
    await hidden('Apparaît après 1 s');

    const disabled = canvas.getByRole('button', { name: 'Désactivée' });
    await userEvent.hover(disabled);
    await sleep(500);
    await expect(tooltips('Jamais affichée')).toHaveLength(0);
    await expect(disabled).not.toHaveAttribute('aria-describedby');
    await userEvent.unhover(disabled);
  },
});

const LONG_MESSAGE = 'Une infobulle plus longue, qui s’affiche sur plusieurs lignes lorsque le texte dépasse la largeur disponible.';

/** Section « Présentation » du catalogue : les quatre positions et un texte long, sur plusieurs lignes. */
export const Presentation = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Positions -->
<button matButton="outlined" matTooltip="Au-dessus" matTooltipPosition="above">Haut</button>
<button matButton="outlined" matTooltip="En dessous" matTooltipPosition="below">Bas</button>
<button matButton="outlined" matTooltip="À gauche" matTooltipPosition="left">Gauche</button>
<button matButton="outlined" matTooltip="À droite" matTooltipPosition="right">Droite</button>

<!-- Texte long -->
<button matButton="outlined"
  matTooltip="Une infobulle plus longue, qui s’affiche sur plusieurs lignes lorsque le texte dépasse la largeur disponible."
>Texte long</button>`,
      },
    },
  },
  render: () => ({
    template: examples(
      example(
        'Positions',
        `<button matButton="outlined" matTooltip="Au-dessus" matTooltipPosition="above">Haut</button>
         <button matButton="outlined" matTooltip="En dessous" matTooltipPosition="below">Bas</button>
         <button matButton="outlined" matTooltip="À gauche" matTooltipPosition="left">Gauche</button>
         <button matButton="outlined" matTooltip="À droite" matTooltipPosition="right">Droite</button>`,
      ),
      example('Texte long', `<button matButton="outlined" matTooltip="${LONG_MESSAGE}">Texte long</button>`),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    const positions = [
      ['Haut', 'Au-dessus', 'above'],
      ['Bas', 'En dessous', 'below'],
      ['Gauche', 'À gauche', 'left'],
      ['Droite', 'À droite', 'right'],
    ] as const;
    for (const [name, message, side] of positions) {
      const button = canvas.getByRole('button', { name });
      await described(button, message);
      await userEvent.hover(button);
      await placed(await shown(message), button, side);
      await userEvent.unhover(button);
      await hidden(message);
    }

    const long = canvas.getByRole('button', { name: 'Texte long' });
    await described(long, LONG_MESSAGE);
    await userEvent.hover(long);
    const tooltip = await shown(LONG_MESSAGE);
    // Plusieurs lignes : plus haute qu'une infobulle d'une ligne (24 px), sans dépasser 200 px de large.
    await waitFor(async () => {
      const { width, height } = tooltip.getBoundingClientRect();
      await expect(height).toBeGreaterThan(30);
      await expect(width).toBeLessThanOrEqual(200);
    });
    await userEvent.unhover(long);
    await hidden(LONG_MESSAGE);
  },
});

/** Section « Réglages avancés » du catalogue : masquage différé, point d'entrée du curseur, avant et après. */
export const Advanced = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Masquage différé -->
<button matButton="outlined" matTooltip="Reste affichée 2 s" [matTooltipHideDelay]="2000">Masquage différé</button>

<!-- Au point d’entrée du curseur -->
<button matButton="outlined" matTooltip="Suit le point d’entrée du curseur" [matTooltipPositionAtOrigin]="true">Au curseur</button>

<!-- Avant / après (selon le sens d’écriture) -->
<button matButton="outlined" matTooltip="Avant (selon le sens d’écriture)" matTooltipPosition="before">Avant</button>
<button matButton="outlined" matTooltip="Après (selon le sens d’écriture)" matTooltipPosition="after">Après</button>`,
      },
    },
  },
  render: () => ({
    template: examples(
      example('Masquage différé', '<button matButton="outlined" matTooltip="Reste affichée 2 s" [matTooltipHideDelay]="2000">Masquage différé</button>'),
      example(
        'Au point d’entrée du curseur',
        '<button matButton="outlined" matTooltip="Suit le point d’entrée du curseur" [matTooltipPositionAtOrigin]="true">Au curseur</button>',
      ),
      example(
        'Avant / après',
        `<button matButton="outlined" matTooltip="Avant (selon le sens d’écriture)" matTooltipPosition="before">Avant</button>
         <button matButton="outlined" matTooltip="Après (selon le sens d’écriture)" matTooltipPosition="after">Après</button>`,
      ),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    const delayed = canvas.getByRole('button', { name: 'Masquage différé' });
    await described(delayed, 'Reste affichée 2 s');
    await userEvent.hover(delayed);
    await shown('Reste affichée 2 s');
    await userEvent.unhover(delayed);
    await sleep(1000);
    await expect(isShown('Reste affichée 2 s')).toBe(true);
    await hidden('Reste affichée 2 s', 3000);

    // Entrée du curseur près du bord gauche : l'infobulle se centre sur ce point, pas sur le bouton. L'événement est
    // envoyé à la main pour porter des coordonnées.
    const origin = canvas.getByRole('button', { name: 'Au curseur' });
    await described(origin, 'Suit le point d’entrée du curseur');
    const bounds = origin.getBoundingClientRect();
    const point = { clientX: bounds.left + 8, clientY: bounds.top + bounds.height / 2 };
    origin.dispatchEvent(new MouseEvent('mouseenter', point));
    const atOrigin = await shown('Suit le point d’entrée du curseur');
    await waitFor(async () => {
      const { left, width } = atOrigin.getBoundingClientRect();
      // Près d'un bord de la fenêtre, Material la garde à 8 px de ce bord.
      const margin = atOrigin.offsetWidth / 2 + 8;
      const center = Math.min(Math.max(point.clientX, margin), window.innerWidth - margin);
      await expect(Math.abs(left + width / 2 - center)).toBeLessThanOrEqual(2);
    });
    origin.dispatchEvent(new MouseEvent('mouseleave'));
    await hidden('Suit le point d’entrée du curseur');

    // De gauche à droite, « before » est à gauche et « after » à droite.
    const before = canvas.getByRole('button', { name: 'Avant' });
    await described(before, 'Avant (selon le sens d’écriture)');
    await userEvent.hover(before);
    await placed(await shown('Avant (selon le sens d’écriture)'), before, 'left');
    await userEvent.unhover(before);
    await hidden('Avant (selon le sens d’écriture)');

    const after = canvas.getByRole('button', { name: 'Après' });
    await described(after, 'Après (selon le sens d’écriture)');
    await userEvent.hover(after);
    await placed(await shown('Après (selon le sens d’écriture)'), after, 'right');
    await userEvent.unhover(after);
    await hidden('Après (selon le sens d’écriture)');
  },
});

/** Texte de l'infobulle d'un exemple de `Colors`. */
const colorMessage = (color: string) => (color === 'default' ? 'Couleur par défaut' : `Couleur ${color}`);

/**
 * Le rendu sans classe (`default`) puis les 7 couleurs : survoler un bouton (ou l'atteindre au clavier) pour voir son
 * infobulle. La classe colore le fond (conteneur du rôle) et le texte.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<button matButton="outlined" matTooltip="Couleur par défaut">default</button>
<button matButton="outlined" matTooltip="Couleur primary" matTooltipClass="primary">primary</button>
<button matButton="outlined" matTooltip="Couleur secondary" matTooltipClass="secondary">secondary</button>
<button matButton="outlined" matTooltip="Couleur tertiary" matTooltipClass="tertiary">tertiary</button>
<button matButton="outlined" matTooltip="Couleur error" matTooltipClass="error">error</button>
<button matButton="outlined" matTooltip="Couleur success" matTooltipClass="success">success</button>
<button matButton="outlined" matTooltip="Couleur info" matTooltipClass="info">info</button>
<button matButton="outlined" matTooltip="Couleur warning" matTooltipClass="warning">warning</button>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, auto); gap: 40px 16px; justify-items: center">
        ${COLOR_OPTIONS.map(
          (color) =>
            `<button matButton="outlined" matTooltip="${colorMessage(color)}"${color === 'default' ? '' : ` matTooltipClass="${color}"`}>${color}</button>`,
        ).join('')}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    for (const color of COLOR_OPTIONS) {
      const button = canvas.getByRole('button', { name: color });
      const message = colorMessage(color);
      await described(button, message);
      await userEvent.hover(button);
      await expectColor(await shown(message), color);
      await userEvent.unhover(button);
      await hidden(message);
    }
  },
});
