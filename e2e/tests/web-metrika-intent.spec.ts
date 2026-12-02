import { test, expect, type Page } from '@playwright/test';
import { enableNewFrontend } from '../support/newFrontend';

/**
 * Цели Метрики контекстолога: клик «Стать организатором» / «Начать сейчас»
 * запоминает роль во вкладке (для целей регистрации ragistrationy/registratione,
 * vkontakty/vkontaktee). Счётчика на стейдже нет — сами вызовы ym проверяют
 * юнит-тесты (apps/web/src/lib/__tests__/signupIntentGoals.test.ts), здесь —
 * что кнопки на месте, ведут куда раньше и запоминают роль.
 */
const intent = (page: Page) => page.evaluate(() => sessionStorage.getItem('gs.signupIntent'));

test.describe('Новый фронт: намерение «хост / волонтёр» для целей Метрики', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'проверка без привязки к роли — один раз за прогон');
        await enableNewFrontend(context);
    });

    test('«Стать организатором» в подвале — роль host, переход на /become-host', async ({ page }) => {
        await page.goto('/rules');
        expect(await intent(page)).toBeNull();
        await page.locator('footer').getByRole('link', { name: 'Стать организатором' }).click();
        await expect(page).toHaveURL(/\/become-host$/);
        expect(await intent(page)).toMatch(/^host:\d+$/);
    });

    test('главная: «Начать сейчас» — volunteer, «Стать организатором» над подвалом — host', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        await page.getByRole('link', { name: 'Начать сейчас' }).click();
        await expect(page).not.toHaveURL(/\/$/);
        expect(await intent(page)).toMatch(/^volunteer:\d+$/);

        await page.goto('/');
        await page.locator('main').getByRole('link', { name: 'Стать организатором' }).last().click();
        await expect(page).toHaveURL(/\/become-host$/);
        expect(await intent(page)).toMatch(/^host:\d+$/);
    });

    test('другие ссылки подвала роль не запоминают', async ({ page }) => {
        await page.goto('/');
        await page.locator('footer').getByRole('link', { name: 'Блог' }).click();
        await expect(page).toHaveURL(/\/blog/);
        expect(await intent(page)).toBeNull();
    });
});
