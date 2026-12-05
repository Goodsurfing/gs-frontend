import { describe, expect, it } from "vitest";

import { countWithWord, pluralWords } from "../plural";

const ru = { one: "комментарий", few: "комментария", many: "комментариев", other: "комментария" };
const en = { one: "comment", few: "comments", many: "comments", other: "comments" };

describe("countWithWord", () => {
    it("русские формы по числу", () => {
        expect(countWithWord("ru", 1, ru)).toBe("1 комментарий");
        expect(countWithWord("ru", 21, ru)).toBe("21 комментарий");
        expect(countWithWord("ru", 3, ru)).toBe("3 комментария");
        expect(countWithWord("ru", 0, ru)).toBe("0 комментариев");
        expect(countWithWord("ru", 11, ru)).toBe("11 комментариев");
        expect(countWithWord("ru", 25, ru)).toBe("25 комментариев");
    });

    it("английские и испанские — одна и много", () => {
        expect(countWithWord("en", 1, en)).toBe("1 comment");
        expect(countWithWord("en", 0, en)).toBe("0 comments");
        expect(countWithWord("es", 1, { ...en, one: "comentario", other: "comentarios", many: "comentarios" })).toBe("1 comentario");
        expect(countWithWord("es", 2, { ...en, one: "comentario", other: "comentarios", many: "comentarios" })).toBe("2 comentarios");
    });
});

describe("pluralWords", () => {
    it("берёт ключи _one/_few/_many/_other", () => {
        expect(pluralWords((key) => key, "comments")).toEqual({ one: "comments_one", few: "comments_few", many: "comments_many", other: "comments_other" });
    });
});
