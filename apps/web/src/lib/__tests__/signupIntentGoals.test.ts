import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * JS-события контекстолога (behosty, bebolontuer, ragistrationy, registratione,
 * vkontakty, vkontaktee, Chlenstvo): уходят именно как ym(47422282, 'reachGoal', '<id>').
 */
type Ym = (id: number, method: string, goal: string, params?: unknown, callback?: () => void) => void;

const COUNTER = 47422282;

async function load(counter = String(COUNTER)) {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRIKA_ID", counter);
    const session = new Map<string, string>();
    const local = new Map<string, string>();
    const storage = (data: Map<string, string>) => ({
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => void data.set(k, v),
        removeItem: (k: string) => void data.delete(k),
    });
    // Счётчик загружен и отвечает сразу
    const ym = vi.fn<Ym>((_id, _m, _g, _p, callback) => callback?.());
    vi.stubGlobal("window", {
        ym,
        [`yaCounter${counter}`]: {},
        location: { href: "" },
        setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
        setInterval: (fn: () => void, ms: number) => setInterval(fn, ms),
        clearInterval: (id: ReturnType<typeof setInterval>) => clearInterval(id),
        sessionStorage: storage(session),
        localStorage: storage(local),
    });
    const intent = await import("@/lib/signupIntent");
    const metrika = await import("@/components/analytics/YandexMetrika");
    const social = await import("@/lib/socialLogin");
    return { ym, session, intent, metrika, social };
}

/** Отправленные цели по порядку */
const sent = (ym: ReturnType<typeof vi.fn<Ym>>) => ym.mock.calls.filter((call) => call[1] === "reachGoal").map((call) => call[2]);

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe("идентификаторы событий — ровно как у контекстолога", () => {
    it("клики, почта и VK по ролям", async () => {
        const { intent } = await load();
        expect(intent.ROLE_GOALS).toEqual({
            host: { click: "behosty", email: "ragistrationy", vk: "vkontakty" },
            volunteer: { click: "bebolontuer", email: "registratione", vk: "vkontaktee" },
        });
    });
});

describe("регистрация по почте", () => {
    it("пришёл с «Стать организатором» — signup и ragistrationy, намерение сброшено", async () => {
        const { ym, intent, metrika, session } = await load();
        intent.rememberSignupIntent("host");
        const next = vi.fn();
        metrika.reachGoalsThen(intent.signupGoals("email"), next);
        expect(ym).toHaveBeenCalledWith(COUNTER, "reachGoal", "signup", undefined, expect.any(Function));
        expect(ym).toHaveBeenCalledWith(COUNTER, "reachGoal", "ragistrationy", undefined, expect.any(Function));
        expect(next).toHaveBeenCalledOnce();
        expect(session.has("gs.signupIntent")).toBe(false);
    });

    it("пришёл с «Начать сейчас» (волонтёр) — registratione", async () => {
        const { ym, intent, metrika } = await load();
        intent.rememberSignupIntent("volunteer");
        metrika.reachGoalsThen(intent.signupGoals("email"), vi.fn());
        expect(sent(ym)).toEqual(["signup", "registratione"]);
    });

    it("нет намерения — только signup, как раньше", async () => {
        const { ym, intent, metrika } = await load();
        metrika.reachGoalsThen(intent.signupGoals("email"), vi.fn());
        expect(sent(ym)).toEqual(["signup"]);
    });

    it("намерение старше часа — не учитывается", async () => {
        const { ym, intent, metrika } = await load();
        intent.rememberSignupIntent("host", Date.now() - 61 * 60 * 1000);
        metrika.reachGoalsThen(intent.signupGoals("email"), vi.fn());
        expect(sent(ym)).toEqual(["signup"]);
    });

    it("вторая регистрация в той же вкладке — без цели роли", async () => {
        const { ym, intent, metrika } = await load();
        intent.rememberSignupIntent("host");
        metrika.reachGoalsThen(intent.signupGoals("email"), vi.fn());
        metrika.reachGoalsThen(intent.signupGoals("email"), vi.fn());
        expect(sent(ym)).toEqual(["signup", "ragistrationy", "signup"]);
    });

    it("выбор роли в форме важнее кнопки", async () => {
        const { ym, intent, metrika } = await load();
        intent.rememberSignupIntent("host");
        metrika.reachGoalsThen(intent.signupGoals("email", undefined, "volunteer"), vi.fn());
        expect(sent(ym)).toEqual(["signup", "registratione"]);
    });

    it("переход ждёт ответа на обе цели", async () => {
        vi.useFakeTimers();
        const { ym, intent, metrika } = await load();
        const callbacks: Array<() => void> = [];
        ym.mockImplementation((_id, _m, _g, _p, callback) => void (callback && callbacks.push(callback)));
        intent.rememberSignupIntent("host");
        const next = vi.fn();
        metrika.reachGoalsThen(intent.signupGoals("email"), next);
        callbacks[0]?.();
        expect(next).not.toHaveBeenCalled();
        callbacks[1]?.();
        expect(next).toHaveBeenCalledOnce();
        vi.advanceTimersByTime(5000);
        expect(next).toHaveBeenCalledOnce();
    });
});

describe("регистрация через VK", () => {
    const response = (isNew: boolean) => ({ accessToken: "jwt", refresh_token: "r", user: { email: "a@b.c", roles: ["ROLE_USER"] }, isNew });

    it("новый аккаунт, пришёл как организатор — vkontakty", async () => {
        const { ym, intent, social } = await load();
        intent.rememberSignupIntent("host");
        const next = vi.fn();
        social.completeSocialLogin(response(true), "vk", next);
        expect(ym).toHaveBeenCalledWith(COUNTER, "reachGoal", "signup", { method: "vk" }, expect.any(Function));
        expect(ym).toHaveBeenCalledWith(COUNTER, "reachGoal", "vkontakty", undefined, expect.any(Function));
        expect(next).toHaveBeenCalledOnce();
    });

    it("новый аккаунт, пришёл как волонтёр — vkontaktee", async () => {
        const { ym, intent, social } = await load();
        intent.rememberSignupIntent("volunteer");
        social.completeSocialLogin(response(true), "vk", vi.fn());
        expect(sent(ym)).toEqual(["signup", "vkontaktee"]);
    });

    it("повторный вход через VK — ни signup, ни цели роли; намерение остаётся", async () => {
        const { ym, intent, social } = await load();
        intent.rememberSignupIntent("host");
        const next = vi.fn();
        social.completeSocialLogin(response(false), "vk", next);
        expect(sent(ym)).toEqual([]);
        expect(next).toHaveBeenCalledOnce();
        expect(intent.readSignupIntent()).toBe("host");
    });

    it("новый аккаунт без намерения — только signup", async () => {
        const { ym, social } = await load();
        social.completeSocialLogin(response(true), "vk", vi.fn());
        expect(sent(ym)).toEqual(["signup"]);
    });

    it("Яндекс ID — своей цели роли нет, только signup; намерение сброшено", async () => {
        const { ym, intent, social } = await load();
        intent.rememberSignupIntent("volunteer");
        social.completeSocialLogin(response(true), "yandex", vi.fn());
        expect(sent(ym)).toEqual(["signup"]);
        expect(intent.readSignupIntent()).toBeNull();
    });
});

describe("клики «Стать организатором» / «Стать волонтёром»", () => {
    it("цели behosty и bebolontuer", async () => {
        const { ym, intent, metrika } = await load();
        for (const role of ["host", "volunteer"] as const) {
            intent.rememberSignupIntent(role);
            metrika.reachGoalThen(intent.ROLE_GOALS[role].click, undefined, vi.fn());
            expect(intent.readSignupIntent()).toBe(role);
        }
        expect(ym).toHaveBeenCalledWith(COUNTER, "reachGoal", "behosty", undefined, expect.any(Function));
        expect(ym).toHaveBeenCalledWith(COUNTER, "reachGoal", "bebolontuer", undefined, expect.any(Function));
    });

    it("в хранилище — только роль и время", async () => {
        const { intent, session } = await load();
        intent.rememberSignupIntent("host", 1700000000000);
        expect(session.get("gs.signupIntent")).toBe("host:1700000000000");
    });
});

describe("оплата членства — Chlenstvo", () => {
    it("вместе с membership_paid, один раз на платёж", async () => {
        const { ym, metrika } = await load();
        metrika.reachMembershipPaid("pay-1");
        metrika.reachMembershipPaid("pay-1");
        metrika.reachMembershipPaid("pay-2");
        expect(sent(ym)).toEqual(["membership_paid", "Chlenstvo", "membership_paid", "Chlenstvo"]);
        expect(ym).toHaveBeenCalledWith(COUNTER, "reachGoal", "Chlenstvo", undefined);
    });
});

describe("без счётчика (стенды, локально)", () => {
    it("Метрика не вызывается, переход сразу", async () => {
        const { ym, intent, metrika } = await load("");
        intent.rememberSignupIntent("host");
        const next = vi.fn();
        metrika.reachGoalsThen(intent.signupGoals("email"), next);
        metrika.reachMembershipPaid("pay-1");
        expect(ym).not.toHaveBeenCalled();
        expect(next).toHaveBeenCalledOnce();
    });
});
