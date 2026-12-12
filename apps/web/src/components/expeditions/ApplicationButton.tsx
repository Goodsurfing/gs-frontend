"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRef, useState, type FormEvent } from "react";
import { API_URL } from "@/lib/browserApi";

type Props = { expedition: "kolsky" | "mongolia"; kind?: "expedition" | "webinar"; className: string; locale: string };
const input = "mt-1 w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-ink";
export function ApplicationButton({ expedition, kind = "expedition", className, locale }: Props) {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");
    const id = useRef<string | null>(null);
    const isWebinar = kind === "webinar";
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        setPending(true); setError("");
        const form = new FormData(event.currentTarget);
        id.current ??= crypto.randomUUID();
        const payload = { id: id.current, expedition, kind, name: form.get("name"), contactMethod: form.get("contactMethod"), contact: form.get("contact"), email: form.get("email"), comment: form.get("comment"), consent: form.get("consent") === "on" };
        try {
            const response = await fetch(`${API_URL}/api/v1/expedition-applications`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
            if (!response.ok) {
                const body = await response.json().catch(() => ({})) as { error?: string };
                if (response.status === 409) id.current = null;
                throw new Error(body.error || "Не удалось отправить заявку. Попробуйте ещё раз.");
            }
            setSuccess(true);
        } catch (e) { setError(e instanceof Error && e.name !== "TimeoutError" ? e.message : "Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз."); }
        finally { setPending(false); }
    }
    return <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild><button type="button" className={className}>{isWebinar ? "Записаться на вебинар" : "Оставить заявку"}</button></Dialog.Trigger>
        <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[100] bg-black/60" /><Dialog.Content className="fixed left-1/2 top-1/2 z-[101] max-h-[90vh] w-[min(94vw,540px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-6 text-ink shadow-xl">
            <div className="flex justify-between gap-4"><Dialog.Title className="text-xl font-bold">{isWebinar ? "Регистрация на вебинар" : "Заявка на экспедицию"}</Dialog.Title><Dialog.Close aria-label="Закрыть" className="text-2xl">×</Dialog.Close></div>
            <Dialog.Description className="mt-2 text-sm">{expedition === "kolsky" ? "Кольский полуостров" : "Монголия. Пустыня Гоби"}. {success ? "" : "Оставьте контакт, чтобы организаторы могли с вами связаться."}</Dialog.Description>
            {success ? <div role="status" className="mt-6"><p>Спасибо! Ваша заявка сохранена. Организаторы свяжутся с вами.</p><Dialog.Close className={`${className} mt-5`}>Закрыть</Dialog.Close></div> : <form onSubmit={submit} className="mt-5 space-y-4">
                <label className="block text-sm">Имя *<input className={input} name="name" maxLength={150} required autoComplete="name" /></label>
                <label className="block text-sm">Как с вами связаться *<select className={input} name="contactMethod"><option value="phone">Телефон</option><option value="telegram">Telegram</option><option value="whatsapp">WhatsApp</option><option value="max">MAX</option></select></label>
                <label className="block text-sm">Номер телефона или имя пользователя *<input className={input} name="contact" maxLength={255} required /></label>
                <label className="block text-sm">Электронная почта (необязательно)<input className={input} name="email" type="email" maxLength={254} autoComplete="email" /></label>
                <label className="block text-sm">Комментарий (необязательно)<textarea className={input} name="comment" maxLength={2000} rows={3} /></label>
                <label className="flex gap-2 text-sm"><input type="checkbox" name="consent" required /><span>Согласен на обработку персональных данных в соответствии с <a href={`/${locale}/privacy-policy`} target="_blank" rel="noreferrer" className="text-primary underline">политикой конфиденциальности</a> *</span></label>
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                <button className={className} disabled={pending} type="submit">{pending ? "Отправляем…" : "Отправить"}</button>
            </form>}
        </Dialog.Content></Dialog.Portal>
    </Dialog.Root>;
}
