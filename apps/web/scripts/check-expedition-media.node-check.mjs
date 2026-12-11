import { test } from "node:test";
import assert from "node:assert/strict";
import { checkExpeditionMedia } from "./check-expedition-media.mjs";

const manifest = { kolsky: { prefix: "expeditions/kolsky", videos: ["clip"] } };
const mp4 = new Uint8Array(32); mp4.set([102, 116, 121, 112], 4);
function mock(options = {}) {
    return async (url, request) => {
        if (url.endsWith(".mp4")) {
            assert.equal(request.headers.Range, "bytes=0-31");
            return new Response(mp4, { status: options.status ?? 206, headers: { "content-type": "video/mp4", "content-range": options.range ?? "bytes 0-31/1000" } });
        }
        return new Response(null, { status: options.posterStatus ?? 200, headers: { "content-type": "image/jpeg", "content-length": "10" } });
    };
}
test("проверяет видео и превью из общего списка", async () => {
    await checkExpeditionMedia("https://example.test", manifest, mock());
});
test("останавливает выкладку, когда видео нельзя перематывать", async () => {
    await assert.rejects(checkExpeditionMedia("https://example.test", manifest, mock({ status: 200 })), /выкладка остановлена/);
    await assert.rejects(checkExpeditionMedia("https://example.test", manifest, mock({ range: "bytes 0-30/1000" })), /диапазон байтов/);
});
test("останавливает выкладку при отсутствии превью и пустом списке", async () => {
    await assert.rejects(checkExpeditionMedia("https://example.test", manifest, mock({ posterStatus: 404 })), /HTTP 404/);
    await assert.rejects(checkExpeditionMedia("https://example.test", {}, mock()), /Пустой список/);
});
