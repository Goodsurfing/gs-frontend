import { describe, expect, it } from "vitest";

import { isStorageOriginal } from "../Avatar";

describe("аватар: исходник из хранилища ужимается при показе", () => {
    it("старое фото без уменьшенной копии — исходник", () => {
        expect(isStorageOriginal("https://storage.yandexcloud.net/gs-media-prod/media/legacy/users/060c6cac06def82038dc1fca9ce7358e.jpg")).toBe(true);
    });

    it("уменьшенная копия и чужие адреса — как есть", () => {
        expect(isStorageOriginal("https://storage.yandexcloud.net/gs-media-prod/media/thumbnails/small/img-0260.webp")).toBe(false);
        expect(isStorageOriginal("/web/images/placeholder-missing.svg")).toBe(false);
        expect(isStorageOriginal("https://sun9-1.userapi.com/avatar.jpg")).toBe(false);
    });
});
