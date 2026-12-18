# WoodpeckerSAT SEO Audit and Technical Fix Report

Audit date: 2026-11-19

## Sitemap/canonical follow-up (2026-12-17)

- Live checks confirmed the homepage and four blog pages declare slash-terminated canonicals, but the sitemap submitted slashless URLs. GitHub Pages responds to the slashless blog URLs with a permanent redirect (`301`) to the canonical URL.
- Updated the five sitemap locations to match each page's canonical URL exactly and regenerated `all_urls.txt`.
- This removes avoidable redirects and conflicting sitemap signals. It does not establish why Google excludes already-crawled pages; “Crawled - currently not indexed” remains Google's indexing decision and must be rechecked in Search Console after deployment and recrawl.

## Internal link follow-up (2026-12-13)

- Audited the source-HTML link graph across all 31 HTML pages, without relying on links injected by JavaScript.
- Found that the indexable SAT regression lesson had no incoming links in the HTML source. Added a descriptive `<a href>` from the SAT resources hub, which is already linked from the main site navigation.
- Added a direct resources-hub link to the SAT question type guide directory so visitors and crawlers can discover both focused guide pages through a clear path.
- Updated the resources page's sitemap `lastmod` date to match the content change.
- The Question Studio and question-submission pages remain intentionally `noindex`; their lack of incoming HTML links does not affect discovery of indexable content.

## Search Console diagnosis follow-up (2026-12-08)

- The supplied Search Console screenshots show 45 not-indexed pages and 3 indexed pages. The sample “Crawled - currently not indexed” URLs were last crawled between Oct 28 and Nov 29, 2026; the report also shows 6 “Discovered - currently not indexed” pages and no redirect errors.
- `robots.txt` allows crawling and points to the sitemap. The navigation changes do not add `noindex` or canonical directives, and original navigation links remain in each page's HTML. They are not a likely cause of the reported indexing status.
- Found a sitemap inconsistency: `/contact.html`, `/privacy.html`, `/upload.html`, and `/volunteer-hours.html` have intentional `noindex, follow` directives but were still listed in `sitemap.xml`. Removed those four URLs and regenerated `all_urls.txt`. The sitemap now contains 24 canonical URLs.
- This mismatch could send conflicting signals for those four intentionally non-indexable utility pages. It does not explain why indexable educational pages such as `/reading-practice.html` and `/grammar.html` are “Crawled - currently not indexed.”
- “Crawled - currently not indexed” means Google fetched a page but chose not to index it; that usually requires improving the page's unique search value and site-wide trust/relevance, not fixing crawl access. “Discovered - currently not indexed” means Google knows the URL but has not crawled it yet. Neither status is a guarantee of later indexing.
- The screenshots predate the December 7 noindex changes and may not reflect the current deployed directives. After deployment, resubmit the sitemap, allow Google to recrawl, then inspect representative indexable URLs in Search Console. Repository checks cannot reveal Google's specific quality decision for each URL.

## Search Console export follow-up (2026-12-07)

- Imported `Table.csv` from `woodpeckersat.online-Coverage-Validation-2026-12-05.zip`.
- The export reports one validation issue: **Crawled – currently not indexed**, with `Status` pending for 10 URLs and `Sitemap` identified as **All submitted pages**.
- Pending URL set: `/reading-practice.html`, `/grammar.html`, `/volunteer-hours.html`, `/privacy.html`, `/upload.html`, `/grammar-plan.html`, `/about.html`, `/contact.html`, `/best-sat-resources.html`, and `/learn-sat-regression.html`.
- No technical crawl defects were found for these URLs: they have indexable HTTP responses, unique canonicals, viewport metadata, and existing navigation links.
- The main-content review found that the strongest education pages already have substantial unique material. `/reading-practice.html` and `/grammar.html` remain indexable and are linked from multiple parts of the site.
- `/grammar-plan.html` now has a proper `<main>` wrapper and a direct H1, and it is linked from the grammar, resources, and study-planner areas.
- `/learn-sat-regression.html` was expanded with a repeatable solution method, residual and causation guidance, and an accessible LearningResource structured-data block.
- Utility and transaction pages with no independent search purpose were changed to `noindex, follow`: `/privacy.html`, `/contact.html`, `/upload.html`, and `/volunteer-hours.html`. They remain usable and link to educational pages, but are no longer submitted in `sitemap.xml` or presented as organic landing pages.
- `/about.html`, `/best-sat-resources.html`, and `/learn-sat-regression.html` remain indexable because they serve identifiable people-first purposes.
- Search Console validation must still be rerun after deployment. Removing utility URLs from the sitemap will not remove them immediately, and it does not guarantee indexing of the education pages.

## Current follow-up audit (2026-12-07)

- Rechecked 27 HTML pages, internal links and assets, metadata, headings, sitemap URLs, robots directives, ads, and page scripts. The sitemap contains 26 canonical HTTPS URLs; Question Studio is marked `noindex` and intentionally excluded.
- Corrected the homepage's practice-test count to nine and fixed the practice-test description to state 27 questions per module (54 per complete test).
- Added a static H1 and a useful loading fallback to the JavaScript-driven practice-test page, and an H1 to the rewards page.
- Removed the robots.txt block on `/question-studio/` so crawlers can read its existing `noindex, follow` directive. The page remains excluded from the sitemap.
- Removed a duplicate Cloudflare Web Analytics beacon from `learn-sat-regression.html`.
- Removed the homepage's timed referral modal and click interception. It blocked navigation and duplicated referral-form IDs; the regular referral program remains available on the homepage and rewards page.
- Fixed mobile horizontal scrolling from the collapsed homepage-style navigation; the rewards page no longer scrolls sideways and its menu still opens and navigates.
- Changed Speed Rush home links to the canonical `/` URL, updated `lastmod` dates for edited pages, and regenerated `all_urls.txt` from `sitemap.xml`.
- No duplicate canonical URLs, broken local links/assets, missing alt attributes, or unsafe `_blank` links were found in the repository checks. All scanned public pages have unique titles, descriptions, and canonicals.
- Live checks found the HTTP and `www` variants redirect directly to the HTTPS non-`www` canonical host. The previously removed legacy paths return 404 rather than redirecting.
- Google Search Console access and coverage exports were not available, so individual “Crawled – currently not indexed,” “Discovered – currently not indexed,” and redirect-error reports could not be verified. Review those reports after deployment; the repository audit cannot determine Google's page-level indexing decisions.

## Follow-up cleanup (2026-12-05)

- Removed the nine legacy redirect-wrapper pages: `part1.html`, `part2.html`, `part3.html`, `/quiz1/`, `/quiz2/`, `/quiz3/`, and `/sat-grammar-practice-test-1/` through `/sat-grammar-practice-test-3/`.
- The sitemap contains 23 unique preferred URLs, with no duplicate entries.
- `all_urls.txt` is generated from `sitemap.xml`, preventing a separate URL list from publishing alternate or malformed paths.
- Internal home links now point to `/` instead of `/index.html`.
- Self-referencing canonical tags remain on the real pages to identify each page's single preferred URL.
- These source changes still need to be deployed before the live site and Search Console reflect the cleanup.

## Scope completed

Audited the repository HTML, CSS, JavaScript, JSON data, sitemap, robots.txt, CNAME, navigation, internal links, canonical tags, social metadata, structured data, redirects, and previously reported Search Console URLs.

## Critical issues

None remain in the local technical audit.

## High-priority issues

1. **Duplicate redirect URLs were crawlable without an explicit de-indexing signal.**
   - `part1.html`, `part2.html`, `part3.html`
   - `/quiz1/`, `/quiz2/`, `/quiz3/`
   - `/sat-grammar-practice-test-1/`, `/sat-grammar-practice-test-2/`, `/sat-grammar-practice-test-3/`
   - These pages use a canonical link and meta refresh to the `.html` practice pages, but GitHub Pages cannot return a real HTTP redirect for them.
   - **Fixed:** added `meta name="robots" content="noindex, follow"` to every duplicate redirect wrapper.

2. **The public question-studio tool lacked crawl-control metadata.**
   - It is a content-review/admin-style interface, not a public educational resource.
   - **Fixed:** added a canonical URL, description, `noindex, follow`, and `Disallow: /question-studio/` in `robots.txt`.

3. **A grammar-plan JSON-LD block described the schedule as a quiz despite being a study plan.**
   - **Fixed:** removed the misleading `Quiz` structured-data block. The valid `LearningResource` block remains.

## Medium-priority issues

1. **Missing Open Graph and social preview metadata.**
   - Several public pages had incomplete social metadata or no `og:image`.
   - **Fixed:** added `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image`, and a Twitter summary card where missing or incomplete.

2. **Sitemap `lastmod` values were stale or too old.**
   - **Fixed:** updated all sitemap `lastmod` values to `2026-11-19`.

3. **Heading hierarchy on `grammar-plan.html` is not ideal.**
   - The page currently has an `<h2>` before its `<h1>`.
   - It has only one `<h1>`, so this is not a duplicate-H1 issue.
   - No visual change was made because changing heading tags can affect existing styling.

4. **Some practice content is loaded through JavaScript and/or JSON.**
   - This is not a present local broken-link issue, and the HTML contains introductory/crawlable fallback content.
   - For strongest crawlability, consider preserving static practice introductions and fallbacks while retaining JavaScript for interactive questions.

5. **Some pages rely on third-party scripts, forms, ads, analytics, or QR-code scripts.**
   - The important text and navigation remain in the HTML.
   - No existing functionality was removed.

## Recommendations

- Add a dedicated 1200x630 social preview image rather than using the existing square Instagram image.
- Consider a visible breadcrumb only if it improves the user experience; no duplicate or automatic breadcrumbs were added.
- Keep the sitemap limited to user-facing public HTML.
- Continue to add/update questions in the existing JSON files instead of publishing `question-studio/`.
- Monitor Core Web Vitals and Search Console after deployment, especially for JavaScript-rendered practice pages.

## Files changed

- `SEO-AUDIT-REPORT.md`
- `robots.txt`
- `sitemap.xml`
- `about.html`
- `ask-a-scorer.html`
- `best-sat-resources.html`
- `contact.html`
- `grammar-plan.html`
- `grammar.html`
- `index.html`
- `learn-sat-regression.html`
- `part1.html`
- `part2.html`
- `part3.html`
- `privacy.html`
- `reading-practice.html`
- `sat-grammar-practice-test-1.html`
- `sat-grammar-practice-test-2.html`
- `sat-grammar-practice-test-3.html`
- `sat-grammar-videos.html`
- `upload.html`
- `volunteer-hours.html`
- `question-studio/index.html`
- `quiz1/index.html`
- `quiz2/index.html`
- `quiz3/index.html`
- `sat-grammar-practice-test-1/index.html`
- `sat-grammar-practice-test-2/index.html`
- `sat-grammar-practice-test-3/index.html`

## Changes implemented

- Added `noindex, follow` to all identified redirect wrapper and duplicate directory pages.
- Prevented `question-studio/` from crawl discovery and made it `noindex, follow`.
- Removed the misleading `Quiz` JSON-LD block from `grammar-plan.html`.
- Completed or standardized Open Graph and Twitter social metadata on public pages.
- Added absolute `og:image` references using the existing WoodpeckerSAT image asset.
- Updated sitemap `lastmod` dates.
- Preserved the existing sitemap URL count and canonical structure.

## Sitemap URLs included

1. `https://woodpeckersat.online/`
2. `https://woodpeckersat.online/about.html`
3. `https://woodpeckersat.online/ask-a-scorer.html`
4. `https://woodpeckersat.online/best-sat-resources.html`
5. `https://woodpeckersat.online/contact.html`
6. `https://woodpeckersat.online/grammar-plan.html`
7. `https://woodpeckersat.online/grammar.html`
8. `https://woodpeckersat.online/learn-sat-regression.html`
9. `https://woodpeckersat.online/privacy.html`
10. `https://woodpeckersat.online/reading-practice.html`
11. `https://woodpeckersat.online/sat-grammar-practice-test-1.html`
12. `https://woodpeckersat.online/sat-grammar-practice-test-2.html`
13. `https://woodpeckersat.online/sat-grammar-practice-test-3.html`
14. `https://woodpeckersat.online/sat-grammar-videos.html`
15. `https://woodpeckersat.online/upload.html`
16. `https://woodpeckersat.online/volunteer-hours.html`

## Sitemap URLs intentionally excluded

- `/part1.html`, `/part2.html`, `/part3.html`: redirect/duplicate wrapper pages; not canonical destinations.
- `/quiz1/`, `/quiz2/`, `/quiz3/`: duplicate redirect directories for practice tests.
- `/sat-grammar-practice-test-1/`, `/sat-grammar-practice-test-2/`, `/sat-grammar-practice-test-3/`: duplicate directory URLs that canonicalize to `.html` URLs.
- `/question-studio/` and any Question Studio assets/prompts/data: internal review tooling, not public educational content.
- `sitemap.xml`: a resource, not a webpage.
- `/robots.txt`, `CNAME`, CSS, JavaScript, JSON, and image assets: non-HTML resources.

## Previously reported Search Console URL review

| URL | Current result | Intended indexing status | Action taken |
|---|---|---|---|
| `/privacy.html` | Exists, 200 locally/live | Indexable legitimate policy page | Included in sitemap; canonical confirmed |
| `/sat-grammar-practice-test-1/` | Exists as a directory wrapper, 200 | Duplicate redirect wrapper | Canonical to `.html`; noindex, follow; excluded from sitemap |
| `/sat-grammar-practice-test-2/` | Exists as a directory wrapper, 200 | Duplicate redirect wrapper | Canonical to `.html`; noindex, follow; excluded from sitemap |
| `/sat-grammar-practice-test-3/` | Exists as a directory wrapper, 200 | Duplicate redirect wrapper | Canonical to `.html`; noindex, follow; excluded from sitemap |
| `/volunteer-hours.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/upload.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/grammar-plan.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/about.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/grammar.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/contact.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/best-sat-resources.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/learn-sat-regression.html` | Exists, 200 | Indexable legitimate page | Included in sitemap; canonical confirmed |
| `/part1.html` | Exists as a wrapper, 200 | Duplicate redirect wrapper | Canonical to practice-test-1; noindex, follow |
| `/part2.html` | Exists as a wrapper, 200 | Duplicate redirect wrapper | Canonical to practice-test-2; noindex, follow |
| `/part3.html` | Not in the original reported list but exists | Duplicate redirect wrapper | Canonical to practice-test-3; noindex, follow |

`404` or `410` is not appropriate for the duplicate URLs because their files still exist and their canonical destinations are legitimate. No unrelated URL was redirected to the homepage.

## Metadata and content findings

- Every public HTML file checked had a title.
- Every sitemap public HTML page has a meta description.
- Redirect wrappers intentionally lack descriptions because they are not indexable.
- No duplicate or generic public title was found.
- No duplicate public meta description was found.
- Every public HTML page has a matching self-referencing canonical except redirect wrappers, which canonically point to their destination page.
- No accidental public `noindex` directive existed before this audit; the de-index directives added now are intentional for duplicate URLs.
- No missing H1 was found on public educational content pages.
- `grammar-plan.html` has one `<h1>` and is not a duplicate-H1 case.
- No placeholder, Lorem Ipsum, or accidental unfinished-page text was found.
- No local broken HTML, CSS, JavaScript, or image references were found.
- All checked local image elements have `alt` attributes.
- The live HTTP, www, and HTTPS hostname checks resolved to `https://woodpeckersat.online/`.

## Structured data verification

- The homepage has valid Organization and WebSite JSON-LD.
- `grammar.html` has valid LearningResource JSON-LD.
- `grammar-plan.html` has valid LearningResource JSON-LD.
- `upload.html` has valid WebPage JSON-LD.
- The three practice-test pages have valid Quiz JSON-LD.
- All JSON-LD blocks parsed successfully with local validation.
- Breadcrumb structured data was not added because no visible breadcrumb navigation exists.
- No reviews, ratings, awards, authors, or other invented data was added.

## Final verification

- Sitemap XML parsed successfully.
- All local internal HTML, CSS, JavaScript, and image references resolved.
- Canonical tags were rechecked.
- Public pages contain no accidental noindex directives.
- Duplicate redirect wrappers contain intentional noindex directives.
- `robots.txt` allows crawling and blocks only the internal Question Studio.
- Sitemap declaration points to `https://woodpeckersat.online/sitemap.xml`.
- HTTP and www hostnames redirect to the canonical HTTPS non-www hostname.
- No redirect loop was detected in live hostname checks.
- Live duplicate-directory and `.html` URLs returned 200 at the time of audit; GitHub Pages serves the wrapper rather than a server-side redirect.
- Existing unrelated working-tree changes were not reverted.

## Remaining manual actions

1. Push/deploy these changes to the `main` branch.
2. Re-run live URL inspection after GitHub Pages deployment.
3. Submit or re-submit `https://woodpeckersat.online/sitemap.xml` in Google Search Console.
4. In Search Console, validate the sitemap and monitor the duplicate URL status.
5. Use URL Inspection on representative `.html` pages and on the duplicate directory wrappers after they stop appearing in the index.
6. Request removal or reprocess stale URLs only if they remain indexed after Google recrawls the noindex wrappers.
7. Replace or add a dedicated 1200x630 OG image if desired; the existing square image is functional but not ideal.
8. Review Search Console coverage manually; status labels such as “Discovered – currently not indexed” cannot be corrected solely from repository inspection.

## Issues that require external or live verification

- Google Search Console historical status and indexing decisions.
- Final GitHub Pages deployment and cache propagation.
- Actual HTTP headers and server response headers for `www` and `http`; GitHub Pages hostname redirect behavior was tested live, but not every response header was available locally.
- External ad, form, analytics, and CDN resource availability.
- Rich Results validation and social-preview rendering.
- Mobile usability and Lighthouse metrics should be verified from the live deployed site.
