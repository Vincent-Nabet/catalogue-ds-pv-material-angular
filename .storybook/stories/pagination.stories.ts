import { Injectable } from '@angular/core';
import { applicationConfig, moduleMetadata } from '@storybook/angular-vite';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../preview';

/** Libellés français du paginateur : garder aligné sur `PaginatorIntlFr` de `src/app/core/i18n/intl-fr.ts` (rien n'est importé de `src/app/`). */
@Injectable()
class PaginatorIntlFr extends MatPaginatorIntl {
  override itemsPerPageLabel = 'Éléments par page :';
  override nextPageLabel = 'Page suivante';
  override previousPageLabel = 'Page précédente';
  override firstPageLabel = 'Première page';
  override lastPageLabel = 'Dernière page';
  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0 || pageSize === 0) {
      return `0 sur ${length}`;
    }
    const start = page * pageSize;
    const end = start < length ? Math.min(start + pageSize, length) : start + pageSize;
    return `${start + 1} – ${end} sur ${length}`;
  };
}

/**
 * Pagination (`mat-paginator`) : mêmes exemples que la page `/composants/pagination` du catalogue.
 * L'application fournit les libellés français avec une sous-classe de `MatPaginatorIntl`
 * (`{ provide: MatPaginatorIntl, useClass: … }`) ; sans elle, ils sont en anglais.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/paginator.scss`), sur les thèmes du design system uniquement. Le défaut de Material est
 * neutre (fond `surface`) : valeur `default`, aucune classe. La liste des tailles de page s'ouvre dans une surcouche, hors
 * du composant : elle garde les couleurs du thème.
 * Le paginateur n'a aucun nom par défaut : chaque exemple écrit un `aria-label`.
 */
const meta = preview.meta({
  title: 'Données/Pagination',
  component: MatPaginator,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    applicationConfig({ providers: [{ provide: MatPaginatorIntl, useClass: PaginatorIntlFr }] }),
    moduleMetadata({ imports: [MatPaginator] }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatPaginator.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'padded',
    controls: {
      include: ['length', 'pageSize', 'pageSizeOptions', 'pageIndex', 'showFirstLastButtons', 'hidePageSize', 'disabled', 'disableOptionCentering', 'ariaLabel', 'color'],
    },
  },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const SIZE_OPTIONS = ['aucune', '5, 10, 25', '10, 50, 100'] as const;

const DEFAULT_LENGTH = 100;
const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_LABEL = 'Pagination';

interface PlaygroundArgs {
  length: number;
  pageSize: number;
  pageSizeOptions: (typeof SIZE_OPTIONS)[number];
  pageIndex: number;
  showFirstLastButtons: boolean;
  hidePageSize: boolean;
  disabled: boolean;
  disableOptionCentering: boolean;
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

/** Nombre écrit dans le code : entier au moins égal à `min` ; un contrôle vide ou hors bornes vaut le défaut. */
function integer(value: unknown, fallback: number, min: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min ? Math.floor(value) : fallback;
}

/**
 * HTML du paginateur, sur une ligne : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut,
 * et une valeur par défaut de Material n'est pas écrite.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { color, ariaLabel } = args;
  const options = SIZE_OPTIONS.find((candidate) => candidate === args.pageSizeOptions) ?? '5, 10, 25';
  const pageIndex = integer(args.pageIndex, 0, 0);
  const label = typeof ariaLabel === 'string' ? ariaLabel.trim() : '';
  const attributes = [
    COLORS.some((candidate) => candidate === color) && color !== 'default' ? `class="${color}"` : '',
    `[length]="${integer(args.length, DEFAULT_LENGTH, 0)}"`,
    `[pageSize]="${integer(args.pageSize, DEFAULT_PAGE_SIZE, 1)}"`,
    options === 'aucune' ? '' : `[pageSizeOptions]="[${options}]"`,
    pageIndex > 0 ? `[pageIndex]="${pageIndex}"` : '',
    args.showFirstLastButtons === true ? 'showFirstLastButtons' : '',
    args.hidePageSize === true ? 'hidePageSize' : '',
    args.disabled === true ? 'disabled' : '',
    args.disableOptionCentering === true ? '[selectConfig]="{ disableOptionCentering: true }"' : '',
    `aria-label="${escapeAttribute(label || DEFAULT_LABEL)}"`,
  ].filter(Boolean);
  return `<mat-paginator ${attributes.join(' ')} />`;
}

/** Libellé de plage d'un paginateur, comparé en entier (« 1 – 10 sur 100 » ne doit pas accepter « 11 – 10 sur 100 »). */
function range(text: string): RegExp {
  return new RegExp(`^${text}$`);
}

/** Échap, lu par Material dans `keyCode` (`userEvent` reste sans effet). */
function pressEscape(): void {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
}

/** Options de la liste des tailles ouverte, cherchées dans le document (surcouche, hors du canvas). */
async function openOptions(): Promise<HTMLElement[]> {
  const listbox = await within(document.body).findByRole('listbox');
  return within(listbox).getAllByRole('option');
}

/** Attend le retrait de la liste, sinon la requête suivante trouve l'ancienne. */
async function closed(): Promise<void> {
  await waitFor(() => expect(within(document.body).queryByRole('listbox')).toBeNull());
}

/**
 * Nombre d'éléments, tailles de page, page de départ, boutons d'extrémité, désactivation, nom accessible et couleur en
 * contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * Avec `aucune` liste de tailles, la taille s'affiche seule. Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    length: DEFAULT_LENGTH,
    pageSize: DEFAULT_PAGE_SIZE,
    pageSizeOptions: '5, 10, 25',
    pageIndex: 0,
    showFirstLastButtons: false,
    hidePageSize: false,
    disabled: false,
    disableOptionCentering: false,
    ariaLabel: DEFAULT_LABEL,
    color: 'default',
  } as PlaygroundArgs,
  argTypes: {
    length: { control: { type: 'number', min: 0 }, description: 'Nombre total d’éléments', table: { category: '' } },
    pageSize: { control: { type: 'number', min: 1 }, description: 'Taille de page au départ', table: { category: '' } },
    pageSizeOptions: {
      control: 'inline-radio',
      options: SIZE_OPTIONS,
      description: 'Tailles proposées (aucune : la taille s’affiche seule)',
      table: { category: '' },
    },
    pageIndex: { control: { type: 'number', min: 0 }, description: 'Page affichée au départ, à partir de 0', table: { category: '' } },
    showFirstLastButtons: { control: 'boolean', description: 'Boutons « Première page » et « Dernière page »', table: { category: '' } },
    hidePageSize: { control: 'boolean', description: 'Masque le choix de la taille de page', table: { category: '' } },
    disabled: { control: 'boolean', description: 'Désactive tout le paginateur', table: { category: '' } },
    disableOptionCentering: {
      control: 'boolean',
      description: 'Liste des tailles sous le champ (selectConfig)',
      table: { category: '' },
    },
    ariaLabel: { control: 'text', description: 'Nom accessible (vide : « Pagination »)' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : neutre, aucune classe)', table: { category: '' } },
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

/** Section « Paginateurs » du catalogue : simple, première et dernière page, sans choix de taille et page initiale. */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination simple" />

<!-- Première et dernière page -->
<mat-paginator [length]="100" [pageSize]="10" showFirstLastButtons aria-label="Pagination avec extrémités" />

<!-- Sans choix de taille -->
<mat-paginator [length]="100" [pageSize]="10" hidePageSize aria-label="Pagination sans taille" />

<!-- Page initiale -->
<mat-paginator [length]="100" [pageSize]="10" [pageIndex]="3" aria-label="Pagination page 4" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px">
        <div><span style="display: block">Simple</span><mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination simple" /></div>
        <div><span style="display: block">Première et dernière page</span><mat-paginator [length]="100" [pageSize]="10" showFirstLastButtons aria-label="Pagination avec extrémités" /></div>
        <div><span style="display: block">Sans choix de taille</span><mat-paginator [length]="100" [pageSize]="10" hidePageSize aria-label="Pagination sans taille" /></div>
        <div><span style="display: block">Page initiale</span><mat-paginator [length]="100" [pageSize]="10" [pageIndex]="3" aria-label="Pagination page 4" /></div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Simple : changer de page, puis de taille.
    const simple = within(canvas.getByRole('group', { name: 'Pagination simple' }));
    const status = simple.getByRole('status');
    const previous = simple.getByRole('button', { name: 'Page précédente' });
    const next = simple.getByRole('button', { name: 'Page suivante' });
    await expect(status).toHaveTextContent(range('1 – 10 sur 100'));
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    await expect(previous).toHaveAttribute('tabindex', '-1');
    await userEvent.click(next);
    await expect(status).toHaveTextContent(range('11 – 20 sur 100'));
    await expect(previous).not.toHaveAttribute('aria-disabled');
    await userEvent.click(previous);
    await expect(status).toHaveTextContent(range('1 – 10 sur 100'));

    const select = simple.getByRole('combobox', { name: 'Éléments par page :' });
    await userEvent.click(select);
    const options = await openOptions();
    await expect(options.map((option) => option.textContent?.trim())).toEqual(['5', '10', '25']);
    await userEvent.click(options[2]);
    await closed();
    await expect(status).toHaveTextContent(range('1 – 25 sur 100'));
    // Échap referme la liste sans changer la taille.
    await userEvent.click(select);
    await openOptions();
    pressEscape();
    await closed();
    await expect(status).toHaveTextContent(range('1 – 25 sur 100'));
    // Retour à la taille de départ.
    await userEvent.click(select);
    await userEvent.click((await openOptions())[1]);
    await closed();
    await expect(status).toHaveTextContent(range('1 – 10 sur 100'));

    // Première et dernière page.
    const ends = within(canvas.getByRole('group', { name: 'Pagination avec extrémités' }));
    const first = ends.getByRole('button', { name: 'Première page' });
    const last = ends.getByRole('button', { name: 'Dernière page' });
    await userEvent.click(last);
    await expect(ends.getByRole('status')).toHaveTextContent(range('91 – 100 sur 100'));
    await expect(last).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(first);
    await expect(ends.getByRole('status')).toHaveTextContent(range('1 – 10 sur 100'));
    await expect(first).toHaveAttribute('aria-disabled', 'true');

    // Sans choix de taille.
    const bare = within(canvas.getByRole('group', { name: 'Pagination sans taille' }));
    await expect(bare.queryByRole('combobox')).toBeNull();
    await expect(bare.queryByText('Éléments par page :')).toBeNull();

    // Page initiale.
    const initial = within(canvas.getByRole('group', { name: 'Pagination page 4' }));
    await expect(initial.getByRole('status')).toHaveTextContent(range('31 – 40 sur 100'));
    await expect(initial.getByRole('button', { name: 'Page précédente' })).not.toHaveAttribute('aria-disabled');
    await expect(initial.getByRole('button', { name: 'Page suivante' })).not.toHaveAttribute('aria-disabled');

    // Aucun bouton ne garde le focus ni son infobulle.
    await userEvent.unhover(first);
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/**
 * Section « État et libellés » du catalogue : paginateur désactivé. Liste de tailles en plus de la page, pour montrer aussi
 * le champ de taille désactivé.
 */
export const Disabled = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" disabled aria-label="Pagination désactivée" />`,
      },
    },
  },
  render: () => ({
    template: `<mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" disabled aria-label="Pagination désactivée" />`,
  }),
  play: async ({ canvas, userEvent }) => {
    const group = canvas.getByRole('group', { name: 'Pagination désactivée' });
    const paginator = within(group);
    const status = paginator.getByRole('status');
    const select = paginator.getByRole('combobox', { name: 'Éléments par page :' });
    await expect(select).toHaveAttribute('aria-disabled', 'true');
    await expect(select).toHaveAttribute('tabindex', '-1');
    for (const name of ['Page précédente', 'Page suivante']) {
      const button = paginator.getByRole('button', { name });
      await expect(button).toHaveAttribute('aria-disabled', 'true');
      await expect(button).toHaveAttribute('tabindex', '-1');
    }
    await userEvent.tab();
    await expect(group.contains(document.activeElement)).toBe(false);
    await userEvent.click(paginator.getByRole('button', { name: 'Page suivante' }));
    await expect(status).toHaveTextContent(range('1 – 10 sur 100'));
    // Clic natif : le champ désactivé a `pointer-events: none`, que `userEvent` refuse.
    select.click();
    await expect(select).toHaveAttribute('aria-expanded', 'false');
    await expect(within(document.body).queryByRole('listbox')).toBeNull();
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/** Section « Volumes et liste de tailles » du catalogue : grand volume, une seule page et liste ouverte sous le champ. */
export const Volumes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Grand volume -->
<mat-paginator [length]="12345" [pageSize]="50" [pageSizeOptions]="[10, 50, 100]" showFirstLastButtons aria-label="Pagination grand volume" />

<!-- Une seule page -->
<mat-paginator [length]="5" [pageSize]="10" aria-label="Pagination une page" />

<!-- Liste de tailles sous le champ -->
<mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]"
  [selectConfig]="{ disableOptionCentering: true }" aria-label="Pagination liste sous le champ" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px">
        <div><span style="display: block">Grand volume</span><mat-paginator [length]="12345" [pageSize]="50" [pageSizeOptions]="[10, 50, 100]" showFirstLastButtons aria-label="Pagination grand volume" /></div>
        <div><span style="display: block">Une seule page</span><mat-paginator [length]="5" [pageSize]="10" aria-label="Pagination une page" /></div>
        <div><span style="display: block">Liste de tailles sous le champ</span><mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" [selectConfig]="{ disableOptionCentering: true }" aria-label="Pagination liste sous le champ" /></div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const large = within(canvas.getByRole('group', { name: 'Pagination grand volume' }));
    await userEvent.click(large.getByRole('button', { name: 'Dernière page' }));
    await expect(large.getByRole('status')).toHaveTextContent(range('12301 – 12345 sur 12345'));
    const first = large.getByRole('button', { name: 'Première page' });
    await userEvent.click(first);
    await expect(large.getByRole('status')).toHaveTextContent(range('1 – 50 sur 12345'));
    await userEvent.unhover(first);

    const single = within(canvas.getByRole('group', { name: 'Pagination une page' }));
    await expect(single.queryByRole('combobox')).toBeNull();
    await expect(single.getByRole('status')).toHaveTextContent(range('1 – 5 sur 5'));
    await expect(single.getByRole('button', { name: 'Page précédente' })).toHaveAttribute('aria-disabled', 'true');
    await expect(single.getByRole('button', { name: 'Page suivante' })).toHaveAttribute('aria-disabled', 'true');

    const below = within(canvas.getByRole('group', { name: 'Pagination liste sous le champ' }));
    await userEvent.click(below.getByRole('combobox', { name: 'Éléments par page :' }));
    const options = await openOptions();
    await expect(options.map((option) => option.textContent?.trim())).toEqual(['5', '10', '25']);
    pressEscape();
    await closed();
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/** Les 7 couleurs et le défaut neutre : la première ligne (`default`) n'a aucune classe. La liste des tailles garde les couleurs du thème. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />
<mat-paginator class="primary" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />
<mat-paginator class="secondary" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />
<mat-paginator class="tertiary" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />
<mat-paginator class="error" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />
<mat-paginator class="success" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />
<mat-paginator class="info" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />
<mat-paginator class="warning" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px">
        <div><span style="display: block">default</span><mat-paginator [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
        <div><span style="display: block">primary</span><mat-paginator class="primary" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
        <div><span style="display: block">secondary</span><mat-paginator class="secondary" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
        <div><span style="display: block">tertiary</span><mat-paginator class="tertiary" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
        <div><span style="display: block">error</span><mat-paginator class="error" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
        <div><span style="display: block">success</span><mat-paginator class="success" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
        <div><span style="display: block">info</span><mat-paginator class="info" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
        <div><span style="display: block">warning</span><mat-paginator class="warning" [length]="100" [pageSize]="10" [pageSizeOptions]="[5, 10, 25]" aria-label="Pagination" /></div>
      </div>
    `,
  }),
});
