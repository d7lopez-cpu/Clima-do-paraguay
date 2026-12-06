/* Clima PY — Pedir datos: Open-Meteo (clima por lotes, detalle, ensambles, horas), archivo compartido de GitHub con frescura por ciudad, cupo de consultas y observaciones de aeropuertos (METAR).
 * Parte del código de la app, dividido por temas en js/01…12 (se cargan en orden desde index.html y comparten
 * las mismas variables). Usa GEO, definido en js/geo.js. */
'use strict';

  // ============ 5) PEDIR DATOS A LA API ============
  class ErrorApi extends Error { constructor(tipo) { super(tipo); this.tipo = tipo; } }

  // fetch con tiempo máximo y un reintento si falla la red
  async function pedir(url, ms = 12000, reintentos = 1) {
    for (let i = 0; i <= reintentos; i++) {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), ms);
      try {
        const resp = await fetch(url, { signal: ctl.signal });
        if (resp.status === 429) throw new ErrorApi('limite');
        if (!resp.ok) throw new ErrorApi('http' + resp.status);
        const json = await resp.json();
        if (json == null || typeof json !== 'object') throw new ErrorApi('json');
        return json;
      } catch (e) {
        if (i === reintentos || (e && e.tipo === 'limite')) throw e;
        await esperar(800 * (i + 1));
      } finally {
        clearTimeout(t);
      }
    }
  }

  // ---- Una sola fuente de datos: Open-Meteo (clima, calidad del aire y búsqueda de lugares) ----
  // Open-Meteo ya mezcla por su cuenta los mejores modelos para cada punto, así que se pide una sola vez, sin combinar nada aquí.
  const OM = { clima: 'https://api.open-meteo.com/v1/forecast', aire: 'https://air-quality-api.open-meteo.com/v1/air-quality', lugares: 'https://geocoding-api.open-meteo.com/v1/search' };
  const pedirClima = (url, ms, reintentos) => pedir(url, ms, reintentos);

  const TAM_LOTE = 40;
  // Las ciudades principales (g 1 a 3) se piden en cada actualización. Las localidades extra (g 4) solo cada ~55 min
  // (o de inmediato si son favoritas, la elegida, o todavía no tienen datos), para no gastar de más el límite de consultas de Open-Meteo.
  const EXTRAS_MS = 55 * 60 * 1000;
  let ultimaExtras = 0;
  // ---- Datos compartidos ----
  // GitHub Actions baja el clima de todas las ciudades cada 30 min y lo deja en la rama "datos" del repositorio.
  // Así cada visita lee un archivo en vez de pedirle ~200 ciudades a Open-Meteo (cuyo límite gratuito es de 600 consultas por minuto por red).
  const DATOS_URL_MANUAL = '';          // con un dominio propio: pon aquí la dirección de la carpeta que contiene datos.json (sin "/" al final)
  let usoCompartido = false;
  function baseCompartida() {
    if (DATOS_URL_MANUAL) return DATOS_URL_MANUAL.replace(/\/$/, '');
    const h = location.hostname;
    if (/\.github\.io$/i.test(h)) return `https://raw.githubusercontent.com/${h.split('.')[0]}/${location.pathname.split('/')[1] || h}/datos`;
    if (!h || h === 'localhost' || /^127\.|^192\.168\.|^10\./.test(h)) return null;   // en la computadora (pruebas): se consulta directo
    return location.origin + '/datos';                               // en Cloudflare (o un dominio propio): el robot de Cloudflare, con GitHub de respaldo
  }
  // ---- Frescura de cada dato ----
  // Cada clima trae `time`: el cuarto de hora de Open-Meteo al que corresponde, en hora de Asunción ("2026-11-24T20:45").
  // Con eso se sabe la edad REAL de cada ciudad, venga del archivo compartido, de Open-Meteo o de la memoria del celular.
  const FRESCO_MS = 25 * 60000;
  const ARCHIVO_UTIL_MS = 3 * 3600000;    // hasta 3 h, el archivo del robot alcanza para el mapa (ver cargarTodas)
  const ARCHIVO_MAX_MS = 24 * 3600000;    // hasta 24 h se sigue usando, renovando directo solo las ciudades principales
  const principal = c => c.g <= 2;        // capitales de departamento y ciudades grandes (38)           // un dato con menos de 25 min está al día (Open-Meteo lo renueva cada 15)
  const fmtPY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Asuncion', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  function msDato(d) {
    const m = d && typeof d.time === 'string' && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(d.time);
    if (!m) return 0;
    const supuesto = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]), p = {};
    fmtPY.formatToParts(new Date(supuesto)).forEach(x => { p[x.type] = x.value; });
    return supuesto - (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - supuesto);   // hora de Asunción → instante real
  }
  const viejo = c => !datos[c.n] || Date.now() - msDato(datos[c.n]) > FRESCO_MS;
  // Cupo de consultas a Open-Meteo desde este dispositivo (su límite gratuito: 5000 por hora y 10 000 por día por red; cada ciudad
  // de un pedido cuenta como una). Se lleva la cuenta en el dispositivo y se queda por debajo, con margen para las otras pestañas.
  const CUPO_HORA = 2500, CUPO_DIA = 8000;
  function registroConsultas() { const r = leerJSON('clima-py-consultas', []); return Array.isArray(r) ? r.filter(x => Array.isArray(x) && Date.now() - x[0] < 86400000) : []; }
  function cupoConsultas() {
    const r = registroConsultas(), hora = r.filter(x => Date.now() - x[0] < 3600000).reduce((a, x) => a + x[1], 0), dia = r.reduce((a, x) => a + x[1], 0);
    return Math.max(0, Math.min(CUPO_HORA - hora, CUPO_DIA - dia));
  }
  function anotarConsultas(n) { if (n > 0) { const r = registroConsultas(); r.push([Date.now(), n]); guardar('clima-py-consultas', JSON.stringify(r.slice(-400))); } }
  async function cargarCompartidos() {
    const base = baseCompartida();
    if (!base) return null;
    try {
      const j = await pedir(`${base}/datos.json?v=${Math.floor(Date.now() / 300000)}`, 8000, 0);
      if (!j || !j.datos || !esNumero(j.t)) return null;
      let nuevos = 0;
      Object.keys(j.lugares || {}).forEach(n => { const v = j.lugares[n]; if (v && v.dep && esNumero(v.lat) && esNumero(v.lon) && sumarLugar(n, v.dep, v.lat, v.lon)) nuevos++; });
      if (nuevos) pintarConteos();
      // Se usa cada ciudad del archivo solo si es MÁS NUEVA que la que ya hay (antes un archivo atrasado pisaba datos más recientes)
      let usadas = 0;
      CIUDADES.forEach(c => { const d = j.datos[c.n]; if (d && esNumero(d.temperature_2m) && (!datos[c.n] || msDato(d) >= msDato(datos[c.n]))) { datos[c.n] = d; usadas++; } });
      if (!usadas) return { t: j.t, usadas: 0 };                     // el archivo llegó, aunque lo guardado ya era más nuevo
      usoCompartido = true;
      return { t: j.t, usadas };
    } catch (e) { return null; }
  }
  async function cargarTodas(forzar) {
    // 1) Todo lo guardado en el dispositivo sigue al día: no se pide nada (abrir la app varias veces seguidas no gasta consultas)
    const base = CIUDADES.concat(extrasFavoritas());              // con los lugares del buscador marcados como favoritos
    if (!forzar && hayDatos && base.every(c => c.g === 4 || !viejo(c))) return { ok: 1, total: 1, omitido: true };
    // 2) Archivo compartido (lo publica GitHub; puede llegar atrasado: de cada ciudad se toma solo si es más nuevo)
    const comp = await cargarCompartidos();
    // 3) Directo a Open-Meteo, SOLO las ciudades cuyo dato tiene más de 25 min, de la más importante a la menos: la elegida, las
    //    favoritas y luego por tamaño. Las localidades chicas (g 4) cada ~55 min. Así, aunque GitHub se atrase horas, el mapa
    //    queda al día; y cuando el archivo llega fresco, no se pide nada.
    const caducan = Date.now() - ultimaExtras > EXTRAS_MS;
    // Con el archivo del robot, el mapa se queda con él y directo a Open-Meteo van pocas ciudades: con menos de 3 h, SOLO la elegida
    // y las favoritas; de 3 a 24 h, además las 38 principales. Antes, con el archivo atrasado (GitHub demora las tareas programadas
    // de 5 a 11 horas), cada visita pedía las 263 ciudades (~280 consultas): unas pocas aperturas agotaban el límite por hora de
    // Open-Meteo, que cuenta por dirección de internet (y en las redes celulares muchas personas comparten la misma).
    // Sin archivo (o de más de 24 h), como antes: por importancia y dentro del cupo.
    const edadArchivo = comp && esNumero(comp.t) ? Date.now() - comp.t : Infinity;
    const soloPropias = edadArchivo < ARCHIVO_UTIL_MS, principales = !soloPropias && edadArchivo < ARCHIVO_MAX_MS;
    // con el archivo atrasado, las 38 principales se renuevan como mucho una vez por hora en cada dispositivo (no cada 15 min)
    const tPrin = Number(leer('clima-py-principales', 0)) || 0, tocaPrincipales = principales && (forzar || Date.now() - tPrin > 60 * 60000);
    const primero = c => c.n === seleccionada ? 0 : favoritas.has(c.n) ? 1 : c.g + 1;
    const propia = c => c.n === seleccionada || favoritas.has(c.n);
    let lista = base.filter(c => viejo(c) && (soloPropias ? propia(c) : principales ? propia(c) || (tocaPrincipales && principal(c)) : c.g < 4 || caducan || !datos[c.n] || propia(c)))
      .sort((a, b) => primero(a) - primero(b));
    const cupo = cupoConsultas();
    if (lista.length > cupo) lista = lista.filter((c, i) => i < cupo || primero(c) <= 1);   // sin cupo, igual la elegida y las favoritas
    const lotes = [];
    for (let i = 0; i < lista.length; i += TAM_LOTE) lotes.push(lista.slice(i, i + TAM_LOTE));
    let ok = 0;
    if (lotes.length) {
      const res = await Promise.allSettled(lotes.map(async lote => {
        const url = `${OM.clima}?latitude=${lote.map(c => c.lat).join(',')}` +
          `&longitude=${lote.map(c => c.lon).join(',')}` +
          `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code,is_day&timezone=America%2FAsuncion`;
        anotarConsultas(lote.length);
        const json = await pedirClima(url);
        (Array.isArray(json) ? json : [json]).forEach((d, i) => { if (d && d.current && lote[i]) datos[lote[i].n] = d.current; });
      }));
      ok = res.filter(r => r.status === 'fulfilled').length;
      if (!ok && !comp) throw res[0].reason;
    }
    if (caducan) ultimaExtras = Date.now();
    if (tocaPrincipales && ok) guardar('clima-py-principales', String(Date.now()));
    return { ok: lotes.length ? ok : 1, total: lotes.length || 1 };
  }

  // ---- Probabilidad de lluvia: se calcula con ensambles (muchas simulaciones) de 4 modelos, no con el valor básico ----
  const OM_ENS = 'https://ensemble-api.open-meteo.com/v1/ensemble';
  const MODELOS_ENS = ['ecmwf_ifs025', 'gfs025', 'icon_seamless', 'gem_global'];
  const aMultiplo5 = p => Math.round(p * 20) * 5;
  const promedio = a => a.reduce((x, y) => x + y, 0) / a.length;
  // Es la consulta más pesada (4 modelos con decenas de simulaciones cada uno) y esos modelos se renuevan cada 6 h: se guarda 1 h por
  // ciudad (antes se repetía con cada actualización, cada 15 min). Así 20 personas en la misma red no agotan el límite de Open-Meteo.
  const ENS_MS = 60 * 60000, cacheEns = new Map();
  function pedirEnsamble(c) {
    const g = cacheEns.get(c.n);   // solo en memoria: la respuesta pesa cientos de KB (no entra cómoda en el almacenamiento del navegador)
    if (g && esNumero(g.t) && Date.now() - g.t < ENS_MS && g.j) return Promise.resolve(g.j);
    const url = `${OM_ENS}?latitude=${c.lat}&longitude=${c.lon}&models=${MODELOS_ENS.join(',')}&hourly=precipitation,temperature_2m&timezone=America%2FAsuncion&forecast_days=7`;
    return pedir(url, 15000, 0).then(j => {
      if (j && j.hourly) { cacheEns.delete(c.n); cacheEns.set(c.n, { t: Date.now(), j }); if (cacheEns.size > 6) cacheEns.delete(cacheEns.keys().next().value); }   // como mucho 6 ciudades
      return j;
    }).catch(() => (g && g.j) || null);   // si falla: el último guardado, o la probabilidad básica
  }
  // ---- Rango probable de temperatura (ensambles) ----
  // Se mira cuánto se abren las simulaciones: del 10 % al 90 % de la máxima y la mínima de cada día (cada modelo pesa igual).
  // Esa dispersión se pone alrededor del pronóstico que muestra la app, para que el rango siempre sea coherente con el número principal.
  function percentilPond(items, q) {
    const o = items.slice().sort((a, b) => a.v - b.v), tot = o.reduce((a, x) => a + x.w, 0);
    let acc = 0;
    for (const x of o) { acc += x.w; if (acc / tot >= q) return x.v; }
    return o[o.length - 1].v;
  }
  function rangosTemperatura(d, H) {
    const porModelo = {};
    Object.keys(H).forEach(k => {
      if (!Array.isArray(H[k]) || !(k === 'temperature_2m' || k.startsWith('temperature_2m_'))) return;
      const m = MODELOS_ENS.find(x => k.endsWith('_' + x)) || 'unico';
      (porModelo[m] = porModelo[m] || []).push(H[k]);
    });
    const modelos = Object.values(porModelo);
    if (!modelos.length) return null;
    const dias = {};
    H.time.forEach((t, i) => { const f = String(t).slice(0, 10); (dias[f] = dias[f] || []).push(i); });
    const sal = { max: [], min: [] };
    d.daily.time.forEach((f, k) => {
      sal.max[k] = null; sal.min[k] = null;
      const idx = dias[f];
      if (!idx || idx.length < 20) return;                         // día incompleto: sin rango
      const mxs = [], mns = [];
      modelos.forEach(ms => ms.forEach(s => {
        const v = idx.map(i => s[i]).filter(esNumero);
        if (v.length < 20) return;
        mxs.push({ v: Math.max(...v), w: 1 / ms.length }); mns.push({ v: Math.min(...v), w: 1 / ms.length });
      }));
      if (mxs.length < 10) return;
      const alrededor = (arr, base) => {
        if (!esNumero(base)) return null;
        const med = percentilPond(arr, 0.5);
        return [base + percentilPond(arr, 0.1) - med, base + percentilPond(arr, 0.9) - med].map(x => Math.round(x * 10) / 10);
      };
      sal.max[k] = alrededor(mxs, d.daily.temperature_2m_max[k]);
      sal.min[k] = alrededor(mns, d.daily.temperature_2m_min[k]);
    });
    return sal.max.some(Boolean) ? sal : null;
  }
  function aplicarEnsamble(d, e) {
    try {
      const H = e && e.hourly;
      if (!H || !Array.isArray(H.time)) return false;
      // Columnas "precipitation_memberNN_modelo": se agrupan por modelo para que cada modelo pese igual
      const porModelo = {};
      Object.keys(H).forEach(k => {
        if (!Array.isArray(H[k]) || !(k === 'precipitation' || k.startsWith('precipitation_'))) return;
        const m = MODELOS_ENS.find(x => k.endsWith('_' + x)) || 'unico';
        (porModelo[m] = porModelo[m] || []).push(H[k]);
      });
      const modelos = Object.values(porModelo);
      if (!modelos.length) return false;
      // Por hora: % de simulaciones con al menos 0,1 mm
      const pHora = H.time.map((_, i) => {
        const ps = modelos.map(ms => { const v = ms.map(s => s[i]).filter(esNumero); return v.length ? v.filter(x => x >= 0.1).length / v.length : null; }).filter(x => x !== null);
        return ps.length ? promedio(ps) : null;
      });
      // Por día: % de simulaciones con al menos 1 mm en el día completo (así se calcula la "probabilidad de lluvia del día")
      const dias = {};
      H.time.forEach((t, i) => { const f = String(t).slice(0, 10); (dias[f] = dias[f] || []).push(i); });
      const pDia = {};
      Object.keys(dias).forEach(f => {
        const idx = dias[f];
        if (idx.length < 20) return;                                   // día incompleto: se deja el valor básico
        const ps = modelos.map(ms => { const sumas = ms.map(s => idx.reduce((a, i) => a + (esNumero(s[i]) ? s[i] : 0), 0)); return sumas.filter(x => x >= 1).length / sumas.length; });
        pDia[f] = promedio(ps);
      });
      const pos = new Map(H.time.map((t, i) => [String(t), i]));
      // Probabilidad: el promedio de los ensambles y de la probabilidad propia de Open-Meteo (combinar fuentes distintas compensa los
      // sesgos de cada una: los ensambles solos daban valores más bajos que los demás servicios)
      const mezclar = (pe, pb) => esNumero(pb) ? (pe + pb / 100) / 2 : pe;
      d.hourly.precipitation_probability = d.hourly.time.map((t, k) => { const i = pos.get(String(t)), pb = d.hourly.precipitation_probability[k]; return i != null && pHora[i] !== null ? aMultiplo5(mezclar(pHora[i], pb)) : pb; });
      d.daily.precipitation_probability_max = d.daily.time.map((f, k) => { const pb = d.daily.precipitation_probability_max[k]; return pDia[f] !== undefined ? aMultiplo5(mezclar(pDia[f], pb)) : pb; });
      d.probFuente = 'ensamble';
      // Temperatura de consenso: mitad el modelo principal y mitad la mediana de los 4 modelos de ensamble (promediar varios modelos suele
      // errar menos que uno solo). La máxima y la mínima de cada día se corren lo mismo que las horas de ese día.
      const porModeloT = {};
      Object.keys(H).forEach(k => {
        if (!Array.isArray(H[k]) || !(k === 'temperature_2m' || k.startsWith('temperature_2m_'))) return;
        const m = MODELOS_ENS.find(x => k.endsWith('_' + x)) || 'unico';
        (porModeloT[m] = porModeloT[m] || []).push(H[k]);
      });
      const modT = Object.values(porModeloT);
      const tEns = H.time.map((_, i) => {
        const ms = modT.map(ss => { const v = ss.map(s => s[i]).filter(esNumero).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; }).filter(x => x !== null);
        return ms.length >= 2 ? promedio(ms) : null;
      });
      const T = d.hourly.temperature_2m, T0 = T.slice();
      d.hourly.time.forEach((t, k) => { const i = pos.get(String(t)); if (i != null && tEns[i] !== null && esNumero(T0[k])) T[k] = Math.round((T0[k] + tEns[i]) * 5) / 10; });
      const porDia = {};
      d.hourly.time.forEach((t, k) => { const f = String(t).slice(0, 10); (porDia[f] = porDia[f] || []).push(k); });
      d.daily.time.forEach((f, k) => {
        const idx = (porDia[f] || []).filter(j => esNumero(T[j]) && esNumero(T0[j]));
        if (idx.length < 24) return;
        const mx = a => Math.max(...idx.map(j => a[j])), mn = a => Math.min(...idx.map(j => a[j]));
        if (esNumero(d.daily.temperature_2m_max[k])) d.daily.temperature_2m_max[k] += mx(T) - mx(T0);
        if (esNumero(d.daily.temperature_2m_min[k])) d.daily.temperature_2m_min[k] += mn(T) - mn(T0);
      });
      try { d.rangoDia = rangosTemperatura(d, H); } catch (err2) { d.rangoDia = null; }   // si falla, solo se omite el rango
      return true;
    } catch (err) { return false; }
  }
  const notaProb = d => `<details class="como-calc"><summary>¿Cómo se calcula?</summary><p class="ayuda">${d.probFuente === 'ensamble'
    ? 'La probabilidad de lluvia combina los ensambles de 4 modelos (ECMWF, GFS, ICON y GEM: porcentaje de simulaciones con lluvia, ≥ 0,1 mm por hora y ≥ 1 mm en el día) con la probabilidad de Open-Meteo. La temperatura por hora es el promedio del modelo principal y de esos 4 modelos; cerca de un aeropuerto se corrige con lo medido.'
    : 'Probabilidad básica de Open-Meteo (no se pudo consultar el ensamble de modelos).'}${d.rangoDia ? ' La franja clara detrás de cada barra de temperatura es el rango probable (del 10 % al 90 % de las simulaciones); cuanto más ancha, menos seguros están los modelos.' : ''}</p></details>`;

  // El detalle (humedad, viento, horas, días) se pide solo de la ciudad elegida
  async function cargarDetalle(c) {
    const guardado = cacheDetalle.get(c.n);
    if (guardado && Date.now() - guardado.t < 5 * 60 * 1000) return guardado.d;
    const url = `${OM.clima}?latitude=${c.lat}&longitude=${c.lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,visibility` +
      `&hourly=temperature_2m,precipitation_probability,weather_code,is_day,uv_index,wind_speed_10m&minutely_15=precipitation` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset` +
      `&timezone=America%2FAsuncion&forecast_days=7`;
    const pEns = pedirEnsamble(c);                       // se pide al mismo tiempo que el pronóstico
    let d;
    try { d = await pedirClima(url); }
    catch (e) { const v = sinDiasPasados(leerJSON('clima-py-det-' + c.n, null)); if (v) return v; throw e; }   // sin internet: último detalle guardado (validado y sin los días que ya pasaron)
    if (!d || !d.current || !d.hourly || !d.daily) throw new ErrorApi('datos');
    d.proxh = resumirProximaHora(d); delete d.minutely_15;
    aplicarEnsamble(d, await pEns);
    conObservacionDetalle(c, d);                         // después del consenso de modelos: el dato medido manda en las primeras horas
    guardarDetalle(c.n, d);
    cacheDetalle.set(c.n, { t: Date.now(), d });
    return d;
  }
  // Un pronóstico guardado hace días empieza en un día que ya pasó: se quitan esos días (si no, «Hoy» mostraba el de otro día).
  // Si no queda nada de hoy en adelante, no sirve.
  function sinDiasPasados(v) {
    if (!v || typeof v !== 'object' || !v.current || !v.hourly || !v.daily || !Array.isArray(v.daily.time) || !Array.isArray(v.hourly.time)) return null;
    const hoy = horaAsuncion().slice(0, 10), i = v.daily.time.findIndex(f => String(f) >= hoy);
    if (i < 0 || !v.hourly.time.some(h => String(h).slice(0, 10) >= hoy)) return null;
    if (i > 0) {
      for (const k of Object.keys(v.daily)) if (Array.isArray(v.daily[k])) v.daily[k] = v.daily[k].slice(i);
      if (v.rangoDia) for (const k of ['max', 'min']) if (Array.isArray(v.rangoDia[k])) v.rangoDia[k] = v.rangoDia[k].slice(i);
    }
    return v;
  }
  // Pronósticos guardados para usar sin internet: las 8 últimas ciudades vistas y las favoritas (antes se guardaba cada ciudad
  // abierta y nunca se borraba, hasta llenar el almacenamiento del navegador y que fallara guardar favoritas y ajustes)
  const LS_DET = 'clima-py-det-', LS_DET_ORDEN = 'clima-py-detalles';
  function guardarDetalle(n, d) {
    const orden = [n, ...leerJSON(LS_DET_ORDEN, []).filter(x => typeof x === 'string' && x !== n)].slice(0, 8);
    const quedan = new Set([...orden, ...favoritas]);
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LS_DET) && !quedan.has(k.slice(LS_DET.length))) localStorage.removeItem(k);
      }
    } catch (_) {}
    guardar(LS_DET_ORDEN, JSON.stringify(orden));
    guardar(LS_DET + n, JSON.stringify(d));
  }

  // ---- Observaciones reales: METAR de los aeropuertos de Paraguay (aviationweather.gov) ----
  // El modelo CALCULA el clima; el aeropuerto lo MIDE. Cerca de un aeropuerto (≤ 25 km) se usan los valores medidos.
  // En el resto del país se muestra cuánto difiere hoy el modelo de lo medido, para que se pueda juzgar si es realista.
  // Si esta fuente falla (sin internet, bloqueada, etc.), la app sigue funcionando solo con el modelo.
  const URL_METAR = 'https://aviationweather.gov/api/data/metar?bbox=-27.7,-62.7,-19.2,-54.2&hours=3&format=json';
  const RADIO_OBS = 25, RADIO_REF = 250, RADIO_AJUSTE = 150;   // km: usar el dato medido / mostrar la estación de referencia / corregir la temperatura
  const EDAD_OBS = 100 * 60, EDAD_MAX = 3 * 3600;    // segundos: observación "fresca" / máxima edad que se guarda
  let estaciones = [];                               // [{id, nombre, lat, lon, t, temp, hum, viento, dir, pres, wx, modelo, dif}]
  const escObs = x => String(x).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  // Humedad relativa a partir de temperatura y punto de rocío (fórmula de Magnus)
  const humRel = (t, td) => { const f = x => Math.exp(17.625 * x / (243.04 + x)); return esNumero(t) && esNumero(td) ? Math.min(100, 100 * f(td) / f(t)) : null; };

  function leerEstaciones(lista) {
    const ult = {};
    (Array.isArray(lista) ? lista : []).forEach(o => {
      if (!o || !/^SG/.test(String(o.icaoId))) return;                  // "SG..." = aeropuertos de Paraguay
      const t = esNumero(o.obsTime) ? o.obsTime : Date.parse(String(o.reportTime || '').replace(' ', 'T') + 'Z') / 1000;
      if (![o.lat, o.lon, o.temp, t].every(esNumero) || o.temp < -10 || o.temp > 55) return;
      if (!ult[o.icaoId] || t > ult[o.icaoId].t) ult[o.icaoId] = { o, t };
    });
    const ahora = Date.now() / 1000;
    return Object.values(ult).filter(x => ahora - x.t <= EDAD_MAX).map(({ o, t }) => {
      const pres = [o.slp, o.altim].find(p => esNumero(p) && p > 900 && p < 1100);
      return {
        id: o.icaoId, nombre: String(o.name || o.icaoId).split(',')[0].trim(), lat: o.lat, lon: o.lon, t,
        temp: o.temp, hum: humRel(o.temp, o.dewp), viento: esNumero(o.wspd) ? o.wspd * 1.852 : null,   // nudos -> km/h
        dir: esNumero(o.wdir) ? o.wdir : null, pres: pres === undefined ? null : pres, wx: String(o.wxString || '')
      };
    });
  }

  // Ciudad -> aeropuerto más cercano (dentro de un radio)
  function estacionCerca(c, radio) {
    let mejor = null, dm = Infinity;
    estaciones.forEach(s => { const k = distanciaKm(c.lat, c.lon, s.lat, s.lon); if (k < dm) { dm = k; mejor = s; } });
    return mejor && dm <= radio ? { s: mejor, km: dm } : null;
  }

  // Devuelve el "current" del modelo corregido con lo medido en el aeropuerto cercano (si hay uno y es reciente)
  const CODIGOS_LLUVIA = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
  // Entre 25 y 150 km de un aeropuerto, la temperatura del modelo se corrige con parte de su error medido en ese aeropuerto (el error
  // de un modelo se parece en toda una región): con todo el peso a 25 km y cada vez menos (a 85 km, un 22 %; a 150 km, un 7 %)
  function ajusteRegional(c) {
    const e = estacionCerca(c, RADIO_AJUSTE);
    if (!e || e.km <= RADIO_OBS || !esNumero(e.s.dif) || Date.now() / 1000 - e.s.t > EDAD_OBS) return null;
    const w = 0.6 * Math.exp(-(e.km - RADIO_OBS) / 60), dif = limitar(e.s.dif, -5, 5);
    return { s: e.s, km: e.km, dT: -w * dif };
  }
  function conObservacion(c, a) {
    // Si el dato ya traía la corrección regional, se parte del valor original del modelo: antes, las ciudades que no se volvían
    // a pedir (dato todavía al día) recibían la corrección otra vez en cada actualización y la temperatura se iba corriendo.
    if (a && a.ajuste) {
      if (!esNumero(a.ajuste.t0)) return a;                         // guardado por una versión anterior: no se puede deshacer, se deja igual
      a = Object.assign({}, a, { temperature_2m: a.ajuste.t0 });
      if (esNumero(a.ajuste.a0)) a.apparent_temperature = a.ajuste.a0;
      delete a.ajuste;
    }
    const e = a && estacionCerca(c, RADIO_OBS);
    if (a && (!e || Date.now() / 1000 - e.s.t > EDAD_OBS)) {
      const aj = ajusteRegional(c);
      if (!aj || Math.abs(aj.dT) < 0.1 || !esNumero(a.temperature_2m)) return a;
      const b = Object.assign({}, a);
      b.temperature_2m = Math.round((a.temperature_2m + aj.dT) * 10) / 10;
      if (esNumero(b.apparent_temperature)) b.apparent_temperature += aj.dT;
      b.ajuste = { id: aj.s.id, nombre: aj.s.nombre, km: Math.round(aj.km), dT: Math.round(aj.dT * 10) / 10, t0: a.temperature_2m,
        a0: esNumero(a.apparent_temperature) ? a.apparent_temperature : null };
      return b;
    }
    if (!e || Date.now() / 1000 - e.s.t > EDAD_OBS) return a;
    const s = e.s, b = Object.assign({}, a), dT = esNumero(a.temperature_2m) ? s.temp - a.temperature_2m : 0;
    b.temperature_2m = s.temp;
    if (esNumero(b.apparent_temperature)) b.apparent_temperature += dT;      // la sensación se corre igual que la temperatura
    if (esNumero(s.hum)) b.relative_humidity_2m = Math.round(s.hum);
    if (esNumero(s.viento)) b.wind_speed_10m = Math.round(s.viento);
    if (esNumero(s.dir)) b.wind_direction_10m = s.dir;
    if (esNumero(s.pres)) b.pressure_msl = s.pres;
    // Tiempo presente informado por el aeropuerto (se ignoran "VC" = en las cercanías y "RE" = reciente)
    const tk = s.wx.split(/\s+/).filter(x => x && !x.startsWith('VC') && !x.startsWith('RE'));
    if (tk.some(x => x.includes('TS'))) b.weather_code = 95;
    else if (!CODIGOS_LLUVIA.includes(a.weather_code) && tk.some(x => x.includes('RA') || x.includes('DZ'))) b.weather_code = tk.some(x => x.includes('RA')) ? 61 : 51;
    else if (![45, 48].includes(a.weather_code) && tk.some(x => x.includes('FG'))) b.weather_code = 45;
    b.obs = { id: s.id, nombre: s.nombre, km: Math.round(e.km), t: s.t };
    return b;
  }
  // En el pronóstico detallado, la diferencia de hoy se va apagando en las horas siguientes (el modelo "parte" de lo medido)
  function conObservacionDetalle(c, d) {
    const antes = d.current && d.current.temperature_2m;
    d.current = conObservacion(c, d.current);
    if (!d.current || !(d.current.obs || d.current.ajuste) || !esNumero(antes)) return;
    const dT = d.current.temperature_2m - antes, i0 = horaInicio(d), T = d.hourly.temperature_2m;
    for (let k = 0; k < 12 && i0 + k < T.length; k++) if (esNumero(T[i0 + k])) T[i0 + k] += dT * Math.exp(-k / 4);
  }

  // Temperatura que el modelo calculaba para la hora de cada observación -> diferencia (modelo − medido)
  async function compararModelo(lista) {
    if (!lista.length) return;
    const url = `${OM.clima}?latitude=${lista.map(s => s.lat).join(',')}&longitude=${lista.map(s => s.lon).join(',')}` +
      `&hourly=temperature_2m&past_days=1&forecast_days=1&timezone=GMT`;
    const json = await pedirClima(url, 10000, 0);
    (Array.isArray(json) ? json : [json]).forEach((d, i) => {
      const s = lista[i], H = d && d.hourly;
      if (!s || !H || !Array.isArray(H.time) || !Array.isArray(H.temperature_2m)) return;
      const hora = new Date(Math.round(s.t / 3600) * 3600 * 1000).toISOString().slice(0, 13);   // "AAAA-MM-DDTHH" (UTC)
      const k = H.time.findIndex(t => String(t).slice(0, 13) === hora);
      if (k >= 0 && esNumero(H.temperature_2m[k])) { s.modelo = H.temperature_2m[k]; s.dif = s.modelo - s.temp; }
    });
  }
  async function cargarObservaciones() {
    try {
      const lista = leerEstaciones(await pedir(URL_METAR, 9000, 0));
      if (!lista.length) return;
      estaciones = lista;
      await compararModelo(lista);
    } catch (e) { /* sin observaciones: se sigue con el modelo */ }
  }

  const difTxt = x => (x >= 0 ? '+' : '−') + Math.abs(usaF ? x * 1.8 : x).toFixed(1).replace('.', ',') + '°' + UT();
  const haceTxt = t => { const m = Math.max(0, Math.round((Date.now() / 1000 - t) / 60)); return m < 90 ? m + ' min' : Math.round(m / 60) + ' h'; };
  function htmlObs(c, a) {
    const e = estacionCerca(c, RADIO_REF);
    if (!e) return '';
    const s = e.s, km = Math.round(e.km), lugar = `aeropuerto de ${escObs(s.nombre)} (${escObs(s.id)})`;
    const usada = !!(a && a.obs && a.obs.id === s.id);
    let txt = usada
      ? `${icono('dato')}<b>Dato medido</b> (temperatura, humedad, viento y presión) en el ${lugar}, a ${km} km, hace ${haceTxt(s.t)}: ${grados(s.temp)}${UT()}.`
      : `${icono('dato')}<b>Referencia real:</b> el ${lugar}, a ${km} km, midió ${grados(s.temp)}${UT()} hace ${haceTxt(s.t)}.`;
    if (esNumero(s.dif)) txt += usada ? ` El modelo calculaba ${grados(s.modelo)}${UT()} (${difTxt(s.dif)}).` : ` En ese punto el modelo calculaba ${grados(s.modelo)}${UT()} (${difTxt(s.dif)}).`;
    if (a && a.ajuste && a.ajuste.id === s.id) txt += ` Por eso la temperatura de esta ciudad se corrigió ${a.ajuste.dT > 0 ? '+' : ''}${String(usaF ? Math.round(a.ajuste.dT * 18) / 10 : a.ajuste.dT).replace('.', ',')}°${UT()} (más cerca del aeropuerto, más corrección).`;
    const v = estaciones.filter(x => esNumero(x.dif));
    if (v.length >= 3) {
      const err = promedio(v.map(x => Math.abs(x.dif))), sesgo = promedio(v.map(x => x.dif));
      txt += `<br>Hoy, en ${v.length} aeropuertos del país, el modelo se desvía en promedio ${(usaF ? err * 1.8 : err).toFixed(1).replace('.', ',')}°${UT()} (sesgo ${difTxt(sesgo)}).`;
    }
    return `<div class="verif">${txt}</div>`;
  }
