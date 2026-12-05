"use client";

import { useState } from "react";

import { reviewAnswers, type ReviewQuestionKey } from "@/lib/reviewAnswers";

export interface ReviewBodyLabels {
    /** Заголовки вопросов */
    questions: Record<ReviewQuestionKey, string>;
    readMore: string;
    collapse: string;
    readStory: string;
}

/**
 * Текст отзыва о вакансии. Новый («Отзывы v2») — первый ответ с заголовком вопроса свёрнутым и
 * «Читать полностью» → все ответы с заголовками вопросов; есть опубликованная
 * история — ссылка «Читать историю целиком». Старый (ответов нет) — одним
 * текстом, как раньше.
 */
export function ReviewBody({ description, answers, storyHref, labels, className = "text-[14px] font-medium" }: {
    description: string | null | undefined;
    answers: readonly { key: string; text: string }[] | null | undefined;
    /** Адрес опубликованной истории (/blog/{slug}) или null */
    storyHref?: string | null;
    labels: ReviewBodyLabels;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const list = reviewAnswers(answers);
    const story = storyHref ? (
        <a href={storyHref} className="w-fit text-[14px] font-medium text-primary underline-offset-2 hover:underline">{labels.readStory}</a>
    ) : null;

    if (list.length === 0) {
        return (
            <>
                <p className={`${className} whitespace-pre-line`}>{description}</p>
                {story}
            </>
        );
    }

    const [first] = list;
    // Свёрнуто — только первый ответ в четыре строки; «Читать полностью» — если есть что раскрывать
    const more = list.length > 1 || (first?.text.length ?? 0) > 240;
    return (
        <div className="flex flex-col gap-2">
            {open ? (
                <div className="flex flex-col gap-3">
                    {list.map((answer) => (
                        <div key={answer.key} className="flex flex-col gap-1">
                            <h4 className="text-[14px] font-bold text-ink-secondary">{labels.questions[answer.key]}</h4>
                            <p className={`${className} whitespace-pre-line`}>{answer.text}</p>
                        </div>
                    ))}
                </div>
            ) : (
                first && (
                    // Свёрнуто — тоже с заголовком вопроса, как в приложении
                    <div className="flex flex-col gap-1">
                        <h4 className="text-[14px] font-bold text-ink-secondary">{labels.questions[first.key]}</h4>
                        <p className={`${className} line-clamp-4 whitespace-pre-line break-words`}>{first.text}</p>
                    </div>
                )
            )}
            {more && (
                <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="w-fit cursor-pointer text-[14px] font-medium text-primary hover:underline">
                    {open ? labels.collapse : labels.readMore}
                </button>
            )}
            {story}
        </div>
    );
}
