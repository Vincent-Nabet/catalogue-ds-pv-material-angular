import { moduleMetadata } from '@storybook/angular-vite';
import { MatIcon } from '@angular/material/icon';
import { expect } from 'storybook/test';
import preview from '../preview';

/**
 * Icône (`mat-icon`) : mêmes exemples que la page `/composants/icone` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/icon.scss`), sur les thèmes du design system uniquement. Le défaut de Material n'est pas
 * `primary` mais la couleur héritée du texte : il reste sans classe (valeur `default` du contrôle). Sous une palette Material
 * (`azur`…), l'icône garde la couleur héritée.
 * Police : Material Symbols Outlined, chargée par `.storybook/preview-head.html` ; Material 22 la détecte dans le document et
 * l'adopte comme jeu d'icônes par défaut (aucun fournisseur à déclarer ici).
 * Taille et axes de la police : classes modificatrices de la même feuille, jamais de `style` en ligne : `size-18 | size-36 |
 * size-48` (24 px = défaut), `inline` (avec `[inline]="true"`, centre l'icône sur le texte), `filled`, `weight-100 | weight-400 | weight-700`, `optical-size-20 | optical-size-48` ; elles se
 * combinent (`class="filled size-48 primary"`) et n'agissent, comme les couleurs, que sous un thème du design system.
 * Material pose `role="img"` et `aria-hidden="true"` (icône décorative) ; une icône porteuse de sens écrit
 * `aria-hidden="false"` et un `aria-label`.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Icône',
  component: MatIcon,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatIcon.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['iconName', 'size', 'filled', 'weight', 'inline', 'ariaLabel', 'color'] } },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const SIZES = [18, 24, 36, 48] as const;
const WEIGHTS = [100, 400, 700] as const;

const DEFAULT_ICON = 'home';
const DEFAULT_SIZE = 24;
const DEFAULT_WEIGHT = 400;

interface PlaygroundArgs {
  iconName: string;
  size: (typeof SIZES)[number];
  filled: boolean;
  weight: (typeof WEIGHTS)[number];
  inline: boolean;
  ariaLabel: string;
  color: (typeof COLORS)[number];
}

/** Échappe le texte pour un attribut ou un contenu de gabarit Angular : HTML, et `{{` neutralisé (sinon décodé puis évalué comme une interpolation). */
function escapeAttribute(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\{(?=\{)/g, '{ ');
}

/**
 * HTML de l'icône : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * Rien n'est écrit pour une valeur par défaut (taille 24, graisse 400, non remplie, couleur `default`) ; les autres sont des
 * classes (`filled size-48 weight-700 primary`), jamais un `style` ; sans `ariaLabel`
 * l'icône est décorative (Material pose `aria-hidden="true"`), sinon `aria-hidden="false"` et `aria-label`.
 * `inline` place l'icône dans une phrase, comme la page : entrée `[inline]="true"` (taille du texte) et classe `inline`
 * (`vertical-align: middle`, Material n'en pose pas).
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { iconName, size, filled, weight, inline, ariaLabel, color } = args;
  const name = typeof iconName === 'string' ? iconName.trim() : '';
  const label = typeof ariaLabel === 'string' ? ariaLabel.trim() : '';
  const knownSize = SIZES.find((candidate) => candidate === size) ?? DEFAULT_SIZE;
  const knownWeight = WEIGHTS.find((candidate) => candidate === weight) ?? DEFAULT_WEIGHT;
  const classes = [
    inline === true ? 'inline' : '',
    filled === true ? 'filled' : '',
    knownSize !== DEFAULT_SIZE ? `size-${knownSize}` : '',
    knownWeight !== DEFAULT_WEIGHT ? `weight-${knownWeight}` : '',
    COLORS.some((candidate) => candidate === color) && color !== 'default' ? color : '',
  ].filter(Boolean);
  const attributes = [
    classes.length > 0 ? `class="${classes.join(' ')}"` : '',
    inline === true ? '[inline]="true"' : '',
    label ? `aria-hidden="false" aria-label="${escapeAttribute(label)}"` : '',
  ].filter(Boolean);
  const icon = `<mat-icon${attributes.length > 0 ? ` ${attributes.join(' ')}` : ''}>${escapeAttribute(name || DEFAULT_ICON)}</mat-icon>`;
  return inline === true ? `<p>Texte avec une icône ${icon} alignée sur la ligne.</p>` : icon;
}

/**
 * Nom de l'icône, taille, remplissage, graisse, `inline`, nom accessible et couleur en contrôles ; le code d'intégration
 * s'affiche sous l'aperçu, sur la page Docs. Sans `ariaLabel`, l'icône est décorative.
 * Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    iconName: DEFAULT_ICON,
    size: DEFAULT_SIZE,
    filled: false,
    weight: DEFAULT_WEIGHT,
    inline: false,
    ariaLabel: '',
    color: 'default',
  } as PlaygroundArgs,
  argTypes: {
    iconName: { control: 'text', description: 'Nom Material Symbols (ligature)' },
    size: { control: 'inline-radio', options: SIZES, description: 'Taille en px (classe size-18, size-36 ou size-48) ; 24 : aucune classe', table: { category: '' } },
    filled: { control: 'boolean', description: 'Icône remplie (classe filled, axe FILL à 1)' },
    weight: { control: 'inline-radio', options: WEIGHTS, description: 'Graisse de la police (classe weight-100, weight-400 ou weight-700, axe wght) ; 400 : aucune classe', table: { category: '' } },
    inline: { control: 'boolean', description: 'Entrée inline : l’icône prend la taille du texte, rendue dans une phrase', table: { category: '' } },
    ariaLabel: { control: 'text', description: 'Nom accessible (vide : icône décorative, aria-hidden="true")' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : couleur héritée, aucune classe)', table: { category: '' } },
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

/** Section « Icônes » du catalogue, exemple « Par défaut » : `home`, taille 24 px, couleur héritée du texte. */
export const Default = meta.story({
  parameters: { docs: { source: { code: `<mat-icon>home</mat-icon>` } } },
  render: () => ({ template: `<mat-icon>home</mat-icon>` }),
  play: async ({ canvas }) => {
    const icon = canvas.getByText('home');
    // Décorative : Material pose role="img" et aria-hidden="true", donc elle n'est pas exposée aux technologies d'assistance.
    await expect(icon).toHaveAttribute('role', 'img');
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.queryByRole('img')).toBeNull();
    await expect(canvas.getByRole('img', { hidden: true })).toBe(icon);
    // La police Material Symbols est celle du jeu d'icônes par défaut (sinon la ligature s'afficherait en texte brut).
    await expect(getComputedStyle(icon).fontFamily).toContain('Material Symbols Outlined');
    await expect(getComputedStyle(icon).width).toBe('24px');
    await expect(getComputedStyle(icon).height).toBe('24px');
  },
});

/** Section « Icônes » du catalogue, exemple « Tailles » : 18, 24 (défaut, aucune classe), 36 et 48 px, par les classes `size-18`, `size-36` et `size-48`. */
export const Sizes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-icon class="size-18">star</mat-icon>
<mat-icon>star</mat-icon>
<mat-icon class="size-36">star</mat-icon>
<mat-icon class="size-48">star</mat-icon>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; gap: 12px; align-items: center">
        <mat-icon class="size-18">star</mat-icon>
        <mat-icon>star</mat-icon>
        <mat-icon class="size-36">star</mat-icon>
        <mat-icon class="size-48">star</mat-icon>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const icons = canvas.getAllByText('star');
    await expect(icons).toHaveLength(4);
    const expected = ['18px', '24px', '36px', '48px'];
    for (const [index, icon] of icons.entries()) {
      await expect(getComputedStyle(icon).width).toBe(expected[index]);
      await expect(getComputedStyle(icon).height).toBe(expected[index]);
    }
  },
});

/** Section « Icônes » du catalogue, exemple « Remplie » : classe `filled` (axe `FILL` de la police à 1). */
export const Filled = meta.story({
  parameters: { docs: { source: { code: `<mat-icon class="filled">favorite</mat-icon>` } } },
  render: () => ({ template: `<mat-icon class="filled">favorite</mat-icon>` }),
  play: async ({ canvas }) => {
    const settings = getComputedStyle(canvas.getByText('favorite')).fontVariationSettings;
    await expect(settings).toContain('"FILL" 1');
    await expect(settings).not.toContain('"wght"');
    await expect(settings).not.toContain('"opsz"');
  },
});

/** Section « Accessibilité » du catalogue : icône décorative (masquée aux lecteurs d'écran) et icône porteuse de sens (nom accessible). */
export const Accessibility = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Décorative -->
<mat-icon aria-hidden="true">settings</mat-icon>

<!-- Porteuse de sens -->
<mat-icon aria-hidden="false" aria-label="Paramètres">settings</mat-icon>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; gap: 24px; align-items: center">
        <div style="display: grid; justify-items: center; gap: 4px"><span>Décorative</span><mat-icon aria-hidden="true">settings</mat-icon></div>
        <div style="display: grid; justify-items: center; gap: 4px"><span>Porteuse de sens</span><mat-icon aria-hidden="false" aria-label="Paramètres">settings</mat-icon></div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const [decorative, meaningful] = canvas.getAllByText('settings', { ignore: 'span' });
    // Les deux sont des role="img" ; seule la seconde est exposée, avec son nom.
    await expect(decorative).toHaveAttribute('role', 'img');
    await expect(decorative).toHaveAttribute('aria-hidden', 'true');
    await expect(meaningful).toHaveAttribute('role', 'img');
    await expect(meaningful).toHaveAttribute('aria-hidden', 'false');
    const exposed = canvas.getAllByRole('img');
    await expect(exposed).toHaveLength(1);
    await expect(canvas.getByRole('img', { name: 'Paramètres' })).toBe(meaningful);
  },
});

/** Section « Axes de la police Material Symbols » du catalogue : icône dans le texte (`inline`), graisses 100 / 400 / 700 et tailles optiques 20 / 48. */
export const Axes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Dans le texte -->
<p>Texte avec une icône <mat-icon [inline]="true" class="inline">info</mat-icon> alignée sur la ligne.</p>

<!-- Graisse -->
<mat-icon class="weight-100">settings</mat-icon>
<mat-icon class="weight-400">settings</mat-icon>
<mat-icon class="weight-700">settings</mat-icon>

<!-- Taille optique -->
<mat-icon class="optical-size-20">settings</mat-icon>
<mat-icon class="optical-size-48">settings</mat-icon>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px">
        <div><span style="display: block">Dans le texte</span><p style="margin: 0">Texte avec une icône <mat-icon [inline]="true" class="inline">info</mat-icon> alignée sur la ligne.</p></div>
        <div>
          <span style="display: block">Graisse</span>
          <mat-icon class="weight-100">settings</mat-icon>
          <mat-icon class="weight-400">settings</mat-icon>
          <mat-icon class="weight-700">settings</mat-icon>
        </div>
        <div>
          <span style="display: block">Taille optique</span>
          <mat-icon class="optical-size-20">settings</mat-icon>
          <mat-icon class="optical-size-48">settings</mat-icon>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Inline : l'icône est dans le paragraphe et en reprend la taille de police (24 px sans `inline`).
    const paragraph = canvas.getByText(/Texte avec une icône/);
    const inlineIcon = canvas.getByText('info');
    await expect(paragraph).toContainElement(inlineIcon);
    await expect(getComputedStyle(inlineIcon).fontSize).toBe(getComputedStyle(paragraph).fontSize);
    await expect(getComputedStyle(inlineIcon).fontSize).not.toBe('24px');
    // Alignement : la classe `inline` centre l'icône sur le texte (Material la laisse sur la ligne de base).
    await expect(getComputedStyle(inlineIcon).verticalAlign).toBe('middle');
    // Axes de la police : la classe écrite est celle que le navigateur applique.
    const gears = canvas.getAllByText('settings');
    await expect(gears).toHaveLength(5);
    // `font-variation-settings` calculé : l'axe de la classe, sans autre axe réglé (les axes absents retombent sur GRAD 0).
    const expected = ['"wght" 100', '"wght" 400', '"wght" 700', '"opsz" 20', '"opsz" 48'];
    for (const [index, gear] of gears.entries()) {
      const settings = getComputedStyle(gear).fontVariationSettings;
      await expect(settings).toContain(expected[index]);
      for (const other of ['"FILL"', '"wght"', '"opsz"'].filter((axis) => !expected[index].startsWith(axis))) {
        await expect(settings).not.toContain(other);
      }
    }
  },
});

/** Les 8 couleurs, icône `favorite` décorative : la première (default) n'a aucune classe et garde la couleur héritée du texte. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-icon aria-hidden="true">favorite</mat-icon>
<mat-icon class="primary" aria-hidden="true">favorite</mat-icon>
<mat-icon class="secondary" aria-hidden="true">favorite</mat-icon>
<mat-icon class="tertiary" aria-hidden="true">favorite</mat-icon>
<mat-icon class="error" aria-hidden="true">favorite</mat-icon>
<mat-icon class="success" aria-hidden="true">favorite</mat-icon>
<mat-icon class="info" aria-hidden="true">favorite</mat-icon>
<mat-icon class="warning" aria-hidden="true">favorite</mat-icon>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: auto auto; gap: 8px 16px; align-items: center">
        <span>default</span><mat-icon aria-hidden="true">favorite</mat-icon>
        <span>primary</span><mat-icon class="primary" aria-hidden="true">favorite</mat-icon>
        <span>secondary</span><mat-icon class="secondary" aria-hidden="true">favorite</mat-icon>
        <span>tertiary</span><mat-icon class="tertiary" aria-hidden="true">favorite</mat-icon>
        <span>error</span><mat-icon class="error" aria-hidden="true">favorite</mat-icon>
        <span>success</span><mat-icon class="success" aria-hidden="true">favorite</mat-icon>
        <span>info</span><mat-icon class="info" aria-hidden="true">favorite</mat-icon>
        <span>warning</span><mat-icon class="warning" aria-hidden="true">favorite</mat-icon>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const icons = canvas.getAllByText('favorite');
    await expect(icons).toHaveLength(8);
    for (const icon of icons) {
      await expect(icon).toHaveAttribute('role', 'img');
      await expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
    // Chaque libellé est suivi de son icône : la classe écrite est celle du libellé (rien pour default).
    for (const [index, name] of COLORS.entries()) {
      await expect(canvas.getByText(name)).toBeInTheDocument();
      if (name === 'default') {
        for (const color of COLORS) await expect(icons[index]).not.toHaveClass(color);
      } else {
        await expect(icons[index]).toHaveClass(name);
      }
    }
  },
});
