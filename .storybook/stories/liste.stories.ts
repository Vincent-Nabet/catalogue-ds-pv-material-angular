import { moduleMetadata } from '@storybook/angular-vite';
import {
  MatActionList,
  MatList,
  MatListItem,
  MatListItemAvatar,
  MatListItemIcon,
  MatListItemLine,
  MatListItemMeta,
  MatListItemTitle,
  MatListOption,
  MatNavList,
  MatSelectionList,
} from '@angular/material/list';
import { MatIcon } from '@angular/material/icon';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import preview from '../preview';

/**
 * Liste (`mat-list`, `mat-action-list`, `mat-selection-list`, `mat-nav-list`) : mêmes exemples que la page `/composants/liste`
 * du catalogue. Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/list.scss`), sur l'élément de liste, thèmes du design system uniquement. Le défaut de Material est
 * neutre (fond transparent, texte `on-surface`, indicateur actif `secondary-container`) : il reste sans classe (valeur `default`
 * du contrôle). La classe colore le conteneur, le texte, l'icône de tête et l'indicateur actif de la liste de navigation ; la coche
 * des options, le texte de fin et les états désactivés gardent le rendu du thème. Sous une palette Material (`azur`…), la liste
 * garde le rendu du thème.
 * ARIA posé par Material : `mat-list` et `mat-list-item` n'ont ni `role` ni nom (les tests lisent les textes) ; `mat-action-list`
 * est un `group` de `button` ; `mat-selection-list` est un `listbox` (`aria-multiselectable`) d'`option` (`aria-selected`) ;
 * `mat-nav-list` est un `navigation` (nommé par `aria-label`) dont l'élément actif porte `aria-current="page"`. Les `<a mat-list-item>`
 * n'ont pas de `href` (comme au catalogue) : ils n'ont pas le rôle `link`, les tests les retrouvent par leur texte.
 * Les listes prennent toute la largeur de leur conteneur (360 px dans les exemples, comme la colonne de la page). La pastille de
 * l'exemple « Avec avatar » est en `style` en ligne sur l'hôte `matListItemAvatar` (choix du mainteneur, exception à la règle « pas de style
 * en ligne sur un composant ») : le design system n'a pas de classe d'avatar.
 */
const meta = preview.meta({
  title: 'Mise en page/Liste',
  component: MatList,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [
        MatList,
        MatListItem,
        MatActionList,
        MatNavList,
        MatSelectionList,
        MatListOption,
        MatListItemIcon,
        MatListItemTitle,
        MatListItemLine,
        MatListItemMeta,
        MatListItemAvatar,
        MatIcon,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatList.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['type', 'color', 'icons', 'secondLine', 'multiple', 'togglePosition', 'hideSingleSelectionIndicator', 'activated'] },
  },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const TYPES = ['list', 'action-list', 'selection-list', 'nav-list'] as const;
const TOGGLE_POSITIONS = ['after', 'before'] as const;

/** Les trois éléments du Playground, avec leur icône de tête (type `list`). */
const ITEMS = [
  { label: 'Photos', icon: 'folder' },
  { label: 'Documents', icon: 'description' },
  { label: 'Musique', icon: 'music_note' },
] as const;

interface PlaygroundArgs {
  type: (typeof TYPES)[number];
  color: (typeof COLORS)[number];
  icons: boolean;
  secondLine: boolean;
  multiple: boolean;
  togglePosition: (typeof TOGGLE_POSITIONS)[number];
  hideSingleSelectionIndicator: boolean;
  activated: boolean;
}

/** Ancre `<a mat-list-item>` d'une liste de navigation : le texte est dans un enfant, `aria-current` est posé sur l'ancre. */
function anchor(scope: ReturnType<typeof within>, text: string): HTMLElement {
  const element = scope.getByText(text).closest('a');
  if (!element) throw new Error(`Aucune ancre autour de « ${text} »`);
  return element;
}

/** Envoie une touche à l'élément focalisé : Material lit `event.keyCode`, que `userEvent.keyboard` ne renseigne pas. */
function press(key: string, keyCode: number): void {
  const target = document.activeElement;
  if (!target) throw new Error('Aucun élément focalisé');
  target.dispatchEvent(new KeyboardEvent('keydown', { key, code: key === ' ' ? 'Space' : key, keyCode, bubbles: true, cancelable: true }));
}

/**
 * HTML de la liste, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `default` n'écrit aucune classe ; les options propres à un type ne sont écrites que pour ce type ; `multiple`, `togglePosition`
 * et `hideSingleSelectionIndicator` ne sont écrits que s'ils diffèrent du défaut de Material.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { color, icons, secondLine, multiple, togglePosition, hideSingleSelectionIndicator, activated } = args;
  const type = TYPES.find((candidate) => candidate === args.type) ?? 'list';
  const classAttribute = COLORS.some((candidate) => candidate === color) && color !== 'default' ? ` class="${color}"` : '';
  switch (type) {
    case 'action-list':
      return `<mat-action-list${classAttribute}>\n${ITEMS.map(({ label }) => `  <button mat-list-item>${label}</button>`).join('\n')}\n</mat-action-list>`;
    case 'selection-list': {
      const attributes = [
        'aria-label="Dossiers"',
        multiple === false ? '[multiple]="false"' : '',
        hideSingleSelectionIndicator === true ? 'hideSingleSelectionIndicator' : '',
      ].filter(Boolean);
      const optionAttributes = togglePosition === 'before' ? ' togglePosition="before"' : '';
      const options = ITEMS.map(({ label }, index) => `  <mat-list-option${optionAttributes}${index === 0 ? ' selected' : ''}>${label}</mat-list-option>`);
      return `<mat-selection-list${classAttribute} ${attributes.join(' ')}>\n${options.join('\n')}\n</mat-selection-list>`;
    }
    case 'nav-list': {
      const entries = ITEMS.map(({ label }, index) => `  <a mat-list-item${index === 0 && activated !== false ? ' [activated]="true"' : ''}>${label}</a>`);
      return `<mat-nav-list${classAttribute} aria-label="Navigation">\n${entries.join('\n')}\n</mat-nav-list>`;
    }
    default: {
      const entries = ITEMS.map(({ label, icon }) =>
        icons === true || secondLine === true
          ? `  <mat-list-item>\n${[
              icons === true ? `    <mat-icon matListItemIcon>${icon}</mat-icon>` : '',
              `    <span matListItemTitle>${label}</span>`,
              secondLine === true ? '    <span matListItemLine>Mis à jour hier</span>' : '',
            ]
              .filter(Boolean)
              .join('\n')}\n  </mat-list-item>`
          : `  <mat-list-item>${label}</mat-list-item>`,
      );
      return `<mat-list${classAttribute}>\n${entries.join('\n')}\n</mat-list>`;
    }
  }
}

/**
 * Type de liste, couleur et options en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs. Les contrôles
 * propres à un type (icônes et deuxième ligne : `list` ; sélection : `selection-list` ; élément actif : `nav-list`) sont masqués pour
 * les autres types. `hideSingleSelectionIndicator` n'a d'effet qu'en sélection unique (`multiple` décoché). Les classes de couleur
 * n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    type: 'list',
    color: 'default',
    icons: false,
    secondLine: false,
    multiple: true,
    togglePosition: 'after',
    hideSingleSelectionIndicator: false,
    activated: true,
  } as PlaygroundArgs,
  argTypes: {
    type: {
      control: 'select',
      options: TYPES,
      description: 'Type : list (mat-list), action-list, selection-list ou nav-list',
      table: { category: '' },
    },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : aucune)', table: { category: '' } },
    icons: { control: 'boolean', description: 'Icône de tête matListItemIcon (type list)', if: { arg: 'type', eq: 'list' } },
    secondLine: { control: 'boolean', description: 'Deuxième ligne matListItemLine sous le titre (type list)', if: { arg: 'type', eq: 'list' } },
    multiple: { control: 'boolean', description: 'Sélection multiple (défaut de Material : vrai) ; « Photos » est sélectionnée', if: { arg: 'type', eq: 'selection-list' } },
    togglePosition: {
      control: 'inline-radio',
      options: TOGGLE_POSITIONS,
      description: 'Position de la coche ou du bouton radio : after (défaut) ou before',
      if: { arg: 'type', eq: 'selection-list' },
    },
    hideSingleSelectionIndicator: {
      control: 'boolean',
      description: 'Masque la coche en sélection unique (sans effet en sélection multiple)',
      if: { arg: 'type', eq: 'selection-list' },
    },
    activated: { control: 'boolean', description: 'Premier élément actif ([activated], aria-current="page")', if: { arg: 'type', eq: 'nav-list' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: `<div style="width: 360px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>` }),
});

/**
 * Section « Listes simples » du catalogue : texte seul, icônes de tête, deux lignes avec texte de fin, avatar.
 * `mat-list` et `mat-list-item` ne posent aucun `role` : le test lit les textes et le nombre d'éléments.
 */
export const Simple = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-list>
  <mat-list-item>Photos</mat-list-item>
  <mat-list-item>Documents</mat-list-item>
  <mat-list-item>Musique</mat-list-item>
</mat-list>
<mat-list>
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-list>
  <mat-list-item>
    <span matListItemTitle>Photos</span>
    <span matListItemLine>Mis à jour hier</span>
    <span matListItemMeta>12 éléments</span>
  </mat-list-item>
</mat-list>
<mat-list>
  <mat-list-item>
    <div matListItemAvatar style="display: flex; align-items: center; justify-content: center; background: var(--mat-sys-primary-container); color: var(--mat-sys-on-primary-container)">M</div>
    <span matListItemTitle>Marie Dupont</span>
    <span matListItemLine>Cheffe de projet</span>
  </mat-list-item>
</mat-list>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Simple</span>
          <mat-list>
            <mat-list-item>Photos</mat-list-item>
            <mat-list-item>Documents</mat-list-item>
            <mat-list-item>Musique</mat-list-item>
          </mat-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Avec icônes</span>
          <mat-list>
            <mat-list-item>
              <mat-icon matListItemIcon>folder</mat-icon>
              <span matListItemTitle>Photos</span>
            </mat-list-item>
            <mat-list-item>
              <mat-icon matListItemIcon>description</mat-icon>
              <span matListItemTitle>Documents</span>
            </mat-list-item>
          </mat-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Deux lignes et méta</span>
          <mat-list>
            <mat-list-item>
              <span matListItemTitle>Photos</span>
              <span matListItemLine>Mis à jour hier</span>
              <span matListItemMeta>12 éléments</span>
            </mat-list-item>
          </mat-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Avec avatar</span>
          <mat-list>
            <mat-list-item>
              <div matListItemAvatar style="display: flex; align-items: center; justify-content: center; background: var(--mat-sys-primary-container); color: var(--mat-sys-on-primary-container)">M</div>
              <span matListItemTitle>Marie Dupont</span>
              <span matListItemLine>Cheffe de projet</span>
            </mat-list-item>
          </mat-list>
        </div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const lists = Array.from(canvasElement.querySelectorAll('mat-list'));
    await expect(lists).toHaveLength(4);
    const [plain, icons, lines, avatar] = lists.map((list) => within(list as HTMLElement));
    // Ni rôle `list` ni rôle `listitem` : Material ne les pose pas, les éléments se lisent par leur texte.
    await expect(within(canvasElement).queryAllByRole('list')).toHaveLength(0);
    await expect(within(canvasElement).queryAllByRole('listitem')).toHaveLength(0);
    await expect(lists.map((list) => list.querySelectorAll('mat-list-item').length)).toEqual([3, 2, 1, 1]);
    await expect(plain.getByText('Photos')).toBeVisible();
    await expect(plain.getByText('Documents')).toBeVisible();
    await expect(plain.getByText('Musique')).toBeVisible();
    // Les icônes de tête sont décoratives : masquées aux technologies d'assistance par Material.
    await expect(icons.getByText('folder')).toHaveAttribute('aria-hidden', 'true');
    await expect(icons.getByText('description')).toHaveAttribute('aria-hidden', 'true');
    await expect(icons.getByText('Photos')).toBeVisible();
    await expect(lines.getByText('Photos')).toBeVisible();
    await expect(lines.getByText('Mis à jour hier')).toBeVisible();
    await expect(lines.getByText('12 éléments')).toBeVisible();
    await expect(avatar.getByText('M')).toBeVisible();
    await expect(avatar.getByText('Marie Dupont')).toBeVisible();
    await expect(avatar.getByText('Cheffe de projet')).toBeVisible();
  },
});

/**
 * Section « Listes interactives » du catalogue : liste d'actions (« Supprimer » désactivé), sélection multiple (« Lait (épuisé) »
 * désactivé) et sélection unique. Les états désactivés sont montrés ici, ils ne sont pas des contrôles.
 */
export const Interactive = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-action-list>
  <button mat-list-item>Modifier</button>
  <button mat-list-item>Dupliquer</button>
  <button mat-list-item disabled>Supprimer</button>
</mat-action-list>
<mat-selection-list aria-label="Ingrédients">
  <mat-list-option selected>Farine</mat-list-option>
  <mat-list-option>Sucre</mat-list-option>
  <mat-list-option>Œufs</mat-list-option>
  <mat-list-option disabled>Lait (épuisé)</mat-list-option>
</mat-selection-list>
<mat-selection-list aria-label="Taille" [multiple]="false">
  <mat-list-option>Petite</mat-list-option>
  <mat-list-option selected>Moyenne</mat-list-option>
  <mat-list-option>Grande</mat-list-option>
</mat-selection-list>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Liste d’actions</span>
          <mat-action-list>
            <button mat-list-item>Modifier</button>
            <button mat-list-item>Dupliquer</button>
            <button mat-list-item disabled>Supprimer</button>
          </mat-action-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Sélection multiple</span>
          <mat-selection-list aria-label="Ingrédients">
            <mat-list-option selected>Farine</mat-list-option>
            <mat-list-option>Sucre</mat-list-option>
            <mat-list-option>Œufs</mat-list-option>
            <mat-list-option disabled>Lait (épuisé)</mat-list-option>
          </mat-selection-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Sélection unique</span>
          <mat-selection-list aria-label="Taille" [multiple]="false">
            <mat-list-option>Petite</mat-list-option>
            <mat-list-option selected>Moyenne</mat-list-option>
            <mat-list-option>Grande</mat-list-option>
          </mat-selection-list>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Liste d'actions : groupe de boutons ; « Supprimer » désactivé n'est ni focalisable ni cliquable.
    const edit = canvas.getByRole('button', { name: 'Modifier' });
    const duplicate = canvas.getByRole('button', { name: 'Dupliquer' });
    const remove = canvas.getByRole('button', { name: 'Supprimer' });
    await expect(canvas.getByRole('group')).toBeVisible();
    await expect(remove).toBeDisabled();
    await expect(remove).toHaveAttribute('aria-disabled', 'true');
    await userEvent.tab();
    await expect(edit).toHaveFocus();
    await userEvent.tab();
    await expect(duplicate).toHaveFocus();
    await userEvent.tab();
    await expect(remove).not.toHaveFocus();
    await userEvent.click(remove);
    await expect(remove).not.toHaveFocus();
    (document.activeElement as HTMLElement | null)?.blur();

    // Sélection multiple.
    const ingredients = canvas.getByRole('listbox', { name: 'Ingrédients' });
    await expect(ingredients).toHaveAttribute('aria-multiselectable', 'true');
    const flour = canvas.getByRole('option', { name: 'Farine' });
    const sugar = canvas.getByRole('option', { name: 'Sucre' });
    const eggs = canvas.getByRole('option', { name: 'Œufs' });
    const milk = canvas.getByRole('option', { name: 'Lait (épuisé)' });
    await expect(flour).toHaveAttribute('aria-selected', 'true');
    await expect(sugar).toHaveAttribute('aria-selected', 'false');
    await expect(eggs).toHaveAttribute('aria-selected', 'false');
    await expect(milk).toHaveAttribute('aria-disabled', 'true');
    await expect(milk).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(sugar);
    await expect(sugar).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(sugar);
    await expect(sugar).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(milk);
    await expect(milk).toHaveAttribute('aria-selected', 'false');
    // Clavier : les flèches déplacent le focus (l'option désactivée le reçoit), Espace et Entrée basculent l'option focalisée,
    // l'option désactivée ne bascule pas. Material lit `keyCode` : `userEvent.keyboard` n'a pas d'effet.
    flour.focus();
    press(' ', 32); // Espace sur « Farine » (sélectionnée) : la désélectionne
    await waitFor(() => expect(flour).toHaveAttribute('aria-selected', 'false'));
    press(' ', 32);
    await waitFor(() => expect(flour).toHaveAttribute('aria-selected', 'true'));
    press('ArrowDown', 40);
    await waitFor(() => expect(sugar).toHaveFocus());
    press(' ', 32);
    await waitFor(() => expect(sugar).toHaveAttribute('aria-selected', 'true'));
    press('ArrowDown', 40);
    await waitFor(() => expect(eggs).toHaveFocus());
    press('Enter', 13);
    await waitFor(() => expect(eggs).toHaveAttribute('aria-selected', 'true'));
    press('ArrowDown', 40);
    await waitFor(() => expect(milk).toHaveFocus());
    press(' ', 32);
    press('Enter', 13);
    await new Promise((resolve) => setTimeout(resolve, 150));
    await expect(milk).toHaveAttribute('aria-selected', 'false');
    press('ArrowUp', 38);
    await waitFor(() => expect(eggs).toHaveFocus());
    (document.activeElement as HTMLElement | null)?.blur();

    // Sélection unique : choisir « Petite » désélectionne « Moyenne ».
    const size = canvas.getByRole('listbox', { name: 'Taille' });
    await expect(size).toHaveAttribute('aria-multiselectable', 'false');
    const small = canvas.getByRole('option', { name: 'Petite' });
    const medium = canvas.getByRole('option', { name: 'Moyenne' });
    await expect(medium).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(small);
    await waitFor(() => expect(small).toHaveAttribute('aria-selected', 'true'));
    await expect(medium).toHaveAttribute('aria-selected', 'false');
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/**
 * Section « Autres variantes » du catalogue : liste de navigation (élément actif), trois lignes, méta en icône, case avant le
 * libellé et choix unique sans coche. Les `<a mat-list-item>` n'ont pas de `href` (comme au catalogue) : pas de rôle `link`.
 */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-nav-list aria-label="Exemple de navigation">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Documents</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list>
  <mat-list-item lines="3">
    <span matListItemTitle>Titre</span>
    <span matListItemLine>Deuxième ligne</span>
    <span matListItemLine>Troisième ligne</span>
  </mat-list-item>
</mat-list>
<mat-list>
  <mat-list-item>
    <span matListItemTitle>Message</span>
    <mat-icon matListItemMeta>chevron_right</mat-icon>
  </mat-list-item>
</mat-list>
<mat-selection-list aria-label="Ingrédients, case avant">
  <mat-list-option togglePosition="before">Farine</mat-list-option>
  <mat-list-option togglePosition="before" selected>Sucre</mat-list-option>
</mat-selection-list>
<mat-selection-list aria-label="Taille sans coche" [multiple]="false" hideSingleSelectionIndicator>
  <mat-list-option>Petite</mat-list-option>
  <mat-list-option selected>Moyenne</mat-list-option>
</mat-selection-list>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Liste de navigation (élément actif)</span>
          <mat-nav-list aria-label="Exemple de navigation">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Documents</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Trois lignes</span>
          <mat-list>
            <mat-list-item lines="3">
              <span matListItemTitle>Titre</span>
              <span matListItemLine>Deuxième ligne</span>
              <span matListItemLine>Troisième ligne</span>
            </mat-list-item>
          </mat-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Méta en icône</span>
          <mat-list>
            <mat-list-item>
              <span matListItemTitle>Message</span>
              <mat-icon matListItemMeta>chevron_right</mat-icon>
            </mat-list-item>
          </mat-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Case avant le libellé</span>
          <mat-selection-list aria-label="Ingrédients, case avant">
            <mat-list-option togglePosition="before">Farine</mat-list-option>
            <mat-list-option togglePosition="before" selected>Sucre</mat-list-option>
          </mat-selection-list>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Choix unique sans coche</span>
          <mat-selection-list aria-label="Taille sans coche" [multiple]="false" hideSingleSelectionIndicator>
            <mat-list-option>Petite</mat-list-option>
            <mat-list-option selected>Moyenne</mat-list-option>
          </mat-selection-list>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, canvasElement }) => {
    // Liste de navigation : région nommée ; seul l'élément actif porte aria-current="page".
    const nav = canvas.getByRole('navigation', { name: 'Exemple de navigation' });
    const navigation = within(nav);
    await expect(anchor(navigation, 'Accueil')).toHaveAttribute('aria-current', 'page');
    await expect(anchor(navigation, 'Documents')).not.toHaveAttribute('aria-current');
    await expect(anchor(navigation, 'Paramètres')).not.toHaveAttribute('aria-current');
    // Sans `href`, les éléments n'ont pas le rôle `link` (reprise à l'identique de la page).
    await expect(navigation.queryAllByRole('link')).toHaveLength(0);

    // Trois lignes, méta en icône.
    await expect(canvas.getByText('Titre')).toBeVisible();
    await expect(canvas.getByText('Deuxième ligne')).toBeVisible();
    await expect(canvas.getByText('Troisième ligne')).toBeVisible();
    await expect(canvas.getByText('chevron_right')).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.getByText('Message')).toBeVisible();
    await expect(canvasElement.querySelector('mat-list-item[lines="3"]')).not.toBeNull();

    // Case avant le libellé : les options restent des `option` qui basculent au clic.
    const before = within(canvas.getByRole('listbox', { name: 'Ingrédients, case avant' }));
    const flour = before.getByRole('option', { name: 'Farine' });
    const sugar = before.getByRole('option', { name: 'Sucre' });
    await expect(flour).toHaveAttribute('aria-selected', 'false');
    await expect(sugar).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(flour);
    await expect(flour).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(sugar);
    await expect(sugar).toHaveAttribute('aria-selected', 'false');

    // Choix unique sans coche : l'état reste porté par aria-selected.
    const unique = within(canvas.getByRole('listbox', { name: 'Taille sans coche' }));
    const small = unique.getByRole('option', { name: 'Petite' });
    const medium = unique.getByRole('option', { name: 'Moyenne' });
    await expect(medium).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(small);
    await waitFor(() => expect(small).toHaveAttribute('aria-selected', 'true'));
    await expect(medium).toHaveAttribute('aria-selected', 'false');
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/**
 * Les 8 couleurs : une `mat-list` à icônes et une `mat-nav-list` dont « Accueil » est actif, par couleur. La première (default)
 * n'a aucune classe et garde le rendu neutre du thème. Le conteneur prend le `*-container`, le texte et l'icône `on-*-container`,
 * l'indicateur actif un mélange des deux.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-list>
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list aria-label="Navigation default">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list class="primary">
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list class="primary" aria-label="Navigation primary">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list class="secondary">
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list class="secondary" aria-label="Navigation secondary">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list class="tertiary">
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list class="tertiary" aria-label="Navigation tertiary">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list class="error">
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list class="error" aria-label="Navigation error">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list class="success">
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list class="success" aria-label="Navigation success">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list class="info">
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list class="info" aria-label="Navigation info">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>
<mat-list class="warning">
  <mat-list-item>
    <mat-icon matListItemIcon>folder</mat-icon>
    <span matListItemTitle>Photos</span>
  </mat-list-item>
  <mat-list-item>
    <mat-icon matListItemIcon>description</mat-icon>
    <span matListItemTitle>Documents</span>
  </mat-list-item>
</mat-list>
<mat-nav-list class="warning" aria-label="Navigation warning">
  <a mat-list-item [activated]="true">Accueil</a>
  <a mat-list-item>Paramètres</a>
</mat-nav-list>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px">
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">default</span>
            <mat-list>
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list aria-label="Navigation default">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">primary</span>
            <mat-list class="primary">
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list class="primary" aria-label="Navigation primary">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">secondary</span>
            <mat-list class="secondary">
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list class="secondary" aria-label="Navigation secondary">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">tertiary</span>
            <mat-list class="tertiary">
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list class="tertiary" aria-label="Navigation tertiary">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">error</span>
            <mat-list class="error">
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list class="error" aria-label="Navigation error">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">success</span>
            <mat-list class="success">
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list class="success" aria-label="Navigation success">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">info</span>
            <mat-list class="info">
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list class="info" aria-label="Navigation info">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, 300px); gap: 16px">
          <div>
            <span style="display: block; margin-bottom: 8px">warning</span>
            <mat-list class="warning">
              <mat-list-item>
                <mat-icon matListItemIcon>folder</mat-icon>
                <span matListItemTitle>Photos</span>
              </mat-list-item>
              <mat-list-item>
                <mat-icon matListItemIcon>description</mat-icon>
                <span matListItemTitle>Documents</span>
              </mat-list-item>
            </mat-list>
          </div>
          <mat-nav-list class="warning" aria-label="Navigation warning">
            <a mat-list-item [activated]="true">Accueil</a>
            <a mat-list-item>Paramètres</a>
          </mat-nav-list>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelectorAll('mat-list')).toHaveLength(8);
    await expect(canvasElement.querySelectorAll('mat-nav-list')).toHaveLength(8);
    // La liste sans classe (default) n'en porte aucune de couleur ; les sept autres portent celle de leur légende.
    for (const color of COLORS) {
      const list = canvas.getByText(color).parentElement?.querySelector('mat-list');
      if (!list) throw new Error(`Aucune mat-list sous la légende « ${color} »`);
      const nav = canvas.getByRole('navigation', { name: `Navigation ${color}` });
      await expect(nav.tagName.toLowerCase()).toBe('mat-nav-list');
      for (const element of [list, nav]) {
        if (color === 'default') {
          for (const other of COLORS) await expect(element).not.toHaveClass(other);
        } else {
          await expect(element).toHaveClass(color);
        }
      }
      // L'élément actif de la liste de navigation garde aria-current="page", les autres non.
      await expect(anchor(within(nav), 'Accueil')).toHaveAttribute('aria-current', 'page');
      await expect(anchor(within(nav), 'Paramètres')).not.toHaveAttribute('aria-current');
    }
  },
});
