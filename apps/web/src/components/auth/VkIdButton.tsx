"use client";

import { useEffect, useRef } from "react";

import type { Locale } from "@/i18n/config";
import { API_URL } from "@/lib/browserApi";
import { completeSocialLogin, type SocialLoginResponse } from "@/lib/socialLogin";
import { muteVkStatsErrors } from "@/lib/vkStatsGuard";

import { storageGet, storageRemove, storageSet } from "@/lib/safeStorage";
import { readVkCallback, shouldExchange, stripVkCallback } from "@/lib/vkCallback";

const CLIENT_ID = Number(process.env.NEXT_PUBLIC_VKID_CLIENT_ID || "54505769");

const randomString = (length: number) => {
    const bytes = crypto.getRandomValues(new Uint8Array(length));
    return Array.from(bytes, (byte) => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[byte % 62]).join("");
};

/**
 * Вход через VK ID (AuthByVk старого фронта): кнопка One Tap; VK
 * возвращает на эту же страницу с ?code=&device_id=&type=code_v2, код
 * меняется на токен VK и затем на вход Гудсёрфинга (/api/v1/vk/…).
 * Адрес возврата — тот же, что у старого фронта (`/{язык}/signin|signup`):
 * он зарегистрирован в приложении VK.
 *
 * Повторный обмен кода и обмен без своего verifier давали ~10 % ошибок входа
 * (подробности — lib/vkCallback.ts): параметры VK сразу убираются из адреса,
 * код обменивается один раз, verifier живёт до следующего входа (не удаляется
 * после удачного — второй возврат VK с ним же тоже проходит).
 */
export function VkIdButton({ locale, page, onSuccess, onError, deletedText }: {
    locale: Locale;
    page: "signin" | "signup";
    onSuccess: () => void;
    onError: (message: string) => void;
    deletedText: string;
}) {
    const container = useRef<HTMLDivElement>(null);
    const tried = useRef(false);

    useEffect(() => {
        if (tried.current) return;
        tried.current = true;
        const redirectUrl = `${window.location.origin}/${locale}/${page}`;
        // Ошибки SDK и сети VK (блокировщики, нет связи) не должны ломать страницу — кнопки VK просто не будет
        void (async () => {
            muteVkStatsErrors();
            // Возврат VK — запомнить и сразу убрать из адреса: «Назад», перезагрузка
            // и повторная отрисовка страницы не должны обменивать код второй раз
            const callback = readVkCallback(window.location.search);
            const clean = stripVkCallback(window.location.href);
            if (clean) window.history.replaceState(window.history.state, "", clean);
            // verifier, с которым начинали вход, — до создания нового
            const startedVerifier = storageGet("vk_code_verifier");
            const VKID = await import("@vkid/sdk");
            let verifier = startedVerifier;
            if (!verifier) {
                verifier = randomString(64);
                storageSet("vk_code_verifier", verifier);
            }
            VKID.Config.init({ app: CLIENT_ID, redirectUrl, scope: "email", codeVerifier: verifier, state: randomString(32) });
            const render = () => {
                if (!container.current) return;
                container.current.innerHTML = "";
                const lang = { ru: VKID.Languages.RUS, en: VKID.Languages.ENG, es: VKID.Languages.SPA }[locale];
                new VKID.OneTap().render({ container: container.current, contentId: VKID.OneTapContentId.SIGN_IN, lang });
            };
            if (!shouldExchange(callback, startedVerifier, storageGet("vk_used_code", "session"))) {
                render();
                return;
            }
            storageSet("vk_used_code", callback.code, "session");
            try {
                const vkResponse = await fetch(`${API_URL}/api/v1/vk/access-token`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ code: callback.code, deviceId: callback.deviceId, codeVerifier: startedVerifier, redirectUri: redirectUrl }),
                });
                const vk = vkResponse.ok ? await vkResponse.json() as { accessToken?: string } : null;
                // VK не принял код (истёк, уже обменян) — просто кнопка заново; без токена VK
                // jwt-token ответил бы 401, а это значит «аккаунт удалён», не наш случай
                if (!vk?.accessToken) {
                    render();
                    return;
                }
                const response = await fetch(`${API_URL}/api/v1/vk/jwt-token`, {
                    credentials: "include",
                    headers: { Authorization: `Bearer ${vk.accessToken}` },
                });
                if (response.status === 401) {
                    storageRemove("vk_code_verifier");
                    onError(deletedText);
                    render();
                    return;
                }
                const data = await response.json() as SocialLoginResponse;
                if (!data?.accessToken) {
                    render();
                    return;
                }
                // Сохранение входа и цель «регистрация» при isNew (раньше VK, ~40 % регистраций, в Метрике не считался) — общие с Яндекс ID
                completeSocialLogin(data, "vk", onSuccess);
            } catch {
                render();
            }
        })().catch(() => undefined);
    }, [locale, page, onSuccess, onError, deletedText]);

    return <div className="w-full max-w-[400px] pb-[30px]"><div ref={container} /></div>;
}
