import type { components } from "@goodsurfing/api";

/**
 * Отзыв о вакансии в виде ответов на вопросы («Отзывы v2», решение владельца
 * 04.12.2026). Ключи и порядок — как ReviewAnswers::KEYS на бэкенде; заголовки
 * вопросов — в словаре translation (`reviewsV2.questions.*`).
 */
export type ReviewQuestionKey = components["schemas"]["AnswerResult"]["key"];
export type ReviewAnswer = components["schemas"]["AnswerResult"];
export type ReviewAnswerValues = Record<ReviewQuestionKey, string>;

export const REVIEW_QUESTION_KEYS: readonly ReviewQuestionKey[] = ["what_did", "living", "memorable", "advice"];

/** Как ReviewAnswers::MAX_ANSWER_LENGTH */
export const MAX_ANSWER_LENGTH = 600;

/** Как ReviewAnswers::STORY_MIN_LENGTH — с какой длины бэкенд предлагает «историю в журнал» */
export const STORY_MIN_LENGTH = 1500;

export const EMPTY_ANSWERS: ReviewAnswerValues = { what_did: "", living: "", memorable: "", advice: "" };

/** Заголовок вопроса и подсказка под полем */
export interface ReviewQuestionLabel {
    title: string;
    hint: string;
}
export type ReviewQuestionLabels = Record<ReviewQuestionKey, ReviewQuestionLabel>;

/** Ответы для отправки: только непустые, без пробелов по краям, в порядке вопросов */
export function answersBody(values: ReviewAnswerValues): Partial<ReviewAnswerValues> {
    const body: Partial<ReviewAnswerValues> = {};
    for (const key of REVIEW_QUESTION_KEYS) {
        const text = values[key].trim();
        if (text) body[key] = text;
    }
    return body;
}

/** Есть хотя бы один ответ — без него бэкенд вернёт 400 */
export const hasAnswer = (values: ReviewAnswerValues) => REVIEW_QUESTION_KEYS.some((key) => values[key].trim() !== "");

/** Ответ длиннее лимита (поле ограничено maxLength, но текст помощника или вставка — нет) */
export const tooLong = (values: ReviewAnswerValues) => REVIEW_QUESTION_KEYS.some((key) => values[key].length > MAX_ANSWER_LENGTH);

/** Сколько знаков всего — для подсказки «похоже на историю» */
export const answersLength = (values: ReviewAnswerValues) => REVIEW_QUESTION_KEYS.reduce((sum, key) => sum + values[key].trim().length, 0);

/**
 * Ответы отзыва из API для показа: только известные вопросы и непустые, в
 * порядке вопросов. Пустой список — отзыв старого формата (одним текстом).
 */
export function reviewAnswers(answers: readonly { key: string; text: string }[] | null | undefined): ReviewAnswer[] {
    if (!Array.isArray(answers)) return [];
    const byKey = new Map<string, string>();
    for (const answer of answers) {
        if (answer && typeof answer.text === "string" && answer.text.trim()) byKey.set(answer.key, answer.text.trim());
    }
    return REVIEW_QUESTION_KEYS.flatMap((key) => {
        const text = byKey.get(key);
        return text ? [{ key, text }] : [];
    });
}

/** Ответы из карточки админки ([{key,text}]) в значения формы */
export function answersToValues(answers: readonly { key: string; text: string }[] | null | undefined): ReviewAnswerValues {
    const values = { ...EMPTY_ANSWERS };
    for (const answer of reviewAnswers(answers)) values[answer.key] = answer.text;
    return values;
}

/** Подписи вопросов из словаря translation */
export const reviewQuestionLabels = (t: (key: string) => string): ReviewQuestionLabels => {
    const labels = {} as ReviewQuestionLabels;
    for (const key of REVIEW_QUESTION_KEYS) labels[key] = { title: t(`reviewsV2.questions.${key}`), hint: t(`reviewsV2.hints.${key}`) };
    return labels;
};
