import { Component, Directive, afterNextRender, inject, viewChild } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import {
  MatNestedTreeNode,
  MatTree,
  MatTreeNode,
  MatTreeNodeDef,
  MatTreeNodeOutlet,
  MatTreeNodePadding,
  MatTreeNodeToggle,
} from '@angular/material/tree';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../preview';

interface Noeud {
  nom: string;
  enfants?: Noeud[];
}

/** Données de la page du catalogue : garder alignées avec le code d'intégration (`CODE_DONNEES` et les `docs.source.code`). */
const DONNEES: Noeud[] = [
  { nom: 'Fruits', enfants: [{ nom: 'Pomme' }, { nom: 'Poire' }] },
  {
    nom: 'Légumes',
    enfants: [{ nom: 'Verts', enfants: [{ nom: 'Courgette' }, { nom: 'Haricot' }] }, { nom: 'Carotte' }],
  },
];
const enfants = (noeud: Noeud) => noeud.enfants ?? [];
const aEnfants = (_: number, noeud: Noeud) => !!noeud.enfants?.length;
const PROPS = { donnees: DONNEES, enfants, aEnfants };

/**
 * Déplie les seuls nœuds parents. Pas `expandAll()` : il marque aussi les feuilles comme dépliées, et la
 * flèche gauche sur une feuille ne remonte alors plus au parent.
 */
function deplierParents(arbre: MatTree<Noeud>, noeuds: Noeud[]): void {
  for (const noeud of noeuds) {
    if (noeud.enfants?.length) {
      arbre.expand(noeud);
      deplierParents(arbre, noeud.enfants);
    }
  }
}

/** Propre aux stories : déplie l'arbre après le premier rendu (le code d'intégration l'écrit dans le constructeur du composant). */
@Directive({ selector: '[appDeplierArbre]' })
class DeplierArbre {
  constructor() {
    const arbre = inject<MatTree<Noeud>>(MatTree);
    afterNextRender(() => deplierParents(arbre, DONNEES));
  }
}

/** Section « Variantes d’affichage », arbre imbriqué : il a besoin de CSS, porté par ce composant. */
@Component({
  selector: 'app-arbre-imbrique',
  imports: [MatIcon, MatIconButton, MatNestedTreeNode, MatTree, MatTreeNodeDef, MatTreeNodeOutlet, MatTreeNodeToggle],
  template: `
    <mat-tree aria-label="Aliments, arbre imbriqué" [dataSource]="donnees" [childrenAccessor]="enfants" #arbre>
      <mat-nested-tree-node *matTreeNodeDef="let noeud; when: aEnfants" [isExpandable]="true" [cdkTreeNodeTypeaheadLabel]="noeud.nom">
        <div class="noeud">
          <button matIconButton matTreeNodeToggle [attr.aria-label]="'Basculer ' + noeud.nom">
            <mat-icon>{{ arbre.isExpanded(noeud) ? 'expand_more' : 'chevron_right' }}</mat-icon>
          </button>
          {{ noeud.nom }}
        </div>
        <div role="group" class="groupe" [class.replie]="!arbre.isExpanded(noeud)">
          <ng-container matTreeNodeOutlet />
        </div>
      </mat-nested-tree-node>
      <mat-nested-tree-node *matTreeNodeDef="let noeud" class="feuille">{{ noeud.nom }}</mat-nested-tree-node>
    </mat-tree>
  `,
  // Le SCSS inline n'est pas compilé dans `.storybook/` : CSS simple.
  styles: `
    :host {
      display: block;
    }

    .noeud {
      display: flex;
      align-items: center;
    }

    .groupe {
      padding-inline-start: 40px;
    }

    .replie {
      display: none;
    }

    .feuille {
      display: flex;
      align-items: center;
      min-height: var(--mat-tree-node-min-height, 48px);
      padding-inline-start: 48px;
    }
  `,
})
class ArbreImbrique {
  private readonly arbre = viewChild.required<MatTree<Noeud>>(MatTree);
  protected readonly donnees = DONNEES;
  protected readonly enfants = enfants;
  protected readonly aEnfants = aEnfants;

  constructor() {
    afterNextRender(() => deplierParents(this.arbre(), DONNEES));
  }
}

/**
 * Arbre (`mat-tree`) : mêmes exemples que la page `/composants/arbre` du catalogue.
 * Couleur : classes globales `primary`, `secondary`, `tertiary`, `error`, `success`, `info`, `warning`
 * (`src/styles/material-angular/tree.scss`), sur `mat-tree`, thèmes du design system uniquement. Le défaut de Material est neutre
 * (fond `surface`, texte `on-surface`) : il reste sans classe (valeur `default` du contrôle). La classe colore le fond de l'arbre
 * et le texte des nœuds ; l'icône des boutons de bascule garde sa couleur. Sous une palette Material (`azur`…), l'arbre garde
 * le rendu du thème.
 * Les nœuds parents portent deux entrées, comme sur la page du catalogue : `[isExpandable]="true"` (sans elle, pas
 * d'`aria-expanded` et les flèches gauche et droite ne replient ni ne déplient) et `[cdkTreeNodeTypeaheadLabel]` (sans elle, la
 * saisie d'une lettre lit la ligature de l'icône au lieu du nom du nœud). L'arbre est nommé par `aria-label`.
 * ARIA posé par Material : `tree`, puis `treeitem` avec `aria-level`, `aria-posinset`, `aria-setsize` et, sur les parents,
 * `aria-expanded` ; un seul nœud est dans l'ordre de tabulation.
 */
const meta = preview.meta({
  title: 'Mise en page/Arbre',
  component: MatTree,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [
    moduleMetadata({
      imports: [
        MatTree,
        MatTreeNode,
        MatTreeNodeDef,
        MatTreeNodePadding,
        MatTreeNodeToggle,
        MatNestedTreeNode,
        MatTreeNodeOutlet,
        MatIconButton,
        MatIcon,
        DeplierArbre,
        ArbreImbrique,
      ],
    }),
  ],
  // Seuls les contrôles du Playground sont listés : masque les propriétés et méthodes que Compodoc déduit de MatTree.
  // Garder cette liste alignée sur les `argTypes` du Playground.
  parameters: {
    layout: 'centered',
    controls: { include: ['matTreeNodePaddingIndent', 'color'] },
    // Le code d'intégration est un composant : données et fonctions sont indispensables à l'arbre.
    docs: { source: { language: 'typescript' } },
  },
});

const COLORS = ['default', 'primary', 'secondary', 'tertiary', 'error', 'success', 'info', 'warning'] as const;
const DEFAULT_INDENT = 40;

interface PlaygroundArgs {
  matTreeNodePaddingIndent: number;
  color: (typeof COLORS)[number];
}

interface ArbrePlat {
  nom?: string;
  color?: string;
  retrait?: number;
  /** Variable de gabarit : unique quand plusieurs arbres partagent le même gabarit. */
  ref?: string;
  /** Vrai dans le canvas : ajoute la directive qui déplie l'arbre (le code d'intégration déplie les parents lui-même). */
  deplier?: boolean;
}

/**
 * Gabarit de l'arbre plat : sert au rendu et au code d'intégration du Playground. `default` (ou une valeur inconnue)
 * n'écrit aucune classe ; le retrait n'est écrit que s'il diffère de celui de Material (40 px).
 */
function arbrePlat({ nom = 'Aliments', color, retrait, ref = 'arbre', deplier = false }: ArbrePlat): string {
  const classe = COLORS.some((candidate) => candidate === color) && color !== 'default' ? ` class="${color}"` : '';
  const indent =
    typeof retrait === 'number' && Number.isFinite(retrait) && retrait >= 0 && retrait !== DEFAULT_INDENT
      ? ` [matTreeNodePaddingIndent]="${retrait}"`
      : '';
  return `<mat-tree${classe} aria-label="${nom}" [dataSource]="donnees" [childrenAccessor]="enfants" #${ref}${deplier ? ' appDeplierArbre' : ''}>
  <mat-tree-node *matTreeNodeDef="let noeud" matTreeNodePadding${indent}>
    <button matIconButton disabled aria-hidden="true"></button>
    {{ noeud.nom }}
  </mat-tree-node>
  <mat-tree-node
    *matTreeNodeDef="let noeud; when: aEnfants"
    matTreeNodePadding${indent}
    matTreeNodeToggle
    [isExpandable]="true"
    [cdkTreeNodeTypeaheadLabel]="noeud.nom"
  >
    <button matIconButton matTreeNodeToggle [attr.aria-label]="'Basculer ' + noeud.nom">
      <mat-icon>{{ ${ref}.isExpanded(noeud) ? 'expand_more' : 'chevron_right' }}</mat-icon>
    </button>
    {{ noeud.nom }}
  </mat-tree-node>
</mat-tree>`;
}

const CODE_DONNEES = `  protected readonly donnees: Noeud[] = [
    { nom: 'Fruits', enfants: [{ nom: 'Pomme' }, { nom: 'Poire' }] },
    {
      nom: 'Légumes',
      enfants: [{ nom: 'Verts', enfants: [{ nom: 'Courgette' }, { nom: 'Haricot' }] }, { nom: 'Carotte' }],
    },
  ];
  protected readonly enfants = (noeud: Noeud) => noeud.enfants ?? [];
  protected readonly aEnfants = (_: number, noeud: Noeud) => !!noeud.enfants?.length;`;

/** Composant complet à recopier, autour du gabarit du Playground. */
function playgroundCode(args: Partial<PlaygroundArgs>): string {
  const gabarit = arbrePlat({ color: args.color, retrait: args.matTreeNodePaddingIndent })
    .split('\n')
    .map((ligne) => `    ${ligne}`)
    .join('\n');
  return `import { Component, afterNextRender, viewChild } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTree, MatTreeNode, MatTreeNodeDef, MatTreeNodePadding, MatTreeNodeToggle } from '@angular/material/tree';

interface Noeud {
  nom: string;
  enfants?: Noeud[];
}

@Component({
  selector: 'app-arbre',
  imports: [MatIcon, MatIconButton, MatTree, MatTreeNode, MatTreeNodeDef, MatTreeNodePadding, MatTreeNodeToggle],
  template: \`
${gabarit}
  \`,
})
export class Arbre {
  private readonly arbre = viewChild.required<MatTree<Noeud>>(MatTree);
${CODE_DONNEES}

  constructor() {
    // Déplie tout à l’arrivée (facultatif). Pas \`expandAll()\` : il marque aussi les feuilles comme dépliées, et la flèche
    // gauche ne remonte alors plus au parent.
    afterNextRender(() => this.deplier(this.donnees));
  }

  private deplier(noeuds: Noeud[]): void {
    for (const noeud of noeuds) {
      if (noeud.enfants?.length) {
        this.arbre().expand(noeud);
        this.deplier(noeud.enfants);
      }
    }
  }
}`;
}

/** Les nœuds de l'arbre déplié, dans l'ordre : niveau, rang dans le groupe, taille du groupe, parent ou feuille. */
const NOEUDS = [
  { nom: 'Fruits', niveau: 1, rang: 1, taille: 2, parent: true },
  { nom: 'Pomme', niveau: 2, rang: 1, taille: 2, parent: false },
  { nom: 'Poire', niveau: 2, rang: 2, taille: 2, parent: false },
  { nom: 'Légumes', niveau: 1, rang: 2, taille: 2, parent: true },
  { nom: 'Verts', niveau: 2, rang: 1, taille: 2, parent: true },
  { nom: 'Courgette', niveau: 3, rang: 1, taille: 2, parent: false },
  { nom: 'Haricot', niveau: 3, rang: 2, taille: 2, parent: false },
  { nom: 'Carotte', niveau: 2, rang: 2, taille: 2, parent: false },
] as const;

/** Élément `treeitem` qui porte le nom donné (le texte est dans le nœud, ou dans un enfant pour l'arbre imbriqué). */
function item(arbre: HTMLElement, nom: string): HTMLElement {
  const element = within(arbre).getByText(nom).closest<HTMLElement>('[role="treeitem"]');
  if (!element) throw new Error(`Aucun nœud « ${nom} »`);
  return element;
}

/** Attend l'arbre déplié puis vérifie les rôles et attributs ARIA de chaque nœud. */
async function verifierArbreDeplie(arbre: HTMLElement): Promise<void> {
  await waitFor(() => expect(within(arbre).getAllByRole('treeitem')).toHaveLength(NOEUDS.length));
  for (const { nom, niveau, rang, taille, parent } of NOEUDS) {
    const noeud = item(arbre, nom);
    await expect(noeud).toHaveAttribute('aria-level', String(niveau));
    await expect(noeud).toHaveAttribute('aria-posinset', String(rang));
    await expect(noeud).toHaveAttribute('aria-setsize', String(taille));
    if (parent) {
      await waitFor(() => expect(noeud).toHaveAttribute('aria-expanded', 'true'));
    } else {
      await expect(noeud).not.toHaveAttribute('aria-expanded');
    }
  }
}

/**
 * Retrait par niveau et couleur en contrôles ; le code d'intégration s'affiche sous l'aperçu, sur la page Docs. L'état déplié
 * au départ est posé par le composant (`expand()` sur les parents) : ce n'est pas une entrée de Material, donc pas un contrôle.
 * Les classes de couleur n'agissent que sous un thème du design system.
 */
export const Playground = meta.story({
  args: { matTreeNodePaddingIndent: DEFAULT_INDENT, color: 'default' } as PlaygroundArgs,
  argTypes: {
    matTreeNodePaddingIndent: {
      control: { type: 'number', min: 0, step: 4 },
      description: 'Retrait par niveau, en px (défaut de Material : 40)',
      table: { category: '' },
    },
    color: { control: 'select', options: COLORS, description: 'Classe de couleur (default : aucune)', table: { category: '' } },
  },
  parameters: {
    docs: {
      source: {
        transform: (_code: string, { args }: { args: unknown }) => playgroundCode(args as Partial<PlaygroundArgs>),
      },
    },
  },
  render: (args) => {
    const { color, matTreeNodePaddingIndent } = args as unknown as Partial<PlaygroundArgs>;
    return {
      props: PROPS,
      template: `<div style="width: 360px">${arbrePlat({ color, retrait: matTreeNodePaddingIndent, deplier: true })}</div>`,
    };
  },
});

/**
 * Section « Hiérarchie » du catalogue : arbre plat à plusieurs niveaux. Les feuilles gardent un bouton désactivé et masqué
 * (`aria-hidden`) pour l'alignement. Clavier : flèches, Début, Fin, Entrée, Espace et première lettre d'un nœud.
 */
export const Hierarchy = meta.story({
  parameters: {
    docs: {
      source: {
        code: `import { Component, afterNextRender, viewChild } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTree, MatTreeNode, MatTreeNodeDef, MatTreeNodePadding, MatTreeNodeToggle } from '@angular/material/tree';

interface Noeud {
  nom: string;
  enfants?: Noeud[];
}

@Component({
  selector: 'app-arbre',
  imports: [MatIcon, MatIconButton, MatTree, MatTreeNode, MatTreeNodeDef, MatTreeNodePadding, MatTreeNodeToggle],
  template: \`
    <mat-tree aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants" #arbre>
      <mat-tree-node *matTreeNodeDef="let noeud" matTreeNodePadding>
        <button matIconButton disabled aria-hidden="true"></button>
        {{ noeud.nom }}
      </mat-tree-node>
      <mat-tree-node
        *matTreeNodeDef="let noeud; when: aEnfants"
        matTreeNodePadding
        matTreeNodeToggle
        [isExpandable]="true"
        [cdkTreeNodeTypeaheadLabel]="noeud.nom"
      >
        <button matIconButton matTreeNodeToggle [attr.aria-label]="'Basculer ' + noeud.nom">
          <mat-icon>{{ arbre.isExpanded(noeud) ? 'expand_more' : 'chevron_right' }}</mat-icon>
        </button>
        {{ noeud.nom }}
      </mat-tree-node>
    </mat-tree>
  \`,
})
export class Arbre {
  private readonly arbre = viewChild.required<MatTree<Noeud>>(MatTree);
  protected readonly donnees: Noeud[] = [
    { nom: 'Fruits', enfants: [{ nom: 'Pomme' }, { nom: 'Poire' }] },
    {
      nom: 'Légumes',
      enfants: [{ nom: 'Verts', enfants: [{ nom: 'Courgette' }, { nom: 'Haricot' }] }, { nom: 'Carotte' }],
    },
  ];
  protected readonly enfants = (noeud: Noeud) => noeud.enfants ?? [];
  protected readonly aEnfants = (_: number, noeud: Noeud) => !!noeud.enfants?.length;

  constructor() {
    // Déplie tout à l’arrivée (facultatif). Pas \`expandAll()\` : il marque aussi les feuilles comme dépliées, et la flèche
    // gauche ne remonte alors plus au parent.
    afterNextRender(() => this.deplier(this.donnees));
  }

  private deplier(noeuds: Noeud[]): void {
    for (const noeud of noeuds) {
      if (noeud.enfants?.length) {
        this.arbre().expand(noeud);
        this.deplier(noeud.enfants);
      }
    }
  }
}`,
      },
    },
  },
  render: () => ({ props: PROPS, template: `<div style="width: 360px">${arbrePlat({ deplier: true })}</div>` }),
  play: async ({ canvas, userEvent }) => {
    const arbre = canvas.getByRole('tree', { name: 'Aliments' });
    await verifierArbreDeplie(arbre);
    const focaliser = (nom: string) => waitFor(() => expect(document.activeElement).toBe(item(arbre, nom)));
    const deplie = (nom: string, etat: boolean) => waitFor(() => expect(item(arbre, nom)).toHaveAttribute('aria-expanded', String(etat)));

    // Un seul nœud dans l'ordre de tabulation.
    const atteignables = () => within(arbre).getAllByRole('treeitem').filter((noeud) => noeud.getAttribute('tabindex') === '0');
    await expect(atteignables()).toHaveLength(1);
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.tab();
    await focaliser('Fruits');

    await userEvent.keyboard('{ArrowDown}');
    await focaliser('Pomme');
    await userEvent.keyboard('{ArrowUp}');
    await focaliser('Fruits');
    await userEvent.keyboard('{End}');
    await focaliser('Carotte');
    await userEvent.keyboard('{Home}');
    await focaliser('Fruits');

    // Gauche replie, droite déplie puis va au premier enfant, gauche remonte au parent.
    await userEvent.keyboard('{ArrowLeft}');
    await deplie('Fruits', false);
    await expect(within(arbre).queryByText('Pomme')).toBeNull();
    await userEvent.keyboard('{ArrowRight}');
    await deplie('Fruits', true);
    await userEvent.keyboard('{ArrowRight}');
    await focaliser('Pomme');
    await userEvent.keyboard('{ArrowLeft}');
    await focaliser('Fruits');

    await userEvent.keyboard('{Enter}');
    await deplie('Fruits', false);
    await userEvent.keyboard(' ');
    await deplie('Fruits', true);

    // Saisie d'une lettre : le focus va au nœud dont le nom commence par elle.
    await userEvent.keyboard('v');
    await focaliser('Verts');
    await expect(atteignables()).toHaveLength(1);

    // Le bouton de bascule replie puis redéplie ; les enfants d'un nœud replié ne sont plus dans le DOM.
    const bouton = canvas.getByRole('button', { name: 'Basculer Légumes' });
    await userEvent.click(bouton);
    await deplie('Légumes', false);
    await expect(within(arbre).queryByText('Carotte')).toBeNull();
    await userEvent.click(bouton);
    await deplie('Légumes', true);
    await expect(within(arbre).getByText('Carotte')).toBeVisible();
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/**
 * Section « Variantes d’affichage » du catalogue : arbre imbriqué (`mat-nested-tree-node`, groupe replié par CSS) et indentation
 * personnalisée. La valeur 40 de `matTreeNodePaddingIndent`, reprise telle quelle de la page, est le défaut du CDK : le second
 * exemple a le même rendu que « Hierarchy ». Dans l'arbre imbriqué, seul le bouton bascule au clic : Entrée et Espace sur le
 * nœud ne font rien, les flèches gauche et droite replient et déplient.
 */
export const Variants = meta.story({
  parameters: {
    docs: {
      source: {
        code: `import { Component, afterNextRender, viewChild } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatNestedTreeNode, MatTree, MatTreeNodeDef, MatTreeNodeOutlet, MatTreeNodeToggle } from '@angular/material/tree';

interface Noeud {
  nom: string;
  enfants?: Noeud[];
}

// Arbre imbriqué : le CSS est indispensable (alignement, retrait et masquage d’un groupe replié).
@Component({
  selector: 'app-arbre-imbrique',
  imports: [MatIcon, MatIconButton, MatNestedTreeNode, MatTree, MatTreeNodeDef, MatTreeNodeOutlet, MatTreeNodeToggle],
  template: \`
    <mat-tree aria-label="Aliments, arbre imbriqué" [dataSource]="donnees" [childrenAccessor]="enfants" #arbre>
      <mat-nested-tree-node *matTreeNodeDef="let noeud; when: aEnfants" [isExpandable]="true" [cdkTreeNodeTypeaheadLabel]="noeud.nom">
        <div class="noeud">
          <button matIconButton matTreeNodeToggle [attr.aria-label]="'Basculer ' + noeud.nom">
            <mat-icon>{{ arbre.isExpanded(noeud) ? 'expand_more' : 'chevron_right' }}</mat-icon>
          </button>
          {{ noeud.nom }}
        </div>
        <div role="group" class="groupe" [class.replie]="!arbre.isExpanded(noeud)">
          <ng-container matTreeNodeOutlet />
        </div>
      </mat-nested-tree-node>
      <mat-nested-tree-node *matTreeNodeDef="let noeud" class="feuille">{{ noeud.nom }}</mat-nested-tree-node>
    </mat-tree>
  \`,
  styles: \`
    .noeud {
      display: flex;
      align-items: center;
    }

    .groupe {
      padding-inline-start: 40px;
    }

    .replie {
      display: none;
    }

    .feuille {
      display: flex;
      align-items: center;
      min-height: var(--mat-tree-node-min-height, 48px);
      padding-inline-start: 48px;
    }
  \`,
})
export class ArbreImbrique {
  private readonly arbre = viewChild.required<MatTree<Noeud>>(MatTree);
  protected readonly donnees: Noeud[] = [
    { nom: 'Fruits', enfants: [{ nom: 'Pomme' }, { nom: 'Poire' }] },
    {
      nom: 'Légumes',
      enfants: [{ nom: 'Verts', enfants: [{ nom: 'Courgette' }, { nom: 'Haricot' }] }, { nom: 'Carotte' }],
    },
  ];
  protected readonly enfants = (noeud: Noeud) => noeud.enfants ?? [];
  protected readonly aEnfants = (_: number, noeud: Noeud) => !!noeud.enfants?.length;

  constructor() {
    // Déplie tout à l’arrivée (facultatif). Pas \`expandAll()\` : il marque aussi les feuilles comme dépliées, et la flèche
    // gauche ne remonte alors plus au parent.
    afterNextRender(() => this.deplier(this.donnees));
  }

  private deplier(noeuds: Noeud[]): void {
    for (const noeud of noeuds) {
      if (noeud.enfants?.length) {
        this.arbre().expand(noeud);
        this.deplier(noeud.enfants);
      }
    }
  }
}

/*
Indentation personnalisée : dans l’arbre plat (story « Hierarchy »), ajouter sur chaque nœud (40 px est le défaut) :

<mat-tree-node *matTreeNodeDef="let noeud" matTreeNodePadding [matTreeNodePaddingIndent]="40">
  <button matIconButton disabled aria-hidden="true"></button>
  {{ noeud.nom }}
</mat-tree-node>
*/`,
      },
    },
  },
  render: () => ({
    props: PROPS,
    template: `
      <div style="display: grid; gap: 16px; width: 360px">
        <div><span style="display: block">Arbre imbriqué</span><app-arbre-imbrique /></div>
        <div><span style="display: block">Indentation personnalisée</span>
          <mat-tree aria-label="Aliments, indentation personnalisée" [dataSource]="donnees" [childrenAccessor]="enfants" #large appDeplierArbre>
            <mat-tree-node *matTreeNodeDef="let noeud" matTreeNodePadding [matTreeNodePaddingIndent]="40">
              <button matIconButton disabled aria-hidden="true"></button>
              {{ noeud.nom }}
            </mat-tree-node>
            <mat-tree-node
              *matTreeNodeDef="let noeud; when: aEnfants"
              matTreeNodePadding
              [matTreeNodePaddingIndent]="40"
              matTreeNodeToggle
              [isExpandable]="true"
              [cdkTreeNodeTypeaheadLabel]="noeud.nom"
            >
              <button matIconButton matTreeNodeToggle [attr.aria-label]="'Basculer ' + noeud.nom">
                <mat-icon>{{ large.isExpanded(noeud) ? 'expand_more' : 'chevron_right' }}</mat-icon>
              </button>
              {{ noeud.nom }}
            </mat-tree-node>
          </mat-tree>
        </div>
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    const imbrique = canvas.getByRole('tree', { name: 'Aliments, arbre imbriqué' });
    await verifierArbreDeplie(imbrique);
    await verifierArbreDeplie(canvas.getByRole('tree', { name: 'Aliments, indentation personnalisée' }));
    const deplie = (nom: string, etat: boolean) => waitFor(() => expect(item(imbrique, nom)).toHaveAttribute('aria-expanded', String(etat)));

    // Le bouton de bascule d'un groupe masque puis affiche son groupe.
    const bouton = within(imbrique).getByRole('button', { name: 'Basculer Fruits' });
    await userEvent.click(bouton);
    await deplie('Fruits', false);
    await expect(within(imbrique).getByText('Pomme')).not.toBeVisible();
    await userEvent.click(bouton);
    await deplie('Fruits', true);
    await expect(within(imbrique).getByText('Pomme')).toBeVisible();

    // Au clavier : gauche replie, droite déplie ; les nœuds d'un groupe replié sont sautés.
    const focaliser = (nom: string) => waitFor(() => expect(document.activeElement).toBe(item(imbrique, nom)));
    // Après un clic sur le bouton du nœud déjà actif, Material laisse le focus sur le bouton (les flèches n'y répondent pas).
    item(imbrique, 'Fruits').focus();
    await focaliser('Fruits');
    await userEvent.keyboard('{ArrowLeft}');
    await deplie('Fruits', false);
    await userEvent.keyboard('{ArrowDown}');
    await focaliser('Légumes');
    await userEvent.keyboard('{ArrowUp}');
    await focaliser('Fruits');
    await userEvent.keyboard('{ArrowRight}');
    await deplie('Fruits', true);
    await userEvent.keyboard('{ArrowRight}');
    await focaliser('Pomme');
    (document.activeElement as HTMLElement | null)?.blur();
  },
});

/**
 * Une ligne par couleur, arbre plat déplié : la première (default) n'a aucune classe. La couleur porte sur le fond de l'arbre
 * et le texte des nœuds.
 */
export const Colors = meta.story({
  parameters: {
    docs: {
      source: {
        language: 'html',
        // Littéral (et non construit depuis COLORS) : les outils d'IA (`storybook tools docs`) ne lisent que du code statique.
        // Garder aligné sur COLORS.
        code: `<!-- La classe se pose sur mat-tree. Contenu des nœuds et TypeScript : voir la story « Hierarchy ». -->
<mat-tree aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>
<mat-tree class="primary" aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>
<mat-tree class="secondary" aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>
<mat-tree class="tertiary" aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>
<mat-tree class="error" aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>
<mat-tree class="success" aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>
<mat-tree class="info" aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>
<mat-tree class="warning" aria-label="Aliments" [dataSource]="donnees" [childrenAccessor]="enfants">…</mat-tree>`,
      },
    },
  },
  render: () => ({
    props: PROPS,
    template: `
      <div style="display: grid; gap: 16px; width: 360px">
        ${COLORS.map(
          (color) => `<div><span style="display: block">${color}</span>${arbrePlat({ nom: `Aliments (${color})`, color, ref: `arbre_${color}`, deplier: true })}</div>`,
        ).join('')}
      </div>
    `,
  }),
  play: async ({ canvas, userEvent }) => {
    for (const color of COLORS) {
      const arbre = canvas.getByRole('tree', { name: `Aliments (${color})` });
      if (color === 'default') {
        for (const autre of COLORS) await expect(arbre).not.toHaveClass(autre);
      } else {
        await expect(arbre).toHaveClass(color);
      }
      // La classe de couleur ne change ni les rôles ni les attributs ARIA.
      await verifierArbreDeplie(arbre);
    }

    // Un arbre coloré se parcourt comme les autres.
    const colore = canvas.getByRole('tree', { name: 'Aliments (secondary)' });
    item(colore, 'Fruits').focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(document.activeElement).toBe(item(colore, 'Pomme')));
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await waitFor(() => expect(item(colore, 'Fruits')).toHaveAttribute('aria-expanded', 'false'));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(item(colore, 'Fruits')).toHaveAttribute('aria-expanded', 'true'));
    (document.activeElement as HTMLElement | null)?.blur();
  },
});
