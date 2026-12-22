import { moduleMetadata } from '@storybook/angular-vite';
import { MatGridList, MatGridTile, MatGridTileFooterCssMatStyler, MatGridTileHeaderCssMatStyler } from '@angular/material/grid-list';
import { expect, waitFor } from 'storybook/test';
import preview from '../preview';

/**
 * Grille (`mat-grid-list`) : mêmes exemples que la page `/composants/grille` du catalogue (sections « Dispositions » et « Hauteur
 * des lignes »).
 * Couleur : aucune classe. La grille n'a aucun jeton de couleur (`grid-list/_m3-grid-list.scss` : typographie seulement) ; le fond des
 * tuiles, des en-têtes et des pieds est de la mise en page de démonstration (`DEMO_STYLES`), absente du code d'intégration.
 * `mat-grid-list` et `mat-grid-tile` ne posent ni `role` ni attribut ARIA : les tests comptent les tuiles et mesurent leurs
 * dimensions. La grille prend toute la largeur de son conteneur (360 px dans les exemples, comme la colonne de la page).
 */
const meta = preview.meta({
  title: 'Mise en page/Grille',
  component: MatGridList,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatGridList, MatGridTile, MatGridTileHeaderCssMatStyler, MatGridTileFooterCssMatStyler] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatGridList.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['cols', 'rowHeight', 'gutterSize', 'tiles', 'header', 'footer'] } },
});

const ROW_HEIGHTS = ['64px', '96px', '1:1', '4:1', 'fit'] as const;

const DEFAULT_COLS = 3;
const DEFAULT_ROW_HEIGHT = '64px';
const DEFAULT_GUTTER_SIZE = '8px';
const DEFAULT_TILES = 6;

/**
 * Fond des tuiles, des en-têtes et des pieds, comme sur la page du catalogue. En-tête et pied sont préfixés par `mat-grid-tile` :
 * seul, le sélecteur d'élément est moins spécifique que le fond gris que Material leur donne.
 */
const DEMO_STYLES = `
  mat-grid-tile {
    background: var(--mat-sys-primary-container);
    color: var(--mat-sys-on-primary-container);
  }
  mat-grid-tile mat-grid-tile-header,
  mat-grid-tile mat-grid-tile-footer {
    background: var(--mat-sys-primary);
    color: var(--mat-sys-on-primary);
  }
`;

interface PlaygroundArgs {
  cols: number;
  rowHeight: (typeof ROW_HEIGHTS)[number];
  gutterSize: string;
  tiles: number;
  header: boolean;
  footer: boolean;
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

/** Nombre entier écrit dans le code : borné à `min`–`max` ; la valeur par défaut si l'arg n'est pas un nombre fini. */
function integer(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

/**
 * HTML de la grille, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `gutterSize` vide n'écrit pas l'attribut (gouttière par défaut de Material, 1 px). Avec `fit`, la grille est placée dans un
 * conteneur de 160 px de haut : en `display: grid`, il l'étire, sans style sur `mat-grid-list`.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { cols, rowHeight, gutterSize, tiles, header, footer } = args;
  const height = ROW_HEIGHTS.find((candidate) => candidate === rowHeight) ?? DEFAULT_ROW_HEIGHT;
  const gutter = (typeof gutterSize === 'string' ? gutterSize : DEFAULT_GUTTER_SIZE).trim();
  const attributes = [
    `cols="${integer(cols, 1, 6, DEFAULT_COLS)}"`,
    `rowHeight="${height}"`,
    gutter ? `gutterSize="${escapeAttribute(gutter)}"` : '',
  ].filter(Boolean);
  const lines = Array.from({ length: integer(tiles, 1, 12, DEFAULT_TILES) }, (_, index) => {
    if (header !== true && footer !== true) return `  <mat-grid-tile>${index + 1}</mat-grid-tile>`;
    return [
      '  <mat-grid-tile>',
      header === true ? '    <mat-grid-tile-header>Titre</mat-grid-tile-header>' : '',
      `    ${index + 1}`,
      footer === true ? '    <mat-grid-tile-footer>Pied</mat-grid-tile-footer>' : '',
      '  </mat-grid-tile>',
    ]
      .filter(Boolean)
      .join('\n');
  });
  const grid = `<mat-grid-list ${attributes.join(' ')}>\n${lines.join('\n')}\n</mat-grid-list>`;
  return height === 'fit' ? `<div style="display: grid; height: 160px">\n${grid.replace(/^/gm, '  ')}\n</div>` : grid;
}

/** Les grilles d'une story, dans l'ordre du document, et leurs tuiles : sans rôle ARIA, on les atteint par leur élément. */
function gridsOf(canvasElement: HTMLElement) {
  return Array.from(canvasElement.querySelectorAll('mat-grid-list'), (grid) => ({
    grid,
    tiles: Array.from(grid.querySelectorAll('mat-grid-tile')),
  }));
}

/**
 * Colonnes, hauteur des lignes, gouttière, nombre de tuiles, en-têtes et pieds en contrôles ; le code d'intégration s'affiche sous
 * l'aperçu, sur la page Docs. En-têtes et pieds mesurent 48 px : ils recouvrent le numéro des tuiles basses.
 */
export const Playground = meta.story({
  args: {
    cols: DEFAULT_COLS,
    rowHeight: DEFAULT_ROW_HEIGHT,
    gutterSize: DEFAULT_GUTTER_SIZE,
    tiles: DEFAULT_TILES,
    header: false,
    footer: false,
  } as PlaygroundArgs,
  argTypes: {
    cols: { control: { type: 'range', min: 1, max: 6, step: 1 }, description: 'Nombre de colonnes', table: { category: '' } },
    rowHeight: {
      control: 'inline-radio',
      options: ROW_HEIGHTS,
      description: 'Hauteur des lignes : fixe, ratio largeur:hauteur ou fit (conteneur de 160 px)',
      table: { category: '' },
    },
    gutterSize: { control: 'text', description: 'Espace entre les tuiles ; vide : 1px (Material)', table: { category: '' } },
    tiles: { control: { type: 'range', min: 1, max: 12, step: 1 }, description: 'Nombre de tuiles' },
    header: { control: 'boolean', description: 'Ajoute mat-grid-tile-header « Titre » à chaque tuile' },
    footer: { control: 'boolean', description: 'Ajoute mat-grid-tile-footer « Pied » à chaque tuile' },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({
    template: `<div style="width: 360px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>`,
    styles: [DEMO_STYLES],
  }),
});

/** Section « Dispositions » du catalogue : simple, tuiles étendues (`colspan`, `rowspan`), avec en-tête et ratio carré. */
export const Layouts = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<mat-grid-list cols="3" rowHeight="64px" gutterSize="8px">
  <mat-grid-tile>1</mat-grid-tile>
  <mat-grid-tile>2</mat-grid-tile>
  <mat-grid-tile>3</mat-grid-tile>
  <mat-grid-tile>4</mat-grid-tile>
  <mat-grid-tile>5</mat-grid-tile>
  <mat-grid-tile>6</mat-grid-tile>
</mat-grid-list>

<!-- Tuiles étendues -->
<mat-grid-list cols="3" rowHeight="64px" gutterSize="8px">
  <mat-grid-tile [colspan]="2">Deux colonnes</mat-grid-tile>
  <mat-grid-tile [rowspan]="2">Deux lignes</mat-grid-tile>
  <mat-grid-tile>A</mat-grid-tile>
  <mat-grid-tile>B</mat-grid-tile>
</mat-grid-list>

<!-- Avec en-tête -->
<mat-grid-list cols="2" rowHeight="96px" gutterSize="8px">
  <mat-grid-tile>
    <mat-grid-tile-header>Titre</mat-grid-tile-header>
    Contenu
  </mat-grid-tile>
  <mat-grid-tile>
    <mat-grid-tile-header>Titre</mat-grid-tile-header>
    Contenu
  </mat-grid-tile>
</mat-grid-list>

<!-- Ratio carré -->
<mat-grid-list cols="3" rowHeight="1:1" gutterSize="8px">
  <mat-grid-tile>1</mat-grid-tile>
  <mat-grid-tile>2</mat-grid-tile>
  <mat-grid-tile>3</mat-grid-tile>
</mat-grid-list>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Simple</span>
          <mat-grid-list cols="3" rowHeight="64px" gutterSize="8px">
            <mat-grid-tile>1</mat-grid-tile>
            <mat-grid-tile>2</mat-grid-tile>
            <mat-grid-tile>3</mat-grid-tile>
            <mat-grid-tile>4</mat-grid-tile>
            <mat-grid-tile>5</mat-grid-tile>
            <mat-grid-tile>6</mat-grid-tile>
          </mat-grid-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Tuiles étendues</span>
          <mat-grid-list cols="3" rowHeight="64px" gutterSize="8px">
            <mat-grid-tile [colspan]="2">Deux colonnes</mat-grid-tile>
            <mat-grid-tile [rowspan]="2">Deux lignes</mat-grid-tile>
            <mat-grid-tile>A</mat-grid-tile>
            <mat-grid-tile>B</mat-grid-tile>
          </mat-grid-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Avec en-tête</span>
          <mat-grid-list cols="2" rowHeight="96px" gutterSize="8px">
            <mat-grid-tile>
              <mat-grid-tile-header>Titre</mat-grid-tile-header>
              Contenu
            </mat-grid-tile>
            <mat-grid-tile>
              <mat-grid-tile-header>Titre</mat-grid-tile-header>
              Contenu
            </mat-grid-tile>
          </mat-grid-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Ratio carré</span>
          <mat-grid-list cols="3" rowHeight="1:1" gutterSize="8px">
            <mat-grid-tile>1</mat-grid-tile>
            <mat-grid-tile>2</mat-grid-tile>
            <mat-grid-tile>3</mat-grid-tile>
          </mat-grid-list>
        </div>
      </div>
    `,
    styles: [DEMO_STYLES],
  }),
  play: async ({ canvasElement }) => {
    const grids = gridsOf(canvasElement);
    await expect(grids).toHaveLength(4);
    const [simple, spanned, withHeader, square] = grids;
    const texts = (tiles: Element[]) => tiles.map((tile) => tile.textContent?.trim());

    await expect(texts(simple.tiles)).toEqual(['1', '2', '3', '4', '5', '6']);
    await expect(texts(spanned.tiles)).toEqual(['Deux colonnes', 'Deux lignes', 'A', 'B']);
    await expect(texts(square.tiles)).toEqual(['1', '2', '3']);

    await expect(withHeader.tiles).toHaveLength(2);
    for (const tile of withHeader.tiles) {
      const header = tile.querySelector('mat-grid-tile-header');
      await expect(header).toHaveTextContent('Titre');
      await expect(header).toBeVisible();
      await expect(tile).toHaveTextContent('Contenu');
    }

    // Material calcule les dimensions après le rendu.
    await waitFor(async () => {
      const [twoColumns, twoRows, single] = spanned.tiles.map((tile) => tile.getBoundingClientRect());
      // Une tuile étendue couvre deux tuiles simples et la gouttière de 8 px qui les sépare.
      await expect(twoColumns.width).toBeGreaterThan(single.width);
      await expect(twoColumns.width).toBeCloseTo(2 * single.width + 8, 0);
      await expect(twoRows.height).toBeGreaterThan(single.height);
      await expect(twoRows.height).toBeCloseTo(2 * single.height + 8, 0);
      for (const tile of square.tiles) {
        const { width, height } = tile.getBoundingClientRect();
        await expect(width).toBeGreaterThan(0);
        await expect(Math.abs(width - height)).toBeLessThan(1);
      }
    });
  },
});

/** Section « Hauteur des lignes » du catalogue : ajustée au conteneur (`fit`) et ratio largeur:hauteur (`4:1`). */
export const RowHeight = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Ajustée au conteneur : la grille doit avoir une hauteur définie, ici celle du conteneur -->
<div style="display: grid; height: 160px">
  <mat-grid-list cols="3" rowHeight="fit" gutterSize="8px">
    <mat-grid-tile>1</mat-grid-tile>
    <mat-grid-tile>2</mat-grid-tile>
    <mat-grid-tile>3</mat-grid-tile>
    <mat-grid-tile>4</mat-grid-tile>
    <mat-grid-tile>5</mat-grid-tile>
    <mat-grid-tile>6</mat-grid-tile>
  </mat-grid-list>
</div>

<!-- Ratio largeur:hauteur -->
<mat-grid-list cols="2" rowHeight="4:1" gutterSize="8px">
  <mat-grid-tile>1</mat-grid-tile>
  <mat-grid-tile>2</mat-grid-tile>
</mat-grid-list>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Ajustée au conteneur</span>
          <div style="display: grid; height: 160px">
            <mat-grid-list cols="3" rowHeight="fit" gutterSize="8px">
              <mat-grid-tile>1</mat-grid-tile>
              <mat-grid-tile>2</mat-grid-tile>
              <mat-grid-tile>3</mat-grid-tile>
              <mat-grid-tile>4</mat-grid-tile>
              <mat-grid-tile>5</mat-grid-tile>
              <mat-grid-tile>6</mat-grid-tile>
            </mat-grid-list>
          </div>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Ratio largeur:hauteur</span>
          <mat-grid-list cols="2" rowHeight="4:1" gutterSize="8px">
            <mat-grid-tile>1</mat-grid-tile>
            <mat-grid-tile>2</mat-grid-tile>
          </mat-grid-list>
        </div>
      </div>
    `,
    styles: [DEMO_STYLES],
  }),
  play: async ({ canvasElement }) => {
    const grids = gridsOf(canvasElement);
    await expect(grids).toHaveLength(2);
    const [fit, ratio] = grids;
    await expect(fit.tiles).toHaveLength(6);
    await expect(ratio.tiles).toHaveLength(2);

    await waitFor(async () => {
      const container = fit.grid.getBoundingClientRect();
      await expect(container.height).toBeCloseTo(160, 0);
      // Les deux lignes remplissent le conteneur : la première en part du haut, la dernière s'arrête en bas, sans débordement.
      const rects = fit.tiles.map((tile) => tile.getBoundingClientRect());
      await expect(rects[0].top).toBeCloseTo(container.top, 0);
      await expect(rects[5].bottom).toBeCloseTo(container.bottom, 0);
      for (const rect of rects) await expect(rect.height).toBeCloseTo((160 - 8) / 2, 0);

      // Material applique le ratio avant de retirer à chaque dimension la part de gouttière (8 px × 1/2 colonne) : la tuile mesure
      // environ quatre fois plus large que haute, et exactement quatre fois une fois cette part rajoutée.
      for (const tile of ratio.tiles) {
        const { width, height } = tile.getBoundingClientRect();
        await expect(height).toBeGreaterThan(0);
        await expect((width + 4) / (height + 4)).toBeCloseTo(4, 1);
      }
    });
  },
});
