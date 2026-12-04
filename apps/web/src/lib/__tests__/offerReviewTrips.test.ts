import type { components } from "@goodsurfing/api";
import { describe, expect, it } from "vitest";

import { toReviewClient, tripYears } from "../offerReview";

type Api = components["schemas"]["ListByVacancyResult"];

const review = (id: string, year: number | null, others: Api[] = []): Api => ({
    id,
    description: `Отзыв ${id}`,
    rating: 5,
    createdAt: "2025-07-25T10:00:00+00:00",
    images: [],
    answers: [],
    storySlug: null,
    author: { id: "u1", firstName: "Анна", lastName: "", isDelete: false, image: null },
    trip: { applicationId: null, startDate: null, endDate: null, year },
    otherReviews: others,
}) as unknown as Api;

describe("отзывы одного автора о нескольких поездках", () => {
    it("прежние поездки — внутри последнего отзыва, годы по возрастанию без повторов", () => {
        const item = toReviewClient(review("c", 2025, [review("b", 2024), review("a", 2023), review("x", 2024)]));
        expect(item.tripYear).toBe(2025);
        expect(item.otherTrips.map((other) => other.id)).toEqual(["b", "a", "x"]);
        expect(tripYears(item)).toEqual([2023, 2024, 2025]);
    });

    it("старый ответ API без поездок — один отзыв", () => {
        const item = toReviewClient({ ...review("c", null), trip: undefined, otherReviews: undefined } as unknown as Api);
        expect(item.tripYear).toBeNull();
        expect(item.otherTrips).toEqual([]);
        expect(tripYears(item)).toEqual([]);
    });
});
