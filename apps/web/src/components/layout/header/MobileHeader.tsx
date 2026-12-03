"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { activeMembership, useSession } from "@/components/session/SessionProvider";
import { Arrow } from "@/components/ui/Arrow";
import { NavAnchor } from "@/components/ui/NavAnchor";
import type { Locale } from "@/i18n/config";
import { formatDayMonthYear } from "@/lib/formatDate";

import { LanguageSwitcher } from "../LanguageSwitcher";
import { MobileAccount, type MobileAccountTexts } from "./MobileAccount";
import { MENU_OPEN_ATTR } from "./menuState";
import type { NavLink, Navigation } from "./navigation";

// Пункты меню выглядят как кнопки MUI старого фронта: те же отступы, интерлиньяж и разрядка
const itemClass = "inline-flex w-full min-w-16 cursor-pointer items-center justify-start rounded-[4px] border-0 bg-field px-5 py-[14px] text-left text-[18px] leading-[1.75] font-semibold tracking-[0.02857em] text-primary no-underline";

interface MobileHeaderProps {
    locale: Locale;
    homeHref: string;
    navigation: Navigation;
    /** hint — «от 990 ₽/год»; activeHint — «Активно до {{date}}» для вошедшего с членством */
    membership: NavLink & { hint: string; activeHint: string };
    signIn: NavLink;
    /** Пункты для вошедшего: моя страница, редактирование профиля, сообщения, дашборды — в шторке аватара */
    account: { links: NavLink[]; volunteerApplications?: NavLink; exit: string };
    labels: { menu: string; language: string };
    accountTexts: MobileAccountTexts;
}

/**
 * «Мои заявки» — сразу после «Сообщений», только волонтёру без организации:
 * организатору пункт не нужен (у него свои заявки в панели организатора).
 */
export function withVolunteerApplications(
    account: { links: NavLink[]; volunteerApplications?: NavLink },
    profile: { volunteer?: unknown; hostId?: string | null } | null | undefined,
    messagesHref: string,
): NavLink[] {
    const item = account.volunteerApplications;
    if (!item || !profile?.volunteer || profile.hostId) return account.links;
    const links = [...account.links];
    const messages = links.findIndex((link) => link.href === messagesHref);
    links.splice(messages >= 0 ? messages + 1 : links.length, 0, item);
    return links;
}

/**
 * Шапка на экранах до 1280 px: логотип, язык, «Войти» или аватар со шторкой личных
 * пунктов (вариант «А», 02.12.2026) и «бургер» — меню разделов на весь экран.
 * Бургер и шторка не открываются вместе: открыли одно — другое закрылось.
 */
export function MobileHeader({ locale, homeHref, navigation, membership, signIn, account, labels, accountTexts }: MobileHeaderProps) {
    const [panel, setPanel] = useState<"menu" | "account" | null>(null);
    const open = panel === "menu";
    const setOpen = (next: boolean | ((value: boolean) => boolean)) =>
        setPanel((prev) => ((typeof next === "function" ? next(prev === "menu") : next) ? "menu" : prev === "menu" ? null : prev));
    const accountButtonRef = useRef<HTMLButtonElement>(null);
    const session = useSession();
    const regular = activeMembership(session.memberships, "REGULAR");
    const accountLinks = withVolunteerApplications(account, session.profile, accountTexts.messagesHref);
    const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
    const menuId = useId();
    const headerRef = useRef<HTMLElement>(null);
    // Меню закреплено относительно окна (fixed, низ — край окна) и начинается сразу под строкой
    // с логотипом. Её низ меряем, а не берём константой: над шапкой бывают полосы разной высоты
    // (соцсети, стенд, баннер), и с меню на весь экран от шапки низ уезжал за экран — «Вход» не долистать
    const [menuTop, setMenuTop] = useState<number | null>(null);
    const above = open ? "relative z-[1001]" : "";

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (event: KeyboardEvent) => event.key === "Escape" && setPanel(null);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    useEffect(() => {
        if (!panel) return undefined;
        // Пока открыто меню или шторка аватара: страница под ними не прокручивается, а окна вроде предложения членства ждут (MembershipNudge)
        const root = document.documentElement;
        root.setAttribute(MENU_OPEN_ATTR, "");
        return () => root.removeAttribute(MENU_OPEN_ATTR);
    }, [panel]);

    useLayoutEffect(() => {
        const header = headerRef.current;
        if (!panel || !header) return undefined;
        const measure = () => setMenuTop(Math.max(0, Math.round(header.getBoundingClientRect().bottom)));
        measure();
        // Полоса над шапкой может поменять высоту уже при открытом меню (шрифты, поворот экрана, панель браузера)
        const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
        observer?.observe(header);
        observer?.observe(document.body);
        window.addEventListener("resize", measure);
        window.addEventListener("scroll", measure, { passive: true });
        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", measure);
            window.removeEventListener("scroll", measure);
        };
    }, [panel]);

    const toggle = (label: string) => setExpanded((prev) => {
        const next = new Set(prev);
        if (!next.delete(label)) next.add(label);
        return next;
    });

    const bar = "absolute left-1/2 h-[2.86px] w-[25px] bg-primary transition-all duration-300";

    return (
        <div className="pointer-events-auto hidden px-5 py-4 down-2xl:block">
            {/* При открытом меню строка с логотипом — непрозрачная и над меню: иначе пункты при прокрутке уезжают под логотип */}
            <header ref={headerRef} className={`flex min-h-[45px] w-full items-center justify-between gap-2 ${open ? "relative z-[1001] -mx-5 -my-4 box-content bg-white px-5 py-4" : ""}`}>
                {/* Логотип уступает место справа на узких экранах (длинное «Iniciar sesión»), высоту строки держит min-h */}
                <a href={homeHref} className={`min-w-0 shrink ${above}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- svg-логотип */}
                    <img src="/web/icons/header/logo-mobile.svg" alt="GoodSurfing" width={130} height={45} className="block h-auto w-[130px] max-w-full" />
                </a>
                <div className={`flex shrink-0 items-center gap-2.5 max-[340px]:gap-1.5 ${above}`}>
                <LanguageSwitcher locale={locale} label={labels.language} className={open ? "z-[1001]" : ""} />
                <MobileAccount
                    texts={accountTexts}
                    signIn={signIn}
                    links={accountLinks}
                    exit={account.exit}
                    open={panel === "account"}
                    onOpenChange={(next) => setPanel(next ? "account" : null)}
                    top={panel === "account" ? menuTop : null}
                    buttonRef={accountButtonRef}
                />
                <button
                    type="button"
                    aria-label={labels.menu}
                    aria-expanded={open}
                    aria-controls={menuId}
                    onClick={() => setOpen((value) => !value)}
                    className="relative z-[1001] size-[30px] cursor-pointer touch-manipulation overflow-hidden border-0 bg-transparent p-0"
                >
                    <span className={`${bar} top-1/2 [transform:translate(-50%,-50%)] ${open ? "hidden" : ""}`} />
                    <span className={`${bar} ${open ? "top-1/2 [transform:translate(-50%,0%)_rotate(45deg)]" : "top-[calc(50%-8px)] [transform:translate(-50%,-50%)]"}`} />
                    <span className={`${bar} ${open ? "top-1/2 [transform:translate(-50%,0%)_rotate(-45deg)]" : "top-[calc(50%+8px)] [transform:translate(-50%,-50%)]"}`} />
                </button>
                </div>
            </header>

            <nav
                id={menuId}
                style={menuTop === null ? undefined : { top: menuTop }}
                aria-label={labels.menu}
                // fixed + top/bottom вместо высоты 100dvh: низ меню — всегда нижний край окна, в том числе
                // при выезжающей панели браузера и в браузерах без dvh (старые Яндекс.Браузер, WebView)
                className={`fixed inset-x-0 top-[77px] bottom-0 z-[1000] flex-col items-center gap-1 overflow-y-auto overscroll-contain bg-white px-[15px] pt-[15px] pb-[calc(1.5rem+env(safe-area-inset-bottom))] ${open ? "flex" : "hidden"}`}
            >
                <a href={navigation.offers.href} className={itemClass}>{navigation.offers.label}</a>
                {navigation.entries.map((entry) => {
                    if (entry.kind === "link") {
                        return <NavAnchor key={entry.label} href={entry.href} className={`${itemClass} aria-[current=page]:cursor-default aria-[current=page]:text-primary aria-[current=page]:hover:text-primary aria-[current=page]:focus:text-primary`}>{entry.label}</NavAnchor>;
                    }
                    const isOpen = expanded.has(entry.label);
                    const panelId = `${menuId}-${entry.label}`;
                    return (
                        <div key={entry.label} className="flex w-full flex-col">
                            <button
                                type="button"
                                aria-expanded={isOpen}
                                aria-controls={panelId}
                                onClick={() => toggle(entry.label)}
                                className={`${itemClass} ${isOpen ? "text-ink-secondary" : ""}`}
                            >
                                {entry.label}
                                <span className="mr-[-4px] ml-2 inline-flex">
                                    <Arrow open={isOpen} className={isOpen ? "text-ink-secondary" : ""} />
                                </span>
                            </button>
                            <div id={panelId} hidden={!isOpen} className="flex-col gap-y-2.5 bg-field p-5 [&:not([hidden])]:flex">
                                {entry.items.map((item) => (
                                    <NavAnchor
                                        key={item.href + item.label}
                                        href={item.href}
                                        className="text-[16px] font-medium text-ink-secondary no-underline hover:text-primary-hover aria-[current=page]:cursor-default aria-[current=page]:text-primary aria-[current=page]:hover:text-primary aria-[current=page]:focus:text-primary"
                                    >
                                        {item.label}
                                    </NavAnchor>
                                ))}
                            </div>
                        </div>
                    );
                })}
                <a
                    href={membership.href}
                    className="flex w-full flex-col items-start rounded-[4px] bg-cta px-5 py-2.5 text-[18px] font-semibold tracking-[0.02857em] text-white no-underline hover:bg-cta-deep"
                >
                    <span className="leading-[1.3]">{membership.label}</span>
                    <span className="text-[14px] leading-[1.3] font-medium opacity-90">
                        {regular ? membership.activeHint.replace("{{date}}", formatDayMonthYear(regular.endDate)) : membership.hint}
                    </span>
                </a>
                {/* Личные пункты вошедшего — в шторке аватара; «Вход» гостя остаётся и здесь, по привычке */}
                {session.status !== "user" && (
                    <>
                        <div className="my-2 h-px w-full bg-accent-bg" />
                        <a href={signIn.href} className={itemClass}>{signIn.label}</a>
                    </>
                )}
            </nav>
        </div>
    );
}
