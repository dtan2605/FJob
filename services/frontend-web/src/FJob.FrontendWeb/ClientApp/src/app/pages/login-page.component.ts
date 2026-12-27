import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="fj-auth">
      <section class="fj-auth__intro">
        <p class="fj-kicker">Tài khoản</p>
        <h1>Đăng nhập để dùng CV và đánh giá mức phù hợp.</h1>
        <p>
          Tài khoản FJob dành cho những tính năng cần máy chủ: đọc CV bạn tải lên và gợi ý cải thiện CV
          theo từng tin tuyển dụng.
        </p>

        <ul class="fj-auth__list">
          <li>So khớp CV với tin đang xem và biết ngay kỹ năng nào còn thiếu.</li>
          <li>Tải CV dạng PDF hoặc DOCX để FJob đọc phần nội dung.</li>
          <li>Tìm và lọc việc làm không cần tài khoản — chỉ CV và góp ý AI mới cần đăng nhập.</li>
        </ul>
      </section>

      <form class="fj-card" (ngSubmit)="handleSubmit()">
        <div>
          <h2 class="fj-card__title">Đăng nhập</h2>
          <p class="fj-card__note">Dùng tên đăng nhập và mật khẩu bạn đã tạo.</p>
        </div>

        <label class="fj-field">
          <span class="fj-label">Tên đăng nhập</span>
          <input class="fj-input" name="username" [(ngModel)]="username" autocomplete="username" required>
        </label>

        <label class="fj-field">
          <span class="fj-label">Mật khẩu</span>
          <input class="fj-input" type="password" name="password" [(ngModel)]="password" autocomplete="current-password" required>
        </label>

        @if (message) {
          <div class="fj-form-msg" [class.fj-form-msg--bad]="tone === 'danger'">{{ message }}</div>
        }

        <button class="fj-btn fj-btn--primary fj-btn--block" type="submit" [disabled]="isLoading">
          {{ isLoading ? 'Đang xác thực…' : 'Đăng nhập' }}
        </button>

        <p class="fj-switch">
          Chưa có tài khoản?
          <a routerLink="/dang-ky">Tạo tài khoản</a>
        </p>
      </form>
    </div>
  `
})
export class LoginPageComponent {
  protected username = '';
  protected password = '';
  protected message = '';
  protected tone: 'success' | 'danger' = 'success';
  protected isLoading = false;

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected async handleSubmit(): Promise<void> {
    this.isLoading = true;
    this.message = '';

    try {
      await this.authService.login({
        username: this.username.trim(),
        password: this.password
      });

      await this.router.navigateByUrl('/viec-lam');
    } catch (error: unknown) {
      this.tone = 'danger';
      this.message = this.extractErrorMessage(error);
    } finally {
      this.isLoading = false;
    }
  }

  private extractErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      const httpError = error as { status?: number };
      if (httpError.status === 401) {
        return 'Tên đăng nhập hoặc mật khẩu chưa chính xác.';
      }
    }

    return 'Đăng nhập thất bại. Vui lòng thử lại.';
  }
}
