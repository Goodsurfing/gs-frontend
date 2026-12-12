import { test, expect } from '@playwright/test';
import { enableNewFrontend } from '../support/newFrontend';

/** Новый фронт: главная (MainPage старого фронта). */
test.describe('Новый фронт: главная', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'проверка без привязки к роли — один раз за прогон');
        await enableNewFrontend(context);
    });

    test('первый экран: подсказки поиска, «Найти» ведёт в каталог, направления и слайдер', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        const response = await page.goto('/');
        expect(response?.status()).toBe(200);
        await expect(page.locator('script[src*="/_next/"]').first()).toBeAttached();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Найди своё путешествие со смыслом');

        const search = page.getByRole('textbox', { name: 'Поиск вакансий' });
        await search.fill('ферма');
        await expect(page.getByRole('button', { name: 'Посмотреть все' })).toBeVisible({ timeout: 10_000 });
        await page.getByRole('button', { name: 'Найти' }).click();
        await expect(page).toHaveURL(/\/offers-map\?search=%D1%84%D0%B5%D1%80%D0%BC%D0%B0/);

        await page.goBack();
        await expect(page.locator('a[href^="/offers-map?category="]')).toHaveCount(7);
        await expect(page.getByRole('link', { name: 'Другие категории' })).toHaveAttribute('href', '/categories');
        await page.getByRole('button', { name: '2', exact: true }).click();
        await expect(page.getByRole('link', { name: 'Стать хостом' })).toBeVisible();
    });

    // Решение владельца 30.11: голубая лента над шапкой — на всех страницах и устройствах, главная не исключение.
    // На стейдже в ней «Тестовая версия», на проде — «Подписывайтесь на наши соцсети».
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
        test(`лента над шапкой есть на главной, ${viewport.width} px`, async ({ page }) => {
            await page.setViewportSize(viewport);
            // Первый экран GS-292 — вариант B A/B-теста главной (web-ab-home.spec.ts)
            await page.goto('/?ab_home=b');
            const ribbon = page.locator('aside[aria-label="Тестовая версия"], aside[aria-label="Подписывайтесь на наши соцсети"]').first();
            await expect(ribbon).toBeVisible();
            const box = await ribbon.boundingBox();
            expect(box?.y).toBe(0);
            expect(box?.height).toBeGreaterThanOrEqual(40);
            if (viewport.width === 390) {
                // Соцсети не дублируются строкой на фото, поиск и подборки — на первом экране под лентой
                const hero = page.locator('[data-phone-hero]');
                await expect(hero.locator('a[href*="t.me/goodsurfing"], a[href*="vk.com/goodsurfing"]')).toHaveCount(0);
                const search = hero.getByRole('searchbox', { name: 'Поиск вакансий' });
                await expect(search).toBeVisible();
                const picks = hero.getByRole('navigation', { name: 'Подборки' });
                const picksBox = await picks.boundingBox();
                expect(picksBox!.y + picksBox!.height).toBeLessThanOrEqual(viewport.height);
            }
        });
    }

    test('подборки: вакансии, отзывы и статьи ведут на свои страницы', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('a[href^="/offers/"]').filter({ has: page.locator('h4') }).first()).toBeVisible();
        await expect(page.locator('a[href^="/blog/"]').first()).toBeAttached();
        await expect(page.getByRole('link', { name: 'Начать сейчас' })).toHaveAttribute('href', '/profile/role');
        await expect(page.getByRole('link', { name: 'Стать организатором' }).last()).toHaveAttribute('href', '/become-host');
    });

    test('«Как это работает»: на телефоне шаги появляются по порядку, без «через один» (27.11)', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        await expect(page.locator('script[src*="/_next/"]').first()).toBeAttached();
        const steps = page.locator('img[src^="/web/images/how-it-work/img"]').locator('xpath=..');
        await expect(steps).toHaveCount(5);
        // Место шага без сдвига появления (offsetTop не учитывает translate)
        const tops = await steps.evaluateAll((nodes) => nodes.map((node) => {
            let top = 0;
            for (let el: HTMLElement | null = node as HTMLElement; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
            return top;
        }));
        expect(tops).toEqual([...tops].sort((a, b) => a - b));
        // После гидратации шаги ниже экрана спрятаны до прокрутки
        await expect(steps.nth(4)).toHaveClass(/opacity-0/);
        // Докручиваем так, что второй шаг уже на экране (верх на 140 px выше низа окна), а третий ещё нет
        const second = tops[1]!;
        await page.evaluate((y) => window.scrollTo(0, y), second - 844 + 140);
        await page.waitForTimeout(300);
        const hidden = await steps.evaluateAll((nodes) => nodes.map((node) => node.className.includes('opacity-0')));
        expect(hidden.slice(0, 2)).toEqual([false, false]);
        if (tops[2]! - second > 40) expect(hidden[2]).toBe(true);
    });

    test('«Как это работает»: при «уменьшении движения» шаги видны сразу', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/');
        const steps = page.locator('img[src^="/web/images/how-it-work/img"]').locator('xpath=..');
        await expect(steps).toHaveCount(5);
        for (const className of await steps.evaluateAll((nodes) => nodes.map((node) => node.className))) {
            expect(className).not.toContain('opacity-0');
        }
    });
});
