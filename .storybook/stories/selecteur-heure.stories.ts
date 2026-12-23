import { applicationConfig, moduleMetadata } from '@storybook/angular-vite';
import { provideDateFnsAdapter } from '@angular/material-date-fns-adapter';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatTimepicker, MatTimepickerInput, MatTimepickerToggle } from '@angular/material/timepicker';
import { fr } from 'date-fns/locale';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Sélecteur d’heure (`mat-timepicker`) : mêmes exemples que la page `/composants/selecteur-heure` du catalogue.
 * L'application fournit l'adaptateur de dates (`provideDateFnsAdapter()` de `@angular/material-date-fns-adapter`) et la locale
 * (`MAT_DATE_LOCALE` : `fr` de `date-fns/locale`) ; sans eux, les heures sont au format anglais. L'adaptateur natif de
 * Material ne convient pas au projet (voir `src/app/core/i18n/dates-fr.ts`). Sans `interval`, une option toutes les
 * 30 minutes. Le bouton d'ouverture est nommé en français
 * par `aria-label` (sans lui, Material annonce « Open timepicker options »).
 * Couleur : `panelClass` `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning` sur `mat-timepicker`
 * (`src/styles/material-angular/timepicker.scss` et `option.scss`), sur les thèmes du design system uniquement ; sans
 * classe, le panneau de Material, neutre. Sous une palette Material (`azur`…), les classes n'ont aucun effet. Material lit
 * `panelClass` à la première ouverture : une valeur liée qui change ensuite est ignorée. Le panneau s'ouvre dans une
 * surcouche, hors du champ.
 */
const meta = preview.meta({
  title: 'Formulaires/Sélecteur d’heure',
  component: MatTimepicker,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    applicationConfig({
      providers: [provideDateFnsAdapter(), { provide: MAT_DATE_LOCALE, useValue: fr }],
    }),
    moduleMetadata({
      imports: [MatTimepicker, MatTimepickerInput, MatTimepickerToggle, MatFormField, MatLabel, MatHint, MatSuffix, MatInput],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatTimepicker.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: [
        'label',
        'color',
        'appearance',
        'interval',
        'matTimepickerMin',
        'matTimepickerMax',
        'matTimepickerOpenOnClick',
        'disabled',
      ],
    },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : aucune classe, panneau neutre de Material. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const APPEARANCES = ['fill', 'outline'] as const;

const DEFAULT_LABEL = 'Heure';

interface PlaygroundArgs {
  label: string;
  color: (typeof COLOR_OPTIONS)[number];
  appearance: (typeof APPEARANCES)[number];
  interval: string;
  matTimepickerMin: string;
  matTimepickerMax: string;
  matTimepickerOpenOnClick: boolean;
  disabled: boolean;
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

/** Valeur d'un contrôle texte, sans les espaces ; vide ou absente : chaîne vide. */
function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Pas écrit seulement s'il vaut au moins une minute (formats de Material : `15m`, `1h`, `90` en secondes…). Plus court, il
 * produirait des milliers d'options pendant la frappe (`1` = une option par seconde) et bloquerait la page.
 */
function toInterval(value: unknown): string {
  const text = trimmed(value);
  const [, amount, unit] = /^(\d*\.?\d+)\s*(h|hour|hours|m|min|minute|minutes|s|second|seconds)?$/i.exec(text) ?? [];
  const factor = /^h/i.test(unit ?? '') ? 3600 : /^m/i.test(unit ?? '') ? 60 : 1;
  return Number(amount) * factor >= 60 ? text : '';
}

/**
 * Gabarit construit depuis les contrôles : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son
 * défaut ; seules les valeurs qui diffèrent de celles de Material sont écrites.
 */
function playgroundParts(args: Partial<PlaygroundArgs>) {
  const { label, color, appearance, matTimepickerOpenOnClick, disabled } = args;
  const interval = toInterval(args.interval);
  const min = trimmed(args.matTimepickerMin);
  const max = trimmed(args.matTimepickerMax);
  const input = [
    'matInput',
    '[matTimepicker]="picker"',
    min ? `matTimepickerMin="${escapeAttribute(min)}"` : '',
    max ? `matTimepickerMax="${escapeAttribute(max)}"` : '',
    matTimepickerOpenOnClick === false ? '[matTimepickerOpenOnClick]="false"' : '',
    disabled === true ? 'disabled' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const picker = [
    '#picker',
    interval ? `interval="${escapeAttribute(interval)}"` : '',
    COLORS.some((candidate) => candidate === color) ? `panelClass="${color}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    template: `<mat-form-field${appearance === 'outline' ? ' appearance="outline"' : ''}>
  <mat-label>${escapeText(trimmed(label) || DEFAULT_LABEL)}</mat-label>
  <input ${input} />
  <mat-timepicker-toggle matIconSuffix [for]="picker" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker ${picker} />
</mat-form-field>`,
  };
}

/**
 * Libellé, couleur, apparence du champ, pas, bornes, ouverture au clic et désactivation en contrôles ; le code
 * d'intégration s'affiche sous l'aperçu, sur la page Docs. La couleur colore le panneau : l'ouvrir pour la voir (thème du
 * design system).
 */
export const Playground = meta.story({
  args: {
    label: DEFAULT_LABEL,
    color: 'default',
    appearance: 'fill',
    interval: '',
    matTimepickerMin: '',
    matTimepickerMax: '',
    matTimepickerOpenOnClick: true,
    disabled: false,
  } as PlaygroundArgs,
  argTypes: {
    label: { control: 'text', description: 'Libellé du champ (vide : « Heure »)' },
    color: {
      control: 'select',
      options: COLOR_OPTIONS,
      description: 'Classe de couleur passée à panelClass (default : aucune) ; visible panneau ouvert',
      table: { category: '' },
    },
    appearance: {
      control: 'inline-radio',
      options: APPEARANCES,
      description: 'Apparence du champ : fill (défaut, aucun attribut) ou outline',
      table: { category: '' },
    },
    interval: {
      control: 'text',
      description: 'Pas entre deux options : 15m, 1h… (vide ou moins d’une minute : 30 minutes)',
      table: { category: '' },
    },
    matTimepickerMin: { control: 'text', description: 'Première heure proposée, HH:mm (vide : 00:00)' },
    matTimepickerMax: { control: 'text', description: 'Dernière heure proposée, HH:mm (vide : 23:59)' },
    matTimepickerOpenOnClick: {
      control: 'boolean',
      description: 'Un clic dans le champ ouvre le panneau ; sinon, seuls le bouton et les flèches haut et bas',
    },
    disabled: { control: 'boolean', description: 'Champ et bouton d’ouverture désactivés', table: { category: '' } },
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

const TOGGLE = 'Ouvrir la liste des heures';

/** Heures proposées par un panneau, en minutes depuis minuit. */
function times(panel: HTMLElement): number[] {
  return within(panel)
    .getAllByRole('option')
    .map((option) => {
      const [hours, minutes] = option.textContent!.trim().split(':').map(Number);
      return hours * 60 + minutes;
    });
}

/** Écarts distincts entre deux options consécutives, en minutes. */
function steps(minutes: number[]): number[] {
  return [...new Set(minutes.slice(1).map((value, index) => value - minutes[index]))];
}

/** Envoie une touche : Material lit `keyCode`, que `userEvent` n'envoie pas. */
function press(key: 'ArrowDown' | 'ArrowUp' | 'Enter' | 'Escape', target: Element): void {
  const keyCode = { ArrowDown: 40, ArrowUp: 38, Enter: 13, Escape: 27 }[key];
  target.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true }));
}

/** Panneau d'un champ ouvert : dans la surcouche, donc cherché dans le document. */
async function opened(input: HTMLElement): Promise<HTMLElement> {
  const panel = await screen.findByRole('listbox');
  // Au clavier, le panneau est dans le DOM avant la mise à jour des attributs du champ.
  await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
  await expect(input).toHaveAttribute('aria-controls', panel.id);
  return panel;
}

/** Attend le retrait du panneau et le retour de `aria-expanded` à `false`. */
async function closed(input: HTMLElement): Promise<void> {
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull(), { timeout: 3000 });
  await expect(input).toHaveAttribute('aria-expanded', 'false');
}

/** Ferme le panneau avec Échap, puis retire le focus du champ. */
async function escape(input: HTMLElement): Promise<void> {
  press('Escape', input);
  await closed(input);
  input.blur();
}

/** Section « Champs » du catalogue : heure, pas de 15 minutes avec texte d'aide et champ désactivé. */
export const Fields = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Heure -->
<mat-form-field>
  <mat-label>Heure</mat-label>
  <input matInput [matTimepicker]="picker" />
  <mat-timepicker-toggle matIconSuffix [for]="picker" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker #picker />
</mat-form-field>

<!-- Pas personnalisé -->
<mat-form-field>
  <mat-label>Heure</mat-label>
  <input matInput [matTimepicker]="quart" />
  <mat-hint>Pas de 15 minutes</mat-hint>
  <mat-timepicker-toggle matIconSuffix [for]="quart" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker #quart interval="15m" />
</mat-form-field>

<!-- Désactivé -->
<mat-form-field>
  <mat-label>Heure</mat-label>
  <input matInput [matTimepicker]="inactif" disabled />
  <mat-timepicker-toggle matIconSuffix [for]="inactif" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker #inactif />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px; justify-content: center">
        <div>
          <span style="display: block">Heure</span>
          <mat-form-field>
            <mat-label>Heure</mat-label>
            <input matInput [matTimepicker]="picker" />
            <mat-timepicker-toggle matIconSuffix [for]="picker" aria-label="Ouvrir la liste des heures" />
            <mat-timepicker #picker />
          </mat-form-field>
        </div>
        <div>
          <span style="display: block">Pas personnalisé</span>
          <mat-form-field>
            <mat-label>Heure</mat-label>
            <input matInput [matTimepicker]="quart" />
            <mat-hint>Pas de 15 minutes</mat-hint>
            <mat-timepicker-toggle matIconSuffix [for]="quart" aria-label="Ouvrir la liste des heures" />
            <mat-timepicker #quart interval="15m" />
          </mat-form-field>
        </div>
        <div>
          <span style="display: block">Désactivé</span>
          <mat-form-field>
            <mat-label>Heure</mat-label>
            <input matInput [matTimepicker]="inactif" disabled />
            <mat-timepicker-toggle matIconSuffix [for]="inactif" aria-label="Ouvrir la liste des heures" />
            <mat-timepicker #inactif />
          </mat-form-field>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const [input, quarter, disabledInput] = canvas.getAllByRole('combobox', { name: 'Heure' });
    const [toggle, quarterToggle, disabledToggle] = canvas.getAllByRole('button', { name: TOGGLE });

    // Fermé : le champ et le bouton annoncent une liste.
    for (const element of [input, toggle]) {
      await expect(element).toHaveAttribute('aria-haspopup', 'listbox');
      await expect(element).toHaveAttribute('aria-expanded', 'false');
    }

    // Le bouton ouvre le panneau (48 options, une par demi-heure) ; choisir une option remplit le champ et ferme.
    await userEvent.click(toggle);
    const panel = await opened(input);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).toHaveAccessibleName('Heure');
    await expect(times(panel)).toHaveLength(48);
    await expect(steps(times(panel))).toEqual([30]);
    await userEvent.click(within(panel).getByRole('option', { name: '09:30' }));
    await closed(input);
    await expect(input).toHaveValue('09:30');

    // Rouvrir : l'heure du champ est l'option choisie et active ; Échap ferme sans changer la valeur.
    await userEvent.click(toggle);
    const reopened = await opened(input);
    const chosen = within(reopened).getByRole('option', { name: '09:30' });
    await expect(chosen).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', chosen.id));
    await escape(input);
    await expect(input).toHaveValue('09:30');

    // Clavier : la flèche bas ou haut ouvre, les flèches déplacent l'option active, Entrée la choisit.
    input.focus();
    press('ArrowDown', input);
    const keyboard = await opened(input);
    const active = (name: string) =>
      waitFor(() =>
        expect(input).toHaveAttribute('aria-activedescendant', within(keyboard).getByRole('option', { name }).id),
      );
    await active('09:30');
    press('ArrowDown', input);
    await active('10:00');
    press('Enter', input);
    await closed(input);
    await expect(input).toHaveValue('10:00');
    press('ArrowUp', input);
    await opened(input);
    await escape(input);

    // Pas personnalisé : une option toutes les 15 minutes.
    await expect(quarter).toHaveAccessibleDescription('Pas de 15 minutes');
    await userEvent.click(quarterToggle);
    const quarters = await opened(quarter);
    await expect(times(quarters)).toHaveLength(96);
    await expect(steps(times(quarters))).toEqual([15]);
    await escape(quarter);

    // Désactivé : champ et bouton désactivés, un clic n'ouvre rien.
    await expect(disabledInput).toBeDisabled();
    await expect(disabledToggle).toBeDisabled();
    // Clic sur l'élément `mat-timepicker-toggle`, qui écoute lui aussi le clic.
    disabledToggle.closest<HTMLElement>('mat-timepicker-toggle')!.click();
    disabledInput.click();
    await new Promise((resolve) => setTimeout(resolve, 300));
    await expect(screen.queryByRole('listbox')).toBeNull();
    await expect(disabledInput).toHaveAttribute('aria-expanded', 'false');
  },
});

/**
 * Les 7 couleurs du panneau ; le premier champ n'a aucune classe (panneau neutre de Material). Chaque champ a une heure
 * choisie : l'ouvrir montre le panneau, les options et l'option sélectionnée de sa couleur.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- heure = new Date(2026, 9, 15, 9, 30); -->
<mat-form-field>
  <mat-label>default</mat-label>
  <input matInput [matTimepicker]="picker" [value]="heure" />
  <mat-timepicker-toggle matIconSuffix [for]="picker" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker #picker />
</mat-form-field>

<!-- Même champ pour chaque couleur, seul le panelClass change -->
<mat-timepicker #picker panelClass="primary" />
<mat-timepicker #picker panelClass="secondary" />
<mat-timepicker #picker panelClass="tertiary" />
<mat-timepicker #picker panelClass="error" />
<mat-timepicker #picker panelClass="success" />
<mat-timepicker #picker panelClass="info" />
<mat-timepicker #picker panelClass="warning" />`,
      },
    },
  },
  render: () => ({
    props: { heure: new Date(2026, 9, 15, 9, 30) },
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, 200px); gap: 16px; justify-content: center; width: min(848px, 90vw)">
        ${COLOR_OPTIONS.map(
          (color) => `<mat-form-field>
          <mat-label>${color}</mat-label>
          <input matInput [matTimepicker]="${color}Picker" [value]="heure" />
          <mat-timepicker-toggle matIconSuffix [for]="${color}Picker" aria-label="Ouvrir la liste des heures" />
          <mat-timepicker #${color}Picker${color === 'default' ? '' : ` panelClass="${color}"`} />
        </mat-form-field>`,
        ).join('\n        ')}
      </div>
    `,
  }),
});

/** Section « Restrictions et ouverture » du catalogue : heures min et max, pas d'une heure et ouverture par le bouton seul. */
export const Restrictions = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Heures min et max -->
<mat-form-field>
  <mat-label>Heure (8 h – 18 h)</mat-label>
  <input matInput [matTimepicker]="borne" matTimepickerMin="08:00" matTimepickerMax="18:00" />
  <mat-timepicker-toggle matIconSuffix [for]="borne" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker #borne />
</mat-form-field>

<!-- Pas d’une heure -->
<mat-form-field>
  <mat-label>Heure</mat-label>
  <input matInput [matTimepicker]="heure" />
  <mat-timepicker-toggle matIconSuffix [for]="heure" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker #heure interval="1h" />
</mat-form-field>

<!-- Ouverture par le bouton seul -->
<mat-form-field>
  <mat-label>Heure</mat-label>
  <input matInput [matTimepicker]="bouton" [matTimepickerOpenOnClick]="false" />
  <mat-timepicker-toggle matIconSuffix [for]="bouton" aria-label="Ouvrir la liste des heures" />
  <mat-timepicker #bouton />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px; justify-content: center">
        <div>
          <span style="display: block">Heures min et max</span>
          <mat-form-field>
            <mat-label>Heure (8 h – 18 h)</mat-label>
            <input matInput [matTimepicker]="borne" matTimepickerMin="08:00" matTimepickerMax="18:00" />
            <mat-timepicker-toggle matIconSuffix [for]="borne" aria-label="Ouvrir la liste des heures" />
            <mat-timepicker #borne />
          </mat-form-field>
        </div>
        <div>
          <span style="display: block">Pas d’une heure</span>
          <mat-form-field>
            <mat-label>Heure</mat-label>
            <input matInput [matTimepicker]="heure" />
            <mat-timepicker-toggle matIconSuffix [for]="heure" aria-label="Ouvrir la liste des heures" />
            <mat-timepicker #heure interval="1h" />
          </mat-form-field>
        </div>
        <div>
          <span style="display: block">Ouverture par le bouton seul</span>
          <mat-form-field>
            <mat-label>Heure</mat-label>
            <input matInput [matTimepicker]="bouton" [matTimepickerOpenOnClick]="false" />
            <mat-timepicker-toggle matIconSuffix [for]="bouton" aria-label="Ouvrir la liste des heures" />
            <mat-timepicker #bouton />
          </mat-form-field>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const bounded = canvas.getByRole('combobox', { name: 'Heure (8 h – 18 h)' });
    const [hourly, byToggle] = canvas.getAllByRole('combobox', { name: 'Heure' });
    const [boundedToggle, hourlyToggle, byToggleToggle] = canvas.getAllByRole('button', { name: TOGGLE });

    // Bornes : de 8 h à 18 h, rien avant ni après. Un clic dans le champ ouvre aussi le panneau.
    await userEvent.click(bounded);
    const range = times(await opened(bounded));
    await expect(range[0]).toBe(8 * 60);
    await expect(range.at(-1)).toBe(18 * 60);
    await expect(range).toHaveLength(21);
    await escape(bounded);
    await userEvent.click(boundedToggle);
    await opened(bounded);
    await escape(bounded);

    // Pas d'une heure.
    await userEvent.click(hourlyToggle);
    const hours = times(await opened(hourly));
    await expect(hours).toHaveLength(24);
    await expect(steps(hours)).toEqual([60]);
    await escape(hourly);

    // Ouverture par le bouton seul : un clic dans le champ n'ouvre rien ; le bouton et les flèches ouvrent.
    await userEvent.click(byToggle);
    await new Promise((resolve) => setTimeout(resolve, 300));
    await expect(byToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(screen.queryByRole('listbox')).toBeNull();
    await userEvent.click(byToggleToggle);
    await opened(byToggle);
    await escape(byToggle);
    byToggle.focus();
    press('ArrowDown', byToggle);
    await opened(byToggle);
    await escape(byToggle);
  },
});
