import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/components/session/SessionProvider", () => ({ useSession: () => session.value }));

import { ArticleComments, type ArticleTexts } from "../ArticleInteractive";

const texts = {
    loginToLike: "Войдите", loginToComment: "Чтобы оставить комментарий, нужно авторизоваться", error: "Ошибка", loadError: "Ошибка загрузки",
    locale: "ru", comments: { one: "комментарий", few: "комментария", many: "комментариев", other: "комментария" },
    write: "Написать комментарий", showNext: "Ещё", anonymous: "Аноним",
} satisfies ArticleTexts;

const button = () => {
    const html = renderToString(<ArticleComments kind="journal" id="1" count={0} volunteerHref="/volunteers/{id}" texts={texts} />);
    return html.match(/<button[^>]*>Написать комментарий<\/button>/)?.[0] ?? "";
};

describe("комментарии к статье: пустой текст не отправляется", () => {
    beforeEach(() => {
        session.value = { status: "guest", profile: null };
    });

    it("вошедшему с пустым полем кнопка недоступна (бэкенд ответил бы 400)", () => {
        session.value = { status: "user", profile: { id: "1" }, token: "t" };
        expect(button()).toMatch(/ disabled=""/);
    });

    it("гостю кнопка доступна — по нажатию подсказка про вход", () => {
        expect(button()).not.toMatch(/ disabled=""/);
    });
});
