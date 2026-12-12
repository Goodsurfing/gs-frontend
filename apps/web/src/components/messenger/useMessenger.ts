"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { API_URL, browserApi } from "@/lib/browserApi";
import { type ApplicationStatus, applyIncomingMessage, type Chat, type ChatMessage, fetchAllChats, idFromIri, mergeMessages, needsListReload, sortChats, withApplicationStatuses } from "@/lib/messenger";
import { storageGet } from "@/lib/safeStorage";

/** Токен Mercure старого SPA (localStorage, JSON-строкой); без него — опрос сервера */
const mercureToken = (): string | null => {
    try {
        const value: unknown = JSON.parse(storageGet("mercureToken") ?? "null");
        return typeof value === "string" && value ? value : null;
    } catch {
        return null;
    }
};

/** Без Mercure (нет токена, соединение не открылось) список и чат перезапрашиваются с этим шагом */
const POLL_MS = 20_000;

/**
 * Новые сообщения в реальном времени: одна подписка Mercure на все чаты
 * вошедшего (тема с шаблоном {?chat}, как MessengerProvider старого фронта).
 * Без токена Mercure вызывается onPoll раз в 20 секунд.
 */
export function useLiveMessages(profileId: string | undefined, onMessage: (message: ChatMessage) => void, onPoll: () => void) {
    const handler = useRef(onMessage);
    const poll = useRef(onPoll);
    useEffect(() => {
        handler.current = onMessage;
        poll.current = onPoll;
    }, [onMessage, onPoll]);

    useEffect(() => {
        if (!profileId) return;
        const token = mercureToken();
        if (!token || typeof EventSource === "undefined") {
            const timer = window.setInterval(() => poll.current(), POLL_MS);
            return () => window.clearInterval(timer);
        }
        const url = new URL(`${API_URL}/.well-known/mercure`);
        url.searchParams.append("topic", `${API_URL}/api/v1/users/${profileId}/messages/{?chat}`);
        url.searchParams.append("authorization", token);
        const source = new EventSource(url);
        source.addEventListener("messageOnChat", (event) => {
            try {
                handler.current(JSON.parse((event as MessageEvent<string>).data) as ChatMessage);
            } catch {
                // Битое событие — пропускаем
            }
        });
        return () => source.close();
    }, [profileId]);
}

const LIST_PAGE = 100;
/** Предохранитель: больше 2000 переписок у одного человека не бывает */
const LIST_MAX_PAGES = 20;

/**
 * Список чатов вошедшего с поиском. API отдаёт по страницам — грузим все
 * (раньше бралась только первая страница из 30, и у организаторов старые
 * переписки пропадали). Вкладки «Непрочитанные», «Ждут ответа» и т. п.
 * фильтруются в браузере по загруженному списку.
 */
/** locale — на /en и /es бэкенд отдаёт переведённые названия вакансий (GS-227) */
export function useChatList(token: string | undefined, enabled: boolean, locale = "ru") {
    const [chats, setChats] = useState<Chat[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);
    const [search, setSearch] = useState("");
    // Поиск — на сервере, после паузы в наборе: не перезапрашивать все страницы на каждую букву
    const [query, setQuery] = useState("");
    useEffect(() => {
        const timer = window.setTimeout(() => setQuery(search.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [search]);

    // Решение по заявке, принятое после начала перезагрузки списка, не перетирается её ответом:
    // у организатора с сотнями переписок список грузится несколько секунд, и опрос раз в 20 секунд
    // возвращал «Новая» и кнопки «Принять/Отклонить» уже после решения
    const seq = useRef(0);
    const localStatuses = useRef(new Map<number, { status: ApplicationStatus; seq: number }>());

    // Перезагрузки могут идти внахлёст (событие Mercure, опрос, смена поиска) — список ставит только последняя
    const lastReload = useRef(0);

    const reload = useCallback(async () => {
        if (!enabled) return;
        const startedAt = ++seq.current;
        lastReload.current = startedAt;
        const all = await fetchAllChats(async (page) => {
            const params: Record<string, string | number> = { page, itemsPerPage: LIST_PAGE };
            if (query) params.search = query;
            if (locale !== "ru") params.lang = locale;
            const result = await browserApi(token)
                .GET("/api/v1/personal/chats", { params: { query: params as never } })
                .catch(() => null);
            return Array.isArray(result?.data) ? (result.data as Chat[]) : null;
        }, LIST_PAGE, LIST_MAX_PAGES);
        const ok = all !== null;
        if (lastReload.current !== startedAt) return;
        if (ok) {
            const newer = new Map<number, ApplicationStatus>();
            for (const [chatId, local] of localStatuses.current) {
                if (local.seq > startedAt) newer.set(chatId, local.status);
                else localStatuses.current.delete(chatId);
            }
            setChats(withApplicationStatuses(all, newer));
        }
        setFailed(!ok);
        setLoaded(true);
    }, [enabled, query, token, locale]);

    useEffect(() => {
        // Загрузка данных при смене поиска
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void reload();
    }, [reload]);

    // Загруженный список — чтобы на событие Mercure решить, хватит ли точечной правки
    const chatsRef = useRef<Chat[]>([]);
    useEffect(() => {
        chatsRef.current = chats;
    }, [chats]);

    /**
     * Новое сообщение из Mercure. Новая заявка — это новая переписка, которой в
     * списке ещё нет: раньше событие о ней пропускалось, значок в шапке загорался,
     * а в списке до перезагрузки страницы ничего не появлялось (обращение организатора 09.11.2026).
     */
    const applyMessage = useCallback((message: ChatMessage) => {
        if (needsListReload(chatsRef.current, message)) {
            void reload();
            return;
        }
        setChats((current) => sortChats(applyIncomingMessage(current, message)));
    }, [reload]);

    /** Открытый чат прочитан — счётчик непрочитанных в списке сбрасывается */
    const markRead = useCallback((chatId: number) => {
        setChats((current) => current.map((chat) => (chat.id === chatId && chat.countUnreadMessages ? { ...chat, countUnreadMessages: 0 } : chat)));
    }, []);

    /** Организатор принял или отклонил заявку — плашка в списке меняется сразу */
    const setApplicationStatus = useCallback((chatId: number, status: ApplicationStatus) => {
        localStatuses.current.set(chatId, { status, seq: ++seq.current });
        setChats((current) => withApplicationStatuses(current, new Map([[chatId, status]])));
    }, []);

    return { chats, loaded, failed, search, setSearch, reload, applyMessage, markRead, setApplicationStatus };
}

const PAGE_SIZE = 50;

/** Сообщения открытого чата: страницы по 50, свежие сверху; новые приходят через addMessage */
export function useChatMessages(token: string | undefined, chatId: string | undefined) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(false);

    const load = useCallback(async (nextPage: number) => {
        if (!chatId) return;
        setLoading(true);
        const result = await browserApi(token)
            .GET("/api/v1/chats/{chatId}/messages", { params: { path: { chatId }, query: { page: nextPage, itemsPerPage: PAGE_SIZE } as never } })
            .catch(() => null);
        setLoading(false);
        const list = Array.isArray(result?.data) ? (result.data as ChatMessage[]) : [];
        setMessages((current) => mergeMessages(nextPage === 1 ? [] : current, list));
        setHasMore(list.length === PAGE_SIZE);
        setPage(nextPage);
    }, [chatId, token]);

    useEffect(() => {
        // Другой чат: прежние сообщения убираем сразу, не дожидаясь первой страницы нового
        /* eslint-disable react-hooks/set-state-in-effect */
        setMessages([]);
        setHasMore(false);
        void load(1);
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [load]);

    const loadMore = useCallback(() => {
        if (hasMore && !loading) void load(page + 1);
    }, [hasMore, load, loading, page]);

    const addMessage = useCallback((message: ChatMessage) => {
        if (!chatId || idFromIri(message.chat) !== chatId) return;
        setMessages((current) => mergeMessages(current, [message]));
    }, [chatId]);

    /** Опрос без Mercure: свежая первая страница поверх загруженных */
    const refresh = useCallback(async () => {
        if (!chatId) return;
        const result = await browserApi(token)
            .GET("/api/v1/chats/{chatId}/messages", { params: { path: { chatId }, query: { page: 1, itemsPerPage: PAGE_SIZE } as never } })
            .catch(() => null);
        if (Array.isArray(result?.data)) setMessages((current) => mergeMessages(current, result.data as ChatMessage[]));
    }, [chatId, token]);

    return { messages, hasMore, loading, loadMore, addMessage, refresh };
}
