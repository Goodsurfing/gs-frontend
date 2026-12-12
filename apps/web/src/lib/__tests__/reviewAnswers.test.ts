import { describe, expect, it } from "vitest";

import { answersBody, answersLength, answersToValues, EMPTY_ANSWERS, hasAnswer, MAX_ANSWER_LENGTH, REVIEW_QUESTION_KEYS, reviewAnswers, reviewQuestionLabels, tooLong } from "@/lib/reviewAnswers";

import ru from "../../../../../public/locales/ru/translation.json";
import en from "../../../../../public/locales/en/translation.json";
import es from "../../../../../public/locales/es/translation.json";

describe("ответы отзыва о вакансии («Отзывы v2»)", () => {
    it("в запрос — только непустые ответы без пробелов по краям, в порядке вопросов", () => {
        const body = answersBody({ ...EMPTY_ANSWERS, advice: "  Берите сапоги ", what_did: "Кормили собак", living: "   " });
        expect(body).toEqual({ what_did: "Кормили собак", advice: "Берите сапоги" });
        expect(Object.keys(body)).toEqual(["what_did", "advice"]);
    });

    it("без единого ответа отправить нельзя, пробелы — не ответ", () => {
        expect(hasAnswer(EMPTY_ANSWERS)).toBe(false);
        expect(hasAnswer({ ...EMPTY_ANSWERS, memorable: "  \n " })).toBe(false);
        expect(hasAnswer({ ...EMPTY_ANSWERS, memorable: "Закат" })).toBe(true);
    });

    it("ответ длиннее 600 знаков — ошибка, ровно 600 — можно", () => {
        expect(MAX_ANSWER_LENGTH).toBe(600);
        expect(tooLong({ ...EMPTY_ANSWERS, living: "а".repeat(600) })).toBe(false);
        expect(tooLong({ ...EMPTY_ANSWERS, living: "а".repeat(601) })).toBe(true);
    });

    it("длина считается по всем ответам без пробелов по краям", () => {
        expect(answersLength({ what_did: " абв ", living: "гд", memorable: "", advice: "е" })).toBe(6);
    });

    it("из API: порядок вопросов, без пустых и неизвестных ключей; старый отзыв — пусто", () => {
        const list = reviewAnswers([
            { key: "advice", text: "Совет" },
            { key: "unknown", text: "Лишнее" },
            { key: "living", text: "  " },
            { key: "what_did", text: " Работа " },
        ]);
        expect(list).toEqual([{ key: "what_did", text: "Работа" }, { key: "advice", text: "Совет" }]);
        expect(reviewAnswers([])).toEqual([]);
        expect(reviewAnswers(null)).toEqual([]);
        expect(reviewAnswers(undefined)).toEqual([]);
    });

    it("карточка админки: ответы раскладываются по полям", () => {
        expect(answersToValues([{ key: "memorable", text: "Северное сияние" }])).toEqual({ ...EMPTY_ANSWERS, memorable: "Северное сияние" });
    });

    it("подписи вопросов есть на трёх языках, ключи совпадают", () => {
        for (const dictionary of [ru, en, es] as Record<string, unknown>[]) {
            const v2 = dictionary.reviewsV2 as Record<string, Record<string, string>>;
            for (const key of REVIEW_QUESTION_KEYS) {
                expect(v2.questions?.[key]).toBeTruthy();
                expect(v2.hints?.[key]).toBeTruthy();
            }
            expect(Object.keys(v2.story ?? {}).sort()).toEqual(Object.keys((ru as { reviewsV2: { story: object } }).reviewsV2.story).sort());
            expect(Object.keys(v2.articles ?? {}).sort()).toEqual(Object.keys((ru as { reviewsV2: { articles: object } }).reviewsV2.articles).sort());
            expect(Object.keys(v2).sort()).toEqual(Object.keys((ru as { reviewsV2: object }).reviewsV2).sort());
        }
        const labels = reviewQuestionLabels((key) => key);
        expect(labels.what_did).toEqual({ title: "reviewsV2.questions.what_did", hint: "reviewsV2.hints.what_did" });
    });

    it("заголовки вопросов совпадают с бэкендом (ReviewAnswers::TITLES_*)", () => {
        expect((ru as { reviewsV2: { questions: Record<string, string> } }).reviewsV2.questions).toEqual({
            what_did: "Чем вы занимались?", living: "Как жили: быт, еда, график?", memorable: "Что запомнилось больше всего?", advice: "Совет тем, кто поедет",
        });
        expect((en as { reviewsV2: { questions: Record<string, string> } }).reviewsV2.questions.living).toBe("How did you live: housing, food, schedule?");
        expect((es as { reviewsV2: { questions: Record<string, string> } }).reviewsV2.questions.what_did).toBe("¿A qué te dedicaste?");
    });
});
