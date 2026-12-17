import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import preview from '../preview';

/**
 * Démonstration de la bannière « Non comparé à Figma » (`docs-container.ts`), chargée seulement avec `STORIES_DEMO=1`
 * (`main.ts`). La meta ne porte pas le tag : la page Docs n'affiche aucune bannière.
 */
const meta = preview.meta({
  title: 'Fixtures/Meta sans le tag',
  component: MatButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatButton] })],
});

export const Exemple = meta.story({
  render: () => ({ template: `<button matButton>Bouton</button>` }),
});
