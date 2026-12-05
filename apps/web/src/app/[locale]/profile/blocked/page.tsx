import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CabinetShell } from "@/components/cabinet/CabinetShell";
import { BlockedUsers } from "@/components/cabinet/profile/BlockedUsers";
import { isLocale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { authMetadata } from "@/lib/authPages";
import { profileMenu } from "@/lib/cabinetMenus";
import { reportLabels } from "@/lib/report";
import { routes } from "@/lib/routes";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    return isLocale(locale) ? authMetadata(locale, routes.profileBlocked(locale), "main.sidebar.Заблокированные") : {};
}

/**
 * Кабинет: «Заблокированные» (GS-282) — своя страница и пункт меню профиля: внизу «Приватности»
 * список не находили (замечание тестировщика 03.12.2026). Сюда же ведёт ссылка из «Сообщений».
 */
export default async function ProfileBlockedPage({ params }: Props) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    const [t, tReport] = await Promise.all([getTranslator(locale), getTranslator(locale, "report")]);
    return (
        <CabinetShell locale={locale} items={profileMenu(locale, t)}>
            <main className="w-full">
                <BlockedUsers standalone volunteerHref={routes.volunteerPublicTemplate(locale)} labels={reportLabels(tReport)} />
            </main>
        </CabinetShell>
    );
}
