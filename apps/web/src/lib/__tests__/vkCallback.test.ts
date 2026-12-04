import { describe, expect, it } from "vitest";

import { readVkCallback, shouldExchange, stripVkCallback } from "../vkCallback";

const back = "?code=vk2.a.abc&expires_in=600&device_id=dev1&state=s1&ext_id=e%2F1&type=code_v2";

describe("readVkCallback", () => {
    it("код и device_id из возврата VK", () => {
        expect(readVkCallback(back)).toEqual({ code: "vk2.a.abc", deviceId: "dev1" });
    });

    it("не возврат VK — null", () => {
        expect(readVkCallback("")).toBeNull();
        expect(readVkCallback("?next=offer&nextId=1")).toBeNull();
        expect(readVkCallback("?code=x&device_id=y")).toBeNull();
        expect(readVkCallback("?code=x&type=code_v2")).toBeNull();
    });
});

describe("stripVkCallback", () => {
    it("убирает параметры VK и оставляет остальные", () => {
        expect(stripVkCallback(`https://goodsurfing.org/signin${back}&next=offer&nextId=5`)).toBe("/signin?next=offer&nextId=5");
        expect(stripVkCallback(`https://goodsurfing.org/en/signup${back}`)).toBe("/en/signup");
    });

    it("убирать нечего — null (адрес не трогаем)", () => {
        expect(stripVkCallback("https://goodsurfing.org/signin?next=offer")).toBeNull();
    });
});

describe("shouldExchange", () => {
    const callback = { code: "vk2.a.abc", deviceId: "dev1" };

    it("обмен — когда есть verifier и код новый", () => {
        expect(shouldExchange(callback, "verifier", null)).toBe(true);
        expect(shouldExchange(callback, "verifier", "vk2.a.old")).toBe(true);
    });

    it("тот же код второй раз не обмениваем («Назад», перезагрузка)", () => {
        expect(shouldExchange(callback, "verifier", "vk2.a.abc")).toBe(false);
    });

    it("без verifier, с которым начинали вход, не обмениваем", () => {
        expect(shouldExchange(callback, null, null)).toBe(false);
    });

    it("не возврат VK — не обмениваем", () => {
        expect(shouldExchange(null, "verifier", null)).toBe(false);
    });
});
