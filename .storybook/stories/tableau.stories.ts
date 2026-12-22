import { SelectionModel } from '@angular/cdk/collections';
import { CurrencyPipe, registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { LOCALE_ID } from '@angular/core';
import { MatCheckbox } from '@angular/material/checkbox';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatFooterCell,
  MatFooterCellDef,
  MatFooterRow,
  MatFooterRowDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatNoDataRow,
  MatRow,
  MatRowDef,
  MatTable,
  MatTextColumn,
} from '@angular/material/table';
import { applicationConfig, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import preview from '../preview';

/**
 * Tableau (`mat-table`) : mêmes exemples et mêmes données que la page `/composants/tableau` du catalogue (sections « Tableaux » et
 * « Autres variantes »). Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/table.scss`), sur `table[mat-table]`, thèmes du design system uniquement. Le défaut de Material est
 * neutre (fond `surface`, texte `on-surface`) : il reste sans classe (valeur `default`). La classe colore le fond du tableau et le
 * texte de l'en-tête, des lignes et du pied ; les séparateurs gardent le contour du thème. Sous une palette Material (`azur`…), le
 * tableau garde le rendu du thème, et la classe `width-640` (première colonne figée) n'a pas d'effet non plus.
 * Le tableau est un `<table>` natif sans nom par défaut : chaque exemple écrit un `aria-label`. Les régions défilantes sont des
 * `role="region"` nommées qui prennent le focus, pour défiler au clavier.
 * Les prix sont au format français : la meta déclare `LOCALE_ID` à `fr`, comme l'application (`src/app/app.config.ts`).
 */
registerLocaleData(localeFr);

const meta = preview.meta({
  title: 'Données/Tableau',
  component: MatTable,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    applicationConfig({ providers: [{ provide: LOCALE_ID, useValue: 'fr' }] }),
    moduleMetadata({
      imports: [
        CurrencyPipe,
        MatCell,
        MatCellDef,
        MatCheckbox,
        MatColumnDef,
        MatFooterCell,
        MatFooterCellDef,
        MatFooterRow,
        MatFooterRowDef,
        MatHeaderCell,
        MatHeaderCellDef,
        MatHeaderRow,
        MatHeaderRowDef,
        MatNoDataRow,
        MatRow,
        MatRowDef,
        MatTable,
        MatTextColumn,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatTable.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['donnees', 'lignePied', 'enteteFige', 'ariaLabel', 'color'] } },
});

// `default` n'écrit aucune classe : le défaut de Material est un tableau neutre.
const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const DONNEES = ['produits', 'vide'] as const;

const DEFAULT_LABEL = 'Produits';

interface Produit {
  reference: string;
  nom: string;
  prix: number;
}

// Données de la page du catalogue : garder alignées sur `tableau.page.ts`.
const PRODUITS: Produit[] = [
  { reference: 'P-001', nom: 'Clavier', prix: 49.9 },
  { reference: 'P-002', nom: 'Souris', prix: 24.5 },
  { reference: 'P-003', nom: 'Écran', prix: 189 },
  { reference: 'P-004', nom: 'Webcam', prix: 59.99 },
];
const TOTAL = PRODUITS.reduce((somme, produit) => somme + produit.prix, 0);
const COLONNES = ['reference', 'nom', 'prix'];
const COLONNES_SELECTION = ['selection', 'nom', 'prix'];
const COLONNES_TEXTE = ['reference', 'nom'];
const COLONNES_SUPP = ['categorie', 'stock', 'fournisseur'];
const COLONNES_LARGES = [...COLONNES, ...COLONNES_SUPP];

/**
 * Styles propres aux exemples, repris de la page du catalogue : texte « Aucune donnée » (qui suit la couleur de texte des lignes
 * quand le tableau en a une), ligne sélectionnée, colonne figée et texte réservé aux lecteurs d'écran.
 */
const DEMO_STYLES = `
  .vide {
    padding: 16px;
    text-align: center;
    color: var(--mat-table-row-item-label-text-color, var(--mat-sys-on-surface-variant));
  }
  .selectionnee {
    background: var(--mat-sys-secondary-container);
  }
  th.colonne-figee,
  td.colonne-figee {
    background: var(--mat-sys-surface);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
`;

interface PlaygroundArgs {
  donnees: (typeof DONNEES)[number];
  lignePied: boolean;
  enteteFige: boolean;
  ariaLabel: string;
  color: (typeof COLORS)[number];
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

/** Les trois colonnes de l'exemple « Simple » ; avec `pied`, chacune porte aussi sa cellule de pied. */
function colonnesHtml(pied: boolean): string {
  return [
    { nom: 'reference', entete: 'Référence', cellule: '{{ produit.reference }}', total: 'Total' },
    { nom: 'nom', entete: 'Nom', cellule: '{{ produit.nom }}', total: '' },
    { nom: 'prix', entete: 'Prix', cellule: "{{ produit.prix | currency: 'EUR' }}", total: "{{ total | currency: 'EUR' }}" },
  ]
    .map(({ nom, entete, cellule, total }) =>
      [
        `  <ng-container matColumnDef="${nom}">`,
        `    <th mat-header-cell *matHeaderCellDef>${entete}</th>`,
        `    <td mat-cell *matCellDef="let produit">${cellule}</td>`,
        pied ? `    <td mat-footer-cell *matFooterCellDef>${total}</td>` : '',
        '  </ng-container>',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');
}

/** Région défilante de 140 px de haut, comme au catalogue, qui prend le focus pour défiler au clavier. */
function defilement(tableau: string): string {
  const lignes = tableau.replace(/^/gm, '  ');
  return `<div style="max-height: 140px; overflow: auto" tabindex="0" role="region" aria-label="Tableau défilant">\n${lignes}\n</div>`;
}

/**
 * HTML du tableau, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `default` n'écrit aucune classe ; `vide` écrit la ligne « Aucune donnée » ; `enteteFige` entoure le tableau d'une région défilante.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { donnees, lignePied, enteteFige, ariaLabel, color } = args;
  const pied = lignePied === true;
  const vide = donnees === 'vide';
  const label = typeof ariaLabel === 'string' ? ariaLabel.trim() : '';
  const attributes = [
    'mat-table',
    COLORS.some((candidate) => candidate === color) && color !== 'default' ? `class="${color}"` : '',
    `[dataSource]="${vide ? '[]' : 'produits'}"`,
    `aria-label="${escapeAttribute(label || DEFAULT_LABEL)}"`,
  ].filter(Boolean);
  const tableau = [
    `<table ${attributes.join(' ')}>`,
    colonnesHtml(pied),
    `  <tr mat-header-row *matHeaderRowDef="colonnes${enteteFige === true ? '; sticky: true' : ''}"></tr>`,
    '  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>',
    pied ? '  <tr mat-footer-row *matFooterRowDef="colonnes"></tr>' : '',
    vide ? '  <tr *matNoDataRow>\n    <td class="vide" [attr.colspan]="colonnes.length">Aucune donnée</td>\n  </tr>' : '',
    '</table>',
  ]
    .filter(Boolean)
    .join('\n');
  return enteteFige === true ? defilement(tableau) : tableau;
}

/** Libellé visible au-dessus d'un exemple, absent du code d'intégration. */
function exemple(libelle: string, html: string): string {
  return `<div><span style="display: block">${libelle}</span>${html}</div>`;
}

/** Texte d'un élément, espaces insécables (format français des prix) ramenées à des espaces simples. */
function texte(element: Element): string {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Textes des cellules de chaque ligne du tableau, en-tête compris. */
function lignes(tableau: HTMLElement): string[][] {
  return within(tableau)
    .getAllByRole('row')
    .map((ligne) => Array.from(ligne.children, texte));
}

/** Le focus arrive sur la région au Tab depuis le début de la story. */
async function expectFocusAuTab(region: HTMLElement): Promise<void> {
  await expect(region).toHaveAttribute('tabindex', '0');
  (document.activeElement as HTMLElement | null)?.blur();
  await userEvent.tab();
  await expect(region).toHaveFocus();
  region.blur();
}

/**
 * Données, ligne de pied, en-tête figé, nom accessible et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la
 * page Docs. Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: { donnees: 'produits', lignePied: false, enteteFige: false, ariaLabel: DEFAULT_LABEL, color: 'default' } as PlaygroundArgs,
  argTypes: {
    donnees: { control: 'inline-radio', options: DONNEES, description: 'Données : les quatre produits, ou aucune ligne (matNoDataRow)' },
    lignePied: { control: 'boolean', description: 'Ajoute mat-footer-row avec le total des prix' },
    enteteFige: { control: 'boolean', description: 'En-tête figé (sticky) dans une région défilante de 140 px' },
    ariaLabel: { control: 'text', description: 'Nom accessible du tableau (vide : « Produits »)' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : aucune)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({
    props: { produits: PRODUITS, colonnes: COLONNES, total: (args as unknown as PlaygroundArgs).donnees === 'vide' ? 0 : TOTAL },
    template: `<div style="width: 360px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>`,
    styles: [DEMO_STYLES],
  }),
});

/** Section « Tableaux » du catalogue : simple, avec ligne de pied, en-tête figé et avec sélection. */
export const Tables = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<table mat-table [dataSource]="produits" aria-label="Produits">
  <ng-container matColumnDef="reference">
    <th mat-header-cell *matHeaderCellDef>Référence</th>
    <td mat-cell *matCellDef="let produit">{{ produit.reference }}</td>
  </ng-container>
  <ng-container matColumnDef="nom">
    <th mat-header-cell *matHeaderCellDef>Nom</th>
    <td mat-cell *matCellDef="let produit">{{ produit.nom }}</td>
  </ng-container>
  <ng-container matColumnDef="prix">
    <th mat-header-cell *matHeaderCellDef>Prix</th>
    <td mat-cell *matCellDef="let produit">{{ produit.prix | currency: 'EUR' }}</td>
  </ng-container>
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>

<!-- Avec ligne de pied -->
<table mat-table [dataSource]="produits" aria-label="Produits avec total">
  <!-- colonnes -->
  <ng-container matColumnDef="prix">
    <th mat-header-cell *matHeaderCellDef>Prix</th>
    <td mat-cell *matCellDef="let produit">{{ produit.prix | currency: 'EUR' }}</td>
    <td mat-footer-cell *matFooterCellDef>{{ total | currency: 'EUR' }}</td>
  </ng-container>
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
  <tr mat-footer-row *matFooterRowDef="colonnes"></tr>
</table>

<!-- En-tête figé -->
<div style="max-height: 140px; overflow: auto" tabindex="0" role="region" aria-label="Tableau défilant">
  <table mat-table [dataSource]="produits" aria-label="Produits (défilement)">
    <!-- colonnes -->
    <tr mat-header-row *matHeaderRowDef="colonnes; sticky: true"></tr>
    <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
  </table>
</div>

<!-- Avec sélection -->
<table mat-table [dataSource]="produits" aria-label="Produits sélectionnables">
  <ng-container matColumnDef="selection">
    <th mat-header-cell *matHeaderCellDef><span class="sr-only">Sélection</span></th>
    <td mat-cell *matCellDef="let produit">
      <mat-checkbox
        [aria-label]="'Sélectionner ' + produit.nom"
        (change)="selection.toggle(produit)"
        [checked]="selection.isSelected(produit)"
      />
    </td>
  </ng-container>
  <!-- autres colonnes -->
  <tr mat-header-row *matHeaderRowDef="colonnesSelection"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnesSelection"></tr>
</table>`,
      },
    },
  },
  render: () => ({
    props: {
      produits: PRODUITS,
      colonnes: COLONNES,
      colonnesSelection: COLONNES_SELECTION,
      total: TOTAL,
      // Créé à chaque rendu : seule « Souris » est sélectionnée au départ, comme sur la page.
      selection: new SelectionModel<Produit>(true, [PRODUITS[1]]),
    },
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        ${exemple('Simple', playgroundHtml({}))}
        ${exemple('Avec ligne de pied', playgroundHtml({ lignePied: true, ariaLabel: 'Produits avec total' }))}
        ${exemple('En-tête figé', playgroundHtml({ enteteFige: true, ariaLabel: 'Produits (défilement)' }))}
        ${exemple(
          'Avec sélection',
          `<table mat-table [dataSource]="produits" aria-label="Produits sélectionnables">
            <ng-container matColumnDef="selection">
              <th mat-header-cell *matHeaderCellDef><span class="sr-only">Sélection</span></th>
              <td mat-cell *matCellDef="let produit">
                <mat-checkbox
                  [aria-label]="'Sélectionner ' + produit.nom"
                  (change)="selection.toggle(produit)"
                  [checked]="selection.isSelected(produit)"
                />
              </td>
            </ng-container>
            <ng-container matColumnDef="nom">
              <th mat-header-cell *matHeaderCellDef>Nom</th>
              <td mat-cell *matCellDef="let produit">{{ produit.nom }}</td>
            </ng-container>
            <ng-container matColumnDef="prix">
              <th mat-header-cell *matHeaderCellDef>Prix</th>
              <td mat-cell *matCellDef="let produit">{{ produit.prix | currency: 'EUR' }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="colonnesSelection"></tr>
            <tr mat-row *matRowDef="let row; columns: colonnesSelection" [class.selectionnee]="selection.isSelected(row)"></tr>
          </table>`,
        )}
      </div>
    `,
    styles: [DEMO_STYLES],
  }),
  play: async ({ canvas, userEvent }) => {
    const simple = canvas.getByRole('table', { name: 'Produits' });
    const entetes = within(simple).getAllByRole('columnheader');
    await expect(entetes.map(texte)).toEqual(['Référence', 'Nom', 'Prix']);
    await expect(lignes(simple)).toEqual([
      ['Référence', 'Nom', 'Prix'],
      ['P-001', 'Clavier', '49,90 €'],
      ['P-002', 'Souris', '24,50 €'],
      ['P-003', 'Écran', '189,00 €'],
      ['P-004', 'Webcam', '59,99 €'],
    ]);

    const avecPied = lignes(canvas.getByRole('table', { name: 'Produits avec total' }));
    await expect(avecPied).toHaveLength(6);
    await expect(avecPied.at(-1)).toEqual(['Total', '', '323,39 €']);

    const selection = canvas.getByRole('table', { name: 'Produits sélectionnables' });
    const caseDe = (nom: string) => within(selection).getByRole('checkbox', { name: `Sélectionner ${nom}` });
    const [clavier, souris, ecran, webcam] = ['Clavier', 'Souris', 'Écran', 'Webcam'].map(caseDe);
    const expectCochees = async (attendu: boolean[]) => {
      for (const [index, caseACocher] of [clavier, souris, ecran, webcam].entries()) {
        if (attendu[index]) await expect(caseACocher).toBeChecked();
        else await expect(caseACocher).not.toBeChecked();
      }
    };
    await expectCochees([false, true, false, false]);
    await userEvent.click(clavier);
    await expectCochees([true, true, false, false]);
    clavier.focus();
    await userEvent.keyboard(' ');
    await expectCochees([false, true, false, false]);
    clavier.blur();

    // En dernier : la région est le premier élément focalisable de la story.
    await expectFocusAuTab(canvas.getByRole('region', { name: 'Tableau défilant' }));
  },
});

/** Section « Autres variantes » du catalogue : aucune donnée, colonnes de texte simples et première colonne figée. */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Aucune donnée -->
<table mat-table [dataSource]="[]" aria-label="Tableau vide">
  <!-- colonnes -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
  <tr *matNoDataRow>
    <td [attr.colspan]="colonnes.length">Aucune donnée</td>
  </tr>
</table>

<!-- Colonnes de texte simples -->
<table mat-table [dataSource]="produits" aria-label="Produits (colonnes de texte)">
  <mat-text-column name="reference" headerText="Référence" />
  <mat-text-column name="nom" headerText="Nom" />
  <tr mat-header-row *matHeaderRowDef="['reference', 'nom']"></tr>
  <tr mat-row *matRowDef="let row; columns: ['reference', 'nom']"></tr>
</table>

<!-- Première colonne figée -->
<div style="overflow: auto" tabindex="0" role="region" aria-label="Tableau large défilant">
  <table mat-table class="width-640" [dataSource]="produits" aria-label="Produits (colonne figée)">
    <ng-container matColumnDef="reference" [sticky]="true">
      <th mat-header-cell *matHeaderCellDef>Référence</th>
      <td mat-cell *matCellDef="let produit">{{ produit.reference }}</td>
    </ng-container>
    <!-- autres colonnes -->
    <tr mat-header-row *matHeaderRowDef="colonnesLarges"></tr>
    <tr mat-row *matRowDef="let row; columns: colonnesLarges"></tr>
  </table>
</div>`,
      },
    },
  },
  render: () => ({
    props: {
      produits: PRODUITS,
      colonnes: COLONNES,
      colonnesTexte: COLONNES_TEXTE,
      colonnesSupp: COLONNES_SUPP,
      colonnesLarges: COLONNES_LARGES,
    },
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; width: 360px">
        ${exemple('Aucune donnée', playgroundHtml({ donnees: 'vide', ariaLabel: 'Tableau vide' }))}
        ${exemple(
          'Colonnes de texte simples',
          `<table mat-table [dataSource]="produits" aria-label="Produits (colonnes de texte)">
            <mat-text-column name="reference" headerText="Référence" />
            <mat-text-column name="nom" headerText="Nom" />
            <tr mat-header-row *matHeaderRowDef="colonnesTexte"></tr>
            <tr mat-row *matRowDef="let row; columns: colonnesTexte"></tr>
          </table>`,
        )}
        ${exemple(
          'Première colonne figée',
          `<div style="overflow: auto" tabindex="0" role="region" aria-label="Tableau large défilant">
            <table mat-table class="width-640" [dataSource]="produits" aria-label="Produits (colonne figée)">
              <ng-container matColumnDef="reference" [sticky]="true">
                <th mat-header-cell *matHeaderCellDef class="colonne-figee">Référence</th>
                <td mat-cell *matCellDef="let produit" class="colonne-figee">{{ produit.reference }}</td>
              </ng-container>
              <ng-container matColumnDef="nom">
                <th mat-header-cell *matHeaderCellDef>Nom</th>
                <td mat-cell *matCellDef="let produit">{{ produit.nom }}</td>
              </ng-container>
              <ng-container matColumnDef="prix">
                <th mat-header-cell *matHeaderCellDef>Prix</th>
                <td mat-cell *matCellDef="let produit">{{ produit.prix | currency: 'EUR' }}</td>
              </ng-container>
              @for (colonne of colonnesSupp; track colonne) {
                <ng-container [matColumnDef]="colonne">
                  <th mat-header-cell *matHeaderCellDef>{{ colonne }}</th>
                  <td mat-cell *matCellDef="let produit">{{ colonne }} {{ produit.reference }}</td>
                </ng-container>
              }
              <tr mat-header-row *matHeaderRowDef="colonnesLarges"></tr>
              <tr mat-row *matRowDef="let row; columns: colonnesLarges"></tr>
            </table>
          </div>`,
        )}
      </div>
    `,
    styles: [DEMO_STYLES],
  }),
  play: async ({ canvas }) => {
    const vide = canvas.getByRole('table', { name: 'Tableau vide' });
    await expect(lignes(vide)).toEqual([['Référence', 'Nom', 'Prix'], ['Aucune donnée']]);
    await expect(within(vide).getByText('Aucune donnée')).toHaveAttribute('colspan', '3');

    const colonnesTexte = canvas.getByRole('table', { name: 'Produits (colonnes de texte)' });
    await expect(within(colonnesTexte).getAllByRole('columnheader').map(texte)).toEqual(['Référence', 'Nom']);
    await expect(lignes(colonnesTexte).at(-1)).toEqual(['P-004', 'Webcam']);

    const figee = canvas.getByRole('table', { name: 'Produits (colonne figée)' });
    await expect(within(figee).getAllByRole('columnheader')).toHaveLength(6);
    await expect(lignes(figee)[1]).toEqual(['P-001', 'Clavier', '49,90 €', 'categorie P-001', 'stock P-001', 'fournisseur P-001']);

    await expectFocusAuTab(canvas.getByRole('region', { name: 'Tableau large défilant' }));
  },
});

/** Les 7 couleurs et le défaut neutre, sur l'exemple « Simple » : la première ligne (default) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<table mat-table [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>
<table mat-table class="primary" [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>
<table mat-table class="secondary" [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>
<table mat-table class="tertiary" [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>
<table mat-table class="error" [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>
<table mat-table class="success" [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>
<table mat-table class="info" [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>
<table mat-table class="warning" [dataSource]="produits" aria-label="Produits">
  <!-- colonnes : référence, nom, prix -->
  <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
  <tr mat-row *matRowDef="let row; columns: colonnes"></tr>
</table>`,
      },
    },
  },
  render: () => ({
    props: { produits: PRODUITS, colonnes: COLONNES },
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        ${COLORS.map((color) => exemple(color, playgroundHtml({ color }))).join('')}
      </div>
    `,
  }),
});
