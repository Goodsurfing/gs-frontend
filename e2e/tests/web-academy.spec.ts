import { test, expect, type Page } from '@playwright/test';
import { enableNewFrontend } from '../support/newFrontend';

/** Первый урок первого курса: из списка курсов в курс, из курса в урок */
const openFirstLesson = async (page: Page) => {
    await page.goto('/academy-main');
    await page.locator('a[href^="/academy-course/"]').first().click();
    await expect(page).toHaveURL(/\/academy-course\//);
    const lesson = page.locator('a[href^="/academy-lesson/"]').first();
    await expect(lesson).toBeVisible();
    await lesson.click();
    await expect(page).toHaveURL(/\/academy-lesson\//);
};

/** Новый фронт: академия — курсы, курс, урок. */
test.describe('Новый фронт: академия', () => {
    test.beforeEach(async ({ context }, testInfo) => {
        test.skip(testInfo.project.name !== 'vol', 'один раз за прогон');
        await enableNewFrontend(context);
    });

    test.describe('гость', () => {
        test.use({ storageState: { cookies: [], origins: [] } });

        test('курсы, страница курса и урок с приглашением войти', async ({ page }) => {
            const response = await page.goto('/academy-main');
            expect(response?.status()).toBe(200);
            await expect(page.locator('script[src*="/_next/"]').first()).toBeAttached();
            await expect(page.getByRole('heading', { level: 1, name: 'Учитесь гудсёрфингу вместе с нами!' })).toBeVisible();
            await expect(page.getByRole('heading', { level: 2, name: 'Курсы' })).toBeVisible();
            await expect(page.locator('a[href^="/academy-course/"]').first()).toContainText('Пройти курс');

            await page.locator('a[href^="/academy-course/"]').first().click();
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await expect(page.getByRole('heading', { level: 2, name: 'Видео' })).toBeVisible();
            // Число уроков в нужной форме: «1 урок», «3 урока», «5 уроков»
            await expect(page.getByText(/^\d+ урок(|а|ов)$/).first()).toBeVisible();
            await expect(page.getByRole('progressbar', { name: 'Прогресс по курсу' })).toHaveAttribute('aria-valuenow', '0');
            // Страница курса загружена целиком: на медленной машине клик может прийти
            // до гидратации и потеряться — повторяем, пока раздел не прокрутится
            await expect(async () => {
                await page.getByRole('button', { name: 'Начать обучение' }).click();
                await expect(page.locator('#lessons')).toBeInViewport({ timeout: 2_000 });
            }).toPass({ timeout: 20_000 });

            await page.locator('a[href^="/academy-lesson/"]').first().click();
            await expect(page.getByText('Видео доступно только для зарегистрированных пользователей')).toBeVisible();
            await expect(page.getByText('Чтобы оставить отзыв на курс нужно авторизоваться')).toBeVisible();
            // Счётчик отзывов урока — в нужной форме, не «1 комментариев»
            const counter = page.getByText(/^\d+ комментари(й|я|ев)$/);
            await expect(counter).toBeVisible();
            const [num = '', word = ''] = (await counter.innerText()).split(' ');
            const forms = { one: 'комментарий', few: 'комментария', many: 'комментариев', other: 'комментария' } as const;
            expect(word).toBe(forms[new Intl.PluralRules('ru').select(Number(num)) as keyof typeof forms]);
            await expect(page.getByRole('link', { name: 'Авторизоваться' }).first()).toHaveAttribute('href', '/signin');
        });

        test('телефон: подписи шкалы прогресса не налезают друг на друга', async ({ page }) => {
            await page.setViewportSize({ width: 390, height: 844 });
            await page.goto('/academy-main');
            const courses = await page.locator('a[href^="/academy-course/"]').evaluateAll(
                (links) => [...new Set(links.map((link) => link.getAttribute('href') ?? ''))].slice(0, 4),
            );
            expect(courses.length).toBeGreaterThan(0);
            for (const course of courses) {
                await page.goto(course);
                const bar = page.getByRole('progressbar', { name: 'Прогресс по курсу' });
                await expect(bar).toBeVisible();
                const boxes = await bar.getByTestId('course-progress-label').evaluateAll((labels) => labels
                    .map((label) => label.getBoundingClientRect())
                    .filter((box) => box.width > 0)
                    .map((box) => ({ left: box.left, right: box.right })));
                expect(boxes.length, course).toBeGreaterThan(0);
                expect(boxes.length, course).toBeLessThanOrEqual(6);
                for (let index = 1; index < boxes.length; index += 1) {
                    expect(boxes[index].left, `${course}: подпись ${index + 1}`).toBeGreaterThanOrEqual(boxes[index - 1].right);
                }
            }
        });

        test('несуществующий курс — сообщение', async ({ page }) => {
            await page.goto('/academy-course/00000000-0000-0000-0000-000000000000');
            await expect(page.getByText('Курс не был найден')).toBeVisible();
        });
    });

    test('волонтёр: урок с видео, крошками и форма отзыва', async ({ page }) => {
        await openFirstLesson(page);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Курсы' }).first()).toHaveAttribute('href', '/academy-main');
        await expect(page.locator('iframe, video').first()).toBeAttached();
        await expect(page.getByRole('radiogroup', { name: 'Ваш отзыв' })).toBeVisible();
        await expect(page.getByRole('link', { name: /Следующая лекция/ })).toBeVisible();
    });
});
