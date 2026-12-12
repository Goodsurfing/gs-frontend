import Link from "next/link";

import { BULLETS, LINK, type LegalDocument, NUMBERED, SECTION, SUBTITLE, TITLE } from "./styles";

/** «Удаление аккаунта и данных» (английский) — перевод deleteAccount.ru.tsx, править вместе. */
export const DELETE_ACCOUNT_EN: LegalDocument = {
    intro: {
        title: "GoodSurfing (Гудсёрфинг)",
        text: "GoodSurfing is the website goodsurfing.org and the GoodSurfing mobile app for volunteer travel. The developer and data controller is the autonomous non-profit organization “Goodsurfing — Good Travels” (АНО «Гудсёрфинг — добрые путешествия»). This page explains how to delete your account, which data is deleted and which is kept.",
    },
    menu: [
        { id: "1", title: "1. How to delete your account" },
        { id: "2", title: "2. What is deleted" },
        { id: "3", title: "3. What is kept" },
        { id: "4", title: "4. Retention periods" },
        { id: "5", title: "5. Contacts" },
    ],
    body: (
        <>
            <div className={SECTION} id="1">
                <h2 className={TITLE}>1. How to delete your account</h2>
                <div>
                    <h3 className={SUBTITLE}>In the GoodSurfing app</h3>
                    <ol className={NUMBERED}>
                        <li>Sign in and open the “Profile” tab.</li>
                        <li>Tap “Settings”.</li>
                        <li>Tap “Delete account”.</li>
                        <li>Confirm the deletion.</li>
                    </ol>
                    <h3 className={SUBTITLE}>On goodsurfing.org</h3>
                    <ol className={NUMBERED}>
                        <li>Sign in.</li>
                        <li>Open the <Link className={LINK} href="/en/profile/privacy">“Privacy”</Link> page (https://goodsurfing.org/en/profile/privacy).</li>
                        <li>Click “Delete account”.</li>
                        <li>Confirm the deletion.</li>
                    </ol>
                    <h3 className={SUBTITLE}>If you cannot sign in</h3>
                    <ol className={NUMBERED}>
                        <li>Email <a className={LINK} href="mailto:support@goodsurfing.org">support@goodsurfing.org</a> from the email address your account is registered with.</li>
                        <li>Use the subject “Account deletion”.</li>
                        <li>We will delete the account and reply within 30 days.</li>
                    </ol>
                    <p>
                        Deletion cannot be undone. If you only want to hide your profile for a while, the same “Privacy”
                        page has the “Deactivate and hide my account” setting.
                    </p>
                </div>
            </div>
            <div className={SECTION} id="2">
                <h2 className={TITLE}>2. What is deleted</h2>
                <div>
                    <ul className={BULLETS}>
                        <li>First and last name (shown as “Deleted user” instead), date of birth, phone number, country and city, the “About me” text.</li>
                        <li>Email address and password. You can no longer sign in to the account, and you can register again with the same email.</li>
                        <li>Profile photo and gallery photos: they are removed from the account and are no longer shown anywhere.</li>
                        <li>Social media and video links, volunteer skills and additional details.</li>
                        <li>Sign-in with VK and other linked sign-in methods, all signed-in sessions on your devices.</li>
                        <li>App and browser notification subscriptions, saved vacancy searches, friends list.</li>
                        <li>Consent to the newsletter: it is withdrawn and your address is removed from the mailing list.</li>
                        <li>A host’s published vacancies are unpublished.</li>
                    </ul>
                </div>
            </div>
            <div className={SECTION} id="3">
                <h2 className={TITLE}>3. What is kept</h2>
                <div>
                    This data remains without your name, email or phone number and can no longer be linked to you:
                    <ul className={BULLETS}>
                        <li>Payments, memberships and donations (amount, date, status) — for accounting purposes.</li>
                        <li>Applications to vacancies, messages and reviews — the other party needs them; your name in them is replaced with “Deleted user”.</li>
                        <li>The organization description and unpublished vacancies (for hosts). If you want them deleted too, write to us.</li>
                    </ul>
                </div>
            </div>
            <div className={SECTION} id="4">
                <h2 className={TITLE}>4. Retention periods</h2>
                <div>
                    <ul className={BULLETS}>
                        <li>The data listed in section 2 is deleted immediately after you confirm the deletion.</li>
                        <li>Database backups keep it for up to 14 days, after which the backups are deleted.</li>
                        <li>Anonymized payments, memberships and donations are kept for as long as accounting law requires.</li>
                        <li>Anonymized applications, messages and reviews are not deleted automatically; you can request their deletion at support@goodsurfing.org.</li>
                    </ul>
                </div>
            </div>
            <div className={SECTION} id="5">
                <h2 className={TITLE}>5. Contacts</h2>
                <div>
                    Autonomous non-profit organization “Goodsurfing — Good Travels”.
                    <br />
                    Email: <a className={LINK} href="mailto:support@goodsurfing.org">support@goodsurfing.org</a>
                    <br />
                    How we process personal data is described in our <Link className={LINK} href="/en/privacy-policy">privacy policy</Link>.
                </div>
            </div>
        </>
    ),
};
