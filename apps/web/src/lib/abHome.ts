/**
 * A/B-тест главной на телефонах (решение владельца 02.12.2026: «сделай а/б и проверь»).
 *
 * - **A** — прежний первый экран (до GS-292): слайдер с большим заголовком и кнопкой
 *   «Присоединиться», под ним заголовок, поиск и плитки направлений.
 * - **B** — первый экран GS-292 (`components/home/PhoneHero.tsx`): поиск «Куда хотите
 *   поехать?» и подборки на первом экране.
 *
 * Шире 768 px оба варианта одинаковые. Делит `src/proxy.ts` до кэша: метка-cookie
 * `gs_ab_home` (a|b, 50/50, 30 дней) и rewrite на маршрут варианта — `[locale]/page.tsx`
 * (B) или `[locale]/ab-home-a/page.tsx` (A). У каждого маршрута свой кэш (ISR), поэтому
 * вариант не «просачивается» через кэш и страница не мигает.
 *
 * Роботы, мониторинг и прогрев кэша метку не получают и всегда видят B (канонический
 * адрес один — `/`, основной текст у вариантов одинаковый).
 */

export type HomeVariant = "a" | "b";

export const AB_HOME_COOKIE = "gs_ab_home";
/** `?ab_home=a|b` — посмотреть вариант (ставит метку), `?ab_home=off` — сбросить метку */
export const AB_HOME_PARAM = "ab_home";
/** 30 дней */
export const AB_HOME_MAX_AGE = 30 * 24 * 60 * 60;
/** Внутренний маршрут варианта A (`app/[locale]/ab-home-a`); снаружи по этому адресу — 404 */
export const AB_HOME_A_SEGMENT = "ab-home-a";
/** Что видят все, когда разводка выключена (`AB_HOME=off`), роботы и мониторинг */
export const AB_HOME_DEFAULT_VARIANT: HomeVariant = "b";

/**
 * Разводка включена, пока переменная окружения сервера `AB_HOME` не равна `off`
 * (читается при каждом запросе — достаточно перезапустить контейнер, без пересборки).
 */
export function abHomeEnabled(value: string | undefined = process.env.AB_HOME): boolean {
    return (value ?? "").trim().toLowerCase() !== "off";
}

export const isHomeVariant = (value: unknown): value is HomeVariant => value === "a" || value === "b";

/** Главная любого языка: `/`, `/en`, `/es` (и с «/» в конце) */
export function isHomePath(pathname: string): boolean {
    return /^\/((en|es)\/?)?$/.test(pathname);
}

/** Внутренний адрес варианта A, открытый напрямую (`/ab-home-a`, `/en/ab-home-a/`) — снаружи 404 */
export function isAbHomeInternalPath(pathname: string): boolean {
    return new RegExp(`^(/(ru|en|es))?/${AB_HOME_A_SEGMENT}/?$`).test(pathname);
}

/**
 * Не человек в браузере: поисковые и прочие роботы, превью ссылок в мессенджерах,
 * проверки доступности, HTTP-библиотеки, безголовые браузеры и прогрев кэша после
 * выкатки (`gs-cache-warmup`). Пустой User-Agent — тоже не человек.
 * Телефоны Cubot — не роботы, хотя в названии «bot» (как в lib/robotFilter.ts).
 */
const NOT_HUMAN_UA = new RegExp(
    [
        "bot\\b", "bot/", "bot;", "crawl", "externalhit", "spider", "slurp", "archiver", "compatible; Yandex", "Mediapartners", "AdsBot",
        "Google-InspectionTool", "Google-PageRenderer", "Lighthouse", "PageSpeed", "HeadlessChrome", "PhantomJS",
        "WhatsApp", "TelegramBot", "vkShare", "Slackbot", "Discordbot", "SkypeUriPreview", "redditbot",
        "uptime", "monitor", "pingdom", "statuscake", "healthcheck", "check_http", "Bugsink", "gs-cache-warmup",
        "curl/", "Wget", "python-requests", "python-urllib", "aiohttp", "httpx", "Go-http-client", "okhttp", "node-fetch", "undici",
        "axios", "Java/", "libwww", "Scrapy", "Apache-HttpClient", "PostmanRuntime", "HeadlessShell",
    ].join("|"),
    "i",
);

export function isNotHumanUserAgent(userAgent: string | null | undefined): boolean {
    const ua = (userAgent ?? "").replace(/cubot/gi, "").trim();
    if (!ua) return true;
    return NOT_HUMAN_UA.test(ua);
}

/** 50/50 по криптографически случайному байту */
export function randomHomeVariant(random: () => number = cryptoRandom): HomeVariant {
    return random() < 0.5 ? "a" : "b";
}

function cryptoRandom(): number {
    const bytes = new Uint8Array(1);
    crypto.getRandomValues(bytes);
    return (bytes[0] ?? 0) / 256;
}

export interface HomeDecisionInput {
    /** Значение cookie `gs_ab_home` (или undefined) */
    cookie: string | undefined;
    /** Значение `?ab_home=` (или null) */
    param: string | null;
    userAgent: string | null | undefined;
    enabled: boolean;
    random?: () => number;
}

export interface HomeDecision {
    variant: HomeVariant;
    /** Поставить метку с этим вариантом */
    setCookie?: HomeVariant;
    /** Удалить метку (`?ab_home=off`) */
    clearCookie?: boolean;
    /** Убрать `?ab_home=` из адреса редиректом (метка уже в ответе) */
    stripParam?: boolean;
}

/**
 * Какой вариант показать и что сделать с меткой. Порядок:
 * 1. `?ab_home=off` — метку удалить, показать B; адрес не меняем (редирект на `/` без метки
 *    тут же разыграл бы вариант заново), следующий заход на главную разыграет;
 * 2. разводка выключена — B, метку не трогаем;
 * 3. робот / мониторинг — B, без метки;
 * 4. `?ab_home=a|b` — этот вариант и метка с ним;
 * 5. метка a|b — её вариант (срок не продлеваем: 30 дней от первого захода);
 * 6. иначе — случайный 50/50 и метка.
 */
export function decideHomeVariant({ cookie, param, userAgent, enabled, random }: HomeDecisionInput): HomeDecision {
    const forced = param?.trim().toLowerCase();
    if (forced === "off") return { variant: AB_HOME_DEFAULT_VARIANT, clearCookie: true };
    if (!enabled) return param === null ? { variant: AB_HOME_DEFAULT_VARIANT } : { variant: AB_HOME_DEFAULT_VARIANT, stripParam: true };
    if (isNotHumanUserAgent(userAgent)) return { variant: AB_HOME_DEFAULT_VARIANT };
    if (isHomeVariant(forced)) return { variant: forced, setCookie: forced, stripParam: true };
    if (isHomeVariant(cookie)) return { variant: cookie };
    const variant = randomHomeVariant(random);
    return { variant, setCookie: variant };
}

/** Метка из `document.cookie` (в браузере) — для параметров целей Метрики на других страницах */
export function readHomeVariantCookie(cookieHeader: string | undefined): HomeVariant | undefined {
    if (!cookieHeader) return undefined;
    const match = new RegExp(`(?:^|;\\s*)${AB_HOME_COOKIE}=([^;]*)`).exec(cookieHeader);
    const value = match?.[1];
    return isHomeVariant(value) ? value : undefined;
}
