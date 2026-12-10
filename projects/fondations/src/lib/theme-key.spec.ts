import { TestBed } from '@angular/core/testing';
import { FONDATIONS_THEME, injectIsDesignSystem, injectThemeKey, provideHtmlClassTheme } from './theme-key';

describe('provideHtmlClassTheme', () => {
  const html = document.documentElement;

  beforeEach(() => {
    html.className = 'theme-app scheme-light density-0';
    TestBed.configureTestingModule({
      providers: [provideHtmlClassTheme({ isDesignSystem: (classes) => classes.contains('theme-app') })],
    });
  });

  afterEach(() => {
    html.className = '';
  });

  /** `MutationObserver` notifie en micro-tâche. */
  const flush = () => new Promise<void>((resolve) => setTimeout(resolve));

  it('should provide the contract through FONDATIONS_THEME and the inject helpers', () => {
    const theme = TestBed.inject(FONDATIONS_THEME);
    expect(TestBed.runInInjectionContext(() => injectThemeKey())).toBe(theme.key);
    expect(TestBed.runInInjectionContext(() => injectIsDesignSystem())).toBe(theme.isDesignSystem);
  });

  it('should change the key when the classes of <html> change', async () => {
    const { key } = TestBed.inject(FONDATIONS_THEME);
    const before = key();
    expect(before).toContain('scheme-light');

    html.classList.replace('scheme-light', 'scheme-dark');
    await flush();

    expect(key()).not.toBe(before);
    expect(key()).toContain('scheme-dark');
  });

  it('should follow the theme to say whether it is a design system theme', async () => {
    const { isDesignSystem } = TestBed.inject(FONDATIONS_THEME);
    expect(isDesignSystem()).toBe(true);

    html.classList.replace('theme-app', 'theme-azur');
    await flush();

    expect(isDesignSystem()).toBe(false);
  });
});
