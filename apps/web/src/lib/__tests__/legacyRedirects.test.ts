import { describe, expect, it } from "vitest";

import { isLegacyGonePath, legacyBackendPath, legacyBlogArticle, legacyRedirect } from "../legacyRedirects";

describe("старые адреса — 301 с сервера", () => {
    it("адреса *-personal старого SPA", () => {
        expect(legacyRedirect("/offer-personal/5561")).toBe("/offers/5561");
        expect(legacyRedirect("/en/offer-personal/5561")).toBe("/en/offers/5561");
        expect(legacyRedirect("/host-personal/019dbeab-7f91-714c-a8e5-a669569e2d63")).toBe("/organizations/019dbeab-7f91-714c-a8e5-a669569e2d63");
        expect(legacyRedirect("/es/volunteer-personal/019dbe7e-8111-708f-b122-095f414d8ad1/")).toBe("/es/volunteers/019dbe7e-8111-708f-b122-095f414d8ad1");
        expect(legacyRedirect("/donation-personal/0a1b")).toBe("/fundraise/0a1b");
    });

    it("списки вакансий старого сайта — на карту", () => {
        expect(legacyRedirect("/offers/index")).toBe("/offers-map");
        expect(legacyRedirect("/offers/host")).toBe("/offers-map");
        expect(legacyRedirect("/en/offers/index")).toBe("/en/offers-map");
    });

    it("старая вакансия с языком — на адрес, который разбирает бэкенд", () => {
        expect(legacyRedirect("/en/offers/host/857")).toBe("/offers/host/857");
        expect(legacyRedirect("/es/offers/host/1644")).toBe("/offers/host/1644");
    });

    it("страницы старого сайта, которые раньше переводил nginx старого SPA", () => {
        expect(legacyRedirect("/about")).toBe("/about-project");
        expect(legacyRedirect("/about-nko")).toBe("/npo");
        expect(legacyRedirect("/offers")).toBe("/offers-map");
        expect(legacyRedirect("/offers/")).toBe("/offers-map");
    });

    it("вакансия и статья по старому id — на бэкенд как есть", () => {
        expect(legacyBackendPath("/offers/host/857")).toBe("/offers/host/857");
        expect(legacyBackendPath("/blog/article/100")).toBe("/blog/article/100");
        expect(legacyBackendPath("/offers/857")).toBeNull();
        expect(legacyBackendPath("/blog/some-slug")).toBeNull();
        expect(legacyBackendPath("/offers/host/857/extra")).toBeNull();
    });

    it("остальное не трогает", () => {
        expect(legacyRedirect("/offers/5561")).toBeNull();
        expect(legacyRedirect("/offers/host/857")).toBeNull();
        expect(legacyRedirect("/de/offer-personal/1")).toBeNull();
        expect(legacyRedirect("/offer-personal/1/extra")).toBeNull();
        expect(legacyRedirect("/no-such-page")).toBeNull();
    });
});

describe("старые статьи блога с языком или id в параметре — на адрес, который разбирает бэкенд", () => {
    const q = (query = "") => new URLSearchParams(query);

    it("язык в адресе и «/» в конце", () => {
        expect(legacyBlogArticle("/en/blog/article/100", q())).toBe("/blog/article/100");
        expect(legacyBlogArticle("/es/blog/article/7/", q())).toBe("/blog/article/7");
        expect(legacyBlogArticle("/blog/article/7/", q())).toBe("/blog/article/7");
    });

    it("id в параметре", () => {
        expect(legacyBlogArticle("/blog/article", q("id=100"))).toBe("/blog/article/100");
        expect(legacyBlogArticle("/en/blog/article", q("id=12&utm=x"))).toBe("/blog/article/12");
    });

    it("адрес бэкенда, статьи по slug и мусор не трогаются", () => {
        expect(legacyBlogArticle("/blog/article/100", q())).toBeNull();
        expect(legacyBlogArticle("/blog/kak-ya-byl-volonterom", q("id=1"))).toBeNull();
        expect(legacyBlogArticle("/blog/article", q())).toBeNull();
        expect(legacyBlogArticle("/blog/article", q("id=abc"))).toBeNull();
        expect(legacyBlogArticle("/en/blog/article/abc", q())).toBeNull();
    });
});

describe("адреса старого сайта без аналога — 410", () => {
    it("профиль и фото волонтёра по старому id, автор блога, картинки старого сайта", () => {
        for (const path of ["/volunteer/123", "/en/volunteer/123", "/es/volunteer/123/", "/volunteer/photos", "/en/volunteer/photos", "/author", "/en/author", "/es/author/", "/images/media_storage/1-2-3-4-5.jpg"]) {
            expect(isLegacyGonePath(path), path).toBe(true);
        }
    });

    it("кабинет волонтёра, публичные профили и картинки нового сайта не задеты", () => {
        for (const path of ["/volunteer", "/volunteer/volunteer-dashboard", "/en/volunteer/gallery", "/volunteer/articles/12", "/volunteers/019dbe7e-8111-708f-b122-095f414d8ad1", "/web/images/home/benefit1.png", "/images/favicon.png", "/blog/author", "/authors"]) {
            expect(isLegacyGonePath(path), path).toBe(false);
        }
    });
});
