import { moduleMetadata } from '@storybook/angular-vite';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { expect } from 'storybook/test';
import preview from '../preview';

/**
 * Indicateur circulaire (`mat-progress-spinner`) : mêmes exemples que la page `/composants/indicateur-circulaire` du catalogue.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/progress-spinner.scss`),
 * sur les thèmes du design system uniquement ; `primary` est le défaut de Material (aucune classe). Sous une palette Material
 * (`azur`…), l'indicateur garde la couleur du thème. Seul l'arc (indicateur actif) est coloré : il n'y a pas de piste.
 * L'indicateur n'a aucun nom par défaut : chaque exemple écrit un `aria-label` (sans nom, axe signale `aria-progressbar-name`).
 * `aria-valuenow` est posé par Material sauf en `indeterminate`. Diamètre et épaisseur se règlent par `diameter` et `strokeWidth`.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Indicateur circulaire',
  component: MatProgressSpinner,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatProgressSpinner] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatProgressSpinner.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['mode', 'value', 'diameter', 'strokeWidth', 'ariaLabel', 'color'] } },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const MODES = ['determinate', 'indeterminate'] as const;

const DEFAULT_VALUE = 65;
const DEFAULT_DIAMETER = 100;
const DEFAULT_LABEL = 'Chargement';

interface PlaygroundArgs {
  mode: (typeof MODES)[number];
  value: number;
  diameter: number;
  strokeWidth: number | undefined;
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

/** Pourcentage écrit dans le code : nombre fini borné à 0–100 (comme Material à l'exécution), sans arrondi ; sinon la valeur par défaut. */
function percent(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
}

/** Nombre strictement positif (diamètre, épaisseur) ; sinon `undefined`. */
function positive(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

/**
 * HTML de l'indicateur, sur une ligne : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `value` n'est écrit qu'en `determinate`, `diameter` que s'il diffère du défaut de Material (100), `strokeWidth` que s'il est renseigné ;
 * `primary` n'écrit aucune classe.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { mode, value, diameter, strokeWidth, color, ariaLabel } = args;
  const known = MODES.find((candidate) => candidate === mode) ?? 'determinate';
  const label = typeof ariaLabel === 'string' ? ariaLabel.trim() : '';
  const size = positive(diameter);
  const stroke = positive(strokeWidth);
  const attributes = [
    `mode="${known}"`,
    known === 'determinate' ? `value="${percent(value, DEFAULT_VALUE)}"` : '',
    size !== undefined && size !== DEFAULT_DIAMETER ? `diameter="${size}"` : '',
    stroke !== undefined ? `strokeWidth="${stroke}"` : '',
    COLORS.some((candidate) => candidate === color) && color !== 'primary' ? `class="${color}"` : '',
    `aria-label="${escapeAttribute(label || DEFAULT_LABEL)}"`,
  ].filter(Boolean);
  return `<mat-progress-spinner ${attributes.join(' ')} />`;
}

/**
 * Mode, valeur, diamètre, épaisseur, nom accessible et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * `value` est sans effet visible en `indeterminate` ; sans `strokeWidth`, Material prend le dixième du diamètre.
 * Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    mode: 'determinate',
    value: DEFAULT_VALUE,
    diameter: DEFAULT_DIAMETER,
    strokeWidth: undefined,
    ariaLabel: DEFAULT_LABEL,
    color: 'primary',
  } as PlaygroundArgs,
  argTypes: {
    mode: { control: 'inline-radio', options: MODES, description: 'Mode : determinate ou indeterminate', table: { category: '' } },
    value: {
      control: { type: 'range', min: 0, max: 100, step: 1 },
      description: 'Progression de 0 à 100 ; sans effet visible en indeterminate',
      table: { category: '' },
    },
    diameter: { control: { type: 'number', min: 16, max: 200, step: 1 }, description: 'Diamètre en px (défaut de Material : 100)', table: { category: '' } },
    strokeWidth: {
      control: { type: 'number', min: 1, max: 40, step: 1 },
      description: 'Épaisseur du trait en px (vide : un dixième du diamètre)',
      table: { category: '' },
    },
    ariaLabel: { control: 'text', description: 'Nom accessible (vide : « Chargement »)' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (primary : aucune)', table: { category: '' } },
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

/** Section « Modes » du catalogue : déterminé (65 %) et indéterminé. */
export const Modes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-progress-spinner mode="determinate" value="65" aria-label="Chargement" />
<mat-progress-spinner mode="indeterminate" aria-label="Chargement" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; gap: 32px; align-items: center">
        <div style="text-align: center"><span style="display: block">Déterminé</span><mat-progress-spinner mode="determinate" value="65" aria-label="Chargement" /></div>
        <div style="text-align: center"><span style="display: block">Indéterminé</span><mat-progress-spinner mode="indeterminate" aria-label="Chargement" /></div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const spinners = canvas.getAllByRole('progressbar', { name: 'Chargement' });
    await expect(spinners).toHaveLength(2);
    for (const spinner of spinners) {
      await expect(spinner).toHaveAttribute('aria-valuemin', '0');
      await expect(spinner).toHaveAttribute('aria-valuemax', '100');
    }
    const [determinate, indeterminate] = spinners;
    await expect(determinate).toHaveAttribute('aria-valuenow', '65');
    // Pas de valeur courante en indéterminé.
    await expect(indeterminate).not.toHaveAttribute('aria-valuenow');
  },
});

/** Section « Dimensions » du catalogue : diamètres 24, 48 et 96 (indéterminé), puis épaisseurs 2 et 10 (déterminé, 65 %). */
export const Sizes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-progress-spinner mode="indeterminate" diameter="24" aria-label="Chargement" />
<mat-progress-spinner mode="indeterminate" diameter="48" aria-label="Chargement" />
<mat-progress-spinner mode="indeterminate" diameter="96" aria-label="Chargement" />

<mat-progress-spinner mode="determinate" value="65" strokeWidth="2" aria-label="Chargement" />
<mat-progress-spinner mode="determinate" value="65" strokeWidth="10" aria-label="Chargement" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block; margin-bottom: 8px">Diamètres</span>
          <div style="display: flex; gap: 24px; align-items: center">
            <mat-progress-spinner mode="indeterminate" diameter="24" aria-label="Chargement" />
            <mat-progress-spinner mode="indeterminate" diameter="48" aria-label="Chargement" />
            <mat-progress-spinner mode="indeterminate" diameter="96" aria-label="Chargement" />
          </div>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Épaisseurs</span>
          <div style="display: flex; gap: 24px; align-items: center">
            <mat-progress-spinner mode="determinate" value="65" strokeWidth="2" aria-label="Chargement" />
            <mat-progress-spinner mode="determinate" value="65" strokeWidth="10" aria-label="Chargement" />
          </div>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const spinners = canvas.getAllByRole('progressbar', { name: 'Chargement' });
    await expect(spinners).toHaveLength(5);
    for (const spinner of spinners) {
      await expect(spinner).toHaveAttribute('aria-valuemin', '0');
      await expect(spinner).toHaveAttribute('aria-valuemax', '100');
    }
    // Diamètres : la taille rendue vaut `diameter` (indéterminé : pas de valeur courante).
    const diameters = [24, 48, 96];
    for (const [index, diameter] of diameters.entries()) {
      const box = spinners[index].getBoundingClientRect();
      await expect(spinners[index]).not.toHaveAttribute('aria-valuenow');
      await expect(Math.round(box.width)).toBe(diameter);
      await expect(Math.round(box.height)).toBe(diameter);
    }
    // Épaisseurs : déterminé à 65 %, diamètre par défaut de Material (100).
    for (const spinner of spinners.slice(3)) {
      await expect(spinner).toHaveAttribute('aria-valuenow', '65');
      await expect(Math.round(spinner.getBoundingClientRect().width)).toBe(100);
    }
  },
});

/** Les 7 couleurs, indicateurs déterminés à 65 % et de 48 px : le premier (primary) n'a aucune classe. L'arc prend la couleur, il n'y a pas de piste. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-progress-spinner mode="determinate" value="65" diameter="48" aria-label="Chargement" />
<mat-progress-spinner mode="determinate" value="65" diameter="48" class="secondary" aria-label="Chargement" />
<mat-progress-spinner mode="determinate" value="65" diameter="48" class="tertiary" aria-label="Chargement" />
<mat-progress-spinner mode="determinate" value="65" diameter="48" class="error" aria-label="Chargement" />
<mat-progress-spinner mode="determinate" value="65" diameter="48" class="success" aria-label="Chargement" />
<mat-progress-spinner mode="determinate" value="65" diameter="48" class="info" aria-label="Chargement" />
<mat-progress-spinner mode="determinate" value="65" diameter="48" class="warning" aria-label="Chargement" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, auto); gap: 24px 32px; justify-items: center">
        <div style="text-align: center"><span style="display: block">primary</span><mat-progress-spinner mode="determinate" value="65" diameter="48" aria-label="Chargement" /></div>
        <div style="text-align: center"><span style="display: block">secondary</span><mat-progress-spinner mode="determinate" value="65" diameter="48" class="secondary" aria-label="Chargement" /></div>
        <div style="text-align: center"><span style="display: block">tertiary</span><mat-progress-spinner mode="determinate" value="65" diameter="48" class="tertiary" aria-label="Chargement" /></div>
        <div style="text-align: center"><span style="display: block">error</span><mat-progress-spinner mode="determinate" value="65" diameter="48" class="error" aria-label="Chargement" /></div>
        <div style="text-align: center"><span style="display: block">success</span><mat-progress-spinner mode="determinate" value="65" diameter="48" class="success" aria-label="Chargement" /></div>
        <div style="text-align: center"><span style="display: block">info</span><mat-progress-spinner mode="determinate" value="65" diameter="48" class="info" aria-label="Chargement" /></div>
        <div style="text-align: center"><span style="display: block">warning</span><mat-progress-spinner mode="determinate" value="65" diameter="48" class="warning" aria-label="Chargement" /></div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const spinners = canvas.getAllByRole('progressbar', { name: 'Chargement' });
    await expect(spinners).toHaveLength(7);
    for (const spinner of spinners) {
      await expect(spinner).toHaveAttribute('aria-valuemin', '0');
      await expect(spinner).toHaveAttribute('aria-valuemax', '100');
      await expect(spinner).toHaveAttribute('aria-valuenow', '65');
    }
  },
});
