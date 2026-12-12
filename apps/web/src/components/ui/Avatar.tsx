import Image from "next/image";

import { firstChar } from "@/lib/textSlice";
/**
 * Аватар как в старом фронте (shared/ui/Avatar): фото, иначе первая буква
 * имени на голубом круге, иначе серый круг.
 */
export function Avatar({ src, name, size = 30, className = "", loading = "eager" }: {
    src?: string;
    name?: string | null;
    size?: number;
    className?: string;
    /** Ниже первого экрана — "lazy": иначе React вставляет в HTML preload и фото грузится раньше нужного */
    loading?: "eager" | "lazy";
}) {
    const box = { width: size, height: size };
    if (src && isStorageOriginal(src)) {
        // Исходник из хранилища (у старых фото уменьшенной копии нет): фото 1 МБ ради круга 44 px
        // утяжеляло главную (лента событий, E2E «бюджет /» 04.12.2026) — ужимает сервер Next
        return <Image loading={loading} width={size} height={size} sizes={`${size}px`} src={src} alt="" style={box} className={`shrink-0 rounded-full object-cover ${className}`} />;
    }
    if (src) {
        // eslint-disable-next-line @next/next/no-img-element -- аватар с API, размер мал
        return <img loading={loading} decoding={loading === "lazy" ? "async" : undefined} width={size} height={size} src={src} alt="" style={box} className={`shrink-0 rounded-full object-cover ${className}`} />;
    }
    // Первый символ, а не первая половинка UTF-16: имя с эмодзи давало «�» на сервере и ошибку гидратации #418
    const letter = firstChar(name?.trim() ?? "").toUpperCase();
    return (
        <span
            aria-hidden
            style={{ ...box, fontSize: size * 0.4 }}
            className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${letter ? "bg-primary text-white" : "bg-accent-bg"} ${className}`}
        >
            {letter}
        </span>
    );
}

/** Файл из хранилища без уменьшенной копии (не …/thumbnails/…) — такой ужимаем при показе */
export function isStorageOriginal(src: string): boolean {
    return src.startsWith("https://storage.yandexcloud.net/") && !src.includes("/thumbnails/");
}
