import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import preview from '../preview';

/**
 * Démonstration de la bannière « Non comparé à Figma » (`docs-container.ts`), chargée seulement avec `STORIES_DEMO=1`
 * (`main.ts`). La meta porte le tag `non-compare-figma` : la page Docs affiche la bannière « Non comparé à Figma » au-dessus du titre.
 */
const meta = preview.meta({
  title: 'Fixtures/Meta avec le tag',
  component: MatButton,
  tags: ['autodocs', 'non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatButton] })],
});

export const Exemple = meta.story({
  render: () => ({ template: `<button matButton>Bouton</button>` }),
});
