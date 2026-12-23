import { computed, signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatSort, MatSortHeader, Sort } from '@angular/material/sort';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable,
} from '@angular/material/table';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Tri (`matSort` sur un `<table mat-table>`, `mat-sort-header` sur ses en-têtes) : mêmes exemples que la page
 * `/composants/tri` du catalogue. Material ne trie pas les lignes : chaque tableau garde le `Sort` émis par
 * `(matSortChange)` et affiche les lignes triées.
 * Couleur de la flèche : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/sort.scss`), à poser sur chaque `<th mat-sort-header>`, jamais sur le `<table>`, sur les
 * thèmes du design system uniquement. Le défaut de Material est neutre (`on-surface`) : valeur `default`, aucune classe.
 * ARIA posé par Material : `aria-sort` (`none`, `ascending`, `descending`) sur la cellule d'en-tête, `role="button"` et
 * `tabindex="0"` sur son contenu (ni l'un ni l'autre quand le tri est désactivé). Espace et Entrée trient comme un clic.
 */
const meta = preview.meta({
  title: 'Données/Tri',
  component: MatSort,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [MatSort, MatSortHeader, MatTable, MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef, MatHeaderRow, MatHeaderRowDef, MatRow, MatRowDef],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatSort.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: ['matSortActive', 'matSortDirection', 'matSortStart', 'matSortDisableClear', 'matSortDisabled', 'arrowPosition', 'stockDesactive', 'color'],
    },
  },
});

interface Produit {
  nom: string;
  prix: number;
  stock: number;
}

// Données et fonction `trier` reprises de la page du catalogue (`tri.page.ts`).
const DONNEES: Produit[] = [
  { nom: 'Clavier', prix: 49.9, stock: 12 },
  { nom: 'Souris', prix: 24.5, stock: 40 },
  { nom: 'Écran', prix: 189, stock: 5 },
  { nom: 'Webcam', prix: 59.99, stock: 0 },
];

function trier(lignes: Produit[], tri: Sort): Produit[] {
  const colonne = tri.active as keyof Produit;
  if (!colonne || tri.direction === '') {
    return lignes;
  }
  const sens = tri.direction === 'asc' ? 1 : -1;
  return [...lignes].sort((a, b) => {
    const [x, y] = [a[colonne], b[colonne]];
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fr')) * sens;
  });
}

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const COLONNES = ['nom', 'prix', 'stock'] as const;
const LIBELLES = { nom: 'Nom', prix: 'Prix', stock: 'Stock' } as const;

type Colonne = (typeof COLONNES)[number];

interface PlaygroundArgs {
  matSortActive: '' | Colonne;
  matSortDirection: Sort['direction'];
  matSortStart: 'asc' | 'desc';
  matSortDisableClear: boolean;
  matSortDisabled: boolean;
  arrowPosition: 'after' | 'before';
  stockDesactive: boolean;
  color: (typeof COLORS)[number];
}

interface TableOptions {
  /** Nom accessible du tableau. */
  label: string;
  /** Attributs de `matSort`, sur le `<table>`. */
  sort?: string[];
  /** Attributs communs aux trois en-têtes. */
  header?: string[];
  /** Attributs propres à un en-tête. */
  column?: Partial<Record<Colonne, string[]>>;
  /** Suffixe des propriétés `tri` et `lignes`, quand une story affiche plusieurs tableaux. */
  suffix?: string;
}

/** HTML d'un tableau triable de trois colonnes : sert au rendu et au code d'intégration du Playground. */
function tableHtml({ label, sort = [], header = [], column = {}, suffix = '' }: TableOptions): string {
  const colonnes = COLONNES.map((colonne) => {
    const attributes = ['mat-header-cell', '*matHeaderCellDef', 'mat-sort-header', ...header, ...(column[colonne] ?? [])];
    return `  <ng-container matColumnDef="${colonne}">
    <th ${attributes.join(' ')}>${LIBELLES[colonne]}</th>
    <td mat-cell *matCellDef="let produit">{{ produit.${colonne} }}</td>
  </ng-container>`;
  });
  return `<table mat-table [dataSource]="lignes${suffix}()"
  ${['matSort', ...sort].join(' ')}
  (matSortChange)="tri${suffix}.set($event)" aria-label="${label}">
${colonnes.join('\n')}
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>`;
}

/** État d'un tableau : le tri courant et les lignes triées (`tri<suffixe>` et `lignes<suffixe>` du gabarit). */
function etatTri(suffix = '', initial: Sort = { active: '', direction: '' }) {
  const tri = signal<Sort>(initial);
  return { [`tri${suffix}`]: tri, [`lignes${suffix}`]: computed(() => trier(DONNEES, tri())) };
}

/** Classe de couleur d'un en-tête ; `default` (ou une valeur inconnue) n'en écrit aucune. */
function classe(color: unknown): string[] {
  return COLORS.some((candidate) => candidate === color) && color !== 'default' ? [`class="${color}"`] : [];
}

/** Colonne et direction de départ du Playground : une valeur absente ou inconnue vaut vide. */
function triInitial({ matSortActive, matSortDirection }: Partial<PlaygroundArgs>): Sort {
  return {
    active: COLONNES.find((colonne) => colonne === matSortActive) ?? '',
    direction: matSortDirection === 'asc' || matSortDirection === 'desc' ? matSortDirection : '',
  };
}

/** Un arg absent vaut son défaut, et une valeur par défaut de Material n'est pas écrite. */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { active, direction } = triInitial(args);
  return tableHtml({
    label: 'Produits triables',
    sort: [
      active ? `matSortActive="${active}"` : '',
      direction ? `matSortDirection="${direction}"` : '',
      args.matSortStart === 'desc' ? 'matSortStart="desc"' : '',
      args.matSortDisableClear === true ? 'matSortDisableClear' : '',
      args.matSortDisabled === true ? '[matSortDisabled]="true"' : '',
    ].filter(Boolean),
    header: [...classe(args.color), ...(args.arrowPosition === 'before' ? ['arrowPosition="before"'] : [])],
    column: { stock: args.stockDesactive === true ? ['disabled'] : [] },
  });
}

/**
 * Colonne et direction de départ, premier clic, retour à l'état non trié, désactivation, position de la flèche et couleur
 * en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    matSortActive: '',
    matSortDirection: '',
    matSortStart: 'asc',
    matSortDisableClear: false,
    matSortDisabled: false,
    arrowPosition: 'after',
    stockDesactive: false,
    color: 'default',
  } as PlaygroundArgs,
  argTypes: {
    matSortActive: {
      control: { type: 'inline-radio', labels: { '': 'aucune' } },
      options: ['', ...COLONNES],
      description: 'Colonne triée au départ',
      table: { category: '' },
    },
    matSortDirection: {
      control: { type: 'inline-radio', labels: { '': 'aucune' } },
      options: ['', 'asc', 'desc'],
      description: 'Direction de départ ; sans effet sans colonne triée',
      table: { category: '' },
    },
    matSortStart: { control: 'inline-radio', options: ['asc', 'desc'], description: 'Direction du premier clic', table: { category: '' } },
    matSortDisableClear: { control: 'boolean', description: 'Supprime le retour à l’état non trié', table: { category: '' } },
    matSortDisabled: { control: 'boolean', description: 'Désactive le tri de tout le tableau', table: { category: '' } },
    arrowPosition: { control: 'inline-radio', options: ['after', 'before'], description: 'Position de la flèche sur les en-têtes' },
    stockDesactive: { control: 'boolean', description: 'Désactive l’en-tête « Stock » seulement (attribut disabled)' },
    color: {
      control: 'select',
      options: COLORS,
      description: 'Classe de couleur de la flèche, posée sur chaque en-tête (default : flèche neutre, aucune classe)',
      table: { category: '' },
    },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => {
    const values = args as unknown as Partial<PlaygroundArgs>;
    return {
      props: { colonnes: COLONNES, ...etatTri('', triInitial(values)) },
      template: `<div style="width: 360px">${playgroundHtml(values)}</div>`,
    };
  },
});

// Lecture d'un tableau dans les `play` : rôles et ARIA seulement.
const entete = (table: HTMLElement, libelle: string) => within(table).getByRole('columnheader', { name: libelle });
const boutonEntete = (table: HTMLElement, libelle: string) => within(entete(table, libelle)).getByRole('button', { name: libelle });
const etats = (table: HTMLElement) => within(table).getAllByRole('columnheader').map((cellule) => cellule.getAttribute('aria-sort'));
/** Noms des produits, dans l'ordre affiché. */
const noms = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((ligne) => within(ligne).getAllByRole('cell')[0].textContent?.trim());

/** Attend les `aria-sort` des colonnes (Nom, Prix, Stock) et l'ordre des lignes. */
async function attendre(table: HTMLElement, ariaSort: string[], ordre: string[]): Promise<void> {
  await waitFor(() => expect(etats(table)).toEqual(ariaSort));
  await waitFor(() => expect(noms(table)).toEqual(ordre));
}

/** `mat-sort-header` lit `event.keyCode`, que `userEvent.keyboard` laisse à 0 : la touche est envoyée à l'élément qui a le focus. */
function appuyer(key: ' ' | 'Enter'): void {
  const [code, keyCode] = key === ' ' ? ['Space', 32] : ['Enter', 13];
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, code, keyCode, bubbles: true, cancelable: true }));
}

const ORDRE_ORIGINE = ['Clavier', 'Souris', 'Écran', 'Webcam'];
const PAR_NOM = ['Clavier', 'Écran', 'Souris', 'Webcam'];
const PAR_NOM_INVERSE = ['Webcam', 'Souris', 'Écran', 'Clavier'];
// Tri numérique : un tri alphabétique placerait 189 avant 24.5.
const PAR_PRIX = ['Souris', 'Clavier', 'Webcam', 'Écran'];
const PAR_PRIX_INVERSE = ['Écran', 'Webcam', 'Clavier', 'Souris'];

/** Section « En-têtes triables » du catalogue : tri par colonne, puis les options (tri de départ, flèche avant, colonne désactivée). */
export const Headers = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Tri par colonne -->
<table mat-table [dataSource]="lignes()" matSort (matSortChange)="tri.set($event)" aria-label="Produits triables">
  <ng-container matColumnDef="nom">
    <th mat-header-cell *matHeaderCellDef mat-sort-header>Nom</th>
    <td mat-cell *matCellDef="let produit">{{ produit.nom }}</td>
  </ng-container>
  <ng-container matColumnDef="prix">
    <th mat-header-cell *matHeaderCellDef mat-sort-header>Prix</th>
    <td mat-cell *matCellDef="let produit">{{ produit.prix }}</td>
  </ng-container>
  <ng-container matColumnDef="stock">
    <th mat-header-cell *matHeaderCellDef mat-sort-header>Stock</th>
    <td mat-cell *matCellDef="let produit">{{ produit.stock }}</td>
  </ng-container>
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>

<!-- Options -->
<table mat-table [dataSource]="lignes()"
  matSort matSortActive="prix" matSortDirection="desc" matSortDisableClear
  (matSortChange)="tri.set($event)" aria-label="Produits triables avec options">
  <ng-container matColumnDef="nom">
    <th mat-header-cell *matHeaderCellDef mat-sort-header arrowPosition="before">Nom</th>
    …
  </ng-container>
  <ng-container matColumnDef="stock">
    <th mat-header-cell *matHeaderCellDef mat-sort-header disabled>Stock</th>
    …
  </ng-container>
</table>`,
      },
    },
  },
  render: () => ({
    props: { colonnes: COLONNES, ...etatTri('Simple'), ...etatTri('Options', { active: 'prix', direction: 'desc' }) },
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <p style="margin: 0">Cliquer sur un en-tête pour trier la colonne.</p>
        <div><span style="display: block">Tri par colonne</span>${tableHtml({ label: 'Produits triables', suffix: 'Simple' })}</div>
        <div><span style="display: block">Options</span>${tableHtml({
          label: 'Produits triables avec options',
          sort: ['matSortActive="prix"', 'matSortDirection="desc"', 'matSortDisableClear'],
          column: { nom: ['arrowPosition="before"'], stock: ['disabled'] },
          suffix: 'Options',
        })}</div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const simple = canvas.getByRole('table', { name: 'Produits triables' });
    const options = canvas.getByRole('table', { name: 'Produits triables avec options' });

    // Clic : croissant, décroissant, puis retour à l'ordre d'origine ; les autres colonnes restent à `none`.
    await attendre(simple, ['none', 'none', 'none'], ORDRE_ORIGINE);
    await userEvent.click(boutonEntete(simple, 'Nom'));
    await attendre(simple, ['ascending', 'none', 'none'], PAR_NOM);
    await userEvent.click(boutonEntete(simple, 'Nom'));
    await attendre(simple, ['descending', 'none', 'none'], PAR_NOM_INVERSE);
    await userEvent.click(boutonEntete(simple, 'Nom'));
    await attendre(simple, ['none', 'none', 'none'], ORDRE_ORIGINE);

    // Clavier : Tab jusqu'au bouton de l'en-tête, puis Espace et Entrée.
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.tab();
    await expect(boutonEntete(simple, 'Nom')).toHaveFocus();
    appuyer(' ');
    await attendre(simple, ['ascending', 'none', 'none'], PAR_NOM);
    appuyer('Enter');
    await attendre(simple, ['descending', 'none', 'none'], PAR_NOM_INVERSE);
    appuyer(' ');
    await attendre(simple, ['none', 'none', 'none'], ORDRE_ORIGINE);

    await userEvent.click(boutonEntete(simple, 'Prix'));
    await attendre(simple, ['none', 'ascending', 'none'], PAR_PRIX);

    // Options : « Prix » décroissant au départ ; avec matSortDisableClear, jamais de retour à `none`.
    await attendre(options, ['none', 'descending', 'none'], PAR_PRIX_INVERSE);
    await userEvent.click(boutonEntete(options, 'Prix'));
    await attendre(options, ['none', 'ascending', 'none'], PAR_PRIX);
    await userEvent.click(boutonEntete(options, 'Prix'));
    await attendre(options, ['none', 'descending', 'none'], PAR_PRIX_INVERSE);
    await userEvent.click(boutonEntete(options, 'Prix'));
    await attendre(options, ['none', 'ascending', 'none'], PAR_PRIX);

    // En-tête « Stock » désactivé : pas de bouton, pas de focus, clic sans effet.
    const stock = entete(options, 'Stock');
    await expect(within(stock).queryByRole('button')).toBeNull();
    await expect(stock.querySelector('[tabindex]')).toBeNull();
    boutonEntete(options, 'Prix').focus();
    await userEvent.tab();
    await expect(stock.contains(document.activeElement)).toBe(false);
    await userEvent.click(stock);
    await attendre(options, ['none', 'ascending', 'none'], PAR_PRIX);
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/** Section « Comportements globaux » du catalogue : premier clic décroissant et tri désactivé sur tout le tableau. */
export const Behaviors = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Premier clic décroissant -->
<table mat-table [dataSource]="lignes()" matSort matSortStart="desc" (matSortChange)="tri.set($event)" aria-label="Produits, premier tri décroissant">
  <!-- colonnes avec mat-sort-header -->
</table>

<!-- Tri désactivé -->
<table mat-table [dataSource]="lignes()" matSort [matSortDisabled]="true" aria-label="Produits, tri désactivé">
  <!-- colonnes avec mat-sort-header : aucune ne trie -->
</table>`,
      },
    },
  },
  render: () => ({
    props: { colonnes: COLONNES, ...etatTri('Decroissant'), ...etatTri('Inactif') },
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div><span style="display: block">Premier clic décroissant</span>${tableHtml({
          label: 'Produits, premier tri décroissant',
          sort: ['matSortStart="desc"'],
          suffix: 'Decroissant',
        })}</div>
        <div><span style="display: block">Tri désactivé</span>${tableHtml({
          label: 'Produits, tri désactivé',
          sort: ['[matSortDisabled]="true"'],
          suffix: 'Inactif',
        })}</div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const decroissant = canvas.getByRole('table', { name: 'Produits, premier tri décroissant' });
    const inactif = canvas.getByRole('table', { name: 'Produits, tri désactivé' });

    await userEvent.click(boutonEntete(decroissant, 'Nom'));
    await attendre(decroissant, ['descending', 'none', 'none'], PAR_NOM_INVERSE);

    await expect(within(inactif).queryAllByRole('button')).toHaveLength(0);
    await expect(inactif.querySelectorAll('[tabindex]')).toHaveLength(0);
    // Tab depuis le dernier en-tête du tableau précédent : le focus n'entre pas dans le tableau désactivé.
    boutonEntete(decroissant, 'Stock').focus();
    await userEvent.tab();
    await expect(inactif.contains(document.activeElement)).toBe(false);
    for (const libelle of Object.values(LIBELLES)) {
      await userEvent.click(entete(inactif, libelle));
    }
    await attendre(inactif, ['none', 'none', 'none'], ORDRE_ORIGINE);
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/**
 * Les 7 couleurs et le défaut neutre (sans classe), chaque tableau trié sur « Prix » en croissant : la flèche y reste visible.
 * La classe se pose sur chaque en-tête, jamais sur le tableau ; seule la flèche change de couleur.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- La classe se pose sur chaque <th mat-sort-header> du tableau, jamais sur le <table>. -->
<th mat-header-cell *matHeaderCellDef mat-sort-header>Prix</th>
<th mat-header-cell *matHeaderCellDef mat-sort-header class="primary">Prix</th>
<th mat-header-cell *matHeaderCellDef mat-sort-header class="secondary">Prix</th>
<th mat-header-cell *matHeaderCellDef mat-sort-header class="tertiary">Prix</th>
<th mat-header-cell *matHeaderCellDef mat-sort-header class="error">Prix</th>
<th mat-header-cell *matHeaderCellDef mat-sort-header class="success">Prix</th>
<th mat-header-cell *matHeaderCellDef mat-sort-header class="info">Prix</th>
<th mat-header-cell *matHeaderCellDef mat-sort-header class="warning">Prix</th>`,
      },
    },
  },
  render: () => ({
    props: Object.assign({ colonnes: COLONNES }, ...COLORS.map((color) => etatTri(`_${color}`, { active: 'prix', direction: 'asc' }))),
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        ${COLORS.map(
          (color) =>
            `<div><span style="display: block">${color}</span>${tableHtml({
              label: `Produits, flèche ${color}`,
              sort: ['matSortActive="prix"', 'matSortDirection="asc"'],
              header: classe(color),
              suffix: `_${color}`,
            })}</div>`,
        ).join('\n')}
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('table')).toHaveLength(COLORS.length);
    for (const color of COLORS) {
      const table = canvas.getByRole('table', { name: `Produits, flèche ${color}` });
      await attendre(table, ['none', 'ascending', 'none'], PAR_PRIX);
      // La classe est sur les trois en-têtes, pas sur le tableau ; `default` n'en pose aucune.
      for (const cible of COLORS.filter((candidate) => candidate !== 'default')) {
        await expect(table).not.toHaveClass(cible);
        for (const cellule of within(table).getAllByRole('columnheader')) {
          await expect(cellule.classList.contains(cible)).toBe(cible === color);
        }
      }
    }
  },
});
