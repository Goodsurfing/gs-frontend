/**
 * Возврат из VK ID на страницу входа: ?code=&device_id=&type=code_v2 (+state,
 * expires_in, ext_id). Код одноразовый и живёт 10 минут, а обменять его можно
 * только с тем code_verifier, с которым начинали вход.
 *
 * 04.12.2026 на проде ~10 % входов через VK кончались 400 (Traefik, неделя:
 * 306 обменов, 18 ошибок), и после ошибки человек видел «аккаунт удалён»:
 * - тот же код из адресной строки обменивался второй раз — «Назад» после входа,
 *   повторная отрисовка страницы, перезагрузка (VK: «invalid device id provided»);
 * - второй возврат VK после уже удачного входа: verifier удалялся после входа, а
 *   новый создавался до проверки «есть ли verifier» — обмен с чужим verifier
 *   (VK: «invalid code verifier»);
 * - после 400 всё равно шёл запрос jwt-token с «Bearer undefined» → 401, который
 *   кнопка понимает как «аккаунт удалён».
 */

/** Параметры, которые VK добавляет к адресу возврата */
export const VK_CALLBACK_PARAMS = ["code", "device_id", "state", "type", "expires_in", "ext_id"] as const;

export type VkCallback = { code: string; deviceId: string };

/** Код и device_id из адреса, если это возврат VK ID (type=code_v2) */
export function readVkCallback(search: string): VkCallback | null {
    const params = new URLSearchParams(search);
    const code = params.get("code");
    const deviceId = params.get("device_id");
    if (!code || !deviceId || params.get("type") !== "code_v2") return null;
    return { code, deviceId };
}

/**
 * Адрес без параметров VK (остальные — next, nextId — остаются), чтобы
 * «Назад», перезагрузка и повторная отрисовка не обменивали код ещё раз.
 * null — убирать нечего.
 */
export function stripVkCallback(href: string): string | null {
    const url = new URL(href);
    if (!VK_CALLBACK_PARAMS.some((name) => url.searchParams.has(name))) return null;
    for (const name of VK_CALLBACK_PARAMS) url.searchParams.delete(name);
    return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Обменивать ли код: есть verifier, с которым начинали вход (без него VK
 * откажет), и этот код ещё не обменивали в этой вкладке.
 */
export function shouldExchange(callback: VkCallback | null, verifier: string | null, usedCode: string | null): callback is VkCallback {
    return Boolean(callback && verifier && callback.code !== usedCode);
}
