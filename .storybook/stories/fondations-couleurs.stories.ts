import { moduleMetadata } from '@storybook/angular-vite';
import { CouleursPage } from '@isagri/catalogue-fondations/pages';
import preview from '../preview';

/**
 * Page « Couleurs » de @isagri/catalogue-fondations, rendue telle que le catalogue l'affiche.
 * Les valeurs sont lues dans les feuilles de styles chargées par Storybook : changer de thème ou de mode dans
 * la barre d'outils les relit.
 */
const meta = preview.meta({
  title: 'Fondations/Couleurs',
  component: CouleursPage,
  decorators: [moduleMetadata({ imports: [CouleursPage] })],
  parameters: { layout: 'padded' },
});

export const Page = meta.story({
  render: () => ({ template: '<app-couleurs-page />' }),
});
