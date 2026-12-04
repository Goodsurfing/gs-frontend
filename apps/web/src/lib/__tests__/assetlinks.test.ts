/**
 * Digital Asset Links: ссылки goodsurfing.org/offers/… и т. п. открывают
 * приложение Android (gs-mobile, intentFilters с autoVerify) без вопроса
 * «чем открыть». Google проверяет файл /.well-known/assetlinks.json.
 *
 * Отпечатки: ключ загрузки EAS (сборки, подписанные им самим) и ключ
 * Play App Signing — его владелец берёт в Play Console → «Целостность
 * приложения» после первой загрузки и добавляет сюда второй строкой.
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

    it("отпечатки SHA-256 в формате AA:BB:… (32 байта, заглавные)", () => {
        for (const item of statements) {
            expect(item.target.sha256_cert_fingerprints.length).toBeGreaterThan(0);
            for (const fingerprint of item.target.sha256_cert_fingerprints) {
                expect(fingerprint).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
            }
        }
    });
});
