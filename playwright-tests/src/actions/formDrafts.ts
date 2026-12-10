import type { Page } from '@playwright/test';
import * as ui from '../selectors';

export async function fillBoop(page: Page) {
  await ui.senderNameInput(page).filter({ visible: true }).fill('Sender');
  await ui.senderEmailInput(page).filter({ visible: true }).fill('sender@example.com');
  await ui.recipientNameInput(page).filter({ visible: true }).fill('Friend');
  await ui.recipientEmailInput(page).filter({ visible: true }).fill('friend@example.com');
  await ui.messageInput(page).filter({ visible: true }).fill('Keep this boop');
  const animal = ui.visibleAnimals(page).first();
  const id = await animal.getAttribute('data-testid');
  await animal.click();
  return id!;
}
export async function fillContact(page: Page) {
  await ui.contactName(page).filter({ visible: true }).fill('Contact Sender');
  await ui.contactEmail(page).filter({ visible: true }).fill('contact@example.com');
  await ui.contactMessage(page).filter({ visible: true }).fill('Keep this contact message');
}
