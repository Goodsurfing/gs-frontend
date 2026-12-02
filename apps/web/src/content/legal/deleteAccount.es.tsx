import Link from "next/link";

import { BULLETS, LINK, type LegalDocument, NUMBERED, SECTION, SUBTITLE, TITLE } from "./styles";

/** «Удаление аккаунта и данных» (испанский) — перевод deleteAccount.ru.tsx, править вместе. */
export const DELETE_ACCOUNT_ES: LegalDocument = {
    intro: {
        title: "GoodSurfing (Гудсёрфинг)",
        text: "GoodSurfing es el sitio web goodsurfing.org y la aplicación móvil GoodSurfing para viajes de voluntariado. El desarrollador y responsable del tratamiento de datos es la organización autónoma sin ánimo de lucro «Goodsurfing — Viajes solidarios» (АНО «Гудсёрфинг — добрые путешествия»). Aquí se explica cómo eliminar tu cuenta y qué datos se eliminan y cuáles se conservan.",
    },
    menu: [
        { id: "1", title: "1. Cómo eliminar tu cuenta" },
        { id: "2", title: "2. Qué se elimina" },
        { id: "3", title: "3. Qué se conserva" },
        { id: "4", title: "4. Plazos" },
        { id: "5", title: "5. Contacto" },
    ],
    body: (
        <>
            <div className={SECTION} id="1">
                <h2 className={TITLE}>1. Cómo eliminar tu cuenta</h2>
                <div>
                    <h3 className={SUBTITLE}>En la aplicación GoodSurfing</h3>
                    <ol className={NUMBERED}>
                        <li>Inicia sesión y abre la pestaña «Perfil».</li>
                        <li>Pulsa «Ajustes».</li>
                        <li>Pulsa «Eliminar cuenta».</li>
                        <li>Confirma la eliminación.</li>
                    </ol>
                    <h3 className={SUBTITLE}>En goodsurfing.org</h3>
                    <ol className={NUMBERED}>
                        <li>Inicia sesión.</li>
                        <li>Abre la página <Link className={LINK} href="/es/profile/privacy">«Privacidad»</Link> (https://goodsurfing.org/es/profile/privacy).</li>
                        <li>Haz clic en «Eliminar cuenta».</li>
                        <li>Confirma la eliminación.</li>
                    </ol>
                    <h3 className={SUBTITLE}>Si no puedes iniciar sesión</h3>
                    <ol className={NUMBERED}>
                        <li>Escribe a <a className={LINK} href="mailto:support@goodsurfing.org">support@goodsurfing.org</a> desde la dirección de correo con la que registraste la cuenta.</li>
                        <li>Indica en el asunto «Eliminación de cuenta».</li>
                        <li>Eliminaremos la cuenta y te responderemos en un plazo de 30 días.</li>
                    </ol>
                    <p>
                        La eliminación no se puede deshacer. Si solo quieres ocultar tu perfil por un tiempo, en la misma
                        página «Privacidad» está la opción «Desactivar y ocultar mi cuenta».
                    </p>
                </div>
            </div>
            <div className={SECTION} id="2">
                <h2 className={TITLE}>2. Qué se elimina</h2>
                <div>
                    <ul className={BULLETS}>
                        <li>Nombre y apellidos (en su lugar se muestra «Usuario eliminado»), fecha de nacimiento, teléfono, país y ciudad, el texto «Sobre mí».</li>
                        <li>Dirección de correo y contraseña. Ya no se puede iniciar sesión en la cuenta, y puedes volver a registrarte con el mismo correo.</li>
                        <li>Foto de perfil y fotos de la galería: se quitan de la cuenta y dejan de mostrarse.</li>
                        <li>Enlaces a redes sociales y vídeos, habilidades y datos adicionales del voluntario.</li>
                        <li>El inicio de sesión con VK y otros métodos vinculados, todas las sesiones abiertas en tus dispositivos.</li>
                        <li>Suscripciones a notificaciones de la aplicación y del navegador, búsquedas de vacantes guardadas, lista de amigos.</li>
                        <li>El consentimiento para el boletín: se retira y tu dirección se elimina de la lista de envío.</li>
                        <li>Las vacantes publicadas de un anfitrión se retiran de la publicación.</li>
                    </ul>
                </div>
            </div>
            <div className={SECTION} id="3">
                <h2 className={TITLE}>3. Qué se conserva</h2>
                <div>
                    Estos datos se conservan sin tu nombre, correo ni teléfono, y ya no se pueden vincular contigo:
                    <ul className={BULLETS}>
                        <li>Pagos, membresías y donaciones (importe, fecha, estado), para la contabilidad.</li>
                        <li>Solicitudes a vacantes, mensajes y reseñas: los necesita la otra parte; en ellos tu nombre se sustituye por «Usuario eliminado».</li>
                        <li>La descripción de la organización y las vacantes retiradas (para anfitriones). Si quieres que también se eliminen, escríbenos.</li>
                    </ul>
                </div>
            </div>
            <div className={SECTION} id="4">
                <h2 className={TITLE}>4. Plazos</h2>
                <div>
                    <ul className={BULLETS}>
                        <li>Los datos de la sección 2 se eliminan inmediatamente después de confirmar la eliminación.</li>
                        <li>En las copias de seguridad de la base de datos se conservan hasta 14 días; después, las copias se eliminan.</li>
                        <li>Los pagos, membresías y donaciones anonimizados se conservan durante el plazo que exige la legislación contable.</li>
                        <li>Las solicitudes, mensajes y reseñas anonimizados no se eliminan automáticamente; puedes solicitar su eliminación en support@goodsurfing.org.</li>
                    </ul>
                </div>
            </div>
            <div className={SECTION} id="5">
                <h2 className={TITLE}>5. Contacto</h2>
                <div>
                    Organización autónoma sin ánimo de lucro «Goodsurfing — Viajes solidarios».
                    <br />
                    Correo: <a className={LINK} href="mailto:support@goodsurfing.org">support@goodsurfing.org</a>
                    <br />
                    Cómo tratamos los datos personales se describe en nuestra <Link className={LINK} href="/es/privacy-policy">política de privacidad</Link>.
                </div>
            </div>
        </>
    ),
};
