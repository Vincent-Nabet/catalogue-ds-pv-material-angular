import { moduleMetadata } from '@storybook/angular-vite';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatIcon } from '@angular/material/icon';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Bouton bascule (`mat-button-toggle-group` et `mat-button-toggle`) : mêmes exemples que la page `/composants/bouton-bascule` du catalogue.
 * Couleur : classes globales `primary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/button-toggle.scss`),
 * sur `mat-button-toggle-group`, thèmes du design system uniquement ; `secondary` est le défaut de Material (aucune classe).
 * Seul le bouton sélectionné est coloré (fond et texte ensemble, apparence `standard`) ; les autres boutons et les états désactivés
 * gardent le rendu du thème. `primary` est en fond plein (comme la page), les autres rôles en conteneur.
 * Le groupe est nommé par un `aria-label` : en choix unique Material lui donne `role="radiogroup"` et à chaque bouton `role="radio"`
 * avec `aria-checked` ; en choix multiple `role="group"` et `role="button"` avec `aria-pressed`.
 */
const meta = preview.meta({
  title: 'Boutons et indicateurs/Bouton bascule',
  component: MatButtonToggleGroup,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatButtonToggleGroup, MatButtonToggle, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatButtonToggleGroup.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: ['multiple', 'vertical', 'appearance', 'hideSingleSelectionIndicator', 'hideMultipleSelectionIndicator', 'state', 'ariaLabel', 'color'],
    },
  },
});

// Le défaut de Material (`secondary`) est en tête : il n'écrit aucune classe.
const COLORS = ['secondary', 'primary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const APPEARANCES = ['standard', 'legacy'] as const;
const STATES = ['enabled', 'disabled', 'disabled (focusable)'] as const;

const DEFAULT_LABEL = 'Alignement';

const ARROW_KEY_CODES = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 } as const;

/**
 * Appuie sur une flèche du clavier, sur l'élément focalisé. Le groupe de Material lit `event.keyCode`, que
 * `userEvent.keyboard('{ArrowRight}')` ne renseigne pas : l'événement `keydown` est donc envoyé à la main, avec son `keyCode`.
 */
function pressArrow(key: keyof typeof ARROW_KEY_CODES): void {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, keyCode: ARROW_KEY_CODES[key], bubbles: true, cancelable: true }));
}

interface PlaygroundArgs {
  multiple: boolean;
  vertical: boolean;
  appearance: (typeof APPEARANCES)[number];
  hideSingleSelectionIndicator: boolean;
  hideMultipleSelectionIndicator: boolean;
  state: (typeof STATES)[number];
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

/**
 * HTML du groupe, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * En choix unique « Gauche » est sélectionné (`value` du groupe), en choix multiple « Gauche » et « Droite » (`checked` des boutons).
 * `secondary` n'écrit aucune classe, `standard` aucun attribut ; la coche masquée dépend du mode (`hideSingleSelectionIndicator`
 * en choix unique, `hideMultipleSelectionIndicator` en choix multiple).
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { multiple, vertical, appearance, hideSingleSelectionIndicator, hideMultipleSelectionIndicator, state, ariaLabel, color } = args;
  const isMultiple = multiple === true;
  const label = typeof ariaLabel === 'string' ? ariaLabel.trim() : '';
  const attributes = [
    `aria-label="${escapeAttribute(label || DEFAULT_LABEL)}"`,
    isMultiple ? 'multiple' : 'value="gauche"',
    vertical === true ? 'vertical' : '',
    appearance === 'legacy' ? 'appearance="legacy"' : '',
    isMultiple ? (hideMultipleSelectionIndicator === true ? 'hideMultipleSelectionIndicator' : '') : hideSingleSelectionIndicator === true ? 'hideSingleSelectionIndicator' : '',
    COLORS.some((candidate) => candidate === color) && color !== 'secondary' ? `class="${color}"` : '',
    state === 'disabled' ? 'disabled' : state === 'disabled (focusable)' ? '[disabledInteractive]="true" disabled' : '',
  ].filter(Boolean);
  const checked = isMultiple ? ' checked' : '';
  return `<mat-button-toggle-group ${attributes.join(' ')}>
  <mat-button-toggle value="gauche"${checked}>Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite"${checked}>Droite</mat-button-toggle>
</mat-button-toggle-group>`;
}

/**
 * Choix multiple, orientation, apparence, coche masquée, état, nom accessible et couleur en contrôles ; le code d'intégration
 * s'affiche sous l'aperçu, sur la page Docs. Les classes de couleur n'agissent que sous un thème du design system ; seul le bouton
 * sélectionné est coloré. `state` est posé sur le groupe.
 */
export const Playground = meta.story({
  args: {
    multiple: false,
    vertical: false,
    appearance: 'standard',
    hideSingleSelectionIndicator: false,
    hideMultipleSelectionIndicator: false,
    state: 'enabled',
    ariaLabel: DEFAULT_LABEL,
    color: 'secondary',
  } as PlaygroundArgs,
  argTypes: {
    multiple: { control: 'boolean', description: 'Choix multiple : plusieurs boutons sélectionnés (« Gauche » et « Droite » le sont ici)', table: { category: '' } },
    vertical: { control: 'boolean', description: 'Boutons empilés verticalement', table: { category: '' } },
    appearance: {
      control: 'inline-radio',
      options: APPEARANCES,
      description: 'Apparence : standard (défaut, aucun attribut) ou legacy (héritée, non colorée par les classes de couleur)',
      table: { category: '' },
    },
    hideSingleSelectionIndicator: { control: 'boolean', description: 'Masque la coche en choix unique (sans effet en choix multiple)', table: { category: '' } },
    hideMultipleSelectionIndicator: { control: 'boolean', description: 'Masque la coche en choix multiple (sans effet en choix unique)', table: { category: '' } },
    state: { control: 'inline-radio', options: STATES, description: 'disabled, ou disabled avec disabledInteractive (posé sur le groupe)' },
    ariaLabel: { control: 'text', description: 'Nom accessible du groupe (aria-label ; vide : « Alignement »)' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur du bouton sélectionné (secondary : aucune)', table: { category: '' } },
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

/** Section « Sélection » du catalogue : choix unique et choix multiple. Un clic, les flèches (choix unique) ou Espace changent la sélection. */
export const Selection = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Choix unique -->
<mat-button-toggle-group aria-label="Alignement" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>

<!-- Choix multiple -->
<mat-button-toggle-group aria-label="Style du texte" multiple>
  <mat-button-toggle value="gras" checked>Gras</mat-button-toggle>
  <mat-button-toggle value="italique">Italique</mat-button-toggle>
  <mat-button-toggle value="souligne" checked>Souligné</mat-button-toggle>
</mat-button-toggle-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Choix unique</span>
          <mat-button-toggle-group aria-label="Alignement" value="gauche">
            <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
            <mat-button-toggle value="centre">Centre</mat-button-toggle>
            <mat-button-toggle value="droite">Droite</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <div>
          <span style="display: block">Choix multiple</span>
          <mat-button-toggle-group aria-label="Style du texte" multiple>
            <mat-button-toggle value="gras" checked>Gras</mat-button-toggle>
            <mat-button-toggle value="italique">Italique</mat-button-toggle>
            <mat-button-toggle value="souligne" checked>Souligné</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Choix unique : radiogroup nommé, boutons radio avec aria-checked.
    const single = canvas.getByRole('radiogroup', { name: 'Alignement' });
    const alignment = within(single);
    const left = alignment.getByRole('radio', { name: 'Gauche' });
    const center = alignment.getByRole('radio', { name: 'Centre' });
    const right = alignment.getByRole('radio', { name: 'Droite' });
    await expect(alignment.getAllByRole('radio')).toHaveLength(3);
    await expect(left).toHaveAttribute('aria-checked', 'true');
    await expect(center).toHaveAttribute('aria-checked', 'false');
    await expect(right).toHaveAttribute('aria-checked', 'false');

    // Un clic sélectionne le bouton et désélectionne l'autre.
    await userEvent.click(center);
    await expect(center).toHaveAttribute('aria-checked', 'true');
    await expect(left).toHaveAttribute('aria-checked', 'false');

    // Clavier : seul le bouton sélectionné est dans l'ordre de tabulation (tabindex 0) ; les flèches déplacent la sélection et le
    // focus, et reviennent au bout de la rangée.
    await expect(center).toHaveAttribute('tabindex', '0');
    await expect(left).toHaveAttribute('tabindex', '-1');
    center.focus();
    pressArrow('ArrowRight');
    await waitFor(() => expect(right).toHaveAttribute('aria-checked', 'true'));
    await expect(right).toHaveFocus();
    await waitFor(() => expect(center).toHaveAttribute('aria-checked', 'false'));
    pressArrow('ArrowRight');
    await waitFor(() => expect(left).toHaveAttribute('aria-checked', 'true'));
    await expect(left).toHaveFocus();
    pressArrow('ArrowLeft');
    await waitFor(() => expect(right).toHaveAttribute('aria-checked', 'true'));
    pressArrow('ArrowUp');
    await waitFor(() => expect(center).toHaveAttribute('aria-checked', 'true'));
    pressArrow('ArrowDown');
    await waitFor(() => expect(right).toHaveAttribute('aria-checked', 'true'));

    // Espace et Entrée sélectionnent le bouton focalisé (ici par programme : un bouton non sélectionné n'est pas dans l'ordre de tabulation).
    left.focus();
    await expect(left).toHaveAttribute('aria-checked', 'false');
    await userEvent.keyboard(' ');
    await expect(left).toHaveAttribute('aria-checked', 'true');
    await expect(right).toHaveAttribute('aria-checked', 'false');
    center.focus();
    await userEvent.keyboard('{Enter}');
    await expect(center).toHaveAttribute('aria-checked', 'true');
    await expect(left).toHaveAttribute('aria-checked', 'false');

    // Choix multiple : group nommé, boutons avec aria-pressed.
    const multiple = canvas.getByRole('group', { name: 'Style du texte' });
    const style = within(multiple);
    const bold = style.getByRole('button', { name: 'Gras' });
    const italic = style.getByRole('button', { name: 'Italique' });
    const underline = style.getByRole('button', { name: 'Souligné' });
    await expect(style.getAllByRole('button')).toHaveLength(3);
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await expect(italic).toHaveAttribute('aria-pressed', 'false');
    await expect(underline).toHaveAttribute('aria-pressed', 'true');

    // Un clic bascule un bouton sans changer les autres ; Espace aussi.
    await userEvent.click(italic);
    await expect(italic).toHaveAttribute('aria-pressed', 'true');
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await expect(underline).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(bold);
    await expect(bold).toHaveAttribute('aria-pressed', 'false');
    await expect(italic).toHaveAttribute('aria-pressed', 'true');
    await expect(underline).toHaveAttribute('aria-pressed', 'true');
    underline.focus();
    await userEvent.keyboard(' ');
    await expect(underline).toHaveAttribute('aria-pressed', 'false');
    await expect(italic).toHaveAttribute('aria-pressed', 'true');

    // Le choix unique n'a pas bougé.
    await expect(center).toHaveAttribute('aria-checked', 'true');
  },
});

/** Section « Présentation » du catalogue : avec icônes, sans coche, vertical. */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Avec icônes (boutons nommés par aria-label) -->
<mat-button-toggle-group aria-label="Affichage" value="liste">
  <mat-button-toggle value="liste" aria-label="Liste"><mat-icon>view_list</mat-icon></mat-button-toggle>
  <mat-button-toggle value="grille" aria-label="Grille"><mat-icon>grid_view</mat-icon></mat-button-toggle>
</mat-button-toggle-group>

<!-- Sans coche -->
<mat-button-toggle-group aria-label="Taille" value="m" hideSingleSelectionIndicator>
  <mat-button-toggle value="s">S</mat-button-toggle>
  <mat-button-toggle value="m">M</mat-button-toggle>
  <mat-button-toggle value="l">L</mat-button-toggle>
</mat-button-toggle-group>

<!-- Vertical -->
<mat-button-toggle-group aria-label="Priorité" value="normale" vertical>
  <mat-button-toggle value="basse">Basse</mat-button-toggle>
  <mat-button-toggle value="normale">Normale</mat-button-toggle>
  <mat-button-toggle value="haute">Haute</mat-button-toggle>
</mat-button-toggle-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Avec icônes</span>
          <mat-button-toggle-group aria-label="Affichage" value="liste">
            <mat-button-toggle value="liste" aria-label="Liste"><mat-icon>view_list</mat-icon></mat-button-toggle>
            <mat-button-toggle value="grille" aria-label="Grille"><mat-icon>grid_view</mat-icon></mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <div>
          <span style="display: block">Sans coche</span>
          <mat-button-toggle-group aria-label="Taille" value="m" hideSingleSelectionIndicator>
            <mat-button-toggle value="s">S</mat-button-toggle>
            <mat-button-toggle value="m">M</mat-button-toggle>
            <mat-button-toggle value="l">L</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <div>
          <span style="display: block">Vertical</span>
          <mat-button-toggle-group aria-label="Priorité" value="normale" vertical>
            <mat-button-toggle value="basse">Basse</mat-button-toggle>
            <mat-button-toggle value="normale">Normale</mat-button-toggle>
            <mat-button-toggle value="haute">Haute</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Boutons à icône : sans libellé visible, le nom accessible vient de l'aria-label.
    const display = within(canvas.getByRole('radiogroup', { name: 'Affichage' }));
    await expect(display.getByRole('radio', { name: 'Liste' })).toHaveAttribute('aria-checked', 'true');
    await expect(display.getByRole('radio', { name: 'Grille' })).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(display.getByRole('radio', { name: 'Grille' }));
    await expect(display.getByRole('radio', { name: 'Grille' })).toHaveAttribute('aria-checked', 'true');
    await expect(display.getByRole('radio', { name: 'Liste' })).toHaveAttribute('aria-checked', 'false');

    // Sans coche : la sélection fonctionne comme en choix unique ordinaire.
    const size = within(canvas.getByRole('radiogroup', { name: 'Taille' }));
    await expect(size.getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(size.getByRole('radio', { name: 'L' }));
    await expect(size.getByRole('radio', { name: 'L' })).toHaveAttribute('aria-checked', 'true');
    await expect(size.getByRole('radio', { name: 'M' })).toHaveAttribute('aria-checked', 'false');

    // Vertical : mêmes rôles, la direction ne change que la disposition.
    const priority = within(canvas.getByRole('radiogroup', { name: 'Priorité' }));
    await expect(priority.getAllByRole('radio')).toHaveLength(3);
    await expect(priority.getByRole('radio', { name: 'Normale' })).toHaveAttribute('aria-checked', 'true');
    // Les flèches bas et haut déplacent la sélection d'un groupe vertical.
    priority.getByRole('radio', { name: 'Normale' }).focus();
    pressArrow('ArrowDown');
    await waitFor(() => expect(priority.getByRole('radio', { name: 'Haute' })).toHaveAttribute('aria-checked', 'true'));
    await expect(priority.getByRole('radio', { name: 'Haute' })).toHaveFocus();
    pressArrow('ArrowUp');
    await waitFor(() => expect(priority.getByRole('radio', { name: 'Normale' })).toHaveAttribute('aria-checked', 'true'));
  },
});

/** Section « États » du catalogue : groupe désactivé. Un bouton désactivé ne se sélectionne pas. */
export const Disabled = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-button-toggle-group aria-label="Groupe désactivé" value="a" disabled>
  <mat-button-toggle value="a">A</mat-button-toggle>
  <mat-button-toggle value="b">B</mat-button-toggle>
</mat-button-toggle-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <mat-button-toggle-group aria-label="Groupe désactivé" value="a" disabled>
        <mat-button-toggle value="a">A</mat-button-toggle>
        <mat-button-toggle value="b">B</mat-button-toggle>
      </mat-button-toggle-group>
    `,
  }),
  play: async ({ canvas }) => {
    const group = canvas.getByRole('radiogroup', { name: 'Groupe désactivé' });
    await expect(group).toHaveAttribute('aria-disabled', 'true');
    const a = canvas.getByRole('radio', { name: 'A' });
    const b = canvas.getByRole('radio', { name: 'B' });
    await expect(a).toBeDisabled();
    await expect(b).toBeDisabled();
    await expect(a).toHaveAttribute('aria-checked', 'true');

    // userEvent refuse d'agir sur un bouton désactivé : seule la méthode native click() respecte `disabled`.
    b.click();
    await expect(b).toHaveAttribute('aria-checked', 'false');
    await expect(a).toHaveAttribute('aria-checked', 'true');
  },
});

/** Section « Apparences et options » du catalogue : apparences standard et legacy, choix multiple sans coche, désactivé focalisable. */
export const Options = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Apparence standard -->
<mat-button-toggle-group aria-label="Alignement standard" value="gauche" appearance="standard">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>

<!-- Apparence héritée -->
<mat-button-toggle-group aria-label="Alignement hérité" value="gauche" appearance="legacy">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>

<!-- Choix multiple sans coche -->
<mat-button-toggle-group aria-label="Style du texte" multiple hideMultipleSelectionIndicator>
  <mat-button-toggle value="gras" checked>Gras</mat-button-toggle>
  <mat-button-toggle value="italique">Italique</mat-button-toggle>
</mat-button-toggle-group>

<!-- Désactivé mais focalisable -->
<mat-button-toggle-group aria-label="Groupe désactivé focalisable" value="a" [disabledInteractive]="true" disabled>
  <mat-button-toggle value="a">A</mat-button-toggle>
  <mat-button-toggle value="b">B</mat-button-toggle>
</mat-button-toggle-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px">
        <div>
          <span style="display: block">Apparence standard</span>
          <mat-button-toggle-group aria-label="Alignement standard" value="gauche" appearance="standard">
            <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
            <mat-button-toggle value="droite">Droite</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <div>
          <span style="display: block">Apparence héritée</span>
          <mat-button-toggle-group aria-label="Alignement hérité" value="gauche" appearance="legacy">
            <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
            <mat-button-toggle value="droite">Droite</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <div>
          <span style="display: block">Choix multiple sans coche</span>
          <mat-button-toggle-group aria-label="Style du texte" multiple hideMultipleSelectionIndicator>
            <mat-button-toggle value="gras" checked>Gras</mat-button-toggle>
            <mat-button-toggle value="italique">Italique</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
        <div>
          <span style="display: block">Désactivé mais focalisable</span>
          <mat-button-toggle-group aria-label="Groupe désactivé focalisable" value="a" [disabledInteractive]="true" disabled>
            <mat-button-toggle value="a">A</mat-button-toggle>
            <mat-button-toggle value="b">B</mat-button-toggle>
          </mat-button-toggle-group>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Les deux apparences se comportent comme un choix unique ordinaire.
    for (const name of ['Alignement standard', 'Alignement hérité']) {
      const group = within(canvas.getByRole('radiogroup', { name }));
      await expect(group.getByRole('radio', { name: 'Gauche' })).toHaveAttribute('aria-checked', 'true');
      await userEvent.click(group.getByRole('radio', { name: 'Droite' }));
      await expect(group.getByRole('radio', { name: 'Droite' })).toHaveAttribute('aria-checked', 'true');
      await expect(group.getByRole('radio', { name: 'Gauche' })).toHaveAttribute('aria-checked', 'false');
    }

    // Choix multiple sans coche : la bascule reste indépendante par bouton.
    const style = within(canvas.getByRole('group', { name: 'Style du texte' }));
    await expect(style.getByRole('button', { name: 'Gras' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(style.getByRole('button', { name: 'Italique' }));
    await expect(style.getByRole('button', { name: 'Italique' })).toHaveAttribute('aria-pressed', 'true');
    await expect(style.getByRole('button', { name: 'Gras' })).toHaveAttribute('aria-pressed', 'true');

    // Désactivé focalisable : aria-disabled sans attribut `disabled`, le bouton reçoit le focus mais la sélection ne change pas.
    const focusable = canvas.getByRole('radiogroup', { name: 'Groupe désactivé focalisable' });
    await expect(focusable).toHaveAttribute('aria-disabled', 'true');
    const a = within(focusable).getByRole('radio', { name: 'A' });
    const b = within(focusable).getByRole('radio', { name: 'B' });
    await expect(b).toHaveAttribute('aria-disabled', 'true');
    await expect(b).not.toHaveAttribute('disabled');
    // Tab depuis le bouton précédent de la page : le bouton sélectionné du groupe reçoit le focus (il reste dans l'ordre de tabulation).
    style.getByRole('button', { name: 'Italique' }).focus();
    await userEvent.tab();
    await expect(a).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(a).toHaveAttribute('aria-checked', 'true');
    await expect(b).toHaveAttribute('aria-checked', 'false');
    b.focus();
    await expect(b).toHaveFocus();
    await userEvent.click(b);
    await expect(b).toHaveAttribute('aria-checked', 'false');
    await expect(a).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    await expect(b).toHaveAttribute('aria-checked', 'false');
    await expect(a).toHaveAttribute('aria-checked', 'true');
  },
});

/** Les 7 couleurs, bouton « Gauche » sélectionné : seul le bouton sélectionné est coloré. La première ligne (secondary) n'a aucune classe. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- Seul le bouton sélectionné est coloré ; les autres boutons et les états désactivés gardent le rendu du thème -->
<mat-button-toggle-group aria-label="Alignement secondary" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>
<mat-button-toggle-group class="primary" aria-label="Alignement primary" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>
<mat-button-toggle-group class="tertiary" aria-label="Alignement tertiary" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>
<mat-button-toggle-group class="error" aria-label="Alignement error" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>
<mat-button-toggle-group class="success" aria-label="Alignement success" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>
<mat-button-toggle-group class="info" aria-label="Alignement info" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>
<mat-button-toggle-group class="warning" aria-label="Alignement warning" value="gauche">
  <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
  <mat-button-toggle value="centre">Centre</mat-button-toggle>
  <mat-button-toggle value="droite">Droite</mat-button-toggle>
</mat-button-toggle-group>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: auto auto; gap: 12px 16px; align-items: center">
        <span>secondary</span>
        <mat-button-toggle-group aria-label="Alignement secondary" value="gauche">
          <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
          <mat-button-toggle value="centre">Centre</mat-button-toggle>
          <mat-button-toggle value="droite">Droite</mat-button-toggle>
        </mat-button-toggle-group>
        <span>primary</span>
        <mat-button-toggle-group class="primary" aria-label="Alignement primary" value="gauche">
          <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
          <mat-button-toggle value="centre">Centre</mat-button-toggle>
          <mat-button-toggle value="droite">Droite</mat-button-toggle>
        </mat-button-toggle-group>
        <span>tertiary</span>
        <mat-button-toggle-group class="tertiary" aria-label="Alignement tertiary" value="gauche">
          <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
          <mat-button-toggle value="centre">Centre</mat-button-toggle>
          <mat-button-toggle value="droite">Droite</mat-button-toggle>
        </mat-button-toggle-group>
        <span>error</span>
        <mat-button-toggle-group class="error" aria-label="Alignement error" value="gauche">
          <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
          <mat-button-toggle value="centre">Centre</mat-button-toggle>
          <mat-button-toggle value="droite">Droite</mat-button-toggle>
        </mat-button-toggle-group>
        <span>success</span>
        <mat-button-toggle-group class="success" aria-label="Alignement success" value="gauche">
          <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
          <mat-button-toggle value="centre">Centre</mat-button-toggle>
          <mat-button-toggle value="droite">Droite</mat-button-toggle>
        </mat-button-toggle-group>
        <span>info</span>
        <mat-button-toggle-group class="info" aria-label="Alignement info" value="gauche">
          <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
          <mat-button-toggle value="centre">Centre</mat-button-toggle>
          <mat-button-toggle value="droite">Droite</mat-button-toggle>
        </mat-button-toggle-group>
        <span>warning</span>
        <mat-button-toggle-group class="warning" aria-label="Alignement warning" value="gauche">
          <mat-button-toggle value="gauche">Gauche</mat-button-toggle>
          <mat-button-toggle value="centre">Centre</mat-button-toggle>
          <mat-button-toggle value="droite">Droite</mat-button-toggle>
        </mat-button-toggle-group>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Sept groupes, chacun avec « Gauche » sélectionné et les deux autres boutons non sélectionnés.
    const groups = canvas.getAllByRole('radiogroup');
    await expect(groups).toHaveLength(7);
    for (const color of COLORS) {
      const group = within(canvas.getByRole('radiogroup', { name: `Alignement ${color}` }));
      await expect(group.getByRole('radio', { name: 'Gauche' })).toHaveAttribute('aria-checked', 'true');
      await expect(group.getByRole('radio', { name: 'Centre' })).toHaveAttribute('aria-checked', 'false');
      await expect(group.getByRole('radio', { name: 'Droite' })).toHaveAttribute('aria-checked', 'false');
    }
  },
});
