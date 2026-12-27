import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { MIN_CRAWL_PAGES, SearchQueryState, SearchResultItem } from '../models';
import { SearchService } from '../services/search.service';
import { CvStoreService } from '../services/cv-store.service';
import { absoluteDate, formatSalary, isPresentableTitle, latestPostedAt, relativeDate, uniqueSources } from '../format';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="fj-hero">
      <div class="fj-hero__copy">
        <p class="fj-kicker">Việc làm công nghệ · Việt Nam</p>
        <h1>Tin tuyển dụng công nghệ, gom về một chỗ.</h1>
        <p class="fj-hero__lede">
          FJob thu thập tin từ TopCV, Indeed và CareerViet, chuẩn hoá mức lương, địa điểm và kỹ năng
          để bạn so sánh mọi cơ hội trong cùng một danh sách thay vì mở từng trang.
        </p>

        <form class="fj-searchbar" (ngSubmit)="handleSearch()">
          <input
            name="keyword"
            [(ngModel)]="keyword"
            placeholder="Vị trí hoặc kỹ năng: .NET, React, intern…"
            aria-label="Từ khoá tìm việc">
          <input
            name="location"
            [(ngModel)]="location"
            placeholder="Địa điểm: Hà Nội, Đà Nẵng…"
            aria-label="Địa điểm làm việc">
          <button class="fj-btn fj-btn--primary" type="submit">Tìm việc</button>
        </form>
      </div>

      <div class="fj-stats" aria-label="Tình trạng dữ liệu">
        <div class="fj-stat">
          <span class="fj-stat__label">Tin trong chỉ mục</span>
          <span class="fj-stat__value">{{ loadState === 'ready' ? totalCount : '—' }}</span>
        </div>
        <div class="fj-stat">
          <span class="fj-stat__label">Nguồn dữ liệu</span>
          <span class="fj-stat__value">{{ loadState === 'ready' ? sourceCount : '—' }}</span>
        </div>
        <div class="fj-stat">
          <span class="fj-stat__label">Tin mới nhất</span>
          <span class="fj-stat__value">{{ latestLabel }}</span>
        </div>
        <a class="fj-stat" routerLink="/cv">
          <span class="fj-stat__label">CV của bạn</span>
          <span class="fj-stat__value">{{ cvStore.hasCv() ? 'Đã lưu' : 'Chưa có' }}</span>
        </a>
      </div>
    </section>

    <section class="fj-latest">
      <div class="fj-section-head">
        <h2>Mới cập nhật</h2>
        <span class="fj-mono">{{ loadState === 'loading' ? 'Đang tải' : 'Sắp xếp theo ngày đăng' }}</span>
      </div>

      @if (loadState === 'error') {
        <div class="fj-notice fj-notice--danger">
          <strong>Không tải được</strong>
          <span>Dữ liệu việc làm đang không phản hồi. Bạn vẫn có thể mở trang danh sách và thử lại.</span>
        </div>
      }

      @if (loadState === 'loading') {
        <div class="fj-state">
          <h3>Đang lấy tin mới nhất</h3>
          <p>Đang truy vấn chỉ mục việc làm qua API Gateway.</p>
        </div>
      }

      @if (loadState === 'ready' && !latestJobs.length) {
        <div class="fj-state">
          <h3>Chưa có tin nào trong chỉ mục</h3>
          <p>Hãy mở trang việc làm và chạy một lần tìm kiếm để nạp dữ liệu từ các nguồn.</p>
        </div>
      }

      @if (latestJobs.length) {
        <div class="fj-rows">
          @for (job of latestJobs; track job.url) {
            <a class="fj-row" [href]="job.url" target="_blank" rel="noopener noreferrer">
              <div>
                <div class="fj-row__title">{{ job.title }}</div>
                <div class="fj-row__meta">
                  {{ job.company }}
                  @if (job.location) {
                    · {{ job.location }}
                  }
                  · {{ job.source }}
                </div>
              </div>
              <div class="fj-row__salary">{{ salaryOf(job) }}</div>
              <div class="fj-row__date" [title]="absoluteOf(job.postedAtUtc)">{{ postedOf(job) }}</div>
            </a>
          }
        </div>

        <div class="fj-latest__foot">
          <a class="fj-btn" routerLink="/viec-lam">Xem toàn bộ {{ totalCount }} tin</a>
          <div class="fj-sources">
            <span>Nguồn</span>
            @for (source of sources; track source) {
              <span>{{ source }}</span>
            }
          </div>
        </div>
      }
    </section>
  `
})
export class HomePageComponent implements OnInit {
  protected readonly cvStore = inject(CvStoreService);

  private readonly searchService = inject(SearchService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  protected keyword = '';
  protected location = '';
  protected loadState: LoadState = 'idle';
  protected totalCount = 0;
  protected latestJobs: SearchResultItem[] = [];
  protected sources: string[] = [];
  protected sourceCount = 0;
  protected latestLabel = '—';

  async ngOnInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    await this.loadLatest();
  }

  protected handleSearch(): void {
    this.router.navigate(['/viec-lam'], {
      queryParams: {
        keyword: this.keyword.trim() || null,
        location: this.location.trim() || null
      }
    });
  }

  protected salaryOf(job: SearchResultItem): string {
    return formatSalary(job);
  }

  protected postedOf(job: SearchResultItem): string {
    return relativeDate(job.postedAtUtc);
  }

  protected absoluteOf(value?: string | null): string {
    return absoluteDate(value);
  }

  private async loadLatest(): Promise<void> {
    this.loadState = 'loading';

    try {
      const response = await this.searchService.search(this.buildQuery());
      const items = response.items ?? [];

      this.totalCount = response.totalCount ?? items.length;
      this.latestJobs = items.filter((item) => isPresentableTitle(item.title)).slice(0, 6);
      this.sources = uniqueSources(items);
      this.sourceCount = this.sources.length;
      this.latestLabel = absoluteDate(latestPostedAt(items));
      this.loadState = 'ready';
    } catch {
      this.loadState = 'error';
    }
  }

  private buildQuery(): SearchQueryState {
    return {
      keyword: '',
      location: '',
      tagsText: '',
      sourcesText: '',
      salaryMin: '',
      salaryMax: '',
      postedWithinDays: '',
      sortBy: 'recent',
      maxPages: MIN_CRAWL_PAGES,
      page: 1,
      pageSize: 40,
      triggerCrawl: false,
      filterOnly: true
    };
  }
}
