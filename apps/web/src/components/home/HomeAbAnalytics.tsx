"use client";

import { useEffect } from "react";

import { reachGoalThen, sendVisitParams } from "@/components/analytics/YandexMetrika";
import type { HomeVariant } from "@/lib/abHome";

/** Телефон — как в вёрстке (down-md: до 768 px); по нему же в отчёте можно сверить категорию устройства Метрики */
const PHONE_QUERY = "(max-width: 768px)";

/**
 * Метрика A/B-теста главной (lib/abHome.ts): при открытии — параметры визита и посетителя
 * `{ abHome, abHomeScreen }`, затем цели по действиям на главной:
 * - `home_search_submit` — отправили поиск первого экрана (форма `data-home-search`; поиск
 *   на компьютере и в варианте A — `HomeSearch` с `goal`);
 * - `home_collection_click` — нажали подборку или плитку направления (`data-home-collection`
 *   с названием).
 * Вариант берётся из маршрута страницы (то, что человек видит), а не из cookie.
 * Без счётчика (стенды, разработка) ничего не отправляется и переходы не задерживаются.
 */
export function HomeAbAnalytics({ variant }: { variant: HomeVariant }) {
    useEffect(() => {
        const screen = window.matchMedia?.(PHONE_QUERY).matches ? "phone" : "wide";
        sendVisitParams({ abHome: variant, abHomeScreen: screen });

        const onClick = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-home-collection]");
            if (!link || link.target === "_blank") return;
            event.preventDefault();
            reachGoalThen("home_collection_click", { abHome: variant, collection: link.dataset.homeCollection }, () => window.location.assign(link.href));
        };
        const onSubmit = (event: SubmitEvent) => {
            const form = event.target as HTMLFormElement | null;
            if (event.defaultPrevented || !form?.matches?.("form[data-home-search]")) return;
            event.preventDefault();
            const query = String(new FormData(form).get("search") ?? "").trim();
            reachGoalThen("home_search_submit", { abHome: variant, place: "hero", query: query ? "text" : "empty" }, () => form.submit());
        };
        document.addEventListener("click", onClick);
        document.addEventListener("submit", onSubmit);
        return () => {
            document.removeEventListener("click", onClick);
            document.removeEventListener("submit", onSubmit);
        };
    }, [variant]);
    return null;
}
