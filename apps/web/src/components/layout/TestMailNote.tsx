import { TEST_BOT } from "@/lib/testBanner";
import { testBotLink, type TestMailLabels } from "@/lib/testMail";

/**
 * Подсказка на тестовой версии (стейдж) там, где человек ждёт письмо: письма стейджа уходят
 * не в настоящий ящик, а в Telegram-бот «Клуба первых». На проде TEST_BOT пуст, подписи —
 * null (testMailLabels), и блок не рисуется. Без "use client": годится и для серверных
 * страниц, и внутри клиентских форм.
 */
export function TestMailNote({ labels, bot = TEST_BOT, className = "" }: { labels: TestMailLabels | null | undefined; bot?: string; className?: string }) {
    if (!bot || !labels) return null;
    return (
        <aside
            aria-label={labels.title}
            data-testid="test-mail-note"
            className={`flex w-full items-center gap-4 rounded-[10px] border border-primary/40 bg-m-primary-soft px-4 py-3 text-left text-[14px] leading-[140%] text-ink down-sm:flex-col down-sm:items-stretch down-sm:gap-3 ${className}`}
        >
            <p className="min-w-0 flex-1">
                <span aria-hidden="true">🧪 </span>
                <b className="font-semibold">{labels.title}</b> {labels.text}
                <span className="mt-1 block text-[13px] text-caption">{labels.note}</span>
            </p>
            <a
                href={testBotLink(bot)}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-[10px] border border-primary bg-primary px-4 py-2 text-center text-[14px] font-medium whitespace-nowrap text-white transition-colors duration-300 hover:bg-white hover:text-primary"
            >
                {labels.open}
            </a>
        </aside>
    );
}
