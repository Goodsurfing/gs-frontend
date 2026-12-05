import type { components } from "@goodsurfing/api";

/** Участник или автор отзыва на странице вакансии */
export interface OfferPerson {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    image?: components["schemas"]["ImageResultDto"] | null;
}

export interface OfferReview {
    id: string;
    description: string;
    rating: number;
    createdAt?: string | null;
    images: components["schemas"]["ImageResultDto"][];
    author: OfferPerson;
    /** Ответы на вопросы («Отзывы v2»); у старых отзывов пусто */
    answers: components["schemas"]["AnswerResult"][];
    /** Опубликованная история в блоге (/blog/{slug}) */
    storySlug: string | null;
    /** Год поездки, о которой отзыв (по дате отъезда, без дат — по дате отзыва) */
    tripYear: number | null;
    /** Отзывы того же автора о прежних поездках на эту вакансию, свежие первыми */
    otherTrips: OfferReview[];
}

export interface Page<T> {
    items: T[];
    total: number;
}

/** Отзыв из API в вид для страницы (рейтинг приходит числом без типа) */
export function toReviewClient(review: components["schemas"]["ListByVacancyResult"]): OfferReview {
    return {
        id: review.id,
        description: review.description,
        rating: Number(review.rating) || 0,
        createdAt: review.createdAt,
        images: review.images ?? [],
        author: review.author as OfferPerson,
        answers: review.answers ?? [],
        storySlug: review.storySlug ?? null,
        tripYear: review.trip?.year ?? null,
        otherTrips: (review.otherReviews ?? []).map(toReviewClient),
    };
}

/** Годы поездок автора по возрастанию, без повторов: «2023, 2024, 2025» */
export function tripYears(review: OfferReview): number[] {
    const years = [review, ...review.otherTrips].map((item) => item.tripYear).filter((year): year is number => year !== null);
    return [...new Set(years)].sort((a, b) => a - b);
}
