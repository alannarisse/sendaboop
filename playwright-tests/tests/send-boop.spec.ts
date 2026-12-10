import { fillParticipants } from '../src/actions/forms';
import * as ui from '../src/selectors';
import { test, expect } from '../fixtures';

test.describe('Send a Boop - Main Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display the main screen with animal selector and form', async ({ page }) => {
    // Check header content
    await expect(page.getByText('Send A Boop!')).toBeVisible();

    // Check animal grid is displayed (animals are randomized, so check for first few from static list)
    const animalGrid = ui.animals(page);
    await expect(animalGrid.first()).toBeVisible();

    // Check form fields are present
    await expect(ui.senderNameInput(page)).toBeVisible();
    await expect(ui.senderEmailInput(page)).toBeVisible();
    await expect(ui.recipientNameInput(page)).toBeVisible();
    await expect(ui.recipientEmailInput(page)).toBeVisible();
    await expect(ui.messageInput(page)).toBeVisible();

    // Check send button is present
    const sendButton = ui.sendButton(page);
    await expect(sendButton).toBeVisible();
  });

  test('should allow selecting an animal and show heart badge', async ({ page }) => {
    // Click on first available animal
    const firstAnimal = ui.animals(page).first();
    await firstAnimal.click();

    // Check that the animal has the selected style (coral border)
    // The component applies a different borderColor when selected
    await expect(ui.selectedAnimal(page)).toHaveCSS('border-color', 'rgb(248, 113, 113)');
  });

  test('should disable sending when a required field is cleared', async ({ page }) => {
    await ui.animals(page).first().click();
    await fillParticipants(page, {
      senderName: 'Sender',
      senderEmail: 'sender@example.com',
      recipientName: 'Friend',
      recipientEmail: 'friend@example.com',
    });
    await expect(ui.sendButton(page)).not.toHaveAttribute('aria-disabled', 'true');
    await ui.senderNameInput(page).fill('');
    await expect(ui.sendButton(page)).toHaveAttribute('aria-disabled', 'true');
  });

  test('should show validation error for invalid sender email', async ({ page }) => {
    // Fill form with invalid email
    await fillParticipants(page, {
      senderName: 'John',
      senderEmail: 'invalid-email',
      recipientName: 'Jane',
      recipientEmail: 'jane@example.com',
    });

    // Select an animal
    await ui.animals(page).first().click();

    // Try to submit
    await ui.sendButton(page).click();

    // Check for email validation error
    await expect(ui.senderEmailError(page)).toContainText('valid email');
  });

  test('should show validation error for invalid recipient email', async ({ page }) => {
    // Fill form with invalid recipient email
    await fillParticipants(page, {
      senderName: 'John',
      senderEmail: 'john@example.com',
      recipientName: 'Jane',
      recipientEmail: 'not-an-email',
    });

    // Select an animal
    await ui.animals(page).first().click();

    // Try to submit
    await ui.sendButton(page).click();

    // Check for email validation error
    await expect(ui.recipientEmailError(page)).toContainText('valid email');
  });

  test('should limit message to 280 characters', async ({ page }) => {
    // Fill message with long text
    const longMessage = 'a'.repeat(300);
    await ui.messageInput(page).fill(longMessage);

    // Check that message is truncated
    const messageInput = ui.messageInput(page);
    const value = await messageInput.inputValue();
    expect(value.length).toBeLessThanOrEqual(280);
  });

  test('should keep send button disabled when no animal is selected', async ({ page }) => {
    // Fill all form fields without selecting animal
    await fillParticipants(page, {
      senderName: 'John',
      senderEmail: 'john@example.com',
      recipientName: 'Jane',
      recipientEmail: 'jane@example.com',
    });

    // Button should still be disabled without animal selection (React Native Web uses aria-disabled)
    const sendButton = ui.sendButton(page);
    await expect(sendButton).toHaveAttribute('aria-disabled', 'true');
  });

  test('should complete form submission and show pending verification screen', async ({ page }) => {
    // Mock the API endpoint to return pending verification
    await page.route('**/api/send-boop', async (route) => {
      expect(route.request().postDataJSON()).toMatchObject({ clientPlatform: 'web' });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          pendingVerification: true,
          message: 'Verification email sent! Check your inbox.',
        }),
      });
    });

    // Select an animal
    await ui.animals(page).first().click();

    // Fill form
    await fillParticipants(page, {
      senderName: 'Test Sender',
      senderEmail: 'sender@test.com',
      recipientName: 'Test Recipient',
      recipientEmail: 'recipient@test.com',
    });
    await ui.messageInput(page).fill('This is a test boop!');

    // Submit form
    await ui.sendButton(page).click();

    // Wait for navigation to success screen with pending state
    await expect(ui.successScreen(page)).toBeVisible();
    await expect(page.getByText('Check Your Email!')).toBeVisible();
    await expect(page.getByText('sender@test.com')).toBeVisible();
  });

  test('should display API error message on failure', async ({ page }) => {
    // Mock the API endpoint to return error
    await page.route('**/api/send-boop', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Server error occurred' }),
      });
    });

    // Select an animal
    await ui.animals(page).first().click();

    // Fill form
    await fillParticipants(page, {
      senderName: 'Test Sender',
      senderEmail: 'sender@test.com',
      recipientName: 'Test Recipient',
      recipientEmail: 'recipient@test.com',
    });

    // Submit form
    await ui.sendButton(page).click();

    // Check error message is displayed
    await expect(ui.apiError(page)).toBeVisible();
  });

  test('should navigate back to main screen from success screen', async ({ page }) => {
    // Mock the API endpoint
    await page.route('**/api/send-boop', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          pendingVerification: true,
        }),
      });
    });

    // Complete the flow
    await ui.animals(page).first().click();
    await fillParticipants(page, {
      senderName: 'Sender',
      senderEmail: 'sender@test.com',
      recipientName: 'Recipient',
      recipientEmail: 'recipient@test.com',
    });
    await ui.sendButton(page).click();

    // Wait for success screen
    await expect(ui.successScreen(page)).toBeVisible();

    // Click send another button
    await ui.sendAnotherButton(page).click();

    await expect(ui.senderNameInput(page).filter({ visible: true })).toHaveValue('');
    await expect(ui.messageInput(page).filter({ visible: true })).toHaveValue('');
  });
});

test.describe('Verify Page', () => {
  test('should show loading state initially', async ({ page }) => {
    // Mock the API to delay response
    await page.route('**/api/verify-boop/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, recipientName: 'Test', animalUid: 1 }),
      });
    });

    await page.goto('/verify?token=test-token');
    await expect(page.getByText('Verifying your boop...')).toBeVisible();
  });

  test('should show success state after verification', async ({ page }) => {
    // Mock the API endpoint
    await page.route('**/api/verify-boop/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          recipientName: 'Test Friend',
          animalUid: 1,
        }),
      });
    });

    await page.goto('/verify?token=valid-test-token');

    // Wait for success state
    await expect(page.getByText('Boop Sent!')).toBeVisible();
    await expect(page.getByText('Test Friend is going to love this!')).toBeVisible();
  });

  test('should show error for expired token', async ({ page }) => {
    // Mock the API endpoint
    await page.route('**/api/verify-boop/**', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: 'Token expired',
        }),
      });
    });

    await page.goto('/verify?token=expired-token');

    // Wait for error state
    await expect(page.getByText('Oops!')).toBeVisible();
    await expect(page.getByText('This verification link has expired')).toBeVisible();
  });

  test('should show error for already used token', async ({ page }) => {
    // Mock the API endpoint
    await page.route('**/api/verify-boop/**', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: 'Token already used',
        }),
      });
    });

    await page.goto('/verify?token=used-token');

    // Wait for error state
    await expect(page.getByText('Oops!')).toBeVisible();
    await expect(page.getByText('This boop has already been sent')).toBeVisible();
  });

  test('should show error for invalid token', async ({ page }) => {
    // Mock the API endpoint
    await page.route('**/api/verify-boop/**', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: 'Invalid token',
        }),
      });
    });

    await page.goto('/verify?token=invalid-token');

    // Wait for error state
    await expect(page.getByText('Oops!')).toBeVisible();
    await expect(page.getByText('This verification link is invalid')).toBeVisible();
  });

  test('should show error when no token provided', async ({ page }) => {
    await page.goto('/verify');

    // Wait for error state
    await expect(page.getByText('Oops!')).toBeVisible();
    await expect(page.getByText('No verification token was provided')).toBeVisible();
  });

  test('should navigate home from success state', async ({ page }) => {
    // Mock the API endpoint
    await page.route('**/api/verify-boop/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          recipientName: 'Test',
          animalUid: 1,
        }),
      });
    });

    await page.goto('/verify?token=valid-token');

    // Wait for success and click button
    await expect(page.getByText('Boop Sent!')).toBeVisible();
    await page.getByText('Send Another Boop').click();

    // Should be back on main screen (check for animal selector which is unique to home)
    await expect(ui.animals(page).first()).toBeVisible();
  });

  test('should navigate home from error state', async ({ page }) => {
    // Mock the API endpoint
    await page.route('**/api/verify-boop/**', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: 'Invalid token',
        }),
      });
    });

    await page.goto('/verify?token=invalid-token');

    // Wait for error and click button
    await expect(page.getByText('Oops!')).toBeVisible();
    await page.getByText('Try Again').click();

    // Should be back on main screen (check for animal selector which is unique to home)
    await expect(ui.animals(page).first()).toBeVisible();
  });
});

test.describe('Navigation', () => {
  test('should navigate to About page', async ({ page }) => {
    await page.goto('/');
    await page.getByText('About').click();
    await expect(page.getByText('Who Am I?')).toBeVisible();
  });

  test('should navigate to Contact page', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Contact').click();
    await expect(page.getByText('Get in Touch', { exact: true })).toBeVisible();
  });

  test('should navigate home from About page via logo', async ({ page }) => {
    await page.goto('/about');
    // Click the logo to go home
    await ui.homeLink(page).click();
    // Should be back on main screen (check for animal selector which is unique to home)
    await expect(ui.animals(page).first()).toBeVisible();
  });
});
