import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/components/session/SessionProvider", () => ({ useSession: () => ({ status: "guest", profile: null }) }));

import { ArticleDetail } from "../ArticleDetail";
import type { ArticleTexts } from "../ArticleInteractive";

const labels = {
    loginToLike: "Войдите", loginToComment: "Войдите", error: "Ошибка", loadError: "Ошибка загрузки",
    locale: "ru", comments: { one: "комментарий", few: "комментария", many: "комментариев", other: "комментария" },
    write: "Написать комментарий", showNext: "Ещё", anonymous: "Аноним", share: "Поделиться", shareTitle: "Поделиться",
} satisfies ArticleTexts & { share: string; shareTitle: string };

const render = (author: { name: string; avatar?: string; href: string }, html = "<p>Текст</p>") => renderToString(
    <ArticleDetail kind="blog" id="1" breadcrumbs={[{ name: "Блог" }]} title="История" author={author} date="4 декабря 2026"
        tags={[]} likes={0} reviews={0} html={html} shareUrl="https://example.org" volunteerHref="/volunteers/{id}" labels={labels} />,
);

describe("страница статьи: автор и история из отзыва", () => {
    it("автор без фото профиля — буква имени, а не битая картинка", () => {
        const html = render({ name: "Вера Петрова", href: "/volunteers/1" });
        const link = html.match(/<a href="\/volunteers\/1"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? "";
        expect(link).not.toContain("<img");
        expect(link).toContain(">В</span>");
    });

    it("автор с фото — фото", () => {
        const html = render({ name: "Вера", avatar: "https://cdn.example.org/a.jpg", href: "/volunteers/1" });
        expect(html).toContain('src="https://cdn.example.org/a.jpg"');
    });

    it("вопросы истории — подзаголовки со своим оформлением", () => {
        const html = render({ name: "Вера", href: "/volunteers/1" }, "<h2>Чем вы занимались?</h2><p>Кормили коз</p>");
        expect(html).toContain("<h2>Чем вы занимались?</h2>");
        expect(html).toMatch(/\[&amp;_h2\]:font-bold/);
    });
});
