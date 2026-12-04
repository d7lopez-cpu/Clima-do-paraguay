# Cuestionario para pedir acceso a producción (Google Play)

Cuando se cumplen los 14 días de prueba cerrada con 12 testers o más, en **Panel → Solicitar acceso a producción** Google hace estas preguntas. Abajo hay un borrador de respuesta para cada una.

- Las partes entre **[corchetes]** se completan con lo que pasó en la prueba: comentarios reales, cantidad de testers, etc.
- Se puede responder en español.
- Conviene ser concreto y honesto: Google revisa que la prueba haya sido real.

Las preguntas pueden cambiar un poco de redacción; si aparece alguna distinta, adaptar la respuesta más parecida.

---

## Parte 1: Sobre la prueba cerrada

### ¿Qué tan fácil fue conseguir testers para tu app?

Opción sugerida: **«Moderadamente difícil»** (o la que corresponda).

### Describe la participación de los testers durante la prueba cerrada

> Participaron [NÚMERO] testers de Paraguay, amigos, familiares y conocidos con celulares Android de distintas marcas y gamas (entre ellos un Samsung Galaxy A15 de gama media). Los invité con un formulario de Google y les pedí que usaran la app varias veces por semana durante los 14 días: revisar el clima de su ciudad, mirar el radar de lluvia, guardar ciudades favoritas y probar la sección para el campo.
>
> Usamos un grupo de WhatsApp para resolver dudas y recibir comentarios, y algunos testers dejaron comentarios privados en Google Play. [AGREGAR: por ejemplo, «varios la usaron a diario para ver si iba a llover»].

### Resume los comentarios que recibiste de los testers e indica cómo los recopilaste

> Recopilé los comentarios por WhatsApp, en persona y con los comentarios privados de Google Play.
>
> Lo que más valoraron: [COMPLETAR con frases reales, por ejemplo: «que tenga todas las ciudades del país, incluso las chicas», «el radar de lluvia», «que esté en guaraní», «el diseño»].
>
> Problemas y sugerencias que reportaron:
> - Al principio la app se abría con la barra de dirección del navegador arriba, en vez de en pantalla completa.
> - Algunos testers no podían instalarla porque su cuenta de Google Play estaba registrada en otro país.
> - [AGREGAR otros comentarios reales, por ejemplo: textos chicos, alguna ciudad, ideas nuevas].

---

## Parte 2: Sobre la app

### ¿Quién es el público objetivo de tu app?

> Personas que viven en Paraguay o tienen familia allí y quieren saber el clima de su ciudad. Incluye a productores rurales, que necesitan saber si va a llover, si hay riesgo de helada o si es buen momento para fumigar o sembrar. La app está en español y en guaraní, los dos idiomas oficiales del país. Es apta para todo público.

### Describe cómo tu app aporta valor a los usuarios

> Clima PY muestra el clima de los 263 distritos oficiales de Paraguay, incluidas localidades chicas que otras apps no tienen. Ofrece:
> - pronóstico por horas y por días, combinando varios modelos meteorológicos (ECMWF, GFS, ICON y GEM) y corregido con mediciones reales de aeropuertos;
> - mapa del país y radar de lluvia en movimiento;
> - una sección para el campo, con lluvia acumulada y prevista, riesgo de helada, horas aptas para fumigar, humedad del suelo y condiciones para la siembra;
> - comparación entre ciudades, favoritas y avisos de tormenta;
> - funcionamiento sin conexión, con los últimos datos guardados;
> - interfaz en español y en guaraní.
>
> No pide cuenta, no tiene publicidad y no recopila datos personales: la ubicación solo se usa en el celular para elegir la ciudad más cercana.

### Si preguntan qué ofrece la app más allá del sitio web

Google rechaza las apps que solo muestran una página web sin aportar nada («funcionalidad mínima»). Si aparece una pregunta sobre funciones de la app, o hay que responder a un rechazo por ese motivo, usar este texto:

> Clima PY no es un acceso directo a una página: es una app instalable que funciona como app nativa del celular.
> - Abre en pantalla completa, sin barra de navegador, verificada con la firma de Google Play (Trusted Web Activity con Digital Asset Links).
> - Funciona sin conexión: guarda los últimos datos y los muestra aunque no haya internet.
> - Envía notificaciones con avisos de tormenta, con el permiso de notificaciones de Android.
> - Usa la ubicación del celular para abrir directo en la ciudad más cercana. La ubicación se procesa solo en el dispositivo y no se envía a ningún servidor.
> - Tiene accesos directos en el ícono (al mantenerlo presionado), pantalla de inicio propia y abre los enlaces del sitio dentro de la app.
> - Ofrece contenido propio: los 263 distritos de Paraguay, pronóstico que combina varios modelos meteorológicos, radar de lluvia, sección para el campo e interfaz en español y en guaraní.
> - No pide cuenta, no tiene publicidad y no recopila datos personales.

### ¿Cuántas instalaciones esperas durante el primer año?

Opción sugerida: **la franja más baja o la siguiente** (por ejemplo, «menos de 10 000»). Es mejor ser realista.

---

## Parte 3: Preparación para producción

### ¿Qué cambios hiciste en tu app a partir de lo que aprendiste durante la prueba cerrada?

> - Corregí la verificación de la app con el sitio web: Google Play firma la app con una clave distinta de la que yo había configurado. Lo detecté leyendo el APK que entrega Play y agregué esa huella; ahora la app abre en pantalla completa, sin barra de navegador.
> - Agregué una pantalla al abrir la app por primera vez que pregunta si el usuario quiere ver el clima de su ubicación, explicando que la ubicación no sale del celular. Si acepta, la app abre directo en su ciudad.
> - Amplié los países de distribución para que pudieran instalarla personas que viven en Paraguay pero tienen su cuenta de Google Play registrada en otro país.
> - Actualicé la política de privacidad para reflejar el uso de la ubicación.
> - [AGREGAR los cambios hechos por comentarios de testers durante los 14 días].

### ¿Cómo decidiste que tu app está lista para producción?

> - Durante los 14 días, [NÚMERO] testers la usaron en celulares reales sin cierres inesperados ni errores graves.
> - Los problemas que encontramos (pantalla completa, instalación y ubicación) están corregidos y verificados en varios celulares.
> - Antes de cada cambio, la app pasa pruebas automáticas que recorren todas sus pantallas en español y en guaraní, en modo claro y oscuro, revisando que no haya errores de JavaScript.
> - La ficha de la tienda, la clasificación de contenido, la política de privacidad y la sección de seguridad de los datos están completas y coinciden con lo que hace la app.
> - Las mejoras de contenido se pueden publicar sin pasar por una versión nueva, así que puedo corregir rápido cualquier problema que reporten los usuarios.

---

## Antes de enviar

1. Completar todas las partes entre **[corchetes]**.
2. Revisar que los números (testers, días) coincidan con lo que muestra el Panel.
3. Guardar una copia de las respuestas por si Google pide volver a enviarlas.
