import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { type HomeMetadataProps, HomePage, homeMetadata } from "@/components/home/HomePage";
import { isLocale } from "@/i18n/config";

/*
 * Главная, вариант A A/B-теста первого экрана на телефоне — как до GS-292: слайдер с большим
 * заголовком и кнопкой «Присоединиться», под ним заголовок, поиск и направления. Снаружи адреса
 * /ab-home-a нет (404 в src/proxy.ts): сюда proxy переписывает главную по метке gs_ab_home=a
 * (lib/abHome.ts). Метаданные и канонический адрес — как у главной.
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
    return <HomePage locale={locale} variant="a" />;
}
