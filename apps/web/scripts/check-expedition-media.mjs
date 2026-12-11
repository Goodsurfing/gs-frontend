import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

/** Проверка файлов, на которые указывает страница: публичный доступ, тип и перемотка. */
export async function checkExpeditionMedia(baseUrl, manifest, fetcher = fetch) {
    const failures = [];
    if (!manifest || typeof manifest !== "object" || !Object.keys(manifest).length) throw new Error("Пустой список медиа экспедиций");
    for (const [expedition, { prefix, videos }] of Object.entries(manifest)) {
        if (!prefix || !Array.isArray(videos) || !videos.length) throw new Error(`Пустой список видео: ${expedition}`);
        for (const name of videos) {
            for (const [extension, type] of [["mp4", "video/mp4"], ["jpg", "image/jpeg"]]) {
                const url = `${baseUrl}/${prefix}/${name}.${extension}`;
                try {
                    const video = extension === "mp4";
                    const response = await fetcher(url, { method: video ? "GET" : "HEAD", headers: video ? { Range: "bytes=0-31" } : {}, signal: AbortSignal.timeout(15000) });
                    const contentType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
                    if (response.status !== (video ? 206 : 200) || contentType !== type) throw new Error(`HTTP ${response.status}, тип ${contentType ?? "не указан"}`);
                    if (video) {
                        if (!/^bytes 0-31\/[1-9]\d*$/i.test(response.headers.get("content-range") ?? "")) throw new Error("сервер не подтвердил диапазон байтов");
                        const bytes = new Uint8Array(await response.arrayBuffer());
                        if (bytes.length !== 32 || new TextDecoder().decode(bytes.slice(4, 8)) !== "ftyp") throw new Error("файл не похож на MP4");
                    } else if (Number(response.headers.get("content-length")) <= 0) throw new Error("пустое превью");
                } catch (error) {
                    failures.push(`${url}: ${error instanceof Error ? error.message : String(error)}`);
                }
            }
        }
    }
    if (failures.length) throw new Error(`Медиа недоступны; выкладка остановлена:\n${failures.join("\n")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        const manifest = JSON.parse(await readFile(new URL("../src/lib/expedition-media.json", import.meta.url), "utf8"));
        await checkExpeditionMedia("https://storage.yandexcloud.net/gs-media-prod", manifest);
        console.log("Медиа экспедиций доступны в продовом S3, перемотка поддерживается.");
    } catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exitCode = 1;
    }
}
