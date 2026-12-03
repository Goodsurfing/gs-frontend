"use client";

import { type RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { useSession } from "@/components/session/SessionProvider";
import { mediaUrl } from "@/lib/media";
import { firstChar } from "@/lib/textSlice";

import { displayName } from "./AccountArea";
import type { NavLink } from "./navigation";

/** Инициалы для круга без фото: имя + фамилия, иначе первая буква имени или почты */
export function initials(profile: { firstName?: string | null; lastName?: string | null; email?: string | null }): string {
    const first = firstChar(profile.firstName?.trim() ?? "");
    const last = firstChar(profile.lastName?.trim() ?? "");
    if (first) return `${first}${last}`.toUpperCase();
    return firstChar((profile.email ?? "").trim()).toUpperCase();
}

/** Роль для подписи в шторке: организация важнее (как с «Мои заявки»), без роли — ничего */
export function accountRole(profile: { volunteer?: unknown; hostId?: string | null } | null | undefined): "host" | "volunteer" | null {
    if (profile?.hostId) return "host";
    if (profile?.volunteer) return "volunteer";
    return null;
}

export interface MobileAccountTexts {
    signIn: string;
    /** Подпись кнопки-аватара для чтения с экрана */
    account: string;
    volunteerProfile: string;
    hostProfile: string;
    messagesHref: string;
}

// Кнопка-«пилюля» как на макете: рамка цвета primary. Видимая часть 34 px, касание — 44×44.
// До 340 px вместо слова — значок человека, чтобы не наезжать на логотип
const pill = "flex h-[34px] items-center justify-center rounded-full border-2 border-primary px-3 text-[14px] leading-none font-bold whitespace-nowrap text-primary max-[340px]:w-[34px] max-[340px]:px-0";

function UserIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden className="hidden max-[340px]:block">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1-4.5 4-6 8-6s7 1.5 8 6" />
        </svg>
    );
}

/** «Войти» гостя */
function SignInPill({ label }: { label: string }) {
    return (
        <span className={pill}>
            <span className="max-[340px]:hidden">{label}</span>
            <UserIcon />
        </span>
    );
}

interface MobileAccountProps {
    texts: MobileAccountTexts;
    signIn: NavLink;
    /** Личные пункты — те же, что раньше были внизу бургера; {id} в адресе заменяется на id профиля */
    links: NavLink[];
    exit: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Верх шторки — измеренный низ строки шапки (над шапкой бывают полосы разной высоты) */
    top: number | null;
    buttonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Правая часть мобильной шапки (вариант «А», 02.12.2026): гостю — заметная «Войти»,
 * вошедшему — аватар, по нажатию короткая шторка с личными пунктами. Раньше вход и
 * профиль были только в бургере, и человек не находил, как войти.
 */
export function MobileAccount({ texts, signIn, links, exit, open, onOpenChange, top, buttonRef }: MobileAccountProps) {
    const session = useSession();
    const sheetId = useId();
    const sheetRef = useRef<HTMLDivElement>(null);
    const profile = session.status === "user" ? session.profile : null;

    useEffect(() => {
        if (!open) return undefined;
        const close = (returnFocus: boolean) => {
            onOpenChange(false);
            if (returnFocus) buttonRef.current?.focus();
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") close(true);
        };
        // Касание мимо шторки и мимо аватара (логотип, флаг) закрывает её; под шапкой касание ловит подложка
        const onPointer = (event: PointerEvent) => {
            const target = event.target as Node;
            if (sheetRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
            if ((target as Element).closest?.("[data-account-backdrop]")) return;
            close(false);
        };
        // Табом ушли из шторки — закрываем, как обычное выпадающее меню
        const onFocus = (event: FocusEvent) => {
            const target = event.target as Node;
            if (sheetRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
            close(false);
        };
        window.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("focusin", onFocus);
        return () => {
            window.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("focusin", onFocus);
        };
    }, [open, onOpenChange, buttonRef]);

    // Шторка прижата правым краем к аватару, но не шире видимой части окна: у некоторых страниц
    // на узком телефоне вёрстка шире экрана, и right/inset от окна раскладки уводили её за край
    const [box, setBox] = useState<{ left: number; width: number; height: number } | null>(null);
    useLayoutEffect(() => {
        if (!open) return undefined;
        const place = () => {
            const button = buttonRef.current?.getBoundingClientRect();
            const visible = window.visualViewport?.width ?? window.innerWidth;
            const width = Math.min(280, visible - 16);
            const right = Math.min(button ? button.right : visible - 8, visible - 8);
            // Высота окна — числом, а не 100dvh: старые Яндекс.Браузер и WebView dvh не знают (см. хотфикс меню v0.2.10)
            const height = window.visualViewport?.height ?? window.innerHeight;
            setBox({ left: Math.max(8, Math.round(right - width)), width, height });
        };
        place();
        window.addEventListener("resize", place);
        window.visualViewport?.addEventListener("resize", place);
        return () => {
            window.removeEventListener("resize", place);
            window.visualViewport?.removeEventListener("resize", place);
        };
    }, [open, buttonRef]);

    // Открыли — фокус на первый пункт (клавиатура и чтение с экрана сразу внутри шторки)
    useEffect(() => {
        if (open && top !== null) sheetRef.current?.querySelector<HTMLElement>("a,button")?.focus({ preventScroll: true });
    }, [open, top]);

    const slot = "flex h-11 min-w-11 shrink-0 items-center justify-center";

    if (session.status === "unknown") {
        // Пока профиль грузится (на медленной сети — до гидратации, это десятки секунд):
        // кто уже входил в этом браузере (отметка от встроенного скрипта) — кружок под аватар,
        // остальным — сразу настоящая «Войти», она работает и без скриптов. Ширина та же, что будет
        return (
            <span data-testid="mobile-account-skeleton" className="contents">
                <a href={signIn.href} aria-label={texts.signIn} className={`${slot} no-underline [[data-gs-signed-in]_&]:hidden`}>
                    <SignInPill label={texts.signIn} />
                </a>
                <span aria-hidden className={`${slot} hidden [[data-gs-signed-in]_&]:flex`}>
                    <span className="size-[34px] animate-pulse rounded-full bg-field" />
                </span>
            </span>
        );
    }

    if (!profile) {
        return (
            <a href={signIn.href} aria-label={texts.signIn} className={`${slot} no-underline`}>
                <SignInPill label={texts.signIn} />
            </a>
        );
    }

    const name = displayName(profile);
    const fullName = profile.firstName?.trim() ? [profile.firstName, profile.lastName].filter(Boolean).join(" ") : name;
    const photo = mediaUrl(profile.image, "small");
    const role = accountRole(profile);
    const unread = session.unreadMessages;
    const item = "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] border-0 bg-transparent px-4 text-left text-[16px] font-medium text-ink-secondary no-underline outline-none transition-colors hover:bg-field focus-visible:bg-field";

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                aria-label={unread ? `${texts.account}: ${fullName} (${unread})` : `${texts.account}: ${fullName}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={sheetId}
                onClick={() => onOpenChange(!open)}
                className={`${slot} relative cursor-pointer touch-manipulation rounded-full border-0 bg-transparent p-0`}
            >
                {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- аватар с API, превью small
                    <img src={photo} alt="" width={34} height={34} loading="eager" className="size-[34px] rounded-full bg-field object-cover" />
                ) : (
                    <span aria-hidden className="flex size-[34px] items-center justify-center rounded-full bg-cta text-[13px] font-bold text-white">
                        {initials(profile)}
                    </span>
                )}
                {unread > 0 && (
                    <span aria-hidden data-testid="mobile-account-unread" className="absolute top-0 right-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-error px-1 text-[10px] leading-none font-bold text-white">
                        {unread > 9 ? "9+" : unread}
                    </span>
                )}
            </button>
            {open && top !== null && box && (
                <>
                    {/* Подложка под шапкой: касание мимо шторки закрывает её и не нажимает ничего на странице */}
                    <div data-account-backdrop aria-hidden onClick={() => onOpenChange(false)} style={{ top }} className="fixed inset-x-0 bottom-0 z-[1001] bg-black/10" />
                    <div
                        ref={sheetRef}
                        id={sheetId}
                        role="dialog"
                        aria-label={fullName}
                        style={{ top: top + 6, left: box.left, width: box.width, maxHeight: Math.max(160, box.height - top - 12) }}
                        className="fixed z-[1002] flex flex-col overflow-y-auto overscroll-contain rounded-[12px] border border-accent-bg bg-white p-2 text-left shadow-[0_12px_32px_rgba(14,29,39,0.16)]"
                    >
                        <div className="px-4 pt-2 pb-3">
                            <p className="truncate text-[16px] font-bold text-ink-secondary">{fullName}</p>
                            {role && <p className="text-[13px] text-caption">{role === "host" ? texts.hostProfile : texts.volunteerProfile}</p>}
                        </div>
                        <div className="mx-2 mb-1 h-px shrink-0 bg-accent-bg" />
                        {links.map((link) => ({ ...link, href: link.href.replace("{id}", profile.id) })).map((link) => (
                            <a key={link.href} href={link.href} onClick={() => onOpenChange(false)} className={item}>
                                <span>{link.label}</span>
                                {link.href === texts.messagesHref && unread > 0 && (
                                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1.5 text-[11px] font-bold text-white">{unread > 99 ? "99+" : unread}</span>
                                )}
                            </a>
                        ))}
                        <div className="mx-2 my-1 h-px shrink-0 bg-accent-bg" />
                        <button type="button" className={item} onClick={() => void session.logout().then(() => window.location.reload())}>
                            {exit}
                        </button>
                    </div>
                </>
            )}
        </>
    );
}
