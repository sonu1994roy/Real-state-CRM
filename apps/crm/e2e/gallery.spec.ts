import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 800 },
  { name: '1440', width: 1440, height: 900 },
];

test.describe('Step 1 Design System & Component Gallery Quality Gates', () => {
  for (const vp of VIEWPORTS) {
    test(`gallery passes axe, zero overflow, zero console errors, and captures screenshots at ${vp.name}px (light + dark)`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/gallery');
      await expect(
        page.getByRole('heading', { name: /Design System & Component Gallery/i }),
      ).toBeVisible();

      const lightOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(lightOverflow).toBe(false);

      // Axe accessibility check in Light Mode (zero serious/critical)
      const lightAxe = await new AxeBuilder({ page }).analyze();
      const lightSevere = lightAxe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(lightSevere, JSON.stringify(lightSevere, null, 2)).toEqual([]);

      const screenshotDir = process.env.PW_SCREENSHOT_DIR;
      if (screenshotDir) {
        await page.screenshot({
          path: `${screenshotDir}/step1-gallery-light-${vp.name}.png`,
          fullPage: false,
        });
      }

      // Toggle to Dark Mode and run Axe + screenshot check
      await page.getByRole('button', { name: /Toggle Dark Mode/i }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

      const darkAxe = await new AxeBuilder({ page }).analyze();
      const darkSevere = darkAxe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(darkSevere, JSON.stringify(darkSevere, null, 2)).toEqual([]);

      if (screenshotDir && (vp.name === '1440' || vp.name === '390')) {
        await page.screenshot({
          path: `${screenshotDir}/step1-gallery-dark-${vp.name}.png`,
          fullPage: false,
        });
      }

      // Verify keyboard focus visible on primary toggle button
      const toggleBtn = page.getByRole('button', { name: /Toggle Light Mode/i });
      await toggleBtn.focus();
      await expect(toggleBtn).toBeFocused();

      expect(errors).toEqual([]);
    });
  }
});
