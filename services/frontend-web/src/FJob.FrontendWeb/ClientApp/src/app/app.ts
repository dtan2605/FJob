import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppConfigService } from './services/app-config.service';
import { AuthService } from './services/auth.service';
import { CvStoreService } from './services/cv-store.service';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="fj-skip" href="#fj-main">Bỏ qua điều hướng</a>

    <div class="fj-shell">
      <header class="fj-topbar">
        <div class="fj-topbar__inner">
          <a class="fj-brand" routerLink="/" aria-label="FJob — trang chủ">
            <span class="fj-brand__mark" aria-hidden="true">FJ</span>
            <span class="fj-brand__text">
              <span class="fj-brand__name">FJob</span>
              <span class="fj-brand__sub">Việc làm công nghệ</span>
            </span>
          </a>

          <nav class="fj-nav" aria-label="Điều hướng chính">
            <a routerLink="/viec-lam" routerLinkActive="is-active">Việc làm</a>
            <a routerLink="/cv" routerLinkActive="is-active">CV của bạn</a>
            @if (!authService.isAuthenticated()) {
              <a routerLink="/dang-nhap" routerLinkActive="is-active">Đăng nhập</a>
            }
          </nav>

          <div class="fj-topbar__actions">
            <button
              class="fj-icon-btn"
              type="button"
              (click)="themeService.toggle()"
              aria-label="Đổi giữa nền sáng và nền tối"
              title="Đổi giữa nền sáng và nền tối">
              <svg class="fj-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <circle cx="12" cy="12" r="4.2" />
                <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6" />
              </svg>
              <svg class="fj-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4Z" />
              </svg>
            </button>

            @if (authService.currentUser(); as user) {
              <span class="fj-account">
                <span class="fj-account__name">{{ user.username }}</span>
                <button class="fj-linkbtn" type="button" (click)="handleLogout()">Đăng xuất</button>
              </span>
            } @else {
              <a class="fj-btn fj-btn--sm" routerLink="/dang-ky">Tạo tài khoản</a>
            }
          </div>
        </div>
      </header>

      <main class="fj-main" id="fj-main">
        <div class="fj-main__inner">
          <router-outlet></router-outlet>
        </div>
      </main>

      <footer class="fj-foot">
        <div class="fj-foot__inner">
          <div class="fj-foot__brand">
            <span class="fj-foot__mark">FJob</span>
            <p>
              Tin tuyển dụng được tổng hợp từ TopCV, Indeed, CareerViet và các trang tuyển dụng khác.
              FJob không phải đơn vị tuyển dụng — mọi ứng tuyển diễn ra trên trang gốc.
            </p>
          </div>

          <nav class="fj-foot__nav" aria-label="Liên kết chân trang">
            <a routerLink="/viec-lam">Việc làm</a>
            <a routerLink="/cv">CV của bạn</a>
            <a routerLink="/dang-nhap">Tài khoản</a>
          </nav>
        </div>
      </footer>
    </div>
  `
})
export class AppComponent implements OnInit {
  protected readonly configService = inject(AppConfigService);
  protected readonly authService = inject(AuthService);
  protected readonly cvStore = inject(CvStoreService);
  protected readonly themeService = inject(ThemeService);

  async ngOnInit(): Promise<void> {
    this.themeService.initialize();
    await this.configService.loadConfig();
    await this.authService.initialize();
    this.cvStore.initialize();
  }

  protected async handleLogout(): Promise<void> {
    await this.authService.logout();
  }
}
