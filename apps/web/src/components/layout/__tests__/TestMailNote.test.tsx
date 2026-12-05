import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import en from "../../../../../../public/locales/en/translation.json";
import es from "../../../../../../public/locales/es/translation.json";
import ru from "../../../../../../public/locales/ru/translation.json";
import { testMailLabels } from "@/lib/testMail";

import { TestMailNote } from "../TestMailNote";

/** Переводчик по словарю: ключ не найден — сам ключ (так видно пропуски) */
const translator = (dict: Record<string, unknown>) => (key: string) => {
    let node: unknown = dict;
    for (const part of key.split(".")) node = (node as Record<string, unknown> | undefined)?.[part];
    return typeof node === "string" ? node : key;
};
const labels = { title: "Это тестовая версия.", text: "Письмо придёт в Telegram-бот клуба.", note: "Пересылка", open: "Открыть бот" };

describe("подсказка «письмо придёт в бот клуба» (только стейдж)", () => {
    it("без TEST_BOT (прод) — ничего не рисует", () => {
        expect(renderToString(<TestMailNote labels={labels} bot="" />)).toBe("");
        expect(renderToString(<TestMailNote labels={null} bot="goodsurfing_testing_bot" />)).toBe("");
    });

    it("без TEST_BOT подписей нет — тексты не уходят в HTML и данные страницы", () => {
        expect(testMailLabels(translator(ru), "")).toBeNull();
        // в тестах сборки NEXT_PUBLIC_TEST_BOT не задан — как на проде
        expect(testMailLabels(translator(ru))).toBeNull();
    });

    it("со стейджевым ботом — текст и ссылка на бот", () => {
        const html = renderToString(<TestMailNote labels={labels} bot="goodsurfing_testing_bot" />);
        expect(html).toContain("Это тестовая версия.");
        expect(html).toContain("Telegram-бот клуба");
        expect(html).toContain('href="https://t.me/goodsurfing_testing_bot"');
        expect(html).toContain("Открыть бот");
    });

    it.each([["ru", ru], ["en", en], ["es", es]])("все подписи переведены на %s", (_, dict) => {
        const result = testMailLabels(translator(dict as Record<string, unknown>), "goodsurfing_testing_bot");
        expect(result).not.toBeNull();
        for (const text of Object.values(result ?? {})) expect(text).not.toMatch(/^testMail\./);
    });

    it("русский текст — как просил владелец", () => {
        const result = testMailLabels(translator(ru), "bot");
        expect(`${result?.title} ${result?.text}`).toBe("Это тестовая версия. Письмо не придёт на вашу почту — оно придёт в Telegram-бот клуба.");
    });
});
