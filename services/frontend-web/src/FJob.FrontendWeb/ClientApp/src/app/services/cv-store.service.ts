import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SearchResultItem } from '../models';

const CV_STORAGE_KEY = 'fjob.cv_text';
const CV_NAME_STORAGE_KEY = 'fjob.cv_name';

/**
 * Different sources spell the same technology in different ways. Matching on a
 * canonical token keeps "dotnet", ".NET" and "ASP.NET" from being counted as
 * three separate skills.
 */
const SKILL_ALIASES: Record<string, string> = {
  '.net': 'dotnet',
  'asp.net': 'dotnet',
  dotnet: 'dotnet',
  'c#': 'csharp',
  'csharp': 'csharp',
  js: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  node: 'nodejs',
  nodejs: 'nodejs',
  'node.js': 'nodejs',
  angularjs: 'angular',
  reactjs: 'react',
  vuejs: 'vue',
  postgres: 'postgresql',
  postgresql: 'postgresql',
  k8s: 'kubernetes',
  golang: 'go',
  mssql: 'sqlserver'
};

/** Tags that carry no signal about a candidate's stack. */
const GENERIC_TAGS = new Set(['it', 'job', 'jobs', 'viec', 'tuyen', 'dung', 'other', 'khac']);

@Injectable({ providedIn: 'root' })
export class CvStoreService {
  private readonly platformId = inject(PLATFORM_ID);

  readonly cvText = signal('');
  readonly cvFileName = signal('');

  initialize(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.cvText.set(localStorage.getItem(CV_STORAGE_KEY) ?? '');
    this.cvFileName.set(localStorage.getItem(CV_NAME_STORAGE_KEY) ?? '');
  }

  apply(text: string, fileName = ''): void {
    const normalizedText = text.trim();
    this.cvText.set(normalizedText);
    this.cvFileName.set(normalizedText ? fileName : '');
    this.persist();
  }

  clear(): void {
    this.cvText.set('');
    this.cvFileName.set('');
    this.persist();
  }

  hasCv(): boolean {
    return this.cvText().trim().length > 0;
  }

  /**
   * Job tags that actually appear in the saved CV. This is a plain text check
   * that runs locally — it is not a model score, so it is presented as a list
   * of overlapping skills rather than a percentage.
   */
  matchedSkills(item: SearchResultItem): string[] {
    if (!this.hasCv()) {
      return [];
    }

    const cvTokens = this.tokenize(this.cvText());
    if (cvTokens.size === 0) {
      return [];
    }

    return (item.tags ?? []).filter((tag) => {
      const tokens = [...this.tokenize(tag)].filter((token) => !GENERIC_TAGS.has(token));

      return tokens.length > 0 && tokens.every((token) => cvTokens.has(token));
    });
  }

  private persist(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    localStorage.setItem(CV_STORAGE_KEY, this.cvText());
    localStorage.setItem(CV_NAME_STORAGE_KEY, this.cvFileName());
  }

  private tokenize(value: string | null | undefined): Set<string> {
    const normalized = (value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, ' ');

    const tokens = normalized
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length >= 2 && /[a-z0-9]/.test(token))
      .map((token) => SKILL_ALIASES[token] ?? token);

    return new Set(tokens);
  }
}
