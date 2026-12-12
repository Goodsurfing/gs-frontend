/** Меню админки — разделы старой (shared/data/sidebar/admin-pages в корне) плюс сводка */
export interface AdminMenuGroup {
    title: string;
    items: { href: string; label: string }[];
}

/**
 * «Клуб тестировщиков» — только на стейдже (решение владельца 24.11.2026: на проде тестовые
 * записи не нужны). Включается при сборке с NEXT_PUBLIC_CLUB_ADMIN=1 (deploy-web-staging.yml);
 * на проде переменной нет — пункта меню нет, страницы /admin/club/* отвечают 404,
 * бэкенд без CLUB_SYNC_SECRET тоже отвечает 404.
 */
export const CLUB_ADMIN_ENABLED = process.env.NEXT_PUBLIC_CLUB_ADMIN === "1";

/** Страницы раздела клуба (/admin/club, /admin/club/…, и с /en, /es) — proxy.ts отвечает на них 404, когда раздел выключен */
export const isClubAdminPath = (pathname: string) => /^(\/(ru|en|es))?\/admin\/club(\/|$)/.test(pathname);

const CLUB_GROUP_TITLE = "Клуб тестировщиков";

export const ADMIN_MENU: AdminMenuGroup[] = [
    { title: "Сводка", items: [{ href: "/admin", label: "Главная" }] },
    {
        title: "Пользователи",
        items: [
            { href: "/admin/users", label: "Все пользователи" },
            { href: "/admin/organizations", label: "Все организации" },
            { href: "/admin/membership-log", label: "Журнал членства" },
            { href: "/admin/tariffs", label: "Тарифы членства" },
            { href: "/admin/skills-achievements", label: "Навыки и достижения" },
            { href: "/admin/vacancies", label: "Все вакансии" },
            { href: "/admin/categories-vacancies", label: "Категории вакансий" },
            { href: "/admin/conditions-vacancies", label: "Условия для вакансий" },
            { href: "/admin/reviews", label: "Отзывы" },
        ],
    },
    { title: "Академия", items: [{ href: "/admin/courses", label: "Все курсы" }, { href: "/admin/reviews-courses", label: "Отзывы о курсах" }] },
    {
        title: "Сообщество",
        items: [
            { href: "/admin/news", label: "Новости" },
            { href: "/admin/blog", label: "Блог" },
            { href: "/admin/journals", label: "Журналы" },
            { href: "/admin/video", label: "Видео" },
            { href: "/admin/reviews-community", label: "Комментарии" },
            { href: "/admin/categories-blog", label: "Категории блога" },
        ],
    },
    { title: "Поддержка", items: [{ href: "/admin/donations", label: "Все сборы" }, { href: "/admin/donation-reports", label: "Публичная отчётность" }] },
    { title: "Лидер", items: [{ href: "/admin/ambassadors", label: "Амбассадоры" }] },
    { title: "О Гудсёрфинге", items: [{ href: "/admin/about-project", label: "О проекте" }, { href: "/admin/our-team", label: "Наша команда" }] },
    { title: "Экспедиции", items: [{ href: "/admin/expedition-applications", label: "Заявки и вебинар" }] },
    { title: "Обратная связь", items: [{ href: "/admin/feedback", label: "Обращения" }, { href: "/admin/complaints", label: "Жалобы" }] },
    {
        title: CLUB_GROUP_TITLE,
        items: [
            { href: "/admin/club", label: "Сводка клуба" },
            { href: "/admin/club/participants", label: "Участники" },
            { href: "/admin/club/completions", label: "Сдачи заданий" },
            { href: "/admin/club/reports", label: "Сообщения о проблемах" },
            { href: "/admin/club/tasks", label: "Задания" },
        ],
    },
    { title: "Система", items: [{ href: "/admin/system-admin", label: "Администраторы" }, { href: "/admin/banner-marketing", label: "Реклама" }, { href: "/admin/push-log", label: "Пуши" }] },
];

/** Меню админки с учётом включённых разделов */
export const adminMenu = (clubEnabled = CLUB_ADMIN_ENABLED): AdminMenuGroup[] =>
    clubEnabled ? ADMIN_MENU : ADMIN_MENU.filter((group) => group.title !== CLUB_GROUP_TITLE);

/** Пункты, у которых вложенные адреса — свои пункты меню: активны только на своей странице */
const EXACT_ONLY = new Set(["/admin", "/admin/club"]);

/** Пункт меню активен на своей странице и на вложенных (/admin/users/:id); «Главная» и «Сводка клуба» — только на своей */
export const isMenuItemActive = (href: string, pathname: string) => {
    const path = pathname.replace(/^\/(ru|en|es)(?=\/|$)/, "") || "/";
    return EXACT_ONLY.has(href) ? path === href : path === href || path.startsWith(`${href}/`);
};
