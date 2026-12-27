import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="fj-auth">
      <section class="fj-auth__intro">
        <p class="fj-kicker">Tài khoản mới</p>
        <h1>Tạo tài khoản để dùng CV và góp&nbsp;ý&nbsp;AI.</h1>
        <p>
          Bạn vẫn tìm và lọc việc làm khi chưa đăng nhập. Tài khoản chỉ cần cho phần đọc CV và đánh giá
          mức phù hợp với từng tin.
        </p>

        <ul class="fj-auth__list">
          <li>Tải CV một lần, dùng lại cho mọi tin bạn đang xem.</li>
          <li>Nhận danh sách kỹ năng còn thiếu và phần nên bổ sung vào CV.</li>
          <li>Không cần email — tài khoản chỉ gồm tên đăng nhập và mật khẩu.</li>
          <li>Nội dung CV được lưu trong trình duyệt, không hiển thị công khai.</li>
        </ul>
      </section>

      <form class="fj-card" (ngSubmit)="handleSubmit()">
        <div>
          <h2 class="fj-card__title">Tạo tài khoản</h2>
          <p class="fj-card__note">Chỉ cần tên đăng nhập và mật khẩu.</p>
        </div>

        <label class="fj-field">
          <span class="fj-label">Tên đăng nhập</span>
          <input class="fj-input" name="username" [(ngModel)]="username" autocomplete="username" required>
        </label>

        <label class="fj-field">
          <span class="fj-label">Mật khẩu</span>
          <input class="fj-input" type="password" name="password" [(ngModel)]="password" autocomplete="new-password" required>
        </label>

        <label class="fj-field">
          <span class="fj-label">Xác nhận mật khẩu</span>
          <input class="fj-input" type="password" name="confirmPassword" [(ngModel)]="confirmPassword" autocomplete="new-password" required>
        </label>

        @if (message) {
          <div class="fj-form-msg" [class.fj-form-msg--bad]="tone === 'danger'">{{ message }}</div>
        }

        <button class="fj-btn fj-btn--primary fj-btn--block" type="submit" [disabled]="isLoading">
          {{ isLoading ? 'Đang tạo tài khoản…' : 'Tạo tài khoản' }}
        </button>

        <p class="fj-switch">
          Đã có tài khoản?
          <a routerLink="/dang-nhap">Đăng nhập</a>
        </p>
      </form>
    </div>
  `
})
export class RegisterPageComponent {
  protected username = '';
  protected password = '';
  protected confirmPassword = '';
  protected message = '';
  protected tone: 'success' | 'danger' = 'success';
  protected isLoading = false;

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected async handleSubmit(): Promise<void> {
    if (this.password !== this.confirmPassword) {
      this.tone = 'danger';
      this.message = 'Mật khẩu xác nhận không khớp.';
      return;
    }

    this.isLoading = true;
    this.message = '';

    try {
      await this.authService.register({
        username: this.username.trim(),
        password: this.password,
        confirmPassword: this.confirmPassword
      });

      await this.router.navigateByUrl('/dang-nhap');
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
      if (httpError.status === 409) {
        return 'Tên đăng nhập đã tồn tại. Hãy chọn tên khác.';
      }
    }

    return 'Không thể tạo tài khoản vào lúc này.';
  }
}
