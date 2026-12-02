import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { type HomeMetadataProps, HomePage, homeMetadata } from "@/components/home/HomePage";
import { isLocale } from "@/i18n/config";

/*
 * Главная, вариант B A/B-теста первого экрана на телефоне (GS-292; его же видят роботы и все,
 * когда разводка выключена). Вариант A — app/[locale]/ab-home-a, делит src/proxy.ts (lib/abHome.ts).
 */

// Подборки и баннер меняются в админке — страница пересобирается раз в 5 минут
export const revalidate = 300;

export async function generateMetadata({ params }: HomeMetadataProps): Promise<Metadata> {
    const { locale } = await params;
    return isLocale(locale) ? homeMetadata(locale) : {};
}

export default async function Page({ params }: HomeMetadataProps) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    return <HomePage locale={locale} variant="b" />;
}
