import { describe, expect, it } from "vitest";

import { withVolunteerApplications } from "../MobileHeader";

const links = [
    { label: "Моя страница", href: "/profile/info" },
    { label: "Сообщения", href: "/messenger" },
    { label: "Панель организатора", href: "/host/host-dashboard" },
    { label: "Панель гудсёрфера", href: "/volunteer/volunteer-dashboard" },
];
const item = { label: "Мои заявки", href: "/volunteer/notes" };

describe("«Мои заявки» в мобильном меню", () => {
    it("волонтёру без организации — сразу после «Сообщений»", () => {
        const result = withVolunteerApplications({ links, volunteerApplications: item }, { volunteer: {}, hostId: null });
        expect(result.map((link) => link.label)).toEqual(["Моя страница", "Сообщения", "Мои заявки", "Панель организатора", "Панель гудсёрфера"]);
    });

    it("организатору — нет, даже если он ещё и волонтёр", () => {
        expect(withVolunteerApplications({ links, volunteerApplications: item }, { volunteer: {}, hostId: "42" })).toEqual(links);
    });

    it("без роли волонтёра или без профиля — нет", () => {
        expect(withVolunteerApplications({ links, volunteerApplications: item }, { volunteer: null, hostId: null })).toEqual(links);
        expect(withVolunteerApplications({ links, volunteerApplications: item }, null)).toEqual(links);
    });
});
