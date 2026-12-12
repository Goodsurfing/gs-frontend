"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { Pagination } from "@/components/list/Pagination";
import { useFavoriteOffers } from "@/components/offers/useFavoriteOffers";
import { searchLandingHint } from "@/lib/specialLandings";
import type { CatalogPage } from "@/lib/offersCatalog";
import { type OffersFilters, offersFiltersQuery, OFFERS_PER_PAGE } from "@/lib/offersFilters";

import { type FilterBarLabels, OffersFilterBar } from "./OffersFilterBar";
import { OfferListCard, type OfferListCardLabels } from "./OfferListCard";
import { FreeApplicationsHint } from "./FreeApplicationsHint";
import { OffersMap, type OffersMapLabels } from "./OffersMap";
import { SavedSearchButton, type SubscribeLabels } from "./SavedSearchButton";
import type { SavedSearchSource } from "@/lib/savedSearch";
import { type CatalogView, parseCatalogView, withCatalogView } from "@/lib/catalogView";

import { useNarrowScreen } from "./useNarrowScreen";

export interface CatalogLabels {
    count: string;
    showPassed: string;
    sortLabel: string;
    sortNovelty: string;
    sortPopularity: string;
    sortNearestDate: string;
    backToMap: string;
    hideMap: string;
    search: string;
    searchLabel: string;
    notFound: string;
    loadError: string;
    loadErrorHint: string;
    retry: string;
    pagination: { prev: string; next: string; page: string };
    card: OfferListCardLabels;
    /** Сердечко на картинке карточки — только вошедшим */
    favorite: { add: string; remove: string };
    map: OffersMapLabels;
    filters: FilterBarLabels;
    tabs: { list: string; map: string; filter: string };
    /** Счётчик бесплатных откликов (только вошедшим без членства) */
    quota: { left: string; more: string };
}

type MobileTab = "list" | "map" | "filter";

/**
 * Каталог вакансий на десктопе: слева поиск, счётчик, «Показать прошедшие»,
 * сортировка, список и страницы; справа карта. Вакансия, выбранная в списке,
 * подсвечивается и открывается на карте; выбор пишется в адрес (?offerId=)
 * без перезагрузки — «назад» со страницы вакансии возвращает к ней же.
 * Фильтры, поиск, сортировка и страница — в адресе, список рендерит сервер.
 *
 * Телефон (до 992 px): список, карта и фильтр — вкладками; вкладка «Карта» — в адресе
 * (?view=map). Яндекс.Карты (≈700 КБ по сети) на телефоне грузятся только после
 * нажатия «Карта» — на медленном интернете список открывается в разы быстрее.
 */
export function OffersCatalog({ locale, basePath, filters, page, offerHref, paymentHref, categories, languages, subscribe, labels, initialView = "list" }: {
    locale: string;
    /** Вкладка на телефоне из адреса (?view=map) */
    initialView?: CatalogView;
    /** Оплата членства волонтёра — из счётчика бесплатных откликов */
    paymentHref: string;
    basePath: string;
    filters: OffersFilters;
    categories: { id: number; name: string; color: string }[];
    languages: { value: string; label: string }[];
    /** null — список не загрузился */
    page: CatalogPage | null;
    offerHref: string;
    /** Подписка на подборку по этим фильтрам; source — пришли по ссылке «подписаться» (?subscribe=) */
    subscribe: { source: SavedSearchSource | null; signInHref: string; manageHref: string; labels: SubscribeLabels };
    labels: CatalogLabels;
}) {
    const router = useRouter();
    const favorites = useFavoriteOffers();
    const [selected, setSelected] = useState<number | undefined>(filters.offerId);
    const [mapOpen, setMapOpen] = useState(true);
    const [search, setSearch] = useState(filters.search);
    // GS-280: «зима…» или «workaway» в поиске — ссылка на страницу-подборку (только по-русски)
    const searchHint = searchLandingHint(filters.search, locale);
    // Телефон (до 992 px): список, карта и фильтр — вкладками, как в старом фронте
    const [tab, setTab] = useState<MobileTab>(initialView);
    // Карту, раз открытую на телефоне, не размонтируем: при возврате на вкладку не грузить точки заново
    const [mapVisited, setMapVisited] = useState(initialView === "map");
    const narrow = useNarrowScreen();
    // Пока ширина неизвестна (сервер, гидратация) — карту не монтируем; на компьютере она появится сразу после
    const mountMap = narrow === false || (narrow === true && (tab === "map" || mapVisited));
    const changeTab = useCallback((name: MobileTab) => {
        setTab(name);
        if (name === "map") setMapVisited(true);
        // Без перезагрузки и без новой записи в истории — как выбор вакансии (?offerId=)
        window.history.replaceState(null, "", `${window.location.pathname}${withCatalogView(window.location.search, name === "map" ? "map" : "list")}`);
    }, []);

    const href = useCallback((change: Partial<OffersFilters>) => {
        const query = offersFiltersQuery({ ...filters, offerId: undefined, ...change });
        return query ? `${basePath}?${query}` : basePath;
    }, [basePath, filters]);

    const select = useCallback((id: number) => {
        setSelected(id);
        const query = offersFiltersQuery({ ...filters, offerId: id });
        // Вкладку «Карта» (?view=map) сохраняем: «назад» со страницы вакансии вернёт на карту
        window.history.replaceState(null, "", `${basePath}${withCatalogView(query, parseCatalogView(new URLSearchParams(window.location.search).get("view") ?? undefined))}`);
    }, [basePath, filters]);

    // Карта показывает все вакансии по фильтрам, без учёта страницы списка
    const mapQuery = offersFiltersQuery({ ...filters, page: undefined, offerId: undefined });
    const pages = page ? Math.max(1, Math.ceil(page.total / OFFERS_PER_PAGE)) : 1;
    const hrefFor = (id: number) => offerHref.replace("{id}", String(id));

    const searchForm = (className: string) => (
        <form
            role="search"
            className={className}
            onSubmit={(event) => {
                event.preventDefault();
                router.push(href({ search: search.trim(), page: 1 }));
            }}
        >
            <div className="flex items-center gap-1.5 rounded-[4px] border border-field bg-white px-1.5 py-[3px] transition-colors focus-within:border-primary">
                <input
                    type="search"
                    name="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={labels.search}
                    aria-label={labels.searchLabel}
                    autoComplete="off"
                    className="h-[1.4375em] min-w-0 flex-1 bg-transparent py-1 pl-0 font-[Roboto,Helvetica,Arial,sans-serif] text-[16px] text-black/87 outline-none placeholder:text-black/42 [&::-webkit-search-cancel-button]:hidden"
                />
                <button type="submit" aria-label={labels.searchLabel} className="flex cursor-pointer items-center justify-center p-2 text-black/54">
                    <svg aria-hidden width="16" height="16" viewBox="0 0 18 18" fill="transparent" className="block stroke-caption">
                        <path d="M11.2188 11.2192L16.9996 17.0001M7.1315 13.263C10.5178 13.263 13.263 10.5178 13.263 7.1315C13.263 3.74517 10.5178 1 7.1315 1C3.74517 1 1 3.74517 1 7.1315C1 10.5178 3.74517 13.263 7.1315 13.263Z" strokeWidth="2" />
                    </svg>
                </button>
            </div>
        </form>
    );
    const filterKey = mapQuery;
    const filterBar = (stacked: boolean) => (
        <OffersFilterBar
            key={`${stacked}-${filterKey}`}
            basePath={basePath}
            filters={filters}
            categories={categories}
            languages={languages}
            labels={labels.filters}
            stacked={stacked}
            // Только вкладка, без changeTab: его replaceState со старым адресом перебивал
            // router.push из «Применить», и фильтры на телефоне не применялись. Новый адрес
            // без ?view — и так вкладка «Список».
            onApplied={stacked ? () => setTab("list") : undefined}
            search={stacked ? undefined : searchForm("min-w-[180px] flex-1")}
        />
    );
    const tabButton = (name: MobileTab, text: string, icon?: boolean) => (
        <button
            type="button"
            aria-pressed={tab === name}
            onClick={() => changeTab(name)}
            className={`flex w-full cursor-pointer items-center justify-center gap-2 border border-field px-[35px] py-2.5 ${tab === name ? "bg-primary text-white" : "bg-white text-ink-secondary"}`}
        >
            {text}
            {icon && (
                <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" className="stroke-current">
                    <path d="M11.2188 11.2192L16.9996 17.0001M7.1315 13.263C10.5178 13.263 13.263 10.5178 13.263 7.1315C13.263 3.74517 10.5178 1 7.1315 1C3.74517 1 1 3.74517 1 7.1315C1 10.5178 3.74517 13.263 7.1315 13.263Z" strokeWidth="2" />
                </svg>
            )}
        </button>
    );
    const sortSelect = (className: string) => (
        <select
            aria-label={labels.sortLabel}
            value={filters.sort}
            onChange={(event) => router.push(href({ sort: event.target.value as OffersFilters["sort"], page: 1 }))}
            className={`cursor-pointer border border-caption bg-white px-3.5 text-[16px] ${className}`}
        >
            <option value="popularity">{labels.sortPopularity}</option>
            <option value="novelty">{labels.sortNovelty}</option>
            <option value="nearestDate">{labels.sortNearestDate}</option>
        </select>
    );
    const passedSwitch = (
        <a
            href={href({ showPassed: !filters.showPassed, page: 1 })}
            role="switch"
            aria-checked={filters.showPassed}
            className="flex items-center gap-2.5 text-[14px] leading-[1.5] font-medium text-ink-secondary"
        >
            <span className={`relative h-3.5 w-[34px] shrink-0 rounded-full transition-colors ${filters.showPassed ? "bg-primary/50" : "bg-black/38"}`}>
                <span className={`absolute -top-[3px] h-5 w-5 rounded-full shadow-[0_2px_1px_-1px_rgba(0,0,0,0.2),0_1px_1px_0_rgba(0,0,0,0.14),0_1px_3px_0_rgba(0,0,0,0.12)] transition-[left] ${filters.showPassed ? "left-[14px] bg-primary" : "left-0 bg-white"}`} />
            </span>
            {labels.showPassed}
        </a>
    );

    return (
        <>
        <div className="down-lg:hidden">{filterBar(false)}</div>

        <div className="hidden flex-col gap-2.5 px-5 py-[15px] down-lg:flex">
            {tabButton("list", labels.tabs.list, true)}
            <div className="flex justify-between gap-2.5">
                {tabButton("map", labels.tabs.map)}
                {tabButton("filter", labels.tabs.filter)}
            </div>
            {tab === "list" && (
                <>
                    {sortSelect("h-10 w-full")}
                    <div className="mx-auto">{passedSwitch}</div>
                </>
            )}
        </div>
        {tab === "filter" && <div className="hidden down-lg:block">{filterBar(true)}</div>}

        <div className="flex">
            {/* Десктоп: прокручивается вся страница (раньше — только список в своей половине под высокой
                шапкой фильтров, на ноутбуке было видно 1–2 вакансии), карта справа прилипает под шапкой сайта */}
            <div className={`flex min-w-0 flex-col ${mapOpen ? "flex-[0_0_60%] down-lg:flex-1" : "max-w-full flex-1"} ${tab === "list" ? "" : "down-lg:hidden"}`}>
                <div className="hidden down-lg:block">{searchForm("px-5 pb-[15px]")}</div>

                {subscribe.source === null && page !== null && page.offers.length > 0 && (
                    <div className="hidden down-lg:block">
                        <SavedSearchButton filters={filters} source="button" variant="line" signInHref={subscribe.signInHref} manageHref={subscribe.manageHref} labels={subscribe.labels} />
                    </div>
                )}

                {searchHint && (
                    <p className="border-b border-accent-bg px-[30px] py-3 text-[15px] text-ink-secondary down-lg:px-5">
                        Подборка по запросу: <a href={searchHint.href} className="font-medium text-primary underline">{searchHint.title}</a>
                    </p>
                )}
                <div className="relative flex min-h-[52px] items-center gap-5 bg-field px-[30px] py-2 down-lg:min-h-0 down-lg:px-5 down-lg:py-3">
                    <span className="text-[1.125rem] font-medium text-ink-secondary">{labels.count}</span>
                    <FreeApplicationsHint paymentHref={paymentHref} labels={labels.quota} />
                    <div className="contents down-lg:hidden">
                        {passedSwitch}
                        {sortSelect("h-[30px] w-[200px]")}
                        {subscribe.source === null && page !== null && page.offers.length > 0 && (
                            <span className="ml-auto">
                                <SavedSearchButton filters={filters} source="button" variant="inline" signInHref={subscribe.signInHref} manageHref={subscribe.manageHref} labels={subscribe.labels} />
                            </span>
                        )}
                    </div>
                    {!mapOpen && (
                        <button type="button" onClick={() => setMapOpen(true)} className="ml-auto cursor-pointer font-medium text-primary down-lg:hidden">
                            {labels.backToMap}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setMapOpen((open) => !open)}
                        aria-label={mapOpen ? labels.hideMap : labels.backToMap}
                        aria-expanded={mapOpen}
                        className={`z-[2] flex h-[30px] w-[30px] cursor-pointer items-center justify-center bg-field down-lg:hidden ${mapOpen ? "absolute left-full" : "relative"}`}
                    >
                        <svg aria-hidden width="18" height="8" viewBox="0 0 18 8" className={`transition-transform duration-500 ${mapOpen ? "" : "rotate-180"}`}>
                            <path fillRule="evenodd" clipRule="evenodd" d="M14 5V8L18 4L14 0V3H0V5H14Z" fill="#212121" />
                        </svg>
                    </button>
                </div>

                <div className={`flex flex-1 ${mapOpen ? "flex-col" : "flex-row flex-wrap content-baseline"}`}>
                    {page === null && (
                        <div className="flex w-full flex-col items-center gap-2 p-5 text-center">
                            <p className="text-[14px] font-medium">{labels.loadError}</p>
                            <p className="text-[14px]">{labels.loadErrorHint}</p>
                            <button type="button" onClick={() => router.refresh()} className="mt-2 cursor-pointer rounded-[10px] border border-primary px-[100px] py-3 text-label text-primary hover:bg-primary hover:text-white">
                                {labels.retry}
                            </button>
                        </div>
                    )}
                    {subscribe.source !== null && page !== null && (
                        <div className="w-full">
                            <SavedSearchButton filters={filters} source={subscribe.source} variant="prompt" signInHref={subscribe.signInHref} manageHref={subscribe.manageHref} labels={subscribe.labels} />
                        </div>
                    )}
                    {page?.offers.length === 0 && (
                        <div className="w-full">
                            <p className="w-full p-5 pb-0 text-center text-[14px] font-medium">{labels.notFound}</p>
                            {subscribe.source === null && (
                                <SavedSearchButton filters={filters} source="empty" variant="empty" signInHref={subscribe.signInHref} manageHref={subscribe.manageHref} labels={subscribe.labels} />
                            )}
                        </div>
                    )}
                    {page?.offers.map((offer) => (
                        <OfferListCard
                            key={offer.id}
                            offer={offer}
                            href={hrefFor(offer.id)}
                            selected={offer.id === selected}
                            onSelect={select}
                            wide={!mapOpen}
                            compact={mapOpen}
                            labels={labels.card}
                            favorite={favorites.enabled ? {
                                active: favorites.isFavorite(offer.id),
                                busy: favorites.isBusy(offer.id),
                                labels: labels.favorite,
                                onToggle: () => void favorites.toggleFavorite(offer.id),
                            } : undefined}
                        />
                    ))}
                </div>

                <div className="flex justify-center">
                    <Pagination page={filters.page} count={pages} href={(target) => href({ page: target })} labels={labels.pagination} />
                </div>
            </div>

            {/* Скрытую карту не размонтируем, а прячем: иначе «Вернуться к карте» создавал её
                заново и сбрасывал масштаб и место, где человек был (сообщение тестировщика 06.12) */}
            {/* 65px — высота прилипающей шапки сайта (Header, вариант «плоская») */}
            <div className={`relative flex min-w-0 flex-1 self-start min-[993px]:sticky min-[993px]:top-[65px] min-[993px]:h-[calc(100vh-65px)] down-lg:h-[calc(100vh-14rem)] down-lg:self-auto ${tab === "map" ? "" : "down-lg:hidden"} ${mapOpen ? "" : "min-[993px]:hidden"}`}>
                {mountMap && <OffersMap locale={locale} filtersQuery={mapQuery} selectedOfferId={selected} offerHref={offerHref} labels={labels.map} />}
            </div>
        </div>
        </>
    );
}
