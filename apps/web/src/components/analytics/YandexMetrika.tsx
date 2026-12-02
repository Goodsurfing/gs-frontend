"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { Suspense, useEffect, useRef } from "react";
import { readHomeVariantCookie } from "@/lib/abHome";
import { storageGet, storageSet } from "@/lib/safeStorage";

declare global {
    interface Window {
        ym?: (id: number, method: string, ...args: unknown[]) => void;
    }
}

/** Счётчик старого фронта (index.html в корне); задаётся только для прода. */
const COUNTER_ID = Number(process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID) || 0;

/**
 * Цели воронки — те же идентификаторы, что у старого фронта
 * (src/shared/lib/analytics/trackGoal.ts) и в кабинете Метрики.
 */
export type MetrikaGoal =
    | "signup"
    | "email_confirmed"
    | "vacancy_view"
    | "application_sent"
    | "application_accepted"
    | "application_rejected"
    | "checkout_start"
    | "membership_paid"
    | "donation_start"
    | "donation_paid"
    | "vacancy_published"
    | "vk_email_requested"
    /** Первое открытие сайта с экрана «Домой» (components/pwa/PwaInstalledGoal.tsx) */
    | "pwa_installed"
    /**
     * JS-события контекстолога (01.12.2026), идентификаторы — ровно как в
     * кабинете Метрики, с опечатками: клик «Стать организатором» / «Стать
     * волонтёром», регистрация по почте и через VK по роли (lib/signupIntent.ts)
     * и оплата членства.
     */
    | "behosty"
    | "ragistrationy"
    | "vkontakty"
    | "bebolontuer"
    | "registratione"
    | "vkontaktee"
    | "Chlenstvo"
    /**
     * A/B-тест главной (lib/abHome.ts, 02.12.2026): отправили поиск с главной и нажали подборку
     * или плитку направления (параметр collection — название). Цели в кабинете Метрики заводит
     * владелец; до этого события видны в «Параметрах визитов».
     */
    | "home_search_submit"
    | "home_collection_click";

/** Цель с параметрами — для отправки нескольких перед переходом (reachGoalsThen) */
export type GoalCall = { goal: MetrikaGoal; params?: Record<string, unknown> };

/**
 * Вызовы до того, как выполнился скрипт счётчика. Он подключается после
 * гидратации (afterInteractive), а цели «при открытии страницы»
 * (vacancy_view, donation_paid, email_confirmed) отправляются из useEffect
 * раньше — без очереди при прямом заходе они терялись. Скрипт сам создаёт
 * очередь window.ym сразу после init, туда их и переносим (flushPendingGoals).
 */
const pending: unknown[][] = [];

function send(...args: unknown[]) {
    if (window.ym) window.ym(COUNTER_ID, ...(args as [string, ...unknown[]]));
    else pending.push(args);
}

/** Отправить накопленные цели, когда счётчик появился (порядок: init, затем цели) */
export function flushPendingGoals() {
    if (!window.ym) return false;
    while (pending.length) {
        const args = pending.shift() as [string, ...unknown[]];
        try {
            window.ym(COUNTER_ID, ...args);
        } catch {
            // Аналитика не должна ломать интерфейс
        }
    }
    return true;
}

/**
 * Вариант A/B-теста главной (метка gs_ab_home) в параметры цели — чтобы любую цель
 * (vacancy_view, application_sent, signup, membership_paid…) можно было разделить по вариантам.
 * Без метки (робот, тест выключен, cookie запрещены) параметры не меняются.
 */
export function withAbHome(params?: Record<string, unknown>, cookie: string | undefined = documentCookie()): Record<string, unknown> | undefined {
    const variant = readHomeVariantCookie(cookie);
    if (!variant || (params && "abHome" in params)) return params;
    return { ...params, abHome: variant };
}

function documentCookie(): string | undefined {
    try {
        return typeof document === "undefined" ? undefined : document.cookie;
    } catch {
        return undefined;
    }
}

/**
 * Параметры визита и посетителя (`params`, `userParams`) — для A/B-теста главной: по ним
 * в отчётах Метрики визиты делятся на варианты (components/home/HomeAbAnalytics.tsx).
 */
export function sendVisitParams(params: Record<string, unknown>) {
    if (!COUNTER_ID) return;
    try {
        send("params", params);
        send("userParams", params);
    } catch {
        // Аналитика не должна ломать интерфейс
    }
}

/** Цель Метрики (reachGoal старого фронта); без счётчика — ничего, ошибки аналитики не ломают страницу */
export function reachGoal(goal: MetrikaGoal, params?: Record<string, unknown>) {
    if (!COUNTER_ID) return;
    try {
        send("reachGoal", goal, withAbHome(params));
    } catch {
        // Аналитика не должна ломать интерфейс
    }
}

/**
 * Счётчик загружен (tag.js выполнился и создал yaCounter…). Сам window.ym
 * появляется раньше — это заглушка-очередь из кода вставки: вызовы в ней
 * ждут скрипт и при уходе со страницы пропадают.
 */
function counterReady(): boolean {
    return Boolean((window as unknown as Record<string, unknown>)[`yaCounter${COUNTER_ID}`]);
}

/**
 * Цель, затем переход со страницы: без ожидания запрос Метрики обрывается
 * при уходе. Ждём ответа счётчика, но не дольше секунды; без счётчика —
 * сразу дальше. Если скрипт счётчика ещё грузится (вход сразу после
 * возврата из VK), ждём его до 2,5 с всего, затем переход в любом случае.
 * Признак загрузки — yaCounter…, а не window.ym: заглушка ym есть сразу, и
 * с ней цель уходила в очередь, а переход через секунду её терял
 * (GS-301: на проде за неделю 11 целей «регистрация» через VK на ~50 новых
 * аккаунтов VK, у регистрации по почте — без потерь).
 */
/** Сколько ждать незагруженный счётчик перед переходом */
const WAIT_FOR_SCRIPT_MS = 2500;

export function reachGoalThen(goal: MetrikaGoal, params: Record<string, unknown> | undefined, next: () => void) {
    reachGoalsThen([{ goal, params }], next);
}

/**
 * Несколько целей, затем переход: как reachGoalThen, переход — когда счётчик
 * ответил на все (или по тем же срокам ожидания). Например, регистрация:
 * «signup» и цель роли (lib/signupIntent.ts).
 */
export function reachGoalsThen(goals: GoalCall[], next: () => void) {
    if (!COUNTER_ID || goals.length === 0) {
        next();
        return;
    }
    let done = false;
    let waiting = goals.length;
    const leave = () => {
        if (done) return;
        done = true;
        next();
    };
    const answered = () => {
        waiting -= 1;
        if (waiting <= 0) leave();
    };
    const fire = () => {
        for (const { goal, params } of goals) {
            let called = false;
            const once = () => {
                if (called) return;
                called = true;
                answered();
            };
            try {
                window.ym?.(COUNTER_ID, "reachGoal", goal, withAbHome(params), once);
            } catch {
                once();
            }
        }
    };
    if (window.ym) {
        // Заглушка сама передаст цели (и вызовет колбэки) скрипту, когда он загрузится
        window.setTimeout(leave, counterReady() ? 1000 : WAIT_FOR_SCRIPT_MS);
        fire();
        return;
    }
    window.setTimeout(leave, WAIT_FOR_SCRIPT_MS);
    const timer = window.setInterval(() => {
        if (done) window.clearInterval(timer);
        else if (window.ym) {
            window.clearInterval(timer);
            fire();
        }
    }, 50);
}

/**
 * Цель один раз на ключ за сессию браузера (trackGoalOnce старого фронта) —
 * для страниц успеха, которые можно обновить или открыть по ссылке ещё раз.
 */
export function reachGoalOnce(goal: MetrikaGoal, key: string, params?: Record<string, unknown>) {
    const storageKey = `gs_goal_${goal}_${key}`;
    try {
        if (storageGet(storageKey, "session")) return;
        storageSet(storageKey, "1", "session");
    } catch {
        // Без sessionStorage — просто отправляем
    }
    reachGoal(goal, params);
}

/**
 * Оплата членства подтверждена: «membership_paid» и JS-событие «Chlenstvo»
 * контекстолога — по разу на платёж (обновление страницы успеха не считается).
 */
export function reachMembershipPaid(paymentId: string) {
    reachGoalOnce("membership_paid", paymentId);
    reachGoalOnce("Chlenstvo", paymentId);
}

/** Цель при открытии страницы — для серверных страниц успеха */
export function GoalOnce({ goal, goalKey }: { goal: MetrikaGoal; goalKey: string }) {
    useEffect(() => {
        reachGoalOnce(goal, goalKey);
    }, [goal, goalKey]);
    return null;
}

/** Ждёт скрипт счётчика (до 15 с) и отправляет цели, накопленные до него */
function FlushPendingGoals() {
    useEffect(() => {
        if (flushPendingGoals()) return;
        const started = Date.now();
        const timer = window.setInterval(() => {
            if (flushPendingGoals() || Date.now() - started > 15_000) window.clearInterval(timer);
        }, 100);
        return () => window.clearInterval(timer);
    }, []);
    return null;
}

/**
 * Параметры адреса, которые не делают новую страницу: выбор вакансии на карте
 * (offerId) только подсвечивает карточку. Без этого каждый клик по карте был
 * «просмотром» — ~800 лишних в день, глубина просмотра выросла втрое (04.11.2026).
 */
const NOT_A_PAGE = ["offerId"];

/** Адрес для сравнения «та же страница или нет» — без NOT_A_PAGE */
export function pageKey(href: string): string {
    const url = new URL(href);
    for (const name of NOT_A_PAGE) url.searchParams.delete(name);
    url.hash = "";
    return url.toString();
}

/** Просмотр при переходах внутри приложения (первый засчитывает init). */
function PageHits() {
    const pathname = usePathname();
    const search = useSearchParams().toString();
    const previous = useRef<{ key: string; url: string } | null>(null);

    useEffect(() => {
        const url = window.location.href;
        const key = pageKey(url);
        if (previous.current !== null && previous.current.key !== key) {
            window.ym?.(COUNTER_ID, "hit", url, { referer: previous.current.url });
        }
        if (previous.current === null || previous.current.key !== key) previous.current = { key, url };
    }, [pathname, search]);

    return null;
}

/**
 * Яндекс.Метрика с теми же настройками, что в старом фронте (вебвизор, карта
 * кликов, ecommerce). Без NEXT_PUBLIC_YANDEX_METRIKA_ID ничего не грузится —
 * стенды и локальная разработка не портят статистику прода.
 */
export function YandexMetrika() {
    if (!COUNTER_ID) return null;

    return (
        <>
            <Script id="yandex-metrika" strategy="afterInteractive">
                {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js','ym');
ym(${COUNTER_ID},'init',{webvisor:true,clickmap:true,ecommerce:"dataLayer",referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});`}
            </Script>
            <noscript>
                <div>
                    {/* eslint-disable-next-line @next/next/no-img-element -- пиксель Метрики без JS */}
                    <img loading="eager" src={`https://mc.yandex.ru/watch/${COUNTER_ID}`} style={{ position: "absolute", left: "-9999px" }} alt="" />
                </div>
            </noscript>
            <FlushPendingGoals />
            <Suspense fallback={null}>
                <PageHits />
            </Suspense>
        </>
    );
}
