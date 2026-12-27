import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const THEME_STORAGE_KEY = 'fjob.theme';

export type FjTheme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);

  /** Mirrors the value already applied by /theme-init.js before first paint. */
  readonly theme = signal<FjTheme>('light');

  initialize(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.theme.set(this.readAppliedTheme());
  }

  toggle(): void {
    this.apply(this.theme() === 'dark' ? 'light' : 'dark', true);
  }

  private apply(theme: FjTheme, persist: boolean): void {
    this.theme.set(theme);

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    document.documentElement.setAttribute('data-fj-theme', theme);

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#0b1220' : '#eef4f7');
    }

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // Private mode / blocked storage: the choice still applies to this page view.
      }
    }
  }

  private readAppliedTheme(): FjTheme {
    const applied = document.documentElement.getAttribute('data-fj-theme');
    if (applied === 'dark' || applied === 'light') {
      return applied;
    }

    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
