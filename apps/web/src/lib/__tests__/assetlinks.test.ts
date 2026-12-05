/**
 * Digital Asset Links: ссылки goodsurfing.org/offers/… и т. п. открывают
 * приложение Android (gs-mobile, intentFilters с autoVerify) без вопроса
 * «чем открыть». Google проверяет файл /.well-known/assetlinks.json.
 *
 * Отпечатки: ключ Play App Signing (сборки из Google Play, Play Console →
 * «Целостность приложения») и ключ загрузки EAS (APK из RuStore и прямая
 * установка). Без любого из них ссылки в такой сборке не проверятся.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

type Statement = {
    relation: string[];
    target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] };
};

const file = join(__dirname, "../../../public/.well-known/assetlinks.json");
const statements = JSON.parse(readFileSync(file, "utf8")) as Statement[];

describe("assetlinks.json", () => {
    it("связывает сайт с боевым приложением Android", () => {
        const app = statements.find((item) => item.target.package_name === "org.goodsurfing.app");
        expect(app?.relation).toContain("delegate_permission/common.handle_all_urls");
        expect(app?.target.namespace).toBe("android_app");
    });

    it("оба ключа подписи: Play App Signing и ключ загрузки EAS", () => {
        const app = statements.find((item) => item.target.package_name === "org.goodsurfing.app");
        expect(app?.target.sha256_cert_fingerprints).toEqual(
            expect.arrayContaining([
                "42:C6:D5:90:C5:AD:FA:E8:F2:25:A8:C9:B5:6F:0B:92:D8:90:60:2C:E4:47:FE:9A:09:E1:81:67:D8:BA:96:A6",
                "08:C9:3A:C8:8C:C3:2C:64:BF:1A:D8:DC:22:97:67:A2:54:F2:2A:78:1E:5F:15:18:1A:70:D1:67:7B:2A:A7:43",
            ]),
        );
    });

    it("отпечатки SHA-256 в формате AA:BB:… (32 байта, заглавные)", () => {
        for (const item of statements) {
            expect(item.target.sha256_cert_fingerprints.length).toBeGreaterThan(0);
            for (const fingerprint of item.target.sha256_cert_fingerprints) {
                expect(fingerprint).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
            }
        }
    });
});
