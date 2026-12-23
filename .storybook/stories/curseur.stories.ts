import { moduleMetadata } from '@storybook/angular-vite';
import { MatSlider, MatSliderRangeThumb, MatSliderThumb } from '@angular/material/slider';
import { expect, waitFor } from 'storybook/test';
import preview from '../preview';

/**
 * Curseur (`mat-slider`) : mêmes exemples que la page `/composants/curseur` du catalogue.
 * La valeur est portée par l'`input` enfant (`matSliderThumb`, ou `matSliderStartThumb` / `matSliderEndThumb` pour une plage),
 * pas par `mat-slider`. Chaque `input` expose `role="slider"` (`input type="range"`) et n'a aucun nom par défaut : chaque exemple
 * écrit un `aria-label` (sans nom, axe signale `aria-input-field-name`). Le clavier est celui de l'`input` natif.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/slider.scss`),
 * sur les thèmes du design system uniquement ; `primary` est le défaut de Material (aucune classe). Sous une palette Material
 * (`azur`…), le curseur garde la couleur du thème.
 */
const meta = preview.meta({
  title: 'Formulaires/Curseur',
  component: MatSlider,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatSlider, MatSliderThumb, MatSliderRangeThumb] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatSlider.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['value', 'valueEnd', 'range', 'min', 'max', 'step', 'discrete', 'showTickMarks', 'color', 'disabled', 'label'] },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;

const DEFAULT_VALUE = 40;
const DEFAULT_VALUE_END = 70;
const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_STEP = 1;
const DEFAULT_LABEL = 'Volume';

interface PlaygroundArgs {
  value: number;
  valueEnd: number;
  range: boolean;
  min: number;
  max: number;
  step: number;
  discrete: boolean;
  showTickMarks: boolean;
  color: (typeof COLORS)[number];
  disabled: boolean;
  label: string;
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

/** Nombre fini tel quel (un contrôle `number` vidé donne `undefined`), sinon la valeur par défaut. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * HTML du curseur, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `min`, `max` et `step` ne sont écrits que s'ils diffèrent des défauts de Material ; `primary` n'écrit aucune classe.
 * `valueEnd` et les noms « Minimum » / « Maximum » ne servent qu'en plage ; `label` ne nomme que le curseur simple.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { range, discrete, showTickMarks, color, disabled, label } = args;
  const min = finite(args.min, DEFAULT_MIN);
  const max = finite(args.max, DEFAULT_MAX);
  const step = finite(args.step, DEFAULT_STEP);
  const value = finite(args.value, DEFAULT_VALUE);
  const valueEnd = finite(args.valueEnd, DEFAULT_VALUE_END);
  const attributes = [
    COLORS.some((candidate) => candidate === color) && color !== 'primary' ? `class="${color}"` : '',
    discrete ? 'discrete' : '',
    showTickMarks ? 'showTickMarks' : '',
    min !== DEFAULT_MIN ? `min="${min}"` : '',
    max !== DEFAULT_MAX ? `max="${max}"` : '',
    step !== DEFAULT_STEP ? `step="${step}"` : '',
    disabled ? 'disabled' : '',
  ]
    .filter(Boolean)
    .map((attribute) => ` ${attribute}`)
    .join('');
  const name = typeof label === 'string' ? label.trim() : '';
  const thumbs = range
    ? `  <input matSliderStartThumb value="${value}" aria-label="Minimum" />\n  <input matSliderEndThumb value="${valueEnd}" aria-label="Maximum" />`
    : `  <input matSliderThumb value="${value}" aria-label="${escapeAttribute(name || DEFAULT_LABEL)}" />`;
  return `<mat-slider${attributes}>\n${thumbs}\n</mat-slider>`;
}

/**
 * Le clavier de l'`input type="range"` est celui du navigateur : un `KeyboardEvent` synthétique n'a pas l'action native des
 * flèches (`isTrusted` faux). Le `play` règle donc la valeur de l'`input` puis envoie `input` et `change`, comme le fait la
 * touche ; Material relit alors la valeur (`aria-valuenow`, `aria-valuetext`, étiquette).
 */
function setValue(thumb: HTMLElement, value: number): void {
  const input = thumb as HTMLInputElement;
  input.value = String(value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Valeur (ou début de plage), fin de plage, plage, bornes, pas, étiquette de valeur, graduations, couleur, état et nom accessible
 * en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs. `valueEnd` n'est utilisé qu'avec `range` ;
 * `label` ne nomme que le curseur simple (une plage est nommée « Minimum » et « Maximum »). Les classes de couleur n'agissent
 * que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    value: DEFAULT_VALUE,
    valueEnd: DEFAULT_VALUE_END,
    range: false,
    min: DEFAULT_MIN,
    max: DEFAULT_MAX,
    step: DEFAULT_STEP,
    discrete: false,
    showTickMarks: false,
    color: 'primary',
    disabled: false,
    label: DEFAULT_LABEL,
  } as PlaygroundArgs,
  argTypes: {
    value: { control: 'number', description: 'Valeur du curseur, ou début de plage', table: { category: '' } },
    valueEnd: { control: 'number', description: 'Fin de plage ; utilisé seulement avec range', table: { category: '' } },
    range: { control: 'boolean', description: 'Plage : deux poignées « Minimum » et « Maximum »', table: { category: '' } },
    min: { control: 'number', description: 'Valeur minimale (défaut 0 : aucun attribut)', table: { category: '' } },
    max: { control: 'number', description: 'Valeur maximale (défaut 100 : aucun attribut)', table: { category: '' } },
    step: { control: 'number', description: 'Pas (défaut 1 : aucun attribut)', table: { category: '' } },
    discrete: { control: 'boolean', description: 'Étiquette de valeur au-dessus de la poignée', table: { category: '' } },
    showTickMarks: { control: 'boolean', description: 'Graduations, une par pas', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (primary : aucune)', table: { category: '' } },
    disabled: { control: 'boolean', description: 'Désactivé (le curseur n’a pas de mode désactivé focalisable)', table: { category: '' } },
    label: { control: 'text', description: 'Nom accessible du curseur simple (vide : « Volume »)' },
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

/** Section « Valeur unique » du catalogue : continu, avec étiquette, avec graduations. */
export const SingleValue = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Continu -->
<mat-slider>
  <input matSliderThumb value="40" aria-label="Volume" />
</mat-slider>

<!-- Avec étiquette -->
<mat-slider discrete min="0" max="100" step="10">
  <input matSliderThumb value="40" aria-label="Volume" />
</mat-slider>

<!-- Avec graduations -->
<mat-slider discrete showTickMarks min="0" max="100" step="10">
  <input matSliderThumb value="50" aria-label="Volume" />
</mat-slider>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div>
          <span style="display: block">Continu</span>
          <mat-slider>
            <input matSliderThumb value="40" aria-label="Volume" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">Avec étiquette</span>
          <mat-slider discrete min="0" max="100" step="10">
            <input matSliderThumb value="40" aria-label="Volume" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">Avec graduations</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10">
            <input matSliderThumb value="50" aria-label="Volume" />
          </mat-slider>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const sliders = canvas.getAllByRole('slider', { name: 'Volume' });
    await expect(sliders).toHaveLength(3);
    const [continuous, labelled, ticks] = sliders;
    await expect(continuous).toHaveValue('40');
    await expect(labelled).toHaveValue('40');
    await expect(ticks).toHaveValue('50');
    // Material laisse les attributs natifs de l'`input type="range"` : bornes et pas.
    await expect(continuous).toHaveAttribute('min', '0');
    await expect(continuous).toHaveAttribute('max', '100');
    await expect(continuous).toHaveAttribute('step', '1');
    await expect(labelled).toHaveAttribute('step', '10');
    await expect(ticks).toHaveAttribute('step', '10');
    for (const slider of sliders) {
      await expect(slider).toBeEnabled();
    }
    // Les changements de valeur passent par l'`input` : Material relit la valeur et met à jour `aria-valuetext`.
    setValue(continuous, 41);
    await waitFor(() => expect(continuous).toHaveValue('41'));
    await waitFor(() => expect(continuous).toHaveAttribute('aria-valuetext', '41'));
    // Au-delà du maximum et en deçà du minimum, la valeur est bornée.
    setValue(continuous, 500);
    await waitFor(() => expect(continuous).toHaveValue('100'));
    setValue(continuous, -20);
    await waitFor(() => expect(continuous).toHaveValue('0'));
  },
});

/** Section « Plage et états » du catalogue : plage de valeurs (deux poignées) et curseur désactivé. */
export const RangeAndStates = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Plage de valeurs -->
<mat-slider min="0" max="100">
  <input matSliderStartThumb value="20" aria-label="Minimum" />
  <input matSliderEndThumb value="70" aria-label="Maximum" />
</mat-slider>

<!-- Désactivé -->
<mat-slider disabled>
  <input matSliderThumb value="40" aria-label="Volume" />
</mat-slider>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div>
          <span style="display: block">Plage de valeurs</span>
          <mat-slider min="0" max="100">
            <input matSliderStartThumb value="20" aria-label="Minimum" />
            <input matSliderEndThumb value="70" aria-label="Maximum" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">Désactivé</span>
          <mat-slider disabled>
            <input matSliderThumb value="40" aria-label="Volume" />
          </mat-slider>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Une plage a deux curseurs ; le désactivé en est un troisième : trois `role="slider"` au total.
    await expect(canvas.getAllByRole('slider')).toHaveLength(3);
    const minimum = canvas.getByRole('slider', { name: 'Minimum' });
    const maximum = canvas.getByRole('slider', { name: 'Maximum' });
    await expect(minimum).toHaveValue('20');
    await expect(maximum).toHaveValue('70');
    await expect(minimum).toBeEnabled();
    await expect(maximum).toBeEnabled();
    // Les poignées ne se croisent pas : le minimum ne dépasse pas le maximum.
    setValue(minimum, 90);
    await waitFor(() => expect(minimum).toHaveValue('70'));
    await expect(maximum).toHaveValue('70');
    const disabled = canvas.getByRole('slider', { name: 'Volume' });
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveValue('40');
  },
});

/** Section « Étiquettes et pas » du catalogue : étiquette formatée (`displayWith`), plage avec graduations, pas décimal. */
export const LabelsAndSteps = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Étiquette formatée -->
<mat-slider discrete min="0" max="100" step="5" [displayWith]="pourcentage">
  <input matSliderThumb value="35" aria-label="Opacité" />
</mat-slider>

pourcentage = (valeur: number) => valeur + ' %';

<!-- Plage avec graduations -->
<mat-slider discrete showTickMarks min="0" max="100" step="10">
  <input matSliderStartThumb value="20" aria-label="Minimum" />
  <input matSliderEndThumb value="70" aria-label="Maximum" />
</mat-slider>

<!-- Pas décimal -->
<mat-slider discrete min="0" max="5" step="0.5">
  <input matSliderThumb value="2.5" aria-label="Note" />
</mat-slider>`,
      },
    },
  },
  render: () => ({
    props: { pourcentage: (valeur: number): string => `${valeur} %` },
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div>
          <span style="display: block">Étiquette formatée</span>
          <mat-slider discrete min="0" max="100" step="5" [displayWith]="pourcentage">
            <input matSliderThumb value="35" aria-label="Opacité" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">Plage avec graduations</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10">
            <input matSliderStartThumb value="20" aria-label="Minimum" />
            <input matSliderEndThumb value="70" aria-label="Maximum" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">Pas décimal</span>
          <mat-slider discrete min="0" max="5" step="0.5">
            <input matSliderThumb value="2.5" aria-label="Note" />
          </mat-slider>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const opacity = canvas.getByRole('slider', { name: 'Opacité' });
    await expect(opacity).toHaveValue('35');
    // `displayWith` : Material pose le texte formaté sur l'`input`.
    await expect(opacity).toHaveAttribute('aria-valuetext', '35 %');
    setValue(opacity, 40);
    await waitFor(() => expect(opacity).toHaveAttribute('aria-valuetext', '40 %'));

    const minimum = canvas.getByRole('slider', { name: 'Minimum' });
    const maximum = canvas.getByRole('slider', { name: 'Maximum' });
    await expect(minimum).toHaveValue('20');
    await expect(maximum).toHaveValue('70');
    await expect(minimum).toHaveAttribute('step', '10');

    const note = canvas.getByRole('slider', { name: 'Note' });
    await expect(note).toHaveValue('2.5');
    await expect(note).toHaveAttribute('min', '0');
    await expect(note).toHaveAttribute('max', '5');
    await expect(note).toHaveAttribute('step', '0.5');
    // Un pas décimal : la valeur suivante est 3, pas 3,5 d'un coup ; au-delà du maximum elle est bornée à 5.
    setValue(note, 3);
    await waitFor(() => expect(note).toHaveValue('3'));
    setValue(note, 5.5);
    await waitFor(() => expect(note).toHaveValue('5'));
  },
});

/** Les 7 couleurs, curseurs avec étiquette et graduations : la première (primary) n'a aucune classe. La piste active, la poignée, l'étiquette et les graduations actives prennent la couleur. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-slider discrete showTickMarks min="0" max="100" step="10">
  <input matSliderThumb value="40" aria-label="Volume primary" />
</mat-slider>
<mat-slider discrete showTickMarks min="0" max="100" step="10" class="secondary">
  <input matSliderThumb value="40" aria-label="Volume secondary" />
</mat-slider>
<mat-slider discrete showTickMarks min="0" max="100" step="10" class="tertiary">
  <input matSliderThumb value="40" aria-label="Volume tertiary" />
</mat-slider>
<mat-slider discrete showTickMarks min="0" max="100" step="10" class="error">
  <input matSliderThumb value="40" aria-label="Volume error" />
</mat-slider>
<mat-slider discrete showTickMarks min="0" max="100" step="10" class="success">
  <input matSliderThumb value="40" aria-label="Volume success" />
</mat-slider>
<mat-slider discrete showTickMarks min="0" max="100" step="10" class="info">
  <input matSliderThumb value="40" aria-label="Volume info" />
</mat-slider>
<mat-slider discrete showTickMarks min="0" max="100" step="10" class="warning">
  <input matSliderThumb value="40" aria-label="Volume warning" />
</mat-slider>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div>
          <span style="display: block">primary</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10">
            <input matSliderThumb value="40" aria-label="Volume primary" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">secondary</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10" class="secondary">
            <input matSliderThumb value="40" aria-label="Volume secondary" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">tertiary</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10" class="tertiary">
            <input matSliderThumb value="40" aria-label="Volume tertiary" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">error</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10" class="error">
            <input matSliderThumb value="40" aria-label="Volume error" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">success</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10" class="success">
            <input matSliderThumb value="40" aria-label="Volume success" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">info</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10" class="info">
            <input matSliderThumb value="40" aria-label="Volume info" />
          </mat-slider>
        </div>
        <div>
          <span style="display: block">warning</span>
          <mat-slider discrete showTickMarks min="0" max="100" step="10" class="warning">
            <input matSliderThumb value="40" aria-label="Volume warning" />
          </mat-slider>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const sliders = canvas.getAllByRole('slider', { name: /^Volume / });
    await expect(sliders).toHaveLength(7);
    for (const slider of sliders) {
      await expect(slider).toHaveValue('40');
      await expect(slider).toBeEnabled();
    }
  },
});
