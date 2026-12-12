import { test, expect, request, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL, TEST_USERS_PASSWORD } from '../config';
import { enableNewFrontend } from '../support/newFrontend';
import { e2eHeaders, hasE2eToken, NO_TOKEN_REASON } from '../support/testApi';

/**
 * Обращение организатора 09.11.2026: «вижу красный значок на письме, а в списке
 * чатов нового нет, нахожу только поиском». Список дополняется тестовыми
 * записями до двух страниц, чтобы проверка не зависела от ночного восстановления базы.
 *
 * Организатор держит «Сообщения» открытыми, одноразовый волонтёр откликается на
 * его вакансию. Новая переписка должна сама появиться первой в списке и во
 * вкладке «Ждут ответа» — без перезагрузки страницы. Пишет на стейдж: заявка
 * и переписка остаются у host@test.com до ночного restore.
 */
test.describe('Сообщения: новая заявка у организатора с сотней переписок', () => {
    test.describe.configure({ retries: 0 });

    test.beforeEach(async ({ context }) => {
        test.skip(!hasE2eToken(), NO_TOKEN_REASON);
        await enableNewFrontend(context);
    });

    const login = async (api: APIRequestContext, email: string, password: string) => {
        const resp = await api.post('/api/v1/token', { data: { email, password } });
        expect(resp.ok(), await resp.text()).toBeTruthy();
        return { Authorization: `Bearer ${(await resp.json()).accessToken}` };
    };

    // Сохраняем реальные ответы API и добавляем старые тестовые переписки только
    // в браузере. Новая заявка по-прежнему создаётся через настоящий API.
    const addChatPages = async (page: Page) => {
        let lastFixture: Record<string, unknown> | null = null;
        await page.route('**/api/v1/personal/chats?*', async (route) => {
            const response = await route.fetch();
            if (!response.ok()) return route.fulfill({ response });
            const chats = await response.json() as Array<Record<string, unknown>>;
            if (!Array.isArray(chats)) return route.fulfill({ response });
            const query = new URL(route.request().url()).searchParams;
            const pageNumber = Number(query.get('page') ?? '1');
            const pageSize = Number(query.get('itemsPerPage') ?? '100');
            if (query.has('search')) return route.fulfill({ response });
            if (pageNumber === 1) {
                lastFixture = null;
                if (chats.length && chats.length < pageSize) {
                    const fixture = {
                        ...chats[0],
                        lastMessage: null,
                        application: null,
                        applicationStatus: null,
                        countUnreadMessages: 0,
                    };
                    lastFixture = { ...fixture, id: -100_000 };
                    const filler = Array.from({ length: pageSize - chats.length }, (_, i) => ({
                        ...fixture,
                        id: -(i + 1),
                    }));
                    return route.fulfill({ response, json: [...chats, ...filler] });
                }
            }
            if (pageNumber === 2 && lastFixture && chats.length < pageSize) {
                return route.fulfill({ response, json: [...chats, lastFixture] });
            }
            return route.fulfill({ response });
        });
    };

    test('новая переписка сама появляется первой и во «Ждут ответа»', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'host', 'список организатора host@test.com');
        test.setTimeout(180_000);

        const api = await request.newContext({ baseURL: API_URL, ignoreHTTPSErrors: true });
        const hostAuth = await login(api, 'host@test.com', TEST_USERS_PASSWORD);
        await addChatPages(page);

        // Вакансия организатора — фикстура E2E
        const profile = await (await api.get('/api/v1/personal/profile', { headers: hostAuth })).json();
        const orgId = String(profile.host).split('/').pop();
        const vacancies = await (await api.get(`/api/v1/vacancy/list/${orgId}?limit=100`)).json();
        const vacancy = (Array.isArray(vacancies) ? vacancies : vacancies.data ?? vacancies['hydra:member'])
            .find((item: { title?: string; description?: { title?: string } }) => [item.title, item.description?.title].includes('E2E Тестовая вакансия 1 — не удалять'));
        expect(vacancy, 'фикстурная вакансия не найдена').toBeTruthy();

        // Организатор открыл «Сообщения»: загружены обе страницы (список рисует по 30, остальное — при прокрутке)
        const secondPage = page.waitForResponse((resp) => /\/personal\/chats\?.*page=2/.test(resp.url()) && resp.ok(), { timeout: 30_000 });
        await page.goto('/messenger');
        const secondResponse = await secondPage;
        const secondChats = await secondResponse.json() as unknown[];
        expect(secondChats.length, 'вторая страница содержит переписки').toBeGreaterThan(0);
        const chats = page.locator('a[href^="/messenger/"]');
        await expect(chats.first()).toBeVisible({ timeout: 30_000 });
        const awaitingTab = page.getByRole('tab', { name: /Ждут ответа/ });
        const awaitingCount = async () => Number((await awaitingTab.textContent())?.replace(/\D/g, '') || 0);
        const awaitingBefore = await awaitingCount();

        // Одноразовый волонтёр откликается (заявка уникальна по паре волонтёр — вакансия)
        const email = `e2e-newchat-${Date.now()}@test.local`;
        const password = 'E2eVolunteer2026!';
        const created = await api.post('/api/test/create-user', { data: { email, password }, headers: e2eHeaders() });
        expect(created.ok(), await created.text()).toBeTruthy();
        const volAuth = await login(api, email, password);
        expect((await api.post('/api/v1/personal/volunteer', { data: {}, headers: volAuth })).ok()).toBeTruthy();
        const day = 24 * 60 * 60 * 1000;
        const applied = await api.post('/api/v1/applications', {
            data: { vacancy: `/api/v1/vacancies/${vacancy.id}`, startDate: new Date(Date.now() + 7 * day).toISOString(), endDate: new Date(Date.now() + 30 * day).toISOString() },
            headers: volAuth,
        });
        expect(applied.ok(), await applied.text()).toBeTruthy();
        const chatId = String((await applied.json()).chat).split('/').pop();
        expect(chatId).toBeTruthy();

        // Без перезагрузки: событие Mercure о незнакомой переписке или рост значка (сверка раз в минуту).
        // «Сверху» — среди первых пяти: параллельные сценарии могут откликнуться позже нас
        const mine = page.locator(`a[href="/messenger/${chatId}"]`);
        const position = () => chats.evaluateAll((links, href) => links.findIndex((link) => link.getAttribute('href') === href), `/messenger/${chatId}`);
        await expect(mine).toBeVisible({ timeout: 100_000 });
        expect(await position()).toBeLessThan(5);
        await expect.poll(awaitingCount).toBeGreaterThan(awaitingBefore);

        await awaitingTab.click();
        await expect(mine).toBeVisible();
        expect(await position()).toBeLessThan(5);

        await api.dispose();
    });
});
