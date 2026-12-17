import { moduleMetadata } from '@storybook/angular-vite';
import { MatButton } from '@angular/material/button';
import preview from '../preview';

/**
 * Démonstration de la bannière « Non comparé à Figma » (`docs-container.ts`), chargée seulement avec `STORIES_DEMO=1`
 * (`main.ts`). Le tag est posé sur la story seule, pas sur la meta : seul le tag de la meta compte, la page Docs n'affiche aucune bannière.
 */
const meta = preview.meta({
  title: 'Fixtures/Tag sur une story',
  component: MatButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [MatButton] })],
});

export const Exemple = meta.story({
  tags: ['non-compare-figma'],
  render: () => ({ template: `<button matButton>Bouton</button>` }),
});
