import { test, expect, request, type Page } from '@playwright/test';
import { API_URL } from '../config';
import { enableNewFrontend } from '../support/newFrontend';

/**
 * Новый фронт: сообщения. Список чатов и переписка — на настоящих данных
 * стейджа; отправка сообщения и заявки перехватываются (на стейдже ничего
 * не создаётся).
 */
const isNewFrontend = async (page: Page) => {
    await expect(page.locator('script[src*="/_next/"]').first()).toBeAttached();
};

test.describe('Новый фронт: сообщения', () => {
    test.beforeEach(async ({ context }) => {
        await enableNewFrontend(context);
    });

    test('организатор: список чатов, переписка, отправка (перехвачена)', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'host', 'у host@test.com есть переписка с волонтёрами');
        const response = await page.goto('/messenger');
        expect(response?.status()).toBe(200);
        await isNewFrontend(page);
        await expect(page.getByRole('heading', { name: 'Сообщения' })).toBeVisible();
        await expect(page.getByText('Выберите, кому хотели бы написать')).toBeVisible();
        const chats = page.locator('a[href^="/messenger/"]');
        await expect(chats.first()).toBeVisible({ timeout: 15_000 });
        // Вкладки как во входящих: «Все» выбрана, «Подтверждённые» оставляет только принятые заявки
        await expect(page.getByRole('tab', { name: 'Все' })).toHaveAttribute('aria-selected', 'true');
        await page.getByRole('tab', { name: 'Подтверждённые' }).click();
        await expect(page.getByRole('tab', { name: 'Подтверждённые' })).toHaveAttribute('aria-selected', 'true');
        await page.getByRole('tab', { name: 'Все' }).click();

        await chats.first().click();
        await expect(page).toHaveURL(/\/messenger\/\d+$/);
        const input = page.getByRole('textbox', { name: 'Написать сообщение' });
        await expect(input).toBeVisible();

        // Отправка — без записи на стейдже: ответ подменяется
        const chatId = page.url().split('/').pop();
        let sent: unknown = null;
        await page.route('**/api/v1/messages', async (route) => {
            if (route.request().method() !== 'POST') return route.continue();
            sent = route.request().postDataJSON();
            await route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ id: 999999999, text: 'Проверка отправки', author: '/api/v1/users/me', createdAt: new Date().toISOString(), chat: `/api/v1/chats/${chatId}`, attachments: [] }),
            });
        });
        await page.route('**/api/v1/personal/chats**', (route) => route.continue());
        await expect(page.getByRole('button', { name: 'Отправить' })).toBeDisabled();
        await input.fill('Проверка отправки');
        // Кнопка оживает после перерисовки с текстом — тогда Enter отправит
        await expect(page.getByRole('button', { name: 'Отправить' })).toBeEnabled();
        // Стрелка нарисована: путь значка с заливкой цвета кнопки (27.11 маска из файла с fill="none" была пустой)
        const arrow = page.getByRole('button', { name: 'Отправить' }).locator('svg path');
        await expect(arrow).toBeVisible();
        expect(await arrow.evaluate((el) => getComputedStyle(el).fill)).not.toBe('none');
        await input.press('Enter');
        await expect.poll(() => sent).toMatchObject({ chat: `/api/v1/chats/${chatId}`, text: 'Проверка отправки' });
        await expect(page.getByText('Проверка отправки')).toBeVisible();
        await expect(input).toHaveValue('');
    });

    test('телефон: список и переписка по отдельности, «Назад» к списку', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'host', 'нужна переписка');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/messenger');
        await isNewFrontend(page);
        const chats = page.locator('a[href^="/messenger/"]');
        await expect(chats.first()).toBeVisible({ timeout: 15_000 });
        await chats.first().click();
        await expect(page.getByRole('textbox', { name: 'Написать сообщение' })).toBeVisible();
        await expect(chats.first()).toBeHidden();
        await page.getByRole('button', { name: 'Назад' }).click();
        await expect(page).toHaveURL(/\/messenger$/);
        await expect(chats.first()).toBeVisible();
    });

    test('телефон: «Назад» из переписки — на предыдущую страницу сайта, а не в «Сообщения» (27.11)', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'host', 'нужна переписка');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/messenger');
        await isNewFrontend(page);
        const chats = page.locator('a[href^="/messenger/"]');
        await expect(chats.first()).toBeVisible({ timeout: 15_000 });
        const chatHref = (await chats.first().getAttribute('href'))!;
        // Вход в «Заблокированные» прямо из «Сообщений»
        await expect(page.getByRole('link', { name: 'Заблокированные' })).toHaveAttribute('href', '/profile/blocked');
        // Вкладки «Все / Непрочитанные / …» листаются только вбок
        const strip = await page.getByRole('tablist').first().evaluate((node) => ({ overflowY: getComputedStyle(node).overflowY, fits: node.scrollHeight <= node.clientHeight }));
        expect(strip).toEqual({ overflowY: 'hidden', fits: true });

        // Из кабинета в переписку и обратно — в кабинет
        await page.goto('/host/notes');
        await page.goto(chatHref);
        await expect(page.getByRole('textbox', { name: 'Написать сообщение' })).toBeVisible({ timeout: 15_000 });
        await page.getByRole('button', { name: 'Назад' }).click();
        await expect(page).toHaveURL(/\/host\/notes$/);

        // Пришли по ссылке извне (истории на сайте нет) — в список переписок
        const fresh = await page.context().newPage();
        await fresh.setViewportSize({ width: 390, height: 844 });
        await fresh.goto(chatHref);
        await expect(fresh.getByRole('textbox', { name: 'Написать сообщение' })).toBeVisible({ timeout: 15_000 });
        await fresh.getByRole('button', { name: 'Назад' }).click();
        await expect(fresh).toHaveURL(/\/messenger$/);
        await fresh.close();
    });

    /** Первая открытая вакансия каталога стейджа */
    /**
     * Первая вакансия каталога, у которой приём заявок не закончился. Первой в каталоге бывает фикстура
     * «E2E Тестовая вакансия 5» с applicationEndDate в прошлом (нарочно, для application-flow) — у неё
     * «Участвовать» не ссылка.
     */
    const firstOfferId = async () => {
        const api = await request.newContext({ baseURL: API_URL, ignoreHTTPSErrors: true });
        try {
            const catalog = await (await api.get('/api/v1/vacancy?limit=20&fields=card', { headers: { Accept: 'application/json' } })).json();
            const offers: { id: number; applicationEndDate?: string | null }[] = Array.isArray(catalog)
                ? catalog
                : catalog.data ?? catalog['hydra:member'] ?? [];
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const open = (end?: string | null) => {
                if (!end) return true;
                const [d, m, y] = end.split(/[.-]/).map(Number);
                return new Date(y, m - 1, d) >= today;
            };
            return offers.find((offer) => open(offer.applicationEndDate))?.id;
        } finally {
            await api.dispose();
        }
    };

    /** Даты d.m.Y через n дней — как отдаёт бэкенд */
    const apiDay = (days: number) => {
        const day = new Date();
        day.setDate(day.getDate() + days);
        return `${String(day.getDate()).padStart(2, '0')}.${String(day.getMonth() + 1).padStart(2, '0')}.${day.getFullYear()}`;
    };
    const isoDay = (days: number) => apiDay(days).split('.').reverse().join('-');

    /** Подменить «Когда» у вакансии: настоящая вакансия, но периоды — свои */
    const withWhen = async (page: Page, offerId: number, when: Record<string, unknown>) => {
        await page.route(`**/api/v1/vacancies/${offerId}`, async (route) => {
            if (route.request().method() !== 'GET') return route.continue();
            const response = await route.fetch();
            const body = await response.json();
            await route.fulfill({ response, json: { ...body, when: { ...(body.when ?? {}), ...when } } });
        });
    };

    test('волонтёр: отклик на телефоне — период организатора, «Пару слов о себе», большая кнопка (заявка перехвачена)', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'отклик — у волонтёра');
        const offerId = await firstOfferId();
        test.skip(!offerId, 'нет активной вакансии на стейдже');
        await page.setViewportSize({ width: 390, height: 844 });
        // Два будущих периода и один прошедший — прошедший не показывается
        await withWhen(page, offerId!, {
            isFullYearAcceptable: false,
            durationMinDays: null,
            durationMaxDays: null,
            periods: [
                { start: apiDay(-30), ending: apiDay(-10) },
                { start: apiDay(20), ending: apiDay(30) },
                { start: apiDay(40), ending: apiDay(50) },
            ],
        });
        let applied: Record<string, unknown> | null = null;
        await page.route('**/api/v1/applications', async (route) => {
            if (route.request().method() !== 'POST') return route.continue();
            applied = route.request().postDataJSON();
            await route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ detail: 'Проверочный ответ: заявка не создана' }) });
        });
        await page.goto(`/messenger/create/${offerId}`);
        await isNewFrontend(page);

        const form = page.getByRole('form', { name: 'Отклик на вакансию' });
        await expect(form).toBeVisible({ timeout: 15_000 });
        // Поле переписки на отклике не показывается — вместо него «Пару слов о себе»
        await expect(page.getByRole('textbox', { name: 'Написать сообщение' })).toHaveCount(0);
        const periods = form.getByRole('radio');
        await expect(periods).toHaveCount(2);
        await expect(periods.first()).not.toBeChecked();

        // Большая кнопка с подписью, видна без прокрутки (прилипает к низу экрана)
        const submit = form.getByRole('button', { name: 'Отправить отклик' });
        await expect(submit).toBeInViewport();
        const box = await submit.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(48);
        expect(box!.width).toBeGreaterThan(300);

        // Без выбранного периода кнопка неактивна (aria-disabled), нажатие — подсказка, запрос не уходит
        await expect(submit).toHaveAttribute('aria-disabled', 'true');
        await submit.click({ force: true });
        await expect(form.getByText('Выберите даты, чтобы отправить отклик')).toBeVisible();
        expect(applied).toBeNull();

        await periods.nth(1).check();
        await form.getByRole('textbox', { name: /Пару слов о себе/ }).fill('Работал на ферме, умею с лошадьми');
        await submit.click();
        await expect.poll(() => applied).toMatchObject({
            vacancy: `/api/v1/vacancies/${offerId}`,
            startDate: isoDay(40),
            endDate: isoDay(50),
            message: 'Работал на ферме, умею с лошадьми',
        });
        // Ошибка — рядом с кнопкой, введённое не пропало
        await expect(form.getByText('Проверочный ответ: заявка не создана')).toBeVisible();
        await expect(form.getByRole('textbox', { name: /Пару слов о себе/ })).toHaveValue('Работал на ферме, умею с лошадьми');
    });

    test('волонтёр: отклик без периодов — даты подсказаны, текст необязателен, обрыв сети не теряет введённое', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'отклик — у волонтёра');
        const offerId = await firstOfferId();
        test.skip(!offerId, 'нет активной вакансии на стейдже');
        await withWhen(page, offerId!, { isFullYearAcceptable: true, durationMinDays: 10, periods: [] });
        let applied: Record<string, unknown> | null = null;
        let fail = true;
        await page.route('**/api/v1/applications', async (route) => {
            if (route.request().method() !== 'POST') return route.continue();
            if (fail) return route.abort('internetdisconnected');
            applied = route.request().postDataJSON();
            await route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ detail: 'Проверочный ответ: заявка не создана' }) });
        });
        await page.goto(`/messenger/create/${offerId}`);
        await isNewFrontend(page);
        const form = page.getByRole('form', { name: 'Отклик на вакансию' });
        await expect(form).toBeVisible({ timeout: 15_000 });
        await expect(form.getByRole('radio')).toHaveCount(0);
        // Подсказка: через неделю, на минимальный срок организатора (10 дней)
        await expect(form.getByLabel('Прибытие')).toHaveValue(apiDay(7).replaceAll('.', '-'));
        await expect(form.getByLabel('Отъезд')).toHaveValue(apiDay(16).replaceAll('.', '-'));

        const submit = form.getByRole('button', { name: 'Отправить отклик' });
        await submit.click();
        await expect(form.getByText(/нет связи/)).toBeVisible();
        fail = false;
        await submit.click();
        await expect.poll(() => applied).toMatchObject({ startDate: isoDay(7), endDate: isoDay(16) });
        // Пустое «Пару слов» не отправляется
        expect(applied).not.toHaveProperty('message');
    });

    /**
     * Кнопки решения по заявке (обращение 24.11.2026: нажали «Отклонить» вместо «Принять»).
     * Первая переписка с заявкой подменяется новой заявкой, смена статуса перехватывается —
     * на стейдже ничего не меняется.
     */
    const decisionChat = async (page: Page, width: number) => {
        await page.setViewportSize({ width, height: 844 });
        let chatId: number | undefined;
        // Статус подменённой заявки: при перезапросе списка — уже «решённый» перехваченным PATCH
        let status = 'new';
        // Список догружается страницами по 100 (у host@test.com их больше одной): пока не пришла последняя,
        // поздний ответ перезапишет шапку чата — действовать можно только после полной загрузки
        let listLoaded = false;
        await page.route('**/api/v1/personal/chats**', async (route) => {
            const response = await route.fetch();
            const chats = await response.json();
            if (Array.isArray(chats)) {
                if (chats.length < 100) listLoaded = true;
                const chat = chats.find((item: { id?: number; application?: unknown }) => chatId === undefined ? !!item.application : item.id === chatId);
                if (chat) {
                    chatId = chat.id;
                    chat.applicationStatus = status;
                    chat.application = { ...chat.application, status };
                }
            }
            await route.fulfill({ response, json: chats });
        });
        const patches: unknown[] = [];
        await page.route('**/api/v1/application_forms/*/status', async (route) => {
            if (route.request().method() !== 'PATCH') return route.continue();
            patches.push(route.request().postDataJSON());
            status = route.request().postDataJSON().status;
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(route.request().postDataJSON()) });
        });
        await page.goto('/messenger');
        await isNewFrontend(page);
        await expect.poll(() => chatId, { timeout: 15_000 }).toBeDefined();
        await expect.poll(() => listLoaded, { timeout: 15_000 }).toBe(true);
        await page.locator(`a[href="/messenger/${chatId}"]`).first().click();
        await expect(page).toHaveURL(new RegExp(`/messenger/${chatId}$`));
        return patches;
    };

    for (const width of [390, 1280]) {
        test(`организатор (${width}): «Принять» первой, отказ с подтверждением, «Изменить решение»`, async ({ page }, testInfo) => {
            test.skip(testInfo.project.name !== 'host', 'у host@test.com есть заявки');
            const patches = await decisionChat(page, width);
            const bar = page.getByTestId('decision-buttons');
            const accept = bar.getByRole('button', { name: 'Принять' });
            const decline = bar.getByRole('button', { name: 'Отклонить' });
            await expect(accept).toBeVisible();
            await expect(accept).toHaveAttribute('translate', 'no');
            // «Принять» — первой: левее или выше «Отклонить»
            const [a, d] = [await accept.boundingBox(), await decline.boundingBox()];
            expect(a!.x < d!.x || a!.y < d!.y).toBe(true);

            // Отказ — только после подтверждения; «Отмена» ничего не меняет
            await decline.click();
            const dialog = page.getByRole('dialog', { name: 'Отклонить заявку? Волонтёр получит уведомление' });
            await expect(dialog).toBeVisible();
            await dialog.getByRole('button', { name: 'Отмена' }).click();
            await expect(dialog).toBeHidden();
            expect(patches).toEqual([]);
            await decline.click();
            await dialog.getByRole('button', { name: 'Отклонить' }).click();
            await expect.poll(() => patches).toEqual([{ status: 'canceled' }]);
            await expect(bar).toBeHidden();

            // Решение можно изменить: «Изменить решение» → «Принять» (сразу, без подтверждения)
            await page.getByRole('button', { name: 'Изменить решение' }).click();
            await expect(bar.getByRole('button', { name: 'Отклонить' })).toBeDisabled();
            await bar.getByRole('button', { name: 'Принять' }).click();
            await expect.poll(() => patches).toEqual([{ status: 'canceled' }, { status: 'accepted' }]);
            await expect(bar).toBeHidden();
            await expect(page.getByRole('button', { name: 'Изменить решение' })).toBeVisible();
            // У host@test.com больше 100 чатов: список догружает следующие страницы, и к концу теста запрос
            // может быть ещё в полёте — без снятия перехвата Playwright падает на «Response has been disposed»
            await page.unrouteAll({ behavior: 'ignoreErrors' });
        });
    }

    /**
     * Сдача тестировщицы 27.11.2026 (iPhone, «Новый отклик на вакансию»): стрелка «Назад» вела в «Сообщения»,
     * подпись «Когда вы хотите приехать» налезала на выбор дат, поле сообщения сдвигалось влево и уходило под
     * рамку экрана. Заявка не отправляется — только открывается форма.
     */
    test('телефон: «Назад» с отклика — к карточке вакансии, а не в «Сообщения»', async ({ page, context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'отклик — у волонтёра');
        const offerId = await firstOfferId();
        test.skip(!offerId, 'нет активной вакансии на стейдже');
        await page.setViewportSize({ width: 390, height: 844 });
        // С карточки вакансии кнопкой «Участвовать» — «Назад» возвращает на карточку
        await page.goto(`/offers/${offerId}`);
        await isNewFrontend(page);
        const participate = page.getByRole('main').locator(`a[href="/messenger/create/${offerId}"]`).filter({ visible: true }).first();
        await expect(participate).toBeAttached({ timeout: 15_000 });
        await participate.click();
        await expect(page).toHaveURL(new RegExp(`/messenger/create/${offerId}$`));
        await expect(page.getByRole('form', { name: 'Отклик на вакансию' })).toBeVisible({ timeout: 15_000 });
        await page.getByRole('button', { name: 'Назад' }).click();
        await expect(page).toHaveURL(new RegExp(`/offers/${offerId}$`));

        // Отклик открыт сразу (ссылка из письма, новая вкладка) — шага назад нет, ведёт на карточку вакансии
        const direct = await context.newPage();
        await direct.setViewportSize({ width: 390, height: 844 });
        await direct.goto(`/messenger/create/${offerId}`);
        await expect(direct.getByRole('form', { name: 'Отклик на вакансию' })).toBeVisible({ timeout: 15_000 });
        await direct.getByRole('button', { name: 'Назад' }).click();
        await expect(direct).toHaveURL(new RegExp(`/offers/${offerId}$`));
        await direct.close();
    });

    test('телефон: в отклике — сроки проекта и срок участия, подпись дат над блоком', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'отклик — у волонтёра');
        const offerId = await firstOfferId();
        test.skip(!offerId, 'нет активной вакансии на стейдже');
        await page.setViewportSize({ width: 390, height: 844 });
        await withWhen(page, offerId!, {
            isFullYearAcceptable: false,
            durationMinDays: 7,
            durationMaxDays: 21,
            periods: [{ start: apiDay(20), ending: apiDay(30) }, { start: apiDay(40), ending: apiDay(50) }],
        });
        await page.goto(`/messenger/create/${offerId}`);
        await isNewFrontend(page);
        const form = page.getByRole('form', { name: 'Отклик на вакансию' });
        await expect(form).toBeVisible({ timeout: 15_000 });

        const group = form.getByRole('group', { name: 'Когда вы хотите приехать' });
        await expect(group).toBeVisible();
        const terms = group.getByRole('definition');
        await expect(group.getByRole('term')).toHaveText(['Сроки проекта', 'Минимальный срок', 'Максимальный срок']);
        await expect(terms.nth(0)).not.toBeEmpty();
        await expect(terms.nth(1)).toHaveText('7 дней');
        await expect(terms.nth(2)).toHaveText('21 день');

        // Подпись — над блоком, не на его рамке (как «Пару слов о себе»)
        const caption = await form.getByText('Когда вы хотите приехать', { exact: true }).boundingBox();
        const box = await group.boundingBox();
        expect(caption!.y + caption!.height).toBeLessThanOrEqual(box!.y + 1);
    });

    test('телефон: поле сообщения по центру, стрелка внутри, отступ под рамку iPhone', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'host', 'нужна переписка');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/messenger');
        await isNewFrontend(page);
        // Без viewport-fit=cover iPhone не даёт отступ env(safe-area-inset-bottom) — поле уходит под рамку экрана
        await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/);
        const chats = page.locator('a[href^="/messenger/"]');
        await expect(chats.first()).toBeVisible({ timeout: 15_000 });
        await chats.first().click();
        const input = page.getByRole('textbox', { name: 'Написать сообщение' });
        await expect(input).toBeVisible();
        // Рамка поля — родитель textarea; стрелка «Отправить» внутри неё, отступы слева и справа равны
        const frame = input.locator('xpath=..');
        await expect(frame.getByRole('button', { name: 'Отправить' })).toBeAttached();
        const box = (await frame.boundingBox())!;
        const left = box.x;
        const right = 390 - (box.x + box.width);
        expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
        expect(box.width).toBeGreaterThan(330);
        expect(box.y + box.height).toBeLessThanOrEqual(844 - 8);
    });

    /**
     * GS-341: отклик упёрся в лимит → понятный блок «нужно членство» → ушёл оформлять →
     * после оплаты вернулся к той же форме уже заполненной и отправил одной кнопкой.
     * Отклик перехвачен (первый раз — ответ лимита, второй — успех), оплата заменена
     * страницей успеха без платежа — живой платёж проверяется руками на стейдже.
     */
    test('телефон: отклик без членства — заполненное не теряется после оформления членства', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'отклик — у волонтёра');
        const offerId = await firstOfferId();
        test.skip(!offerId, 'нет активной вакансии на стейдже');
        await page.setViewportSize({ width: 390, height: 844 });
        await withWhen(page, offerId!, { isFullYearAcceptable: true, durationMinDays: null, durationMaxDays: null, periods: [] });
        const applied: Record<string, unknown>[] = [];
        let limited = true;
        await page.route('**/api/v1/applications', async (route) => {
            if (route.request().method() !== 'POST') return route.continue();
            applied.push(route.request().postDataJSON());
            if (limited) {
                return route.fulfill({
                    status: 403,
                    contentType: 'application/problem+json',
                    body: JSON.stringify({ type: 'application_limit_exceeded', errorCode: 'application_limit_exceeded', status: 403, title: 'Application limit exceeded', detail: 'Free account allows up to 3 applications. Get a membership to apply without limits.' }),
                });
            }
            // Заявка «создана» без переписки — страница остаётся на месте, на стейдже ничего не создаётся
            return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 1, chat: null }) });
        });

        await page.goto(`/messenger/create/${offerId}`);
        await isNewFrontend(page);
        const form = page.getByRole('form', { name: 'Отклик на вакансию' });
        await expect(form).toBeVisible({ timeout: 15_000 });
        const about = form.getByRole('textbox', { name: /Пару слов о себе/ });
        await about.fill('Работал на ферме, умею с лошадьми');
        // Свои даты вместо подсказанных — они тоже должны вернуться
        const arrival = await form.getByLabel('Прибытие').inputValue();
        const departure = await form.getByLabel('Отъезд').inputValue();
        await form.getByRole('button', { name: 'Отправить отклик' }).click();

        // Вместо строки ошибки — блок с объяснением и кнопкой
        const panel = form.getByRole('alert', { name: 'Чтобы откликнуться, нужно членство' });
        await expect(panel).toBeVisible();
        await expect(panel).toContainText('Бесплатные отклики в этом году закончились');
        await expect(panel).not.toContainText('Free account');
        await expect(panel).not.toContainText('₽');
        const go = panel.getByRole('link', { name: 'Оформить членство' });
        await expect(go).toBeInViewport();
        expect(applied).toHaveLength(1);

        await go.click();
        await expect(page).toHaveURL(/\/membership(\?|$)/);

        // Вернулись с оплаты (страница успеха без платежа — подтверждения ждать не нужно)
        await page.goto('/payment/success');
        const back = page.getByRole('region', { name: 'Ваш отклик сохранён' });
        await expect(back).toBeVisible({ timeout: 15_000 });
        await back.getByRole('link', { name: 'Вернуться к отклику' }).click();
        await expect(page).toHaveURL(new RegExp(`/messenger/create/${offerId}$`));

        // Форма заполнена из черновика, отправка — одной кнопкой и только по нажатию
        await expect(form).toBeVisible({ timeout: 15_000 });
        await expect(form.getByRole('status').filter({ hasText: 'Мы сохранили ваш отклик' })).toBeVisible();
        await expect(about).toHaveValue('Работал на ферме, умею с лошадьми');
        await expect(form.getByLabel('Прибытие')).toHaveValue(arrival);
        await expect(form.getByLabel('Отъезд')).toHaveValue(departure);
        expect(applied).toHaveLength(1);

        limited = false;
        await form.getByRole('button', { name: 'Отправить отклик' }).click();
        await expect.poll(() => applied.length).toBe(2);
        expect(applied[1]).toMatchObject({ vacancy: `/api/v1/vacancies/${offerId}`, message: 'Работал на ферме, умею с лошадьми', startDate: applied[0]!.startDate, endDate: applied[0]!.endDate });
        // После отправки черновик и отметка возврата удалены
        await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('gs.applyDraft.') || key === 'gs.applyReturn'))).toEqual([]);
    });

    test('гостя уводит на вход', async ({ browser }) => {
        const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
        await enableNewFrontend(context);
        const page = await context.newPage();
        await page.goto('/messenger');
        await expect(page).toHaveURL(/\/signin/);
        await context.close();
    });
});
