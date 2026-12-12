"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";

import type { Locale } from "@/i18n/config";
import { localePrefix } from "@/i18n/config";
import { API_URL } from "@/lib/browserApi";
import { keepReturn, returnAfterAuth, saveSession, type TokenResponse } from "@/lib/authSession";
import { afterAuthTarget, goAfterAuth } from "@/lib/socialLogin";
import type { OAuthProvider } from "@/lib/yandexId";
import type { TestMailLabels } from "@/lib/testMail";

import { AuthInput } from "./AuthInput";
import { AuthToast } from "./AuthToast";
import { VkIdButton } from "./VkIdButton";
import { YandexIdButton } from "./YandexIdButton";
import { useHydrated } from "@/components/ui/useHydrated";
import { TestMailNote } from "@/components/layout/TestMailNote";

export interface SignInLabels {
    password: string;
    submit: string;
    remember: string;
    forgot: string;
    notRegistered: string;
    signUp: string;
    deleted: string;
    /** Ответы API → тексты для человека (как errorMessages старого фронта) */
    errors: Record<string, string>;
    /** Кнопка «Войти с Яндекс ID» */
    yandex?: { label: string; unavailable: string };
    /** Подсказка «письмо придёт в бот клуба» — только на стейдже (testMailLabels), иначе null */
    mailNote?: TestMailLabels | null;
}

/** Текст ошибки из ответа API (getErrorText старого фронта) */
export const apiErrorText = (body: unknown): string => {
    if (!body || typeof body !== "object") return "";
    const data = body as Record<string, unknown>;
    if (typeof data.detail === "string") return data.detail;
    if (typeof data.title === "string") return data.title;
    if (Array.isArray(data.errors) && data.errors.length > 0) return data.errors.join(". ");
    if (typeof data.error === "string") return data.error;
    if (typeof data.message === "string") return data.message;
    return "";
};

/**
 * Вход по почте и паролю (AuthByEmail старого фронта), через VK ID и Яндекс ID.
 * После входа — туда, откуда пришли (?next=&nextId=), иначе в профиль.
 * Почта не подтверждена — письмо с подтверждением уходит ещё раз.
 */
export function SignInForm({ locale, resetHref, signUpHref, signInHref, profileHref, labels, yandexHint, admin = false }: {
    locale: Locale;
    /** Эта страница входа — сюда «Вернуться ко входу» после ошибки Яндекс ID */
    signInHref?: string;
    /** Включён ли Яндекс ID (при рендере страницы, lib/oauthProvidersServer) */
    yandexHint?: OAuthProvider | null;
    resetHref: string;
    signUpHref: string;
    profileHref: string;
    labels: SignInLabels;
    /** Вход в админку: без VK ID и регистрации — администраторы входят по почте и паролю */
    admin?: boolean;
}) {
    // Поля неконтролируемые, значения берутся из них при отправке: введённое до
    // загрузки скриптов (медленная сеть) не стирается гидратацией, а нажатие во
    // время гидратации не отправит пустые строки из состояния (GS-335, 26.11)
    const emailRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);
    const [remember, setRemember] = useState(false);
    const [busy, setBusy] = useState(false);
    // До гидратации кнопка выключена: иначе браузер сам отправит форму GET на /signin? и всё введённое пропадёт
    const ready = useHydrated();
    const [error, setError] = useState<string | null>(null);
    // Почта не подтверждена — письмо ушло ещё раз: на стейдже подсказка, где его искать
    const [unverified, setUnverified] = useState(false);

    // Вакансия, с которой пришли, — и на регистрацию (ссылка ниже), и после входа через VK
    useEffect(() => {
        returnAfterAuth(localePrefix(locale));
    }, [locale]);
    const done = useCallback(() => goAfterAuth(afterAuthTarget(locale, profileHref)), [locale, profileHref]);
    const showError = useCallback((text: string) => setError(labels.errors[text] ?? text), [labels.errors]);

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const email = emailRef.current?.value ?? "";
        const password = passwordRef.current?.value ?? "";
        setBusy(true);
        try {
            const response = await fetch(`${API_URL}/api/v1/token`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, isRememberMe: remember }),
            });
            const body = await response.json().catch(() => null) as (TokenResponse & { type?: string }) | null;
            if (response.ok && body?.accessToken) {
                saveSession(body, email);
                done();
                return;
            }
            setUnverified(body?.type === "email_not_verified");
            if (body?.type === "email_not_verified") {
                await fetch(`${API_URL}/api/v1/email-verifications/resend`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email }),
                }).catch(() => undefined);
            }
            showError(apiErrorText(body) || "Ошибка авторизации");
            if (passwordRef.current) passwordRef.current.value = "";
        } catch {
            showError("Ошибка авторизации");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex w-full flex-col items-center">
            <AuthToast text={error} onClose={() => setError(null)} />
            <form onSubmit={submit} method="post" className="relative flex w-full max-w-[400px] flex-col">
                <AuthInput label="E-mail" type="email" autoComplete="email" inputRef={emailRef} />
                <AuthInput label={labels.password} type="password" autoComplete="current-password" inputRef={passwordRef} />
                <button
                    type="submit"
                    disabled={busy || !ready}
                    className="flex cursor-pointer items-center justify-center rounded-[10px] border border-primary bg-primary px-[100px] py-3 text-center text-[16px] leading-[120%] text-white transition-all duration-300 hover:bg-white hover:text-primary disabled:cursor-default disabled:opacity-70 disabled:hover:bg-primary disabled:hover:text-white down-lg:w-full down-lg:px-[15px]"
                >
                    {labels.submit}
                </button>
                <div className="mt-[25px] mb-[65px] flex w-full items-center justify-between">
                    <label className="flex cursor-pointer items-center">
                        <input
                            type="checkbox"
                            checked={remember}
                            onChange={(event) => setRemember(event.target.checked)}
                            className="relative my-[3px] mr-[3px] ml-1 h-[22px] w-[22px] cursor-pointer appearance-none rounded-[2px] border border-[#82949F] outline-none checked:bg-[url(/web/icons/auth/check.svg)] checked:bg-center checked:bg-no-repeat"
                        />
                        <span className="ml-2.5 leading-[138%] text-[#0e1d27] opacity-50">{labels.remember}</span>
                    </label>
                    <a href={resetHref} className="leading-[138%] text-[#0e1d27] opacity-50">{labels.forgot}</a>
                </div>
            </form>
            {unverified && <TestMailNote labels={labels.mailNote} className="mb-10 max-w-[400px]" />}
            {!admin && (
                <>
                    <VkIdButton locale={locale} page="signin" onSuccess={done} onError={showError} deletedText={labels.deleted} />
                    {labels.yandex && signInHref && (
                        <YandexIdButton
                            hint={yandexHint}
                            locale={locale}
                            label={labels.yandex.label}
                            unavailable={labels.yandex.unavailable}
                            returnTo={() => afterAuthTarget(locale, profileHref)}
                            backTo={signInHref}
                            onError={setError}
                        />
                    )}
                    <div className="text-center leading-[138%] text-ink-secondary">
                        {labels.notRegistered}{" "}
                        <a href={signUpHref} onClick={(event) => keepReturn(event, signUpHref)} className="font-semibold text-primary">{labels.signUp}</a>
                    </div>
                </>
            )}
        </div>
    );
}
