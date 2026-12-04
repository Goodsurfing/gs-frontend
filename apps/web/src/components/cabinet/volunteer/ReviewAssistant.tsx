"use client";

import { useEffect, useState } from "react";

import { browserApi } from "@/lib/browserApi";
import type { ReviewQuestionKey } from "@/lib/reviewAnswers";

export interface ReviewAssistantLabels {
    title: string;
    write: string;
    writing: string;
    hint: string;
    limit: string;
    failed: string;
    /** Подсказки: сначала хорошее, потом минусы */
    good: string[];
    bad: string[];
}

export interface ReviewAssistantState {
    enabled: boolean;
    tags: string[];
    toggle: (tag: string) => void;
    /** Вопрос, ответ на который сейчас пишется */
    busy: ReviewQuestionKey | null;
    message: string | null;
    /** Ответ на вопрос отзыва; null — не получилось (сообщение — в message) */
    write: (question: ReviewQuestionKey) => Promise<string | null>;
}

/**
 * Помощник отзыва (GS-256, «Отзывы v2»): волонтёр отмечает подсказки
 * («дружная команда», «тяжёлая работа») и нажимает «Помочь с ответом» у
 * нужного вопроса — помощник пишет ответ именно на этот вопрос, текст встаёт в
 * поле, волонтёр правит и отправляет сам. Выключен, если помощники выключены.
 */
export function useReviewAssistant({ token, vacancyId, rating, labels }: {
    token: string | undefined;
    vacancyId: number | null;
    rating: number | null;
    labels: ReviewAssistantLabels | undefined;
}): ReviewAssistantState {
    const [available, setAvailable] = useState(false);
    const [tags, setTags] = useState<string[]>([]);
    const [busy, setBusy] = useState<ReviewQuestionKey | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const wanted = vacancyId !== null && !!labels;

    useEffect(() => {
        if (!wanted) return;
        let cancelled = false;
        void browserApi(token).GET("/api/v1/assistant/status")
            .then(({ data }) => !cancelled && setAvailable(!!(data as { enabled?: boolean } | undefined)?.enabled))
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [token, wanted]);

    const toggle = (tag: string) => setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));

    const write = async (question: ReviewQuestionKey) => {
        if (!labels || vacancyId === null || !rating || busy) return null;
        setBusy(question);
        setMessage(null);
        const response = await browserApi(token).POST("/api/v1/assistant/review-text", {
            body: { vacancy: vacancyId, rating, tags, question, lang: document.documentElement.lang || "ru" } as never,
        }).catch(() => null);
        setBusy(null);
        const text = (response?.data as { text?: string } | undefined)?.text;
        if (text) {
            setMessage(labels.hint);
            return text;
        }
        setMessage(response?.response.status === 429 ? labels.limit : labels.failed);
        return null;
    };

    return { enabled: wanted && available && !!rating, tags, toggle, busy, message, write };
}

/** Подсказки помощника над вопросами отзыва; нет блока, пока помощник недоступен или нет оценки */
export function ReviewAssistant({ state, labels }: { state: ReviewAssistantState; labels: ReviewAssistantLabels }) {
    if (!state.enabled) return null;

    const chip = (tag: string, bad: boolean) => {
        const on = state.tags.includes(tag);
        return (
            <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => state.toggle(tag)}
                className={`cursor-pointer rounded-full border px-2.5 py-1 text-[12px] transition-colors ${on ? (bad ? "border-error bg-status-rejected/40 text-error" : "border-primary bg-primary text-white") : "border-accent-bg bg-white text-ink-tertiary hover:border-primary"}`}
            >
                {tag}
            </button>
        );
    };

    return (
        <div className="flex w-full flex-col gap-2 rounded-[10px] bg-field p-3 text-left">
            <span className="text-[13px] font-semibold text-ink-secondary">{labels.title}</span>
            <div className="flex flex-wrap gap-1.5">
                {labels.good.map((tag) => chip(tag, false))}
                {labels.bad.map((tag) => chip(tag, true))}
            </div>
            {state.message && <span role="status" className="text-[12px] text-caption">{state.message}</span>}
        </div>
    );
}
