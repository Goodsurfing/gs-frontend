import { test, expect, type APIRequestContext, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { BASE_URL } from '../config';
import { enableNewFrontend } from '../support/newFrontend';

/**
 * A/B-тест главной на телефоне (apps/web/src/lib/abHome.ts, 02.12.2026): метка-cookie gs_ab_home
 * = a | b ставит proxy до кэша страниц; A — первый экран как до GS-292 (слайдер с заголовком и
 * кнопкой), B — GS-292 (поиск «Куда хотите поехать?» и подборки). Шире 768 px варианты одинаковые.
 * Роботы и мониторинг метку не получают и видят B. `?ab_home=a|b` — посмотреть вариант, `off` — сбросить.
 */
const COOKIE = 'gs_ab_home';
const PHONE = { width: 390, height: 844 };
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const BOT_UAS = [
    'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)',
    'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0+(compatible; UptimeRobot/2.0; http://www.uptimerobot.com/)',
];

const variantCookie = async (context: BrowserContext) => (await context.cookies(BASE_URL)).find((cookie) => cookie.name === COOKIE);

/** Вариант по HTML: метка первого экрана data-ab-home; первый экран телефона (PhoneHero) — только в B */
const variantOfHtml = (html: string) => {
    const variant = /data-ab-home="([ab])"/.exec(html)?.[1];
    const phoneHero = html.includes('data-phone-hero');
    if (variant === 'a' && !phoneHero) return 'a';
    if (variant === 'b' && phoneHero) return 'b';
    return `непонятно (data-ab-home=${variant}, PhoneHero=${phoneHero})`;
};

const getHome = (request: APIRequestContext, path: string, userAgent: string, cookie?: string) =>
    request.get(path, { headers: { 'User-Agent': userAgent, ...(cookie ? { Cookie: cookie } : {}) }, maxRedirects: 0 });

const expectPhoneA = async (page: Page) => {
    await expect(page.locator('[data-phone-hero]')).toHaveCount(0);
    await expect(page.getByPlaceholder('Куда хотите поехать?')).toHaveCount(0);
    // Слайдер с большим заголовком и кнопкой, под ним заголовок и поиск — как до GS-292
    await expect(page.getByRole('heading', { level: 2, name: 'Путешествуй, помогай, меняй мир' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Присоединиться к сообществу' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Поиск вакансий' })).toBeVisible();
};

const expectPhoneB = async (page: Page) => {
    const hero = page.locator('[data-phone-hero]');
    await expect(hero).toBeVisible();
    await expect(hero.getByPlaceholder('Куда хотите поехать?')).toBeVisible();
    await expect(hero.getByRole('navigation', { name: 'Подборки' })).toBeVisible();
    // Слайдер и большой заголовок на телефоне скрыты
    await expect(page.getByRole('heading', { level: 1 })).toBeHidden();
};

test.describe('Новый фронт: A/B-тест главной', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'проверка без привязки к роли — один раз за прогон');
        await enableNewFrontend(context);
    });

    test('новый посетитель получает метку a или b на 30 дней, SameSite=Lax', async ({ page, context }) => {
        await page.setViewportSize(PHONE);
        const response = await page.goto('/');
        expect(response?.status()).toBe(200);
        const cookie = await variantCookie(context);
        expect(cookie?.value).toMatch(/^[ab]$/);
        expect(cookie?.sameSite).toBe('Lax');
        expect(cookie?.path).toBe('/');
        const days = (cookie!.expires - Date.now() / 1000) / 86400;
        expect(days).toBeGreaterThan(29);
        expect(days).toBeLessThan(31);
        // Повторный заход — тот же вариант
        await page.reload();
        expect((await variantCookie(context))?.value).toBe(cookie?.value);
    });

    test('390 px: ?ab_home=a и ?ab_home=b — разный первый экран, вариант держится', async ({ page, context }) => {
        await page.setViewportSize(PHONE);

        await page.goto('/?ab_home=a');
        // Параметр убирается из адреса, метка остаётся
        await expect(page).toHaveURL(`${BASE_URL}/`);
        expect((await variantCookie(context))?.value).toBe('a');
        await expectPhoneA(page);
        await page.reload();
        await expectPhoneA(page);
        // Ушёл на другую страницу и вернулся — тот же вариант
        await page.goto('/offers-map');
        await page.goto('/');
        await expectPhoneA(page);

        await page.goto('/?ab_home=b');
        await expect(page).toHaveURL(`${BASE_URL}/`);
        expect((await variantCookie(context))?.value).toBe('b');
        await expectPhoneB(page);
        await page.reload();
        await expectPhoneB(page);

        // Сброс метки: сейчас — B без метки, следующий заход разыграет вариант заново
        await page.goto('/?ab_home=off');
        expect(await variantCookie(context)).toBeUndefined();
        await expectPhoneB(page);
        await page.goto('/');
        expect((await variantCookie(context))?.value).toMatch(/^[ab]$/);
    });

    test('390 px, вариант B: поиск и подборка ведут куда надо', async ({ page }) => {
        await page.setViewportSize(PHONE);
        await page.goto('/?ab_home=b');
        const hero = page.locator('[data-phone-hero]');
        await expect(page.locator('script[src*="/_next/"]').first()).toBeAttached();
        await hero.getByPlaceholder('Куда хотите поехать?').fill('ферма');
        await hero.getByRole('button', { name: 'Найти' }).click();
        await expect(page).toHaveURL(/\/offers-map\?search=%D1%84%D0%B5%D1%80%D0%BC%D0%B0/);

        await page.goto('/');
        const pick = hero.getByRole('navigation', { name: 'Подборки' }).getByRole('link').first();
        const href = await pick.getAttribute('href');
        await pick.click();
        await expect(page).toHaveURL(`${BASE_URL}${href}`);
    });

    test('390 px, вариант A: поиск и плитка направления ведут куда надо', async ({ page }) => {
        await page.setViewportSize(PHONE);
        await page.goto('/?ab_home=a');
        await expect(page.locator('script[src*="/_next/"]').first()).toBeAttached();
        await page.getByRole('textbox', { name: 'Поиск вакансий' }).fill('ферма');
        await page.getByRole('button', { name: 'Найти' }).first().click();
        await expect(page).toHaveURL(/\/offers-map\?search=%D1%84%D0%B5%D1%80%D0%BC%D0%B0/);

        await page.goto('/');
        const tile = page.locator('a[data-home-collection^="category:"]').first();
        await tile.scrollIntoViewIfNeeded();
        const href = await tile.getAttribute('href');
        await tile.click();
        await expect(page).toHaveURL(`${BASE_URL}${href}`);
    });

    test('1280 px: варианты A и B на компьютере выглядят одинаково', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        const layout = async (variant: 'a' | 'b') => {
            await page.goto(`/?ab_home=${variant}`);
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await expect(page.locator('[data-phone-hero]')).toBeHidden();
            const box = async (locator: Locator) => {
                const rect = await locator.first().boundingBox();
                return rect && { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) };
            };
            return {
                h1: await box(page.locator('h1')),
                search: await box(page.getByRole('textbox', { name: 'Поиск вакансий' })),
                // У PhoneHero (B) своя картинка data-hero, на компьютере скрытая — сравниваем видимые
                slider: await box(page.locator('[data-hero]').filter({ visible: true })),
                tiles: await page.locator('a[href^="/offers-map?category="]').count(),
                sliderTitle: await page.getByRole('heading', { level: 2, name: 'Путешествуй, помогай, меняй мир' }).isVisible(),
            };
        };
        const a = await layout('a');
        const b = await layout('b');
        expect(a.sliderTitle).toBe(true);
        expect(a).toEqual(b);
    });

    test('en и es: главная в обоих вариантах', async ({ page }) => {
        await page.setViewportSize(PHONE);
        for (const prefix of ['/en', '/es']) {
            for (const variant of ['a', 'b'] as const) {
                await page.goto(`${prefix}?ab_home=${variant}`);
                await expect(page).toHaveURL(`${BASE_URL}${prefix}`);
                await expect(page.locator('html')).toHaveAttribute('lang', prefix.slice(1));
                if (variant === 'b') await expect(page.locator('[data-phone-hero]')).toBeVisible();
                else {
                    await expect(page.locator('[data-phone-hero]')).toHaveCount(0);
                    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
                }
            }
        }
    });

    test('роботы и мониторинг: без метки и всегда вариант B', async ({ request }) => {
        for (const ua of BOT_UAS) {
            for (const cookie of [undefined, `${COOKIE}=a`]) {
                const response = await getHome(request, '/', ua, cookie);
                expect(response.status(), ua).toBe(200);
                expect(response.headers()['set-cookie'] ?? '', ua).not.toContain(COOKIE);
                expect(variantOfHtml(await response.text()), ua).toBe('b');
            }
        }
        // Принудительный вариант роботу тоже не ставит метку
        const forced = await getHome(request, '/?ab_home=a', BOT_UAS[0]!);
        expect(forced.headers()['set-cookie'] ?? '').not.toContain(COOKIE);
    });

    test('кэш не смешивает варианты, общие кэши ответ не хранят', async ({ request }) => {
        for (const path of ['/', '/en', '/es']) {
            for (let i = 0; i < 2; i += 1) {
                for (const variant of ['a', 'b'] as const) {
                    const response = await getHome(request, path, IPHONE_UA, `${COOKIE}=${variant}`);
                    expect(response.status()).toBe(200);
                    expect(variantOfHtml(await response.text()), `${path} ${variant}`).toBe(variant);
                    expect(response.headers()['cache-control']).toContain('private');
                    // Метка уже есть — новую не ставим (срок 30 дней от первого захода)
                    expect(response.headers()['set-cookie'] ?? '').not.toContain(COOKIE);
                }
            }
        }
    });

    test('внутренний адрес варианта A снаружи — 404', async ({ request }) => {
        for (const path of ['/ab-home-a', '/en/ab-home-a']) {
            const response = await request.get(path, { headers: { 'User-Agent': IPHONE_UA } });
            expect(response.status(), path).toBe(404);
        }
    });

    // Медленная сеть (правило 04.11). До GS-292 строка поиска на 390 px появлялась через 7,0 с, после — через
    // 4,1 с (замер в PR #974): разрыв ~3 с. Вариант A (как до GS-292) не должен отставать от B больше этого,
    // а сдвиги вёрстки (CLS) — не расти. Цифры — во вложении к отчёту теста.
    test('320 и 360 px: в обоих вариантах страница не шире экрана (нет прокрутки вбок)', async ({ browser }) => {
        // «Наши преимущества» до появления увеличены (Reveal zoom-out, scale 1.2) и на 320–360 px
        // вылезали за край: телефон расширял страницу до 352 px (04.12.2026). Блок ниже первого
        // экрана — проверяем до и после прокрутки, на телефонном окне (isMobile: окно растёт по содержимому)
        for (const width of [320, 360]) {
            for (const variant of ['a', 'b'] as const) {
                const context = await browser.newContext({ storageState: { cookies: [], origins: [] }, viewport: { width, height: 700 }, userAgent: IPHONE_UA, isMobile: true, hasTouch: true });
                await enableNewFrontend(context);
                await context.addCookies([{ name: COOKIE, value: variant, url: BASE_URL }]);
                const page = await context.newPage();
                await page.goto('/');
                await page.waitForLoadState('networkidle');
                if (variant === 'a') await expectPhoneA(page);
                else await expectPhoneB(page);
                const widths = () => page.evaluate(() => ({ inner: window.innerWidth, scroll: document.documentElement.scrollWidth }));
                expect(await widths(), `${width} px, вариант ${variant}, первый экран`).toEqual({ inner: width, scroll: width });
                // Прокрутка вниз до конца: блоки с появлением при прокрутке оживают по очереди
                await page.evaluate(async () => {
                    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
                        window.scrollTo(0, y);
                        await new Promise((resolve) => setTimeout(resolve, 60));
                    }
                });
                expect(await widths(), `${width} px, вариант ${variant}, после прокрутки`).toEqual({ inner: width, scroll: width });
                await page.evaluate(() => window.scrollBy(200, 0));
                expect(await page.evaluate(() => window.scrollX), `${width} px, вариант ${variant}: вбок не листается`).toBe(0);
                await context.close();
            }
        }
    });

    test('медленная сеть 390 px: A не медленнее B больше, чем до GS-292, CLS не растёт', async ({ browser }, testInfo) => {
        test.setTimeout(420_000);
        const measure = async (variant: 'a' | 'b') => {
            const context = await browser.newContext({ storageState: { cookies: [], origins: [] }, viewport: PHONE, userAgent: IPHONE_UA, isMobile: true, hasTouch: true });
            await enableNewFrontend(context);
            await context.addCookies([{ name: COOKIE, value: variant, url: BASE_URL }]);
            await context.addInitScript(() => {
                const perf = { lcp: 0, cls: 0 };
                (window as unknown as { __perf: typeof perf }).__perf = perf;
                new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) perf.lcp = Math.max(perf.lcp, entry.startTime);
                }).observe({ type: 'largest-contentful-paint', buffered: true });
                new PerformanceObserver((list) => {
                    for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
                        if (!entry.hadRecentInput) perf.cls += entry.value;
                    }
                }).observe({ type: 'layout-shift', buffered: true });
            });
            const page = await context.newPage();
            const cdp = await context.newCDPSession(page);
            await cdp.send('Network.enable');
            await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50 * 1024, uploadThroughput: 20 * 1024 });
            let bytes = 0;
            cdp.on('Network.loadingFinished', (event: { encodedDataLength: number }) => { bytes += event.encodedDataLength; });
            await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 90_000 });
            // Ждём фото первого экрана (load), но не дольше минуты — LCP к этому времени уже известен
            await page.waitForLoadState('load', { timeout: 60_000 }).catch(() => undefined);
            expect(await page.locator('[data-ab-home]').getAttribute('data-ab-home')).toBe(variant);
            await page.waitForTimeout(3000);
            const result = await page.evaluate(() => {
                const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
                const { lcp, cls } = (window as unknown as { __perf: { lcp: number; cls: number } }).__perf;
                return { fcp: Math.round(fcp), lcp: Math.round(lcp), cls: Math.round(cls * 1000) / 1000 };
            });
            await context.close();
            return { ...result, kb: Math.round(bytes / 1024) };
        };
        // Первый замер после паузы медленнее на ~3 с (холодное соединение со стендом) — каждый вариант
        // дважды вперемешку, берём лучшее по каждому показателю
        const runs = { a: [] as Awaited<ReturnType<typeof measure>>[], b: [] as Awaited<ReturnType<typeof measure>>[] };
        for (const variant of ['b', 'a', 'a', 'b'] as const) runs[variant].push(await measure(variant));
        const best = (list: typeof runs.a) => ({
            fcp: Math.min(...list.map((run) => run.fcp)),
            lcp: Math.min(...list.map((run) => run.lcp)),
            cls: Math.min(...list.map((run) => run.cls)),
            kb: Math.min(...list.map((run) => run.kb)),
        });
        const a = best(runs.a);
        const b = best(runs.b);
        await testInfo.attach('замер A/B (мс, КБ)', { body: JSON.stringify({ a, b, runs }, null, 2), contentType: 'application/json' });
        console.log(`A/B главной, 390 px, 50 КБ/с: A ${JSON.stringify(a)}, B ${JSON.stringify(b)}`);
        expect(a.fcp).toBeGreaterThan(0);
        expect(b.fcp).toBeGreaterThan(0);
        expect(a.fcp - b.fcp, 'первая отрисовка A позже B').toBeLessThanOrEqual(3000);
        expect(a.cls, 'CLS варианта A').toBeLessThanOrEqual(Math.max(0.1, b.cls + 0.05));
        expect(b.cls, 'CLS варианта B').toBeLessThanOrEqual(0.1);
    });
});
