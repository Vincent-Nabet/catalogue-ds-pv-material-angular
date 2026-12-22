import { Component, ViewEncapsulation } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import { MatRipple } from '@angular/material/core';
import { expect } from 'storybook/test';
import preview from '../preview';

/**
 * Zone de démonstration, comme `.zone` sur la page du catalogue : style de la démo, pas du composant.
 * Les zones restent écrites dans le template de chaque story (`<div matRipple class="zone">`) et sont projetées ici ;
 * sans encapsulation pour les atteindre, sélecteurs limités à l'élément `app-zones-ripple`.
 */
@Component({
  selector: 'app-zones-ripple',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  // Le SCSS inline n'est pas compilé dans `.storybook/` : CSS simple.
  styles: `
    app-zones-ripple {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 16px;
    }

    app-zones-ripple .zone {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 160px;
      height: 80px;
      border: 1px dashed var(--mat-sys-outline);
      border-radius: var(--mat-sys-corner-small);
      text-align: center;
      cursor: pointer;
    }
  `,
})
class ZonesRipple {}

/**
 * Ripple (`matRipple`) : mêmes exemples que la page `/composants/ripple` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/ripple.scss`), sur les thèmes du design system uniquement. Le défaut de Material est neutre
 * (`on-surface` à 10 %) : il reste sans classe (valeur `default` du contrôle). Sous une palette Material (`azur`…),
 * l'ondulation garde le rendu neutre. `matRippleColor` l'emporte sur la classe.
 * L'ondulation n'a ni rôle ni attribut ARIA et ses éléments sont internes à Material : les tests ne vérifient que ce que
 * les exemples posent eux-mêmes (rôle, focus, `aria-disabled`) ; l'effet se contrôle à l'œil, au clic.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Ripple',
  component: MatRipple,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatRipple, ZonesRipple] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatRipple.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: [
        'matRippleCentered',
        'matRippleUnbounded',
        'matRippleDisabled',
        'matRippleRadius',
        'matRippleColor',
        'enterDuration',
        'exitDuration',
        'color',
      ],
    },
  },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;

interface PlaygroundArgs {
  matRippleCentered: boolean;
  matRippleUnbounded: boolean;
  matRippleDisabled: boolean;
  matRippleRadius?: number;
  matRippleColor: string;
  enterDuration?: number;
  exitDuration?: number;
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

/** Vrai pour un nombre fini positif ou nul (un contrôle numérique vide donne `undefined`). */
function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/**
 * HTML de la zone : sert au rendu et au code d'intégration de la page Docs. Un arg absent ou vide n'écrit rien, et
 * `default` n'écrit aucune classe de couleur.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { matRippleCentered, matRippleUnbounded, matRippleDisabled, matRippleRadius, matRippleColor, enterDuration, exitDuration, color } = args;
  const rippleColor = typeof matRippleColor === 'string' ? matRippleColor.trim() : '';
  const animation = [
    isPositive(enterDuration) ? `enterDuration: ${enterDuration}` : '',
    isPositive(exitDuration) ? `exitDuration: ${exitDuration}` : '',
  ].filter(Boolean);
  const colorClass = COLORS.some((candidate) => candidate === color) && color !== 'default' ? ` ${color}` : '';
  const attributes = [
    'matRipple',
    matRippleCentered === true ? '[matRippleCentered]="true"' : '',
    matRippleUnbounded === true ? '[matRippleUnbounded]="true"' : '',
    matRippleDisabled === true ? '[matRippleDisabled]="true"' : '',
    // 0 : rayon calculé par Material, comme sans l'attribut.
    isPositive(matRippleRadius) && matRippleRadius > 0 ? `[matRippleRadius]="${matRippleRadius}"` : '',
    rippleColor ? `matRippleColor="${escapeAttribute(rippleColor)}"` : '',
    animation.length > 0 ? `[matRippleAnimation]="{ ${animation.join(', ')} }"` : '',
    `class="zone${colorClass}"`,
    'tabindex="0"',
    'role="button"',
    matRippleDisabled === true ? 'aria-disabled="true"' : '',
  ].filter(Boolean);
  return `<div ${attributes.join(' ')}>Cliquer ici</div>`;
}

/**
 * Toutes les entrées en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs. L'effet se voit au clic.
 * `matRippleColor`, s'il est renseigné, l'emporte sur la classe de couleur. Les classes de couleur n'agissent que sous un
 * thème du design system.
 */
export const Playground = meta.story({
  args: {
    matRippleCentered: false,
    matRippleUnbounded: false,
    matRippleDisabled: false,
    matRippleRadius: undefined,
    matRippleColor: '',
    enterDuration: undefined,
    exitDuration: undefined,
    color: 'default',
  } as PlaygroundArgs,
  argTypes: {
    matRippleCentered: { control: 'boolean', description: 'Ondulation partant du centre', table: { category: '' } },
    matRippleUnbounded: { control: 'boolean', description: 'Ondulation qui déborde de la zone', table: { category: '' } },
    matRippleDisabled: { control: 'boolean', description: 'Aucune ondulation (la zone porte aussi aria-disabled)', table: { category: '' } },
    matRippleRadius: { control: 'number', description: 'Rayon en px (vide : calculé par Material)', table: { category: '' } },
    matRippleColor: {
      control: 'text',
      description: 'Couleur CSS de l’ondulation (vide : couleur du thème ou de la classe)',
      table: { category: '' },
    },
    enterDuration: { control: 'number', description: 'Durée d’apparition en ms, dans matRippleAnimation (vide : 225)', table: { category: '' } },
    exitDuration: { control: 'number', description: 'Durée de disparition en ms, dans matRippleAnimation (vide : 150)', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : neutre, aucune classe)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: `<app-zones-ripple>${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</app-zones-ripple>` }),
});

/** Section « Effet d’ondulation » du catalogue : par défaut, centré, non borné, couleur et désactivé. */
export const Effects = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Par défaut -->
<div matRipple class="zone" tabindex="0" role="button">Cliquer ici</div>

<!-- Centré -->
<div matRipple [matRippleCentered]="true" class="zone" tabindex="0" role="button">Cliquer ici</div>

<!-- Non borné -->
<div matRipple [matRippleUnbounded]="true" class="zone" tabindex="0" role="button">Cliquer ici</div>

<!-- Couleur -->
<div matRipple matRippleColor="color-mix(in srgb, var(--mat-sys-error) 25%, transparent)" class="zone" tabindex="0" role="button">Cliquer ici</div>

<!-- Désactivé -->
<div matRipple [matRippleDisabled]="true" class="zone" tabindex="0" role="button" aria-disabled="true">Cliquer ici</div>`,
      },
    },
  },
  render: () => ({
    template: `
      <app-zones-ripple>
        <div><span style="display: block">Par défaut</span><div matRipple class="zone" tabindex="0" role="button">Cliquer ici</div></div>
        <div><span style="display: block">Centré</span><div matRipple [matRippleCentered]="true" class="zone" tabindex="0" role="button">Cliquer ici</div></div>
        <div><span style="display: block">Non borné</span><div matRipple [matRippleUnbounded]="true" class="zone" tabindex="0" role="button">Cliquer ici</div></div>
        <div><span style="display: block">Couleur</span><div matRipple matRippleColor="color-mix(in srgb, var(--mat-sys-error) 25%, transparent)" class="zone" tabindex="0" role="button">Cliquer ici</div></div>
        <div><span style="display: block">Désactivé</span><div matRipple [matRippleDisabled]="true" class="zone" tabindex="0" role="button" aria-disabled="true">Cliquer ici</div></div>
      </app-zones-ripple>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const zones = canvas.getAllByRole('button', { name: 'Cliquer ici' });
    await expect(zones).toHaveLength(5);

    // Chaque zone reçoit le focus au Tab, dans l'ordre de la page (la désactivée comprise).
    (document.activeElement as HTMLElement | null)?.blur();
    for (const zone of zones) {
      await userEvent.tab();
      await expect(zone).toHaveFocus();
    }

    const disabled = zones[4];
    await expect(disabled).toHaveAttribute('aria-disabled', 'true');
    for (const zone of zones.slice(0, 4)) {
      await expect(zone).not.toHaveAttribute('aria-disabled');
    }

    // Un clic sur chaque zone ne produit pas d'erreur (l'effet lui-même est interne à Material).
    for (const zone of zones) {
      await userEvent.click(zone);
    }
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/** Section « Réglages avancés » du catalogue : rayon fixe, animation lente et déclencheur externe. */
export const Advanced = meta.story({
  decorators: [moduleMetadata({ imports: [MatButton] })],
  parameters: {
    docs: {
      source: {
        code: `<!-- Rayon fixe -->
<div matRipple [matRippleRadius]="40" class="zone" tabindex="0" role="button">Cliquer ici</div>

<!-- Animation lente -->
<div matRipple [matRippleAnimation]="{ enterDuration: 1200, exitDuration: 600 }" class="zone" tabindex="0" role="button">Cliquer ici</div>

<!-- Déclencheur externe -->
<span #declencheur><button matButton="outlined">Déclencheur</button></span>
<div matRipple [matRippleTrigger]="declencheur" class="zone">Zone animée par le bouton</div>`,
      },
    },
  },
  render: () => ({
    template: `
      <app-zones-ripple>
        <div><span style="display: block">Rayon fixe</span><div matRipple [matRippleRadius]="40" class="zone" tabindex="0" role="button">Cliquer ici</div></div>
        <div><span style="display: block">Animation lente</span><div matRipple [matRippleAnimation]="{ enterDuration: 1200, exitDuration: 600 }" class="zone" tabindex="0" role="button">Cliquer ici</div></div>
        <div>
          <span style="display: block">Déclencheur externe</span>
          <div style="display: flex; align-items: center; gap: 16px">
            <span #declencheur><button matButton="outlined">Déclencheur</button></span>
            <div matRipple [matRippleTrigger]="declencheur" class="zone">Zone animée par le bouton</div>
          </div>
        </div>
      </app-zones-ripple>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const zones = canvas.getAllByRole('button', { name: 'Cliquer ici' });
    await expect(zones).toHaveLength(2);
    const trigger = canvas.getByRole('button', { name: 'Déclencheur' });
    const triggered = canvas.getByText('Zone animée par le bouton');
    // La zone animée par le bouton n'est pas interactive : ni rôle, ni tabulation.
    await expect(triggered).not.toHaveAttribute('role');
    await expect(triggered).not.toHaveAttribute('tabindex');

    (document.activeElement as HTMLElement | null)?.blur();
    for (const target of [...zones, trigger]) {
      await userEvent.tab();
      await expect(target).toHaveFocus();
    }

    for (const target of [...zones, trigger]) {
      await userEvent.click(target);
    }
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/** Les 7 couleurs et le défaut neutre, sans classe : la couleur ne se voit qu'au clic. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- La couleur ne se voit qu'au clic. Sans classe : ondulation neutre de Material. -->
<div matRipple class="zone" tabindex="0" role="button">Cliquer ici</div>
<div matRipple class="zone primary" tabindex="0" role="button">Cliquer ici</div>
<div matRipple class="zone secondary" tabindex="0" role="button">Cliquer ici</div>
<div matRipple class="zone tertiary" tabindex="0" role="button">Cliquer ici</div>
<div matRipple class="zone error" tabindex="0" role="button">Cliquer ici</div>
<div matRipple class="zone success" tabindex="0" role="button">Cliquer ici</div>
<div matRipple class="zone info" tabindex="0" role="button">Cliquer ici</div>
<div matRipple class="zone warning" tabindex="0" role="button">Cliquer ici</div>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="max-width: 720px">
        <app-zones-ripple>
          <div><span style="display: block">default</span><div matRipple class="zone" tabindex="0" role="button">Cliquer ici</div></div>
          <div><span style="display: block">primary</span><div matRipple class="zone primary" tabindex="0" role="button">Cliquer ici</div></div>
          <div><span style="display: block">secondary</span><div matRipple class="zone secondary" tabindex="0" role="button">Cliquer ici</div></div>
          <div><span style="display: block">tertiary</span><div matRipple class="zone tertiary" tabindex="0" role="button">Cliquer ici</div></div>
          <div><span style="display: block">error</span><div matRipple class="zone error" tabindex="0" role="button">Cliquer ici</div></div>
          <div><span style="display: block">success</span><div matRipple class="zone success" tabindex="0" role="button">Cliquer ici</div></div>
          <div><span style="display: block">info</span><div matRipple class="zone info" tabindex="0" role="button">Cliquer ici</div></div>
          <div><span style="display: block">warning</span><div matRipple class="zone warning" tabindex="0" role="button">Cliquer ici</div></div>
        </app-zones-ripple>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const zones = canvas.getAllByRole('button', { name: 'Cliquer ici' });
    await expect(zones).toHaveLength(8);

    // La première (default) n'a aucune classe de couleur, les sept autres ont chacune la leur.
    for (const color of COLORS.slice(1)) {
      await expect(zones[0]).not.toHaveClass(color);
      await expect(zones[COLORS.indexOf(color)]).toHaveClass(color);
    }

    (document.activeElement as HTMLElement | null)?.blur();
    for (const zone of zones) {
      await userEvent.tab();
      await expect(zone).toHaveFocus();
    }
    (document.activeElement as HTMLElement | null)?.blur();
  },
});
