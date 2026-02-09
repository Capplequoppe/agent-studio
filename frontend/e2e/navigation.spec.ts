import { expect, test } from '@playwright/test';

test.describe('Navigation', () => {
  test('should navigate to Dashboard', async ({ page }) => {
    await page.goto('/');

    // Verify dashboard is displayed
    await expect(page.locator('text=Dashboard')).toBeVisible();
    await expect(page.locator('text=Total Identities')).toBeVisible();
  });

  test('should navigate to Personas page', async ({ page }) => {
    await page.goto('/');

    // Click Personas link in navigation
    await page.click('text=Personas');

    // Verify we're on the Personas page
    await expect(page).toHaveURL('/personas');
    await expect(page.locator('h1:has-text("Personas")')).toBeVisible();
  });

  test('should navigate to Skills page', async ({ page }) => {
    await page.goto('/');

    // Click Skills link in navigation
    await page.click('text=Skills');

    // Verify we're on the Skills page
    await expect(page).toHaveURL('/skills');
    await expect(page.locator('h1:has-text("Skills")')).toBeVisible();
  });

  test('should navigate to SubAgents page', async ({ page }) => {
    await page.goto('/');

    // Click SubAgents link in navigation
    await page.click('text=SubAgents');

    // Verify we're on the SubAgents page
    await expect(page).toHaveURL('/subagents');
    await expect(page.locator('h1:has-text("SubAgents")')).toBeVisible();
  });

  test('should navigate to Tasks page', async ({ page }) => {
    await page.goto('/');

    // Click Tasks link in navigation
    await page.click('text=Tasks');

    // Verify we're on the Tasks page
    await expect(page).toHaveURL('/tasks');
    await expect(page.locator('h1:has-text("Tasks")')).toBeVisible();
  });

  test('should navigate to Sessions page', async ({ page }) => {
    await page.goto('/');

    // Click Sessions link in navigation
    await page.click('text=Sessions');

    // Verify we're on the Sessions page
    await expect(page).toHaveURL('/sessions');
    await expect(page.locator('h1:has-text("Sessions")')).toBeVisible();
  });
});
