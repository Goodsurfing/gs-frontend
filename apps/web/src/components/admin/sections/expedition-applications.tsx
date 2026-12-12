"use client";
import { useCallback, useEffect, useState } from "react";
import { useAdminApi } from "@/lib/admin/api";

type Item = { id: string; expedition: string; kind: string; name: string; contact_method: string; contact: string; email: string | null; comment: string | null; status: string; created_at: string };
type Result = { items: Item[]; total: number; page: number; limit: number };
const statusLabel: Record<string, string> = { new: "Новая", in_progress: "В работе", done: "Обработана" };
const contactLabel: Record<string, string> = { phone: "Телефон", telegram: "Telegram", whatsapp: "WhatsApp", max: "MAX" };
const selectClass = "rounded border border-gray-400 bg-white p-2";
export function ExpeditionApplications() {
    const api = useAdminApi();
    const [data, setData] = useState<Result | null>(null);
    const [expedition, setExpedition] = useState(""); const [kind, setKind] = useState(""); const [status, setStatus] = useState(""); const [page, setPage] = useState(1);
    const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState("");
    const load = useCallback(async () => {
        setLoading(true); setError("");
        try { setData(await api.get<Result>("expedition-applications", { expedition, kind, status, page })); }
        catch { setError("Не удалось загрузить заявки. Попробуйте ещё раз."); }
        finally { setLoading(false); }
    }, [api, expedition, kind, status, page]);
    useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);
    async function change(id: string, value: string) {
        setSaving(id); setError("");
        try { await api.patch(`expedition-applications/${id}`, { status: value }); await load(); }
        catch { setError("Не удалось изменить статус. Попробуйте ещё раз."); }
        finally { setSaving(""); }
    }
    return <div><h1 className="mb-4 text-2xl font-bold">Заявки на экспедиции и вебинар</h1>
        <div className="mb-5 flex flex-wrap gap-3">
            <label>Экспедиция <select className={selectClass} value={expedition} onChange={e => { setPage(1); setExpedition(e.target.value); }}><option value="">Все</option><option value="kolsky">Кольский</option><option value="mongolia">Монголия</option></select></label>
            <label>Тип <select className={selectClass} value={kind} onChange={e => { setPage(1); setKind(e.target.value); }}><option value="">Все</option><option value="expedition">Экспедиция</option><option value="webinar">Вебинар</option></select></label>
            <label>Статус <select className={selectClass} value={status} onChange={e => { setPage(1); setStatus(e.target.value); }}><option value="">Все</option>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        {error && <p role="alert" className="mb-4 text-red-700">{error} <button type="button" className="underline" onClick={() => void load()}>Повторить</button></p>}
        {loading ? <p>Загрузка…</p> : data && <><p className="mb-3">Всего: {data.total}</p>{data.items.length === 0 ? <p>Заявок пока нет.</p> : <div className="space-y-4">{data.items.map(item => <article key={item.id} className="rounded border border-gray-300 bg-white p-4">
            <div className="flex flex-wrap justify-between gap-3"><h2 className="font-bold">{item.name}</h2><time>{new Date(item.created_at).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })} МСК</time></div>
            <p>{item.expedition === "kolsky" ? "Кольский" : "Монголия"} · {item.kind === "webinar" ? "Вебинар" : "Экспедиция"}</p>
            <p>{contactLabel[item.contact_method]}: {item.contact}</p>{item.email && <p>Почта: {item.email}</p>}{item.comment && <p className="whitespace-pre-wrap">Комментарий: {item.comment}</p>}
            <label className="mt-3 block">Статус: <select className={selectClass} value={item.status} disabled={!!saving} onChange={e => void change(item.id, e.target.value)}>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </article>)}</div>}<div className="mt-4 flex gap-4"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="underline disabled:opacity-40">Назад</button><span>Страница {page}</span><button disabled={page * data.limit >= data.total} onClick={() => setPage(page + 1)} className="underline disabled:opacity-40">Далее</button></div></>}
    </div>;
}
