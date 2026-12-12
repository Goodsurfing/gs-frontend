import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EMPTY_ANSWERS } from "@/lib/reviewAnswers";

import { ReviewAnswersFields, type ReviewAnswersFieldsLabels } from "../ReviewAnswersFields";
import { ReviewBody, type ReviewBodyLabels } from "../ReviewBody";
import { storyErrorMessage } from "../StoryDialog";

const bodyLabels: ReviewBodyLabels = {
    questions: { what_did: "Чем вы занимались?", living: "Как жили: быт, еда, график?", memorable: "Что запомнилось больше всего?", advice: "Совет тем, кто поедет" },
    readMore: "Читать полностью",
    collapse: "Свернуть",
    readStory: "Читать историю целиком",
};

const fieldLabels: ReviewAnswersFieldsLabels = {
    questions: {
        what_did: { title: "Чем вы занимались?", hint: "Какая была работа" },
        living: { title: "Как жили: быт, еда, график?", hint: "Где жили" },
        memorable: { title: "Что запомнилось больше всего?", hint: "Люди, места" },
        advice: { title: "Совет тем, кто поедет", hint: "Что взять с собой" },
    },
    upTo: "до 600 знаков",
    assistant: "Помочь с ответом",
    writing: "Пишу…",
};

describe("показ отзыва о вакансии («Отзывы v2»)", () => {
    it("старый отзыв (ответов нет) — весь текст, как раньше, без «Читать полностью»", () => {
        const html = renderToString(<ReviewBody description="Было здорово, всем советую" answers={[]} labels={bodyLabels} />);
        expect(html).toContain("Было здорово, всем советую");
        expect(html).not.toContain("Читать полностью");
        expect(html).not.toContain("Чем вы занимались?");
    });

    it("новый отзыв — свёрнут: первый ответ и «Читать полностью», остальные скрыты", () => {
        const html = renderToString(
            <ReviewBody
                description={"Кормили собак\n\nБерите сапоги"}
                answers={[{ key: "advice", text: "Берите сапоги" }, { key: "what_did", text: "Кормили собак" }]}
                labels={bodyLabels}
            />,
        );
        expect(html).toContain("Кормили собак");
        expect(html).not.toContain("Берите сапоги");
        expect(html).toContain("Читать полностью");
        expect(html).toContain('aria-expanded="false"');
    });

    it("один короткий ответ — раскрывать нечего, кнопки нет", () => {
        const html = renderToString(<ReviewBody description="Закат" answers={[{ key: "memorable", text: "Закат" }]} labels={bodyLabels} />);
        expect(html).toContain("Закат");
        expect(html).not.toContain("Читать полностью");
    });

    it("опубликованная история — ссылка «Читать историю целиком»; без неё ссылки нет", () => {
        const withStory = renderToString(<ReviewBody description="Текст" answers={[{ key: "what_did", text: "Текст" }]} storyHref="/blog/moya-poezdka" labels={bodyLabels} />);
        expect(withStory).toContain('href="/blog/moya-poezdka"');
        expect(withStory).toContain("Читать историю целиком");
        const old = renderToString(<ReviewBody description="Текст" answers={[]} storyHref={null} labels={bodyLabels} />);
        expect(old).not.toContain("Читать историю целиком");
    });
});

describe("форма отзыва: четыре вопроса", () => {
    const html = renderToString(<ReviewAnswersFields values={{ ...EMPTY_ANSWERS, living: "Жили в домике" }} onChange={() => undefined} labels={fieldLabels} />);

    it("заголовки вопросов — подписи полей, подсказки — в полях", () => {
        expect(html.match(/<textarea/g)?.length).toBe(4);
        expect(html.match(/<label/g)?.length).toBe(4);
        for (const title of ["Чем вы занимались?", "Как жили: быт, еда, график?", "Что запомнилось больше всего?", "Совет тем, кто поедет"]) expect(html).toContain(title);
        expect(html).toContain('placeholder="Что взять с собой"');
    });

    it("у каждого поля лимит 600 и счётчик", () => {
        expect(html.match(/maxLength="600"/g)?.length).toBe(4);
        expect(html).toContain("0/600");
        expect(html).toContain(`${"Жили в домике".length}/600`);
    });

    it("без помощника кнопок «Помочь с ответом» нет", () => {
        expect(html).not.toContain("Помочь с ответом");
    });

    it("с помощником — кнопка у каждого вопроса", () => {
        const assisted = renderToString(
            <ReviewAnswersFields
                values={EMPTY_ANSWERS}
                onChange={() => undefined}
                labels={fieldLabels}
                assistant={{ enabled: true, tags: [], toggle: () => undefined, busy: "living", message: null, write: async () => null }}
            />,
        );
        expect(assisted.match(/Помочь с ответом/g)?.length).toBe(3);
        expect(assisted).toContain("Пишу…");
    });
});

describe("«история в журнал»: ошибки", () => {
    const labels = { noPhoto: "Нужна фотография", failed: "Не получилось" };

    it("400 «нет фото» — понятным текстом", () => {
        expect(storyErrorMessage(400, { error: "Для истории нужна хотя бы одна фотография" }, labels)).toBe("Нужна фотография");
    });

    it("прочие ошибки и сбой сети — общий текст", () => {
        expect(storyErrorMessage(400, { error: "История доступна только для отзыва с ответами на вопросы" }, labels)).toBe("Не получилось");
        expect(storyErrorMessage(403, { error: "чужой" }, labels)).toBe("Не получилось");
        expect(storyErrorMessage(undefined, undefined, labels)).toBe("Не получилось");
    });
});
