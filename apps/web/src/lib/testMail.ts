import type { Translate } from "@/i18n/dictionary";

import { TEST_BOT } from "./testBanner";

/** Подписи подсказки «письмо придёт в бот клуба» (TestMailNote) */
export interface TestMailLabels {
    title: string;
    text: string;
    note: string;
    open: string;
}

/**
 * Подписи подсказки — только на стейдже (сборка с NEXT_PUBLIC_TEST_BOT). На проде — null:
 * тексты не попадают ни в HTML, ни в данные страницы для браузера.
 */
export function testMailLabels(t: Translate, bot: string = TEST_BOT): TestMailLabels | null {
    if (!bot) return null;
    return {
        title: t("testMail.title"),
        text: t("testMail.text"),
        note: t("testMail.note"),
        open: t("testMail.open"),
    };
}

/** Ссылка на бот клуба: TEST_BOT — имя бота без @ */
export const testBotLink = (bot: string): string => `https://t.me/${bot.replace(/^@/, "")}`;
