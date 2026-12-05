import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LegalDocumentPage } from "@/components/content/LegalDocumentPage";
import { DELETE_ACCOUNT } from "@/content/legal";
import { isLocale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";

// Статичный текст; шапка с баннером из админки обновляется раз в 5 минут
export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    const t = await getTranslator(locale, "seo");
    return pageMetadata({
        locale,
        path: routes.deleteAccount(locale),
        title: t("deleteAccount.title"),
        description: t("deleteAccount.description"),
    });
}

/**
 * Удаление аккаунта и данных: открывается без входа — адрес указан в Google Play
 * (раздел «Безопасность данных»).
 */
export default async function DeleteAccountPage({ params }: Props) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    const t = await getTranslator(locale, "seo");

    return <LegalDocumentPage locale={locale} title={t("deleteAccount.heading")} document={DELETE_ACCOUNT[locale]} />;
}
