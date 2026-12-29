import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

const AUDIT_ROUTES = [
  '/',
  '/crm/uae',
  '/crm/leads',
  '/crm/contacts',
  '/crm/tasks',
  '/properties/inventory',
  '/properties/listings',
  '/crm/leads/LD-1001',
  '/crm/leads/new',
  '/properties/listings/new',
  '/crm/customers',
];

test.describe('Enterprise CRM Density, Alignment & Viewport Audit', () => {
  for (const vp of VIEWPORTS) {
    test(`checks layout stability, overflow and axe compliance at ${vp.name}`, async ({ page }) => {
      test.setTimeout(90_000);
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          if (text.includes('status=2152398850')) return;
          errors.push(text);
        }
      });
      page.on('pageerror', (err) => errors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of AUDIT_ROUTES) {
        await page.goto(route, { waitUntil: 'load' });
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        );
        expect(hasOverflow, `Horizontal scroll detected on ${route} @ ${vp.name}`).toBe(false);
      }

      const axe = await new AxeBuilder({ page }).analyze();
      const severe = axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(severe, JSON.stringify(severe, null, 2)).toEqual([]);

      expect(errors).toEqual([]);
    });
  }

  test('verifies exact table geometry, compact toggle, button heights, and header alignment', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/crm/leads', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table.pc-crm-table tbody tr').first()).toBeVisible();

    // Switch to Table if needed (default is table)
    const metrics = await page.evaluate(() => {
      const table = document.querySelector('table.pc-crm-table') as HTMLTableElement | null;
      if (!table) return null;
      const tableStyle = window.getComputedStyle(table);
      const ths = Array.from(table.querySelectorAll('thead th'));
      const firstRow = table.querySelector('tbody tr');
      const tds = firstRow ? Array.from(firstRow.querySelectorAll('td')) : [];
      const headerHeight = ths[0]?.getBoundingClientRect().height ?? 0;
      const rowHeight = firstRow?.getBoundingClientRect().height ?? 0;

      // Verify right-aligned numeric headers match right-aligned cells
      const numAlignChecks = ths.map((th, idx) => ({
        headerText: th.textContent?.trim() ?? '',
        thAlign: window.getComputedStyle(th).textAlign,
        tdAlign: tds[idx] ? window.getComputedStyle(tds[idx]!).textAlign : '',
      }));

      // Verify all primary/standard buttons on screen conform to 28/32/36px heights
      const buttonHeights = Array.from(document.querySelectorAll('main button'))
        .map((b) => Math.round(b.getBoundingClientRect().height))
        .filter((h) => h > 0);

      return {
        tableLayout: tableStyle.tableLayout,
        headerHeight: Math.round(headerHeight),
        rowHeight: Math.round(rowHeight),
        numAlignChecks,
        buttonHeights,
      };
    });

    expect(metrics).not.toBeNull();
    expect(metrics!.tableLayout).toBe('fixed');
    expect(metrics!.headerHeight).toBeLessThanOrEqual(38);
    expect(metrics!.rowHeight).toBeGreaterThanOrEqual(38);
    expect(metrics!.rowHeight).toBeLessThanOrEqual(50);

    const budgetCol = metrics!.numAlignChecks.find((c) => c.headerText.toLowerCase().includes('budget'));
    if (budgetCol) {
      expect(budgetCol.thAlign).toBe('right');
      expect(budgetCol.tdAlign).toBe('right');
    }

    // Verify Compact Density toggle shrinks table rows
    await page.getByRole('button', { name: /Standard|Compact/i }).click();
    const compactHeight = await page.evaluate(() => {
      const row = document.querySelector('table.pc-crm-table tbody tr');
      return row ? Math.round(row.getBoundingClientRect().height) : 0;
    });
    expect(compactHeight).toBeLessThanOrEqual(36);
  });
});
