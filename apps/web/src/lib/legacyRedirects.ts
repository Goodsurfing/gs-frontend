import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { routes } from "@/lib/routes";

const PERSONAL: Record<string, (l: Locale, id: string) => string> = {
    offer: routes.offer,
    host: routes.organization,
    volunteer: routes.volunteerPublic,
    donation: routes.fundraise,
};

/**
 * Старые адреса, которые до 04.11 перенаправляло старое SPA (уже в браузере, после
 * ответа 200) или показывало вместо них пустую страницу. Здесь — настоящий 301 с
 * сервера: поисковики переносят вес ссылки, а неизвестные адреса получают честную 404.
 * - /offer-personal/:id, /host-personal/:id, /volunteer-personal/:id, /donation-personal/:id —
 *   адреса старого SPA до переезда на вложенные пути;
 * - /offers/index, /offers/host — списки вакансий со старого сайта (Yii2) → карта вакансий;
 * - /en|es/offers/host/:legacyId — старая вакансия с префиксом языка → /offers/host/:legacyId,
 *   его бэкенд переводит в актуальный id (старый сайт языков в адресе не различал);
 * - /about, /about-nko, /offers, /offers/ — страницы старого сайта (раньше их переводил
 *   бэкенд через nginx старого SPA, а /offers показывал само старое SPA) — 05.11.2026.
 */
export function legacyRedirect(pathname: string): string | null {
    const personal = /^\/(?:(en|es)\/)?(offer|host|volunteer|donation)-personal\/([^/]+)\/?$/.exec(pathname);
    if (personal) {
        const [, locale, kind, id] = personal;
        const to = kind && PERSONAL[kind];
        return to && id ? to((locale as Locale | undefined) ?? DEFAULT_LOCALE, id) : null;
    }
    const list = /^\/(?:(en|es)\/)?offers\/(?:index|host)\/?$/.exec(pathname);
    if (list) return routes.offersMap((list[1] as Locale | undefined) ?? DEFAULT_LOCALE);
    const legacyOffer = /^\/(?:en|es)\/offers\/host\/(\d+)\/?$/.exec(pathname);
    if (legacyOffer) return `/offers/host/${legacyOffer[1]}`;
    const page = STATIC[pathname.replace(/(.)\/$/, "$1")];
    return page ? page(DEFAULT_LOCALE) : null;
}

const STATIC: Record<string, (l: Locale) => string> = {
    "/about": routes.aboutProject,
    "/about-nko": routes.npo,
    "/offers": routes.offersMap,
};

/**
 * Старые адреса, которые переводит в новые только бэкенд — по базе: вакансия по
 * старому id (/offers/host/:legacyId) и статья по старому id (/blog/article/:id).
 * Новый фронт проксирует их на API как есть (одним переходом, 301 отдаёт бэкенд);
 * раньше это делал nginx старого SPA.
 */
export function legacyBackendPath(pathname: string): string | null {
    return /^\/(offers\/host|blog\/article)\/\d+$/.test(pathname) ? pathname : null;
}

/**
 * Старые адреса статей блога с языком или с id в параметре (/en/blog/article/123,
 * /blog/article?id=123) → /blog/article/:id, который бэкенд по базе переводит на статью.
 * Их часто запрашивают роботы (логи прода 27.11–04.12.2026: ~1 300 запросов за неделю, были 404).
 */
export function legacyBlogArticle(pathname: string, searchParams: URLSearchParams): string | null {
    const withId = /^\/(?:(?:en|es)\/)?blog\/article\/(\d+)\/?$/.exec(pathname);
    if (withId) {
        // Без языка и без «/» в конце — это уже адрес бэкенда (legacyBackendPath)
        return /^\/blog\/article\/\d+$/.test(pathname) ? null : `/blog/article/${withId[1]}`;
    }
    if (/^\/(?:(?:en|es)\/)?blog\/article\/?$/.test(pathname)) {
        const id = searchParams.get("id")?.trim();
        return id && /^\d+$/.test(id) ? `/blog/article/${id}` : null;
    }
    return null;
}

/**
 * Адреса старого сайта (Yii2), у которых в новом нет аналога, — 410 Gone, а не 404:
 * поисковики быстрее выкидывают их из индекса и перестают запрашивать (логи прода
 * 27.11–04.12.2026: больше 25 000 запросов за неделю, почти все — роботы).
 * - /volunteer/:id, /volunteer/photos?id= — профиль и фото волонтёра по старому числовому id
 *   (у новых профилей UUID, соответствия старым id в базе нет); кабинет /volunteer/… не задет;
 * - /author?id= — автор статей блога старого сайта;
 * - /images/media_storage/… — картинки старого сайта (сервер снесён, копия — только в архиве).
 */
export function isLegacyGonePath(pathname: string): boolean {
    return /^\/(?:(?:en|es)\/)?volunteer\/(?:\d+|photos)\/?$/.test(pathname)
        || /^\/(?:(?:en|es)\/)?author\/?$/.test(pathname)
        || pathname.startsWith("/images/media_storage/");
}
