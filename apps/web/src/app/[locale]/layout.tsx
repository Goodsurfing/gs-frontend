import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { preload } from "react-dom";

import { YandexMetrika } from "@/components/analytics/YandexMetrika";
import { NavigationTrail } from "@/components/layout/NavigationTrail";
import { SIGNED_IN_HINT_SCRIPT } from "@/components/layout/header/signedInHint";
import { PwaInstalledGoal } from "@/components/pwa/PwaInstalledGoal";
import { ReferralCapture } from "@/components/referral/ReferralCapture";
import { isLocale, LOCALES } from "@/i18n/config";

import "../globals.css";

export const metadata: Metadata = {
    title: "GoodSurfing",
    icons: { icon: "/favicon.png", apple: "/web/icons/app/icon-180.png" },
    // Установка на экран «Домой»: на iPhone веб-пуши работают только у установленного сайта.
    // В манифесте: start_url с меткой utm_source=pwa (видно в Метрике), theme_color — токен primary,
    // фон — белый, как у страниц. meta theme-color не ставим: Safari перекрасил бы панель у всех посетителей
    manifest: "/web/manifest.webmanifest",
    appleWebApp: { capable: true, title: "GoodSurfing", statusBarStyle: "default" },
    // Next пишет только mobile-web-app-capable; старые iOS (до 16.4) понимают лишь apple-…
    other: { "apple-mobile-web-app-capable": "yes" },
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://goodsurfing.org"),
};

/**
 * viewport-fit=cover: без него iPhone не сообщает отступы под скруглённые углы и полоску
 * «Домой» (env(safe-area-inset-bottom) = 0), и прилипшие к низу кнопки и поле сообщения
 * уходили под рамку экрана (сдача тестировщицы 27.11.2026). Отступы заданы у всех
 * элементов, прижатых к низу экрана (pb-[max(…,env(safe-area-inset-bottom))]).
 */
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Другие первые сегменты — не язык: такие адреса уходят в app/global-not-found.tsx
// Неизвестный язык отсекает isLocale → notFound() ниже. dynamicParams = false здесь
// не ставим: он распространяется на все страницы и превращал в 404 вакансии и
// статьи, когда у них появился кэш (generateStaticParams).
export function generateStaticParams() {
    return LOCALES.map((locale) => ({ locale }));
}

/**
 * Битая картинка → заглушка «Изображение недоступно», как глобальный обработчик
 * старого SPA (src/index.tsx: файлы, потерянные при переезде в S3). Встроенный
 * скрипт первым в body — ловит ошибки и тех картинок, что грузятся до гидратации.
 * В начале — замена AbortSignal.timeout для старых браузеров (Safari до 16): без
 * неё проверка входа падала с «AbortSignal.timeout is not a function».
 * Он же отмечает загруженные картинки (data-loaded): пока метки нет, на месте
 * картинки из хранилища — мерцающая заглушка, потом картинка плавно
 * проявляется (globals.css, «Загрузка картинок»). На медленном интернете вместо
 * пустых дыр видно, что здесь будет фото.
 */
const BROKEN_IMAGE_FALLBACK = `if(typeof AbortSignal!=="undefined"&&!AbortSignal.timeout){AbortSignal.timeout=function(ms){var c=new AbortController();setTimeout(function(){try{c.abort(new DOMException("signal timed out","TimeoutError"));}catch(e){c.abort();}},ms);return c.signal;};}document.addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&!t.dataset.fallback){t.dataset.fallback="true";t.src="/web/images/placeholder-missing.svg";}},true);document.addEventListener("load",function(e){var t=e.target;if(t&&t.tagName==="IMG")t.setAttribute("data-loaded","");},true);`;

export default async function LocaleLayout({
    children,
    params,
}: {
    children: ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    // Обычный Lato — основной текст страницы, средний — меню шапки (оно на каждой странице, и подмена
    // шрифта там заметна): просим их сразу, а не после разбора CSS, чтобы успевали до первой отрисовки.
    // Остальные начертания не предзагружаем: на медленном телефоне они отняли бы канал у самой
    // страницы; пока грузятся — подогнанный запасной шрифт (globals.css).
    preload("/web/fonts/Lato-Regular.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
    preload("/web/fonts/Lato-Medium.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

    return (
        // suppressHydrationWarning — только атрибуты самого <html>: SIGNED_IN_HINT_SCRIPT ставит отметку до гидратации
        <html lang={locale} suppressHydrationWarning>
            <body>
                <script dangerouslySetInnerHTML={{ __html: BROKEN_IMAGE_FALLBACK + SIGNED_IN_HINT_SCRIPT }} />
                {children}
                <YandexMetrika />
                <ReferralCapture />
                <NavigationTrail />
                <PwaInstalledGoal />
            </body>
        </html>
    );
}
