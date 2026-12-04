"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";

import { browserApi } from "@/lib/browserApi";

export interface StoryDialogLabels {
    title: string;
    text: string;
    yes: string;
    no: string;
    creating: string;
    noPhoto: string;
    failed: string;
}

/** Текст ошибки бэкенда {error} / {detail} / {message} */
function errorText(error: unknown): string {
    if (!error || typeof error !== "object") return "";
    const { error: text, detail, message } = error as { error?: unknown; detail?: unknown; message?: unknown };
    return [text, detail, message].find((value): value is string => typeof value === "string") ?? "";
}

/**
 * Что показать, если черновик истории не создался: «нет фото» — понятным
 * текстом (бэкенд отвечает 400 «Для истории нужна хотя бы одна фотография»),
 * остальное — общей ошибкой.
 */
export function storyErrorMessage(status: number | undefined, error: unknown, labels: Pick<StoryDialogLabels, "noPhoto" | "failed">): string {
    if (status === 400 && /фотограф/i.test(errorText(error))) return labels.noPhoto;
    return labels.failed;
}

/**
 * «История в журнал» («Отзывы v2», предложение 2): после длинного отзыва —
 * предложение перенести ответы и фото в черновик статьи блога. «Да» создаёт
 * черновик (повторный вызов вернёт тот же) и ведёт в редактор статьи.
 * Содержимое окна — внутри Dialog.Root (своего или окна отзыва).
 */
export function StoryPrompt({ reviewId, token, editHref, labels, onDecline }: {
    reviewId: string;
    token: string | undefined;
    /** Адрес редактора статьи с {id} */
    editHref: string;
    labels: StoryDialogLabels;
    onDecline: () => void;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const create = async () => {
        if (busy) return;
        setBusy(true);
        setError(null);
        const result = await browserApi(token).POST("/api/v1/review-vacancy/{id}/story", { params: { path: { id: reviewId } } }).catch(() => null);
        const blogId = result?.response.ok ? result.data?.blogId : undefined;
        if (blogId) {
            // Кнопки остаются выключенными до ухода со страницы
            window.location.assign(editHref.replace("{id}", String(blogId)));
            return;
        }
        setBusy(false);
        setError(storyErrorMessage(result?.response.status, result?.error, labels));
    };

    return (
        <div className="flex flex-col gap-4">
            <Dialog.Title className="text-[1.375em] leading-[120%] font-bold">{labels.title}</Dialog.Title>
            <Dialog.Description className="text-[15px] leading-[140%] text-ink-secondary">{labels.text}</Dialog.Description>
            {error && <p role="alert" className="text-[14px] text-error">{error}</p>}
            <div className="flex flex-wrap gap-3">
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => void create()}
                    className="flex grow cursor-pointer items-center justify-center rounded-[10px] border border-cta bg-cta px-5 py-3 text-label text-white transition-all duration-300 hover:opacity-90 disabled:cursor-default disabled:opacity-70"
                >
                    {busy ? labels.creating : labels.yes}
                </button>
                <button
                    type="button"
                    disabled={busy}
                    onClick={onDecline}
                    className="flex grow cursor-pointer items-center justify-center rounded-[10px] border border-primary bg-white px-5 py-3 text-label text-primary transition-all duration-300 hover:bg-primary hover:text-white disabled:cursor-default disabled:opacity-70"
                >
                    {labels.no}
                </button>
            </div>
        </div>
    );
}

/** «История в журнал» отдельным окном (после отзыва на странице вакансии) */
export function StoryDialog({ reviewId, token, editHref, labels, onClose }: {
    /** null — окно закрыто */
    reviewId: string | null;
    token: string | undefined;
    editHref: string;
    labels: StoryDialogLabels;
    onClose: () => void;
}) {
    return (
        <Dialog.Root open={reviewId !== null} onOpenChange={(value) => !value && onClose()}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[999] flex animate-fade-in justify-center overflow-y-auto bg-black/50 px-4 py-10">
                    <Dialog.Content className="relative w-full max-w-[520px] self-center rounded-[20px] bg-white p-[25px] down-sm:p-5">
                        {reviewId && <StoryPrompt reviewId={reviewId} token={token} editHref={editHref} labels={labels} onDecline={onClose} />}
                    </Dialog.Content>
                </Dialog.Overlay>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
