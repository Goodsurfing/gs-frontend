import { test, expect, request } from '@playwright/test';
import { API_URL } from '../config';
import { hasMailpit, linkByText, waitForEmail } from '../support/mailpit';
import { enableNewFrontend } from '../support/newFrontend';
import { authHeaders, createSession, useSessionInPage } from '../support/session';
import { hasE2eToken, NO_TOKEN_REASON } from '../support/testApi';

/**
 * «Прислать подборку сейчас» в «Моих подписках» — только на тестовой версии:
 * письмо подборки уходит сразу (в Mailpit), не дожидаясь 10:00 МСК.
 * Пользователь одноразовый — подписки общих vol@/host@ не трогаем.
 */
test.describe('Подписка на подборку: прислать сейчас', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'один раз на прогон');
        test.skip(!hasE2eToken(), NO_TOKEN_REASON);
        await enableNewFrontend(context);
    });

    test('кнопка присылает письмо подборки сразу', async ({ page }) => {
        test.skip(!hasMailpit(), 'нет MAILPIT_USER / MAILPIT_PASSWORD');
        test.setTimeout(120_000);
        const session = await createSession('saved-search');
        const api = await request.newContext({ baseURL: API_URL, ignoreHTTPSErrors: true });
        try {
            const created = await api.post('/api/v1/saved-searches', { data: { filters: {}, source: 'button' }, headers: authHeaders(session) });
            expect(created.ok(), await created.text()).toBeTruthy();
            expect((await created.json()).sendNow).toBe(true);
        } finally {
            await api.dispose();
        }

        await useSessionInPage(page, session);
        await page.goto('/profile/subscriptions');
        const send = page.getByRole('button', { name: 'Прислать подборку сейчас' });
        await expect(send).toBeVisible({ timeout: 20_000 });
        await send.click();
        await expect(page.getByRole('status').filter({ hasText: 'Письмо отправлено' })).toBeVisible({ timeout: 20_000 });

        const { subject, html } = await waitForEmail(session.email);
        expect(subject).toContain('Новые вакансии по вашему поиску');
        expect(html).toMatch(/\/offers\/\d+/);
        expect(linkByText(html, 'Мои подписки')).toContain('/profile/subscriptions');
    });
});
