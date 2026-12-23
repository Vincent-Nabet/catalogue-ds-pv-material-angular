import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import {
  MatCard,
  MatCardActions,
  MatCardAvatar,
  MatCardContent,
  MatCardFooter,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { expect, userEvent } from 'storybook/test';
import preview from '../preview';

/**
 * Carte (`mat-card`) : mêmes exemples que la page `/composants/carte` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/card.scss`), sur `mat-card`, thèmes du design system uniquement. Le défaut de Material est
 * neutre (fond `surface-container-highest` en `filled`, `surface-container-low` en `raised`, `surface` en `outlined`) : il reste
 * sans classe (valeur `default` du contrôle). La classe colore le fond de l'apparence `filled`, le sous-titre et le texte de la
 * carte ; `raised` et `outlined` gardent leur fond neutre, seul leur texte prend la couleur. Sous une palette Material (`azur`…),
 * la carte garde le rendu du thème.
 * `mat-card` ne pose ni `role` ni attribut ARIA : les tests s'appuient sur les textes et sur les contrôles qu'elle contient.
 * Les cartes prennent toute la largeur de leur conteneur (360 px dans les exemples, comme la colonne de la page).
 */
const meta = preview.meta({
  title: 'Mise en page/Carte',
  component: MatCard,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [
        MatCard,
        MatCardHeader,
        MatCardTitle,
        MatCardSubtitle,
        MatCardContent,
        MatCardActions,
        MatCardFooter,
        MatCardAvatar,
        MatButton,
        MatIcon,
        MatProgressBar,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatCard.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['appearance', 'color', 'title', 'subtitle', 'content', 'avatar', 'actions', 'actionsAlign', 'footer'] },
  },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const APPEARANCES = ['raised', 'outlined', 'filled'] as const;
const ALIGNMENTS = ['start', 'end'] as const;

const DEFAULT_TITLE = 'Titre';
const DEFAULT_SUBTITLE = 'Sous-titre';
const DEFAULT_CONTENT = 'Contenu de la carte.';

interface PlaygroundArgs {
  appearance: (typeof APPEARANCES)[number];
  color: (typeof COLORS)[number];
  title: string;
  subtitle: string;
  content: string;
  avatar: boolean;
  actions: boolean;
  actionsAlign: (typeof ALIGNMENTS)[number];
  footer: boolean;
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

/**
 * HTML de la carte, sur plusieurs lignes : sert au rendu et au code d'intégration de la page Docs. Un arg absent vaut son défaut.
 * `default` n'écrit aucune classe ; l'en-tête n'est écrit que si le titre, le sous-titre ou l'avatar est renseigné ; un titre ou
 * un sous-titre vide n'écrit pas son élément ; `align` n'est écrit que pour `end`.
 */
function playgroundHtml(args: Partial<PlaygroundArgs>): string {
  const { appearance, color, title, subtitle, content, avatar, actions, actionsAlign, footer } = args;
  const known = APPEARANCES.find((candidate) => candidate === appearance) ?? 'raised';
  const titleText = escapeText((typeof title === 'string' ? title : DEFAULT_TITLE).trim());
  const subtitleText = escapeText((typeof subtitle === 'string' ? subtitle : DEFAULT_SUBTITLE).trim());
  const contentText = escapeText((typeof content === 'string' ? content : DEFAULT_CONTENT).trim());
  const attributes = [`appearance="${known}"`, COLORS.some((candidate) => candidate === color) && color !== 'default' ? `class="${color}"` : ''].filter(Boolean);
  const header = [
    avatar === true ? '    <mat-icon matCardAvatar>account_circle</mat-icon>' : '',
    titleText ? `    <mat-card-title>${titleText}</mat-card-title>` : '',
    subtitleText ? `    <mat-card-subtitle>${subtitleText}</mat-card-subtitle>` : '',
  ].filter(Boolean);
  const lines = [
    header.length > 0 ? `  <mat-card-header>\n${header.join('\n')}\n  </mat-card-header>` : '',
    contentText ? `  <mat-card-content>${contentText}</mat-card-content>` : '',
    actions === true
      ? `  <mat-card-actions${actionsAlign === 'end' ? ' align="end"' : ''}>\n    <button matButton>Annuler</button>\n    <button matButton="filled">Valider</button>\n  </mat-card-actions>`
      : '',
    footer === true
      ? '  <mat-card-footer>\n    <mat-progress-bar mode="determinate" value="60" aria-label="Progression" />\n  </mat-card-footer>'
      : '',
  ].filter(Boolean);
  return `<mat-card ${attributes.join(' ')}>${lines.length > 0 ? `\n${lines.join('\n')}\n` : ''}</mat-card>`;
}

/**
 * Apparence, couleur, textes et blocs optionnels (avatar, actions, pied de carte) en contrôles ; le code d'intégration s'affiche
 * sous l'aperçu, sur la page Docs. La couleur ne se voit qu'avec `appearance` = `filled` (fond) ; sur les autres apparences, elle ne
 * change que le texte. Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: {
    appearance: 'raised',
    color: 'default',
    title: DEFAULT_TITLE,
    subtitle: DEFAULT_SUBTITLE,
    content: DEFAULT_CONTENT,
    avatar: false,
    actions: false,
    actionsAlign: 'start',
    footer: false,
  } as PlaygroundArgs,
  argTypes: {
    appearance: { control: 'inline-radio', options: APPEARANCES, description: 'Apparence : raised (défaut), outlined ou filled', table: { category: '' } },
    color: {
      control: 'select',
      options: COLORS,
      description: 'Classe de couleur (default : aucune) ; le fond ne change qu’en filled',
      table: { category: '' },
    },
    title: { control: 'text', description: 'Titre (mat-card-title) ; vide : pas de titre' },
    subtitle: { control: 'text', description: 'Sous-titre (mat-card-subtitle) ; vide : pas de sous-titre' },
    content: { control: 'text', description: 'Texte de mat-card-content ; vide : pas de contenu' },
    avatar: { control: 'boolean', description: 'Ajoute une icône matCardAvatar dans l’en-tête' },
    actions: { control: 'boolean', description: 'Ajoute mat-card-actions avec les boutons Annuler et Valider' },
    actionsAlign: {
      control: 'inline-radio',
      options: ALIGNMENTS,
      description: 'Alignement de mat-card-actions : start (défaut) ou end',
      if: { arg: 'actions', truthy: true },
    },
    footer: { control: 'boolean', description: 'Ajoute mat-card-footer avec une barre de progression à 60 %' },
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

/** Section « Apparences » du catalogue : relevée (`raised`, défaut), contour (`outlined`) et remplie (`filled`). */
export const Appearances = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-card appearance="raised">
  <mat-card-header>
    <mat-card-title>Titre</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="outlined">
  <mat-card-header>
    <mat-card-title>Titre</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled">
  <mat-card-header>
    <mat-card-title>Titre</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Relevée</span>
          <mat-card appearance="raised">
            <mat-card-header>
              <mat-card-title>Titre</mat-card-title>
              <mat-card-subtitle>Sous-titre</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>Contenu de la carte.</mat-card-content>
          </mat-card>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Contour</span>
          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-card-title>Titre</mat-card-title>
              <mat-card-subtitle>Sous-titre</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>Contenu de la carte.</mat-card-content>
          </mat-card>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Remplie</span>
          <mat-card appearance="filled">
            <mat-card-header>
              <mat-card-title>Titre</mat-card-title>
              <mat-card-subtitle>Sous-titre</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>Contenu de la carte.</mat-card-content>
          </mat-card>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Titre')).toHaveLength(3);
    await expect(canvas.getAllByText('Sous-titre')).toHaveLength(3);
    await expect(canvas.getAllByText('Contenu de la carte.')).toHaveLength(3);
    // Aucun rôle ni attribut ARIA sur la carte : les trois apparences se lisent au rendu (fond, contour).
    const [raised, outlined, filled] = canvas.getAllByText('Titre').map((title) => {
      const card = title.closest('mat-card');
      if (!card) throw new Error('Aucun mat-card autour du titre');
      return getComputedStyle(card);
    });
    await expect(raised.borderTopWidth).toBe('0px');
    await expect(outlined.borderTopWidth).toBe('1px');
    await expect(filled.borderTopWidth).toBe('0px');
    await expect(new Set([raised.backgroundColor, outlined.backgroundColor, filled.backgroundColor]).size).toBe(3);
  },
});

/** Section « Contenu » du catalogue : avec actions (Annuler, Valider) et avec avatar. */
export const Content = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-card appearance="outlined">
  <mat-card-header>
    <mat-card-title>Titre</mat-card-title>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
  <mat-card-actions>
    <button matButton>Annuler</button>
    <button matButton="filled">Valider</button>
  </mat-card-actions>
</mat-card>
<mat-card appearance="outlined">
  <mat-card-header>
    <mat-icon matCardAvatar>account_circle</mat-icon>
    <mat-card-title>Marie Dupont</mat-card-title>
    <mat-card-subtitle>Cheffe de projet</mat-card-subtitle>
  </mat-card-header>
</mat-card>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Avec actions</span>
          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-card-title>Titre</mat-card-title>
            </mat-card-header>
            <mat-card-content>Contenu de la carte.</mat-card-content>
            <mat-card-actions>
              <button matButton>Annuler</button>
              <button matButton="filled">Valider</button>
            </mat-card-actions>
          </mat-card>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Avec avatar</span>
          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-icon matCardAvatar>account_circle</mat-icon>
              <mat-card-title>Marie Dupont</mat-card-title>
              <mat-card-subtitle>Cheffe de projet</mat-card-subtitle>
            </mat-card-header>
          </mat-card>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Titre')).toBeVisible();
    await expect(canvas.getByText('Contenu de la carte.')).toBeVisible();
    const cancel = canvas.getByRole('button', { name: 'Annuler' });
    const confirm = canvas.getByRole('button', { name: 'Valider' });
    // Les boutons sont atteints dans l'ordre du document : Annuler puis Valider.
    await userEvent.tab();
    await expect(cancel).toHaveFocus();
    await userEvent.tab();
    await expect(confirm).toHaveFocus();
    confirm.blur();
    // L'avatar est décoratif (masqué aux technologies d'assistance) ; le nom reste lisible.
    await expect(canvas.getByText('account_circle')).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.getByText('Marie Dupont')).toBeVisible();
    await expect(canvas.getByText('Cheffe de projet')).toBeVisible();
  },
});

/** Section « Composition » du catalogue : contenu seul, actions à droite (`align="end"`) et pied de carte (barre de progression). */
export const Composition = meta.story({
  parameters: {
    docs: {
      source: {
        code: `<mat-card appearance="outlined">
  <mat-card-content>Une carte réduite à son contenu.</mat-card-content>
</mat-card>
<mat-card appearance="outlined">
  <mat-card-content>Contenu de la carte.</mat-card-content>
  <mat-card-actions align="end">
    <button matButton>Annuler</button>
    <button matButton="filled">Valider</button>
  </mat-card-actions>
</mat-card>
<mat-card appearance="outlined">
  <mat-card-header>
    <mat-card-title>Téléversement</mat-card-title>
  </mat-card-header>
  <mat-card-content>Fichier en cours d’envoi.</mat-card-content>
  <mat-card-footer>
    <mat-progress-bar mode="determinate" value="60" aria-label="Progression" />
  </mat-card-footer>
</mat-card>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; gap: 24px; width: 360px">
        <div>
          <span style="display: block; margin-bottom: 8px">Contenu seul</span>
          <mat-card appearance="outlined">
            <mat-card-content>Une carte réduite à son contenu.</mat-card-content>
          </mat-card>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Actions à droite</span>
          <mat-card appearance="outlined">
            <mat-card-content>Contenu de la carte.</mat-card-content>
            <mat-card-actions align="end">
              <button matButton>Annuler</button>
              <button matButton="filled">Valider</button>
            </mat-card-actions>
          </mat-card>
        </div>
        <div>
          <span style="display: block; margin-bottom: 8px">Avec pied de carte</span>
          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-card-title>Téléversement</mat-card-title>
            </mat-card-header>
            <mat-card-content>Fichier en cours d’envoi.</mat-card-content>
            <mat-card-footer>
              <mat-progress-bar mode="determinate" value="60" aria-label="Progression" />
            </mat-card-footer>
          </mat-card>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Une carte réduite à son contenu.')).toBeVisible();
    const cancel = canvas.getByRole('button', { name: 'Annuler' });
    const confirm = canvas.getByRole('button', { name: 'Valider' });
    await userEvent.tab();
    await expect(cancel).toHaveFocus();
    await userEvent.tab();
    await expect(confirm).toHaveFocus();
    confirm.blur();
    // Avec align="end", les boutons sont groupés à droite : Valider touche le bord droit de la carte (à son remplissage près),
    // Annuler est à sa gauche, et le quart gauche de la carte est vide (aligné au début, Annuler serait à ≈ 8 px du bord).
    const card = confirm.closest('mat-card');
    if (!card) throw new Error('Aucun mat-card autour de Valider');
    const cardRect = card.getBoundingClientRect();
    const cancelRect = cancel.getBoundingClientRect();
    const confirmRect = confirm.getBoundingClientRect();
    await expect(cancelRect.right).toBeLessThanOrEqual(confirmRect.left);
    await expect(cardRect.right - confirmRect.right).toBeLessThan(16);
    await expect(cancelRect.left - cardRect.left).toBeGreaterThan(cardRect.width / 4);
    // Pied de carte : barre de progression nommée, valeur courante et bornes.
    const bar = canvas.getByRole('progressbar', { name: 'Progression' });
    await expect(bar).toHaveAttribute('aria-valuenow', '60');
    await expect(bar).toHaveAttribute('aria-valuemin', '0');
    await expect(bar).toHaveAttribute('aria-valuemax', '100');
  },
});

/** Les 8 couleurs, cartes `filled` : la première (default) n'a aucune classe et garde le fond neutre du thème. Le fond prend le conteneur, le texte son `on-*`. */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<mat-card appearance="filled">
  <mat-card-header>
    <mat-card-title>default</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled" class="primary">
  <mat-card-header>
    <mat-card-title>primary</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled" class="secondary">
  <mat-card-header>
    <mat-card-title>secondary</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled" class="tertiary">
  <mat-card-header>
    <mat-card-title>tertiary</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled" class="error">
  <mat-card-header>
    <mat-card-title>error</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled" class="success">
  <mat-card-header>
    <mat-card-title>success</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled" class="info">
  <mat-card-header>
    <mat-card-title>info</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>
<mat-card appearance="filled" class="warning">
  <mat-card-header>
    <mat-card-title>warning</mat-card-title>
    <mat-card-subtitle>Sous-titre</mat-card-subtitle>
  </mat-card-header>
  <mat-card-content>Contenu de la carte.</mat-card-content>
</mat-card>`,
      },
    },
  },
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, 320px); gap: 16px">
        <mat-card appearance="filled">
          <mat-card-header>
            <mat-card-title>default</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
        <mat-card appearance="filled" class="primary">
          <mat-card-header>
            <mat-card-title>primary</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
        <mat-card appearance="filled" class="secondary">
          <mat-card-header>
            <mat-card-title>secondary</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
        <mat-card appearance="filled" class="tertiary">
          <mat-card-header>
            <mat-card-title>tertiary</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
        <mat-card appearance="filled" class="error">
          <mat-card-header>
            <mat-card-title>error</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
        <mat-card appearance="filled" class="success">
          <mat-card-header>
            <mat-card-title>success</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
        <mat-card appearance="filled" class="info">
          <mat-card-header>
            <mat-card-title>info</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
        <mat-card appearance="filled" class="warning">
          <mat-card-header>
            <mat-card-title>warning</mat-card-title>
            <mat-card-subtitle>Sous-titre</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>Contenu de la carte.</mat-card-content>
        </mat-card>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Sous-titre')).toHaveLength(8);
    await expect(canvas.getAllByText('Contenu de la carte.')).toHaveLength(8);
    // La carte sans classe (default) n'en porte aucune ; les sept autres portent celle de leur titre.
    for (const color of ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning']) {
      const card = canvas.getByText(color).closest('mat-card');
      if (!card) throw new Error(`Aucun mat-card autour du titre « ${color} »`);
      await expect(card).toHaveAttribute('appearance', 'filled');
      if (color === 'default') {
        for (const other of COLORS) await expect(card).not.toHaveClass(other);
      } else {
        await expect(card).toHaveClass(color);
      }
    }
  },
});
