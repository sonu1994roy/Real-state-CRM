import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 800 },
  { name: '1440', width: 1440, height: 900 },
];

const ALL_PUBLIC_ROUTES = [
  '/',
  '/buy',
  '/rent',
  '/off-plan',
  '/new-projects',
  '/commercial',
  '/investments',
  '/rfp',
  '/rfp/castle-nest-ai-real-estate-platform-rfp-dubai-uae',
  '/land-plots',
  '/search',
  '/projects',
  '/projects/horizon-reserve-worli',
  '/city/mumbai',
  '/locality/mumbai/worli-sea-face',
  '/compare',
  '/shortlist',
  '/agents',
  '/agents/priya-nair',
  '/nri',
  '/post-property',
  '/book-site-visit',
  '/contact',
  '/partner-with-us',
  '/enquiry/thank-you',
  '/brochure/horizon-reserve-worli',
  '/about',
  '/blog',
  '/blog/rera-escrow-checklist-homebuyers',
  '/blog/category/rera-and-legal',
  '/faqs',
  '/testimonials',
  '/careers',
  '/tools/emi-calculator',
  '/tools/loan-eligibility',
  '/tools/area-converter',
  '/privacy-policy',
  '/terms-and-conditions',
  '/disclaimer',
  '/rera-disclosure',
  '/cookie-policy',
  '/refund-cancellation-policy',
  '/grievance',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/track-submission',
  '/account',
  '/account/enquiries',
  '/account/visits',
  '/account/shortlist',
  '/account/searches',
  '/account/documents',
  '/account/payments',
  '/account/profile',
  '/maintenance',
  '/preview/demo-token-2026',
];

const DEAD_BUTTON_AUDIT_ROUTES = [
  '/',
  '/buy',
  '/off-plan',
  '/investments',
  '/rfp',
  '/projects/horizon-reserve-worli',
  '/properties/marina-promenade-2br-waterfront-residence',
  '/properties/horizon-reserve-sky-villa-worli',
  '/blog',
  '/faqs',
  '/compare',
  '/post-property',
  '/contact',
  '/careers',
  '/tools/emi-calculator',
  '/account',
];

test.describe('Step 1 Public Website Architectural Quality Gates', () => {
  for (const vp of VIEWPORTS) {
    test(`home page passes axe, zero overflow, zero console errors, ₹ glyph check, LCP check, and screenshots at ${vp.name}px`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));

      await page.addInitScript(() => {
        (window as unknown as { __lcpMs?: number }).__lcpMs = 0;
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last) {
            (window as unknown as { __lcpMs?: number }).__lcpMs = last.startTime;
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'networkidle' });

      await expect(
        page.getByRole('heading', { level: 1, name: /Verified Dubai Properties/i }),
      ).toBeVisible();

      // Confirm ₹ renders cleanly and Plus Jakarta Sans font loaded
      const fontCheck = await page.evaluate(async () => {
        await document.fonts.ready;
        const bodyText = document.body.innerText;
        const hasRupee = bodyText.includes('₹');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        let rupeeWidth = 0;
        if (ctx) {
          ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
          rupeeWidth = ctx.measureText('₹').width;
        }
        return { hasRupee, rupeeWidth };
      });
      expect(fontCheck.hasRupee).toBe(true);
      expect(fontCheck.rupeeWidth).toBeGreaterThan(4);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow).toBe(false);

      // Brand header wordmark must never truncate on desktop or tablet
      const brandClipped = await page.evaluate(() => {
        const brandLink = document.querySelector('header a[href="/"] span:last-child');
        if (!brandLink) return false;
        return brandLink.scrollWidth > brandLink.clientWidth + 2;
      });
      expect(brandClipped).toBe(false);

      // Mobile / tablet drawer test (<1024px)
      if (vp.width < 1024) {
        await page.getByRole('button', { name: 'Open navigation menu' }).click();
        await expect(page.getByRole('navigation', { name: 'Mobile inventory navigation' })).toBeVisible();
        const drawerOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        );
        expect(drawerOverflow).toBe(false);
        const screenshotDirDrawer = process.env.PW_SCREENSHOT_DIR;
        if (screenshotDirDrawer) {
          await page.screenshot({
            path: `${screenshotDirDrawer}/step1-web-menu-${vp.name}.png`,
            fullPage: false,
          });
        }
        await page.getByRole('button', { name: 'Close navigation menu' }).click();
      }

      const brokenImages = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img')).filter((img) => img.naturalWidth === 0)
          .length,
      );
      expect(brokenImages).toBe(0);

      const lcpMs = await page.evaluate(
        () => (window as unknown as { __lcpMs?: number }).__lcpMs ?? 0,
      );
      console.log(`WEB_HOME_LCP_${vp.name}px=${Math.round(lcpMs)}ms`);
      expect(lcpMs).toBeLessThan(2500);

      const axe = await new AxeBuilder({ page }).analyze();
      const severe = axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(severe, JSON.stringify(severe, null, 2)).toEqual([]);

      const screenshotDir = process.env.PW_SCREENSHOT_DIR;
      if (screenshotDir) {
        await page.screenshot({
          path: `${screenshotDir}/step1-web-home-${vp.name}.png`,
          fullPage: false,
        });
      }

      const exploreBtn = page.getByRole('button', { name: /Explore/i });
      await exploreBtn.focus();
      await expect(exploreBtn).toBeFocused();

      expect(errors).toEqual([]);
    });

    test(`property detail slug route passes axe, zero overflow, and screenshots at ${vp.name}px`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/properties/horizon-reserve-sky-villa-worli', { waitUntil: 'networkidle' });

      await expect(
        page.getByRole('heading', { level: 1, name: /Horizon Reserve Sky Villa/i }),
      ).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow).toBe(false);

      // Brand header wordmark must never truncate on desktop or tablet
      const brandClipped = await page.evaluate(() => {
        const brandLink = document.querySelector('header a[href="/"] span:last-child');
        if (!brandLink) return false;
        return brandLink.scrollWidth > brandLink.clientWidth + 2;
      });
      expect(brandClipped).toBe(false);

      // Mobile / tablet drawer test (<1024px)
      if (vp.width < 1024) {
        await page.getByRole('button', { name: 'Open navigation menu' }).click();
        await expect(page.getByRole('navigation', { name: 'Mobile inventory navigation' })).toBeVisible();
        const drawerOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        );
        expect(drawerOverflow).toBe(false);
        const screenshotDirDrawer = process.env.PW_SCREENSHOT_DIR;
        if (screenshotDirDrawer) {
          await page.screenshot({
            path: `${screenshotDirDrawer}/step1-web-menu-${vp.name}.png`,
            fullPage: false,
          });
        }
        await page.getByRole('button', { name: 'Close navigation menu' }).click();
      }

      const axe = await new AxeBuilder({ page }).analyze();
      const severe = axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(severe, JSON.stringify(severe, null, 2)).toEqual([]);

      const screenshotDir = process.env.PW_SCREENSHOT_DIR;
      if (screenshotDir) {
        await page.screenshot({
          path: `${screenshotDir}/step1-web-detail-${vp.name}.png`,
          fullPage: false,
        });
      }

      expect(errors).toEqual([]);
    });
  }

  test('every section 43 route resolves with HTTP 200, heading, zero console errors, plus sitemap & robots', async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const route of ALL_PUBLIC_ROUTES) {
      const errors: string[] = [];
      const listener = (msg: { type: () => string; text: () => string }) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          // Ignore aborted background RSC prefetches when rapidly navigating across 40+ static routes in WebKit/Firefox
          if (text.includes('Failed to fetch RSC payload') || text.includes('status=2152398850')) {
            return;
          }
          errors.push(text);
        }
      };
      page.on('console', listener);

      const resp = await page.goto(route, { waitUntil: 'load' });
      expect(resp?.status(), `HTTP status failed for ${route}`).toBe(200);
      await expect(page.locator('h1').first(), `Missing <h1> on ${route}`).toBeVisible();
      expect(errors, `Console errors on ${route}`).toEqual([]);
      page.off('console', listener);
    }

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain('/properties/horizon-reserve-sky-villa-worli');

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Sitemap:');
  });

  test('dead-button scan confirms zero visible enabled buttons without handlers across key pages', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const route of DEAD_BUTTON_AUDIT_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      // Wait for React client hydration so SSR-streamed buttons attach __reactProps before scanning handlers.
      await page.waitForFunction(
        () => {
          const btns = Array.from(document.querySelectorAll('button'));
          if (btns.length === 0) return true;
          const last = btns[btns.length - 1];
          return Boolean(last && Object.keys(last).some((k) => k.startsWith('__reactProps')));
        },
        null,
        { timeout: 10_000 },
      );
      const deadButtons = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const dead: string[] = [];
        for (const btn of buttons) {
          const style = window.getComputedStyle(btn);
          const rect = btn.getBoundingClientRect();
          if (
            btn.disabled ||
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            rect.width === 0 ||
            rect.height === 0
          ) {
            continue;
          }
          const isSubmitInForm = btn.type === 'submit' && Boolean(btn.closest('form'));
          const reactPropsKey = Object.keys(btn).find((k) => k.startsWith('__reactProps'));
          const reactProps = reactPropsKey
            ? (btn as unknown as Record<string, { onClick?: unknown }>)[reactPropsKey]
            : undefined;
          const hasClickHandler =
            typeof reactProps?.onClick === 'function' || typeof btn.onclick === 'function';

          if (!isSubmitInForm && !hasClickHandler) {
            dead.push(btn.innerText.trim() || btn.getAttribute('aria-label') || 'unnamed-button');
          }
        }
        return dead;
      });
      expect(deadButtons, `Dead buttons detected on ${route}`).toEqual([]);
    }
  });

  test('screenshots of key section 43 routes plus interactive forms, locale switch, and compare flow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const screenshotDir = process.env.PW_SCREENSHOT_DIR;

    // 1. Home filters, AI NL Discovery & language switcher
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Find Properties' }).click();
    await expect(page.getByText(/Found .* verified active residences/i)).toBeVisible();

    await page.getByRole('button', { name: 'Rent', exact: true }).click();
    await expect(page.getByText(/Showing 4 of 13 published listings/i)).toBeVisible();
    await page.getByRole('button', { name: /Clear all filters/i }).click();
    await expect(page.getByText(/Showing 13 of 13 published listings/i)).toBeVisible();
    await page.getByRole('button', { name: /Map View/i }).click();
    await expect(page.getByText(/Architectural Micro-Market Pinboard/i)).toBeVisible();

    // Arabic RTL, Hindi & Bengali language switcher check
    await page.getByRole('button', { name: 'عربي', exact: true }).click();
    await expect(page.locator('[dir="rtl"]')).toBeVisible();
    await page.getByRole('button', { name: 'हि', exact: true }).click();
    await expect(page.getByText(/व्हाट्सऐप डेस्क/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'বাং', exact: true }).click();
    await expect(page.getByText(/হোয়াটসঅ্যাপ ডেস্ক/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();

    // 2. /buy & /projects/[slug] & /blog screenshots
    await page.goto('/buy', { waitUntil: 'networkidle' });
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/step1-web-buy-1280.png` });
    }

    await page.goto('/projects/horizon-reserve-worli', { waitUntil: 'networkidle' });
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/step1-web-project-1280.png` });
    }

    await page.goto('/blog', { waitUntil: 'networkidle' });
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/step1-web-blog-1280.png` });
    }

    // 3. Property detail ₹ EMI & RHF+Zod inquiry submission
    await page.goto('/properties/horizon-reserve-sky-villa-worli', { waitUntil: 'networkidle' });
    const emiBefore = await page.getByTestId('emi-monthly-output').textContent();
    expect(emiBefore).toContain('₹');
    await page.getByLabel('Full Name').fill('Nandini Kulkarni');
    await page.getByLabel(/Mobile \/ WhatsApp Number/i).fill('+91 98201 44510');
    await page.getByRole('button', { name: /Schedule Private Viewing/i }).click();
    await expect(page.getByText(/Tour Request Confirmed/i)).toBeVisible();

    // 4. Post Property form with OTP verification & non-public submission gate
    await page.goto('/post-property', { waitUntil: 'networkidle' });
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/step1-web-post-property-1280.png` });
    }
    await page.getByLabel('Property Title').fill('Sunlit Terrace Duplex Bandra');
    await page.getByLabel(/Street Address/i).fill('14 Nargis Dutt Road, Pali Hill');
    await page.getByLabel('Micro-Market / Locality').fill('Pali Hill');
    await page.getByLabel('Owner / Contact Name').fill('Vikram Sethi');
    await page.getByLabel('Phone / WhatsApp').fill('+91 98111 22334');
    await page.getByRole('button', { name: /Send OTP/i }).click();
    await page.locator('#pp-otp').fill('123456');
    await page.getByRole('button', { name: /Verify OTP/i }).click();
    await page.getByRole('button', { name: /Submit Property for Verification/i }).click();
    await expect(page.getByText(/Listing Submitted for Verification/i)).toBeVisible();

    // Verify Security Gate: unapproved owner property MUST NOT appear on /buy
    await page.goto('/buy', { waitUntil: 'networkidle' });
    await expect(page.getByText('Sunlit Terrace Duplex Bandra')).toHaveCount(0);

    // 5. Partner With Us form
    await page.goto('/partner-with-us', { waitUntil: 'networkidle' });
    await page.getByLabel(/Brokerage Firm Name/i).fill('Crestline Realty Advisors');
    await page.getByLabel(/Authorized Signatory/i).fill('Rohan Kulkarni');
    await page.locator('#pw-phone').fill('+91 98204 55110');
    await page.getByLabel('Official Email').fill('rohan@crestline.in');
    await page.getByLabel(/RERA Agent Number/i).fill('A51900099120');
    await page.getByLabel(/PAN or GSTIN/i).fill('AABCC1234D');
    await page.getByRole('button', { name: /Apply as Registered Channel Partner/i }).click();
    await expect(page.getByText(/Channel Partner Application Received/i)).toBeVisible();

    // 6. Customer Account screenshot
    await page.goto('/account', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /Account Overview/i })).toBeVisible();
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/step1-web-account-1280.png` });
    }
  });

  test('scroll-pinned fixed filter bar docks smoothly below header without overlap at 1280px and 390px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const form = page.getByRole('form', { name: 'Property portfolio search' });
    await expect(form).toHaveAttribute('data-pinned', 'false');

    // Scroll past hero search bar into curated listings
    await page.evaluate(() => window.scrollTo(0, 820));
    await page.waitForTimeout(150);

    await expect(form).toHaveAttribute('data-pinned', 'true');
    const metrics = await page.evaluate(() => {
      const f = document.querySelector('form[aria-label="Property portfolio search"]') as HTMLElement;
      const h = document.querySelector('header') as HTMLElement;
      const cs = window.getComputedStyle(f);
      const fr = f.getBoundingClientRect();
      const hr = h.getBoundingClientRect();
      return {
        position: cs.position,
        formTop: Math.round(fr.top),
        headerBottom: Math.round(hr.bottom),
        formHeight: Math.round(fr.height),
        overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
      };
    });

    expect(metrics.position).toBe('fixed');
    expect(metrics.formTop).toBeGreaterThanOrEqual(metrics.headerBottom - 2);
    expect(metrics.formHeight).toBeLessThanOrEqual(72);
    expect(metrics.overflow).toBe(false);

    // Filter via pinned bar updates live listings count
    await page.getByRole('button', { name: 'Rent', exact: true }).click();
    await expect(page.getByText(/Showing 4 of 13 published listings/i)).toBeVisible();

    const screenshotDir = process.env.PW_SCREENSHOT_DIR;
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/web-sticky-filter-1280.png` });
    }

    // Mobile 390px: pinned bar remains slim with expandable Filter toggle
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 920));
    await page.waitForTimeout(150);
    await expect(form).toHaveAttribute('data-pinned', 'true');
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(mobileOverflow).toBe(false);
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await expect(page.locator('#hero-location')).toBeVisible();
  });

  test('Unified multilingual routes (/en-ae, /ar-ae), 360/3D/FloorPlan tabs, and RFP portal render cleanly at 375–1440px', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    for (const vp of [
      { name: 'mobile-375', width: 375, height: 812 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'desktop-1280', width: 1280, height: 800 },
      { name: 'desktop-1440', width: 1440, height: 900 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto('/', { waitUntil: 'load' });
      const homeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(homeOverflow, `Overflow on / @ ${vp.name}`).toBe(false);

      await page.goto('/en-ae', { waitUntil: 'domcontentloaded' });
      await expect(
        page.getByRole('heading', { level: 1, name: /Verified Dubai Properties/i }),
      ).toBeVisible();
      const enOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(enOverflow, `Overflow on /en-ae @ ${vp.name}`).toBe(false);

      await page.goto('/ar-ae', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('[dir="rtl"]')).toBeVisible();
      const arOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(arOverflow, `Overflow on /ar-ae @ ${vp.name}`).toBe(false);
    }

    // Separate 360 Tour, 3D Model Viewer, and Floor Plans tabs on property detail
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/properties/marina-promenade-2br-waterfront-residence', {
      waitUntil: 'networkidle',
    });
    await page.getByRole('tab', { name: /360° Virtual Tour/i }).click();
    await expect(page.getByTestId('tour-360-viewer')).toBeVisible();

    await page.getByRole('tab', { name: /3D Model Viewer/i }).click();
    await expect(page.getByTestId('model-3d-viewer')).toBeVisible();

    await page.getByRole('tab', { name: /Floor Plans/i }).click();
    await expect(page.getByTestId('floorplan-viewer')).toBeVisible();

    // Public RFP Portal + filters + private draft isolation + live proposal tracking + Q&A
    await page.goto('/rfp', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Request for Proposals/i }),
    ).toBeVisible();
    await expect(page.getByText(/RFQ-DXB-WHS-02/i)).toHaveCount(0);
    await page.getByLabel('Filter by Category').selectOption('office_space');
    await expect(page.getByText(/Grade-A Regional HQ Office/i)).toBeVisible();
    await page.getByLabel('Filter by Category').selectOption('');

    await page.getByLabel('Vendor tracking code').fill('RFP-2026-4812');
    await page.getByRole('button', { name: 'Check Status' }).click();
    await expect(page.getByText(/Emirates PropTech Integrators/i)).toBeVisible();

    await page.goto('/rfp/difc-business-bay-hq-office-leasing-rfp', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Clarification Q&A/i })).toBeVisible();

    // Corporate Services & Submit Property Requirement intake
    await page.goto('/corporate-services', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { level: 1, name: /Corporate Real Estate/i }),
    ).toBeVisible();

    await page.goto('/submit-requirement', { waitUntil: 'networkidle' });
    await page.getByLabel('Full Name').fill('Zayed Al-Maktoum');
    await page.getByLabel('Work Email').fill('zayed.req@example.ae');
    await page.getByLabel('Phone Number').fill('+971504443322');
    await page.getByLabel('Specifications').fill('Need 10,000 sq.ft fitted Grade-A office in DIFC Gate Village.');
    await page.getByRole('button', { name: /Submit Property Requirement/i }).click();
    await expect(page.getByText(/Reference Number: REQ-/i)).toBeVisible();
  });
});
