import { moduleMetadata } from '@storybook/angular-vite';
import { MatBadge } from '@angular/material/badge';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { expect } from 'storybook/test';
import preview from '../preview';

/**
 * Badge (`matBadge`) : mêmes exemples que la page `/composants/badge` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `success`, `info`, `warning` (`src/styles/material-angular/badge.scss`),
 * sur les thèmes du design system uniquement ; `error` est le défaut de Material (aucune classe). Sous une palette Material
 * (`azur`…), le badge reste rouge.
 * Les classes ne ciblent que l'attribut `matBadge` écrit tel quel (`matBadge="4"`) : un badge lié (`[matBadge]="n"` ou
 * `matBadge="{{n}}"`) n'a pas l'attribut dans le DOM et reste rouge. Ces stories écrivent donc toujours `matBadge` en attribut statique.
 * Le badge est masqué aux technologies d'assistance : l'hôte porte un nom accessible (`aria-label`) ; `aria-hidden="false"` rend
 * un `mat-icon` lisible.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Badge',
  component: MatBadge,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatBadge, MatButton, MatIconButton, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatBadge.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['content', 'description', 'color', 'size', 'position', 'overlap', 'state', 'host'] } },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const SIZES = ['small', 'medium', 'large'] as const;
const POSITIONS = ['above after', 'above before', 'below after', 'below before'] as const;
const STATES = ['enabled', 'disabled', 'hidden'] as const;
const HOSTS = ['icon', 'button'] as const;

interface PlaygroundArgs {
  content: string;
  description: string;
  color: (typeof COLORS)[number];
  size: (typeof SIZES)[number];
  position: (typeof POSITIONS)[number];
  overlap: boolean;
  state: (typeof STATES)[number];
  host: (typeof HOSTS)[number];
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

/** HTML de l'hôte du badge, sur une ligne : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut. */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { content = '4', description = '', color = 'error', size = 'medium', position = 'above after', overlap = true, state = 'enabled', host = 'icon' } = args;
  const known = COLORS.some((value) => value === color) && color !== 'error';
  const badge = [
    `matBadge="${escapeAttribute(content)}"`,
    known ? `class="${color}"` : '',
    size !== 'medium' && SIZES.some((value) => value === size) ? `matBadgeSize="${size}"` : '',
    position !== 'above after' && POSITIONS.some((value) => value === position) ? `matBadgePosition="${position}"` : '',
    overlap ? '' : 'matBadgeOverlap="false"',
    state === 'disabled' ? 'matBadgeDisabled' : state === 'hidden' ? 'matBadgeHidden="true"' : '',
    description ? `matBadgeDescription="${escapeAttribute(description)}"` : '',
  ].filter(Boolean);
  return host === 'button'
    ? `<button ${['matButton="tonal"', ...badge].join(' ')}>Messages</button>`
    : `<mat-icon ${[...badge, 'aria-hidden="false"', 'aria-label="Messages"'].join(' ')}>mail</mat-icon>`;
}

/** Badge de l'hôte : son enfant direct `span[aria-hidden="true"]` (aucune classe interne de Material). */
function badgeOf(host: HTMLElement): HTMLElement {
  const badge = host.querySelector<HTMLElement>(':scope > span[aria-hidden="true"]');
  if (!badge) throw new Error('Aucun badge sous cet hôte');
  return badge;
}

/**
 * Contenu, couleur, taille, position, recouvrement, état et hôte en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * Un bouton à libellé visible n'a pas d'`aria-label` : son nom est ce libellé (un `aria-label` différent du texte visible, badge compris, fait échouer la règle axe `label-content-name-mismatch`).
 * Les classes de couleur n'agissent que sous un thème du design system et sur l'attribut `matBadge` statique (voir ci-dessus).
 * `description` (`matBadgeDescription`) n'est exposée que sur un hôte focalisable : sans effet sur l'hôte `icon`, effective sur l'hôte `button`.
 * Un contenu vide n'affiche aucun badge (comportement de Material) ; `small` est une pastille de 6 px dont le texte est invisible.
 */
export const Playground = meta.story({
  args: { content: '4', description: '', color: 'error', size: 'medium', position: 'above after', overlap: true, state: 'enabled', host: 'icon' } as PlaygroundArgs,
  argTypes: {
    content: { control: 'text', description: 'Texte du badge (vide : aucun badge ne s’affiche)', table: { category: '' } },
    description: { control: 'text', description: 'Description accessible (matBadgeDescription), sans effet sur l’hôte icon', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (error : aucune)', table: { category: '' } },
    size: { control: 'inline-radio', options: SIZES, description: 'matBadgeSize ; medium : aucun attribut', table: { category: '' } },
    position: { control: 'select', options: POSITIONS, description: 'matBadgePosition ; above after : aucun attribut', table: { category: '' } },
    overlap: { control: 'boolean', description: 'matBadgeOverlap : le badge recouvre son hôte', table: { category: '' } },
    state: { control: 'inline-radio', options: STATES, description: 'matBadgeDisabled ou matBadgeHidden' },
    host: { control: 'inline-radio', options: HOSTS, description: 'Élément porteur : mat-icon, ou bouton tonal « Messages »' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: playgroundHtml(args as unknown as Partial<PlaygroundArgs>) }),
});

/** Section « Tailles » du catalogue : `small` est une pastille de 6 px ; `medium` et `large` sont identiques par défaut chez Material (16 px). */
export const Sizes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-icon matBadge="4" matBadgeSize="small" aria-hidden="false" aria-label="4 notifications, petit badge">mail</mat-icon>
<mat-icon matBadge="4" matBadgeSize="medium" aria-hidden="false" aria-label="4 notifications, badge moyen">mail</mat-icon>
<mat-icon matBadge="4" matBadgeSize="large" aria-hidden="false" aria-label="4 notifications, grand badge">mail</mat-icon>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; gap: 32px">
        <mat-icon matBadge="4" matBadgeSize="small" aria-hidden="false" aria-label="4 notifications, petit badge">mail</mat-icon>
        <mat-icon matBadge="4" matBadgeSize="medium" aria-hidden="false" aria-label="4 notifications, badge moyen">mail</mat-icon>
        <mat-icon matBadge="4" matBadgeSize="large" aria-hidden="false" aria-label="4 notifications, grand badge">mail</mat-icon>
      </div>
    `,
  }),
});

/**
 * Les quatre positions autour d'une icône (avec recouvrement) puis autour d'un bouton (sans recouvrement).
 * Le `play` vérifie que les huit badges sont présents, visibles et affichent leur texte ; le placement se mesure à l'œil ou par les rectangles.
 */
export const Positions = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-icon matBadge="1" matBadgePosition="above after" aria-hidden="false" aria-label="Au-dessus, après">mail</mat-icon>
<mat-icon matBadge="1" matBadgePosition="above before" aria-hidden="false" aria-label="Au-dessus, avant">mail</mat-icon>
<mat-icon matBadge="1" matBadgePosition="below after" aria-hidden="false" aria-label="En dessous, après">mail</mat-icon>
<mat-icon matBadge="1" matBadgePosition="below before" aria-hidden="false" aria-label="En dessous, avant">mail</mat-icon>
<button matButton="tonal" matBadge="8" matBadgePosition="above after" matBadgeOverlap="false">Messages, au-dessus, après</button>
<button matButton="tonal" matBadge="8" matBadgePosition="above before" matBadgeOverlap="false">Messages, au-dessus, avant</button>
<button matButton="tonal" matBadge="8" matBadgePosition="below after" matBadgeOverlap="false">Messages, en dessous, après</button>
<button matButton="tonal" matBadge="8" matBadgePosition="below before" matBadgeOverlap="false">Messages, en dessous, avant</button>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 48px; justify-items: center">
        <div style="display: flex; gap: 48px; align-items: center">
          <mat-icon matBadge="1" matBadgePosition="above after" aria-hidden="false" aria-label="Au-dessus, après">mail</mat-icon>
          <mat-icon matBadge="1" matBadgePosition="above before" aria-hidden="false" aria-label="Au-dessus, avant">mail</mat-icon>
          <mat-icon matBadge="1" matBadgePosition="below after" aria-hidden="false" aria-label="En dessous, après">mail</mat-icon>
          <mat-icon matBadge="1" matBadgePosition="below before" aria-hidden="false" aria-label="En dessous, avant">mail</mat-icon>
        </div>
        <div style="display: flex; gap: 72px; align-items: center">
          <button matButton="tonal" matBadge="8" matBadgePosition="above after" matBadgeOverlap="false">Messages, au-dessus, après</button>
          <button matButton="tonal" matBadge="8" matBadgePosition="above before" matBadgeOverlap="false">Messages, au-dessus, avant</button>
          <button matButton="tonal" matBadge="8" matBadgePosition="below after" matBadgeOverlap="false">Messages, en dessous, après</button>
          <button matButton="tonal" matBadge="8" matBadgePosition="below before" matBadgeOverlap="false">Messages, en dessous, avant</button>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const icons = ['Au-dessus, après', 'Au-dessus, avant', 'En dessous, après', 'En dessous, avant'];
    const buttons = ['Messages, au-dessus, après', 'Messages, au-dessus, avant', 'Messages, en dessous, après', 'Messages, en dessous, avant'];
    for (const name of icons) {
      const badge = badgeOf(canvas.getByRole('img', { name }));
      await expect(badge).toBeInTheDocument();
      await expect(badge).toBeVisible();
      await expect(badge).toHaveTextContent('1');
    }
    for (const name of buttons) {
      const badge = badgeOf(canvas.getByRole('button', { name }));
      await expect(badge).toBeInTheDocument();
      await expect(badge).toBeVisible();
      await expect(badge).toHaveTextContent('8');
    }
  },
});

/**
 * Les 7 couleurs, actives puis désactivées. La classe `error` n'existe pas : `error` est le défaut de Material (aucune classe).
 * Un badge désactivé prend la couleur de sa classe à 38 % d'opacité.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-icon matBadge="4" class="primary" aria-hidden="false" aria-label="4 notifications, primary">mail</mat-icon>
<mat-icon matBadge="4" class="primary" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, primary, désactivé">mail</mat-icon>
<mat-icon matBadge="4" class="secondary" aria-hidden="false" aria-label="4 notifications, secondary">mail</mat-icon>
<mat-icon matBadge="4" class="secondary" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, secondary, désactivé">mail</mat-icon>
<mat-icon matBadge="4" class="tertiary" aria-hidden="false" aria-label="4 notifications, tertiary">mail</mat-icon>
<mat-icon matBadge="4" class="tertiary" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, tertiary, désactivé">mail</mat-icon>
<mat-icon matBadge="4" aria-hidden="false" aria-label="4 notifications, error">mail</mat-icon>
<mat-icon matBadge="4" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, error, désactivé">mail</mat-icon>
<mat-icon matBadge="4" class="success" aria-hidden="false" aria-label="4 notifications, success">mail</mat-icon>
<mat-icon matBadge="4" class="success" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, success, désactivé">mail</mat-icon>
<mat-icon matBadge="4" class="info" aria-hidden="false" aria-label="4 notifications, info">mail</mat-icon>
<mat-icon matBadge="4" class="info" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, info, désactivé">mail</mat-icon>
<mat-icon matBadge="4" class="warning" aria-hidden="false" aria-label="4 notifications, warning">mail</mat-icon>
<mat-icon matBadge="4" class="warning" matBadgeDisabled aria-hidden="false" aria-label="4 notifications, warning, désactivé">mail</mat-icon>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, auto); gap: 24px 48px; justify-items: center">
        ${COLORS.map((color) => {
          return [
            playgroundHtml({ color }).replace('aria-label="Messages"', `aria-label="4 notifications, ${color}"`),
            playgroundHtml({ color, state: 'disabled' }).replace('aria-label="Messages"', `aria-label="4 notifications, ${color}, désactivé"`),
          ].join('');
        }).join('')}
      </div>
    `,
  }),
});

/** Section « États » du catalogue : badge actif, masqué (`matBadgeHidden`) et désactivé (`matBadgeDisabled`). */
export const States = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-icon matBadge="3" aria-hidden="false" aria-label="3 messages, badge actif">mail</mat-icon>
<mat-icon matBadge="3" matBadgeHidden="true" aria-hidden="false" aria-label="3 messages, badge masqué">mail</mat-icon>
<mat-icon matBadge="3" matBadgeDisabled aria-hidden="false" aria-label="3 messages, badge désactivé">mail</mat-icon>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; gap: 32px">
        <mat-icon matBadge="3" aria-hidden="false" aria-label="3 messages, badge actif">mail</mat-icon>
        <mat-icon matBadge="3" matBadgeHidden="true" aria-hidden="false" aria-label="3 messages, badge masqué">mail</mat-icon>
        <mat-icon matBadge="3" matBadgeDisabled aria-hidden="false" aria-label="3 messages, badge désactivé">mail</mat-icon>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(badgeOf(canvas.getByRole('img', { name: '3 messages, badge actif' }))).toBeVisible();
    await expect(badgeOf(canvas.getByRole('img', { name: '3 messages, badge masqué' }))).not.toBeVisible();
    await expect(badgeOf(canvas.getByRole('img', { name: '3 messages, badge désactivé' }))).toBeVisible();
  },
});

/**
 * Texte long (le badge s'élargit) et description accessible. `matBadgeDescription` n'est exposée que sur un hôte focalisable :
 * elle l'est ici sur un bouton icône ; sur un `mat-icon` non focalisable, elle est perdue.
 */
export const Content = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-icon matBadge="99+" matBadgeSize="large" aria-hidden="false" aria-label="Notifications">notifications</mat-icon>
<button matIconButton aria-label="3 messages" matBadge="3" matBadgeDescription="Dont 1 non lu"><mat-icon>mail</mat-icon></button>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; gap: 48px; align-items: center">
        <mat-icon matBadge="99+" matBadgeSize="large" aria-hidden="false" aria-label="Notifications">notifications</mat-icon>
        <button matIconButton aria-label="3 messages" matBadge="3" matBadgeDescription="Dont 1 non lu"><mat-icon>mail</mat-icon></button>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const icon = canvas.getByRole('img', { name: 'Notifications' });
    await expect(icon).toBeVisible();
    await expect(badgeOf(icon)).toHaveTextContent('99+');
    await expect(canvas.getByRole('button', { name: '3 messages' })).toHaveAccessibleDescription('Dont 1 non lu');
  },
});
