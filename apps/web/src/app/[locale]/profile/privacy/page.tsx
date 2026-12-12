import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CabinetShell } from "@/components/cabinet/CabinetShell";
import { PrivacySettings } from "@/components/cabinet/profile/ProfileSettings";
import { isLocale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { authMetadata } from "@/lib/authPages";
import { profileMenu } from "@/lib/cabinetMenus";
import { routes } from "@/lib/routes";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    return isLocale(locale) ? authMetadata(locale, routes.profilePrivacy(locale), "main.sidebar.Приватность") : {};
}

/** Кабинет: «Приватность» (ProfilePrivacyPage старого фронта, GS-219) */
export default async function ProfilePrivacyPage({ params }: Props) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    const [t, tp, tReport] = await Promise.all([getTranslator(locale), getTranslator(locale, "profile"), getTranslator(locale, "report")]);
    const p = (key: string) => tp(`privacy.${key}`);
    return (
        <CabinetShell locale={locale} items={profileMenu(locale, t)}>
            <main className="w-full">
                <h2 className="text-[1.625rem] font-normal">{p("Выберете настройки приватности")}</h2>
                <PrivacySettings
                    mainHref={routes.main(locale)}
                    labels={{
                        hide: p("Деактивировать и скрыть мой аккаунт"),
                        hideText: p("Деактивировав аккаунт вы делаете его недоступным для остальных"),
                        newsletter: p("Получать рассылку от Гудсёрфинга с новостями и обновлениями"),
                        newsletterText: p("Отказавшись от рассылки вы можете пропустить важные новости проекта, а также уникальные возможности"),
                        newsletterWording: p("Получать рассылку от Гудсёрфинга с новостями и обновлениями"),
                        delete: p("Удалить аккаунт"),
                        deleteText: p("Нажимая эту кнопку вы удаляете ваш аккаунт со всей заполненной вами информацией"),
                        deleteConfirm: p("Вы уверены, что хотите удалить аккаунт? Это действие нельзя отменить."),
                        yes: p("Удалить"),
                        no: p("Отмена"),
                        deleteError: p("Ошибка при удалении профиля"),
                        hideError: p("Ошибка при изменении статуса активности профиля"),
                        blocked: p("Ваш аккаунт был заблокирован администратором. Обратитесь в службу поддержки"),
                        newsletterError: p("Не удалось сохранить настройку рассылки"),
                        feed: p("Показывать меня в ленте событий на главной"),
                        feedText: p("В ленте видны имя, город и фото: получен значок, поездка в проект, вступление в сообщество"),
                        feedError: p("Не удалось сохранить настройку ленты событий"),
                        search: p("Находить меня по имени в поиске участников"),
                        searchText: p("Другие участники, вошедшие на сайт, смогут найти вас по имени и фамилии и открыть ваш профиль"),
                        searchError: p("Не удалось сохранить настройку поиска"),
                    }}
                />
                {/* Кого заблокировал в переписке (GS-282): список — на своей странице, здесь — заметная ссылка (04.12.2026) */}
                <a href={routes.profileBlocked(locale)} className="mt-10 flex max-w-[640px] items-center gap-3 rounded-[10px] border border-field px-4 py-3 text-ink-secondary no-underline hover:border-primary hover:text-primary">
                    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></svg>
                    <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[16px]">{tReport("blockedTitle")}</span>
                        <span className="text-[13px] text-caption">{tReport("blockedHint")}</span>
                    </span>
                    <span aria-hidden className="text-[20px]">›</span>
                </a>
            </main>
        </CabinetShell>
    );
}
