"use client";

import type { components } from "@goodsurfing/api";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { Locale } from "@/i18n/config";
import { clearAllApplyDrafts } from "@/lib/applyDraft";
import { API_URL, browserApi } from "@/lib/browserApi";
import { rememberSignedIn } from "@/components/layout/header/signedInHint";
import { forgetReferral, storedReferral } from "@/lib/referral";
import { forgetPush } from "@/lib/webPush";

import { clearLegacySession, legacyAccessToken, legacyRefreshToken } from "./legacySession";

type Profile = components["schemas"]["ElementResult7"];
type Membership = components["schemas"]["CurrentMembershipResult"];

export interface Session {
    /** unknown — ещё не проверяли (серверный рендер и первый кадр) */
    status: "unknown" | "guest" | "user";
    profile: Profile | null;
    unreadMessages: number;
    memberships: Membership[];
    /** Членства уже загружены (false — профиль есть, а членства ещё в пути или запрос не удался) */
    membershipsLoaded?: boolean;
    /** Токен входа старого SPA (переходный период); при входе по cookie — undefined */
    token?: string;
    logout: () => Promise<void>;
    saveLocale: (locale: Locale) => void;
    /** Профиль после сохранения (фото, имя) — чтобы шапка обновилась без перезагрузки */
    updateProfile: (profile: Profile) => void;
    /** Перезапросить счётчик непрочитанных в шапке (пришло сообщение, чат прочитан) */
    refreshUnread: () => void;
}

type SessionState = Omit<Session, "logout" | "saveLocale" | "updateProfile" | "refreshUnread">;

const GUEST: SessionState = { status: "guest", profile: null, unreadMessages: 0, memberships: [] };

const SessionContext = createContext<Session | null>(null);

// Недоступный API не должен держать запрос вечно: через 10 с считаем гостем
const timeout = () => ({ signal: AbortSignal.timeout(10_000) });

/**
 * Кто вошёл — проверяется в браузере, а не на сервере: публичные страницы
 * остаются статическими (ISR) и одинаковыми для всех, а блок пользователя в
 * шапке дорисовывается после загрузки. Так же было в старом SPA.
 */
/** Как часто обновлять счётчик непрочитанных в шапке, пока вкладка открыта */
const UNREAD_REFRESH_MS = 60_000;

export function SessionProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<SessionState>({ ...GUEST, status: "unknown" });
    const [token, setToken] = useState<string | undefined>();

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            // Сначала cookie; если её нет — вход из старого SPA (переходный период)
            let auth: string | undefined;
            let profile = (await browserApi().GET("/api/v1/profile", timeout()).catch(() => null))?.data;
            const fallback = legacyAccessToken();
            if (!profile && fallback) {
                profile = (await browserApi(fallback).GET("/api/v1/profile", timeout()).catch(() => null))?.data;
                if (profile) auth = fallback;
            }
            if (cancelled) return;
            if (!profile) {
                setState(GUEST);
                return;
            }
            setToken(auth);
            setState({ status: "user", profile, unreadMessages: 0, memberships: [], membershipsLoaded: false });

            const api = browserApi(auth);
            // Пришёл по ссылке «Пригласи друга» и вошёл — засчитать один раз (сервер сам
            // отсеет старые аккаунты и своё приглашение)
            const referral = storedReferral();
            if (referral) {
                void api.POST("/api/v1/referral/claim", { body: { code: referral }, ...timeout() })
                    .then(({ response }) => { if (response.status < 500) forgetReferral(); })
                    .catch(() => undefined);
            }
            const [unread, memberships] = await Promise.all([
                api.GET("/api/v1/personal/unread-messages", timeout()).catch(() => null),
                api.GET("/api/v1/membership/current-all", timeout()).catch(() => null),
            ]);
            if (cancelled) return;
            const count = (unread?.data as { unreadMessagesCount?: unknown } | undefined)?.unreadMessagesCount;
            setState((prev) => ({
                ...prev,
                unreadMessages: typeof count === "number" ? count : 0,
                memberships: Array.isArray(memberships?.data) ? memberships.data : [],
                membershipsLoaded: Array.isArray(memberships?.data),
            }));
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, []);

    // Отметка для мобильной шапки: в следующий раз до загрузки профиля — место под аватар, а не под «Войти»
    useEffect(() => {
        if (state.status !== "unknown") rememberSignedIn(state.status === "user");
    }, [state.status]);

    // Счётчик непрочитанных в шапке: раньше брался один раз при входе, и новое сообщение
    // было видно только после перезагрузки (тестировщик, 07.11.2026). Теперь — раз в минуту,
    // пока вкладка на экране, сразу при возвращении на вкладку и по сигналу страницы
    // сообщений (пришло сообщение, чат прочитан). Ответ — одно число.
    const userSignedIn = state.status === "user";
    const refreshUnread = useCallback(() => {
        if (!userSignedIn || document.visibilityState !== "visible") return;
        void browserApi(token).GET("/api/v1/personal/unread-messages", timeout())
            .then(({ data }) => {
                const count = (data as { unreadMessagesCount?: unknown } | undefined)?.unreadMessagesCount;
                if (typeof count !== "number") return;
                setState((prev) => (prev.status === "user" && prev.unreadMessages !== count ? { ...prev, unreadMessages: count } : prev));
            })
            .catch(() => undefined);
    }, [userSignedIn, token]);
    useEffect(() => {
        if (!userSignedIn) return;
        const timer = window.setInterval(refreshUnread, UNREAD_REFRESH_MS);
        document.addEventListener("visibilitychange", refreshUnread);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", refreshUnread);
        };
    }, [userSignedIn, refreshUnread]);

    const logout = useCallback(async () => {
        // Пока вход ещё действует: этот браузер перестаёт получать пуши вышедшего
        await forgetPush(token);
        const refresh = legacyRefreshToken();
        await fetch(`${API_URL}/api/v1/token/logout`, {
            method: "POST",
            credentials: "include",
            keepalive: true,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(refresh ? { refresh_token: refresh } : {}),
        }).catch(() => undefined);
        clearLegacySession();
        // Черновики откликов вышедшего не должны остаться в браузере (GS-341)
        clearAllApplyDrafts();
        setState(GUEST);
    }, [token]);

    // Язык писем и интерфейса — в профиль; переход на другой язык не ждёт ответа
    const saveLocale = useCallback((locale: Locale) => {
        if (state.status !== "user") return;
        void browserApi(token).PATCH("/api/v1/profile/locale", { body: { locale }, keepalive: true }).catch(() => undefined);
    }, [state.status, token]);

    const updateProfile = useCallback((profile: Profile) => setState((prev) => (prev.status === "user" ? { ...prev, profile } : prev)), []);

    const value = useMemo(() => ({ ...state, token, logout, saveLocale, updateProfile, refreshUnread }), [state, token, logout, saveLocale, updateProfile, refreshUnread]);
    return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Для компонентов, которые бывают и вне каркаса страницы (переключатель языка). */
export const useOptionalSession = (): Session | null => useContext(SessionContext);

export function useSession(): Session {
    const session = useContext(SessionContext);
    if (!session) throw new Error("useSession вне SessionProvider");
    return session;
}

/** Активное членство категории (REGULAR — обычное, INTERNATIONAL — клуб). */
export const activeMembership = (memberships: Membership[], category: "REGULAR" | "INTERNATIONAL") => memberships
    .find((item) => item.isActive && (item.tariff as { category?: string } | null | undefined)?.category === category);
