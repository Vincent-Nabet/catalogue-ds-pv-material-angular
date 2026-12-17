import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import preview from '../preview';

/**
 * Démonstration de la bannière « Non comparé à Figma » (`docs-container.ts`), chargée seulement avec `STORIES_DEMO=1`
 * (`main.ts`). `!non-compare-figma` annule le tag de la meta : la page Docs n'affiche aucune bannière.
 */
const meta = preview.meta({
  title: 'Fixtures/Tag retire',
  component: MatButton,
  tags: ['autodocs', 'non-compare-figma', '!non-compare-figma'],
  decorators: [moduleMetadata({ imports: [MatButton] })],
});

export const Exemple = meta.story({
  render: () => ({ template: `<button matButton>Bouton</button>` }),
});
