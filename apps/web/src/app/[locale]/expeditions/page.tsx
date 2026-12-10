import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PublicShell } from "@/components/layout/PublicShell";
import { isLocale } from "@/i18n/config";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    return pageMetadata({
        locale,
        path: routes.expeditions(locale),
        title: "Экспедиции Гудсёрфинга — путешествия со смыслом",
        description: "Научные экспедиции Гудсёрфинга на Кольский полуостров и в Монголию.",
    });
}

export default async function ExpeditionsPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();

    const trips = [
        {
            title: "Тропой диких трав",
            location: "Кольский полуостров",
            dates: "5–15 июля 2027",
            description: "Научно-историческая экспедиция на полуострова Средний и Рыбачий с геоботаником и командой Гудсёрфинга.",
            price: "97 900 ₽",
            image: "/web/images/expeditions/kolsky-card.webp",
            href: routes.expeditionKolsky(locale),
        },
        {
            title: "Пустыня Гоби: в поисках жизни",
            location: "Монголия",
            dates: "17–27 сентября 2027",
            description: "Научно-приключенческая экспедиция по Гоби и древним столицам кочевых империй.",
            price: "$2 890 до 30 декабря 2026 года",
            image: "/web/images/expeditions/mongolia-card.webp",
            href: routes.expeditionMongolia(locale),
        },
    ];

    return (
        <PublicShell locale={locale} topGap>
            <main className="mx-auto w-full max-w-[1180px] px-5 pt-10 pb-24">
                <h1 className="text-[2rem] leading-[120%] font-bold text-ink down-md:text-[1.625rem]">Экспедиции Гудсёрфинга</h1>
                <p className="mt-4 max-w-[760px] text-[16px] leading-[150%] text-ink-secondary">
                    Путешествуйте вместе с исследователями, знакомьтесь с природой и историей и участвуйте в полевой работе.
                </p>
                <div className="mt-10 grid grid-cols-2 gap-6 down-md:grid-cols-1">
                    {trips.map((trip) => (
                        <article key={trip.title} className="overflow-hidden rounded-[10px] border border-accent-bg bg-white shadow-line">
                            <a href={trip.href} className="block overflow-hidden">
                                {/* eslint-disable-next-line @next/next/no-img-element -- локальное оптимизированное изображение */}
                                <img src={trip.image} alt="" width={1000} height={700} className="aspect-[3/2] w-full object-cover" loading="lazy" />
                            </a>
                            <div className="p-6">
                                <p className="text-[14px] font-semibold text-primary">{trip.location} · {trip.dates}</p>
                                <h2 className="mt-2 text-[1.5rem] leading-[125%] font-bold text-ink">
                                    <a href={trip.href} className="text-inherit no-underline hover:text-primary">{trip.title}</a>
                                </h2>
                                <p className="mt-3 text-[16px] leading-[150%] text-ink-secondary">{trip.description}</p>
                                {trip.price && <p className="mt-4 text-[16px] font-semibold text-ink">Экспедиционный взнос: {trip.price}</p>}
                                <a href={trip.href} className="mt-5 inline-block rounded-[10px] bg-primary px-6 py-3 text-[16px] font-semibold text-white no-underline hover:opacity-90">
                                    Подробнее
                                </a>
                            </div>
                        </article>
                    ))}
                </div>
            </main>
        </PublicShell>
    );
}
