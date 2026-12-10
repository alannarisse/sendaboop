import type { Page } from '@playwright/test';
import * as ui from '../selectors';

export async function fillParticipants(page: Page, values: { senderName: string; senderEmail: string; recipientName: string; recipientEmail: string }) {
  await ui.senderNameInput(page).fill(values.senderName);
  await ui.senderEmailInput(page).fill(values.senderEmail);
  await ui.recipientNameInput(page).fill(values.recipientName);
  await ui.recipientEmailInput(page).fill(values.recipientEmail);
}

export async function fillContactFields(page: Page, values: { contactName: string; contactEmail: string; contactMessage: string }) {
  await ui.contactName(page).fill(values.contactName);
  await ui.contactEmail(page).fill(values.contactEmail);
  await ui.contactMessage(page).fill(values.contactMessage);
}
