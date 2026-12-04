import type { ReviewAnswersFieldsLabels } from "@/components/reviews/ReviewAnswersFields";
import type { ReviewBodyLabels } from "@/components/reviews/ReviewBody";
import type { StoryDialogLabels } from "@/components/reviews/StoryDialog";

import { MAX_ANSWER_LENGTH, REVIEW_QUESTION_KEYS, type ReviewQuestionKey, reviewQuestionLabels } from "./reviewAnswers";

type T = (key: string, values?: Record<string, string | number>) => string;

/** Подписи «Отзывов v2» из словаря translation (`reviewsV2.*`) — собираются на сервере */

export const reviewBodyLabels = (t: T): ReviewBodyLabels => ({
    questions: Object.fromEntries(REVIEW_QUESTION_KEYS.map((key) => [key, t(`reviewsV2.questions.${key}`)])) as Record<ReviewQuestionKey, string>,
    readMore: t("reviewsV2.readMore"),
    collapse: t("reviewsV2.collapse"),
    readStory: t("reviewsV2.readStory"),
});

export const reviewAnswersFieldsLabels = (t: T, writing = "…"): ReviewAnswersFieldsLabels => ({
    questions: reviewQuestionLabels(t),
    upTo: t("reviewsV2.upTo", { count: MAX_ANSWER_LENGTH }),
    assistant: t("reviewsV2.assistant"),
    writing,
});

export const storyDialogLabels = (t: T): StoryDialogLabels => ({
    title: t("reviewsV2.story.title"),
    text: t("reviewsV2.story.text"),
    yes: t("reviewsV2.story.yes"),
    no: t("reviewsV2.story.no"),
    creating: t("reviewsV2.story.creating"),
    noPhoto: t("reviewsV2.story.noPhoto"),
    failed: t("reviewsV2.story.failed"),
});

/** Ошибки формы отзыва: нет ни одного ответа, ответ длиннее лимита */
export const reviewFormErrors = (t: T) => ({
    needAnswer: t("reviewsV2.needAnswer"),
    tooLong: t("reviewsV2.tooLong", { count: MAX_ANSWER_LENGTH }),
});

/** Несколько поездок одного автора: «3 поездки» (формы по числу, {count}) и «Поездка 2024» ({year}) */
export const reviewTripLabels = (t: T) => ({
    trips: {
        one: t("reviewsV2.trips_one", { count: "{count}" }),
        few: t("reviewsV2.trips_few", { count: "{count}" }),
        many: t("reviewsV2.trips_many", { count: "{count}" }),
        other: t("reviewsV2.trips_other", { count: "{count}" }),
    },
    trip: t("reviewsV2.trip", { year: "{year}" }),
    tripDates: t("reviewsV2.tripDates", { dates: "{dates}" }),
});
