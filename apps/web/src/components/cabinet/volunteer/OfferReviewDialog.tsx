"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { type ReactNode, useRef, useState } from "react";

import { ImagesUploader, type ImagesUploaderLabels } from "@/components/cabinet/ImagesUploader";
import { ReviewAnswersFields, type ReviewAnswersFieldsLabels } from "@/components/reviews/ReviewAnswersFields";
import { type StoryDialogLabels, StoryPrompt } from "@/components/reviews/StoryDialog";
import type { UploadedMedia } from "@/lib/mediaUpload";
import { answersBody, EMPTY_ANSWERS, hasAnswer, type ReviewAnswerValues, tooLong } from "@/lib/reviewAnswers";

import { type ReviewAssistantLabels, ReviewAssistant, useReviewAssistant } from "./ReviewAssistant";
import { STAR, STAR_BORDER } from "./StarRating";

export interface OfferReviewDialogLabels {
    title: string;
    rating: string;
    hint: string;
    send: string;
    sent: string;
    close: string;
    /** Вопросы отзыва («Отзывы v2») */
    answers: ReviewAnswersFieldsLabels;
    /** Нет ни одного ответа / ответ длиннее лимита */
    needAnswer: string;
    tooLong: string;
    /** «История в журнал» после длинного отзыва */
    story: StoryDialogLabels;
    /** Помощник отзыва (GS-256) */
    assistant?: ReviewAssistantLabels;
}

export interface OfferReviewDraft {
    rating: number;
    answers: Partial<ReviewAnswerValues>;
    imageIds: string[];
}

/** Итог отправки: текст ошибки или созданный отзыв (id и предлагать ли историю) */
export type OfferReviewSendResult = { error: string } | { id: string | null; storySuggested: boolean };

/**
 * Окно «Оставьте отзыв» о вакансии («Отзывы v2»): карточка вакансии, оценка
 * звёздами, четыре вопроса по 600 знаков (хотя бы один ответ). С photos — ещё
 * фото к отзыву (до 10): пока фото загружаются, отправить нельзя; при закрытии
 * окна загрузки отменяются. После отправки — сообщение об успехе, а если
 * бэкенд предложил историю (storySuggested) — «Хотите опубликовать в журнале?».
 */
export function OfferReviewDialog({ open, offer, trip = null, initialRating = null, labels, photos, onSend, onClose, assistant, storyEditHref }: {
    open: boolean;
    /** Помощник отзыва: для какой вакансии и с каким входом */
    assistant?: { token: string | undefined; vacancyId: number };
    /** Оценка, уже выбранная в письме «Как всё прошло?» */
    initialRating?: number | null;
    /** Карточка вакансии над оценкой */
    offer: ReactNode;
    /** О какой поездке отзыв — под заголовком окна: «Ферма · Поездка 01.06.2025 – 20.06.2025» */
    trip?: string | null;
    labels: OfferReviewDialogLabels;
    /** Фото к отзыву: токен для загрузки, подписи загрузчика и текст ошибки загрузки */
    photos?: { token: string | undefined; labels: ImagesUploaderLabels; error: string };
    /** Отправка */
    onSend: (review: OfferReviewDraft) => Promise<OfferReviewSendResult>;
    onClose: () => void;
    /** Редактор статьи волонтёра с {id} — для «истории в журнал» */
    storyEditHref: string;
}) {
    const [rating, setRating] = useState<number | null>(open ? initialRating : null);
    const [answers, setAnswers] = useState<ReviewAnswerValues>(EMPTY_ANSWERS);
    // При открытии окна — оценка из письма (если пришли по ссылке)
    const [wasOpen, setWasOpen] = useState(open);
    if (open !== wasOpen) {
        setWasOpen(open);
        if (open) setRating(initialRating);
    }
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState<{ id: string | null; storySuggested: boolean } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [images, setImages] = useState<UploadedMedia[]>([]);
    const [uploading, setUploading] = useState(false);
    // Загрузчик пересоздаётся на каждое открытие: его загрузки отменяются вместе с окном
    const [round, setRound] = useState(0);
    // Номер «сеанса» окна: ответ отправки, пришедший после закрытия, не должен попасть в следующее окно
    const session = useRef(0);
    const helper = useReviewAssistant({ token: assistant?.token, vacancyId: assistant?.vacancyId ?? null, rating, labels: labels.assistant });

    const answered = hasAnswer(answers);
    const long = tooLong(answers);
    const formError = !answered ? labels.needAnswer : long ? labels.tooLong : null;

    const close = () => {
        session.current += 1;
        setRound((value) => value + 1);
        setUploading(false);
        setBusy(false);
        setRating(null);
        setAnswers(EMPTY_ANSWERS);
        setImages([]);
        setSent(null);
        setError(null);
        onClose();
    };

    const send = async () => {
        if (!rating || busy || uploading || formError) return;
        setBusy(true);
        setError(null);
        const current = session.current;
        const result = await onSend({ rating, answers: answersBody(answers), imageIds: images.map((image) => image.id) });
        if (current !== session.current) return;
        setBusy(false);
        if ("error" in result) {
            // Ответы не стираем — их можно поправить и отправить снова
            setError(result.error);
            return;
        }
        setRating(null);
        setAnswers(EMPTY_ANSWERS);
        setImages([]);
        setSent(result);
    };

    return (
        <Dialog.Root open={open} onOpenChange={(value) => !value && close()}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[999] flex animate-fade-in justify-center overflow-y-auto bg-black/50 py-10">
                    {/* Описание окна — поездка (если есть); без него — явно без описания, чтобы Radix не предупреждал.
                        my-auto, а не self-center: окно выше экрана (четыре вопроса) начинается сверху и листается,
                        иначе его верх с заголовком уходил за край без прокрутки */}
                    <Dialog.Content {...(trip && !sent ? {} : { "aria-describedby": undefined })} className="relative my-auto">
                        <Dialog.Close aria-label={labels.close} className="absolute top-0 -right-10 cursor-pointer text-white down-md:top-[-12%] down-md:right-[5%] down-md:bottom-[110%]">
                            <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className="block fill-current">
                                <path fillRule="evenodd" clipRule="evenodd" d="M14 1.41 12.59 0 7 5.59 1.41 0 0 1.41 5.59 7 0 12.59 1.41 14 7 8.41 12.59 14 14 12.59 8.41 7 14 1.41Z" />
                            </svg>
                        </Dialog.Close>
                        <div className="box-border flex w-[min(600px,calc(100vw-30px))] flex-col gap-[15px] rounded-[20px] bg-white p-[25px] down-sm:p-4">
                            {sent?.storySuggested && sent.id ? (
                                <StoryPrompt reviewId={sent.id} token={assistant?.token ?? photos?.token} editHref={storyEditHref} labels={labels.story} onDecline={close} />
                            ) : sent ? <Dialog.Title className="text-[1.5em] font-bold">{labels.sent}</Dialog.Title> : (
                                <>
                                    <div className="flex flex-col gap-1">
                                        <Dialog.Title className="text-[1.5em] font-bold">{labels.title}</Dialog.Title>
                                        {trip && <Dialog.Description className="text-[14px] font-medium break-words text-ink-secondary">{trip}</Dialog.Description>}
                                    </div>
                                    {offer}
                                    <div role="radiogroup" aria-label={labels.rating} className="flex">
                                        {[1, 2, 3, 4, 5].map((value) => (
                                            <button
                                                key={value}
                                                type="button"
                                                role="radio"
                                                aria-checked={rating === value}
                                                aria-label={String(value)}
                                                onClick={() => setRating(value)}
                                                className={`cursor-pointer ${rating !== null && value <= rating ? "text-[#FED81C]" : "text-black/26"}`}
                                            >
                                                <svg aria-hidden viewBox="0 0 24 24" className="block h-[1.875rem] w-[1.875rem] fill-current"><path d={rating !== null && value <= rating ? STAR : STAR_BORDER} /></svg>
                                            </button>
                                        ))}
                                    </div>
                                    {assistant && labels.assistant && <ReviewAssistant state={helper} labels={labels.assistant} />}
                                    <ReviewAnswersFields
                                        values={answers}
                                        onChange={(key, text) => setAnswers((prev) => ({ ...prev, [key]: text }))}
                                        labels={labels.answers}
                                        assistant={assistant && labels.assistant ? helper : undefined}
                                    />
                                    {photos && (
                                        <ImagesUploader
                                            key={round}
                                            items={images}
                                            token={photos.token}
                                            labels={photos.labels}
                                            onUpload={async (media) => setImages((prev) => [...prev, ...media])}
                                            onDelete={(id) => setImages((prev) => prev.filter((image) => image.id !== id))}
                                            onBusyChange={setUploading}
                                            onError={(message) => setError(message ?? photos.error)}
                                        />
                                    )}
                                    {error && <p role="alert" className="text-[0.875rem] text-error">{error}</p>}
                                    {!rating && <p className="text-[14px] text-error">{labels.hint}</p>}
                                    {/* Пока нет ни одного ответа — подсказка, ответ длиннее лимита — ошибка; кнопка выключена */}
                                    {rating && formError && <p className={`text-[14px] ${long ? "text-error" : "text-caption"}`}>{formError}</p>}
                                    <button
                                        type="button"
                                        onClick={send}
                                        disabled={!rating || busy || uploading || !!formError}
                                        className="flex cursor-pointer items-center justify-center rounded-[10px] border border-primary bg-primary px-[100px] py-3 text-center text-label text-white transition-all duration-300 hover:bg-white hover:text-primary disabled:cursor-default disabled:opacity-70 disabled:hover:bg-primary disabled:hover:text-white down-lg:w-full down-lg:px-[15px]"
                                    >
                                        {labels.send}
                                    </button>
                                </>
                            )}
                        </div>
                    </Dialog.Content>
                </Dialog.Overlay>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
