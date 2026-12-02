import { test, expect } from '@playwright/test';
import { BASE_URL } from '../config';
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

/**
 * Жалоба 02.12.2026 (Яндекс.Браузер, Android): меню обрывалось на «Членстве», «Вход» не долистать.
 * Меню было высотой во весь экран, но начиналось от шапки, а над шапкой — полоса соцсетей
 * (на стейдже ещё полоса стенда), и низ меню уезжал за экран. Листаем пальцем до конца:
 * «Вход» целиком в окне и ведёт на страницу входа — в том числе при высокой полосе над шапкой.
 */
test.describe('Новый фронт: бургер-меню гостя на телефоне', () => {
    const CASES = [
        { width: 320, height: 480, extra: 0 },
        { width: 360, height: 480, extra: 0 },
        { width: 640, height: 360, extra: 0 },
        { width: 360, height: 640, extra: 160 },
    ];

    for (const { width, height, extra } of CASES) {
        test(`${width}×${height}${extra ? `, полоса над шапкой +${extra} px` : ''}: меню листается до «Вход»`, async ({ browser }, testInfo) => {
            test.skip(testInfo.project.name !== 'vol', 'гость — один раз на прогон');
            test.setTimeout(60_000);
            const context = await browser.newContext({
                baseURL: BASE_URL,
                // Раннер подставляет в newContext вход проекта (vol) — гостю нужен пустой
                storageState: { cookies: [], origins: [] },
                ignoreHTTPSErrors: true,
                viewport: { width, height },
                isMobile: true,
                hasTouch: true,
                locale: 'ru-RU',
            });
            await enableNewFrontend(context);
            const page = await context.newPage();
            await page.route(/mc\.yandex\.ru/, (route) => route.abort());
            await page.goto('/', { waitUntil: 'domcontentloaded' });
            if (extra) {
                await page.evaluate((px) => {
                    const strip = document.createElement('div');
                    strip.style.height = `${px}px`;
                    document.body.prepend(strip);
                }, extra);
            }

            const burger = page.getByRole('button', { name: 'Меню', exact: true });
            const nav = page.getByRole('navigation', { name: 'Меню', exact: true }).filter({ hasText: 'Членство' });
            // Нажатие до гидратации теряется — повторяем, пока меню не откроется
            await expect(async () => {
                if ((await burger.getAttribute('aria-expanded')) !== 'true') await burger.tap();
                await expect(nav).toBeVisible({ timeout: 2_000 });
            }).toPass({ timeout: 20_000 });
            const signIn = nav.getByRole('link', { name: 'Вход', exact: true });
            await expect(signIn).toBeAttached();

            // Свайп пальцем по меню (как на телефоне), пока меню не долистано до конца. В CI синтетический
            // свайп иногда не исполняется — тогда колесо над меню: проверяется то же самое (меню листается до низа)
            const cdp = await context.newCDPSession(page);
            const box = await nav.boundingBox();
            expect(box, 'меню на экране').not.toBeNull();
            const viewport = page.viewportSize() ?? { width, height };
            const x = Math.round(width / 2);
            const y = Math.min(Math.round(box!.y + box!.height * 0.8), viewport.height - 5);
            const distance = Math.round(box!.height * 0.6);
            const scrollTop = () => nav.evaluate((el) => el.scrollTop);
            const atEnd = () => nav.evaluate((el) => el.scrollTop >= el.scrollHeight - el.clientHeight - 1);
            for (let i = 0; i < 12 && !(await atEnd()); i++) {
                const before = await scrollTop();
                await cdp.send('Input.synthesizeScrollGesture', { x, y, yDistance: -distance, speed: 1200, gestureSourceType: 'touch' });
                if ((await scrollTop()) === before) {
                    await page.mouse.move(x, y);
                    await page.mouse.wheel(0, distance);
                    await expect.poll(scrollTop).toBeGreaterThan(before);
                }
            }
            expect(await atEnd(), 'меню долистано до конца').toBe(true);

            const metrics = await signIn.evaluate((el) => {
                const navEl = el.closest('nav')!;
                const item = el.getBoundingClientRect();
                const menu = navEl.getBoundingClientRect();
                const hit = document.elementFromPoint(item.left + item.width / 2, item.top + item.height / 2);
                return {
                    top: item.top, bottom: item.bottom, menuTop: menu.top, menuBottom: menu.bottom,
                    windowHeight: window.innerHeight,
                    reachable: hit === el || el.contains(hit),
                };
            });
            // Меню не выходит за низ окна, а «Вход» после прокрутки целиком виден и не перекрыт
            expect(metrics.menuBottom, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.windowHeight + 1);
            expect(metrics.top, JSON.stringify(metrics)).toBeGreaterThanOrEqual(metrics.menuTop);
            expect(metrics.bottom, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.windowHeight);
            expect(metrics.reachable, JSON.stringify(metrics)).toBe(true);

            await signIn.tap();
            await expect(page).toHaveURL(/\/signin(\?|$)/);
            await context.close();
        });
    }
});
