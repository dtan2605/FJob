**Web Scraping & Data Crawling:** Built Python crawlers for TopCV, CareerViet, ViecLam24h, Indeed using BeautifulSoup, Selenium (Chrome headless), cloudscraper, fake-useragent. Implemented proxy rotation, anti-bot bypass (Cloudflare), robots.txt policy, and fallback to third-party proxy services. Automated multi-page crawling with configurable max pages, max jobs, and delay.

**API Integration & Data Processing:** Connected microservices via HTTP API (API Gateway, Job Catalog, Job Search). Processed and standardized job data: Unicode normalization, slug generation, salary parsing (VND range), location mapping, tag derivation from title/description, and text cleaning.

**Matching Logic (Demand ↔ Supply):** Built a matching filter system supporting keyword matching, synonym matching (intern ↔ thực tập), location filter, salary range filter, experience level filter, and job type filter. Job data normalized for Vietnamese diacritics-insensitive search.

**AI/LLM Integration:** OCR service (Flask + Tesseract) for text extraction from PDF/image uploads. Integrated AI APIs for content analysis and processing.

**Automation Workflow:** Designed automated crawl pipeline with orchestration service: scheduling, queue backlog, auto-retry, pause/resume source, manual trigger crawl. Full pipeline operated via message broker pattern.

**Internal Tools:** Built admin dashboard (React) with: queue summary, source controls, crawl history, backlog management, audit log. Search UI with keyword, location, tags, salary, source filters.
