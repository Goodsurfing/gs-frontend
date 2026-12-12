import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined }) }));

import { parseOffersFilters } from "@/lib/offersFilters";

import { type FilterBarLabels, OffersFilterBar } from "../OffersFilterBar";

const labels: FilterBarLabels = {
    from: "Дата начала", to: "Дата окончания", fromShort: "Заезд с", toShort: "Выезд до", notSet: "Не задано",
    categories: "Направление", duration: "Срок", durationValue: "от {{min}} до {{max}}", days: "дн.", extra: "Ещё",
    withChildren: "С детьми", verifiedHost: "Проверенный", fullYear: "Круглый год", languages: "Языки", provided: "Предоставляется",
    housing: "Жильё", food: "Еда", travel: "Дорога", apply: "Применить", reset: "Очистить все",
};

const render = (stacked: boolean) => renderToString(
    <OffersFilterBar basePath="/offers-map" filters={parseOffersFilters({})} categories={[]} languages={[]} labels={labels} stacked={stacked} />,
);

describe("даты в фильтре вакансий", () => {
    it("телефон: подписи «Заезд с» / «Выезд до» видны над полями (Оля, 03.12.2026)", () => {
        const html = render(true);
        expect(html).toMatch(/<span class="[^"]*text-caption[^"]*">Заезд с<\/span><input type="date"/);
        expect(html).toMatch(/<span class="[^"]*text-caption[^"]*">Выезд до<\/span><input type="date"/);
        expect(html).not.toContain("sr-only");
    });

    it("компьютер: как раньше — подписи только для экранного диктора", () => {
        const html = render(false);
        expect(html).toContain('<span class="sr-only">Дата начала</span>');
        expect(html).toContain('<span class="sr-only">Дата окончания</span>');
        expect(html).not.toContain("Заезд с");
    });
});
