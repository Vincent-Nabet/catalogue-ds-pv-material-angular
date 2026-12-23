import { moduleMetadata } from '@storybook/angular-vite';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatToolbar, MatToolbarRow } from '@angular/material/toolbar';
import { expect, userEvent } from 'storybook/test';
import preview from '../preview';

/**
 * Barre d’outils (`mat-toolbar`) : mêmes exemples que la page `/composants/barre-outils` du catalogue (sections « Variantes » et
 * « Rôles de couleur »).
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/toolbar.scss`), sur `mat-toolbar`, thèmes du design system uniquement. Le défaut de Material est
 * neutre (fond `surface`, texte `on-surface`) : il reste sans classe (valeur `default` du contrôle). La classe colore le fond et le
 * texte de la barre ensemble : `primary` en fond plein, les six autres en conteneur. Sous une palette Material (`azur`…), la barre
 * garde le rendu du thème.
 * `mat-toolbar` ne pose ni `role` ni attribut ARIA : les tests s'appuient sur les textes et sur les boutons qu'elle contient.
 * La barre prend toute la largeur de son conteneur (480 px dans les exemples). L'espace flexible de la page est une classe du
 * projet (`espace`, `flex: 1`) : sa règle est écrite dans `styles` des stories qui l'utilisent.
 */
const meta = preview.meta({
  title: 'Navigation/Barre d’outils',
  component: MatToolbar,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatToolbar, MatToolbarRow, MatIconButton, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatToolbar.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['color', 'variant', 'title'] } },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const VARIANTS = ['simple', 'avec actions', 'plusieurs lignes'] as const;

const DEFAULT_TITLE = 'Titre de la page';

/** Espace flexible entre le titre et les actions : classe du projet de la page du catalogue, hors Material. */
const SPACER_STYLES = ['.espace { flex: 1; }'];

interface PlaygroundArgs {
  color: (typeof COLORS)[number];
  variant: (typeof VARIANTS)[number];
  title: string;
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
 * HTML de la barre, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `default` n'écrit aucune classe ; un titre vide n'écrit pas son élément ; `plusieurs lignes` ignore le titre (deux lignes fixes).
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { color, variant, title } = args;
  const known = VARIANTS.find((candidate) => candidate === variant) ?? 'simple';
  const titleText = escapeText((typeof title === 'string' ? title : DEFAULT_TITLE).trim());
  const open = COLORS.some((candidate) => candidate === color) && color !== 'default' ? `<mat-toolbar class="${color}">` : '<mat-toolbar>';
  if (known === 'plusieurs lignes') {
    return `${open}\n  <mat-toolbar-row>Première ligne</mat-toolbar-row>\n  <mat-toolbar-row>Seconde ligne</mat-toolbar-row>\n</mat-toolbar>`;
  }
  if (known === 'avec actions') {
    const lines = [
      '  <button matIconButton aria-label="Menu"><mat-icon>menu</mat-icon></button>',
      titleText ? `  <span>${titleText}</span>` : '',
      '  <span class="espace"></span>',
      '  <button matIconButton aria-label="Rechercher"><mat-icon>search</mat-icon></button>',
      '  <button matIconButton aria-label="Favori"><mat-icon>favorite</mat-icon></button>',
    ].filter(Boolean);
    return `${open}\n${lines.join('\n')}\n</mat-toolbar>`;
  }
  return `${open}${titleText}</mat-toolbar>`;
}

/**
 * Couleur, variante et titre en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs. `title` n'agit qu'en
 * `simple` et `avec actions`. Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: { color: 'default', variant: 'simple', title: DEFAULT_TITLE } as PlaygroundArgs,
  argTypes: {
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : aucune)', table: { category: '' } },
    variant: { control: 'inline-radio', options: VARIANTS, description: 'Contenu de l’exemple : simple, avec actions ou plusieurs lignes' },
    title: { control: 'text', description: 'Texte du titre (simple et avec actions) ; vide : pas de titre' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({
    template: `<div style="width: 480px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>`,
    styles: SPACER_STYLES,
  }),
});

/** Section « Variantes » du catalogue : simple, avec actions (menu, titre, espace flexible, deux boutons icônes) et sur plusieurs lignes. */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-toolbar>Titre de la page</mat-toolbar>

<!-- Espace flexible : .espace { flex: 1; } -->
<mat-toolbar>
  <button matIconButton aria-label="Menu"><mat-icon>menu</mat-icon></button>
  <span>Titre de la page</span>
  <span class="espace"></span>
  <button matIconButton aria-label="Rechercher"><mat-icon>search</mat-icon></button>
  <button matIconButton aria-label="Favori"><mat-icon>favorite</mat-icon></button>
</mat-toolbar>

<mat-toolbar>
  <mat-toolbar-row>Première ligne</mat-toolbar-row>
  <mat-toolbar-row>Seconde ligne</mat-toolbar-row>
</mat-toolbar>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 480px">
        <div>
          <span style="display: block; margin-bottom: 8px">Simple</span>
          <mat-toolbar>Titre de la page</mat-toolbar>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Avec actions</span>
          <mat-toolbar>
            <button matIconButton aria-label="Menu"><mat-icon>menu</mat-icon></button>
            <span>Titre de la page</span>
            <span class="espace"></span>
            <button matIconButton aria-label="Rechercher"><mat-icon>search</mat-icon></button>
            <button matIconButton aria-label="Favori"><mat-icon>favorite</mat-icon></button>
          </mat-toolbar>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Plusieurs lignes</span>
          <mat-toolbar>
            <mat-toolbar-row>Première ligne</mat-toolbar-row>
            <mat-toolbar-row>Seconde ligne</mat-toolbar-row>
          </mat-toolbar>
        </div>
      </div>
    `,
    styles: SPACER_STYLES,
  }),
  play: async ({ canvas }) => {
    // Aucun rôle ni attribut ARIA sur la barre : on passe par son contenu.
    const titles = canvas.getAllByText('Titre de la page');
    await expect(titles).toHaveLength(2);
    for (const title of titles) {
      const toolbar = title.closest('mat-toolbar');
      if (!toolbar) throw new Error('Aucun mat-toolbar autour du titre');
      await expect(toolbar).not.toHaveAttribute('role');
    }

    // « Avec actions » : trois boutons icônes nommés, atteints dans l'ordre du document.
    const menu = canvas.getByRole('button', { name: 'Menu' });
    const search = canvas.getByRole('button', { name: 'Rechercher' });
    const favorite = canvas.getByRole('button', { name: 'Favori' });
    await userEvent.tab();
    await expect(menu).toHaveFocus();
    await userEvent.tab();
    await expect(search).toHaveFocus();
    await userEvent.tab();
    await expect(favorite).toHaveFocus();
    favorite.blur();

    // « Plusieurs lignes » : deux lignes affichées, dans l'ordre du document.
    const first = canvas.getByText('Première ligne');
    const second = canvas.getByText('Seconde ligne');
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();
    await expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
});

/** Section « Rôles de couleur » du catalogue : la valeur `default` (aucune classe) puis les sept couleurs, une barre chacune. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-toolbar>default</mat-toolbar>
<mat-toolbar class="primary">primary</mat-toolbar>
<mat-toolbar class="secondary">secondary</mat-toolbar>
<mat-toolbar class="tertiary">tertiary</mat-toolbar>
<mat-toolbar class="error">error</mat-toolbar>
<mat-toolbar class="success">success</mat-toolbar>
<mat-toolbar class="info">info</mat-toolbar>
<mat-toolbar class="warning">warning</mat-toolbar>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 480px">
        <mat-toolbar>default</mat-toolbar>
        <mat-toolbar class="primary">primary</mat-toolbar>
        <mat-toolbar class="secondary">secondary</mat-toolbar>
        <mat-toolbar class="tertiary">tertiary</mat-toolbar>
        <mat-toolbar class="error">error</mat-toolbar>
        <mat-toolbar class="success">success</mat-toolbar>
        <mat-toolbar class="info">info</mat-toolbar>
        <mat-toolbar class="warning">warning</mat-toolbar>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const toolbarOf = (name: string) => {
      const toolbar = canvas.getByText(name).closest('mat-toolbar');
      if (!toolbar) throw new Error(`Aucun mat-toolbar pour « ${name} »`);
      return toolbar;
    };
    const colors = COLORS.filter((color) => color !== 'default');
    for (const color of colors) {
      await expect(toolbarOf(color)).toHaveClass(color);
    }
    // Défaut de Material : aucune classe de couleur (la barre peut porter ses propres classes internes).
    for (const color of colors) {
      await expect(toolbarOf('default')).not.toHaveClass(color);
    }
    await expect(canvas.getAllByText(/^(default|primary|secondary|tertiary|error|success|info|warning)$/)).toHaveLength(COLORS.length);
  },
});
