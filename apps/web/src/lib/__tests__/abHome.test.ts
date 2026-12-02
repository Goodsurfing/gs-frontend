import { describe, expect, it } from "vitest";

import {
    AB_HOME_DEFAULT_VARIANT,
    abHomeEnabled,
    decideHomeVariant,
    isAbHomeInternalPath,
    isHomePath,
    isNotHumanUserAgent,
    randomHomeVariant,
    readHomeVariantCookie,
} from "@/lib/abHome";
import { normalizePath } from "@/lib/currentPage";
import { homeRoute } from "@/proxy";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID_YA = "Mozilla/5.0 (Linux; arm_64; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 YaBrowser/25.10.1.90 Mobile Safari/537.36";
const CUBOT = "Mozilla/5.0 (Linux; Android 12; CUBOT X50 Build/SP1A.210812.016) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36";
const DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36";
const YANDEX_APP = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 YandexSearch/154.00 Mobile/15E148 Safari/605.1.15";

const BOTS = [
    "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)",
    "Mozilla/5.0 (compatible; YandexRenderResourcesBot/1.0; +http://yandex.com/bots) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36",
    "Mozilla/5.0 (compatible; YandexMetrika/2.0; +http://yandex.com/bots)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/142.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)",
    "TelegramBot (like TwitterBot)",
    "meta-externalhit/1.1",
    "Mozilla/5.0 (compatible; vkShare; +http://vk.com/dev/Share)",
    "Mozilla/5.0+(compatible; UptimeRobot/2.0; http://www.uptimerobot.com/)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/142.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
    "curl/8.7.1",
    "Wget/1.21.4",
    "python-requests/2.32.3",
    "Python/3.12 aiohttp/3.10.5",
    "python-httpx/0.27.0",
    "Go-http-client/1.1",
    "gs-cache-warmup",
    "",
];

describe("isNotHumanUserAgent — роботы и мониторинг без метки", () => {
    it("браузеры людей, включая приложение Яндекса и телефоны Cubot, — люди", () => {
        for (const ua of [IPHONE, ANDROID_YA, CUBOT, DESKTOP, YANDEX_APP]) expect(isNotHumanUserAgent(ua), ua).toBe(false);
    });

    it("поисковые роботы, превью ссылок, проверки доступности, HTTP-библиотеки, прогрев кэша", () => {
        for (const ua of BOTS) expect(isNotHumanUserAgent(ua), ua).toBe(true);
        expect(isNotHumanUserAgent(null)).toBe(true);
        expect(isNotHumanUserAgent(undefined)).toBe(true);
    });
});

describe("decideHomeVariant", () => {
    const human = { cookie: undefined, param: null, userAgent: IPHONE, enabled: true };

    it("новый человек — случайный вариант и метка с ним", () => {
        expect(decideHomeVariant({ ...human, random: () => 0.1 })).toEqual({ variant: "a", setCookie: "a" });
        expect(decideHomeVariant({ ...human, random: () => 0.9 })).toEqual({ variant: "b", setCookie: "b" });
    });

    it("распределение 50/50 на 100 000 заходов (±1,5 %)", () => {
        let a = 0;
        const total = 100_000;
        for (let i = 0; i < total; i += 1) if (decideHomeVariant(human).variant === "a") a += 1;
        expect(a / total).toBeGreaterThan(0.485);
        expect(a / total).toBeLessThan(0.515);
    });

    it("randomHomeVariant: граница ровно посередине", () => {
        expect(randomHomeVariant(() => 0)).toBe("a");
        expect(randomHomeVariant(() => 0.4999)).toBe("a");
        expect(randomHomeVariant(() => 0.5)).toBe("b");
        expect(randomHomeVariant(() => 0.999)).toBe("b");
    });

    it("залипание: с меткой — её вариант, метку не переставляем (30 дней от первого захода)", () => {
        for (let i = 0; i < 50; i += 1) {
            expect(decideHomeVariant({ ...human, cookie: "a" })).toEqual({ variant: "a" });
            expect(decideHomeVariant({ ...human, cookie: "b" })).toEqual({ variant: "b" });
        }
    });

    it("испорченная метка — разыгрываем заново", () => {
        expect(decideHomeVariant({ ...human, cookie: "c", random: () => 0.2 })).toEqual({ variant: "a", setCookie: "a" });
    });

    it("роботы и мониторинг — всегда B, без метки, даже с меткой или параметром", () => {
        for (const userAgent of BOTS) {
            expect(decideHomeVariant({ ...human, userAgent })).toEqual({ variant: "b" });
            expect(decideHomeVariant({ ...human, userAgent, cookie: "a" })).toEqual({ variant: "b" });
        }
        expect(decideHomeVariant({ ...human, userAgent: BOTS[0], param: "a" })).toEqual({ variant: "b" });
    });

    it("?ab_home=a|b — этот вариант, метка, адрес без параметра", () => {
        expect(decideHomeVariant({ ...human, param: "a", cookie: "b" })).toEqual({ variant: "a", setCookie: "a", stripParam: true });
        expect(decideHomeVariant({ ...human, param: "B" })).toEqual({ variant: "b", setCookie: "b", stripParam: true });
    });

    it("?ab_home=off — метка удаляется, показываем B", () => {
        expect(decideHomeVariant({ ...human, param: "off", cookie: "a" })).toEqual({ variant: "b", clearCookie: true });
    });

    it("непонятный параметр не мешает обычной разводке", () => {
        expect(decideHomeVariant({ ...human, param: "x", cookie: "a" })).toEqual({ variant: "a" });
    });

    it("разводка выключена — все видят вариант по умолчанию (B), метку не ставим", () => {
        expect(AB_HOME_DEFAULT_VARIANT).toBe("b");
        expect(decideHomeVariant({ ...human, enabled: false, random: () => 0.1 })).toEqual({ variant: "b" });
        expect(decideHomeVariant({ ...human, enabled: false, cookie: "a" })).toEqual({ variant: "b" });
        expect(decideHomeVariant({ ...human, enabled: false, param: "a" })).toEqual({ variant: "b", stripParam: true });
    });
});

describe("флаг AB_HOME", () => {
    it("включено по умолчанию, выключает только off", () => {
        expect(abHomeEnabled(undefined)).toBe(true);
        expect(abHomeEnabled("")).toBe(true);
        expect(abHomeEnabled("on")).toBe(true);
        expect(abHomeEnabled("off")).toBe(false);
        expect(abHomeEnabled(" OFF ")).toBe(false);
    });
});

describe("адреса", () => {
    it("главная любого языка", () => {
        for (const path of ["/", "/en", "/es", "/en/", "/es/"]) expect(isHomePath(path), path).toBe(true);
        for (const path of ["/ru", "/offers-map", "/en/blog", "/english", "/ab-home-a"]) expect(isHomePath(path), path).toBe(false);
    });

    it("внутренний адрес варианта A снаружи — 404", () => {
        for (const path of ["/ab-home-a", "/ab-home-a/", "/en/ab-home-a", "/es/ab-home-a", "/ru/ab-home-a"]) expect(isAbHomeInternalPath(path), path).toBe(true);
        for (const path of ["/", "/en", "/ab-home-ab", "/offers/ab-home-a"]) expect(isAbHomeInternalPath(path), path).toBe(false);
    });

    it("маршрут варианта", () => {
        expect(homeRoute("ru", "b")).toBe("/ru");
        expect(homeRoute("ru", "a")).toBe("/ru/ab-home-a");
        expect(homeRoute("en", "a")).toBe("/en/ab-home-a");
        expect(homeRoute("es", "b")).toBe("/es");
    });

    it("меню и переключатель языка считают вариант A главной", () => {
        expect(normalizePath("/ru/ab-home-a")).toBe("/");
        expect(normalizePath("/en/ab-home-a")).toBe("/");
    });
});

describe("readHomeVariantCookie", () => {
    it("читает метку среди других cookie", () => {
        expect(readHomeVariantCookie("a=1; gs_ab_home=a; b=2")).toBe("a");
        expect(readHomeVariantCookie("gs_ab_home=b")).toBe("b");
        expect(readHomeVariantCookie("x_gs_ab_home=a")).toBeUndefined();
        expect(readHomeVariantCookie("gs_ab_home=zzz")).toBeUndefined();
        expect(readHomeVariantCookie(undefined)).toBeUndefined();
    });
});
