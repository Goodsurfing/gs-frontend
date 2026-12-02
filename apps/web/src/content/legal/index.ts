import type { Locale } from "@/i18n/config";

import { DELETE_ACCOUNT_EN } from "./deleteAccount.en";
import { DELETE_ACCOUNT_ES } from "./deleteAccount.es";
import { DELETE_ACCOUNT_RU } from "./deleteAccount.ru";
import { PRIVACY_POLICY_EN } from "./privacyPolicy.en";
import { PRIVACY_POLICY_ES } from "./privacyPolicy.es";
import { PRIVACY_POLICY_RU } from "./privacyPolicy.ru";
import { RULES_EN } from "./rules.en";
import { RULES_ES } from "./rules.es";
import { RULES_RU } from "./rules.ru";
import type { LegalDocument } from "./styles";

export type { LegalDocument } from "./styles";

/** Юридический текст — отдельный файл на язык; юридическую силу имеет русская версия. */
export const RULES: Record<Locale, LegalDocument> = { ru: RULES_RU, en: RULES_EN, es: RULES_ES };
export const PRIVACY_POLICY: Record<Locale, LegalDocument> = { ru: PRIVACY_POLICY_RU, en: PRIVACY_POLICY_EN, es: PRIVACY_POLICY_ES };
/** «Удаление аккаунта и данных» — страница для Google Play; что удаляется — как в AccountEraser бэкенда. */
export const DELETE_ACCOUNT: Record<Locale, LegalDocument> = { ru: DELETE_ACCOUNT_RU, en: DELETE_ACCOUNT_EN, es: DELETE_ACCOUNT_ES };
