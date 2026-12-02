/**
 * Отметка «этот браузер в прошлый раз был вошедшим» — чтобы мобильная шапка до загрузки
 * профиля держала место под аватар, а не под «Войти» (без прыжка вёрстки и мигания).
 * Не вход и не секрет: при ошибке шапка всё равно рисует то, что вернул профиль.
 */

/** Атрибут на <html>, ставит встроенный скрипт до первой отрисовки */
export const SIGNED_IN_HINT_ATTR = "data-gs-signed-in";
/** Ключ в localStorage: ставит SessionProvider, когда профиль загрузился, снимает у гостя и при выходе */
export const SIGNED_IN_HINT_KEY = "gs_signed_in";

/** Скрипт в начале <body> */
export const SIGNED_IN_HINT_SCRIPT = `try{if(localStorage.getItem("${SIGNED_IN_HINT_KEY}"))document.documentElement.setAttribute("${SIGNED_IN_HINT_ATTR}","")}catch(e){}`;

/** Запомнить, кем браузер был в этот раз (без localStorage — молча ничего) */
export function rememberSignedIn(signedIn: boolean): void {
    try {
        if (signedIn) localStorage.setItem(SIGNED_IN_HINT_KEY, "1");
        else localStorage.removeItem(SIGNED_IN_HINT_KEY);
    } catch {
        // приватный режим / запрет хранилища
    }
}
