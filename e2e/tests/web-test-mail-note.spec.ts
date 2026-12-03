import { test, expect, type Page } from '@playwright/test';

/**
 * Стейдж: письма уходят не в настоящий ящик, а в Telegram-бот «Клуба первых». Там, где человек
 * ждёт письмо, — подсказка «Это тестовая версия… придёт в Telegram-бот клуба» со ссылкой на бот.
 * На проде её нет (сборка без NEXT_PUBLIC_TEST_BOT) — это проверяет unit-тест TestMailNote.
 * Пользователь одноразовый (@test.local), общие vol@/host@ не трогаем.
 */
test.describe('Стейдж: подсказка «письмо придёт в бот клуба»', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({}, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'один раз за прогон');
    });

    const note = (page: Page) => page.getByRole('complementary', { name: 'Это тестовая версия.' });

    async function expectNote(page: Page) {
        await expect(note(page)).toBeVisible({ timeout: 20_000 });
        await expect(note(page)).toContainText('Письмо не придёт на вашу почту — оно придёт в Telegram-бот клуба.');
        await expect(note(page).getByRole('link', { name: 'Открыть бот' })).toHaveAttribute('href', /^https:\/\/t\.me\/\w+$/);
    }

    test('регистрация → «Подтвердите почту», вход без подтверждения и сброс пароля — подсказка на телефоне', async ({ page }) => {
        test.setTimeout(90_000);
        await page.setViewportSize({ width: 390, height: 844 });
        const email = `e2e-mail-note-${Date.now()}@test.local`;
        const password = 'E2eMailNote2026';

        await page.goto('/signup');
        await page.getByLabel('E-mail').fill(email);
        await page.getByLabel('Пароль', { exact: true }).first().fill(password);
        await page.locator('form button[type="submit"]').click();
        await expect(page).toHaveURL(/\/confirm-email/, { timeout: 20_000 });
        await expectNote(page);
        // Подсказка не раздвигает экран телефона
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

        // Почта не подтверждена: вход отправляет письмо ещё раз — подсказка, где его искать
        await page.goto('/signin');
        await expect(note(page)).toHaveCount(0);
        await page.getByLabel('E-mail').fill(email);
        await page.getByLabel('Пароль', { exact: true }).first().fill(password);
        await page.locator('form button[type="submit"]').click();
        await expectNote(page);

        // Сброс пароля: после «письмо отправлено»
        await page.goto('/reset-password');
        await expect(note(page)).toHaveCount(0);
        await page.getByLabel('E-mail').fill(email);
        await page.locator('form button[type="submit"]').click();
        await expect(page.getByText('было отправлено письмо со ссылкой для восстановления пароля', { exact: false })).toBeVisible({ timeout: 20_000 });
        await expectNote(page);
    });

    test('на английском — перевод', async ({ page }) => {
        await page.goto('/en/confirm-email');
        await expect(page.getByRole('complementary', { name: 'This is the test version.' })).toContainText("it will arrive in the club's Telegram bot");
        await expect(page.getByRole('link', { name: 'Open the bot' })).toHaveAttribute('href', /^https:\/\/t\.me\/\w+$/);
    });
});
