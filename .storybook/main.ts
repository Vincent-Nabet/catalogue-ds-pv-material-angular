import { defineMain } from '@storybook/angular-vite/node';

export default defineMain({
  stories: [
    './stories/**/*.mdx',
    './stories/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    // Démonstration de la bannière « Non comparé à Figma » : hors menu par défaut, chargée avec STORIES_DEMO=1.
    ...(process.env['STORIES_DEMO'] === '1' ? ['./fixtures/**/*.stories.ts'] : []),
  ],
  addons: [
    {
      name: 'addon-storybook-sync',
      options: {
        port: Number(process.env.WEBSTORM_ADDON_STORYBOOK_SYNC_PORT) || undefined,
      },
    },'@storybook/addon-a11y', '@storybook/addon-docs'],
  framework: '@storybook/angular-vite',
  core: {
    disableTelemetry: true,
  },
  // Ordre du menu : Introduction, puis les catégories et les pages dans l'ordre de
  // CATALOG_CATEGORIES et CATALOG (src/app/core/catalog/catalog.registry.ts), comme le
  // menu du catalogue. Liste écrite en dur (aucun import du registre) : la mettre à jour
  // avec le registre et .storybook/inventaire.ts quand une catégorie ou une page est
  // ajoutée, renommée ou déplacée. Libellés exacts (accents, apostrophe ’ U+2019) : un
  // libellé qui ne correspond pas range l'entrée en fin de niveau, sans erreur.
  // Storybook 11 ignore parameters.options.storySort du fichier de preview : le tri se
  // déclare ici.
  storySorts: [
    {
      order: [
        'Introduction',
        'Fondations',
        ['Couleurs', 'Typographie', 'Formes et espacements'],
        'Boutons et indicateurs',
        [
          'Boutons',
          ['Bouton', 'Bouton icône', 'FAB'],
          'Bouton bascule',
          'Badge',
          'Icône',
          'Barre de progression',
          'Indicateur circulaire',
          'Ripple',
        ],
        'Formulaires',
        [
          'Champ de saisie',
          'Autocomplétion',
          'Liste déroulante',
          'Case à cocher',
          'Bouton radio',
          'Interrupteur',
          'Curseur',
          'Sélecteur de date',
          'Sélecteur d’heure',
          'Chips',
        ],
        'Navigation',
        ['Barre d’outils', 'Menu latéral', 'Menu', 'Onglets'],
        'Mise en page',
        ['Carte', 'Séparateur', 'Liste', 'Grille', 'Panneau extensible', 'Étapes', 'Arbre'],
        'Popups et modales',
        ['Boîte de dialogue', 'Feuille du bas', 'Snackbar', 'Infobulle'],
        'Données',
        ['Tableau', 'Tri', 'Pagination'],
      ],
    },
  ],
});
