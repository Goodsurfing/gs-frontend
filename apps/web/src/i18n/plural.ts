import type { Translate } from "./dictionary";

/** Слово при числе во всех формах Intl.PluralRules (ru: one/few/many/other, en: one/other, es: one/many/other) */
export interface PluralWords { one: string; few: string; many: string; other: string }

/** Формы из словаря: ключи `${key}_one`, `_few`, `_many`, `_other` (как vacancyCount_* и variants_*) */
export function pluralWords(t: Translate, key: string): PluralWords {
    return { one: t(`${key}_one`), few: t(`${key}_few`), many: t(`${key}_many`), other: t(`${key}_other`) };
}

/** «1 комментарий», «3 комментария», «5 комментариев» — число и слово в нужной форме */
export function countWithWord(locale: string, count: number, words: PluralWords): string {
    const rule = new Intl.PluralRules(locale).select(count);
    const word = rule === "one" || rule === "few" || rule === "many" ? words[rule] : words.other;
    return `${count} ${word}`;
}
