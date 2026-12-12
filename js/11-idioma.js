/* Clima PY — Idioma: español y guaraní (Avañe'ẽ). Diccionario GN, frases con datos variables y traducción de la página.
 * Parte del código de la app, dividido por temas en js/01…12 (se cargan en orden desde index.html y comparten
 * las mismas variables). Usa GEO, definido en js/geo.js. */
'use strict';

  // ============ IDIOMA: español / guaraní (Avañe'ẽ) ============
  // Todas las traducciones están juntas en GN, GN_PATRONES y GN_REEMPL para poder corregirlas fácilmente.
  // Lo que no tiene traducción se queda en español. Los nombres de ciudades no se traducen.
  let idioma = leer('clima-py-idioma', 'es') === 'gn' ? 'gn' : 'es';
  const GN = {
    // --- pantalla principal ---
    // --- tarjeta de ubicación al abrir la app ---
    "Usar tu ubicación": "Eipuru ne renda", "¿Ver el clima de donde estás?": "¿Rehechasépa ára ne rendápe?",
    "La ubicación se usa solo en tu celular para elegir la ciudad más cercana. No se envía a ningún lado.": "Ne renda ojeporu ne celular-pe añoite, ojeporavo hag̃ua táva ag̃uĩvéva. Nomondói mamove.",
    "Usar mi ubicación": "Eipuru che renda", "Ahora no": "Ko'ág̃a nahániri",
    "Cuando quieras, toca «Cerca de mí».": "Reipotávo, epoko «Che ag̃ui».",
     "Sin conexión · usando datos guardados": "Ndaipóri internet · oñemoĩ marandu oñeñongatúva",
     "Instalar": "Emoĩ", "Tema": "Sa'y", "Sonido": "Pu", "Avisos": "Marandu", "Radar de lluvia": "Radar ama rehegua", "Rutas": "Tape", "Buscar lugar": "Eheka tenda", "Comparar": "Ñembojoja", "Cerca de mí": "Che ag̃ui", "Actualizar": "Mbopyahu",
    "Cargando el clima…": "Oñembyaty ára marandu…", 
    "Usa Ctrl + rueda para hacer zoom": "Eipuru Ctrl + rueda embotuicha térã emomichĩ hag̃ua",
    "Ahora": "Ko'ág̃a",   "Pausar": "Mbopyta", "Reanudar": "Eñepyrũ jey",
    "Reproducir": "Emboguata",  "Radar desactivado": "Radar oñemboyke", "Radar sin datos": "Radar ndaipóri marandu",
    "Conectando con el radar…": "Ojejoaju radar ndive…",
    "Pellizca para hacer zoom · arrastra para mover · toca un departamento para filtrar · con zoom se ven los distritos":
      "Pellizca embotuicha hag̃ua · egueru emongu'e hag̃ua · epoko peteĩ departamento emoĩporã hag̃ua · embotuicha vove ojehecha umi distrito",
    "Ctrl + rueda o pellizca para zoom · arrastra para mover · toca un departamento para filtrar · con zoom se ven los distritos":
      "Ctrl + rueda térã pellizca embotuicha hag̃ua · egueru emongu'e hag̃ua · epoko peteĩ departamento emoĩporã hag̃ua · embotuicha vove ojehecha umi distrito",
    "Ciudades": "Táva", "Orden: nombre": "Ñemohenda: téra", "Mayor valor primero": "Tuichavéva peteĩha", "Menor valor primero": "Michĩvéva peteĩha",
    "Datos del clima:": "Ára marandu:", "(modelos ECMWF, GFS, ICON y GEM) · observaciones:": "(modelo ECMWF, GFS, ICON ha GEM) · ojehecháva:",
    "(METAR de aeropuertos) · radar:": "(METAR aeropuerto-gua) · radar:", "Límites:": "Rembe'y:", "(dominio público)": "(opavavepegua)",
    "Se actualiza solo cada 30 minutos mientras la página está visible": "Ijehegui oñemopyahu opa 30 minuto ko página ojehecha aja",
    "Mapa": "Yvy ra'ãnga", "Opacidad": "Hesakã'ỹ",
    // --- textos de ayuda (atributos title / aria-label / placeholder) ---
    "Acercar": "Embotuicha", "Alejar": "Emomichĩ", "Activar el sonido del clima": "Emoñepyrũ ára pu", "Silenciar el sonido del clima": "Emokirirĩ ára pu",
    "Avisar de tormentas en tus ciudades favoritas (con la app abierta)": "Emomarandu aratiri rehe nde táva jeporavopyre-pe (app ojeipe'a aja)",
    "Avisos de tormenta": "Ñemomarandu aratiri rehegua", "Busca cualquier pueblo o barrio de Paraguay": "Eheka oimeraẽ távaha térã barrio Paraguáipe",
    "Buscar ciudad": "Eheka táva", "Buscar ciudad o lugar…": "Eheka táva térã tenda…", "Capa del mapa": "Mapa capa", "Cerrar comparación": "Emboty ñembojoja",
    "Ciudades favoritas": "Táva jeporavopyre", "Comparar ciudades": "Ñembojoja táva", "Comparar dos o tres ciudades": "Embojoja mokõi térã mbohapy táva",
    "Efectos del cielo": "Yvága efecto", "Filtrar por departamento": "Emoĩporã departamento rupi", "Hora del pronóstico en el mapa": "Aravo ára marandu rehegua mapa-pe",
    "Instalar Clima PY como app": "Emoĩ Clima PY app-ramo", "Ir a una sección": "Eho peteĩ pehẽme", "Mostrar u ocultar el radar de lluvia": "Ehechauka térã eñomi radar ama rehegua",
    "Ordenar ciudades": "Emohenda táva", "Paisaje del clima actual": "Ára ko'ág̃a ra'ãnga", "Pausar la animación del radar": "Emopyta radar animación",
    "Resumen nacional": "Tetã rehegua mbykymi", "Rutas principales (aproximadas)": "Tape guasu (jerére)", "Selecciona la ciudad más cercana a ti": "Eporavo pe táva ag̃uĩvéva ndéve",
    "Sonido ambiente según el clima": "Ára pu ára rehe oĩva", "Ver todo el país": "Ehecha tetã tuichakue", "Favorita": "Jeporavopyre",
    "Mapa de Paraguay por departamentos. Usa + y - para el zoom y las flechas para moverte.": "Paraguay mapa departamento rupi. Eipuru + ha - embotuicha térã emomichĩ hag̃ua, ha flecha eguata hag̃ua.",
    "Cambiar a modo claro": "Emoambue modo hesakãme", "Cambiar a modo oscuro": "Emoambue modo pytũme", "Temperatura de las próximas 24 horas": "Hakuha 24 aravo oúva",
    // --- capas, resumen y lista ---
    "Temperatura": "Hakuha", "Humedad": "Humedad", "Viento": "Yvytu", "Lluvia": "Ama",
    "Más calurosa": "Hakuvéva", "Más fría": "Ro'yvéva", "Más húmeda": "Humedad ijyvatevéva", "Más seca": "Ipiruvéva",
    "Más ventosa": "Yvytu hatãvéva", "Más calma": "Kirirĩvéva", "Más lluvia": "Ama hetavéva", 
    "Con lluvia ahora": "Oky ko'ág̃a", "Sin lluvia ahora": "Ndaipóri ama ko'ág̃a", "ciudades secas": "táva ndaipóri ama", "ninguna ciudad": "ni peteĩ táva",
    "Favoritas": "Jeporavopyre", "Todas": "Opavave", "Ciudades principales": "Táva tuichavéva", "Ver todas las ciudades": "Ehecha opaite táva", "No hay ciudades con ese filtro.": "Ndaipóri táva ko filtro ndive.", "Quitar filtros": "Emboguete filtro",
    "Sin datos": "Ndaipóri marandu", "sin datos": "ndaipóri marandu", "Sin datos por ahora": "Ndaipóri marandu ko'ág̃a", "Cargando…": "Eha'ãrõ…", "Buscando…": "Ojeheka…", "Reintentar": "Eha'ã jey",
    "Hoy": "Ko árape", "Mañana": "Ko'ẽrõ", "— ninguna —": "— mba'eve —",
    // --- momentos del día ---
       
    // --- ajustes de animación (lo demás del panel queda en español) ---
    "Día": "Ára", "Noche": "Pyhare", "Nubes": "Arai", "Estrellas y luna": "Mbyja ha jasy", "Lluvia y granizo": "Ama ha ama itá", "Aves y luciérnagas": "Guyra ha mua",
    // --- estado del cielo ---
    "Despejado": "Yvága hesakã", "Mayormente despejado": "Yvága hesakã heta", "Parcialmente nublado": "Arai sa'i", "Nublado": "Arai hetáva",
    "Niebla": "Arai yvýpe", "Niebla con escarcha": "Arai yvýpe ro'ysã reheve",
    "Llovizna leve": "Ama'i sa'i", "Llovizna": "Ama'i", "Llovizna fuerte": "Ama'i hatã", "Llovizna helada": "Ama'i ro'ysã", "Llovizna helada fuerte": "Ama'i ro'ysã hatã",
    "Lluvia leve": "Ama sa'i", "Lluvia fuerte": "Ama hatã", "Lluvia helada": "Ama ro'ysã", "Lluvia helada fuerte": "Ama ro'ysã hatã",
    "Nieve leve": "Ro'ysã ho'a sa'i", "Nieve": "Ro'ysã ho'a", "Nieve fuerte": "Ro'ysã ho'a hatã", "Granizo fino": "Ama itá sa'i",
    "Chubascos leves": "Ama pya'e sa'i", "Chubascos": "Ama pya'e", "Chubascos fuertes": "Ama pya'e hatã",
    "Chubascos de nieve": "Ro'ysã ho'a pya'e", "Chubascos de nieve fuertes": "Ro'ysã ho'a pya'e hatã",
    "Tormenta": "Aratiri", "Tormenta con granizo": "Aratiri ama itá reheve", "Tormenta fuerte con granizo": "Aratiri hatã ama itá reheve",
    // --- luna y aire ---
    "Luna nueva": "Jasy pyahu", "Creciente": "Okakuaáva", "Cuarto creciente": "Cuarto okakuaáva", "Gibosa creciente": "Gibosa okakuaáva", "Luna llena": "Jasy henyhẽ",
    "Gibosa menguante": "Gibosa okañýva", "Cuarto menguante": "Cuarto okañýva", "Menguante": "Okañýva",
    "Buena": "Iporã", "Moderada": "Mbytépe", "Dañina para sensibles": "Ivaíva umi imbarete'ỹvape", "Dañina": "Ivaíva", "Muy dañina": "Ivaiterei", "Peligrosa": "Peligro",
    // --- detalle de la ciudad ---
    "Índice tereré": "Tereré ra'ãha", "Día ideal para un tereré": "Ára iporãitéva tereré haguã", "Buen día para un tereré": "Ára porã tereré haguã",
    "Tereré o mate, como prefieras": "Tereré térã kay'u, eipotaháicha", "Más para un mate": "Kay'u haguãve", "Día de mate caliente (y sopa paraguaya)": "Kay'u aku ára (ha sopa paraguaya)",
    "Noche ideal para un tereré": "Pyhare iporãitéva tereré haguã", "Buena noche para un tereré": "Pyhare porã tereré haguã", "Noche de mate caliente": "Kay'u aku pyhare",
    "Capital del país": "Tetã táva guasu", "Asunción (capital)": "Asunción (táva guasu)", "Sensación térmica": "Ñandu hakuha", "Lluvia ahora": "Ama ko'ág̃a", "Índice UV (máx. hoy)": "Índice UV (ko árape ijyvatevéva)",
    "Amanecer": "Ko'ẽmbota", "Atardecer": "Ka'aru", "Luna": "Jasy", "Calidad del aire": "Aire reko", "Presión": "Presión",
    "Próximas horas": "Aravo oúva", "Gráfico 24 h": "Ra'ãnga 24 aravo", "Próximos días": "Ára oúva",
    "Sensación": "Ñandu", "Máx. / mín. hoy": "Ijyvatevéva / iguyvevéva ko árape", "Prob. de lluvia hoy": "Ama ikatuha ko árape",
    "Barras azules: probabilidad de lluvia": "Barra hovy: ama ikatuha", "No hay datos suficientes para el gráfico.": "Ndaipóri marandu heta ra'ãnga g̃uarã.",
    "(muy segura)": "(katuete)", "Rango del 10 % al 90 % de las simulaciones de 4 modelos": "Ñembojoja 10 % guive 90 % peve simulación 4 modelo-gua",
    "Dato medido": "Ojemedíva", "Referencia real:": "Techaukaha añete:",
    "Probabilidad básica de Open-Meteo (no se pudo consultar el ensamble de modelos).": "Ama ikatuha Open-Meteo-gua (ndaikatúi ojehecha modelo ensamble).",
    // --- avisos del clima ---
    "Sensación térmica muy alta: hidrátate y evita el sol del mediodía": "Ñandu hakuha ijyvate: eñemboy ha ekañy kuarahy mbytépe guive",
    "Calor extremo: hidrátate y evita el sol en las horas centrales del día": "Hakuha tuichaiterei: eñemboy ha ekañy kuarahy mbytépe guive",
    "Frío intenso: abrígate bien": "Ro'y hatã: eñemoĩ porã ao",
    "WhatsApp": "WhatsApp", "Enviar el clima por WhatsApp": "Enviar el clima por WhatsApp",
    "Enlace copiado": "Enlace copiado", "No se pudo copiar el enlace": "No se pudo copiar el enlace",
    "Copiar enlace": "Ekopia enlace", "Postal guardada en Descargas": "Postal oñeñongatu Descargas-pe", "No se pudo armar la postal": "Ndaikatúi ojejapo postal",
    "Acerca de Clima PY": "Clima PY rehegua", "Clima de la ciudad elegida": "Ára táva poravopyrépe", "Mapa del clima": "Ára mapa",
    "Vista previa:": "Jehecha ypy:", "Volver al clima real": "Ejevy ára añeteguápe", "Lluvia, helada, fumigación y suelo": "Ama, ro'ysã, fumigación ha yvy",
    "Día de la Virgen de Caacupé": "Tupãsy Caacupe ára", "Virgen de Caacupé": "Tupãsy Caacupe", "Ver los fuegos artificiales (30 s)": "Ehecha fuegos artificiales (30 s)", "La medianoche del 8 (Caacupé), del 24 y del 31": "Pyhare mbytépe 8 (Caacupe), 24 ha 31",
    "Edición de fiestas": "Arete rehegua", "Felices fiestas": "Vy'apavẽ arete", "¡Feliz Navidad!": "¡Vy'apavẽ Tupã Ñuãhẽme!", "¡Feliz Año Nuevo!": "¡Vy'apavẽ Ary Pyahúpe!",
    "Sensación de frío intenso: abrígate bien": "Ñandu ro'y hatã: eñemoĩ porã ao", "Viento fuerte": "Yvytu hatã",
    "Alta probabilidad de lluvia en las próximas horas": "Ikatupyry ama aravo oúvape", "Tormenta eléctrica en la zona ahora": "Aratiri oĩ ko'ág̃a ko henda",
    // --- consejos para hoy (js/09-detalle.js, consejos()) ---
    "Consejos para hoy": "Ñe'ẽ porã ko árape",
    "Hay tormenta: quedate bajo techo, lejos de árboles y postes, y desenchufá la tele y los aparatos.": "Oĩ aratiri: epyta óga guýpe, mombyry yvyra ha poste-gui, ha eipe'a tele ha umi aparato enchúfegui.",
    "Se viene tormenta en las próximas horas: guardá lo que está en el patio o en el tendedero y cargá el celular.": "Oúma aratiri aravo oúvape: eñongatu umi mba'e oĩva korapýpe térã tendedérope ha emyenyhẽ nde celular.",
    "Con este calor buscá la sombra, usá ropa liviana y nunca dejes a nadie (ni a tu mascota) dentro del auto.": "Ko haku ndive eheka kuarahy'ã, eipuru ao ivevúiva ha araka'eve ani reheja avavépe (ni nde mymbápe) auto ryepýpe.",
    "Hace bastante calor: tomá agua seguido para mantenerte hidratado, y el tereré bien frío también ayuda.": "Haku asy: ey'u y py'ỹi, ha tereré ro'ysãitéva avei nepytyvõ.",
    "Mucha humedad: el calor se siente más pesado. Bajá el ritmo y descansá a la sombra.": "Heta humedad: pe haku ojehendu ipohyive. Eho mbeguekatu ha epytu'u kuarahy'ãme.",
    "Aire muy seco: tomá más agua, y no quemes basura ni pasto, que el fuego se escapa fácil.": "Aire ipiruetereíva: ey'uve y, ha ani rehapy yty ni kapi'i: tata isarambi pya'e.",
    "Sopla viento norte caliente: cuidá los ojos del polvo. Suele anunciar un cambio de tiempo.": "Ipeju yvytu ára haku: eñangareko nde resa yvytimbógui. Py'ỹinte ohechauka ára oñemoambuetaha.",
    "Hay bastante viento: asegurá lo que está suelto en el patio y la ropa del tendedero.": "Ipeju yvytu hatã: emopyenda porã umi mba'e oĩ soltáva korapýpe ha ao tendedérope.",
    "Hace frío: abrigate bien. Si prendés el brasero, que sea con la ventana abierta.": "Ro'y: eñemoĩ porã ao. Remyendýramo brasero, toĩ ovetã ijurujáva.",
    "Está fresco: salí con un abrigo.": "Iro'ysã: esẽ abrigo reheve.",
    "Está lloviendo: manejá despacio y con luces, y no cruces raudales ni calles inundadas.": "Oky: emaneja mbeguekatu ha tesape reheve, ha ani rehasa raudal ni tape y henyhẽva.",
    "Hay niebla: manejá despacio, con luces bajas y más distancia.": "Oĩ arai yvýpe: emaneja mbeguekatu, luces bajas reheve ha mombyryve ambue auto-gui.",
    "Noche agradable: ideal para un tereré en la vereda.": "Pyhare porã: iporãite peteĩ tereré vereda-pe.",
    "Noche tranquila: ideal para un mate.": "Pyhare kirirĩ: iporãite peteĩ kay'u.",
    "Lindo día para salir: aprovechá, y no te olvides del protector solar si vas a estar al sol.": "Ára porã jesẽ hag̃ua: eaprovecha, ha ani nderesarái protector solar-gui repytátarõ kuarahýpe.",
    "Día tranquilo, sin sobresaltos en el clima.": "Ára kirirĩ, ndaipóri ñemondýi ára rehegua.",
    // --- sonido ---
    "Tormenta: lluvia fuerte, viento y truenos": "Aratiri: ama hatã, yvytu ha aratiri pu", "Lluvia: gotas sobre las hojas y aves lejanas": "Ama: ama ho'a ogue ári ha guyra mombyry",
    "Noche de lluvia: gotas y ranas": "Pyhare ama: ama ho'a ha ju'i", "Niebla: sonido amortiguado y brisa suave": "Arai yvýpe: pu mbegue ha yvytu mbegue",
    "Noche tranquila: grillos y ranas": "Pyhare kirirĩ: grillo ha ju'i", "Hora dorada: coro de aves y brisa suave": "Hora dorada: guyra purahéi ha yvytu mbegue",
    "Cielo nublado: brisa suave y aves lejanas": "Yvága arai: yvytu mbegue ha guyra mombyry", "Día soleado: aves, brisa y cigarras": "Ára kuarahy: guyra, yvytu ha cigarra",
    "Día tranquilo: aves y brisa suave": "Ára kirirĩ: guyra ha yvytu mbegue", "Tu navegador no permite reproducir sonido.": "Nde navegador ndohejái ojepu.",
    // --- mensajes ---
    "Escribe al menos 3 letras del lugar.": "Ehai 3 letra michĩvévape tenda réra.", "No encontré ese lugar en Paraguay.": "Ndajuhúi pe tenda Paraguáipe.",
    "No se pudo buscar. Revisa tu conexión.": "Ndaikatúi ojeheka. Ehecha nde internet.", "No se pudo cargar el pronóstico por horas.": "Ndaikatúi oñembyaty ára marandu aravo rupi.",
    "No se pudo cargar alguna ciudad. Prueba de nuevo en un momento.": "Ndaikatúi oñembyaty peteĩ táva. Eha'ã jey sapy'ami.",
    "No se pudo cargar el radar. Comprueba la conexión e inténtalo otra vez.": "Ndaikatúi oñembyaty radar. Ehecha internet ha eha'ã jey.", "No se pudo cargar el radar.": "Ndaikatúi oñembyaty radar.",
    "Tu navegador no permite usar la ubicación.": "Nde navegador ndohejái eipuru ubicación.", "No pude obtener tu ubicación (revisa el permiso del navegador).": "Ndaikatúi ajuhu nde ubicación (ehecha navegador permiso).",
    "Ya se actualizó hace unos segundos.": "Oñemopyahúma sapy'ami ohasa.", "Algunas ciudades no se pudieron actualizar.": "Ndaikatúi oñemopyahu algunos táva.",
    "Open-Meteo recibió demasiadas consultas. Espera un minuto e inténtalo de nuevo.": "Open-Meteo ohupyty heta ñemoñe'ẽ. Eha'ãrõ peteĩ minuto ha eha'ã jey.",
    "Open-Meteo recibió demasiadas consultas. Espera un minuto.": "Open-Meteo ohupyty heta ñemoñe'ẽ. Eha'ãrõ peteĩ minuto.",
    "No se pudo actualizar el clima. Revisa tu conexión.": "Ndaikatúi oñemopyahu ára. Ehecha nde internet.", "Este navegador no permite notificaciones.": "Ko navegador ndohejái notificación.",
    "Avisos de tormenta desactivados.": "Ñemomarandu aratiri rehegua oñemboyke.", "Los avisos están bloqueados: actívalos en los permisos del navegador.": "Umi ñemomarandu oñemboyke: emoñepyrũ jey navegador permiso-pe.",
    "Los avisos están bloqueados: actívalos en Ajustes del celular → Aplicaciones → Clima PY → Notificaciones.": "Umi ñemomarandu oñemboyke: emoñepyrũ jey Ajustes del celular → Aplicaciones → Clima PY → Notificaciones-pe.",
    "Te avisaré si hay tormenta en tus favoritas mientras la app esté abierta.": "Chemomarandu aratiri oĩ vove nde táva jeporavopyre-pe app ojeipe'a aja.",
    
    "Sin conexión a internet. Se conservarán los últimos datos guardados.": "Ndaipóri internet. Oñeñongatu hína umi marandu ipahaitéva.",
    "Conexión recuperada. Actualizando el clima…": "Internet ou jey. Oñemopyahu ára…", "Clima": "Ára", "Idioma": "Ñe'ẽ", "y": "ha", "Cerrar": "Emboty", "Buscar": "Eheka", "Ciudad": "Táva", "Departamento": "Departamento",
    "Mapa de calor": "Mapa hakuha", "Capas": "Capa", "Promedio": "Promedio", "Humedad relativa": "Humedad", "Radar": "Radar",
    "Idioma: Español": "Ñe'ẽ: Español", "Idioma: Avañe'ẽ (guaraní)": "Ñe'ẽ: Avañe'ẽ (guaraní)",
    "Menú": "Menu", "Menú: idioma, tema, sonido y más": "Menu: ñe'ẽ, sa'y, ryapu ha hetave", "Pronóstico": "Ára oúva",
    "Visibilidad": "Hecha", "Salida del sol": "Kuarahy osẽ", "Puesta del sol": "Kuarahy oike",
    "Creado por": "Ojapo", "Para el campo": "Kokuépe guarã", "Lunes": "Arateĩ", "Martes": "Arakõi", "Miércoles": "Araapy", "Jueves": "Ararundy", "Viernes": "Arapo", "Sábado": "Arapokõi", "Domingo": "Arapokõindy",
    // --- traducciones propuestas (diciembre 2026): para revisar con alguien bilingüe ---
    "Cambiar a grados Fahrenheit": "Embohasa gráu Fahrenheit-pe", "Cambiar a grados Celsius": "Embohasa gráu Celsius-pe",
    "Unidad": "Ha'ãha", "Efectos": "Efecto-kuéra", "Ajustes": "Ñemboheko", "Ajustes de animación": "Ñemboheko ñemomýi rehegua",
    "Cerrar saludo": "Emboty maitei", "Compartir": "Emoherakuã", "Compartir el clima de esta ciudad": "Emoherakuã ko táva ára reko",
    "Una imagen con el paisaje y el clima de ahora, para WhatsApp o los estados": "Peteĩ ra'ãnga tenda ha ára reko ko'ág̃agua ndive, WhatsApp térã estado-pe g̃uarã",
    "Compartir postal": "Emoherakuã postal", "Vista del pronóstico": "Ára marandu jehecha", "¿Cómo se calcula?": "Mba'éicha ojekuaa?",
    "Lluvia últimos 7 días": "Ama 7 ára ohasávape", "Lluvia prevista 7 días": "Ama oúva 7 árape", "Sin riesgo": "Ndaipóri kyhyjerã",
    "Seco": "Ipiru", "Adecuado": "Iporã", "Húmedo": "Iñakỹ", "Saturado": "Iñakỹeterei", "Helada": "Ro'ysã", "Humedad del suelo": "Yvy humedad",
    "Fumigar:": "Pohã ñemosarambi:", "Agua de la semana:": "Y ko semana-pe:", "Siembra:": "Ñemitỹ:",
    "Suelo con humedad y sin lluvias fuertes cerca: buenas condiciones para sembrar.": "Yvy iñakỹ ha ndaipóri ama hatã ag̃ui: iporã oñemitỹ hag̃ua.",
    "Suelo muy húmedo o lluvia fuerte cerca: mejor esperar para entrar con máquinas o sembrar.": "Yvy iñakỹeterei térã ama hatã oúta: iporãve eha'arõ eike hag̃ua máquina ndive térã emitỹ hag̃ua.",
    "Suelo seco y poca lluvia a la vista: atención al riego y a la siembra.": "Yvy ipiru ha sa'i ama ojehecha: ema'ẽ porã ñemboy ha ñemitỹre.",
    "Orientativo, con datos de modelos de Open-Meteo para este punto. Fumigar: viento de 3 a 15 km/h, sin lluvia, menos de 30 °C y humedad de 45 % o más.":
      "Ñehesa'ỹijorã, Open-Meteo modelo marandu ndive ko tendápe. Pohã ñemosarambi: yvytu 3 guive 15 km/h peve, ama'ỹre, 30 °C-gui michĩve ha humedad 45 % térã hetave.",
    "No se pudieron cargar los datos para el campo. Revisa tu conexión.": "Ndaikatúi oñembyaty kokue marandu. Ehecha nde internet.",
    "Se actualiza solo cada 15 minutos mientras la página está visible": "Oñemopyahu ijehegui 15 minuto rehe, página ojehecha aja",
    "Secciones de ajustes": "Ñemboheko pehẽ", "Animación": "Ñemomýi", "Navidad": "Tupã Ñuãhẽ",
    "Tu dispositivo pide reducir el movimiento: la animación se muestra quieta.": "Ne mba'e'oka ojerure sa'ive ñemomýi: ñemomýi ojehechauka oñemomýi'ỹre.",
    "General": "Tuichakue", "Fondo animado": "Hapykuegua omýiva", "Paisaje animado": "Tenda ra'ãnga omýiva",
    "Intensidad": "Imbaretekue", "Suave": "Mbegue", "Normal": "Jepiguáicha", "Intensa": "Imbarete",
    "Calidad": "Iporãkue", "Automática": "Ijeheguiete", "Alta": "Yvate", "Ahorro de batería": "Batería ñeñongatu",
    "Usa todo el detalle y lo baja sola si tu equipo va lento.": "Oipuru opa mba'emimi ha omboguejy ijehegui nde mba'e'oka mbeguéramo.",
    "Relámpagos": "Aravera", "Efectos especiales": "Efecto especial-kuéra", "(arcoíris, estrellas fugaces, calor, lapachos)": "(arcoíris, mbyja oguejýva, haku, tajy)",
    "Vista previa": "Jehecha ypy", "Mira cómo se vería otro clima u otro momento del día. No cambia el pronóstico.": "Ehecha mba'éichapa ojehecháta ambue ára reko térã ambue aravo. Ndomoambuéi ára marandu.",
    "Momento del día": "Ára aravo", "Mostrando el clima real.": "Ojehechauka ára reko añetegua.",
    "Volumen": "Ipu mbarete", "El sonido se enciende con el botón de sonido de arriba.": "Pu oñemyendy yvate gotyo oĩva pu votõ rupive.",
    "Decoración de fiestas del 1 de diciembre al 6 de enero. Todo es opcional.": "Arete jeguaka jasypakõi 1 guive jasyteĩ 6 peve. Opa mba'e ikatu reiporavo.",
    "Decoración navideña": "Tupã Ñuãhẽ jeguaka", "Siempre": "Akóinte", "Nunca": "Araka'eve",
    "Automática: del 1 de diciembre al 6 de enero (Reyes).": "Ijeheguiete: jasypakõi 1 guive jasyteĩ 6 peve (Reyes).",
    "Detalles": "Mba'emimi", "Luces que parpadean": "Tesape omimbipáva", "Parpadeo suave y encadenado de la guirnalda": "Guirnalda omimbi mbeguekatu ha oñondive",
    "Música navideña": "Tupã Ñuãhẽ purahéi", "Caja de música suave mientras la app está abierta": "Purahéi ryru mbeguekatu app ojepe'a aja",
    "Volumen de la música": "Purahéi ipu mbarete", "Cuenta regresiva": "Ára papapy", "Días que faltan para Navidad y Año Nuevo": "Mboy ára hembyre Tupã Ñuãhẽ ha Ary Pyahu peve",
    "Fuegos artificiales": "Tata yvágape", "Automática: el 8 de diciembre. Con «Siempre» podés ver cómo queda antes de tiempo.": "Ijeheguiete: jasypakõi 8-pe. «Akóinte» ndive ikatu rehecha mba'éichapa ojehecha ára og̃uahẽ mboyve.",
    "Restablecer valores predeterminados": "Emoĩjey ñemboheko ypykue", "Listo": "Oĩma", "El clima de": "Clima PY oreko",
    ": temperatura, lluvia, viento y pronóstico por horas y por días, con datos para el campo (lluvia acumulada, helada, horas para fumigar y humedad del suelo), en español y en guaraní, con el ñandutí como sello.":
      ": hakuha, ama, yvytu ha ára marandu aravo ha ára rehe, kokuépe g̃uarã marandu ndive (ama oñembyatýva, ro'ysã, pohã ñemosarambi aravo ha yvy humedad), castellano ha guaraníme, ñandutí ndive sello ramo.",
    "Instalarla en el celular": "Emoĩ celular-pe", "Instalar app": "Emoĩ app", "Clima PY en Google Play": "Clima PY Google Play-pe", "Con la app instalada, los enlaces y postales que te compartan se abren directo en ella.": "App oñemoĩ rire, umi enlace ha postal oñemondóva ndéve ojepe'a upépe voi.", "Descargar la app": "Emboguejy app", "Agregar a la pantalla de inicio": "Emoĩ pantalla ñepyrũháme",
    "botón": "votõ", "Agregar a inicio": "Emoĩ ñepyrũháme", "Instalar Clima PY": "Emoĩ Clima PY",
    "Instalada abre como una app y funciona aunque no haya internet, con los últimos datos guardados.": "Oñemoĩ rire ojepe'a app-icha ha oiko ndaipóriramo jepe internet, umi marandu ipahaitéva oñeñongatúva ndive.",
    "Privacidad": "Ñemi",
    "Clima PY no pide cuenta ni guarda datos personales. Tus favoritas y ajustes quedan solo en tu celular. La ubicación se usa solo si das permiso (la app te lo pregunta al abrirla, o al tocar «Cerca de mí»), para elegir la ciudad más cercana, y no se envía a ningún lado.":
      "Clima PY nomba'eporandúi cuenta ha nonongatúi nde marandu. Ne jeporavopyre ha ñemboheko opyta ne celular-pe añoite. Ne renda ojeporu rehejáramo añoite (app oporandu ndéve reipe'a jave, térã repokóramo «Che ag̃ui»), ojeporavo hag̃ua táva ag̃uĩvéva, ha nomondói mamove.",
    "Política de privacidad completa": "Ñemi rehegua política tuichakue", "De dónde salen los datos": "Moõgui ou umi marandu",
    "Clima y pronóstico:": "Ára reko ha ára marandu:", "(modelos ECMWF, GFS, ICON y GEM)": "(modelo ECMWF, GFS, ICON ha GEM)",
    "Mediciones de aeropuertos:": "Aeropuerto medición:", "Radar de lluvia:": "Radar ama rehegua:",
    "263 ciudades y localidades de Paraguay": "263 táva ha tavami Paraguáipe", "Mapas: INE Paraguay (DGEEC) vía HDX y Natural Earth": "Mapa: INE Paraguay (DGEEC) HDX rupive ha Natural Earth", "INE Paraguay (DGEEC) vía HDX": "INE Paraguay (DGEEC) HDX rupive", "(CC BY-IGO) · países vecinos:": "(CC BY-IGO) · tetã ykeregua:",
  };
  const DIAS_GN = { dom: "Arapokõindy", lun: "Arateĩ", mar: "Arakõi", mié: "Araapy", jue: "Ararundy", vie: "Arapo", sáb: "Arapokõi" };
  const diaGN = x => DIAS_GN[x.toLowerCase().replace('.', '')] || x;
  const NIVEL_UV_GN = { "extremo": "hatãeterei", "muy alto": "ijyvateterei", "alto": "ijyvate", "moderado": "mbytépe" };
  const CAPA_GN = { "temperatura": "hakuha", "humedad": "humedad", "viento": "yvytu", "lluvia": "ama" };
  // modo campo: días y ventanas de horas («hoy de 11:00 a 15:00», «desde hoy 20:00 hasta mañana 06:00»)
  const diaLargoGN = x => ({ hoy: 'ko árape', 'mañana': "ko'ẽrõ" })[x] || diaGN(x.slice(0, 3).replace('mie', 'mié').replace('sab', 'sáb'));
  const ventanasGN = t => t.replace(/desde (\S+) (\d\d:\d\d) hasta (\S+) (\d\d:\d\d)/g, (m, a, b, c, d) => `${diaLargoGN(a)} ${b} guive ${diaLargoGN(c)} ${d} peve`)
    .replace(/(hoy|mañana|domingo|lunes|martes|miércoles|jueves|viernes|sábado) de (\d\d:\d\d) a (\d\d:\d\d)/g, (m, a, b, c) => `${diaLargoGN(a)} ${b} guive ${c} peve`).replace(/ y /g, ' ha ');
  const MES_GN = { ene: 'jasyteĩ', feb: 'jasykõi', mar: 'jasyapy', abr: 'jasyrundy', may: 'jasypo', jun: 'jasypoteĩ', jul: 'jasypokõi', ago: 'jasypoapy', sep: 'jasyporundy', oct: 'jasypa', nov: 'jasypateĩ', dic: 'jasypakõi' };
  const MOTIVO_GN = { 'viento fuerte o ráfagas': 'yvytu hatã térã yvytu pochy', 'falta de viento (el producto queda suspendido)': "yvytu'ỹ (pohã opyta yvatégui)",
    'probabilidad de lluvia': 'ama ikatuha', 'calor': 'haku', 'aire muy seco': 'yvytu ipirueterei' };
  const SUB = x => traducir(x);
  // Frases completas con datos variables (se aplican al texto entero)
  const UV_CORTO_GN = { "Bajo": "michĩ", "Moderado": "mbytépe", "Alto": "ijyvate", "Muy alto": "ijyvateterei", "Extremo": "hatãeterei" };
  const GN_PATRONES = [
    [/^(dom|lun|mar|mié|jue|vie|sáb) (\d+) (ene|feb|mar|abr|may|jun|jul|ago|sept?|oct|nov|dic) · (\d\d:\d\d)$/, m => `${diaGN(m[1])} ${m[2]} ${MES_GN[m[3].slice(0, 3)]} · ${m[4]}`],
    [/^Máx (.+)$/, m => `Yvate ${m[1]}`], [/^Mín (.+)$/, m => `Iguy ${m[1]}`],
    [/^Humedad del suelo a 3–9 cm \((.+)\)$/, m => `Yvy humedad 3–9 cm-pe (${m[1]})`],
    [/^Helada · mínima (.+?) (?:el )?(hoy|mañana|domingo|lunes|martes|miércoles|jueves|viernes|sábado)$/, m => `Ro'ysã · iguyvevéva ${m[1]} ${diaLargoGN(m[2])}`],
    [/^Helada fuerte (\S+) \((.+)\)$/, m => `Ro'ysã hatã ${diaLargoGN(m[1])} (${m[2]})`],
    [/^Riesgo (\S+) \((.+)\)$/, m => `Kyhyjerã ${diaLargoGN(m[1])} (${m[2]})`],
    [/^horas aptas (.+)\.$/, m => `aravo iporãva: ${ventanasGN(m[1])}.`],
    [/^sin horas aptas en las próximas 24 h, sobre todo por (.+)\.$/, m => `ndaipóri aravo iporãva 24 aravo oúvape, ko'ã mba'ére: ${MOTIVO_GN[m[1]] || m[1]}.`],
    [/^(sobran|faltan) unos (.+?) \(lluvia prevista menos lo que pierden los cultivos por evaporación\)\.$/,
      m => `${m[1] === 'sobran' ? 'opytave' : 'oikotevẽve'} ${m[2]} (ama oúva, oñemboykévo y okañýva ñemitỹgui evaporación rupi).`],
    [/^Suelo seco, pero se esperan (.+?) esta semana: conviene sembrar después de esa lluvia\.$/, m => `Yvy ipiru, ha katu oúta ${m[1]} ko semana-pe: iporãve emitỹ upe ama rire.`],
    [/^Faltan? (\d+) días? para (Navidad|Año Nuevo)$/, m => `Hembyre ${m[1]} ára ${m[2] === 'Navidad' ? 'Tupã Ñuãhẽ' : 'Ary Pyahu'} peve`],
    [/^Próximos (\d+) días$/, m => `Ára oúva (${m[1]})`],
    [/^Sensación (.+)$/, m => `Ñandu ${m[1]}`],
    [/^(\d+) · (Bajo|Moderado|Alto|Muy alto|Extremo)$/, m => `${m[1]} · ${UV_CORTO_GN[m[2]]}`],
    [/^En vivo · datos de las (.+)$/, m => `Ko'ág̃agua · ojemopyahu ${m[1]}`],
    [/^Datos de hace (\d+) min$/, m => `Marandu ${m[1]} min ohasámava`],
    [/^Datos de hace (\d+) h$/, m => `Marandu ${m[1]} aravo ohasámava`],
    [/^Datos de hace (\d+) días$/, m => `Marandu ${m[1]} ára ohasámava`],
    [/^Sin conexión · datos de las (.+)$/, m => `Ndaipóri internet · marandu ${m[1]}-gua`],
    [/^Sin conexión · datos de hace (\d+) (min|h|días)$/, m => `Ndaipóri internet · marandu ${m[1]} ${{ min: 'min', h: 'aravo', 'días': 'ára' }[m[2]]} ohasámava`],
    [/^Todo el país \((\d+)\)$/, m => `Tetã tuichakue (${m[1]})`],
    [/^(\d+) ciudades · (\d+) departamentos$/, m => `${m[1]} táva · ${m[2]} departamento`],
    [/^Promedio · (.+)$/, m => `Promedio · ${CAPA_GN[m[1]] || m[1]}`],
    [/^(\d+) ciudades$/, m => `${m[1]} táva`],
    [/^ej\.: (.+)$/, m => `techapyrã: ${m[1]}`],
    [/^Máx\. probable (.+?)( \(muy segura\))?$/, m => `Ijyvatevéva ikatúva ${m[1]}${m[2] ? ' (katuete)' : ''}`],
    [/^Máxima probable (.+?) a (.+?) · mínima probable (.+?) a (.+)$/, m => `Ijyvatevéva ikatúva ${m[1]} guive ${m[2]} peve · iguyvevéva ikatúva ${m[3]} guive ${m[4]} peve`],
    [/^UV (extremo|muy alto|alto|moderado) hoy \((\d+)\): usa protector solar(?: entre las (\d+):00 y las (\d+):00)?(, gorra y busca sombra)?$/,
      m => `UV ${NIVEL_UV_GN[m[1]]} ko árape (${m[2]}): eipuru protector solar${m[3] ? ` ${m[3]}:00 guive ${m[4]}:00 peve` : ''}${m[5] ? ', gorra ha eheka sombra' : ''}`],
    [/^Está lloviendo ahora \(unos (.+?) mm en la próxima hora\)$/, m => `Oky ko'ág̃a (${m[1]} mm jerére peteĩ aravo oúvape)`],
    [/^Lluvia en unos (\d+) min \(unos (.+?) mm en la próxima hora\)$/, m => `Ama oúta ${m[1]} min jerére (${m[2]} mm jerére peteĩ aravo oúvape)`],
    [/^Hoy va a llegar a (.+?): llevá tu botella de agua y ropa liviana de color claro\.$/, m => `Ko árape ojupíta ${m[1]} peve: egueraha nde botella y reheve ha ao ivevúiva sa'y hesakãva.`],
    [/^Esta noche baja a (.+?): si volvés tarde, llevá un abrigo\.$/, m => `Ko pyhare oguejýta ${m[1]} peve: rejevýramo pyhare, egueraha abrigo.`],
    [/^Puede llover más tarde \((\d+) %\): llevá paraguas\.$/, m => `Ikatu oky upéi (${m[1]} %): egueraha paraguas.`],
    [/^Viento fuerte: (\d+) km\/h$/, m => `Yvytu hatã: ${m[1]} km/h`],
    [/^Tormenta en (.+)$/, m => `Aratiri ${m[1]}-pe`],
    [/^Radar observado · (.*?) · fotograma (\d+)\/(\d+)$/, m => `Radar ojehecháva · ${SUB(m[1])} · ra'ãnga ${m[2]}/${m[3]}`],
    [/^La ciudad más cercana es (.+), a (\d+) km\.$/, m => `Pe táva ag̃uĩvéva ha'e ${m[1]}, ${m[2]} km-pe.`],
    [/^Ciudad más cercana: (.+) \(a (\d+) km\)$/, m => `Táva ag̃uĩvéva: ${m[1]} (${m[2]} km-pe)`],
    [/^No se pudo cargar el pronóstico de (.+)\. Revisa tu conexión\.$/, m => `Ndaikatúi oñembyaty ára marandu ${m[1]} rehegua. Ehecha nde internet.`],
    [/^No se pudo actualizar el pronóstico de (.+)\. Se muestran los últimos datos\.$/, m => `Ndaikatúi oñemopyahu ára marandu ${m[1]} rehegua. Ojehechauka umi marandu ipahaitéva.`],
    [/^(Dom|Lun|Mar|Mié|Jue|Vie|Sáb)( \d+)?$/, m => `${diaGN(m[1])}${m[2] || ''}`],
    [/^(dom|lun|mar|mié|jue|vie|sáb)\.? (\d\d:\d\d) · en (\d+) h$/, m => `${diaGN(m[1])} ${m[2]} · ${m[3]} aravo rire`],
    [/^Quitar (.+) de favoritas$/, m => `Emboguete ${m[1]} jeporavopyre-gui`],
    [/^Marcar (.+) como favorita$/, m => `Emarka ${m[1]} jeporavopyre-ramo`],
    [/^Ciudad (\d)$/, m => `Táva ${m[1]}`],
    [/^(.+) · (\d+) ciudad(?:es)?$/, m => `${SUB(m[1])} · ${m[2]} táva`],
    [/^(.+) · (temperatura|humedad|viento|lluvia) (.+)$/, m => `${SUB(m[1])} · ${CAPA_GN[m[2]]} ${m[3]}`],
    [/^(.+): sin datos$/, m => `${m[1]}: ndaipóri marandu`],
    [/^(.+): (-?\d+) grados, (.+)$/, m => `${m[1]}: ${m[2]} gráu, ${SUB(m[3])}`],
    [/^(\d+) · (.+)$/, m => `${m[1]} · ${SUB(m[2])}`],
    [/^(.+) · (\d+)%$/, m => `${SUB(m[1])} · ${m[2]}%`],
    [/^(.+): (-?\d+°[CF]?), ([^,]+)$/, m => `${m[1]}: ${m[2]}, ${SUB(m[3])}`]
  ];
  // Fragmentos dentro de textos más largos
  const GN_REEMPL = [
    [/\(temperatura, humedad, viento y presión\) en el aeropuerto de (.+?), a (\d+) km, hace (.+?): /g, (m, a, b, c) => `(hakuha, humedad, yvytu ha presión) aeropuerto ${a}-pe, ${b} km-pe, ${c} ohasámava: `],
    [/el aeropuerto de (.+?), a (\d+) km, midió (.+?) hace (.+?)\./g, (m, a, b, c, d) => `aeropuerto ${a}, ${b} km-pe, omedi ${c} ${d} ohasámava.`],
    [/En ese punto el modelo calculaba/g, () => "Upe tendápe modelo oikuaa"], [/El modelo calculaba/g, () => "Modelo oikuaa"],
    [/Hoy, en (\d+) aeropuertos del país, el modelo se desvía en promedio (.+?) \(sesgo (.+?)\)\./g, (m, a, b, c) => `Ko árape, ${a} aeropuerto tetãme, modelo oñemomombyry promedio ${b} (sesgo ${c}).`],
    [/hace menos de 2 min/g, () => "2 min-gui michĩve ohasa"], [/hace (\d+) (min|h)\b/g, (m, a, b) => `${a} ${b === 'h' ? 'aravo' : 'min'} ohasámava`],
    [/Probabilidad de lluvia calculada con ensambles de 4 modelos \(ECMWF, GFS, ICON y GEM\): porcentaje de simulaciones con lluvia \(≥ 0,1 mm por hora; ≥ 1 mm en el día\)\./g,
      () => "Ama ikatuha: ojekuaa 4 modelo ensamble ndive (ECMWF, GFS, ICON ha GEM): porcentaje simulación oikývape ama (≥ 0,1 mm aravo peteĩ; ≥ 1 mm ára pukukue)."],
    [/La franja clara detrás de cada barra de temperatura es el rango probable \(del 10 % al 90 % de las simulaciones\); cuanto más ancha, menos seguros están los modelos\./g,
      () => "Pe franja hesakã barra hakuha ykére ha'e pe rango ikatúva (10 % guive 90 % peve simulación); ipukuvévo, ndojeroviapyvéi umi modelo."],
    [/ Se muestran los últimos datos\./g, () => " Ojehechauka umi marandu ipahaitéva."],
    // texto de «¿Cómo se calcula?» con el ensamble (el de arriba es el de una versión anterior)
    [/La probabilidad de lluvia combina los ensambles de 4 modelos \(ECMWF, GFS, ICON y GEM: porcentaje de simulaciones con lluvia, ≥ 0,1 mm por hora y ≥ 1 mm en el día\) con la probabilidad de Open-Meteo\./g,
      () => "Ama ikatuha ombojoaju 4 modelo ensamble (ECMWF, GFS, ICON ha GEM: porcentaje simulación oikývape ama, ≥ 0,1 mm aravo peteĩme ha ≥ 1 mm ára pukukue) Open-Meteo ama ikatuha ndive."],
    [/La temperatura por hora es el promedio del modelo principal y de esos 4 modelos; cerca de un aeropuerto se corrige con lo medido\./g,
      () => "Hakuha aravo ha'e modelo tenondegua ha umi 4 modelo mbytere; aeropuerto ypýpe oñemoĩporã umi dato ojemedíva rupi."]
  ];
  const cacheTr = new Map();
  function traducir(s) {
    if (!s) return s;
    const t = s.trim();
    if (t.length < 1 || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(t)) return s;
    let r = cacheTr.get(t);
    if (r === undefined) {
      r = traducirNucleo(t);
      if (r === t) {   // sin coincidencia: separo un prefijo de emojis/símbolos ("⚠️ ", "● ", "· ") y traduzco el resto
        const m = /^([^A-Za-zÁÉÍÓÚáéíóúñÑ¿¡]*)([\s\S]*)$/.exec(t);
        if (m && m[1] && m[2]) { const r2 = traducirNucleo(m[2]); if (r2 !== m[2]) r = m[1] + r2; }
      }
      if (cacheTr.size > 4000) cacheTr.clear();
      cacheTr.set(t, r);
    }
    if (r === t) return s;
    const i = s.indexOf(t);
    return s.slice(0, i) + r + s.slice(i + t.length);
  }
  function traducirNucleo(t) {
    if (Object.prototype.hasOwnProperty.call(GN, t)) return GN[t];
    for (const [re, f] of GN_PATRONES) { const m = re.exec(t); if (m) return f(m); }
    let r = t; for (const [re, f] of GN_REEMPL) r = r.replace(re, f);
    return r;
  }
  const tr = s => idioma === 'gn' ? traducir(s) : s;

  // --- aplicar la traducción a la página (y a todo lo que la app dibuje después) ---
  const memoTxt = new WeakMap(), memoAttr = new WeakMap(), ATRS_TR = ['title', 'aria-label', 'placeholder', 'data-txt'];
  const enMapa = el => !!el && el.id !== 'mapa' && !!el.closest('#mapa');           // el dibujo del mapa solo tiene nombres y cifras: se salta
  function traducirTexto(n) {
    const v = n.nodeValue, m = memoTxt.get(n);
    if (m && v === m.gn) return;
    const g = traducir(v);
    if (g !== v && !enMapa(n.parentElement)) { memoTxt.set(n, { es: v, gn: g }); n.nodeValue = g; } else if (m) memoTxt.delete(n);
  }
  function traducirAttr(el, a) {
    const v = el.getAttribute(a);
    if (v == null) return;
    let mm = memoAttr.get(el); const m = mm && mm.get(a);
    if (m && v === m.gn) return;
    const g = traducir(v);
    if (g !== v && !enMapa(el)) { if (!mm) { mm = new Map(); memoAttr.set(el, mm); } mm.set(a, { es: v, gn: g }); el.setAttribute(a, g); } else if (m) mm.delete(a);
  }
  function traducirArbol(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { traducirTexto(raiz); return; }
    if (raiz.nodeType !== 1 || enMapa(raiz)) return;
    const filtro = { acceptNode: x => {
      if (x.nodeType !== 1) return NodeFilter.FILTER_ACCEPT;
      if (x.id === 'mapa') { ATRS_TR.forEach(a => { if (x.hasAttribute(a)) traducirAttr(x, a); }); return NodeFilter.FILTER_REJECT; }   // el mapa: solo su descripción, no su dibujo
      return x.tagName === 'SCRIPT' || x.tagName === 'STYLE' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    } };
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, filtro);
    const revisar = x => { if (x.nodeType === 3) traducirTexto(x); else ATRS_TR.forEach(a => { if (x.hasAttribute(a)) traducirAttr(x, a); }); };
    revisar(raiz);
    let n; while ((n = w.nextNode())) revisar(n);
  }
  function restaurarEspanol() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const m = memoTxt.get(n); if (m && n.nodeValue === m.gn) n.nodeValue = m.es; memoTxt.delete(n); }
    document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(el => {
      const mm = memoAttr.get(el); if (!mm) return;
      mm.forEach((m, a) => { if (el.getAttribute(a) === m.gn) el.setAttribute(a, m.es); });
      memoAttr.delete(el);
    });
  }
  let observadorIdioma = null;
  function vigilarIdioma() {
    if (observadorIdioma) return;
    observadorIdioma = new MutationObserver(ms => {
      if (idioma !== 'gn') return;
      for (const m of ms) {
        if (m.target && (m.target.id === 'mapa' || enMapa(m.target.nodeType === 1 ? m.target : m.target.parentElement))) continue;
        if (m.type === 'childList') m.addedNodes.forEach(traducirArbol);
        else if (m.type === 'characterData') traducirTexto(m.target);
        else if (m.type === 'attributes') traducirAttr(m.target, m.attributeName);
      }
    });
    observadorIdioma.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRS_TR });
  }
  const TITULO_ES = document.title, DESC_META = document.querySelector('meta[name=description]'), DESC_ES = DESC_META ? DESC_META.content : '';
  function aplicarIdioma() {
    document.documentElement.lang = idioma === 'gn' ? 'gn' : 'es';
    $('btnIdioma').innerHTML = icono('idioma') + `<span>${idioma === 'gn' ? 'GN' : 'ES'}</span>`;
    if (idioma === 'gn') {
      traducirArbol(document.body); vigilarIdioma();
      document.title = 'Clima PY: ára marandu ha mapa Paraguái táva-gua';
      if (DESC_META) DESC_META.content = 'Clima PY: ára marandu ha mapa Paraguái táva-gua rehegua';
    } else {
      if (observadorIdioma) { observadorIdioma.disconnect(); observadorIdioma = null; }
      restaurarEspanol();
      document.title = TITULO_ES; if (DESC_META) DESC_META.content = DESC_ES;
    }
  }
  $('btnIdioma').addEventListener('click', () => {
    idioma = idioma === 'gn' ? 'es' : 'gn';
    guardar('clima-py-idioma', idioma);
    aplicarIdioma();
    aviso(idioma === 'gn' ? "Idioma: Avañe'ẽ (guaraní)" : 'Idioma: Español');
  });
  aplicarIdioma();
