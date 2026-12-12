import { type Locale, localePrefix } from "@/i18n/config";

/**
 * Адреса страниц — те же, что у старого фронта (src/shared/config/routes в
 * корне): ссылки, письма и закладки должны работать без изменений.
 */
// У русского префикса нет: главная — «/», у en/es — «/en», «/es»
const path = (locale: Locale, rest = "") => `${localePrefix(locale)}${rest}` || "/";

export const routes = {
    main: (l: Locale) => path(l),
    offersMap: (l: Locale) => path(l, "/offers-map"),
    offersMapCategory: (l: Locale, categoryId: number) => path(l, `/offers-map?category=${categoryId}`),
    volunteering: (l: Locale, slug: string) => path(l, `/volunteering/${slug}`),
    volunteeringHub: (l: Locale) => path(l, "/volunteering"),
    expeditions: (l: Locale) => path(l, "/expeditions"),
    expeditionMongolia: (l: Locale) => path(l, "/expeditions/mongolia"),
    expeditionKolsky: (l: Locale) => path(l, "/expeditions/kolsky"),
    volunteerInRussia: (l: Locale) => path(l, "/volunteer-in-russia"),
    workawayRussia: (l: Locale) => path(l, "/workaway-russia"),
    winterVolunteering: (l: Locale) => path(l, "/winter-volunteering"),
    blog: (l: Locale) => path(l, "/blog"),
    blogArticle: (l: Locale, slug: string) => path(l, `/blog/${slug}`),
    categories: (l: Locale) => path(l, "/categories"),
    createArticle: (l: Locale) => path(l, "/volunteer/create-article"),
    video: (l: Locale) => path(l, "/video"),
    ambassadors: (l: Locale) => path(l, "/ambassadors"),
    academy: (l: Locale) => path(l, "/academy-main"),
    academyCourse: (l: Locale, id: string) => path(l, `/academy-course/${id}`),
    academyLesson: (l: Locale, id: string) => path(l, `/academy-lesson/${id}`),
    npo: (l: Locale) => path(l, "/npo"),
    ourTeam: (l: Locale) => path(l, "/our-team"),
    membership: (l: Locale) => path(l, "/membership"),
    achievements: (l: Locale) => path(l, "/achievements"),
    /** «Гудсёрфинг на телефоне»: Android — сторы, iPhone — сайт на экране «Домой» */
    app: (l: Locale) => path(l, "/app"),
    people: (l: Locale) => path(l, "/people"),
    /** Приглашение в членство «на двоих» */
    membershipDuo: (l: Locale, token: string) => path(l, `/membership/duo/${token}`),
    rules: (l: Locale) => path(l, "/rules"),
    privacyPolicy: (l: Locale) => path(l, "/privacy-policy"),
    /** Удаление аккаунта и данных — открывается без входа (требование Google Play) */
    deleteAccount: (l: Locale) => path(l, "/delete-account"),
    news: (l: Locale) => path(l, "/news"),
    aboutProject: (l: Locale) => path(l, "/about-project"),
    findJob: (l: Locale) => path(l, "/find-job"),
    feedback: (l: Locale) => path(l, "/feedback"),
    becomeHost: (l: Locale) => path(l, "/become-host"),
    paymentSecurityPolicy: (l: Locale) => path(l, "/payment-security-policy"),
    offer: (l: Locale, id: string | number) => path(l, `/offers/${id}`),
    /** Мастер вакансии начинается с «Где» */
    offerEdit: (l: Locale, id: string | number) => path(l, `/offers/where/${id}`),
    /** Приветствие мастера вакансии: с него начинается черновик */
    offerWelcome: (l: Locale, id: string | number) => path(l, `/offers/welcome/${id}`),
    /** Шаг мастера вакансии: welcome, where, when, who-needs, description, what-to-do, conditions, finishing-touches */
    offerStep: (l: Locale, step: string, id: string | number) => path(l, `/offers/${step}/${id}`),
    organization: (l: Locale, id: string) => path(l, `/organizations/${id}`),
    hostInfo: (l: Locale) => path(l, "/host/info"),
    hostRegister: (l: Locale) => path(l, "/host/register"),
    hostGallery: (l: Locale) => path(l, "/host/gallery"),
    hostVideo: (l: Locale) => path(l, "/host/video"),
    hostTeam: (l: Locale) => path(l, "/host/team"),
    hostReview: (l: Locale) => path(l, "/host/review"),
    hostBadge: (l: Locale) => path(l, "/host/badge"),
    hostNotes: (l: Locale) => path(l, "/host/notes"),
    hostNotifications: (l: Locale) => path(l, "/host/notifications"),
    /** Сборы организатора */
    hostDonations: (l: Locale) => path(l, "/host/donations"),
    /** Пожертвования, полученные организатором (не путать с публичным рейтингом /donation-rating) */
    hostDonationRating: (l: Locale) => path(l, "/host/donation-rating"),
    journals: (l: Locale) => path(l, "/journals"),
    donationsMap: (l: Locale) => path(l, "/donation-map"),
    donationRating: (l: Locale) => path(l, "/donation-rating"),
    donationReports: (l: Locale) => path(l, "/donation-reports"),
    /** Публичная страница сбора */
    fundraise: (l: Locale, id: string) => path(l, `/fundraise/${id}`),
    /** Мастер сбора начинается с «Где» */
    fundraiseEdit: (l: Locale, id: string) => path(l, `/fundraise/where/${id}`),
    /** Шаг мастера сбора (мастер — в старом SPA) */
    fundraiseStep: (l: Locale, step: "where" | "when" | "amount" | "description" | "auto-messages", id: string) => path(l, `/fundraise/${step}/${id}`),
    /** Приветствие перед мастером: сюда ведут «Добавить сбор» и «Редактировать» в списке сборов */
    fundraiseWelcome: (l: Locale, id: string) => path(l, `/fundraise/welcome/${id}`),
    donationPay: (l: Locale, id: string) => path(l, `/donation/pay/${id}`),
    /** Сюда возвращает ЮKassa (бэкенд: YookassaProvider, return_url) */
    donationSuccess: (l: Locale, id: string) => path(l, `/donation/success/${id}`),
    donationFail: (l: Locale, id: string) => path(l, `/donation/fail/${id}`),
    signIn: (l: Locale) => path(l, "/signin"),
    signUp: (l: Locale) => path(l, "/signup"),
    resetPassword: (l: Locale) => path(l, "/reset-password"),
    confirmEmail: (l: Locale) => path(l, "/confirm-email"),
    /** Сюда перенаправляет бэкенд из писем (VerifyEmailController, ResetPasswordRedirectController) */
    confirmEmailSuccess: (l: Locale) => path(l, "/confirm-email-success"),
    confirmError: (l: Locale) => path(l, "/confirm-error"),
    emailAlreadyConfirmed: (l: Locale) => path(l, "/email-already-confirmed"),
    emailExpired: (l: Locale) => path(l, "/email-expired"),
    resetPasswordVerify: (l: Locale) => path(l, "/reset-password-verify"),
    unsubscribed: (l: Locale) => path(l, "/unsubscribed"),
    verifyEmail: (l: Locale) => path(l, "/verify-email"),
    verifyEmailHash: (l: Locale, hash: string) => path(l, `/verify-email-hash/${hash}`),
    profilePrivacy: (l: Locale) => path(l, "/profile/privacy"),
    /** Заблокированные в переписке (GS-282; отдельная страница — 04.12.2026) */
    profileBlocked: (l: Locale) => path(l, "/profile/blocked"),
    /** Подписки на подборку вакансий */
    profileSubscriptions: (l: Locale) => path(l, "/profile/subscriptions"),
    savedSearchUnsubscribe: (l: Locale, token: string) => path(l, `/saved-searches/unsubscribe/${token}`),
    /** Оплата членства; тариф — в ?tariff= */
    payment: (l: Locale) => path(l, "/payment"),
    /** Сюда возвращает ЮKassa после оплаты членства (бэкенд: YookassaProvider, ?payment_id=) */
    paymentSuccess: (l: Locale) => path(l, "/payment/success"),
    paymentFail: (l: Locale) => path(l, "/payment/fail"),
    paymentFeedback: (l: Locale) => path(l, "/payment/feedback"),
    myOffers: (l: Locale) => path(l, "/host/my-offers"),
    hostRelevance: (l: Locale) => path(l, "/host/relevance"),
    emailChangeConfirm: (l: Locale) => path(l, "/email-change/confirm"),
    emailChangeRevert: (l: Locale) => path(l, "/email-change/revert"),
    messenger: (l: Locale) => path(l, "/messenger"),
    /** Чат по заявке (мессенджер — в старом SPA) */
    messengerChat: (l: Locale, id: string | number) => path(l, `/messenger/${id}`),
    profileInfo: (l: Locale) => path(l, "/profile/info"),
    profileInvite: (l: Locale) => path(l, "/profile/invite"),
    profileNotifications: (l: Locale) => path(l, "/profile/notifications"),
    profileRole: (l: Locale) => path(l, "/profile/role"),
    profilePreferences: (l: Locale) => path(l, "/profile/preferences"),
    profileResetPassword: (l: Locale) => path(l, "/profile/reset-password"),
    hostDashboard: (l: Locale) => path(l, "/host/host-dashboard"),
    volunteerDashboard: (l: Locale) => path(l, "/volunteer/volunteer-dashboard"),
    /** «С чего начать» — после входа без адреса возврата (06.11.2026) */
    start: (l: Locale) => path(l, "/start"),
    volunteerSkills: (l: Locale) => path(l, "/volunteer/skills"),
    volunteerReview: (l: Locale) => path(l, "/volunteer/review"),
    volunteerNotes: (l: Locale) => path(l, "/volunteer/notes"),
    volunteerDonations: (l: Locale) => path(l, "/volunteer/donations"),
    volunteerGallery: (l: Locale) => path(l, "/volunteer/gallery"),
    volunteerArticles: (l: Locale) => path(l, "/volunteer/articles"),
    /** Правка своей статьи блога */
    volunteerArticleEdit: (l: Locale, id: string | number) => path(l, `/volunteer/articles/${id}`),
    volunteerSubscribers: (l: Locale) => path(l, "/volunteer/subscribers"),
    favoriteOffers: (l: Locale) => path(l, "/favorite-offers"),
    /** Переписка; {id} — номер чата, подставляется в браузере */
    messengerChatTemplate: (l: Locale) => path(l, "/messenger/{id}"),
    /** Отклик на вакансию; {id} — номер вакансии, подставляется в браузере (возврат после оплаты, GS-341) */
    messengerApplyTemplate: (l: Locale) => path(l, "/messenger/create/{id}"),
    offerTemplate: (l: Locale) => path(l, "/offers/{id}"),
    /** Публичная страница волонтёра; {id} подставляется в браузере */
    volunteerPublic: (l: Locale, id: string) => path(l, `/volunteers/${id}`),
    volunteerPublicTemplate: (l: Locale) => path(l, "/volunteers/{id}"),
    /** Страница организации; {id} подставляется в браузере */
    organizationTemplate: (l: Locale) => path(l, "/organizations/{id}"),
} as const;

export const EXPEDITIONS_URL = "https://expedition.goodsurfing.org/";
export const INTERNATIONAL_URL = "https://international.goodsurfing.org/";
export const PUBLIC_OFFER_PDF = "/assets/docs/npo/Публичная_оферта.pdf";
