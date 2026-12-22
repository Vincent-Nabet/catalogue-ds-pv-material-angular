import { computed, signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatAutocomplete, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatOptgroup, MatOption } from '@angular/material/core';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../preview';
import { estDesignSystem } from '../themes';

/**
 * Autocomplétion (`mat-autocomplete`) : mêmes exemples que la page `/composants/autocompletion` du catalogue.
 * Le champ (`input matInput` avec `[matAutocomplete]`) ouvre la liste de suggestions en surcouche (popover posé à côté du champ), au clic,
 * à la saisie ou avec la flèche bas. Au clavier : flèches haut et bas entre les options, Entrée pour choisir, Échap pour
 * fermer. `mat-autocomplete` ne filtre rien lui-même : c'est au composant de le faire. Le Playground et les Suggestions
 * filtrent selon la saisie ; les autres stories gardent des suggestions fixes.
 * Couleur : `class` de `mat-autocomplete` (`primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`,
 * `src/styles/material-angular/autocomplete.scss` pour le fond, `option.scss` pour les options), sur les thèmes du design
 * system uniquement ; sans classe, le rendu de Material. Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 */
const meta = preview.meta({
  title: 'Formulaires/Autocomplétion',
  component: MatAutocomplete,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({ imports: [MatAutocomplete, MatAutocompleteTrigger, MatOption, MatOptgroup, MatFormField, MatLabel, MatInput] }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatAutocomplete.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['label', 'color', 'state', 'autoActiveFirstOption', 'requireSelection', 'panelWidth'] },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
/** `default` : rendu de Material, sans classe. */
const COLOR_OPTIONS = ['default', ...COLORS] as const;
const STATES = ['enabled', 'disabled', 'panel disabled'] as const;
const CITIES = ['Rennes', 'Nantes', 'Brest'] as const;

const DEFAULT_LABEL = 'Ville';

const REGIONS = [
  { nom: 'Bretagne', villes: ['Rennes', 'Brest'] },
  { nom: 'Pays de la Loire', villes: ['Nantes'] },
];

/** Vrai si le nom contient la saisie, sans tenir compte de la casse. */
const correspond = (nom: string, saisie: string): boolean => nom.toLowerCase().includes(saisie.trim().toLowerCase());

/** État d'un champ filtré : la saisie et les villes qui lui correspondent. */
function filtreVilles() {
  const saisie = signal('');
  return { saisie, villes: computed(() => CITIES.filter((ville) => correspond(ville, saisie()))) };
}

/** Même principe avec des groupes : un groupe sans ville correspondante disparaît. */
function filtreRegions() {
  const saisieRegion = signal('');
  return {
    saisieRegion,
    regions: computed(() =>
      REGIONS.map((region) => ({ ...region, villes: region.villes.filter((ville) => correspond(ville, saisieRegion())) })).filter(
        (region) => region.villes.length,
      ),
    ),
  };
}

interface PlaygroundArgs {
  label: string;
  color: (typeof COLOR_OPTIONS)[number];
  state: (typeof STATES)[number];
  autoActiveFirstOption: boolean;
  requireSelection: boolean;
  panelWidth: string;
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
 * Échappe un texte libre injecté en contenu de gabarit : HTML, `{`, `}`, `@` en entités (sinon le gabarit ne compile pas), et `{{`
 * neutralisé en `{ {` : Angular décode les entités avant de chercher une interpolation, `&#123;&#123; b &#125;&#125;` serait évalué.
 */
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

/** Valeurs effectives des contrôles : un texte vide ou une valeur inconnue reprennent le défaut. */
function playgroundValues(args: Partial<PlaygroundArgs>) {
  const text = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
  return {
    label: text(args.label) || DEFAULT_LABEL,
    color: COLORS.find((candidate) => candidate === args.color),
    state: STATES.find((candidate) => candidate === args.state) ?? 'enabled',
    autoActiveFirstOption: args.autoActiveFirstOption === true,
    requireSelection: args.requireSelection === true,
    panelWidth: text(args.panelWidth),
  };
}

/**
 * HTML du champ et de ses suggestions : sert au rendu et au code d'intégration de la page Docs. Un attribut n'est écrit que
 * s'il diffère du défaut de Material ; `default` n'écrit pas de classe.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { label, color, state, autoActiveFirstOption, requireSelection, panelWidth } = playgroundValues(args);
  const input = [
    'matInput',
    '#champ',
    '[matAutocomplete]="auto"',
    '(input)="saisie.set(champ.value)"',
    state === 'disabled' ? 'disabled' : '',
    state === 'panel disabled' ? '[matAutocompleteDisabled]="true"' : '',
  ].filter(Boolean);
  const autocomplete = [
    '#auto="matAutocomplete"',
    color ? `class="${color}"` : '',
    autoActiveFirstOption ? 'autoActiveFirstOption' : '',
    requireSelection ? '[requireSelection]="true"' : '',
    panelWidth ? `panelWidth="${escapeAttribute(panelWidth)}"` : '',
    // À la fermeture, le filtre est remis à zéro (`requireSelection` peut vider le champ sans évènement `input`).
    '(closed)="saisie.set(\'\')"',
  ].filter(Boolean);
  return [
    '<mat-form-field>',
    `  <mat-label>${escapeText(label)}</mat-label>`,
    `  <input ${input.join(' ')} />`,
    `  <mat-autocomplete ${autocomplete.join(' ')}>`,
    '    @for (ville of villes(); track ville) {',
    '      <mat-option [value]="ville">{{ ville }}</mat-option>',
    '    }',
    '  </mat-autocomplete>',
    '</mat-form-field>',
  ].join('\n');
}

/** Partie TypeScript du code d'intégration : le filtrage des suggestions. */
const FILTRE_CODE = `<!-- Dans le composant :
     saisie = signal('');
     villes = computed(() =>
       ['Rennes', 'Nantes', 'Brest'].filter((ville) => ville.toLowerCase().includes(this.saisie().trim().toLowerCase())),
     ); -->`;

/** Actions de `userEvent` dont les aides ont besoin. */
interface Clicker {
  click(element: Element): Promise<void>;
}

/** Material lit `keyCode`, que `userEvent.keyboard` ne renseigne pas : l'événement est envoyé à la main. */
function press(input: HTMLElement, key: 'ArrowDown' | 'Enter' | 'Escape'): void {
  const keyCode = { ArrowDown: 40, Enter: 13, Escape: 27 }[key];
  input.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, keyCode, bubbles: true }));
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Champ à panneau fermé : un `combobox` qui annonce sa liste. */
async function expectCombobox(input: HTMLElement): Promise<void> {
  await expect(input).toHaveAttribute('role', 'combobox');
  await expect(input).toHaveAttribute('aria-haspopup', 'listbox');
  await expect(input).toHaveAttribute('aria-autocomplete', 'list');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-controls');
}

/**
 * Attend l'ouverture du panneau d'un champ (rôle `listbox`, désigné par `aria-controls`) et la fin de son
 * animation.
 */
async function opened(input: HTMLElement): Promise<HTMLElement> {
  await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
  return waitFor(async () => {
    const panel = document.getElementById(input.getAttribute('aria-controls') ?? '') as HTMLElement;
    await expect(panel).toHaveAttribute('role', 'listbox');
    await expect(panel).toBeVisible();
    await expect(panel.getAnimations()).toHaveLength(0);
    return panel;
  });
}

/** Ouvre le panneau d'un champ au clic. */
async function open(input: HTMLElement, userEvent: Clicker): Promise<HTMLElement> {
  await expectCombobox(input);
  await userEvent.click(input);
  return opened(input);
}

/** Attend la fermeture du panneau et son retrait du document. */
async function closed(input: HTMLElement): Promise<void> {
  await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
}

/** Échap : le panneau se ferme, le champ garde le focus ; le `blur` rend ensuite la story à son état de repos. */
async function escape(input: HTMLElement): Promise<void> {
  press(input, 'Escape');
  await closed(input);
  await expect(input).toHaveFocus();
  input.blur();
}

function optionsOf(panel: HTMLElement): HTMLElement[] {
  return within(panel).getAllByRole('option');
}

function labelsOf(options: HTMLElement[]): (string | undefined)[] {
  return options.map((option) => option.textContent?.trim());
}

/** Option active au clavier : le focus reste dans le champ, qui la désigne par `aria-activedescendant`. */
function active(input: HTMLElement, option: HTMLElement): Promise<void> {
  return waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', option.id));
}

/** Le panneau porte la classe demandée, et elle seule parmi les sept (aucune pour `default`). */
async function expectColorClass(panel: HTMLElement, color: string | undefined): Promise<void> {
  for (const candidate of COLORS) {
    if (candidate === color) {
      await expect(panel).toHaveClass(candidate);
    } else {
      await expect(panel).not.toHaveClass(candidate);
    }
  }
}

/** Couleur calculée d'une valeur CSS (variable du thème) sous le thème, le mode et la densité courants. */
function computedColor(value: string): string {
  const probe = document.createElement('div');
  probe.style.color = value;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

/**
 * Libellé, couleur, état, première option active, sélection obligatoire et largeur en contrôles ; le code d'intégration
 * s'affiche sous l'aperçu, sur la page Docs. Cliquer dans le champ pour afficher la liste. La couleur ne se voit que
 * panneau ouvert, et les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    label: DEFAULT_LABEL,
    color: 'default',
    state: 'enabled',
    autoActiveFirstOption: false,
    requireSelection: false,
    panelWidth: '',
  } as PlaygroundArgs,
  argTypes: {
    label: { control: 'text', description: 'Texte du mat-label (vide : « Ville »)' },
    color: {
      control: 'select',
      options: COLOR_OPTIONS,
      description: 'Classe de couleur de mat-autocomplete (default : aucune), visible une fois le panneau ouvert',
      table: { category: '' },
    },
    state: {
      control: { type: 'inline-radio', labels: { enabled: 'actif', disabled: 'désactivé', 'panel disabled': 'panneau désactivé' } },
      options: STATES,
      description: 'Champ actif, désactivé (disabled) ou sans panneau (matAutocompleteDisabled)',
    },
    autoActiveFirstOption: { control: 'boolean', description: 'Active la première option à l’ouverture', table: { category: '' } },
    requireSelection: { control: 'boolean', description: 'Efface un texte qui ne correspond à aucune option choisie', table: { category: '' } },
    panelWidth: {
      control: 'text',
      description: 'Largeur du panneau, par exemple 400px (vide : largeur du champ)',
      table: { category: '' },
    },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => `${FILTRE_CODE}\n${playgroundHtml(args as Partial<PlaygroundArgs>)}`,
      },
    },
  },
  render: (args) => ({ props: filtreVilles(), template: playgroundHtml(args as unknown as Partial<PlaygroundArgs>) }),
  // Suit les contrôles : état du champ, ouverture, couleur, option active, largeur, puis fermeture par Échap.
  play: async ({ args, canvas, userEvent }) => {
    const { label, color, state, autoActiveFirstOption, panelWidth } = playgroundValues(args as unknown as Partial<PlaygroundArgs>);
    if (state === 'panel disabled') {
      const plain = canvas.getByRole('textbox', { name: label });
      await expect(plain).not.toHaveAttribute('aria-expanded');
      await userEvent.click(plain);
      await sleep(200);
      await expect(screen.queryByRole('listbox')).toBeNull();
      plain.blur();
      return;
    }
    const input = canvas.getByRole('combobox', { name: label });
    if (state === 'disabled') {
      await expect(input).toHaveAttribute('disabled');
      await userEvent.click(input);
      await sleep(200);
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await expect(screen.queryByRole('listbox')).toBeNull();
      return;
    }
    await expect(input).not.toHaveAttribute('disabled');
    const panel = await open(input, userEvent);
    await expectColorClass(panel, color);
    await expect(panel).toHaveAccessibleName(label);
    const options = optionsOf(panel);
    await expect(labelsOf(options)).toEqual([...CITIES]);
    if (autoActiveFirstOption) {
      await active(input, options[0]);
    } else {
      await expect(input).not.toHaveAttribute('aria-activedescendant');
    }
    const pixels = /^(\d+(?:\.\d+)?)px$/.exec(panelWidth)?.[1];
    if (pixels && Number(pixels) <= window.innerWidth) {
      await expect(Math.abs(panel.offsetWidth - Number(pixels))).toBeLessThanOrEqual(1);
    } else if (!panelWidth) {
      const field = input.closest('mat-form-field') as HTMLElement;
      await expect(Math.abs(panel.offsetWidth - field.offsetWidth)).toBeLessThanOrEqual(1);
    }
    // La saisie filtre les suggestions.
    await userEvent.type(input, 'na');
    await waitFor(() => expect(labelsOf(optionsOf(panel))).toEqual(['Nantes']));
    await userEvent.clear(input);
    await waitFor(() => expect(labelsOf(optionsOf(panel))).toEqual([...CITIES]));
    await escape(input);
  },
});

/** Un exemple précédé de son libellé, comme les cartes de la page du catalogue. */
function example(label: string, html: string): string {
  return `
    <div style="display: flex; flex-direction: column; align-items: center; gap: 8px">
      <span style="font: var(--mat-sys-label-medium)">${label}</span>
      ${html}
    </div>
  `;
}

function examples(...items: string[]): string {
  return `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 32px; justify-content: center">${items.join('')}</div>`;
}

/** Section « Suggestions » du catalogue : liste simple et groupes. Cliquer dans le champ pour afficher la liste. */
export const Suggestions = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Dans le composant :
     correspond = (nom: string, saisie: string) => nom.toLowerCase().includes(saisie.trim().toLowerCase());
     saisie = signal('');
     villes = computed(() => ['Rennes', 'Nantes', 'Brest'].filter((ville) => this.correspond(ville, this.saisie())));
     saisieRegion = signal('');
     regions = computed(() =>
       [{ nom: 'Bretagne', villes: ['Rennes', 'Brest'] }, { nom: 'Pays de la Loire', villes: ['Nantes'] }]
         .map((region) => ({ ...region, villes: region.villes.filter((ville) => this.correspond(ville, this.saisieRegion())) }))
         .filter((region) => region.villes.length),
     ); -->

<!-- Simple -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput #champ [matAutocomplete]="auto" (input)="saisie.set(champ.value)" />
  <mat-autocomplete #auto="matAutocomplete" (closed)="saisie.set('')">
    @for (ville of villes(); track ville) {
      <mat-option [value]="ville">{{ ville }}</mat-option>
    }
  </mat-autocomplete>
</mat-form-field>

<!-- Groupes -->
<mat-form-field>
  <mat-label>Région</mat-label>
  <input matInput #champRegion [matAutocomplete]="groupes" (input)="saisieRegion.set(champRegion.value)" />
  <mat-autocomplete #groupes="matAutocomplete" (closed)="saisieRegion.set('')">
    @for (region of regions(); track region.nom) {
      <mat-optgroup [label]="region.nom">
        @for (ville of region.villes; track ville) {
          <mat-option [value]="ville">{{ ville }}</mat-option>
        }
      </mat-optgroup>
    }
  </mat-autocomplete>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    props: { ...filtreVilles(), ...filtreRegions() },
    template: examples(
      example(
        'Simple',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput #champ [matAutocomplete]="auto" (input)="saisie.set(champ.value)" />
           <mat-autocomplete #auto="matAutocomplete" (closed)="saisie.set('')">
             @for (ville of villes(); track ville) {
               <mat-option [value]="ville">{{ ville }}</mat-option>
             }
           </mat-autocomplete>
         </mat-form-field>`,
      ),
      example(
        'Groupes',
        `<mat-form-field>
           <mat-label>Région</mat-label>
           <input matInput #champRegion [matAutocomplete]="groupes" (input)="saisieRegion.set(champRegion.value)" />
           <mat-autocomplete #groupes="matAutocomplete" (closed)="saisieRegion.set('')">
             @for (region of regions(); track region.nom) {
               <mat-optgroup [label]="region.nom">
                 @for (ville of region.villes; track ville) {
                   <mat-option [value]="ville">{{ ville }}</mat-option>
                 }
               </mat-optgroup>
             }
           </mat-autocomplete>
         </mat-form-field>`,
      ),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    const city = canvas.getByRole('combobox', { name: 'Ville' });

    // Clic : trois options, aucune active ; un clic sur l'une la place dans le champ et ferme le panneau.
    let panel = await open(city, userEvent);
    await expect(panel).toHaveAccessibleName('Ville');
    await expect(labelsOf(optionsOf(panel))).toEqual([...CITIES]);
    await expect(city).not.toHaveAttribute('aria-activedescendant');
    await userEvent.click(within(panel).getByRole('option', { name: 'Nantes' }));
    await closed(city);
    await expect(city).toHaveValue('Nantes');

    // L'option choisie est marquée à la réouverture.
    await userEvent.click(city);
    panel = await opened(city);
    await expect(within(panel).getByRole('option', { name: 'Nantes' })).toHaveAttribute('aria-selected', 'true');
    await expect(within(panel).getByRole('option', { name: 'Rennes' })).toHaveAttribute('aria-selected', 'false');
    await escape(city);
    await userEvent.clear(city);
    await escape(city);
    await expect(city).toHaveValue('');

    // Clavier : flèche bas ouvre puis déplace l'option active, Entrée la choisit, Échap ferme.
    // Le focus ouvre aussi le panneau : il est refermé pour partir d'un champ focalisé et fermé.
    city.focus();
    await opened(city);
    press(city, 'Escape');
    await closed(city);
    press(city, 'ArrowDown');
    panel = await opened(city);
    const [rennes, nantes] = optionsOf(panel);
    press(city, 'ArrowDown');
    await active(city, rennes);
    press(city, 'ArrowDown');
    await active(city, nantes);
    press(city, 'Enter');
    await closed(city);
    await expect(city).toHaveValue('Nantes');
    await userEvent.clear(city);
    await escape(city);

    // La saisie filtre les suggestions, sans tenir compte de la casse.
    await userEvent.type(city, 'RE');
    panel = await opened(city);
    await waitFor(() => expect(labelsOf(optionsOf(panel))).toEqual(['Rennes', 'Brest']));
    await userEvent.clear(city);
    await escape(city);

    // Groupes : deux `group` nommés par leur libellé, qui portent les options.
    const region = canvas.getByRole('combobox', { name: 'Région' });
    panel = await open(region, userEvent);
    await expect(within(panel).getAllByRole('group')).toHaveLength(2);
    await expect(labelsOf(optionsOf(within(panel).getByRole('group', { name: 'Bretagne' })))).toEqual(['Rennes', 'Brest']);
    await expect(labelsOf(optionsOf(within(panel).getByRole('group', { name: 'Pays de la Loire' })))).toEqual(['Nantes']);
    // La saisie filtre : un groupe sans ville correspondante disparaît.
    await userEvent.type(region, 'br');
    await waitFor(() => expect(labelsOf(optionsOf(panel))).toEqual(['Brest']));
    await expect(within(panel).getAllByRole('group')).toHaveLength(1);
    await userEvent.clear(region);
    await escape(region);
  },
});

/** Section « États » du catalogue : champ désactivé et option désactivée. Cliquer dans le champ pour afficher la liste. */
export const States = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Désactivé -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="inactif" disabled />
  <mat-autocomplete #inactif="matAutocomplete"></mat-autocomplete>
</mat-form-field>

<!-- Option désactivée -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="partiel" />
  <mat-autocomplete #partiel="matAutocomplete">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes" disabled>Nantes (indisponible)</mat-option>
  </mat-autocomplete>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: examples(
      example(
        'Désactivé',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput [matAutocomplete]="inactif" disabled />
           <mat-autocomplete #inactif="matAutocomplete"></mat-autocomplete>
         </mat-form-field>`,
      ),
      example(
        'Option désactivée',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput [matAutocomplete]="partiel" />
           <mat-autocomplete #partiel="matAutocomplete">
             <mat-option value="Rennes">Rennes</mat-option>
             <mat-option value="Nantes" disabled>Nantes (indisponible)</mat-option>
           </mat-autocomplete>
         </mat-form-field>`,
      ),
    ),
  }),
  play: async ({ canvas, userEvent }) => {
    const [disabled, partial] = canvas.getAllByRole('combobox', { name: 'Ville' });

    await expect(disabled).toHaveAttribute('disabled');
    await userEvent.click(disabled);
    await sleep(200);
    await expect(disabled).toHaveAttribute('aria-expanded', 'false');
    await expect(screen.queryByRole('listbox')).toBeNull();

    const panel = await open(partial, userEvent);
    const [rennes, nantes] = optionsOf(panel);
    await expect(rennes).toHaveAttribute('aria-disabled', 'false');
    await expect(nantes).toHaveAccessibleName('Nantes (indisponible)');
    await expect(nantes).toHaveAttribute('aria-disabled', 'true');
    // Clic natif : l'option désactivée refuse le pointeur, `userEvent.click` échouerait. Elle n'est pas choisie.
    nantes.click();
    await sleep(200);
    await expect(partial).toHaveValue('');
    await expect(partial).toHaveAttribute('aria-expanded', 'true');
    await escape(partial);
  },
});

const VILLES = [{ nom: 'Rennes' }, { nom: 'Nantes' }, { nom: 'Brest' }];
const afficher = (ville: { nom: string } | null): string => ville?.nom ?? '';

/**
 * Section « Comportements » du catalogue : valeurs objets (`displayWith`), première option active, sélection obligatoire,
 * largeur du panneau et panneau désactivé. Cliquer dans le champ pour afficher la liste.
 */
export const Behaviors = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Valeurs objets (displayWith). Dans le composant :
     villes = [{ nom: 'Rennes' }, { nom: 'Nantes' }, { nom: 'Brest' }];
     afficher = (ville: { nom: string } | null) => ville?.nom ?? ''; -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="objets" />
  <mat-autocomplete #objets="matAutocomplete" [displayWith]="afficher">
    @for (ville of villes; track ville.nom) {
      <mat-option [value]="ville">{{ ville.nom }}</mat-option>
    }
  </mat-autocomplete>
</mat-form-field>

<!-- Première option active -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="premiere" />
  <mat-autocomplete #premiere="matAutocomplete" autoActiveFirstOption>
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- Sélection obligatoire -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="obligatoire" />
  <mat-autocomplete #obligatoire="matAutocomplete" [requireSelection]="true">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- Largeur du panneau -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="large" />
  <mat-autocomplete #large="matAutocomplete" panelWidth="400px">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- Panneau désactivé -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="sansPanneau" [matAutocompleteDisabled]="true" />
  <mat-autocomplete #sansPanneau="matAutocomplete">
    <mat-option value="Rennes">Rennes</mat-option>
  </mat-autocomplete>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    props: { villes: VILLES, afficher },
    template: examples(
      example(
        'Valeurs objets (displayWith)',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput [matAutocomplete]="objets" />
           <mat-autocomplete #objets="matAutocomplete" [displayWith]="afficher">
             @for (ville of villes; track ville.nom) {
               <mat-option [value]="ville">{{ ville.nom }}</mat-option>
             }
           </mat-autocomplete>
         </mat-form-field>`,
      ),
      example(
        'Première option active',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput [matAutocomplete]="premiere" />
           <mat-autocomplete #premiere="matAutocomplete" autoActiveFirstOption>
             <mat-option value="Rennes">Rennes</mat-option>
             <mat-option value="Nantes">Nantes</mat-option>
           </mat-autocomplete>
         </mat-form-field>`,
      ),
      example(
        'Sélection obligatoire',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput [matAutocomplete]="obligatoire" />
           <mat-autocomplete #obligatoire="matAutocomplete" [requireSelection]="true">
             <mat-option value="Rennes">Rennes</mat-option>
             <mat-option value="Nantes">Nantes</mat-option>
           </mat-autocomplete>
         </mat-form-field>`,
      ),
      example(
        'Largeur du panneau',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput [matAutocomplete]="large" />
           <mat-autocomplete #large="matAutocomplete" panelWidth="400px">
             <mat-option value="Rennes">Rennes</mat-option>
             <mat-option value="Nantes">Nantes</mat-option>
           </mat-autocomplete>
         </mat-form-field>`,
      ),
      example(
        'Panneau désactivé',
        `<mat-form-field>
           <mat-label>Ville</mat-label>
           <input matInput [matAutocomplete]="sansPanneau" [matAutocompleteDisabled]="true" />
           <mat-autocomplete #sansPanneau="matAutocomplete">
             <mat-option value="Rennes">Rennes</mat-option>
           </mat-autocomplete>
         </mat-form-field>`,
      ),
    ),
  }),
  play: async ({ canvas, canvasElement, userEvent }) => {
    // Le champ sans panneau n'est plus un `combobox` : les quatre autres le restent.
    const comboboxes = canvas.getAllByRole('combobox', { name: 'Ville' });
    await expect(comboboxes).toHaveLength(4);
    const [objects, first, required, wide] = comboboxes;

    // Valeurs objets : le champ affiche le nom, pas l'objet.
    let panel = await open(objects, userEvent);
    await userEvent.click(within(panel).getByRole('option', { name: 'Nantes' }));
    await closed(objects);
    await expect(objects).toHaveValue('Nantes');
    objects.blur();

    // Première option active dès l'ouverture : Entrée la choisit.
    panel = await open(first, userEvent);
    await active(first, optionsOf(panel)[0]);
    press(first, 'Enter');
    await closed(first);
    await expect(first).toHaveValue('Rennes');
    first.blur();

    // Sélection obligatoire : un texte libre est effacé quand on quitte le champ, une option choisie reste.
    await open(required, userEvent);
    await userEvent.type(required, 'Quimper');
    await expect(required).toHaveValue('Quimper');
    await userEvent.click(canvasElement);
    await closed(required);
    await expect(required).toHaveValue('');
    panel = await open(required, userEvent);
    await userEvent.click(within(panel).getByRole('option', { name: 'Nantes' }));
    await closed(required);
    await expect(required).toHaveValue('Nantes');
    required.blur();

    // Largeur demandée, au lieu de la largeur du champ.
    panel = await open(wide, userEvent);
    if (window.innerWidth >= 400) {
      await expect(panel.offsetWidth).toBe(400);
    }
    await expect((wide.closest('mat-form-field') as HTMLElement).offsetWidth).toBeLessThan(400);
    await escape(wide);

    // Panneau désactivé : un champ de texte ordinaire.
    const plain = canvas.getByRole('textbox', { name: 'Ville' });
    for (const attribute of ['role', 'aria-expanded', 'aria-haspopup', 'aria-autocomplete']) {
      await expect(plain).not.toHaveAttribute(attribute);
    }
    await userEvent.click(plain);
    await sleep(200);
    await expect(screen.queryByRole('listbox')).toBeNull();
    plain.blur();
  },
});

/**
 * Le rendu sans classe (`default`) puis les 7 couleurs : la couleur ne se voit que panneau ouvert, un seul à la fois.
 * Cliquer dans le champ d'une ligne. La classe colore le fond du panneau (conteneur du rôle), le texte des options et
 * l'option sélectionnée (couleur pleine) ; le champ n'est pas coloré.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- default -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="auto" />
  <mat-autocomplete #auto="matAutocomplete">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- primary -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="autoPrimary" />
  <mat-autocomplete #autoPrimary="matAutocomplete" class="primary">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- secondary -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="autoSecondary" />
  <mat-autocomplete #autoSecondary="matAutocomplete" class="secondary">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- tertiary -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="autoTertiary" />
  <mat-autocomplete #autoTertiary="matAutocomplete" class="tertiary">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- error -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="autoError" />
  <mat-autocomplete #autoError="matAutocomplete" class="error">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- success -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="autoSuccess" />
  <mat-autocomplete #autoSuccess="matAutocomplete" class="success">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- info -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="autoInfo" />
  <mat-autocomplete #autoInfo="matAutocomplete" class="info">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>

<!-- warning -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput [matAutocomplete]="autoWarning" />
  <mat-autocomplete #autoWarning="matAutocomplete" class="warning">
    <mat-option value="Rennes">Rennes</mat-option>
    <mat-option value="Nantes">Nantes</mat-option>
    <mat-option value="Brest">Brest</mat-option>
  </mat-autocomplete>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: examples(
      ...COLOR_OPTIONS.map((color) => {
        const ref = color === 'default' ? 'auto' : `auto${color[0].toUpperCase()}${color.slice(1)}`;
        return example(
          color,
          `<mat-form-field>
             <mat-label>Ville</mat-label>
             <input matInput [matAutocomplete]="${ref}" />
             <mat-autocomplete #${ref}="matAutocomplete"${color === 'default' ? '' : ` class="${color}"`}>
               ${CITIES.map((city) => `<mat-option value="${city}">${city}</mat-option>`).join('')}
             </mat-autocomplete>
           </mat-form-field>`,
        );
      }),
    ),
  }),
  // Sous un thème du design system, les couleurs calculées sont comparées aux variables du thème ; sous une palette
  // Material, les classes sont sans effet : le fond reste celui du panneau sans classe.
  play: async ({ canvas, userEvent }) => {
    const inputs = canvas.getAllByRole('combobox', { name: 'Ville' });
    await expect(inputs).toHaveLength(COLOR_OPTIONS.length);
    const designSystem = estDesignSystem(document.documentElement.classList);
    let defaultBackground = '';
    for (const [index, color] of COLOR_OPTIONS.entries()) {
      const input = inputs[index];
      const panel = await open(input, userEvent);
      await expectColorClass(panel, color === 'default' ? undefined : color);
      const background = getComputedStyle(panel).backgroundColor;
      if (color === 'default') {
        defaultBackground = background;
        await expect(background).toBe(computedColor('var(--mat-sys-surface-container)'));
      } else if (designSystem) {
        const prefix = ['success', 'info', 'warning'].includes(color) ? '--app-color' : '--mat-sys';
        await expect(background).not.toBe(defaultBackground);
        await expect(background).toBe(computedColor(`var(${prefix}-${color}-container)`));
        await expect(getComputedStyle(optionsOf(panel)[0]).color).toBe(
          computedColor(`var(${prefix}-on-${color}-container)`),
        );
      } else {
        await expect(background).toBe(defaultBackground);
      }
      await escape(input);
    }
  },
});
