import { describe, expect, it } from "vitest";

import { profileMenu } from "@/lib/cabinetMenus";

const t = (key: string) => key.replace("main.sidebar.", "");

describe("меню профиля", () => {
    it("«Заблокированные» — отдельный пункт сразу после «Приватности» (Оля, 03.12.2026)", () => {
        for (const [locale, prefix] of [["ru", ""], ["en", "/en"], ["es", "/es"]] as const) {
            const items = profileMenu(locale, t as never);
            const privacy = items.findIndex((item) => item.text === "Приватность");
            expect(items[privacy + 1]).toMatchObject({ text: "Заблокированные", href: `${prefix}/profile/blocked`, icon: "blocked" });
        }
    });
});
