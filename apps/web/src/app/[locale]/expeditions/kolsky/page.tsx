import { ApplicationButton } from "@/components/expeditions/ApplicationButton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PublicShell } from "@/components/layout/PublicShell";
import { isLocale } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";
import { routes } from "@/lib/routes";

const IMAGE = "/web/expeditions/kolsky";
const TELEGRAM = "https://t.me/Goodsurf_bot?start=c1781181642670-ds&utm_source=site";
const VK = "https://vk.com/app6379730_-69745756#l=5?utm_source=site";
const MAX = "https://max.ru/id1655405070_1_bot?start=c1781264152740-ds&utm_source=site";

const route = [
    ["5 июля", "0 км", "Прибытие в Мурманск", "Вечер встреч и вводная лекция."],
    ["6 июля", "144 км", "Мурманск — полуостров Средний", "Выезжаем в 9:00, по пути увидим Мельничный водопад, хребет Мустатунтури и Музей обороны Рыбачьего. Лагерь на берегу Малой Волоковой губы."],
    ["7 июля", "194 км", "Полуостров Средний и Берег Рыжих камней", "Исследуем западное побережье, посетим водопад и артиллерийскую батарею. Ночуем на берегу Рыжих камней."],
    ["8 июля", "247 км", "Два Брата, мыс Земляной и полуостров Рыбачий", "Остановимся у скал Два Брата, мыса Земляного и водопада Белая Красавица. Пересечём перешеек и разобьём лагерь у Вайдагубского маяка."],
    ["9 июля", "301 км", "Мыс Немецкий, Зубовская губа и петроглифы", "Продолжим путь вдоль побережья через мысы Кекурский и Скорбеевский. В Зубовской губе встанем лагерем и отправимся к петроглифам на реке Пяйве."],
    ["10 июля", "343 км", "Зубовская губа — Цыпнаволок", "Проедем через губу Лауш вдоль северного побережья. После обеда поставим лагерь недалеко от Цыпнаволока."],
    ["11 июля", "363 км", "Аникиевы острова", "Днёвка и исследование окрестностей Цыпнаволока. Если погода позволит, можно отправиться к скале с автографами древних мореплавателей на Большом Аникиеве."],
    ["12 июля", "415 км", "Река Аникиевка — губа Эйна", "Переедем на южную часть полуострова к последней ночёвке на Рыбачьем."],
    ["13 июля", "595 км", "Возвращение в Мурманск", "Исследуем заброшенный посёлок Большое Озерко, пересечём полуостров Средний и к вечеру вернёмся в Мурманск."],
    ["14 июля", "595 км", "Резервный день", "На случай непогоды и непредвиденных обстоятельств."],
    ["15 июля", "595 км", "Отбытие из Мурманска", "Завершение экспедиции."],
] as const;

const faq = [
    ["Нужно ли быть учёным или биологом?", "Нет. Специальная подготовка не нужна. Научную часть объяснит геоботаник, а задачи будут посильными для участников без профильного образования."],
    ["Что будет делать участник в научной части?", "Помогать в наблюдениях, поиске видов, фиксации точек, гербарных сборах и описании площадок под руководством специалиста."],
    ["Зачем в экспедиции историк?", "Чтобы увидеть исторический смысл территории: оборону Заполярья, следы освоения Севера, морские пути, заброшенные посёлки, маяки и петроглифы."],
    ["Это тур или волонтёрство?", "Это платная научно-историческая экспедиция Гудсёрфинга с элементами путешествия, полевой науки и добровольного участия в исследовательской работе."],
    ["Почему участие платное?", "Взнос покрывает логистику, транспорт, питание, групповое снаряжение, работу команды, оформление пропусков и сопровождение на удалённой территории."],
    ["Можно ли поехать без опыта палаточного похода?", "Да, если вы готовы к полевому быту, переменчивой погоде и жизни в группе. Перед поездкой мы проконсультируем по снаряжению."],
    ["Что делать, если нет палатки или спальника?", "Мы заранее пришлём список снаряжения и подскажем, что можно купить, взять в аренду или разделить с другим участником."],
    ["Будет ли тяжело физически?", "Маршрут низкой сложности: основные перемещения на автотранспорте, пешие выходы налегке или с небольшим рюкзаком. Важно быть готовым к погоде, неровным дорогам и полевым условиям."],
    ["Что я получу после экспедиции?", "Опыт полевой научной работы, историческое погружение, фото и видео, итоговый разбор результатов и подтверждение участия."],
] as const;

const included = ["Автосопровождение на маршруте", "Оформление пропусков на территорию ООПТ", "Питание на маршруте", "Групповое снаряжение и аптечка", "Работа инструктора и эксперта", "Фото- и видеосопровождение", "Консультации по подготовке"];
const extra = ["Проезд до Мурманска и обратно", "Проживание и питание в Мурманске до и после маршрута", "Страховка", "Поездка на Большой Аникиев к скале с автографами мореплавателей — по желанию, около 3 000 ₽"];
const gallery = Array.from({ length: 19 }, (_, i) => `${IMAGE}/gallery${i + 1}.jpg`);
// Перед выпуском на прод эти же файлы нужно скопировать в gs-media-prod.
const videoBucket = process.env.NEXT_PUBLIC_API_URL === "https://api.goodsurfing.org" ? "gs-media-prod" : "gs-media-staging";
const videoBase = `https://storage.yandexcloud.net/${videoBucket}/expeditions/kolsky/video-20261211-optimized`;
const video = ["DJI_0621_00000195", "DJI_0625_00000195", "DJI_0653_00000895", "DJI_0668_00000250", "DJI_0688_00000265", "DJI_0703_00000625", "expedition-final"];
const section = "mx-auto w-full max-w-[1180px] px-5";
const title = "text-[30px] leading-[120%] font-semibold text-ink down-sm:text-[25px]";
const copy = "text-[16px] leading-[170%] text-ink";
const button = "inline-flex min-h-12 items-center justify-center rounded-[10px] bg-primary px-7 py-3 text-center font-medium text-white no-underline hover:opacity-90";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    return pageMetadata({
        locale, path: "/expeditions/kolsky",
        title: "Тропой диких трав — экспедиция на Кольский полуостров | Гудсёрфинг",
        description: "Научно-историческая экспедиция на полуострова Средний и Рыбачий 5–15 июля 2027 года с командой Гудсёрфинга.",
    });
}

export default async function KolskyExpedition({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();

    return (
        <PublicShell locale={locale} topGap>
            <main className="pb-20">
                <section className="relative overflow-hidden bg-ink text-white">
                    {/* eslint-disable-next-line @next/next/no-img-element -- локальное изображение экспедиции */}
                    <img src={gallery[0]} width={1400} height={900} alt="" className="absolute inset-0 h-full w-full object-cover" loading="eager" fetchPriority="high" />
                    <div className="absolute inset-0 bg-black/55" />
                    <div className={`relative ${section} py-20 down-sm:py-12`}>
                        <a href={routes.expeditions(locale)} className="text-sm text-white underline">← Все экспедиции</a>
                        <p className="mt-10 text-[17px] font-medium">Кольский полуостров · 5–15 июля 2027</p>
                        <h1 className="mt-4 max-w-[760px] text-[48px] leading-[110%] font-bold down-sm:text-[36px]">Тропой диких трав</h1>
                        <p className="mt-6 max-w-[680px] text-[18px] leading-[160%]">Научная экспедиция на Кольский полуостров вместе с геоботаником и командой Гудсёрфинга. Будем искать редкие и инвазивные растения Арктики, собирать данные для учёных и изучать следы древних мореплавателей и заброшенных поселений Севера.</p>
                        <div className="mt-7 flex flex-wrap gap-3 text-sm"><span className="rounded-full bg-white/20 px-4 py-2">Без специальной подготовки</span><span className="rounded-full bg-white/20 px-4 py-2">Малая группа</span><span className="rounded-full bg-white/20 px-4 py-2">97 900 ₽</span></div>
                        <div className="mt-8 flex flex-wrap gap-4"><ApplicationButton className={button} expedition="kolsky" locale={locale} /><a href="#contact" className="inline-flex min-h-12 items-center rounded-[10px] border border-white px-7 py-3 text-white no-underline">Задать вопрос</a></div>
                    </div>
                </section>

                <nav aria-label="Разделы экспедиции" className="border-b border-accent-bg">
                    <div className={`${section} flex flex-wrap gap-x-7 gap-y-3 py-5 text-sm font-medium`}>
                        <a href="#about">Об экспедиции</a><a href="#route">Маршрут</a><a href="#team">Команда</a><a href="#price">Стоимость</a><a href="#equipment">Снаряжение</a><a href="#faq">Вопросы</a>
                    </div>
                </nav>

                <section id="about" className={`${section} pt-14`}>
                    <div className="grid grid-cols-3 gap-3 down-sm:grid-cols-2">
                        {[["Продолжительность", "5–15 июля"], ["Маршрут", "8 дней"], ["Протяжённость", "595 км"], ["Сложность", "Низкая"], ["Группа", "12–18 человек"], ["Тип маршрута", "Авто, пешком и по воде"]].map(([label, value]) => <div key={label} className="rounded-[10px] bg-field p-5"><p className="text-sm text-caption">{label}</p><p className="mt-2 text-lg font-semibold">{value}</p></div>)}
                    </div>
                    <div className="mt-16 grid grid-cols-2 gap-10 down-md:grid-cols-1">
                        <div><h2 className={title}>Это не обычная экспедиция на Рыбачий</h2><p className={`${copy} mt-5`}>Мы едем не только смотреть, но и исследовать. Вместе с геоботаником будем искать редкие и инвазивные растения, делать наблюдения и гербарные сборы, закладывать площадки для мониторинга растительности Арктики.</p><p className={`${copy} mt-4`}>Историческая часть маршрута поможет понять, как оборона полуостровов, заброшенные посёлки, маяки, морские пути и древние петроглифы складываются в одну историю.</p></div>
                        {/* eslint-disable-next-line @next/next/no-img-element -- фотография экспедиции */}
                        <img src={gallery[1]} width={1400} height={1000} alt="Побережье Кольского полуострова" loading="lazy" className="aspect-[4/3] w-full rounded-[10px] object-cover" />
                    </div>
                    <p className="mt-8 rounded-[10px] bg-field p-5 text-[16px]">Внимание: проезд через КПП возможен только для граждан Российской Федерации.</p>
                </section>

                <section className={`${section} pt-20`}>
                    <h2 className={title}>Что делает участник экспедиции</h2>
                    <p className={`${copy} mt-4`}>Вы сможете работать вместе с учёным: искать растения, фиксировать находки, помогать с описанием площадок и учиться видеть ландшафт глазами исследователя. Участие в научной работе — по желанию.</p>
                    <div className="mt-8 grid grid-cols-2 gap-10 down-md:grid-cols-1">
                        <div><h3 className="text-xl font-semibold">Что останется после экспедиции</h3><ul className="mt-4 list-disc space-y-2 pl-5">{["Опыт полевой научной работы и понимание, как учёные изучают Арктику", "Историческая картина Кольского, Среднего и Рыбачьего", "Фотографии и видео с маршрута", "Список наблюдений и итогов экспедиции", "Закрытая онлайн-встреча с разбором результатов", "Электронное подтверждение участия"].map(item => <li key={item} className={copy}>{item}</li>)}</ul></div>
                        <div><h3 className="text-xl font-semibold">Кому подойдёт поездка</h3><p className={`${copy} mt-4`}>Тем, кто любит природу, историю и науку, готов к палаточному быту, переменчивой погоде и путешествию в небольшой группе. Если вам необходимы отель, душ каждый день и маршрут без неопределённости, этот формат может не подойти.</p></div>
                    </div>
                </section>

                <section id="route" className={`${section} pt-20`}>
                    <h2 className={title}>Маршрут экспедиции</h2>
                    <p className={`${copy} mt-4`}>От Мурманска до полуостровов Средний и Рыбачий и обратно. В программе предусмотрен резервный день на случай непогоды.</p>
                    <div className="mt-8 grid grid-cols-2 gap-4 down-md:grid-cols-1">
                        {route.map(([date, km, name, description]) => <article key={date} className="rounded-[10px] border border-accent-bg p-6"><p className="text-sm font-medium text-primary">{date} · {km}</p><h3 className="mt-2 text-lg font-semibold">{name}</h3><p className={`${copy} mt-2`}>{description}</p></article>)}
                    </div>
                    <a href={`${IMAGE}/map.jpg`} target="_blank" rel="noreferrer" className="mt-8 block">
                        {/* eslint-disable-next-line @next/next/no-img-element -- схема маршрута */}
                        <img src={`${IMAGE}/map.jpg`} width={1400} height={900} alt="Карта маршрута по полуостровам Средний и Рыбачий. Открыть крупнее" loading="lazy" className="max-h-[550px] w-full rounded-[10px] object-contain" />
                    </a>
                </section>

                <section id="team" className={`${section} pt-20`}>
                    <h2 className={title}>Команда экспедиции</h2>
                    <div className="mt-8 grid grid-cols-2 gap-6 down-md:grid-cols-1">
                        {[["pavel", "Павел Ившин", "Инструктор", "Путешественник, фотограф и начальник штаба Гудсёрфинга. Отвечает за маршрут, экспедиционный быт, безопасность, фото- и видеосопровождение.", "https://vk.com/chudo_vsyudu"], ["anastasiya", "Анастасия Курка", "Геоботаник", "Сотрудник лаборатории флоры и растительности Полярно-альпийского ботанического сада-института Кольского научного центра РАН. Руководит научными наблюдениями и гербарными сборами.", "https://t.me/A_Kurka"]].map(([image, name, role, description, href]) => <article key={name} className="flex gap-5 rounded-[10px] border border-accent-bg p-5 down-sm:flex-col">
                            {/* eslint-disable-next-line @next/next/no-img-element -- портрет участника команды */}
                            <img src={`${IMAGE}/${image}.jpg`} width={400} height={400} alt="" loading="lazy" className="h-40 w-40 shrink-0 rounded-[10px] object-cover down-sm:h-48 down-sm:w-full" />
                            <div><p className="text-sm text-caption">{role}</p><h3 className="mt-1 text-xl font-semibold"><a href={href} target="_blank" rel="noreferrer">{name}</a></h3><p className={`${copy} mt-3`}>{description}</p></div>
                        </article>)}
                    </div>
                </section>

                <section id="price" className={`${section} pt-20`}>
                    <div className="rounded-[10px] bg-field p-8 down-sm:p-5"><h2 className={title}>Экспедиционный взнос — 97 900 ₽</h2><p className={`${copy} mt-4 max-w-[900px]`}>Взнос покрывает организацию восьмидневного маршрута на труднодоступной территории: логистику, питание, снаряжение, работу команды и подготовку.</p><ApplicationButton className={`${button} mt-6`} expedition="kolsky" locale={locale} /></div>
                    <div className="mt-8 grid grid-cols-2 gap-10 down-sm:grid-cols-1">
                        <div><h3 className="text-xl font-semibold">Включено в оргвзнос</h3><ul className="mt-4 list-disc space-y-2 pl-5">{included.map(x => <li className={copy} key={x}>{x}</li>)}</ul></div>
                        <div><h3 className="text-xl font-semibold">Оплачивается самостоятельно</h3><ul className="mt-4 list-disc space-y-2 pl-5">{extra.map(x => <li className={copy} key={x}>{x}</li>)}</ul></div>
                    </div>
                    <p className={`${copy} mt-8`}>Это платная научно-историческая экспедиция небольшой группы. Взнос делает возможными транспорт, питание, сопровождение специалистов и исследовательскую работу на удалённой территории.</p>
                </section>

                <section id="equipment" className={`${section} pt-20`}>
                    <h2 className={title}>Подготовка и снаряжение</h2>
                    <p className={`${copy} mt-4`}>Жить будем в палаточном лагере. Нужны палатка, спальник и коврик. Погода на Севере быстро меняется, а дороги на полуостровах сложные. Пешие выходы — налегке или с небольшим рюкзаком. На маршруте готовим на газовых горелках и дежурим по очереди.</p>
                    <p className={`${copy} mt-4`}>Маршрут проходит по территории природного парка «Полуострова Рыбачий и Средний». Инструкторы помогут подготовиться к поездке.</p>
                    <a href="https://disk.yandex.ru/i/c7uDQ8QzyOLyjw" target="_blank" rel="noreferrer" className="mt-5 inline-block font-medium text-primary underline">Скачать список снаряжения</a>
                </section>

                <section className={`${section} pt-20`}>
                    <h2 className={title}>Фото с экспедиции</h2>
                    <div className="mt-8 grid grid-cols-4 gap-3 down-md:grid-cols-2">{gallery.map((src, i) => <a key={src} href={src} target="_blank" rel="noreferrer" aria-label={`Открыть фотографию ${i + 1} крупнее`}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- фотографии маршрута */}
                        <img src={src} width={600} height={600} alt={`Кольский полуостров, фотография ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-[10px] object-cover" />
                    </a>)}</div>
                    <h2 className={`${title} mt-16`}>Видео с экспедиции</h2>
                    <div className="mt-8 grid grid-cols-3 gap-4 down-md:grid-cols-2 down-sm:grid-cols-1">{video.map(name => <video key={name} controls preload="none" playsInline poster={`${videoBase}/${name}.jpg`} className="aspect-video w-full rounded-[10px] bg-ink"><source src={`${videoBase}/${name}.mp4`} type="video/mp4" /></video>)}</div>
                </section>

                <section id="faq" className={`${section} pt-20`}>
                    <h2 className={title}>Часто задаваемые вопросы</h2>
                    <div className="mt-8 divide-y divide-accent-bg border-y border-accent-bg">{faq.map(([question, answer]) => <details key={question} className="py-5"><summary className="cursor-pointer text-lg font-medium">{question}</summary><p className={`${copy} mt-3`}>{answer}</p></details>)}</div>
                </section>

                <section id="contact" className={`${section} pt-20`}>
                    <div className="rounded-[10px] bg-field p-8 down-sm:p-5"><h2 className={title}>Остались вопросы?</h2><p className={`${copy} mt-3`}>Оставьте заявку или напишите организатору в удобном мессенджере.</p><div className="mt-6 flex flex-wrap gap-4"><ApplicationButton className={button} expedition="kolsky" locale={locale} />{[["Telegram", TELEGRAM], ["ВКонтакте", VK], ["MAX", MAX]].map(([label, href]) => <a key={label} href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center rounded-[10px] border border-primary px-5 text-primary no-underline">{label}</a>)}</div></div>
                    <p className="mt-8 text-sm text-caption">Партнёр экспедиции — Общественное движение популяризации науки «Проекты Дробышевского».</p>
                </section>
            </main>
        </PublicShell>
    );
}
