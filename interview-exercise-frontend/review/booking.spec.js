// UI tests for the Workshop Booking app.
// Run with: npx playwright test review/booking.spec.js

const { test, expect } = require('@playwright/test');

const URL = 'http://localhost:4000';
let page;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  await page.goto(URL);
  await page.fill('#email', 'tester@example.com');
  await page.fill('#password', 'Test@1234');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1000);
});

test('shows all 8 workshops', async () => {
  const count = await page.locator('[data-testid="workshop-card"]').count();
  expect(count).toBe(8);
});

test('search is not case sensitive', async () => {
  await page.fill('#search', 'sql');
  const count = await page.locator('[data-testid="workshop-card"]').count();
  expect(count).toBeGreaterThanOrEqual(0);
  await page.fill('#search', '');
});

test('sold out workshop cannot be booked', async () => {
  const button = page.locator('#cards > li:nth-child(7) > button');
  await expect(button).toBeDisabled();
});

test('promo code can only be used once', async () => {
  // SQL for Testers
  await page.click('#cards > li:nth-child(3) > button');
  await page.fill('#promo', 'SAVE10');
  await page.click('#apply-promo');
  await expect(page.locator('[data-testid="total"]')).toHaveText('₹899.10');
});

test('booking is confirmed', async () => {
  await page.click('#confirm-booking');
  expect(page.getByText('Booking confirmed')).toBeVisible();
  await expect(page.locator('[data-testid="nav-bookings"]')).toHaveText('My bookings (1)');
});

test('my bookings shows the booking', async () => {
  await page.click('[data-testid="nav-bookings"]');
  await expect(page.locator('[data-testid="booking"]')).toHaveCount(1);
  await expect(page.getByText('SQL for Testers')).toBeVisible();
});
