import { Component, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CvStoreService } from '../services/cv-store.service';
import { AppConfigService } from '../services/app-config.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-cv-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <header class="fj-page-head">
      <div class="fj-page-head__main">
        <p class="fj-kicker">Hồ sơ ứng tuyển</p>
        <h1 class="fj-page-title">CV của bạn</h1>
        <p class="fj-lede">
          Nội dung CV dùng để đối chiếu kỹ năng với từng tin và gợi ý phần còn thiếu. CV chỉ được lưu trong
          trình duyệt này, không hiển thị cho nhà tuyển dụng.
        </p>
      </div>
    </header>

    <div class="fj-split">
      @if (!authService.isAuthenticated()) {
        <div class="fj-gate">
          <p class="fj-kicker">Cần đăng nhập</p>
          <h2>Đăng nhập để dùng CV và đánh giá AI</h2>
          <p>
            FJob yêu cầu tài khoản cho phần đánh giá vì nội dung CV được gửi tới máy chủ để phân tích.
            Nội dung CV vẫn chỉ nằm trong trình duyệt của bạn, không gắn với hồ sơ tài khoản.
          </p>
          <div class="fj-gate__actions">
            <a class="fj-btn fj-btn--primary" routerLink="/dang-nhap">Đăng nhập</a>
            <a class="fj-btn" routerLink="/dang-ky">Tạo tài khoản</a>
          </div>
        </div>
      } @else {
        <section class="fj-editor">
          <div class="fj-field">
            <span class="fj-label">Tệp CV</span>
            <div class="fj-file">
              <input
                #cvFileInput
                type="file"
                accept=".txt,.md,.html,.htm,.json,.rtf,.docx,.pdf"
                hidden
                (change)="handleCvFileChange($event)">
              <button class="fj-btn fj-btn--sm" type="button" (click)="cvFileInput.click()">Chọn tệp</button>
              <span class="fj-file__name">
                {{ cvStore.cvFileName() || 'Chưa chọn tệp — hỗ trợ .pdf, .docx, .txt, .md' }}
              </span>
            </div>
            <span class="fj-hint">FJob đọc chữ từ tệp rồi lưu bản văn bản; tệp gốc không được giữ lại.</span>
          </div>

          <label class="fj-field">
            <span class="fj-label">Nội dung CV</span>
            <textarea
              class="fj-textarea"
              name="cvText"
              rows="18"
              [(ngModel)]="cvTextDraft"
              placeholder="Dán nội dung CV: kinh nghiệm, kỹ năng, học vấn, dự án…"></textarea>
          </label>

          <div class="fj-editor__foot">
            <div class="fj-editor__counts">
              <span>{{ wordCount }} từ</span>
              <span>{{ cvTextDraft.length }} ký tự</span>
              <span>{{ cvStore.hasCv() ? 'Đã lưu' : 'Chưa lưu' }}</span>
            </div>

            <div class="fj-file">
              @if (cvStore.hasCv()) {
                <button class="fj-btn fj-btn--sm fj-btn--danger" type="button" (click)="clearCv()">Xoá CV</button>
              }
              <button class="fj-btn fj-btn--primary" type="button" (click)="applyCvText()" [disabled]="!cvTextDraft.trim()">
                Lưu CV
              </button>
            </div>
          </div>

          @if (cvStore.hasCv()) {
            <p class="fj-hint">
              CV đã lưu trong trình duyệt này.
              <a class="fj-link" routerLink="/viec-lam">Đối chiếu với tin đang tuyển →</a>
            </p>
          }
        </section>
      }

      <aside>
        <div class="fj-section-head">
          <h2>Cách FJob dùng CV</h2>
        </div>

        <div class="fj-aside-notes">
          <div class="fj-note">
            <strong>Đối chiếu kỹ năng</strong>
            <p>
              FJob so kỹ năng ghi trong tin với nội dung CV và liệt kê những kỹ năng trùng. Phép so khớp
              chạy ngay trên máy bạn.
            </p>
          </div>

          <div class="fj-note">
            <strong>Góp ý bằng AI</strong>
            <p>
              Khi bạn bấm đánh giá một tin, nội dung CV và tin tuyển dụng được gửi tới máy chủ FJob để
              phân tích điểm mạnh, kỹ năng thiếu và phần nên bổ sung.
            </p>
          </div>

          <div class="fj-note">
            <strong>Không phải đơn ứng tuyển</strong>
            <p>
              CV không được gửi cho nhà tuyển dụng. Mọi ứng tuyển diễn ra trên trang gốc của tin tuyển
              dụng.
            </p>
          </div>
        </div>
      </aside>
    </div>
  `
})
export class CvPageComponent {
  protected readonly cvStore = inject(CvStoreService);
  protected readonly configService = inject(AppConfigService);
  protected readonly http = inject(HttpClient);
  protected readonly authService = inject(AuthService);

  protected cvTextDraft = '';

  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.cvStore.initialize();
      this.cvTextDraft = this.cvStore.cvText();
    }
  }

  protected get wordCount(): number {
    const trimmed = this.cvTextDraft.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  protected async handleCvFileChange(event: Event): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const name = file.name ?? '';
    const form = new FormData();
    form.append('file', file);

    try {
      const headers = this.authService.getAccessToken()
        ? { headers: new HttpHeaders({ Authorization: `Bearer ${this.authService.getAccessToken()}` }) }
        : {};

      const response = await firstValueFrom(this.http.post<{ text?: string }>(
        `${this.configService.snapshot.apiGatewayBaseUrl}/api/uploads/parse-cv`,
        form,
        headers
      ));

      const text = response?.text ?? '';
      if (text) {
        this.cvTextDraft = text;
        this.cvStore.apply(text, name);
      } else {
        this.cvTextDraft = await file.text();
        this.cvStore.apply(this.cvTextDraft, name);
      }
    } catch {
      this.cvTextDraft = await file.text();
      this.cvStore.apply(this.cvTextDraft, name);
    } finally {
      input.value = '';
    }
  }

  protected applyCvText(): void {
    this.cvStore.apply(this.cvTextDraft, this.cvStore.cvFileName());
  }

  protected clearCv(): void {
    this.cvTextDraft = '';
    this.cvStore.clear();
  }
}
