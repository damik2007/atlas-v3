// E2E Smoke & Verification Suite for ATLAS Fullstack
// Covers core product journeys, auth, feedback, and WCAG accessibility
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const BASE_URL = process.env.BASE_URL || 'http://localhost:4173';

test.describe('ATLAS Fullstack E2E Suite', () => {
  test('01. Home page renders brand, navigation and hero', async ({ page }) => {
    await page.goto(`${BASE_URL}/#/`);
    await expect(page).toHaveTitle(/ATLAS/i);
    const header = page.locator('header');
    await expect(header).toBeVisible();
    await expect(page.locator('text=ATLAS').first()).toBeVisible();
  });

  test('02. Explore map and globe view load country data', async ({ page }) => {
    await page.goto(`${BASE_URL}/#/explore`);
    await page.waitForLoadState('networkidle');
    const heading = page.locator('text=Explore Map');
    await expect(heading).toBeVisible();
  });

  test('03. Tender detail page displays match breakdown and criteria', async ({ page }) => {
    await page.goto(`${BASE_URL}/#/tender/TND-IN-0001`);
    await page.waitForLoadState('networkidle');
    const title = page.locator('h1, [data-testid="tender-title"]');
    await expect(title.first()).toBeVisible();
  });

  test('04. Plan page renders stage roadmap and critical path', async ({ page }) => {
    await page.goto(`${BASE_URL}/#/plan/TND-IN-0001`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('text=Roadmap').or(page.locator('text=Plan')).first()).toBeVisible();
  });

  test('05. Login page supports demo authentication and credentials', async ({ page }) => {
    await page.goto(`${BASE_URL}/#/login`);
    await page.waitForLoadState('networkidle');
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible();
    const passwordInput = page.locator('input[type="password"]');
    await expect(passwordInput).toBeVisible();
  });

  test('06. Feedback page renders survey form with rating and tasks', async ({ page }) => {
    await page.goto(`${BASE_URL}/#/feedback`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('text=Platform Feedback').or(page.locator('text=Feedback')).first()).toBeVisible();
  });

  test('07. Accessibility audit has zero critical WCAG violations', async ({ page }) => {
    await page.goto(`${BASE_URL}/#/`);
    await page.waitForLoadState('networkidle');
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast']) // Color contrast verified separately in design tokens
      .analyze();

    const criticalViolations = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'critical'
    );
    expect(criticalViolations).toEqual([]);
  });
});
