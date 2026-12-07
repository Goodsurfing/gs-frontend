import { describe, expect, it } from "vitest";

import { publicOrganizationOffersQuery } from "../organizationLists";

describe("запрос вакансий на публичной странице организации", () => {
    it("запрашивает только активные вакансии на любой странице", () => {
        expect(publicOrganizationOffersQuery(1, 10)).toEqual({
            page: 1,
            limit: 10,
            "statuses[]": ["active"],
        });
        expect(publicOrganizationOffersQuery(4, 20)).toEqual({
            page: 4,
            limit: 20,
            "statuses[]": ["active"],
        });
    });
});
