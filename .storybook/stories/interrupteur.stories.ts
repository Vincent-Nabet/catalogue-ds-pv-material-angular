import { Component } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { expect, fireEvent } from 'storybook/test';
import preview from '../preview';

/**
 * Interrupteur (`mat-slide-toggle`) : mêmes exemples que la page `/composants/interrupteur` du catalogue.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (thèmes du design system, état allumé ;
 * `primary` : aucune classe). Seule la story `SquareShape` change la forme, par des jetons posés sur son composant.
 */
const meta = preview.meta({
  title: 'Formulaires/Interrupteur',
  component: MatSlideToggle,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatSlideToggle] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatSlideToggle.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['checked', 'color', 'state', 'hideIcon', 'labelPosition', 'fullWidth', 'label', 'ariaLabel'] },
  },
});

/** Forme carrée : jetons de forme limités aux interrupteurs de ce composant (encapsulation émulée). */
@Component({
  selector: 'app-interrupteur-carre',
  imports: [MatSlideToggle],
  template: `
    <mat-slide-toggle class="carre">Éteint</mat-slide-toggle>
    <mat-slide-toggle class="carre" checked>Allumé</mat-slide-toggle>
  `,
  // Le SCSS inline n'est pas compilé dans `.storybook/` : propriétés CSS que produit
  // `mat.slide-toggle-overrides((track-shape: …, handle-shape: …))`, limitées à ce composant.
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }

    .carre {
      --mat-slide-toggle-track-shape: var(--mat-sys-corner-small);
      --mat-slide-toggle-handle-shape: var(--mat-sys-corner-extra-small);
    }
  `,
})
class InterrupteurCarre {}

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const STATES = ['enabled', 'disabled', 'disabled (focusable)'] as const;
const LABEL_POSITIONS = ['after', 'before'] as const;

interface PlaygroundArgs {
  checked: boolean;
  color: (typeof COLORS)[number];
  state: (typeof STATES)[number];
  hideIcon: boolean;
  labelPosition: (typeof LABEL_POSITIONS)[number];
  fullWidth: boolean;
  label: string;
  ariaLabel: string;
}

/** Échappe le texte pour un gabarit Angular (HTML, interpolation et blocs de contrôle). */
function escapeTemplate(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;')
    .replace(/@/g, '&#64;');
}

/** Classe de couleur : liste blanche (jamais une classe hors des 6) ; `primary`, absent ou inconnu : aucune classe. */
function colorClass(color: string | undefined): string {
  return COLORS.some((known) => known === color) && color !== 'primary' ? `class="${color}"` : '';
}

/**
 * HTML de l'interrupteur, sur une ligne : sert au rendu et au code d'intégration de la page Docs.
 * `after` est la position par défaut (aucun attribut) ; sans libellé visible, l'interrupteur est nommé par `aria-label`.
 */
function playgroundHtml({ checked, color, state, hideIcon, labelPosition, fullWidth, label, ariaLabel }: PlaygroundArgs): string {
  const text = label.trim();
  const attributes = [
    colorClass(color),
    checked ? 'checked' : '',
    hideIcon ? 'hideIcon' : '',
    labelPosition === 'before' ? 'labelPosition="before"' : '',
    fullWidth ? '[fullWidth]="true"' : '',
    state === 'disabled' ? 'disabled' : state === 'disabled (focusable)' ? '[disabledInteractive]="true" disabled' : '',
    text ? '' : `aria-label="${escapeTemplate(ariaLabel.trim() || 'Interrupteur')}"`,
  ]
    .filter(Boolean)
    .map((attribute) => ` ${attribute}`)
    .join('');
  return text ? `<mat-slide-toggle${attributes}>${escapeTemplate(text)}</mat-slide-toggle>` : `<mat-slide-toggle${attributes} />`;
}

/**
 * Tous les réglages en contrôles. Le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * Les états survol, appui et focus ne peuvent pas être forcés par Storybook : survoler, cliquer ou tabuler l'interrupteur.
 */
export const Playground = meta.story({
  args: {
    checked: false,
    color: 'primary',
    state: 'enabled',
    hideIcon: false,
    labelPosition: 'after',
    fullWidth: false,
    label: 'Libellé',
    ariaLabel: 'Mode avion',
  } as PlaygroundArgs,
  argTypes: {
    checked: { control: 'boolean', description: 'Allumé', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur de l’état allumé (primary : aucune)', table: { category: '' } },
    state: { control: 'inline-radio', options: STATES, description: 'disabled, ou disabled avec disabledInteractive' },
    hideIcon: { control: 'boolean', description: "Masque l'icône de la poignée", table: { category: '' } },
    labelPosition: { control: 'inline-radio', options: LABEL_POSITIONS, description: 'Position du libellé (after : aucun attribut)', table: { category: '' } },
    fullWidth: { control: 'boolean', description: "Occupe toute la largeur, l'interrupteur à une extrémité", table: { category: '' } },
    label: { control: 'text', description: "Texte visible (vide : interrupteur sans libellé visible, nommé par ariaLabel)" },
    ariaLabel: { control: 'text', description: 'Nom accessible, utilisé seulement quand label est vide', table: { category: '' } },
  },
  parameters: {
    layout: 'padded',
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as PlaygroundArgs),
      },
    },
  },
  render: (args) => ({ template: playgroundHtml(args as unknown as PlaygroundArgs) }),
});

/** Les 7 couleurs, interrupteurs allumés : seul l'état allumé est coloré. La première (primary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- Seul l’état allumé est coloré ; éteint et désactivé gardent le rendu du thème -->
<mat-slide-toggle checked>primary</mat-slide-toggle>
<mat-slide-toggle class="secondary" checked>secondary</mat-slide-toggle>
<mat-slide-toggle class="tertiary" checked>tertiary</mat-slide-toggle>
<mat-slide-toggle class="error" checked>error</mat-slide-toggle>
<mat-slide-toggle class="success" checked>success</mat-slide-toggle>
<mat-slide-toggle class="info" checked>info</mat-slide-toggle>
<mat-slide-toggle class="warning" checked>warning</mat-slide-toggle>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 8px">
        ${COLORS.map((color) => `<mat-slide-toggle ${colorClass(color)} checked>${color}</mat-slide-toggle>`).join('')}
      </div>
    `,
  }),
});

/** Éteint et allumé : clic, Espace et Entrée basculent l'interrupteur. */
export const States = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-slide-toggle>Désactivé</mat-slide-toggle>
<mat-slide-toggle checked>Activé</mat-slide-toggle>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 16px">
        <mat-slide-toggle>Désactivé</mat-slide-toggle>
        <mat-slide-toggle checked>Activé</mat-slide-toggle>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const off = canvas.getByRole('switch', { name: 'Désactivé' });
    const on = canvas.getByRole('switch', { name: 'Activé' });
    await expect(off).toHaveAttribute('aria-checked', 'false');
    await expect(on).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(off);
    await expect(off).toHaveAttribute('aria-checked', 'true');

    off.focus();
    await userEvent.keyboard(' ');
    await expect(off).toHaveAttribute('aria-checked', 'false');

    await userEvent.keyboard('{Enter}');
    await expect(off).toHaveAttribute('aria-checked', 'true');
    await expect(on).toHaveAttribute('aria-checked', 'true');
  },
});

/** Sans icône dans la poignée, et libellé avant l'interrupteur. */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-slide-toggle checked hideIcon>Sans icône</mat-slide-toggle>
<mat-slide-toggle labelPosition="before">Libellé avant</mat-slide-toggle>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 16px">
        <mat-slide-toggle checked hideIcon>Sans icône</mat-slide-toggle>
        <mat-slide-toggle labelPosition="before">Libellé avant</mat-slide-toggle>
      </div>
    `,
  }),
});

/** Section « Inactifs » du catalogue : un interrupteur inactif ne bascule pas et ne prend pas le focus. */
export const Disabled = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-slide-toggle disabled>Désactivé</mat-slide-toggle>
<mat-slide-toggle checked disabled>Activé</mat-slide-toggle>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 16px">
        <mat-slide-toggle disabled>Désactivé</mat-slide-toggle>
        <mat-slide-toggle checked disabled>Activé</mat-slide-toggle>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const off = canvas.getByRole('switch', { name: 'Désactivé' });
    const on = canvas.getByRole('switch', { name: 'Activé' });
    await expect(off).toBeDisabled();
    await expect(on).toBeDisabled();

    // userEvent refuse d'agir sur un élément inactif : fireEvent prouve que l'état ne change pas.
    await fireEvent.click(off);
    await fireEvent.click(on);
    await expect(off).toHaveAttribute('aria-checked', 'false');
    await expect(on).toHaveAttribute('aria-checked', 'true');

    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.tab();
    await expect(document.activeElement).not.toBe(off);
    await expect(document.activeElement).not.toBe(on);
  },
});

/** Pleine largeur, sans libellé visible, désactivé mais focalisable, sans ondulation. */
export const Options = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-slide-toggle [fullWidth]="true">Libellé, interrupteur à l’extrémité</mat-slide-toggle>
<mat-slide-toggle aria-label="Mode avion" />
<mat-slide-toggle [disabledInteractive]="true" disabled>Désactivé, focalisable</mat-slide-toggle>
<mat-slide-toggle [disableRipple]="true">Sans ondulation</mat-slide-toggle>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; min-width: 320px">
        <mat-slide-toggle [fullWidth]="true">Libellé, interrupteur à l’extrémité</mat-slide-toggle>
        <mat-slide-toggle aria-label="Mode avion" />
        <mat-slide-toggle [disabledInteractive]="true" disabled>Désactivé, focalisable</mat-slide-toggle>
        <mat-slide-toggle [disableRipple]="true">Sans ondulation</mat-slide-toggle>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const focusable = canvas.getByRole('switch', { name: 'Désactivé, focalisable' });
    canvas.getByRole('switch', { name: 'Mode avion' }).focus();
    await userEvent.tab();
    await expect(document.activeElement).toBe(focusable);
    await expect(focusable).toHaveAttribute('aria-disabled', 'true');
    await expect(focusable).not.toHaveAttribute('disabled');

    await userEvent.keyboard(' ');
    await expect(focusable).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(focusable);
    await expect(focusable).toHaveAttribute('aria-checked', 'false');
  },
});

/** Forme carrée par jetons (`mat.slide-toggle-overrides`), posés sur une classe du composant de la story. */
export const SquareShape = meta.story({
  decorators: [moduleMetadata({ imports: [InterrupteurCarre] })],
  parameters: {
    docs: {
      source: {
        code: `<mat-slide-toggle class="carre">Éteint</mat-slide-toggle>
<mat-slide-toggle class="carre" checked>Allumé</mat-slide-toggle>

@use '@angular/material' as mat;

.carre {
  @include mat.slide-toggle-overrides((
    track-shape: var(--mat-sys-corner-small),
    handle-shape: var(--mat-sys-corner-extra-small),
  ));
}`,
      },
    },
  },
  render: () => ({ template: `<app-interrupteur-carre />` }),
});
