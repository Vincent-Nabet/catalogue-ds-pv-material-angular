import { moduleMetadata } from '@storybook/angular-vite';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { expect, waitFor } from 'storybook/test';
import preview from '../preview';

/**
 * Champ de saisie (`mat-form-field` + `matInput`) : mêmes exemples que la page `/composants/champ-saisie` du catalogue.
 * Couleur : classes globales `secondary`, `tertiary`, `error`, `success`, `info`, `warning` sur `mat-form-field`
 * (`src/styles/material-angular/form-field.scss`), sur les thèmes du design system uniquement ; `primary` est le défaut de
 * Material (aucune classe : contour neutre au repos, `primary` au focus). Une même classe colore les deux apparences :
 * `outline` (contour, libellé, curseur) et `fill` (fond, texte, libellé, indicateur du bas, curseur). L'état d'erreur
 * (`mat-error`) garde sa couleur d'erreur. Sous une palette Material (`azur`…), les classes n'ont aucun effet.
 * Les entrées `appearance`, `floatLabel`, `subscriptSizing`, `hideRequiredMarker` et `hintLabel` appartiennent à `MatFormField` ;
 * `matInput` ne porte que les attributs de saisie (`type`, `placeholder`, `required`…).
 * Un champ sans `mat-label` n'a pas de nom : il reçoit un `aria-label`.
 */
const meta = preview.meta({
  title: 'Formulaires/Champ de saisie',
  component: MatFormField,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [
        MatFormField,
        MatLabel,
        MatHint,
        MatError,
        MatPrefix,
        MatSuffix,
        MatInput,
        MatIcon,
        MatIconButton,
        CdkTextareaAutosize,
        ReactiveFormsModule,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatFormField.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: {
      include: [
        'appearance',
        'color',
        'type',
        'label',
        'placeholder',
        'value',
        'hint',
        'state',
        'required',
        'hideRequiredMarker',
        'floatLabel',
        'subscriptSizing',
      ],
    },
  },
});

const COLORS = ['primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const APPEARANCES = ['fill', 'outline'] as const;
const TYPES = ['text', 'password', 'number', 'email', 'search'] as const;
const STATES = ['enabled', 'disabled', 'disabled (focusable)', 'readonly'] as const;
const FLOAT_LABELS = ['auto', 'always'] as const;
const SUBSCRIPT_SIZINGS = ['fixed', 'dynamic'] as const;

interface PlaygroundArgs {
  appearance: (typeof APPEARANCES)[number];
  color: (typeof COLORS)[number];
  type: (typeof TYPES)[number];
  label: string;
  placeholder: string;
  value: string;
  hint: string;
  state: (typeof STATES)[number];
  required: boolean;
  hideRequiredMarker: boolean;
  floatLabel: (typeof FLOAT_LABELS)[number];
  subscriptSizing: (typeof SUBSCRIPT_SIZINGS)[number];
}

const DEFAULT_ARIA_LABEL = 'Champ de saisie';

/**
 * Échappe le texte pour un gabarit Angular (HTML, interpolation et blocs de contrôle).
 * Angular décode les entités avant de chercher les interpolations : une suite d'accolades ouvrantes
 * (`{{`) doit donc être écrite comme une chaîne interpolée, pas en `&#123;&#123;`.
 */
function escapeTemplate(text: string): string {
  return text.replace(/\{{2,}|[&<>"{}@]/g, (match) => {
    switch (match) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case '{':
        return '&#123;';
      case '}':
        return '&#125;';
      case '@':
        return '&#64;';
      default:
        return `{{ '${match}' }}`;
    }
  });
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

/** Valeur d'une liste blanche ; hors liste (ou absente) : la valeur par défaut. */
function oneOf<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  return list.find((candidate) => candidate === value) ?? fallback;
}

/**
 * HTML du champ, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * Seuls les attributs qui s'écartent du défaut de Material sont écrits (hors `appearance`, toujours écrit) ; `primary` n'écrit
 * aucune classe ; sans libellé, l'`input` reçoit un `aria-label` (le placeholder s'il existe).
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const appearance = oneOf(APPEARANCES, args.appearance, 'fill');
  const color = oneOf(COLORS, args.color, 'primary');
  const type = oneOf(TYPES, args.type, 'text');
  const state = oneOf(STATES, args.state, 'enabled');
  const label = typeof args.label === 'string' ? args.label.trim() : '';
  const placeholder = typeof args.placeholder === 'string' ? args.placeholder : '';
  const value = typeof args.value === 'string' ? args.value : '';
  const hint = typeof args.hint === 'string' ? args.hint.trim() : '';

  const fieldAttributes = [
    `appearance="${appearance}"`,
    color === 'primary' ? '' : `class="${color}"`,
    oneOf(FLOAT_LABELS, args.floatLabel, 'auto') === 'always' ? 'floatLabel="always"' : '',
    oneOf(SUBSCRIPT_SIZINGS, args.subscriptSizing, 'fixed') === 'dynamic' ? 'subscriptSizing="dynamic"' : '',
    args.hideRequiredMarker ? '[hideRequiredMarker]="true"' : '',
  ].filter(Boolean);
  const inputAttributes = [
    'matInput',
    type === 'text' ? '' : `type="${type}"`,
    placeholder ? `placeholder="${escapeAttribute(placeholder)}"` : '',
    value ? `value="${escapeAttribute(value)}"` : '',
    args.required ? 'required' : '',
    state === 'disabled' ? 'disabled' : state === 'disabled (focusable)' ? '[disabledInteractive]="true" disabled' : state === 'readonly' ? 'readonly' : '',
    label ? '' : `aria-label="${escapeAttribute(placeholder.trim() || DEFAULT_ARIA_LABEL)}"`,
  ].filter(Boolean);

  return [
    `<mat-form-field ${fieldAttributes.join(' ')}>`,
    label ? `  <mat-label>${escapeTemplate(label)}</mat-label>` : '',
    `  <input ${inputAttributes.join(' ')} />`,
    hint ? `  <mat-hint>${escapeTemplate(hint)}</mat-hint>` : '',
    '</mat-form-field>',
  ]
    .filter(Boolean)
    .join('\n');
}

/** Largeur et grille de démonstration : mise en page autour des exemples, jamais sur un composant. */
const GRID = 'display: grid; grid-template-columns: repeat(2, 280px); gap: 8px 24px';

/** Un exemple : son libellé au-dessus du champ (le `div` en grille étire le champ à la largeur de la colonne). */
function cell(label: string, html: string): string {
  return `<div style="display: grid"><span>${label}</span>${html}</div>`;
}

/**
 * Tous les réglages courants en contrôles. Le code d'intégration s'affiche sous l'aperçu, sur la page Docs.
 * Les états survol et focus ne peuvent pas être forcés par Storybook : survoler le champ ou tabuler jusqu'à lui.
 * `hideRequiredMarker` ne se voit qu'avec `required` et un libellé.
 */
export const Playground = meta.story({
  args: {
    appearance: 'fill',
    color: 'primary',
    type: 'text',
    label: 'Nom',
    placeholder: '',
    value: '',
    hint: '',
    state: 'enabled',
    required: false,
    hideRequiredMarker: false,
    floatLabel: 'auto',
    subscriptSizing: 'fixed',
  } as PlaygroundArgs,
  argTypes: {
    appearance: { control: 'inline-radio', options: APPEARANCES, description: 'Apparence : fill (rempli) ou outline (contour)', table: { category: '' } },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur : contour en outline, fond en fill (primary : aucune)', table: { category: '' } },
    type: { control: 'select', options: TYPES, description: 'Type de saisie (text : aucun attribut)', table: { category: '' } },
    label: { control: 'text', description: 'Texte du mat-label (vide : champ sans libellé, nommé par aria-label)', table: { category: '' } },
    placeholder: { control: 'text', description: 'Texte d’aide dans le champ vide', table: { category: '' } },
    value: { control: 'text', description: 'Valeur initiale', table: { category: '' } },
    hint: { control: 'text', description: 'Texte du mat-hint (vide : aucun indice)', table: { category: '' } },
    state: { control: 'select', options: STATES, description: 'disabled, disabled avec disabledInteractive, ou readonly' },
    required: { control: 'boolean', description: 'Obligatoire : astérisque dans le libellé et aria-required', table: { category: '' } },
    hideRequiredMarker: { control: 'boolean', description: 'Masque l’astérisque d’un champ obligatoire', table: { category: '' } },
    floatLabel: { control: 'inline-radio', options: FLOAT_LABELS, description: 'always : libellé toujours flottant (auto : aucun attribut)', table: { category: '' } },
    subscriptSizing: { control: 'inline-radio', options: SUBSCRIPT_SIZINGS, description: 'dynamic : pas d’espace réservé sous le champ (fixed : aucun attribut)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundHtml(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => ({ template: `<div style="width: 280px">${playgroundHtml(args as unknown as Partial<PlaygroundArgs>)}</div>` }),
});

/** Section « Apparences » du catalogue : rempli et contour. */
export const Appearances = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Rempli -->
<mat-form-field appearance="fill">
  <mat-label>Nom</mat-label>
  <input matInput />
</mat-form-field>

<!-- Contour -->
<mat-form-field appearance="outline">
  <mat-label>Nom</mat-label>
  <input matInput />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${cell(
          'Rempli',
          `<mat-form-field appearance="fill">
            <mat-label>Nom</mat-label>
            <input matInput />
          </mat-form-field>`,
        )}
        ${cell(
          'Contour',
          `<mat-form-field appearance="outline">
            <mat-label>Nom</mat-label>
            <input matInput />
          </mat-form-field>`,
        )}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const fields = canvas.getAllByRole('textbox', { name: 'Nom' });
    await expect(fields).toHaveLength(2);
    await userEvent.type(fields[0], 'Dupont');
    await expect(fields[0]).toHaveValue('Dupont');
    await expect(fields[1]).toHaveValue('');
  },
});

/** Section « Contenu » du catalogue : indice, icônes, zone de texte, valeur initiale et compteur de caractères. */
export const Content = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Avec indice -->
<mat-form-field>
  <mat-label>E-mail</mat-label>
  <input matInput type="email" />
  <mat-hint>Format : nom&#64;domaine.fr</mat-hint>
</mat-form-field>

<!-- Avec icônes -->
<mat-form-field>
  <mat-label>Recherche</mat-label>
  <mat-icon matPrefix>search</mat-icon>
  <input matInput />
  <mat-icon matSuffix>close</mat-icon>
</mat-form-field>

<!-- Zone de texte -->
<mat-form-field>
  <mat-label>Commentaire</mat-label>
  <textarea matInput rows="3"></textarea>
</mat-form-field>

<!-- Avec valeur -->
<mat-form-field>
  <mat-label>Ville</mat-label>
  <input matInput value="Rennes" />
</mat-form-field>

<!-- Compteur de caractères -->
<mat-form-field>
  <mat-label>Pseudo</mat-label>
  <input matInput maxlength="20" #pseudo />
  <mat-hint align="end">{{ pseudo.value.length }} / 20</mat-hint>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${cell(
          'Avec indice',
          `<mat-form-field>
            <mat-label>E-mail</mat-label>
            <input matInput type="email" />
            <mat-hint>Format : nom&#64;domaine.fr</mat-hint>
          </mat-form-field>`,
        )}
        ${cell(
          'Avec icônes',
          `<mat-form-field>
            <mat-label>Recherche</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput />
            <mat-icon matSuffix>close</mat-icon>
          </mat-form-field>`,
        )}
        ${cell(
          'Zone de texte',
          `<mat-form-field>
            <mat-label>Commentaire</mat-label>
            <textarea matInput rows="3"></textarea>
          </mat-form-field>`,
        )}
        ${cell(
          'Avec valeur',
          `<mat-form-field>
            <mat-label>Ville</mat-label>
            <input matInput value="Rennes" />
          </mat-form-field>`,
        )}
        ${cell(
          'Compteur de caractères',
          `<mat-form-field>
            <mat-label>Pseudo</mat-label>
            <input matInput maxlength="20" #pseudo />
            <mat-hint align="end">{{ pseudo.value.length }} / 20</mat-hint>
          </mat-form-field>`,
        )}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const email = canvas.getByRole('textbox', { name: 'E-mail' });
    // L'indice est référencé par aria-describedby du champ.
    const hint = canvas.getByText('Format : nom@domaine.fr');
    await expect(email).toHaveAttribute('aria-describedby', expect.stringContaining(hint.id));
    await expect(email).toHaveAccessibleDescription('Format : nom@domaine.fr');

    await expect(canvas.getByRole('textbox', { name: 'Recherche' })).toBeVisible();
    await expect(canvas.getByRole('textbox', { name: 'Commentaire' }).tagName).toBe('TEXTAREA');
    await expect(canvas.getByRole('textbox', { name: 'Ville' })).toHaveValue('Rennes');

    const pseudo = canvas.getByRole('textbox', { name: 'Pseudo' });
    await expect(canvas.getByText('0 / 20')).toBeVisible();
    await userEvent.type(pseudo, 'abc');
    await expect(pseudo).toHaveValue('abc');
    await waitFor(() => expect(canvas.getByText('3 / 20')).toBeVisible());
  },
});

/** Section « États » du catalogue : désactivé, lecture seule et avec erreur (contrôle réactif obligatoire, marqué « touché »). */
export const States = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Désactivé -->
<mat-form-field>
  <mat-label>Nom</mat-label>
  <input matInput value="Désactivé" disabled />
</mat-form-field>

<!-- Lecture seule -->
<mat-form-field>
  <mat-label>Identifiant</mat-label>
  <input matInput value="A-1042" readonly />
</mat-form-field>

<!-- Avec erreur : nom est un FormControl obligatoire, marqué « touché » -->
<mat-form-field>
  <mat-label>Nom</mat-label>
  <input matInput [formControl]="nom" />
  <mat-error>Le nom est obligatoire.</mat-error>
</mat-form-field>`,
      },
    },
  },
  render: () => {
    // Même contrôle que la page du catalogue : obligatoire, vide et touché, donc en erreur dès l'affichage.
    const nom = new FormControl('', { nonNullable: true, validators: Validators.required });
    nom.markAsTouched();
    return {
      props: { nom },
      template: `
        <div style="${GRID}">
          ${cell(
            'Désactivé',
            `<mat-form-field>
              <mat-label>Nom</mat-label>
              <input matInput value="Désactivé" disabled />
            </mat-form-field>`,
          )}
          ${cell(
            'Lecture seule',
            `<mat-form-field>
              <mat-label>Identifiant</mat-label>
              <input matInput value="A-1042" readonly />
            </mat-form-field>`,
          )}
          ${cell(
            'Avec erreur',
            `<mat-form-field>
              <mat-label>Nom</mat-label>
              <input matInput [formControl]="nom" />
              <mat-error>Le nom est obligatoire.</mat-error>
            </mat-form-field>`,
          )}
        </div>
      `,
    };
  },
  play: async ({ canvas, userEvent }) => {
    const [disabled, invalid] = canvas.getAllByRole('textbox', { name: 'Nom' });
    const readonly = canvas.getByRole('textbox', { name: 'Identifiant' });

    // Désactivé : attribut disabled, hors de l'ordre de tabulation, aucune saisie.
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveValue('Désactivé');
    await userEvent.type(disabled, 'x');
    await expect(disabled).toHaveValue('Désactivé');
    await userEvent.tab();
    await expect(disabled).not.toHaveFocus();

    // Lecture seule : premier champ focalisable (readonly), la saisie ne change pas la valeur.
    await expect(readonly).toHaveAttribute('readonly');
    await expect(readonly).toHaveFocus();
    await userEvent.keyboard('x');
    await expect(readonly).toHaveValue('A-1042');

    // Erreur : message visible et référencé par aria-describedby. Material ne pose pas aria-invalid sur un champ obligatoire
    // encore vide (il le fait dès qu'une valeur invalide est saisie) : le champ est annoncé comme obligatoire.
    await expect(invalid).toHaveAttribute('aria-required', 'true');
    const message = canvas.getByText('Le nom est obligatoire.');
    await expect(message).toBeVisible();
    await expect(invalid).toHaveAttribute('aria-describedby', expect.stringContaining(message.id));
  },
});

/** Section « Types de saisie » du catalogue : mot de passe, nombre, e-mail, recherche, liste native et zone de texte auto-ajustable. */
export const Types = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Mot de passe -->
<mat-form-field>
  <mat-label>Mot de passe</mat-label>
  <input matInput type="password" value="secret123" />
</mat-form-field>

<!-- Nombre -->
<mat-form-field>
  <mat-label>Quantité</mat-label>
  <input matInput type="number" min="0" max="10" value="3" />
</mat-form-field>

<!-- E-mail -->
<mat-form-field>
  <mat-label>E-mail</mat-label>
  <input matInput type="email" placeholder="nom&#64;domaine.fr" />
</mat-form-field>

<!-- Recherche -->
<mat-form-field>
  <mat-label>Recherche</mat-label>
  <input matInput type="search" />
</mat-form-field>

<!-- Liste native -->
<mat-form-field>
  <mat-label>Pays</mat-label>
  <select matNativeControl>
    <option value="fr">France</option>
    <option value="be">Belgique</option>
  </select>
</mat-form-field>

<!-- Zone de texte auto-ajustable -->
<mat-form-field>
  <mat-label>Commentaire</mat-label>
  <textarea matInput cdkTextareaAutosize cdkAutosizeMinRows="2" cdkAutosizeMaxRows="5"></textarea>
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${cell(
          'Mot de passe',
          `<mat-form-field>
            <mat-label>Mot de passe</mat-label>
            <input matInput type="password" value="secret123" />
          </mat-form-field>`,
        )}
        ${cell(
          'Nombre',
          `<mat-form-field>
            <mat-label>Quantité</mat-label>
            <input matInput type="number" min="0" max="10" value="3" />
          </mat-form-field>`,
        )}
        ${cell(
          'E-mail',
          `<mat-form-field>
            <mat-label>E-mail</mat-label>
            <input matInput type="email" placeholder="nom&#64;domaine.fr" />
          </mat-form-field>`,
        )}
        ${cell(
          'Recherche',
          `<mat-form-field>
            <mat-label>Recherche</mat-label>
            <input matInput type="search" />
          </mat-form-field>`,
        )}
        ${cell(
          'Liste native',
          `<mat-form-field>
            <mat-label>Pays</mat-label>
            <select matNativeControl>
              <option value="fr">France</option>
              <option value="be">Belgique</option>
            </select>
          </mat-form-field>`,
        )}
        ${cell(
          'Zone de texte auto-ajustable',
          `<mat-form-field>
            <mat-label>Commentaire</mat-label>
            <textarea matInput cdkTextareaAutosize cdkAutosizeMinRows="2" cdkAutosizeMaxRows="5"></textarea>
          </mat-form-field>`,
        )}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Un champ de mot de passe n'a pas de rôle ARIA : on le trouve par son libellé.
    const password = canvas.getByLabelText('Mot de passe');
    await expect(password).toHaveAttribute('type', 'password');
    await expect(password).toHaveValue('secret123');

    const quantity = canvas.getByRole('spinbutton', { name: 'Quantité' });
    await expect(quantity).toHaveAttribute('min', '0');
    await expect(quantity).toHaveAttribute('max', '10');
    await expect(quantity).toHaveValue(3);

    const email = canvas.getByRole('textbox', { name: 'E-mail' });
    await expect(email).toHaveAttribute('placeholder', 'nom@domaine.fr');
    await expect(canvas.getByRole('searchbox', { name: 'Recherche' })).toBeVisible();

    const country = canvas.getByRole('combobox', { name: 'Pays' });
    await expect(country).toHaveValue('fr');
    await userEvent.selectOptions(country, 'Belgique');
    await expect(country).toHaveValue('be');

    const comment = canvas.getByRole('textbox', { name: 'Commentaire' });
    await userEvent.type(comment, 'Une ligne');
    await expect(comment).toHaveValue('Une ligne');
  },
});

/** Section « Libellé et présentation compacte » du catalogue : placeholder seul, libellé flottant, sous-champ fixe puis dynamique. */
export const Labels = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Placeholder seul (sans libellé) : le champ est nommé par aria-label -->
<mat-form-field>
  <input matInput placeholder="Rechercher…" aria-label="Rechercher" />
</mat-form-field>

<!-- Libellé toujours flottant -->
<mat-form-field floatLabel="always">
  <mat-label>Nom</mat-label>
  <input matInput placeholder="Dupont" />
</mat-form-field>

<!-- Sous-champ fixe (défaut) -->
<mat-form-field subscriptSizing="fixed">
  <mat-label>Nom</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field subscriptSizing="fixed">
  <mat-label>Prénom</mat-label>
  <input matInput />
</mat-form-field>

<!-- Sous-champ dynamique (compact) -->
<mat-form-field subscriptSizing="dynamic">
  <mat-label>Nom</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field subscriptSizing="dynamic">
  <mat-label>Prénom</mat-label>
  <input matInput />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${cell(
          'Placeholder seul (sans libellé)',
          `<mat-form-field>
            <input matInput placeholder="Rechercher…" aria-label="Rechercher" />
          </mat-form-field>`,
        )}
        ${cell(
          'Libellé toujours flottant',
          `<mat-form-field floatLabel="always">
            <mat-label>Nom</mat-label>
            <input matInput placeholder="Dupont" />
          </mat-form-field>`,
        )}
        ${cell(
          'Sous-champ fixe (défaut)',
          `<mat-form-field subscriptSizing="fixed">
            <mat-label>Nom</mat-label>
            <input matInput />
          </mat-form-field>
          <mat-form-field subscriptSizing="fixed">
            <mat-label>Prénom</mat-label>
            <input matInput />
          </mat-form-field>`,
        )}
        ${cell(
          'Sous-champ dynamique (compact)',
          `<mat-form-field subscriptSizing="dynamic">
            <mat-label>Nom</mat-label>
            <input matInput />
          </mat-form-field>
          <mat-form-field subscriptSizing="dynamic">
            <mat-label>Prénom</mat-label>
            <input matInput />
          </mat-form-field>`,
        )}
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    // Sans mat-label, le nom accessible vient de aria-label.
    const placeholderOnly = canvas.getByRole('textbox', { name: 'Rechercher' });
    await expect(placeholderOnly).toHaveAttribute('placeholder', 'Rechercher…');

    const names = canvas.getAllByRole('textbox', { name: 'Nom' });
    await expect(names).toHaveLength(3);
    await expect(names[0]).toHaveAttribute('placeholder', 'Dupont');
    await expect(canvas.getAllByRole('textbox', { name: 'Prénom' })).toHaveLength(2);

    // Le sous-champ fixe réserve l'espace de l'indice ; le dynamique n'en réserve aucun.
    const height = (input: HTMLElement) => input.closest('mat-form-field')?.getBoundingClientRect().height ?? 0;
    await expect(height(names[1])).toBeGreaterThan(height(names[2]));
  },
});

/** Section « Contenu complémentaire » du catalogue : obligatoire, préfixe et suffixe texte, bouton d'effacement, indices, désactivé focalisable. */
export const Extras = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<!-- Obligatoire -->
<mat-form-field>
  <mat-label>Nom</mat-label>
  <input matInput required />
</mat-form-field>

<!-- Obligatoire sans astérisque -->
<mat-form-field [hideRequiredMarker]="true">
  <mat-label>Nom</mat-label>
  <input matInput required />
</mat-form-field>

<!-- Préfixe et suffixe texte -->
<mat-form-field>
  <mat-label>Montant</mat-label>
  <span matTextPrefix>€&nbsp;</span>
  <input matInput type="number" value="12" />
  <span matTextSuffix>,00</span>
</mat-form-field>

<!-- Bouton d’effacement -->
<mat-form-field>
  <mat-label>Recherche</mat-label>
  <input matInput value="Angular" />
  <button matIconButton matSuffix aria-label="Effacer"><mat-icon>close</mat-icon></button>
</mat-form-field>

<!-- Indices début et fin -->
<mat-form-field>
  <mat-label>Description</mat-label>
  <input matInput maxlength="40" />
  <mat-hint>Texte court</mat-hint>
  <mat-hint align="end">0 / 40</mat-hint>
</mat-form-field>

<!-- Indice via hintLabel -->
<mat-form-field hintLabel="Indice via hintLabel">
  <mat-label>Nom</mat-label>
  <input matInput />
</mat-form-field>

<!-- Désactivé mais focalisable -->
<mat-form-field>
  <mat-label>Nom</mat-label>
  <input matInput value="Désactivé" [disabledInteractive]="true" disabled />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${cell(
          'Obligatoire',
          `<mat-form-field>
            <mat-label>Nom</mat-label>
            <input matInput required />
          </mat-form-field>`,
        )}
        ${cell(
          'Obligatoire sans astérisque',
          `<mat-form-field [hideRequiredMarker]="true">
            <mat-label>Nom</mat-label>
            <input matInput required />
          </mat-form-field>`,
        )}
        ${cell(
          'Préfixe et suffixe texte',
          `<mat-form-field>
            <mat-label>Montant</mat-label>
            <span matTextPrefix>€&nbsp;</span>
            <input matInput type="number" value="12" />
            <span matTextSuffix>,00</span>
          </mat-form-field>`,
        )}
        ${cell(
          'Bouton d’effacement',
          `<mat-form-field>
            <mat-label>Recherche</mat-label>
            <input matInput value="Angular" />
            <button matIconButton matSuffix aria-label="Effacer"><mat-icon>close</mat-icon></button>
          </mat-form-field>`,
        )}
        ${cell(
          'Indices début et fin',
          `<mat-form-field>
            <mat-label>Description</mat-label>
            <input matInput maxlength="40" />
            <mat-hint>Texte court</mat-hint>
            <mat-hint align="end">0 / 40</mat-hint>
          </mat-form-field>`,
        )}
        ${cell(
          'Indice via hintLabel',
          `<mat-form-field hintLabel="Indice via hintLabel">
            <mat-label>Nom</mat-label>
            <input matInput />
          </mat-form-field>`,
        )}
        ${cell(
          'Désactivé mais focalisable',
          `<mat-form-field>
            <mat-label>Nom</mat-label>
            <input matInput value="Désactivé" [disabledInteractive]="true" disabled />
          </mat-form-field>`,
        )}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    // Quatre champs nommés « Nom » : obligatoire, sans astérisque, avec hintLabel, désactivé focalisable (ordre de la page).
    const [required, withoutMarker, withHintLabel, inactive] = canvas.getAllByRole('textbox', { name: /^Nom/ });
    await expect(required).toHaveAttribute('aria-required', 'true');
    await expect(withoutMarker).toHaveAttribute('aria-required', 'true');
    await expect(withHintLabel).toHaveAttribute('aria-required', 'false');
    await expect(withHintLabel).toHaveAccessibleDescription('Indice via hintLabel');

    await expect(canvas.getByRole('spinbutton', { name: 'Montant' })).toHaveValue(12);
    await expect(canvas.getByRole('button', { name: 'Effacer' })).toBeVisible();
    await expect(canvas.getByText('Texte court')).toBeVisible();
    await expect(canvas.getByText('0 / 40')).toBeVisible();

    // Désactivé focalisable : aria-disabled sans attribut disabled, reçoit le focus au Tab, aucune saisie.
    await expect(inactive).toHaveAttribute('aria-disabled', 'true');
    await expect(inactive).not.toHaveAttribute('disabled');
    inactive.focus();
    await userEvent.keyboard('x');
    await expect(inactive).toHaveValue('Désactivé');
    await expect(inactive).toHaveFocus();
  },
});

/**
 * Les 7 couleurs, avec un champ en contour et un champ rempli par ligne : la première ligne (primary) n'a aucune classe.
 * Contour, libellé et curseur en outline ; fond, texte, libellé, indicateur du bas et curseur en fill.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- primary : aucune classe -->
<mat-form-field appearance="outline">
  <mat-label>primary</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field appearance="fill">
  <mat-label>primary</mat-label>
  <input matInput />
</mat-form-field>

<!-- secondary -->
<mat-form-field appearance="outline" class="secondary">
  <mat-label>secondary</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field appearance="fill" class="secondary">
  <mat-label>secondary</mat-label>
  <input matInput />
</mat-form-field>

<!-- tertiary -->
<mat-form-field appearance="outline" class="tertiary">
  <mat-label>tertiary</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field appearance="fill" class="tertiary">
  <mat-label>tertiary</mat-label>
  <input matInput />
</mat-form-field>

<!-- error -->
<mat-form-field appearance="outline" class="error">
  <mat-label>error</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field appearance="fill" class="error">
  <mat-label>error</mat-label>
  <input matInput />
</mat-form-field>

<!-- success -->
<mat-form-field appearance="outline" class="success">
  <mat-label>success</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field appearance="fill" class="success">
  <mat-label>success</mat-label>
  <input matInput />
</mat-form-field>

<!-- info -->
<mat-form-field appearance="outline" class="info">
  <mat-label>info</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field appearance="fill" class="info">
  <mat-label>info</mat-label>
  <input matInput />
</mat-form-field>

<!-- warning -->
<mat-form-field appearance="outline" class="warning">
  <mat-label>warning</mat-label>
  <input matInput />
</mat-form-field>
<mat-form-field appearance="fill" class="warning">
  <mat-label>warning</mat-label>
  <input matInput />
</mat-form-field>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="${GRID}">
        ${COLORS.map((color) =>
          (['outline', 'fill'] as const)
            .map(
              (appearance) => `<mat-form-field appearance="${appearance}"${color === 'primary' ? '' : ` class="${color}"`}>
                <mat-label>${color}</mat-label>
                <input matInput />
              </mat-form-field>`,
            )
            .join(''),
        ).join('')}
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('textbox')).toHaveLength(14);
    // Un champ en contour et un champ rempli par couleur, nommés d'après elle.
    for (const color of COLORS) {
      await expect(canvas.getAllByRole('textbox', { name: color })).toHaveLength(2);
    }
  },
});
