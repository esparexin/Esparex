import { expect, test } from '@playwright/test';
import {
  expectKeyboardAccess,
  installAuthenticatedUserApiMocks,
  seedAuthenticatedUserSession,
} from './fixtures/authenticatedUserSession';
import { expectNoAxeViolations } from './helpers/axeHelper';

test.describe('WCAG 2.2 AA Runtime Accessibility Suite', () => {
  test.beforeEach(async ({ page, context }) => {
    await installAuthenticatedUserApiMocks(page);
    await seedAuthenticatedUserSession(context);
  });
  test.describe('Journey 1: Landing Page & Navigation', () => {
    test('Category links follow the native reverse Tab mode', async ({ page }) => {
      await page.setContent('<button>Before</button><a href="#probe">Link</a><button>After</button>');
      await page.getByText('After').press('Shift+Tab');
      const linksIncluded = await page.getByRole('link').evaluate(el => el === document.activeElement);
      await page.goto('/');
      const link = page.getByRole('region', { name: 'Categories' }).getByRole('link').last();
      await expect(link).toHaveAccessibleName(/^Browse .+/);
      await page.getByRole('tab', { name: 'Filter by all listings' }).press(linksIncluded ? 'Shift+Tab' : 'Shift+Alt+Tab');
      await expect(link).toBeFocused();
      expect(await link.evaluate(el => el.matches(':focus-visible'))).toBe(true);
    });

    test('1.1 Automated Axe WCAG 2.2 AA Scan on Home Page', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await expect(page.getByRole('region', { name: 'No listings available right now.' })).toHaveCSS('animation-name', 'none');
      await expectNoAxeViolations(page, {
        exclude: ['iframe', '#google-maps-container']
      });
    });

    test('1.2 Keyboard Tab order & visible focus on header interactive controls', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Start tabbing from document body
      await page.keyboard.press('Tab');

      // Ensure active element is an interactive control
      const isInteractive = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return false;
        const tag = el.tagName.toLowerCase();
        const role = el.getAttribute('role');
        return ['button', 'input', 'a', 'select'].includes(tag) || ['button', 'link', 'combobox'].includes(role || '');
      });
      expect(isInteractive).toBe(true);

      // Verify visible focus styling is present (outline or box-shadow)
      const hasFocusIndicator = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return false;
        const style = window.getComputedStyle(el);
        return (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== 'none';
      });
      expect(hasFocusIndicator).toBe(true);
    });
  });
  test.describe('Journey 2: Browse & Filters Discovery', () => {
    test('2.1 Filter Accordions have aria-expanded, aria-controls and keyboard toggles', async ({ page }) => {
      test.skip(test.info().project.name === 'mobile-chrome', 'Desktop facet accordions; mobile drawer is covered by ui-governance.');
      await page.goto('/search');
      await page.waitForLoadState('networkidle');

      const accordions = page.locator('button[aria-controls][aria-expanded]').filter({ visible: true });
      const count = await accordions.count();

      expect(count).toBeGreaterThan(0);
      {
        const firstToggle = accordions.first();
        const initialExpanded = await firstToggle.getAttribute('aria-expanded');
        const controlsId = await firstToggle.getAttribute('aria-controls');

        expect(controlsId).toBeTruthy();

        // Toggle state
        await firstToggle.click();

        const newExpanded = await firstToggle.getAttribute('aria-expanded');
        expect(newExpanded).not.toBe(initialExpanded);
      }
    });

    test('2.2 Automated Axe Scan on Browse Results Container', async ({ page }) => {
      await page.goto('/search');
      await page.waitForLoadState('networkidle');

      await expectNoAxeViolations(page, {
        include: ['main', 'header', 'nav']
      });
    });
  });
  test.describe('Journey 3: Post-Ad Wizard & Form Controls', () => {
    test('3.1 Dialog focus trapping, aria-modal, and Escape key dismissal', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Locate visible Post Ad button on desktop or mobile
      const postAdBtn = page.locator('button:has-text("Post Ad"), a:has-text("Post Ad")').filter({ visible: true }).first();
      await expect(postAdBtn).toBeVisible();
      await postAdBtn.click();

      // Verify dialog attributes
      const dialog = page.locator('[role="dialog"]').first();
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('data-state', 'open');

      // Verify focus is inside dialog
      const isFocusInDialog = await page.evaluate(() => {
        const dialogEl = document.querySelector('[role="dialog"]');
        return dialogEl ? dialogEl.contains(document.activeElement) : false;
      });
      expect(isFocusInDialog).toBe(true);

      // Press Escape key
      await page.keyboard.press('Escape');

      // An untouched wizard closes and restores its trigger.
      await expect(dialog).toBeHidden();
      await expect(postAdBtn).toBeFocused();
    });

    test('3.2 Automated Axe Scan on Post-Ad Modal & Inputs', async ({ page }) => {
      await page.goto('/post-ad');
      await page.waitForLoadState('networkidle');

      await expectNoAxeViolations(page, {
        include: ['main', '[role="dialog"]']
      });
    });

    test('3.3 Form Inputs have accessible labels & computed font size >= 16px on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/post-ad');
      await page.waitForLoadState('networkidle');

      const inputs = page.locator('input:not([type="hidden"]), textarea, select');
      const inputCount = await inputs.count();

      for (let i = 0; i < inputCount; i++) {
        const input = inputs.nth(i);
        const isVisible = await input.isVisible();
        if (isVisible) {
          // Check accessible name
          const accessibleName = await input.evaluate((el: HTMLElement) => {
            return el.getAttribute('aria-label') ||
                   (el.labels && el.labels.length > 0 ? el.labels[0].innerText : null) ||
                   el.getAttribute('placeholder') ||
                   el.getAttribute('id');
          });
          expect(accessibleName).toBeTruthy();

          // Check computed font size >= 16px to prevent iOS viewport zoom jumps
          const fontSize = await input.evaluate((el: HTMLElement) => {
            return parseFloat(window.getComputedStyle(el).fontSize);
          });
          expect(fontSize).toBeGreaterThanOrEqual(16);
        }
      }
    });
  });
  test.describe('Journey 4: Status Announcements & Live Regions', () => {
    test('4.1 Verify presence of aria-live region for dynamic feedback', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const liveRegions = page.locator('[aria-live], [role="status"], [role="alert"]');
      const count = await liveRegions.count();
      expect(count).toBeGreaterThan(0);
    });
  });
});

test.describe('Guest authentication accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await installAuthenticatedUserApiMocks(page);
  });

test('Login restores header focus when pointer activation does not focus the trigger', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('esparex_location_prompt_dismissed', 'true');
    localStorage.setItem('esparex_cookie_consent', 'declined');
  });
  await page.goto('/');
  const login = page.getByRole('button', { name: /^(Login|Account)$/ });
  const dialog = page.getByRole('dialog', { name: 'Authentication' });
  await expect(login).toBeVisible();
  // Match WebKit tap behavior even in browsers that focus buttons on mouse down.
  await login.evaluate(button => button.addEventListener('mousedown', event => event.preventDefault(), { once: true }));
  await login.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog.getByRole('textbox', { name: 'Mobile Number' })).toBeFocused();
  // Measure contrast after the sheet and its contents finish fading in.
  await dialog.evaluate(async element => {
    const transitions = element.getAnimations({ subtree: true })
      .filter(animation => animation.effect?.getComputedTiming().endTime !== Infinity);
    await Promise.allSettled(transitions.map(animation => animation.finished));
  });
  await expectNoAxeViolations(page, { include: ['[role="dialog"]'] });
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(login).toBeFocused();
});
for (const isNewUser of [false, true]) {
  test(`Authentication follows the dialog heading hierarchy through OTP entry (new user ${isNewUser})`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.route('**/api/v1/auth/send-otp', route => route.fulfill({
      json: { success: true, isNewUser },
    }));
    await page.goto('/?login=true');
    const dialog = page.getByRole('dialog', { name: 'Authentication' });
    await expect(dialog.getByRole('heading', { level: 2, name: 'Authentication' })).toBeAttached();
    await expect(dialog.getByRole('heading', { level: 3, name: 'Welcome to Esparex' })).toBeVisible();
    await dialog.getByRole('textbox', { name: 'Mobile Number' }).fill('9000000001');
    await dialog.getByRole('button', { name: 'WhatsApp OTP' }).click();
    await expect(dialog.getByRole('heading', { level: 3, name: 'Verify OTP' })).toBeVisible();
    if (isNewUser) {
      const name = dialog.getByRole('textbox', { name: 'Your Full Name' });
      await expect(name).toHaveAccessibleDescription(/before entering the verification code/);
      await expect(name).toBeFocused();
      await name.fill('x');
      await expect(name).not.toHaveAttribute('aria-invalid', 'true');
      await name.blur();
      await expect(name).toHaveAttribute('aria-invalid', 'true');
      await name.fill('Test User');
      await expect(name).not.toHaveAttribute('aria-invalid', 'true');
      await name.press('Enter');
    }
    const otp = dialog.getByRole('textbox', { name: /digit verification code/ });
    await expect(otp).toBeFocused();
    await expect(otp).toHaveAttribute('autocomplete', 'one-time-code');
    const code = '0'.padEnd(await otp.evaluate(el => (el as HTMLInputElement).maxLength), '1');
    await page.keyboard.insertText(code);
    await expect(otp).toHaveValue(code);
    await expectKeyboardAccess(page, [otp, dialog.getByRole('button', { name: /Resend/ }), dialog.getByRole('button', { name: 'Verify OTP' })]);
    await expect(otp).toBeFocused();
    await expectNoAxeViolations(page, { include: ['[role="dialog"]'] });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
}

});
