import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import {
  CvAdviceResponse,
  DEFAULT_PAGE_SIZE,
  MAX_CRAWL_PAGES,
  MIN_CRAWL_PAGES,
  SearchQueryState,
  SearchResultsState,
  SearchResultItem
} from '../models';
import { SearchService } from '../services/search.service';
import { AppConfigService } from '../services/app-config.service';
import { CvStoreService } from '../services/cv-store.service';
import { CvAdviceService } from '../services/cv-advice.service';
import { AuthService } from '../services/auth.service';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { absoluteDate, formatSalary, relativeDate } from '../format';

interface SourceOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-jobs-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <header class="fj-page-head">
      <div class="fj-page-head__main">
        <p class="fj-kicker">Tìm kiếm</p>
        <h1 class="fj-page-title">Việc làm</h1>
        <p class="fj-lede">
          Lọc theo vị trí, địa điểm, mức lương và kỹ năng. Mỗi tin đều dẫn về bài đăng gốc để bạn ứng tuyển
          trực tiếp.
        </p>
      </div>
    </header>

    <div class="fj-jobs-layout">
      <aside class="fj-rail">
        <form class="fj-filters" (ngSubmit)="handleSubmit()">
          <div class="fj-filters__head">
            <span class="fj-filters__title">Bộ lọc</span>
            <button class="fj-linkbtn" type="button" (click)="resetFilters()">Xoá bộ lọc</button>
          </div>

          <label class="fj-field">
            <span class="fj-label">Từ khoá</span>
            <input
              class="fj-input"
              name="keyword"
              [(ngModel)]="query.keyword"
              placeholder=".NET, React, intern…">
          </label>

          <label class="fj-field">
            <span class="fj-label">Địa điểm</span>
            <input
              class="fj-input"
              name="location"
              [(ngModel)]="query.location"
              placeholder="Hà Nội, Đà Nẵng…">
          </label>

          <label class="fj-field">
            <span class="fj-label">Kỹ năng</span>
            <input
              class="fj-input"
              name="tagsText"
              [(ngModel)]="query.tagsText"
              placeholder="dotnet, java, angular">
          </label>

          <div class="fj-field">
            <span class="fj-label">Nguồn</span>
            <div class="fj-checks">
              @for (source of sourceOptions; track source.value) {
                <label class="fj-check">
                  <input
                    type="checkbox"
                    [checked]="hasSource(source.value)"
                    (change)="toggleSource(source.value)">
                  <span>{{ source.label }}</span>
                </label>
              }
            </div>
          </div>

          <div class="fj-grid-2">
            <label class="fj-field">
              <span class="fj-label">Lương từ (triệu)</span>
              <input class="fj-input" type="number" min="0" step="1" name="salaryMin" [(ngModel)]="query.salaryMin">
            </label>

            <label class="fj-field">
              <span class="fj-label">Lương đến (triệu)</span>
              <input class="fj-input" type="number" min="0" step="1" name="salaryMax" [(ngModel)]="query.salaryMax">
            </label>
          </div>

          <label class="fj-field">
            <span class="fj-label">Ngày đăng</span>
            <select class="fj-select" name="postedWithinDays" [(ngModel)]="query.postedWithinDays">
              <option value="">Mọi lúc</option>
              <option value="7">7 ngày gần nhất</option>
              <option value="14">14 ngày gần nhất</option>
              <option value="30">30 ngày gần nhất</option>
            </select>
          </label>

          <div class="fj-filters__actions">
            <button class="fj-btn fj-btn--primary fj-btn--block" type="submit" [disabled]="isLoading">
              {{ isLoading ? 'Đang tìm…' : 'Tìm việc' }}
            </button>
            <button class="fj-btn fj-btn--block" type="button" (click)="handleAddFilter()" [disabled]="isLoading">
              Chỉ lọc dữ liệu đã có
            </button>
            <span class="fj-hint">
              “Tìm việc” lấy thêm tin mới từ các nguồn nên mất vài giây. “Chỉ lọc” tìm ngay trong dữ liệu
              FJob đã thu thập.
            </span>
          </div>

          <details class="fj-details">
            <summary>Tuỳ chọn thu thập</summary>
            <div class="fj-details__body">
              <label class="fj-field">
                <span class="fj-label">Số trang mỗi nguồn: {{ query.maxPages }}</span>
                <input
                  class="fj-range"
                  type="range"
                  name="maxPages"
                  [min]="minCrawlPages"
                  [max]="maxCrawlPages"
                  [(ngModel)]="query.maxPages">
                <span class="fj-hint">Tăng để phủ rộng hơn, giảm để có kết quả nhanh hơn.</span>
              </label>
            </div>
          </details>
        </form>

        <section class="fj-cvbox" aria-label="CV dùng để so khớp">
          <div class="fj-filters__head">
            <span class="fj-filters__title">CV của bạn</span>
            <a class="fj-linkbtn" routerLink="/cv">Trang CV</a>
          </div>

          @if (!authService.isAuthenticated()) {
            <p class="fj-hint">Đăng nhập để so khớp CV với từng tin và dùng góp ý AI.</p>
            <div class="fj-cvbox__actions">
              <a class="fj-btn fj-btn--sm" routerLink="/dang-nhap">Đăng nhập</a>
            </div>
          } @else {
            <div class="fj-cvbox__row">
              <span class="fj-cvbox__name">
                {{ cvStore.cvFileName() || (cvStore.hasCv() ? 'CV nhập tay' : 'Chưa có CV') }}
              </span>
            </div>

            <div class="fj-cvbox__actions">
              <input
                #cvFileInput
                type="file"
                accept=".txt,.md,.html,.htm,.json,.rtf,.docx,.pdf"
                hidden
                (change)="handleCvFileChange($event)">
              <button class="fj-btn fj-btn--sm" type="button" (click)="cvFileInput.click()">Tải tệp</button>
              @if (cvStore.hasCv()) {
                <button class="fj-btn fj-btn--sm fj-btn--ghost" type="button" (click)="clearCv()">Xoá</button>
              }
            </div>

            <details class="fj-details">
              <summary>Dán nội dung CV</summary>
              <div class="fj-details__body">
                <label class="fj-field">
                  <span class="fj-label">Nội dung CV</span>
                  <textarea
                    class="fj-textarea"
                    name="cvText"
                    rows="7"
                    [(ngModel)]="cvTextDraft"
                    placeholder="Dán nội dung CV để so khớp với từng tin…"></textarea>
                </label>
                <div class="fj-cvbox__actions">
                  <button class="fj-btn fj-btn--sm" type="button" (click)="applyCvText()">Áp dụng</button>
                </div>
              </div>
            </details>

            <p class="fj-hint">Kỹ năng trùng được đối chiếu trong trình duyệt từ nội dung CV bạn lưu.</p>
          }
        </section>
      </aside>

      <section class="fj-results">
        <div class="fj-results__bar">
          <div class="fj-results__count">{{ countLabel() }} <span>{{ countNote() }}</span></div>

          <div class="fj-results__tools">
            <label class="fj-label" for="fj-sort">Sắp xếp</label>
            <select
              id="fj-sort"
              class="fj-select"
              name="sortBy"
              [(ngModel)]="query.sortBy"
              (ngModelChange)="handleSortChange()">
              <option value="relevance">Liên quan</option>
              <option value="recent">Mới nhất</option>
            </select>
          </div>
        </div>

        @if (errorMessage) {
          <div class="fj-notice fj-notice--danger">
            <strong>Không tải được</strong>
            <span>{{ errorMessage }}</span>
          </div>
        }

        @if (!isLoading && !hasSearched) {
          <div class="fj-state">
            <h3>Chưa có truy vấn</h3>
            <p>Chọn bộ lọc bên trái rồi bấm “Tìm việc”, hoặc “Chỉ lọc dữ liệu đã có” để xem ngay những tin đang nằm trong chỉ mục.</p>
          </div>
        }

        @if (isLoading && !results.items.length) {
          <div class="fj-state">
            <h3>Đang tìm việc</h3>
            <p>Đang truy vấn chỉ mục việc làm qua API Gateway.</p>
          </div>
        }

        @if (!isLoading && hasSearched && !results.items.length && !errorMessage) {
          <div class="fj-state">
            <h3>Không có tin nào khớp</h3>
            <p>Nới điều kiện lọc, bớt kỹ năng hoặc chuyển sang “Tìm việc” để lấy thêm dữ liệu mới từ các nguồn.</p>
          </div>
        }

        @if (results.items.length) {
          <div class="fj-jobs" [class.is-busy]="isLoading" [attr.aria-busy]="isLoading">
            @for (item of results.items; track jobKey(item)) {
              <article class="fj-job">
                <div class="fj-job__body">
                  <h2 class="fj-job__title">
                    <a [href]="item.url" target="_blank" rel="noopener noreferrer">{{ item.title }}</a>
                  </h2>

                  <p class="fj-job__company">{{ item.company }}</p>

                  <div class="fj-job__inline-meta">
                    <span>{{ item.location || 'Không rõ địa điểm' }}</span>
                    <span [title]="absoluteOf(item.postedAtUtc)">{{ postedOf(item) }}</span>
                    <span>{{ item.source }}</span>
                    <span class="is-salary">{{ salaryOf(item) }}</span>
                  </div>

                  @if (hasUsefulDescription(item)) {
                    <p class="fj-job__desc">{{ item.description }}</p>
                  }

                  @if (item.tags.length) {
                    <div class="fj-tags">
                      @for (tag of item.tags; track tag) {
                        <span class="fj-tag">{{ tag }}</span>
                      }
                    </div>
                  }

                  @if (cvStore.hasCv() && matchedSkillsOf(item).length) {
                    <p class="fj-job__matchline">
                      <span>Trùng với CV</span>
                      <b>{{ matchedSkillsOf(item).join(' · ') }}</b>
                    </p>
                  }

                  <div class="fj-job__actions">
                    <a class="fj-link" [href]="item.url" target="_blank" rel="noopener noreferrer">Xem tin gốc ↗</a>

                    <button class="fj-linkbtn" type="button" (click)="toggleDetail(item)">
                      {{ isDetailOpen(item) ? 'Thu gọn' : 'Chi tiết' }}
                    </button>

                    @if (cvStore.hasCv() && authService.isAuthenticated()) {
                      <button
                        class="fj-btn fj-btn--sm"
                        type="button"
                        (click)="toggleAdvice(item)"
                        [disabled]="isAdviceLoading(item)">
                        {{ adviceLabel(item) }}
                      </button>
                    }
                  </div>
                </div>

                @if (isDetailOpen(item)) {
                  <div class="fj-detail">
                    <dl class="fj-facts">
                      <div>
                        <dt>Địa điểm</dt>
                        <dd>{{ item.location || 'Không rõ' }}</dd>
                      </div>
                      <div>
                        <dt>Đăng ngày</dt>
                        <dd>{{ absoluteOf(item.postedAtUtc) }}</dd>
                      </div>
                      <div>
                        <dt>Nguồn</dt>
                        <dd>{{ item.source }}</dd>
                      </div>
                      <div>
                        <dt>Kỹ năng</dt>
                        <dd>{{ item.tags.length ? item.tags.join(', ') : 'Không có' }}</dd>
                      </div>
                    </dl>

                    @if (item.description.length > 200) {
                      <p class="fj-detail__desc">{{ item.description }}</p>
                    }

                    <p class="fj-hint">
                      Nội dung đầy đủ và form ứng tuyển nằm trên trang gốc —
                      <a class="fj-link" [href]="item.url" target="_blank" rel="noopener noreferrer">mở {{ item.source }} ↗</a>
                    </p>

                    @if (isAdviceExpanded(item)) {
                      @let advice = adviceFor(item);

                      <div class="fj-advice" aria-live="polite">
                        @if (isAdviceLoading(item)) {
                          <p class="fj-advice__summary">
                            Đang phân tích CV với tin này… Lần đánh giá đầu thường mất 30–60 giây.
                          </p>
                        } @else if (adviceError(item)) {
                          <p class="fj-advice__summary">{{ adviceError(item) }}</p>
                        } @else if (advice) {
                          <div class="fj-advice__head">
                            <span class="fj-advice__score">{{ advice.matchPercent }}%</span>
                            <span class="fj-mono">AI đánh giá mức phù hợp</span>
                          </div>

                          <p class="fj-advice__summary">{{ advice.summary }}</p>

                          <div class="fj-advice__grid">
                            <div>
                              <h3>Điểm mạnh</h3>
                              <ul>
                                @for (strength of advice.strengths; track strength) {
                                  <li>{{ strength }}</li>
                                }
                              </ul>
                            </div>

                            <div>
                              <h3>Kỹ năng còn thiếu</h3>
                              <ul>
                                @for (missing of advice.missingSkills; track missing) {
                                  <li>{{ missing }}</li>
                                }
                              </ul>
                            </div>

                            <div>
                              <h3>Nên bổ sung</h3>
                              <ul>
                                @for (improvement of advice.improvements; track improvement) {
                                  <li>{{ improvement }}</li>
                                }
                              </ul>
                            </div>
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </article>
            }
          </div>

          <div class="fj-pagination">
            <span class="fj-mono">Trang {{ results.page }} / {{ totalPages() }}</span>

            <div class="fj-pager">
              <button type="button" (click)="handlePreviousPage()" [disabled]="!canGoPrevious" aria-label="Trang trước">←</button>

              @for (page of pageNumbers(); track page) {
                <button
                  type="button"
                  [class.is-active]="page === query.page"
                  (click)="goToPage(page)">
                  {{ page }}
                </button>
              }

              <button type="button" (click)="handleNextPage()" [disabled]="!canGoNext" aria-label="Trang sau">→</button>
            </div>
          </div>
        }
      </section>
    </div>
  `
})
export class JobsPageComponent implements OnInit {
  protected readonly minCrawlPages = MIN_CRAWL_PAGES;
  protected readonly maxCrawlPages = MAX_CRAWL_PAGES;
  protected readonly sourceOptions: SourceOption[] = [
    { value: 'Topcv', label: 'TopCV' },
    { value: 'Indeed', label: 'Indeed' },
    { value: 'Careerviet', label: 'CareerViet' },
    { value: 'Vieclam24h', label: 'Vieclam24h' }
  ];

  protected query: SearchQueryState = this.createDefaultQuery();
  protected results: SearchResultsState = {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE
  };
  protected isLoading = false;
  protected hasSearched = false;
  protected errorMessage = '';
  protected cvTextDraft = '';

  protected readonly searchService = inject(SearchService);
  protected readonly configService = inject(AppConfigService);
  protected readonly cvStore = inject(CvStoreService);
  protected readonly cvAdviceService = inject(CvAdviceService);
  protected readonly authService = inject(AuthService);
  protected readonly http = inject(HttpClient);

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly adviceStateByJob: Record<string, CvAdviceResponse | undefined> = {};
  private readonly adviceLoadingStateByJob: Record<string, boolean | undefined> = {};
  private readonly adviceErrorStateByJob: Record<string, string | undefined> = {};
  private readonly adviceExpandedStateByJob: Record<string, boolean | undefined> = {};
  private readonly detailStateByJob: Record<string, boolean | undefined> = {};

  async ngOnInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.cvStore.initialize();
    this.cvTextDraft = this.cvStore.cvText();

    this.route.queryParams.subscribe(() => {
      this.query = this.readQueryFromRoute();
    });

    // Shared or bookmarked URLs (?keyword= react&page=2) must run immediately.
    if (this.route.snapshot.queryParamMap.keys.length > 0) {
      await this.runSearch({ ...this.query, triggerCrawl: false, filterOnly: true });
    }
  }

  protected async handleSubmit(): Promise<void> {
    // Search the existing index from the browser. Crawling is asynchronous on
    // production and waiting for it inside this request can exceed Cloudflare's
    // timeout, which surfaces as a misleading CORS error in the browser.
    const nextQuery = { ...this.query, page: 1, triggerCrawl: false, filterOnly: true };
    await this.navigateWithQuery(nextQuery);
    await this.runSearch(nextQuery);
  }

  protected async handleAddFilter(): Promise<void> {
    // Filter only: never trigger a crawl, query what is already indexed.
    const nextQuery = { ...this.query, page: 1, triggerCrawl: false, filterOnly: true };
    await this.navigateWithQuery(nextQuery);
    await this.runSearch(nextQuery);
  }

  protected async handleSortChange(): Promise<void> {
    const nextQuery = { ...this.query, page: 1 };
    await this.navigateWithQuery(nextQuery);
    await this.runSearch(nextQuery);
  }

  protected async resetFilters(): Promise<void> {
    this.query = this.createDefaultQuery();
    await this.navigateWithQuery(this.query);
    await this.runSearch({ ...this.query, triggerCrawl: false, filterOnly: true });
  }

  protected async handlePreviousPage(): Promise<void> {
    if (!this.canGoPrevious) {
      return;
    }

    const nextQuery = { ...this.query, page: this.query.page - 1 };
    await this.navigateWithQuery(nextQuery);
    await this.runSearch(nextQuery);
  }

  protected async handleNextPage(): Promise<void> {
    if (!this.canGoNext) {
      return;
    }

    const nextQuery = { ...this.query, page: this.query.page + 1 };
    await this.navigateWithQuery(nextQuery);
    await this.runSearch(nextQuery);
  }

  protected async goToPage(page: number): Promise<void> {
    if (page === this.query.page || page < 1 || this.isLoading) {
      return;
    }

    const nextQuery = { ...this.query, page };
    await this.navigateWithQuery(nextQuery);
    await this.runSearch(nextQuery);
  }

  protected hasSource(source: string): boolean {
    return this.query.sourcesText
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
      .includes(source.toLowerCase());
  }

  protected toggleSource(source: string): void {
    const selected = this.query.sourcesText
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    const next = this.hasSource(source)
      ? selected.filter((value) => value.toLowerCase() !== source.toLowerCase())
      : [...selected, source];

    this.query.sourcesText = next.join(', ');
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

    this.resetAdviceState();
  }

  protected applyCvText(): void {
    this.cvStore.apply(this.cvTextDraft, this.cvStore.cvFileName());
    this.resetAdviceState();
  }

  protected clearCv(): void {
    this.cvTextDraft = '';
    this.cvStore.clear();
    this.resetAdviceState();
  }

  protected salaryOf(item: SearchResultItem): string {
    return formatSalary(item);
  }

  protected postedOf(item: SearchResultItem): string {
    return relativeDate(item.postedAtUtc);
  }

  protected absoluteOf(value?: string | null): string {
    return absoluteDate(value);
  }

  protected matchedSkillsOf(item: SearchResultItem): string[] {
    return this.cvStore.matchedSkills(item);
  }

  /**
   * Sources often hand back a one-line call to action ("Ứng tuyển ngay") as the
   * description. Showing that as a description adds nothing, so only render
   * snippets that carry actual information.
   */
  protected hasUsefulDescription(item: SearchResultItem): boolean {
    const description = (item.description ?? '').trim();

    return description.length >= 60 && !/^(ứng tuyển ngay|apply now|nộp hồ sơ)/i.test(description);
  }

  protected toggleDetail(item: SearchResultItem): void {
    const key = this.jobKey(item);
    this.detailStateByJob[key] = this.detailStateByJob[key] !== true;
  }

  protected isDetailOpen(item: SearchResultItem): boolean {
    return this.detailStateByJob[this.jobKey(item)] === true;
  }

  protected async toggleAdvice(item: SearchResultItem): Promise<void> {
    if (!this.cvStore.hasCv()) {
      return;
    }

    const key = this.jobKey(item);
    const isExpanded = this.adviceExpandedStateByJob[key] === true;

    this.detailStateByJob[key] = true;
    this.adviceExpandedStateByJob[key] = !isExpanded;

    if (isExpanded || this.adviceStateByJob[key] || this.adviceLoadingStateByJob[key]) {
      return;
    }

    this.adviceLoadingStateByJob[key] = true;
    this.adviceErrorStateByJob[key] = undefined;

    try {
      this.adviceStateByJob[key] = await this.cvAdviceService.getAdvice({
        cvText: this.cvStore.cvText(),
        jobTitle: item.title ?? '',
        company: item.company ?? '',
        location: item.location ?? '',
        description: item.description ?? '',
        tags: item.tags ?? []
      });
    } catch {
      this.adviceErrorStateByJob[key] = 'Không thể tạo góp ý cho tin này ở thời điểm hiện tại.';
    } finally {
      this.adviceLoadingStateByJob[key] = false;
    }
  }

  protected adviceLabel(item: SearchResultItem): string {
    if (this.isAdviceLoading(item)) {
      return 'Đang đánh giá…';
    }

    return this.isAdviceExpanded(item) ? 'Ẩn đánh giá CV' : 'Đánh giá CV với tin này';
  }

  protected isAdviceExpanded(item: SearchResultItem): boolean {
    return this.adviceExpandedStateByJob[this.jobKey(item)] === true;
  }

  protected isAdviceLoading(item: SearchResultItem): boolean {
    return this.adviceLoadingStateByJob[this.jobKey(item)] === true;
  }

  protected adviceFor(item: SearchResultItem): CvAdviceResponse | undefined {
    return this.adviceStateByJob[this.jobKey(item)];
  }

  protected adviceError(item: SearchResultItem): string | undefined {
    return this.adviceErrorStateByJob[this.jobKey(item)];
  }

  protected jobKey(item: SearchResultItem): string {
    return item.jobId ?? item.id ?? item.url ?? `${item.source}-${item.title}`;
  }

  protected countLabel(): string {
    if (this.isLoading) {
      return 'Đang tìm…';
    }

    if (!this.hasSearched) {
      return 'Chưa có truy vấn';
    }

    return `${this.results.totalCount} tin phù hợp`;
  }

  protected countNote(): string {
    if (this.isLoading || !this.hasSearched || !this.results.items.length) {
      return '';
    }

    return `· trang ${this.results.page}/${this.totalPages()}`;
  }

  protected totalPages(): number {
    return Math.max(1, Math.ceil((this.results.totalCount || 0) / (this.results.pageSize || DEFAULT_PAGE_SIZE)));
  }

  protected get canGoPrevious(): boolean {
    return this.query.page > 1 && !this.isLoading;
  }

  protected get canGoNext(): boolean {
    return !this.isLoading && this.query.page * this.results.pageSize < this.results.totalCount;
  }

  protected pageNumbers(): number[] {
    const totalPages = this.totalPages();
    const current = Math.min(this.query.page, totalPages);
    const start = Math.max(1, current - 2);
    const end = Math.min(totalPages, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    const pages: number[] = [];

    for (let page = adjustedStart; page <= end; page += 1) {
      pages.push(page);
    }

    return pages;
  }

  private async navigateWithQuery(query: SearchQueryState): Promise<void> {
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.toQueryParams(query)
    });
  }

  private async runSearch(nextQuery: SearchQueryState): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';
    this.resetAdviceState();

    try {
      const data = await this.searchService.search(nextQuery);
      this.results = {
        items: data.items ?? [],
        totalCount: data.totalCount ?? 0,
        page: data.page ?? nextQuery.page,
        pageSize: data.pageSize ?? nextQuery.pageSize
      };
      this.query = nextQuery;
      this.hasSearched = true;
    } catch (error: unknown) {
      this.results = {
        items: [],
        totalCount: 0,
        page: nextQuery.page,
        pageSize: nextQuery.pageSize
      };
      this.query = nextQuery;
      this.hasSearched = true;
      this.errorMessage = this.extractErrorMessage(error);
    } finally {
      this.isLoading = false;
    }
  }

  private extractErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      const httpError = error as { status?: number };
      if (httpError.status === 429) {
        return 'Hệ thống đang giới hạn tần suất truy vấn. Vui lòng thử lại sau ít phút.';
      }

      if (httpError.status) {
        return `Máy chủ trả về lỗi ${httpError.status}.`;
      }
    }

    return 'Không thể tải dữ liệu việc làm ở thời điểm này.';
  }

  private readQueryFromRoute(): SearchQueryState {
    const params = this.route.snapshot.queryParamMap;
    return {
      keyword: params.get('keyword') ?? '',
      location: params.get('location') ?? '',
      tagsText: params.get('tags') ?? '',
      sourcesText: params.get('sources') ?? '',
      salaryMin: params.get('salaryMin') ?? '',
      salaryMax: params.get('salaryMax') ?? '',
      postedWithinDays: params.get('postedWithinDays') ?? '',
      sortBy: params.get('sortBy') ?? 'relevance',
      maxPages: this.clamp(this.positiveInt(params.get('maxPages'), MIN_CRAWL_PAGES), MIN_CRAWL_PAGES, MAX_CRAWL_PAGES),
      page: this.positiveInt(params.get('page'), 1),
      pageSize: this.positiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE)
    };
  }

  private toQueryParams(query: SearchQueryState): Record<string, string | number | null> {
    return {
      keyword: query.keyword || null,
      location: query.location || null,
      tags: query.tagsText || null,
      sources: query.sourcesText || null,
      salaryMin: query.salaryMin || null,
      salaryMax: query.salaryMax || null,
      postedWithinDays: query.postedWithinDays || null,
      sortBy: query.sortBy !== 'relevance' ? query.sortBy : null,
      maxPages: query.maxPages !== MIN_CRAWL_PAGES ? query.maxPages : null,
      page: query.page > 1 ? query.page : null,
      pageSize: query.pageSize !== DEFAULT_PAGE_SIZE ? query.pageSize : null
    };
  }

  private createDefaultQuery(): SearchQueryState {
    return {
      keyword: '',
      location: '',
      tagsText: '',
      sourcesText: '',
      salaryMin: '',
      salaryMax: '',
      postedWithinDays: '',
      sortBy: 'relevance',
      maxPages: MIN_CRAWL_PAGES,
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE
    };
  }

  private positiveInt(value: string | null, fallback: number): number {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  private resetAdviceState(): void {
    for (const map of [
      this.adviceStateByJob,
      this.adviceLoadingStateByJob,
      this.adviceErrorStateByJob,
      this.adviceExpandedStateByJob,
      this.detailStateByJob
    ]) {
      for (const key of Object.keys(map)) {
        delete map[key];
      }
    }
  }
}
