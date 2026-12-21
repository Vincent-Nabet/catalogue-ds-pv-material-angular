import { moduleMetadata } from '@storybook/angular-vite';
import { MatDivider } from '@angular/material/divider';
import { MatList, MatListItem, MatListSubheaderCssMatStyler } from '@angular/material/list';
import { expect } from 'storybook/test';
import preview from '../preview';

/**
 * Séparateur (`mat-divider`) : mêmes exemples que la page `/composants/separateur` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/divider.scss`), sur les thèmes du design system uniquement. Le défaut de Material est neutre
 * (`outline-variant`, 1 px) : il reste sans classe (valeur `default` du contrôle) ; une classe de couleur colore le trait et le
 * passe à 2 px (`roles.divider()`). Sous une palette Material (`azur`…), le trait garde le rendu neutre.
 * Material pose `role="separator"` et `aria-orientation` (`horizontal` ou `vertical`) ; le séparateur est décoratif : sans nom,
 * non focalisable, sans état désactivé. `mat-list` et `mat-list-item` ne posent aucun `role`.
 * Séparateur vertical : l'hôte est un bloc sans contenu (hauteur nulle) ; dans une ligne flex, `align-items: stretch` le fait
 * remplir la hauteur de la ligne, sans `style` sur `mat-divider` (le `style` est sur le `<div>` de mise en page).
 */
const meta = preview.meta({
  title: 'Mise en page/Séparateur',
  component: MatDivider,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatDivider, MatList, MatListItem, MatListSubheaderCssMatStyler] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatDivider.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['vertical', 'inset', 'color'] } },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;

interface PlaygroundArgs {
  vertical: boolean;
  inset: boolean;
  color: (typeof COLORS)[number];
}

/**
 * HTML du séparateur : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `default` n'écrit aucune classe ; `vertical` le place entre deux libellés dans une ligne de 40 px, sinon entre deux paragraphes.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { vertical, inset, color } = args;
  const attributes = [
    vertical === true ? 'vertical' : '',
    inset === true ? 'inset' : '',
    COLORS.some((candidate) => candidate === color) && color !== 'default' ? `class="${color}"` : '',
  ].filter(Boolean);
  const divider = `<mat-divider${attributes.length > 0 ? ` ${attributes.join(' ')}` : ''} />`;
  return vertical === true
    ? `<div style="display: flex; align-items: stretch; gap: 16px; height: 40px">
  <span style="align-self: center">Gauche</span>
  ${divider}
  <span style="align-self: center">Droite</span>
</div>`
    : `<p>Au-dessus</p>
${divider}
<p>En dessous</p>`;
}

/**
 * Orientation, décalage (`inset`) et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * `inset` décale le trait de 80 px (pensé pour une liste : voir `InList`). Les classes de couleur n'agissent que sous un
 * thème du design system.
 */
export const Playground = meta.story({
  args: { vertical: false, inset: false, color: 'default' } as PlaygroundArgs,
  argTypes: {
    vertical: { control: 'boolean', description: 'Séparateur vertical (entrée vertical)' },
    inset: { control: 'boolean', description: 'Séparateur décalé (entrée inset)' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : trait neutre, aucune classe)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: `<div style="width: 320px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>` }),
});

/** Section « Orientations » du catalogue : horizontal entre deux paragraphes, vertical entre deux libellés. */
export const Orientations = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Horizontal -->
<p>Au-dessus</p>
<mat-divider />
<p>En dessous</p>

<!-- Vertical -->
<div style="display: flex; align-items: stretch; gap: 16px; height: 40px">
  <span style="align-self: center">Gauche</span>
  <mat-divider vertical />
  <span style="align-self: center">Droite</span>
</div>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 320px">
        <div>
          <p>Au-dessus</p>
          <mat-divider />
          <p>En dessous</p>
        </div>
        <div style="display: flex; align-items: stretch; gap: 16px; height: 40px">
          <span style="align-self: center">Gauche</span>
          <mat-divider vertical />
          <span style="align-self: center">Droite</span>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const [horizontal, vertical] = canvas.getAllByRole('separator');
    await expect(canvas.getAllByRole('separator')).toHaveLength(2);
    await expect(horizontal).toHaveAttribute('aria-orientation', 'horizontal');
    await expect(vertical).toHaveAttribute('aria-orientation', 'vertical');
    // Décoratif : aucun nom accessible, hors de l'ordre de tabulation.
    for (const separator of [horizontal, vertical]) {
      await expect(separator).not.toHaveAttribute('tabindex');
      await expect(separator).not.toHaveAttribute('aria-label');
    }
    await expect(canvas.getByText('Au-dessus')).toBeVisible();
    await expect(canvas.getByText('En dessous')).toBeVisible();
    await expect(canvas.getByText('Gauche')).toBeVisible();
    await expect(canvas.getByText('Droite')).toBeVisible();
    // Le trait vertical remplit la ligne de 40 px (align-items: stretch).
    await expect((vertical as HTMLElement).getBoundingClientRect().height).toBe(40);
  },
});

/** Section « Dans une liste » du catalogue : séparateur décalé (`inset`) entre deux éléments, puis sous un sous-titre. */
export const InList = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Décalé -->
<mat-list>
  <mat-list-item>Premier</mat-list-item>
  <mat-divider inset />
  <mat-list-item>Second</mat-list-item>
</mat-list>

<!-- Avec sous-titre -->
<mat-list>
  <div mat-subheader>Dossiers</div>
  <mat-list-item>Photos</mat-list-item>
  <mat-divider />
  <mat-list-item>Documents</mat-list-item>
</mat-list>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 320px">
        <mat-list>
          <mat-list-item>Premier</mat-list-item>
          <mat-divider inset />
          <mat-list-item>Second</mat-list-item>
        </mat-list>
        <mat-list>
          <div mat-subheader>Dossiers</div>
          <mat-list-item>Photos</mat-list-item>
          <mat-divider />
          <mat-list-item>Documents</mat-list-item>
        </mat-list>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // mat-list et mat-list-item ne posent aucun role : on cherche par le texte.
    for (const text of ['Premier', 'Second', 'Dossiers', 'Photos', 'Documents']) {
      await expect(canvas.getByText(text)).toBeVisible();
    }
    const [inset, plain] = canvas.getAllByRole('separator');
    await expect(canvas.getAllByRole('separator')).toHaveLength(2);
    await expect(inset).toHaveAttribute('aria-orientation', 'horizontal');
    await expect(plain).toHaveAttribute('aria-orientation', 'horizontal');
    await expect(inset).toHaveClass('mat-divider-inset');
    await expect(plain).not.toHaveClass('mat-divider-inset');
    // Chaque séparateur est entre deux éléments de sa liste.
    await expect(inset.previousElementSibling).toHaveTextContent('Premier');
    await expect(inset.nextElementSibling).toHaveTextContent('Second');
    await expect(plain.previousElementSibling).toHaveTextContent('Photos');
    await expect(plain.nextElementSibling).toHaveTextContent('Documents');
  },
});

/** Les 8 valeurs du contrôle `color` : le trait neutre de Material (`default`, aucune classe), puis les 7 couleurs (trait de 2 px). */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-divider />
<mat-divider class="primary" />
<mat-divider class="secondary" />
<mat-divider class="tertiary" />
<mat-divider class="error" />
<mat-divider class="success" />
<mat-divider class="info" />
<mat-divider class="warning" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div><p>default</p><mat-divider /></div>
        <div><p>primary</p><mat-divider class="primary" /></div>
        <div><p>secondary</p><mat-divider class="secondary" /></div>
        <div><p>tertiary</p><mat-divider class="tertiary" /></div>
        <div><p>error</p><mat-divider class="error" /></div>
        <div><p>success</p><mat-divider class="success" /></div>
        <div><p>info</p><mat-divider class="info" /></div>
        <div><p>warning</p><mat-divider class="warning" /></div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const separators = canvas.getAllByRole('separator');
    await expect(separators).toHaveLength(COLORS.length);
    for (const [index, separator] of separators.entries()) {
      await expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
      const color = COLORS[index];
      if (color === 'default') {
        // Le trait neutre de Material n'a aucune classe de couleur.
        for (const other of COLORS) {
          await expect(separator).not.toHaveClass(other);
        }
      } else {
        await expect(separator).toHaveClass(color);
      }
    }
  },
});
