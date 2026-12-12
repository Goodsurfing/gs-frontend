"use client";

import { useCallback, useState } from "react";

import { DuoPanel } from "./DuoPanel";
import { type DuoLabels, fill } from "./duo";
import type { TestMailLabels } from "@/lib/testMail";

const greenButton = "inline-flex items-center justify-center rounded-[10px] border border-cta bg-cta px-[50px] py-2.5 text-center text-[16px] leading-[120%] text-white no-underline transition-all duration-300 hover:bg-white hover:text-cta";

/**
 * «Едете вдвоём?» под тарифами волонтёра — только если тариф «на двоих»
 * включён в админке (цена — из API, меняется там же). Вошедшему с «на двоих»
 * здесь же — ссылка-приглашение или кто присоединился. Тем, у кого «на двоих»
 * уже есть (оплатил или присоединился), предложение купить ещё раз не показываем.
 */
export function DuoOffer({ price, payHref, inviteBase, labels, mailNote }: {
    price: number | null;
    payHref: string;
    inviteBase: string;
    labels: DuoLabels;
    /** Подсказка «письмо придёт в бот клуба» — только на стейдже */
    mailNote?: TestMailLabels | null;
}) {
    const [hasDuo, setHasDuo] = useState(false);
    // Стабильная ссылка: DuoPanel перезапрашивает данные при смене onRole
    const onRole = useCallback((role: string | null) => setHasDuo(role !== null), []);
    return (
        <section className="bg-white">
            <div className="mx-auto flex max-w-[1150px] flex-col gap-6 px-5 py-10 down-md:gap-0 down-md:py-0">
                {price !== null && !hasDuo && (
                    <div className="flex items-center gap-8 rounded-xl bg-[#f5f7f5] p-7 down-md:hidden">
                        <div className="min-w-0 flex-1">
                            <h2 className="mb-2 text-[1.5rem] leading-[1.3] font-bold text-[#1a1a1a] down-md:text-[1.25rem]">{labels["offer-title"]}</h2>
                            <p className="text-[1rem] leading-[1.6] text-[#424242]">{labels["offer-text"]}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-center gap-3 down-md:items-stretch">
                            <p className="text-center">
                                <span className="block text-[1.375rem] font-bold whitespace-nowrap text-[#212121]">{fill(labels["offer-price"], { price: price.toLocaleString("ru-RU") })}</span>
                                <span className="text-[0.875rem] text-[#86909a]">{fill(labels["offer-per-person"], { price: Math.round(price / 2).toLocaleString("ru-RU") })}</span>
                            </p>
                            <a href={payHref} className={greenButton}>{labels["offer-button"]}</a>
                        </div>
                    </div>
                )}
                {/* Якорь #duo — ссылка «Пригласить второго участника» из кабинета (GS-294) */}
                <div id="duo" className="scroll-mt-[100px]">
                    <DuoPanel inviteBase={inviteBase} labels={labels} mailNote={mailNote} onRole={onRole} />
                </div>
            </div>
        </section>
    );
}
