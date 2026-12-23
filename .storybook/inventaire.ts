/**
 * Inventaire des composants Angular Material, affiché par `stories/introduction.mdx`.
 * Même arborescence que le catalogue (`src/app/core/catalog/catalog.registry.ts`) et que les titres de stories
 * (règle `.claude/rules/storybook-arborescence.md`).
 *
 * `story` : id de la story d'ouverture (`<titre-en-kebab>--<story>`). À renseigner dès qu'un composant a ses stories ;
 * sans `story`, la carte est affichée « À venir ».
 */
export interface InventaireComposant {
  label: string;
  /** Nom de l'icône Material Symbols, comme au catalogue. */
  icon: string;
  /** Sélecteur ou API Material du composant. */
  api: string;
  story?: string;
}

export interface InventaireFamille {
  label: string;
  composants: readonly InventaireComposant[];
}

export interface InventaireCategorie {
  label: string;
  icon: string;
  /** Les composants sans famille sont regroupés sous une famille sans libellé. */
  familles: readonly InventaireFamille[];
}

const seul = (composants: readonly InventaireComposant[]): readonly InventaireFamille[] => [{ label: '', composants }];

export const INVENTAIRE: readonly InventaireCategorie[] = [
  {
    label: 'Boutons et indicateurs',
    icon: 'smart_button',
    familles: [
      {
        label: 'Boutons',
        composants: [
          { label: 'Bouton', icon: 'smart_button', api: 'matButton', story: 'boutons-et-indicateurs-boutons-bouton--playground' },
          { label: 'FAB', icon: 'add_circle', api: 'matFab · matMiniFab', story: 'boutons-et-indicateurs-boutons-fab--playground' },
          { label: 'Bouton icône', icon: 'favorite', api: 'matIconButton', story: 'boutons-et-indicateurs-boutons-bouton-icône--playground' },
        ],
      },
      {
        label: '',
        composants: [
          { label: 'Bouton bascule', icon: 'toggle_on', api: 'mat-button-toggle', story: 'boutons-et-indicateurs-bouton-bascule--playground' },
          { label: 'Badge', icon: 'notification_important', api: 'matBadge', story: 'boutons-et-indicateurs-badge--playground' },
          { label: 'Icône', icon: 'emoji_symbols', api: 'mat-icon', story: 'boutons-et-indicateurs-icône--playground' },
          { label: 'Barre de progression', icon: 'linear_scale', api: 'mat-progress-bar', story: 'boutons-et-indicateurs-barre-de-progression--playground' },
          { label: 'Indicateur circulaire', icon: 'progress_activity', api: 'mat-progress-spinner', story: 'boutons-et-indicateurs-indicateur-circulaire--playground' },
          { label: 'Ripple', icon: 'touch_app', api: 'matRipple', story: 'boutons-et-indicateurs-ripple--playground' },
        ],
      },
    ],
  },
  {
    label: 'Formulaires',
    icon: 'edit_note',
    familles: seul([
      { label: 'Champ de saisie', icon: 'input', api: 'matInput · mat-form-field', story: 'formulaires-champ-de-saisie--playground' },
      { label: 'Autocomplétion', icon: 'manage_search', api: 'mat-autocomplete', story: 'formulaires-autocomplétion--playground' },
      { label: 'Liste déroulante', icon: 'arrow_drop_down_circle', api: 'mat-select', story: 'formulaires-liste-déroulante--playground' },
      { label: 'Case à cocher', icon: 'check_box', api: 'mat-checkbox', story: 'formulaires-case-à-cocher--playground' },
      { label: 'Bouton radio', icon: 'radio_button_checked', api: 'mat-radio-group', story: 'formulaires-bouton-radio--playground' },
      { label: 'Interrupteur', icon: 'toggle_off', api: 'mat-slide-toggle', story: 'formulaires-interrupteur--playground' },
      { label: 'Curseur', icon: 'tune', api: 'mat-slider', story: 'formulaires-curseur--playground' },
      { label: 'Sélecteur de date', icon: 'calendar_month', api: 'mat-datepicker', story: 'formulaires-sélecteur-de-date--playground' },
      { label: 'Sélecteur d’heure', icon: 'schedule', api: 'mat-timepicker', story: 'formulaires-sélecteur-d-heure--playground' },
      { label: 'Chips', icon: 'label', api: 'mat-chip-set', story: 'formulaires-chips--playground' },
    ]),
  },
  {
    label: 'Navigation',
    icon: 'explore',
    familles: seul([
      { label: 'Barre d’outils', icon: 'web_asset', api: 'mat-toolbar', story: 'navigation-barre-d-outils--playground' },
      { label: 'Menu latéral', icon: 'left_panel_open', api: 'mat-sidenav', story: 'navigation-menu-latéral--playground' },
      { label: 'Menu', icon: 'menu_open', api: 'mat-menu', story: 'navigation-menu--playground' },
      { label: 'Onglets', icon: 'tab', api: 'mat-tab-group', story: 'navigation-onglets--playground' },
    ]),
  },
  {
    label: 'Mise en page',
    icon: 'dashboard',
    familles: seul([
      { label: 'Carte', icon: 'crop_landscape', api: 'mat-card', story: 'mise-en-page-carte--playground' },
      { label: 'Séparateur', icon: 'horizontal_rule', api: 'mat-divider', story: 'mise-en-page-séparateur--playground' },
      { label: 'Liste', icon: 'list', api: 'mat-list', story: 'mise-en-page-liste--playground' },
      { label: 'Grille', icon: 'grid_view', api: 'mat-grid-list', story: 'mise-en-page-grille--playground' },
      { label: 'Panneau extensible', icon: 'expand_circle_down', api: 'mat-expansion-panel', story: 'mise-en-page-panneau-extensible--playground' },
      { label: 'Étapes', icon: 'linear_scale', api: 'mat-stepper', story: 'mise-en-page-étapes--playground' },
      { label: 'Arbre', icon: 'account_tree', api: 'mat-tree', story: 'mise-en-page-arbre--playground' },
    ]),
  },
  {
    label: 'Popups et modales',
    icon: 'web_asset',
    familles: seul([
      { label: 'Boîte de dialogue', icon: 'chat_bubble', api: 'MatDialog', story: 'popups-et-modales-boîte-de-dialogue--playground' },
      { label: 'Feuille du bas', icon: 'call_to_action', api: 'MatBottomSheet', story: 'popups-et-modales-feuille-du-bas--playground' },
      { label: 'Snackbar', icon: 'notifications', api: 'MatSnackBar', story: 'popups-et-modales-snackbar--playground' },
      { label: 'Infobulle', icon: 'info', api: 'matTooltip', story: 'popups-et-modales-infobulle--playground' },
    ]),
  },
  {
    label: 'Données',
    icon: 'table_chart',
    familles: seul([
      { label: 'Tableau', icon: 'table_chart', api: 'mat-table', story: 'données-tableau--playground' },
      { label: 'Tri', icon: 'sort', api: 'matSort', story: 'données-tri--playground' },
      { label: 'Pagination', icon: 'last_page', api: 'mat-paginator', story: 'données-pagination--playground' },
    ]),
  },
];

const tousLesComposants = INVENTAIRE.flatMap((c) => c.familles.flatMap((f) => f.composants));

export const TOTAL_COMPOSANTS = tousLesComposants.length;
export const TOTAL_AVEC_STORIES = tousLesComposants.filter((c) => c.story).length;
