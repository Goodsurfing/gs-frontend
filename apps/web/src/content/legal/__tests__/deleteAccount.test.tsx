import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LOCALES, withLocale } from "@/i18n/config";

import { DELETE_ACCOUNT } from "..";

// Требования Google Play к странице удаления: название приложения и разработчика,
// пошаговая инструкция, что удаляется и что хранится, сроки.
describe("страница «Удаление аккаунта и данных»", () => {
    for (const locale of LOCALES) {
        const doc = DELETE_ACCOUNT[locale];
        const html = renderToStaticMarkup(<>{doc.body}</>);

        it(`${locale}: пункты оглавления ведут к разделам`, () => {
            expect(doc.menu.map((item) => item.id)).toEqual(["1", "2", "3", "4", "5"]);
            for (const item of doc.menu) expect(html).toContain(`id="${item.id}"`);
        });

        it(`${locale}: названы приложение и разработчик`, () => {
            expect(doc.intro?.text).toContain("goodsurfing.org");
            expect(doc.intro?.text).toMatch(/GoodSurfing|Гудсёрфинг/);
            expect(doc.intro?.text).toContain("«Гудсёрфинг — добрые путешествия»");
        });

        it(`${locale}: три пошаговые инструкции, ссылка на настройки сайта на своём языке`, () => {
            expect(html.match(/<ol /g)).toHaveLength(3);
            expect(html).toContain(`href="${withLocale("/profile/privacy", locale)}"`);
            expect(html).toContain(`href="${withLocale("/privacy-policy", locale)}"`);
            expect(html).toContain('href="mailto:support@goodsurfing.org"');
            expect(html).toContain("30");
            expect(html).toContain("14");
        });
    }
});
