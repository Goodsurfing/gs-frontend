import { test, expect } from '@playwright/test';
import { enableNewFrontend } from '../support/newFrontend';

/**
 * Клуб тестеров 29.11.2026: волонтёр не находил свои заявки — они были только в «Панели гудсёрфера».
 * В бургер-меню волонтёра — «Мои заявки»; у организатора пункта нет (у него свои заявки в панели).
 */
test.describe('Новый фронт: бургер-меню вошедшего', () => {
    test.beforeEach(async ({ context, page }) => {
        await enableNewFrontend(context);
        await page.setViewportSize({ width: 390, height: 844 });
    });

    test('«Мои заявки» у волонтёра есть, у организатора нет', async ({ page }, testInfo) => {
        test.skip(!['vol', 'host'].includes(testInfo.project.name), 'нужен вошедший пользователь');
        await page.goto('/');
        await page.getByRole('button', { name: 'Меню', exact: true }).click();
        const nav = page.getByRole('navigation', { name: 'Меню', exact: true }).filter({ hasText: 'Выход' });
        await expect(nav.getByRole('link', { name: 'Сообщения', exact: true })).toBeVisible();
        const item = nav.getByRole('link', { name: 'Мои заявки', exact: true });
        if (testInfo.project.name === 'vol') {
            await expect(item).toHaveAttribute('href', '/volunteer/notes');
            await item.click();
            await expect(page).toHaveURL(/\/volunteer\/notes$/);
        } else {
            await expect(item).toHaveCount(0);
        }
    });
});
