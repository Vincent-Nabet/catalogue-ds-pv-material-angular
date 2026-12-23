import { Injectable } from '@angular/core';
import { applicationConfig, moduleMetadata } from '@storybook/angular-vite';
import { MAT_DATE_FNS_FORMATS, provideDateFnsAdapter } from '@angular/material-date-fns-adapter';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import {
  DateRange,
  MatCalendar,
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerIntl,
  MatDatepickerToggle,
  MatDateRangeInput,
  MatDateRangePicker,
  MatEndDate,
  MatStartDate,
} from '@angular/material/datepicker';
import { MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { fr } from 'date-fns/locale';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../preview';

/** Libellés français du calendrier : garder aligné sur `DatepickerIntlFr` de `src/app/core/i18n/intl-fr.ts` (rien n'est importé de `src/app/`). */
@Injectable()
class DatepickerIntlFr extends MatDatepickerIntl {
  override calendarLabel = 'Calendrier';
  override openCalendarLabel = 'Ouvrir le calendrier';
  override closeCalendarLabel = 'Fermer le calendrier';
  override prevMonthLabel = 'Mois précédent';
  override nextMonthLabel = 'Mois suivant';
  override prevYearLabel = 'Année précédente';
  override nextYearLabel = 'Année suivante';
  override prevMultiYearLabel = '24 années précédentes';
  override nextMultiYearLabel = '24 années suivantes';
  override switchToMonthViewLabel = 'Choisir la date';
  override switchToMultiYearViewLabel = 'Choisir le mois et l’année';
  override startDateLabel = 'Date de début';
  override endDateLabel = 'Date de fin';
  override comparisonDateLabel = 'Date de comparaison';

  override formatYearRangeLabel(start: string, end: string): string {
    return `${start} à ${end}`;
  }
}

/**
 * Sélecteur de date (`mat-datepicker`, `mat-date-range-picker`, `mat-calendar`) : mêmes exemples que la page
 * `/composants/selecteur-date` du catalogue.
 * L'application fournit l'adaptateur de dates (`provideDateFnsAdapter()` de `@angular/material-date-fns-adapter`), la locale
 * (`MAT_DATE_LOCALE` : `fr` de `date-fns/locale`) et les libellés français (`MatDatepickerIntl`) ; sans eux, dates et libellés
 * sont en anglais. L'adaptateur natif de Material ne convient pas : il ne lit pas la saisie `JJ/MM/AAAA`.
 * `dateA11yLabel: 'PPP'` garde le nom lu de chaque jour en toutes lettres (« 15 octobre 2026 »).
 * Couleur : `panelClass` `secondary`, `tertiary`, `error`, `success`, `info`, `warning` sur le sélecteur d'un champ, ou `class`
 * sur un `mat-calendar` posé dans la page (`src/styles/material-angular/datepicker.scss`), sur les thèmes du design system
 * uniquement ; `primary` est le défaut de Material (aucune classe). Sous une palette Material (`azur`…), les classes n'ont
 * aucun effet. Le calendrier d'un champ s'ouvre dans une surcouche, hors du canvas.
 */
/** Mêmes formats que `src/app/core/i18n/dates-fr.ts` (rien n'est importé de `src/app/`). */
const DATE_FORMATS = { ...MAT_DATE_FNS_FORMATS, display: { ...MAT_DATE_FNS_FORMATS.display, dateA11yLabel: 'PPP' } };

const meta = preview.meta({
  title: 'Formulaires/Sélecteur de date',
  component: MatDatepicker,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    applicationConfig({
      providers: [
        provideDateFnsAdapter(DATE_FORMATS),
        { provide: MAT_DATE_LOCALE, useValue: fr },
        { provide: MatDatepickerIntl, useClass: DatepickerIntlFr },
      ],
    }),
    moduleMetadata({
      imports: [
        MatCalendar,
        MatDatepicker,
        MatDatepickerInput,
        MatDatepickerToggle,
        MatDateRangeInput,
        MatDateRangePicker,
        MatStartDate,
        MatEndDate,
        MatFormField,
        MatLabel,
        MatHint,
        MatSuffix,
        MatInput,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatDatepicker.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['mode', 'appearance', 'label', 'color', 'disabled', 'startView', 'touchUi', 'min', 'max', 'separator'] },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const MODES = ['date', 'range'] as const;
const START_VIEWS = ['month', 'year', 'multi-year'] as const;

const DEFAULT_LABEL = 'Date';
const DEFAULT_SEPARATOR = '–';

const APPEARANCES = ['fill', 'outline'] as const;

interface PlaygroundArgs {
  appearance: (typeof APPEARANCES)[number];
  mode: (typeof MODES)[number];
  label: string;
  color: (typeof COLORS)[number];
  disabled: boolean;
  startView: (typeof START_VIEWS)[number];
  touchUi: boolean;
  /** Le contrôle `date` de Storybook donne un nombre (millisecondes) ; vide : pas de borne. */
  min: number | Date | null;
  max: number | Date | null;
  separator: string;
}

/** Échappe le texte pour le contenu d'un gabarit Angular : HTML, `@`, accolades, et `{{` neutralisé. */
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

/** Échappe le texte pour un attribut de gabarit Angular. */
function escapeAttribute(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\{(?=\{)/g, '{ ');
}

/** Date du contrôle, ramenée à minuit ; vide ou invalide : pas de borne. */
function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const date = new Date(value as number | string | Date);
  return Number.isNaN(date.getTime()) ? null : new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Gabarit et données construits depuis les contrôles : servent au rendu et au code d'intégration de la page Docs. Un arg
 * absent vaut son défaut ; seules les valeurs qui diffèrent de celles de Material sont écrites (`primary` : aucune classe).
 */
function playgroundParts(args: Partial<PlaygroundArgs>) {
  const { appearance, mode, label, color, disabled, startView, touchUi, separator } = args;
  const min = toDate(args.min);
  const max = toDate(args.max);
  const bounds = `${min ? ' [min]="min"' : ''}${max ? ' [max]="max"' : ''}`;
  const off = disabled === true ? ' disabled' : '';
  const picker = [
    '#picker',
    COLORS.some((candidate) => candidate === color) && color !== 'primary' ? `panelClass="${color}"` : '',
    startView === 'year' || startView === 'multi-year' ? `startView="${startView}"` : '',
    touchUi === true ? 'touchUi' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const text = escapeText((typeof label === 'string' && label.trim()) || DEFAULT_LABEL);
  const between =
    typeof separator === 'string' && separator.trim() && separator !== DEFAULT_SEPARATOR
      ? ` separator="${escapeAttribute(separator)}"`
      : '';
  const field =
    mode === 'range'
      ? `  <mat-date-range-input [rangePicker]="picker"${bounds}${between}${off}>
    <input matStartDate placeholder="Début" />
    <input matEndDate placeholder="Fin" />
  </mat-date-range-input>
  <mat-datepicker-toggle matIconSuffix [for]="picker" />
  <mat-date-range-picker ${picker} />`
      : `  <input matInput [matDatepicker]="picker"${bounds}${off} />
  <mat-datepicker-toggle matIconSuffix [for]="picker" />
  <mat-datepicker ${picker} />`;
  return {
    template: `<mat-form-field${appearance === 'outline' ? ' appearance="outline"' : ''}>
  <mat-label>${text}</mat-label>
${field}
</mat-form-field>`,
    props: { min, max },
  };
}

/**
 * Date seule ou plage, apparence du champ, libellé, couleur, désactivation, vue d'ouverture, interface tactile, bornes et séparateur en
 * contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs. La couleur colore le calendrier : l'ouvrir
 * pour la voir (thème du design system).
 */
export const Playground = meta.story({
  args: {
    mode: 'date',
    appearance: 'fill',
    label: DEFAULT_LABEL,
    color: 'primary',
    disabled: false,
    startView: 'month',
    touchUi: false,
    min: null,
    max: null,
    separator: DEFAULT_SEPARATOR,
  } as PlaygroundArgs,
  argTypes: {
    mode: { control: 'inline-radio', options: MODES, description: 'date : une date ; range : une plage de dates' },
    appearance: {
      control: 'inline-radio',
      options: APPEARANCES,
      description: 'Apparence du champ : fill (défaut, aucun attribut) ou outline',
      table: { category: '' },
    },
    label: { control: 'text', description: 'Libellé du champ (vide : « Date »)' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur passée à panelClass (primary : aucune)', table: { category: '' } },
    disabled: { control: 'boolean', description: 'Champ et bouton d’ouverture désactivés', table: { category: '' } },
    startView: { control: 'inline-radio', options: START_VIEWS, description: 'Vue à l’ouverture', table: { category: '' } },
    touchUi: { control: 'boolean', description: 'Interface tactile : calendrier en boîte au centre', table: { category: '' } },
    // `type: 'number'` : sans lui, une date reprise dans l'URL (lien partagé, rechargement) est perdue.
    min: { control: 'date', type: 'number', description: 'Première date possible (vide : aucune)' },
    max: { control: 'date', type: 'number', description: 'Dernière date possible (vide : aucune)' },
    separator: { control: 'text', description: 'Séparateur entre les deux dates d’une plage', if: { arg: 'mode', eq: 'range' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundParts(args as Partial<PlaygroundArgs>).template,
      },
    },
  },
  render: (args) => playgroundParts(args as unknown as Partial<PlaygroundArgs>),
});

const TOGGLE = 'Ouvrir le calendrier';
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** Date d'un jour du calendrier, lue dans son nom accessible (« 15 octobre 2026 »). */
function dayDate(day: HTMLElement): Date {
  const [date, month, year] = (day.getAttribute('aria-label') ?? '').split(' ');
  // `parseInt` : le premier du mois se dit « 1er ».
  return new Date(Number(year), MONTHS.indexOf(month), parseInt(date, 10));
}

/** Les jours du mois affiché : les boutons des cellules de la grille. */
function days(calendar: HTMLElement): HTMLElement[] {
  const grid = within(calendar).getByRole('grid');
  return within(grid)
    .getAllByRole('gridcell')
    .map((cell) => within(cell).getByRole('button'));
}

/** Période affichée par un calendrier : Material l'annonce dans une région `aria-live`. */
function period(calendar: Element): string {
  return calendar.querySelector('[aria-live]')!.textContent!.trim();
}

/** Attend deux images affichées. */
function frames(): Promise<unknown> {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/** Ouvre le calendrier d'un champ par son bouton ; la boîte est dans la surcouche, hors du canvas. */
async function open(toggle: HTMLElement, userEvent: { click: (element: Element) => Promise<unknown> }): Promise<HTMLElement> {
  await expect(toggle).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(toggle);
  const dialog = await screen.findByRole('dialog');
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  // Material ignore toute fermeture (date choisie, Échap) tant que l'animation d'ouverture n'est pas finie.
  // `animationstart` puis `animationend` ne partent qu'à l'image suivante : laisser passer une image de chaque côté.
  await frames();
  await waitFor(() => expect(dialog.closest('mat-datepicker-content')!.getAnimations()).toHaveLength(0));
  await frames();
  return dialog;
}

/** Attend le retrait de la boîte et le retour de `aria-expanded` à `false`, puis retire le focus rendu au bouton. */
async function closed(toggle: HTMLElement): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), { timeout: 3000 });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  (document.activeElement as HTMLElement | null)?.blur();
}

/** Ferme la boîte avec Échap : Material lit `keyCode`, que `userEvent` n'envoie pas. */
async function escape(toggle: HTMLElement): Promise<void> {
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }),
  );
  await closed(toggle);
}

/** Section « Champs » du catalogue : date avec texte d'aide, plage de dates et champ désactivé (locale française). */
export const Fields = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Date -->
<mat-form-field>
  <mat-label>Date</mat-label>
  <input matInput [matDatepicker]="picker" />
  <mat-hint>JJ/MM/AAAA</mat-hint>
  <mat-datepicker-toggle matIconSuffix [for]="picker" />
  <mat-datepicker #picker />
</mat-form-field>

<!-- Plage de dates -->
<mat-form-field>
  <mat-label>Période</mat-label>
  <mat-date-range-input [rangePicker]="plage">
    <input matStartDate placeholder="Début" />
    <input matEndDate placeholder="Fin" />
  </mat-date-range-input>
  <mat-datepicker-toggle matIconSuffix [for]="plage" />
  <mat-date-range-picker #plage />
</mat-form-field>

<!-- Désactivé -->
<mat-form-field>
  <mat-label>Date</mat-label>
  <input matInput [matDatepicker]="inactif" disabled />
  <mat-datepicker-toggle matIconSuffix [for]="inactif" />
  <mat-datepicker #inactif />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px; justify-content: center">
        <div>
          <span style="display: block">Date</span>
          <mat-form-field>
            <mat-label>Date</mat-label>
            <input matInput [matDatepicker]="picker" />
            <mat-hint>JJ/MM/AAAA</mat-hint>
            <mat-datepicker-toggle matIconSuffix [for]="picker" />
            <mat-datepicker #picker />
          </mat-form-field>
        </div>
        <div>
          <span style="display: block">Plage de dates</span>
          <mat-form-field>
            <mat-label>Période</mat-label>
            <mat-date-range-input [rangePicker]="plage">
              <input matStartDate placeholder="Début" />
              <input matEndDate placeholder="Fin" />
            </mat-date-range-input>
            <mat-datepicker-toggle matIconSuffix [for]="plage" />
            <mat-date-range-picker #plage />
          </mat-form-field>
        </div>
        <div>
          <span style="display: block">Désactivé</span>
          <mat-form-field>
            <mat-label>Date</mat-label>
            <input matInput [matDatepicker]="inactif" disabled />
            <mat-datepicker-toggle matIconSuffix [for]="inactif" />
            <mat-datepicker #inactif />
          </mat-form-field>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const [dateToggle, rangeToggle, disabledToggle] = canvas.getAllByRole('button', { name: TOGGLE });

    // Ouvrir, puis fermer avec Échap.
    const dialog = await open(dateToggle, userEvent);
    await expect(dialog).toHaveAccessibleName('Date');
    await expect(within(dialog).getByRole('grid')).toBeInTheDocument();
    await expect(days(dialog).length).toBeGreaterThanOrEqual(28);
    await escape(dateToggle);

    // Choisir le 15 du mois affiché remplit le champ (format français) et ferme le calendrier.
    const picker = await open(dateToggle, userEvent);
    await userEvent.click(days(picker)[14]);
    await closed(dateToggle);
    const [dateInput] = canvas.getAllByRole('textbox', { name: /^Date/ });
    await expect((dateInput as HTMLInputElement).value).toMatch(/^15\/\d{2}\/\d{4}$/);

    // Plage : deux choix remplissent le début puis la fin.
    const range = canvas.getByRole('group', { name: 'Période' });
    const rangePicker = await open(rangeToggle, userEvent);
    await userEvent.click(days(rangePicker)[9]);
    await userEvent.click(days(rangePicker)[19]);
    await closed(rangeToggle);
    const [start, end] = within(range).getAllByRole('textbox') as HTMLInputElement[];
    await expect(start.value).toMatch(/^10\/\d{2}\/\d{4}$/);
    await expect(end.value).toMatch(/^20\/\d{2}\/\d{4}$/);

    // Saisie au clavier en JJ/MM/AAAA : le texte est gardé et le calendrier s'ouvre sur la date saisie.
    for (const [typed, day, month] of [
      ['05/10/2026', '5', 'OCT'],
      ['15/10/2026', '15', 'OCT'],
    ]) {
      await userEvent.clear(dateInput);
      await userEvent.type(dateInput, typed);
      await userEvent.tab();
      await expect(dateInput).toHaveValue(typed);
      const typedDialog = await open(dateToggle, userEvent);
      await expect(period(typedDialog).toUpperCase()).toContain(month);
      await expect(typedDialog.querySelector('[aria-pressed="true"]')).toHaveTextContent(day);
      await escape(dateToggle);
    }

    // Désactivé : champ et bouton désactivés, un clic n'ouvre rien.
    const disabledInput = canvas.getAllByRole('textbox', { name: /^Date/ })[1];
    await expect(disabledInput).toBeDisabled();
    await expect(disabledToggle).toBeDisabled();
    // Clic sur l'élément `mat-datepicker-toggle`, qui écoute lui aussi le clic.
    disabledToggle.closest<HTMLElement>('mat-datepicker-toggle')!.click();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await expect(screen.queryByRole('dialog')).toBeNull();
  },
});

/**
 * Les 7 couleurs, chaque calendrier avec une plage du 12 au 18 octobre 2026 (début, fin et jours de la plage) ; le premier
 * (primary) n'a aucune classe. Le contour du jour courant n'apparaît que le mois courant.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- plage = new DateRange(new Date(2026, 9, 12), new Date(2026, 9, 18)); -->
<mat-calendar [selected]="plage" [startAt]="plage.start" />
<mat-calendar class="secondary" [selected]="plage" [startAt]="plage.start" />
<mat-calendar class="tertiary" [selected]="plage" [startAt]="plage.start" />
<mat-calendar class="error" [selected]="plage" [startAt]="plage.start" />
<mat-calendar class="success" [selected]="plage" [startAt]="plage.start" />
<mat-calendar class="info" [selected]="plage" [startAt]="plage.start" />
<mat-calendar class="warning" [selected]="plage" [startAt]="plage.start" />

<!-- Dans un champ, le calendrier s’ouvre en surcouche : la classe passe par panelClass -->
<mat-datepicker #picker panelClass="secondary" />
<mat-date-range-picker #plagePicker panelClass="secondary" />`,
      },
    },
  },
  render: () => ({
    props: { plage: new DateRange(new Date(2026, 9, 12), new Date(2026, 9, 18)) },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 296px); gap: 24px; justify-content: center; width: min(936px, 90vw)">
        ${COLORS.map(
          (color) => `<div>
          <span style="display: block">${color}</span>
          <mat-calendar${color === 'primary' ? '' : ` class="${color}"`} [selected]="plage" [startAt]="plage.start" />
        </div>`,
        ).join('\n        ')}
      </div>
    `,
  }),
});

/** Section « Calendrier » du catalogue : calendrier posé dans la page. La date choisie est gardée par `[(selected)]`. */
export const Calendar = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- date: Date | null = null; -->
<mat-calendar [(selected)]="date" />`,
      },
    },
  },
  render: () => ({
    props: { date: null },
    template: `
      <div style="width: 296px">
        <mat-calendar [(selected)]="date" />
      </div>
    `,
  }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.getByRole('grid')).toBeInTheDocument();
    const before = period(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Mois suivant' }));
    await waitFor(() => expect(period(canvasElement)).not.toBe(before));

    // Le jour choisi reste sélectionné.
    const day = days(canvasElement)[14];
    await expect(day).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(day);
    await waitFor(() => expect(days(canvasElement)[14]).toHaveAttribute('aria-pressed', 'true'));
    day.blur();
  },
});

/** Section « Champs : restrictions et affichage » du catalogue : bornes, filtre, interface tactile, vue d'ouverture et séparateur. */
export const Restrictions = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Dates min et max : min = new Date(2026, 9, 5); max = new Date(2026, 9, 25); -->
<mat-form-field>
  <mat-label>Du 5 au 25 octobre 2026</mat-label>
  <input matInput [matDatepicker]="borne" [min]="min" [max]="max" />
  <mat-datepicker-toggle matIconSuffix [for]="borne" />
  <mat-datepicker #borne />
</mat-form-field>

<!-- Filtre (jours ouvrés) :
     joursOuvres = (date: Date | null) => !!date && date.getDay() !== 0 && date.getDay() !== 6; -->
<mat-form-field>
  <mat-label>Jours ouvrés</mat-label>
  <input matInput [matDatepicker]="ouvres" [matDatepickerFilter]="joursOuvres" />
  <mat-datepicker-toggle matIconSuffix [for]="ouvres" />
  <mat-datepicker #ouvres />
</mat-form-field>

<!-- Interface tactile -->
<mat-form-field>
  <mat-label>Date</mat-label>
  <input matInput [matDatepicker]="tactile" />
  <mat-datepicker-toggle matIconSuffix [for]="tactile" />
  <mat-datepicker #tactile touchUi />
</mat-form-field>

<!-- Ouverture par les années -->
<mat-form-field>
  <mat-label>Date de naissance</mat-label>
  <input matInput [matDatepicker]="naissance" />
  <mat-datepicker-toggle matIconSuffix [for]="naissance" />
  <mat-datepicker #naissance startView="multi-year" />
</mat-form-field>

<!-- Séparateur de plage -->
<mat-form-field>
  <mat-label>Période</mat-label>
  <mat-date-range-input [rangePicker]="periode" separator="→">
    <input matStartDate placeholder="Début" />
    <input matEndDate placeholder="Fin" />
  </mat-date-range-input>
  <mat-datepicker-toggle matIconSuffix [for]="periode" />
  <mat-date-range-picker #periode />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    props: {
      min: new Date(2026, 9, 5),
      max: new Date(2026, 9, 25),
      joursOuvres: (date: Date | null): boolean => !!date && date.getDay() !== 0 && date.getDay() !== 6,
    },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 280px); gap: 24px; justify-content: center; width: min(888px, 90vw)">
        <div style="display: grid">
          <span style="display: block">Dates min et max</span>
          <mat-form-field>
            <mat-label>Du 5 au 25 octobre 2026</mat-label>
            <input matInput [matDatepicker]="borne" [min]="min" [max]="max" />
            <mat-datepicker-toggle matIconSuffix [for]="borne" />
            <mat-datepicker #borne />
          </mat-form-field>
        </div>
        <div style="display: grid">
          <span style="display: block">Filtre (jours ouvrés)</span>
          <mat-form-field>
            <mat-label>Jours ouvrés</mat-label>
            <input matInput [matDatepicker]="ouvres" [matDatepickerFilter]="joursOuvres" />
            <mat-datepicker-toggle matIconSuffix [for]="ouvres" />
            <mat-datepicker #ouvres />
          </mat-form-field>
        </div>
        <div style="display: grid">
          <span style="display: block">Interface tactile</span>
          <mat-form-field>
            <mat-label>Date</mat-label>
            <input matInput [matDatepicker]="tactile" />
            <mat-datepicker-toggle matIconSuffix [for]="tactile" />
            <mat-datepicker #tactile touchUi />
          </mat-form-field>
        </div>
        <div style="display: grid">
          <span style="display: block">Ouverture par les années</span>
          <mat-form-field>
            <mat-label>Date de naissance</mat-label>
            <input matInput [matDatepicker]="naissance" />
            <mat-datepicker-toggle matIconSuffix [for]="naissance" />
            <mat-datepicker #naissance startView="multi-year" />
          </mat-form-field>
        </div>
        <div style="display: grid">
          <span style="display: block">Séparateur de plage</span>
          <mat-form-field>
            <mat-label>Période</mat-label>
            <mat-date-range-input [rangePicker]="periode" separator="→">
              <input matStartDate placeholder="Début" />
              <input matEndDate placeholder="Fin" />
            </mat-date-range-input>
            <mat-datepicker-toggle matIconSuffix [for]="periode" />
            <mat-date-range-picker #periode />
          </mat-form-field>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const [boundedToggle, filteredToggle, touchToggle, yearsToggle] = canvas.getAllByRole('button', { name: TOGGLE });

    // Bornes : le calendrier s'ouvre en octobre 2026, seuls les jours du 5 au 25 sont possibles.
    const bounded = await open(boundedToggle, userEvent);
    const boundedDays = days(bounded);
    await expect(boundedDays).toHaveLength(31);
    for (const day of boundedDays) {
      const date = dayDate(day).getDate();
      await expect(dayDate(day).getMonth()).toBe(9);
      await expect(day.getAttribute('aria-disabled') === 'true').toBe(date < 5 || date > 25);
    }
    await escape(boundedToggle);

    // Filtre : samedis et dimanches exclus, quel que soit le mois affiché.
    const filtered = await open(filteredToggle, userEvent);
    for (const day of days(filtered)) {
      const weekend = [0, 6].includes(dayDate(day).getDay());
      await expect(day.getAttribute('aria-disabled') === 'true').toBe(weekend);
    }
    await escape(filteredToggle);

    // Interface tactile : la boîte est au centre de la fenêtre.
    const touch = await open(touchToggle, userEvent);
    await waitFor(async () => {
      const { left, right, top, bottom } = touch.getBoundingClientRect();
      await expect(Math.abs((left + right) / 2 - document.documentElement.clientWidth / 2)).toBeLessThanOrEqual(2);
      await expect(Math.abs((top + bottom) / 2 - document.documentElement.clientHeight / 2)).toBeLessThanOrEqual(2);
    });
    await escape(touchToggle);

    // Ouverture par les années : 24 années, et le bouton suivant parle d'années.
    const years = await open(yearsToggle, userEvent);
    await expect(within(within(years).getByRole('grid')).getAllByRole('gridcell')).toHaveLength(24);
    await expect(within(years).getByRole('button', { name: '24 années suivantes' })).toBeInTheDocument();
    await escape(yearsToggle);

    // Séparateur de plage.
    await expect(within(canvas.getByRole('group', { name: 'Période' })).getByText('→')).toBeInTheDocument();
  },
});

/** Section « Calendriers » du catalogue : vue des mois, vue des années, date sélectionnée et bornes. */
export const CalendarViews = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Vue des mois d’une année -->
<mat-calendar startView="year" [(selected)]="mois" />

<!-- Vue des années -->
<mat-calendar startView="multi-year" [(selected)]="annee" />

<!-- Date sélectionnée et bornes :
     date = new Date(2026, 9, 15); min = new Date(2026, 9, 5); max = new Date(2026, 9, 25); -->
<mat-calendar [(selected)]="date" [startAt]="date" [minDate]="min" [maxDate]="max" />`,
      },
    },
  },
  render: () => ({
    props: {
      mois: null,
      annee: null,
      date: new Date(2026, 9, 15),
      min: new Date(2026, 9, 5),
      max: new Date(2026, 9, 25),
    },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 296px); align-items: start; gap: 24px; justify-content: center; width: min(936px, 90vw)">
        <div>
          <span style="display: block">Vue des mois d’une année</span>
          <mat-calendar startView="year" [(selected)]="mois" />
        </div>
        <div>
          <span style="display: block">Vue des années</span>
          <mat-calendar startView="multi-year" [(selected)]="annee" />
        </div>
        <div>
          <span style="display: block">Date sélectionnée et bornes</span>
          <mat-calendar [(selected)]="date" [startAt]="date" [minDate]="min" [maxDate]="max" />
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const grids = canvas.getAllByRole('grid');
    await expect(grids).toHaveLength(3);
    const [months, years, bounded] = grids.map((grid) => grid.closest<HTMLElement>('mat-calendar')!);

    // « Suivant » change la période affichée (année, puis 24 années), sans dépendre de la date du jour.
    for (const [calendar, name] of [
      [months, 'Année suivante'],
      [years, '24 années suivantes'],
    ] as const) {
      const before = period(calendar);
      const next = within(calendar).getByRole('button', { name });
      await userEvent.click(next);
      await waitFor(() => expect(period(calendar)).not.toBe(before));
      next.blur();
    }

    // Date sélectionnée et bornes : le 15 octobre est choisi, les mois voisins sont hors bornes.
    await expect(within(bounded).getByRole('button', { name: '15 octobre 2026' })).toHaveAttribute('aria-pressed', 'true');
    await expect(within(bounded).getByRole('button', { name: '4 octobre 2026' })).toHaveAttribute('aria-disabled', 'true');
    await expect(within(bounded).getByRole('button', { name: '26 octobre 2026' })).toHaveAttribute('aria-disabled', 'true');
    // Flèches désactivées mais focalisables : `aria-disabled`.
    await expect(within(bounded).getByRole('button', { name: 'Mois suivant' })).toHaveAttribute('aria-disabled', 'true');
    await expect(within(bounded).getByRole('button', { name: 'Mois précédent' })).toHaveAttribute('aria-disabled', 'true');
  },
});
