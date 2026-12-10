import { moduleMetadata } from '@storybook/angular-vite';
import { FormesEspacementsPage } from '@isagri/catalogue-fondations/pages';
import preview from '../preview';

/**
 * Page « Formes et espacements » de @isagri/catalogue-fondations, rendue telle que le catalogue l'affiche.
 * Les valeurs sont lues dans les feuilles de styles chargées par Storybook : changer de thème ou de mode dans
 * la barre d'outils les relit.
 */
const meta = preview.meta({
  title: 'Fondations/Formes et espacements',
  component: FormesEspacementsPage,
  decorators: [moduleMetadata({ imports: [FormesEspacementsPage] })],
  parameters: { layout: 'padded' },
});

export const Page = meta.story({
  render: () => ({ template: '<app-formes-espacements-page />' }),
});
