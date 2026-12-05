import { stripLocale } from "@/i18n/config";
import { AB_HOME_A_SEGMENT } from "@/lib/abHome";

/**
 * Адрес без языка, query, якоря и хвостового «/» — для сравнения страниц. Внутренний маршрут
 * варианта A главной (`/ab-home-a`, rewrite в proxy.ts; на сервере его отдаёт usePathname) — это главная.
 */
export const normalizePath = (path: string) => {
    const plain = stripLocale(path.split(/[?#]/)[0] ?? "").replace(/\/+$/, "") || "/";
    return plain === `/${AB_HOME_A_SEGMENT}` ? "/" : plain;
};

/**
 * Ведёт ли внутренняя ссылка `href` на открытую страницу. Язык не учитывается:
 * у ссылок меню он всегда тот же, что у страницы, а `pathname` для русского
 * может прийти и без префикса, и с `/ru` (внутренний rewrite в proxy.ts).
 */
export const isSamePage = (pathname: string, href: string): boolean => {
    if (!href.startsWith("/") || href.startsWith("//")) return false;
    return normalizePath(pathname) === normalizePath(href);
};
