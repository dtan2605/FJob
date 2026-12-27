import { SearchResultItem } from './models';

const NEGOTIABLE_PATTERN = /^(negotiable|thương lượng|thoả thuận|thỏa thuận)$/i;

function trimNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',');
}

/** Salary ranges arrive as free text from three different sites; normalise what we can. */
export function formatSalary(item: SearchResultItem): string {
  const min = item.salaryMinMillions;
  const max = item.salaryMaxMillions;

  if (typeof min === 'number' && typeof max === 'number' && min > 0 && max >= min) {
    return `${trimNumber(min)} – ${trimNumber(max)} triệu`;
  }

  if (typeof min === 'number' && min > 0) {
    return `Từ ${trimNumber(min)} triệu`;
  }

  const raw = (item.salary ?? '').trim();
  if (!raw) {
    return 'Thỏa thuận';
  }

  return NEGOTIABLE_PATTERN.test(raw) ? 'Thỏa thuận' : raw;
}

export function absoluteDate(value?: string | null): string {
  if (!value) {
    return 'Không rõ ngày';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Không rõ ngày';
  }

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
}

export function relativeDate(value?: string | null): string {
  if (!value) {
    return 'Không rõ ngày';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Không rõ ngày';
  }

  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);

  if (days <= 0) {
    return 'Hôm nay';
  }

  if (days === 1) {
    return 'Hôm qua';
  }

  if (days < 7) {
    return `${days} ngày trước`;
  }

  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? '1 tuần trước' : `${weeks} tuần trước`;
  }

  if (days < 180) {
    const months = Math.floor(days / 30);
    return months <= 1 ? '1 tháng trước' : `${months} tháng trước`;
  }

  return absoluteDate(value);
}

/**
 * Some sources expose page furniture ("Phản hồi thường xuyên", "Ứng tuyển ngay")
 * where the job title should be. They are not worth a slot in the highlights,
 * even though the record itself is valid.
 */
const NON_TITLE_PATTERNS = [
  /^phản hồi\b/i,
  /^ứng tuyển ngay$/i,
  /^apply now$/i,
  /^hạn nộp\b/i,
  /^xem thêm$/i,
  /^đăng tuyển\b/i
];

export function isPresentableTitle(title: string | null | undefined): boolean {
  const value = (title ?? '').trim();

  return value.length >= 4 && !NON_TITLE_PATTERNS.some((pattern) => pattern.test(value));
}

export function uniqueSources(items: SearchResultItem[]): string[] {
  const seen = new Set<string>();

  for (const item of items) {
    const source = (item.source ?? '').trim();
    if (source) {
      seen.add(source);
    }
  }

  return [...seen].sort((a, b) => a.localeCompare(b, 'vi'));
}

export function latestPostedAt(items: SearchResultItem[]): string | null {
  let latest: number | null = null;

  for (const item of items) {
    const time = item.postedAtUtc ? new Date(item.postedAtUtc).getTime() : Number.NaN;
    if (!Number.isNaN(time) && (latest === null || time > latest)) {
      latest = time;
    }
  }

  return latest === null ? null : new Date(latest).toISOString();
}
