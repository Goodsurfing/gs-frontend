import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/components/session/SessionProvider", () => ({
    useSession: () => session.value,
    useOptionalSession: () => session.value,
    activeMembership: () => null,
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { accountRole, initials, MobileAccount } from "../MobileAccount";
import { MobileHeader } from "../MobileHeader";
import { SIGNED_IN_HINT_ATTR, SIGNED_IN_HINT_SCRIPT } from "../signedInHint";

const texts = { signIn: "Войти", account: "Личный кабинет", volunteerProfile: "Профиль волонтёра", hostProfile: "Профиль организатора", messagesHref: "/messenger" };
const links = [
    { label: "Моя страница", href: "/volunteers/{id}" },
    { label: "Редактировать профиль", href: "/profile/info" },
    { label: "Сообщения", href: "/messenger" },
    { label: "Панель организатора", href: "/host/host-dashboard" },
    { label: "Панель гудсёрфера", href: "/volunteer/volunteer-dashboard" },
];
const user = (profile: Record<string, unknown>, unreadMessages = 0) => ({
    status: "user", profile: { id: "1", email: "anna@example.com", ...profile }, unreadMessages, memberships: [], logout: async () => undefined,
});

// Открытая шторка меряет окно и аватар в браузере — её проверяет E2E (web-mobile-header.spec.ts)
const account = () => renderToString(
    <MobileAccount texts={texts} signIn={{ label: "Вход", href: "/signin" }} links={links} exit="Выход" open={false} onOpenChange={() => undefined} top={null} buttonRef={{ current: null }} />,
);

describe("мобильная шапка: вход и аватар", () => {
    beforeEach(() => {
        session.value = { status: "guest", profile: null, unreadMessages: 0, memberships: [] };
    });

    it("инициалы: имя и фамилия, иначе первая буква имени или почты", () => {
        expect(initials({ firstName: "роман", lastName: "Линьков" })).toBe("РЛ");
        expect(initials({ firstName: "Анна", lastName: null })).toBe("А");
        expect(initials({ firstName: " ", email: "x@y.z" })).toBe("X");
        expect(initials({})).toBe("");
    });

    it("роль: организация важнее волонтёра, без роли — ничего", () => {
        expect(accountRole({ volunteer: {}, hostId: "7" })).toBe("host");
        expect(accountRole({ volunteer: {}, hostId: null })).toBe("volunteer");
        expect(accountRole({ volunteer: null, hostId: null })).toBeNull();
        expect(accountRole(null)).toBeNull();
    });

    it("пока не знаем, кто зашёл, — уже рабочая «Войти» и скрытый кружок под аватар (по отметке прошлого входа)", () => {
        session.value = { status: "unknown", profile: null, unreadMessages: 0, memberships: [] };
        const html = account();
        expect(html).toContain('data-testid="mobile-account-skeleton"');
        expect(html).toMatch(/<a href="\/signin" aria-label="Войти" class="[^"]*\[\[data-gs-signed-in\]_&amp;\]:hidden/);
        expect(html).toContain("[[data-gs-signed-in]_&amp;]:flex");
        expect(html).not.toContain("<button");
    });

    it("гость — ссылка «Войти» на страницу входа", () => {
        const html = account();
        expect(html).toMatch(/<a href="\/signin" aria-label="Войти"/);
    });

    it("вошедший — кнопка-аватар с инициалами и счётчиком, шторка закрыта", () => {
        session.value = user({ firstName: "Анна", lastName: "Петрова", volunteer: {} }, 3);
        const html = account();
        expect(html).toContain('aria-expanded="false"');
        expect(html).toContain('aria-haspopup="dialog"');
        expect(html).toContain("Личный кабинет: Анна Петрова (3)");
        expect(html).toContain(">АП<");
        expect(html).toContain('data-testid="mobile-account-unread"');
        expect(html).not.toContain('role="dialog"');
    });

    it("встроенный скрипт ставит отметку, только если в прошлый раз был вход", () => {
        const attrs = new Map<string, string>();
        const run = (stored: string | null) => {
            attrs.clear();
            new Function("localStorage", "document", SIGNED_IN_HINT_SCRIPT)(
                { getItem: () => stored },
                { documentElement: { setAttribute: (name: string, value: string) => attrs.set(name, value) } },
            );
        };
        run("1");
        expect(attrs.has(SIGNED_IN_HINT_ATTR)).toBe(true);
        run(null);
        expect(attrs.size).toBe(0);
    });
});

describe("бургер после переноса личных пунктов в шторку", () => {
    const header = () => renderToString(
        <MobileHeader
            locale="ru"
            homeHref="/"
            navigation={{ offers: { label: "Все вакансии", href: "/offers-map" }, entries: [] }}
            membership={{ label: "Членство", href: "/membership", hint: "от 990 ₽/год", activeHint: "Активно до {{date}}" }}
            signIn={{ label: "Вход", href: "/signin" }}
            account={{ links, volunteerApplications: { label: "Мои заявки", href: "/volunteer/notes" }, exit: "Выход" }}
            labels={{ menu: "Меню", language: "Язык" }}
            accountTexts={texts}
        />,
    );
    const nav = (html: string) => html.slice(html.indexOf("<nav"), html.indexOf("</nav>"));

    it("у гостя в меню остаётся «Вход»", () => {
        expect(nav(header())).toContain('href="/signin"');
    });

    it("у вошедшего в меню нет личных пунктов и «Выхода» — они в шторке аватара", () => {
        session.value = user({ firstName: "Анна", volunteer: {} });
        const menu = nav(header());
        expect(menu).toContain("Членство");
        expect(menu).not.toContain("/messenger");
        expect(menu).not.toContain("Выход");
        expect(menu).not.toContain("/signin");
    });
});
