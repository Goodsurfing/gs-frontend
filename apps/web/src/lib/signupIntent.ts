/**
 * Намерение «стать хостом / волонтёром» для целей Метрики (запрос
 * контекстолога, 01.12.2026). Клик по кнопке-призыву запоминает роль в
 * sessionStorage (только роль и время, без личных данных), а завершение
 * регистрации — по почте или через VK — отправляет цель этой роли. Нет
 * намерения — ролевая цель не отправляется, общая «signup» уходит как раньше.
 * В форме регистрации выбора роли нет; появится — передавать его в signupGoals
 * (выбор в форме важнее кнопки).
 */
import type { GoalCall, MetrikaGoal } from "@/components/analytics/YandexMetrika";
import { storageGet, storageRemove, storageSet } from "@/lib/safeStorage";

export type SignupRole = "host" | "volunteer";
export type SignupMethod = "email" | "vk" | "yandex";

const KEY = "gs.signupIntent";
/** Намерение живёт час: кликнул вчера, зарегистрировался сегодня — уже не из-за кнопки */
const TTL_MS = 60 * 60 * 1000;

/** Идентификаторы JS-событий — ровно как их завёл контекстолог (регистр и написание важны) */
export const ROLE_GOALS = {
    host: { click: "behosty", email: "ragistrationy", vk: "vkontakty" },
    volunteer: { click: "bebolontuer", email: "registratione", vk: "vkontaktee" },
} as const satisfies Record<SignupRole, { click: MetrikaGoal; email: MetrikaGoal; vk: MetrikaGoal }>;

export function rememberSignupIntent(role: SignupRole, now = Date.now()) {
    storageSet(KEY, `${role}:${now}`, "session");
}

export function readSignupIntent(now = Date.now()): SignupRole | null {
    const [role, at] = (storageGet(KEY, "session") ?? "").split(":");
    if (role !== "host" && role !== "volunteer") return null;
    const time = Number(at);
    if (!Number.isFinite(time) || now - time > TTL_MS || now < time) return null;
    return role;
}

export function forgetSignupIntent() {
    storageRemove(KEY, "session");
}

/**
 * Цели завершённой регистрации: всегда «signup» (как раньше), плюс цель роли,
 * если она известна и для способа входа есть своя цель (у Яндекс ID нет).
 * Намерение сбрасывается — следующая регистрация в этой вкладке без клика его не получит.
 */
export function signupGoals(method: SignupMethod, signupParams?: Record<string, unknown>, formRole?: SignupRole | null): GoalCall[] {
    const role = formRole ?? readSignupIntent();
    forgetSignupIntent();
    const goals: GoalCall[] = [{ goal: "signup", params: signupParams }];
    if (role && method !== "yandex") goals.push({ goal: ROLE_GOALS[role][method] });
    return goals;
}
