import { test, expect, type Locator, type Page } from '@playwright/test';
import { BASE_URL } from '../config';
import { enableNewFrontend } from '../support/newFrontend';

/**
 * Шапка на телефоне, вариант «А» (решение владельца 02.12.2026): тестировщица не нашла, как войти —
 * вход и профиль были только в бургере. Теперь в шапке между флагом и бургером «Войти» у гостя
 * и аватар у вошедшего; по аватару — короткая шторка с личными пунктами, бургер — только разделы сайта.
 */

const SIZES = [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 412, height: 915 },
    { width: 640, height: 360 },
];

type Box = { x: number; y: number; width: number; height: number };

const boxOf = async (locator: Locator, name: string): Promise<Box> => {
    const box = await locator.boundingBox();
    expect(box, `${name} на экране`).not.toBeNull();
    return box!;
};

const overlaps = (a: Box, b: Box) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

/** Строка мобильной шапки (десктопная на этих ширинах скрыта) */
const mobileHeader = (page: Page) => page.locator('header').filter({ has: page.getByRole('button', { name: 'Меню', exact: true }) });

/** Логотип, флаг, правая кнопка и бургер не наезжают друг на друга и целиком в видимой части окна */
const expectHeaderLaidOut = async (page: Page, account: Locator) => {
    const header = mobileHeader(page);
    const parts = {
        logo: await boxOf(header.getByRole('img', { name: 'GoodSurfing' }), 'логотип'),
        language: await boxOf(header.getByRole('button', { name: /^Язык/ }), 'флаг'),
        account: await boxOf(account, 'вход/аватар'),
        burger: await boxOf(header.getByRole('button', { name: 'Меню', exact: true }), 'бургер'),
    };
    const visibleWidth = await page.evaluate(() => window.visualViewport?.width ?? window.innerWidth);
    const entries = Object.entries(parts);
    for (const [name, box] of entries) {
        expect(box.x, `${name}: ${JSON.stringify(parts)}`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${name} в окне ${visibleWidth}: ${JSON.stringify(parts)}`).toBeLessThanOrEqual(visibleWidth + 0.5);
    }
    for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
            expect(overlaps(entries[i]![1], entries[j]![1]), `${entries[i]![0]} × ${entries[j]![0]}: ${JSON.stringify(parts)}`).toBe(false);
        }
    }
    // Касание — не меньше 44×44
    expect(parts.account.width, JSON.stringify(parts.account)).toBeGreaterThanOrEqual(44);
    expect(parts.account.height, JSON.stringify(parts.account)).toBeGreaterThanOrEqual(44);
};

/** Пункт целиком в окне и не перекрыт (в его центре — он сам) */
const expectReachable = async (item: Locator) => {
    const metrics = await item.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { top: r.top, bottom: r.bottom, windowHeight: window.innerHeight, reachable: hit === el || el.contains(hit) };
    });
    expect(metrics.top, JSON.stringify(metrics)).toBeGreaterThanOrEqual(0);
    expect(metrics.bottom, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.windowHeight);
    expect(metrics.reachable, JSON.stringify(metrics)).toBe(true);
};

test.describe('Новый фронт: «Войти» в шапке телефона у гостя', () => {
    for (const size of SIZES) {
        test(`${size.width}×${size.height}: «Войти» видна, не наезжает на логотип/флаг/бургер и ведёт на вход`, async ({ browser }, testInfo) => {
            test.skip(testInfo.project.name !== 'vol', 'гость — один раз на прогон');
            const context = await browser.newContext({
                baseURL: BASE_URL,
                // Раннер подставляет в newContext вход проекта (vol) — гостю нужен пустой
                storageState: { cookies: [], origins: [] },
                ignoreHTTPSErrors: true,
                viewport: size,
                isMobile: true,
                hasTouch: true,
                locale: 'ru-RU',
            });
            await enableNewFrontend(context);
            const page = await context.newPage();
            await page.route(/mc\.yandex\.ru/, (route) => route.abort());
            await page.goto('/', { waitUntil: 'domcontentloaded' });

            const signIn = mobileHeader(page).getByRole('link', { name: 'Войти', exact: true });
            await expect(signIn).toBeVisible({ timeout: 15_000 });
            await expect(signIn).toHaveAttribute('href', '/signin');
            await expectHeaderLaidOut(page, signIn);
            // Аватара у гостя нет, «Вход» в бургере остался дублем
            await expect(page.getByRole('button', { name: /^Личный кабинет/ })).toHaveCount(0);

            await signIn.tap();
            await expect(page).toHaveURL(/\/signin(\?|$)/);
            await context.close();
        });
    }

    test('английская версия: «Sign In» с префиксом языка', async ({ browser }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'гость — один раз на прогон');
        const context = await browser.newContext({
            baseURL: BASE_URL, storageState: { cookies: [], origins: [] }, ignoreHTTPSErrors: true,
            viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true,
        });
        await enableNewFrontend(context);
        const page = await context.newPage();
        await page.route(/mc\.yandex\.ru/, (route) => route.abort());
        await page.goto('/en', { waitUntil: 'domcontentloaded' });
        const signIn = page.locator('header').filter({ has: page.getByRole('button', { name: 'Menu', exact: true }) }).getByRole('link', { name: 'Sign In', exact: true });
        await expect(signIn).toBeVisible({ timeout: 15_000 });
        await expect(signIn).toHaveAttribute('href', '/en/signin');
        await context.close();
    });
});

test.describe('Новый фронт: аватар и шторка в шапке телефона', () => {
    test.beforeEach(async ({ context, page }, testInfo) => {
        test.skip(!['vol', 'host'].includes(testInfo.project.name), 'нужен вошедший пользователь');
        await enableNewFrontend(context);
        await page.route(/mc\.yandex\.ru/, (route) => route.abort());
    });

    const openSheet = async (page: Page) => {
        const avatar = page.getByRole('button', { name: /^Личный кабинет: / });
        await expect(avatar).toBeVisible({ timeout: 15_000 });
        await expect(async () => {
            if ((await avatar.getAttribute('aria-expanded')) !== 'true') await avatar.click();
            await expect(avatar).toHaveAttribute('aria-expanded', 'true', { timeout: 2_000 });
        }).toPass({ timeout: 15_000 });
        const sheet = page.locator(`#${await avatar.getAttribute('aria-controls')}`);
        await expect(sheet).toBeVisible();
        await expect(sheet).toHaveAttribute('role', 'dialog');
        return { avatar, sheet };
    };

    for (const size of [{ width: 320, height: 568 }, { width: 412, height: 915 }, { width: 640, height: 360 }]) {
        test(`${size.width}×${size.height}: аватар вместо «Войти», шторка с пунктами роли, пункты в окне`, async ({ page }, testInfo) => {
            await page.setViewportSize(size);
            await page.goto('/');
            const { avatar, sheet } = await openSheet(page);
            await expect(mobileHeader(page).getByRole('link', { name: 'Войти', exact: true })).toHaveCount(0);
            await expectHeaderLaidOut(page, avatar);

            const isVol = testInfo.project.name === 'vol';
            await expect(sheet).toContainText(isVol ? 'Профиль волонтёра' : 'Профиль организатора');
            // «Моя страница» — публичная страница, как в меню профиля на компьютере; кабинет — отдельным пунктом
            const myPage = sheet.getByRole('link', { name: 'Моя страница', exact: true });
            await expect(myPage).toHaveAttribute('href', /^\/volunteers\/[0-9a-f-]+$/);
            const editProfile = sheet.getByRole('link', { name: 'Редактировать профиль', exact: true });
            await expect(editProfile).toHaveAttribute('href', '/profile/info');
            // «Избранное» — единственный вход на список избранного (раньше туда не вела ни одна ссылка)
            const favorites = sheet.getByRole('link', { name: 'Избранное', exact: true });
            await expect(favorites).toHaveAttribute('href', '/favorite-offers');
            const items = [
                myPage,
                editProfile,
                sheet.getByRole('link', { name: /^Сообщения/ }),
                favorites,
                sheet.getByRole('link', { name: 'Панель организатора', exact: true }),
                sheet.getByRole('link', { name: 'Панель гудсёрфера', exact: true }),
                sheet.getByRole('button', { name: 'Выход', exact: true }),
            ];
            const applications = sheet.getByRole('link', { name: 'Мои заявки', exact: true });
            // «Мои заявки» (клуб тестеров 29.11) — у волонтёра без организации, у организатора нет
            if (isVol) {
                await expect(applications).toHaveAttribute('href', '/volunteer/notes');
                items.push(applications);
            }
            else await expect(applications).toHaveCount(0);

            // Шторка начинается под строкой шапки и не шире видимой части окна
            const headerBox = await boxOf(mobileHeader(page), 'шапка');
            const sheetBox = await boxOf(sheet, 'шторка');
            expect(sheetBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height - 1);
            const visibleWidth = await page.evaluate(() => window.visualViewport?.width ?? window.innerWidth);
            expect(sheetBox.x).toBeGreaterThanOrEqual(0);
            expect(sheetBox.x + sheetBox.width).toBeLessThanOrEqual(visibleWidth + 0.5);

            for (const item of items) {
                await item.scrollIntoViewIfNeeded();
                await expectReachable(item);
            }
            // Страница под шторкой не прокручивается, как под бургером
            expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
        });
    }

    test('закрытие: Escape (фокус на аватар), касание мимо, бургер закрывает шторку и наоборот', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        const { avatar, sheet } = await openSheet(page);

        await page.keyboard.press('Escape');
        await expect(sheet).toBeHidden();
        await expect(avatar).toBeFocused();
        await expect(avatar).toHaveAttribute('aria-expanded', 'false');
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');

        await openSheet(page);
        await page.mouse.click(20, 800);
        await expect(sheet).toBeHidden();
        await expect(page).toHaveURL(/\/$/);

        // Открыли бургер — шторка закрылась; открыли шторку — закрылся бургер
        await openSheet(page);
        const burger = page.getByRole('button', { name: 'Меню', exact: true });
        await burger.click();
        await expect(burger).toHaveAttribute('aria-expanded', 'true');
        await expect(sheet).toBeHidden();
        // В бургере — только разделы сайта: личных пунктов и «Выхода» там больше нет
        const nav = page.getByRole('navigation', { name: 'Меню', exact: true }).filter({ hasText: 'Членство' });
        await expect(nav.getByRole('link', { name: 'Все вакансии', exact: true })).toBeVisible();
        await expect(nav.getByRole('link', { name: /^Сообщения/ })).toHaveCount(0);
        await expect(nav.getByRole('button', { name: 'Выход', exact: true })).toHaveCount(0);
        await expect(nav.getByRole('link', { name: 'Вход', exact: true })).toHaveCount(0);

        await avatar.click();
        await expect(sheet).toBeVisible();
        await expect(burger).toHaveAttribute('aria-expanded', 'false');

        // Переход по пункту
        await sheet.getByRole('link', { name: /^Сообщения/ }).click();
        await expect(page).toHaveURL(/\/messenger/);
    });

    test('«Моя страница» ведёт на свою публичную страницу, оттуда — «Редактировать профиль» в кабинет', async ({ page }) => {
        // Тестеры не находили на телефоне свою публичную страницу (раньше пункт вёл в кабинет, 03.12.2026)
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        const { sheet } = await openSheet(page);
        const myPage = sheet.getByRole('link', { name: 'Моя страница', exact: true });
        const href = await myPage.getAttribute('href');
        expect(href).toMatch(/^\/volunteers\/[0-9a-f-]+$/);
        await myPage.click();
        await expect(page).toHaveURL(new RegExp(`${href}$`));
        const edit = page.getByRole('link', { name: 'Редактировать профиль', exact: true });
        await expect(edit).toBeVisible({ timeout: 15_000 });
        await expect(edit).toHaveAttribute('href', '/profile/info');
        // Своей странице «Написать» не показываем
        await expect(page.getByRole('link', { name: 'Написать', exact: true })).toHaveCount(0);
    });

    test('с высокой полосой над шапкой (+160 px) нижние пункты шторки в окне', async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 640 });
        await page.goto('/');
        await expect(page.getByRole('button', { name: /^Личный кабинет: / })).toBeVisible({ timeout: 15_000 });
        await page.evaluate(() => {
            const strip = document.createElement('div');
            strip.style.height = '160px';
            document.body.prepend(strip);
        });
        const { sheet } = await openSheet(page);
        const headerBox = await boxOf(mobileHeader(page), 'шапка');
        const sheetBox = await boxOf(sheet, 'шторка');
        // От реального низа шапки, а не от константы
        expect(sheetBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height - 1);
        const exit = sheet.getByRole('button', { name: 'Выход', exact: true });
        await exit.scrollIntoViewIfNeeded();
        await expectReachable(exit);
    });

    test('«Выход» из шторки: в шапке снова «Войти»', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        const { sheet } = await openSheet(page);
        await sheet.getByRole('button', { name: 'Выход', exact: true }).click();
        // Страница перезагружается гостем (вход живёт в localStorage этого контекста, общий файл входа не трогается)
        await expect(mobileHeader(page).getByRole('link', { name: 'Войти', exact: true })).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole('button', { name: /^Личный кабинет/ })).toHaveCount(0);
        expect(await page.evaluate(() => localStorage.getItem('gs_signed_in'))).toBeNull();
    });
});
