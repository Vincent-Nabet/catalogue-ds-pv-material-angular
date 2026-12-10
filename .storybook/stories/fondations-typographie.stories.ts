import { moduleMetadata } from '@storybook/angular-vite';
import { TypographiePage } from '@isagri/catalogue-fondations/pages';
import preview from '../preview';

/**
 * Page « Typographie » de @isagri/catalogue-fondations, rendue telle que le catalogue l'affiche.
 * Les valeurs sont lues dans les feuilles de styles chargées par Storybook : changer de thème ou de mode dans
 * la barre d'outils les relit.
 */
const meta = preview.meta({
  title: 'Fondations/Typographie',
  component: TypographiePage,
  decorators: [moduleMetadata({ imports: [TypographiePage] })],
  parameters: { layout: 'padded' },
});

export const Page = meta.story({
  render: () => ({ template: '<app-typographie-page />' }),
});
