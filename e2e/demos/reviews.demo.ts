import { expect, request, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { API_URL, TEST_USERS_PASSWORD } from '../config';
import { createSession, E2eSession } from '../support/session';
import { pause, say, scrollTo, shot, startScene, titleCard } from './support/demo';

/**
 * Демо «Новые отзывы»: отзыв из четырёх вопросов и «Помочь с ответом», «целая
 * история» → черновик статьи → модерация → «Читать историю целиком», отзыв на
 * каждую поездку, показ на странице вакансии (компьютер и телефон 390 px),
 * старые отзывы, отзыв организатора до 1000 знаков.
 *
 * Данные — e2e/demos/reviews-prep.sh (вакансия у host@test.com и одноразовые
 * волонтёры), результат в output/reviews/data.json. Отзыв Анны отправляется
 * по-настоящему: для повторной записи — новая Анна (ONLY_NEW_VOLUNTEERS=1).
 */
const FEATURE = 'reviews';
const PHONE = { width: 390, height: 844 };
const PHOTOS_DIR = process.env.PHOTOS_DIR ?? '';
/** Вакансия со старыми отзывами (копия прода на стейдже), только чтение */
const OLD_REVIEWS_OFFER = Number(process.env.OLD_REVIEWS_OFFER ?? 5259);

interface DemoData {
    vacancyId: number;
    anna: { email: string; password: string; applicationId: number };
    vera: { email: string; password: string };
}

const login = async (email: string, password: string): Promise<E2eSession> => {
    const api = await request.newContext({ baseURL: API_URL });
    const res = await api.post('/api/v1/token', { data: { email, password } });
    expect(res.ok(), await res.text()).toBeTruthy();
    const { accessToken, mercureToken, roles } = await res.json();
    await api.dispose();
    return { email, password, accessToken, mercureToken, roles: roles ?? [] };
};

const ANSWERS = {
    what_did: 'Ухаживали за козами и курами, работали на огороде и в теплице, помогали хозяйке на кухне. Работали часов пять в день, до обеда, потом свободное время. Научилась доить коз и печь хлеб в настоящей печи — раньше даже не думала, что так умею. Хозяева всё показывают и не торопят, можно спросить что угодно.',
    living: 'Жили в деревенском доме, у меня была отдельная комната с видом на озеро. Кормили три раза в день: свои овощи, молоко, творог и сыр с фермы, по воскресеньям пироги. Два выходных в неделю — ездили в Кижи и на водопад Кивач. По субботам баня с прыжками в озеро, по вечерам костёр, гитара и долгие разговоры с хозяевами и другими волонтёрами.',
    memorable: 'Белые ночи: в одиннадцать вечера светло как днём, и мы с другими волонтёрами плавали на лодке к острову и встречали рассвет. Ещё — как родился козлёнок, и нам разрешили дать ему имя (назвали Пломбиром). И сами хозяева: за три недели мы стали почти семьёй, до сих пор переписываемся и созваниваемся.',
    advice: 'Возьмите резиновые сапоги, тёплую кофту и средство от комаров — в июле их много. Не планируйте ничего на вечер субботы: баня — это святое.',
};

/** Окно отзыва — к началу (заголовок и звёзды), фокус уводит его к первому полю */
const toTop = async (page: Page) => {
    await page.evaluate(() => {
        window.scrollTo(0, 0);
        document.querySelectorAll('[role="dialog"], [role="dialog"] *').forEach((el) => { (el as HTMLElement).scrollTop = 0; });
    });
    await pause(500);
};

test('Демо: новые отзывы', async ({ browser }) => {
    test.setTimeout(30 * 60_000);
    const data: DemoData = JSON.parse(readFileSync(join(__dirname, 'output', FEATURE, 'data.json'), 'utf8'));
    const offerId = data.vacancyId;
    const anna = await login(data.anna.email, data.anna.password);
    const vera = await login(data.vera.email, data.vera.password);
    const host = await login('host@test.com', TEST_USERS_PASSWORD);
    const admin = await createSession('demo-reviews-admin', { admin: true });
    const reviewLink = `/volunteer/review?vacancy=${offerId}&application=${data.anna.applicationId}&rating=5`;
    const photos = ['p2.jpg', 'p3.jpg', 'p4.jpg', 'p5.jpg', 'p6.jpg'].map((name) => join(PHOTOS_DIR, name));

    // Сцена 1. Заставка
    {
        const { page, finish } = await startScene(browser, FEATURE, 1);
        await titleCard(page, 'Новые отзывы', 'Отзыв — ответы на четыре вопроса. Длинный рассказ — в историю для журнала. Отзыв о каждой поездке.', 5000);
        await finish();
    }

    // Сцена 2. Телефон: письмо «Как прошёл проект?» → форма из четырёх вопросов
    {
        const { page, finish } = await startScene(browser, FEATURE, 2, { session: anna, viewport: PHONE });
        await page.goto(reviewLink);
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByLabel('Чем вы занимались?')).toBeVisible({ timeout: 30_000 });
        await toTop(page);
        await pause(1000);
        await say(page, 'Анна съездила на ферму в Карелию. Из письма «Как прошёл проект?» она попадает сразу в отзыв, оценка уже стоит.', 5000);
        await shot(page, FEATURE, '01-phone-form');
        await say(page, 'Вместо одного большого поля — четыре вопроса с подсказками. Отвечать можно не на все: хватит одного.', 5000);
        await dialog.getByLabel('Чем вы занимались?').pressSequentially('Кормили коз и работали на огороде', { delay: 40 });
        await say(page, 'Под каждым полем — счётчик: до 600 знаков на ответ.', 4000);
        await dialog.getByLabel('Совет тем, кто поедет').scrollIntoViewIfNeeded();
        await say(page, 'Последний вопрос — совет тем, кто поедет. Такие советы будущие волонтёры читают внимательнее всего.', 4500);
        await shot(page, FEATURE, '02-phone-form-bottom');
        await finish();
    }

    // Сцена 3. Компьютер: «Помочь с ответом», длинный отзыв с фото → «целая история» → черновик
    let storyUrl = '';
    {
        const { page, finish } = await startScene(browser, FEATURE, 3, { session: anna });
        await titleCard(page, 'Отзыв с компьютера', 'Тот же отзыв: четыре вопроса, помощник и фото', 3000);
        await page.goto(reviewLink);
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByLabel('Чем вы занимались?')).toBeVisible({ timeout: 30_000 });
        await toTop(page);
        await pause(1000);
        await say(page, 'Если не знаете, с чего начать, — кнопка «Помочь с ответом» у каждого вопроса.', 4000);
        const help = dialog.getByRole('button', { name: 'Помочь с ответом' }).first();
        if (await help.isVisible()) {
            await help.click();
            await expect(dialog.getByLabel('Чем вы занимались?')).not.toHaveValue('', { timeout: 45_000 }).catch(() => undefined);
            await say(page, 'Помощник пишет черновик ответа по вакансии и оценке. Его можно поправить своими словами.', 5000);
            await shot(page, FEATURE, '03-assistant');
        }
        for (const [key, label] of [['what_did', 'Чем вы занимались?'], ['living', 'Как жили: быт, еда, график?'], ['memorable', 'Что запомнилось больше всего?'], ['advice', 'Совет тем, кто поедет']] as const) {
            await dialog.getByLabel(label).fill(ANSWERS[key]);
        }
        await say(page, 'Анна ответила подробно на все четыре вопроса…', 3500);
        const fileInput = dialog.locator('input[type="file"]').first();
        await fileInput.setInputFiles(photos);
        await pause(4000);
        await say(page, '…и добавила фотографии.', 3000);
        await shot(page, FEATURE, '04-desktop-filled');
        await dialog.getByRole('button', { name: 'Оставить отзыв' }).click();
        await expect(dialog.getByRole('heading', { name: 'Похоже, у вас целая история!' })).toBeVisible({ timeout: 30_000 });
        await pause(800);
        await say(page, 'Отзыв опубликован. А раз рассказ длинный и с фото, сайт предлагает сделать из него историю для журнала.', 5500);
        await shot(page, FEATURE, '05-story-offer');
        await dialog.getByRole('button', { name: 'Да, создать черновик' }).click();
        await expect(page).toHaveURL(/\/volunteer\/articles\/\d+$/, { timeout: 30_000 });
        await expect(page.getByRole('button', { name: 'Отправить на модерацию' })).toBeVisible({ timeout: 30_000 });
        storyUrl = page.url();
        await pause(1500);
        await say(page, 'Текст и фото уже перенесены в черновик статьи. Можно дописать, поменять заголовок и обложку.', 5000);
        await shot(page, FEATURE, '06-story-draft');
        await scrollTo(page, 'text=Её публикует модератор');
        await say(page, 'Историю публикует модератор — поэтому вместо «Опубликовать» здесь «Отправить на модерацию».', 4500);
        await page.getByRole('button', { name: 'Отправить на модерацию' }).click();
        await expect(page.getByText('История отправлена на модерацию')).toBeVisible({ timeout: 20_000 });
        await pause(1000);
        await say(page, 'Готово: история ждёт проверки, а Анна пока может её поправить.', 4000);
        await shot(page, FEATURE, '07-story-sent');
        await finish();
    }
    const storyId = Number(storyUrl.match(/articles\/(\d+)/)?.[1]);

    // Сцена 4. Модератор публикует историю
    {
        const { page, finish } = await startScene(browser, FEATURE, 4, { session: admin });
        await titleCard(page, 'Модерация историй', 'Админка → «Блог» → фильтр «На модерации»', 3000);
        await page.goto('/admin/blog?awaitingModeration=1');
        const row = page.getByRole('row').filter({ hasText: 'Эко-ферма у Онежского озера' }).first();
        await expect(row).toBeVisible({ timeout: 30_000 });
        await pause(1000);
        await say(page, 'В админке, в «Блоге», — фильтр и пометка «На модерации».', 4000);
        await shot(page, FEATURE, '08-admin-moderation');
        await row.getByRole('link').first().click();
        await expect(page).toHaveURL(new RegExp(`/admin/blog/${storyId}`), { timeout: 30_000 });
        const published = page.getByLabel('Опубликовано');
        await expect(published).toBeVisible({ timeout: 30_000 });
        await published.scrollIntoViewIfNeeded();
        await say(page, 'Модератор открывает историю, при необходимости правит и ставит галочку «Опубликовано».', 4500);
        await published.check();
        await shot(page, FEATURE, '09-admin-publish');
        await page.getByRole('button', { name: 'Сохранить' }).click();
        await pause(2500);
        await say(page, 'История вышла в журнале, а у отзыва появилась ссылка на неё.', 4000);
        await finish();
    }

    // Подготовка (не в видео): страница вакансии — ISR раз в 5 минут, ждём, пока покажет новый отзыв со ссылкой на историю
    {
        const api = await request.newContext();
        const deadline = Date.now() + 12 * 60_000;
        for (;;) {
            const html = await (await api.get(`${process.env.E2E_BASE_URL ?? 'https://staging.goodsurfing.org'}/offers/${offerId}`, { headers: { Cookie: 'gs_web=1' } })).text();
            if (html.includes('Анна') && html.includes('Читать историю целиком')) break;
            expect(Date.now() < deadline, 'страница вакансии не обновилась за 12 минут').toBeTruthy();
            await pause(30_000);
        }
        await api.dispose();
    }

    // Сцена 5. Страница вакансии на компьютере
    {
        const { page, finish } = await startScene(browser, FEATURE, 5);
        await titleCard(page, 'Как отзывы выглядят на странице вакансии', 'Любой посетитель сайта, без входа', 3000);
        await page.goto(`/offers/${offerId}`);
        await scrollTo(page, '#review');
        await say(page, 'У нового отзыва виден первый ответ — коротко, не больше четырёх строк.', 4500);
        await shot(page, FEATURE, '10-offer-collapsed');
        const reviews = page.locator('#review');
        await reviews.getByRole('button', { name: 'Читать полностью' }).first().click();
        await pause(800);
        await say(page, '«Читать полностью» — все ответы с вопросами-заголовками.', 4000);
        await shot(page, FEATURE, '11-offer-expanded');
        await scrollTo(page, '#review >> text=Читать историю целиком');
        await say(page, 'Если из отзыва вышла история, под ним — «Читать историю целиком».', 4000);
        await shot(page, FEATURE, '12-offer-story-link');
        const trips = reviews.getByRole('button', { name: /3 поездки/ });
        await trips.scrollIntoViewIfNeeded();
        await say(page, 'Борис ездил на ферму три раза и оставил отзыв о каждой поездке. Его отзывы — вместе, имя один раз.', 5000);
        await trips.click();
        await pause(800);
        await say(page, 'Нажать «3 поездки» — и видны прежние, с годом каждой поездки.', 4000);
        await shot(page, FEATURE, '13-offer-trips');
        await say(page, 'В рейтинге вакансии каждый автор считается один раз — по средней своих оценок.', 4500);
        await reviews.getByRole('link', { name: 'Читать историю целиком' }).first().click();
        await expect(page).toHaveURL(/\/blog\//, { timeout: 30_000 });
        await pause(1500);
        await say(page, 'А вот и сама история в журнале — с текстом и фото из отзыва.', 4500);
        await shot(page, FEATURE, '14-story-in-blog');
        await finish();
    }

    // Сцена 6. Страница вакансии на телефоне
    {
        const { page, finish } = await startScene(browser, FEATURE, 6, { viewport: PHONE });
        await page.goto(`/offers/${offerId}`);
        await scrollTo(page, '#review');
        await say(page, 'На телефоне — так же: первый ответ и «Читать полностью».', 4000);
        await shot(page, FEATURE, '15-phone-offer');
        const reviews = page.locator('#review');
        await reviews.getByRole('button', { name: 'Читать полностью' }).first().click();
        await pause(800);
        await say(page, 'Ответы раскрываются прямо в ленте отзывов.', 3500);
        await shot(page, FEATURE, '16-phone-expanded');
        const trips = reviews.getByRole('button', { name: /3 поездки/ });
        await trips.scrollIntoViewIfNeeded();
        await trips.click();
        await pause(800);
        await say(page, 'И поездки Бориса — одной группой.', 3500);
        await shot(page, FEATURE, '17-phone-trips');
        await finish();
    }

    // Сцена 7. Старые отзывы — как были
    {
        const { page, finish } = await startScene(browser, FEATURE, 7);
        await page.goto(`/offers/${OLD_REVIEWS_OFFER}`);
        await scrollTo(page, '#review');
        await say(page, 'Старые отзывы, написанные одним текстом, показываются как раньше — ничего не переписывали.', 5000);
        await shot(page, FEATURE, '18-old-reviews');
        await finish();
    }

    // Сцена 8. Кабинет волонтёра: отзыв о каждой поездке
    {
        const { page, finish } = await startScene(browser, FEATURE, 8, { session: vera });
        await titleCard(page, 'Отзыв о каждой поездке', 'Кабинет волонтёра → «Отзывы»', 3000);
        await page.goto('/volunteer/review');
        await expect(page.getByText('Поездка 10.06.2024 – 30.06.2024')).toBeVisible({ timeout: 30_000 });
        await pause(1000);
        await say(page, 'Вера была на ферме дважды — в 2024 и 2025. Теперь это две строки с датами, отзыв можно оставить о каждой.', 5500);
        await shot(page, FEATURE, '19-cabinet-trips');
        await finish();
    }

    // Сцена 9. Организатор: отзыв о волонтёре до 1000 знаков
    {
        const { page, finish } = await startScene(browser, FEATURE, 9, { session: host });
        await titleCard(page, 'Отзыв организатора о волонтёре', 'Кабинет организатора → «Отзывы»', 3000);
        await page.goto('/host/review');
        const annaRow = page.getByText('Анна Смирнова').first();
        await expect(annaRow).toBeVisible({ timeout: 30_000 });
        await annaRow.scrollIntoViewIfNeeded();
        await say(page, 'Организатор тоже пишет отзыв о волонтёре.', 3500);
        await annaRow.locator('xpath=ancestor::*[.//button[normalize-space()="Добавить отзыв"]][1]').getByRole('button', { name: 'Добавить отзыв' }).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.locator('textarea')).toBeVisible({ timeout: 20_000 });
        await dialog.locator('textarea').pressSequentially('Анна — отличная помощница: ответственная, весёлая, с козами нашла общий язык с первого дня.', { delay: 25 });
        await say(page, 'Лимит текста стал больше — до 1000 знаков, чтобы хватило на подробный отзыв.', 4500);
        await shot(page, FEATURE, '20-host-review');
        await finish();
    }
});
