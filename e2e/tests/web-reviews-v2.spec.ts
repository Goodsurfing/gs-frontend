import { test, expect, request, type Page } from '@playwright/test';
import { API_URL } from '../config';
import { enableNewFrontend } from '../support/newFrontend';

/**
 * «Отзывы v2» (решение владельца 04.12.2026): отзыв о вакансии — ответы на
 * четыре вопроса по 600 знаков; длинный отзыв — предложение «истории в журнал»;
 * на странице вакансии — первый ответ и «Читать полностью».
 * Данные стейджа не меняются: отзывы, черновик истории и публикация — через
 * перехват запросов; общий vol@test.com только читается.
 */

const PENDING = [
    { id: 101, name: 'E2E: проект без отзыва', address: 'Москва', applicationStatus: 'accepted', categories: [], image: null },
];
const EMPTY_PAGE = { data: [], pagination: { total: 0, page: 1, limit: 20 } };

const QUESTIONS = ['Чем вы занимались?', 'Как жили: быт, еда, график?', 'Что запомнилось больше всего?', 'Совет тем, кто поедет'];

/** Кабинет «Отзывы» с одним проектом без отзыва; отправка отзыва — перехват с заданным ответом */
const openReviewDialog = async (page: Page, created: Record<string, unknown>) => {
    await page.route('**/api/v1/volunteer/vacancy/without-review/list**', (route) => route.fulfill({ json: PENDING }));
    await page.route('**/api/v1/volunteer/vacancy/review/list**', (route) => route.fulfill({ json: EMPTY_PAGE }));
    await page.route(/\/api\/v1\/review-volunteer(\?.*)?$/, (route) => route.fulfill({ json: EMPTY_PAGE }));
    const sent: unknown[] = [];
    await page.route('**/api/v1/review-vacancy', (route) => {
        if (route.request().method() !== 'POST') return route.fallback();
        sent.push(route.request().postDataJSON());
        return route.fulfill({ json: created });
    });
    await page.goto('/volunteer/review?vacancy=101&rating=5');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('E2E: проект без отзыва')).toBeVisible();
    return { dialog, sent };
};

test.describe('Отзыв на каждую поездку: кабинет', () => {
    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'проверка кабинета волонтёра');
        await enableNewFrontend(context);
    });

    test('две поездки в один проект — две строки с датами, отзыв уходит о выбранной поездке', async ({ page }) => {
        const base = { id: 101, name: 'E2E: проект двух поездок', address: 'Москва', applicationStatus: 'accepted', categories: [], image: null };
        await page.route('**/api/v1/volunteer/vacancy/without-review/list**', (route) => route.fulfill({ json: [
            { ...base, applicationId: 501, startDate: '01.06.2025', endDate: '20.06.2025' },
            { ...base, applicationId: 502, startDate: '01.07.2024', endDate: '15.07.2024' },
        ] }));
        await page.route('**/api/v1/volunteer/vacancy/review/list**', (route) => route.fulfill({ json: EMPTY_PAGE }));
        await page.route(/\/api\/v1\/review-volunteer(\?.*)?$/, (route) => route.fulfill({ json: EMPTY_PAGE }));
        const sent: unknown[] = [];
        await page.route('**/api/v1/review-vacancy', (route) => {
            if (route.request().method() !== 'POST') return route.fallback();
            sent.push(route.request().postDataJSON());
            return route.fulfill({ json: { applicationId: 502, id: 'e2e-trip-review', storySuggested: false } });
        });

        // Ссылка из письма о второй поездке — окно именно о ней
        await page.goto('/volunteer/review?vacancy=101&application=502&rating=4');
        const offers = page.getByRole('region', { name: 'Отзывы о проектах', includeHidden: true });
        await expect(offers.getByText('Поездка 01.06.2025 – 20.06.2025', { exact: true })).toBeVisible();
        await expect(offers.getByText('Поездка 01.07.2024 – 15.07.2024', { exact: true })).toBeVisible();
        const dialog = page.getByRole('dialog');
        // В заголовке окна — о какой поездке отзыв; окно выше экрана, но заголовок виден сразу
        await expect(dialog).toHaveAccessibleDescription('E2E: проект двух поездок · Поездка 01.07.2024 – 15.07.2024');
        await expect(dialog.getByRole('heading', { name: 'Оставьте отзыв' })).toBeInViewport();
        await expect(dialog.getByText('E2E: проект двух поездок · Поездка 01.07.2024 – 15.07.2024')).toBeInViewport();
        await expect(dialog.getByRole('radio', { name: '4' })).toBeChecked();
        await dialog.getByLabel('Совет тем, кто поедет').fill('Приезжайте летом');
        await dialog.getByRole('button', { name: 'Оставить отзыв' }).click();
        await expect(dialog.getByText('Ваш отзыв был отправлен')).toBeVisible();
        expect(sent[0]).toMatchObject({ vacancyId: 101, applicationId: 502, rating: 4 });
    });
});

test.describe('Отзывы v2: форма, история в журнал, статьи', () => {
    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'проверка кабинета волонтёра');
        await enableNewFrontend(context);
    });

    test('форма: четыре вопроса со счётчиком, телефон 390, длинный отзыв → черновик истории', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        const { dialog, sent } = await openReviewDialog(page, { applicationId: 1, id: 'e2e-review', storySuggested: true });
        // Из письма «Как прошёл проект?» — оценка уже выбрана
        await expect(dialog.getByRole('radio', { name: '5' })).toBeChecked();
        for (const question of QUESTIONS) await expect(dialog.getByLabel(question)).toBeVisible();
        await expect(dialog.getByLabel('Чем вы занимались?')).toHaveAttribute('maxlength', '600');
        const send = dialog.getByRole('button', { name: 'Оставить отзыв' });
        await expect(dialog.getByText('Ответьте хотя бы на один вопрос')).toBeVisible();
        await expect(send).toBeDisabled();

        const long = 'Работали на ферме, ухаживали за животными и помогали на кухне. '.repeat(9).slice(0, 560);
        await dialog.getByLabel('Чем вы занимались?').fill(long);
        await expect(dialog.getByText(`${long.length}/600`)).toBeVisible();
        await dialog.getByLabel('Как жили: быт, еда, график?').fill(long);
        await dialog.getByLabel('Что запомнилось больше всего?').fill(long);
        await dialog.getByLabel('Совет тем, кто поедет').fill('Берите тёплые носки');
        // Окно не шире экрана телефона
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
        await expect(send).toBeEnabled();

        const stories: string[] = [];
        await page.route('**/api/v1/review-vacancy/e2e-review/story', (route) => {
            stories.push(route.request().method());
            return route.fulfill({ json: { blogId: 777, slug: 'e2e-story', isActive: false, awaitingModeration: false } });
        });
        // Черновик в редакторе — подменённый, публикация перехватывается
        await page.route(/\/api\/v1\/blog\/777\?/, (route) => route.fulfill({
            json: {
                id: 777, slug: 'e2e-story', name: 'E2E: история', description: '<h2>Чем вы занимались?</h2><p>Текст истории</p>', isActive: false, isStory: true, awaitingModeration: false,
                created: '4 декабря 2026', isHasLike: false, isGudserfing: false, reviewCount: 0, likeCount: 0,
                image: { id: 'e2e-cover', contentUrl: '/web/images/default-offer.png', thumbnails: null },
                blogCategoryResults: [{ id: 18, name: 'Волонтёрство', color: '' }], author: {},
            },
        }));
        await page.route(/\/api\/v1\/blog-category(\?|$)/, (route) => route.fulfill({ json: [{ id: 18, name: 'Волонтёрство', color: '' }] }));
        let edited: unknown = null;
        await page.route('**/api/v1/blog/777', (route) => {
            edited = route.request().postDataJSON();
            return route.fulfill({ json: {} });
        });

        await send.click();
        expect(sent[0]).toMatchObject({ vacancyId: 101, rating: 5, answers: { what_did: long.trim(), advice: 'Берите тёплые носки' } });
        await expect(dialog.getByRole('heading', { name: 'Похоже, у вас целая история!' })).toBeVisible();
        await expect(dialog.getByText('Хотите опубликовать её в журнале Гудсёрфинга?', { exact: false })).toBeVisible();
        await expect(dialog.getByRole('button', { name: 'Нет, спасибо' })).toBeVisible();
        await dialog.getByRole('button', { name: 'Да, создать черновик' }).click();

        await expect(page).toHaveURL(/\/volunteer\/articles\/777$/);
        expect(stories).toEqual(['POST']);
        // Вопросы в черновике — подзаголовками, а не строкой обычного текста
        const question = page.locator('.ProseMirror h2', { hasText: 'Чем вы занимались?' });
        await expect(question).toBeVisible();
        await expect(question).toHaveCSS('font-weight', '700');
        // История: публикует модератор — кнопка «Отправить на модерацию» и пояснение
        await expect(page.getByText('Её публикует модератор после проверки', { exact: false })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Опубликовать' })).toHaveCount(0);
        await page.getByRole('button', { name: 'Отправить на модерацию' }).click();
        await expect(page.getByText('История отправлена на модерацию')).toBeVisible();
        await expect(page.getByText('На модерации', { exact: true })).toBeVisible();
        expect(edited).toMatchObject({ isActive: true });
    });

    test('история без фото — понятное сообщение, «Нет, спасибо» закрывает окно', async ({ page }) => {
        const { dialog } = await openReviewDialog(page, { applicationId: 1, id: 'e2e-review-2', storySuggested: true });
        await page.route('**/api/v1/review-vacancy/e2e-review-2/story', (route) => route.fulfill({ status: 400, json: { error: 'Для истории нужна хотя бы одна фотография' } }));
        await dialog.getByLabel('Что запомнилось больше всего?').fill('Северное сияние над озером');
        await dialog.getByRole('button', { name: 'Оставить отзыв' }).click();
        await dialog.getByRole('button', { name: 'Да, создать черновик' }).click();
        await expect(dialog.getByRole('alert')).toContainText('Для истории нужна хотя бы одна фотография');
        await expect(page).toHaveURL(/\/volunteer\/review$/);
        await dialog.getByRole('button', { name: 'Нет, спасибо' }).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('короткий отзыв — без предложения истории', async ({ page }) => {
        const { dialog } = await openReviewDialog(page, { applicationId: 1, id: 'e2e-review-3', storySuggested: false });
        await dialog.getByLabel('Совет тем, кто поедет').fill('Берите сапоги');
        await dialog.getByRole('button', { name: 'Оставить отзыв' }).click();
        await expect(dialog.getByText('Ваш отзыв был отправлен')).toBeVisible();
        await expect(dialog.getByText('Похоже, у вас целая история!')).toHaveCount(0);
    });

    test('мои статьи: история на модерации помечена, черновик истории — «Отправить на модерацию»', async ({ page }) => {
        const IMAGE = { id: 'e2e-cover', contentUrl: '/web/images/default-offer.png', thumbnails: null };
        const article = (id: number, name: string, extra: Record<string, unknown>) => ({
            id, slug: `e2e-${id}`, name, created: '4 декабря 2026', isActive: false, likeCount: 0, reviewCount: 0,
            description: '', image: IMAGE, blogCategories: [], isStory: false, awaitingModeration: false, ...extra,
        });
        const drafts = [article(911, 'E2E: история на модерации', { isStory: true, awaitingModeration: true }), article(912, 'E2E: черновик истории', { isStory: true })];
        await page.route(/\/api\/v1\/blog\?/, (route) => {
            const active = new URL(route.request().url()).searchParams.get('isActive') === 'true';
            const data = active ? [] : drafts;
            return route.fulfill({ json: { data, pagination: { total: data.length, page: 1, limit: 10 } } });
        });
        const toggles: unknown[] = [];
        await page.route(/\/api\/v1\/blog\/91\d\/toggle-active$/, (route) => {
            toggles.push(route.request().postDataJSON());
            return route.fulfill({ json: {} });
        });

        await page.goto('/volunteer/articles');
        await expect(page.getByText('На модерации', { exact: true })).toBeVisible();
        await expect(page.getByText('История из отзыва', { exact: true })).toBeVisible();
        const menus = page.getByRole('button', { name: 'Действия со статьёй' });
        await menus.first().click();
        await expect(page.getByRole('menuitem', { name: 'Отправить на модерацию' })).toHaveCount(0);
        await expect(page.getByRole('menuitem', { name: 'Опубликовать' })).toHaveCount(0);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toHaveCount(0);
        await menus.nth(1).click();
        await page.getByRole('menu').getByRole('menuitem', { name: 'Отправить на модерацию' }).click();
        await expect(page.getByText('История отправлена на модерацию')).toBeVisible();
        expect(toggles).toEqual([{ isActive: true }]);
    });
});

/** Вакансия, у которой больше одной страницы отзывов: вторая страница грузится в браузере и подменяется */
const findOffer = async (): Promise<number | undefined> => {
    const api = await request.newContext();
    const res = await api.get(`${API_URL}/api/v1/vacancy?page=1&limit=50&sort=popularity:desc&fields=card`);
    const offers: { id: number; status: string; reviewsCount: number }[] = (await res.json())?.data ?? [];
    return offers.find((offer) => offer.status === 'active' && offer.reviewsCount > 5)?.id;
};

test.describe('Отзывы v2: показ на странице вакансии', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('новый отзыв: первый ответ, «Читать полностью» — все ответы с вопросами, ссылка на историю (390 px)', async ({ page, context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'проверка без привязки к роли — один раз за прогон');
        await enableNewFrontend(context);
        const id = await findOffer();
        test.skip(!id, 'нет вакансии с отзывами');
        await page.setViewportSize({ width: 390, height: 844 });
        const review = {
            id: 'e2e-v2', rating: 5, createdAt: '2026-12-04T10:00:00+03:00', images: [],
            author: { id: 'e2e-author', firstName: 'E2E', lastName: 'Отзывов', image: null },
            description: 'E2E: кормили коз\n\nE2E: берите сапоги',
            answers: [{ key: 'what_did', text: 'E2E: кормили коз' }, { key: 'advice', text: 'E2E: берите сапоги' }],
            storySlug: 'e2e-story-slug',
        };
        await page.route(/\/api\/v1\/review-vacancy\/list\/\d+\?.*page=2/, (route) => route.fulfill({ json: { data: [review], pagination: { total: 6, page: 2, limit: 5 } } }));

        await page.goto(`/offers/${id}`);
        await page.locator('#review').getByRole('button', { name: 'Посмотреть следующие' }).click();
        const card = page.locator('#review > div').last().locator('> div', { hasText: 'E2E: кормили коз' });
        await expect(page.getByText('E2E: кормили коз')).toBeVisible();
        await expect(page.getByText('E2E: берите сапоги')).toHaveCount(0);
        // Свёрнутый отзыв — с заголовком первого вопроса, как в приложении
        await expect(card.getByRole('heading', { name: 'Чем вы занимались?' })).toBeVisible();
        await expect(card.getByRole('heading', { name: 'Совет тем, кто поедет' })).toHaveCount(0);
        await expect(card.getByRole('link', { name: 'Читать историю целиком' })).toHaveAttribute('href', '/blog/e2e-story-slug');
        await card.getByRole('button', { name: 'Читать полностью' }).click();
        await expect(page.getByText('E2E: берите сапоги')).toBeVisible();
        await expect(card.getByRole('heading', { name: 'Чем вы занимались?' })).toBeVisible();
        await expect(card.getByRole('heading', { name: 'Совет тем, кто поедет' })).toBeVisible();
        await expect(card.getByRole('button', { name: 'Свернуть' })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    });
    test('отзыв на каждую поездку: отзывы одного автора вместе, «3 поездки: 2023, 2024, 2025» раскрывается (390 px)', async ({ page, context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'проверка без привязки к роли — один раз за прогон');
        await enableNewFrontend(context);
        const id = await findOffer();
        test.skip(!id, 'нет вакансии с отзывами');
        await page.setViewportSize({ width: 390, height: 844 });
        const author = { id: 'e2e-trips', firstName: 'E2E', lastName: 'Поездок', image: null };
        const trip = (key: string, year: number, extra: Record<string, unknown> = {}) => ({
            id: `e2e-trip-${key}`, rating: 5, createdAt: `${year}-08-01T10:00:00+03:00`, images: [], author,
            description: `E2E: поездка ${year}`, answers: [], storySlug: null,
            trip: { applicationId: null, startDate: null, endDate: null, year }, otherReviews: [], ...extra,
        });
        const grouped = trip('2025', 2025, { otherReviews: [trip('2024', 2024), trip('2023', 2023)] });
        await page.route(/\/api\/v1\/review-vacancy\/list\/\d+\?.*page=2/, (route) => route.fulfill({ json: { data: [grouped], pagination: { total: 6, page: 2, limit: 5 } } }));

        await page.goto(`/offers/${id}`);
        await page.locator('#review').getByRole('button', { name: 'Посмотреть следующие' }).click();
        await expect(page.getByText('E2E: поездка 2025')).toBeVisible();
        // Имя автора — один раз, прежние поездки свёрнуты
        await expect(page.locator('#review').getByRole('link', { name: 'E2E Поездок' })).toHaveCount(1);
        await expect(page.getByText('E2E: поездка 2024')).toHaveCount(0);
        const toggle = page.getByRole('button', { name: '3 поездки: 2023, 2024, 2025' });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(page.getByText('E2E: поездка 2024')).toBeVisible();
        await expect(page.getByText('E2E: поездка 2023')).toBeVisible();
        await expect(page.getByText('Поездка 2023', { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
        await toggle.click();
        await expect(page.getByText('E2E: поездка 2024')).toHaveCount(0);
    });
});
