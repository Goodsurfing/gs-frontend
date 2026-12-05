"use client";

import { useId } from "react";

import type { ReviewAssistantState } from "@/components/cabinet/volunteer/ReviewAssistant";
import { MAX_ANSWER_LENGTH, REVIEW_QUESTION_KEYS, type ReviewAnswerValues, type ReviewQuestionKey, type ReviewQuestionLabels } from "@/lib/reviewAnswers";

export interface ReviewAnswersFieldsLabels {
    questions: ReviewQuestionLabels;
    /** «до 600 знаков» — для экранного диктора у счётчика */
    upTo: string;
    /** Кнопка помощника у поля и её состояние «пишу» */
    assistant: string;
    writing: string;
}

function AnswerField({ questionKey, value, onChange, labels, assistant, disabled }: {
    questionKey: ReviewQuestionKey;
    value: string;
    onChange: (text: string) => void;
    labels: ReviewAnswersFieldsLabels;
    assistant?: ReviewAssistantState;
    disabled?: boolean;
}) {
    const id = useId();
    const question = labels.questions[questionKey];
    const length = value.length;
    const over = length > MAX_ANSWER_LENGTH;
    return (
        <div className="flex w-full flex-col">
            {/* Кнопка помощника всегда под вопросом: при переносе по ширине она прыгала то вправо, то вниз */}
            <div className="mb-1.5 flex flex-col items-start gap-1.5">
                <label htmlFor={id} className="text-[0.9375rem] font-semibold text-ink-secondary">{question.title}</label>
                {assistant?.enabled && (
                    <button
                        type="button"
                        disabled={!!assistant.busy || disabled}
                        onClick={async () => {
                            const text = await assistant.write(questionKey);
                            if (text) onChange(text.slice(0, MAX_ANSWER_LENGTH));
                        }}
                        className="h-7 cursor-pointer rounded-full border border-primary bg-white px-2.5 text-[12px] font-medium text-primary hover:bg-primary hover:text-white disabled:cursor-default disabled:opacity-60"
                    >
                        {assistant.busy === questionKey ? labels.writing : labels.assistant}
                    </button>
                )}
            </div>
            <textarea
                id={id}
                value={value}
                maxLength={MAX_ANSWER_LENGTH}
                placeholder={question.hint}
                disabled={disabled}
                aria-describedby={`${id}-count`}
                aria-invalid={over}
                onChange={(event) => onChange(event.target.value)}
                className="box-border h-[6.5rem] w-full resize-y rounded-[10px] border border-[#82949F] p-3 text-[16px] leading-[1.35] outline-none placeholder:text-[14px] placeholder:text-caption focus:border-primary disabled:cursor-not-allowed disabled:bg-disabled"
            />
            <span id={`${id}-count`} className={`mt-1 self-end text-[12px] tabular-nums ${over ? "text-error" : "text-caption"}`}>
                <span aria-hidden>{`${length}/${MAX_ANSWER_LENGTH}`}</span>
                <span className="sr-only">{`${length}, ${labels.upTo}`}</span>
            </span>
        </div>
    );
}

/**
 * Четыре вопроса отзыва о вакансии («Отзывы v2»): заголовок, подсказка в поле,
 * счётчик «N/600»; у каждого поля — кнопка помощника, если он доступен.
 */
export function ReviewAnswersFields({ values, onChange, labels, assistant, disabled }: {
    values: ReviewAnswerValues;
    onChange: (key: ReviewQuestionKey, text: string) => void;
    labels: ReviewAnswersFieldsLabels;
    assistant?: ReviewAssistantState;
    disabled?: boolean;
}) {
    return (
        <div className="flex w-full flex-col gap-4">
            {REVIEW_QUESTION_KEYS.map((key) => (
                <AnswerField key={key} questionKey={key} value={values[key]} onChange={(text) => onChange(key, text)} labels={labels} assistant={assistant} disabled={disabled} />
            ))}
        </div>
    );
}
