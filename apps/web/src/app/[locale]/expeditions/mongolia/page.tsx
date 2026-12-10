import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/layout/PublicShell";
import { isLocale } from "@/i18n/config";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import { days, faq } from "./data";

const img = "/web/expeditions/mongolia";
const original = "https://expedition.goodsurfing.org/mongolia";
const section = "mx-auto w-full max-w-[1180px] px-5";
const title = "text-[30px] leading-[120%] font-semibold text-ink down-sm:text-[25px]";
const copy = "text-[16px] leading-[170%] text-ink";
const button = "inline-flex min-h-12 items-center justify-center rounded-[10px] bg-primary px-7 py-3 text-center font-medium text-white no-underline hover:opacity-90";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    return pageMetadata({ locale, path: routes.expeditionMongolia(locale), title: "Монголия. Пустыня Гоби: в поисках жизни — экспедиция Гудсёрфинга", description: "Научно-приключенческая экспедиция по Монголии 17–27 сентября 2027 года." });
}

export default async function MongoliaExpedition({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    return (
        <PublicShell locale={locale} topGap>
            <main className="pb-20">
                <section className="relative overflow-hidden bg-ink text-white">
                    {/* eslint-disable-next-line @next/next/no-img-element -- локальное изображение экспедиции */}
                    <img src={`${img}/hero.webp`} width={1600} height={1000} alt="" loading="eager" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-black/55" />
                    <div className={`relative ${section} py-20 down-sm:py-12`}>
                        <a href={routes.expeditions(locale)} className="text-sm text-white underline">← Все экспедиции</a>
                        <p className="mt-10 text-[17px] font-medium">Монголия · 17–27 сентября 2027</p>
                        <h1 className="mt-4 max-w-[760px] text-[48px] leading-[110%] font-bold down-sm:text-[36px]">Пустыня Гоби: в поисках жизни</h1>
                        <p className="mt-6 max-w-[680px] text-[18px] leading-[160%]">Научно-приключенческая экспедиция по следам исследователей Гоби и древним столицам кочевых империй. Путешествие вместе с фотографом, учёным и историком.</p>
                        <div className="mt-7 flex flex-wrap gap-3 text-sm"><span className="rounded-full bg-white/20 px-4 py-2">11 дней</span><span className="rounded-full bg-white/20 px-4 py-2">Около 3 000 км</span><span className="rounded-full bg-white/20 px-4 py-2">10–15 участников</span></div>
                        <p className="mt-5 text-lg font-semibold">$2 890 · стоимость до 30 декабря 2026 года</p>
                        <div className="mt-8 flex flex-wrap gap-4"><a className={button} href={original}>Перейти к форме заявки</a><a href="#route" className="inline-flex min-h-12 items-center rounded-[10px] border border-white px-7 py-3 text-white no-underline">Смотреть маршрут</a></div>
                    </div>
                </section>
                <nav aria-label="Разделы экспедиции" className="border-b border-accent-bg"><div className={`${section} flex flex-wrap gap-x-7 gap-y-3 py-5 text-sm font-medium`}><a href="#science">Наука</a><a href="#route">Маршрут</a><a href="#team">Команда</a><a href="#conditions">Условия</a><a href="#price">Стоимость</a><a href="#webinar">Вебинар</a><a href="#faq">Вопросы</a></div></nav>

                <section className={`${section} pt-16`}>
                    <h2 className={title}>Не просто увидеть. Понять и исследовать.</h2>
                    <p className={`${copy} mt-5 max-w-[900px]`}>Мы пересечём Гоби на внедорожниках, проведём две ночи в удалённом каньоне, посетим древние столицы и вместе с учёным будем искать микроскопическую жизнь там, где её меньше всего ожидаешь увидеть.</p>
                    <div className="mt-8 grid grid-cols-3 gap-5 down-md:grid-cols-1">
                        {[["Приключение", "Бескрайние степи, глубокие каньоны, поющие пески и ночи вдали от цивилизации."], ["Наука", "Полевой поиск диатомовых водорослей, наблюдение за растениями и участие в гражданской науке."], ["История", "Кочевые империи, древние памятники и история научных открытий Центральной Азии."]].map(([heading, text]) => <article key={heading} className="rounded-[10px] border border-accent-bg p-6"><h3 className="text-xl font-semibold">{heading}</h3><p className={`${copy} mt-3`}>{text}</p></article>)}
                    </div>
                </section>
                <section className={`${section} pt-20`}>
                    <h2 className={title}>Места, ради которых стоит отправиться в путь</h2>
                    <div className="mt-8 grid grid-cols-3 gap-4 down-md:grid-cols-2 down-sm:grid-cols-1">
                        {[["canyon", "Каньон Хэрмэн-Цав"], ["dunes", "Поющие дюны Хонгорын-Элс"], ["cliffs", "Белые ступы Цаган Суварга"], ["monastery", "Каракорум и монастырь Эрдэнэ-Зуу"], ["horses", "Хустайн-Нуруу"]].map(([file, label]) => <figure key={file}>
                            {/* eslint-disable-next-line @next/next/no-img-element -- локальная фотография экспедиции */}
                            <img src={`${img}/${file}.webp`} width={800} height={600} loading="lazy" alt={label} className="aspect-[4/3] w-full rounded-[10px] object-cover" /><figcaption className="mt-2 font-medium">{label}</figcaption>
                        </figure>)}
                    </div>
                    <p className={`${copy} mt-5`}>А ещё — ущелье Йолын-Ам, пылающие утёсы Баянзаг, руины монастыря Онги, памятники долины Орхона и ночное небо Гоби.</p>
                </section>
                <section id="science" className={`${section} pt-20`}>
                    <div className="grid grid-cols-2 items-center gap-8 down-md:grid-cols-1"><div><h2 className={title}>Что скрывает пустыня под микроскопом?</h2>
                        <p className={`${copy} mt-5`}>В родниках, оазисах и влажных трещинах Гоби мы будем искать микроскопические диатомовые водоросли. Вместе с научным руководителем Антоном Юрмановым изучим местообитания и, при наличии разрешений, отберём пробы для исследований.</p>
                        <p className={`${copy} mt-4`}>Будем фотографировать растения и добавлять наблюдения в проект Flora of Mongolia на платформе iNaturalist. Специальные знания не нужны: каждый выбирает степень участия.</p>
                    </div>{/* eslint-disable-next-line @next/next/no-img-element -- локальная иллюстрация */}
                    <img src={`${img}/diatoms.webp`} width={800} height={600} loading="lazy" alt="Диатомовые водоросли под микроскопом" className="aspect-[4/3] w-full rounded-[10px] object-cover" /></div>
                    <h3 className="mt-10 text-xl font-semibold">По следам великих исследователей</h3><p className={`${copy} mt-3`}>С историком Ильёй Поповым познакомимся с историей кочевых империй и путешествиями Гийома де Рубрука, Николая Пржевальского, Николая Ядринцева, Петра Козлова, Роя Чепмена Эндрюса и Ивана Ефремова.</p>
                </section>
                <section id="route" className={`${section} pt-20`}>
                    <h2 className={title}>От гор Тэрэлжа до сердца Гоби</h2><p className={`${copy} mt-4`}>Кольцевой автомобильный маршрут: 11 дней, около 3 000 км, древние города, каньоны и степные национальные парки.</p>
                    <a href={`${img}/map.webp`} target="_blank" rel="noreferrer" className="mt-8 block">{/* eslint-disable-next-line @next/next/no-img-element -- локальная карта */}
                        <img src={`${img}/map.webp`} width={1400} height={1000} loading="lazy" alt="Карта маршрута по Монголии — открыть крупнее" className="max-h-[550px] w-full rounded-[10px] object-contain" /></a>
                    <p className="mt-5 text-sm text-caption">Программа предварительная: порядок остановок может измениться из-за погоды, дорог, доступности памятников и научных задач.</p>
                    <div className="mt-6 divide-y divide-accent-bg border-y border-accent-bg">{days.map(([name, time, description, lodging, science], i) => <details key={name} className="py-5"><summary className="cursor-pointer text-lg font-medium"><span className="text-primary">{17 + i} сентября</span> · {name} <span className="text-sm text-caption">{time}</span></summary><p className={`${copy} mt-3`}>{description}</p><p className="mt-2 text-sm text-caption">Ночлег: {lodging} · Научная работа: {science}</p></details>)}</div>
                </section>
                <section id="team" className={`${section} pt-20`}>
                    <h2 className={title}>Три взгляда на одну экспедицию</h2><div className="mt-8 grid grid-cols-3 gap-5 down-md:grid-cols-1">
                        {[["pavel", "Павел Ившин", "Фотограф и организатор", "Путешественник, инструктор и фотограф. Отвечает за маршрут и организацию поездки, помогает участникам с фотографией."], ["ilya", "Илья Попов", "Историк", "Кандидат исторических наук, создатель Гудсёрфинга. Ведёт авторскую историческую программу."], ["anton", "Антон Юрманов", "Научный руководитель", "Кандидат биологических наук и биогеограф. Руководит поиском диатомей и научной работой в поле."]].map(([file, name, role, description]) => <article key={file} className="rounded-[10px] border border-accent-bg p-5">
                            {/* eslint-disable-next-line @next/next/no-img-element -- локальное фото участника команды */}
                            <img src={`${img}/${file}.webp`} width={400} height={400} loading="lazy" alt={name} className="h-48 w-full rounded-[10px] object-cover" /><p className="mt-4 text-sm text-caption">{role}</p><h3 className="mt-1 text-xl font-semibold">{name}</h3><p className={`${copy} mt-3`}>{description}</p>
                        </article>)}
                    </div>
                </section>
                <section id="conditions" className={`${section} pt-20`}>
                    <h2 className={title}>Настоящая экспедиция. Продуманная организация.</h2>
                    <div className="mt-8 grid grid-cols-2 gap-5 down-md:grid-cols-1">{[["Юрты и туристические лагеря", "Большинство ночей проведём в оборудованных кемпингах."], ["Две ночи в палатках", "В Хэрмэн-Цав устроим автономный лагерь. Аренда туристического снаряжения включена."], ["Внедорожники с водителями", "По степям и пустынным дорогам поедем с местными водителями, с остановками для отдыха и исследований."], ["Питание на маршруте", "Завтраки, обеды и ужины по программе; в автономной части — походное питание."]].map(([h, t]) => <article key={h} className="rounded-[10px] bg-field p-6"><h3 className="text-xl font-semibold">{h}</h3><p className={`${copy} mt-3`}>{t}</p></article>)}</div>
                    <p className={`${copy} mt-6`}>В отдельные дни переезды займут 7–9 часов. В пустыне нет гарантированного доступа к душу, электричеству и мобильной связи. Детали страховки и экстренной связи организаторы сообщат до заключения договора.</p>
                </section>
                <section id="price" className={`${section} pt-20`}>
                    <div className="rounded-[10px] bg-field p-8 down-sm:p-5"><h2 className={title}>Экспедиционный взнос — $2 890</h2><p className={`${copy} mt-4`}>Цена на одного участника действует до 30 декабря 2026 года. Взнос для бронирования — $100; участие можно оплатить частями до начала экспедиции.</p><a className={`${button} mt-6`} href={original}>Перейти к форме заявки</a></div>
                    <div className="mt-8 grid grid-cols-2 gap-8 down-md:grid-cols-1"><div><h3 className="text-xl font-semibold">Включено</h3><ul className="mt-4 list-disc space-y-2 pl-5"><li>Проживание в лагерях и питание по маршруту</li><li>Внедорожники, водители и транспортные расходы</li><li>Аренда туристического снаряжения</li><li>Работа организатора, научного руководителя, историка и гидов</li><li>Программа, входные билеты и организация маршрута</li></ul></div><div><h3 className="text-xl font-semibold">Оплачивается отдельно</h3><ul className="mt-4 list-disc space-y-2 pl-5"><li>Международный перелёт до Улан-Батора и обратно</li><li>Личные расходы</li></ul><p className="mt-4">Страховку, дополнительные ночёвки, размещение, график платежей и условия отмены уточняют до бронирования.</p></div></div>
                </section>
                <section id="webinar" className={`${section} pt-20`}>
                    <h2 className={title}>Познакомьтесь с экспедицией на бесплатном вебинаре</h2><p className={`${copy} mt-4`}>Команда расскажет о маршруте, научной и исторической программе, подготовке и стоимости. Дату и время объявят позже.</p><p className={`${copy} mt-3`}>Регистрация пока доступна на действующей странице: после перехода нажмите «Присоединиться к вебинару».</p><a className={`${button} mt-5`} href={original}>Перейти к регистрации</a>
                </section>
                <section id="faq" className={`${section} pt-20`}>
                    <h2 className={title}>Часто задаваемые вопросы</h2><div className="mt-8 divide-y divide-accent-bg border-y border-accent-bg">{faq.map(([question, answer]) => <details key={question} className="py-5"><summary className="cursor-pointer text-lg font-medium">{question}</summary><p className={`${copy} mt-3`}>{answer}</p></details>)}</div>
                    <p className={`${copy} mt-8`}>Заявку пока можно оставить на действующей странице экспедиции: после перехода нажмите «Стать участником» или «Оставить заявку».</p><a className={`${button} mt-5`} href={original}>Перейти к форме заявки</a>
                </section>
            </main>
        </PublicShell>
    );
}
