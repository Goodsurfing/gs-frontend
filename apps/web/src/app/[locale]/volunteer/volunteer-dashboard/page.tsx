import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CabinetShell } from "@/components/cabinet/CabinetShell";
import { VolunteerDashboard } from "@/components/cabinet/volunteer/VolunteerDashboard";
import { isLocale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { authMetadata } from "@/lib/authPages";
import { categoryLabels } from "@/lib/categories";
import { reviewReminderLabels } from "@/lib/reviewReminderLabels";
import { routes } from "@/lib/routes";
import { volunteerMenu } from "@/lib/volunteerMenu";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    return isLocale(locale) ? authMetadata(locale, routes.volunteerDashboard(locale), "main.sidebar.Панель управления") : {};
}

/** Кабинет волонтёра: «Панель управления» (VolunteerDashboardPage старого фронта) */
export default async function VolunteerDashboardPage({ params }: Props) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    const [t, tv] = await Promise.all([getTranslator(locale), getTranslator(locale, "volunteer")]);
    const d = (key: string, values?: Record<string, string>) => tv(`volunteer-dashboard.${key}`, values);
    return (
        <CabinetShell locale={locale} items={volunteerMenu(locale, t)} need="volunteer">
            <main className="w-full">
                <VolunteerDashboard
                    locale={locale}
                    hrefs={{
                        volunteer: routes.volunteerPublicTemplate(locale),
                        skills: routes.volunteerSkills(locale),
                        about: routes.profileInfo(locale),
                        gallery: routes.volunteerGallery(locale),
                        preferences: routes.profilePreferences(locale),
                        membership: routes.membership(locale),
                        offer: routes.offerTemplate(locale),
                        review: routes.volunteerReview(locale),
                        chat: routes.messengerChatTemplate(locale),
                        notes: routes.volunteerNotes(locale),
                        catalog: routes.offersMap(locale),
                    }}
                    categories={categoryLabels(t)}
                    labels={{
                        reviewReminders: reviewReminderLabels(t, "volunteer"),
                        fill: d("Заполненность профиля"),
                        viewProfile: d("Посмотреть свой профиль"),
                        edit: d("Редактировать профиль"),
                        nextStep: {
                            title: d("nextStep.title"),
                            about: { action: d("nextStep.about.action"), why: d("nextStep.about.why") },
                            skills: { action: d("nextStep.skills.action"), why: d("nextStep.skills.why") },
                            photo: { action: d("nextStep.photo.action"), why: d("nextStep.photo.why") },
                            membership: { action: d("nextStep.membership.action"), why: d("nextStep.membership.why") },
                        },
                        points: {
                            about: t("stats-points.О себе"),
                            skills: t("stats-points.Навыки"),
                            photo: t("stats-points.Фотографии"),
                            video: t("stats-points.Видео"),
                            blog: t("stats-points.Публикации в блоге"),
                            membership: t("stats-points.Членство"),
                        },
                        quota: {
                            unlimited: t("freeApplicationsCounter.Без ограничений"),
                            left: t("freeApplicationsCounter.Откликов осталось"),
                            renew: t("freeApplicationsCounter.Не забудьте продлить членство, чтобы сохранить привилегии"),
                            more: t("freeApplicationsCounter.Нужно больше? Оформите членство!"),
                        },
                        offers: d("Вакансии, которые вам понравятся"),
                        settings: d("Настроить"),
                        banner: d("Оформи членство Гудсёрфинга и открой для себя бескрайний мир путешествий со смыслом!"),
                        bannerButton: d("Получить членство"),
                        notifications: d("Уведомления"),
                        welcome: tv("Добро пожаловать!"),
                        welcomeText: tv("Рады приветствовать вас на нашем сайте Для вашего удобства предлагаем максимально подробно заполнить свой профиль"),
                        favorite: { add: t("Добавить в избранное"), remove: t("Убрать из избранного") },
                        why: {
                            title: tv("why.title"),
                            category: tv("why.category"),
                            skill: tv("why.skill"),
                            language: tv("why.language"),
                            rating: tv("why.rating"),
                            top: tv("why.top"),
                        },
                        phone: {
                            applications: d("mobile.applications"),
                            all: d("mobile.all", { count: "{{count}}" }),
                            status: { new: d("mobile.status.new"), accepted: d("mobile.status.accepted"), canceled: d("mobile.status.canceled") },
                            next: { new: d("mobile.next.new"), accepted: d("mobile.next.accepted"), canceled: d("mobile.next.canceled") },
                            emptyTitle: d("mobile.emptyTitle"),
                            emptyHint: d("mobile.emptyHint"),
                            find: d("mobile.find"),
                            loadError: d("mobile.loadError"),
                            retry: d("mobile.retry"),
                            offers: d("mobile.offers"),
                            offersAll: d("mobile.offersAll"),
                            offersFresh: d("mobile.offersFresh"),
                            interests: d("mobile.interests"),
                            offersEmpty: d("mobile.offersEmpty"),
                            profileFilled: d("mobile.profileFilled", { percent: "{{percent}}" }),
                            profileDone: d("mobile.profileDone"),
                            profileHint: d("mobile.profileHint"),
                            complete: d("mobile.complete"),
                            fill: d("mobile.fill"),
                            open: d("mobile.open"),
                            quota: d("mobile.quota", { left: "{{left}}", total: "{{total}}" }),
                            quotaMember: d("mobile.quotaMember"),
                            membership: d("mobile.membership"),
                            noTitle: d("mobile.noTitle"),
                            favorite: { add: t("Добавить в избранное"), remove: t("Убрать из избранного") },
                        },
                        card: {
                            more: t("Подробнее"),
                            notOnMap: t("нет на карте"),
                            reviews: t("Отзывов"),
                            went: t("Отправились"),
                            noTitle: t("Без заголовка"),
                            noDescription: t("Без описания"),
                        },
                    }}
                />
            </main>
        </CabinetShell>
    );
}
