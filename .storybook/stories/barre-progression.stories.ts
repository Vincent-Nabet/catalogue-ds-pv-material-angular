import { moduleMetadata } from '@storybook/angular-vite';
import { MatProgressBar } from '@angular/material/progress-bar';
import { expect } from 'storybook/test';
import preview from '../preview';

/**
 * Barre de progression (`mat-progress-bar`) : mêmes exemples que la page `/composants/barre-progression` du catalogue.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/progress-bar.scss`),
 * sur les thèmes du design system uniquement ; `primary` est le défaut de Material (aucune classe). Sous une palette Material
 * (`azur`…), la barre garde la couleur du thème.
 * La barre n'a aucun nom par défaut : chaque exemple écrit un `aria-label` (sans nom, axe signale `aria-progressbar-name`).
 * `aria-valuenow` est posé par Material sauf en `indeterminate` et `query`.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Barre de progression',
  component: MatProgressBar,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatProgressBar] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatProgressBar.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: { layout: 'centered', controls: { include: ['mode', 'value', 'bufferValue', 'ariaLabel', 'color'] } },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const MODES = ['determinate', 'indeterminate', 'buffer', 'query'] as const;

const DEFAULT_VALUE = 60;
const DEFAULT_BUFFER_VALUE = 70;
const DEFAULT_LABEL = 'Chargement';

interface PlaygroundArgs {
  mode: (typeof MODES)[number];
  value: number;
  bufferValue: number;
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

/**
 * HTML de la barre, sur une ligne : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `value` n'est écrit qu'en `determinate` et `buffer`, `bufferValue` qu'en `buffer` ; `primary` n'écrit aucune classe.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { mode, value, bufferValue, color, ariaLabel } = args;
  const known = MODES.find((candidate) => candidate === mode) ?? 'determinate';
  const label = typeof ariaLabel === 'string' ? ariaLabel.trim() : '';
  const attributes = [
    `mode="${known}"`,
    known === 'determinate' || known === 'buffer' ? `value="${percent(value, DEFAULT_VALUE)}"` : '',
    known === 'buffer' ? `bufferValue="${percent(bufferValue, DEFAULT_BUFFER_VALUE)}"` : '',
    COLORS.some((candidate) => candidate === color) && color !== 'primary' ? `class="${color}"` : '',
    `aria-label="${escapeAttribute(label || DEFAULT_LABEL)}"`,
  ].filter(Boolean);
  return `<mat-progress-bar ${attributes.join(' ')} />`;
}

/**
 * Mode, valeur, tampon, nom accessible et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * `value` est sans effet visible en `indeterminate` et `query` ; `bufferValue` n'est utilisé qu'en `buffer`.
 * Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: { mode: 'determinate', value: DEFAULT_VALUE, bufferValue: DEFAULT_BUFFER_VALUE, ariaLabel: DEFAULT_LABEL, color: 'primary' } as PlaygroundArgs,
  argTypes: {
    mode: { control: 'inline-radio', options: MODES, description: 'Mode : determinate, indeterminate, buffer ou query', table: { category: '' } },
    value: {
      control: { type: 'range', min: 0, max: 100, step: 1 },
      description: 'Progression de 0 à 100 ; sans effet visible en indeterminate et query',
      table: { category: '' },
    },
    bufferValue: {
      control: { type: 'range', min: 0, max: 100, step: 1 },
      description: 'Tampon de 0 à 100 ; utilisé seulement en buffer',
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
  render: (args) => ({ template: `<div style="width: 320px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>` }),
});

/** Section « Modes » du catalogue : déterminé, indéterminé, tampon et requête (de droite à gauche). */
export const Modes = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />
<mat-progress-bar mode="indeterminate" aria-label="Chargement" />
<mat-progress-bar mode="buffer" value="40" bufferValue="70" aria-label="Chargement" />
<mat-progress-bar mode="query" aria-label="Chargement" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div><span style="display: block">Déterminé</span><mat-progress-bar mode="determinate" value="60" aria-label="Chargement" /></div>
        <div><span style="display: block">Indéterminé</span><mat-progress-bar mode="indeterminate" aria-label="Chargement" /></div>
        <div><span style="display: block">Tampon</span><mat-progress-bar mode="buffer" value="40" bufferValue="70" aria-label="Chargement" /></div>
        <div><span style="display: block">Requête</span><mat-progress-bar mode="query" aria-label="Chargement" /></div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const bars = canvas.getAllByRole('progressbar', { name: 'Chargement' });
    await expect(bars).toHaveLength(4);
    for (const bar of bars) {
      await expect(bar).toHaveAttribute('aria-valuemin', '0');
      await expect(bar).toHaveAttribute('aria-valuemax', '100');
      // La barre n'est pas dans l'ordre de tabulation.
      await expect(bar).toHaveAttribute('tabindex', '-1');
    }
    const [determinate, indeterminate, buffer, query] = bars;
    await expect(determinate).toHaveAttribute('aria-valuenow', '60');
    // Pas de valeur courante en indéterminé ni en requête ; en tampon, aria-valuenow est la valeur, jamais le tampon.
    await expect(indeterminate).not.toHaveAttribute('aria-valuenow');
    await expect(buffer).toHaveAttribute('aria-valuenow', '40');
    await expect(query).not.toHaveAttribute('aria-valuenow');
  },
});

/** Section « Valeurs limites » du catalogue : 0 % et 100 %. */
export const Limits = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-progress-bar mode="determinate" value="0" aria-label="Chargement" />
<mat-progress-bar mode="determinate" value="100" aria-label="Chargement" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div><span style="display: block">0 %</span><mat-progress-bar mode="determinate" value="0" aria-label="Chargement" /></div>
        <div><span style="display: block">100 %</span><mat-progress-bar mode="determinate" value="100" aria-label="Chargement" /></div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const bars = canvas.getAllByRole('progressbar', { name: 'Chargement' });
    await expect(bars).toHaveLength(2);
    for (const bar of bars) {
      await expect(bar).toHaveAttribute('aria-valuemin', '0');
      await expect(bar).toHaveAttribute('aria-valuemax', '100');
      await expect(bar).toHaveAttribute('tabindex', '-1');
    }
    await expect(bars[0]).toHaveAttribute('aria-valuenow', '0');
    await expect(bars[1]).toHaveAttribute('aria-valuenow', '100');
  },
});

/** Les 7 couleurs, barres déterminées à 60 % : la première (primary) n'a aucune classe. L'indicateur prend la couleur, la piste son conteneur. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-progress-bar mode="determinate" value="60" aria-label="Chargement" />
<mat-progress-bar mode="determinate" value="60" class="secondary" aria-label="Chargement" />
<mat-progress-bar mode="determinate" value="60" class="tertiary" aria-label="Chargement" />
<mat-progress-bar mode="determinate" value="60" class="error" aria-label="Chargement" />
<mat-progress-bar mode="determinate" value="60" class="success" aria-label="Chargement" />
<mat-progress-bar mode="determinate" value="60" class="info" aria-label="Chargement" />
<mat-progress-bar mode="determinate" value="60" class="warning" aria-label="Chargement" />`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px">
        <div><span style="display: block">primary</span><mat-progress-bar mode="determinate" value="60" aria-label="Chargement" /></div>
        <div><span style="display: block">secondary</span><mat-progress-bar mode="determinate" value="60" class="secondary" aria-label="Chargement" /></div>
        <div><span style="display: block">tertiary</span><mat-progress-bar mode="determinate" value="60" class="tertiary" aria-label="Chargement" /></div>
        <div><span style="display: block">error</span><mat-progress-bar mode="determinate" value="60" class="error" aria-label="Chargement" /></div>
        <div><span style="display: block">success</span><mat-progress-bar mode="determinate" value="60" class="success" aria-label="Chargement" /></div>
        <div><span style="display: block">info</span><mat-progress-bar mode="determinate" value="60" class="info" aria-label="Chargement" /></div>
        <div><span style="display: block">warning</span><mat-progress-bar mode="determinate" value="60" class="warning" aria-label="Chargement" /></div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const bars = canvas.getAllByRole('progressbar', { name: 'Chargement' });
    await expect(bars).toHaveLength(7);
    for (const bar of bars) {
      await expect(bar).toHaveAttribute('aria-valuemin', '0');
      await expect(bar).toHaveAttribute('aria-valuemax', '100');
      await expect(bar).toHaveAttribute('aria-valuenow', '60');
      await expect(bar).toHaveAttribute('tabindex', '-1');
    }
  },
});
