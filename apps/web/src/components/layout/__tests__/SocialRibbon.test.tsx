import { readFileSync } from "node:fs";
import { join } from "node:path";

import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SocialRibbon } from "../SocialRibbon";

const src = (path: string) => readFileSync(join(__dirname, "..", "..", "..", path), "utf8");

/** Решение владельца 30.11: лента соцсетей на всех страницах и устройствах, включая главную на телефоне. */
describe("лента «Подписывайтесь на наши соцсети»", () => {
    it("не прячется ни на одной ширине", () => {
        const html = renderToString(<SocialRibbon t={(key: string) => (key === "main.welcome.header.socials-cta" ? "Подписывайтесь на наши соцсети" : key)} />);
        expect(html).toContain('aria-label="Подписывайтесь на наши соцсети"');
        expect(html).toContain("t.me/goodsurfing");
        expect(html).not.toMatch(/class="[^"]*\b(?:[\w-]+:)?hidden\b/);
    });

    it("главная и каркасы страниц показывают ленту без условий", () => {
        expect(src("components/layout/PublicShell.tsx")).toContain("<SocialRibbon t={t} />");
        expect(src("components/cabinet/CabinetShell.tsx")).toContain("<SocialRibbon t={t} />");
        expect(src("components/home/HomePage.tsx")).toMatch(/<PublicShell locale=\{locale\}>/);
        // на фото первого экрана соцсети не дублируются
        expect(src("components/home/PhoneHero.tsx")).not.toContain("SOCIAL_RIBBON_LINKS");
    });
});
