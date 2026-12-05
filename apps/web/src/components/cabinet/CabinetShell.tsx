import type { ReactNode } from "react";

import { VkEmailPrompt } from "@/components/email-change/VkEmailPrompt";
import { Header } from "@/components/layout/header/Header";
import { nudgeLabels } from "@/components/layout/PublicShell";
import { SocialRibbon } from "@/components/layout/SocialRibbon";
import { MembershipNudge } from "@/components/membership/MembershipNudge";
import { IosInstallHint } from "@/components/pwa/IosInstallHint";
import { SessionProvider } from "@/components/session/SessionProvider";
import type { Locale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { vkEmailPromptLabels } from "@/lib/emailChangeLabels";
import { getHeaderBanner } from "@/lib/marketingBanner";
import { iosInstallHintLabels } from "@/lib/pwaLabels";
import { routes } from "@/lib/routes";
import { testMailLabels } from "@/lib/testMail";

import { type CabinetMenuItem, CabinetFrame } from "./CabinetFrame";
import { RequireUser } from "./RequireUser";

/**
 * Каркас кабинета (PageLayout старого фронта): лента соцсетей, шапка в потоке, светлый фон,
 * меню раздела слева, без подвала. Гостя уводит на вход с возвратом сюда.
 */
export async function CabinetShell({ locale, items, need, fitContent, children }: {
    locale: Locale;
    items: CabinetMenuItem[];
    /** Нужна роль: организатор или волонтёр */
    need?: "host" | "volunteer";
    /** Колонка содержимого по высоте содержимого (кабинет организатора) */
    fitContent?: boolean;
    children: ReactNode;
}) {
    const [t, tProfile, tVolunteer, tHost, tPwa, banner] = await Promise.all([
        getTranslator(locale), getTranslator(locale, "profile"), getTranslator(locale, "volunteer"), getTranslator(locale, "host"), getTranslator(locale, "pwa"), getHeaderBanner(locale),
    ]);
    return (
        <SessionProvider>
            <RequireUser locale={locale} need={need} />
            <div id="page-layout" className="min-h-screen bg-[#FBFDFE]">
                <SocialRibbon t={t} />
                <Header locale={locale} t={t} tProfile={tProfile} banner={banner} variant="static" />
                <CabinetFrame items={items} labels={{ toggle: t("main.welcome.header.menu") }} fitContent={fitContent}>
                    {/* Вошёл через VK без почты — просим указать (письма об ответах до него не доходят) */}
                    <VkEmailPrompt signInHref={routes.signIn(locale)} labels={vkEmailPromptLabels(t)} mailNote={testMailLabels(t)} />
                    {/* Safari на iPhone: установить сайт на экран «Домой» — иначе нет уведомлений */}
                    <IosInstallHint appHref={routes.app(locale)} labels={iosInstallHintLabels(tPwa)} className="mb-5" />
                    {children}
                </CabinetFrame>
            </div>
            <MembershipNudge locale={locale} labels={nudgeLabels(t, tVolunteer, tHost)} />
        </SessionProvider>
    );
}
