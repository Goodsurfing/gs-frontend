import { test, expect } from '@playwright/test';
import { enableNewFrontend } from '../support/newFrontend';
import { hasMailpit, waitForEmail } from '../support/mailpit';

/** Ящик, на который бэкенд пересылает обращения (SUPPORT_INBOX_EMAIL) */
const SUPPORT_INBOX = 'support@goodsurfing.org';

/** Новый фронт: «Обратная связь» — кнопка доступна только при заполненной форме. */
test.describe('Новый фронт: обратная связь', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'один раз за прогон');
        await enableNewFrontend(context);
    });

    test('проверка полей', async ({ page }) => {
        const response = await page.goto('/feedback');
        expect(response?.status()).toBe(200);
        await expect(page.locator('script[src*="/_next/"]').first()).toBeAttached();
        const send = page.getByRole('button', { name: 'Отправить' });
        await expect(send).toBeDisabled();
        await page.getByLabel('Ваше имя').fill('Проверка');
        await page.getByLabel('E-mail').fill('not-an-email');
        await page.getByLabel('Сообщение').fill('Текст');
        await expect(send).toBeDisabled();
        await page.getByLabel('E-mail').fill('check@example.com');
        await expect(send).toBeEnabled();
    });

    // Раньше тест не отправлял форму, и поломку самой отправки не заметил бы.
    // Одно обращение за прогон: лимит бэкенда — 5 в час с одного IP (GS-11).
    test('отправка: обращение принято, письмо ушло в поддержку', async ({ page }) => {
        test.skip(!hasMailpit(), 'нужны MAILPIT_USER / MAILPIT_PASSWORD');
        const name = `E2E обратная связь ${Date.now()}`;
        await page.goto('/feedback');
        await page.getByLabel('Ваше имя').fill(name);
        await page.getByLabel('E-mail').fill('feedback-e2e@test.local');
        await page.getByLabel('Сообщение').fill('Проверка формы обратной связи автотестом — можно удалить');

        const posted = page.waitForResponse((r) => r.url().includes('/api/v1/feedback') && r.request().method() === 'POST');
        await page.getByRole('button', { name: 'Отправить' }).click();
        expect((await posted).status()).toBe(200);
        await expect(page.getByRole('heading', { name: 'Спасибо! Ваше сообщение отправлено.' })).toBeVisible();

        const mail = await waitForEmail(SUPPORT_INBOX, 60_000, name);
        expect(mail.subject).toContain(`Обращение с сайта: ${name}`);
    });
});
