import { describe, expect, it } from "vitest";

import { reviewTripSubtitle, tripDates } from "../reviewTrip";

describe("поездка в окне отзыва", () => {
    it("даты поездки", () => {
        expect(tripDates({ startDate: "01.06.2025", endDate: "20.06.2025" })).toBe("01.06.2025 – 20.06.2025");
        expect(tripDates({ startDate: "01.06.2025", endDate: "01.06.2025" })).toBe("01.06.2025");
        expect(tripDates({ startDate: null, endDate: "20.06.2025" })).toBeNull();
        expect(tripDates(null)).toBeNull();
    });

    it("подзаголовок: вакансия и даты", () => {
        expect(reviewTripSubtitle("Ферма", { startDate: "01.06.2024", endDate: "20.06.2024" }, "Поездка {dates}")).toBe("Ферма · Поездка 01.06.2024 – 20.06.2024");
        expect(reviewTripSubtitle("Ферма", {}, "Поездка {dates}")).toBeNull();
        expect(reviewTripSubtitle(" ", { startDate: "01.06.2024", endDate: "20.06.2024" }, "Поездка {dates}")).toBe("Поездка 01.06.2024 – 20.06.2024");
        expect(reviewTripSubtitle(null, null, "Поездка {dates}")).toBeNull();
    });
});
