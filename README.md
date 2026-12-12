# Clima PY 🇵🇾

El clima de **263 ciudades y localidades de Paraguay** en un mapa: temperatura, humedad, viento y lluvia, con pronóstico por horas y por días.

👉 **Usar la app:** https://d7lopez-cpu.github.io/Clima-do-paraguay/

![Clima PY en el celular: portada con el ñandutí tricolor, el paisaje paraguayo con pindó y lapacho, y una postal para compartir](img/readme-capturas.png)

Se puede instalar en el celular como una app (desde el menú del navegador: *Agregar a la pantalla de inicio*) y abre aunque no haya internet, mostrando los últimos datos guardados.

## Qué ofrece

- **Mapa de los 18 departamentos** con capas de temperatura, humedad, viento y lluvia, y un deslizador para ver las próximas 24 horas.
- **Pronóstico de cada ciudad** por horas (con «Ahora» destacado) o en gráfico, y los **próximos 7 días** en filas con probabilidad de lluvia y rango de temperatura; tarjetas de sensación, humedad, viento, presión, lluvia, UV, probabilidad de lluvia, visibilidad, luna, calidad del aire y una de salida y puesta del sol con el arco del día.
- **Para el campo:** caja plegable en el detalle con la lluvia de los últimos 7 días y la prevista, el riesgo de helada, las horas aptas para fumigar (viento, lluvia, calor y humedad), la humedad del suelo, el balance de agua de la semana y un consejo de siembra. Orientativo, con datos de Open-Meteo; se pide solo si la caja está abierta.
- **Acerca de Clima PY** (en el menú): versión, creador, cómo instalarla, privacidad y fuentes de datos.
- **Datos medidos, no solo calculados:** cerca de un aeropuerto (≤ 25 km) se usan las observaciones reales (METAR); en el resto del país se muestra cuánto difiere el modelo de lo medido.
- **Probabilidad de lluvia con ensambles** de 4 modelos (ECMWF, GFS, ICON y GEM) y rango probable de temperatura.
- **Compartir** el clima de una ciudad (menú del celular, copiar enlace o WhatsApp), con enlace directo a esa ciudad, o como **postal**: una imagen con la ciudad, el ñandutí con la temperatura y el paisaje de ese momento, lista para WhatsApp o los estados.
- **Índice tereré:** del 0 al 10, qué tan buen momento es para un tereré (o mejor un mate): sale de la temperatura, con un poco más si la humedad la hace sentir pesada, y baja de noche, cuando refresca, con lluvia, tormenta o viento fuerte.
- **Consejos para hoy:** hasta 3 frases según el clima de ahora y de las próximas horas (calor, frío, lluvia, tormenta, humedad, viento norte, niebla), con lo que conviene hacer.
- **Avisos** en el detalle: calor extremo (sensación ≥ 38 °C), frío intenso (≤ 5 °C) y viento fuerte (≥ 50 km/h), además de UV, lluvia y tormenta.
- **Paisaje y cielo animados** que cambian con el clima y la hora de la ciudad elegida, con transiciones suaves: nubes en capas con profundidad, reflejos del sol y la luna en el río, luces de la ciudad de noche, Vía Láctea, lluvia con charcos, granizo, viento con hojas y palmeras que se mecen, niebla, relámpagos, luna con su fase real, estrellas fugaces, arcoíris, ondas de calor. **Paisaje paraguayo:** colinas cubiertas de monte que se reflejan en el río, palmeras pindó con sus racimos de coquitos, un lapacho rosado en flor (le caen más flores de julio a septiembre), lapachos lejanos sobre el monte y un camino de tierra colorada.
- **Sonido ambiente opcional** con una mezcla limpia (un fondo y como mucho dos detalles, volumen parejo entre climas, limitador): chicharras en verano, grillos, aves del monte (benteveo, chopí, zorzal, hornero, chingolo, palomas, cotorras y pájaro campana), ranas y kururú de noche, viento, lluvia, granizo y truenos.
- **Página de presentación** en `conoce/` (`…workers.dev/conoce/`): una landing para quien todavía no conoce la app, con capturas livianas (WebP) y el botón de Google Play apagado hasta que la app sea pública (`PLAY_PUBLICA` dentro de `conoce/index.html`).
- **Ajustes (botón de ajustes):** pestañas Animación, Sonido y Navidad: qué efectos ver, intensidad, calidad (automática, alta o ahorro de batería), fondo y paisaje por separado, volumen y una **vista previa** para ver cualquier clima y momento del día. Se guardan en el navegador de cada persona.
- **Navidad** automática del 1 de diciembre al 6 de enero (o siempre/nunca): logo ñandutí festivo, guirnalda de luces que parpadean (se puede dejar fija), saludo con cuenta regresiva, un pino bien decorado (luces que titilan, esferas, adornitos de ñandutí y regalos) y palmeras con luces en el paisaje, **música navideña opcional** (caja de música sintetizada con melodías de dominio público) y **fuegos artificiales en Nochebuena y Año Nuevo** (el 24 y el 31 desde las 23:30 hasta la 1:00, con gran final a la medianoche), en el cielo de toda la pantalla. Sin nieve: en Paraguay la Navidad es en verano.
- **Portada «postal»:** la ciudad y la temperatura arriba y, debajo, el paisaje animado entero, sin nada encima, con un **ñandutí fiel a la técnica de Itauguá** (urdimbre de rayos, apyte, redes de nudos, dientes y flor de rombos; cinco colores) que rodea la temperatura y cambia su brillo con el clima; barra superior compacta con un **menú** (en el celular) para idioma, tema, sonido, ajustes y accesos rápidos.
- **Diseño «Cristal guaraní»:** modo oscuro por defecto, el **ñandutí** como logo y como detalle, tipografía Fraunces + Inter (incluidas, con las letras del guaraní) y un set de íconos propio: la interfaz no usa emojis.
- Radar de lluvia, comparación de ciudades, favoritas, "cerca de mí", tema claro/oscuro y °C/°F.

## Cómo funciona

```
GitHub Actions (cada 30 min)                       Navegador
┌──────────────────────────────┐                   ┌──────────────────────────────┐
│ scripts/actualizar_clima.py  │──► rama "datos" ──►│ index.html + js/             │
│ baja el clima de Open-Meteo  │   datos.json       │ lee datos.json y solo pide   │
│ para todas las ciudades      │   horas.json       │ directo lo que falte         │
└──────────────────────────────┘                   └──────────────────────────────┘
```

En vez de que cada visitante consulte cientos de ciudades a Open-Meteo, un proceso automático las consulta una vez cada 30 minutos y deja el resultado en la rama `datos`. Así la app es rápida, no agota el límite gratuito de la API y no necesita servidor propio.

## Archivos

```
index.html            la página (estructura)
manifest.webmanifest  nombre e íconos para instalar la app
sw.js                 service worker: abre la app sin internet (va en la raíz para cubrir toda la app)
css/estilos.css       el diseño
js/geo.js             datos geográficos: departamentos, distritos, países vecinos y ciudades (GEO)
js/01…12-*.js         el código de la app, dividido por temas (ver abajo)
img/                  logo ñandutí (tricolor y navideño), íconos de la app instalada y capturas (img/capturas/)
privacidad.html       política de privacidad (la pide Google Play)
tienda/               Google Play: guía paso a paso, imagen destacada y plantilla de assetlinks.json
fonts/                Fraunces e Inter (licencia OFL), con las letras del guaraní ĩ ũ ẽ ỹ
scripts/              herramientas: robot del clima, revisión automática, generadores de íconos y del ñandutí
pruebas/              pruebas automáticas de la app (ver «Probar que nada esté roto»)
.github/workflows/    robot del clima y revisión en cada cambio
```

**El código, por temas** (se cargan en este orden desde `index.html` y comparten las mismas variables):

| Archivo | Qué hace |
|---|---|
| `js/01-base.js` | Datos geográficos, capas del mapa, estado de la app y funciones auxiliares (íconos, textos del clima) |
| `js/02-datos.js` | Pide el clima: Open-Meteo, el archivo compartido de GitHub (con frescura por ciudad), cupo de consultas y aeropuertos (METAR) |
| `js/03-mapa.js` | Mapa, deslizador de horas, comparar ciudades, radar, rutas, búsqueda de lugares, tema y unidad |
| `js/04-ambiente.js` | Estado del cielo que comparten el fondo, el paisaje y el sonido; preferencias de la animación |
| `js/05-paisaje.js` | Paisaje animado de la portada, cielo de fondo, fuegos artificiales y calidad automática |
| `js/06-sonido.js` | Sonido del clima (Web Audio), música navideña y sonidos de los fuegos |
| `js/07-ajustes.js` | Panel de ajustes (Animación, Sonido, Navidad) y vista previa de climas |
| `js/08-navidad.js` | Decoración navideña automática, logo festivo, guirnalda y saludo |
| `js/09-detalle.js` | Resumen nacional, lista de ciudades y detalle: portada, tarjetas, pronóstico por horas y 7 días |
| `js/10-acciones.js` | Lo que hace la persona: elegir ciudad, favoritas, compartir, buscar, cerca de mí, avisos, menú; botón atrás de Android y app de Google Play |
| `js/11-idioma.js` | Español y guaraní (diccionario y frases con datos variables) |
| `js/12-arranque.js` | Arranque de la app y registro del service worker |

**Herramientas** (`scripts/`):

| Archivo | Qué es |
|---|---|
| `scripts/actualizar_clima.py` y `.github/workflows/clima.yml` | El robot del clima: baja el clima de todas las ciudades y lo publica en la rama `datos` (solo usa Python estándar) |
| `scripts/revisar.mjs` y `.github/workflows/revisar.yml` | Revisión automática en cada cambio: sintaxis, ciudades, archivos que existen, que cada parte del código se cargue en orden y que el service worker la guarde |
| `scripts/nanduti.mjs` | Dibuja el ñandutí según la técnica de Itauguá y escribe en `img/` el ícono y los logos (tricolor, sin fondo y navideños) y el ñandutí de la portada en `index.html` (colores `--nd-…` de `css/estilos.css`). Con `--png` también los íconos PNG |
| `scripts/iconos.mjs` | Genera el set de íconos SVG de la interfaz dentro de `index.html` (para cambiar un ícono, edita este script y córrelo) |
| `scripts/armar-geo-hdx.py` | Arma `js/geo.js` con el mapa oficial del INE (HDX) |
| `scripts/simplificar-geo.mjs` | Aligera los mapas de `js/geo.js` sin deformar los bordes compartidos |
| `scripts/verificar-mapa.js` | Comprueba ciudades, distritos, huecos y solapes contra el mapa oficial |

## Tareas comunes

- **Agregar o mover una ciudad:** edita la lista `ciudades` dentro de `js/geo.js` (`n` nombre, `lat`, `lon`, `dep` departamento, `g` tamaño de 1 a 4). El script lee la misma lista, no hay que cambiarla en otro lugar.
- **Publicar una versión nueva:** después de cambiar `index.html`, algo en `js/` o `css/estilos.css`, sube el número de `VERSION` en `sw.js` para que los celulares renueven su copia guardada. **Con `js/geo.js` es imprescindible:** se sirve primero desde el caché, así que sin subir `VERSION` cada persona vería el cambio recién en su segunda visita.
- **Mapa oficial (departamentos, 263 distritos y cabeceras):** viene del INE Paraguay (DGEEC), publicado en HDX (https://data.humdata.org/dataset/cod-ab-pry, licencia CC BY-IGO: hay que citar la fuente). Para regenerarlo, bajar y descomprimir los GeoJSON en una carpeta fuera del proyecto y correr:
  1. `python3 scripts/armar-geo-hdx.py <carpeta> /tmp/geo-crudo.js` (arma el mapa completo, unos 28 MB; las ciudades pasan a la cabecera oficial)
  2. `node scripts/simplificar-geo.mjs --entrada /tmp/geo-crudo.js --eps-dep 0.006 --eps-rel 0.02 --eps-min 0.0008 --eps-vec 0 --radio-ciudad 0.003` (unos 470 KB; los distritos chicos quedan con más detalle)
  3. `node scripts/ciudades-worker.mjs` y `node scripts/verificar-mapa.js . <carpeta>` (debe decir «todo correcto»)
- **Actualizar el clima a mano:** pestaña *Actions* → *Actualizar clima* → *Run workflow*.
- **Probar la animación en todas sus variantes:** en la consola del navegador, `climaAnim.fijar({ vistaPrevia: { tipo: 'tormenta', fase: 'noche' } })` (tipos: despejado, parcial, nublado, lluvia, tormenta, niebla; fases: amanecer, dia, atardecer, noche) y `climaAnim.fijar({ vistaPrevia: null })` para volver al clima real.
- **Revisar que nada esté roto:** GitHub lo hace solo en cada cambio (✅ o ❌ junto al commit). A mano: `node scripts/revisar.mjs`.
- **Probar que nada esté roto (pruebas completas):** `node pruebas/todas.mjs` (o `--rapida`). Recorre toda la interfaz en celular y escritorio, el sonido, que los datos queden al día, una caza de errores en 11 escenarios, cero emojis y el contraste de los textos, sin internet (Open-Meteo se simula con `pruebas/datos.json` y `horas.json`). Necesita Playwright: `npm install --no-save playwright` y `npx playwright install chromium`. Cada prueba también se puede correr sola (ver el comienzo de cada archivo en `pruebas/`).
- **Probar en tu computadora:** desde la carpeta del proyecto, ejecuta `python3 -m http.server` y abre http://localhost:8000.

## Fuentes de datos

- Clima y pronóstico: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
- Observaciones de aeropuertos: [aviationweather.gov](https://aviationweather.gov/)
- Radar: [RainViewer](https://www.rainviewer.com/)
- Límites de departamentos y distritos (263, vigentes desde julio de 2026): INE Paraguay (DGEEC), publicados por OCHA en [HDX](https://data.humdata.org/dataset/cod-ab-pry) (CC BY-IGO). Ubicación de cada ciudad: la cabecera oficial de su distrito, del mismo conjunto de datos.
- Países vecinos: [Natural Earth](https://www.naturalearthdata.com/) (dominio público)
