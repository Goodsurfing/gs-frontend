import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";

import { SignupIntentLink } from "@/components/analytics/SignupIntentLink";
import { CommunityNews } from "@/components/home/CommunityNews";
import { EventFeed } from "@/components/home/EventFeed";
import { HeroSlider } from "@/components/home/HeroSlider";
import { HomeAbAnalytics } from "@/components/home/HomeAbAnalytics";
import { HomeSearch } from "@/components/home/HomeSearch";
import { HowItWork } from "@/components/home/HowItWork";
import { JoinLink } from "@/components/home/JoinLink";
import { PhoneHero } from "@/components/home/PhoneHero";
import { PersonalOffers } from "@/components/home/PersonalOffers";
import { ReviewsShowcase } from "@/components/home/ReviewsShowcase";
import { PublicShell } from "@/components/layout/PublicShell";
import { OfferCard, offerCardLabels } from "@/components/offers/OfferCard";
import { Reveal } from "@/components/ui/Reveal";
import type { Locale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { getAboutProject } from "@/lib/aboutProject";
import { categoryLabels, categoryName } from "@/lib/categories";
import { getEventFeed, getFeaturedOffers, getFeaturedReviews, getHomeCategories, getLatestArticles, getMainBanner } from "@/lib/home";
import { mediaUrl } from "@/lib/media";
import { formatStatNumber, roundStat } from "@/lib/formatStat";
import { routes } from "@/lib/routes";
import { takeChars } from "@/lib/textSlice";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { jsonLdGraph } from "@/lib/structuredData";
import { HERO_IMAGES, PHONE_HERO_IMAGE } from "@/lib/heroImages";
import { homeQuickPicks } from "@/lib/landingMenu";
import type { HomeVariant } from "@/lib/abHome";

/*
 * Главная (MainPage старого фронта, GS-219). Два маршрута с одной разметкой — варианты A/B-теста
 * первого экрана на телефоне (lib/abHome.ts): `app/[locale]/page.tsx` — B (GS-292, его же видят
 * роботы), `app/[locale]/ab-home-a/page.tsx` — A (как до GS-292). Шире 768 px они одинаковые;
 * адрес и метаданные (канонический адрес — `/`) у обоих одни.
 */

export type HomeMetadataProps = { params: Promise<{ locale: string }> };

export async function homeMetadata(locale: Locale): Promise<Metadata> {
    const t = await getTranslator(locale, "main");
    const meta = pageMetadata({ locale, path: routes.main(locale), title: t("seo.title"), description: t("seo.description") });
    return {
        ...meta,
        keywords: t("seo.keywords"),
        openGraph: { ...meta.openGraph, title: t("seo.ogTitle"), description: t("seo.ogDescription") },
    };
}


/**
 * Заголовок секции главной (Section + SectionTitle старого фронта).
 * overflow-x-clip: секция во всю ширину окна, а «Наши преимущества» до появления
 * увеличены (Reveal zoom-out, scale 1.2) — на 320–360 px они вылезали за край, и телефон
 * расширял страницу (прокрутка вбок, 04.12.2026). Обрезается только то, что за краем окна;
 * по вертикали ничего не режется (clip, в отличие от hidden, не делает overflow-y: auto)
 */
function Section({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
    return (
        <section className="overflow-x-clip pt-20">
            <div className={`mx-auto w-[1180px] max-[1180px]:w-[992px] down-lg:w-[768px] down-md:w-[480px] down-xs:w-[320px] ${className}`}>
                {title && <h2 className="text-center text-[1.625rem] leading-[123%] font-normal text-ink-secondary">{title}</h2>}
                <div>{children}</div>
            </div>
        </section>
    );
}

/** Символов отзыва в HTML: карточка показывает 6 строк по ~65 знаков, остальное обрезает line-clamp */
const REVIEW_TEXT_CHARS = 600;

/** Ширина картинок «преимуществ» (высота у всех 230) — место резервируется до загрузки */
const BENEFIT_WIDTHS = [197, 208, 197];

/*
 * Плитка направления 126×129. Картинки направлений в хранилище — оригиналы по 40–90 КБ без превью;
 * next/image отдаёт их уменьшенными (256 px, webp — ~10 КБ) и лениво: на телефоне плитки ниже
 * первого экрана. Фон не заливаем: у части картинок прозрачные края.
 */
const CATEGORY_TILE = "relative box-border flex h-[129px] w-[126px] items-end overflow-hidden p-2.5 transition-opacity duration-300 hover:opacity-80";
const CATEGORY_TILE_SIZES = "126px";

/** Картинка с хоста не из images.remotePatterns (next.config.ts) — без оптимизации, иначе next/image падает */
const optimizable = (src: string) => src.startsWith("/") || src.startsWith("https://storage.yandexcloud.net/");

/** Главная (MainPage старого фронта, GS-219); variant — первый экран на телефоне (A/B) */
export async function HomePage({ locale, variant }: { locale: Locale; variant: HomeVariant }) {
    const phoneHero = variant === "b";
    const [t, tMain, categories, offers, reviews, articles, banner, about, feed] = await Promise.all([
        getTranslator(locale),
        getTranslator(locale, "main"),
        getHomeCategories(locale),
        getFeaturedOffers(locale),
        getFeaturedReviews(locale),
        getLatestArticles(locale),
        getMainBanner(locale),
        getAboutProject(locale),
        getEventFeed(locale),
    ]);
    const labels = categoryLabels(t);
    const today = (about as { today?: { volunteerCount?: number; vacancyCount?: number; tripCount?: number } } | null)?.today;
    // «С нами уже более 23 000»: до тысяч от 10 000, до сотен ниже (1 706 → 1 700)
    const round = (value: number) => formatStatNumber(roundStat(value), locale);
    const structuredData = [
        { "@context": "https://schema.org", "@type": "WebSite", name: "GoodSurfing", url: `${siteUrl()}/`, inLanguage: locale, description: tMain("seo.description") },
        { "@context": "https://schema.org", "@type": "Organization", name: "GoodSurfing", url: siteUrl(), description: tMain("seo.description") },
        {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: tMain("seo.title"),
            description: tMain("seo.description"),
            url: `${siteUrl()}${routes.main(locale)}`,
            inLanguage: locale,
            about: ["volunteering", "travel", "expeditions"].map((key) => ({ "@type": "Thing", name: tMain(`geo.about.${key}`) })),
            isPartOf: { "@type": "WebSite", name: "GoodSurfing", url: `${siteUrl()}/` },
        },
    ];

    return (
        <PublicShell locale={locale}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph(structuredData)) }} />
            <HomeAbAnalytics variant={variant} />
            {phoneHero && <PhoneHero
                title={tMain("Путешествуй, помогай, меняй мир")}
                lead={tMain("phoneHero.lead")}
                image={PHONE_HERO_IMAGE}
                catalogHref={routes.offersMap(locale)}
                picks={homeQuickPicks(locale, categories.map((category) => ({ id: category.id, name: categoryName(category.name, t) ?? category.name })))}
                labels={{
                    search: tMain("phoneHero.searchLabel"),
                    placeholder: tMain("phoneHero.placeholder"),
                    find: tMain("phoneHero.find"),
                    picks: tMain("phoneHero.picks"),
                }}
            />}
            {/*
              Первый экран: поиск и направления слева, слайдер справа; уже 1000 px — слайдер сверху.
              На телефоне в варианте B — PhoneHero, здесь только «Присоединиться» и направления; в варианте A —
              как до GS-292: слайдер с заголовком и кнопкой, под ним заголовок, поиск и направления.
            */}
            <div data-ab-home={variant} className={`flex min-h-screen border-b border-accent-bg max-[1000px]:flex-col-reverse ${phoneHero ? "down-md:min-h-0" : ""}`}>
                <div className="w-1/2 bg-white max-[1000px]:w-full">
                    <div className="flex h-full flex-col items-start overflow-visible px-12 py-7 max-[450px]:p-5">
                        <div className={`flex h-full w-full flex-col pt-[100px] max-[1000px]:items-center ${phoneHero ? "down-md:pt-0" : ""}`}>
                            {/* Телефон, вариант B: «Присоединиться» под поиском, вместо кнопки слайда */}
                            {phoneHero && <div className="mb-6 hidden w-full flex-col items-center gap-3 text-center down-md:flex">
                                <p className="text-[16px] leading-[1.35] text-ink-secondary">
                                    {today?.volunteerCount
                                        ? tMain("slider.volunteerCount", { count: today.volunteerCount, displayCount: round(today.volunteerCount) })
                                        : tMain("С нами уже 90 000 путешественников со смыслом со всего мира")}
                                </p>
                                <JoinLink href={routes.signIn(locale)} signedInHref={routes.offersMap(locale)} className="rounded-[10px] border border-host bg-host px-[50px] py-3.5 text-center text-[1rem] leading-[1.375rem] text-white">
                                    {tMain("Присоединиться к сообществу")}
                                </JoinLink>
                            </div>}
                            <div className={`mb-10 flex max-w-[713px] flex-col items-start max-[1000px]:items-center ${phoneHero ? "down-md:hidden" : ""}`}>
                                <h1 className="mb-10 text-left text-[4.5rem] leading-[100%] font-normal text-ink max-[1600px]:text-[48px] max-[1400px]:text-[32px] max-[1000px]:text-center max-[1000px]:text-[48px]! max-[450px]:text-[32px]!">
                                    {t("main.welcome.title")}
                                </h1>
                                <HomeSearch
                                    goal
                                    catalogHref={routes.offersMap(locale)}
                                    offerHref={routes.offer(locale, "{id}")}
                                    categories={labels}
                                    labels={{
                                        placeholder: t("Поиск"),
                                        search: t("Поиск вакансий"),
                                        find: t("Найти"),
                                        clear: t("Очистить"),
                                        showAll: t("Посмотреть все"),
                                        empty: t("Данные вакансии отсутсвуют"),
                                    }}
                                />
                            </div>
                            <div className="mb-[15px] flex max-w-[560px] flex-wrap gap-2.5 max-[1000px]:w-full max-[1000px]:max-w-none max-[1000px]:justify-center">
                                {categories.map((category) => (
                                    <a
                                        key={category.id}
                                        href={routes.offersMapCategory(locale, category.id)}
                                        data-home-collection={`category:${category.name}`}
                                        className={CATEGORY_TILE}
                                    >
                                        {category.image && <Image src={category.image} alt="" fill sizes={CATEGORY_TILE_SIZES} unoptimized={!optimizable(category.image)} className="object-cover" />}
                                        <p lang={locale} className="relative w-full hyphens-auto break-words text-white">{categoryName(category.name, t)}</p>
                                    </a>
                                ))}
                                <a href={routes.categories(locale)} data-home-collection="categories" className={CATEGORY_TILE}>
                                    <Image src="/web/images/home/other-categories.png" alt="" fill sizes={CATEGORY_TILE_SIZES} className="object-cover" />
                                    <p lang={locale} className="relative w-full hyphens-auto break-words text-caption">{t("category-offer.Другие категории")}</p>
                                </a>
                            </div>
                            <div className="mt-auto max-[1000px]:flex max-[1000px]:flex-col max-[1000px]:items-center">
                                <h3 className="mb-5 max-w-[580px] text-[22px] leading-[150%] font-normal text-ink [@media(max-height:1000px)]:text-[18px] max-[1000px]:text-center">
                                    {/* «Больше N путешествий» — принятые заявки из базы (GS-234) */}
                                    {t("main.welcome.activity-title", { trips: round(today?.tripCount ?? 25000) })}
                                </h3>
                            </div>
                        </div>
                    </div>
                </div>
                <div className={`w-1/2 max-[1000px]:w-full ${phoneHero ? "down-md:hidden" : ""}`}>
                    <HeroSlider
                        phonePhotos={!phoneHero}
                        bulletLabel="{{n}}"
                        slides={[
                            {
                                title: tMain("Путешествуй, помогай, меняй мир"),
                                text: tMain("Goodsurfing — способ путешествовать недорого, занимаясь интересным и важным делом с помощью волонтёрства или экспедиций"),
                                description: today?.volunteerCount
                                    ? tMain("slider.volunteerCount", { count: today.volunteerCount, displayCount: round(today.volunteerCount) })
                                    : tMain("С нами уже 90 000 путешественников со смыслом со всего мира"),
                                image: HERO_IMAGES.volunteers,
                                descriptionHref: routes.signIn(locale),
                                button: { text: tMain("Присоединиться к сообществу"), href: routes.signIn(locale), signedInHref: routes.offersMap(locale) },
                            },
                            {
                                title: tMain("Примите тех, кто хочет помогать и делайте мир лучше вместе"),
                                text: tMain("Мы соединяем вас с людьми, готовыми приехать к вам и помочь на месте. Найдите помощников для задач на сезон, экспедицию или долгий проект."),
                                description: today?.vacancyCount
                                    ? tMain("slider.vacancyCount", { count: today.vacancyCount, displayCount: round(today.vacancyCount) })
                                    : tMain("С нами уже больше 1500 проектов"),
                                image: HERO_IMAGES.hosts,
                                descriptionHref: routes.signIn(locale),
                                button: { text: tMain("Стать хостом"), href: routes.becomeHost(locale) },
                            },
                        ]}
                    />
                </div>
            </div>

            <Section title={tMain("Как это работает?")}>
                <HowItWork locale={locale} />
            </Section>

            {banner && (
                // Картинка баннера — оригинал из хранилища: через next/image — уменьшенная и лениво (фон CSS грузится сразу)
                <section className="relative mt-20 flex items-center overflow-hidden rounded-[10px] p-5 down-md:min-h-[200px] down-md:rounded-2xl down-md:px-5 down-md:py-6">
                    {banner.image && <Image src={banner.image} alt="" fill sizes="100vw" unoptimized={!optimizable(banner.image)} className="object-cover" />}
                    <div className="absolute inset-0 bg-black/40" />
                    <div className="relative z-[1] flex w-full items-center justify-between gap-4">
                        <p className="text-[20px] leading-[1.25] font-bold text-white down-md:text-[22px]">{banner.description}</p>
                        <a href={banner.url} className="w-fit rounded-[10px] border border-white px-[50px] py-3.5 text-[1rem] leading-[1.375rem] text-white transition-colors hover:bg-white hover:text-primary">{t("Подробнее")}</a>
                    </div>
                </section>
            )}

            <Section title={tMain("Интересные вакансии")} className="down-md:w-full down-xs:w-full">
                <PersonalOffers offerHref={routes.offer(locale, "{id}")} categories={labels} cardLabels={offerCardLabels(t)} labels={{ prev: t("slider.previous"), next: t("slider.next") }}>
                        {offers.map((offer) => (
                            <OfferCard key={offer.id} offer={offer} href={routes.offer(locale, offer.id)} category={categoryName(offer.categories[0]?.name, t)} labels={offerCardLabels(t)} />
                        ))}
                </PersonalOffers>
            </Section>

            <EventFeed
                locale={locale}
                events={feed}
                title={tMain("eventFeed.title")}
                prevLabel={t("slider.previous")}
                nextLabel={t("slider.next")}
                labels={{
                    badge: tMain("eventFeed.badge"),
                    trip: tMain("eventFeed.trip"),
                    member: tMain("eventFeed.member"),
                    memberInternational: tMain("eventFeed.memberInternational"),
                    vacancy: tMain("eventFeed.vacancy"),
                    review: tMain("eventFeed.review"),
                    article: tMain("eventFeed.article"),
                    holders: tMain("eventFeed.holders"),
                }}
            />

            <Section title={tMain("Наши преимущества")}>
                <div className="mt-5 flex w-full items-center justify-between down-md:flex-col">
                    {[
                        ["Прямой контакт", "Общайтесь с принимающей стороной напрямую: задавайте вопросы, уточняйте условия, договаривайтесь о датах и формате участия. Так проще понять, подходит ли вам проект, ещё до поездки"],
                        ["Больше возможностей", "Гудсёрфинг объединяет самые разные направления путешествия со смыслом: от волонтёрства на фермах до археологических экспедиций"],
                        ["Надёжно", "Все принимающие стороны проходят проверку и участвуют в рейтинге. Отзывы открыты для всех и каждый может рассказать о всех нюансах"],
                    ].map(([title = "", text = ""], index) => (
                        <Reveal key={title} from={index % 2 === 0 ? "zoom-in" : "zoom-out"} className="flex w-[32%] flex-col items-center text-center text-ink-secondary down-md:mb-10 down-md:w-full">
                            {/* eslint-disable-next-line @next/next/no-img-element -- иллюстрация */}
                            <img src={`/web/images/home/benefit${index + 1}.png`} alt={tMain(title)} loading="lazy" width={BENEFIT_WIDTHS[index]} height={230} />
                            <h3 className="mt-10 mb-5 text-[1.125rem] leading-[122%] font-medium">{tMain(title)}</h3>
                            <p className="text-[0.875rem] leading-[157%]">{tMain(text)}</p>
                        </Reveal>
                    ))}
                </div>
            </Section>

            <section className="mt-[130px] box-border w-full bg-ink px-[50px] pt-[50px] pb-[160px]">
                <div className="flex flex-col items-center text-center">
                    <h2 className="text-[1.625rem] leading-[123%] font-normal text-accent-bg">{tMain("Стань волонтёром")}</h2>
                    <p className="mt-[50px] mb-[60px] max-w-[780px] text-[0.875rem] leading-[157%] text-[#82949F]">{tMain("Быть гудсёрфером")}</p>
                    <div className="mb-[60px] flex w-[1180px] flex-wrap items-center justify-between max-[1180px]:w-[992px] max-[1180px]:justify-center down-lg:w-[768px] down-md:w-[480px] down-xs:w-[320px]">
                        {["Поиск по карте", "Встречи с гудсёрферами", "Поиск попутчиков", "Общение на сервисе", "Отзывы волонтёров", "Система рейтинга", "Лист пожеланий"].map((title, index) => (
                            <Reveal key={title} from={index % 2 === 0 ? "up" : "down"} className="flex cursor-default items-center max-[1180px]:m-[30px]">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#303A40] text-[1.125rem] font-semibold text-caption">{index + 1}</div>
                                <span className="ml-2.5 max-w-[90px] text-left text-[0.875rem] leading-[129%] font-semibold text-accent-bg">{tMain(title)}</span>
                            </Reveal>
                        ))}
                    </div>
                    <SignupIntentLink role="volunteer" href={routes.profileRole(locale)} className="rounded-[10px] border border-host bg-host px-[50px] py-3.5 text-center text-[1rem] leading-[1.375rem] text-white transition-colors hover:bg-white hover:text-host">
                        {tMain("Начать сейчас")}
                    </SignupIntentLink>
                </div>
            </section>

            <section className="-mt-[5%] box-border flex w-full justify-center">
                <ReviewsShowcase
                    labels={{ prev: t("slider.previous"), next: t("slider.next") }}
                    reviews={reviews.map((review) => ({
                        id: String(review.id),
                        title: review.title,
                        // На карточке — 6 строк (line-clamp), полный отзыв (до нескольких КБ) в HTML не нужен
                        text: takeChars(review.description, REVIEW_TEXT_CHARS),
                        // Своих фото почти ни у кого нет (8 из 641 на 06.11.2026) — тогда обложка вакансии
                        image: mediaUrl(review.images[0], "large") ?? mediaUrl(review.vacancyImage, "large") ?? "",
                        author: review.authorName,
                        avatar: mediaUrl(review.authorAvatar, "small"),
                        href: routes.offer(locale, review.vacancyId),
                    }))}
                />
            </section>

            <Section title={tMain("Новое из Сообщества")}>
                <div className="flex w-full flex-col items-center">
                    <p className="mt-[30px] mb-[35px] text-center">{tMain("Объединяет всех, кто увлечён путешествиями и готов поделиться своим опытом.")}</p>
                    <CommunityNews
                        labels={{ prev: t("slider.previous"), next: t("slider.next") }}
                        items={articles.map((article) => ({
                            id: String(article.id),
                            title: article.name,
                            date: article.created,
                            image: mediaUrl(article.image, "large"),
                            href: routes.blogArticle(locale, article.slug),
                        }))}
                    />
                </div>
            </Section>

            <section className="mt-[60px] flex w-full items-center justify-center bg-field pt-[65px] pb-[75px]">
                <div className="flex max-w-[780px] flex-col items-center">
                    <h2 className="text-center text-[1.625rem] leading-[123%] font-normal text-ink-secondary">{tMain("Прими гудсёрферов")}</h2>
                    <p className="mt-[30px] mb-10 max-w-[95%] text-center text-[0.875rem] leading-[157%] text-ink-secondary">{tMain("Получайте помощь")}</p>
                    <SignupIntentLink role="host" href={routes.becomeHost(locale)} className="inline-block rounded-[10px] bg-primary px-[50px] py-3.5 text-center text-[1rem] leading-[1.375rem] text-white transition-colors hover:bg-primary-hover">
                        {tMain("Стать организатором")}
                    </SignupIntentLink>
                </div>
            </section>
        </PublicShell>
    );
}
