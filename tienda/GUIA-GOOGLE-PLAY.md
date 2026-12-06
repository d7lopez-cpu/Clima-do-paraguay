# Publicar Clima PY en Google Play

La app de Google Play es la misma PWA que está en https://clima-do-paraguay.climapy.workers.dev (Cloudflare), envuelta en una **Trusted Web Activity (TWA)**: Chrome la abre a pantalla completa, sin barra de dirección. Cada cambio que se publica en la web llega solo a la app, sin subir una versión nueva a la tienda.

## Lo que ya está listo en este repositorio

| Qué | Dónde |
|---|---|
| Política de privacidad (Google la pide como enlace) | `privacidad.html` → https://clima-do-paraguay.climapy.workers.dev/privacidad.html |
| Capturas de celular 1080 × 1920 (Play pide de 2 a 8) | `img/capturas/captura-1.png` a `captura-4.png` |
| Imagen destacada 1024 × 500 | `tienda/imagen-destacada.png` |
| Ícono 512 × 512 | `img/icono-512.png` |
| Manifiesto con capturas y descripción | `manifest.webmanifest` |
| Dentro de la app no aparece «Instalar» | `js/10-acciones.js` (detecta la app de Play y la PWA instalada) |
| El botón atrás de Android cierra menús y hojas antes de salir | `js/10-acciones.js` |
| Archivo de verificación publicado | `.well-known/assetlinks.json` → https://clima-do-paraguay.climapy.workers.dev/.well-known/assetlinks.json |

## Paso 1 · Cuenta de Google Play Console

1. Entra a https://play.google.com/console y crea una cuenta de **desarrollador personal**: pago único de **USD 25** y verificación de identidad con documento.
2. Las cuentas personales nuevas tienen que hacer una **prueba cerrada con al menos 12 personas durante 14 días seguidos** antes de publicar para todos. Ve juntando 12 correos de Gmail (familia, amigos) desde ahora.

## Paso 2 · Generar el paquete con PWABuilder

1. Entra a https://www.pwabuilder.com, pega `https://clima-do-paraguay.climapy.workers.dev/` y toca **Start**.
2. **Package for stores → Android → Generate package**. En **Options**:
   - **Package ID:** `com.climapy.app` (no se puede cambiar después de publicar).
   - **App name:** `Clima en Paraguay` · **Short name:** `Clima PY`.
   - **Version code:** `1` · **Version name:** `1.0.0`.
   - **Display mode:** `standalone`.
   - **Location delegation:** activado (para «Cerca de mí»).
   - **Notification delegation:** activado (para los avisos de tormenta).
   - **Signing key:** `Create new`. Completa nombre y país.
3. Descarga el ZIP. Trae:
   - `app-release-bundle.aab`: el archivo que se sube a Play.
   - `signing.keystore` y `signing-key-info.txt`: **la llave de la app**.
   - `assetlinks.json`: el archivo de verificación ya armado con tu huella.

> **Muy importante:** guarda `signing.keystore` y `signing-key-info.txt` en dos lugares seguros (por ejemplo Google Drive y un pendrive). Sin esa llave no se pueden publicar actualizaciones del paquete. **No los subas a GitHub ni los mandes por chat.**

## Paso 3 · El archivo de verificación (para que no aparezca la barra de dirección)

Android comprueba que la app y la web son del mismo dueño leyendo `/.well-known/assetlinks.json` en la raíz del dominio. Ya está publicado en https://clima-do-paraguay.climapy.workers.dev/.well-known/assetlinks.json con la huella de la llave de PWABuilder (paquete `com.climapy.app`).

Falta una sola cosa, después de subir el primer `.aab`: con la **firma de apps de Google Play** (viene activada), Play vuelve a firmar la app con otra llave. Copia esa huella: Play Console → tu app → **Prueba y lanzamiento → Configuración → Integridad de la app → Firma de apps → Huella digital del certificado SHA-256**, y agrégala como segunda huella en `.well-known/assetlinks.json`.

Si el archivo falta o la huella no coincide, la app funciona igual, pero muestra una barra con la dirección arriba.

## Paso 4 · Crear la app en Play Console

1. **Crear app:** nombre `Clima en Paraguay`, idioma predeterminado **Español (Latinoamérica)**, App, Gratis.
2. **Ficha de Play Store:**
   - **Descripción breve** (80 caracteres): `El clima de 263 ciudades de Paraguay: radar, pronóstico y datos para el campo.`
   - **Descripción completa:** puedes partir de la sección «Qué ofrece» del README.
   - **Ícono:** `img/icono-512.png` · **Imagen destacada:** `tienda/imagen-destacada.png` · **Capturas:** las 4 de `img/capturas/`.
   - **Categoría:** Clima.
3. **Contenido de la app:**
   - **Política de privacidad:** el enlace de arriba.
   - **Anuncios:** No contiene anuncios.
   - **Acceso a la app:** Toda la funcionalidad está disponible sin restricciones.
   - **Público objetivo:** 13 años o más (evita requisitos extra para apps infantiles).
   - **Clasificación de contenido:** completar el cuestionario; Clima PY no tiene violencia, compras ni chat, así que sale apta para todos.
   - **Seguridad de los datos**, respuestas:
     - ¿Recopila o comparte datos del usuario? **No**. La ubicación se usa solo en el celular y no sale de él; Google considera que eso no es «recopilar».
     - ¿Los datos se cifran en tránsito? **Sí** (todo es HTTPS).
     - ¿Se pueden borrar los datos? No hay datos en servidores; se borran al desinstalar.
   - **App gubernamental / financiera / de salud:** No.
4. **Prueba cerrada:** Prueba y lanzamiento → Pruebas → Prueba cerrada → crear pista, agregar la lista de 12 o más correos, subir `app-release-bundle.aab` y enviar a revisión. Los testers aceptan la invitación desde el enlace y tienen que mantener la app instalada los 14 días.
5. Pasados los 14 días, **Solicitar acceso a producción**, responder las preguntas sobre la prueba y publicar.

## Después de publicar

- **Enlaces que abren la app:** cuando alguien con la app instalada toca un enlace o una postal compartida (`…workers.dev/#c=Ciudad`), Android la abre directo en la app (App Links, verificados con `.well-known/assetlinks.json`, que ya tiene la huella de la firma de Play). Para probarlo: mandarse un enlace por WhatsApp y tocarlo con la app instalada. Si abre el navegador, revisar en el celular Ajustes → Aplicaciones → Clima en Paraguay → Abrir de forma predeterminada → «Abrir enlaces compatibles». La página de presentación (`/conoce/`) está excluida en `assetlinks.json` (reglas dinámicas, `dynamic_app_link_components`) para que siempre abra en el navegador; esto lo respetan los celulares con Android 15 o más nuevo, que vuelven a leer el archivo cada tanto (puede tardar un día). En Android 14 o anteriores, quien tenga la app instalada igual va a ir a la app; quien no la tenga ve la presentación normalmente.
- **Aviso de Google Play en la web:** cuando la app sea pública, cambiar `PLAY_PUBLICA` a `true` en `js/10-acciones.js` y en `conoce/index.html` (y subir `VERSION` en `sw.js`). Así, quien abre un enlace compartido en Android sin tener la app ve una tarjeta para descargarla. Mientras la prueba es cerrada queda apagado, porque la ficha de Play no se puede abrir para el público.

- Los cambios en la web se ven en la app enseguida. Solo hace falta un `.aab` nuevo, con un **Version code** mayor, si cambian el nombre, el ícono, los colores de arranque o los permisos.
- Si se pasa a un dominio propio, hay que generar un paquete nuevo con la dirección nueva.
