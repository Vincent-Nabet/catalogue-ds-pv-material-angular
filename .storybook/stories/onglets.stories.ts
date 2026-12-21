import { moduleMetadata } from '@storybook/angular-vite';
import { MatIcon } from '@angular/material/icon';
import { MatTab, MatTabGroup, MatTabLabel, MatTabLink, MatTabNav, MatTabNavPanel } from '@angular/material/tabs';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Onglets (`mat-tab-group` et `mat-tab-nav-bar`) : mêmes exemples que la page `/composants/onglets` du catalogue.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` (`src/styles/material-angular/tabs.scss`),
 * sur `mat-tab-group` ou `nav[mat-tab-nav-bar]`, thèmes du design system uniquement ; `primary` est le défaut de Material (aucune classe).
 * Seul l'onglet actif est coloré (indicateur, libellé, ondulation) ; les onglets inactifs gardent le rendu du thème. Sous une palette
 * Material (`azur`…), les onglets gardent la couleur du thème.
 * Rôles ARIA posés par Material : `tablist` (en-tête), `tab` (`aria-selected`, `aria-posinset`, `aria-setsize`, `aria-controls`) et `tabpanel`
 * (`aria-labelledby`). La barre de navigation est statique, comme la page : pas de routeur ni de `routerLink`.
 */
const meta = preview.meta({
  title: 'Navigation/Onglets',
  component: MatTabGroup,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatTabGroup, MatTab, MatTabLabel, MatTabNav, MatTabLink, MatTabNavPanel, MatIcon] })],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatTabGroup.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: [
        'selectedIndex',
        'stretchTabs',
        'alignTabs',
        'headerPosition',
        'fitInkBarToContent',
        'dynamicHeight',
        'disablePagination',
        'animationDuration',
        'disabledTab',
        'color',
      ],
    },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const ALIGNMENTS = ['start', 'center', 'end'] as const;
const HEADER_POSITIONS = ['above', 'below'] as const;
const ANIMATIONS = ['default', '0ms'] as const;

const LABELS = ['Général', 'Détails', 'Historique'] as const;
const CONTENTS = ['Contenu général', 'Contenu des détails', 'Contenu de l’historique'] as const;

const KEY_CODES = { ArrowLeft: 37, ArrowRight: 39, Home: 36, End: 35, Enter: 13, ' ': 32 } as const;

/**
 * Appuie sur une touche, sur l'élément focalisé. L'en-tête de Material lit `event.keyCode`, que `userEvent.keyboard` ne renseigne pas
 * pour les flèches, Début et Fin : l'événement `keydown` est donc envoyé à la main, avec son `keyCode`.
 */
function pressKey(key: keyof typeof KEY_CODES): void {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, keyCode: KEY_CODES[key], bubbles: true, cancelable: true }));
}

/** Le groupe (`mat-tab-group`) qui contient l'en-tête `tablist` : élément public, pas une classe interne. */
function closestGroup(tablist: HTMLElement): HTMLElement {
  const group = tablist.closest('mat-tab-group');
  if (!group) throw new Error('Aucun mat-tab-group autour du tablist');
  return group as HTMLElement;
}

interface PlaygroundArgs {
  selectedIndex: number;
  stretchTabs: boolean;
  alignTabs: (typeof ALIGNMENTS)[number];
  headerPosition: (typeof HEADER_POSITIONS)[number];
  fitInkBarToContent: boolean;
  dynamicHeight: boolean;
  disablePagination: boolean;
  animationDuration: (typeof ANIMATIONS)[number];
  disabledTab: boolean;
  color: (typeof COLORS)[number];
}

/** Gabarit d'un conteneur de démonstration : les groupes occupent toute sa largeur, comme sur la page du catalogue. */
function frame(width: number, content: string): string {
  return `<div style="width: ${width}px">${content}</div>`;
}

/** Une liste d'exemples étiquetés, l'un sous l'autre : le libellé est dans le rendu, pas dans le code d'intégration. */
function examples(width: number, items: readonly (readonly [label: string, html: string])[]): string {
  const rows = items.map(([label, html]) => `<div><span style="display: block; margin-bottom: 8px">${label}</span>${html}</div>`).join('');
  return frame(width, `<div style="display: grid; gap: 24px">${rows}</div>`);
}

/**
 * HTML du groupe, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * N'écrit que ce qui s'écarte de Material : `primary` n'écrit aucune classe, `stretchTabs` n'est écrit que s'il est faux,
 * `alignTabs` que s'il n'est pas `start`, `animationDuration` que s'il vaut `0ms`.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { selectedIndex, stretchTabs, alignTabs, headerPosition, fitInkBarToContent, dynamicHeight, disablePagination, animationDuration, disabledTab, color } =
    args;
  const index = typeof selectedIndex === 'number' && Number.isFinite(selectedIndex) ? Math.min(LABELS.length - 1, Math.max(0, Math.trunc(selectedIndex))) : 0;
  const attributes = [
    COLORS.some((candidate) => candidate === color) && color !== 'primary' ? `class="${color}"` : '',
    index !== 0 ? `[selectedIndex]="${index}"` : '',
    stretchTabs === false ? '[mat-stretch-tabs]="false"' : '',
    alignTabs === 'center' || alignTabs === 'end' ? `mat-align-tabs="${alignTabs}"` : '',
    headerPosition === 'below' ? 'headerPosition="below"' : '',
    fitInkBarToContent === true ? '[fitInkBarToContent]="true"' : '',
    dynamicHeight === true ? 'dynamicHeight' : '',
    disablePagination === true ? '[disablePagination]="true"' : '',
    animationDuration === '0ms' ? 'animationDuration="0ms"' : '',
  ].filter(Boolean);
  const tabs = LABELS.map((label, position) => {
    const disabled = disabledTab === true && position === LABELS.length - 1 ? ' disabled' : '';
    return `  <mat-tab label="${label}"${disabled}><p>${CONTENTS[position]}</p></mat-tab>`;
  });
  return `<mat-tab-group${attributes.length ? ` ${attributes.join(' ')}` : ''}>\n${tabs.join('\n')}\n</mat-tab-group>`;
}

/**
 * Les dix contrôles de la page en un groupe de trois onglets ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * `alignTabs` n'a d'effet visible que lorsque `stretchTabs` est faux. Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    selectedIndex: 0,
    stretchTabs: true,
    alignTabs: 'start',
    headerPosition: 'above',
    fitInkBarToContent: false,
    dynamicHeight: false,
    disablePagination: false,
    animationDuration: 'default',
    disabledTab: false,
    color: 'primary',
  } as PlaygroundArgs,
  argTypes: {
    selectedIndex: {
      control: { type: 'range', min: 0, max: LABELS.length - 1, step: 1 },
      description: 'Onglet sélectionné (0 à 2)',
      table: { category: '' },
    },
    stretchTabs: { control: 'boolean', description: 'Onglets étirés sur toute la largeur (mat-stretch-tabs, défaut Material : vrai)', table: { category: '' } },
    alignTabs: {
      control: 'inline-radio',
      options: ALIGNMENTS,
      description: 'Alignement des onglets (mat-align-tabs) ; sans effet visible tant que les onglets sont étirés',
      table: { category: '' },
    },
    headerPosition: { control: 'inline-radio', options: HEADER_POSITIONS, description: 'Position de l’en-tête : above ou below', table: { category: '' } },
    fitInkBarToContent: { control: 'boolean', description: 'Barre d’indication ajustée au texte', table: { category: '' } },
    dynamicHeight: { control: 'boolean', description: 'Hauteur du groupe adaptée à l’onglet actif', table: { category: '' } },
    disablePagination: { control: 'boolean', description: 'Sans flèches de défilement', table: { category: '' } },
    animationDuration: {
      control: 'inline-radio',
      options: ANIMATIONS,
      description: 'Durée de l’animation : default (Material, aucun attribut) ou 0ms',
      table: { category: '' },
    },
    disabledTab: { control: 'boolean', description: 'Désactive le dernier onglet (disabled sur mat-tab)' },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (primary : aucune)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: frame(480, playgroundHtml(args as unknown as Partial<PlaygroundArgs>)) }),
});

/** Section « Groupes d’onglets » du catalogue : simple, avec icônes, étirés et avec un onglet désactivé. */
export const Groups = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Simple -->
<mat-tab-group>
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
  <mat-tab label="Historique"><p>Contenu de l’historique</p></mat-tab>
</mat-tab-group>

<!-- Avec icônes -->
<mat-tab-group>
  <mat-tab>
    <ng-template mat-tab-label>
      <mat-icon>home</mat-icon>
      Accueil
    </ng-template>
    <p>Contenu de l’accueil</p>
  </mat-tab>
  <mat-tab>
    <ng-template mat-tab-label>
      <mat-icon>settings</mat-icon>
      Réglages
    </ng-template>
    <p>Contenu des réglages</p>
  </mat-tab>
</mat-tab-group>

<!-- Onglets étirés (défaut) -->
<mat-tab-group mat-stretch-tabs="true">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<!-- Onglet désactivé -->
<mat-tab-group>
  <mat-tab label="Actif"><p>Contenu</p></mat-tab>
  <mat-tab label="Désactivé" disabled><p>Contenu</p></mat-tab>
</mat-tab-group>`,
      },
    },
  },
  render: () => ({
    template: examples(480, [
      [
        'Simple',
        `<mat-tab-group>
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
          <mat-tab label="Historique"><p>Contenu de l’historique</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Avec icônes',
        `<mat-tab-group>
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>home</mat-icon>
              Accueil
            </ng-template>
            <p>Contenu de l’accueil</p>
          </mat-tab>
          <mat-tab>
            <ng-template mat-tab-label>
              <mat-icon>settings</mat-icon>
              Réglages
            </ng-template>
            <p>Contenu des réglages</p>
          </mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Onglets étirés (défaut)',
        `<mat-tab-group mat-stretch-tabs="true">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Onglet désactivé',
        `<mat-tab-group>
          <mat-tab label="Actif"><p>Contenu</p></mat-tab>
          <mat-tab label="Désactivé" disabled><p>Contenu</p></mat-tab>
        </mat-tab-group>`,
      ],
    ]),
  }),
  play: async ({ canvas }) => {
    const groups = canvas.getAllByRole('tablist').map((tablist) => closestGroup(tablist));
    await expect(groups).toHaveLength(4);
    const [simple, , , disabled] = groups;

    // Rôles posés par Material : chaque onglet pointe son panneau, qui pointe l'onglet en retour.
    const tabs = within(simple).getAllByRole('tab');
    await expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([...LABELS]);
    for (const [position, tab] of tabs.entries()) {
      await expect(tab).toHaveAttribute('aria-selected', position === 0 ? 'true' : 'false');
      await expect(tab).toHaveAttribute('tabindex', position === 0 ? '0' : '-1');
      await expect(tab).toHaveAttribute('aria-posinset', String(position + 1));
      await expect(tab).toHaveAttribute('aria-setsize', String(LABELS.length));
      const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
      await expect(panel).not.toBeNull();
      await expect(panel).toHaveAttribute('role', 'tabpanel');
      await expect(panel).toHaveAttribute('aria-labelledby', tab.id);
    }
    await expect(within(simple).getByRole('tabpanel', { name: 'Général' })).toHaveTextContent('Contenu général');

    // Un clic sélectionne l'onglet et affiche son contenu.
    await userEvent.click(tabs[1]);
    await waitFor(() => expect(tabs[1]).toHaveAttribute('aria-selected', 'true'));
    await expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
    await waitFor(() => expect(within(simple).getByRole('tabpanel', { name: 'Détails' })).toHaveTextContent('Contenu des détails'));

    // Clavier : Tab arrive sur l'onglet sélectionné seul ; les flèches déplacent le focus sans sélectionner, avec retour à l'autre bout.
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.tab();
    await expect(tabs[1]).toHaveFocus();
    pressKey('ArrowRight');
    await waitFor(() => expect(tabs[2]).toHaveFocus());
    await expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    pressKey('ArrowRight');
    await waitFor(() => expect(tabs[0]).toHaveFocus());
    pressKey('ArrowLeft');
    await waitFor(() => expect(tabs[2]).toHaveFocus());
    pressKey('Home');
    await waitFor(() => expect(tabs[0]).toHaveFocus());
    pressKey('End');
    await waitFor(() => expect(tabs[2]).toHaveFocus());
    // Entrée et Espace sélectionnent l'onglet focalisé.
    pressKey('Enter');
    await waitFor(() => expect(tabs[2]).toHaveAttribute('aria-selected', 'true'));
    pressKey('ArrowLeft');
    await waitFor(() => expect(tabs[1]).toHaveFocus());
    pressKey(' ');
    await waitFor(() => expect(tabs[1]).toHaveAttribute('aria-selected', 'true'));
    tabs[1].blur();

    // Onglet désactivé : aria-disabled, et un clic ne le sélectionne pas.
    const [active, inactive] = within(disabled).getAllByRole('tab');
    await expect(inactive).toHaveAttribute('aria-disabled', 'true');
    await expect(active).toHaveAttribute('aria-disabled', 'false');
    await userEvent.click(inactive, { pointerEventsCheck: 0 });
    await expect(active).toHaveAttribute('aria-selected', 'true');
    await expect(inactive).toHaveAttribute('aria-selected', 'false');
  },
});

/** Section « Barre de navigation » du catalogue : statique, sans routeur (le lien actif est posé à la main par `active`). */
export const NavBar = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<nav mat-tab-nav-bar [tabPanel]="panneau" aria-label="Sections">
  <a mat-tab-link active>Général</a>
  <a mat-tab-link>Détails</a>
</nav>
<mat-tab-nav-panel #panneau><p>Contenu de l’onglet actif</p></mat-tab-nav-panel>`,
      },
    },
  },
  render: () => ({
    template: frame(
      480,
      `<nav mat-tab-nav-bar [tabPanel]="panneau" aria-label="Sections">
        <a mat-tab-link active>Général</a>
        <a mat-tab-link>Détails</a>
      </nav>
      <mat-tab-nav-panel #panneau><p>Contenu de l’onglet actif</p></mat-tab-nav-panel>`,
    ),
  }),
  play: async ({ canvas }) => {
    // Avec `tabPanel`, Material pose `tablist` sur la barre elle-même, `tab` sur les liens et `tabpanel` sur le panneau.
    const tablist = canvas.getByRole('tablist', { name: 'Sections' });
    await expect(tablist.tagName).toBe('NAV');
    const [general, details] = within(tablist).getAllByRole('tab');
    await expect(general).toHaveTextContent('Général');
    await expect(details).toHaveTextContent('Détails');
    await expect(general).toHaveAttribute('aria-selected', 'true');
    await expect(general).toHaveAttribute('tabindex', '0');
    await expect(details).toHaveAttribute('aria-selected', 'false');
    await expect(details).toHaveAttribute('tabindex', '-1');
    const panel = canvas.getByRole('tabpanel', { name: 'Général' });
    await expect(panel).toHaveTextContent('Contenu de l’onglet actif');
    await expect(general).toHaveAttribute('aria-controls', panel.id);
    await expect(details).toHaveAttribute('aria-controls', panel.id);
    await expect(panel).toHaveAttribute('aria-labelledby', general.id);
  },
});

/** Section « Alignement et position » du catalogue : centrés, non étirés, à la fin, en-tête en bas, barre ajustée au texte. */
export const Alignment = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Centrés -->
<mat-tab-group mat-align-tabs="center" [mat-stretch-tabs]="false">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<!-- Non étirés -->
<mat-tab-group [mat-stretch-tabs]="false">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<!-- À la fin -->
<mat-tab-group mat-align-tabs="end" [mat-stretch-tabs]="false">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<!-- En-tête en bas -->
<mat-tab-group headerPosition="below">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<!-- Barre ajustée au texte -->
<mat-tab-group [fitInkBarToContent]="true" [mat-stretch-tabs]="false">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails du dossier"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>`,
      },
    },
  },
  render: () => ({
    template: examples(480, [
      [
        'Centrés',
        `<mat-tab-group mat-align-tabs="center" [mat-stretch-tabs]="false">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Non étirés',
        `<mat-tab-group [mat-stretch-tabs]="false">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'À la fin',
        `<mat-tab-group mat-align-tabs="end" [mat-stretch-tabs]="false">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'En-tête en bas',
        `<mat-tab-group headerPosition="below">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Barre ajustée au texte',
        `<mat-tab-group [fitInkBarToContent]="true" [mat-stretch-tabs]="false">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails du dossier"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`,
      ],
    ]),
  }),
  play: async ({ canvas }) => {
    const groups = canvas.getAllByRole('tablist').map((tablist) => closestGroup(tablist));
    await expect(groups).toHaveLength(5);
    const [centered, notStretched, atEnd, below, fitted] = groups;
    const edges = (group: HTMLElement) => {
      const tabs = within(group).getAllByRole('tab');
      const box = group.getBoundingClientRect();
      return { first: tabs[0].getBoundingClientRect().left - box.left, last: box.right - tabs[tabs.length - 1].getBoundingClientRect().right, count: tabs.length };
    };
    // Position mesurée au rendu : écart entre les onglets et les bords du groupe.
    const center = edges(centered);
    await expect(center.first).toBeGreaterThan(20);
    await expect(Math.abs(center.first - center.last)).toBeLessThan(2);
    const start = edges(notStretched);
    await expect(start.first).toBeLessThan(2);
    await expect(start.last).toBeGreaterThan(20);
    const end = edges(atEnd);
    await expect(end.last).toBeLessThan(2);
    await expect(end.first).toBeGreaterThan(20);
    // En-tête en bas : la liste d'onglets est sous le panneau.
    await expect(within(below).getByRole('tablist').getBoundingClientRect().top).toBeGreaterThan(within(below).getByRole('tabpanel').getBoundingClientRect().top);
    await expect(within(fitted).getByRole('tab', { name: 'Détails du dossier' })).toHaveAttribute('aria-selected', 'false');
    for (const group of groups) await expect(within(group).getAllByRole('tab')).toHaveLength(2);
  },
});

/** Section « Comportements » du catalogue : onglet initial, hauteur dynamique, sans animation, défilement et sans flèches (12 onglets dans 340 px). */
export const Behaviors = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Onglet initial -->
<mat-tab-group [selectedIndex]="1">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Onglet sélectionné au chargement</p></mat-tab>
</mat-tab-group>

<!-- Hauteur dynamique -->
<mat-tab-group dynamicHeight>
  <mat-tab label="Court"><p>Peu de contenu</p></mat-tab>
  <mat-tab label="Long">
    <p>Beaucoup de contenu.</p>
    <p>La hauteur s’adapte à l’onglet actif.</p>
    <p>Troisième ligne.</p>
  </mat-tab>
</mat-tab-group>

<!-- Sans animation -->
<mat-tab-group animationDuration="0ms">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<!-- Nombreux onglets (défilement) -->
<mat-tab-group>
  <mat-tab label="Onglet 1"><p>Contenu de Onglet 1</p></mat-tab>
  <mat-tab label="Onglet 2"><p>Contenu de Onglet 2</p></mat-tab>
  <mat-tab label="Onglet 3"><p>Contenu de Onglet 3</p></mat-tab>
  <mat-tab label="Onglet 4"><p>Contenu de Onglet 4</p></mat-tab>
  <mat-tab label="Onglet 5"><p>Contenu de Onglet 5</p></mat-tab>
  <mat-tab label="Onglet 6"><p>Contenu de Onglet 6</p></mat-tab>
  <mat-tab label="Onglet 7"><p>Contenu de Onglet 7</p></mat-tab>
  <mat-tab label="Onglet 8"><p>Contenu de Onglet 8</p></mat-tab>
  <mat-tab label="Onglet 9"><p>Contenu de Onglet 9</p></mat-tab>
  <mat-tab label="Onglet 10"><p>Contenu de Onglet 10</p></mat-tab>
  <mat-tab label="Onglet 11"><p>Contenu de Onglet 11</p></mat-tab>
  <mat-tab label="Onglet 12"><p>Contenu de Onglet 12</p></mat-tab>
</mat-tab-group>

<!-- Sans flèches de défilement -->
<mat-tab-group [disablePagination]="true">
  <mat-tab label="Onglet 1"><p>Contenu de Onglet 1</p></mat-tab>
  <mat-tab label="Onglet 2"><p>Contenu de Onglet 2</p></mat-tab>
  <mat-tab label="Onglet 3"><p>Contenu de Onglet 3</p></mat-tab>
  <mat-tab label="Onglet 4"><p>Contenu de Onglet 4</p></mat-tab>
  <mat-tab label="Onglet 5"><p>Contenu de Onglet 5</p></mat-tab>
  <mat-tab label="Onglet 6"><p>Contenu de Onglet 6</p></mat-tab>
  <mat-tab label="Onglet 7"><p>Contenu de Onglet 7</p></mat-tab>
  <mat-tab label="Onglet 8"><p>Contenu de Onglet 8</p></mat-tab>
  <mat-tab label="Onglet 9"><p>Contenu de Onglet 9</p></mat-tab>
  <mat-tab label="Onglet 10"><p>Contenu de Onglet 10</p></mat-tab>
  <mat-tab label="Onglet 11"><p>Contenu de Onglet 11</p></mat-tab>
  <mat-tab label="Onglet 12"><p>Contenu de Onglet 12</p></mat-tab>
</mat-tab-group>`,
      },
    },
  },
  render: () => ({
    template: examples(340, [
      [
        'Onglet initial',
        `<mat-tab-group [selectedIndex]="1">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Onglet sélectionné au chargement</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Hauteur dynamique',
        `<mat-tab-group dynamicHeight>
          <mat-tab label="Court"><p>Peu de contenu</p></mat-tab>
          <mat-tab label="Long">
            <p>Beaucoup de contenu.</p>
            <p>La hauteur s’adapte à l’onglet actif.</p>
            <p>Troisième ligne.</p>
          </mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Sans animation',
        `<mat-tab-group animationDuration="0ms">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Nombreux onglets (défilement)',
        `<mat-tab-group>
          <mat-tab label="Onglet 1"><p>Contenu de Onglet 1</p></mat-tab>
          <mat-tab label="Onglet 2"><p>Contenu de Onglet 2</p></mat-tab>
          <mat-tab label="Onglet 3"><p>Contenu de Onglet 3</p></mat-tab>
          <mat-tab label="Onglet 4"><p>Contenu de Onglet 4</p></mat-tab>
          <mat-tab label="Onglet 5"><p>Contenu de Onglet 5</p></mat-tab>
          <mat-tab label="Onglet 6"><p>Contenu de Onglet 6</p></mat-tab>
          <mat-tab label="Onglet 7"><p>Contenu de Onglet 7</p></mat-tab>
          <mat-tab label="Onglet 8"><p>Contenu de Onglet 8</p></mat-tab>
          <mat-tab label="Onglet 9"><p>Contenu de Onglet 9</p></mat-tab>
          <mat-tab label="Onglet 10"><p>Contenu de Onglet 10</p></mat-tab>
          <mat-tab label="Onglet 11"><p>Contenu de Onglet 11</p></mat-tab>
          <mat-tab label="Onglet 12"><p>Contenu de Onglet 12</p></mat-tab>
        </mat-tab-group>`,
      ],
      [
        'Sans flèches de défilement',
        `<mat-tab-group [disablePagination]="true">
          <mat-tab label="Onglet 1"><p>Contenu de Onglet 1</p></mat-tab>
          <mat-tab label="Onglet 2"><p>Contenu de Onglet 2</p></mat-tab>
          <mat-tab label="Onglet 3"><p>Contenu de Onglet 3</p></mat-tab>
          <mat-tab label="Onglet 4"><p>Contenu de Onglet 4</p></mat-tab>
          <mat-tab label="Onglet 5"><p>Contenu de Onglet 5</p></mat-tab>
          <mat-tab label="Onglet 6"><p>Contenu de Onglet 6</p></mat-tab>
          <mat-tab label="Onglet 7"><p>Contenu de Onglet 7</p></mat-tab>
          <mat-tab label="Onglet 8"><p>Contenu de Onglet 8</p></mat-tab>
          <mat-tab label="Onglet 9"><p>Contenu de Onglet 9</p></mat-tab>
          <mat-tab label="Onglet 10"><p>Contenu de Onglet 10</p></mat-tab>
          <mat-tab label="Onglet 11"><p>Contenu de Onglet 11</p></mat-tab>
          <mat-tab label="Onglet 12"><p>Contenu de Onglet 12</p></mat-tab>
        </mat-tab-group>`,
      ],
    ]),
  }),
  play: async ({ canvas }) => {
    const groups = canvas.getAllByRole('tablist').map((tablist) => closestGroup(tablist));
    await expect(groups).toHaveLength(5);
    const [initial, dynamic, noAnimation, many, noPagination] = groups;

    // Onglet initial : « Détails » est sélectionné au chargement.
    await expect(within(initial).getByRole('tab', { name: 'Détails' })).toHaveAttribute('aria-selected', 'true');
    await expect(within(initial).getByRole('tab', { name: 'Général' })).toHaveAttribute('aria-selected', 'false');
    await expect(within(initial).getByRole('tabpanel', { name: 'Détails' })).toHaveTextContent('Onglet sélectionné au chargement');

    // Hauteur dynamique : le groupe grandit avec l'onglet « Long » (trois paragraphes).
    const shortHeight = dynamic.getBoundingClientRect().height;
    await userEvent.click(within(dynamic).getByRole('tab', { name: 'Long' }));
    await waitFor(() => expect(dynamic.getBoundingClientRect().height).toBeGreaterThan(shortHeight + 20));

    // Sans animation : la sélection est immédiate.
    await userEvent.click(within(noAnimation).getByRole('tab', { name: 'Détails' }));
    await waitFor(() => expect(within(noAnimation).getByRole('tab', { name: 'Détails' })).toHaveAttribute('aria-selected', 'true'));
    await expect(within(noAnimation).getByRole('tabpanel', { name: 'Détails' })).toHaveTextContent('Contenu des détails');

    // Douze onglets : la touche Fin met « Onglet 12 » au focus, et le défilement le rend visible dans le groupe (340 px).
    const manyTabs = within(many).getAllByRole('tab');
    await expect(manyTabs).toHaveLength(12);
    manyTabs[0].focus();
    pressKey('End');
    await waitFor(() => expect(manyTabs[11]).toHaveFocus());
    await expect(manyTabs[11]).toHaveAccessibleName('Onglet 12');
    await waitFor(() => {
      const box = many.getBoundingClientRect();
      const tab = manyTabs[11].getBoundingClientRect();
      expect(tab.left).toBeGreaterThanOrEqual(box.left - 1);
      expect(tab.right).toBeLessThanOrEqual(box.right + 1);
    });
    manyTabs[11].blur();

    // Sans flèches de défilement : les douze onglets restent dans l'ordre de tabulation du groupe, la touche Fin les atteint aussi.
    const plainTabs = within(noPagination).getAllByRole('tab');
    await expect(plainTabs).toHaveLength(12);
    plainTabs[0].focus();
    pressKey('End');
    await waitFor(() => expect(plainTabs[11]).toHaveFocus());
    plainTabs[11].blur();
  },
});

/** Les 7 couleurs, deux onglets chacun, le premier actif : la première (primary) n'a aucune classe. Seul l'onglet actif est coloré (indicateur, libellé). */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-tab-group>
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<mat-tab-group class="secondary">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<mat-tab-group class="tertiary">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<mat-tab-group class="error">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<mat-tab-group class="success">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<mat-tab-group class="info">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>

<mat-tab-group class="warning">
  <mat-tab label="Général"><p>Contenu général</p></mat-tab>
  <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
</mat-tab-group>`,
      },
    },
  },
  render: () => ({
    template: examples(480, [
      ['primary', `<mat-tab-group>
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`],
      ['secondary', `<mat-tab-group class="secondary">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`],
      ['tertiary', `<mat-tab-group class="tertiary">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`],
      ['error', `<mat-tab-group class="error">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`],
      ['success', `<mat-tab-group class="success">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`],
      ['info', `<mat-tab-group class="info">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`],
      ['warning', `<mat-tab-group class="warning">
          <mat-tab label="Général"><p>Contenu général</p></mat-tab>
          <mat-tab label="Détails"><p>Contenu des détails</p></mat-tab>
        </mat-tab-group>`],
    ]),
  }),
  play: async ({ canvas }) => {
    const groups = canvas.getAllByRole('tablist').map((tablist) => closestGroup(tablist));
    await expect(groups).toHaveLength(COLORS.length);
    for (const [position, group] of groups.entries()) {
      // Chaque groupe porte la classe de sa couleur ; `primary` (défaut de Material) n'en porte aucune.
      const color = COLORS[position];
      for (const candidate of COLORS) await expect(group.classList.contains(candidate)).toBe(candidate === color && color !== 'primary');
      const [first, second] = within(group).getAllByRole('tab');
      await expect(first).toHaveAttribute('aria-selected', 'true');
      await expect(second).toHaveAttribute('aria-selected', 'false');
    }
  },
});
