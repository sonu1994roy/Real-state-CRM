import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

test.describe('PropCRM Full Modules, Gallery, Role Dashboards & Responsive Gates', () => {
  for (const vp of VIEWPORTS) {
    test(`renders dashboard and component gallery with zero axe violations and zero overflow at ${vp.name}`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        'Team Pipeline & SLA Command',
      );

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(hasOverflow).toBe(false);

      const axe = await new AxeBuilder({ page }).analyze();
      const severe = axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(severe, JSON.stringify(severe, null, 2)).toEqual([]);

      const screenshotDir = process.env.PW_SCREENSHOT_DIR;
      if (screenshotDir) {
        await page.screenshot({
          path: `${screenshotDir}/step3-crm-dashboard-${vp.name}.png`,
          fullPage: false,
        });
      }

      if (vp.name === 'desktop-1440') {
        await page.getByRole('button', { name: /Switch to dark mode/i }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        const darkAxe = await new AxeBuilder({ page }).analyze();
        const darkSevere = darkAxe.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical',
        );
        expect(darkSevere, JSON.stringify(darkSevere, null, 2)).toEqual([]);
        if (screenshotDir) {
          await page.screenshot({
            path: `${screenshotDir}/step3-crm-dashboard-dark-1440.png`,
            fullPage: false,
          });
        }
        await page.getByRole('button', { name: /Switch to light mode/i }).click();
      }

      await page.goto('/gallery');
      await expect(
        page.getByRole('heading', { name: /Design System & Component Gallery/i }),
      ).toBeVisible();

      await page.getByRole('button', { name: /Toggle Dark Mode/i }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.getByRole('button', { name: /Toggle Light Mode/i }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

      expect(errors).toEqual([]);
    });
  }

  test('verifies interactive CRM workflows, tenant module toggles, and all 8 navigation groups', async ({
    page,
  }) => {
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

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Switch to Admin to unlock all 8 groups
    await page.getByLabel('Demo Role Dashboard').selectOption('admin');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Executive Operations & Governance Overview',
    );

    // 1. Leads page: Table + Kanban + Detail Drawer (Matched Inventory + Quick Note) + Add Lead modal
    await page.goto('/crm/leads');
    await expect(page.getByRole('heading', { name: /Leads & Pipeline/i })).toBeVisible();
    await page.getByText('Rahul Menon').first().click();
    await expect(page.getByRole('dialog', { name: 'Rahul Menon' })).toBeVisible();
    await expect(page.getByText(/Matched Public Inventory/i)).toBeVisible();

    const screenshotDir = process.env.PW_SCREENSHOT_DIR;
    if (screenshotDir) {
      await page.screenshot({
        path: `${screenshotDir}/step3-crm-leads-drawer-1440.png`,
        fullPage: false,
      });
    }

    await page.getByRole('tab', { name: /Timeline/i }).click();
    await page.getByLabel(/Quick follow-up note/i).fill('Shared Worli floor plan brochure on WhatsApp');
    await page.getByRole('button', { name: 'Log Note' }).click();
    await expect(page.getByText(/Shared Worli floor plan brochure/i)).toBeVisible();
    await page.getByRole('button', { name: 'Close drawer' }).click();

    await page.getByRole('button', { name: 'Kanban' }).click();
    await expect(page.getByRole('region', { name: 'Pipeline Kanban Board' })).toBeVisible();

    if (screenshotDir) {
      await page.screenshot({
        path: `${screenshotDir}/step3-crm-leads-kanban-1440.png`,
        fullPage: false,
      });
    }

    // Add Lead with Zod validation
    await page.getByRole('button', { name: 'Add Lead' }).click();
    await page.getByLabel('Full Name').fill('Anirban Sen');
    await page.getByLabel('Phone Number').fill('+91 98300 99881');
    await page.getByRole('button', { name: 'Create Lead' }).click();
    await page.getByRole('button', { name: 'Table' }).click();
    await expect(page.getByText('Anirban Sen', { exact: true })).toBeVisible();

    // 2. Inventory Stack Grid & Unit Hold Drawer
    await page.goto('/properties/inventory');
    await expect(page.getByRole('heading', { name: /Tower & Unit Inventory Stack/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /B-1201/i })).toBeVisible();
    if (screenshotDir) {
      await page.screenshot({
        path: `${screenshotDir}/inventory-grid-1280.png`,
        fullPage: false,
      });
    }
    await page.getByRole('button', { name: /B-1201/i }).click();
    await expect(page.getByRole('dialog', { name: 'Unit B-1201' })).toBeVisible();
    await page.getByRole('button', { name: 'Close drawer' }).click();

    // 3. WhatsApp Inbox
    await page.goto('/crm/inbox');
    await expect(page.getByRole('heading', { name: /Shared WhatsApp/i })).toBeVisible();
    await page.getByRole('button', { name: /Karan Johar/i }).click();
    await expect(page.getByText(/opted out/i).first()).toBeVisible();

    // 4. Website CMS Page Builder & Sales/Partners/Marketing/Reports/Admin
    for (const path of [
      '/crm/contacts',
      '/crm/customers',
      '/crm/tasks',
      '/crm/calendar',
      '/crm/visits',
      '/crm/calls',
      '/properties/submissions',
      '/properties/listings',
      '/properties/projects',
      '/sales/bookings',
      '/sales/collections',
      '/sales/cost-sheets',
      '/sales/refunds',
      '/sales/handover',
      '/sales/support',
      '/rentals/dashboard',
      '/rentals/leases',
      '/rentals/invoices',
      '/partners/brokers',
      '/partners/leads',
      '/partners/commissions',
      '/partners/payouts',
      '/marketing/campaigns',
      '/marketing/sources',
      '/marketing/automations',
      '/marketing/templates',
      '/website/dashboard',
      '/website/pages',
      '/website/publishing',
      '/website/media',
      '/website/menus',
      '/website/blog',
      '/website/seo',
      '/website/forms',
      '/website/settings',
      '/reports/sales',
      '/reports/roi',
      '/admin/users',
      '/admin/roles',
      '/admin/modules',
      '/admin/integrations',
      '/admin/compliance',
      '/admin/audit-logs',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    // 5. Toggle Brokerage module ON in /admin/modules and verify Mandates appears in Sidebar
    await page.goto('/admin/modules');
    await page.getByRole('switch', { name: /Toggle Brokerage/i }).click();
    await expect(page.getByRole('button', { name: 'Mandates' })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('verifies Customer 360, Owner Submission Verification, Rental Invoicing, Website CMS & zero dead buttons', async ({
    page,
  }) => {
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

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByLabel('Demo Tenant Mode').selectOption('unified');
    await page.getByLabel('Demo Role Dashboard').selectOption('admin');

    const screenshotDir = process.env.PW_SCREENSHOT_DIR;

    // A. Owner Submission Verification Queue
    await page.goto('/properties/submissions');
    await expect(
      page.getByRole('heading', { level: 1, name: /Owner Submission Review/i }),
    ).toBeVisible();
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/crm-submissions-1440.png` });
    }

    // B. Customer 360 Consolidated Profile (Buy + Rent + Receipts)
    await page.goto('/crm/customers');
    await expect(
      page.getByRole('heading', { level: 1, name: /Customer 360/i }),
    ).toBeVisible();
    await page.getByRole('tab').first().isVisible().catch(() => false);
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/crm-customer360-1440.png` });
    }

    // C. Rental Dashboard, Leases, Recurring Invoices, Generate Monthly Invoice + Record Payment
    await page.goto('/rentals/dashboard');
    await expect(
      page.getByRole('heading', { level: 1, name: /Rental Portfolio/i }),
    ).toBeVisible();
    await page.goto('/rentals/invoices');
    await expect(
      page.getByRole('heading', { level: 1, name: /Rent Invoices/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Generate Monthly Invoice' }).click();
    await expect(page.getByText('Calculated Invoice Total')).toBeVisible();
    await page.getByLabel('Billing Period').fill('May 2027');
    await page.getByRole('button', { name: 'Generate Invoice' }).click();
    await expect(page.getByText('May 2027').first()).toBeVisible();

    await page.getByRole('button', { name: 'Record Payment', exact: true }).click();
    await page.getByLabel('Transaction / UTR Reference').fill('UTR-E2E-88219');
    await page.getByRole('button', { name: 'Verify & Post Payment' }).click();
    if (screenshotDir) {
      await page.screenshot({ path: `${screenshotDir}/crm-rent-invoices-1440.png` });
    }

    // C2. Collections Ledger & Receipts
    await page.goto('/sales/collections');
    await page.getByRole('tab', { name: /Payment Ledger & Receipts/i }).click();
    await expect(page.getByText('UTR-E2E-88219').first()).toBeVisible();

    // C3. Admin Users Edit, Invite, Block Filter & RBAC Role Creation
    await page.goto('/admin/users');
    await page.getByRole('button', { name: 'View' }).first().click();
    await page.getByLabel('Data Scope').selectOption('project');
    await page.getByRole('button', { name: 'Save User' }).click();
    await page.getByRole('button', { name: /^Blocked/i }).click();
    await expect(page.getByText('Farhan Siddiqui')).toBeVisible();
    await page.getByRole('button', { name: /^All Users/i }).click();

    await page.goto('/admin/roles');
    await page.getByRole('button', { name: 'Create Role' }).click();
    await page.getByLabel('Role Name').fill('Finance Reviewer');
    await page.getByLabel('Row Data Scope').selectOption('Tenant');
    await page.getByRole('button', { name: 'Save Role Permissions' }).click();
    await expect(page.getByText('Finance Reviewer').first()).toBeVisible();

    // C4. Landing, Blocked Login Guard, Forgot & Reset Password Flows
    await page.goto('/welcome');
    await expect(
      page.getByRole('heading', { level: 1, name: /Unified Control for Real Estate/i }),
    ).toBeVisible();
    await page.goto('/login');
    await page.getByRole('button', { name: 'Blocked Account' }).click();
    await page.getByRole('button', { name: 'Sign In to Workspace' }).click();
    await expect(page.getByRole('alert')).toContainText(/Suspended|blocked/i);

    await page.goto('/forgot-password');
    await page.getByLabel('Work Email').fill('priya@apexhorizon.in');
    await page.getByRole('button', { name: 'Send Reset Instructions' }).click();
    await expect(page.getByRole('status')).toContainText(/password reset instructions/i);
    await page.getByRole('link', { name: 'Continue to Set New Password' }).click();
    await page.getByLabel('New Password (min 8 chars)').fill('PropCrm#New2027');
    await page.getByLabel('Confirm New Password').fill('PropCrm#New2027');
    await page.getByRole('button', { name: 'Update Password' }).click();
    await expect(page.getByText('Password Updated Successfully')).toBeVisible();

    await page.getByRole('button', { name: 'Continue to Sign In' }).click();
    await page.getByRole('button', { name: 'Super Admin' }).click();
    await page.getByRole('button', { name: 'Sign In to Workspace' }).click();
    await expect(page).toHaveURL(/\/$/);

    // D. Website CMS Homepage Configurator
    await page.goto('/website/dashboard');
    await expect(
      page.getByRole('heading', { level: 1, name: /Website CMS Overview/i }),
    ).toBeVisible();

    // D2. Unified Enterprise AI Platform, RFP & Central Inventory Feeds (No isolated Dubai workspace silo)
    await page.goto('/ai/command-center');
    await expect(page.getByRole('heading', { level: 1, name: /AI Command Center/i })).toBeVisible();
    await page.getByRole('button', { name: 'Run AI Match' }).click();
    await expect(page.getByText(/Found .* verified active residences/i)).toBeVisible();

    await page.goto('/ai/conversations');
    await expect(page.getByRole('heading', { level: 1, name: /AI Omnichannel Conversations/i })).toBeVisible();

    await page.goto('/properties/connectors');
    await expect(page.getByRole('heading', { level: 1, name: /Inventory Provider Feeds/i })).toBeVisible();

    await page.goto('/admin/rfps');
    await expect(page.getByRole('heading', { level: 1, name: /RFP Management/i })).toBeVisible();
    await expect(page.getByText(/AI-Powered Real Estate Platform – Dubai, UAE/i)).toBeVisible();

    // D3. Real Estate RFP & Proposals routes + S3 Storage card + Dark Mode select visibility
    await page.goto('/rfps');
    await expect(page.getByRole('heading', { level: 1, name: /RFP Management & Proposals/i })).toBeVisible();
    await expect(page.getByText(/RFP-DXB-CORP-01/i)).toBeVisible();

    await page.goto('/rfps/rfp_dxb_office_01');
    await expect(page.getByRole('heading', { level: 1, name: /Grade-A Regional HQ Office/i })).toBeVisible();
    await page.getByRole('tab', { name: /Vendor Q&A/i }).click();
    await page.getByRole('tab', { name: /Documents & History/i }).click();

    await page.goto('/rfps/new');
    await expect(page.getByRole('heading', { level: 1, name: /Create Real Estate RFP/i })).toBeVisible();
    await expect(page.getByText(/Total Weight: 100%/i)).toBeVisible();

    await page.goto('/rfps/compare');
    await expect(page.getByRole('heading', { level: 1, name: /Proposal Comparison & Evaluation/i })).toBeVisible();

    await page.goto('/rfps/my-proposals');
    await expect(page.getByRole('heading', { level: 1, name: /Broker & Partner Proposal Desk/i })).toBeVisible();

    await page.goto('/rfps/requirements');
    await expect(page.getByRole('heading', { level: 1, name: /Client Property Requirements Intake/i })).toBeVisible();

    await page.goto('/rfps/templates');
    await expect(page.getByRole('heading', { level: 1, name: /RFP Templates & Scoring Defaults/i })).toBeVisible();

    await page.goto('/properties/listings/new');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // E. Dead-Button Scan across primary CRM, RFP & AI operational routes
    for (const route of [
      '/crm/leads',
      '/crm/customers',
      '/ai/command-center',
      '/ai/agents',
      '/ai/buyer-agent',
      '/ai/investor-agent',
      '/ai/settings',
      '/properties/submissions',
      '/properties/connectors',
      '/sales/bookings',
      '/rentals/leases',
      '/rentals/invoices',
      '/rfps',
      '/rfps/new',
      '/rfps/compare',
      '/rfps/my-proposals',
      '/rfps/requirements',
      '/rfps/templates',
      '/admin/rfps',
      '/reports/executive',
      '/reports/ai',
      '/website/dashboard',
    ]) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const deadButtons = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const dead: string[] = [];
        for (const btn of buttons) {
          if (btn.disabled) continue;
          const style = window.getComputedStyle(btn);
          const rect = btn.getBoundingClientRect();
          if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0) {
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
            dead.push(btn.innerText.trim() || btn.getAttribute('aria-label') || 'unnamed');
          }
        }
        return dead;
      });
      expect(deadButtons, `Dead buttons detected on ${route}`).toEqual([]);
    }

    expect(errors).toEqual([]);
  });
});
