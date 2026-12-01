"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";

import { NavAnchor } from "@/components/ui/NavAnchor";
import { ROLE_GOALS, rememberSignupIntent, type SignupRole } from "@/lib/signupIntent";

import { reachGoal, reachGoalThen } from "./YandexMetrika";

/** Обычный клик левой кнопкой без клавиш — переход в этой же вкладке */
function sameTabClick(event: MouseEvent<HTMLAnchorElement>): boolean {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.currentTarget.target !== "_blank";
}

/**
 * Клик по «Стать организатором» / «Стать волонтёром»: цель клика
 * (behosty / bebolontuer) и намерение для цели регистрации (lib/signupIntent).
 * Переход в этой вкладке ждёт ответа счётчика (как оплата и регистрация),
 * без счётчика — сразу. Вид и адрес ссылки не меняются.
 */
export function SignupIntentLink({ role, href, nav = false, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    role: SignupRole;
    href: string;
    /** Ссылка меню: на своей же странице — отметка «вы здесь» (NavAnchor) */
    nav?: boolean;
}) {
    const handle = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        rememberSignupIntent(role);
        const goal = ROLE_GOALS[role].click;
        if (!sameTabClick(event)) {
            reachGoal(goal);
            return;
        }
        event.preventDefault();
        reachGoalThen(goal, undefined, () => {
            window.location.href = href;
        });
    };
    const Anchor = nav ? NavAnchor : "a";
    return <Anchor href={href} onClick={handle} {...rest} />;
}
