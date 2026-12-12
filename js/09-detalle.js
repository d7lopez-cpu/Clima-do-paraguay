/* Clima PY — Resumen nacional, lista de ciudades y detalle de la ciudad elegida: portada, tarjetas, pronóstico por horas, gráfico y 7 días.
 * Parte del código de la app, dividido por temas en js/01…12 (se cargan en orden desde index.html y comparten
 * las mismas variables). Usa GEO, definido en js/geo.js. */
'use strict';

  // ============ 7) RESUMEN, LISTA Y DETALLE ============
  // Íconos de los controles: el set propio de estilos.css (scripts/iconos.mjs). La estrella se llena sola con la clase .on.
  const iconoEstrella = on => icono(on ? 'favorito-lleno' : 'favorito');
  // Microinteracciones: las animaciones están en estilos.css (sección 19, con los tokens --d-*) y no corren con
  // «reducir movimiento». Aquí solo se ponen y quitan las clases que las disparan.
  function animarEntrada(el) {                                     // el bloque entra suave (cambio de ciudad o de pestaña)
    if (!el) return;
    el.classList.remove('entra'); void el.offsetWidth; el.classList.add('entra');
    el.addEventListener('animationend', function fin(e) { if (e.target === el) { el.classList.remove('entra'); el.removeEventListener('animationend', fin); } });
  }
  function animarCascada(el) {                                     // los hijos aparecen uno tras otro (--i = su orden)
    if (!el) return;
    [...el.children].forEach((h, i) => h.style.setProperty('--i', i));
    el.classList.add('cascada');
    clearTimeout(el._tCascada); el._tCascada = setTimeout(() => el.classList.remove('cascada'), 1600);
  }
  let statsVistas = false;                                         // el resumen aparece en cascada solo la primera vez
  function dibujarStats() {
    const con = CIUDADES.filter(c => valor(c) !== null);
    if (!con.length) { $('stats').innerHTML = ''; return; }
    const c = capa();
    const alta = con.reduce((a, b) => valor(b) > valor(a) ? b : a);
    const baja = con.reduce((a, b) => valor(b) < valor(a) ? b : a);
    const prom = con.reduce((s, x) => s + valor(x), 0) / con.length;
    // la temperatura, en la unidad elegida (antes el promedio seguía en °C con °F elegido, al lado de la más calurosa en °F)
    const promTxt = capaId === 'temp' ? conComa(aU(prom)) + '°' + UT() : conComa(prom, c.dec || undefined) + c.largo;
    const conLluvia = CIUDADES.filter(x => datos[x.n] && datos[x.n].precipitation > 0);
    const secas = CIUDADES.filter(x => datos[x.n] && esNumero(datos[x.n].precipitation) && datos[x.n].precipitation === 0).length;
    const tarjeta = ([ic, titulo], v, sub, ir, color) =>
      `<${ir ? 'button' : 'div'} class="stat"${ir ? ` data-ir="${escObs(ir)}"` : ''}><small>${icono(ic)}<span>${titulo}</span></small><b${color ? ` style="color:${color}"` : ''}>${v}</b><span>${sub}</span></${ir ? 'button' : 'div'}>`;
    $('stats').innerHTML =
      tarjeta([c.icono, `Promedio · ${c.nombre.toLowerCase()}`], promTxt, `${con.length} ciudades`, '', paraTexto(colorValor(prom))) +
      tarjeta(c.alto, fmt(valor(alta), true), escObs(alta.n), alta.n, paraTexto(colorValor(valor(alta)))) +
      (capaId === 'lluvia'
        ? tarjeta(['despejado', 'Sin lluvia ahora'], secas, 'ciudades secas', '', '')
        : tarjeta(c.bajo, fmt(valor(baja), true), escObs(baja.n), baja.n, paraTexto(colorValor(valor(baja))))) +
      (conLluvia.length ? tarjeta(['lluvia', 'Con lluvia ahora'], conLluvia.length, 'ej.: ' + escObs(conLluvia[0].n), conLluvia[0].n, '')
                        : tarjeta(['lluvia', 'Con lluvia ahora'], 0, 'ninguna ciudad', '', ''));
    if (!statsVistas) { statsVistas = true; animarCascada($('stats')); }
  }
  $('stats').addEventListener('click', e => {
    const b = e.target.closest('[data-ir]');
    if (b) elegir(b.dataset.ir, { zoom: true });
  });

  let verTodas = false;                   // la lista muestra solo las ciudades principales hasta que se pide verlas todas
  function dibujarLista() {
    const orden = $('orden').value;
    const lista = CIUDADES.filter(coincide);
    const v = c => { const x = valor(c); return x === null ? null : x; };
    lista.sort((a, b) => {
      if (orden === 'nombre') return a.n.localeCompare(b.n, 'es');
      const va = v(a), vb = v(b);
      if (va === null && vb === null) return a.n.localeCompare(b.n, 'es');
      if (va === null) return 1;
      if (vb === null) return -1;
      return orden === 'mayor' ? vb - va : va - vb;
    });
    const favs = lista.filter(c => favoritas.has(c.n)), todas = lista.filter(c => !favoritas.has(c.n));
    // Sin búsqueda, sin filtro y ordenada por nombre: primero solo las ciudades principales (al ordenar por valor se ven todas)
    const resumida = !verTodas && !filtroActivo() && orden === 'nombre';
    const resto = resumida ? todas.filter(c => c.g <= 2 || c.n === seleccionada) : todas;
    const tituloResto = resumida ? 'Ciudades principales' : 'Todas';
    const fila = c => {
      const d = datos[c.n], x = valor(c), fav = favoritas.has(c.n);
      return `<div class="item${c.n === seleccionada ? ' activo' : ''}" role="listitem">
        <button class="item-main" data-ciudad="${escObs(c.n)}">
          ${d ? clima(d.weather_code, d.is_day).svg : '<span class="ic ic-espera" aria-hidden="true"></span>'}<span class="nom">${escObs(c.n)}<small>${nombreDep(c.dep)}</small></span>
          <span class="t" style="color:${x === null ? 'var(--suave)' : paraTexto(colorValor(x))}">${fmt(x)}</span>
        </button>
        <button class="estrella${fav ? ' on' : ''}" data-fav="${escObs(c.n)}" aria-label="${escObs(fav ? 'Quitar ' + c.n + ' de favoritas' : 'Marcar ' + c.n + ' como favorita')}" aria-pressed="${fav}">${iconoEstrella(fav)}</button>
      </div>`;
    };
    const cont = $('lista'), scroll = cont.scrollTop;
    $('contador').textContent = `(${lista.length})`;
    cont.innerHTML = lista.length
      ? (favs.length ? '<div class="sep">' + icono('favorito-lleno') + '<span>Favoritas</span></div>' + favs.map(fila).join('') : '') +
        (resto.length && (favs.length || resumida) ? `<div class="sep">${tituloResto}</div>` : '') + resto.map(fila).join('') +
        (resto.length < todas.length ? '<button class="btn ver-todas" id="verTodas">Ver todas las ciudades</button>' : '')
      : '<div class="vacio">No hay ciudades con ese filtro.<br><button class="btn" id="quitarFiltros">Quitar filtros</button></div>';
    cont.scrollTop = scroll;
  }
  $('lista').addEventListener('click', e => {
    if (e.target.id === 'quitarFiltros') { limpiarFiltros(); return; }
    if (e.target.id === 'verTodas') { verTodas = true; dibujarLista(); return; }
    const fav = e.target.closest('[data-fav]');
    if (fav) { alternarFav(fav.dataset.fav); return; }
    const it = e.target.closest('[data-ciudad]');
    if (it) elegir(it.dataset.ciudad, { zoom: true });
  });
  // Al pasar el mouse por la lista, la ciudad se marca en el mapa
  $('lista').addEventListener('mouseover', e => {
    const it = e.target.closest('.item-main');
    const n = it ? it.dataset.ciudad : null;
    if (n !== hover) { hover = n; dibujarPuntos(); }
  });
  $('lista').addEventListener('mouseleave', () => { if (hover) { hover = null; dibujarPuntos(); } });
  // Flechas arriba/abajo para recorrer la lista con el teclado
  $('lista').addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const items = [...$('lista').querySelectorAll('.item-main')];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : limitar(i + (e.key === 'ArrowDown' ? 1 : -1), 0, items.length - 1);
    items[j].focus();
  });

  function alternarFav(n) {
    if (favoritas.has(n)) favoritas.delete(n); else favoritas.add(n);
    guardar('clima-py-favs', JSON.stringify([...favoritas]));
    guardarExtrasFav();
    dibujarLista();
    pintarFavs();
    const b = document.querySelector('#detalle .estrella');
    if (b && b.dataset.fav === n) { b.classList.toggle('on', favoritas.has(n)); b.setAttribute('aria-pressed', String(favoritas.has(n))); b.innerHTML = iconoEstrella(favoritas.has(n)); }
  }

  // --- Detalle de la ciudad elegida ---
  // La cabecera (nombre, temperatura, datos) se arma igual con datos parciales o completos
  function luna() {
    const P = 29.530588853, e = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % P + P) % P, i = Math.round(e / P * 8) % 8;
    return { ilum: Math.round((1 - Math.cos(2 * Math.PI * e / P)) / 2 * 100),
      t: ['Luna nueva', 'Creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Menguante'][i] };
  }
  const cacheAire = new Map();
  async function cargarAire(c) {
    const g = cacheAire.get(c.n);
    if (g && Date.now() - g.t < 15 * 60000) return g.v;
    const j = await pedir(`${OM.aire}?latitude=${c.lat}&longitude=${c.lon}&current=us_aqi,pm2_5&timezone=America%2FAsuncion`, 12000, 0);
    const v = j && j.current ? { aqi: j.current.us_aqi, pm: j.current.pm2_5 } : null;
    cacheAire.set(c.n, { t: Date.now(), v });
    return v;
  }
  function textoAire(v) {
    if (!v || !esNumero(v.aqi)) return 'Sin datos por ahora';
    const a = v.aqi, t = a <= 50 ? 'Buena' : a <= 100 ? 'Moderada' : a <= 150 ? 'Dañina para sensibles' : a <= 200 ? 'Dañina' : a <= 300 ? 'Muy dañina' : 'Peligrosa';
    return `${Math.round(a)} · ${t}`;
  }
  function llenarAire(c) {
    const poner = t => { const el = document.querySelector('#aireDato b'); if (el && seleccionada === c.n) el.textContent = t; };
    const g = cacheAire.get(c.n);
    if (g) poner(textoAire(g.v));
    cargarAire(c).then(v => poner(textoAire(v))).catch(() => poner(textoAire(null)));
  }
  // Cabecera: ciudad, temperatura grande (Fraunces), estado y máx/mín/sensación. Con datos parciales (solo el clima actual)
  // ya muestra lo que se sabe; `error`: no se pudo cargar el pronóstico.
  // Portada: ubicación, ñandutí a color detrás de la temperatura, estado, máx/mín y sensación. Con datos parciales (solo el clima
  // actual) ya muestra lo que se sabe; `error`: no se pudo cargar el pronóstico. El paisaje animado (#escena) queda debajo, fijo:
  // al cambiar de ciudad solo se reescribe este bloque, el paisaje no se vuelve a armar.
  // Fecha y hora de Paraguay bajo el nombre de la ciudad («lun 30 nov · 22:40»); se renueva cada minuto
  function fechaHoraPY() {
    const p = {}; new Intl.DateTimeFormat('es-PY', { timeZone: 'America/Asuncion', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return `${String(p.weekday).replace('.', '')} ${p.day} ${String(p.month).replace('.', '')} · ${p.hour}:${p.minute}`;
  }
  setInterval(() => { const e = $('horaLocal'); if (e) e.textContent = fechaHoraPY(); }, 30000);
  function htmlCabecera(c, a, d, error) {
    const w = a ? clima(a.weather_code, a.is_day) : { svg: error ? icono('aviso', 'ic-clima') : '', texto: error ? 'Sin datos por ahora' : 'Cargando…' };
    const t = a ? a.temperature_2m : null, fav = favoritas.has(c.n), n = escObs(c.n);
    const mm = d ? `<div class="minmax"><span>Máx ${grados(d.daily.temperature_2m_max[0])}</span><i aria-hidden="true">·</i><span>Mín ${grados(d.daily.temperature_2m_min[0])}</span></div>` : '';
    const sens = a && esNumero(a.apparent_temperature) ? `<div class="sensacion-pill">${icono('sensacion')}<span>Sensación ${grados(a.apparent_temperature)}</span></div>` : '';
    return `
      <div class="hero">
        <div class="ciudad-fila">
          <span class="hero-lado compartir-caja">${d ? `<button class="btn-redondo" data-compartir="1" aria-label="Compartir el clima de esta ciudad" title="Compartir"${navigator.share ? '' : ' aria-haspopup="menu" aria-expanded="false" aria-controls="menuCompartir"'}>${icono('compartir')}</button>` +
            (navigator.share ? '' : `<div class="menu-compartir" id="menuCompartir" role="menu" hidden><button role="menuitem" data-compartir="copiar">${icono('enlace')}<span>Copiar enlace</span></button><button role="menuitem" data-compartir="wa">${icono('compartir')}<span>WhatsApp</span></button></div>`) : ''}</span>
          <div class="ciudad-centro">
            <h3 class="ciudad-nombre${c.n.length > 16 ? ' largo' : ''}">${icono('ubicacion')}${n}</h3>
            <div class="hora-local" id="horaLocal">${fechaHoraPY()}</div>
            <div class="dep-nombre" title="${c.dep === 'Asunción' ? 'Capital del país' : 'Departamento ' + escObs(c.dep)}"><span>${c.dep === 'Asunción' ? 'Capital del país' : escObs(c.dep)}</span></div>
          </div>
          <span class="hero-lado"><button class="btn-redondo estrella${fav ? ' on' : ''}" data-fav="${n}" aria-label="Favorita" aria-pressed="${fav}">${iconoEstrella(fav)}</button></span>
        </div>
        <div class="hero-temp">
          <svg class="hero-nanduti" aria-hidden="true" focusable="false"><use href="#nanduti-portada"/></svg>
          <div class="temp-grande">${esNumero(t) ? Math.round(aU(t)) + '°<span class="unidad">' + UT() + '</span>' : (a || error ? '--' : '<span class="esq">00°</span>')}</div>
        </div>
        <div class="estado">${w.svg}<span>${w.texto}</span></div>
        ${mm}
        ${sens}
        ${d ? `<button type="button" class="btn btn-postal" data-postal="1" title="Una imagen con el paisaje y el clima de ahora, para WhatsApp o los estados">${icono('postal')}<span>Compartir postal</span></button>` : ''}
        ${d && d.rangoDia && d.rangoDia.max[0] ? `<div class="rango-prob" title="Rango del 10 % al 90 % de las simulaciones de 4 modelos">Máx. probable ${Math.round(aU(d.rangoDia.max[0][0])) === Math.round(aU(d.rangoDia.max[0][1])) ? grados(d.rangoDia.max[0][0]) + ' (muy segura)' : grados(d.rangoDia.max[0][0]) + '–' + grados(d.rangoDia.max[0][1])}</div>` : ''}
      </div>`;
  }
  // Cuerpo: avisos, datos y verificación con aeropuertos. Los datos del clima actual (humedad, viento, lluvia, presión) salen
  // de datos[c.n] si el pronóstico todavía no llegó o no se pudo cargar (sin internet): así no se ven «--» teniendo el dato.
  function htmlDatos(c, a, d, error) {
    const L = luna(), falta = d || error ? '--' : '<span class="esq">0000000</span>';
    const v = (hay, val) => hay ? val : falta;
    const dato = (ic, titulo, val, id) => `<div class="dato" data-c="${ic}"${id ? ` id="${id}"` : ''}>${icono(ic)}<b>${val}</b><small>${titulo}</small></div>`;
    const vis = a && esNumero(a.visibility) ? a.visibility : null;
    const prob = d && esNumero(d.daily.precipitation_probability_max[0]) ? d.daily.precipitation_probability_max[0] : null;
    const alertasHtml = d ? alertas(a, d).map(x => `<div class="alerta${x.fuerte ? ' fuerte' : ''}">${icono(x.ic)}<span>${x.t}</span></div>`).join('') : '';
    return `
      ${alertasHtml ? `<div class="alertas">${alertasHtml}</div>` : ''}
      <div class="datos">
        ${dato('sensacion', 'Sensación térmica', v(a && esNumero(a.apparent_temperature), a && grados(a.apparent_temperature) + UT()))}
        ${dato('humedad', 'Humedad', v(a && esNumero(a.relative_humidity_2m), a && a.relative_humidity_2m + '%'))}
        ${dato('viento', 'Viento', v(a && esNumero(a.wind_speed_10m), a && Math.round(a.wind_speed_10m) + ' km/h ' + dirViento(a.wind_direction_10m)))}
        ${dato('presion', 'Presión', v(a && esNumero(a.pressure_msl), a && Math.round(a.pressure_msl) + ' hPa'))}
        ${dato('lluvia', 'Lluvia ahora', v(a && esNumero(a.precipitation), a && conComa(a.precipitation) + ' mm'))}
        ${dato('uv', 'Índice UV (máx. hoy)', v(d && esNumero(d.daily.uv_index_max[0]), d && Math.round(d.daily.uv_index_max[0]) + ' · ' + nivelUvCorto(d.daily.uv_index_max[0])))}
        ${dato('paraguas', 'Prob. de lluvia hoy', v(prob !== null, prob + '%'))}
        ${vis !== null ? dato('ojo', 'Visibilidad', vis >= 10000 ? Math.round(vis / 1000) + ' km' : (vis / 1000).toFixed(1).replace('.', ',') + ' km') : ''}
        ${dato('luna', 'Luna', `${L.t} · ${L.ilum}%`)}
        ${d ? dato('hoja', 'Calidad del aire', '…', 'aireDato').replace('class="dato"', `class="dato${(8 + (vis !== null ? 1 : 0)) % 2 === 0 ? ' dato-ancho' : ''}"`) : ''}
        ${indiceTerere(a, d) !== null ? htmlTerere(a, d) : ''}
        ${d ? htmlSol(d) : `${dato('amanecer', 'Amanecer', falta)}${dato('atardecer', 'Atardecer', falta)}`}
      </div>
      ${d ? htmlObs(c, a) : ''}`;
  }
  // ---- Índice tereré: qué tan buen momento es para un tereré (0 a 10). Sale de la temperatura del aire (18 °C → 0, 34 °C → 10),
  // con hasta +1 si la humedad hace sentir el calor más pesado. De noche resta 2 y, si en las próximas 3 horas refresca 2 °C o
  // más, 1 más; la lluvia resta 3, la tormenta 4 y el viento fuerte (30 km/h o más) 1. Debajo de 4, mejor un mate. Siempre en °C.
  // Antes salía solo de la sensación térmica (15 °C → 0, 32 °C → 10), que con humedad alta se dispara: una noche de 25,7 °C con
  // 84 % de humedad (sensación de 30 °C) daba 9/10, «Día ideal para un tereré».
  function indiceTerere(a, d) {
    if (!a || !esNumero(a.temperature_2m)) return null;
    const T = a.temperature_2m, sens = esNumero(a.apparent_temperature) ? a.apparent_temperature : T;
    const cod = Number(a.weather_code) || 0, tormenta = cod >= 95, lluvia = (cod >= 51 && cod <= 67) || (cod >= 80 && cod <= 82);
    let refresca = false;
    if (d && d.hourly && Array.isArray(d.hourly.temperature_2m)) {
      const i = horaInicio(d), prox = d.hourly.temperature_2m.slice(i + 1, i + 4).filter(esNumero);
      refresca = prox.length === 3 && T - Math.min(...prox) >= 2;
    }
    const n = (T - 18) / 16 * 10 + limitar((sens - T) / 3, 0, 1) - (a.is_day === 0 ? 2 : 0) - (refresca ? 1 : 0)
      - (tormenta ? 4 : lluvia ? 3 : 0) - (esNumero(a.wind_speed_10m) && a.wind_speed_10m >= 30 ? 1 : 0);
    return Math.round(limitar(n, 0, 10));
  }
  const fraseTerere = (n, noche) => n >= 8 ? (noche ? 'Noche ideal para un tereré' : 'Día ideal para un tereré')
    : n >= 6 ? (noche ? 'Buena noche para un tereré' : 'Buen día para un tereré') : n >= 4 ? 'Tereré o mate, como prefieras'
    : n >= 2 ? 'Más para un mate' : noche ? 'Noche de mate caliente' : 'Día de mate caliente (y sopa paraguaya)';
  function htmlTerere(a, d) {
    const n = indiceTerere(a, d);
    const barra = Array.from({ length: 10 }, (_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('');
    return `<div class="dato dato-terere" data-c="guampa" id="terereDato">
      ${icono('guampa')}
      <div class="terere-texto"><small>Índice tereré</small><b>${n}/10 · <span>${fraseTerere(n, a.is_day === 0)}</span></b></div>
      <div class="terere-barra" role="img" aria-label="${n} de 10">${barra}</div>
    </div>`;
  }
  const nivelUvCorto = u => u >= 11 ? 'Extremo' : u >= 8 ? 'Muy alto' : u >= 6 ? 'Alto' : u >= 3 ? 'Moderado' : 'Bajo';
  // Salida y puesta del sol en una tarjeta ancha, con el arco del día y el sol donde está ahora (hora de Asunción)
  function htmlSol(d) {
    const sale = String(d.daily.sunrise[0]).slice(11, 16), pone = String(d.daily.sunset[0]).slice(11, 16);
    const min = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
    const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Asuncion', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    const ahora = +p.hour * 60 + +p.minute, k = limitar((ahora - min(sale)) / Math.max(1, min(pone) - min(sale)), 0, 1), dia = ahora >= min(sale) && ahora <= min(pone);
    const x = 10 + 80 * k, y = 34 - 26 * Math.sin(Math.PI * k);
    return `<div class="dato dato-sol" data-c="amanecer">
      <div class="sol-lado">${icono('amanecer')}<small>Salida del sol</small><b>${sale}</b></div>
      <svg class="sol-arco" viewBox="0 0 100 40" aria-hidden="true" focusable="false"><path d="M10 34A40 26 0 0 1 90 34" class="sol-camino"/><path d="M4 34H96" class="sol-suelo"/>${dia ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" class="sol-punto"/>` : ''}</svg>
      <div class="sol-lado">${icono('atardecer')}<small>Puesta del sol</small><b>${pone}</b></div>
    </div>`;
  }
  function pintarPartes(cab, cuerpo) { $('detalleCab').innerHTML = cab; $('detalleCuerpo').innerHTML = cuerpo; }
  const capaTemp = t => CAPAS.temp.color(t);

  // ---- Lluvia en la próxima hora (datos cada 15 min) ----
  function ahoraAsuncionMin() {
    const p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${String(Math.floor(+p.minute / 15) * 15).padStart(2, '0')}`;
  }
  // Devuelve { t, k, mm }: k = tramos de 15 min hasta la primera lluvia (0 = ya llueve; null = no llueve en la próxima hora), mm = total en la hora
  function resumirProximaHora(d) {
    const m = d && d.minutely_15;
    if (!m || !Array.isArray(m.time) || !Array.isArray(m.precipitation)) return null;
    const ahora = ahoraAsuncionMin(), i = m.time.findIndex(h => String(h).slice(0, 16) >= ahora);
    if (i < 0) return null;
    const v = m.precipitation.slice(i, i + 4);
    if (v.length < 4 || !v.every(esNumero)) return null;
    const k = v.findIndex(x => x >= 0.1);
    return { t: Date.now(), k: k < 0 ? null : k, mm: Math.round(v.reduce((a, b) => a + b, 0) * 10) / 10 };
  }
  const NIVEL_UV = u => u >= 11 ? 'extremo' : u >= 8 ? 'muy alto' : u >= 6 ? 'alto' : 'moderado';

  // Umbrales de los avisos nuevos del detalle
  const UMBRAL_CALOR_EXTREMO = 38;   // °C de sensación térmica (apparent_temperature) desde el que se avisa "Calor extremo"
  const UMBRAL_FRIO_INTENSO = 5;     // °C de temperatura del aire (temperature_2m) hasta el que se avisa "Frío intenso"
  const UMBRAL_VIENTO_FUERTE = 50;   // km/h de viento (wind_speed_10m) desde el que se avisa "Viento fuerte" con la velocidad

  // Avisos útiles según las condiciones de ahora
  function alertas(a, d) {
    const r = [];
    const calorExtremo = esNumero(a.apparent_temperature) && a.apparent_temperature >= UMBRAL_CALOR_EXTREMO;
    const frioIntenso = esNumero(a.temperature_2m) && a.temperature_2m <= UMBRAL_FRIO_INTENSO;
    if (calorExtremo) r.push({ ic: 'calor', fuerte: 1, t: 'Calor extremo: hidrátate y evita el sol en las horas centrales del día' });
    if (frioIntenso) r.push({ ic: 'frio', fuerte: 1, t: 'Frío intenso: abrígate bien' });
    const px = d.proxh;
    if (px && Date.now() - px.t < 20 * 60000) {                    // solo si el dato es reciente (20 min)
      if (px.k === 0) r.push({ ic: 'lluvia', t: `Está lloviendo ahora (unos ${conComa(px.mm)} mm en la próxima hora)` });
      else if (px.k > 0) r.push({ ic: 'llovizna', t: `Lluvia en unos ${px.k * 15} min (unos ${conComa(px.mm)} mm en la próxima hora)` });
    }
    const uvMax = d.daily.uv_index_max[0];
    if (esNumero(uvMax) && uvMax >= 3) {
      let tramo = '', paso = false;
      if (Array.isArray(d.hourly.uv_index)) {
        const hoy = String(d.daily.time[0]), hs = [];
        d.hourly.time.forEach((h, k) => { if (String(h).startsWith(hoy) && d.hourly.uv_index[k] >= 3) hs.push(+String(h).slice(11, 13)); });
        if (hs.length) tramo = ` entre las ${String(Math.min(...hs)).padStart(2, '0')}:00 y las ${String(Math.max(...hs) + 1).padStart(2, '0')}:00`;
        const ahora = a && typeof a.time === 'string' ? +a.time.slice(11, 13) : NaN;   // de noche, cuando el sol fuerte ya pasó, el aviso sobra
        paso = hs.length > 0 && Number.isFinite(ahora) && String(a.time).startsWith(hoy) && ahora >= Math.max(...hs) + 1;
      }
      if (!paso) r.push({ ic: 'uv', fuerte: uvMax >= 8, t: `UV ${NIVEL_UV(uvMax)} hoy (${Math.round(uvMax)}): usa protector solar${tramo}${uvMax >= 8 ? ', gorra y busca sombra' : ''}` });
    }
    if ([95, 96, 99].includes(a.weather_code)) r.push({ ic: 'tormenta', fuerte: 1, t: 'Tormenta eléctrica en la zona ahora' });
    if (esNumero(a.wind_speed_10m) && a.wind_speed_10m >= UMBRAL_VIENTO_FUERTE) r.push({ ic: 'viento', fuerte: 1, t: `Viento fuerte: ${Math.round(a.wind_speed_10m)} km/h` });
    else if (esNumero(a.wind_speed_10m) && a.wind_speed_10m >= 40) r.push({ ic: 'viento', t: 'Viento fuerte' });
    const i = horaInicio(d);
    const prox = d.hourly.precipitation_probability.slice(i, i + 4).filter(esNumero);
    if (prox.length && Math.max(...prox) >= 70) r.push({ ic: 'lluvia', t: 'Alta probabilidad de lluvia en las próximas horas' });
    return r;
  }

  // ---- Consejos para hoy (pedido en la encuesta de la prueba cerrada: «avisos como "hace bastante calor, beba agua"») ----
  // Frases cortas y cercanas, en voseo, con lo que conviene hacer según el clima de ahora y de las próximas horas.
  // Solo usa datos que ya trajo el pronóstico (no pide nada a internet). Se muestran como mucho 3, de la más a la menos
  // importante. No repite lo que ya dicen los avisos fuertes de arriba (calor extremo, frío intenso, UV, viento fuerte).
  const MAX_CONSEJOS = 3;
  function consejos(a, d) {
    if (!a || !d || !d.hourly || !d.daily || !esNumero(a.temperature_2m)) return [];
    const r = [], pon = (p, ic, t) => r.push({ p, ic, t });
    const T = a.temperature_2m, S = esNumero(a.apparent_temperature) ? a.apparent_temperature : T, H = a.relative_humidity_2m;
    const V = esNumero(a.wind_speed_10m) ? a.wind_speed_10m : 0, cod = Number(a.weather_code) || 0, noche = a.is_day === 0;
    const i = horaInicio(d), prox = (k, n) => (d.hourly[k] || []).slice(i + 1, i + 1 + n);
    const max = d.daily.temperature_2m_max[0], min = d.daily.temperature_2m_min[0], minManana = d.daily.temperature_2m_min[1];
    const hora = typeof a.time === 'string' ? +a.time.slice(11, 13) : +horaAsuncion().slice(11, 13);
    const tormentaYa = cod >= 95, lloviendo = (cod >= 51 && cod <= 67) || (cod >= 80 && cod <= 82);
    const tormentaLuego = !tormentaYa && prox('weather_code', 6).some(c => c >= 95);
    const probLuego = Math.max(0, ...prox('precipitation_probability', 6).filter(esNumero));
    // Tormenta: lo que de verdad cuida (rayos y aparatos)
    if (tormentaYa) pon(10, 'tormenta', 'Hay tormenta: quedate bajo techo, lejos de árboles y postes, y desenchufá la tele y los aparatos.');
    else if (tormentaLuego) pon(9, 'tormenta', 'Se viene tormenta en las próximas horas: guardá lo que está en el patio o en el tendedero y cargá el celular.');
    // Calor
    if (S >= 38) pon(8, 'calor', 'Con este calor buscá la sombra, usá ropa liviana y nunca dejes a nadie (ni a tu mascota) dentro del auto.');
    else if (S >= 32) pon(7, 'calor', 'Hace bastante calor: tomá agua seguido para mantenerte hidratado, y el tereré bien frío también ayuda.');
    else if (!noche && hora < 12 && esNumero(max) && max >= 33) pon(6, 'calor', `Hoy va a llegar a ${grados(max)}: llevá tu botella de agua y ropa liviana de color claro.`);
    // Humedad pesada o aire muy seco
    if (esNumero(H) && H >= 80 && T >= 27) pon(5, 'humedad', 'Mucha humedad: el calor se siente más pesado. Bajá el ritmo y descansá a la sombra.');
    else if (esNumero(H) && H <= 30 && T >= 25) pon(5, 'humedad', 'Aire muy seco: tomá más agua, y no quemes basura ni pasto, que el fuego se escapa fácil.');
    // Viento norte caliente (típico antes de los cambios de tiempo)
    if (V >= 20 && V < 40 && T >= 28 && esNumero(a.wind_direction_10m) && (a.wind_direction_10m >= 315 || a.wind_direction_10m <= 45))
      pon(4, 'viento', 'Sopla viento norte caliente: cuidá los ojos del polvo. Suele anunciar un cambio de tiempo.');
    else if (V >= 25 && V < 40) pon(3, 'viento', 'Hay bastante viento: asegurá lo que está suelto en el patio y la ropa del tendedero.');
    // Frío y fresco
    if (T > 5 && T <= 10) pon(8, 'frio', 'Hace frío: abrigate bien. Si prendés el brasero, que sea con la ventana abierta.');
    else if (T > 10 && S <= 15) pon(6, 'frio', 'Está fresco: salí con un abrigo.');
    else if (!noche && esNumero(minManana) && T - minManana >= 10 && minManana <= 16) pon(5, 'frio', `Esta noche baja a ${grados(minManana)}: si volvés tarde, llevá un abrigo.`);
    // Lluvia y niebla (cómo moverse)
    if (lloviendo) pon(8, 'lluvia', 'Está lloviendo: manejá despacio y con luces, y no cruces raudales ni calles inundadas.');
    else if (!tormentaLuego && probLuego >= 50) pon(6, 'paraguas', `Puede llover más tarde (${probLuego} %): llevá paraguas.`);
    if (cod === 45 || cod === 48) pon(7, 'niebla', 'Hay niebla: manejá despacio, con luces bajas y más distancia.');
    // Si no hay nada que cuidar: un empujoncito para aprovechar
    if (!r.length) {
      if (noche) pon(1, 'noche-clara', T >= 22 ? 'Noche agradable: ideal para un tereré en la vereda.' : 'Noche tranquila: ideal para un mate.');
      else if (cod <= 2) pon(1, 'despejado', 'Lindo día para salir: aprovechá, y no te olvides del protector solar si vas a estar al sol.');
      else pon(1, 'nublado', 'Día tranquilo, sin sobresaltos en el clima.');
    }
    return r.sort((x, y) => y.p - x.p).slice(0, MAX_CONSEJOS);
  }
  function htmlConsejos(a, d) {
    const lista = consejos(a, d);
    if (!lista.length) return '';
    return `<div class="consejos" id="consejos">
      <h4>${icono('bombilla')}<span>Consejos para hoy</span></h4>
      <ul>${lista.map(x => `<li data-c="${x.ic}">${icono(x.ic)}<span>${x.t}</span></li>`).join('')}</ul>
    </div>`;
  }

  function pintarPrevio(c) {
    pintarPartes(htmlCabecera(c, datos[c.n] || null, null), htmlDatos(c, datos[c.n] || null, null));
    if (datos[c.n]) ambiente(datos[c.n]);
  }
  function pintarErrorDetalle(c, e) {
    const msg = e && e.tipo === 'limite'
      ? 'Open-Meteo recibió demasiadas consultas. Espera un minuto e inténtalo de nuevo.'
      : 'No se pudo cargar el pronóstico de ' + escObs(c.n) + '. Revisa tu conexión.';
    pintarPartes(htmlCabecera(c, datos[c.n] || null, null, true), htmlDatos(c, datos[c.n] || null, null, true) +
      `<div class="vacio">${icono('aviso')}<span>${msg}</span><button class="btn" id="reintentar">Reintentar</button></div>`);
    $('reintentar').addEventListener('click', () => { if (hayDatos) dibujarDetalle(); else actualizarTodo(true); });
  }

  async function dibujarDetalle() {
    const c = porNombre.get(seleccionada);
    const mi = ++tokenDetalle;
    const previo = detalleActual && detalleActual.c.n === c.n;
    if (!previo) { pintarPrevio(c); animarEntrada($('detalleCab')); animarEntrada($('detalleCuerpo')); }   // enseguida se ve la ciudad elegida, con lo que ya sabemos
    $('detalle').setAttribute('aria-busy', 'true');
    try {
      const d = await cargarDetalle(c);
      if (mi !== tokenDetalle) return;          // el usuario ya eligió otra ciudad
      detalleActual = { c, d };
      datos[c.n] = Object.assign({}, datos[c.n] || {}, d.current);   // la lista y el mapa quedan iguales al detalle
      if (!d.current.ajuste) delete datos[c.n].ajuste;                  // una corrección vieja no debe quedar colgada del dato nuevo
      if (!d.current.obs) delete datos[c.n].obs;
      sincronizarDia();
      ambiente(d.current, d);
      pintarDetalle();
      const w = clima(d.current.weather_code, d.current.is_day);
      anunciar(`${c.n}: ${Math.round(aU(d.current.temperature_2m))} grados, ${w.texto}`);
      refrescarVistas();
    } catch (e) {
      if (mi !== tokenDetalle) return;
      if (previo) aviso('No se pudo actualizar el pronóstico de ' + c.n + '. Se muestran los últimos datos.');
      else { detalleActual = null; pintarErrorDetalle(c, e); }
    } finally {
      if (mi === tokenDetalle) $('detalle').setAttribute('aria-busy', 'false');
    }
  }

  function pintarDetalle() {
    const { c, d } = detalleActual;
    // Orden: pronóstico por horas (lo más consultado) → avisos y tarjetas → próximos 7 días
    pintarPartes(htmlCabecera(c, d.current, d), htmlConsejos(d.current, d) + `
      <div class="pronostico-caja">
      <div class="caja-titulo"><h4>${icono('reloj')}<span>Pronóstico</span></h4>
      <div class="pestanas" role="tablist" aria-label="Vista del pronóstico">
        ${PESTANAS.map(([id, txt]) => `<button class="pestana${pestana === id ? ' on' : ''}" data-tab="${id}" id="tab-${id}" role="tab" aria-controls="pronostico" aria-selected="${pestana === id}" tabindex="${pestana === id ? 0 : -1}">${txt}</button>`).join('')}
      </div></div>
      <div id="pronostico" role="tabpanel" aria-labelledby="tab-${pestana}">${htmlPronostico(d)}</div>
      </div>` + htmlDatos(c, d.current, d) + htmlDias7(d) + htmlCampoCaja());
    llenarAire(c);
    if (campoAbierto) llenarCampo(c);
  }
  const PESTANAS = [['horas', 'Próximas horas'], ['grafico', 'Gráfico 24 h']];   // los días tienen su propia tarjeta (htmlDias7)
  // Cambiar de pestaña solo redibuja el pronóstico (no toda la tarjeta), con una entrada suave
  function cambiarPestana(id, enfocar) {
    if (!detalleActual || !PESTANAS.some(([x]) => x === id)) return;
    pestana = id;
    document.querySelectorAll('#detalle [data-tab]').forEach(b => {
      const on = b.dataset.tab === id;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      if (on && enfocar) b.focus();
    });
    const caja = $('pronostico');
    if (!caja) { pintarDetalle(); return; }
    caja.setAttribute('aria-labelledby', 'tab-' + id);
    caja.innerHTML = htmlPronostico(detalleActual.d);
    const fila = caja.querySelector('.fila-scroll, .dias');
    if (fila) animarCascada(fila); else animarEntrada(caja);
  }
  // Al girar el celular (o cambiar el tamaño de la ventana) el gráfico se vuelve a dibujar a su nuevo ancho, así las letras no se agrandan
  window.addEventListener('resize', () => {
    clearTimeout(cambiarPestana.tr);
    cambiarPestana.tr = setTimeout(() => {
      const svg = document.querySelector('#pronostico svg.grafico'), caja = $('pronostico');
      if (!svg || !caja || !detalleActual) return;
      const ahora = Number(svg.viewBox.baseVal.width), nuevo = Math.round(limitar((window.innerWidth || 720) - 68, 320, 720));
      if (Math.abs(ahora - nuevo) >= 40) caja.innerHTML = htmlPronostico(detalleActual.d);
    }, 250);
  });
  // ---- Compartir el clima de la ciudad (Web Share; si no existe: menú con copiar enlace y WhatsApp) ----
  function datosCompartir() {
    const { c, d } = detalleActual, a = d.current;
    const w = clima(a.weather_code, a.is_day);
    const t = esNumero(a.temperature_2m) ? `${Math.round(aU(a.temperature_2m))}°${UT()}` : '--';
    const url = location.origin + location.pathname + '#c=' + encodeURIComponent(c.n) +
      (c.extra ? `&lat=${c.lat.toFixed(4)}&lon=${c.lon.toFixed(4)}` : '');   // un lugar del buscador viaja con sus coordenadas
    const texto = `Clima en ${c.n}: ${t}, ${w.texto}. Máx ${grados(d.daily.temperature_2m_max[0])} / Mín ${grados(d.daily.temperature_2m_min[0])}.` +
      (indiceTerere(a, d) !== null ? ` Índice tereré: ${indiceTerere(a, d)}/10.` : '');
    return { texto, url };
  }
  async function copiarTexto(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (_) { return false; }
  }
  // Un solo botón: con la hoja de compartir del sistema (la mayoría de los celulares), esa; sin ella, un menú chico con
  // «Copiar enlace» y «WhatsApp» (antes había un botón «WhatsApp» suelto debajo de la temperatura)
  function menuCompartir(abrir) {
    const m = $('menuCompartir'), b = document.querySelector('#detalle [data-compartir="1"]');
    if (!m || !b) return;
    m.hidden = !abrir; b.setAttribute('aria-expanded', String(abrir));
    if (abrir) m.querySelector('button').focus();
  }
  async function compartir(modo) {
    if (!detalleActual) return;
    const { texto, url } = datosCompartir();
    if (modo === 'wa') { menuCompartir(false); window.open('https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url), '_blank', 'noopener'); return; }
    if (modo === '1' && navigator.share) {
      try { await navigator.share({ title: 'Clima PY', text: texto, url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }   // si la persona cancela no se hace nada; otro error: se copia el enlace
    }
    if (modo === '1' && $('menuCompartir')) { menuCompartir($('menuCompartir').hidden); return; }
    menuCompartir(false);
    aviso(await copiarTexto(texto + ' ' + url) ? 'Enlace copiado' : 'No se pudo copiar el enlace');
  }
  // ---- Postal: una imagen (1080 × 1350) con la ciudad, el ñandutí con la temperatura, el estado y el paisaje de este momento ----
  // Se arma en un canvas aparte copiando el paisaje que ya está dibujado (#escenaCv). Con la hoja de compartir del sistema que acepta
  // archivos (casi todos los celulares) se comparte la imagen; si no, se descarga.
  const cargarImg = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  async function generarPostal() {
    const { c, d } = detalleActual, a = d.current, W = 1080, H = 1350, cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = W; cv.height = H;
    try { await Promise.all(['500 64px Fraunces', '300 160px Fraunces', '500 34px Inter', '600 28px Inter'].map(f => document.fonts.load(f))); } catch (_) {}
    const navidad = document.documentElement.classList.contains('navidad');
    // fondo: la noche azul que baja al verde del monte, como la app
    const gf = g.createLinearGradient(0, 0, 0, H); gf.addColorStop(0, '#0a1433'); gf.addColorStop(0.45, '#14305c'); gf.addColorStop(1, '#0f3a33');
    g.fillStyle = gf; g.fillRect(0, 0, W, H);
    // el paisaje de ahora, abajo, de borde a borde (se recorta el cielo de arriba si sobra) y fundido con el fondo
    // grande: ocupa todo el alto debajo de los datos y se recorta a los costados, centrado en el hito de la ciudad
    const esc = $('escenaCv'), yE = 790;
    if (esc && esc.width && esc.height) {
      const hE = H - yE, ew = esc.width, eh = esc.height;
      let sh = eh, sw = sh * W / hE; if (sw > ew) { sw = ew; sh = Math.min(eh, sw * hE / W); }
      const cxH = (typeof lomaAlta === 'function' && eW ? lomaAlta() / eW : 0.47) * ew, sx = limitar(cxH - sw / 2, 0, ew - sw), sy = eh - sh, hD = sh * W / sw;
      g.drawImage(esc, sx, sy, sw, sh, 0, H - hD, W, hD);
      const gv = g.createLinearGradient(0, H - hD, 0, H - hD + 200); gv.addColorStop(0, '#14305c'); gv.addColorStop(1, 'rgba(20,48,92,0)');
      g.fillStyle = gv; g.fillRect(0, H - hD - 2, W, 202);
    }
    const sombra = (b, col = 'rgba(5,10,30,0.75)') => { g.shadowColor = col; g.shadowBlur = b; g.shadowOffsetY = b ? 2 : 0; };
    g.textAlign = 'center'; g.fillStyle = '#ffffff';
    // encabezado: marca, ciudad y departamento
    try { const logo = await cargarImg(navidad ? 'img/icono-navidad.svg' : 'img/icono.svg'); g.drawImage(logo, W / 2 - 118, 46, 44, 44); } catch (_) {}
    g.font = '600 28px Inter'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText('CLIMA PY', W / 2 - 62, 78); g.textAlign = 'center';
    sombra(18); g.fillStyle = '#ffffff';
    let tam = 68; g.font = `500 ${tam}px Fraunces`; while (g.measureText(c.n).width > W - 120 && tam > 40) { tam -= 4; g.font = `500 ${tam}px Fraunces`; }
    g.fillText(c.n, W / 2, 170);
    g.font = '500 32px Inter'; g.fillStyle = '#d2daf6'; g.fillText(c.dep === 'Asunción' ? 'Capital del país' : c.dep, W / 2, 218);
    // el ñandutí con la temperatura
    sombra(0);
    try { const nd = await cargarImg(navidad ? 'img/nanduti-navidad-hilos.svg' : 'img/logo-nanduti-hilos.svg'); g.globalAlpha = 0.85; g.drawImage(nd, W / 2 - 170, 240, 340, 340); g.globalAlpha = 1; } catch (_) {}
    const t = esNumero(a.temperature_2m) ? `${Math.round(aU(a.temperature_2m))}°` : '--';
    const gc = g.createRadialGradient(W / 2, 410, 0, W / 2, 410, 150); gc.addColorStop(0, 'rgba(10,20,51,0.8)'); gc.addColorStop(0.7, 'rgba(10,20,51,0.45)'); gc.addColorStop(1, 'rgba(10,20,51,0)');
    g.fillStyle = gc; g.fillRect(W / 2 - 150, 260, 300, 300);                               // detrás del número los hilos se atenúan (como en la app)
    sombra(30); g.fillStyle = '#ffffff'; g.font = '300 150px Fraunces'; g.fillText(t, W / 2 + 8, 462);
    // estado y máxima / mínima, sobre el cielo del paisaje
    const w = clima(a.weather_code, a.is_day);
    sombra(16); g.font = '500 40px Inter'; g.fillStyle = '#ffffff'; g.fillText(w.texto, W / 2, 640);
    g.font = '500 32px Inter'; g.fillStyle = '#eef2ff';
    g.fillText(`Máx ${grados(d.daily.temperature_2m_max[0])}  ·  Mín ${grados(d.daily.temperature_2m_min[0])}  ·  Sensación ${grados(a.apparent_temperature)}`, W / 2, 690);
    // la firma del autor de la app, en el cielo libre debajo de los datos (no tapa el paisaje)
    g.font = '500 26px Inter'; g.fillStyle = 'rgba(238,242,255,0.8)'; g.fillText('Creado por Douglas López', W / 2, 752);
    // pie: fecha y hora, y de dónde sale
    sombra(0); g.fillStyle = 'rgba(5,10,30,0.55)'; g.fillRect(0, H - 76, W, 76);
    const p = {}; new Intl.DateTimeFormat('es-PY', { timeZone: 'America/Asuncion', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    g.font = '500 26px Inter'; g.fillStyle = '#eef2ff'; g.textAlign = 'left'; g.fillText(`${p.day} de ${p.month}, ${p.hour}:${p.minute}`, 36, H - 28);
    g.textAlign = 'right'; g.fillStyle = '#f4a3c6'; g.fillText(/^(localhost|127\.)/.test(location.hostname) || !location.hostname ? 'clima-do-paraguay.climapy.workers.dev' : location.hostname, W - 36, H - 28);
    return new Promise(ok => cv.toBlob(ok, 'image/png'));
  }
  async function compartirPostal(boton) {
    if (!detalleActual || !detalleActual.d) return;
    if (boton) { boton.disabled = true; boton.setAttribute('aria-busy', 'true'); }
    try {
      const blob = await generarPostal(), nombre = 'clima-' + detalleActual.c.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
      const archivo = typeof File === 'function' ? new File([blob], nombre, { type: 'image/png' }) : null;
      if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo] }); return; }   // solo la imagen: el enlace ya va dibujado al pie de la postal
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
      const enl = document.createElement('a'); enl.href = URL.createObjectURL(blob); enl.download = nombre; document.body.appendChild(enl); enl.click(); enl.remove();
      setTimeout(() => URL.revokeObjectURL(enl.href), 4000);
      aviso('Postal guardada en Descargas');
    } catch (_) { aviso('No se pudo armar la postal'); }
    finally { if (boton) { boton.disabled = false; boton.removeAttribute('aria-busy'); } }
  }
  // el menú de compartir se cierra al tocar afuera o con Escape
  document.addEventListener('click', e => { const m = $('menuCompartir'); if (m && !m.hidden && !e.target.closest('.compartir-caja')) menuCompartir(false); });
  document.addEventListener('keydown', e => { const m = $('menuCompartir'); if (e.key === 'Escape' && m && !m.hidden) { menuCompartir(false); const b = document.querySelector('#detalle [data-compartir="1"]'); if (b) b.focus(); } });
  $('detalle').addEventListener('click', e => {
    const comp = e.target.closest('[data-compartir]');
    if (comp) { compartir(comp.dataset.compartir); return; }
    const postal = e.target.closest('[data-postal]');
    if (postal) { compartirPostal(postal); return; }
    const fav = e.target.closest('[data-fav]');
    if (fav) { alternarFav(fav.dataset.fav); return; }
    const tab = e.target.closest('[data-tab]');
    if (tab && detalleActual) cambiarPestana(tab.dataset.tab);
  });
  // Pestañas con teclado: flechas, Inicio y Fin (patrón de pestañas de ARIA)
  $('detalle').addEventListener('keydown', e => {
    const tab = e.target.closest && e.target.closest('[role=tab]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const ids = PESTANAS.map(([x]) => x), i = ids.indexOf(tab.dataset.tab);
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
    cambiarPestana(ids[j], true);
  });

  // Posición de la hora actual dentro de la lista "hourly" de la API
  function horaInicio(d) {
    const ahora = horaAsuncion();
    const i = d.hourly.time.findIndex(h => String(h).slice(0, 13) >= ahora);
    return Math.max(0, i);
  }

  function htmlPronostico(d) { return htmlPronosticoBase(d) + notaProb(d); }
  function htmlPronosticoBase(d) {
    const inicio = horaInicio(d);
    if (pestana === 'horas') {
      return '<div class="fila-scroll">' + d.hourly.time.slice(inicio, inicio + 24).map((h, i) => {
        const k = inicio + i;
        const w = clima(d.hourly.weather_code[k], d.hourly.is_day[k]);
        return `<div class="mini${i === 0 ? ' ahora' : ''}"><div>${i === 0 ? 'Ahora' : String(h).slice(11, 16)}</div>${w.svg}
          <b>${grados(d.hourly.temperature_2m[k])}</b><div class="lluvia">${icono('humedad')}${d.hourly.precipitation_probability[k] ?? 0}%</div>` +
          (d.hourly.wind_speed_10m && esNumero(d.hourly.wind_speed_10m[k]) ? `<div class="viento-h">${icono('viento')}${Math.round(d.hourly.wind_speed_10m[k])}<small> km/h</small></div>` : '') + '</div>';
      }).join('') + '</div>';
    }
    return graficoHoras(d, inicio);
  }

  // ---- Modo campo: lluvia acumulada, helada, viento para fumigar y humedad del suelo (orientativo) ----
  // Se pide a Open-Meteo solo si la caja está abierta (una consulta por ciudad cada 30 min como mucho). Criterios usados:
  //  · fumigar: viento de 3 a 15 km/h (menos: el producto queda suspendido; más: deriva), ráfagas ≤ 25 km/h, probabilidad de lluvia
  //    < 30 %, temperatura ≤ 30 °C y humedad ≥ 45 % (con calor y aire seco el producto se evapora); al menos 2 horas seguidas;
  //  · helada: mínima ≤ 3 °C (riesgo, a nivel del suelo puede helar) y ≤ 0 °C (helada fuerte);
  //  · suelo (3 a 9 cm): < 0,15 m³/m³ seco, hasta 0,30 con humedad adecuada, hasta 0,40 húmedo, más: saturado;
  //  · balance de agua de la semana: lluvia prevista − evapotranspiración de referencia (ET₀, lo que pierde un cultivo de referencia).
  let campoAbierto = leer('clima-py-campo', '0') === '1';
  const cacheCampo = new Map();
  function htmlCampoCaja() {
    return `<details class="pronostico-caja campo" id="campo"${campoAbierto ? ' open' : ''}>
      <summary class="caja-titulo"><h4>${icono('hoja')}<span>Para el campo</span></h4><span class="campo-sub">Lluvia, helada, fumigación y suelo</span></summary>
      <div id="campoCuerpo"><p class="carga-txt">Cargando…</p></div></details>`;
  }
  async function cargarCampo(c) {
    const g = cacheCampo.get(c.n);
    if (g && Date.now() - g.t < 30 * 60000) return g.k;
    const url = `${OM.clima}?latitude=${c.lat}&longitude=${c.lon}&daily=precipitation_sum,et0_fao_evapotranspiration,temperature_2m_min` +
      `&hourly=wind_speed_10m,wind_gusts_10m,precipitation_probability,temperature_2m,relative_humidity_2m,soil_moisture_0_to_1cm,soil_moisture_3_to_9cm` +
      `&past_days=7&forecast_days=7&timezone=America%2FAsuncion`;
    const k = await pedirClima(url, 12000, 1);
    if (!k || !k.daily || !k.hourly) throw new ErrorApi('datos');
    cacheCampo.set(c.n, { t: Date.now(), k });
    return k;
  }
  const mm = v => (Math.round(v * 10) / 10).toString().replace('.', ',') + ' mm';
  const DIA_CORTO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const nombreDia = (f, hoy) => f === hoy ? 'hoy' : Math.round((Date.parse(f) - Date.parse(hoy)) / 864e5) === 1 ? 'mañana' : DIA_CORTO[new Date(f + 'T12:00:00').getDay()];
  function analizarCampo(k) {
    const ahora = horaAsuncion(), hoy = ahora.slice(0, 10), D = k.daily, H = k.hourly, suma = a => a.filter(esNumero).reduce((x, y) => x + y, 0);
    const iHoy = D.time.indexOf(hoy), pasado = iHoy > 0 ? D.precipitation_sum.slice(0, iHoy) : [], futuro = iHoy >= 0 ? D.precipitation_sum.slice(iHoy) : [];
    const r = { lluviaPasada: suma(pasado), lluviaFutura: suma(futuro), et0: iHoy >= 0 ? suma(D.et0_fao_evapotranspiration.slice(iHoy)) : NaN, lluvia48: suma(futuro.slice(0, 2)) };
    // helada: la mínima más baja de los próximos días
    let iMin = -1; for (let i = Math.max(0, iHoy); i < D.time.length; i++) if (esNumero(D.temperature_2m_min[i]) && (iMin < 0 || D.temperature_2m_min[i] < D.temperature_2m_min[iMin])) iMin = i;
    r.minima = iMin >= 0 ? { t: D.temperature_2m_min[iMin], dia: nombreDia(D.time[iMin], hoy) } : null;
    // fumigación: ventanas de horas aptas en las próximas 24 h
    const i0 = H.time.findIndex(t => String(t).slice(0, 13) >= ahora), motivos = { viento: 0, calma: 0, lluvia: 0, calor: 0, seco: 0 };
    const ventanas = []; let ini = -1;
    for (let i = Math.max(0, i0); i0 >= 0 && i < Math.min(H.time.length, i0 + 24); i++) {
      const w = H.wind_speed_10m[i], g = H.wind_gusts_10m[i], pp = H.precipitation_probability[i] ?? 0, t = H.temperature_2m[i], hr = H.relative_humidity_2m[i];
      const fallas = [w > 15 || g > 25 ? 'viento' : '', w < 3 ? 'calma' : '', pp >= 30 ? 'lluvia' : '', t > 30 ? 'calor' : '', esNumero(hr) && hr < 45 ? 'seco' : ''].filter(Boolean);
      fallas.forEach(f => motivos[f]++);
      if (!fallas.length && ini < 0) ini = i;
      if ((fallas.length || i === Math.min(H.time.length, i0 + 24) - 1) && ini >= 0) { const fin = fallas.length ? i : i + 1; if (fin - ini >= 2) ventanas.push([ini, fin]); ini = -1; }
    }
    const hora = i => String(H.time[i]).slice(11, 16), diaDe = i => nombreDia(String(H.time[i]).slice(0, 10), hoy);
    // «hoy de 11:00 a 15:00»; si la ventana pasa al día siguiente: «desde hoy 20:00 hasta mañana 06:00»
    r.fumigar = ventanas.length ? ventanas.slice(0, 2).map(([a, b]) => {
      const fin = b < H.time.length ? b : H.time.length - 1, mismoDia = diaDe(fin) === diaDe(a) || (b >= H.time.length);
      return mismoDia ? `${diaDe(a)} de ${hora(a)} a ${b < H.time.length ? hora(b) : '24:00'}` : `desde ${diaDe(a)} ${hora(a)} hasta ${diaDe(fin)} ${hora(fin)}`;
    }) : null;
    r.motivo = Object.entries(motivos).sort((a, b) => b[1] - a[1])[0];
    // suelo: humedad a 3–9 cm en la hora actual
    const s = i0 >= 0 ? H.soil_moisture_3_to_9cm[i0] : null;
    r.suelo = esNumero(s) ? { v: s, nivel: s < 0.15 ? 'seco' : s <= 0.3 ? 'adecuado' : s <= 0.4 ? 'húmedo' : 'saturado' } : null;
    return r;
  }
  function htmlCampo(r) {
    const dato = (ic, c, val, tit) => `<div class="dato" data-c="${c}">${icono(ic)}<b>${val}</b><small>${tit}</small></div>`;
    const balance = r.lluviaFutura - r.et0, MOT = { viento: 'viento fuerte o ráfagas', calma: 'falta de viento (el producto queda suspendido)', lluvia: 'probabilidad de lluvia', calor: 'calor', seco: 'aire muy seco' };
    const helada = !r.minima ? '--' : r.minima.t <= 0 ? `Helada fuerte ${r.minima.dia} (${grados(r.minima.t)})` : r.minima.t <= 3 ? `Riesgo ${r.minima.dia} (${grados(r.minima.t)})` : 'Sin riesgo';
    let consejo;
    if (r.suelo && (r.suelo.nivel === 'saturado' || r.lluvia48 >= 30)) consejo = 'Suelo muy húmedo o lluvia fuerte cerca: mejor esperar para entrar con máquinas o sembrar.';
    else if (r.suelo && r.suelo.nivel === 'seco' && r.lluviaFutura >= 10) consejo = `Suelo seco, pero se esperan ${mm(r.lluviaFutura)} esta semana: conviene sembrar después de esa lluvia.`;
    else if (r.suelo && r.suelo.nivel === 'seco') consejo = 'Suelo seco y poca lluvia a la vista: atención al riego y a la siembra.';
    else if (r.suelo) consejo = 'Suelo con humedad y sin lluvias fuertes cerca: buenas condiciones para sembrar.';
    else consejo = '';
    return `<div class="datos campo-datos">
        ${dato('lluvia', 'lluvia', mm(r.lluviaPasada), 'Lluvia últimos 7 días')}
        ${dato('paraguas', 'paraguas', mm(r.lluviaFutura), 'Lluvia prevista 7 días')}
        ${dato('frio', 'ojo', helada, r.minima ? `Helada · mínima ${grados(r.minima.t)} ${r.minima.dia === 'hoy' || r.minima.dia === 'mañana' ? r.minima.dia : 'el ' + r.minima.dia}` : 'Helada')}
        ${dato('hoja', 'hoja', r.suelo ? r.suelo.nivel[0].toUpperCase() + r.suelo.nivel.slice(1) : '--', r.suelo ? `Humedad del suelo a 3–9 cm (${r.suelo.v.toFixed(2).replace('.', ',')})` : 'Humedad del suelo')}
      </div>
      <div class="alerta campo-fumigar">${icono('viento')}<span><b>Fumigar:</b> ${r.fumigar ? 'horas aptas ' + r.fumigar.join(' y ') : 'sin horas aptas en las próximas 24 h, sobre todo por ' + MOT[r.motivo[0]]}.</span></div>
      <div class="alerta">${icono('humedad')}<span><b>Agua de la semana:</b> ${balance >= 0 ? `sobran unos ${mm(balance)}` : `faltan unos ${mm(-balance)}`} (lluvia prevista menos lo que pierden los cultivos por evaporación).</span></div>
      ${consejo ? `<div class="alerta">${icono('hoja')}<span><b>Siembra:</b> ${consejo}</span></div>` : ''}
      <p class="ayuda">Orientativo, con datos de modelos de Open-Meteo para este punto. Fumigar: viento de 3 a 15 km/h, sin lluvia, menos de 30 °C y humedad de 45 % o más.</p>`;
  }
  async function llenarCampo(c) {
    const caja = $('campoCuerpo'); if (!caja) return;
    try { const r = analizarCampo(await cargarCampo(c)); if (detalleActual && detalleActual.c.n === c.n && $('campoCuerpo')) $('campoCuerpo').innerHTML = htmlCampo(r); }
    catch (e) { if ($('campoCuerpo')) $('campoCuerpo').innerHTML = `<p class="ayuda">No se pudieron cargar los datos para el campo. Revisa tu conexión.</p>`; }
  }
  // abrir o cerrar la caja: se recuerda y, al abrirla, se piden los datos
  $('detalle').addEventListener('toggle', e => {
    if (e.target.id !== 'campo') return;
    campoAbierto = e.target.open; guardar('clima-py-campo', campoAbierto ? '1' : '0');
    if (campoAbierto && detalleActual) llenarCampo(detalleActual.c);
  }, true);

  // Próximos 7 días, en filas: día, ícono, probabilidad de lluvia y la barra de mínima a máxima (en la escala de toda la semana;
  // la franja clara es el rango probable de los ensambles, si lo hay)
  function htmlDias7(d) {
    const nombres = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const mins = d.daily.temperature_2m_min.filter(esNumero), maxs = d.daily.temperature_2m_max.filter(esNumero);
    if (!mins.length || !maxs.length) return '';
    const rd = d.rangoDia, bajos = mins.slice(), altos = maxs.slice();
    if (rd) { rd.min.forEach(r => r && bajos.push(r[0])); rd.max.forEach(r => r && altos.push(r[1])); }
    const minG = Math.min(...bajos), maxG = Math.max(...altos), rango = (maxG - minG) || 1;
    const filas = d.daily.time.map((f, i) => {
      const fecha = new Date(f + 'T12:00:00'), w = clima(d.daily.weather_code[i], 1);
      const mn = d.daily.temperature_2m_min[i], mx = d.daily.temperature_2m_max[i], pr = d.daily.precipitation_probability_max[i];
      const izq = esNumero(mn) ? (mn - minG) / rango * 100 : 0, ancho = esNumero(mn) && esNumero(mx) ? Math.max(8, (mx - mn) / rango * 100) : 8;
      const rMx = rd && rd.max[i], rMn = rd && rd.min[i];
      const inc = rMx && rMn ? `<i class="inc" style="left:${Math.max(0, (rMn[0] - minG) / rango * 100).toFixed(0)}%;width:${Math.min(Math.max(6, (rMx[1] - rMn[0]) / rango * 100), 100 - Math.max(0, (rMn[0] - minG) / rango * 100)).toFixed(0)}%"></i>` : '';
      const tip = rMx && rMn ? ` title="Máxima probable ${grados(rMx[0])} a ${grados(rMx[1])} · mínima probable ${grados(rMn[0])} a ${grados(rMn[1])}"` : '';
      const nom = i === 0 ? 'Hoy' : nombres[fecha.getDay()];
      return `<li class="dia-fila"${tip}><span class="dia-nombre"><span class="nom-largo">${nom}</span><span class="nom-corto" aria-hidden="true">${i === 0 ? 'Hoy' : nom.slice(0, 3)}</span></span>
        <span class="dia-ic" title="${w.texto}">${w.svg}</span>
        <span class="lluvia${(pr ?? 0) >= 50 ? ' alta' : ''}">${icono('humedad')}${pr ?? 0}%</span>
        <span class="dia-min">${grados(mn)}</span><span class="barra-rango">${inc}<i style="left:${izq.toFixed(0)}%;width:${Math.min(ancho, 100 - izq).toFixed(0)}%"></i></span><span class="dia-max">${grados(mx)}</span></li>`;
    }).join('');
    return `<div class="pronostico-caja dias7" id="dias7"><div class="caja-titulo"><h4>${icono('calendario')}<span>Próximos ${d.daily.time.length} días</span></h4></div><ul class="dias-lista">${filas}</ul></div>`;
  }

  // Gráfico de temperatura de las próximas 24 horas (SVG dibujado a mano)
  function graficoHoras(d, inicio) {
    const T = [], P = [], Hs = [];
    for (let i = 0; i < 24 && inicio + i < d.hourly.time.length; i++) {
      const t = d.hourly.temperature_2m[inicio + i];
      if (!esNumero(t)) continue;
      T.push(t);
      P.push(d.hourly.precipitation_probability[inicio + i] ?? 0);
      Hs.push(String(d.hourly.time[inicio + i]).slice(11, 16));
    }
    if (T.length < 2) return '<div class="vacio">No hay datos suficientes para el gráfico.</div>';
    // Se dibuja al ancho que tendrá en pantalla (entre 320 y 720): con 720 fijo, en un celular las letras quedaban de ~5 px
    const An = Math.round(limitar((window.innerWidth || 720) - 68, 320, 720)), Al = 230, mI = 36, mD = 14, mS = 34, mB = 32, bw = An < 500 ? 6 : 8;
    const tmin = Math.floor(Math.min(...T)) - 1, tmax = Math.ceil(Math.max(...T)) + 1;
    const x = i => mI + 12 + i * (An - mI - 12 - mD) / (T.length - 1);   // 12 de aire: el primer valor no pisa la escala
    const y = t => mS + (tmax - t) * (Al - mS - mB) / (tmax - tmin);
    const linea = T.map((t, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(t).toFixed(1)).join('');
    const area = linea + `L${x(T.length - 1).toFixed(1)} ${Al - mB}L${x(0).toFixed(1)} ${Al - mB}Z`;
    const alto = Al - mS - mB;
    let barras = '', etiquetas = '', puntos = '';
    // Valor escrito cada 3 horas y siempre en la máxima y la mínima (sin pisar a la vecina de al lado)
    const iMax = T.indexOf(Math.max(...T)), iMin = T.indexOf(Math.min(...T)), conValor = new Set(T.map((_, i) => i).filter(i => i % 3 === 0));
    for (const k of [iMax, iMin]) { if (k === iMin && Math.abs(iMin - iMax) <= 1) continue; conValor.delete(k - 1); conValor.delete(k + 1); conValor.add(k); }
    T.forEach((t, i) => {
      const h = P[i] / 100 * alto * 0.5;
      barras += `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${(Al - mB - h).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="2" fill="#5cc8ff" opacity="0.35"/>`;
      if (i % (An < 500 ? 6 : 3) === 0) etiquetas +=   // en el celular, la hora cada 6 h (cada 3 h se amontonaban)
        `<text x="${x(i).toFixed(1)}" y="${Al - 10}" text-anchor="middle">${Hs[i]}</text>`;
      if (conValor.has(i)) {
        puntos += `<circle cx="${x(i).toFixed(1)}" cy="${y(t).toFixed(1)}" r="3.5" fill="${capaTemp(t)}" stroke="#fff" stroke-width="1"/>` +
          `<text class="valor" x="${x(i).toFixed(1)}" y="${(y(t) - 9).toFixed(1)}" text-anchor="middle">${Math.round(aU(t))}°</text>`;
      }
    });
    const guias = [tmin, (tmin + tmax) / 2, tmax].map(t =>
      `<line x1="${mI}" x2="${An - mD}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="rgba(148,163,184,0.2)"/>` +
      `<text x="${mI - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${Math.round(aU(t))}°</text>`).join('');
    return `<svg class="grafico" viewBox="0 0 ${An} ${Al}" role="img" aria-label="Temperatura de las próximas 24 horas">
      <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347" stop-opacity="0.45"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></linearGradient></defs>
      ${guias}${barras}<path d="${area}" fill="url(#gArea)"/><path d="${linea}" fill="none" stroke="#ffb347" stroke-width="2.5" stroke-linejoin="round"/>${puntos}${etiquetas}
      <text x="${An - mD}" y="12" text-anchor="end">Barras azules: probabilidad de lluvia</text></svg>`;
  }
