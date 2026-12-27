import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfig } from '../models';

const HOSTED_API_BASE_URL = 'https://fjob-api.minhthu18.id.vn';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private readonly httpClient = inject(HttpClient);

  private config: AppConfig = this.fallbackConfig();

  async loadConfig(): Promise<AppConfig> {
    try {
      this.config = await firstValueFrom(this.httpClient.get<AppConfig>('/api/config'));
    } catch {
      // Static hosting, local dev without the SSR host, or a gateway hiccup:
      // fall back to a base URL that still works for the current environment.
      this.config = this.fallbackConfig();
    }

    return this.config;
  }

  get snapshot(): AppConfig {
    return this.config;
  }

  private fallbackConfig(): AppConfig {
    return {
      apiGatewayBaseUrl: this.resolveFallbackBaseUrl(),
      appName: 'FJob',
      renderingMode: 'angular-ssr'
    };
  }

  /**
   * On `ng serve` the gateway is reached through dev-server proxying, so a
   * same-origin base ("") is correct. Everywhere else we call the public host.
   */
  private resolveFallbackBaseUrl(): string {
    if (typeof window === 'undefined') {
      return HOSTED_API_BASE_URL;
    }

    const host = window.location.hostname;
    const isLocalDev = host === 'localhost' || host === '127.0.0.1' || host === '::1';

    return isLocalDev ? '' : HOSTED_API_BASE_URL;
  }
}
