/* Clima PY — Paisaje animado de la portada (río, colinas, palmeras, clima, Navidad), cielo de fondo de toda la pantalla, fuegos artificiales y calidad automática.
 * Parte del código de la app, dividido por temas en js/01…12 (se cargan en orden desde index.html y comparten
 * las mismas variables). Usa GEO, definido en js/geo.js. */
'use strict';

  // ============ PAISAJE ANIMADO (el cuadro de arriba) ============
  // Un paisaje del río con colinas y palmeras que cambia con el clima de la ciudad elegida y con la hora. Todo se dibuja aquí mismo.
  const ec = $('escenaCv'), ex = ec.getContext('2d');
  let eW = 0, eH = 0, eD = 1, eClave = '', eFirma = '', eNubes = [], eAves = [], eLuci = [], eEstr = [], eGotas = [], eGranizo = [], eHojas = [], ePetalos = [], eOndas = [], eNiebla = [], eRayo = null, eFugaz = null;
  let eTexNiebla = null, eSprLuci = null, eSombra = null, ultRayoT = -1, reGolpe = 0;
  let eSprGuir = null, eNuevo = { t: -1e9, si: false }, eLuces = [], eViaL = null, eCharcos = [], eMoj = -1, eFoto = null, eFundido = 0, eEtq = [], eEtqSucio = true;        // fundido entre escenas · zonas ocupadas por las etiquetas
  const vAst = { ok: false, sx: 0, sy: 0, so: 0, mx: 0, my: 0, mf: 0 };   // sol y luna suavizados (no saltan al cambiar de momento del día)
  // Paralaje: el puntero sobre el cuadro (o la inclinación del celular, donde el navegador la da sin pedir permiso) corre un poco
  // cada capa según su distancia: lo lejano casi nada, las palmeras y la orilla lo que más. Nunca con movimiento reducido.
  const par = { x: 0, y: 0, tx: 0, ty: 0, b0: null, g0: null };
  if (!REDUCIDO) {
    const sec = $('escena');
    if (sec) {
      sec.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = sec.getBoundingClientRect(); if (!r.width) return; par.tx = limitar((e.clientX - r.left) / r.width * 2 - 1, -1, 1); par.ty = limitar((e.clientY - r.top) / r.height * 2 - 1, -1, 1); }, { passive: true });
      sec.addEventListener('pointerleave', () => { par.tx = par.ty = 0; }, { passive: true });
    }
    // deviceorientation: Android lo da sin pedir nada; iOS exige pedir permiso y entonces simplemente no llega (no se pide).
    // Se mide respecto de cómo se sostiene el celular (la referencia se acomoda despacio), así no queda torcido.
    addEventListener('deviceorientation', e => {
      if (e.beta == null || e.gamma == null) return;
      const ang = (screen.orientation && screen.orientation.angle) || 0, de = ang % 180 ? [e.beta, e.gamma] : [e.gamma, e.beta];
      const gx = ang === 90 || ang === 180 ? -de[0] : de[0], by = ang === 180 || ang === 270 ? -de[1] : de[1];
      if (par.g0 === null) { par.g0 = gx; par.b0 = by; }
      par.g0 += (gx - par.g0) * 0.01; par.b0 += (by - par.b0) * 0.01;
      par.tx = limitar((gx - par.g0) / 18, -1, 1); par.ty = limitar((by - par.b0) / 18, -1, 1);
    }, { passive: true });
  }
  const hexA = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const mezcla = (a, b, k) => { const x = hexA(a), y = hexA(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  // colores de la tierra: [colinas lejanas, colinas cercanas, orilla, palmeras]
  const TIERRA = { claro: ['#6aa88c', '#418c5a', '#2b6b40', '#1b3f2c'], nublado: ['#7e9a94', '#58786a', '#3e5a4e', '#25382f'], lluvia: ['#5f7a78', '#46625a', '#31483f', '#1c2b25'],
    tormenta: ['#2f3a58', '#222c47', '#171f35', '#0d1322'], niebla: ['#a3b2ae', '#8a9d96', '#6f847b', '#4c5e55'], dorado: ['#a5646a', '#6e4a58', '#40304a', '#1e1830'], amanecer: ['#b58ca0', '#7d6f86', '#4f4a66', '#2a2840'], noche: ['#17234a', '#101b3a', '#0b1530', '#050b1c'] };
  const estadoEscena = () => amb.tipo === 'tormenta' ? 'tormenta' : amb.tipo === 'niebla' ? 'niebla' : amb.dorado ? (amb.fase === 'amanecer' ? 'amanecer' : 'dorado') : amb.fase === 'noche' ? 'noche' : amb.tipo === 'lluvia' ? 'lluvia' : amb.tipo === 'nublado' ? 'nublado' : 'claro';
  // Paleta del cielo que corresponde AHORA (hacia ella se mezclan los colores poco a poco)
  function paletaObjetivo() {
    const t = amb.tipo;
    if (t === 'tormenta') return PAL.tormenta;
    const d = PAL[t + '_d'], n = PAL[t + '_n'];
    if (amb.fase === 'noche') return n;
    if (amb.fase === 'dia') return d;
    if (t === 'despejado' || t === 'parcial') return amb.fase === 'amanecer' ? PAL.amanecer : PAL.dorado;
    return n.map((c, i) => mezcla(c, d[i], 0.5));          // cielo cubierto al amanecer/atardecer: a medio camino entre día y noche
  }

  // ---- Lo que piden las preferencias (prefsAnim) ----
  // Cantidad de partículas = base × intensidad × nivel de calidad (redondeado a cuartos para no rearmar la escena a cada rato).
  const nivelR = () => Math.round(limitar(nivelCalidad || 1, 0.25, 1) * 4) / 4;
  const multFx = () => (prefsAnim.intensidad || 1) * nivelR();
  const cant = n => Math.round(n * multFx());
  const claveFx = () => [fx ? 1 : 0, prefsAnim.intensidad, nivelR(), Object.keys(prefsAnim.efectos).map(k => prefsAnim.efectos[k] ? 1 : 0).join('')].join(',');
  const vientoVis = () => (amb.viento || 0) + (amb.tipo === 'tormenta' ? 25 : 0);   // la tormenta siempre trae ráfagas (inclinan la lluvia y mecen las palmeras)
  // las hojas, en cambio, siguen al viento real: con tormenta solo un poco más (antes una tormenta sin viento se llenaba de hojas)
  const vientoHojas = () => (amb.viento || 0) + (amb.tipo === 'tormenta' ? 6 : 0);
  const mesLapacho = () => { const m = new Date().getMonth(); return m >= 6 && m <= 8; };   // julio a septiembre: lapachos en flor
  // Edad de la luna (0 = nueva, 0,5 = llena), con la misma fórmula que el dato «Luna» del detalle
  const edadLuna = () => { const P = 29.530588853; return ((((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % P + P) % P) / P; };
  // Dibuja la luna con su fase real. En el hemisferio sur la luna creciente se ilumina por la IZQUIERDA.
  function dibujarLuna(c, x, y, r, al) {
    const f = edadLuna(), k = Math.cos(2 * Math.PI * f), lado = f < 0.5 ? -1 : 1, term = k > 0 ? lado : -lado;
    c.save(); c.globalAlpha = al * 0.16; c.fillStyle = '#c3cfee'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();   // luz cenicienta: el disco apenas se adivina
    c.globalAlpha = al; c.fillStyle = '#eef2fc'; c.beginPath();
    c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, lado < 0);
    if (term > 0) c.ellipse(x, y, r * Math.abs(k), r, 0, Math.PI / 2, -Math.PI / 2, true); else c.ellipse(x, y, r * Math.abs(k), r, 0, Math.PI / 2, Math.PI * 1.5, false);
    c.closePath(); c.fill(); c.clip();
    c.fillStyle = 'rgba(120,135,170,0.18)';                         // los "mares" de la luna
    [[-0.3, -0.25, 0.28], [0.25, 0.1, 0.22], [-0.1, 0.38, 0.16]].forEach(([dx, dy, q]) => { c.beginPath(); c.arc(x + dx * r, y + dy * r, q * r, 0, 6.283); c.fill(); });
    c.restore();
  }

  // ---- Transición suave entre momentos del día ----
  // En vez de saltar de un color a otro, cada cuadro se acerca un poco al color objetivo (unos 2 s en total).
  // Lo que se vuelve a sortear (nubes, gotas, hojas…) no salta: se funde con el último cuadro de la escena anterior (fotoFundido).
  const vEsc = { Ph: null, Th: null, cc: '255,255,255', br: '255,255,255', esc: [0.85, 0, 1, 0, 0, 0, 1, 0, 0], crudo: null };
  const aHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const aRgb = x => String(x).split(',').map(Number);
  const mezA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  function objetivosVisuales() {
    const A = amb, est = estadoEscena(), fase = A.fase, cre = fase === 'amanecer' || fase === 'atardecer', abierto = A.tipo === 'despejado' || A.tipo === 'parcial';
    const medio = cre && !A.dorado && (A.tipo === 'nublado' || A.tipo === 'lluvia');          // cielo cubierto en el crepúsculo
    let T = TIERRA[est].map(aRgbHex), cc = aRgb({ tormenta: '48,54,84', lluvia: '104,120,142', dorado: '255,196,170', amanecer: '255,205,205', noche: '120,135,178', nublado: '200,208,218' }[est] || '255,255,255');
    let cca = est === 'noche' ? 0.5 : est === 'tormenta' || est === 'lluvia' ? 0.92 : 0.85;
    if (medio) { T = T.map((c, i) => mezA(c, aRgbHex(TIERRA.noche[i]), 0.4)); cc = mezA(cc, aRgb('120,135,178'), 0.4); }
    if (A.tipo === 'niebla' && fase !== 'dia') T = T.map((c, i) => mezA(c, aRgbHex(TIERRA.noche[i]), fase === 'noche' ? 0.5 : 0.2));   // la niebla de noche no brilla
    const br = fase === 'noche' ? [170, 190, 240] : cre ? [255, 196, 130] : [255, 255, 255];
    const nb = A.tipo === 'niebla' ? (fase === 'noche' ? 0.34 : cre ? 0.46 : 0.55) : A.dorado ? 0.16 : A.tipo === 'lluvia' ? 0.2 : A.tipo === 'nublado' ? 0.07 : 0;
    const estr = abierto ? (fase === 'noche' ? 1 : cre ? 0.35 : 0) : 0;
    const aves = fase === 'noche' ? 0 : cre ? 0.8 : 1;
    const luci = fase === 'noche' ? 1 : fase === 'atardecer' ? 0.6 : fase === 'amanecer' ? 0.25 : 0;
    const luna = fase === 'noche' ? 1 : cre ? 0.55 : 0, luz = fase === 'noche' ? 0 : cre ? 0.5 : 1;
    const arco = A.tipo === 'lluvia' && A.lluvia <= 0.55 && fase === 'dia' ? 1 : 0;                       // arcoíris: lluvia débil con sol de día
    const calor = fase === 'dia' && abierto && A.temp >= 35 ? limitar((A.temp - 34) / 4, 0.4, 1) : 0;      // ondas de calor desde 35 °C
    return { P: paletaObjetivo().map(aRgbHex), T, cc, br, esc: [cca, estr, aves, luci, luna, nb, luz, arco, calor] };
  }
  function aRgbHex(h) { return hexA(h); }
  function avanzarVisual(dt, quieto) {
    const o = objetivosVisuales(), c = vEsc.crudo, k = quieto || !c ? 1 : 1 - Math.exp(-dt / 650);   // ~2 s hasta el color nuevo
    const mover = (cur, obj) => obj.map((v, i) => cur && k < 1 && cur[i] !== undefined ? (Array.isArray(v) ? mezA(cur[i], v, k) : cur[i] + (v - cur[i]) * k) : (Array.isArray(v) ? v.slice() : v));
    const n = { P: mover(c && c.P, o.P), T: mover(c && c.T, o.T), cc: mover(c && c.cc, o.cc), br: mover(c && c.br, o.br), esc: mover(c && c.esc, o.esc) };
    vEsc.crudo = n;
    vEsc.Ph = n.P.map(aHex); vEsc.Th = n.T.map(aHex);
    vEsc.cc = n.cc.map(Math.round).join(','); vEsc.br = n.br.map(Math.round).join(','); vEsc.esc = n.esc;
  }
  // Salida y puesta del sol que usan los astros: las reales o, si faltan durante una vista previa, unas típicas (6:00 y 19:00)
  function solRef() {
    if (amb.sol) return amb.sol;
    if (!amb.previa) return null;
    const h = new Date(); h.setHours(6, 0, 0, 0); return { sale: +h, pone: +h + 13 * 3600000 };
  }
  // Hora con la que se ubican el sol y la luna: la real, salvo en una vista previa de otro momento del día,
  // donde se usa una hora típica de esa fase (así no aparece el sol en una vista previa de noche).
  function horaAstros(s) {
    const t = Date.now(); if (!amb.previa) return t;
    const M = 60000, D = 86400000;
    const real = t >= s.sale - 30 * M && t <= s.sale + 45 * M ? 'amanecer' : t >= s.pone - 45 * M && t <= s.pone + 30 * M ? 'atardecer' : t >= s.sale && t < s.pone ? 'dia' : 'noche';
    if (real === amb.fase) return t;
    return { amanecer: s.sale + 40 * M, dia: s.sale + 0.72 * (s.pone - s.sale), atardecer: s.pone - 40 * M, noche: s.pone + 0.78 * (s.sale + D - s.pone) }[amb.fase] || t;
  }
  // Posición del sol y de la luna a lo largo de un arco, según la hora: el sol sale, sube, baja y se pone; la luna sale al caer la noche
  function arcoAstros() {
    const s = solRef(); if (!s) return null;
    const t = horaAstros(s), D = 86400000, fade = u => limitar(u / 0.05, 0, 1) * limitar((1 - u) / 0.05, 0, 1);
    const p = (t - s.sale) / (s.pone - s.sale);
    const ini = t >= s.pone ? s.pone : s.pone - D, fin = t >= s.pone ? s.sale + D : s.sale, q = (t - ini) / (fin - ini);
    const pos = u => { const v = limitar(u, 0, 1); return { x: 0.14 + 0.72 * v, alt: Math.sin(Math.PI * v), f: fade(u) }; };
    return { sol: pos(p), luna: pos(q) };
  }
  // Decide cuándo cae un rayo (una sola vez por cuadro, lo dibuje el fondo, el paisaje o ninguno: el trueno suena igual)
  function latidoRayo(t, dt) {
    if (t === ultRayoT) return; ultRayoT = t;
    if (amb.tipo !== 'tormenta') { destello = 0; return; }
    if (t > proxRayo) { destello = 1; eRayo = null; reGolpe = Math.random() < 0.6 ? t + 110 + Math.random() * 90 : 0; trueno(); proxRayo = t + 7000 + Math.random() * 9000; }
    else if (reGolpe && t > reGolpe) { destello = Math.max(destello, 0.8); reGolpe = 0; }     // el rayo parpadea: un segundo golpe enseguida
    else if (destello > 0.02) destello *= Math.pow(0.86, dt / 33); else destello = 0;
  }
  // Un rayo ramificado: el tronco baja zigzagueando hasta el río y de él salen ramas más finas
  function armarRayo(yFin) {
    const trazos = [];
    const rama = (x, y, dir, pasos, w, prof) => {
      const pts = [[x, y]];
      for (let i = 0; i < pasos && y < yFin; i++) {
        x += (Math.random() - 0.5) * eH * 0.09 + dir * eH * 0.035; y += eH * (0.035 + Math.random() * 0.04); pts.push([x, y]);
        if (prof < 2 && i > 0 && Math.random() < (prof ? 0.18 : 0.3)) rama(x, y, (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random()), Math.round(pasos * 0.35), w * 0.55, prof + 1);
      }
      trazos.push({ pts, w });
    };
    rama(eW * (0.18 + Math.random() * 0.64), eH * 0.08, (Math.random() - 0.5) * 0.4, 40, 2.2, 0);
    return trazos;
  }
  // Altura de las colinas cercanas en x (la misma curva que dibuja colinaEsc), para apoyar los lapachos
  const altColina = x => eH * 0.65 - eH * 0.07 * eAmp * (Math.sin(x / eW * 6.283 * 3 + 2.1) * 0.6 + Math.sin(x / eW * 6.283 * 7 + 2.1 * 2.3) * 0.4);
  const LAPACHOS = [[0.36, '#e0569d'], [0.555, '#f2c230'], [0.64, '#d9649f']];       // lapacho rosado, amarillo y rosado
  function texturaNiebla() {                                     // una tira de niebla que empalma consigo misma (se dibuja una vez)
    const c = document.createElement('canvas'), W = 512, H = 128, g = c.getContext('2d'); c.width = W; c.height = H;
    for (let i = 0; i < 30; i++) {
      const x = Math.random() * W, y = 44 + Math.random() * 40, r = 18 + Math.random() * 26, a = 0.18 + Math.random() * 0.22;
      for (const dx of [-W, 0, W]) { const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); gr.addColorStop(0, `rgba(232,238,244,${a})`); gr.addColorStop(1, 'rgba(232,238,244,0)'); g.fillStyle = gr; g.fillRect(x + dx - r, y - r, r * 2, r * 2); }
    }
    return c;
  }
  function spriteLuci() {                                        // el brillo de una luciérnaga, dibujado una vez y reutilizado
    const c = document.createElement('canvas'); c.width = c.height = 36; const g = c.getContext('2d'), gr = g.createRadialGradient(18, 18, 0, 18, 18, 18);
    gr.addColorStop(0, 'rgba(230,255,120,1)'); gr.addColorStop(0.25, 'rgba(230,255,120,0.55)'); gr.addColorStop(1, 'rgba(230,255,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 36, 36);
    return c;
  }

  // Fundido entre escenas: se guarda el último cuadro y se lo dibuja encima, cada vez más transparente, durante ~1,4 s
  function fotoFundido() {
    if (!eFoto) eFoto = document.createElement('canvas');
    if (eFoto.width !== ec.width || eFoto.height !== ec.height) { eFoto.width = ec.width; eFoto.height = ec.height; }
    const g = eFoto.getContext('2d'); g.clearRect(0, 0, eFoto.width, eFoto.height); g.drawImage(ec, 0, 0); eFundido = 1;
  }
  // Rectángulos (en px del cuadro) que tapan las etiquetas: el sol, la luna y la estrella se corren hacia abajo para no quedar debajo.
  // Se miden solo cuando cambian (texto nuevo, tamaño o fuente), nunca en cada cuadro.
  const vigiaEtq = 'ResizeObserver' in window ? new ResizeObserver(() => { eEtqSucio = true; }) : null;
  function zonasEtq() {
    if (!eEtqSucio) return eEtq;
    eEtqSucio = false; eEtq = [];
    const r0 = ec.getBoundingClientRect(), caja = $('escenaEtq');
    if (caja && r0.width) for (const e of caja.children) { const r = e.getBoundingClientRect(); if (r.width) eEtq.push([r.left - r0.left - 4, r.top - r0.top - 4, r.right - r0.left + 4, r.bottom - r0.top + 4]); }
    return eEtq;
  }
  function libreDeEtq(x, y, r) {                                  // la altura más alta, desde y hacia abajo, en la que un disco de radio r no toca ninguna etiqueta
    for (const [a, b, c, d] of zonasEtq()) if (x + r > a && x - r < c && y + r > b && y - r < d) y = d + r;
    return y;
  }
  // Vía Láctea: un arco de luz lechosa con una franja de polvo oscuro, dibujado una vez por tamaño (a baja resolución y luego
  // ampliado: así queda difuso) con estrellitas finas encima. Al pintar solo se copia.
  function texturaViaLactea(w, h) {
    const lw = Math.ceil(w / 4), lh = Math.ceil(h / 4), lo = document.createElement('canvas'); lo.width = lw; lo.height = lh;
    const g = lo.getContext('2d'), pto = u => { const v = 1 - u; return [lw * (-0.05 * v * v + 2 * 0.5 * u * v + 1.05 * u * u), lh * (0.95 * v * v + 2 * 0.02 * u * v + 0.6 * u * u)]; };
    for (let i = 0; i < 160; i++) {
      const u = Math.random(), [x, y] = pto(u), d = (Math.random() + Math.random() - 1) * lh * 0.16, r = lh * (0.06 + Math.random() * 0.12);
      const gr = g.createRadialGradient(x, y + d, 0, x, y + d, r); gr.addColorStop(0, `rgba(205,212,255,${0.05 + Math.random() * 0.06})`); gr.addColorStop(1, 'rgba(205,212,255,0)');
      g.fillStyle = gr; g.fillRect(x - r, y + d - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = 'destination-out';                 // la franja de polvo que parte la Vía Láctea
    for (let i = 0; i < 50; i++) {
      const u = 0.15 + Math.random() * 0.7, [x, y] = pto(u), r = lh * (0.03 + Math.random() * 0.05);
      const gr = g.createRadialGradient(x, y + lh * 0.02, 0, x, y + lh * 0.02, r); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y + lh * 0.02 - r, r * 2, r * 2);
    }
    const c = document.createElement('canvas'); c.width = Math.ceil(w * eD); c.height = Math.ceil(h * eD);
    const f = c.getContext('2d'); f.drawImage(lo, 0, 0, c.width, c.height);
    f.fillStyle = 'rgba(235,240,255,0.55)';
    for (let i = 0; i < 260; i++) { const [x, y] = pto(Math.random()), d = (Math.random() + Math.random() - 1) * lh * 0.13; f.fillRect(x * 4 * eD, (y + d) * 4 * eD, eD * 0.7, eD * 0.7); }
    return c;
  }
  // ¿Llovió hace poco? 1 si llovió la hora anterior, 0,67 hace dos, 0,33 hace tres; 0 si no (con el pronóstico por horas del detalle)
  function charcosRecientes(d) {
    const h = d && d.hourly; if (!h || !Array.isArray(h.time) || !Array.isArray(h.weather_code)) return 0;
    const ahora = horaAsuncion(), i = h.time.findIndex(x => String(x).startsWith(ahora)); if (i < 1) return 0;
    for (let j = 1; j <= 3 && i - j >= 0; j++) { const c = h.weather_code[i - j]; if ((c >= 51 && c <= 82) || c >= 95) return 1 - (j - 1) / 3; }
    return 0;
  }
  function armarEscena() {
    const A = amb, simple = !prefsAnim.paisaje || !fx, part = g => !simple && efectoActivo(g), yAgua = eH * 0.74;
    const grandes = A.tipo === 'nublado' || A.tipo === 'lluvia' || A.tipo === 'tormenta', abierto = A.tipo === 'despejado' || A.tipo === 'parcial';
    const nN = { despejado: 2, parcial: 4, nublado: 6, niebla: 0, lluvia: 7, tormenta: 7 }[A.tipo];
    // las nubes dicen qué clima hace: su cantidad varía menos que la de las demás partículas
    // en 3 capas (z): lejanas (chicas, bajas, lentas y desvaídas), medias y cercanas (grandes, altas y más rápidas)
    for (const k of [...ePre.keys()]) if (k.startsWith('nube')) ePre.delete(k);   // las nubes nuevas traen otros tamaños
    eNubes = efectoActivo('nubes') ? Array.from({ length: Math.round(nN * limitar(multFx(), 0.7, 1.3)) }, (_, i) => {
      const z = (i + 1) % 3, y = grandes ? [0.2, 0.08, 0.02][z] + Math.random() * [0.12, 0.18, 0.16][z] : [0.27, 0.1, 0.05][z] + Math.random() * [0.12, 0.25, 0.2][z];
      return { x: Math.random() * eW, y: eH * y, r: eH * (0.06 + Math.random() * 0.06) * (grandes ? 1.6 : 1) * [0.6, 0.95, 1.2][z], v: (0.008 + Math.random() * 0.014) * [0.45, 1, 1.6][z], z };
    }).sort((a, b) => a.z - b.z) : [];
    eAves = part('fauna') && A.tipo !== 'lluvia' && A.tipo !== 'tormenta' && A.tipo !== 'niebla' ? Array.from({ length: Math.max(1, cant(4)) }, () => ({ x: Math.random() * eW, y: eH * (0.12 + Math.random() * 0.25), v: 0.03 + Math.random() * 0.03, f: Math.random() * 6.28, s: eH * (0.025 + Math.random() * 0.02) })) : [];
    eLuci = part('fauna') && A.lluvia === 0 && A.tipo !== 'niebla' ? Array.from({ length: cant(16) }, () => ({ x: Math.random() * eW, y: eH * (0.55 + Math.random() * 0.4), f: Math.random() * 6.28, v: 0.0004 + Math.random() * 0.0006 })) : [];
    eViaL = part('estrellas') && abierto ? texturaViaLactea(eW, eH * 0.62) : null;
    // luces de una ciudad lejana sobre la colina, junto al agua (en 3 grupos), solo se ven al anochecer y de noche
    eLuces = [];
    for (let i = 0, n = Math.max(10, cant(28)); i < n; i++) {
      const cx0 = [0.36, 0.5, 0.63][i % 3], x = eW * (cx0 + (Math.random() + Math.random() - 1) * 0.07), techo = altColina(x) + 2;
      if (techo > yAgua - 3) continue;
      eLuces.push({ x, y: Math.max(techo, yAgua - 2 - Math.random() * eH * 0.04), r: 0.6 + Math.random() * 0.7, c: Math.random() < 0.8 ? 0 : 1, k: i % 3 });
    }
    eEstr = part('estrellas') && abierto ? Array.from({ length: cant(45) }, () => ({ x: Math.random() * eW, y: Math.random() * eH * 0.5, r: 0.4 + Math.random() * 1.1 })) : [];
    // gotas en dos planos: lejanas (cortas, lentas, tenues) y cercanas (largas y más claras)
    eGotas = part('lluvia') ? Array.from({ length: cant(A.lluvia * 70 * (A.granizo ? 0.6 : 1)) }, () => { const z = Math.random() < 0.55 ? 0 : 1; return { x: Math.random() * eW, y: Math.random() * eH, l: eH * (0.05 + Math.random() * 0.05) * (z ? 1.15 : 0.6), v: (0.6 + Math.random() * 0.5) * (z ? 1.1 : 0.75), z }; }) : [];
    // charcos en las orillas (durante la lluvia y un rato después): posiciones fijas dentro de la tierra
    eCharcos = efectoActivo('lluvia') ? [[0.04, 0.9, 1], [0.12, 0.95, 0.8], [0.09, 0.84, 0.6], [0.95, 0.88, 0.9], [0.87, 0.95, 0.75]].map(([x, y, k]) => ({ x: eW * x, y: eH * y, rx: Math.min(eW * 0.035, eH * 0.28) * k, ry: eH * 0.017 * (0.7 + k * 0.4) })) : [];
    const nuevoGranizo = g => Object.assign(g, { x: Math.random() * eW, y: -Math.random() * eH * 0.4, vy: 0.3 + Math.random() * 0.2, vx: vientoVis() / 900, r: 1 + Math.random() * 1.3, suelo: yAgua + 3 + Math.random() * (eH - yAgua - 6), reb: 0 });
    eGranizo = part('lluvia') && A.granizo ? Array.from({ length: cant(34) }, () => { const g = nuevoGranizo({ nuevo: nuevoGranizo }); g.y = Math.random() * eH * 0.7; return g; }) : [];
    eHojas = part('viento') ? Array.from({ length: cant(limitar((vientoHojas() - 12) / 25, 0, 1) * 18) }, () => ({ x: Math.random() * eW, y: eH * (0.35 + Math.random() * 0.6), v: 0.6 + Math.random() * 0.7, f: Math.random() * 6.28, a: Math.random() * 6.28, g: (Math.random() - 0.5) * 0.02, l: 1.6 + Math.random() * 1.8 })) : [];
    // flores que caen del lapacho de la orilla: siempre unas pocas, más de julio a septiembre (plena floración)
    ePetalos = part('especiales') ? Array.from({ length: cant(mesLapacho() ? 16 : 6) }, () => ({ x: 0, y: -1, v: 0.5 + Math.random() * 0.5, f: Math.random() * 6.28 })) : [];
    if (!eTexNiebla) eTexNiebla = texturaNiebla();
    const tw = Math.max(eW * 0.7, eH * 3);
    // cada capa de niebla se escala UNA vez a su tamaño final: al pintarla solo se copia (mucho más barato que estirarla en cada cuadro)
    eNiebla = efectoActivo('niebla') && (A.tipo === 'niebla' || A.tipo === 'lluvia' || A.tipo === 'nublado' || abierto) ? Array.from({ length: 3 }, (_, i) => {
      const h = eH * (0.3 + i * 0.08), c = document.createElement('canvas'); c.width = Math.ceil(tw * eD); c.height = Math.ceil(h * eD);
      c.getContext('2d').drawImage(eTexNiebla, 0, 0, c.width, c.height);
      return { x: Math.random() * tw, y: eH * (0.44 + i * 0.14), h, tw, c, v: 0.005 + i * 0.006, a: 0.55 + i * 0.22 };
    }) : [];
    eOndas = []; eFugaz = null; eRayo = null;
    if (!eSprLuci) eSprLuci = spriteLuci();
    eSombra = ex.createLinearGradient(0, 0, 0, eH * 0.4); eSombra.addColorStop(0, 'rgba(0,0,0,0.28)'); eSombra.addColorStop(1, 'rgba(0,0,0,0)');
  }
  const BOLITAS = [[0, 0, 1], [-0.9, 0.2, 0.7], [0.9, 0.15, 0.75], [-0.4, -0.45, 0.65], [0.45, -0.4, 0.6], [1.5, 0.3, 0.5], [-1.5, 0.3, 0.5]];
  // Una nube suave: bolitas fundidas con el borde apenas difuso; arriba la luz del cielo, abajo la panza en sombra, y cada bolita
  // con su brillo. Se dibuja una vez por nube y por color (los colores cambian despacio con la hora y el clima).
  function nubeSuave(r, z, cc, panza, forzar) {
    const R0 = Math.max(4, Math.round(r)), w = R0 * 4.6, h = R0 * 2.7;
    return pre('nube' + z + '_' + R0, [cc, panza].join(), w, h, forzar, g => {
      const cx = R0 * 2.3, cy = R0 * 1.35, luz = mezA(aRgb(cc), [255, 255, 255], z ? 0.3 : 0.1).map(Math.round).join(','), sombra = z ? mezA(aRgb(cc), aRgb(panza), 0.8).map(Math.round).join(',') : cc;
      g.filter = `blur(${Math.max(0.6, R0 * 0.05)}px)`;
      const gr = g.createLinearGradient(0, cy - R0 * 1.1, 0, cy + R0 * 0.9); gr.addColorStop(0, `rgb(${luz})`); gr.addColorStop(0.55, `rgb(${cc})`); gr.addColorStop(1, `rgb(${sombra})`);
      g.fillStyle = gr; g.beginPath();
      for (const [dx, dy, k] of BOLITAS) { g.moveTo(cx + dx * R0 + R0 * k, cy + dy * R0); g.arc(cx + dx * R0, cy + dy * R0, R0 * k, 0, 6.283); }
      g.fill(); g.filter = 'none';
      if (z) {                                                      // brillo de cada bolita, arriba a la izquierda
        g.globalCompositeOperation = 'source-atop';
        for (const [dx, dy, k] of BOLITAS) {
          const x = cx + (dx - 0.25 * k) * R0, y = cy + (dy - 0.35 * k) * R0, rb = R0 * k * 0.9, gb = g.createRadialGradient(x, y, 0, x, y, rb);
          gb.addColorStop(0, 'rgba(255,255,255,0.28)'); gb.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gb; g.fillRect(x - rb, y - rb, rb * 2, rb * 2);
        }
        g.globalCompositeOperation = 'source-over';
      }
    });
  }
  function nubeRuta(x, y, r) {                                     // una nube: varias bolitas que se funden en una sola forma (se suma al trazo abierto)
    for (const [dx, dy, k] of BOLITAS) { ex.moveTo(x + dx * r + r * k, y + dy * r); ex.arc(x + dx * r, y + dy * r, r * k, 0, 6.283); }
  }
  // ---- Piezas del paisaje dibujadas de antemano (con detalle) y reutilizadas en cada cuadro ----
  // Colinas con monte, orillas con pasto y camino, copa de las palmeras y el lapacho: cada una se dibuja UNA vez en un lienzo aparte
  // y en cada cuadro solo se copia (barato aunque tenga miles de trazos). Se rehace si cambian sus colores o el tamaño; mientras los
  // colores se funden (cambio de hora o de clima, unos segundos) se rehace como mucho 4 veces por segundo.
  const ePre = new Map();
  // Lienzos perdidos: si Android libera la memoria gráfica (por ejemplo, con la app un rato en segundo plano), los lienzos quedan
  // en blanco. Los dibujos guardados (cerros, palmeras, el rancho, el lapacho…) desaparecían del paisaje y el cielo podía mostrar
  // restos de otra imagen (una luna enorme cortada). Cuando el navegador avisa que rehízo un lienzo (`contextrestored`), o al volver
  // a la app después de un rato, se descarta todo lo guardado y se vuelve a dibujar.
  let lienzosRehacer = false, ocultaDesde = 0;
  const vigilarLienzo = c => { c.addEventListener('contextrestored', () => { lienzosRehacer = true; }); return c; };
  function rehacerLienzos() {
    lienzosRehacer = false;
    ePre.clear(); eSprGuir = null; eSprLuci = null; eTexNiebla = null; eFoto = null; eFundido = 0;
    ePesGeo = ''; eBasGeo = ''; for (const k in eHitoGeo) delete eHitoGeo[k];
    eW = 0; eClave = '';                                           // el paisaje vuelve a dimensionar su lienzo (eso lo limpia) y rearma nubes, niebla y Vía Láctea
    ajustarCielo();                                                // y el cielo también
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ocultaDesde = Date.now();
    else if (ocultaDesde && Date.now() - ocultaDesde > 30000) lienzosRehacer = true;   // más de 30 s afuera: puede haber perdido la memoria gráfica
  });
  vigilarLienzo(ec); vigilarLienzo(cv);
  function pre(nombre, clave, w, h, forzar, dibujar) {
    const e = ePre.get(nombre), ahora = performance.now(), W = Math.ceil(w * eD), H = Math.ceil(h * eD);
    if (e && e.clave === clave && e.W === W && e.H === H) return e.c;
    if (e && !forzar && e.W === W && e.H === H && ahora - e.t < 250) return e.c;
    const c = e && e.W === W && e.H === H ? e.c : vigilarLienzo(document.createElement('canvas'));
    if (c.width !== W) c.width = W; if (c.height !== H) c.height = H;
    const g = c.getContext('2d'); g.setTransform(eD, 0, 0, eD, 0, 0); g.clearRect(0, 0, w, h); dibujar(g);
    ePre.set(nombre, { clave, c, t: ahora, W, H });
    return c;
  }
  // números «al azar» pero siempre los mismos (así el monte, el pasto y las ramas no cambian de forma al redibujarse)
  const semilla = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const oscuro = (c, k) => mezcla(c, '#000000', k), claro = (c, k) => mezcla(c, '#ffffff', k);

  // Colina: ladera con degradé (la luz viene de arriba) cubierta de monte: copas de árboles apretadas en la cresta y en manchones
  // sobre la ladera, con pastizales entre medio. La lejana, con copas chicas y poco contraste (la bruma se las come).
  function colinaEsc(y0, amp, f1, f2, ph, color, cerca, forzar) {
    const W = eW + 32, top = Math.max(0, Math.floor(y0 - amp - eH * 0.05)), H = eH - top;
    const cresta = xc => y0 - amp * (Math.sin((xc - 16) / eW * 6.283 * f1 + ph) * 0.6 + Math.sin((xc - 16) / eW * 6.283 * f2 + ph * 2.3) * 0.4) - top;
    const c = pre('colina' + f1, [color, eW, eH, Math.round(amp)].join(), W, H, forzar, g => {
      const R = semilla(f1 * 977 + 13), gr = g.createLinearGradient(0, y0 - amp - top, 0, H);
      gr.addColorStop(0, claro(color, cerca ? 0.1 : 0.05)); gr.addColorStop(0.4, color); gr.addColorStop(1, oscuro(color, cerca ? 0.22 : 0.1));
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 6) g.lineTo(x, cresta(x));
      g.lineTo(W, H); g.closePath(); g.fill();
      // pastizal: motas finas
      g.fillStyle = oscuro(color, 0.12); g.globalAlpha = 0.35; g.beginPath();
      for (let i = 0; i < W * 0.6; i++) { const x = R() * W, y = cresta(x) + R() * (H - cresta(x)); g.moveTo(x + 0.8, y); g.arc(x, y, 0.4 + R() * 0.6, 0, 6.283); }
      g.fill(); g.globalAlpha = 1;
      // monte: muchas copas chicas y apretadas (textura de bosque visto de lejos), en la cresta y en manchones sobre la ladera, con
      // pastizales entre medio. Cuatro tonos: hueco oscuro, copa, copa más clara y la luz arriba a la izquierda.
      const rr = eH * (cerca ? 0.0085 : 0.0055), copas = [];
      const bosque = x => Math.sin(x * 0.017 + ph) + Math.sin(x * 0.043 + ph * 2) * 0.7 + Math.sin(x * 0.11 + ph * 5) * 0.3;
      for (let x = 0; x < W; x += rr * (0.5 + R() * 0.6)) {
        if (bosque(x) < -0.9) continue;                                                   // claros en la cresta
        for (let j = 0; j < 2; j++) { const r = rr * (0.7 + R() * 0.7); copas.push([x + R() * rr, cresta(x) + r * (0.3 + R() * 0.9) + j * rr * 1.2, r]); }
      }
      for (let i = 0; i < W * H / (rr * rr) * 0.22; i++) {           // manchones en la ladera, más grandes abajo (más cerca)
        const x = R() * W, base = cresta(x), y = base + rr + R() * (H - base) * 0.75;
        if (bosque(x) + (y - base) / H * 1.5 > 0.9 + Math.sin(y * 0.09 + x * 0.01) * 0.4) continue;
        copas.push([x, y, rr * (0.7 + R() * 0.7) * (1 + (y - base) / H * 0.8)]);
      }
      copas.sort((a, b) => a[1] - b[1]);
      const tonos = [[oscuro(color, cerca ? 0.22 : 0.1), 0.18, 0.28, 1.05], [oscuro(color, cerca ? 0.1 : 0.05), 0, 0, 0.92], [mezcla(color, '#6f8a3a', cerca ? 0.07 : 0.03), -0.15, -0.2, 0.55], [claro(color, cerca ? 0.05 : 0.025), -0.3, -0.4, 0.28]];
      for (const [col, dx, dy, k] of tonos) {
        g.fillStyle = col; g.beginPath();
        for (const [x, y, r] of copas) { const X = x + dx * r, Y = y + dy * r; g.moveTo(X + r * k, Y); g.arc(X, Y, r * k, 0, 6.283); }
        g.fill();
      }
      if (cerca) for (const [fx0, col] of LAPACHOS) {                 // lapachos lejanos en flor (rosados y uno amarillo) asomando sobre el monte
        const lum = hexA(color).reduce((m, v, i) => m + v * [0.3, 0.59, 0.11][i], 0) / 255, x = eW * fx0 + 16, y = cresta(x) + rr * 1.5, sz = eH * 0.05, flor = mezcla(col, color, limitar(0.3 + (0.35 - lum) * 1.6, 0.3, 0.75));   // de noche, más apagados
        g.strokeStyle = oscuro(color, 0.35); g.lineWidth = Math.max(1, sz * 0.07); g.lineCap = 'round'; g.beginPath();
        g.moveTo(x, y); g.lineTo(x, y - sz * 0.55); g.moveTo(x, y - sz * 0.45); g.lineTo(x - sz * 0.3, y - sz * 0.85); g.moveTo(x, y - sz * 0.5); g.lineTo(x + sz * 0.32, y - sz * 0.82); g.stroke();
        for (const [cf, dy, n, k] of [[oscuro(flor, 0.3), 0.08, 34, 1], [flor, 0, 40, 1], [claro(flor, 0.3), -0.1, 16, 0.8]]) {
          g.fillStyle = cf; g.beginPath();
          for (let i = 0; i < n; i++) { const a = Math.PI * (1.05 + R() * 0.9), d = Math.sqrt(R()), px = x + Math.cos(a) * d * sz * 0.55, py = y - sz * 0.62 + Math.sin(a) * d * sz * 0.42 + dy * sz, r = Math.max(0.6, sz * 0.05) * (0.7 + R() * 0.8) * k; g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); }
          g.fill();
        }
      }
    });
    ex.drawImage(c, -16, top, W, H);
    return { c, top };
  }

  // Orillas: pasto con matas de hojas finas (más grandes cuanto más cerca), borde mojado junto al agua y un camino de tierra colorada
  // con huellas y piedritas que baja hasta el río.
  function orillasEsc(col, kLuz, kNb, forzar) {
    const yA = eH * 0.74, top = Math.floor(yA - eH * 0.06), W = eW + 24, H = eH - top, os = 1 - kLuz;
    const c = pre('orillas', [col, Math.round(kLuz * 20), Math.round(kNb * 20), eW, eH].join(), W, H, forzar, g => {
      const R = semilla(4711);
      g.translate(12, -top);
      const izq = new Path2D(), der = new Path2D();
      izq.moveTo(-12, eH); izq.lineTo(-12, yA - eH * 0.05); izq.lineTo(0, yA - eH * 0.05); izq.quadraticCurveTo(eW * 0.2, yA - eH * 0.02, eW * 0.3, eH); izq.closePath();
      der.moveTo(eW + 12, eH); der.lineTo(eW + 12, yA - eH * 0.04); der.lineTo(eW, yA - eH * 0.04); der.quadraticCurveTo(eW * 0.84, yA - eH * 0.01, eW * 0.72, eH); der.closePath();
      const gr = g.createLinearGradient(0, yA - eH * 0.05, 0, eH); gr.addColorStop(0, claro(col, 0.08)); gr.addColorStop(0.5, col); gr.addColorStop(1, oscuro(col, 0.25));
      g.fillStyle = gr; g.fill(izq); g.fill(der);
      // borde mojado: una línea clara donde la tierra toca el agua
      g.strokeStyle = `rgba(255,255,255,${0.05 + 0.1 * kLuz})`; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(0, yA - eH * 0.05); g.quadraticCurveTo(eW * 0.2, yA - eH * 0.02, eW * 0.3, eH); g.moveTo(eW, yA - eH * 0.04); g.quadraticCurveTo(eW * 0.84, yA - eH * 0.01, eW * 0.72, eH); g.stroke();
      // camino de tierra colorada
      const tierra = mezcla(mezcla('#a9482a', col, 0.15 + os * 0.5), '#cfd6da', kNb * 0.4), cam = new Path2D();
      cam.moveTo(eW * 0.04, eH); cam.quadraticCurveTo(eW * 0.12, eH * 0.9, eW * 0.172, eH * 0.79); cam.lineTo(eW * 0.2, eH * 0.805); cam.quadraticCurveTo(eW * 0.17, eH * 0.9, eW * 0.16, eH); cam.closePath();
      const gt = g.createLinearGradient(0, eH * 0.79, 0, eH); gt.addColorStop(0, oscuro(tierra, 0.15)); gt.addColorStop(1, claro(tierra, 0.06));
      g.fillStyle = gt; g.fill(cam);
      g.save(); g.clip(cam);
      g.strokeStyle = oscuro(tierra, 0.22); g.lineWidth = 1.4; g.globalAlpha = 0.6; g.beginPath();      // huellas de las ruedas
      for (const k of [0.3, 0.7]) { g.moveTo(eW * (0.04 + 0.12 * k), eH); g.quadraticCurveTo(eW * (0.12 + 0.04 * k), eH * 0.9, eW * (0.174 + 0.024 * k), eH * 0.8); }
      g.stroke(); g.globalAlpha = 1;
      g.fillStyle = claro(tierra, 0.25); g.beginPath();                                                  // piedritas
      for (let i = 0; i < 60; i++) { const y = eH * (0.8 + R() * 0.2), x = eW * (0.04 + R() * 0.17); g.moveTo(x + 0.7, y); g.arc(x, y, 0.4 + R() * 0.6 * (y / eH), 0, 6.283); }
      g.fill(); g.restore();
      // pasto: matas de 3 a 5 hojas, en tres tonos
      const tonos = [oscuro(col, 0.3), claro(col, 0.1), mezcla(col, '#a9b85a', 0.25 * kLuz)], lineas = [new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < eW * 1.5; i++) {
        const lado = R() < 0.5, x = lado ? R() * eW * 0.3 : eW * (0.72 + R() * 0.28), y = yA - eH * 0.05 + R() * (eH - yA + eH * 0.05);
        if (!g.isPointInPath(lado ? izq : der, (x + 12) * eD, (y - top) * eD) || g.isPointInPath(cam, (x + 12) * eD, (y - top) * eD)) continue;
        const h = eH * (0.009 + 0.02 * (y - yA) / (eH - yA)) * (0.6 + R() * 0.6), n = 3 + Math.floor(R() * 3), L = lineas[Math.floor(R() * 3)];
        for (let k = 0; k < n; k++) { const a = (k / (n - 1) - 0.5) * 1.1 + (R() - 0.5) * 0.3; L.moveTo(x, y); L.quadraticCurveTo(x + Math.sin(a) * h * 0.4, y - h * 0.6, x + Math.sin(a) * h * 0.8, y - h * Math.cos(a)); }
      }
      g.lineWidth = Math.max(0.6, eH * 0.0024); g.lineCap = 'round';
      lineas.forEach((L, i) => { g.strokeStyle = tonos[i]; g.stroke(L); });
    });
    ex.drawImage(c, -12, top, W, H);
  }

  // Pindó (la palmera más común de Paraguay): hojas largas y arqueadas que se curvan hacia abajo, como las de antes, pero cada una
  // con sus folíolos a los dos lados (más largos en el medio de la hoja, colgando un poco), en tonos de sombra y de luz; en el centro
  // el cogollo y, debajo de la copa, los racimos de coquitos anaranjados. La copa se dibuja una vez aparte.
  function copaPindo(g, s, base, luz, R) {
    const w = s * 0.95, h = s * 0.7, cx = w / 2, cy = h * 0.3, hojas = [];
    for (let i = 0; i < 13; i++) {
      const ang = -Math.PI / 2 + (i - 6) * 0.42 + (R() - 0.5) * 0.18, L = s * 0.4 * (0.82 + R() * 0.22) * (Math.abs(i - 6) > 4 ? 0.9 : 1);
      hojas.push({ ang, L, z: Math.cos(ang + Math.PI / 2) * 0.4 + R() * 0.8 - (i % 2) * 0.3 });
    }
    hojas.sort((a, b) => a.z - b.z);                                 // de atrás (en sombra) a adelante (con luz)
    g.lineCap = 'round';
    // racimos de coquitos, detrás de las hojas verdes
    const seca = mezcla(base, '#8a7350', 0.45);
    for (const [dx, k] of [[-0.05, 1], [0.045, 0.85]]) {
      const x0 = cx + dx * s, y0 = cy + s * 0.04, coco = mezcla('#e0892d', base, 0.35 + (1 - k) * 0.1);
      g.strokeStyle = oscuro(seca, 0.2); g.lineWidth = Math.max(0.6, s * 0.003); g.beginPath();
      for (let j = 0; j < 6; j++) { g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (j - 2.5) * s * 0.006, y0 + s * 0.06, x0 + (j - 2.5) * s * 0.012, y0 + s * 0.1 * k); }
      g.stroke();
      g.fillStyle = coco; g.beginPath();
      for (let j = 0; j < 22; j++) { const t = 0.4 + R() * 0.6, x = x0 + (R() - 0.5) * s * 0.07 * t, y = y0 + s * 0.1 * k * t, r = Math.max(0.6, s * 0.0065); g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.283); }
      g.fill();
    }
    hojas.forEach((o, i) => {
      const k = i / (hojas.length - 1), col = mezcla(base, luz, 0.12 + k * 0.5), osc = oscuro(col, 0.25), cl = claro(col, 0.12);
      const c1x = cx + Math.cos(o.ang) * o.L * 0.55, c1y = cy + Math.sin(o.ang) * o.L * 0.75 - o.L * 0.12;
      const ex2 = cx + Math.cos(o.ang) * o.L, ey2 = cy + Math.sin(o.ang) * o.L * 0.55 + o.L * 0.42;
      const pt = t => { const u = 1 - t; return [u * u * cx + 2 * u * t * c1x + t * t * ex2, u * u * cy + 2 * u * t * c1y + t * t * ey2]; };
      const tg = t => { const u = 1 - t; return [2 * u * (c1x - cx) + 2 * t * (ex2 - c1x), 2 * u * (c1y - cy) + 2 * t * (ey2 - c1y)]; };
      // folíolos: a los dos lados del raquis; los de abajo (sombra) primero, después los de arriba (con luz)
      for (const [lado, color, gro] of [[1, osc, 0.0042], [-1, col, 0.0045]]) {
        g.strokeStyle = color; g.lineWidth = Math.max(0.6, s * gro); g.beginPath();
        for (let t = 0.1; t < 0.99; t += 0.032) {
          const [px, py] = pt(t), [tx, ty] = tg(t), d = Math.hypot(tx, ty) || 1, ux = tx / d, uy = ty / d;
          const largo = o.L * 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.7) * (0.85 + R() * 0.3);
          const a = lado * (1.05 + (R() - 0.5) * 0.3), vx = ux * Math.cos(a) - uy * Math.sin(a), vy = ux * Math.sin(a) + uy * Math.cos(a);
          const fx = px + vx * largo + ux * largo * 0.35, fy = py + vy * largo + largo * 0.45;            // apuntan hacia la punta y cuelgan
          g.moveTo(px, py); g.quadraticCurveTo(px + vx * largo * 0.6, py + vy * largo * 0.6, fx, fy);
        }
        g.stroke();
      }
      g.strokeStyle = cl; g.lineWidth = Math.max(0.6, s * 0.006); g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(c1x, c1y, ex2, ey2); g.stroke();   // raquis
    });
    g.strokeStyle = claro(mezcla(base, luz, 0.6), 0.1); g.lineWidth = Math.max(1, s * 0.008);       // cogollo: la hoja nueva, derecha
    g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + s * 0.01, cy - s * 0.08, cx + s * 0.02, cy - s * 0.15); g.stroke();
  }
  function palmaEsc(x, y, s, t, color, v, forzar, luz) {          // pindó: tronco curvo y copa que se mece (y se inclina) con el viento
    luz = luz || color;
    const raf = 0.6 + 0.4 * Math.sin(t / 2300 + x * 0.01), lean = Math.min(0.09, v / 700) * raf;
    const bal = Math.sin(t / 1700 + x) * (0.012 + v / 600) * s, tx = x + s * 0.05 + bal + lean * s, ty = y - s;
    const P = u => { const w = 1 - u; return [w * w * x + 2 * u * w * (x + s * 0.01) + u * u * tx, w * w * y + 2 * u * w * (y - s * 0.55) + u * u * ty]; };
    const tronco = mezcla(color, mezcla(luz, '#8d8878', 0.5), 0.4), izq = [], der = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, [px, py] = P(u), [qx, qy] = P(Math.min(1, u + 0.02)), d = Math.hypot(qx - px, qy - py) || 1, nx = -(qy - py) / d, ny = (qx - px) / d;
      const r = s * (0.022 * (1 - u) + 0.014 * u + (u < 0.06 ? (0.06 - u) * 0.15 : 0)); izq.push([px + nx * r, py + ny * r]); der.push([px - nx * r, py - ny * r]);
    }
    const gT = ex.createLinearGradient(izq[0][0], 0, der[0][0], 0); gT.addColorStop(0, claro(tronco, 0.12)); gT.addColorStop(1, oscuro(tronco, 0.25));
    ex.fillStyle = gT; ex.beginPath(); ex.moveTo(...izq[0]); izq.forEach(p => ex.lineTo(...p)); for (let i = der.length - 1; i >= 0; i--) ex.lineTo(...der[i]); ex.closePath(); ex.fill();
    ex.strokeStyle = oscuro(tronco, 0.18); ex.lineWidth = Math.max(0.5, s * 0.0025); ex.globalAlpha = 0.7; ex.beginPath();   // anillos del tronco
    for (let i = 1; i < 14; i++) { ex.moveTo(...izq[i]); ex.lineTo(...der[i]); }
    ex.stroke(); ex.globalAlpha = 1;
    const nombre = 'pindo' + Math.round(s), R = semilla(Math.round(s * 7) + 3), w = s * 0.95, h = s * 0.7;
    const cv = pre(nombre, [color, luz, Math.round(s)].join(), w, h, forzar, g => { copaPindo(g, s, color, luz, R); });
    const giro = Math.min(0.45, v / 110) * raf;
    ex.save(); ex.translate(tx, ty); ex.rotate(lean * 1.5 + bal / s * 1.2 + giro * 0.35 + Math.sin(t / 900 + x) * 0.012 * (1 + v / 15));
    ex.drawImage(cv, -w / 2, -h * 0.3, w, h); ex.restore();
    return u => P(u);                                              // punto del tronco (u: 0 pie … 1 copa)
  }

  // Lapacho rosado: tronco y ramas que se abren en abanico (cada rama se divide en 2 o 3), y en la punta de cada ramita un racimo
  // de flores rosadas en tres tonos (sombra, flor y la luz del sol desde arriba a la izquierda). En flor no tiene hojas.
  function lapachoEsc(x, y, s, t, v, cTronco, cFlor, forzar, os = 0) {   // os: cuánto es de noche (0 a 1)
    const w = s * 1.25, h = s * 1.35;
    const cv = pre('lapacho', [cTronco, cFlor, Math.round(s), Math.round(os * 10)].join(), w, h, forzar, g => {
      const R = semilla(4242), puntas = [], tronco = mezcla(cTronco, '#4a3a30', 0.35 * (1 - os * 0.85));   // de noche el tronco queda en sombra
      g.strokeStyle = tronco; g.lineCap = 'round';
      const rama = (x0, y0, ang, L, ancho, n) => {
        const x1 = x0 + Math.cos(ang) * L, y1 = y0 + Math.sin(ang) * L, mx = (x0 + x1) / 2 + (R() - 0.5) * L * 0.25, my = (y0 + y1) / 2 + (R() - 0.5) * L * 0.15;
        g.lineWidth = ancho; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
        if (n <= 1) puntas.push([x1, y1, n]);                                 // flores en las ramitas de arriba y en las puntas
        if (!n) return;
        const hijos = n >= 4 ? 2 : 2 + (R() < 0.5 ? 1 : 0), abre = n === 5 ? 0.85 : n === 4 ? 0.75 : 0.9;
        for (let i = 0; i < hijos; i++) {
          let a = ang + (i / (hijos - 1) - 0.5) * abre + (R() - 0.5) * 0.3;
          a = Math.max(-Math.PI + 0.45, Math.min(-0.45, a));                 // las ramas suben y se abren: copa en cúpula ancha
          rama(x1, y1, a, L * (0.7 + R() * 0.14), ancho * 0.66, n - 1);
        }
      };
      rama(w / 2, h, -Math.PI / 2 + (R() - 0.5) * 0.08, s * 0.3, s * 0.06, 5);
      const r0 = Math.max(0.7, s * 0.009), rc = s * 0.085;
      for (const [col, dx, dy, n, k] of [[mezcla(cFlor, '#2a0818', 0.42 + os * 0.15), 0.12, 0.3, 22, 1], [cFlor, 0, 0, 26, 1], [mezcla(cFlor, os > 0.5 ? '#c9b8e8' : '#ffd6ea', 0.45 - os * 0.3), -0.25, -0.35, 12, 0.8]]) {
        g.fillStyle = col; g.beginPath();
        for (const [px, py, nv] of puntas) for (let i = 0, m = nv ? Math.round(n * 0.7) : n; i < m; i++) {
          const a = R() * 6.283, d = Math.sqrt(R()) * rc, fx = px + Math.cos(a) * d + dx * rc, fy = py + Math.sin(a) * d * 0.75 + dy * rc, r = r0 * (0.7 + R() * 0.9) * k;
          g.moveTo(fx + r, fy); g.arc(fx, fy, r, 0, 6.283);
        }
        g.fill();
      }
    });
    const bal = Math.sin(t / 2100 + x) * (0.004 + v / 1800);
    ex.save(); ex.translate(x, y); ex.rotate(bal); ex.drawImage(cv, -w / 2, -h, w, h); ex.restore();
    return { cx: x, cy: y - h * 0.72, ancho: w * 0.42, suelo: y };
  }
  // ---- Temporada (grupo «especiales») ----
  const COL_NAV = ['239,68,68', '251,191,36', '34,197,94', '96,165,250'];   // rojo, dorado, verde y azul (#ef4444 #fbbf24 #22c55e #60a5fa)
  const COL_MARIA = ['125,196,255', '255,255,255', '251,191,36', '190,226,255'];   // el 8 de diciembre: celeste, blanco y dorado
  let COL_GUIR = COL_NAV;
  // Parpadeo encadenado de las luces de Navidad: tres grupos que se atenúan por turno (~0,9 s cada uno, con transición suave);
  // ninguna se apaga del todo ni destella. `fija` (navidad-quieta, movimiento reducido o escena quieta): todas encendidas.
  function brilloFoco(j, t, fija) {
    if (fija) return 1;
    const ph = (t / 900) % 3, d = Math.abs(((ph - (j % 3) - 0.5) % 3 + 4.5) % 3 - 1.5), off = limitar(1 - d / 0.75, 0, 1);
    return 1 - 0.68 * off * off * (3 - 2 * off);
  }
  function foco(x, y, rx, ry, j, br, noche) {                      // una luz: halo de su color y bombilla
    const c = j % 4;
    if (nivelR() >= 0.75) { const h = (rx + 3.5) * 2.2; ex.globalAlpha = br * (0.35 + 0.65 * noche) * Math.min(1.3, prefsAnim.intensidad); ex.drawImage(eSprGuir[c], x - h / 2, y - h / 2, h, h); }
    ex.globalAlpha = 0.4 + 0.6 * br; ex.fillStyle = `rgb(${COL_GUIR[c]})`; ex.beginPath(); ex.ellipse(x, y, rx, ry, 0, 0, 6.283); ex.fill();
  }
  function spritesGuirnalda() { return COL_GUIR.map(c => { const k = document.createElement('canvas'); k.width = k.height = 24; const g = k.getContext('2d'), gr = g.createRadialGradient(12, 12, 0, 12, 12, 12); gr.addColorStop(0, `rgba(${c},0.9)`); gr.addColorStop(0.3, `rgba(${c},0.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, 24, 24); return k; }); }
  // Guirnalda colgada entre dos puntos (a y b: funciones de palmaEsc o del pino), con luces de parpadeo encadenado (brilloFoco).
  // Con `rosetas`, de ella cuelgan dos rosetas de ñandutí doradas que se mecen apenas (quietas si `fija`).
  function guirnalda(a, b, ua, ub, t, noche, cable, i0, fija, kLuz, rosetas) {
    const [x1, y1] = a(ua), [x2, y2] = b(ub), cx1 = (x1 + x2) / 2, cy1 = Math.max(y1, y2) + Math.abs(x2 - x1) * 0.28, n = 9;
    const punto = u => { const v = 1 - u; return [v * v * x1 + 2 * u * v * cx1 + u * u * x2, v * v * y1 + 2 * u * v * cy1 + u * u * y2]; };
    ex.strokeStyle = cable; ex.lineWidth = 0.8; ex.beginPath(); ex.moveTo(x1, y1); ex.quadraticCurveTo(cx1, cy1, x2, y2); ex.stroke();
    // rosetas de ñandutí: un hilo, un aro con rayos y un centro
    const rr = Math.max(2.6, eH * 0.02), oro = `rgba(232,196,110,${0.6 + 0.4 * kLuz})`;
    ex.strokeStyle = oro; ex.lineWidth = 0.6;
    if (rosetas) for (const [u, j] of [[0.3, 0], [0.7, 1]]) {
      const [hx, hy] = punto(u), sw = fija ? 0 : Math.sin(t / 1700 + j * 2 + i0) * 0.12, hl = eH * 0.03, rx = hx + Math.sin(sw) * (hl + rr), ry = hy + Math.cos(sw) * (hl + rr);
      ex.beginPath(); ex.moveTo(hx, hy); ex.lineTo(hx + Math.sin(sw) * hl, hy + Math.cos(sw) * hl);
      ex.moveTo(rx + rr, ry); ex.arc(rx, ry, rr, 0, 6.283); ex.moveTo(rx + rr * 0.45, ry); ex.arc(rx, ry, rr * 0.45, 0, 6.283);
      for (let k = 0; k < 10; k++) { const an = k * 0.6283 + sw; ex.moveTo(rx + Math.cos(an) * rr * 0.45, ry + Math.sin(an) * rr * 0.45); ex.lineTo(rx + Math.cos(an) * rr, ry + Math.sin(an) * rr); }
      ex.stroke(); ex.fillStyle = oro; ex.fillRect(rx - 0.7, ry - 0.7, 1.4, 1.4);
    }
    if (!eSprGuir) eSprGuir = spritesGuirnalda();
    for (let i = 1; i < n; i++) {
      const [x, y0] = punto(i / n), y = y0 + 2.2;
      ex.globalAlpha = 1; ex.fillStyle = cable; ex.fillRect(x - 0.7, y0, 1.4, 1.4);                    // portalámpara
      foco(x, y + 0.4, Math.max(1.25, eH * 0.009), Math.max(1.75, eH * 0.012), i + i0, brilloFoco(i + i0, t, fija), noche);
    }
    ex.globalAlpha = 1;
  }
  // Pino de Navidad decorado, bien llamativo (coordenadas de referencia: el pie del tronco en (80, 132), unas 100 × 110 unidades):
  // cuatro pisos de ramas con agujas, sombra, luz lateral y una capa de ramas encima con las puntas claras; cinta roja, esferas con su
  // tapita y reflejo, campanitas doradas, moños y adornitos de ñandutí; guirnaldas doradas con un destello que las recorre; 26 luces de
  // colores que titilan; estrella facetada con rayos; un resplandor cálido alrededor (más de noche), la falda roja y regalos con tapa,
  // cinta y moño al pie. El follaje y los adornos fijos se dibujan una vez aparte. Devuelve P(x, y): de la referencia a px.
  const PINO_PISOS = [[96, 134, 47], [74, 114, 40], [52, 92, 31], [30, 68, 21]];   // [arriba, abajo, medio ancho] de cada piso
  const PINO_FOCOS = (() => {                                       // luces repartidas dentro de los pisos (siempre las mismas)
    const R = semilla(777), l = [];
    for (const [arriba, abajo, hw] of PINO_PISOS) for (let q = 0; q < Math.round(hw / 6.5); q++) {
      const y = arriba + (abajo - arriba) * (0.35 + 0.6 * R()), a = hw * (y - arriba) / (abajo - arriba) * 0.85; l.push([80 + (R() * 2 - 1) * a, y]);
    }
    return l;
  })();
  function pinoNavidad(X, Y, k, t, fija, kLuz, noche) {
    const P = (x, y) => [X + (x - 80) * k, Y + (y - 132) * k], os = noche * 0.45;
    // resplandor cálido alrededor del árbol
    const [gx, gy] = P(80, 82), rg = 78 * k, gw = ex.createRadialGradient(gx, gy, 0, gx, gy, rg);
    gw.addColorStop(0, `rgba(255,205,120,${0.1 + 0.28 * noche})`); gw.addColorStop(1, 'rgba(255,205,120,0)');
    ex.fillStyle = gw; ex.fillRect(gx - rg, gy - rg, rg * 2, rg * 2);
    const kq = Math.round(k * 20) / 20, nq = Math.round(os * 10) / 10;
    const spr = pre('pino', [kq, nq].join(), 104 * kq, 118 * kq, false, g => {
      const R = semilla(2412), Q = (x, y) => [(x - 28) * kq, (y - 24) * kq];
      const gt = g.createLinearGradient(...Q(76, 0), ...Q(84, 0)); gt.addColorStop(0, mezcla('#6b4428', '#1a120c', nq)); gt.addColorStop(1, mezcla('#3a2516', '#0c0806', nq));
      g.fillStyle = gt; g.fillRect(...Q(76, 124), 8 * kq, 14 * kq);
      for (const [arriba, abajo, hw, capa] of PINO_PISOS.flatMap(p => [[...p, 0], [p[0] + (p[1] - p[0]) * 0.08, p[0] + (p[1] - p[0]) * 0.62, p[2] * 0.66, 1]])) {   // cada piso y, encima, una capa de ramas más chica y más clara (da volumen)
        const forma = new Path2D(), n = Math.round(hw / 4.5) * 2;
        forma.moveTo(...Q(80, arriba));
        forma.quadraticCurveTo(...Q(80 + hw * 0.45, (arriba + abajo) / 2), ...Q(80 + hw, abajo));
        for (let m = n; m >= 0; m--) { const x = 80 - hw + (2 * hw) * m / n; forma.lineTo(...Q(x, abajo - (m % 2 ? 4.5 : 0) + Math.abs(x - 80) / hw * 1.5)); }
        forma.quadraticCurveTo(...Q(80 - hw * 0.45, (arriba + abajo) / 2), ...Q(80, arriba)); forma.closePath();
        g.save(); g.translate(0, 3 * kq); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(forma); g.restore();            // sombra sobre el piso de abajo
        const gv = g.createLinearGradient(...Q(80 - hw, 0), ...Q(80 + hw, 0));
        gv.addColorStop(0, mezcla(capa ? '#4cc479' : '#34a862', '#0e2e24', nq)); gv.addColorStop(0.55, mezcla(capa ? '#22814c' : '#1a6e40', '#0a2218', nq)); gv.addColorStop(1, mezcla(capa ? '#0f5530' : '#0b4024', '#04120c', nq));
        g.fillStyle = gv; g.fill(forma);
        g.save(); g.clip(forma); g.strokeStyle = mezcla('#8fe3a8', '#1d4a38', nq); g.globalAlpha = 0.55; g.lineWidth = Math.max(0.6, 1.1 * kq); g.stroke(forma); g.restore(); g.globalAlpha = 1;   // puntas claras de las ramas
        g.save(); g.clip(forma); g.lineCap = 'round'; g.lineWidth = Math.max(0.6, 0.9 * kq);
        for (const [col, al] of [[mezcla('#6fd090', '#1d4a38', nq), 0.6], [mezcla('#0b3a20', '#04120c', nq), 0.6]]) {    // agujas: claras y oscuras
          g.strokeStyle = col; g.globalAlpha = al; g.beginPath();
          for (let q = 0; q < hw * (capa ? 2.5 : 4); q++) {
            const v = R(), y = arriba + (abajo - arriba) * Math.sqrt(R()), ancho = hw * (y - arriba) / (abajo - arriba), x = 80 + (v * 2 - 1) * ancho, dir = x < 80 ? -1 : 1, L = 3 + R() * 3;
            g.moveTo(...Q(x, y)); g.lineTo(...Q(x + dir * L * 0.8, y + L * 0.6));
          }
          g.stroke();
        }
        g.restore(); g.globalAlpha = 1;
      }
      // cinta roja de terciopelo que cruza cada piso, con su brillo
      g.lineCap = 'round';
      PINO_PISOS.forEach(([arriba, abajo, hw], p) => {
        const y = arriba + (abajo - arriba) * 0.42, a = hw * 0.42 * 0.9, d = p % 2 ? 1 : -1;
        for (const [col, w] of [[mezcla('#b4162f', '#2a0a12', nq), 2.4], [mezcla('#ff6b81', '#3a1520', nq), 0.8]]) {
          g.strokeStyle = col; g.lineWidth = w * kq; g.beginPath(); g.moveTo(...Q(80 - a, y + d * 2)); g.quadraticCurveTo(...Q(80, y + 6), ...Q(80 + a, y - d * 2)); g.stroke();
        }
      });
      // esferas brillantes (rojo, dorado, azul, plateado y rosa) con su reflejo y su tapita dorada
      const ESF = ['#e11d48', '#f59e0b', '#2563eb', '#e5e7eb', '#db2777'];
      PINO_PISOS.forEach(([arriba, abajo, hw], p) => {
        for (let q = 0; q < 4 + (p < 2 ? 1 : 0); q++) {
          const y = arriba + (abajo - arriba) * (0.55 + 0.35 * R()), a = hw * (y - arriba) / (abajo - arriba) * 0.8, x = 80 + (R() * 2 - 1) * a, r = (2.6 + R() * 1.2) * kq, [ox, oy] = Q(x, y);
          const col = mezcla(ESF[(p * 3 + q) % ESF.length], '#0a1020', nq * 0.8), ge = g.createRadialGradient(ox - r * 0.35, oy - r * 0.4, r * 0.1, ox, oy, r);
          ge.addColorStop(0, claro(col, 0.6)); ge.addColorStop(0.45, col); ge.addColorStop(1, oscuro(col, 0.45));
          g.fillStyle = ge; g.beginPath(); g.arc(ox, oy, r, 0, 6.283); g.fill();
          g.fillStyle = mezcla('#f4cf63', '#2a2410', nq); g.fillRect(ox - r * 0.32, oy - r - 0.9 * kq, r * 0.64, 1.1 * kq);
          g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(ox - r * 0.38, oy - r * 0.4, r * 0.22, r * 0.14, -0.6, 0, 6.283); g.fill();
        }
      });
      // campanitas doradas con su badajo
      for (const [x, y] of [[61, 110], [99, 88], [70, 70], [91, 128]]) {
        const [ox, oy] = Q(x, y), r = 3 * kq, oroC = mezcla('#f6c945', '#2a2410', nq), gb = g.createLinearGradient(ox - r, 0, ox + r, 0);
        gb.addColorStop(0, claro(oroC, 0.5)); gb.addColorStop(0.5, oroC); gb.addColorStop(1, oscuro(oroC, 0.35));
        g.fillStyle = gb; g.beginPath(); g.moveTo(ox - r * 0.45, oy - r * 0.9); g.quadraticCurveTo(ox, oy - r * 1.25, ox + r * 0.45, oy - r * 0.9);
        g.quadraticCurveTo(ox + r * 0.55, oy + r * 0.1, ox + r, oy + r * 0.45); g.lineTo(ox - r, oy + r * 0.45); g.quadraticCurveTo(ox - r * 0.55, oy + r * 0.1, ox - r * 0.45, oy - r * 0.9); g.fill();
        g.fillStyle = oscuro(oroC, 0.4); g.beginPath(); g.arc(ox, oy + r * 0.55, r * 0.22, 0, 6.283); g.fill();
      }
      // moños rojos
      for (const [x, y] of [[80, 50], [64, 96], [97, 116], [86, 78]]) {
        const [ox, oy] = Q(x, y), r = 2.6 * kq, rojo = mezcla('#dc2626', '#2a0a10', nq);
        g.fillStyle = rojo; g.beginPath();
        g.moveTo(ox, oy); g.quadraticCurveTo(ox - r * 1.6, oy - r * 1.3, ox - r * 1.3, oy + r * 0.2); g.closePath();
        g.moveTo(ox, oy); g.quadraticCurveTo(ox + r * 1.6, oy - r * 1.3, ox + r * 1.3, oy + r * 0.2); g.closePath(); g.fill();
        g.strokeStyle = rojo; g.lineWidth = 1 * kq; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox - r * 0.7, oy + r * 1.4); g.moveTo(ox, oy); g.lineTo(ox + r * 0.6, oy + r * 1.5); g.stroke();
        g.fillStyle = claro(rojo, 0.25); g.beginPath(); g.arc(ox, oy, r * 0.35, 0, 6.283); g.fill();
      }
      // adornitos de ñandutí (blanco y dorado) colgando
      g.lineWidth = Math.max(0.5, 0.45 * kq);
      for (const [x, y] of [[66, 84], [95, 104], [72, 124], [88, 62]]) {
        const [ox, oy] = Q(x, y), r = 3.6 * kq;
        g.strokeStyle = mezcla('#fff7e0', '#9a8a60', nq); g.beginPath(); g.arc(ox, oy, r, 0, 6.283); g.moveTo(ox + r * 0.4, oy); g.arc(ox, oy, r * 0.4, 0, 6.283);
        for (let m = 0; m < 12; m++) { const a = m * 0.5236; g.moveTo(ox + Math.cos(a) * r * 0.4, oy + Math.sin(a) * r * 0.4); g.lineTo(ox + Math.cos(a) * r, oy + Math.sin(a) * r); }
        g.stroke(); g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(ox, oy, r * 0.22, 0, 6.283); g.fill();
      }
      // falda del árbol: tela roja con guarda dorada (tapa el pie del tronco)
      {
        const [fx, fy] = Q(80, 134), gf = g.createRadialGradient(fx - 6 * kq, fy - 2 * kq, 0, fx, fy, 24 * kq);
        gf.addColorStop(0, mezcla('#e2354d', '#2a0a12', nq)); gf.addColorStop(1, mezcla('#8f1028', '#14050a', nq));
        g.fillStyle = gf; g.beginPath(); g.ellipse(fx, fy, 24 * kq, 4.5 * kq, 0, 0, 6.283); g.fill();
        g.strokeStyle = mezcla('#f4cf63', '#2a2410', nq); g.lineWidth = Math.max(0.6, 0.9 * kq); g.setLineDash([1.6 * kq, 1.4 * kq]); g.beginPath(); g.ellipse(fx, fy, 22 * kq, 3.6 * kq, 0, 0, Math.PI); g.stroke(); g.setLineDash([]);
      }
      // regalos al pie, en cajas con tapa y costado, cinta y moño (lunares o rayas en algunos)
      const regalo = (x, y, w, hh, col, cinta, dibujo) => {
        const c = mezcla(col, '#000000', nq * 0.6), d = w * 0.28, [a, b] = Q(x, y), W = w * kq, H = hh * kq, D = d * kq, cn = mezcla(cinta, '#1a1408', nq * 0.6);
        g.fillStyle = oscuro(c, 0.28); g.beginPath(); g.moveTo(a + W, b); g.lineTo(a + W + D, b - D * 0.6); g.lineTo(a + W + D, b + H - D * 0.6); g.lineTo(a + W, b + H); g.closePath(); g.fill();   // costado
        g.fillStyle = claro(c, 0.18); g.beginPath(); g.moveTo(a, b); g.lineTo(a + D, b - D * 0.6); g.lineTo(a + W + D, b - D * 0.6); g.lineTo(a + W, b); g.closePath(); g.fill();                // tapa
        g.fillStyle = c; g.fillRect(a, b, W, H);
        if (dibujo === 'lunares') { g.fillStyle = 'rgba(255,255,255,0.55)'; for (let m = 0; m < 6; m++) { g.beginPath(); g.arc(a + W * (0.18 + (m % 3) * 0.32), b + H * (m < 3 ? 0.28 : 0.72), Math.max(0.5, 0.7 * kq), 0, 6.283); g.fill(); } }
        if (dibujo === 'rayas') { g.save(); g.beginPath(); g.rect(a, b, W, H); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1 * kq; g.beginPath(); for (let m = -2; m < 6; m++) { g.moveTo(a + m * 3 * kq, b + H); g.lineTo(a + m * 3 * kq + H, b); } g.stroke(); g.restore(); }
        g.fillStyle = cn; g.fillRect(a + W / 2 - 0.8 * kq, b, 1.6 * kq, H);                                                                                   // cinta
        g.beginPath(); g.moveTo(a + W / 2 - 0.8 * kq, b); g.lineTo(a + W / 2 - 0.8 * kq + D, b - D * 0.6); g.lineTo(a + W / 2 + 0.8 * kq + D, b - D * 0.6); g.lineTo(a + W / 2 + 0.8 * kq, b); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(a + W, b + H * 0.45); g.lineTo(a + W + D, b + H * 0.45 - D * 0.6); g.lineTo(a + W + D, b + H * 0.45 - D * 0.6 + 1.4 * kq); g.lineTo(a + W, b + H * 0.45 + 1.4 * kq); g.closePath(); g.fill();
        const mx = a + W / 2 + D * 0.5, my = b - D * 0.3, r = Math.max(1.4, w * 0.16) * kq;                                                          // moño
        g.beginPath(); g.ellipse(mx - r * 0.75, my - r * 0.35, r * 0.85, r * 0.5, 0.5, 0, 6.283); g.ellipse(mx + r * 0.75, my - r * 0.35, r * 0.85, r * 0.5, -0.5, 0, 6.283); g.fill();
        g.fillStyle = claro(cn, 0.3); g.beginPath(); g.arc(mx, my, r * 0.32, 0, 6.283); g.fill();
      };
      regalo(86, 121, 15, 12, '#b91c1c', '#fde68a', ''); regalo(53, 124, 13, 9, '#1d4ed8', '#f8fafc', 'lunares'); regalo(101, 126, 11, 8, '#7c3aed', '#fde68a', 'rayas');
      regalo(68, 127, 10, 7, '#059669', '#fecaca', ''); regalo(40, 129, 8, 6, '#f59e0b', '#b91c1c', 'lunares');
    });
    ex.drawImage(spr, ...P(28, 24), 104 * k, 118 * k);
    // guirnaldas doradas de cuentas, con un destello que las recorre
    const curvas = PINO_PISOS.map(([arriba, abajo, hw]) => { const y = arriba + (abajo - arriba) * 0.62, a = hw * 0.62 * 0.85; return [80 - a, y - 3, 80, y + 5, 80 + a, y + 2]; });
    ex.lineCap = 'round'; ex.setLineDash([0.1, 3 * k]);
    for (const [col, w, off] of [['#fbbf24', 1.7, 0], ['#fff7d6', 1, fija ? 0 : -t / 120]]) {
      ex.strokeStyle = col; ex.lineWidth = w * k; ex.lineDashOffset = off; ex.globalAlpha = off ? 0.55 + 0.45 * noche : 1; ex.beginPath();
      for (const [a, b, c, d, e, f] of curvas) { ex.moveTo(...P(a, b)); ex.quadraticCurveTo(...P(c, d), ...P(e, f)); }
      ex.stroke();
    }
    ex.setLineDash([]); ex.lineDashOffset = 0; ex.globalAlpha = 1;
    if (!eSprGuir) eSprGuir = spritesGuirnalda();
    PINO_FOCOS.forEach(([x, y], j) => { const [px, py] = P(x, y); foco(px, py, 2.2 * k, 2.2 * k, j, brilloFoco(j, t, fija), Math.max(noche, 0.45)); });
    ex.globalAlpha = 1;
    // estrella dorada grande en la punta: brillo y rayos que giran despacio (quietos si `fija`)
    const [sx, sy] = P(80, 26), lat = fija ? 1 : 1 + 0.1 * Math.sin(t / 1600), rb = 22 * k * lat * (0.85 + 0.4 * noche);
    const gs = ex.createRadialGradient(sx, sy, 0, sx, sy, rb); gs.addColorStop(0, `rgba(253,230,138,${0.6 + 0.35 * noche})`); gs.addColorStop(1, 'rgba(253,230,138,0)');
    ex.fillStyle = gs; ex.fillRect(sx - rb, sy - rb, rb * 2, rb * 2);
    ex.save(); ex.translate(sx, sy); ex.rotate(fija ? 0 : t / 6000); ex.strokeStyle = `rgba(255,240,190,${0.35 + 0.4 * noche})`; ex.lineWidth = 0.8 * k; ex.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, L = (i % 2 ? 10 : 16) * k * lat; ex.moveTo(Math.cos(a) * 6 * k, Math.sin(a) * 6 * k); ex.lineTo(Math.cos(a) * L, Math.sin(a) * L); }
    ex.stroke(); ex.restore();
    const pe = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 4.2 : 10) * k; return [sx + Math.cos(a) * r, sy + 1.5 * k + Math.sin(a) * r]; });
    for (let i = 0; i < 10; i++) {                                  // facetas: cada punta con una mitad clara y otra dorada oscura (parece tallada)
      const [ax, ay] = pe[i], [bx, by] = pe[(i + 1) % 10];
      ex.fillStyle = i % 2 ? '#f0a92a' : '#ffe08a'; ex.beginPath(); ex.moveTo(sx, sy + 1.5 * k); ex.lineTo(ax, ay); ex.lineTo(bx, by); ex.closePath(); ex.fill();
    }
    ex.strokeStyle = '#fff3c4'; ex.lineWidth = 0.9 * k; ex.lineJoin = 'round'; ex.beginPath(); pe.forEach(([px, py], i) => ex[i ? 'lineTo' : 'moveTo'](px, py)); ex.closePath(); ex.stroke();
    ex.fillStyle = '#ffffff'; ex.globalAlpha = 0.85; ex.beginPath(); ex.arc(sx - 1.2 * k, sy, 1.3 * k, 0, 6.283); ex.fill(); ex.globalAlpha = 1;
    return P;
  }
  // Pesebre paraguayo en la loma del centro (en Navidad, salvo el 8 de diciembre, que ahí está la Basílica): un rancho de estaqueo con
  // techo de paja en hileras, sobre dos horcones con la viga atada con tiento. Adentro, la Virgen arrodillada con la cabeza inclinada
  // (manto azul con ribete y estrellitas doradas, túnica rosada con su cordón, velo blanco, las manos juntas y doce estrellas alrededor
  // de la aureola), San José de pie con su vara florida de lirios y un farol con su vela que alumbra el rancho, y echados junto a los
  // horcones el buey blanco con giba (como los de acá) y el burrito con la cruz en el lomo y su cabestro rojo, los dos con la cabeza
  // levantada hacia el pesebre de tablas con paja y su sábana. El Niño, envuelto en pañales con fajitas doradas y con su aureola,
  // se pone a la medianoche del 24, como es costumbre: antes, el pesebre está vacío.
  // Adornado como acá: flor de coco colgando con su «canoa», un ñandutí, frutas al pie (sandía, piña, mangos y bananas en un canasto),
  // una gallinita y un cántaro de cerámica de Itá, y luces en el alero. Afuera, un pastorcito con camisa de ao po'i bordada, pañuelo y
  // faja rojos, alpargatas y sombrero piri, que agarra el cayado con una mano y con la otra acaricia a su corderito, y ovejas pastando.
  // Arriba, la estrella de Belén: de noche brilla y echa un rayo de luz sobre el rancho.
  // Lo fijo se pinta una vez en un lienzo aparte (pre), en unidades de h/100 contadas desde el frente del rancho (hacia arriba,
  // negativas); en cada cuadro solo la estrella, su rayo, las luces del alero y el brillo del Niño. En el paisaje, una unidad mide más
  // o menos un píxel: las figuras se leen por la silueta y el color, y los detalles más finos (pestañas, bordados, la cruz de la
  // aureola, los bracitos del Niño) solo se dibujan cuando el pesebre se pinta en grande (`fino`); en chico ensuciarían las figuras.
  let ePesGeo = '', eNinio = { t: -1e9, si: false };
  const cablePes = v => { const s = Math.min(3.999, v * 4), k = s - Math.floor(s); return [-106 + 212 * v, -68.6 + 2.6 * Math.sin(k * Math.PI)]; };   // cable de las luces del alero
  function pesebreEsc(t, anim, kLuz, kNb, T, yAgua, xFijo, escala = 1) {   // xFijo y escala: en las ciudades con zona va a un costado, más chico
    let x = eW * 0.47; for (let q = 0.38; q <= 0.52; q += 0.005) if (altColina(eW * q) < altColina(x)) x = eW * q;
    if (xFijo) x = xFijo;
    const noche = 1 - kLuz, h = limitar(eW * 0.065, eH * 0.24, eH * 0.29) * escala, u = h / 100, base = altColina(x) + eH * 0.03;
    const U = (ux, uy) => [x + ux * u, base + uy * u], fija = !anim || document.documentElement.classList.contains('navidad-quieta');
    if (Date.now() - eNinio.t > 30000) { const f = fechaPY(); eNinio = { t: Date.now(), si: f.m === 1 || (f.m === 12 && f.d >= 25) }; }   // se mira cada 30 s
    const ninio = eNinio.si, sx = x + h * 0.55, sy = Math.max(base - h * 1.78, eH * 0.27), tw = anim ? 0.88 + 0.12 * Math.sin(t / 900) : 1;
    if (noche > 0.25) {                                             // rayo de la estrella sobre el techo
      const k = (noche - 0.25) / 0.75, [ax, ay] = U(0, -112), gr = ex.createLinearGradient(sx, sy, ax, ay);
      gr.addColorStop(0, `rgba(255,240,200,${0.24 * k})`); gr.addColorStop(1, 'rgba(255,240,200,0.03)');
      ex.fillStyle = gr; ex.beginPath(); ex.moveTo(sx - h * 0.025, sy); ex.lineTo(...U(-36, -96)); ex.lineTo(...U(30, -96)); ex.lineTo(sx + h * 0.025, sy); ex.closePath(); ex.fill();
    }
    const x0 = Math.floor(x - h * 1.75), y0 = Math.floor(base - h * 1.42), an = Math.ceil(h * 3.5), al = Math.ceil(Math.max(yAgua + 4, base + h * 0.6) - y0);
    const geo = [x0, y0, an, al, eD].join('x'), clave = [geo, Math.round(noche * 20), Math.round(kNb * 10), T[1], ninio ? 1 : 0].join('|');
    ex.drawImage(pre('pesebre', clave, an, al, geo !== ePesGeo, g => { g.translate(-x0, -y0); armarPesebre(g, x, base, h, noche, kNb, T, yAgua, ninio); }), x0, y0, an, al);
    ePesGeo = geo;
    if (ninio && noche > 0.1) {                                     // el Niño ilumina el pesebre
      const [nx, ny] = U(3, -18), r = h * 0.34 * (anim ? 0.92 + 0.08 * Math.sin(t / 1300) : 1), gn = ex.createRadialGradient(nx, ny, 0, nx, ny, r);
      gn.addColorStop(0, `rgba(255,236,180,${0.3 * noche})`); gn.addColorStop(1, 'rgba(255,236,180,0)');
      ex.fillStyle = gn; ex.fillRect(nx - r, ny - r, r * 2, r * 2);
    }
    if (!eSprGuir) eSprGuir = spritesGuirnalda();                   // luces del alero: titilan como las del pino (quietas si `fija`)
    for (let i = 0; i < 12; i++) { const [ux, uy] = cablePes((i + 0.5) / 12), [px, py] = U(ux, uy + 1.9); foco(px, py, Math.max(1.1, 1.5 * u), Math.max(1.4, 1.9 * u), i + 1, brilloFoco(i + 1, t, fija), Math.max(noche, 0.35)); }
    ex.globalAlpha = 1;
    // la estrella de Belén: cuatro rayos largos (el de abajo más largo), cuatro cortos y su brillo; de día apenas se ve
    const a = 0.25 + 0.75 * noche, R = h * 0.19 * tw;
    const gs = ex.createRadialGradient(sx, sy, 0, sx, sy, R * 3.2); gs.addColorStop(0, `rgba(255,244,214,${0.5 * a})`); gs.addColorStop(1, 'rgba(255,244,214,0)');
    ex.fillStyle = gs; ex.fillRect(sx - R * 3.2, sy - R * 3.2, R * 6.4, R * 6.4);
    ex.fillStyle = `rgba(255,250,232,${0.95 * a})`; ex.beginPath();
    for (const [ang, L, wd] of [[0, 1.5, 0.12], [Math.PI / 2, 2.3, 0.12], [Math.PI, 1.5, 0.12], [-Math.PI / 2, 1.5, 0.12], [Math.PI / 4, 0.8, 0.1], [3 * Math.PI / 4, 0.8, 0.1], [-Math.PI / 4, 0.8, 0.1], [-3 * Math.PI / 4, 0.8, 0.1]]) {
      const c = Math.cos(ang), s = Math.sin(ang);
      ex.moveTo(sx + c * R * L, sy + s * R * L); ex.lineTo(sx - s * R * wd, sy + c * R * wd); ex.lineTo(sx - c * R * 0.2, sy - s * R * 0.2); ex.lineTo(sx + s * R * wd, sy - c * R * wd); ex.closePath();
    }
    ex.fill();
    ex.fillStyle = `rgba(255,255,255,${a})`; ex.beginPath(); ex.arc(sx, sy, Math.max(1, R * 0.22), 0, 6.283); ex.fill();
  }
  function armarPesebre(g, x, base, h, noche, kNb, T, yAgua, ninio) {
    const u = h / 100, luz = noche > 0.3, R = semilla(4242), ya = (yAgua + 2 - base) / u;
    const niebla = c => mezcla(c, '#cfd6da', kNb * 0.35);
    const fuera = (c, k = 0.55) => niebla(mezcla(c, '#141a33', noche * k));                                   // a la intemperie: de noche, azulado
    const dentro = c => niebla(mezcla(mezcla(c, '#141a33', noche * 0.32), '#ffc985', noche * 0.2));          // bajo el techo: la luz cálida del farol
    const lw = v => Math.max(v, 0.45 / u);
    const pinta = (d, c) => { g.fillStyle = c; g.fill(typeof d === 'string' ? new Path2D(d) : d); };
    const traza = (d, c, w) => { g.strokeStyle = c; g.lineWidth = lw(w); g.stroke(typeof d === 'string' ? new Path2D(d) : d); };
    const elip = (cx, cy, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, 6.283); g.fill(); };
    const disco = (cx, cy, r, c) => elip(cx, cy, r, r, c);
    const lineal = (x1, y1, x2, y2, ...cs) => { const gr = g.createLinearGradient(x1, y1, x2, y2); cs.forEach((c, i) => gr.addColorStop(i / (cs.length - 1), c)); return gr; };
    const brillo = (cx, cy, r, rgb, al) => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${rgb},${al})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2); };
    const aureola = (cx, cy, r, doce) => {                         // el aro dorado con su brillo; el de la Virgen, con doce estrellitas alrededor
      brillo(cx, cy, r * 1.45, '255,233,160', luz ? 0.6 : 0.42); g.strokeStyle = dentro('#f2cd5f'); g.lineWidth = lw(0.65); g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
      if (doce) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; estrella(cx + Math.cos(a) * (r + 1.2), cy + Math.sin(a) * (r + 1.2), 0.6, dentro('#f6dc7c')); }
    };
    const PIEL = dentro('#e6b28e'), PIEL_O = dentro('#c48f6b'), OSC = '#2a1a10';
    g.save(); g.translate(x, base); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
    const fino = g.getTransform().a >= 2.4;                        // ¿cada unidad mide más de dos píxeles? solo entonces van los detalles finos

    // ---- la loma, con matas de pasto y florcitas, y la tierra pisada delante del rancho
    pinta(`M-168 ${ya} Q-115 2 -90 0 L90 0 Q115 2 168 ${ya} Z`, oscuro(T[1], 0.06));
    const suelo = ux => Math.abs(ux) <= 90 ? 0 : ya * Math.pow(Math.min(1, (Math.abs(ux) - 90) / 78), 1.6);
    for (const [col, n] of [[oscuro(T[1], 0.22), 70], [claro(T[1], 0.12), 46]]) {
      g.strokeStyle = col; g.lineWidth = lw(0.5); g.beginPath();
      for (let i = 0; i < n; i++) {
        const ux = (R() * 2 - 1) * 160, top = suelo(ux) + 1.5; if (top > ya - 2) continue;
        const uy = top + R() * (ya - 2 - top); for (const d of [-1, 0, 1]) { g.moveTo(ux, uy); g.lineTo(ux + d * 1.1, uy - 2 - R() * 1.2); }
      }
      g.stroke();
    }
    for (let i = 0; i < 22; i++) { const ux = (R() * 2 - 1) * 150, top = suelo(ux) + 2; if (top > ya - 3 || Math.abs(ux) < 90) continue; disco(ux, top + R() * (ya - 3 - top), 0.7, fuera(i % 3 ? '#fff6dc' : '#f4c84a', 0.5)); }
    elip(0, 3, 92, 6.5, mezcla(T[1], fuera('#b89262', 0.45), 0.5));
    if (luz) { g.save(); g.clip(new Path2D(`M-168 ${ya} Q-115 2 -90 0 L90 0 Q115 2 168 ${ya} Z`)); brillo(0, -6, 110, '255,200,120', 0.3 * noche); g.restore(); }

    // ---- adentro: piso de tierra, pared de estaqueo (palos parados con barro y dos travesaños atados) y los costados
    pinta('M-82 1 L82 1 L64 -9 L-64 -9 Z', dentro('#9a7650'));
    g.fillStyle = dentro('#8a6844'); g.fillRect(-64, -68, 128, 59);
    for (let k = -15; k <= 15; k++) { g.fillStyle = dentro(R() < 0.5 ? '#6c4e32' : '#7a5939'); g.fillRect(k * 4.15 - 1.15, -68, 2.3, 59); }
    for (let i = 0; i < 26; i++) elip((R() * 2 - 1) * 62, -10 - R() * 56, 1.2 + R() * 1.6, 0.8 + R() * 0.8, dentro('#9d7b52'));   // barro
    g.fillStyle = dentro('#5a3f26'); g.fillRect(-64, -31, 128, 1.6); g.fillRect(-64, -53, 128, 1.6);
    traza('M-49.7 -31.8 L-48.3 -28.8 M-48.3 -31.8 L-49.7 -28.8 M-0.7 -53.8 L0.7 -50.8 M0.7 -53.8 L-0.7 -50.8 M48.3 -31.8 L49.7 -28.8 M49.7 -31.8 L48.3 -28.8', dentro('#c9b07a'), 0.35);   // tientos
    pinta('M-82 1 L-64 -9 L-64 -68 L-82 -70 Z', dentro('#5e452c')); pinta('M82 1 L64 -9 L64 -68 L82 -70 Z', dentro('#5e452c'));
    g.fillStyle = lineal(0, -70, 0, -44, 'rgba(20,12,6,0.5)', 'rgba(20,12,6,0)'); g.fillRect(-82, -70, 164, 26);   // sombra del techo
    if (!luz) { g.fillStyle = 'rgba(25,15,8,0.16)'; g.fillRect(-82, -70, 164, 71); }                              // de día, adentro hay sombra
    else { g.save(); g.beginPath(); g.rect(-82, -70, 164, 71); g.clip(); brillo(23, -28, 66, '255,205,130', 0.5 * noche); g.restore(); }                                                             // de noche, la luz del farol

    const estrella = (cx, cy, r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    const girado = (cx, cy, ang, f) => { g.save(); g.translate(cx, cy); g.rotate(ang); f(); g.restore(); };       // f dibuja alrededor de (0, 0), girado
    // ---- el buey, echado junto al horcón con las patas dobladas y la cola en el piso: blanco y con giba, como los de acá;
    //      levanta la cabeza hacia el pesebre
    {
      const pelo = dentro('#f3ede3'), peloS = dentro('#d8cebd'), peloO = dentro('#aea18d'), cuerno = dentro('#f1e8d3'), negro = dentro('#47423d');
      elip(-62, 0.3, 14.5, 1.5, 'rgba(30,18,8,0.3)');                                                                                 // su sombra en el piso
      traza('M-73.6 -5.2 C-73.8 -2.6 -72.6 -1.1 -70.4 -0.9 L-68.8 -0.9', peloS, 1.2);                                                 // la cola, tirada en el piso
      elip(-67.9, -0.95, 1.7, 0.95, negro, 0.08);
      pinta('M-78 0.4 L-78 -9.8 C-75.4 -12.3 -70.8 -13.2 -66 -13.4 C-63.8 -13.5 -62.4 -14.2 -61.4 -15.4 C-59.8 -19.2 -56.2 -21 -53.6 -19.2 C-52.4 -18.3 -51.4 -16.6 -50.6 -14.8 C-49.6 -12.2 -49.4 -9 -49.8 -6 L-51 0.4 Z',
        lineal(0, -21, 0, 0.4, pelo, pelo, peloS));                                                                                     // el cuerpo echado, con la giba
      pinta('M-61.4 -15.4 C-59.8 -19.2 -56.2 -21 -53.6 -19.2 C-55.6 -19.6 -57.8 -18.6 -59.2 -16.6 C-60 -15.4 -60.7 -15 -61.4 -15.4 Z', dentro('#cfc5b3'));   // la giba, más gris atrás
      if (fino) { traza('M-73.4 -11.4 C-69.6 -11.6 -66.8 -9.2 -66.2 -5.6 C-65.9 -3.4 -66.4 -1.4 -67.2 0', peloS, 0.5); traza('M-57.8 -16.2 C-55.6 -13 -54.8 -9 -55.4 -5.2', peloS, 0.45); }
      elip(-64.2, -0.35, 1.4, 0.75, negro);                                                                                           // la pezuña de atrás, asomando
      pinta('M-51.2 -6.8 C-49.6 -6.2 -48.6 -4.6 -48.8 -3 C-49 -1.4 -50.2 -0.3 -52 0 L-54 0.4 L-53.4 -5.6 Z', peloS);                   // la mano doblada, con la rodilla adelante
      elip(-55, -0.3, 1.45, 0.8, negro);
      pinta('M-55.2 -18 C-53.8 -20.8 -51.8 -23.8 -49.2 -25.4 L-45.6 -22 C-46.2 -20.8 -46.6 -19.4 -46.6 -18.4 C-46.4 -16.4 -46.4 -14.6 -47.4 -12.8 C-48.2 -11.2 -49.4 -10.2 -50.6 -10 Z',
        lineal(-55, 0, -46, 0, dentro('#cbc1af'), pelo));                                                                                           // el cogote, con su papada
      if (fino) traza('M-47 -18.4 C-46.6 -16.6 -46.8 -14.6 -47.6 -13', peloO, 0.4);
      // la cabeza, de frente y un poco girada hacia el pesebre: cuernos en media luna, orejas a los costados y el hocico oscuro
      const cuernoO = oscuro(cuerno, 0.1);
      g.save(); g.translate(-0.8, 0);                                  // un poco separada del manto de la Virgen
      pinta('M-49.6 -26.8 C-51.2 -27.2 -52.6 -27.8 -53.4 -28.8 C-53.8 -29.4 -53.9 -30.2 -53.8 -31.2 C-53.8 -31.7 -54.4 -31.8 -54.5 -31.2 C-54.9 -29.6 -54.6 -28 -53.6 -27 C-52.6 -26 -51 -25.4 -49.8 -25.4 Z', cuernoO);
      pinta('M-44.8 -26.8 C-43.2 -27.2 -41.8 -27.8 -41 -28.8 C-40.6 -29.4 -40.5 -30.2 -40.6 -31.2 C-40.6 -31.7 -40 -31.8 -39.9 -31.2 C-39.5 -29.6 -39.8 -28 -40.8 -27 C-41.8 -26 -43.4 -25.4 -44.6 -25.4 Z', cuerno);
      pinta('M-49.8 -25.6 C-51.6 -26 -53.6 -25.4 -54.8 -24 C-53.6 -23.2 -51.6 -23.4 -50 -24 Z', peloS);                               // las orejas, a los costados
      pinta('M-44.6 -25.6 C-42.8 -26 -40.8 -25.4 -39.6 -24 C-40.8 -23.2 -42.8 -23.4 -44.4 -24 Z', peloS);
      pinta('M-50.2 -25.1 C-51.6 -25.3 -53 -24.9 -53.9 -24.1 C-53 -23.7 -51.6 -23.8 -50.4 -24.3 Z', dentro('#d9a9a0'));
      pinta('M-44.2 -25.1 C-42.8 -25.3 -41.4 -24.9 -40.5 -24.1 C-41.4 -23.7 -42.8 -23.8 -44 -24.3 Z', dentro('#d9a9a0'));
      pinta('M-47.2 -28.4 C-45.4 -28.4 -44.2 -27.4 -44 -25.8 C-43.8 -24.2 -44.2 -22.6 -44.6 -21.2 C-45 -19.6 -45.8 -18.6 -47 -18.6 C-48.3 -18.6 -49.1 -19.6 -49.5 -21.2 C-49.9 -22.6 -50.3 -24.2 -50.1 -25.8 C-49.9 -27.4 -48.9 -28.4 -47.2 -28.4 Z',
        lineal(-50.2, 0, -43.8, 0, peloS, pelo, pelo));                                                                                   // la cara, larga como la de los cebú
      pinta('M-49.4 -21.4 C-48.4 -21.9 -45.8 -21.9 -44.7 -21.4 C-44.6 -20.2 -45.2 -18.8 -47 -18.6 C-48.8 -18.8 -49.5 -20.2 -49.4 -21.4 Z', dentro('#58514a'));   // el hocico
      elip(-49, -24.4, 0.72, 0.62, '#1d1714'); elip(-45.2, -24.4, 0.72, 0.62, '#1d1714');                                          // los ojos, a los costados
      if (fino) {
        for (const ox of [-49, -45.2]) disco(ox + 0.22, -24.6, 0.2, '#ffffff');
        elip(-48.1, -20, 0.42, 0.55, '#24201d', -0.3); elip(-45.9, -20, 0.42, 0.55, '#24201d', 0.3);
        traza('M-48.4 -27.6 Q-47.8 -28.4 -47.2 -27.7 Q-46.6 -28.4 -46 -27.6', peloO, 0.35);
        pinta('M-53.4 -30.2 C-53.5 -30.6 -53.6 -30.9 -53.8 -31.2 C-53.8 -31.7 -54.4 -31.8 -54.5 -31.2 C-54.6 -30.8 -54.5 -30.4 -54.4 -30 Z', negro);
        pinta('M-41 -30.2 C-40.9 -30.6 -40.8 -30.9 -40.6 -31.2 C-40.6 -31.7 -40 -31.8 -39.9 -31.2 C-39.8 -30.8 -39.9 -30.4 -40 -30 Z', negro);
      }
      g.restore();
    }
    // ---- el burrito, echado junto al otro horcón: gris, con la cruz oscura en el lomo, crin corta y parada, orejas largas, hocico
    //      blanco y su cabestro rojo; también mira al Niño
    {
      const gris = dentro('#a29e98'), grisO = dentro('#7e7a75'), grisC = dentro('#cbc6be'), crin = dentro('#3e3a37'), blanco = dentro('#ede9e2'), rojo = dentro('#bd3530');
      g.save(); g.translate(1, 0);
      elip(62, 0.3, 14.5, 1.5, 'rgba(30,18,8,0.3)');                                                                                  // su sombra en el piso
      pinta('M78 0.4 L78 -9.8 C75.4 -12.2 71 -13 66 -13.2 C61.6 -13.4 58 -13.8 55.2 -14.8 L52.2 -12.4 C51.4 -9.6 51.2 -6.4 51.4 -3.6 L51.8 0.4 Z',
        lineal(0, -14, 0, 0.4, gris, gris, grisC));                                                                                      // el cuerpo echado, con la panza clara
      traza('M56.4 -14.6 C61.4 -13.6 67.4 -13.3 74 -12.6', crin, 1);                                                                // la raya del lomo
      traza('M58 -14.2 C58.2 -11.8 58 -9.4 57.4 -7.2', crin, 0.9);                                                                  // y la de los hombros: la cruz
      elip(65.2, -0.35, 1.3, 0.72, crin);                                                                                             // la pezuña de atrás, asomando
      pinta('M52.2 -6.4 C50.6 -5.8 49.6 -4.4 49.8 -2.8 C50 -1.2 51 -0.3 52.6 0 L54.6 0.4 L53.8 -5.4 Z', grisO);                        // la mano doblada
      elip(55.8, -0.3, 1.35, 0.78, crin);
      pinta('M57.4 -14.4 C56 -18.6 53.8 -23.6 51.6 -27.4 L47.8 -22.6 C48.4 -19.2 49.4 -15.4 50.8 -11.4 Z', lineal(48, 0, 57, 0, grisC, gris));   // el cogote
      traza('M52 -27.6 C54 -23.8 56 -19.4 57.8 -15', crin, 1.5);                                                           // la crin, corta y parada
      if (fino) {
        g.strokeStyle = crin; g.lineWidth = 0.4; g.beginPath();
        const Rc = semilla(77); for (let k = 0; k <= 14; k++) { const v = k / 14, px = 52 + v * 5.8, py = -27.6 + v * 12.6, L = 0.7 + Rc() * 0.7; g.moveTo(px, py); g.lineTo(px + L * 0.8, py - L * 0.6); }
        g.stroke();
      }
      for (const [bx, by, an] of [[50.4, -27.6, -0.14], [52.3, -27.3, 0.3]]) girado(bx, by, an, () => {                           // las orejas largas
        pinta('M-1.2 0 C-1.6 -2.6 -1.3 -5.8 0 -8.2 C1.3 -5.8 1.6 -2.6 1.2 0 Z', grisO);
        pinta('M-0.55 -0.8 C-0.8 -2.8 -0.65 -5 0 -6.6 C0.65 -5 0.8 -2.8 0.55 -0.8 Z', dentro('#d8aba3'));
        pinta('M-0.7 -6.2 C-0.4 -7 -0.2 -7.7 0 -8.2 C0.2 -7.7 0.4 -7 0.7 -6.2 C0.3 -6.5 -0.3 -6.5 -0.7 -6.2 Z', crin);
      });
      pinta('M51.6 -27.2 C50.8 -28.4 49.6 -28.4 48.8 -27.4 C47.8 -25.8 47.2 -23.6 46.8 -21.8 C46.5 -20.6 46.6 -19.4 47.6 -18.8 C48.6 -18.3 50 -18.6 51 -19.4 C52.2 -20.4 52.8 -22.2 52.8 -24 C52.8 -25.4 52.4 -26.4 51.6 -27.2 Z',
        lineal(46.5, 0, 53, 0, grisC, gris));                                                                                           // la cabeza, de perfil
      pinta('M46.9 -22.2 C46.5 -21 46.4 -19.6 47.4 -18.9 C48.4 -18.3 49.8 -18.6 50.6 -19.4 C50 -20.6 48.6 -21.8 46.9 -22.2 Z', blanco);   // el hocico blanco
      pinta('M50 -28.4 C50.6 -29.6 51.8 -29.4 52 -28.2 C51.6 -27.8 51 -27.5 50.5 -27.3 Z', crin);                                    // el flequillo
      elip(49.8, -24.6, 1.15, 1, blanco); elip(49.8, -24.6, 0.68, 0.6, '#161414');                                                   // el ojo, con su aro claro
      traza('M47.3 -23.1 C47.7 -21.6 48.3 -20.2 49 -18.8 M48.2 -21 C49.4 -21.8 50.6 -23 51.6 -24.6 C52.1 -25.5 52.4 -26.3 52.6 -27', rojo, 0.85);   // el cabestro
      disco(48.2, -21, 0.55, dentro('#e3b04a'));
      if (fino) {
        disco(50, -24.8, 0.2, '#ffffff'); traza('M48.9 -25.6 Q49.8 -26.1 50.7 -25.5', crin, 0.3);
        elip(47.1, -20.6, 0.3, 0.45, '#2d2a28', -0.4); traza('M47.2 -19.2 Q48 -18.9 48.9 -19.1', '#4a4643', 0.3);
        traza('M48.6 -20.6 C48.4 -16.6 49.2 -12.4 50.8 -9.4', dentro('#c9a46a'), 0.5);                                                // y la soga
      }
      g.restore();
    }
    // ---- el pesebre: tablas clavadas sobre patas en cruz, colmado de paja, con la sábana; y el Niño, desde la medianoche del 24
    {
      const tabla = dentro('#5c3d22');
      for (const s of [-1, 1]) { traza(`M${s * 17.5} 0.5 L${s * 9} -10`, tabla, 2.2); traza(`M${s * 9} 0.5 L${s * 17.5} -10`, tabla, 2.2); }
      pinta('M-19.5 -17.5 L19.5 -17.5 L15.5 -9 L-15.5 -9 Z', lineal(-19, 0, 19, 0, dentro('#9a6a3e'), dentro('#74502e')));
      traza('M-17.6 -13.2 L17.6 -13.2', dentro('#4e331d'), 0.6);
      if (fino) traza('M-14 -16 Q-8 -15.4 -3 -16 M3 -11.6 Q8 -12.2 12 -11.4 M-12 -11 Q-8 -11.6 -5 -10.8 M4 -15.8 Q9 -15.2 14 -15.9', dentro('#5e3f24'), 0.4);
      for (const [nx, ny] of [[-17, -15.4], [17, -15.4], [-14.6, -11.2], [14.6, -11.2]]) disco(nx, ny, 0.5, '#2b2b2b');
      // el Niño se dibuja un poco más grande que el resto, para que en el celular se le vea la carita
      const H = [-8.6, -22.9], crecer = () => { g.save(); g.translate(2, -18.5); g.scale(1.15, 1.15); g.translate(-2, 18.5); };
      if (ninio) {                                                     // su aureola: un disco claro detrás de la cabeza, que la despega de la pared; de cerca, con la cruz
        crecer();
        brillo(H[0], H[1], 11.0, '255,238,175', luz ? 0.8 : 0.5);
        disco(H[0], H[1], 6.6, luz ? '#fff0c0' : dentro('#fcebb6'));
        g.strokeStyle = luz ? '#f3c95a' : dentro('#e2b13f'); g.lineWidth = fino ? 0.55 : 0.8; g.beginPath(); g.arc(H[0], H[1], 6.6, 0, 6.283); g.stroke();
        if (fino) {
          g.fillStyle = dentro('#ebc251'); g.beginPath();
          for (const a of [-Math.PI / 2, Math.PI, 0]) {                // los brazos de la cruz se abren hacia el aro
            const c = Math.cos(a), s = Math.sin(a), P = (r, w) => [H[0] + c * r - s * w, H[1] + s * r + c * w];
            g.moveTo(...P(4.9, -0.4)); g.lineTo(...P(6.6, -0.85)); g.lineTo(...P(6.6, 0.85)); g.lineTo(...P(4.9, 0.4)); g.closePath();
          }
          g.fill();
          g.strokeStyle = dentro('#f2cd5f'); g.globalAlpha = 0.75; g.lineWidth = 0.3; g.beginPath();
          for (let k = 0; k < 11; k++) { const a = Math.PI * 1.08 + k * Math.PI * 0.084, r2 = k % 2 ? 8.3 : 9.2; g.moveTo(H[0] + Math.cos(a) * 7.4, H[1] + Math.sin(a) * 7.4); g.lineTo(H[0] + Math.cos(a) * r2, H[1] + Math.sin(a) * r2); }
          g.stroke(); g.globalAlpha = 1;
        }
        g.restore();
      }
      pinta('M-19.5 -17.5 Q-17 -21.5 -12.5 -20.5 Q-8.5 -23.5 -3 -21.5 Q2 -24.5 7 -21.5 Q12 -23.5 16 -20.5 Q19.8 -20.3 19.5 -17.5 Z', dentro('#e2c06f'));
      const Rz = semilla(31);                                          // pajitas sueltas: en chico, pocas y lejos del Niño
      for (const col of [dentro('#f2dc9c'), dentro('#b8913f')]) {
        g.strokeStyle = col; g.lineWidth = lw(0.45); g.beginPath();
        for (let k = 0; k < 16; k++) {
          const px = -19 + Rz() * 38, py = -19.5 - Rz() * 3, dx = (Rz() - 0.5) * 6, dy = 1.5 + Rz() * 2.5;
          if (!fino && (k % 2 || (ninio && px > -15.5 && px < 4))) continue;
          g.moveTo(px, py); g.lineTo(px + dx, py - dy);
        }
        for (let k = 0; k < 5; k++) { const px = -18 + Rz() * 36, dx = (Rz() - 0.5) * 2, dy = Rz() * 1.4; g.moveTo(px, -17.6); g.lineTo(px + dx, -14.6 - dy); }
        g.stroke();
      }
      pinta('M-14.5 -19.5 Q-4 -21.5 10 -20 Q14.5 -19.5 15.5 -17.5 L14.6 -12.6 Q12 -11.4 10 -13 Q7 -11.2 4 -13 Q1 -11.2 -2 -13 Q-5 -11.4 -8 -13 Q-10.8 -11.6 -13 -13 L-13.8 -17 Z', dentro('#f6f1e6'));
      traza('M-10 -17 Q-10.4 -15 -10.6 -13.2 M-5 -17 Q-5.2 -15 -5 -13.1 M1 -17 Q1.2 -15 1 -13.1 M7 -17.2 Q7.3 -15 7 -13.2 M12 -17.4 Q12.4 -15.4 12.2 -13.3', dentro('#d8cfbf'), 0.4);
      traza('M-14.5 -19.5 Q-4 -21.5 10 -20 Q14.5 -19.5 15.5 -17.5', dentro('#e3b74e'), 0.45);                                           // la sábana con su orla
      if (ninio) {
        crecer();
        const pielN = dentro('#f4c7a4'), pielNO = dentro('#d99d78'), pelo = dentro('#83532b');
        // el cuerpito, envuelto en pañales con dos fajitas doradas; sin bracitos a la vista (en chico parecían antenas)
        elip(3.6, -18.4, 9.6, 1.3, 'rgba(110,80,40,0.25)');                                          // su sombrita sobre la sábana
        const PANAL = 'M-5.4 -19 C-6.2 -22.2 -4.8 -25.8 -1.4 -26.2 C2.8 -26.8 7.6 -25.6 10.6 -24.2 C12.8 -23.2 13.4 -20.8 12.2 -19.4 C10.6 -18.2 6.2 -18 1.8 -18.1 C-1.2 -18.2 -4 -18.2 -5.4 -19 Z';
        pinta(PANAL, lineal(0, -26.6, 0, -18, dentro('#ffffff'), dentro('#f8f4ec'), dentro('#d8d0c2')));
        traza(PANAL, dentro('#c9bba1'), 0.5);                                                          // y el borde, que lo despega de la sábana
        g.save(); g.clip(new Path2D(PANAL)); traza('M2.6 -27 Q3.4 -22.4 2.4 -17.6 M8.4 -26.4 Q9.2 -22 8.2 -17.6', dentro('#e2b94f'), 1.05); g.restore();
        if (fino) traza('M11.6 -23.6 Q13.2 -21 12 -19 M-2.4 -25.6 Q-4.4 -22.6 -3.8 -18.6', dentro('#d4c9b6'), 0.35);
        if (fino) {                                                    // de cerca, eso sí, con los bracitos levantados
          traza('M-4.2 -24 C-4.6 -25.8 -5.1 -27.4 -5.7 -28.8', pielN, 2.3);
          traza('M-1.6 -25 C-0.8 -26.6 0 -27.8 0.9 -29', pielN, 2.2);
          disco(-5.95, -29.5, 1.35, pielN); disco(1.25, -29.6, 1.3, pielN);
          traza('M-5.3 -24.6 Q-4.2 -25.2 -3.1 -24.6 M-2.7 -25.6 Q-1.6 -26 -0.5 -25.2', dentro('#e8e1d4'), 0.5);
          for (const [mx, my, an] of [[-5.95, -29.5, -0.25], [1.25, -29.6, 0.55]]) girado(mx, my, an, () => {
            for (const [fx, fy] of [[-0.75, -0.95], [-0.25, -1.25], [0.25, -1.25], [0.75, -0.95]]) disco(fx, fy, 0.34, pielN);
            disco(-1.15, 0.05, 0.34, pielN);
          });
        }
        // la cabeza: orejitas, carita redonda, el pelo con rulos
        elip(H[0] - 4.55, H[1] + 0.4, 0.75, 1.05, pielNO); elip(H[0] + 4.5, H[1] + 0.4, 0.7, 1, pielNO);
        elip(H[0], H[1], 4.7, 4.45, pielN);
        brillo(H[0] + 0.8, H[1] - 0.8, 3.4, '255,242,224', 0.35);
        pinta(`M${H[0] - 4.65} ${H[1] - 0.6} C${H[0] - 4.7} ${H[1] - 4} ${H[0] - 2.4} ${H[1] - 4.9} ${H[0]} ${H[1] - 4.9} C${H[0] + 2.5} ${H[1] - 4.9} ${H[0] + 4.7} ${H[1] - 3.9} ${H[0] + 4.65} ${H[1] - 0.8} ` +
          `C${H[0] + 3.9} ${H[1] - 2.4} ${H[0] + 2.7} ${H[1] - 3} ${H[0] + 1.7} ${H[1] - 2.8} C${H[0] + 0.9} ${H[1] - 3.4} ${H[0] - 0.4} ${H[1] - 3.4} ${H[0] - 1.1} ${H[1] - 2.9} ` +
          `C${H[0] - 2.2} ${H[1] - 3.2} ${H[0] - 3.6} ${H[1] - 2.5} ${H[0] - 4.65} ${H[1] - 0.6} Z`, pelo);
        if (fino) for (const [cx, cy, r] of [[-3.4, -3.7, 0.8], [-1.7, -4.6, 0.85], [0.3, -4.8, 0.85], [2.3, -4.5, 0.8], [3.8, -3.3, 0.7]]) disco(H[0] + cx, H[1] + cy, r, pelo);
        for (const s of [-1, 1]) {
          const ox = H[0] + s * 1.6;
          elip(ox, H[1] + 0.4, 0.68, 0.8, '#24160f');
          elip(H[0] + s * 2.75, H[1] + 1.85, 1.15, 0.72, 'rgba(240,110,110,0.45)');
          if (fino) { disco(ox + 0.2, H[1] + 0.12, 0.19, '#ffffff'); traza(`M${ox - 0.58} ${H[1] - 0.78} Q${ox} ${H[1] - 1.1} ${ox + 0.58} ${H[1] - 0.78}`, dentro('#c79268'), 0.22); }
        }
        if (fino) {
          traza(`M${H[0] - 0.35} ${H[1] + 1.3} Q${H[0]} ${H[1] + 1.6} ${H[0] + 0.35} ${H[1] + 1.3}`, pielNO, 0.25);                    // la naricita
          pinta(`M${H[0] - 0.9} ${H[1] + 2.35} Q${H[0]} ${H[1] + 3.4} ${H[0] + 0.9} ${H[1] + 2.35} Q${H[0]} ${H[1] + 2.7} ${H[0] - 0.9} ${H[1] + 2.35} Z`, '#b9545a');   // sonriendo
        } else elip(H[0], H[1] + 2.55, 0.8, 0.45, '#c45c62');
        g.restore();
      }
    }
    // ---- la Virgen, arrodillada frente al Niño, con la cabeza inclinada: túnica rosada con su cordón, manto azul con ribete y estrellitas
    //      doradas que cae por la espalda hasta el suelo, velo blanco, las manos juntas y la aureola con doce estrellas
    {
      const oro = dentro('#ecc75a'), azulO = dentro('#1c3a7c'), azulC = dentro('#8db3f0'), rosaO = dentro('#b9606e');
      aureola(-28.6, -38.4, 7.8, true);
      pinta('M-26.4 -31.6 C-25 -31 -24.3 -29.6 -24.2 -27.6 C-24.1 -25.2 -24.4 -23.4 -24.2 -21.4 C-23.8 -17.8 -22.5 -12.4 -21 -7.8 C-20.2 -5.2 -18.9 -3 -18.3 -1.3 C-18 -0.3 -18.6 0.4 -19.8 0.4 L-31 0.4 L-29.4 -30.8 Z',
        lineal(-30, -30, -18, 0, dentro('#f5bfc8'), dentro('#de8e9b'), dentro('#c26a79')));
      traza('M-23.4 -17 C-22.6 -12 -21.4 -7 -19.8 -2.6 M-25.6 -15.4 C-25 -10 -24.2 -5 -23 -0.6 M-21.6 -7.6 C-20.6 -6.4 -19.7 -5 -19.1 -3.4', rosaO, 0.45);
      traza('M-27.6 -21.4 Q-25.8 -20.9 -24.2 -21.6', oro, 0.6); disco(-25.6, -21.2, 0.5, oro);
      traza('M-25.7 -21 L-26 -17.8 M-25.4 -21 L-24.8 -18.2', oro, 0.38); disco(-26, -17.6, 0.35, oro); disco(-24.75, -18, 0.35, oro);
      pinta('M-34.4 -36 C-36.4 -31.6 -38.6 -26 -40.4 -20.4 C-42.4 -13.8 -45 -7.4 -48.8 -2.6 C-49.8 -1.2 -49.4 0.4 -47.8 0.4 L-30.6 0.4 C-29.2 -6.4 -28 -13.6 -27.6 -20 C-27.3 -24.6 -26.6 -28.6 -25.2 -31.4 L-24.2 -33.4 Z',
        lineal(-48, -36, -26, -2, dentro('#6b9ce8'), dentro('#3567c6'), dentro('#1f418a')));
      traza('M-33.6 -30 Q-36.6 -18 -40 -3.6 M-30.6 -27 Q-32.2 -14 -35.4 -1.6 M-29 -20 Q-29.8 -10 -32.6 -1.2 M-37.2 -24 Q-40.6 -13 -44.6 -3', azulO, 0.55);
      traza('M-35.6 -33.4 Q-38.2 -26 -40.4 -18', azulC, 0.6);
      traza('M-25.2 -31.4 C-26.6 -28.6 -27.3 -24.6 -27.6 -20 C-28 -13.6 -29.2 -6.4 -30.6 0.4', oro, 0.75);
      for (const [cx, cy] of [[-36.2, -27], [-40.6, -15.6], [-33.4, -13.4], [-45.2, -4.6], [-37.6, -5.4], [-31.2, -22.6], [-31.8, -4]]) estrella(cx, cy, 0.85, dentro('#f3d36e'));
      // el antebrazo (la manga rosada sale del manto) y las manos juntas, apuntando al Niño
      pinta('M-28.2 -22.4 C-27.2 -24.4 -25.8 -26.2 -24.2 -27.4 L-23.2 -25.6 C-24.6 -24.6 -25.8 -23.2 -26.6 -21.6 Z', dentro('#e7a1ad'));
      traza('M-24.5 -27.6 L-23.3 -25.4', dentro('#c77583'), 0.8);
      pinta('M-23.9 -25.8 C-23.1 -27.3 -22 -29 -21 -30.4 C-20.5 -31 -19.9 -30.7 -20.1 -30 C-20.5 -28.7 -21.3 -27.1 -22.2 -25.4 C-22.7 -24.7 -23.6 -24.9 -23.9 -25.8 Z', PIEL_O);
      pinta('M-24.4 -26 C-23.6 -27.5 -22.5 -29.2 -21.5 -30.6 C-21 -31.2 -20.4 -30.9 -20.6 -30.2 C-21 -28.9 -21.8 -27.3 -22.7 -25.6 C-23.2 -24.9 -24.1 -25.1 -24.4 -26 Z', PIEL);
      elip(-23.05, -27.1, 0.42, 0.95, PIEL, 0.55); traza('M-23.2 -26.3 L-21.4 -29.8', PIEL_O, 0.2);
      // la cabeza, inclinada hacia el Niño
      girado(-28.3, -37.8, 0.16, () => {
        elip(-0.4, -0.4, 6.1, 7, lineal(-6, -6, 4, 6, dentro('#6b9ce8'), dentro('#3567c6')));                                                     // la capucha del manto
        estrella(-5.1, 1.2, 0.7, dentro('#f3d36e'));
        traza('M-3.6 -5.4 Q-5.4 -3 -5.6 0.6', azulC, 0.5);
        const velo = 'M0.2 -5.8 C3.2 -5.8 5.1 -3.4 5.1 -0.2 C5.1 2.4 4.3 4.4 3.4 5.6 C2.6 6.8 1.2 7.6 -0.6 7.6 C-2.8 7.6 -4.6 5.4 -4.7 2.4 C-4.9 -1.2 -4 -5.8 0.2 -5.8 Z';
        pinta(velo, dentro('#f8f4ec')); traza(velo, oro, 0.45);
        traza('M-4 -2.4 Q-4.3 0.6 -3.7 3.8 M3.4 5.2 Q2.6 6.4 1 7', dentro('#e6dfd2'), 0.25);
        pinta('M-3.2 -1 C-3.2 -3.4 -1.4 -4.5 0.6 -4.5 C2.7 -4.5 3.9 -2.9 3.9 -0.6 C3.9 1.8 3 3.7 1.7 4.6 C1 5.1 0.2 5.1 -0.6 4.7 C-2.2 3.9 -3.2 1.9 -3.2 -1 Z',
          lineal(-3.2, 0, 3.9, 0, dentro('#d7a382'), dentro('#f2caa9')));
        pinta('M-3.3 -0.9 C-3.4 -3.7 -1.3 -4.9 0.7 -4.8 C2.7 -4.7 3.9 -3.5 4 -1.5 C3.4 -2.8 2.4 -3.5 1.2 -3.5 C1 -3.4 0.85 -3.25 0.75 -3 C0.6 -3.3 0.4 -3.45 0.1 -3.45 C-1.6 -3.4 -2.8 -2.4 -3.3 -0.9 Z', dentro('#5a3a24'));
        traza('M-0.6 -4.3 Q-2 -3.8 -2.8 -2.2 M2 -4.4 Q3.2 -3.8 3.6 -2.6', dentro('#7a5236'), 0.22);
        traza('M-1.9 -0.25 Q-0.95 0.45 0 -0.25 M1.6 -0.3 Q2.2 0.2 2.8 -0.3', '#3a2418', 0.3);                                                       // los ojos bajos
        traza('M-1.6 0 L-1.78 0.36 M-0.95 0.14 L-0.95 0.55 M-0.3 0 L-0.14 0.38 M1.9 -0.05 L1.85 0.3 M2.5 -0.05 L2.6 0.28', '#3a2418', 0.16);
        traza('M-2.1 -1.55 Q-1 -2.05 0.15 -1.6 M1.4 -1.6 Q2.15 -1.95 3 -1.5', dentro('#5a3a26'), 0.26);
        traza('M1.05 -0.2 C1.35 0.5 1.75 1.1 1.85 1.55 C1.6 1.85 1.25 1.85 0.95 1.7', dentro('#c08566'), 0.26);
        pinta('M0.45 2.85 Q0.85 2.65 1.2 2.8 Q1.55 2.65 1.95 2.85 Q1.25 3.4 0.45 2.85 Z', dentro('#c96b6f'));
        elip(-1.3, 1.5, 1.15, 0.75, 'rgba(235,125,125,0.32)'); elip(3, 1.2, 0.6, 0.5, 'rgba(235,125,125,0.25)');
      });
    }
    // ---- San José, de pie mirando al Niño: túnica verde con su cordón, capa marrón con forro claro, barba, la vara florida de lirios
    //      y el farol en la otra mano, que alumbra el rancho
    {
      const capa = lineal(28, 0, 47, 0, dentro('#b77a3c'), dentro('#8f5826'), dentro('#6c3f1a')), capaO = dentro('#5e3818'), verdeO = dentro('#4a6331'), manga = dentro('#789a52');
      traza('M46.2 1 C45.8 -18 45.2 -38 44.8 -57.4', dentro('#7a5332'), 1.5);                                                                     // la vara
      traza('M45.9 -12 L46.5 -12.8 M45.3 -33.6 L45.9 -34.4', dentro('#5a3a20'), 0.6);
      for (const [cx, cy, rt] of [[45.7, -52.8, 0.7], [44, -54.6, -0.7], [45.9, -56.4, 0.9], [44.1, -50.4, -0.6]]) elip(cx, cy, 0.75, 2, dentro('#4f8a3a'), rt);
      const lirio = (bx, by, an) => girado(bx, by, an, () => {
        pinta('M-0.35 0 C-0.5 -0.9 -0.7 -1.6 -1 -2.2 L1 -2.2 C0.7 -1.6 0.5 -0.9 0.35 0 Z', lineal(0, 0, 0, -2.2, dentro('#cfe0a8'), dentro('#fbf8f0')));
        traza('M0 -2.1 L0.3 -3.5 M0 -2.1 L-0.35 -3.4', dentro('#c9b06a'), 0.12); disco(0.3, -3.55, 0.2, dentro('#e08a2e')); disco(-0.35, -3.45, 0.2, dentro('#e08a2e'));
        pinta('M-0.45 -2 C-0.6 -2.9 -0.3 -3.6 0 -4.1 C0.3 -3.6 0.6 -2.9 0.45 -2 Z', dentro('#fbf8f0'));
        for (const s of [-1, 1]) pinta(`M${s * 0.6} -1.9 C${s * 1.4} -2.4 ${s * 2.1} -2.9 ${s * 2.7} -2.7 C${s * 2.4} -3.3 ${s * 1.5} -3.4 ${s * 0.8} -2.6 Z`, dentro('#f6f2e8'));
      });
      lirio(44.9, -57, -0.35); lirio(44.6, -55.2, -1.25); lirio(45.2, -55.8, 0.75); disco(44.5, -50.8, 0.55, dentro('#f4efe0'));
      pinta('M28.8 -47.4 C32.4 -49.8 38.4 -49.2 40.8 -46.2 C42.8 -40 44.4 -30 45.6 -20 C46.4 -13 47 -7 47.4 -1.6 L39 -1.6 C38.6 -10 37.6 -24 36.2 -36 Z', capa);   // la capa, atrás
      traza('M42.6 -38 Q44.6 -24 46 -6', capaO, 0.45);
      traza('M38.8 -45.4 C40.8 -44.2 42.4 -41.6 43.8 -38.6', dentro('#5f7b40'), 3); traza('M42.7 -38.2 L44.9 -39.4', dentro('#4d6634'), 0.6);                                                                           // el brazo de atrás, a la vara
      girado(45.2, -37.4, 0.15, () => { elip(0, 0, 1.4, 1.25, dentro('#d39a74')); traza('M-0.9 -0.45 L0.9 -0.45 M-0.9 0.2 L0.9 0.2', dentro('#b07a55'), 0.18); elip(-0.9, -0.2, 0.45, 0.8, dentro('#c88d68'), 0.3); });
      pinta('M28.6 -47 C31.8 -48.6 36.6 -48.6 39.4 -46.6 C40.8 -39 41.8 -26 43.4 -1.4 L24.2 -1.4 C25.2 -12 26.2 -24 26.8 -34 C27 -40 27.4 -44.4 28.6 -47 Z',
        lineal(24, 0, 44, 0, dentro('#86a85e'), dentro('#6f8c4c'), dentro('#536e38')));
      traza('M33.6 -27.6 Q34.8 -14 34.2 -2.2 M30 -27 Q29.4 -14 27.9 -2.2 M38.6 -27.6 Q39.8 -14 40.8 -2.4 M36.4 -22 Q37 -12 37.2 -3', verdeO, 0.5);
      pinta('M24.45 -3.6 Q34 -2.8 43.25 -3.8 L43.4 -1.4 L24.2 -1.4 Z', verdeO);                                                                   // el ruedo
      traza('M24.5 -3.1 Q34 -2.3 43.2 -3.3', dentro('#c9b27a'), 0.3);
      traza('M26.9 -29.8 Q33.6 -28.2 40.9 -30.1', dentro('#e3cf9e'), 1.2);                                                                         // el cordón
      g.setLineDash([0.5, 0.5]); traza('M26.9 -29.8 Q33.6 -28.2 40.9 -30.1', dentro('#b89c66'), 0.4); g.setLineDash([]);
      disco(30.2, -29, 0.9, dentro('#d8c08a'));
      traza('M30 -28.6 L29.1 -23.2 M30.6 -28.6 L31.4 -23.6', dentro('#e3cf9e'), 0.75);
      for (const [cx, cy] of [[29.1, -23.2], [31.4, -23.6]]) pinta(`M${cx - 0.5} ${cy} L${cx + 0.5} ${cy} L${cx + 0.75} ${cy + 1.7} L${cx - 0.75} ${cy + 1.7} Z`, dentro('#d8c08a'));
      pinta('M27.8 -46.8 C30.4 -48.8 34.2 -49.2 36.8 -48 C35.4 -45.2 33.2 -40.8 30.4 -36.2 C29.6 -35.4 28.6 -35.6 28 -36.6 C27.4 -39.6 27.4 -43.6 27.8 -46.8 Z', capa);   // el manto sobre el hombro
      pinta('M36.8 -48 C35.4 -45.2 33.2 -40.8 30.4 -36.2 C31.6 -36.6 32.4 -37.6 33.2 -38.8 C34.8 -41.6 36.4 -44.8 37.8 -47.6 Z', dentro('#d3a466'));   // y su forro
      traza('M30.4 -45.6 Q29.4 -41.6 29.2 -37.4 M32.6 -46.4 Q31.8 -43 30.6 -39.4', capaO, 0.4); traza('M28.6 -45.6 Q31.6 -47.6 35.4 -47.4', dentro('#c8894a'), 0.5);
      // el brazo de adelante, con la manga ancha, y la mano que sostiene el farol
      pinta('M28 -46.4 C30.4 -46.2 31.2 -43.6 30 -40.6 C29.4 -38.8 28.6 -37 27.6 -35.6 C26.8 -34.4 25.8 -33.2 24.4 -32.2 L22.6 -35.2 C24 -36 25 -37 25.6 -38.2 C26.2 -39.8 26 -42.2 26.4 -44 C26.6 -45.4 27.2 -46.4 28 -46.4 Z', manga);
      traza('M27.6 -44.6 Q28 -40.6 26.4 -37.4', verdeO, 0.4); traza('M22.6 -35.2 L24.4 -32.2', verdeO, 0.7);
      traza('M23 -32.4 L23 -31', '#3a2e22', 0.45); g.strokeStyle = '#3a2e22'; g.lineWidth = lw(0.35); g.beginPath(); g.arc(23, -32.4, 0.9, Math.PI * 0.15, Math.PI * 0.85, true); g.stroke();
      girado(23.1, -33.5, -0.4, () => { elip(0, 0, 1.45, 1.25, dentro('#dba27c')); traza('M-0.7 -0.9 L-0.7 0.7 M0 -1.1 L0 0.8 M0.7 -0.9 L0.7 0.7', dentro('#b07a55'), 0.18); });
      pinta('M20.9 -30.6 L23 -32.3 L25.1 -30.6 Z', dentro('#4a3a2a')); disco(23, -32.4, 0.4, dentro('#4a3a2a'));                                 // el farol
      g.fillStyle = luz ? 'rgba(255,214,130,0.95)' : dentro('#efe0b0'); g.fillRect(21.2, -30.6, 3.6, 4.8);
      if (!luz) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(21.5, -30.2, 0.6, 3.8); }
      traza('M21.2 -30.6 L21.2 -25.8 M23 -30.6 L23 -25.8 M24.8 -30.6 L24.8 -25.8 M21.2 -28.2 L24.8 -28.2', '#3a2e22', 0.4);
      g.fillStyle = '#3a2e22'; g.fillRect(20.8, -25.9, 4.4, 1);
      g.fillStyle = dentro('#f4ead0'); g.fillRect(22.55, -27.6, 0.9, 1.7);                                                                          // la vela
      elip(23, -28.6, 0.5, 0.95, luz ? '#ff9a2e' : '#e8a050'); elip(23, -28.4, 0.22, 0.45, luz ? '#fff3c4' : '#f6d48a');
      if (luz) brillo(23, -28.4, 9, '255,220,150', 0.7 * noche);
      // los pies, con sus sandalias
      pinta('M26.6 -1.5 L26.6 0.4 L22.4 0.4 C21.4 0.4 21.2 -0.3 21.9 -0.7 C22.6 -1.2 23.8 -1.5 25 -1.5 Z', dentro('#d8a07a'));
      pinta('M41.6 -1.4 L38.4 -1.4 C37.4 -1.2 37.2 -0.2 38 0.4 L41.6 0.4 Z', dentro('#c48d66'));
      g.fillStyle = dentro('#5a3a20'); g.fillRect(21.4, 0.3, 5.4, 0.6); g.fillRect(37.4, 0.3, 4.4, 0.6);
      traza('M23.2 -1.3 L24.4 0.4 M24.8 -1.5 L25.4 0.4 M38.8 -1.3 L39.8 0.4', dentro('#6b4425'), 0.4);
      traza('M22 -0.4 L22.6 -0.5 M22.6 -0.85 L23.1 -0.95', dentro('#b07a55'), 0.15);
      // la cabeza, mirando hacia el Niño
      aureola(32.4, -54.2, 7.7);
      pinta('M33 -61.4 C36.4 -62 39.2 -59.6 39.2 -56.2 C39.2 -54 38.6 -52.4 38.8 -50.6 C38.2 -50.4 37.8 -50 37.4 -49.4 C36.8 -49.6 36.2 -49.4 35.8 -49 C35.4 -49.6 35 -50.2 34.4 -50.4 Z', dentro('#4a2f1e'));   // el pelo de atrás, hasta la nuca
      pinta('M30.4 -59.2 C29 -58.8 28.3 -57.6 28.4 -56.3 C28.4 -55.9 28.2 -55.5 27.9 -55.2 C27.4 -54.4 26.9 -53.6 26.9 -53.1 C26.9 -52.7 27.3 -52.5 27.8 -52.6 C28 -52 28.1 -51.4 28.2 -50.8 C28.6 -49 30 -47.8 31.8 -47.8 C33.8 -47.8 35.3 -49.6 35.3 -52.4 L35.3 -56 C35.3 -58.4 33.2 -59.6 30.4 -59.2 Z',
        lineal(27, 0, 35.3, 0, dentro('#f0c2a0'), dentro('#d29b77')));
      pinta('M34.6 -54.8 C35.6 -55.2 36.2 -54.3 36 -53.1 C35.9 -52.1 35.3 -51.5 34.7 -51.7 Z', dentro('#cf9670')); traza('M35 -54.2 Q35.6 -53.6 35.1 -52.4', dentro('#a8704e'), 0.25);
      pinta('M28.6 -56.9 C28.7 -59.8 31.2 -61.4 34 -61 C36.4 -60.6 37.8 -58.8 37.6 -56.4 C37.4 -55.6 37 -55.2 36.4 -55.2 C35.8 -55.4 35.2 -55.2 34.8 -54.6 C34.6 -53.4 34.6 -52.2 34.4 -51.2 L33.8 -51.4 C33.6 -52.8 33.4 -54.2 32.8 -55.2 C32.2 -56.1 31.4 -56.6 30.5 -56.6 C30 -56.2 29.3 -56.3 28.6 -56.9 Z', dentro('#55361f'));
      traza('M30 -59.2 Q32.4 -60.6 35 -59.8 M31.4 -57.8 Q34 -58.6 36.4 -56.8 M33 -56.4 Q35 -57 36.8 -55.8 M37.4 -54.4 Q38.2 -52.6 37.8 -50.6', dentro('#7a5236'), 0.28);
      traza('M30.6 -56.8 Q29.9 -56.2 30.1 -55.5', dentro('#55361f'), 0.4);
      pinta('M27.9 -52 C27.5 -50.4 27.7 -48.6 28.5 -47.2 C29.3 -45.8 30.6 -45 31.7 -45.2 C33.4 -45.6 34.8 -47.4 35.4 -49.8 C35.8 -51.4 35.8 -52.6 35.6 -53.6 C35 -52.6 33.6 -51.9 31.9 -51.8 C30.4 -51.7 29 -51.9 27.9 -52 Z', dentro('#5a3b26'));   // la barba
      pinta('M34 -55.2 C34.6 -53.8 35 -52.4 35 -51 L35.9 -51 C35.9 -52.6 35.6 -54 34.9 -55.4 Z', dentro('#5a3b26'));
      traza('M29 -49.6 Q29.4 -47.6 30.6 -46.2 M31.2 -49.8 Q31.6 -47.6 32.2 -45.8 M33.2 -49.6 Q33.6 -47.8 33.6 -46.4', dentro('#7d5539'), 0.25);
      traza('M30.1 -49.2 Q30.4 -47.4 31.3 -46.1 M32.3 -49.4 Q32.7 -47.6 32.9 -46.1 M34.3 -50.4 Q34.6 -48.8 34.4 -47.6', dentro('#3e2818'), 0.22);
      pinta('M27.8 -52.45 C28.5 -52.8 29.5 -52.75 30.2 -52.25 C30.7 -51.85 31 -51.2 30.9 -50.4 C30.4 -50.9 29.7 -51.3 28.9 -51.35 C28.4 -51.35 27.9 -51.6 27.8 -52.45 Z', dentro('#47301f'));   // el bigote
      elip(29.75, -55.3, 0.78, 0.38, '#f6efe6'); disco(29.45, -55.2, 0.32, '#3a2516'); disco(29.35, -55.32, 0.1, '#ffffff');
      traza('M28.95 -55.5 Q29.75 -55.95 30.55 -55.45', '#3a2418', 0.3); traza('M28.6 -56.55 Q29.6 -57.3 30.7 -56.85', dentro('#3e2818'), 0.4); traza('M29.05 -55.75 Q29.75 -56.1 30.45 -55.75', dentro('#c48a64'), 0.14);
      traza('M27.7 -52.95 Q28.05 -52.65 28.4 -52.95', dentro('#b07a55'), 0.25); traza('M28.3 -55.3 Q28.1 -54.2 27.5 -53.5', dentro('#c88f68'), 0.2);
      elip(31, -52.8, 1, 0.65, 'rgba(220,110,90,0.25)');
    }
    // ---- horcones con su corteza, la viga atada con tiento y el techo de paja a dos aguas en cuatro hileras, con los palos cruzados arriba
    const madera = fuera('#7a5332', 0.45), maderaO = fuera('#523720', 0.45), maderaC = fuera('#9a7048', 0.45), tiento = fuera('#d8c08a', 0.45);
    for (const cx of [-76, 76]) {
      g.fillStyle = lineal(cx - 3, 0, cx + 3, 0, maderaC, madera, maderaO); g.fillRect(cx - 3, -66, 6, 67);
      traza(`M${cx - 1.6} -60 L${cx - 1.4} -44 M${cx + 1} -50 L${cx + 1.2} -30 M${cx - 0.6} -24 L${cx - 0.8} -6 M${cx + 1.4} -18 L${cx + 1.5} -4`, maderaO, 0.4);
      elip(cx + 0.4, -38, 1.1, 1.6, maderaO);
      pinta(`M${cx - 3} -66 L${cx - 5.2} -73 L${cx - 2.6} -73 L${cx} -68.2 L${cx + 2.6} -73 L${cx + 5.2} -73 L${cx + 3} -66 Z`, madera);
    }
    g.fillStyle = lineal(0, -70.5, 0, -65.5, maderaC, madera, maderaO); g.fillRect(-90, -70.5, 180, 5);
    elip(-90, -68, 1.2, 2.5, maderaO); elip(90, -68, 1.2, 2.5, maderaC);
    traza('M-84 -68.6 Q-56 -68 -26 -68.8 M-10 -67.4 Q20 -66.8 46 -67.6 M58 -68.8 Q72 -68.4 86 -68.9', maderaO, 0.35);
    for (const cx of [-76, 76]) traza(`M${cx - 3.6} -71 L${cx + 3.6} -65 M${cx + 3.6} -71 L${cx - 3.6} -65 M${cx - 3.8} -68 L${cx + 3.8} -68`, tiento, 0.7);
    const paja = fuera('#dcb86a', 0.6), pajaO = oscuro(paja, 0.25), pajaC = claro(paja, 0.28), TECHO = new Path2D('M-114 -72 L0 -128 L114 -72 Z');
    g.save(); g.clip(TECHO);
    for (let i = 3; i >= 0; i--) {                                  // de abajo hacia arriba: cada hilera cubre el borde de la de abajo
      const y0 = -128 + i * 14;
      g.fillStyle = lineal(-114, 0, 114, 0, pajaC, paja, pajaO); g.fillRect(-118, y0, 236, 14);
      g.fillStyle = oscuro(paja, 0.42); g.beginPath(); g.moveTo(-118, y0 + 13);                     // sombra que echa sobre la de abajo
      for (let px = -118; px <= 118; px += 2) g.lineTo(px, y0 + 14.5 + ((px / 2) & 1 ? 2.4 : 0.8) + R());
      g.lineTo(118, y0 + 13); g.closePath(); g.fill();
      for (const [col, al] of [[pajaO, 0.75], [pajaC, 0.85]]) {
        g.strokeStyle = col; g.globalAlpha = al; g.lineWidth = lw(0.42); g.beginPath();
        for (let px = -114; px <= 114; px += 1.5) { const q = px + (R() - 0.5) * 1.4, y1 = y0 + R() * 4; g.moveTo(q, y1); g.lineTo(q + q / 114 * 2.4, y0 + 13.5 + R() * 2.2); }
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.restore();
    traza('M-114 -72 L0 -128 L114 -72', pajaO, 0.9);
    g.fillStyle = pajaO; g.beginPath(); g.moveTo(-114, -72);                                         // flecos del alero
    for (let k = 0; k <= 60; k++) g.lineTo(-114 + 228 * k / 60, -72 + (k % 2 ? 4.6 : 1.4) + R() * 1.2);
    g.lineTo(114, -73.5); g.lineTo(-114, -73.5); g.closePath(); g.fill();
    g.strokeStyle = pajaC; g.lineWidth = lw(0.4); g.beginPath();
    for (let k = 0; k < 76; k++) { const px = -113 + 226 * R(); g.moveTo(px, -73); g.lineTo(px + (R() - 0.5) * 1.2, -69.4 + R() * 2.4); }
    g.stroke();
    traza('M-17 -138 L7 -118', madera, 2.5); traza('M17 -138 L-7 -118', madera, 2.5);
    traza('M-2.2 -124 L2.2 -128.4 M-2.2 -128.4 L2.2 -124', tiento, 0.75);
    // ---- flor de coco colgando de la viga, cada una con su «canoa» (la espata leñosa) y el racimo de florcitas color crema
    const florCoco = () => {
      pinta('M-60.5 -66 C-58 -61 -59 -54 -62 -48.5 C-63.5 -46 -65.6 -46.6 -65 -49.5 C-64.2 -54 -63 -60 -60.5 -66 Z', lineal(-66, 0, -58, 0, dentro('#8a5a2a'), dentro('#b07a3c')));
      traza('M-60.7 -64.8 C-58.7 -60.4 -59.5 -54 -62.3 -49.2', dentro('#e3b871'), 0.55);
      const Rf = semilla(91), puntas = [];
      g.strokeStyle = dentro('#e6d095'); g.lineWidth = lw(0.26); g.beginPath();
      for (let k = 0; k < 15; k++) { const fx = -63.5 + (k - 7) * 0.95 + (Rf() - 0.5), fy = -32.5 - Rf() * 7, cx = -63 + (k - 7) * 0.35; g.moveTo(-62.6, -50.5); g.quadraticCurveTo(cx, -43, fx, fy); puntas.push([cx, fx, fy]); }
      g.stroke();
      for (const [cx, fx, fy] of puntas) for (let k = 0.2; k <= 1.001; k += 0.075) {
        const v = 1 - k, px = v * v * -62.6 + 2 * v * k * cx + k * k * fx, py = v * v * -50.5 + 2 * v * k * -43 + k * k * fy;
        disco(px + (Rf() - 0.5) * 0.7, py, 0.3 + Rf() * 0.16, dentro(Rf() < 0.3 ? '#ead07a' : '#f8efcf'));
      }
    };
    g.save(); g.translate(-8, 0); florCoco(); g.restore(); g.save(); g.scale(-1, 1); g.translate(-8, 0); florCoco(); g.restore();
    // ---- un ñandutí colgado en el medio de la viga
    {
      const blanco = dentro('#fbf8f0');
      traza('M0 -65.5 L0 -62.4', dentro('#e8dcc0'), 0.35);
      g.strokeStyle = blanco; g.lineWidth = lw(0.32); g.beginPath();
      for (let k = 0; k < 16; k++) { const an2 = k * Math.PI / 8; g.moveTo(Math.cos(an2) * 1.3, -57.6 + Math.sin(an2) * 1.3); g.lineTo(Math.cos(an2) * 4.3, -57.6 + Math.sin(an2) * 4.3); }
      g.moveTo(4.6, -57.6); g.arc(0, -57.6, 4.6, 0, 6.283); g.moveTo(2.7, -57.6); g.arc(0, -57.6, 2.7, 0, 6.283);
      g.stroke();
      for (let k = 0; k < 16; k++) { const an2 = (k + 0.5) * Math.PI / 8; disco(Math.cos(an2) * 4.6, -57.6 + Math.sin(an2) * 4.6, 0.55, blanco); }
      disco(0, -57.6, 1.1, dentro('#e85d75'));
    }
    { g.strokeStyle = fuera('#25301f', 0.3); g.lineWidth = lw(0.45); g.beginPath(); for (let k = 0; k <= 48; k++) { const [cx, cy] = cablePes(k / 48); if (k) g.lineTo(cx, cy); else g.moveTo(cx, cy); } g.stroke(); }   // cable de las luces
    // ---- frutas al pie: una sandía entera y una tajada, y un canasto con piña, mangos y bananas
    {
      elip(-21, 4.5, 6.2, 4.3, dentro('#3c8a3c'));
      traza('M-25.5 2 Q-24.5 4.5 -25 7.2 M-22 0.6 Q-21 4.5 -21.6 8.4 M-18 1 Q-17 4.5 -17.6 8 M-15.6 2.4 Q-15 4.5 -15.4 6.6', dentro('#245f27'), 0.8);
      elip(-22.5, 2.6, 2.2, 0.9, 'rgba(255,255,255,0.25)');
      for (const [r, c] of [[5, '#3d8b3d'], [4.3, '#eef3dc'], [3.7, '#e8394d']]) { g.fillStyle = dentro(c); g.beginPath(); g.arc(-8, 7.8, r, Math.PI, 0); g.closePath(); g.fill(); }
      for (const [an2, rr] of [[0.25, 0.5], [0.5, 0.55], [0.75, 0.5], [0.38, 0.28], [0.62, 0.28]]) disco(-8 - Math.cos(an2 * Math.PI) * 3.7 * rr, 7.8 - Math.sin(an2 * Math.PI) * 3.7 * rr, 0.35, '#2a1a1a');
      pinta('M6 2.5 L20 2.5 L18.6 9.2 L7.4 9.2 Z', dentro('#a87a45'));                                                                   // canasto
      traza('M6.4 4.5 L19.6 4.5 M6.9 6.6 L19.1 6.6 M7.2 8.4 L18.8 8.4', dentro('#7d5630'), 0.45);
      g.strokeStyle = dentro('#8c6236'); g.lineWidth = lw(0.35); g.beginPath(); for (let k = 0; k < 9; k++) { g.moveTo(6.8 + k * 1.6, 2.6); g.lineTo(7.6 + k * 1.4, 9.1); } g.stroke();
      elip(11.5, -2.5, 2.6, 3.8, dentro('#d9a33a'));                                                                                      // piña
      traza('M9.4 -4.6 L13.6 -0.4 M9.2 -2.2 L12.4 1 M10 -6 L13.9 -2.2 M13.6 -4.6 L9.4 -0.4 M13.8 -2.2 L10.6 1 M13 -6 L9.1 -2.2', dentro('#a8741e'), 0.35);
      traza('M11.5 -6.2 L11.4 -10.8 M11.5 -6.2 L9.4 -9.8 M11.5 -6.2 L13.6 -9.8 M11.5 -6.2 L8.6 -7.8 M11.5 -6.2 L14.4 -7.8', dentro('#3f8f3a'), 0.8);
      for (let k = 0; k < 3; k++) traza(`M14.4 ${-2.2 - k * 0.9} Q17.6 ${-3.4 - k * 0.9} 19.8 ${-1.4 - k * 0.9}`, dentro(k % 2 ? '#f6dc5a' : '#f0cc3e'), 1.25);   // bananas
      elip(16.3, 0.2, 2.5, 1.9, dentro('#f2a03a'), 0.4); elip(17, 0.5, 1.3, 1, dentro('#e2552f'), 0.4);                                   // mangos
      elip(8.2, 0.6, 2.3, 1.75, dentro('#f6c04a'), -0.3); elip(7.6, 0.9, 1.2, 0.9, dentro('#ef7d2e'), -0.3);
      g.strokeStyle = dentro('#8c6236'); g.lineWidth = lw(1); g.beginPath(); g.ellipse(13, 2.5, 7.2, 1.5, 0, 0, Math.PI); g.stroke();
    }
    // ---- cerámica de Itá: una gallinita de barro y un cántaro con su guarda blanca, como en los pesebres de acá
    {
      const barro = dentro('#b65f3c'), barroO = dentro('#8a4229'), barroC = dentro('#d98a60'), blanco = dentro('#f3ead8');
      girado(-60, 3.4, 0, () => {
        pinta('M-3 0.6 C-3.4 -1.8 -2.2 -3.4 0 -3.6 C1.2 -3.7 1.9 -3 2.2 -2.2 C2.8 -2.6 3.5 -2.3 3.5 -1.7 C3.1 -1.2 2.7 -1 2.3 -0.8 C2.2 0 1.6 0.6 0.8 0.8 L-2.4 0.8 Z', lineal(-3, 0, 3, 0, barroO, barro, barroC));
        pinta('M-2.6 -1.4 C-3.6 -2.6 -3.8 -4.4 -3 -5.2 C-2.4 -4.2 -2.2 -3 -2 -2 Z', barroO);                                                      // la cola
        pinta('M1.6 -3.6 C1.8 -4.3 2.3 -4.4 2.4 -3.9 C2.7 -4.3 3.1 -4 2.9 -3.5 L2.3 -3 Z', dentro('#c8302c'));                                     // la cresta
        pinta('M3.5 -1.9 L4.3 -1.6 L3.5 -1.4 Z', dentro('#e3a33c')); disco(2.6, -2.3, 0.25, '#1e1410');
        for (const [px, py] of [[-1.6, -1.4], [-0.6, -2.2], [0.4, -1.4], [-0.6, -0.6], [1.2, -2.4], [-1.8, -0.2], [0.6, -0.2]]) disco(px, py, 0.22, blanco);
        if (fino) traza('M-2.2 -2 Q-0.4 -0.6 1.6 -1.6', blanco, 0.2);
      });
      const CANT = 'M49.8 4.2 C48.6 2.8 48.6 0 49.8 -1.4 C50.4 -2.1 50.7 -2.7 50.5 -3.4 L53.5 -3.4 C53.3 -2.7 53.6 -2.1 54.2 -1.4 C55.4 0 55.4 2.8 54.2 4.2 Z';
      g.save(); g.translate(7, 0);
      traza('M54.4 -2.4 C56.2 -2.6 56.4 0 54.9 0.6', barro, 0.7);                                                                                // el asa
      pinta(CANT, lineal(48.6, 0, 55.4, 0, barroC, barro, barroO));
      elip(52, -3.5, 1.9, 0.55, barroO); elip(52, -3.6, 1.3, 0.3, dentro('#5a2a18'));
      g.save(); g.clip(new Path2D(CANT)); g.fillStyle = blanco; g.fillRect(48, 0, 8, 0.4); g.fillRect(48, 1.6, 8, 0.4);
      if (fino) { g.strokeStyle = blanco; g.lineWidth = 0.25; g.beginPath(); for (let k = 0; k < 8; k++) { g.moveTo(48.8 + k * 0.9, 1.6); g.lineTo(49.25 + k * 0.9, 0.4); g.lineTo(49.7 + k * 0.9, 1.6); } g.stroke(); }
      g.restore(); elip(50.4, -0.4, 0.5, 1.6, 'rgba(255,255,255,0.18)');
      g.restore();
    }
    // ---- el pastorcito, mirando al rancho: camisa de ao po'i bordada, pañuelo y faja rojos, pantalón arremangado, alpargatas y
    //      sombrero piri. Con una mano agarra el cayado y la otra la apoya en el lomo de su corderito
    {
      const pielP = fuera('#c98e66', 0.45), pielPO = fuera('#a8704c', 0.45), camisa = fuera('#f7f3ea', 0.45), camisaO = fuera('#d2c8b3', 0.45), bordado = fuera('#e3d4b0', 0.45);
      const lana = fuera('#f8f5ef', 0.45), lanaO = fuera('#d4ccbd', 0.45), negro = fuera('#33302f', 0.3), rojo = fuera('#c62b33', 0.45), pantalon = fuera('#3b4255', 0.45);
      const paja = fuera('#e6cb80', 0.45), pajaO = fuera('#b39246', 0.45), pelo = fuera('#211810', 0.45), alp = fuera('#ece2c8', 0.45), suela = fuera('#a88a5a', 0.45);
      g.save(); g.translate(0, 0.9);                                   // ahí la loma ya empieza a bajar
      elip(-97, 0.6, 6.4, 1, 'rgba(10,22,10,0.22)'); elip(-86.4, 0.5, 5.4, 0.9, 'rgba(10,22,10,0.2)');                                     // las sombras en el pasto
      traza('M-104.4 1.9 L-104.4 -40.8 C-104.4 -46.2 -98.6 -46.8 -98.6 -42.9', fuera('#7a5332', 0.45), 1.3);                               // el cayado, apoyado en el pasto
      if (fino) traza('M-104.9 -30 L-103.9 -30.2 M-104.8 -8 L-104 -8.1', fuera('#5a3a20', 0.45), 0.45);
      // las piernas, con el pantalón arremangado, y las alpargatas
      pinta('M-100.8 -13 L-97.4 -13 L-97.8 -3.4 L-100.4 -3.4 Z', oscuro(pantalon, 0.2));
      pinta('M-97.6 -13 L-93.8 -13 L-94.2 -3.4 L-97 -3.4 Z', pantalon);
      g.fillStyle = claro(oscuro(pantalon, 0.2), 0.14); g.fillRect(-100.5, -4.4, 2.8, 1.1); g.fillStyle = claro(pantalon, 0.14); g.fillRect(-97.1, -4.4, 3, 1.1);   // el ruedo doblado
      g.fillStyle = pielPO; g.fillRect(-100, -3.4, 2, 2); g.fillStyle = pielP; g.fillRect(-96.6, -3.4, 2.1, 2);                             // los tobillos
      for (const [fx, c] of [[-100.6, oscuro(alp, 0.12)], [-97.2, alp]]) {
        pinta(`M${fx} -1.6 L${fx + 3} -1.6 C${fx + 4.1} -1.4 ${fx + 4.3} -0.2 ${fx + 3.5} 0.4 L${fx} 0.4 Z`, c);
        g.fillStyle = suela; g.fillRect(fx - 0.1, 0.2, 3.9, 0.6);
      }
      // el brazo de atrás, arremangado (casi tapado por el cuerpo): la mano agarra el cayado
      traza('M-100.4 -25.6 C-101.2 -23.6 -101.6 -21.6 -101.6 -19.9', camisaO, 2.5);
      elip(-101.6, -19.9, 1.45, 0.95, oscuro(camisaO, 0.06));
      traza('M-101.6 -19.9 L-103.4 -20.3', pielPO, 1.8);
      // la camisa de ao po'i, con las franjas bordadas en el pecho
      pinta('M-101.3 -26.8 C-98.6 -28.2 -94.8 -28.2 -92.6 -26.8 C-92.2 -21.8 -92.2 -17.2 -92.4 -12.6 L-101.5 -12.6 C-101.7 -17.2 -101.7 -21.8 -101.3 -26.8 Z', lineal(-101.6, 0, -92.2, 0, camisaO, camisa, camisa));
      g.fillStyle = bordado; g.fillRect(-97.7, -26.4, 1.2, 10.2); g.fillRect(-95.4, -26.6, 1.2, 10.4);
      if (fino) {
        g.strokeStyle = fuera('#b9a57c', 0.45); g.lineWidth = 0.2; g.beginPath();
        for (const bx of [-97.1, -94.8]) for (let y = -25.8; y < -16.8; y += 1.1) { g.moveTo(bx - 0.42, y); g.lineTo(bx, y + 0.55); g.lineTo(bx + 0.42, y); }
        g.stroke();
      }
      pinta('M-101.6 -16 C-98.4 -15.4 -95.4 -15.4 -92.3 -16 L-92.3 -12.8 C-95.4 -12.4 -98.4 -12.4 -101.6 -12.8 Z', rojo);                   // la faja
      pinta('M-93.4 -14.8 L-92 -15 L-91.4 -9.4 L-92.6 -9.2 Z', rojo);
      if (fino) { traza('M-101.6 -14.4 C-98.4 -13.9 -95.4 -13.9 -92.3 -14.4', oscuro(rojo, 0.22), 0.25); traza('M-92.5 -9.2 L-92.6 -8.2 M-92 -9.3 L-91.9 -8.3 M-91.6 -9.4 L-91.3 -8.4', oscuro(rojo, 0.1), 0.2); }
      disco(-104.2, -20.4, 1.15, pielPO);                              // la mano, cerrada sobre el palo
      if (fino) traza('M-104.9 -21.1 L-103.6 -21.1 M-104.95 -20.4 L-103.5 -20.4 M-104.85 -19.7 L-103.6 -19.7', oscuro(pielPO, 0.18), 0.18);
      g.fillStyle = pielPO; g.fillRect(-97.6, -29.6, 2.6, 2.2);                                                                              // el cuello
      pinta('M-99.6 -27.8 C-97.8 -28.4 -95.6 -28.4 -94 -27.6 L-96.6 -23.8 Z', rojo); disco(-96.8, -27.4, 0.7, oscuro(rojo, 0.18));        // el pañuelo
      // la cabeza, de tres cuartos, mirando al rancho
      elip(-97, -32.6, 3.9, 4.1, pelo);
      elip(-96.1, -31.8, 3.35, 3.8, pielP);
      elip(-98.75, -31.6, 0.7, 1.05, pielPO);                                                                                                // la oreja
      elip(-95.8, -34.1, 3, 0.7, 'rgba(60,30,10,0.2)');                                                                                       // la sombra del ala
      disco(-96.6, -32.1, 0.52, OSC); disco(-93.95, -32.1, 0.48, OSC);                                                                        // los ojos
      elip(-95, -30.5, 0.9, 0.55, 'rgba(220,110,90,0.3)');
      if (fino) {
        disco(-96.45, -32.3, 0.15, '#ffffff'); disco(-93.82, -32.3, 0.14, '#ffffff');
        traza('M-97.3 -33.2 Q-96.6 -33.6 -95.9 -33.2 M-94.6 -33.2 Q-94 -33.5 -93.4 -33.1', pelo, 0.3);
        traza('M-93 -32 Q-92.4 -31 -93 -30.6', pielPO, 0.3);
        traza('M-94.9 -29.7 Q-94.3 -29.3 -93.7 -29.7', '#7a3a2a', 0.3);
      }
      // el sombrero piri, tejido
      elip(-96.2, -35.1, 6.7, 1.25, pajaO);
      elip(-96.2, -35.5, 6.9, 1.45, paja);
      if (fino) {
        g.save(); g.beginPath(); g.ellipse(-96.2, -35.5, 6.9, 1.45, 0, 0, 6.283); g.clip();
        g.strokeStyle = pajaO; g.lineWidth = 0.2; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; g.moveTo(-96.2, -35.5); g.lineTo(-96.2 + Math.cos(a) * 6.9, -35.5 + Math.sin(a) * 1.45); } g.stroke();
        g.restore();
      }
      pinta('M-99.6 -35.7 C-99.8 -39.7 -92.6 -39.7 -92.8 -35.7 Z', lineal(-99.8, 0, -92.6, 0, paja, pajaO));
      traza('M-99.62 -36.4 L-92.78 -36.4', fuera('#2e2a26', 0.45), 0.9);
      if (fino) traza('M-99 -37.4 L-93.4 -37.4 M-98 -38.3 L-94.4 -38.3', pajaO, 0.18);
      // el corderito, parado a su lado y mirando también al rancho
      g.strokeStyle = negro; g.lineWidth = lw(0.95); g.beginPath();
      for (const lx of [-90, -88.6, -85, -83.6]) { g.moveTo(lx, -6.2); g.lineTo(lx + 0.1, 0.2); }
      g.stroke();
      elip(-87, -7.8, 4.7, 3, lanaO);
      for (const [cx, cy, r] of [[-90.4, -8.4, 2], [-88.6, -9.6, 2.2], [-86.2, -9.8, 2.2], [-84, -8.8, 2], [-87.2, -7.4, 2.6], [-89.6, -6.8, 1.8], [-84.8, -6.8, 1.8]]) disco(cx, cy, r, lana);
      disco(-91.8, -8.8, 1, lana); disco(-82.6, -9.8, 1.6, lana);
      girado(-80.9, -9.9, 0.35, () => {
        elip(0, 0, 1.85, 1.4, negro);
        elip(-0.95, -0.95, 1, 0.42, negro, -0.6);
        disco(-0.95, -1.15, 0.85, lana);
        if (fino) disco(0.45, -0.3, 0.22, '#ffffff');
      });
      // el brazo de adelante, arremangado, con la mano en el lomo del corderito
      const brazo = 'M-93.4 -25.9 C-92.4 -24 -91.6 -22 -91 -19.9';
      traza(brazo, camisaO, 2.9); traza(brazo, camisa, 2.2);
      traza('M-91 -19.9 C-90.2 -17.2 -89.2 -14.8 -88.4 -12.8', pielP, 1.75);
      elip(-91, -19.9, 1.45, 0.95, camisa, 0.5);
      disco(-88, -12, 1.15, pielP);
      g.restore();
    }
    // ---- ovejas pastando en la loma
    const oveja = (ox, oy, s, d) => {
      const lana = fuera('#f6f3ec', 0.5), lanaO = fuera('#d9d3c6', 0.5), cara = fuera('#3a3433', 0.3);
      g.strokeStyle = cara; g.lineWidth = lw(1 * s); g.beginPath(); for (const dx of [-3.4, -1.4, 1.8, 3.6]) { g.moveTo(ox + dx * s, oy + 1); g.lineTo(ox + dx * s, oy + 5 * s); } g.stroke();
      elip(ox, oy + 0.4 * s, 6 * s, 3.8 * s, lanaO);
      for (const [dx, dy, r] of [[-3.6, -0.6, 2.6], [-1.2, -2.2, 2.8], [1.6, -2.2, 2.7], [3.8, -0.8, 2.4], [0, 0.2, 3], [-2.6, 1, 2.2], [2.6, 1, 2.2]]) disco(ox + dx * s, oy + dy * s, r * s, lana);
      for (const [dx, dy] of [[-1.6, -3.4], [1.2, -3.6], [-3.8, -1.8]]) disco(ox + dx * s, oy + dy * s, 0.9 * s, fuera('#ffffff', 0.5));
      elip(ox + d * 6.4 * s, oy - 1.2 * s, 1.9 * s, 1.5 * s, cara, d * 0.4); elip(ox + d * 5.2 * s, oy - 2.6 * s, 1.2 * s, 0.55 * s, cara, -d * 0.5);
      disco(ox + d * 5.6 * s, oy - 2.6 * s, 1.1 * s, lana); disco(ox + d * 6.9 * s, oy - 1.6 * s, 0.3 * s, '#e8e0d0');
    };
    oveja(113, 9, 1, -1); oveja(131, 15, 0.85, -1); oveja(-117, 11, 0.9, 1);
    g.restore();
  }
  // Luces en espiral alrededor de un tronco (tr: función de palmaEsc); las que quedan "detrás" del tronco se ven más tenues
  function lucesEspiral(tr, t, fija, noche, ancho, yMax = Infinity) {   // yMax: solo las luces más arriba que esa altura
    for (let k = 0; k < 13; k++) {
      const u = 0.06 + k * 0.054, [x, y] = tr(u), fase = u * Math.PI * 9, atras = Math.cos(fase) < 0;
      if (y > yMax || libreDeEtq(x, y, ancho) !== y) continue;      // no se dibujan debajo de las etiquetas (ni detrás del pino)
      foco(x + Math.sin(fase) * ancho, y, Math.max(1.4, ancho * 0.42), Math.max(1.4, ancho * 0.42), k + 2, brilloFoco(k + 2, t, fija) * (atras ? 0.5 : 1), noche * (atras ? 0.5 : 1));
    }
    ex.globalAlpha = 1;
  }
  // Fuegos de prueba durante `seg` segundos (botón del panel); devuelve si se pueden ver con las preferencias actuales
  function probarFuegos(seg) {
    eNuevo.prueba = Date.now() + seg * 1000; eNuevo.t = -1e9;
    const ok = fuegosPermitidos();
    if (!ok) eNuevo.prueba = 0; else reanudarCielo();
    return ok;
  }
  // Basílica de Caacupé (8 de diciembre) sobre la colina, vista de frente como en las fotos: blanca, con la gran cúpula gris oscura
  // (con sus nervaduras) sobre un tambor con ventanas en arco y la linterna con su cruz; adelante el gran arco oscuro con el vitral
  // en abanico sobre el pórtico de tres puertas y la escalinata; a los costados las alas de dos pisos con sus cupulitas. Banderines
  // celeste y blanco de las torrecitas a los mástiles de la explanada. De noche iluminada (paredes cálidas, ventanas y vitral
  // encendidos, resplandor y dos reflectores que barren el cielo), y peregrinos que suben por el camino de la ladera hasta la puerta
  // (de noche con su velita, entre luminarias).
  // El edificio, con su loma, la explanada y los banderines, se pinta en un lienzo aparte (pre) y en cada cuadro solo se copia: con tanto
  // detalle, repintarlo 30 veces por segundo gastaría batería. Se rehace si cambia el tamaño o la luz.
  let eBasGeo = '';
  // Paisajes propios de cada ciudad: lo que se ve en la loma del centro cuando esa ciudad está elegida (el resto del paisaje es
  // el mismo para todas). Se van sumando de a poco, empezando por las capitales de departamento; las demás ciudades tienen el
  // paisaje común. En Navidad, la loma es del pesebre en todas, y el 8 de diciembre, de la Basílica.
  const HITOS = {
    'Caacupé': (t, anim, kLuz, kNb, T, yAgua) => basilicaEsc(t, anim, kLuz, kNb, T, yAgua, false),   // la Basílica, todo el año
    'Asunción': palacioEsc,                                          // el Palacio de López
    'Encarnación': encarnacionEsc,                                   // la playa y el puente a Posadas
    'Ciudad del Este': cdeEsc,                                       // el Puente de la Amistad
    'Concepción': concepcionEsc,                                     // la catedral de dos torres y el puerto
    'Villarrica': villarricaEsc,                                     // la catedral y el Ybytyruzú
    'Pilar': pilarEsc,                                               // la defensa costera y la fábrica
    'San Pedro del Ycuamandiyú': sanPedroEsc,                        // la casona de la galería y el mirador de madera
    'Coronel Oviedo': oviedoEsc,                                     // la rotonda del monumento a Florentín Oviedo
    'Caazapá': caazapaEsc,                                           // la iglesia San Pablo y el Ykua Bolaños
    'San Juan Bautista': sanJuanEsc,                                 // la casona y el mural de Mangoré
    'Paraguarí': paraguariEsc,                                       // el cerrito de la cruz y la vieja estación
    'Areguá': areguaEsc,                                             // la iglesia en lo alto y la cerámica
    'Pedro Juan Caballero': pjcEsc,                                  // la Línea Internacional: la avenida y las dos banderas
    'Salto del Guairá': saltoEsc,                                    // la costanera, la playa y el lago
    'Villa Hayes': villaHayesEsc,                                    // la plaza de los tres próceres
    'Filadelfia': filadelfiaEsc,                                     // la casa Unger, hoy museo
    'Fuerte Olimpo': olimpoEsc,                                      // la iglesia y las ruinas de piedra en los cerros
    // ciudades más pobladas que no son capitales
    'Luque': luqueEsc,                                               // la catedral y el monumento a la Mujer Paraguaya
    'Capiatá': capiataEsc,                                           // el templo colonial de la Candelaria
    'San Lorenzo': sanLorenzoEsc,                                    // la catedral neogótica
    'Lambaré': lambareEsc,                                           // el cerro y su monumento
    'Itauguá': itauguaEsc,                                           // la calle con el techo de ñandutíes
    'Limpio': limpioEsc,                                             // el monte de la orilla (El Peñón va en el agua)
    'Ñemby': nembyEsc,                                               // el cerro con la cantera y su laguna
    'Hernandarias': itaipuEsc,                                       // la represa de Itaipú
    'Presidente Franco': mondayEsc,                                  // los Saltos del Monday
    'Fernando de la Mora': medallaEsc,                               // la parroquia Medalla Milagrosa
    'Santa Rita': santaRitaEsc,                                      // los campos de soja, trigo, girasol y maíz, con tractores
    'Juan León Mallorquín': mallorquinEsc,                            // la parroquia del Sagrado Corazón y el Tajy Ka'arendy
    'San Estanislao': cuartelEsc,                                    // el Museo Ex Cuartel del Mariscal López
    'Loma Plata': heimatEsc,                                         // el Heimatmuseum
    'Hohenau': hohenauEsc,                                           // el gran tinglado con las letras HOHENAU
    'Katueté': katueteEsc,                                           // la Municipalidad
    'Bahía Negra': bahiaNegraEsc,                                    // el cartel de bienvenida junto al río
    'Mariscal Estigarribia': mcalEsc,                                // el monumento de la entrada con el cañón y el blindado
    'Ayolas': yacyretaEsc,                                           // la represa de Yacyretá
    'San Ignacio': sanIgnacioEsc,                                    // la iglesia de San Ignacio de Loyola, con la torre y la cupulita
    'Caaguazú': caaguazuEsc,                                         // la catedral de ladrillo con los tres murales y la torre aparte
    'Horqueta': horquetaEsc,                                         // la iglesia amarilla y el campanario de ladrillo
    'Curuguaty': curuguatyEsc,                                       // la iglesia blanca y el camino con las alfombras de Corpus
    'Minga Guazú': mingaEsc,                                         // el monumento a la Virgen en acero inoxidable
    'Puerto Casado': puertoCasadoEsc,                                // la iglesia rosada de arcos blancos y la torre de ladrillo
    'Puerto Pinasco': pinascoEsc,                                    // el cartel rojo de la entrada al puerto y las vías
    'Trinidad': trinidadEsc,                                         // las ruinas jesuíticas de la Santísima Trinidad
    'Jesús': jesusEsc,                                               // la nave de las ruinas de Jesús de Tavarangüé
    'Yaguarón': yaguaronEsc,                                         // el templo franciscano y el campanario de madera
    'Humaitá': humaitaEsc,                                           // las ruinas de la iglesia de San Carlos
    'San Cosme y Damián': sanCosmeEsc,                               // el portal de piedra de la reducción
    'San Bernardino': sanBernardinoEsc,                              // la costa del lago con el edificio de ladrillo y el quincho
    'Emboscada': emboscadaEsc,                                       // la iglesia blanca de la torre en punta y la bandera
    'Piribebuy': piribebuyEsc,                                       // la iglesia amarilla y la torre del campanario
    'Atyrá': atyraEsc,                                               // la iglesia blanca de molduras coloradas y la torre del balcón
    'Tobatí': tobatiEsc,                                             // el arco de piedra del cerro
    'Ybycuí': ybycuiBandera,                                         // la casona de La Rosada, en el parque nacional
    'Santa María': santaMariaEsc,                                    // la iglesia blanca y la torre de la cúpula
    'Santiago': santiagoEsc,                                         // el museo Tesoros Jesuíticos
    'Quiindy': quiindyEsc,                                           // la pelota gigante de la entrada
    'Ypacaraí': ypacaraiEsc,                                         // la iglesia de piedra y las canoas del lago
    'Itá': itaEsc,                                                   // la iglesia blanca de la plaza
    'Villeta': villetaEsc,                                           // la iglesia con los lapachos y la barcaza en el río
    'Altos': altosEsc,                                               // la iglesia con la galería de columnas
    'Carapeguá': carapeguaEsc,                                       // la iglesia de dos torres
    'Villa Florida': villaFloridaEsc,                                // el puente sobre el Tebicuary
    'Coronel Bogado': coronelBogadoEsc,                              // las letras de la Capital Nacional del Chipa
    'Mariano Roque Alonso': marianoEsc,                              // la entrada de la Expo
    'José Domingo Ocampos': jdOcamposEsc,                            // la iglesia amarilla de dos torres
    'Dr. Juan Eulogio Estigarribia': campo9Esc,                      // Campo 9: los silos, el molino y los camiones
    'Villa Elisa': villaElisaEsc,                                    // la parroquia Virgen del Carmen
    'San Antonio': sanAntonioEsc,                                    // la costanera sobre el río
    'Ypané': ypaneEsc,                                               // la iglesia con el campanario y la galería
    'Eusebio Ayala': eusebioAyalaEsc,                                // la iglesia de la cúpula naranja
    'Caraguatay': caraguatayEsc,                                     // la capillita amarilla y el barco varado
    'Capitán Bado': capitanBadoEsc,
    'Sapucaí': sapucaiEsc,
    'Pirayú': pirayuEsc,
    'Acahay': acahayEsc,
    'Ybytymí': ybytymiEsc,
    'La Colmena': laColmenaEsc,
    'Yataity': yataityEsc,
    'Itapé': itapeEsc,
    'Colonia Independencia': independenciaEsc,
    'Iturbe': iturbeEsc,
    'Arroyos y Esteros': arroyosEsc,
    'Isla Pucú': islaPucuEsc,
    'Caapucú': caapucuEsc,
    'Santa Rosa': santaRosaEsc,
    'San Miguel': sanMiguelEsc,
    'Villa Oliva': villaOlivaEsc,
    'Alberdi': alberdiEsc,
    'Cerrito': cerritoEsc,
    'Paso de Patria': pasoPatriaEsc,
    'Isla Umbú': islaUmbuEsc,
    'Bella Vista (Itapúa)': bellaVistaEsc,
    'Pirapó': pirapoEsc,
    'Yguazú': yguazuEsc,
    'Obligado': obligadoEsc,
    'San Lázaro (Vallemí)': vallemiEsc,
    'Cerro Corá': cerroCoraEsc,
    'Nueva Germania': nuevaGermaniaEsc,
    'Antequera': antequeraEsc,
    'Carmelo Peralta': carmeloPeraltaEsc,
    'Boquerón (Neuland)': neulandEsc,
    'Nanawa': nanawaEsc,                                  // la capilla colonial de techo de paja
    'Juan E. O’Leary': olearyEsc,                         // la iglesia con el Cristo iluminado en la torre
    'Ñacunday': nacundayEsc,                               // el Salto Ñacunday
    'Naranjal': naranjalEsc,                               // la Municipalidad naranja y el fogón de la costilla
    'Santa Rosa del Monday': mondayEsc,                    // el arco blanco de la entrada
    'San Alberto': sanAlbertoEsc,                          // el arco rojo con la cosechadora
    'Itakyry': itakyryEsc,                                 // las letras Rohayhu Itakyry y la guampa del tereré
    'Cambyretá': cambyretaEsc,                             // la costanera sobre el Paraná
    'Capitán Miranda': mirandaEsc,                         // el monumento de la entrada y los invernaderos
    'Carmen del Paraná': carmenEsc,                        // la costanera y el quincho
    'Fram': framEsc,                                       // el letrero de colores y la iglesia ortodoxa
    'Natalio': natalioEsc,                                 // el arco de la capital de la soja
    'Capitán Meza': mezaEsc,                               // la Municipalidad y el Salto Nimman
    'Edelira': edeliraEsc,                                 // las letras de la plaza Pioneros, km 65
    'San Pedro del Paraná': sanPedroParanaEsc,             // la iglesia amarilla y la pérgola con banderines
    'Guarambaré': guarambareEsc,                           // la parroquia franciscana iluminada y los cañaverales
    'Nueva Italia': nuevaItaliaEsc,                        // el arco de la entrada y las piedras
    'J. Augusto Saldívar': saldivarEsc,                    // la parroquia de tejas y las quintas de mandarina
    'Coronel Martínez': coronelMartinezEsc,                // la vieja estación del tren
    'Mbocayaty': mbocayatyEsc,                             // la iglesia y los mbokaja
    'Yuty': yutyEsc,                                       // la iglesia de la Natividad y la locomotora
    'San Juan Nepomuceno': nepomucenoEsc,                  // el santo, la cúpula y el manantial Ykua Kurusu
    'Carayaó': carayaoEsc,                                 // el portón de la parroquia San Blas
    'Repatriación': repatriacionEsc,                       // la Municipalidad de columnas rojas
    'Yhú': yhuEsc,                                         // el arco de piedra de la entrada y los eucaliptos
    'Santa Rosa del Aguaray': aguarayEsc,                  // «Yo amo Santa Rosa» y la Laguna Blanca
    'Choré': choreEsc,                                     // las letras CHORE ROHAYHU
    'Belén': belenEsc,                                     // el monumento del Trópico de Capricornio
    'Yby Yaú': ybyYauEsc,                                  // el mural de bienvenida y el pedrón
    'Bella Vista Norte': bellaVistaNorteEsc,               // las letras, el yacaré y el puente sobre el Apa
    'Benjamín Aceval': acevalEsc,                          // la iglesia y la chimenea del ingenio
  };
  const HITOS_AGUA = { 'Areguá': areguaAgua, 'Limpio': limpioAgua };
  const ciudadPaisaje = () => (detalleActual && detalleActual.c && detalleActual.c.n) || '';
  // ============ Zonas: cómo es la tierra alrededor de cada ciudad decorada ============
  // Con zona, el paisaje deja las orillas de adelante con sus palmeras y el lapacho (las «islitas»), y muestra lo que hay en esa parte
  // del país: fondo 'ciudad' (mucha urbanización, con manchones de monte), 'campo' (lomas con monte, potreros, casas y algún pindó),
  // 'chaco' (llano seco, monte bajo, samu'u y quebrachos, sin pindó) o 'esteros' (llano húmedo, karanday y espejos de agua).
  // rio: la ciudad está sobre un río o un lago y adelante va el agua; si no, adelante va el suelo de la zona (pasto, camino, alambrado).
  // En Navidad el hito sigue en la loma; el pesebre va a la izquierda y el pino a la derecha, más chicos, sin taparlo.
  // PRUEBA: por ahora solo en las ciudades de muestra; las demás siguen con el paisaje clásico hasta que se apruebe.
  // Cada ciudad decorada con su zona. rio: el casco urbano está a la orilla de un río o de un lago (Paraguay, Paraná, Tebicuary,
  // lago Ypacaraí, lago de Itaipú o de Yacyretá); cerros: lomas altas (Cordillera, Paraguarí, Guairá, Amambay, el norte de Concepción);
  // torres: dónde se juntan los edificios altos (0 a 1 del ancho), solo en las ciudades grandes.
  const Z = (fondo, rio = false, extra = {}) => Object.assign({ fondo, rio }, extra), CERROS = { cerros: true }, CULTIVO = { cultivo: true };
  const ZONAS = {
    // Asunción y Central
    'Asunción': Z('ciudad', true, { torres: 0.72 }), 'Luque': Z('ciudad'), 'Capiatá': Z('ciudad'), 'San Lorenzo': Z('ciudad'),
    'Lambaré': Z('ciudad', true), 'Fernando de la Mora': Z('ciudad'), 'Limpio': Z('ciudad', true), 'Ñemby': Z('ciudad'), 'Itauguá': Z('ciudad'),
    'Mariano Roque Alonso': Z('ciudad', true), 'Villa Elisa': Z('ciudad'), 'San Antonio': Z('ciudad', true), 'Ypané': Z('ciudad'),
    'Villeta': Z('campo', true), 'Itá': Z('campo'), 'Areguá': Z('campo', true, CERROS), 'Ypacaraí': Z('campo', true, CERROS),
    // Cordillera
    'Caacupé': Z('campo', false, CERROS), 'San Bernardino': Z('campo', true, CERROS), 'Emboscada': Z('campo', false, CERROS), 'Piribebuy': Z('campo', false, CERROS),
    'Atyrá': Z('campo', false, CERROS), 'Tobatí': Z('campo', false, CERROS), 'Altos': Z('campo', false, CERROS), 'Eusebio Ayala': Z('campo', false, CERROS),
    'Caraguatay': Z('campo', false, CERROS), 'Isla Pucú': Z('campo'), 'Arroyos y Esteros': Z('esteros'),
    // Paraguarí
    'Paraguarí': Z('campo', false, CERROS), 'Yaguarón': Z('campo', false, CERROS), 'Ybycuí': Z('campo', false, CERROS), 'Quiindy': Z('campo'), 'Carapeguá': Z('campo', false, CERROS),
    'Sapucaí': Z('campo', false, CERROS), 'Pirayú': Z('campo', false, CERROS), 'Acahay': Z('campo', false, CERROS), 'Ybytymí': Z('campo', false, CERROS),
    'La Colmena': Z('campo', false, CERROS), 'Caapucú': Z('campo'),
    // Guairá, Caaguazú, Caazapá
    'Villarrica': Z('ciudad', false, CERROS), 'Yataity': Z('campo', false, CERROS), 'Itapé': Z('campo', false, CERROS), 'Colonia Independencia': Z('campo', false, CERROS), 'Iturbe': Z('campo'),
    'Coronel Oviedo': Z('ciudad'), 'Caaguazú': Z('ciudad'), 'José Domingo Ocampos': Z('campo', false, CULTIVO), 'Dr. Juan Eulogio Estigarribia': Z('campo', false, CULTIVO), 'Caazapá': Z('campo'),
    // Alto Paraná, Itapúa, Canindeyú
    'Ciudad del Este': Z('ciudad', true), 'Hernandarias': Z('ciudad', true), 'Presidente Franco': Z('ciudad', true), 'Minga Guazú': Z('ciudad'),
    'Santa Rita': Z('campo', false, CULTIVO), 'Juan León Mallorquín': Z('campo', false, CULTIVO), 'Yguazú': Z('campo', false, CULTIVO),
    'Encarnación': Z('ciudad', true, { torres: 0.7 }), 'Hohenau': Z('campo', false, CULTIVO), 'Trinidad': Z('campo', false, CULTIVO), 'Jesús': Z('campo', false, CULTIVO), 'San Cosme y Damián': Z('campo', true),
    'Coronel Bogado': Z('campo', false, CULTIVO), 'Bella Vista (Itapúa)': Z('campo', true), 'Pirapó': Z('campo', false, CULTIVO), 'Obligado': Z('campo', false, CULTIVO),
    'Salto del Guairá': Z('campo', true), 'Katueté': Z('campo', false, CULTIVO), 'Curuguaty': Z('campo', false, CULTIVO),
    'Juan E. O’Leary': Z('campo', false, CULTIVO), 'Ñacunday': Z('campo'), 'Naranjal': Z('campo', false, CULTIVO), 'Santa Rosa del Monday': Z('campo', false, CULTIVO),
    'San Alberto': Z('campo', false, CULTIVO), 'Itakyry': Z('campo'), 'Cambyretá': Z('ciudad', true), 'Capitán Miranda': Z('campo', false, CULTIVO),
    'Carmen del Paraná': Z('campo', true), 'Fram': Z('campo', false, CULTIVO), 'Natalio': Z('campo', false, CULTIVO), 'Capitán Meza': Z('campo', false, CULTIVO),
    'Edelira': Z('campo', false, CULTIVO), 'San Pedro del Paraná': Z('campo'),
    // tanda Central, Guairá, Caazapá, Caaguazú, San Pedro, Concepción, Amambay y Bajo Chaco
    'Guarambaré': Z('campo'), 'Nueva Italia': Z('campo'), 'J. Augusto Saldívar': Z('ciudad'), 'Coronel Martínez': Z('campo', false, CERROS), 'Mbocayaty': Z('campo', false, CERROS),
    'Yuty': Z('campo'), 'San Juan Nepomuceno': Z('campo'), 'Carayaó': Z('campo'), 'Repatriación': Z('campo', false, CULTIVO), 'Yhú': Z('campo'),
    'Santa Rosa del Aguaray': Z('campo'), 'Choré': Z('campo', false, CULTIVO), 'Belén': Z('campo', true), 'Yby Yaú': Z('campo', false, CERROS),
    'Bella Vista Norte': Z('campo', true), 'Benjamín Aceval': Z('esteros'),
    // Misiones y Ñeembucú
    'San Juan Bautista': Z('campo'), 'Ayolas': Z('campo', true), 'San Ignacio': Z('campo'), 'Santa María': Z('campo', false, CERROS), 'Santiago': Z('campo'),
    'Villa Florida': Z('campo', true), 'Santa Rosa': Z('campo'), 'San Miguel': Z('campo'),
    'Pilar': Z('esteros', true), 'Humaitá': Z('esteros', true), 'Villa Oliva': Z('esteros', true), 'Alberdi': Z('esteros', true), 'Cerrito': Z('esteros', true),
    'Paso de Patria': Z('esteros', true), 'Isla Umbú': Z('esteros'),
    // San Pedro, Concepción, Amambay
    'San Pedro del Ycuamandiyú': Z('campo'), 'San Estanislao': Z('campo'), 'Nueva Germania': Z('campo'), 'Antequera': Z('campo', true),
    'Concepción': Z('ciudad', true), 'Horqueta': Z('campo'), 'San Lázaro (Vallemí)': Z('campo', true, CERROS),
    'Pedro Juan Caballero': Z('ciudad', false, CERROS), 'Capitán Bado': Z('campo', false, CERROS), 'Cerro Corá': Z('campo', false, CERROS),
    // el Chaco
    'Villa Hayes': Z('esteros', true), 'Nanawa': Z('esteros', true), 'Puerto Pinasco': Z('chaco', true),
    'Filadelfia': Z('chaco'), 'Loma Plata': Z('chaco'), 'Mariscal Estigarribia': Z('chaco'), 'Boquerón (Neuland)': Z('chaco'),
    'Fuerte Olimpo': Z('chaco', true, CERROS), 'Bahía Negra': Z('chaco', true), 'Puerto Casado': Z('chaco', true), 'Carmelo Peralta': Z('chaco', true),
  };
  const AMP_ZONA = { ciudad: 0.75, campo: 0.75, chaco: 0.22, esteros: 0.3 };
  const ampZona = z => z.cerros ? 1.2 : AMP_ZONA[z.fondo];
  const paredCasa = (col, noche, kNb, T) => mezcla(mezcla(mezcla(col, T[1], 0.15), NOCHE_HITO, noche * 0.72), '#cfd6da', kNb * 0.4);
  const lumZ = c => hexA(c).reduce((m, v, i) => m + v * [0.3, 0.59, 0.11][i], 0) / 255;
  let eAmp = 1, eTonoZ = { k: '', T: null };
  const zonaEscena = () => { const z = ZONAS[ciudadPaisaje()]; return z && HITOS[ciudadPaisaje()] ? z : null; };
  function tonoZona(T, z) {                                         // el Chaco es más seco y amarillento; los esteros, de un verde más fresco
    const k = T.join() + z.fondo; if (eTonoZ.k === k) return eTonoZ.T;
    const [col, a] = z.fondo === 'chaco' ? ['#a39a58', 0.3] : z.fondo === 'esteros' ? ['#4f9a6a', 0.12] : ['#000000', 0];
    eTonoZ = { k, T: a ? T.map((c, i) => i < 4 ? mezcla(c, col, a * (i ? 1 : 0.6) * limitar(lumZ(c) / 0.35, 0.1, 1)) : c) : T };   // de noche, apenas
    return eTonoZ.T;
  }
  // Lo que la zona pone sobre la colina cercana (detrás del hito): se pinta una vez por tamaño, luz y tono
  function capaZona(z, T, P, kLuz, kNb, forzar) {
    const top = Math.floor(eH * 0.4), H = Math.ceil(eH * 0.36), W = eW + 32, noche = 1 - kLuz;
    const c = pre('zona', [z.fondo, eW, eH, T[1], Math.round(noche * 10), Math.round(kNb * 10)].join(), W, H, forzar, g => {
      g.translate(16, -top); const R = semilla(z.fondo.length * 131 + 7), xh = lomaAlta(), libre = px => Math.abs(px - xh) > eW * 0.13;
      const cr = x => altColina(x), lejos = (c2, k = 0.35) => mezcla(mezcla(mezcla(c2, T[0], k), NOCHE_HITO, noche * 0.55), '#cfd6da', kNb * 0.45);
      const luz = `rgba(255,214,140,${0.35 + 0.6 * noche})`;
      const casa = (px, py, w, hh, pared, techo, plano) => {
        g.fillStyle = pared; g.fillRect(px, py - hh, w, hh);
        g.fillStyle = techo; if (plano) g.fillRect(px - 0.5, py - hh - 1, w + 1, 1.4); else { g.beginPath(); g.moveTo(px - w * 0.08, py - hh); g.lineTo(px + w * 0.5, py - hh - w * 0.35); g.lineTo(px + w * 1.08, py - hh); g.closePath(); g.fill(); }
        if (noche > 0.3 && R() < 0.7) { g.fillStyle = luz; g.fillRect(px + w * 0.3, py - hh * 0.6, Math.max(1, w * 0.18), Math.max(1, hh * 0.25)); }
      };
      const arbol = (px, py, r, col) => { g.fillStyle = oscuro(col, 0.12); g.beginPath(); g.arc(px + r * 0.15, py - r * 0.85, r, 0, 6.283); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(px, py - r, r * 0.85, 0, 6.283); g.fill(); };
      const verde = oscuro(T[1], 0.12);
      if (z.fondo === 'ciudad') {
        // la ciudad lejana: siluetas de edificios sobre la colina del fondo, borrosas por la bruma
        for (let px = -16; px < eW + 16; px += eH * 0.012 * (0.6 + R())) {
          if (!z.torres && Math.sin(px * 0.02) + Math.sin(px * 0.047) < -0.3) continue;   // las ciudades medianas: el fondo con huecos de monte y más bajo
          const yb = eH * 0.6 + Math.sin(px / eW * 6.283 * 2 + 0.6) * eH * 0.02, al = eH * (0.012 + R() * 0.03) * (z.torres ? (Math.abs(px - eW * z.torres) < eW * 0.12 ? 2.4 : 1) : 0.6);
          g.fillStyle = lejos(R() < 0.5 ? '#c8ccd0' : '#e0dcd2', 0.5); g.fillRect(px, yb - al, eH * (0.008 + R() * 0.012), al + eH * 0.02);
        }
        // las torres del centro y los barrios de casas y edificios bajos sobre la loma cercana, con árboles entre medio
        const paredes = ['#eeeae2', '#d8d2c4', '#e8dccb', '#c8ccd2', '#f2e6d8', '#d6dde0'], techos = ['#b25a3c', '#9a4a34', '#8a8e92', '#c0703e'];
        const objs = [];
        for (let px = 0; px < eW; px += eH * 0.014 * (0.6 + R() * 0.8)) {
          if (!libre(px)) continue;
          const yb = cr(px) + eH * (0.004 + R() * 0.02), cerca = z.torres && Math.abs(px - eW * z.torres) < eW * 0.09;
          if (R() < 0.3) objs.push(['a', px, yb + eH * 0.004, eH * (0.01 + R() * 0.008)]);
          else if (cerca && R() < 0.6) objs.push(['t', px, yb, eH * (0.018 + R() * 0.012), eH * (0.06 + R() * 0.09)]);
          else objs.push(['c', px, yb, eH * (0.014 + R() * 0.012), eH * (0.01 + R() * 0.018 * (R() < 0.2 ? 2.5 : 1))]);
        }
        objs.sort((a, b) => (a[0] === 't' ? -1 : 0) - (b[0] === 't' ? -1 : 0) || a[2] - b[2]);
        for (const o of objs) {
          if (o[0] === 'a') { arbol(o[1], o[2], o[3], verde); continue; }
          const [k, px, yb, w, hh] = o, pared = mezcla(paredCasa(paredes[Math.floor(R() * paredes.length)], noche, kNb, T), T[0], 0.08);
          if (k === 't') { g.fillStyle = pared; g.fillRect(px, yb - hh, w, hh + eH * 0.02); g.fillStyle = oscuro(pared, 0.12); g.fillRect(px + w * 0.7, yb - hh, w * 0.3, hh + eH * 0.02);
            g.fillStyle = noche > 0.3 ? luz : mezcla('#4a5a6a', T[0], 0.3); for (let wy = yb - hh + eH * 0.006; wy < yb - eH * 0.004; wy += eH * 0.008) for (let wx = px + w * 0.15; wx < px + w * 0.65; wx += w * 0.22) if (noche < 0.3 || R() < 0.55) g.fillRect(wx, wy, Math.max(0.8, w * 0.1), Math.max(0.8, eH * 0.003)); }
          else casa(px, yb + eH * 0.02, w, hh + eH * 0.02, pared, techos[Math.floor(R() * techos.length)], hh > eH * 0.024);
        }
      } else if (z.fondo === 'campo') {
        // casas con techo de tejas, árboles sueltos y algún pindó
        for (let k = 0; k < 14; k++) { const px = R() * eW; if (!libre(px)) continue; const py = cr(px) + eH * (0.02 + R() * 0.05);
          if (R() < 0.45) casa(px, py, eH * 0.022, eH * 0.014, paredCasa(R() < 0.5 ? '#f2ede2' : '#e8d4b8', noche, kNb, T), mezcla('#b04a30', T[1], 0.15)); else arbol(px, py, eH * (0.012 + R() * 0.01), verde); }
        for (let k = 0; k < 4; k++) { const px = R() * eW; if (!libre(px)) continue; const py = cr(px) + eH * (0.03 + R() * 0.04), al = eH * 0.07;
          g.strokeStyle = oscuro(T[3] || T[1], 0.1); g.lineWidth = Math.max(0.7, eH * 0.003); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + al * 0.04, py - al * 0.5, px + al * 0.06, py - al); g.stroke();
          g.strokeStyle = verde; g.lineWidth = Math.max(0.6, eH * 0.0025); g.beginPath(); for (let j = 0; j < 8; j++) { const a = Math.PI * (0.1 + j / 7 * 0.8); g.moveTo(px + al * 0.06, py - al); g.quadraticCurveTo(px + al * 0.06 - Math.cos(a) * al * 0.18, py - al - Math.sin(a) * al * 0.12, px + al * 0.06 - Math.cos(a) * al * 0.3, py - al + al * 0.08); } g.stroke(); }
      } else if (z.fondo === 'chaco') {
        // el llano: pastizal amarillento, monte bajo y espinoso en isletas, quebrachos altos y samu'u (palo borracho) de tronco panzón
        const seco = mezcla(T[1], '#c8b878', 0.35), monte = oscuro(mezcla(T[1], '#5a6a3a', 0.3), 0.15);
        for (let k = 0; k < 9; k++) { const px = eW * (k / 8) + (R() - 0.5) * eW * 0.06; if (!libre(px)) continue; const py = cr(px) + eH * (0.03 + R() * 0.03), rw = eW * (0.03 + R() * 0.04);
          g.fillStyle = seco; g.beginPath(); g.ellipse(px, py, rw, eH * 0.012, 0, 0, 6.283); g.fill(); }
        for (let k = 0; k < 40; k++) { const px = R() * eW; if (!libre(px)) continue; const py = cr(px) + eH * (0.01 + R() * 0.02), r = eH * (0.006 + R() * 0.006);
          g.fillStyle = monte; g.beginPath(); g.ellipse(px, py - r, r * 1.6, r, 0, 0, 6.283); g.fill(); }
        const tronco = mezcla(oscuro(T[1], 0.35), '#6a5a48', 0.3);
        for (let k = 0; k < 6; k++) { const px = R() * eW; if (!libre(px)) continue; const py = cr(px) + eH * (0.02 + R() * 0.03), al = eH * (0.05 + R() * 0.02);
          if (R() < 0.5) {                                                // samu'u: el tronco como una botella verde grisácea y la copa rala
            g.fillStyle = mezcla(tronco, '#8a9a7a', 0.4); g.beginPath(); g.moveTo(px - al * 0.05, py); g.quadraticCurveTo(px - al * 0.2, py - al * 0.35, px - al * 0.04, py - al * 0.7); g.lineTo(px + al * 0.04, py - al * 0.7); g.quadraticCurveTo(px + al * 0.2, py - al * 0.35, px + al * 0.05, py); g.closePath(); g.fill();
            g.fillStyle = monte; for (const dx of [-0.18, 0, 0.18]) { g.beginPath(); g.ellipse(px + al * dx, py - al * 0.82, al * 0.14, al * 0.08, 0, 0, 6.283); g.fill(); }
          } else {                                                        // quebracho: tronco recto y copa chata y despareja
            g.strokeStyle = tronco; g.lineWidth = Math.max(0.7, al * 0.05); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - al * 0.7); g.lineTo(px - al * 0.15, py - al * 0.9); g.moveTo(px, py - al * 0.7); g.lineTo(px + al * 0.18, py - al * 0.88); g.stroke();
            g.fillStyle = monte; g.beginPath(); g.ellipse(px, py - al * 0.95, al * 0.32, al * 0.1, 0, 0, 6.283); g.fill();
          } }
        // el alambrado de la estancia
        g.strokeStyle = oscuro(seco, 0.4); g.lineWidth = 0.6; g.beginPath(); for (let px = 0; px < eW; px += eH * 0.03) { const py = cr(px) + eH * 0.06; if (!libre(px)) continue; g.moveTo(px, py); g.lineTo(px, py - eH * 0.012); } g.stroke();
      } else if (z.fondo === 'esteros') {
        // espejos de agua entre el pajonal y los palmares de karanday
        const agua = mezcla(P[2], T[1], 0.25);
        for (let k = 0; k < 6; k++) { const px = eW * (0.05 + k * 0.18 + R() * 0.04); if (!libre(px)) continue; const py = cr(px) + eH * (0.03 + R() * 0.03), rw = eW * (0.035 + R() * 0.03);
          g.fillStyle = agua; g.beginPath(); g.ellipse(px, py, rw, eH * 0.008, 0, 0, 6.283); g.fill(); g.fillStyle = `rgba(255,255,255,${0.1 + 0.15 * kLuz})`; g.fillRect(px - rw * 0.5, py - 0.5, rw * 0.6, 0.8); }
        const tr = mezcla(oscuro(T[1], 0.3), '#7a7468', 0.4), copa = oscuro(T[1], 0.2);
        for (let k = 0; k < 30; k++) { const px = R() * eW; if (!libre(px)) continue; const py = cr(px) + eH * (0.01 + R() * 0.05), al = eH * (0.035 + R() * 0.03) * (0.7 + (py - cr(px)) / (eH * 0.05) * 0.4);
          g.strokeStyle = tr; g.lineWidth = Math.max(0.6, al * 0.035); g.beginPath(); g.moveTo(px, py); g.lineTo(px + al * 0.03, py - al); g.stroke();
          g.fillStyle = copa; g.beginPath(); for (let j = 0; j < 9; j++) { const a = Math.PI * (1 + j / 8); g.moveTo(px + al * 0.03, py - al); g.lineTo(px + al * 0.03 + Math.cos(a) * al * 0.16, py - al + Math.sin(a) * al * 0.12); g.lineTo(px + al * 0.03 + Math.cos(a + 0.12) * al * 0.16, py - al + Math.sin(a + 0.12) * al * 0.12); } g.fill(); }
      }
    });
    ex.drawImage(c, -16, top, W, H);
  }
  // El suelo de adelante cuando la ciudad no está sobre el agua: pasto de la zona, un camino que viene hacia uno y el alambrado
  function sueloZona(z, nombre, T, kLuz, kNb, yAgua, forzar) {   // cada ciudad con su propio arreglo (la semilla sale del nombre)
    const top = Math.floor(yAgua - eH * 0.02), W = eW + 24, H = eH - top, os = 1 - kLuz;
    const c = pre('suelo', [nombre, eW, eH, T[2], Math.round(kLuz * 20), Math.round(kNb * 20)].join(), W, H, forzar, g => {
      let n0 = 9137; for (const ch of nombre) n0 = (n0 * 31 + ch.charCodeAt(0)) % 2147483000;
      const R = semilla(n0 + 1); g.translate(12, -top);
      const kc = limitar(lumZ(T[2]) / 0.3, 0.1, 1), col = z.fondo === 'chaco' ? mezcla(T[2], '#b8a868', 0.45 * kc) : z.fondo === 'esteros' ? mezcla(T[2], '#6aa070', 0.15 * kc) : T[2];
      const gr = g.createLinearGradient(0, yAgua - eH * 0.02, 0, eH); gr.addColorStop(0, oscuro(col, 0.05)); gr.addColorStop(0.4, col); gr.addColorStop(1, oscuro(col, 0.22));
      g.fillStyle = gr; g.fillRect(-12, yAgua - eH * 0.02, eW + 24, eH);
      if (z.fondo === 'ciudad') {                                       // en la ciudad sin río: la cuadra de enfrente, la calle y la vereda de este lado
        const yC = eH * 0.84, yV = eH * 0.8, luzV = `rgba(255,214,140,${0.45 + 0.5 * os})`;
        const paredes = ['#efe6d6', '#e6d0b0', '#d8e0e2', '#f2dcc8', '#e8e2a8', '#cfe0cf', '#e8c8c0'], techos = ['#b25a3c', '#8a8e92', '#a24a34'];
        for (let px = -12; px < eW + 12;) {
          const w = eW * (0.035 + R() * 0.05), hh = eH * (0.035 + R() * 0.05) * (R() < 0.15 ? 1.8 : 1);
          if (R() < 0.18) { const r = eH * (0.025 + R() * 0.015); g.fillStyle = oscuro(T[1], 0.15); g.beginPath(); g.arc(px + w / 2, yV - r * 1.1, r, 0, 6.283); g.arc(px + w / 2 + r * 0.7, yV - r * 0.8, r * 0.8, 0, 6.283); g.fill(); g.fillStyle = mezcla('#5a4a3a', col, 0.3); g.fillRect(px + w / 2 - 1, yV - r * 0.5, 2, r * 0.5); px += w * 0.7; continue; }
          const pared = paredCasa(paredes[Math.floor(R() * paredes.length)], os, kNb, T), plano = hh > eH * 0.06 || R() < 0.4;
          g.fillStyle = pared; g.fillRect(px, yV - hh, w, hh); g.fillStyle = oscuro(pared, 0.1); g.fillRect(px + w * 0.88, yV - hh, w * 0.12, hh);
          g.fillStyle = techos[Math.floor(R() * techos.length)];
          if (plano) g.fillRect(px - 1, yV - hh - eH * 0.006, w + 2, eH * 0.006); else { g.beginPath(); g.moveTo(px - w * 0.05, yV - hh); g.lineTo(px + w * 0.5, yV - hh - w * 0.28); g.lineTo(px + w * 1.05, yV - hh); g.closePath(); g.fill(); }
          const vent = os > 0.3 ? luzV : mezcla('#3a4a58', pared, 0.2);
          for (let vy = yV - hh + eH * 0.012; vy < yV - eH * 0.025; vy += eH * 0.028) for (let vx = px + w * 0.12; vx < px + w * 0.8; vx += w * 0.32) if (os < 0.3 || R() < 0.6) { g.fillStyle = vent; g.fillRect(vx, vy, w * 0.16, eH * 0.012); }
          g.fillStyle = mezcla('#6a4a36', pared, 0.2); g.fillRect(px + w * 0.55, yV - eH * 0.022, w * 0.14, eH * 0.022);
          px += w + eW * 0.004;
        }
        g.fillStyle = mezcla(mezcla('#c8c4bc', col, 0.3), NOCHE_HITO, os * 0.5); g.fillRect(-12, yV, eW + 24, eH * 0.012); g.fillRect(-12, yC + eH * 0.07, eW + 24, eH * 0.014);
        g.fillStyle = mezcla(mezcla('#5a5c60', col, 0.12), NOCHE_HITO, os * 0.5); g.fillRect(-12, yV + eH * 0.012, eW + 24, yC + eH * 0.07 - yV - eH * 0.012);
        g.strokeStyle = `rgba(240,236,220,${0.35 + 0.3 * kLuz})`; g.lineWidth = Math.max(0.8, eH * 0.004); g.setLineDash([eW * 0.03, eW * 0.025]); g.beginPath(); g.moveTo(-12, yC + eH * 0.01); g.lineTo(eW + 12, yC + eH * 0.01); g.stroke(); g.setLineDash([]);
        // los autos estacionados, los faroles y los árboles de la vereda de este lado
        const autos = ['#c83a2a', '#e8e8ea', '#2a5ab0', '#3a3a3e', '#d8b03a'];
        for (let k = 0; k < 5; k++) { const px = eW * (0.08 + k * 0.2 + R() * 0.05), al = eH * 0.03, w = eW * 0.045, c2 = mezcla(autos[k], NOCHE_HITO, os * 0.5); g.fillStyle = c2; g.fillRect(px, yV + eH * 0.02 - al * 0.6, w, al * 0.6); g.fillRect(px + w * 0.2, yV + eH * 0.02 - al, w * 0.55, al * 0.45); g.fillStyle = mezcla('#9ab0c0', c2, 0.3); g.fillRect(px + w * 0.25, yV + eH * 0.02 - al * 0.92, w * 0.45, al * 0.3); g.fillStyle = '#1a1a1a'; for (const u of [0.2, 0.8]) { g.beginPath(); g.arc(px + w * u, yV + eH * 0.02, al * 0.18, 0, 6.283); g.fill(); } }
        g.fillStyle = oscuro(col, 0.05); g.fillRect(-12, yC + eH * 0.084, eW + 24, eH);
        for (let k = 0; k < 6; k++) { const px = eW * (0.05 + k * 0.19), y1 = yC + eH * 0.09; g.fillStyle = mezcla('#4a4e54', NOCHE_HITO, os * 0.4); g.fillRect(px, y1 - eH * 0.2, Math.max(1, eH * 0.006), eH * 0.2); g.fillRect(px, y1 - eH * 0.2, eW * 0.02, Math.max(1, eH * 0.005));
          if (os > 0.3) { const gl = g.createRadialGradient(px + eW * 0.02, y1 - eH * 0.19, 0, px + eW * 0.02, y1 - eH * 0.19, eH * 0.08); gl.addColorStop(0, `rgba(255,214,140,${0.5 * os})`); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(px - eH * 0.08, y1 - eH * 0.27, eH * 0.2, eH * 0.16); } }
        return;
      }
      // de qué lado viene el camino (o si no hay), y la distancia: v = 0 en el fondo (yAgua) y 1 abajo de todo
      const lado = R() < 0.5 ? 1 : -1, X = u => lado > 0 ? eW * u : eW * (0.94 - u), Y = v => yAgua + (eH - yAgua) * v, hayCamino = true;
      const cam = z.fondo === 'chaco' ? '#d8cca8' : '#a9482a', tierra = mezcla(mezcla(cam, col, 0.15 + os * 0.5), '#cfd6da', kNb * 0.4);
      const uh = lomaAlta() / eW, u0 = lado > 0 ? uh : 0.94 - uh, u1 = u0 + 0.12 + R() * 0.07, cx = v => u0 + (u1 - u0) * v * v, an = v => 0.008 + 0.075 * v; eCaminos.set(nombre, { lado, u0, u1 });   // el camino sale del pie del hito y baja en curva hacia uno: lleva la vista al hito
      const enCamino = (x, y) => { if (!hayCamino) return false; const v = (y - yAgua) / (eH - yAgua), xc = X(cx(v)); return Math.abs(x - xc) < eW * an(v) * 0.6; };
      // adelante, pasto natural (los cultivos quedan atrás, en la loma); al fondo, la isleta de monte a lo largo
      const verde = oscuro(T[1], z.fondo === 'chaco' ? 0.22 : 0.15), monte = z.fondo === 'chaco' ? mezcla(verde, '#6a6a3a', 0.3) : verde;
      // el camino: tierra colorada en el campo, arena blanca en el Chaco
      if (hayCamino) { g.fillStyle = tierra; g.beginPath(); for (let v = 0; v <= 1.001; v += 0.05) g.lineTo(X(cx(v)) - eW * an(v) * lado * -1 * 0 - eW * an(v) * 0.5, Y(v)); for (let v = 1; v >= -0.001; v -= 0.05) g.lineTo(X(cx(v)) + eW * an(v) * 0.5, Y(v)); g.closePath(); g.fill();
        g.strokeStyle = oscuro(tierra, 0.2); g.lineWidth = 1; g.globalAlpha = 0.5; g.beginPath(); for (const k of [-0.2, 0.2]) { for (let v = 0.05; v <= 1.001; v += 0.05) g[v < 0.06 ? 'moveTo' : 'lineTo'](X(cx(v)) + eW * an(v) * k, Y(v)); } g.stroke(); g.globalAlpha = 1; }
      // el alambrado, con sus postes
      const yP = x => yAgua + eH * 0.035 + (x / eW) * eH * 0.01, poste = oscuro(mezcla(col, '#6a5040', 0.5), 0.2 + os * 0.3);
      g.strokeStyle = poste; g.lineWidth = Math.max(0.7, eH * 0.004); g.beginPath();
      for (let x = -12; x < eW + 12; x += eW * 0.045) { if (enCamino(x, yP(x))) continue; g.moveTo(x, yP(x)); g.lineTo(x, yP(x) - eH * 0.045); } g.stroke();
      g.lineWidth = 0.6; g.beginPath(); for (const k of [0.015, 0.03]) { let dentro = false; for (let x = -12; x < eW + 12; x += eW * 0.01) { const fuera = !enCamino(x, yP(x)); if (fuera) g[dentro ? 'lineTo' : 'moveTo'](x, yP(x) - eH * k); dentro = fuera; } } g.stroke();
      // matas de pasto, más grandes cuanto más cerca
      const tonos = [oscuro(col, 0.3), claro(col, 0.1), mezcla(col, z.fondo === 'chaco' ? '#d8c890' : '#a9b85a', 0.25 * kLuz)], lineas = [new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < eW * 1.2; i++) {
        const x = R() * eW, y = yAgua + R() * (eH - yAgua); if (enCamino(x, y)) continue;
        const h = eH * (0.006 + 0.02 * (y - yAgua) / (eH - yAgua)) * (0.6 + R() * 0.6), n = 3 + Math.floor(R() * 3), L = lineas[Math.floor(R() * 3)];
        for (let k = 0; k < n; k++) { const a = (k / (n - 1) - 0.5) * 1.1 + (R() - 0.5) * 0.3; L.moveTo(x, y); L.quadraticCurveTo(x + Math.sin(a) * h * 0.4, y - h * 0.6, x + Math.sin(a) * h * 0.8, y - h * Math.cos(a)); }
      }
      g.lineWidth = Math.max(0.6, eH * 0.0024); g.lineCap = 'round'; lineas.forEach((L, i) => { g.strokeStyle = tonos[i]; g.stroke(L); });
      // flores del campo entre el pasto: más y más grandes cuanto más cerca (amarillas, blancas, rosadas y lilas; en el Chaco, más amarillas)
      const fl = (z.fondo === 'chaco' ? ['#f2d23a', '#f2d23a', '#f4f2ee', '#e8a040'] : ['#f2d23a', '#f4f2ee', '#e86aa0', '#b07ad8']).map(c2 => mezcla(mezcla(c2, col, 0.15 + os * 0.55), '#cfd6da', kNb * 0.4));
      const matas = Array.from({ length: 7 }, () => [R() * eW, 0.15 + R() * 0.8]);   // las flores crecen en manchones
      for (let i = 0; i < eW * 0.16; i++) { const [mx, mv] = matas[i % matas.length], v = limitar(mv + (R() - 0.5) * 0.25, 0.05, 1), x = mx + (R() - 0.5) * eW * (0.06 + 0.1 * v), y = Y(0.08 + v * 0.92); if (enCamino(x, y)) continue; const r = eH * (0.0015 + 0.0045 * v);
        g.fillStyle = fl[Math.floor(R() * fl.length)]; g.beginPath(); g.ellipse(x, y - r * 2, r * 1.3, r, 0, 0, 6.283); g.fill(); }
      g.fillStyle = monte; g.beginPath(); for (let x = -12; x < eW + 12; x += eH * 0.012) { if (Math.sin(x * 0.013 + n0) + Math.sin(x * 0.031 + n0 * 2) < -0.6) continue; const r = eH * (0.008 + R() * 0.01); g.moveTo(x + r, yAgua); g.arc(x, yAgua - r * 0.3, r, 0, 6.283); } g.fill();
      const tronco = mezcla(oscuro(col, 0.45), '#5a4a3a', 0.4), arbol = (px, py, al) => {
        if (z.fondo === 'chaco' && R() < 0.5) {                          // samu'u
          g.fillStyle = mezcla(tronco, '#8a9a7a', 0.4); g.beginPath(); g.moveTo(px - al * 0.05, py); g.quadraticCurveTo(px - al * 0.2, py - al * 0.35, px - al * 0.04, py - al * 0.7); g.lineTo(px + al * 0.04, py - al * 0.7); g.quadraticCurveTo(px + al * 0.2, py - al * 0.35, px + al * 0.05, py); g.closePath(); g.fill();
          g.fillStyle = monte; for (const dx of [-0.2, 0, 0.2]) { g.beginPath(); g.ellipse(px + al * dx, py - al * 0.82, al * 0.16, al * 0.09, 0, 0, 6.283); g.fill(); } return; }
        if (z.fondo === 'esteros' || (z.fondo === 'campo' && R() < 0.15)) {   // karanday en los esteros; algún pindó en el campo
          g.strokeStyle = tronco; g.lineWidth = Math.max(0.7, al * 0.035); g.beginPath(); g.moveTo(px, py); g.lineTo(px + al * 0.03, py - al); g.stroke();
          g.fillStyle = monte; g.beginPath(); for (let j = 0; j < 11; j++) { const a = Math.PI * (0.95 + j / 10 * 1.1); g.moveTo(px + al * 0.03, py - al); g.lineTo(px + al * 0.03 + Math.cos(a) * al * 0.18, py - al + Math.sin(a) * al * 0.14); g.lineTo(px + al * 0.03 + Math.cos(a + 0.1) * al * 0.18, py - al + Math.sin(a + 0.1) * al * 0.14); } g.fill(); return; }
        g.strokeStyle = tronco; g.lineCap = 'round'; g.lineWidth = Math.max(0.8, al * 0.05); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - al * 0.5); g.lineTo(px - al * 0.15, py - al * 0.7); g.moveTo(px, py - al * 0.5); g.lineTo(px + al * 0.16, py - al * 0.72); g.stroke();
        const copa = R() < 0.12 && z.fondo === 'campo' ? mezcla('#e0569d', monte, 0.35) : monte;   // de vez en cuando, un lapacho en flor
        for (const [cc, dx, dy, k] of [[oscuro(copa, 0.15), 0.04, 0.03, 1], [copa, 0, 0, 0.9], [claro(copa, 0.08), -0.05, -0.05, 0.5]]) { g.fillStyle = cc; g.beginPath(); for (const [ux, uy, ur] of [[-0.18, -0.75, 0.2], [0.18, -0.78, 0.2], [0, -0.92, 0.22], [-0.05, -0.68, 0.18]]) { const r = al * ur * k; g.moveTo(px + al * (ux + dx) + r, py + al * (uy + dy)); g.arc(px + al * (ux + dx), py + al * (uy + dy), r, 0, 6.283); } g.fill(); } };
      const vaca = (px, py, s, col2, d) => { g.save(); g.translate(px, py); g.scale(d, 1); g.fillStyle = col2; g.beginPath(); g.ellipse(0, -s * 0.55, s * 0.5, s * 0.22, 0, 0, 6.283); g.fill(); for (const u of [-0.42, -0.25, 0.18, 0.33]) g.fillRect(s * u, -s * 0.5, s * 0.07, s * 0.5);
        g.beginPath(); g.ellipse(s * 0.58, -s * 0.42, s * 0.13, s * 0.1, 0.6, 0, 6.283); g.fill(); g.restore(); };
      const rancho = (px, py, s) => { const pared = paredCasa(R() < 0.5 ? '#f0ebe0' : '#e6cfa8', os, kNb, T); g.fillStyle = pared; g.fillRect(px, py - s * 0.5, s, s * 0.5);
        g.fillStyle = mezcla(R() < 0.5 ? '#b04a30' : '#a89060', col, 0.15); g.beginPath(); g.moveTo(px - s * 0.12, py - s * 0.48); g.lineTo(px + s * 0.5, py - s * 0.85); g.lineTo(px + s * 1.12, py - s * 0.48); g.closePath(); g.fill();
        g.fillStyle = os > 0.3 ? `rgba(255,208,130,${0.5 + 0.45 * os})` : mezcla('#5a4030', pared, 0.2); g.fillRect(px + s * 0.18, py - s * 0.35, s * 0.18, s * 0.35); g.fillRect(px + s * 0.6, py - s * 0.38, s * 0.2, s * 0.14); };
      // lo de adelante, al azar pero siempre igual para cada ciudad: árboles, un rancho y algunas vacas (no en los cultivos)
      const cosas = [];
      for (let k = 0, n = 2 + Math.floor(R() * 3); k < n; k++) { const u = R(); cosas.push(['a', u < 0.5 ? u * 0.5 : 0.75 + (u - 0.5) * 0.5, 0.1 + R() * 0.5]); }
      if (z.fondo !== 'esteros' && R() < 0.6) cosas.push(['r', 0.68 + R() * 0.27, 0.1 + R() * 0.2]);
      if (!z.cultivo || R() < 0.3) for (let k = 0, n = Math.floor(R() * 4); k < n; k++) cosas.push(['v', 0.62 + R() * 0.35, 0.12 + R() * 0.3]);
      cosas.sort((a, b) => a[2] - b[2]);
      for (const [tipo, u, v] of cosas) { const px = X(u), py = Y(v); if (enCamino(px, py)) continue; const esc = 0.35 + v * 0.9;
        if (tipo === 'a') arbol(px, py, eH * 0.2 * esc); else if (tipo === 'r') rancho(px, py, eH * 0.09 * esc); else vaca(px, py, eH * 0.05 * esc, [mezcla('#f0ece4', col, 0.25 + os * 0.4), mezcla('#8a5a3a', col, 0.2 + os * 0.4), mezcla('#2a2622', col, 0.2 + os * 0.3)][Math.floor(R() * 3)], R() < 0.5 ? 1 : -1); }
    });
    ex.drawImage(c, -12, top, W, H);
  }

  const caminoBas = (x, base, h, yAgua, u) => [x - h * 1.75 * (1 - u) + Math.sin(u * 7) * h * 0.07, yAgua - eH * 0.01 - (yAgua - eH * 0.01 - base) * u];
  function basilicaEsc(t, anim, kLuz, kNb, T, yAgua, fiesta) {   // fiesta: el 8 de diciembre (reflectores, banderines, luminarias y peregrinos)
    // en la loma más alta cerca del centro, apoyada en su propio terreno (explanada y árboles del monte delante): no flota
    let x = eW * 0.47; for (let q = 0.38; q <= 0.52; q += 0.005) if (altColina(eW * q) < altColina(x)) x = eW * q;
    const noche = 1 - kLuz, h = limitar(eW * 0.05, eH * 0.19, eH * 0.25), w = h * 1.25, base = altColina(x) + eH * 0.03;
    if (fiesta && noche > 0.3) {                                    // dos reflectores que barren el cielo despacio
      const k = (noche - 0.3) / 0.7;
      for (const s2 of [-1, 1]) {
        const ang = s2 * (0.3 + (anim ? 0.08 * Math.sin(t / 5200 + s2 * 1.3) : 0)), L = h * 3.2, ox = x + s2 * w * 0.3, oy = base - h * 0.04;
        const tx = ox + Math.sin(ang) * L, ty = oy - Math.cos(ang) * L, a = h * 0.3;
        const gr = ex.createLinearGradient(ox, oy, tx, ty); gr.addColorStop(0, `rgba(255,236,190,${0.16 * k})`); gr.addColorStop(1, 'rgba(255,236,190,0)');
        ex.fillStyle = gr; ex.beginPath(); ex.moveTo(ox - h * 0.02, oy); ex.lineTo(tx - Math.cos(ang) * a, ty - Math.sin(ang) * a);
        ex.lineTo(tx + Math.cos(ang) * a, ty + Math.sin(ang) * a); ex.lineTo(ox + h * 0.02, oy); ex.closePath(); ex.fill();
      }
    }
    const x0 = Math.floor(x - h * 2.05), y0 = Math.floor(base - h * 2), an = Math.ceil(h * 4.1), al = Math.ceil(Math.max(yAgua + 4, base + h * 1.1) - y0);
    const geo = [x0, y0, an, al, eD].join('x'), clave = [geo, Math.round(noche * 20), Math.round(kNb * 10), T[1], fiesta ? 1 : 0].join('|');
    const cB = pre('basilica', clave, an, al, geo !== eBasGeo, g => { g.translate(-x0, -y0); armarBasilica(g, x, base, h, w, noche, kNb, T, yAgua, fiesta); });
    ex.drawImage(cB, x0, y0, an, al);
    eBasGeo = geo;
    if (!fiesta) return;                                            // el resto del año, la Basílica sola
    if (noche > 0.15) for (let i = 0; i < 18; i++) {                 // luminarias a los costados del camino
      const u = i / 17, [cx, cy] = caminoBas(x, base, h, yAgua, u), lado = (i % 2 ? 1 : -1) * h * 0.09 * (1 - u * 0.5);
      const a = noche * (anim ? 0.7 + 0.3 * Math.sin(t / 200 + i * 2.3) : 1);
      ex.fillStyle = `rgba(255,200,110,${0.22 * a})`; ex.beginPath(); ex.arc(cx + lado, cy, Math.max(1.5, h * 0.05), 0, 6.283); ex.fill();
      ex.fillStyle = `rgba(255,236,180,${0.9 * a})`; ex.beginPath(); ex.arc(cx + lado, cy, Math.max(0.6, h * 0.016), 0, 6.283); ex.fill();
    }
    peregrinos(x, base, h, yAgua, t, anim, noche, T);
  }
  function armarBasilica(g, x, base, h, w, noche, kNb, T, yAgua, fiesta) {
    const pared = mezcla(mezcla(mezcla('#f1eee8', T[1], 0.22 + noche * 0.25), '#f3dfb4', noche * 0.45), '#cfd6da', kNb * 0.4);
    const lado = oscuro(pared, 0.1), luzC = claro(pared, 0.35), raya = oscuro(pared, 0.3);   // costados en sombra, cornisas con luz, sombras finas
    const pizarra = mezcla(mezcla('#3f4652', T[1], 0.2 + noche * 0.3), '#cfd6da', kNb * 0.35);
    const luzVentana = noche > 0.3 ? `rgba(255,208,130,${0.5 + 0.45 * noche})` : oscuro(pared, 0.45);
    const oro = noche > 0.3 ? '#ffe7a8' : mezcla('#d9b25a', pared, 0.15), lw = v => Math.max(0.5, h * v);
    const rect = (x1, y1, ww, hh, col) => { g.fillStyle = col; g.fillRect(x1, y1, ww, hh); };
    const arcoV = (cx, y, ww, hh) => { g.beginPath(); g.moveTo(cx - ww / 2, y); g.lineTo(cx - ww / 2, y - hh + ww / 2); g.arc(cx, y - hh + ww / 2, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, y); g.closePath(); g.fill(); };
    const cruz = (cx, y1, y2, ancho) => { g.strokeStyle = oro; g.lineWidth = lw(0.014); g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, y1); g.lineTo(cx, y2); g.moveTo(cx - ancho, y2 + (y1 - y2) * 0.35); g.lineTo(cx + ancho, y2 + (y1 - y2) * 0.35); g.stroke(); };
    const cupula = (cx, cy, rx, ry, nerv) => {                     // media elipse con luz de la izquierda y sus nervaduras
      const gr = g.createLinearGradient(cx - rx, 0, cx + rx, 0); gr.addColorStop(0, claro(pizarra, 0.22)); gr.addColorStop(0.45, pizarra); gr.addColorStop(1, oscuro(pizarra, 0.3));
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = claro(pizarra, 0.3); g.lineWidth = lw(0.007); g.beginPath();
      for (const s of nerv) for (let k = 0; k <= 8; k++) { const th = k / 8 * Math.PI / 2, px = cx + rx * s * Math.cos(th), py = cy - ry * Math.sin(th); if (k) g.lineTo(px, py); else g.moveTo(px, py); }
      g.stroke();
    };
    if (noche > 0.05) {                                             // resplandor de los reflectores
      const gr = g.createRadialGradient(x, base - h * 0.45, 0, x, base - h * 0.45, h * 1.5); gr.addColorStop(0, `rgba(255,214,150,${0.3 * noche})`); gr.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = gr; g.fillRect(x - h * 1.5, base - h * 1.95, h * 3, h * 3);
    }
    const L = w * 0.95;
    {                                                               // la loma bajo la Basílica: tierra del color de la colina hasta el agua
      g.fillStyle = oscuro(T[1], 0.06); g.beginPath(); g.moveTo(x - L * 1.6, yAgua + 2); g.quadraticCurveTo(x - L * 0.9, base + h * 0.02, x - L * 0.62, base);
      g.lineTo(x + L * 0.62, base); g.quadraticCurveTo(x + L * 0.9, base + h * 0.02, x + L * 1.6, yAgua + 2); g.closePath(); g.fill();
      // el camino de tierra por donde suben los peregrinos (más angosto cerca de la puerta)
      g.strokeStyle = mezcla(mezcla(T[1], '#e6d6ae', 0.5), '#1a2238', noche * 0.4); g.globalAlpha = 0.55; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [u0, u1, k] of [[0, 0.5, 0.06], [0.5, 1, 0.045]]) {
        g.lineWidth = h * k; g.beginPath();
        for (let j = 0; j <= 10; j++) { const [px, py] = caminoBas(x, base, h, yAgua, u0 + (u1 - u0) * j / 10); if (j) g.lineTo(px, py); else g.moveTo(px, py); }
        g.stroke();
      }
      g.globalAlpha = 1;
      rect(x - L * 0.62, base - h * 0.012, L * 1.24, h * 0.03, mezcla(pared, '#9aa3a8', 0.35));   // explanada
    }
    // alas laterales de dos pisos, con cornisa, ventanas en arco y su cupulita con linternita y cruz
    for (const s2 of [-1, 1]) {
      const cx = x + s2 * w * 0.36, ww = w * 0.28, top = base - h * 0.4, xc = cx + s2 * w * 0.02;
      rect(cx - ww / 2, top, ww, h * 0.4, pared);
      rect(cx + ww / 2 - w * 0.035, top, w * 0.035, h * 0.4, lado);
      rect(cx - ww / 2 - w * 0.008, top - h * 0.012, ww + w * 0.016, h * 0.026, luzC);
      rect(cx - ww / 2, top + h * 0.014, ww, h * 0.008, raya);
      rect(cx - ww / 2, base - h * 0.2, ww, h * 0.012, luzC);
      g.fillStyle = luzVentana;
      for (const k of [-1, 0, 1]) { arcoV(cx + k * w * 0.075, base - h * 0.035, h * 0.045, h * 0.12); arcoV(cx + k * w * 0.075, base - h * 0.24, h * 0.035, h * 0.09); }
      cupula(xc, top - h * 0.012, w * 0.1, h * 0.1, [-0.5, 0, 0.5]);
      rect(xc - h * 0.012, top - h * 0.13, h * 0.024, h * 0.03, pared);
      cruz(xc, top - h * 0.13, top - h * 0.18, h * 0.014);
    }
    // cuerpo central (fachada): pilastras, cornisa con friso y dentículos, y las torrecitas de las esquinas
    const fT = base - h * 0.6;
    rect(x - w * 0.24, fT, w * 0.48, h * 0.6, pared);
    rect(x + w * 0.2, fT, w * 0.04, h * 0.6, lado);
    for (const px of [-0.235, -0.135, 0.135, 0.235]) rect(x + px * w - w * 0.009, fT + h * 0.03, w * 0.018, h * 0.57, luzC);
    rect(x - w * 0.255, fT - h * 0.018, w * 0.51, h * 0.032, luzC);
    rect(x - w * 0.24, fT + h * 0.014, w * 0.48, h * 0.009, raya);
    g.fillStyle = raya; for (let k = 0; k < 16; k++) g.fillRect(x - w * 0.235 + k * w * 0.03, fT + h * 0.03, w * 0.012, h * 0.012);
    for (const s2 of [-1, 1]) {
      const cx = x + s2 * w * 0.21;
      rect(cx - h * 0.035, base - h * 0.69, h * 0.07, h * 0.09, pared);
      rect(cx + h * 0.023, base - h * 0.69, h * 0.012, h * 0.09, lado);
      cupula(cx, base - h * 0.69, h * 0.038, h * 0.045, [0]);
      g.fillStyle = oro; g.beginPath(); g.arc(cx, base - h * 0.745, Math.max(0.6, h * 0.009), 0, 6.283); g.fill();
    }
    // tambor con ventanas en arco y pilastras, anillo, la gran cúpula con nervaduras y brillo, y la linterna con su cruz
    const tT = base - h * 0.76;
    rect(x - w * 0.17, tT, w * 0.34, h * 0.16, pared);
    rect(x + w * 0.14, tT, w * 0.03, h * 0.16, lado);
    g.fillStyle = luzVentana; for (let k = -2; k <= 2; k++) arcoV(x + k * w * 0.065, base - h * 0.625, h * 0.035, h * 0.085);
    for (let k = -2; k <= 1; k++) rect(x + (k + 0.5) * w * 0.065 - w * 0.005, tT + h * 0.02, w * 0.01, h * 0.12, luzC);
    rect(x - w * 0.18, tT - h * 0.01, w * 0.36, h * 0.022, luzC);
    cupula(x, tT - h * 0.01, w * 0.17, h * 0.25, [-0.78, -0.45, -0.15, 0.15, 0.45, 0.78]);
    g.fillStyle = claro(pizarra, 0.3); g.globalAlpha = 0.45; g.beginPath(); g.ellipse(x - w * 0.06, tT - h * 0.1, w * 0.04, h * 0.12, -0.25, Math.PI * 1.05, Math.PI * 1.8); g.closePath(); g.fill(); g.globalAlpha = 1;
    const lT = base - h * 1.07;
    rect(x - h * 0.04, lT, h * 0.08, h * 0.07, pared);
    rect(x + h * 0.028, lT, h * 0.012, h * 0.07, lado);
    g.fillStyle = luzVentana; arcoV(x - h * 0.017, lT + h * 0.058, h * 0.016, h * 0.042); arcoV(x + h * 0.017, lT + h * 0.058, h * 0.016, h * 0.042);
    rect(x - h * 0.048, lT - h * 0.006, h * 0.096, h * 0.012, luzC);
    cupula(x, lT - h * 0.004, h * 0.045, h * 0.045, [0]);
    cruz(x, base - h * 1.11, base - h * 1.22, h * 0.035);
    // el gran arco de la fachada: arquivolta clara con dovelas y, adentro, el vitral en abanico (de día el vidrio refleja el cielo con
    // apenas color; de noche brilla desde adentro en celeste, oro y rosa)
    const ra = w * 0.17, ya = base - h * 0.3, VIDRIO = ['#7cc4ff', '#f2c14e', '#e88aa0', '#9fe0c0', '#7cc4ff', '#f2c14e', '#e88aa0', '#ffffff'];
    g.fillStyle = luzC; g.beginPath(); g.arc(x, ya, ra * 1.24, Math.PI, 0); g.fill();
    g.strokeStyle = raya; g.lineWidth = lw(0.006); g.beginPath();
    for (let k = 1; k < 12; k++) { const a = Math.PI + k * Math.PI / 12; g.moveTo(x + Math.cos(a) * ra * 1.12, ya + Math.sin(a) * ra * 1.12); g.lineTo(x + Math.cos(a) * ra * 1.24, ya + Math.sin(a) * ra * 1.24); }
    g.stroke();
    g.fillStyle = pizarra; g.beginPath(); g.arc(x, ya, ra * 1.12, Math.PI, 0); g.fill();
    for (let k = 0; k < 8; k++) {
      const a0 = Math.PI + k * Math.PI / 8;
      g.fillStyle = noche > 0.3 ? mezcla(VIDRIO[k], '#ffd9a0', 0.35) : mezcla(VIDRIO[k], pizarra, 0.55);
      g.globalAlpha = noche > 0.3 ? 0.55 + 0.4 * noche : 1;
      g.beginPath(); g.moveTo(x, ya); g.arc(x, ya, ra * 0.92, a0, a0 + Math.PI / 8); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = pared; g.lineWidth = lw(0.01); g.beginPath();
    for (let k = 1; k < 8; k++) { const a = Math.PI + k * Math.PI / 8; g.moveTo(x, ya); g.lineTo(x + Math.cos(a) * ra * 0.92, ya + Math.sin(a) * ra * 0.92); }
    for (const rr of [0.35, 0.62]) { g.moveTo(x + ra * rr, ya); g.arc(x, ya, ra * rr, 0, Math.PI, true); }
    g.stroke();
    rect(x - ra * 1.25, ya, ra * 2.5, h * 0.05, pared);
    rect(x - ra * 1.25, ya + h * 0.042, ra * 2.5, h * 0.008, raya);
    // pórtico de tres puertas con su marco (de día, madera; de noche, abiertas y con la luz de adentro) y la escalinata
    for (const k of [-1, 0, 1]) {
      const cx = x + k * w * 0.11, dw = h * (k ? 0.1 : 0.12), dh = h * (k ? 0.19 : 0.22);
      g.fillStyle = luzC; arcoV(cx, base, dw + h * 0.024, dh + h * 0.012);
      g.fillStyle = noche > 0.3 ? luzVentana : mezcla('#5a3d2a', pared, 0.12); arcoV(cx, base, dw, dh);
      if (noche <= 0.3) { g.strokeStyle = oscuro('#5a3d2a', 0.35); g.lineWidth = lw(0.005); g.beginPath(); g.moveTo(cx, base); g.lineTo(cx, base - dh + dw / 2); g.stroke(); }
    }
    for (let k = 0; k < 4; k++) { const ew = w * (0.4 + k * 0.05); rect(x - ew / 2, base + k * h * 0.016, ew, h * 0.016, k % 2 ? oscuro(pared, 0.08) : claro(pared, 0.1)); }
    // banderines celeste y blanco: de cada torrecita a un mástil de la explanada (solo el 8 de diciembre)
    if (fiesta) for (const s2 of [-1, 1]) {
      const mx = x + s2 * w * 0.66, mTop = base - h * 0.34, ax = x + s2 * w * 0.21, ay = base - h * 0.7, qx = (ax + mx) / 2, qy = mTop + h * 0.1;
      g.strokeStyle = oscuro(pared, 0.35); g.lineWidth = lw(0.012); g.beginPath(); g.moveTo(mx, base + h * 0.01); g.lineTo(mx, mTop); g.stroke();
      g.strokeStyle = 'rgba(235,240,245,0.55)'; g.lineWidth = lw(0.005); g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(qx, qy, mx, mTop); g.stroke();
      for (let i = 1; i <= 8; i++) {
        const u = i / 9, v = 1 - u, px = v * v * ax + 2 * u * v * qx + u * u * mx, py = v * v * ay + 2 * u * v * qy + u * u * mTop, s = h * 0.044;
        g.fillStyle = mezcla(i % 2 ? '#7cc4ff' : '#ffffff', '#1a2440', noche * 0.3);
        g.beginPath(); g.moveTo(px - s * 0.55, py); g.lineTo(px + s * 0.55, py); g.lineTo(px, py + s * 1.1); g.closePath(); g.fill();
      }
    }
    {                                                               // árboles del monte delante de la base, a los costados
      const rr = eH * 0.011, R = semilla(88);
      for (const [col, dx, dy, k] of [[oscuro(T[1], 0.3), 0.15, 0.2, 1], [oscuro(T[1], 0.12), 0, 0, 0.9], [claro(T[1], 0.06), -0.3, -0.35, 0.4]]) {
        g.fillStyle = col; g.beginPath();
        for (let i = 0; i < 26; i++) {
          const ld = i % 2 ? 1 : -1, px = x + ld * w * (0.42 + R() * 0.55), py = base + h * (0.02 + R() * 0.12), r = rr * (0.8 + R() * 0.7);
          if (Math.abs(px - caminoBas(x, base, h, yAgua, limitar((yAgua - eH * 0.01 - py) / (yAgua - eH * 0.01 - base), 0, 1))[0]) < h * 0.1 + r) continue;   // el camino queda libre
          g.moveTo(px + dx * r + r * k, py + dy * r); g.arc(px + dx * r, py + dy * r, r * k, 0, 6.283);
        }
        g.fill();
      }
    }
  }
  // Peregrinos que suben por el camino hasta la puerta de la Basílica (cada uno tarda unos 2 minutos; quietos sin animación),
  // algunos con sombrero piri; de noche, cada uno con su velita encendida
  const ROPA_PEREGRINOS = ['#f4f4f0', '#9fd0f5', '#e9dcc2', '#f2b8c6', '#7cc4ff', '#ffffff', '#c9b28d', '#b7d7ef'], PIEL_PEREGRINOS = ['#c08a62', '#a87452', '#d8a27c'];
  function peregrinos(x, base, h, yAgua, t, anim, noche, T) {
    const N = 12, os = noche * 0.55, sombraN = '#0c1630';
    ex.save(); ex.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const u = anim ? (t / 120000 + i / N + (i % 3) * 0.013) % 1 : (i + 0.5) / N, a = Math.min(1, u * 10, (1 - u) * 14);
      if (a <= 0.02) continue;
      const [px0, py] = caminoBas(x, base, h, yAgua, u), px = px0 + (i % 2 ? 1 : -1) * h * 0.035 * (1 - u), s = h * (0.24 - 0.09 * u);   // más chicos cerca de la puerta (más lejos)
      const fase = i * 1.7, paso = anim ? Math.sin(t / 170 + fase) : (i % 2 ? 0.4 : -0.4), yC = py - s * 0.46, yH = py - s * 0.86 + Math.abs(paso) * s * 0.02;
      ex.globalAlpha = a;
      ex.strokeStyle = mezcla(mezcla('#3b3f4a', T[1], 0.2), sombraN, os * 0.6); ex.lineWidth = Math.max(0.8, s * 0.09); ex.beginPath();   // piernas
      ex.moveTo(px, yC); ex.lineTo(px + paso * s * 0.14, py); ex.moveTo(px, yC); ex.lineTo(px - paso * s * 0.14, py); ex.stroke();
      ex.fillStyle = mezcla(mezcla(ROPA_PEREGRINOS[i % ROPA_PEREGRINOS.length], T[1], 0.18), sombraN, os); ex.beginPath();   // cuerpo, apenas inclinado: sube la cuesta
      ex.moveTo(px - s * 0.11, yC + s * 0.04); ex.lineTo(px - s * 0.06, yH); ex.lineTo(px + s * 0.1, yH); ex.lineTo(px + s * 0.12, yC + s * 0.04); ex.closePath(); ex.fill();
      ex.fillStyle = mezcla(mezcla(PIEL_PEREGRINOS[i % 3], T[1], 0.12), sombraN, os); ex.beginPath(); ex.arc(px + s * 0.03, yH - s * 0.1, s * 0.09, 0, 6.283); ex.fill();
      if (i % 4 === 1) {                                            // sombrero piri
        ex.fillStyle = mezcla(mezcla('#e8d6a0', T[1], 0.15), sombraN, os); ex.beginPath(); ex.ellipse(px + s * 0.03, yH - s * 0.16, s * 0.15, s * 0.035, 0, 0, 6.283); ex.fill();
        ex.fillRect(px - s * 0.04, yH - s * 0.23, s * 0.14, s * 0.07);
      }
      if (noche > 0.25) {                                           // su velita
        const vx = px + s * 0.17, vy = yH + s * 0.13, br = anim ? 0.75 + 0.25 * Math.sin(t / 140 + fase * 3) : 1;
        ex.fillStyle = `rgba(255,200,110,${0.28 * noche * br * a})`; ex.beginPath(); ex.arc(vx, vy, s * 0.22, 0, 6.283); ex.fill();
        ex.fillStyle = `rgba(255,240,190,${noche * br * a})`; ex.beginPath(); ex.arc(vx, vy, Math.max(0.7, s * 0.045), 0, 6.283); ex.fill();
      }
    }
    ex.restore();
  }
  // ============ Paisajes de las capitales ============
  // Cada uno se pinta en su lienzo aparte (pre), como la Basílica: en cada cuadro solo se copia, y se rehace si cambia el tamaño,
  // la luz, la niebla o el tono del paisaje. Lo que se mueve (la bandera, los autos, las balizas) se pinta encima en cada cuadro.
  // Están pensados para leerse por la silueta y el color: en el celular, cada unidad de dibujo es más o menos un píxel.
  const eHitoGeo = {};
  const eCaminos = new Map();                                       // por ciudad: de qué lado y por dónde baja el camino del suelo (lo usan los faroles de Navidad)
  const caminoPx = (c, v, yAgua) => { const u = c.u0 + (c.u1 - c.u0) * v * v; return [c.lado > 0 ? eW * u : eW * (0.94 - u), yAgua + (eH - yAgua) * v, eW * (0.008 + 0.075 * v)]; };
  function caminoAlHito(zona, yAgua, kLuz, kNb, T) {               // el tramo del camino que sube por la loma hasta el pie del hito (el resto va en el suelo): no queda cortado
    if (!zona || zona.rio || zona.fondo === 'ciudad' || !eCaminos.has(ciudadPaisaje())) return;
    const xh = lomaAlta(), bh = altColina(xh) + eH * 0.03, y1 = yAgua - eH * 0.015; if (bh >= y1) return;
    const os = 1 - kLuz, cam = zona.fondo === 'chaco' ? '#d8cca8' : '#a9482a', col = zona.fondo === 'chaco' ? mezcla(T[2], '#b8a868', 0.45) : T[2];
    ex.fillStyle = mezcla(mezcla(mezcla(cam, col, 0.15 + os * 0.5), '#cfd6da', kNb * 0.4), NOCHE_HITO, os * 0.25);
    const w0 = eW * 0.004, w1 = eW * 0.0085;
    ex.beginPath(); ex.moveTo(xh - w0, bh); ex.lineTo(xh + w0, bh); ex.lineTo(xh + w1, y1 + eH * 0.02); ex.lineTo(xh - w1, y1 + eH * 0.02); ex.closePath(); ex.fill();
  }
  function veredaNavidad(zona, yAgua, t, fija, kLuz) {             // Navidad en la ciudad: guirnaldas entre los faroles de la vereda y un moño rojo en cada poste
    const noche = 1 - kLuz, y1 = eH * 0.93, cable = 'rgba(30,36,30,0.85)', g = Math.max(1, eH * 0.006);
    const top = k => [eW * (0.05 + k * 0.19) + g * 0.5, y1 - eH * 0.17];
    for (let k = 0; k < 6; k++) {
      const [px, py] = top(k), by = py + eH * 0.035;
      ex.fillStyle = mezcla('#d02a2a', NOCHE_HITO, noche * 0.3);
      ex.beginPath(); ex.moveTo(px, by); ex.lineTo(px - g * 3, by - g * 1.8); ex.lineTo(px - g * 3, by + g * 1.8); ex.closePath(); ex.moveTo(px, by); ex.lineTo(px + g * 3, by - g * 1.8); ex.lineTo(px + g * 3, by + g * 1.8); ex.closePath(); ex.fill();
      ex.fillRect(px - g * 0.5, by, g, g * 3.5);
      if (k < 5) { const a = top(k), b = top(k + 1); guirnalda(() => a, () => b, 0, 0, t + k * 500, noche, cable, k * 3, fija, kLuz, k % 2 === 0); }
    }
    ex.globalAlpha = 1;
  }
  function farolesNavidad(zona, yAgua, t, fija, kLuz) {            // Navidad en el campo: faroles plantados a los dos lados del camino, con moño rojo y guirnaldas entre poste y poste
    const c = eCaminos.get(ciudadPaisaje()); if (!c) return;
    const noche = 1 - kLuz, cable = 'rgba(30,36,30,0.85)', poste = mezcla('#2a2e30', NOCHE_HITO, noche * 0.3), vs = eW < 700 ? [0.3, 0.75] : [0.22, 0.48, 0.82];
    for (const lado of [-1, 1]) {
      const tops = vs.map(v => { const [x, y, w] = caminoPx(c, v, yAgua), px = x + lado * (w * 0.5 + eW * 0.012 + eW * 0.03 * v), hP = eH * (0.05 + 0.2 * v); return [px, y, hP]; });
      tops.forEach(([px, y, hP], k) => {
        const g = Math.max(1, hP * 0.04);
        ex.fillStyle = 'rgba(0,0,0,0.2)'; ex.beginPath(); ex.ellipse(px, y, g * 3, g, 0, 0, 6.283); ex.fill();
        ex.fillStyle = poste; ex.fillRect(px - g / 2, y - hP, g, hP); ex.fillRect(px - g * 1.5, y - g * 2, g * 3, g * 2);
        const lx = px, ly = y - hP - g * 2.2;                       // el farol: la caja con su vidrio encendido y el techito
        if (noche > 0.3) { const gl = ex.createRadialGradient(lx, ly, 0, lx, ly, hP * 0.45); gl.addColorStop(0, `rgba(255,214,140,${0.45 * noche})`); gl.addColorStop(1, 'rgba(255,214,140,0)'); ex.fillStyle = gl; ex.fillRect(lx - hP * 0.45, ly - hP * 0.45, hP * 0.9, hP * 0.9); }
        ex.fillStyle = poste; ex.fillRect(lx - g * 1.6, ly - g * 2.4, g * 3.2, g * 4.2);
        ex.fillStyle = mezcla('#fff0c0', '#e8d6a8', kLuz * 0.6); ex.fillRect(lx - g, ly - g * 1.8, g * 2, g * 3);
        ex.fillStyle = poste; ex.beginPath(); ex.moveTo(lx - g * 2.2, ly - g * 2.4); ex.lineTo(lx, ly - g * 3.8); ex.lineTo(lx + g * 2.2, ly - g * 2.4); ex.closePath(); ex.fill();
        ex.fillStyle = mezcla('#d02a2a', NOCHE_HITO, noche * 0.3); const by = y - hP * 0.78;   // el moño rojo
        ex.beginPath(); ex.moveTo(px, by); ex.lineTo(px - g * 2.6, by - g * 1.6); ex.lineTo(px - g * 2.6, by + g * 1.6); ex.closePath(); ex.moveTo(px, by); ex.lineTo(px + g * 2.6, by - g * 1.6); ex.lineTo(px + g * 2.6, by + g * 1.6); ex.closePath(); ex.fill();
        ex.fillRect(px - g * 0.4, by, g * 0.8, g * 3); ex.fillStyle = mezcla('#ffd700', NOCHE_HITO, noche * 0.2); ex.fillRect(px - g * 0.6, by - g * 0.6, g * 1.2, g * 1.2);
      });
      for (let k = 0; k + 1 < tops.length; k++) {                    // la guirnalda cuelga de la cruceta de un poste al siguiente
        const [ax, ay, ah] = tops[k], [bx, by, bh] = tops[k + 1];
        guirnalda(() => [ax, ay - ah * 0.88], () => [bx, by - bh * 0.88], 0, 0, t + k * 400 + (lado > 0 ? 900 : 0), noche, cable, k * 3 + (lado > 0 ? 5 : 0), fija, kLuz, k === tops.length - 2);
      }
    }
    ex.globalAlpha = 1;
  }
  function hitoPre(nombre, x0, y0, an, al, noche, kNb, T, armar) {
    x0 = Math.floor(x0); y0 = Math.floor(y0); an = Math.ceil(an) + 1; al = Math.ceil(al) + 1;
    const geo = [x0, y0, an, al, eD].join('x'), clave = [geo, Math.round(noche * 20), Math.round(kNb * 10), T[1]].join('|');
    const c = pre(nombre, clave, an, al, geo !== eHitoGeo[nombre], g => { g.translate(-x0, -y0); armar(g); });
    ex.drawImage(c, x0, y0, an, al);
    eHitoGeo[nombre] = geo;
  }
  const lomaAlta = () => { let x = eW * 0.47; for (let q = 0.38; q <= 0.52; q += 0.005) if (altColina(eW * q) < altColina(x)) x = eW * q; return x; };
  const tamHito = () => limitar(eW * 0.05, eH * 0.19, eH * 0.25) * (zonaEscena() ? 1.3 : 1);   // con zona, un poco más grande: es el centro de la postal
  const NOCHE_HITO = '#1a2238';
  // una pared clara: de día toma algo del paisaje; de noche, la luz cálida de los reflectores; con niebla, se agrisa
  const paredHito = (col, noche, kNb, T) => mezcla(mezcla(mezcla(col, T[1], 0.2 + noche * 0.25), '#f3dfb4', noche * 0.45), '#cfd6da', kNb * 0.4);
  // algo lejano y sin reflectores (puentes, edificios): se tiñe del paisaje, y de noche se apaga hacia el azul del cielo
  const lejosHito = (col, noche, kNb, T, k = 0.3) => mezcla(mezcla(mezcla(col, T[0], k), NOCHE_HITO, noche * 0.62), '#cfd6da', kNb * 0.45);
  const luzHito = (noche, a = 1) => `rgba(255,208,130,${(0.5 + 0.45 * noche) * a})`;
  function lomaHito(g, x, base, L, h, yAgua, col) {                // la loma bajo el edificio: tierra del color de la colina hasta el agua
    g.fillStyle = col; g.beginPath(); g.moveTo(x - L * 1.6, yAgua + 2); g.quadraticCurveTo(x - L * 0.9, base + h * 0.02, x - L * 0.62, base);
    g.lineTo(x + L * 0.62, base); g.quadraticCurveTo(x + L * 0.9, base + h * 0.02, x + L * 1.6, yAgua + 2); g.closePath(); g.fill();
  }
  function monteHito(g, x, base, h, w, T, n, desde = 0.42, libre = null) {   // árboles del monte delante de la base, a los costados
    const rr = eH * 0.011, R = semilla(n);
    for (const [col, dx, dy, k] of [[oscuro(T[1], 0.3), 0.15, 0.2, 1], [oscuro(T[1], 0.12), 0, 0, 0.9], [claro(T[1], 0.06), -0.3, -0.35, 0.4]]) {
      g.fillStyle = col; g.beginPath();
      for (let i = 0; i < 26; i++) {
        const ld = i % 2 ? 1 : -1, px = x + ld * w * (desde + R() * 0.55), py = base + h * (0.02 + R() * 0.12), r = rr * (0.8 + R() * 0.7);
        if (libre && Math.abs(px - libre) < h * 0.08 + r) continue;
        g.moveTo(px + dx * r + r * k, py + dy * r); g.arc(px + dx * r, py + dy * r, r * k, 0, 6.283);
      }
      g.fill();
    }
  }
  function palmeraHito(g, x, y, alto, col) {                         // palmera chica: tronco apenas curvo y un penacho de hojas que caen
    g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = Math.max(0.7, alto * 0.06);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + alto * 0.08, y - alto * 0.5, x + alto * 0.04, y - alto); g.stroke();
    g.lineWidth = Math.max(0.6, alto * 0.05);
    const tx = x + alto * 0.04, ty = y - alto;
    for (const [a, l] of [[-2.7, 0.42], [-2.2, 0.5], [-1.6, 0.36], [-1.0, 0.5], [-0.45, 0.42]]) {
      const ex2 = tx + Math.cos(a) * alto * l, ey = ty + Math.sin(a) * alto * l * 0.45 + alto * 0.2;
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * alto * l * 0.6, ty + Math.sin(a) * alto * l * 0.7, ex2, ey); g.stroke();
    }
  }
  // autos, camiones y motos que cruzan un puente (de noche, faros y luces traseras). yTab(x): el borde de arriba del tablero
  const COLORES_AUTOS = ['#e9e6df', '#c0392b', '#2f6db3', '#f1c40f', '#7f8c8d', '#ffffff', '#27ae60', '#34495e'];
  function vehiculoPuente(tipo, px, py, largo, alto, sentido, color, noche, kNb, T) {   // de costado: la carrocería, los vidrios y las ruedas (el frente mira hacia donde va)
    const X = r => px + sentido * r * largo, rueda = lejosHito('#1c1c1e', noche, kNb, T, 0.1), llanta = lejosHito('#b8bcc0', noche, kNb, T, 0.15), vidrio = lejosHito(noche > 0.4 ? '#f0d890' : '#9ec4dc', noche * 0.4, kNb, T, 0.15);
    const ruedas = (us, r) => { for (const q of us) { ex.fillStyle = rueda; ex.beginPath(); ex.arc(X(q), py - r, r, 0, 6.283); ex.fill(); ex.fillStyle = llanta; ex.beginPath(); ex.arc(X(q), py - r, r * 0.45, 0, 6.283); ex.fill(); } };
    const poli = (pts, c) => { ex.fillStyle = c; ex.beginPath(); for (const [r, y] of pts) ex.lineTo(X(r), y); ex.closePath(); ex.fill(); };
    if (tipo === 1) {                                                  // el auto: capó, techo inclinado y baúl
      const r = alto * 0.2;
      poli([[-0.5, py - r * 0.9], [-0.5, py - alto * 0.5], [-0.3, py - alto * 0.56], [-0.18, py - alto], [0.14, py - alto], [0.3, py - alto * 0.58], [0.5, py - alto * 0.5], [0.5, py - r * 0.9]], color);
      poli([[-0.24, py - alto * 0.58], [-0.15, py - alto * 0.9], [-0.03, py - alto * 0.9], [-0.03, py - alto * 0.58]], vidrio);
      poli([[0.01, py - alto * 0.58], [0.01, py - alto * 0.9], [0.12, py - alto * 0.9], [0.24, py - alto * 0.58]], vidrio);
      ex.fillStyle = oscuro(color, 0.25); ex.fillRect(Math.min(X(-0.5), X(0.5)), py - alto * 0.3, largo, Math.max(0.6, alto * 0.05));
      ruedas([-0.3, 0.3], r);
    } else if (tipo === 2) {                                           // el camión: la cabina adelante y la caja atrás
      const r = alto * 0.13, caja = lejosHito('#e4e0d4', noche, kNb, T, 0.15);
      poli([[-0.5, py - r * 1.2], [-0.5, py - alto], [0.2, py - alto], [0.2, py - r * 1.2]], caja);
      ex.fillStyle = oscuro(caja, 0.15); ex.fillRect(Math.min(X(-0.5), X(0.2)), py - r * 1.5, largo * 0.7, Math.max(0.6, alto * 0.05));
      poli([[0.23, py - r * 1.2], [0.23, py - alto * 0.78], [0.4, py - alto * 0.78], [0.5, py - alto * 0.5], [0.5, py - r * 1.2]], color);
      poli([[0.33, py - alto * 0.5], [0.33, py - alto * 0.72], [0.39, py - alto * 0.72], [0.46, py - alto * 0.5]], vidrio);
      ruedas([-0.4, -0.27, 0.38], r);
    } else {                                                           // la moto con su conductor de casco
      const r = alto * 0.22;
      ex.strokeStyle = color; ex.lineWidth = Math.max(0.8, alto * 0.14); ex.beginPath(); ex.moveTo(X(-0.35), py - r); ex.lineTo(X(0), py - alto * 0.45); ex.lineTo(X(0.35), py - r); ex.moveTo(X(0.2), py - alto * 0.45); ex.lineTo(X(0.28), py - alto * 0.7); ex.stroke();
      ex.strokeStyle = lejosHito('#2a3a4a', noche, kNb, T, 0.15); ex.lineWidth = Math.max(0.8, alto * 0.16); ex.beginPath(); ex.moveTo(X(-0.05), py - alto * 0.5); ex.lineTo(X(0.02), py - alto * 0.95); ex.stroke();
      ex.fillStyle = color; ex.beginPath(); ex.arc(X(0.06), py - alto * 1.05, alto * 0.13, 0, 6.283); ex.fill();
      ruedas([-0.35, 0.35], r);
    }
  }
  function traficoPuente(xa, xb, yTab, h, t, anim, noche, kNb, T, n, escala) {
    const L = xb - xa;
    for (let i = 0; i < n; i++) {
      const sentido = i % 2 ? 1 : -1, tipo = i % 5 === 2 ? 2 : i % 7 === 4 ? 0 : 1;   // 0 moto, 1 auto, 2 camión
      const vel = (tipo === 2 ? 0.75 : 1) * (0.9 + (i * 37 % 10) / 50), u0 = ((i * 0.618) % 1);
      let u = anim ? (u0 + sentido * t * vel / (L * 260)) % 1 : u0; if (u < 0) u += 1;
      const px = xa + u * L, largo = h * escala * [0.08, 0.13, 0.22][tipo], alto = h * escala * [0.07, 0.05, 0.088][tipo];
      const py = yTab(px) - (sentido > 0 ? 0 : h * escala * 0.012);   // los que van para un lado, apenas más lejos
      const a = Math.min(1, u * 12, (1 - u) * 12); if (a <= 0.02) continue;
      ex.globalAlpha = a;
      vehiculoPuente(tipo, px, py, largo, alto, sentido, lejosHito(COLORES_AUTOS[(i * 3) % COLORES_AUTOS.length], noche, kNb, T, 0.15), noche, kNb, T);
      if (noche > 0.3) {
        const fx = px + sentido * largo / 2, bx = px - sentido * largo / 2, r = Math.max(0.7, h * escala * 0.014);
        ex.fillStyle = `rgba(255,236,180,${noche})`; ex.beginPath(); ex.arc(fx, py - alto * 0.45, r, 0, 6.283); ex.fill();
        ex.fillStyle = `rgba(255,70,50,${0.85 * noche})`; ex.beginPath(); ex.arc(bx, py - alto * 0.45, r * 0.8, 0, 6.283); ex.fill();
      }
    }
    ex.globalAlpha = 1;
  }

  // --- Asunción: el Palacio de López, blanco y neoclásico, con su torre del mirador, las galerías de arcos y la bandera ---
  function palacioEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.8, base = altColina(x) + eH * 0.03, y0 = base - h * 1.65;
    hitoPre('palacio', x - w * 1.3, y0, w * 2.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarPalacio(g, x, base, h, w, noche, kNb, T, yAgua));
    // la bandera roja, blanca y azul, que flamea en el mástil de la torre
    const mx = x + h * 0.004, my = base - h * 1.2, fw = h * 0.19, fh = h * 0.12, ola = k => anim ? Math.sin(k * 2.4 - t / 260) * fh * 0.1 * k : fh * 0.05 * k;
    const os = noche * 0.3;
    ['#d52b1e', '#ffffff', '#0038a8'].forEach((col, j) => {
      ex.fillStyle = mezcla(mezcla(col, '#cfd6da', kNb * 0.4), NOCHE_HITO, os); ex.beginPath();
      for (let k = 0; k <= 6; k++) ex.lineTo(mx + fw * k / 6, my + fh * j / 3 + ola(k / 6));
      for (let k = 6; k >= 0; k--) ex.lineTo(mx + fw * k / 6, my + fh * (j + 1) / 3 + ola(k / 6));
      ex.closePath(); ex.fill();
    });
  }
  function armarPalacio(g, x, base, h, w, noche, kNb, T, yAgua) {
    const pared = paredHito('#f7f2e6', noche, kNb, T), lado = oscuro(pared, 0.13), luzC = claro(pared, 0.45), raya = oscuro(pared, 0.32);
    const hueco = noche > 0.3 ? luzHito(noche) : mezcla(oscuro(pared, 0.45), '#56657a', 0.35);      // las galerías: sombra de día, luz de noche
    const vidrio = noche > 0.3 ? luzHito(noche, 0.9) : mezcla(oscuro(pared, 0.55), '#3b4d66', 0.4);
    const rect = (x1, y1, ww, hh, col) => { g.fillStyle = col; g.fillRect(x1, y1, ww, hh); };
    const arcoV = (cx, y, ww, hh) => { g.beginPath(); g.moveTo(cx - ww / 2, y); g.lineTo(cx - ww / 2, y - hh + ww / 2); g.arc(cx, y - hh + ww / 2, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, y); g.closePath(); g.fill(); };
    const balaustrada = (x1, x2, y) => {                             // cornisa con luz, la fila de balaustres y el pasamanos
      rect(x1 - h * 0.008, y - h * 0.004, x2 - x1 + h * 0.016, h * 0.016, luzC);
      g.fillStyle = pared; for (let px = x1 + h * 0.008; px < x2 - h * 0.006; px += h * 0.022) g.fillRect(px, y - h * 0.032, h * 0.009, h * 0.028);
      rect(x1, y - h * 0.04, x2 - x1, h * 0.01, luzC);
    };
    if (noche > 0.05) {                                             // el resplandor de los reflectores
      const gr = g.createRadialGradient(x, base - h * 0.4, 0, x, base - h * 0.4, h * 1.6); gr.addColorStop(0, `rgba(255,214,150,${0.3 * noche})`); gr.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = gr; g.fillRect(x - h * 1.6, base - h * 2, h * 3.2, h * 3.2);
    }
    const L = w * 0.78;
    lomaHito(g, x, base, L, h, yAgua, oscuro(T[1], 0.06));
    {                                                               // el jardín: césped claro delante y el camino al centro, que baja hacia la bahía
      rect(x - L * 0.62, base - h * 0.012, L * 1.24, h * 0.04, mezcla(claro(T[1], 0.14), '#a9c97c', 0.25 * (1 - noche)));
      g.fillStyle = mezcla(mezcla(T[1], '#e6d6ae', 0.55), NOCHE_HITO, noche * 0.4); g.beginPath();
      g.moveTo(x - h * 0.05, base); g.lineTo(x + h * 0.05, base); g.lineTo(x + h * 0.16, yAgua + 2); g.lineTo(x - h * 0.16, yAgua + 2); g.closePath(); g.fill();
    }
    const yW = base - h * 0.34, yP = base - h * 0.165, pw = w * 0.12, cw = w * 0.27, sp = h * 0.075;
    // las dos alas: dos pisos de galerías (arcos abajo, ventanas con balcón arriba), con la cornisa del medio y la balaustrada
    rect(x - w / 2, yW, w, h * 0.34, pared);
    for (const s of [-1, 1]) {
      const xi = x + s * cw / 2, xf = x + s * (w / 2 - pw), n = Math.max(3, Math.round(Math.abs(xf - xi) / sp)), paso = (xf - xi) / n;
      for (let k = 0; k < n; k++) {
        const cx = xi + paso * (k + 0.5);
        g.fillStyle = hueco; arcoV(cx, base, Math.abs(paso) * 0.64, h * 0.13);
        g.fillStyle = vidrio; arcoV(cx, yP - h * 0.02, Math.abs(paso) * 0.42, h * 0.1);
        rect(cx - Math.abs(paso) * 0.32, yP - h * 0.025, Math.abs(paso) * 0.64, h * 0.008, luzC);     // el balconcito
        const px = xi + paso * k; rect(px - h * 0.005, yW + h * 0.012, h * 0.01, base - yW - h * 0.012, luzC);   // las pilastras entre arco y arco
        rect(px + h * 0.004 * Math.sign(paso), yW + h * 0.012, h * 0.003, base - yW - h * 0.012, raya);
      }
    }
    rect(x - w / 2, yP - h * 0.006, w, h * 0.014, luzC);
    rect(x - w / 2, yP + h * 0.008, w, h * 0.006, raya);
    rect(x - w / 2, yW, w, h * 0.012, raya);
    rect(x - w / 2, yW + h * 0.012, w, h * 0.008, oscuro(pared, 0.18));                         // la sombra que tira la cornisa
    balaustrada(x - w / 2, x + w / 2, yW);
    // los pabellones de las puntas, apenas más altos, con frontón
    for (const s of [-1, 1]) {
      const cx = x + s * (w / 2 - pw / 2), top = base - h * 0.4;
      rect(cx - pw / 2, top, pw, h * 0.4, pared);
      rect(cx + pw / 2 - pw * 0.18, top, pw * 0.18, h * 0.4, lado);
      g.fillStyle = hueco; arcoV(cx, base, pw * 0.42, h * 0.14);
      g.fillStyle = vidrio; arcoV(cx, yP - h * 0.02, pw * 0.3, h * 0.11);
      rect(cx - pw / 2 - h * 0.006, top - h * 0.004, pw + h * 0.012, h * 0.016, luzC);
      g.fillStyle = luzC; g.beginPath(); g.moveTo(cx - pw / 2 - h * 0.006, top); g.lineTo(cx, top - h * 0.07); g.lineTo(cx + pw / 2 + h * 0.006, top); g.closePath(); g.fill();
      g.fillStyle = pared; g.beginPath(); g.moveTo(cx - pw * 0.34, top - h * 0.008); g.lineTo(cx, top - h * 0.052); g.lineTo(cx + pw * 0.34, top - h * 0.008); g.closePath(); g.fill();
    }
    // el cuerpo del centro, con tres arcos grandes y su balaustrada
    {
      const top = base - h * 0.41;
      rect(x - cw / 2, top, cw, h * 0.41, pared);
      rect(x + cw / 2 - cw * 0.08, top, cw * 0.08, h * 0.41, lado);
      for (const k of [-1, 0, 1]) {
        g.fillStyle = hueco; arcoV(x + k * cw * 0.28, base, cw * 0.17, h * 0.15);
        g.fillStyle = vidrio; arcoV(x + k * cw * 0.28, yP - h * 0.02, cw * 0.12, h * 0.12);
      }
      rect(x - cw / 2, yP - h * 0.006, cw, h * 0.014, luzC);
      balaustrada(x - cw / 2, x + cw / 2, top);
    }
    // la torre del mirador: tres cuerpos que se angostan, con ventanas en arco, la cupulita y el mástil
    const pisos = [[0.41, 0.6, 0.068], [0.6, 0.76, 0.056], [0.76, 0.88, 0.046]];
    pisos.forEach(([a, b, m], j) => {
      const y1 = base - h * b, alto = h * (b - a), ww = w * m * 2;
      rect(x - ww / 2, y1, ww, alto, pared);
      rect(x + ww / 2 - ww * 0.16, y1, ww * 0.16, alto, lado);
      g.fillStyle = j === 2 ? hueco : vidrio;
      if (j === 0) arcoV(x, base - h * a - h * 0.025, ww * 0.34, alto * 0.7);
      else for (const k of [-1, 1]) arcoV(x + k * ww * 0.22, base - h * a - h * 0.02, ww * 0.26, alto * 0.62);
      if (j < 2) balaustrada(x - ww / 2 - h * 0.008, x + ww / 2 + h * 0.008, y1);
      else rect(x - ww / 2 - h * 0.01, y1 - h * 0.006, ww + h * 0.02, h * 0.016, luzC);
    });
    {
      const cy = base - h * 0.885, rx = w * 0.042, ry = h * 0.07;
      const gr = g.createLinearGradient(x - rx, 0, x + rx, 0); gr.addColorStop(0, luzC); gr.addColorStop(0.5, pared); gr.addColorStop(1, oscuro(pared, 0.22));
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, cy, rx, ry, 0, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = oscuro(pared, 0.5); g.lineWidth = Math.max(0.6, h * 0.012); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, cy - ry); g.lineTo(x, base - h * 1.22); g.stroke();
      g.fillStyle = noche > 0.3 ? '#ffe7a8' : '#d9b25a'; g.beginPath(); g.arc(x, base - h * 1.225, Math.max(0.7, h * 0.012), 0, 6.283); g.fill();
    }
    // la escalinata de la entrada
    for (let k = 0; k < 3; k++) { const ew = cw * (0.62 + k * 0.12); rect(x - ew / 2, base + k * h * 0.014, ew, h * 0.014, k % 2 ? oscuro(pared, 0.08) : claro(pared, 0.1)); }
    // palmeras del jardín y el monte a los costados
    const colP = mezcla(oscuro(T[1], 0.35), NOCHE_HITO, noche * 0.3);
    for (const [dx, k] of [[-0.62, 1], [-0.7, 0.8], [0.62, 0.95], [0.71, 0.75]]) palmeraHito(g, x + dx * w, base + h * 0.03, h * 0.42 * k, colP);
    monteHito(g, x, base, h, w, T, 91, 0.6, x);
  }

  // --- Encarnación: la playa de la costanera, con sombrillas y faroles, y atrás el puente San Roque González, atirantado, hacia Posadas ---
  const geoEncarnacion = () => {
    const h = tamHito(), x = eW * 0.44, yP = eH * 0.6, pA = x - h * 1.3, pB = x + h * 0.55, xm = (pA + pB) / 2;
    const c = (eH * 0.672 - yP) / ((xm - eW * 0.06) ** 2), yTab = px => yP + c * (px - xm) ** 2;   // el tablero sube en curva hacia el tramo principal
    return { h, x, yP, pA, pB, yTab, alto: h * 0.92 };
  };
  function encarnacionEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoEncarnacion(), { h, pA, pB, yTab, alto } = G, y0 = G.yP - alto - h * 0.1;
    hitoPre('encarnacion', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarEncarnacion(g, G, noche, kNb, T, yAgua));
    traficoPuente(eW * 0.06, eW * 0.98, px => yTab(px) - h * 0.012, h, t, anim, noche, kNb, T, 7, 0.95);
    if (noche > 0.2) for (const px of [pA, pB]) {                    // las balizas rojas en la punta de las torres
      const a = anim ? (Math.sin(t / 600 + px) > 0.2 ? 1 : 0.25) : 1, py = yTab(px) - alto;
      ex.fillStyle = `rgba(255,60,40,${0.3 * noche * a})`; ex.beginPath(); ex.arc(px, py, h * 0.05, 0, 6.283); ex.fill();
      ex.fillStyle = `rgba(255,120,100,${noche * a})`; ex.beginPath(); ex.arc(px, py, Math.max(0.8, h * 0.014), 0, 6.283); ex.fill();
    }
  }
  function armarEncarnacion(g, G, noche, kNb, T, yAgua) {
    const { h, x, pA, pB, yTab, alto } = G, xa = eW * 0.06, xb = eW * 0.98, grosor = h * 0.035;
    const hormigon = lejosHito('#e4e6e6', noche, kNb, T, 0.32), sombra = oscuro(hormigon, 0.3), tirante = lejosHito('#f4f6f6', noche, kNb, T, 0.4);
    // las pilas que sostienen el tablero (abajo las tapa la playa)
    g.fillStyle = sombra;
    for (let px = xa + h * 0.2; px < xb; px += h * 0.3) if (Math.abs(px - pA) > h * 0.1 && Math.abs(px - pB) > h * 0.1) g.fillRect(px - h * 0.012, yTab(px), h * 0.024, yAgua - yTab(px) + 2);
    // los tirantes en abanico, de la punta de cada torre al tablero
    g.strokeStyle = tirante; g.lineWidth = Math.max(0.55, h * 0.008); g.globalAlpha = 0.92; g.beginPath();
    for (const px of [pA, pB]) for (let k = 1; k <= 7; k++) for (const s of [-1, 1]) {
      const d = s * h * (0.12 + k * 0.105), ya = yTab(px) - alto * (0.97 - k * 0.035);
      g.moveTo(px, ya); g.lineTo(px + d, yTab(px + d));
    }
    g.stroke(); g.globalAlpha = 1;
    // el tablero, con su sombra abajo y la baranda con luz
    g.fillStyle = hormigon; g.beginPath();
    for (let px = xa; px <= xb + 1; px += 4) g.lineTo(px, yTab(px));
    for (let px = xb; px >= xa - 1; px -= 4) g.lineTo(px, yTab(px) + grosor);
    g.closePath(); g.fill();
    g.strokeStyle = sombra; g.lineWidth = Math.max(0.6, grosor * 0.35); g.beginPath();
    for (let px = xa; px <= xb + 1; px += 4) g.lineTo(px, yTab(px) + grosor * 0.85);
    g.stroke();
    // las dos torres: finas, se angostan hacia arriba
    for (const px of [pA, pB]) {
      const yb = yAgua + 2, yt = yTab(px) - alto;
      g.fillStyle = hormigon; g.beginPath(); g.moveTo(px - h * 0.038, yb); g.lineTo(px - h * 0.02, yt); g.lineTo(px + h * 0.02, yt); g.lineTo(px + h * 0.038, yb); g.closePath(); g.fill();
      g.fillStyle = sombra; g.beginPath(); g.moveTo(px + h * 0.006, yt); g.lineTo(px + h * 0.02, yt); g.lineTo(px + h * 0.038, yb); g.lineTo(px + h * 0.01, yb); g.closePath(); g.fill();
      g.fillStyle = claro(hormigon, 0.25); g.beginPath(); g.moveTo(px - h * 0.02, yt); g.lineTo(px - h * 0.012, yt); g.lineTo(px - h * 0.024, yb); g.lineTo(px - h * 0.038, yb); g.closePath(); g.fill();
      g.fillStyle = oscuro(hormigon, 0.12); g.fillRect(px - h * 0.022, yt - h * 0.012, h * 0.044, h * 0.014);                  // el remate de la torre
      g.fillRect(px - h * 0.03, yTab(px) + grosor, h * 0.06, h * 0.012);                                  // la viga bajo el tablero
    }
    if (noche > 0.3) {                                              // los faroles del puente, en fila
      g.fillStyle = `rgba(255,214,140,${0.9 * noche})`;
      for (let px = xa + h * 0.06; px < xb; px += h * 0.13) { g.beginPath(); g.arc(px, yTab(px) - h * 0.012, Math.max(0.6, h * 0.01), 0, 6.283); g.fill(); }
      g.strokeStyle = `rgba(255,214,140,${0.12 * noche})`; g.lineWidth = h * 0.04; g.beginPath();
      for (let px = xa; px <= xb + 1; px += 4) g.lineTo(px, yTab(px) - h * 0.01);
      g.stroke();
    }
    // la costanera, que sigue la curva de la bahía: la barranca verde, la vereda clara con palmeras y faroles; delante, la playa en media luna
    const xi = x - h * 1.95, xf = x + h * 1.5, yC0 = eH * 0.688;
    const yC = px => yC0 + h * 0.05 * Math.sin(limitar((px - xi) / (xf - xi), 0, 1) * Math.PI) - h * 0.02;
    const arena = mezcla(mezcla(mezcla('#f2d9a2', T[1], 0.08), '#2e2c48', noche * 0.62), '#cfd6da', kNb * 0.35);
    const curva = (g2, dy, ida) => { for (let i = 0; i <= 24; i++) { const px = ida ? xi + (xf - xi) * i / 24 : xf - (xf - xi) * i / 24; g2.lineTo(px, yC(px) + dy); } };
    g.fillStyle = oscuro(T[1], 0.06); g.beginPath(); g.moveTo(xi - h * 0.7, yAgua + 2); g.quadraticCurveTo(xi - h * 0.3, yC(xi) - h * 0.04, xi, yC(xi) - h * 0.05);
    curva(g, -h * 0.05, true); g.quadraticCurveTo(xf + h * 0.3, yC(xf) - h * 0.04, xf + h * 0.7, yAgua + 2); g.closePath(); g.fill();
    const colP = mezcla(oscuro(T[1], 0.32), NOCHE_HITO, noche * 0.3);
    for (const [u, k] of [[0.04, 0.9], [0.3, 1], [0.62, 0.85], [0.95, 1]]) { const px = xi + (xf - xi) * u; palmeraHito(g, px, yC(px) - h * 0.015, h * 0.34 * k, colP); }
    g.fillStyle = mezcla(mezcla('#dcd8d0', T[1], 0.15), NOCHE_HITO, noche * 0.5); g.beginPath();   // la vereda
    curva(g, -h * 0.022, true); curva(g, h * 0.008, false); g.closePath(); g.fill();
    g.fillStyle = mezcla(mezcla('#a9a49a', T[1], 0.15), NOCHE_HITO, noche * 0.5); g.beginPath();   // el borde del murito
    curva(g, h * 0.008, true); curva(g, h * 0.02, false); g.closePath(); g.fill();
    {                                                               // la arena: clara arriba y mojada abajo; las puntas se afinan hasta el agua
      const gr = g.createLinearGradient(0, yC0, 0, yAgua); gr.addColorStop(0, claro(arena, 0.1)); gr.addColorStop(0.75, arena); gr.addColorStop(1, oscuro(arena, 0.18));
      g.fillStyle = gr; g.beginPath(); g.moveTo(xi - h * 0.6, yAgua + 2); g.quadraticCurveTo(xi - h * 0.15, yC(xi) + h * 0.03, xi, yC(xi) + h * 0.02);
      curva(g, h * 0.02, true); g.quadraticCurveTo(xf + h * 0.15, yC(xf) + h * 0.03, xf + h * 0.6, yAgua + 2); g.closePath(); g.fill();
      g.strokeStyle = mezcla('#ffffff', arena, 0.3 + noche * 0.3); g.lineWidth = Math.max(0.6, h * 0.012); g.globalAlpha = 0.75; g.beginPath();   // la espuma en la orilla
      for (let px = xi - h * 0.35; px <= xf + h * 0.35; px += 3) g.lineTo(px, yAgua - h * 0.012 + Math.sin(px * 0.21) * h * 0.006);
      g.stroke(); g.globalAlpha = 1;
    }
    const colPoste = mezcla(mezcla('#5b6470', T[1], 0.15), NOCHE_HITO, noche * 0.4);
    for (let px = xi + h * 0.18; px < xf; px += h * 0.36) {          // faroles de la costanera (de noche alumbran la arena)
      const yb = yC(px) - h * 0.015, yt = yb - h * 0.17;
      g.fillStyle = colPoste; g.fillRect(px - h * 0.006, yt, Math.max(0.6, h * 0.012), yb - yt);
      g.fillRect(px - h * 0.03, yt, h * 0.06, Math.max(0.6, h * 0.01));
      if (noche > 0.3) {
        const yA = yC(px) + (yAgua - yC(px)) * 0.4, gp = g.createRadialGradient(px, yA, 0, px, yA, h * 0.3); gp.addColorStop(0, `rgba(255,214,150,${0.22 * noche})`); gp.addColorStop(1, 'rgba(255,214,150,0)');
        g.fillStyle = gp; g.fillRect(px - h * 0.3, yC(px), h * 0.6, yAgua - yC(px));
        for (const s of [-1, 1]) {
          const gr = g.createRadialGradient(px + s * h * 0.025, yt + h * 0.012, 0, px + s * h * 0.025, yt + h * 0.012, h * 0.09);
          gr.addColorStop(0, `rgba(255,220,150,${0.45 * noche})`); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr;
          g.fillRect(px + s * h * 0.025 - h * 0.09, yt - h * 0.08, h * 0.18, h * 0.18);
          g.fillStyle = `rgba(255,240,200,${noche})`; g.beginPath(); g.arc(px + s * h * 0.025, yt + h * 0.012, Math.max(0.6, h * 0.01), 0, 6.283); g.fill();
        }
      }
    }
    // sombrillas de colores clavadas en la arena (de noche, cerradas)
    const SOMB = [['#e74c3c', '#ffffff'], ['#f1c40f', '#2e86de'], ['#2e86de', '#ffffff'], ['#e67e22', '#f9e79f'], ['#16a085', '#ffffff'], ['#e74c3c', '#f1c40f']];
    const R = semilla(57);
    for (let i = 0; i < 9; i++) {
      const px = xi + h * 0.25 + (xf - xi - h * 0.5) * (i + R() * 0.6) / 9, py = yC(px) + h * 0.03 + (yAgua - yC(px) - h * 0.03) * (0.35 + R() * 0.4), r = h * (0.08 + R() * 0.015);
      const [c1, c2] = SOMB[i % SOMB.length].map(c => mezcla(mezcla(c, T[1], 0.1), NOCHE_HITO, noche * 0.55));
      g.strokeStyle = colPoste; g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - r * 1.25); g.stroke();
      if (noche > 0.5) { g.fillStyle = c1; g.beginPath(); g.moveTo(px - r * 0.12, py - r * 0.9); g.lineTo(px, py - r * 1.5); g.lineTo(px + r * 0.12, py - r * 0.9); g.closePath(); g.fill(); continue; }
      for (let k = 0; k < 4; k++) {                                 // la tela en gajos de dos colores
        g.fillStyle = k % 2 ? c2 : c1; g.beginPath(); g.moveTo(px, py - r * 1.55);
        g.lineTo(px - r + k * r / 2, py - r * 1.05); g.lineTo(px - r + (k + 1) * r / 2, py - r * 1.05); g.closePath(); g.fill();
      }
      g.fillStyle = oscuro(arena, 0.18); g.beginPath(); g.ellipse(px + r * 0.2, py + r * 0.04, r * 0.7, r * 0.12, 0, 0, 6.283); g.fill();   // su sombra
      if (i % 3 === 1) { g.fillStyle = c2; g.fillRect(px + r * 0.25, py - r * 0.05, r * 0.6, r * 0.16); }            // una toalla
    }
  }

  // --- Ciudad del Este: el Puente de la Amistad, el gran arco de hormigón sobre el Paraná, con el tránsito y los edificios del centro ---
  const geoCde = () => { const h = tamHito(), x = eW * 0.42, S = h * 1.55; return { h, x, S, yT: eH * 0.6 }; };
  function cdeEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoCde(), { h, x, S, yT } = G, y0 = yT - h * 0.95;
    hitoPre('cde', eW * 0.01, y0, eW * 0.98, yAgua + 4 - y0, noche, kNb, T, g => armarCde(g, G, noche, kNb, T, yAgua));
    traficoPuente(eW * 0.01, eW * 0.99, () => yT, h, t, anim, noche, kNb, T, 12, 1.3);
  }
  function armarCde(g, G, noche, kNb, T, yAgua) {
    const { h, x, S, yT } = G, grosor = h * 0.05, xL = x - S, xR = x + S, yS = yAgua - h * 0.06;
    const hormigon = mezcla(lejosHito('#e9e5dc', noche, kNb, T, 0.22), '#ffd9a0', noche * 0.25), sombra = oscuro(hormigon, 0.32);
    // los edificios del centro, del lado paraguayo: altos y apretados, con carteles de colores (de noche, ventanas y carteles prendidos)
    {
      const R = semilla(23), CARTEL = ['#e74c3c', '#2e86de', '#f1c40f', '#27ae60', '#e67e22'], FACH = ['#d9d4c8', '#b9c3ca', '#cbb99c', '#e7e2d6', '#a9b4bd'];
      for (let px = xL - h * 2.2, i = 0; px < xL + h * 0.15; i++) {
        const bw = h * (0.16 + R() * 0.14), bh = h * (0.28 + R() * 0.55) * (px > xL - h * 1.4 ? 1 : 0.75), y1 = yT - bh, col = lejosHito(FACH[i % FACH.length], noche, kNb, T, 0.35);
        g.fillStyle = col; g.fillRect(px, y1, bw, bh + grosor);
        g.fillStyle = oscuro(col, 0.14); g.fillRect(px + bw * 0.8, y1, bw * 0.2, bh + grosor);
        const ven = noche > 0.3 ? null : oscuro(col, 0.3);
        for (let vy = y1 + h * 0.04; vy < yT - h * 0.02; vy += h * 0.045) for (let vx = px + bw * 0.12; vx < px + bw * 0.75; vx += h * 0.04) {
          if (ven) { g.fillStyle = ven; g.fillRect(vx, vy, h * 0.022, h * 0.022); }
          else if (R() < 0.45) { g.fillStyle = `rgba(255,${200 + (R() * 40 | 0)},140,${0.55 + 0.4 * noche})`; g.fillRect(vx, vy, h * 0.022, h * 0.022); }
        }
        if (i % 2 === 0) {                                           // el cartel del negocio
          const c = CARTEL[(i / 2 | 0) % CARTEL.length];
          g.fillStyle = noche > 0.3 ? mezcla(c, '#ffffff', 0.25) : lejosHito(c, noche, kNb, T, 0.2);
          g.fillRect(px + bw * 0.08, y1 + bh * (0.25 + R() * 0.3), bw * 0.7, h * 0.04);
        }
        px += bw + h * 0.01;
      }
    }
    // a cada lado del río, la meseta con su monte y, sobre el cañón, la barranca de piedra rojiza (basalto y tierra colorada) con matas
    const roca = mezcla(mezcla(mezcla('#9a5a40', T[1], 0.14), NOCHE_HITO, noche * 0.6), '#cfd6da', kNb * 0.35), yM = yT + h * 0.13;
    {                                                              // el Paraná en el fondo del cañón, que sigue hasta el río de adelante
      const agua = lejosHito('#4f7590', noche, kNb, T, 0.25), gA = g.createLinearGradient(0, yM, 0, yAgua); gA.addColorStop(0, claro(agua, 0.1)); gA.addColorStop(1, agua);
      g.fillStyle = gA; g.fillRect(x - S - h * 0.2, yM + h * 0.06, S * 2 + h * 0.4, yAgua + 3 - yM - h * 0.06);
      g.strokeStyle = `rgba(255,255,255,${0.12 + 0.12 * (1 - noche)})`; g.lineWidth = Math.max(0.5, h * 0.006); g.beginPath();
      const R = semilla(41); for (let k = 0; k < 14; k++) { const py = yM + h * 0.1 + R() * (yAgua - yM - h * 0.12), px = x + (R() - 0.5) * S * 1.4; g.moveTo(px, py); g.lineTo(px + h * (0.06 + R() * 0.12), py); } g.stroke();
    }
    for (const s of [-1, 1]) {
      const xs = x + s * S, xLejos = s < 0 ? -2 : eW + 2, R = semilla(s > 0 ? 31 : 37);
      g.fillStyle = oscuro(T[1], 0.08); g.beginPath(); g.moveTo(xLejos, yAgua + 2); g.lineTo(xLejos, yM);   // la meseta
      g.lineTo(xs + s * h * 0.5, yM); g.lineTo(xs - s * h * 0.1, yAgua + 2); g.closePath(); g.fill();
      // la cara de piedra: borde de arriba irregular, se angosta hacia el agua
      const cara = [[xs + s * h * 0.5, yM + h * 0.01]];
      for (let k = 1; k <= 6; k++) { const v = k / 6; cara.push([xs + s * h * (0.5 - v * 0.62 + (R() - 0.5) * 0.06), yM + (yAgua + 2 - yM) * v]); }
      const pie = [xs + s * h * 0.95, yAgua + 2], hombro = [xs + s * h * 0.78, yM + h * 0.03];
      const gr = g.createLinearGradient(0, yM, 0, yAgua); gr.addColorStop(0, claro(roca, 0.12)); gr.addColorStop(1, oscuro(roca, 0.25));
      g.fillStyle = gr; g.beginPath(); g.moveTo(...hombro); for (const p of cara) g.lineTo(...p); g.lineTo(...pie);
      g.quadraticCurveTo(xs + s * h * 0.75, yM + (yAgua - yM) * 0.5, ...hombro); g.closePath(); g.fill();
      g.strokeStyle = oscuro(roca, 0.3); g.lineWidth = Math.max(0.5, h * 0.009); g.beginPath();   // las capas del basalto
      for (let k = 1; k <= 4; k++) { const v = k / 5, yy = yM + (yAgua - yM) * v, xa2 = xs + s * h * (0.5 - v * 0.62); g.moveTo(xa2 + s * h * 0.03, yy); g.lineTo(xa2 + s * h * (0.22 + v * 0.12), yy + h * 0.012); }
      g.stroke();
      // matas y monte: arriba en la meseta (copas apretadas), sobre el hombro y al pie de la barranca
      const copas = [];
      for (let px = xs + s * h * 0.42; s < 0 ? px > -10 : px < eW + 10; px += s * h * (0.05 + R() * 0.04)) copas.push([px, yM + h * (0.005 + R() * 0.03), h * (0.035 + R() * 0.03)]);
      for (let k = 0; k < 7; k++) copas.push([xs + s * h * (0.85 + R() * 0.35), yM + (yAgua - yM) * (0.35 + R() * 0.6), h * (0.03 + R() * 0.03)]);
      for (let k = 0; k < 4; k++) { const v = 0.3 + R() * 0.55; copas.push([xs + s * h * (0.5 - v * 0.62 + 0.1), yM + (yAgua - yM) * v, h * (0.018 + R() * 0.015)]); }
      for (const [col, dx, dy, kk] of [[oscuro(T[1], 0.3), 0.15, 0.2, 1], [oscuro(T[1], 0.12), 0, 0, 0.9], [claro(T[1], 0.06), -0.3, -0.35, 0.45]]) {
        g.fillStyle = col; g.beginPath();
        for (const [px, py, r] of copas) { g.moveTo(px + dx * r + r * kk, py + dy * r); g.arc(px + dx * r, py + dy * r, r * kk, 0, 6.283); }
        g.fill();
      }
    }
    // el arco: una franja de hormigón en parábola, más gruesa en los apoyos
    const yArc = (px, k) => { const u = (px - x) / S; return yT + grosor + h * 0.02 + (yS - yT - grosor - h * 0.02) * u * u + k * (0.075 + 0.06 * u * u) * h; };
    g.fillStyle = hormigon; g.beginPath();
    for (let i = 0; i <= 40; i++) { const px = xL + 2 * S * i / 40; g.lineTo(px, yArc(px, 0)); }
    for (let i = 40; i >= 0; i--) { const px = xL + 2 * S * i / 40; g.lineTo(px, yArc(px, 1)); }
    g.closePath(); g.fill();
    g.fillStyle = oscuro(hormigon, 0.18); g.beginPath();                // el intradós, en sombra: el arco tiene cuerpo
    for (let i = 0; i <= 40; i++) { const px = xL + 2 * S * i / 40; g.lineTo(px, yArc(px, 0.62)); }
    for (let i = 40; i >= 0; i--) { const px = xL + 2 * S * i / 40; g.lineTo(px, yArc(px, 1)); }
    g.closePath(); g.fill();
    g.strokeStyle = claro(hormigon, 0.25); g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath();   // la arista de arriba, con luz
    for (let i = 0; i <= 40; i++) { const px = xL + 2 * S * i / 40; g.lineTo(px, yArc(px, 0.05)); }
    g.stroke();
    g.strokeStyle = sombra; g.lineWidth = Math.max(0.6, h * 0.012); g.beginPath();
    for (let i = 0; i <= 40; i++) { const px = xL + 2 * S * i / 40; g.lineTo(px, yArc(px, 1)); }
    g.stroke();
    for (const s2 of [-1, 1]) {                                     // los estribos donde el arco se apoya en la roca
      const ex2 = x + s2 * S; g.fillStyle = oscuro(hormigon, 0.08); g.beginPath();
      g.moveTo(ex2 - s2 * h * 0.06, yArc(ex2 - s2 * h * 0.06, 0) - h * 0.01); g.lineTo(ex2 + s2 * h * 0.08, yArc(ex2, 0) - h * 0.03); g.lineTo(ex2 + s2 * h * 0.1, yS + h * 0.05); g.lineTo(ex2 - s2 * h * 0.04, yS + h * 0.05); g.closePath(); g.fill();
    }
    // las columnas entre el arco y el tablero, y las pilas sobre las barrancas
    g.fillStyle = hormigon;
    for (let k = -6; k <= 6; k++) { if (Math.abs(k) < 2) continue; const px = x + k * S / 7; g.fillRect(px - h * 0.015, yT, h * 0.03, yArc(px, 0) - yT + 1); }
    g.fillStyle = sombra;
    for (let k = -6; k <= 6; k++) { if (Math.abs(k) < 2) continue; const px = x + k * S / 7; g.fillRect(px + h * 0.004, yT + grosor, h * 0.011, yArc(px, 0) - yT - grosor); g.fillRect(px - h * 0.022, yArc(px, 0) - h * 0.008, h * 0.044, h * 0.01); }   // y la zapata sobre el arco
    g.fillStyle = sombra;                                           // las pilas cortas del tablero sobre las mesetas
    for (let px = eW * 0.01; px < eW; px += h * 0.26) if (Math.abs(px - x) > S + h * 0.3) g.fillRect(px - h * 0.014, yT, h * 0.028, yM - yT + h * 0.02);
    // el tablero, de punta a punta, con la baranda
    const xa = eW * 0.01, xb = eW * 0.99;
    g.fillStyle = hormigon; g.fillRect(xa, yT, xb - xa, grosor);
    g.fillStyle = sombra; g.fillRect(xa, yT + grosor * 0.7, xb - xa, grosor * 0.3);
    g.fillStyle = claro(hormigon, 0.3); g.fillRect(xa, yT - h * 0.012, xb - xa, Math.max(0.6, h * 0.01));
    g.fillStyle = sombra; for (let px = xa; px < xb; px += h * 0.05) g.fillRect(px, yT - h * 0.012, Math.max(0.5, h * 0.006), h * 0.012);
    if (noche > 0.3) {                                              // los faroles del puente y la luz que lava el arco desde abajo
      for (let px = xa + h * 0.1; px < xb; px += h * 0.28) {
        g.fillStyle = mezcla(sombra, '#000000', 0.2); g.fillRect(px - h * 0.004, yT - h * 0.12, Math.max(0.6, h * 0.008), h * 0.11);
        const gr = g.createRadialGradient(px, yT - h * 0.12, 0, px, yT - h * 0.12, h * 0.12); gr.addColorStop(0, `rgba(255,214,140,${0.45 * noche})`); gr.addColorStop(1, 'rgba(255,214,140,0)');
        g.fillStyle = gr; g.fillRect(px - h * 0.12, yT - h * 0.24, h * 0.24, h * 0.24);
        g.fillStyle = `rgba(255,236,190,${noche})`; g.beginPath(); g.arc(px, yT - h * 0.12, Math.max(0.6, h * 0.011), 0, 6.283); g.fill();
      }
      g.strokeStyle = `rgba(255,200,130,${0.22 * noche})`; g.lineWidth = h * 0.08; g.beginPath();
      for (let i = 0; i <= 40; i++) { const px = xL + 2 * S * i / 40; g.lineTo(px, yArc(px, 0.5)); }
      g.stroke();
    }
  }
  const rect2 = (g, x1, y1, ww, hh, col) => { g.fillStyle = col; g.fillRect(x1, y1, ww, hh); };
  const herrHito = (g, h) => ({                                     // rectángulo, vano con arco arriba y cruz
    rect: (x1, y1, ww, hh, col) => { g.fillStyle = col; g.fillRect(x1, y1, ww, hh); },
    arcoV: (cx, y, ww, hh) => { g.beginPath(); g.moveTo(cx - ww / 2, y); g.lineTo(cx - ww / 2, y - hh + ww / 2); g.arc(cx, y - hh + ww / 2, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, y); g.closePath(); g.fill(); },
    cruz: (cx, y1, y2, ancho, col) => { g.strokeStyle = col; g.lineWidth = Math.max(0.6, h * 0.012); g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, y1); g.lineTo(cx, y2); g.moveTo(cx - ancho, y2 + (y1 - y2) * 0.35); g.lineTo(cx + ancho, y2 + (y1 - y2) * 0.35); g.stroke(); },
  });
  function relojHito(g, cx, cy, r, noche) {                          // la esfera del reloj con sus dos agujas
    g.fillStyle = noche > 0.3 ? '#fff2cc' : '#f7f4ec'; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
    g.strokeStyle = '#2b2b30'; g.lineWidth = Math.max(0.5, r * 0.18); g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - r * 0.7); g.moveTo(cx, cy); g.lineTo(cx + r * 0.5, cy + r * 0.15); g.stroke();
  }

  // --- Concepción, la Perla del Norte: la catedral amarilla de dos torres, con los tres arcos altos de borde blanco, el remate
  // escalonado con su frontón y las torres de troneras angostas y techo a cuatro aguas; y en el puerto del río Paraguay, uno de los
  // barcos de pasajeros que suben hacia el norte ---
  function concepcionEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.3, base = altColina(x) + eH * 0.03, y0 = base - h * 1.3;
    hitoPre('concepcion', x - h * 2.8, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarConcepcion(g, x, base, h, w, noche, kNb, T, yAgua));
  }
  function armarConcepcion(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const pared = paredHito('#e3b43c', noche, kNb, T), lado = oscuro(pared, 0.16), blanco = paredHito('#fbf8f0', noche, kNb, T);
    const techo = mezcla(mezcla('#6f6a66', T[1], 0.15), NOCHE_HITO, noche * 0.35), oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a';
    const portico = noche > 0.3 ? mezcla(oscuro(pared, 0.35), '#ffd99a', 0.35) : mezcla(oscuro(pared, 0.48), '#4a4458', 0.3);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla(oscuro(pared, 0.6), '#2e3446', 0.45), madera = mezcla(mezcla('#5e3f2a', T[1], 0.1), NOCHE_HITO, noche * 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.5, h * 1.5, 0.3 * noche);
    lomaHito(g, x, base, w * 0.95, h, yAgua, oscuro(T[1], 0.06));
    rect(x - w * 0.62, base - h * 0.012, w * 1.24, h * 0.035, mezcla(blanco, '#9aa3a8', 0.5));       // la vereda de la plaza
    // el cuerpo del medio: los tres arcos altos con su borde blanco y, adentro, la sombra del pórtico con las puertas
    const fw = w * 0.5, fT = base - h * 0.56, aw = fw * 0.22, ah = h * 0.42;
    rect(x - fw / 2, fT, fw, base - fT, pared);
    for (const k of [-1, 0, 1]) {
      const cx = x + k * fw * 0.31;
      g.fillStyle = blanco; arcoV(cx, base, aw + h * 0.032, ah + h * 0.018);
      g.fillStyle = portico; arcoV(cx, base, aw, ah);
      g.fillStyle = k ? vano : madera; arcoV(cx, base, aw * (k ? 0.42 : 0.6), h * (k ? 0.14 : 0.2));
    }
    rect(x - fw / 2 - h * 0.014, fT - h * 0.006, fw + h * 0.028, h * 0.022, blanco);                // la cornisa
    // el remate escalonado: dos gradas con sus postes y, en el medio, el frontón con la cruz
    const a1 = fT - h * 0.075, a2 = a1 - h * 0.07, pT = a2 - h * 0.11;
    rect(x - fw * 0.42, a1, fw * 0.84, fT - a1, pared); rect(x - fw * 0.43, a1 - h * 0.005, fw * 0.86, h * 0.014, blanco);
    rect(x - fw * 0.26, a2, fw * 0.52, a1 - a2, pared); rect(x - fw * 0.27, a2 - h * 0.005, fw * 0.54, h * 0.014, blanco);
    for (const [px, py] of [[fw * 0.42, a1], [fw * 0.26, a2]]) for (const s of [-1, 1]) { rect(x + s * px - h * 0.014, py - h * 0.045, h * 0.028, h * 0.045, blanco); rect(x + s * px - h * 0.02, py - h * 0.052, h * 0.04, h * 0.01, blanco); }
    g.fillStyle = blanco; g.beginPath(); g.moveTo(x - fw * 0.25, a2); g.lineTo(x, pT); g.lineTo(x + fw * 0.25, a2); g.closePath(); g.fill();
    g.fillStyle = pared; g.beginPath(); g.moveTo(x - fw * 0.2, a2 - h * 0.006); g.lineTo(x, pT + h * 0.02); g.lineTo(x + fw * 0.2, a2 - h * 0.006); g.closePath(); g.fill();
    g.fillStyle = blanco; g.beginPath(); g.arc(x, a2 - h * 0.035, h * 0.018, 0, 6.283); g.fill();
    g.fillStyle = blanco; for (const k of [-1, 1]) g.fillRect(x + k * fw * 0.155 - h * 0.012, a1 + h * 0.02, h * 0.024, h * 0.03);   // las ventanitas del remate
    cruz(x, pT, pT - h * 0.11, h * 0.03, oro);
    // las dos torres: esquinas blancas, cornisas por piso, troneras angostas abajo, el campanario arriba y el techo a cuatro aguas
    const tw = w * 0.2, tT = base - h * 0.92;
    for (const s of [-1, 1]) {
      const tx = x + s * (fw / 2 + tw / 2 - h * 0.004);
      rect(tx - tw / 2, tT, tw, base - tT, pared);
      if (s > 0) rect(tx + tw / 2 - tw * 0.2, tT, tw * 0.2, base - tT, lado);
      rect(tx - tw / 2, tT, h * 0.016, base - tT, blanco); rect(tx + tw / 2 - h * 0.016, tT, h * 0.016, base - tT, s > 0 ? oscuro(blanco, 0.12) : blanco);
      for (const v of [0.3, 0.58]) rect(tx - tw / 2 - h * 0.01, base - h * v - h * 0.006, tw + h * 0.02, h * 0.018, blanco);
      g.fillStyle = vano;
      g.fillRect(tx - tw * 0.06, base - h * 0.24, tw * 0.12, h * 0.1);                               // las troneras
      g.fillRect(tx - tw * 0.06, base - h * 0.5, tw * 0.12, h * 0.12);
      g.fillStyle = blanco; arcoV(tx, base - h * 0.62, tw * 0.5, h * 0.22); g.fillStyle = vano; arcoV(tx, base - h * 0.63, tw * 0.38, h * 0.2);
      rect(tx - tw / 2 - h * 0.014, tT - h * 0.01, tw + h * 0.028, h * 0.022, blanco);
      g.fillStyle = techo; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.02, tT - h * 0.01); g.lineTo(tx, tT - h * 0.12); g.lineTo(tx + tw / 2 + h * 0.02, tT - h * 0.01); g.closePath(); g.fill();
      g.fillStyle = claro(techo, 0.22); g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.02, tT - h * 0.01); g.lineTo(tx, tT - h * 0.12); g.lineTo(tx - tw * 0.06, tT - h * 0.01); g.closePath(); g.fill();
      cruz(tx, tT - h * 0.12, tT - h * 0.2, h * 0.022, oro);
    }
    for (let k = 0; k < 3; k++) { const ew = fw * (0.62 + k * 0.1); rect(x - ew / 2, base + k * h * 0.014, ew, h * 0.014, k % 2 ? oscuro(blanco, 0.1) : blanco); }
    monteHito(g, x, base, h, w, T, 64, 0.62);
    // el puerto: el muelle de madera y el barco de pasajeros amarrado, blanco con franja azul, dos cubiertas, la timonera y la chimenea
    {
      const bx = x - h * 1.55, by = yAgua + 1, L = h * 1.15, hc = h * 0.075;
      const madera = mezcla(mezcla('#7a5a3c', T[1], 0.15), NOCHE_HITO, noche * 0.5);
      rect(bx - L * 0.15, by - h * 0.05, L * 1.45, h * 0.025, madera);
      g.fillStyle = oscuro(madera, 0.25); for (let k = 0; k < 8; k++) g.fillRect(bx - L * 0.12 + k * L * 0.19, by - h * 0.03, h * 0.016, h * 0.04);
      const casco = lejosHito('#f4f4f2', noche, kNb, T, 0.12), franja = lejosHito('#1f4f9a', noche, kNb, T, 0.1), rojo = lejosHito('#b8322a', noche, kNb, T, 0.1);
      const vidrio = noche > 0.3 ? luzHito(noche) : mezcla('#33465e', casco, 0.15);
      g.fillStyle = casco; g.beginPath(); g.moveTo(bx, by - hc * 1.5); g.lineTo(bx + L * 1.08, by - hc * 1.9); g.lineTo(bx + L * 0.98, by); g.lineTo(bx + L * 0.04, by); g.closePath(); g.fill();
      g.fillStyle = franja; g.beginPath(); g.moveTo(bx + L * 0.01, by - hc * 0.8); g.lineTo(bx + L * 1.03, by - hc * 1.0); g.lineTo(bx + L * 1.0, by - hc * 0.45); g.lineTo(bx + L * 0.03, by - hc * 0.4); g.closePath(); g.fill();
      rect(bx + L * 0.04, by - hc * 0.4, L * 0.94, hc * 0.4, rojo);
      const d1 = by - hc * 1.6, d2 = d1 - hc * 1.25, d3 = d2 - hc * 1.15;
      rect(bx + L * 0.05, d2, L * 0.82, d1 - d2, casco); rect(bx + L * 0.05, d2 - h * 0.008, L * 0.84, h * 0.012, oscuro(casco, 0.2));
      rect(bx + L * 0.16, d3, L * 0.6, d2 - d3, casco); rect(bx + L * 0.15, d3 - h * 0.008, L * 0.62, h * 0.012, oscuro(casco, 0.2));
      g.fillStyle = vidrio;
      for (let k = 0; k < 9; k++) g.fillRect(bx + L * (0.09 + k * 0.088), d2 + hc * 0.3, L * 0.05, hc * 0.5);
      for (let k = 0; k < 6; k++) g.fillRect(bx + L * (0.2 + k * 0.088), d3 + hc * 0.3, L * 0.05, hc * 0.45);
      rect(bx + L * 0.62, d3 - hc * 0.9, L * 0.16, hc * 0.9, casco); g.fillStyle = vidrio; g.fillRect(bx + L * 0.64, d3 - hc * 0.7, L * 0.12, hc * 0.4);   // la timonera
      rect(bx + L * 0.4, d3 - hc * 1.2, L * 0.06, hc * 1.2, rojo); rect(bx + L * 0.4, d3 - hc * 1.2, L * 0.06, hc * 0.3, oscuro(rojo, 0.5));          // la chimenea
      g.strokeStyle = oscuro(casco, 0.4); g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath(); g.moveTo(bx + L * 0.05, d1 - hc * 0.05); g.lineTo(bx + L * 0.88, d1 - hc * 0.05); g.stroke();
      g.beginPath(); g.moveTo(bx + L * 0.02, d2); g.lineTo(bx + L * 0.02, d2 - hc * 2.2); g.stroke();                                           // el mástil de popa
      ['#d52b1e', '#ffffff', '#0038a8'].forEach((c, j) => { g.fillStyle = mezcla(c, NOCHE_HITO, noche * 0.4); g.fillRect(bx + L * 0.02, d2 - hc * 2.2 + j * hc * 0.25, L * 0.1, hc * 0.25); });
    }
  }

  // --- Villarrica del Espíritu Santo: la catedral color crema, con el pórtico de cinco arcos entre pilastras pareadas, el frontón con
  // sus dos óculos, los torreones de las esquinas con sus cupulitas y, en el medio, la torre del reloj con el campanario, el tambor,
  // la cúpula y la linterna; atrás, los cerros del Ybytyruzú ---
  function villarricaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.25, base = altColina(x) + eH * 0.03, y0 = Math.min(base - h * 1.45, eH * 0.42);
    hitoPre('villarrica', eW * 0.02, y0, eW * 0.96, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarVillarrica(g, x, base, h, w, noche, kNb, T, yAgua));
  }
  function armarVillarrica(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    {                                                               // el Ybytyruzú: cerros azulados, lejos, que asoman sobre las lomas
      g.save(); g.beginPath(); g.moveTo(0, 0);
      for (let px = 0; px <= eW; px += 4) g.lineTo(px, altColina(px) + eH * 0.012);
      g.lineTo(eW, 0); g.closePath(); g.clip();
      const cerro = mezcla(mezcla(mezcla(oscuro(T[0], 0.12), '#4f6f8c', 0.38 - noche * 0.15), NOCHE_HITO, noche * 0.55), '#cfd6da', kNb * 0.6);
      const perfil = px => { const u = px / eW; const cam = (c, a) => Math.exp(-(((u - c) / a) ** 2)); return eH * 0.6 - eH * (0.12 * cam(0.28, 0.12) + 0.17 * cam(0.6, 0.11) + 0.1 * cam(0.84, 0.08) + 0.04) - eH * 0.008 * Math.sin(u * 40) + eH * 0.16 * Math.max(0, 1 - Math.min(u - 0.02, 0.98 - u) / 0.1) ** 2; };   // en los bordes se hunden detrás de las lomas
      g.fillStyle = cerro; g.beginPath(); g.moveTo(0, eH * 0.7);
      for (let px = 0; px <= eW; px += 3) g.lineTo(px, perfil(px));
      g.lineTo(eW, eH * 0.7); g.closePath(); g.fill();
      g.fillStyle = claro(cerro, 0.12); g.beginPath(); g.moveTo(0, eH * 0.7);              // la cara con luz de la izquierda
      for (let px = 0; px <= eW; px += 3) g.lineTo(px, perfil(px) + eH * 0.004);
      for (let px = eW; px >= 0; px -= 3) g.lineTo(px, perfil(px) + eH * 0.03 + eH * 0.02 * Math.sin(px * 0.05));
      g.closePath(); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
      g.strokeStyle = oscuro(cerro, 0.14); g.lineWidth = Math.max(0.5, h * 0.01); g.beginPath();   // las quebradas de las laderas
      for (const [u, l] of [[0.22, 0.08], [0.34, 0.07], [0.55, 0.1], [0.66, 0.09], [0.8, 0.06]]) { const px = u * eW, py = perfil(px) + eH * 0.01; g.moveTo(px, py); g.quadraticCurveTo(px + eW * 0.01, py + eH * l * 0.5, px - eW * 0.005, py + eH * l); }
      g.stroke();
      g.restore();
    }
    const crema = paredHito('#f0dcae', noche, kNb, T), lado = oscuro(crema, 0.15), blanco = paredHito('#fbf8f0', noche, kNb, T);
    const sombra = noche > 0.3 ? mezcla(oscuro(crema, 0.3), '#ffd99a', 0.3) : mezcla(oscuro(crema, 0.45), '#4e5466', 0.3);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla(oscuro(crema, 0.6), '#2e3446', 0.45), oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a';
    const domo = (cx, cy, rx, ry) => {                                // cupulita con la luz de la izquierda
      const gr = g.createLinearGradient(cx - rx, 0, cx + rx, 0); gr.addColorStop(0, claro(crema, 0.18)); gr.addColorStop(1, oscuro(crema, 0.22));
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); g.closePath(); g.fill();
    };
    if (noche > 0.05) halo(g, x, base - h * 0.55, h * 1.6, 0.3 * noche);
    lomaHito(g, x, base, w * 0.95, h, yAgua, oscuro(T[1], 0.06));
    rect(x - w * 0.64, base - h * 0.012, w * 1.28, h * 0.035, mezcla(blanco, '#9aa3a8', 0.4));
    const fw = w * 0.84, pT = base - h * 0.34, uw = fw * 0.56, uT = pT - h * 0.17;
    // la torre del medio (nace detrás del frontón): reloj, campanario, tambor con ventanitas, cúpula y linterna
    {
      const tw = w * 0.19, c1 = base - h * 0.8, c2 = base - h * 0.95, c3 = base - h * 1.03;
      rect(x - tw / 2, c1, tw, uT - c1 + h * 0.02, crema); rect(x + tw / 2 - tw * 0.18, c1, tw * 0.18, uT - c1, lado);
      relojHito(g, x, c1 + (uT - c1) * 0.45, tw * 0.28, noche);
      rect(x - tw / 2 - h * 0.012, c1 - h * 0.008, tw + h * 0.024, h * 0.02, blanco);
      const tw2 = tw * 0.9;
      rect(x - tw2 / 2, c2, tw2, c1 - c2, crema); rect(x + tw2 / 2 - tw2 * 0.18, c2, tw2 * 0.18, c1 - c2, lado);
      g.fillStyle = blanco; for (const k of [-1, 1]) g.fillRect(x + k * tw2 * 0.43 - h * 0.008, c2, h * 0.016, c1 - c2);
      g.fillStyle = vano; arcoV(x, c1 - h * 0.012, tw2 * 0.44, (c1 - c2) * 0.78);
      rect(x - tw2 / 2 - h * 0.012, c2 - h * 0.008, tw2 + h * 0.024, h * 0.018, blanco);
      const dw = tw * 0.76;                                           // el tambor
      rect(x - dw / 2, c3, dw, c2 - c3, crema); rect(x + dw / 2 - dw * 0.2, c3, dw * 0.2, c2 - c3, lado);
      g.fillStyle = vano; for (const k of [-0.25, 0.08]) { g.beginPath(); g.arc(x + k * dw + dw * 0.08, c3 + (c2 - c3) * 0.5, h * 0.014, 0, 6.283); g.fill(); }
      rect(x - dw / 2 - h * 0.008, c3 - h * 0.006, dw + h * 0.016, h * 0.012, blanco);
      domo(x, c3 - h * 0.004, dw * 0.5, h * 0.1);
      const lw = dw * 0.26, lT = c3 - h * 0.1 - h * 0.06;             // la linterna
      rect(x - lw / 2, lT, lw, h * 0.065, crema); g.fillStyle = vano; g.fillRect(x - lw * 0.18, lT + h * 0.015, lw * 0.36, h * 0.035);
      domo(x, lT, lw * 0.62, h * 0.03);
      cruz(x, lT - h * 0.03, lT - h * 0.12, h * 0.024, oro);
    }
    // el cuerpo de arriba con los dos óculos y el frontón
    rect(x - uw / 2, uT, uw, pT - uT, crema); rect(x + uw / 2 - uw * 0.08, uT, uw * 0.08, pT - uT, lado);
    g.fillStyle = blanco; for (const k of [-0.5, -0.36, 0.36, 0.5]) g.fillRect(x + k * uw - h * 0.008 * Math.sign(k), uT, h * 0.016, pT - uT);
    for (const k of [-1, 1]) { g.fillStyle = blanco; g.beginPath(); g.arc(x + k * uw * 0.17, uT + (pT - uT) * 0.52, h * 0.038, 0, 6.283); g.fill(); g.fillStyle = vano; g.beginPath(); g.arc(x + k * uw * 0.17, uT + (pT - uT) * 0.52, h * 0.026, 0, 6.283); g.fill(); }
    rect(x - uw / 2 - h * 0.012, uT - h * 0.008, uw + h * 0.024, h * 0.02, blanco);
    g.fillStyle = blanco; g.beginPath(); g.moveTo(x - uw / 2 - h * 0.012, uT - h * 0.004); g.lineTo(x, uT - h * 0.13); g.lineTo(x + uw / 2 + h * 0.012, uT - h * 0.004); g.closePath(); g.fill();
    g.fillStyle = crema; g.beginPath(); g.moveTo(x - uw * 0.42, uT - h * 0.012); g.lineTo(x, uT - h * 0.11); g.lineTo(x + uw * 0.42, uT - h * 0.012); g.closePath(); g.fill();
    // el pórtico: cinco arcos con la sombra de adentro, pilastras pareadas blancas y el entablamento
    rect(x - fw / 2, pT, fw, base - pT, crema);
    const paso = fw / 5;
    for (let k = 0; k < 5; k++) {
      const cx = x - fw / 2 + paso * (k + 0.5);
      g.fillStyle = sombra; arcoV(cx, base, paso * 0.58, h * 0.25);
      g.fillStyle = k === 2 ? mezcla(mezcla('#5e3f2a', T[1], 0.1), NOCHE_HITO, noche * 0.3) : vano; arcoV(cx, base, paso * (k === 2 ? 0.34 : 0.24), h * (k === 2 ? 0.16 : 0.1));
    }
    g.fillStyle = blanco;
    for (let k = 0; k <= 5; k++) { const px = x - fw / 2 + paso * k; for (const d of [-1, 1]) g.fillRect(px + d * h * 0.016 - h * 0.007 + (k === 0 ? h * 0.02 : k === 5 ? -h * 0.02 : 0), pT, h * 0.014, base - pT); }
    rect(x - fw / 2 - h * 0.014, pT - h * 0.01, fw + h * 0.028, h * 0.026, blanco);
    rect(x + fw / 2 - fw * 0.06, pT + h * 0.016, fw * 0.06, base - pT - h * 0.016, lado);
    // los torreones de las esquinas, con su cupulita
    for (const s of [-1, 1]) {
      const tw = w * 0.13, tx = x + s * (fw / 2 - tw / 2 + h * 0.01), tT = base - h * 0.58;
      rect(tx - tw / 2, tT, tw, base - tT, crema); if (s > 0) rect(tx + tw / 2 - tw * 0.22, tT, tw * 0.22, base - tT, lado);
      g.fillStyle = blanco; g.fillRect(tx - tw / 2, tT, h * 0.014, base - tT); g.fillRect(tx + tw / 2 - h * 0.014, tT, h * 0.014, base - tT);
      rect(tx - tw / 2 - h * 0.01, pT - h * 0.01, tw + h * 0.02, h * 0.026, blanco);
      g.fillStyle = vano; arcoV(tx, base - h * 0.05, tw * 0.34, h * 0.14); arcoV(tx, pT - h * 0.05, tw * 0.3, h * 0.11);
      rect(tx - tw / 2 - h * 0.012, tT - h * 0.008, tw + h * 0.024, h * 0.018, blanco);
      domo(tx, tT - h * 0.006, tw * 0.44, h * 0.075);
      cruz(tx, tT - h * 0.08, tT - h * 0.14, h * 0.016, oro);
    }
    for (let k = 0; k < 3; k++) { const ew = fw * (0.5 + k * 0.08); rect(x - ew / 2, base + k * h * 0.014, ew, h * 0.014, k % 2 ? oscuro(blanco, 0.1) : blanco); }
    monteHito(g, x, base, h, w, T, 73, 0.7);
  }

  // --- Pilar, la Perla del Sur: sobre el Ñeembucú, la costanera con su defensa de hormigón blanco en talud y la avenida arriba;
  // detrás, la fábrica: los galpones de techo gris azulado a dos aguas y en diente de sierra, los edificios de ladrillo, la fila de
  // silos blancos y el tanque alto; entre árboles, el pueblo, y al fondo a la izquierda, la laguna ---
  function pilarEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, h = tamHito() * 1.2, x = eW * 0.37, y0 = eH * 0.4;
    hitoPre('pilar', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarPilar(g, x, h, noche, kNb, T, yAgua));
  }
  function armarPilar(g, x, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const xi = x - h * 2.05, xf = x + h * 1.95, yM = eH * 0.7;                // la avenida, arriba de la defensa
    const chapa = mezcla(mezcla(mezcla('#7d8fa3', T[1], 0.15), NOCHE_HITO, noche * 0.5), '#cfd6da', kNb * 0.4), luzChapa = claro(chapa, 0.22);
    const gris = paredHito('#e4e2dc', noche, kNb, T), ladrillo = mezcla(mezcla(mezcla('#a4573c', T[1], 0.15), NOCHE_HITO, noche * 0.45), '#cfd6da', kNb * 0.4);
    const ventana = (col, a = 0.6) => noche > 0.3 ? luzHito(noche, a) : mezcla(oscuro(col, 0.45), '#3a4a5e', 0.35);
    // la laguna del fondo, a la izquierda, y la línea de árboles de la otra orilla
    {
      const lx = xi + h * 0.55, ly = yM - h * 0.2, agua = mezcla(mezcla(mezcla('#8fb3c9', T[0], 0.4), NOCHE_HITO, noche * 0.6), '#cfd6da', kNb * 0.4);
      g.fillStyle = mezcla(oscuro(T[1], 0.1), NOCHE_HITO, noche * 0.2); g.beginPath(); g.ellipse(lx, ly - h * 0.03, h * 0.75, h * 0.07, 0, 0, 6.283); g.fill();
      g.fillStyle = agua; g.beginPath(); g.ellipse(lx, ly, h * 0.7, h * 0.05, 0, 0, 6.283); g.fill();
      g.fillStyle = claro(agua, 0.25); g.fillRect(lx - h * 0.4, ly - h * 0.006, h * 0.3, Math.max(0.5, h * 0.006));
    }
    // el pueblo detrás, a la derecha: casas bajas de tejas entre árboles
    {
      const R = semilla(19), PAREDES = ['#efe6d2', '#f3d7a6', '#dfe8e6', '#f1c9b0', '#e8e2c8'];
      for (let px = x + h * 0.55; px < xf + h * 0.2;) {
        const cw = h * (0.14 + R() * 0.1), ch = h * (0.08 + R() * 0.06), col = lejosHito(PAREDES[(px * 7 | 0) % PAREDES.length], noche, kNb, T, 0.25), yb = yM - h * 0.2;
        g.fillStyle = col; g.fillRect(px, yb - ch, cw, ch);
        g.fillStyle = lejosHito('#b0573a', noche, kNb, T, 0.25); g.beginPath(); g.moveTo(px - h * 0.01, yb - ch); g.lineTo(px + cw * 0.5, yb - ch - h * 0.05); g.lineTo(px + cw + h * 0.01, yb - ch); g.closePath(); g.fill();
        g.fillStyle = noche > 0.3 ? (R() < 0.6 ? luzHito(noche, 0.85) : oscuro(col, 0.4)) : oscuro(col, 0.35); g.fillRect(px + cw * 0.3, yb - ch * 0.6, cw * 0.2, ch * 0.3);
        px += cw + h * (0.02 + R() * 0.08);
      }
      copasPerfil(g, xi - h * 0.2, xf + h * 0.2, px => yM - h * (0.3 + 0.06 * Math.sin(px * 0.09)), h, T, 29, yM - h * 0.12, 2);
    }
    const yb = yM - h * 0.035;                                          // donde se apoyan los edificios
    // los edificios de ladrillo de la fábrica, de dos pisos, con las ventanas en fila
    for (const [a, b, alto] of [[x - h * 1.95, x - h * 1.35, 0.3], [x + h * 0.62, x + h * 0.92, 0.24]]) {
      rect(a, yb - h * alto, b - a, h * alto, ladrillo); rect(b - (b - a) * 0.12, yb - h * alto, (b - a) * 0.12, h * alto, oscuro(ladrillo, 0.15));
      rect(a - h * 0.008, yb - h * alto - h * 0.012, b - a + h * 0.016, h * 0.016, oscuro(ladrillo, 0.3));
      g.fillStyle = ventana(ladrillo); for (let px = a + h * 0.04; px < b - h * 0.06; px += h * 0.075) for (const v of [0.35, 0.72]) g.fillRect(px, yb - h * alto * v - h * 0.03, h * 0.04, h * 0.05);
    }
    // el galpón grande a dos aguas
    {
      const a = x - h * 1.35, b = x - h * 0.4, yt = yb - h * 0.15, yc = yt - h * 0.12;
      rect(a, yt, b - a, yb - yt, gris);
      g.fillStyle = ventana(gris, 0.5); g.fillRect(a + h * 0.04, yt + h * 0.03, b - a - h * 0.08, h * 0.035);
      g.fillStyle = oscuro(gris, 0.2); for (let px = a + h * 0.12; px < b - h * 0.05; px += h * 0.18) g.fillRect(px, yt + h * 0.075, h * 0.07, yb - yt - h * 0.075);   // los portones
      g.fillStyle = chapa; g.beginPath(); g.moveTo(a - h * 0.03, yt); g.lineTo(a + (b - a) * 0.5, yc); g.lineTo(b + h * 0.03, yt); g.closePath(); g.fill();
      g.fillStyle = luzChapa; g.beginPath(); g.moveTo(a - h * 0.03, yt); g.lineTo(a + (b - a) * 0.5, yc); g.lineTo(a + (b - a) * 0.5, yt); g.closePath(); g.fill();
      g.strokeStyle = oscuro(chapa, 0.2); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();
      for (let k = 1; k < 10; k++) { const px = a + (b - a) * k / 10, v = 1 - Math.abs(k / 10 - 0.5) * 2; g.moveTo(px, yt); g.lineTo(px, yt - (yt - yc) * v); } g.stroke();
    }
    // el galpón de techo en diente de sierra: cada diente con su vidriera vertical
    {
      const a = x - h * 0.4, b = x + h * 0.62, yt = yb - h * 0.14, n = 7, dw = (b - a) / n, dh = h * 0.08;
      rect(a, yt, b - a, yb - yt, oscuro(gris, 0.04));
      g.fillStyle = oscuro(gris, 0.22); for (let px = a + h * 0.06; px < b - h * 0.06; px += h * 0.2) g.fillRect(px, yt + h * 0.06, h * 0.08, yb - yt - h * 0.06);
      for (let k = 0; k < n; k++) {
        const p = a + dw * k;
        g.fillStyle = k % 2 ? chapa : oscuro(chapa, 0.05); g.beginPath(); g.moveTo(p, yt); g.lineTo(p + dw, yt - dh); g.lineTo(p + dw, yt); g.closePath(); g.fill();
        g.fillStyle = noche > 0.3 ? luzHito(noche, 0.7) : mezcla(claro(chapa, 0.35), '#bcd2e0', 0.4); g.fillRect(p + dw - h * 0.014, yt - dh + h * 0.012, h * 0.012, dh - h * 0.012);
      }
      rect(a, yt - h * 0.006, b - a, h * 0.01, oscuro(chapa, 0.25));
    }
    // la fila de silos blancos, con su techito redondo, y el tanque alto al costado
    {
      const blancoS = paredHito('#f4f3ee', noche, kNb, T);
      for (let k = 0; k < 5; k++) {
        const sx = x + h * 0.98 + k * h * 0.12, sw = h * 0.1, sT = yb - h * 0.38;
        const gr = g.createLinearGradient(sx, 0, sx + sw, 0); gr.addColorStop(0, claro(blancoS, 0.1)); gr.addColorStop(0.6, blancoS); gr.addColorStop(1, oscuro(blancoS, 0.22));
        g.fillStyle = gr; g.fillRect(sx, sT, sw, yb - sT); g.beginPath(); g.ellipse(sx + sw / 2, sT, sw / 2, h * 0.03, 0, Math.PI, 0); g.fill();
        g.fillStyle = oscuro(blancoS, 0.15); for (let v = 0.2; v < 1; v += 0.2) g.fillRect(sx, sT + (yb - sT) * v, sw, Math.max(0.4, h * 0.004));
      }
      rect(x + h * 0.96, yb - h * 0.42, h * 0.62, h * 0.012, oscuro(gris, 0.35));        // la pasarela de arriba
      const tx = x + h * 1.72, tw = h * 0.13, tT = yb - h * 0.62;
      const gr = g.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0); gr.addColorStop(0, claro(gris, 0.1)); gr.addColorStop(1, oscuro(gris, 0.25));
      g.fillStyle = gr; g.fillRect(tx - tw / 2, tT, tw, yb - tT);
      g.fillStyle = oscuro(gris, 0.18); g.beginPath(); g.moveTo(tx - tw / 2, tT); g.lineTo(tx, tT - h * 0.06); g.lineTo(tx + tw / 2, tT); g.closePath(); g.fill();
      g.strokeStyle = oscuro(gris, 0.35); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(tx + tw * 0.3, yb); g.lineTo(tx + tw * 0.3, tT); for (let yy = yb - h * 0.04; yy > tT; yy -= h * 0.04) { g.moveTo(tx + tw * 0.22, yy); g.lineTo(tx + tw * 0.38, yy); } g.stroke();
      if (noche > 0.3) { g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(tx, tT - h * 0.065, Math.max(0.8, h * 0.012), 0, 6.283); g.fill(); }
    }
    copasPerfil(g, xi - h * 0.1, x - h * 1.95, px => yM - h * (0.2 + 0.04 * Math.sin(px * 0.2)), h, T, 37, yb, 3);
    // la defensa costera: el talud de hormigón blanco que baja hasta el agua, con sus juntas, y la avenida con la baranda arriba
    const muro = paredHito('#eceae4', noche, kNb, T);
    orillaHito(g, xi, xf, yM, h, yAgua, T);
    rect(xi, yM - h * 0.04, xf - xi, h * 0.045, mezcla(mezcla('#5d6168', T[1], 0.15), NOCHE_HITO, noche * 0.4));   // el asfalto
    g.fillStyle = mezcla('#f4f1e6', NOCHE_HITO, noche * 0.4); for (let px = xi + h * 0.05; px < xf; px += h * 0.14) g.fillRect(px, yM - h * 0.02, h * 0.07, Math.max(0.5, h * 0.005));
    const gr = g.createLinearGradient(0, yM, 0, yAgua); gr.addColorStop(0, claro(muro, 0.08)); gr.addColorStop(1, oscuro(muro, 0.18));
    g.fillStyle = gr; g.beginPath(); g.moveTo(xi, yM + h * 0.004); g.lineTo(xf, yM + h * 0.004); g.lineTo(xf + h * 0.22, yAgua + 2); g.lineTo(xi - h * 0.22, yAgua + 2); g.closePath(); g.fill();
    g.strokeStyle = oscuro(muro, 0.2); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();
    for (let k = 1; k < 18; k++) { const u = k / 18, a = xi + (xf - xi) * u, b = xi - h * 0.22 + (xf - xi + h * 0.44) * u; g.moveTo(a, yM + h * 0.006); g.lineTo(b, yAgua); }
    for (const v of [0.35, 0.7]) { const yy = yM + (yAgua - yM) * v, e = h * 0.22 * v; g.moveTo(xi - e, yy); g.lineTo(xf + e, yy); }
    g.stroke();
    rect(xi, yM - h * 0.002, xf - xi, h * 0.012, claro(muro, 0.15));                       // el cordón
    g.fillStyle = mezcla(oscuro(muro, 0.35), '#4f6b55', 0.45); g.beginPath(); g.moveTo(xi - h * 0.2, yAgua - h * 0.02); g.lineTo(xf + h * 0.2, yAgua - h * 0.02); g.lineTo(xf + h * 0.22, yAgua + 2); g.lineTo(xi - h * 0.22, yAgua + 2); g.closePath(); g.fill();   // la marca del agua
    g.strokeStyle = mezcla(mezcla('#e8e8e8', T[1], 0.15), NOCHE_HITO, noche * 0.45); g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath();   // la baranda
    g.moveTo(xi, yM - h * 0.075); g.lineTo(xf, yM - h * 0.075); for (let px = xi; px <= xf; px += h * 0.1) { g.moveTo(px, yM - h * 0.04); g.lineTo(px, yM - h * 0.075); } g.stroke();
    for (let px = xi + h * 0.2; px < xf; px += h * 0.55) {                 // las columnas de luz de la avenida
      rect(px - h * 0.005, yM - h * 0.24, Math.max(0.6, h * 0.01), h * 0.2, mezcla('#4d5560', NOCHE_HITO, noche * 0.4));
      rect(px - h * 0.03, yM - h * 0.245, h * 0.035, Math.max(0.6, h * 0.01), mezcla('#4d5560', NOCHE_HITO, noche * 0.4));
      if (noche > 0.3) halo(g, px - h * 0.02, yM - h * 0.235, h * 0.14, 0.55 * noche, '255,220,150');
    }
  }

  // bandera paraguaya que flamea, en el cuadro (x, y: la punta del mástil)
  function banderaHito(px, py, fw, fh, t, anim, noche, kNb, fase = 0) {
    const ola = u => anim ? Math.sin(u * 2.4 - t / 260 + fase) * fh * 0.12 * u : fh * 0.05 * u;
    ['#d52b1e', '#ffffff', '#0038a8'].forEach((col, j) => {
      ex.fillStyle = mezcla(mezcla(col, '#cfd6da', kNb * 0.4), NOCHE_HITO, noche * 0.4); ex.beginPath();
      for (let i = 0; i <= 5; i++) ex.lineTo(px + fw * i / 5, py + fh * j / 3 + ola(i / 5));
      for (let i = 5; i >= 0; i--) ex.lineTo(px + fw * i / 5, py + fh * (j + 1) / 3 + ola(i / 5));
      ex.closePath(); ex.fill();
    });
  }
  // techo de tejas a cuatro aguas visto de costado: trapecio con hileras de tejas y la luz de la izquierda
  function techoTejas(g, x1, x2, yAlero, yCumbre, vuelo, col, h) {
    g.fillStyle = col; g.beginPath(); g.moveTo(x1 - vuelo, yAlero); g.lineTo(x1 + (x2 - x1) * 0.18, yCumbre); g.lineTo(x2 - (x2 - x1) * 0.18, yCumbre); g.lineTo(x2 + vuelo, yAlero); g.closePath(); g.fill();
    g.fillStyle = claro(col, 0.18); g.beginPath(); g.moveTo(x1 - vuelo, yAlero); g.lineTo(x1 + (x2 - x1) * 0.18, yCumbre); g.lineTo(x1 + (x2 - x1) * 0.26, yAlero); g.closePath(); g.fill();
    g.strokeStyle = oscuro(col, 0.22); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();
    for (let k = 1; k < 5; k++) { const v = k / 5, yy = yAlero + (yCumbre - yAlero) * v, a = x1 - vuelo + (x1 + (x2 - x1) * 0.18 - x1 + vuelo) * v, b = x2 + vuelo - (x2 + vuelo - x2 + (x2 - x1) * 0.18) * v; g.moveTo(a, yy); g.lineTo(b, yy); }
    g.stroke();
    g.fillStyle = oscuro(col, 0.3); g.fillRect(x1 + (x2 - x1) * 0.18, yCumbre - h * 0.008, (x2 - x1) * 0.64, h * 0.014);   // la cumbrera
  }

  // --- San Pedro del Ycuamandiyú: la casona colonial de techo de tejas sobre su galería de columnas blancas con capiteles naranjas y
  // las puertas en arco; a la izquierda, el mirador de madera de tres pisos; atrás, la casa larga encalada, y la bandera en su mástil ---
  function sanPedroEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.5, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('sanpedro', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSanPedro(g, x, base, h, w, noche, kNb, T, yAgua));
    banderaHito(x + w * 0.72 + h * 0.006, base - h * 0.98, h * 0.22, h * 0.14, t, anim, noche, kNb, 0.6);
  }
  function armarSanPedro(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const pared = paredHito('#f6f2e8', noche, kNb, T), sombra = mezcla(oscuro(pared, 0.3), '#5a6478', 0.25), teja = mezcla(mezcla('#b05a3c', T[1], 0.12), NOCHE_HITO, noche * 0.4);
    const madera = mezcla(mezcla('#7a5236', T[1], 0.1), NOCHE_HITO, noche * 0.35), naranja = mezcla(mezcla('#e8892e', T[1], 0.1), NOCHE_HITO, noche * 0.35);
    const puerta = noche > 0.3 ? luzHito(noche) : mezcla('#6a4630', pared, 0.08);
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.4, 0.26 * noche);
    lomaHito(g, x, base, w * 0.85, h, yAgua, oscuro(T[1], 0.06));
    // la casa larga de atrás, encalada, con su techo de tejas
    {
      const a = x - w * 0.95, b = x + w * 0.9, yb = base - h * 0.05, yt = yb - h * 0.15, col = lejosHito('#f4f1ea', noche, kNb, T, 0.18);
      rect(a, yt, b - a, yb - yt, col);
      g.fillStyle = noche > 0.3 ? luzHito(noche, 0.7) : oscuro(col, 0.35); for (let px = a + h * 0.08; px < b - h * 0.05; px += h * 0.2) g.fillRect(px, yt + h * 0.04, h * 0.05, h * 0.08);
      techoTejas(g, a, b, yt, yt - h * 0.12, h * 0.03, lejosHito('#b0573a', noche, kNb, T, 0.18), h);
    }
    rect(x - w * 0.6, base - h * 0.01, w * 1.3, h * 0.03, mezcla(claro(T[1], 0.14), '#c9b88e', 0.3));
    // la casona: la pared en la sombra de la galería, las puertas en arco y las columnas blancas con capitel naranja
    const x1 = x - w * 0.36, x2 = x + w * 0.44, yA = base - h * 0.32;
    rect(x1, yA, x2 - x1, h * 0.32, pared);
    rect(x1, yA, x2 - x1, h * 0.32, mezcla(sombra, pared, 0.55));
    for (let k = 0; k < 5; k++) { const cx = x1 + (x2 - x1) * (k + 0.5) / 5; g.fillStyle = oscuro(pared, 0.08); arcoV(cx, base, h * 0.1, h * 0.22); g.fillStyle = puerta; arcoV(cx, base, h * 0.075, h * 0.2); }
    techoTejas(g, x1, x2, yA, base - h * 0.6, w * 0.07, teja, h);
    rect(x1 - w * 0.06, yA - h * 0.004, x2 - x1 + w * 0.12, h * 0.016, pared);                      // la viga blanca del alero
    for (let k = 0; k <= 6; k++) {
      const cx = x1 - w * 0.04 + (x2 - x1 + w * 0.08) * k / 6, cw = h * 0.026;
      rect(cx - cw / 2, yA + h * 0.012, cw, base - yA - h * 0.012, pared); rect(cx + cw * 0.15, yA + h * 0.012, cw * 0.35, base - yA - h * 0.012, oscuro(pared, 0.12));
      rect(cx - cw * 0.85, yA + h * 0.012, cw * 1.7, h * 0.022, naranja);                            // el capitel
      rect(cx - cw * 0.75, base - h * 0.022, cw * 1.5, h * 0.022, oscuro(pared, 0.1));                // la base
    }
    // el mirador de madera: cuatro horcones, tres pisos con su baranda, los tirantes en cruz y el techito
    {
      const cx = x - w * 0.68, top = base - h * 0.95, an = h * 0.13, pisos = [0.34, 0.64, 0.92];
      g.strokeStyle = madera; g.lineCap = 'round'; g.lineWidth = Math.max(0.8, h * 0.02); g.beginPath();
      for (const s of [-1, 1]) { g.moveTo(cx + s * an, base); g.lineTo(cx + s * an * 0.8, top); }
      g.stroke(); g.lineWidth = Math.max(0.5, h * 0.009); g.beginPath();
      let yPrev = base;
      for (const v of pisos) { const yy = base - h * v, a1 = an * (1 - 0.2 * (base - yPrev) / (base - top)), a2 = an * (1 - 0.2 * h * v / (base - top)); g.moveTo(cx - a1, yPrev); g.lineTo(cx + a2, yy); g.moveTo(cx + a1, yPrev); g.lineTo(cx - a2, yy); yPrev = yy; }
      g.stroke();
      for (const v of pisos) {
        const yy = base - h * v, a = an * (1 - 0.2 * h * v / (base - top)) + h * 0.03;
        rect(cx - a, yy, a * 2, h * 0.016, oscuro(madera, 0.15));
        g.strokeStyle = claro(madera, 0.12); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(cx - a, yy - h * 0.05); g.lineTo(cx + a, yy - h * 0.05);
        for (let px = cx - a; px <= cx + a + 0.1; px += a / 3) { g.moveTo(px, yy); g.lineTo(px, yy - h * 0.05); } g.stroke();
      }
      g.fillStyle = teja; g.beginPath(); g.moveTo(cx - an * 1.2, top + h * 0.005); g.lineTo(cx, top - h * 0.09); g.lineTo(cx + an * 1.2, top + h * 0.005); g.closePath(); g.fill();
      g.fillStyle = claro(teja, 0.18); g.beginPath(); g.moveTo(cx - an * 1.2, top + h * 0.005); g.lineTo(cx, top - h * 0.09); g.lineTo(cx - an * 0.15, top + h * 0.005); g.closePath(); g.fill();
    }
    // el mástil de la bandera (la bandera flamea en cada cuadro)
    rect(x + w * 0.72 - h * 0.006, base - h * 0.99, Math.max(0.7, h * 0.012), h * 0.99, mezcla(mezcla('#e8e8e8', T[1], 0.15), NOCHE_HITO, noche * 0.45));
    rect(x + w * 0.72 - h * 0.03, base - h * 0.03, h * 0.06, h * 0.03, oscuro(pared, 0.15));
    monteHito(g, x, base, h, w, T, 47, 0.62);
  }

  // --- Coronel Oviedo: la rotonda del monumento a Florentín Oviedo: el soldado de bronce sobre el pedestal escalonado (la base gris
  // oscura, el bloque crema con el nombre y la columna con su placa), los faroles a sus costados, el mástil blanco y alto con la bandera,
  // el de la bandera roja y blanca de la ciudad, el césped con palmeras, los bolardos rojos y blancos con cadenas y el cordón pintado ---
  const geoOviedo = () => { const h = tamHito(), H = h * 1.3, x = eW * 0.44; return { h, H, x, yR: eH * 0.7, yC: eH * 0.735 }; };
  function banderaOviedo(px, py, fw, fh, t, anim, noche, kNb, fase) {   // roja, blanca y roja, con el escudito en el medio
    const ola = u => anim ? Math.sin(u * 2.4 - t / 260 + fase) * fh * 0.12 * u : fh * 0.05 * u, c = col => mezcla(mezcla(col, '#cfd6da', kNb * 0.4), NOCHE_HITO, noche * 0.4);
    [['#cf2a2a', 0, 0.3], ['#ffffff', 0.3, 0.7], ['#cf2a2a', 0.7, 1]].forEach(([col, a, b]) => {
      ex.fillStyle = c(col); ex.beginPath();
      for (let i = 0; i <= 5; i++) ex.lineTo(px + fw * i / 5, py + fh * a + ola(i / 5));
      for (let i = 5; i >= 0; i--) ex.lineTo(px + fw * i / 5, py + fh * b + ola(i / 5));
      ex.closePath(); ex.fill();
    });
    ex.fillStyle = c('#2f6b3a'); ex.beginPath(); ex.arc(px + fw * 0.5, py + fh * 0.5 + ola(0.5), fh * 0.12, 0, 6.283); ex.fill();
  }
  function oviedoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoOviedo(), { h, H, x, yR, yC } = G, y0 = yR - H * 1.2;
    hitoPre('oviedo', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarOviedo(g, G, noche, kNb, T, yAgua));
    banderaHito(x + H * 0.006, yR - H * 1.1, H * 0.24, H * 0.15, t, anim, noche, kNb, 0);
    banderaOviedo(x + H * 0.42 + H * 0.005, yR - H * 0.72, H * 0.17, H * 0.11, t, anim, noche, kNb, 1.6);
    traficoPuente(eW * 0.02, eW * 0.98, () => yC + h * 0.035, h, t, anim, noche, kNb, T, 9, 1.35);
  }
  function armarOviedo(g, G, noche, kNb, T, yAgua) {
    const { h, H, x, yR, yC } = G;
    // la ciudad detrás: edificios bajos y medianos
    {
      const R = semilla(29), FACH = ['#e6dfcf', '#d3d9dc', '#efe2c2', '#cfc4b2', '#e9e6e0'];
      for (let px = eW * 0.04, i = 0; px < eW * 0.96; i++) {
        const bw = h * (0.18 + R() * 0.2), bh = h * (0.12 + R() * (i % 4 === 1 ? 0.35 : 0.16)), col = lejosHito(FACH[i % FACH.length], noche, kNb, T, 0.3), yb = yR - h * 0.06;
        g.fillStyle = col; g.fillRect(px, yb - bh, bw, bh);
        g.fillStyle = oscuro(col, 0.12); g.fillRect(px + bw * 0.82, yb - bh, bw * 0.18, bh);
        for (let vy = yb - bh + h * 0.03; vy < yb - h * 0.03; vy += h * 0.05) for (let vx = px + bw * 0.12; vx < px + bw * 0.75; vx += h * 0.05) {
          g.fillStyle = noche > 0.3 ? (R() < 0.5 ? luzHito(noche, 0.85) : oscuro(col, 0.45)) : oscuro(col, 0.3); g.fillRect(vx, vy, h * 0.022, h * 0.022);
        }
        px += bw + h * (0.02 + R() * 0.08);
      }
      copasPerfil(g, eW * 0.03, eW * 0.97, px => yR - h * (0.14 + 0.06 * Math.sin(px * 0.07) ** 2), h, T, 31, yR - h * 0.04, 2);   // los árboles de la avenida
    }
    // el césped, la ruta con su línea punteada y sus cordones
    const pasto = oscuro(T[1], 0.04), asfalto = mezcla(mezcla('#55595f', T[1], 0.1), NOCHE_HITO, noche * 0.4);
    g.fillStyle = pasto; g.fillRect(eW * 0.02, yR - h * 0.06, eW * 0.96, yAgua + 2 - yR + h * 0.06);
    g.fillStyle = asfalto; g.fillRect(eW * 0.02, yC, eW * 0.96, h * 0.06);
    g.fillStyle = mezcla('#f1f1ea', NOCHE_HITO, noche * 0.4); for (let px = eW * 0.03; px < eW * 0.97; px += h * 0.14) g.fillRect(px, yC + h * 0.027, h * 0.07, Math.max(0.5, h * 0.007));
    g.fillStyle = mezcla('#d8d4c8', NOCHE_HITO, noche * 0.4); g.fillRect(eW * 0.02, yC + h * 0.06, eW * 0.96, h * 0.01);
    // el cordón de la rotonda, pintado de rojo y blanco
    for (let px = eW * 0.02, k = 0; px < eW * 0.98; px += h * 0.09, k++) { g.fillStyle = mezcla(k % 2 ? '#f4f2ee' : '#c8352e', NOCHE_HITO, noche * 0.45); g.fillRect(px, yC - h * 0.014, h * 0.09, h * 0.014); }
    // las palmeras del jardín de la rotonda
    const colP = mezcla(oscuro(T[1], 0.32), NOCHE_HITO, noche * 0.3);
    for (const [dx, a] of [[-1.55, 0.55], [-1.2, 0.48], [-0.85, 0.4], [0.95, 0.42], [1.3, 0.5]]) palmeraHito(g, x + dx * H, yR + h * 0.02, h * a, colP);
    // los bolardos bajos de bronce alrededor del monumento
    g.fillStyle = mezcla('#6a5a3e', NOCHE_HITO, noche * 0.35);
    for (const dx of [-0.42, -0.3, 0.3, 0.42]) { g.fillRect(x + dx * H - H * 0.012, yR - H * 0.05, H * 0.024, H * 0.06); g.beginPath(); g.arc(x + dx * H, yR - H * 0.05, H * 0.012, Math.PI, 0); g.fill(); }
    // el medallón de bronce, a la derecha
    g.fillStyle = mezcla('#5a4a32', NOCHE_HITO, noche * 0.3); g.fillRect(x + H * 0.68, yR - H * 0.14, Math.max(0.6, H * 0.01), H * 0.14);
    g.beginPath(); g.arc(x + H * 0.685, yR - H * 0.2, H * 0.065, 0, 6.283); g.fill();
    g.strokeStyle = mezcla('#8a7448', NOCHE_HITO, noche * 0.3); g.lineWidth = Math.max(0.5, H * 0.008); g.beginPath(); g.arc(x + H * 0.685, yR - H * 0.2, H * 0.045, 0, 6.283); g.stroke();
    // los mástiles: el alto y blanco detrás de la estatua (más grueso abajo), el de la izquierda sin bandera y el de la derecha
    const mastil = mezcla('#f2f3f4', NOCHE_HITO, noche * 0.45);
    g.fillStyle = mastil;
    g.fillRect(x - H * 0.012, yR - H * 1.12, H * 0.012, H * 1.1); g.fillRect(x - H * 0.022, yR - H * 0.62, H * 0.032, H * 0.6);
    g.fillRect(x - H * 0.42, yR - H * 0.82, Math.max(0.6, H * 0.01), H * 0.82); g.fillRect(x + H * 0.42, yR - H * 0.74, Math.max(0.6, H * 0.01), H * 0.74);
    g.beginPath(); for (const [mx, my] of [[x - H * 0.006, yR - H * 1.12], [x - H * 0.415, yR - H * 0.82], [x + H * 0.425, yR - H * 0.74]]) { g.moveTo(mx + H * 0.012, my); g.arc(mx, my, H * 0.012, 0, 6.283); } g.fill();
    // el pedestal: la base gris oscura con el frente inclinado, el bloque crema con la franja del nombre, la columna con la placa y la cornisa
    const crema = paredHito('#ece0c0', noche, kNb, T), sombra = oscuro(crema, 0.16), gris = mezcla(mezcla('#4a4d52', T[1], 0.08), NOCHE_HITO, noche * 0.3), placa = mezcla('#2e3034', NOCHE_HITO, noche * 0.2);
    if (noche > 0.05) halo(g, x, yR - H * 0.35, H * 0.7, 0.32 * noche);
    g.fillStyle = mezcla(crema, '#b9b2a2', 0.4); g.fillRect(x - H * 0.3, yR - H * 0.015, H * 0.6, H * 0.025);   // el piso del monumento
    g.fillStyle = gris; g.beginPath(); g.moveTo(x - H * 0.23, yR - H * 0.01); g.lineTo(x - H * 0.19, yR - H * 0.08); g.lineTo(x + H * 0.19, yR - H * 0.08); g.lineTo(x + H * 0.23, yR - H * 0.01); g.closePath(); g.fill();
    g.fillStyle = claro(gris, 0.12); g.fillRect(x - H * 0.19, yR - H * 0.085, H * 0.38, H * 0.01);
    g.fillStyle = crema; g.fillRect(x - H * 0.16, yR - H * 0.2, H * 0.32, H * 0.12); g.fillStyle = sombra; g.fillRect(x + H * 0.12, yR - H * 0.2, H * 0.04, H * 0.12);
    g.fillStyle = mezcla(crema, '#7e7f80', 0.45); g.fillRect(x - H * 0.13, yR - H * 0.16, H * 0.26, H * 0.045);   // la franja del nombre
    g.fillStyle = claro(crema, 0.25); for (let k = 0; k < 9; k++) if (k !== 4) g.fillRect(x - H * 0.11 + k * H * 0.025, yR - H * 0.15, H * 0.016, H * 0.024);
    g.fillStyle = claro(crema, 0.1); g.fillRect(x - H * 0.1, yR - H * 0.225, H * 0.2, H * 0.025);
    g.fillStyle = crema; g.fillRect(x - H * 0.065, yR - H * 0.4, H * 0.13, H * 0.18); g.fillStyle = sombra; g.fillRect(x + H * 0.04, yR - H * 0.4, H * 0.025, H * 0.18);
    g.fillStyle = placa; g.fillRect(x - H * 0.035, yR - H * 0.36, H * 0.06, H * 0.08);
    g.fillStyle = claro(placa, 0.35); for (let k = 0; k < 3; k++) g.fillRect(x - H * 0.025, yR - H * 0.345 + k * H * 0.022, H * 0.04, Math.max(0.4, H * 0.005));
    g.fillStyle = claro(crema, 0.15); g.fillRect(x - H * 0.085, yR - H * 0.42, H * 0.17, H * 0.025); g.fillStyle = sombra; g.fillRect(x - H * 0.085, yR - H * 0.4, H * 0.17, H * 0.006);
    // el soldado de bronce: de pie, con su quepis y el sable al costado
    {
      const bronce = mezcla(mezcla('#4e463a', T[1], 0.08), NOCHE_HITO, noche * 0.15), luzB = claro(bronce, 0.28), fy = yR - H * 0.42, s = H * 0.26;
      g.fillStyle = bronce;
      g.fillRect(x - s * 0.08, fy - s * 0.42, s * 0.065, s * 0.42); g.fillRect(x + s * 0.015, fy - s * 0.42, s * 0.065, s * 0.42);
      g.beginPath(); g.moveTo(x - s * 0.14, fy - s * 0.38); g.lineTo(x - s * 0.11, fy - s * 0.8); g.lineTo(x + s * 0.11, fy - s * 0.8); g.lineTo(x + s * 0.14, fy - s * 0.38); g.closePath(); g.fill();   // la levita
      g.beginPath(); g.arc(x, fy - s * 0.87, s * 0.07, 0, 6.283); g.fill();
      g.fillRect(x - s * 0.065, fy - s * 0.99, s * 0.13, s * 0.07);                                  // el quepis
      g.fillStyle = luzB; g.fillRect(x - s * 0.11, fy - s * 0.78, s * 0.035, s * 0.36);
      g.strokeStyle = bronce; g.lineCap = 'round'; g.lineWidth = Math.max(0.8, s * 0.06); g.beginPath();
      g.moveTo(x - s * 0.11, fy - s * 0.76); g.lineTo(x - s * 0.15, fy - s * 0.5); g.moveTo(x + s * 0.11, fy - s * 0.76); g.lineTo(x + s * 0.16, fy - s * 0.52); g.stroke();
      g.lineWidth = Math.max(0.5, s * 0.025); g.beginPath(); g.moveTo(x + s * 0.16, fy - s * 0.5); g.lineTo(x + s * 0.12, fy - s * 0.12); g.stroke();   // el sable
      // los dos faroles a los costados de la estatua, en sus brazos de hierro
      g.strokeStyle = mezcla('#2e3034', NOCHE_HITO, noche * 0.2); g.lineWidth = Math.max(0.5, H * 0.007); g.beginPath();
      for (const k of [-1, 1]) { g.moveTo(x + k * H * 0.03, fy - H * 0.02); g.quadraticCurveTo(x + k * H * 0.07, fy - H * 0.08, x + k * H * 0.1, fy - H * 0.13); } g.stroke();
      for (const k of [-1, 1]) {
        g.fillStyle = noche > 0.3 ? '#fff2c8' : mezcla('#e8e6e0', T[1], 0.1); g.beginPath(); g.arc(x + k * H * 0.1, fy - H * 0.14, H * 0.016, 0, 6.283); g.fill();
        if (noche > 0.3) halo(g, x + k * H * 0.1, fy - H * 0.14, H * 0.12, 0.5 * noche);
      }
    }
    // los bolardos rojos y blancos del frente, con las cadenas colgando entre ellos
    {
      const yb = yC - h * 0.02, alto = h * 0.13, paso = h * 0.42, blanco = mezcla('#f4f2ee', NOCHE_HITO, noche * 0.45), rojo = mezcla('#c8352e', NOCHE_HITO, noche * 0.45);
      g.strokeStyle = mezcla('#d9d9d4', NOCHE_HITO, noche * 0.45); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();
      for (let px = eW * 0.05; px + paso < eW * 0.97; px += paso) { g.moveTo(px, yb - alto * 0.8); g.quadraticCurveTo(px + paso / 2, yb - alto * 0.25, px + paso, yb - alto * 0.8); }
      g.stroke();
      for (let px = eW * 0.05; px < eW * 0.97; px += paso) {
        g.fillStyle = blanco; g.fillRect(px - h * 0.01, yb - alto, h * 0.02, alto);
        g.fillStyle = rojo; g.fillRect(px - h * 0.01, yb - alto, h * 0.02, alto * 0.22); g.fillRect(px - h * 0.01, yb - alto * 0.55, h * 0.02, alto * 0.18);
      }
    }
    if (noche > 0.3) {                                              // las columnas de alumbrado de la ruta
      for (let px = eW * 0.06; px < eW * 0.96; px += h * 0.6) {
        g.fillStyle = mezcla('#6b737b', NOCHE_HITO, 0.5); g.fillRect(px, yC - h * 0.3, Math.max(0.6, h * 0.01), h * 0.3);
        halo(g, px, yC - h * 0.3, h * 0.2, 0.5 * noche);
      }
    }
  }
  // --- Caazapá: la iglesia San Pablo, blanca con sus franjas grises, la fachada de cinco calles con el remate escalonado y la torre del
  // medio con dos cuerpos de campanas y la aguja blanca; delante, el Ykua Bolaños: el manantial de agua rojiza entre piedras, y detrás
  // el muro de piedra con el mural de fray Luis Bolaños y la procesión ---
  function caazapaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.25, base = altColina(x) + eH * 0.03, y0 = base - h * 1.3;
    hitoPre('caazapa', x - h * 2.7, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCaazapa(g, x, base, h, w, noche, kNb, T, yAgua));
    if (anim) {                                                     // el agua del manantial brilla
      const mx = x - h * 1.0, my = yAgua - h * 0.12;
      ex.fillStyle = `rgba(255,236,220,${0.3 + 0.2 * Math.sin(t / 400)})`;
      for (let k = 0; k < 3; k++) ex.fillRect(mx - h * 0.12 + ((t / 30 + k * 23) % (h * 0.24)), my + (k - 1) * h * 0.012, h * 0.04, Math.max(0.5, h * 0.006));
    }
  }
  function armarCaazapa(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const pared = paredHito('#f8f6f0', noche, kNb, T), lado = oscuro(pared, 0.14), gris = mezcla(mezcla(mezcla('#8e9399', T[1], 0.12), NOCHE_HITO, noche * 0.35), '#cfd6da', kNb * 0.3);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#4a3a30', pared, 0.08), hueco = noche > 0.3 ? luzHito(noche, 0.8) : mezcla(oscuro(pared, 0.55), '#3e4658', 0.35);
    const oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a';
    if (noche > 0.05) halo(g, x, base - h * 0.5, h * 1.4, 0.28 * noche);
    lomaHito(g, x, base, w * 1.05, h, yAgua, oscuro(T[1], 0.06));
    rect(x - w * 0.6, base - h * 0.01, w * 1.2, h * 0.03, mezcla(claro(T[1], 0.14), '#c9b88e', 0.3));
    const fw = w * 0.74, fT = base - h * 0.36, s1 = fT - h * 0.05, s2 = s1 - h * 0.05;
    // la torre: nace de la fachada; dos cuerpos de campanas con sus cornisas grises y la aguja blanca
    {
      const tw = w * 0.17, t1 = base - h * 0.66, t2 = base - h * 0.84;
      rect(x - tw / 2, t1, tw, s2 - t1 + h * 0.02, pared); rect(x + tw / 2 - tw * 0.18, t1, tw * 0.18, s2 - t1, lado);
      g.fillStyle = gris; g.fillRect(x - tw / 2, t1, h * 0.014, s2 - t1); g.fillRect(x + tw / 2 - h * 0.014, t1, h * 0.014, s2 - t1);
      g.fillStyle = hueco; arcoV(x, s2 - h * 0.025, tw * 0.46, (s2 - t1) * 0.72);
      g.fillStyle = oro; g.beginPath(); g.arc(x, s2 - h * 0.025 - (s2 - t1) * 0.5, tw * 0.13, Math.PI, 0); g.fill();
      rect(x - tw / 2 - h * 0.014, t1 - h * 0.01, tw + h * 0.028, h * 0.022, gris);
      const tw2 = tw * 0.82;
      rect(x - tw2 / 2, t2, tw2, t1 - t2, pared); rect(x + tw2 / 2 - tw2 * 0.18, t2, tw2 * 0.18, t1 - t2, lado);
      g.fillStyle = hueco; arcoV(x, t1 - h * 0.018, tw2 * 0.46, (t1 - t2) * 0.7);
      rect(x - tw2 / 2 - h * 0.012, t2 - h * 0.008, tw2 + h * 0.024, h * 0.018, gris);
      g.fillStyle = pared; g.beginPath(); g.moveTo(x - tw2 * 0.46, t2 - h * 0.008); g.lineTo(x, t2 - h * 0.3); g.lineTo(x + tw2 * 0.46, t2 - h * 0.008); g.closePath(); g.fill();
      g.fillStyle = oscuro(pared, 0.14); g.beginPath(); g.moveTo(x, t2 - h * 0.3); g.lineTo(x + tw2 * 0.46, t2 - h * 0.008); g.lineTo(x + tw2 * 0.06, t2 - h * 0.008); g.closePath(); g.fill();
      cruz(x, t2 - h * 0.3, t2 - h * 0.39, h * 0.024, oro);
    }
    // la fachada de cinco calles con el remate escalonado, bordeado por la franja gris
    const perfil = [[-0.5, fT], [-0.3, fT], [-0.3, s1], [-0.13, s1], [-0.13, s2], [0.13, s2], [0.13, s1], [0.3, s1], [0.3, fT], [0.5, fT]];
    g.fillStyle = pared; g.beginPath(); g.moveTo(x - fw / 2, base); for (const [u, yy] of perfil) g.lineTo(x + u * fw, yy); g.lineTo(x + fw / 2, base); g.closePath(); g.fill();
    rect(x + fw / 2 - fw * 0.06, fT, fw * 0.06, base - fT, lado);
    g.strokeStyle = gris; g.lineWidth = Math.max(0.8, h * 0.022); g.lineJoin = 'miter'; g.beginPath(); perfil.forEach(([u, yy], i) => i ? g.lineTo(x + u * fw, yy) : g.moveTo(x + u * fw - h * 0.01, yy)); g.lineTo(x + fw / 2 + h * 0.01, fT); g.stroke();
    rect(x - fw / 2 - h * 0.008, base - h * 0.04, fw + h * 0.016, h * 0.04, gris);                      // el zócalo gris
    rect(x - fw / 2, base - h * 0.2, fw, h * 0.012, gris);                                           // la cornisa del medio
    g.fillStyle = gris; for (const u of [-0.5, -0.3, -0.13, 0.13, 0.3, 0.5]) g.fillRect(x + u * fw - h * 0.01 - (u === 0.5 ? h * 0.008 : u === -0.5 ? -h * 0.008 : 0), fT, h * 0.02, base - fT);   // las pilastras
    g.fillStyle = gris; arcoV(x, base - h * 0.04, fw * 0.17, h * 0.2); g.fillStyle = vano; arcoV(x, base - h * 0.04, fw * 0.13, h * 0.18);   // el portal
    for (const k of [-1, 1]) {
      g.fillStyle = hueco; arcoV(x + k * fw * 0.215, base - h * 0.07, fw * 0.07, h * 0.1); arcoV(x + k * fw * 0.215, base - h * 0.24, fw * 0.06, h * 0.08);
      g.fillStyle = hueco; arcoV(x + k * fw * 0.4, base - h * 0.08, fw * 0.06, h * 0.08); g.beginPath(); g.arc(x + k * fw * 0.4, base - h * 0.27, h * 0.018, 0, 6.283); g.fill();
    }
    g.fillStyle = hueco; g.beginPath(); g.arc(x, s2 + h * 0.03, h * 0.022, 0, 6.283); g.fill();
    for (let k = 0; k < 2; k++) { const ew = fw * (0.4 + k * 0.1); rect(x - ew / 2, base + k * h * 0.014, ew, h * 0.014, k % 2 ? oscuro(gris, 0.1) : gris); }
    monteHito(g, x, base, h, w, T, 59, 0.66);
    // el Ykua Bolaños: los árboles, el muro de piedra con el mural del fraile y la procesión, y el pozo de agua rojiza entre piedras
    {
      g.save(); g.translate(x - h * 1.0, yAgua - h * 0.12); g.scale(1.3, 1.3); g.translate(-(x - h * 1.0), -(yAgua - h * 0.12));
      const mx = x - h * 1.0, my = yAgua - h * 0.12, piedra = paredHito('#b8a68c', noche, kNb, T), agua = mezcla(mezcla('#a4573a', T[1], 0.1), NOCHE_HITO, noche * 0.55);
      const R = semilla(71);
      for (const [col, k] of [[oscuro(T[1], 0.28), 1], [oscuro(T[1], 0.12), 0.82], [claro(T[1], 0.06), 0.45]]) {
        g.fillStyle = col; g.beginPath();
        for (let i = 0; i < 14; i++) { const px = mx + (i - 6.5) * h * 0.075 + (R() - 0.5) * h * 0.04, py = my - h * (0.28 + R() * 0.1) - (Math.abs(i - 6.5) < 3 ? 0 : h * 0.03), r = h * (0.07 + R() * 0.04) * k; g.moveTo(px + r, py); g.arc(px - (1 - k) * r * 0.3, py - (1 - k) * r * 0.4, r, 0, 6.283); }
        g.fill();
      }
      g.fillStyle = oscuro(T[1], 0.1); g.beginPath(); g.moveTo(mx - h * 0.6, yAgua + 2); g.quadraticCurveTo(mx - h * 0.45, my - h * 0.06, mx, my - h * 0.06); g.quadraticCurveTo(mx + h * 0.45, my - h * 0.06, mx + h * 0.6, yAgua + 2); g.closePath(); g.fill();
      // el muro de piedra, con el borde de arriba irregular, y el mural enmarcado
      const a = mx - h * 0.3, b = mx + h * 0.3, mb = my - h * 0.025, mt = my - h * 0.28;
      g.fillStyle = piedra; g.beginPath(); g.moveTo(a, mb); g.lineTo(a, mt + h * 0.03);
      for (let k = 0; k <= 8; k++) g.lineTo(a + (b - a) * k / 8, mt + (k % 2 ? 0 : h * 0.015) + (k === 0 || k === 8 ? h * 0.03 : 0));
      g.lineTo(b, mb); g.closePath(); g.fill();
      g.fillStyle = oscuro(piedra, 0.18); for (let yy = mt + h * 0.04; yy < mb; yy += h * 0.035) for (let px = a + ((yy * 7) % (h * 0.06)); px < b - h * 0.02; px += h * 0.07) g.fillRect(px, yy, h * 0.04, Math.max(0.4, h * 0.006));
      const ma = mx - h * 0.22, mbb = mx + h * 0.22, mt2 = mt + h * 0.05, mb2 = mb - h * 0.04, fondo = paredHito('#d9cdb0', noche, kNb, T);
      rect(ma - h * 0.01, mt2 - h * 0.01, mbb - ma + h * 0.02, mb2 - mt2 + h * 0.02, oscuro(piedra, 0.3));
      rect(ma, mt2, mbb - ma, mb2 - mt2, fondo);
      rect(ma, mb2 - (mb2 - mt2) * 0.3, mbb - ma, (mb2 - mt2) * 0.3, mezcla(fondo, '#8a7a50', 0.35));       // el suelo pintado
      const habito = mezcla(mezcla('#6e4a2e', T[1], 0.08), NOCHE_HITO, noche * 0.4), piel = mezcla('#c99b74', NOCHE_HITO, noche * 0.4);
      { const fx = ma + h * 0.07, fy = mb2 - h * 0.01, s = h * 0.17;                                  // fray Luis, grande, con el bastón
        g.fillStyle = habito; g.beginPath(); g.moveTo(fx - s * 0.16, fy); g.lineTo(fx - s * 0.1, fy - s * 0.78); g.lineTo(fx + s * 0.1, fy - s * 0.78); g.lineTo(fx + s * 0.16, fy); g.closePath(); g.fill();
        g.beginPath(); g.arc(fx, fy - s * 0.84, s * 0.1, 0, 6.283); g.fill(); g.fillStyle = piel; g.beginPath(); g.arc(fx + s * 0.02, fy - s * 0.84, s * 0.07, 0, 6.283); g.fill();
        g.strokeStyle = oscuro(habito, 0.3); g.lineWidth = Math.max(0.5, s * 0.03); g.beginPath(); g.moveTo(fx + s * 0.22, fy); g.lineTo(fx + s * 0.22, fy - s * 0.95); g.stroke(); }
      const ROPA = ['#f2efe6', '#c0392b', '#2e6aa8', '#e8c35a', '#f2efe6', '#7a8a4a'];
      for (let k = 0; k < 6; k++) {                                  // la procesión que lo sigue
        const fx = ma + h * 0.15 + k * h * 0.045, fy = mb2 - h * 0.015 - (k % 2) * h * 0.006, s = h * (0.1 - k * 0.006);
        g.fillStyle = mezcla(ROPA[k], NOCHE_HITO, noche * 0.4); g.fillRect(fx - s * 0.13, fy - s * 0.72, s * 0.26, s * 0.72);
        g.fillStyle = piel; g.beginPath(); g.arc(fx, fy - s * 0.82, s * 0.1, 0, 6.283); g.fill();
      }
      g.strokeStyle = oscuro(piedra, 0.3); g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(ma + h * 0.33, mt2 + h * 0.06); g.lineTo(ma + h * 0.33, mt2 + h * 0.015); g.lineTo(ma + h * 0.4, mt2 + h * 0.015); g.stroke();   // el estandarte
      g.fillStyle = mezcla('#f2efe6', NOCHE_HITO, noche * 0.4); g.fillRect(ma + h * 0.335, mt2 + h * 0.015, h * 0.045, h * 0.03);
      // el pozo: piedras alrededor y el agua rojiza
      g.fillStyle = oscuro(piedra, 0.2); g.beginPath(); g.ellipse(mx, my + h * 0.01, h * 0.22, h * 0.058, 0, 0, 6.283); g.fill();
      g.fillStyle = agua; g.beginPath(); g.ellipse(mx, my, h * 0.17, h * 0.038, 0, 0, 6.283); g.fill();
      g.fillStyle = claro(agua, 0.3); g.beginPath(); g.ellipse(mx - h * 0.05, my - h * 0.01, h * 0.06, h * 0.009, 0, 0, 6.283); g.fill();
      for (let k = 0; k < 13; k++) { const a2 = k / 13 * 6.283, px = mx + Math.cos(a2) * h * 0.195, py = my + Math.sin(a2) * h * 0.048, r = h * (0.02 + (k % 3) * 0.006); g.fillStyle = k % 2 ? piedra : oscuro(piedra, 0.1); g.beginPath(); g.ellipse(px, py, r * 1.3, r * 0.8, 0, 0, 6.283); g.fill(); }
      g.restore();
    }
  }
  // --- San Juan Bautista de las Misiones: la casona colonial gastada, de revoque ocre con la piedra arenisca asomando, las ventanas
  // con marcos labrados y rejas; a la izquierda, el muro del jardín con el mural en arco de Mangoré (de traje blanco y con su
  // guitarra, sobre fondo naranja) y el cartel rojo y blanco del bicentenario; a la derecha, la esquina de una casa de arenisca ---
  function sanJuanEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.5, base = altColina(x) + eH * 0.03, y0 = base - h * 1.0;
    hitoPre('sanjuan', x - h * 2.5, y0, h * 5, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSanJuan(g, x, base, h, w, noche, kNb, T, yAgua));
  }
  function armarSanJuan(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const ocre = paredHito('#dcae62', noche, kNb, T), arenisca = mezcla(paredHito('#c07a4e', noche, kNb, T), '#8a4a2e', 0.12), marco = paredHito('#efe2c4', noche, kNb, T);
    const teja = mezcla(mezcla('#a9533a', T[1], 0.12), NOCHE_HITO, noche * 0.4), reja = mezcla('#2a2a30', NOCHE_HITO, noche * 0.3);
    const vidrio = noche > 0.3 ? luzHito(noche) : mezcla('#3a3f4c', ocre, 0.12), madera = mezcla(mezcla('#5e3a26', T[1], 0.08), NOCHE_HITO, noche * 0.3);
    if (noche > 0.05) halo(g, x - w * 0.1, base - h * 0.25, h * 1.4, 0.26 * noche);
    lomaHito(g, x, base, w * 0.9, h, yAgua, oscuro(T[1], 0.06));
    rect(x - w * 0.95, base - h * 0.01, w * 1.85, h * 0.03, mezcla(claro(T[1], 0.14), '#c9b88e', 0.3));
    // la casona: el revoque ocre gastado, con manchas donde asoma la arenisca
    const x1 = x - w * 0.28, x2 = x + w * 0.42, yA = base - h * 0.36;
    rect(x1, yA, x2 - x1, base - yA, ocre);
    {
      g.save(); g.beginPath(); g.rect(x1, yA, x2 - x1, base - yA); g.clip();
      const R = semilla(53); g.fillStyle = arenisca;
      for (let k = 0; k < 9; k++) { const px = x1 + R() * (x2 - x1), py = yA + h * 0.04 + R() * (base - yA), rx = h * (0.03 + R() * 0.05), ry = h * (0.02 + R() * 0.03); g.beginPath(); g.ellipse(px, py, rx, ry, R() - 0.5, 0, 6.283); g.fill(); }
      rect(x1, base - h * 0.07, x2 - x1, h * 0.07, arenisca);                                         // el zócalo sin revoque
      g.fillStyle = oscuro(ocre, 0.1); for (let k = 0; k < 6; k++) { const px = x1 + R() * (x2 - x1); g.fillRect(px, yA + h * 0.03, Math.max(0.5, h * 0.006), h * (0.05 + R() * 0.1)); }   // las chorreaduras
      g.restore();
    }
    rect(x2 - (x2 - x1) * 0.06, yA, (x2 - x1) * 0.06, base - yA, oscuro(ocre, 0.15));
    rect(x1 - h * 0.012, yA - h * 0.02, x2 - x1 + h * 0.024, h * 0.028, marco);                         // la cornisa
    techoTejas(g, x1, x2, yA - h * 0.02, yA - h * 0.15, h * 0.02, teja, h);
    // las ventanas altas con marco labrado, el guardapolvo de arriba y la reja; en el medio, el portón de madera
    for (const k of [0.13, 0.33, 0.67, 0.87]) {
      const cx = x1 + (x2 - x1) * k, vw = h * 0.075, vt = base - h * 0.29, vb = base - h * 0.09;
      rect(cx - vw / 2 - h * 0.016, vt - h * 0.012, vw + h * 0.032, vb - vt + h * 0.024, marco);
      g.fillStyle = marco; g.beginPath(); g.moveTo(cx - vw / 2 - h * 0.03, vt - h * 0.012); g.quadraticCurveTo(cx, vt - h * 0.06, cx + vw / 2 + h * 0.03, vt - h * 0.012); g.closePath(); g.fill();   // el guardapolvo en arco
      rect(cx - vw / 2 - h * 0.026, vb + h * 0.008, vw + h * 0.052, h * 0.014, marco);
      rect(cx - vw / 2, vt, vw, vb - vt, vidrio);
      g.fillStyle = reja; for (let j = 1; j < 5; j++) g.fillRect(cx - vw / 2 + vw * j / 5 - h * 0.003, vt, Math.max(0.5, h * 0.006), vb - vt);
      g.fillRect(cx - vw / 2, vt + (vb - vt) * 0.5, vw, Math.max(0.5, h * 0.006));
    }
    { const cx = x1 + (x2 - x1) * 0.5, pw = h * 0.11; rect(cx - pw / 2 - h * 0.018, base - h * 0.27, pw + h * 0.036, h * 0.27, marco); g.fillStyle = madera; arcoV(cx, base, pw, h * 0.25); g.fillStyle = oscuro(madera, 0.3); g.fillRect(cx - h * 0.003, base - h * 0.2, Math.max(0.5, h * 0.006), h * 0.2); }
    // el muro del jardín con el mural en arco de Mangoré
    {
      const a = x - w * 1.02, b = x1, wt = base - h * 0.2, muro = paredHito('#ece4d2', noche, kNb, T);
      const mc = x - w * 0.66, mw = h * 0.34, mt = base - h * 0.48;
      g.fillStyle = muro; g.beginPath(); g.moveTo(a, base); g.lineTo(a, wt); g.lineTo(mc - mw / 2 - h * 0.03, wt); g.lineTo(mc - mw / 2 - h * 0.03, mt + mw / 2 + h * 0.03);
      g.arc(mc, mt + mw / 2 + h * 0.03, mw / 2 + h * 0.03, Math.PI, 0); g.lineTo(mc + mw / 2 + h * 0.03, wt); g.lineTo(b, wt); g.lineTo(b, base); g.closePath(); g.fill();
      rect(a - h * 0.008, wt - h * 0.012, mc - mw / 2 - h * 0.03 - a + h * 0.008, h * 0.014, oscuro(muro, 0.12)); rect(mc + mw / 2 + h * 0.03, wt - h * 0.012, b - mc - mw / 2 - h * 0.03, h * 0.014, oscuro(muro, 0.12));
      rect(a, base - h * 0.05, b - a, h * 0.05, mezcla(muro, arenisca, 0.45));
      const naranja = mezcla(mezcla('#ec7f2a', T[1], 0.06), NOCHE_HITO, noche * 0.3);
      g.fillStyle = naranja; g.beginPath(); g.moveTo(mc - mw / 2, base - h * 0.03); g.lineTo(mc - mw / 2, mt + mw / 2); g.arc(mc, mt + mw / 2, mw / 2, Math.PI, 0); g.lineTo(mc + mw / 2, base - h * 0.03); g.closePath(); g.fill();
      g.fillStyle = claro(naranja, 0.2); g.beginPath(); g.arc(mc + h * 0.06, mt + h * 0.12, h * 0.07, 0, 6.283); g.fill();   // el sol pintado detrás
      // Mangoré: traje blanco, el pelo y el bigote oscuros, la guitarra en brazos
      const s = h * 0.36, fx = mc - h * 0.01, fy = base - h * 0.035, traje = mezcla('#f7f5ef', NOCHE_HITO, noche * 0.3), piel = mezcla('#c9946c', NOCHE_HITO, noche * 0.3), pelo = mezcla('#2a2220', NOCHE_HITO, noche * 0.2);
      g.fillStyle = traje; g.fillRect(fx - s * 0.12, fy - s * 0.42, s * 0.1, s * 0.42); g.fillRect(fx + s * 0.02, fy - s * 0.42, s * 0.1, s * 0.42);
      g.beginPath(); g.moveTo(fx - s * 0.17, fy - s * 0.4); g.lineTo(fx - s * 0.15, fy - s * 0.78); g.lineTo(fx + s * 0.15, fy - s * 0.78); g.lineTo(fx + s * 0.17, fy - s * 0.4); g.closePath(); g.fill();
      g.fillStyle = oscuro(traje, 0.2); g.fillRect(fx + s * 0.08, fy - s * 0.78, s * 0.07, s * 0.38);
      g.fillStyle = piel; g.beginPath(); g.arc(fx, fy - s * 0.87, s * 0.085, 0, 6.283); g.fill();
      g.fillStyle = pelo; g.beginPath(); g.arc(fx, fy - s * 0.9, s * 0.085, Math.PI * 1.05, Math.PI * 1.95); g.fill(); g.fillRect(fx - s * 0.04, fy - s * 0.85, s * 0.08, Math.max(0.5, s * 0.02));
      const caja = mezcla(mezcla('#b5652e', T[1], 0.05), NOCHE_HITO, noche * 0.3);
      g.fillStyle = caja; g.beginPath(); g.ellipse(fx + s * 0.04, fy - s * 0.5, s * 0.12, s * 0.09, -0.6, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(fx - s * 0.05, fy - s * 0.6, s * 0.085, s * 0.07, -0.6, 0, 6.283); g.fill();
      g.fillStyle = oscuro(caja, 0.5); g.beginPath(); g.arc(fx - s * 0.005, fy - s * 0.55, s * 0.028, 0, 6.283); g.fill();
      g.strokeStyle = oscuro(caja, 0.4); g.lineWidth = Math.max(0.6, s * 0.03); g.lineCap = 'round'; g.beginPath(); g.moveTo(fx - s * 0.08, fy - s * 0.64); g.lineTo(fx - s * 0.26, fy - s * 0.86); g.stroke();
      g.strokeStyle = traje; g.lineWidth = Math.max(0.7, s * 0.06); g.beginPath(); g.moveTo(fx + s * 0.13, fy - s * 0.74); g.lineTo(fx + s * 0.14, fy - s * 0.55); g.lineTo(fx + s * 0.06, fy - s * 0.5); g.moveTo(fx - s * 0.13, fy - s * 0.74); g.lineTo(fx - s * 0.2, fy - s * 0.74); g.stroke();
      // el cartel del bicentenario, rojo y blanco con el emblema
      const cx = x - w * 0.42, cw = h * 0.17, ct = base - h * 0.34, rojo = mezcla(mezcla('#c8262a', T[1], 0.06), NOCHE_HITO, noche * 0.3), bl = mezcla('#f7f5ef', NOCHE_HITO, noche * 0.3);
      rect(cx - cw / 2, ct, cw, h * 0.26, bl); rect(cx - cw / 2, ct, cw, h * 0.07, rojo); rect(cx - cw / 2, ct + h * 0.21, cw, h * 0.05, rojo);
      g.strokeStyle = rojo; g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath(); g.arc(cx, ct + h * 0.14, h * 0.045, 0, 6.283); g.stroke();
      g.fillStyle = rojo; g.beginPath(); g.arc(cx, ct + h * 0.14, h * 0.018, 0, 6.283); g.fill();
      g.fillStyle = bl; for (const k of [-1, 0, 1]) g.fillRect(cx + k * cw * 0.25 - h * 0.015, ct + h * 0.03, h * 0.03, Math.max(0.5, h * 0.01));
      rect(cx - cw / 2, ct + h * 0.26, Math.max(0.6, h * 0.012), base - ct - h * 0.26, reja); rect(cx + cw / 2 - h * 0.012, ct + h * 0.26, Math.max(0.6, h * 0.012), base - ct - h * 0.26, reja);
      if (noche > 0.3) halo(g, mc, mt + mw * 0.6, h * 0.35, 0.3 * noche);
    }
    // la esquina de la casa de arenisca, a la derecha, con su techo de tejas
    {
      const a = x2 + h * 0.08, b = x + w * 0.86, yt = base - h * 0.25, ar = mezcla(arenisca, '#d8a070', 0.25);
      rect(a, yt, b - a, base - yt, ar);
      g.fillStyle = oscuro(ar, 0.15); for (let yy = yt + h * 0.03; yy < base; yy += h * 0.03) for (let px = a + ((yy * 5) % (h * 0.05)); px < b - h * 0.01; px += h * 0.06) g.fillRect(px, yy, h * 0.045, Math.max(0.4, h * 0.005));
      rect(b - h * 0.04, yt, h * 0.04, base - yt, oscuro(ar, 0.18));
      g.fillStyle = noche > 0.3 ? luzHito(noche, 0.8) : oscuro(ar, 0.5); g.fillRect(a + (b - a) * 0.35, base - h * 0.17, h * 0.06, h * 0.17);
      techoTejas(g, a, b, yt, yt - h * 0.13, h * 0.025, teja, h);
    }
    monteHito(g, x, base, h, w, T, 41, 0.75);
  }

  // --- Paraguarí, la ciudad de los cerros: el cerrito de roca colorada con la gran cruz blanca en la cima, la escalera blanca que sube
  // en zigzag sobre sus pilares, con barandas, la casita del pie con su mural de colores y, detrás, la cordillera; a la izquierda, la
  // vieja estación del tren, crema con zócalo bordó, ventanas con su arco y el alero de chapa sobre ménsulas de hierro ---
  const geoParaguari = () => { const h = tamHito() * 1.1, pie = eH * 0.705; return { h, x: eW * 0.45, pie, cima: pie - h * 0.8 }; };
  function paraguariEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoParaguari(), y0 = G.cima - G.h * 0.9;
    hitoPre('paraguari', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarParaguari(g, G, noche, kNb, T, yAgua));
  }
  function armarParaguari(g, G, noche, kNb, T, yAgua) {
    const { h, x, pie, cima } = G, { rect, cruz } = herrHito(g, h);
    g.fillStyle = oscuro(T[1], 0.05); g.fillRect(eW * 0.02, pie - h * 0.03, eW * 0.96, yAgua + 2 - pie + h * 0.03);
    copasPerfil(g, eW * 0.03, eW * 0.97, px => pie - h * (0.08 + 0.05 * Math.sin(px * 0.11) ** 2), h, T, 37, pie, 2, px => Math.abs(px - x) < h * 0.6);
    // el cerrito: roca colorada, con vetas oscuras y manchas de musgo
    const roca = mezcla(mezcla(mezcla('#8c4a30', T[1], 0.1), '#c98e62', noche * 0.15), NOCHE_HITO, noche * 0.45), rocaO = oscuro(roca, 0.3), musgo = mezcla(oscuro(T[1], 0.15), NOCHE_HITO, noche * 0.3);
    const alto = u => h * (0.8 * Math.pow(Math.max(0, 1 - Math.abs(u / 0.6) ** 2.6), 0.55) + (Math.abs(u) < 0.58 ? 0.02 * Math.sin(u * 37) + 0.014 * Math.sin(u * 71 + 1) : 0));
    { const gr = g.createLinearGradient(x - h * 0.6, 0, x + h * 0.6, 0); gr.addColorStop(0, claro(roca, 0.12)); gr.addColorStop(0.55, roca); gr.addColorStop(1, oscuro(roca, 0.25));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - h * 0.62, pie); for (let u = -0.6; u <= 0.6; u += 0.015) g.lineTo(x + u * h, pie - alto(u)); g.lineTo(x + h * 0.62, pie); g.closePath(); g.fill(); }
    g.fillStyle = rocaO; g.beginPath(); g.moveTo(x + h * 0.6, pie); for (let u = 0.6; u >= 0.14; u -= 0.015) g.lineTo(x + u * h, pie - alto(u)); g.quadraticCurveTo(x + h * 0.18, pie - h * 0.35, x + h * 0.3, pie); g.closePath(); g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
    g.fillStyle = rocaO; g.globalAlpha = 0.45; g.beginPath();                         // las capas de la piedra
    for (const [u, v, rw, rh] of [[-0.35, 0.25, 0.16, 0.03], [-0.15, 0.45, 0.2, 0.025], [0.05, 0.6, 0.14, 0.02], [-0.42, 0.12, 0.12, 0.025], [0.2, 0.3, 0.12, 0.03], [-0.05, 0.2, 0.18, 0.03]]) { g.moveTo(x + (u + rw) * h, pie - v * h); g.ellipse(x + u * h, pie - v * h, rw * h, rh * h, 0.08, 0, 6.283); }
    g.fill(); g.globalAlpha = 1;
    { const R = semilla(19); g.strokeStyle = rocaO; g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath();
      for (let i = 0; i < 18; i++) { const u = -0.45 + R() * 0.8, v = -0.05 - R() * 0.65, l = h * (0.03 + R() * 0.06); g.moveTo(x + u * h, pie + v * h); g.lineTo(x + u * h + l * 0.4, pie + v * h + l); } g.stroke();
      for (const [col, n, k] of [[oscuro(musgo, 0.2), 30, 1], [musgo, 26, 0.8], [claro(musgo, 0.12), 12, 0.6]]) { g.fillStyle = col; g.beginPath();   // la vegetación al pie, que trepa la roca
        for (let i = 0; i < n; i++) { const u = -0.6 + R() * 0.45, v = -0.01 - (R() ** 1.8) * 0.3, r = h * (0.012 + R() * 0.016) * k; if (pie + v * h < pie - alto(u) + h * 0.03) continue; g.moveTo(x + u * h + r, pie + v * h); g.arc(x + u * h, pie + v * h, r, 0, 6.283); } g.fill(); } }
    // la cima: el murete blanco del mirador y la gran cruz
    const blanco = paredHito('#f6f5f1', noche, kNb, T), bS = oscuro(blanco, 0.14), baranda = mezcla('#9aa0a6', NOCHE_HITO, noche * 0.4);
    if (noche > 0.05) halo(g, x, cima - h * 0.25, h * 0.6, 0.35 * noche);
    rect(x - h * 0.22, cima - h * 0.05, h * 0.36, h * 0.06, blanco); rect(x + h * 0.1, cima - h * 0.05, h * 0.04, h * 0.06, bS);
    { const cx = x - h * 0.04, y1 = cima - h * 0.05, y2 = cima - h * 0.48;
      rect(cx - h * 0.022, y2, h * 0.044, y1 - y2, blanco); rect(cx + h * 0.008, y2, h * 0.014, y1 - y2, bS);
      rect(cx - h * 0.12, y2 + h * 0.08, h * 0.24, h * 0.04, blanco); rect(cx - h * 0.12, y2 + h * 0.108, h * 0.24, h * 0.012, bS); }
    // la escalera blanca: dos tramos en zigzag con baranda, sobre pilares; el de abajo sale de al lado de la casita
    const tramo = (x1, y1, x2, y2) => {
      g.fillStyle = blanco; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x2, y2 + h * 0.035); g.lineTo(x1, y1 + h * 0.035); g.closePath(); g.fill();
      g.strokeStyle = bS; g.lineWidth = Math.max(0.4, h * 0.004); g.beginPath();
      for (let k = 1; k < 9; k++) { const u = k / 9, px = x1 + (x2 - x1) * u, py = y1 + (y2 - y1) * u; g.moveTo(px, py); g.lineTo(px, py + h * 0.012); } g.stroke();
      g.strokeStyle = baranda; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(x1, y1 - h * 0.045); g.lineTo(x2, y2 - h * 0.045);
      for (let k = 0; k <= 6; k++) { const u = k / 6, px = x1 + (x2 - x1) * u, py = y1 + (y2 - y1) * u; g.moveTo(px, py); g.lineTo(px, py - h * 0.045); } g.stroke();
    };
    const pA = [x + h * 0.16, pie - h * 0.06], pB = [x + h * 0.62, pie - h * 0.38], pC = [x + h * 0.08, cima - h * 0.01];
    for (const [px, py] of [[pB[0] - h * 0.02, pB[1]], [x + h * 0.4, pie - h * 0.22]]) { rect(px - h * 0.015, py, h * 0.03, pie - py, blanco); rect(px + h * 0.005, py, h * 0.01, pie - py, bS); }
    tramo(...pA, ...pB); rect(pB[0] - h * 0.04, pB[1] - h * 0.005, h * 0.08, h * 0.04, blanco); tramo(...pB, ...pC);
    // la casita del pie: blanca, techo oscuro a dos aguas, puerta roja; y el murete del mural de colores
    { const cx = x + h * 0.48, cw = h * 0.3, ct = pie - h * 0.16;
      rect(cx - cw / 2, ct, cw, pie - ct, blanco); rect(cx + cw / 2 - cw * 0.12, ct, cw * 0.12, pie - ct, bS);
      g.fillStyle = mezcla(mezcla('#4a3a30', T[1], 0.1), NOCHE_HITO, noche * 0.35); g.beginPath(); g.moveTo(cx - cw / 2 - h * 0.025, ct + h * 0.01); g.lineTo(cx, ct - h * 0.08); g.lineTo(cx + cw / 2 + h * 0.025, ct + h * 0.01); g.closePath(); g.fill();
      rect(cx - h * 0.03, pie - h * 0.1, h * 0.06, h * 0.1, mezcla('#b8322a', NOCHE_HITO, noche * 0.4));
      g.fillStyle = noche > 0.3 ? luzHito(noche) : mezcla(oscuro(blanco, 0.5), '#2e3446', 0.4); g.fillRect(cx + h * 0.06, pie - h * 0.1, h * 0.04, h * 0.04); }
    { const mx = x - h * 0.05, mw = h * 0.24, mt = pie - h * 0.11, M = ['#e2b23a', '#3a7bc8', '#d9452f', '#4aa35a', '#9b59b6', '#f0e2c0'];
      rect(mx - mw / 2, mt, mw, pie - mt, mezcla('#eae6dc', NOCHE_HITO, noche * 0.4));
      for (let k = 0; k < 8; k++) rect(mx - mw / 2 + h * 0.01 + k * mw * 0.115, mt + h * 0.012 + (k % 3) * h * 0.012, mw * 0.1, h * 0.05 - (k % 2) * h * 0.012, mezcla(M[k % M.length], NOCHE_HITO, noche * 0.5)); }
    // la estación del tren, a la izquierda
    {
      const ex1 = eW * 0.06, ew = h * 0.95, eb = pie + h * 0.04, et = eb - h * 0.3, crema = paredHito('#f1e6b4', noche, kNb, T), bordo = mezcla(mezcla('#6c3530', T[1], 0.08), NOCHE_HITO, noche * 0.35);
      const marco = claro(crema, 0.15), hueco = noche > 0.3 ? luzHito(noche, 0.9) : mezcla('#2c2a28', T[1], 0.1), chapa = mezcla(mezcla('#5a3e30', T[1], 0.1), NOCHE_HITO, noche * 0.35);
      rect(ex1, et, ew, eb - et, crema); rect(ex1 + ew * 0.88, et, ew * 0.12, eb - et, oscuro(crema, 0.12));
      rect(ex1, eb - h * 0.09, ew, h * 0.09, bordo);
      g.fillStyle = mezcla(mezcla('#a65a3c', T[1], 0.12), NOCHE_HITO, noche * 0.35); g.beginPath(); g.moveTo(ex1 - h * 0.015, et); g.lineTo(ex1 + ew * 0.06, et - h * 0.05); g.lineTo(ex1 + ew * 0.94, et - h * 0.05); g.lineTo(ex1 + ew + h * 0.015, et); g.closePath(); g.fill();   // el techo de tejas
      rect(ex1 - h * 0.012, et - h * 0.008, ew + h * 0.024, h * 0.022, marco);                                 // la cornisa
      for (const u of [0.22, 0.52]) {
        const wx = ex1 + ew * u, ww = h * 0.11;
        g.fillStyle = marco; g.beginPath(); g.arc(wx, et + h * 0.09, ww * 0.62, Math.PI, 0); g.fill();       // el arco sobre la ventana
        rect(wx - ww * 0.62, et + h * 0.09, ww * 1.24, h * 0.012, marco);
        rect(wx - ww / 2, et + h * 0.105, ww, h * 0.13, hueco);
        rect(wx - ww * 0.58, eb - h * 0.1, ww * 1.16, h * 0.02, oscuro(bordo, 0.15));
      }
      rect(ex1 + ew * 0.78, et + h * 0.1, h * 0.07, eb - et - h * 0.1, mezcla('#2c2a28', NOCHE_HITO, noche * 0.2));   // la puerta del andén
      // el alero de chapa del andén, que sale de la pared del costado, sobre las ménsulas de hierro
      { const ax = ex1 + ew, ay = et + h * 0.02, av = h * 0.3, caida = h * 0.06;
        g.fillStyle = chapa; g.beginPath(); g.moveTo(ax - h * 0.01, ay); g.lineTo(ax + av, ay + caida); g.lineTo(ax + av, ay + caida + h * 0.025); g.lineTo(ax - h * 0.01, ay + h * 0.025); g.closePath(); g.fill();
        g.fillStyle = claro(chapa, 0.2); g.beginPath(); g.moveTo(ax - h * 0.01, ay); g.lineTo(ax + av, ay + caida); g.lineTo(ax + av, ay + caida + h * 0.007); g.lineTo(ax - h * 0.01, ay + h * 0.007); g.closePath(); g.fill();
        g.strokeStyle = chapa; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath();
        for (const u of [0.35, 0.7, 0.97]) { const px = ax + av * u, py = ay + caida * u + h * 0.025; g.moveTo(ax, py + h * 0.08 * u + h * 0.03); g.lineTo(px, py); } g.stroke();
        rect(ax + av - h * 0.01, ay + caida + h * 0.02, Math.max(0.6, h * 0.01), eb - ay - caida - h * 0.02, chapa); }   // el poste de la punta
      rect(ex1 - h * 0.03, eb, ew + h * 0.4, h * 0.03, mezcla('#b9b3a6', NOCHE_HITO, noche * 0.4));   // el andén de piedra
      g.fillStyle = mezcla('#5a4636', NOCHE_HITO, noche * 0.4); for (let px = ex1 - h * 0.03; px < ex1 + ew + h * 0.4; px += h * 0.05) g.fillRect(px, eb + h * 0.05, h * 0.025, h * 0.012);   // los durmientes
      g.fillStyle = mezcla('#8a8e92', NOCHE_HITO, noche * 0.4); g.fillRect(ex1 - h * 0.03, eb + h * 0.048, ew + h * 0.4, Math.max(0.5, h * 0.006)); g.fillRect(ex1 - h * 0.03, eb + h * 0.06, ew + h * 0.4, Math.max(0.5, h * 0.006));
    }
  }
  // lo que va sobre el agua (se pinta después del río): en Areguá, un velero en el Ypacaraí, que se mece y se refleja
  function areguaAgua(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito();
    const vx = x - h * 1.5 + (anim ? Math.sin(t / 7000) * h * 0.15 : 0), vy = yAgua + h * 0.22 + (anim ? Math.sin(t / 1100) * h * 0.006 : 0), bal = anim ? Math.sin(t / 900) * 0.04 : 0;
    for (const ref of [1, 0]) {
      ex.save(); ex.translate(vx, vy); if (ref) { ex.scale(1, -0.55); ex.globalAlpha = 0.22; } ex.rotate(bal);
      ex.fillStyle = mezcla('#f4f4f2', NOCHE_HITO, noche * 0.55); ex.beginPath(); ex.moveTo(-h * 0.16, -h * 0.04); ex.lineTo(h * 0.16, -h * 0.04); ex.lineTo(h * 0.11, 0); ex.lineTo(-h * 0.12, 0); ex.closePath(); ex.fill();
      ex.strokeStyle = mezcla('#5a5f66', NOCHE_HITO, noche * 0.4); ex.lineWidth = Math.max(0.6, h * 0.01); ex.beginPath(); ex.moveTo(0, -h * 0.04); ex.lineTo(0, -h * 0.4); ex.stroke();
      ex.fillStyle = mezcla('#ffffff', NOCHE_HITO, noche * 0.5); ex.beginPath(); ex.moveTo(h * 0.01, -h * 0.39); ex.lineTo(h * 0.15, -h * 0.07); ex.lineTo(h * 0.01, -h * 0.07); ex.closePath(); ex.fill();
      ex.fillStyle = mezcla('#e74c3c', NOCHE_HITO, noche * 0.45); ex.beginPath(); ex.moveTo(-h * 0.01, -h * 0.33); ex.lineTo(-h * 0.11, -h * 0.07); ex.lineTo(-h * 0.01, -h * 0.07); ex.closePath(); ex.fill();
      ex.restore();
    }
    ex.globalAlpha = 1;
  }
  // --- Areguá: la iglesia de la Virgen de la Candelaria en lo alto, color durazno, con sus tres puertas en arco, los remates blancos
  // escalonados con pináculos y la torre alta del reloj con el campanario, la linterna octogonal y la aguja crema; a los costados,
  // los cipreses. La Avenida del Lago baja hasta el Ypacaraí con los puestos de cerámica, y en el lago, un velero ---
  function areguaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.2, base = altColina(x) + eH * 0.03, y0 = base - h * 1.4;
    hitoPre('aregua', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarAregua(g, x, base, h, w, noche, kNb, T, yAgua));
  }
  function armarAregua(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const pared = paredHito('#f0b48a', noche, kNb, T), lado = oscuro(pared, 0.15), blanco = paredHito('#fbf8f0', noche, kNb, T), crema = paredHito('#efe0bc', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla(oscuro(pared, 0.6), '#2e3446', 0.45), madera = mezcla(mezcla('#5e3f2a', T[1], 0.1), NOCHE_HITO, noche * 0.3), oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a';
    if (noche > 0.05) halo(g, x, base - h * 0.5, h * 1.5, 0.28 * noche);
    lomaHito(g, x, base, w * 1.05, h, yAgua, oscuro(T[1], 0.06));
    // la avenida que baja de la iglesia al lago
    const camino = u => [x + h * 0.15 + h * 1.25 * u + Math.sin(u * 5) * h * 0.06, base + (yAgua - base) * u];
    g.strokeStyle = mezcla(mezcla(T[1], '#c9a77e', 0.55), NOCHE_HITO, noche * 0.4); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = h * 0.07; g.beginPath();
    for (let j = 0; j <= 12; j++) { const [px, py] = camino(j / 12); if (j) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
    rect(x - w * 0.6, base - h * 0.01, w * 1.2, h * 0.03, mezcla(blanco, '#9aa3a8', 0.45));
    // los cipreses, oscuros y en punta, a los dos lados
    const cipres = (cx, alto, an) => { const c = mezcla(oscuro(T[1], 0.38), '#1f3a2a', 0.35); g.fillStyle = c; g.beginPath(); g.moveTo(cx, base - alto); g.quadraticCurveTo(cx + an, base - alto * 0.55, cx + an * 0.7, base); g.lineTo(cx - an * 0.7, base); g.quadraticCurveTo(cx - an, base - alto * 0.55, cx, base - alto); g.fill(); g.fillStyle = claro(c, 0.12); g.beginPath(); g.moveTo(cx, base - alto); g.quadraticCurveTo(cx - an, base - alto * 0.55, cx - an * 0.7, base); g.lineTo(cx - an * 0.2, base); g.quadraticCurveTo(cx - an * 0.4, base - alto * 0.5, cx, base - alto); g.fill(); };
    for (const [d, a, an] of [[-0.62, 0.62, 0.07], [-0.5, 0.5, 0.06], [0.52, 0.55, 0.065], [0.64, 0.66, 0.07]]) cipres(x + d * w, h * a, h * an);
    const fw = w * 0.6, fT = base - h * 0.38, s1 = fT - h * 0.05;
    // la torre del medio: nace de la fachada; el reloj, el campanario, la linterna octogonal y la aguja
    {
      const tw = w * 0.18, t1 = base - h * 0.74, t2 = base - h * 0.88, t3 = base - h * 0.97;
      rect(x - tw / 2, t1, tw, base - t1, pared); rect(x + tw / 2 - tw * 0.18, t1, tw * 0.18, base - t1, lado);
      g.fillStyle = blanco; g.fillRect(x - tw / 2, t1, h * 0.012, fT - t1); g.fillRect(x + tw / 2 - h * 0.012, t1, h * 0.012, fT - t1);
      relojHito(g, x, base - h * 0.6, tw * 0.28, noche);
      rect(x - tw / 2 - h * 0.012, base - h * 0.5, tw + h * 0.024, h * 0.014, blanco);
      g.fillStyle = vano; arcoV(x, base - h * 0.4, tw * 0.22, h * 0.07);
      rect(x - tw / 2 - h * 0.014, t1 - h * 0.008, tw + h * 0.028, h * 0.02, blanco);
      const tw2 = tw * 0.9;
      rect(x - tw2 / 2, t2, tw2, t1 - t2, pared); rect(x + tw2 / 2 - tw2 * 0.18, t2, tw2 * 0.18, t1 - t2, lado);
      g.fillStyle = blanco; arcoV(x, t1 - h * 0.01, tw2 * 0.56, (t1 - t2) * 0.82); g.fillStyle = vano; arcoV(x, t1 - h * 0.012, tw2 * 0.44, (t1 - t2) * 0.74);
      rect(x - tw2 / 2 - h * 0.014, t2 - h * 0.008, tw2 + h * 0.028, h * 0.02, blanco);
      for (const k of [-1, 1]) { g.fillStyle = blanco; g.beginPath(); g.moveTo(x + k * tw2 * 0.5 - h * 0.012, t2 - h * 0.008); g.lineTo(x + k * tw2 * 0.5, t2 - h * 0.06); g.lineTo(x + k * tw2 * 0.5 + h * 0.012, t2 - h * 0.008); g.closePath(); g.fill(); }
      const ow = tw * 0.62;                                           // la linterna octogonal: tres caras a la vista
      rect(x - ow / 2, t3, ow, t2 - t3, crema); rect(x - ow / 2, t3, ow * 0.25, t2 - t3, claro(crema, 0.08)); rect(x + ow / 4, t3, ow * 0.25, t2 - t3, oscuro(crema, 0.16));
      g.fillStyle = vano; g.fillRect(x - ow * 0.1, t3 + (t2 - t3) * 0.2, ow * 0.2, (t2 - t3) * 0.6);
      rect(x - ow / 2 - h * 0.008, t3 - h * 0.006, ow + h * 0.016, h * 0.012, blanco);
      g.fillStyle = crema; g.beginPath(); g.moveTo(x - ow * 0.48, t3 - h * 0.006); g.lineTo(x, t3 - h * 0.3); g.lineTo(x + ow * 0.48, t3 - h * 0.006); g.closePath(); g.fill();
      g.fillStyle = oscuro(crema, 0.16); g.beginPath(); g.moveTo(x, t3 - h * 0.3); g.lineTo(x + ow * 0.48, t3 - h * 0.006); g.lineTo(x + ow * 0.12, t3 - h * 0.006); g.closePath(); g.fill();
      cruz(x, t3 - h * 0.3, t3 - h * 0.39, h * 0.024, oro);
    }
    // la fachada con los remates blancos escalonados y sus pináculos
    for (const s of [-1, 1]) {
      const a = x + s * w * 0.09, b = x + s * fw / 2, m = x + s * fw * 0.32;
      g.fillStyle = pared; g.beginPath(); g.moveTo(a, base); g.lineTo(a, s1); g.lineTo(m, s1); g.lineTo(m, fT); g.lineTo(b, fT); g.lineTo(b, base); g.closePath(); g.fill();
      g.strokeStyle = blanco; g.lineWidth = Math.max(0.8, h * 0.022); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(a, s1); g.lineTo(m, s1); g.lineTo(m, fT); g.lineTo(b + s * h * 0.008, fT); g.stroke();
      for (const [px, py] of [[m, s1], [b - s * h * 0.01, fT]]) { rect(px - h * 0.012, py - h * 0.04, h * 0.024, h * 0.04, blanco); g.fillStyle = blanco; g.beginPath(); g.moveTo(px - h * 0.014, py - h * 0.04); g.lineTo(px, py - h * 0.09); g.lineTo(px + h * 0.014, py - h * 0.04); g.closePath(); g.fill(); }
      g.fillStyle = blanco; g.fillRect(b - (s > 0 ? h * 0.018 : 0), fT, h * 0.018, base - fT);
    }
    rect(x + fw / 2 - fw * 0.07, fT + h * 0.01, fw * 0.07, base - fT - h * 0.01, lado);
    rect(x - fw / 2, base - h * 0.03, fw, h * 0.03, blanco);
    // las tres puertas en arco, con su marco blanco; arriba de las de los costados, una ventanita
    for (const k of [-1, 0, 1]) {
      const cx = x + k * fw * 0.32, pw = k ? fw * 0.13 : fw * 0.2, ph = h * (k ? 0.17 : 0.24);
      g.fillStyle = blanco; arcoV(cx, base - h * 0.02, pw + h * 0.024, ph + h * 0.014); g.fillStyle = k ? vano : madera; arcoV(cx, base - h * 0.02, pw, ph);
      if (k) { g.fillStyle = vano; arcoV(cx, base - h * 0.25, pw * 0.5, h * 0.07); }
    }
    for (let k = 0; k < 3; k++) { const ew = fw * (0.5 + k * 0.08); rect(x - ew / 2, base + k * h * 0.014, ew, h * 0.014, k % 2 ? oscuro(blanco, 0.1) : blanco); }
    monteHito(g, x, base, h, w, T, 67, 0.72, camino(0.08)[0]);
    // los puestos de cerámica a lo largo de la avenida: toldos de colores, cántaros y macetas de barro y figuras pintadas
    const barro = mezcla(mezcla('#b5653e', T[1], 0.1), NOCHE_HITO, noche * 0.45), TOLDO = ['#e74c3c', '#2e86de', '#f1c40f', '#27ae60'], FIG = ['#f1c40f', '#e74c3c', '#ffffff', '#2e86de', '#27ae60'];
    const R = semilla(77);
    for (let i = 0; i < 4; i++) {
      const u = 0.22 + i * 0.2, [px, py] = camino(u), sx = px + h * 0.12, col = mezcla(TOLDO[i], NOCHE_HITO, noche * 0.4);
      g.fillStyle = mezcla('#5e3f2a', NOCHE_HITO, noche * 0.4); g.fillRect(sx - h * 0.1, py - h * 0.13, Math.max(0.6, h * 0.01), h * 0.13); g.fillRect(sx + h * 0.09, py - h * 0.13, Math.max(0.6, h * 0.01), h * 0.13);
      g.fillStyle = col; g.beginPath(); g.moveTo(sx - h * 0.12, py - h * 0.12); g.lineTo(sx - h * 0.08, py - h * 0.17); g.lineTo(sx + h * 0.08, py - h * 0.17); g.lineTo(sx + h * 0.12, py - h * 0.12); g.closePath(); g.fill();
      g.fillStyle = claro(col, 0.5); for (let k = 0; k < 4; k++) g.fillRect(sx - h * 0.11 + k * h * 0.06, py - h * 0.12, h * 0.03, h * 0.015);
      for (let k = 0; k < 4; k++) {                                     // cántaros y macetas
        const cx = sx - h * 0.07 + k * h * 0.047, r = h * (0.02 + R() * 0.012);
        g.fillStyle = barro; g.beginPath(); g.ellipse(cx, py - r, r, r * 1.1, 0, 0, 6.283); g.fill();
        g.fillRect(cx - r * 0.4, py - r * 2.3, r * 0.8, r * 0.4);
      }
      for (let k = 0; k < 2; k++) { const cx = sx + h * 0.14 + k * h * 0.04, c = mezcla(FIG[(i + k) % FIG.length], NOCHE_HITO, noche * 0.4); g.fillStyle = c; g.fillRect(cx - h * 0.012, py - h * 0.06, h * 0.024, h * 0.05); g.beginPath(); g.arc(cx, py - h * 0.07, h * 0.014, 0, 6.283); g.fill(); }
      if (noche > 0.3) { const gr = g.createRadialGradient(sx, py - h * 0.1, 0, sx, py - h * 0.1, h * 0.2); gr.addColorStop(0, `rgba(255,214,150,${0.35 * noche})`); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(sx - h * 0.2, py - h * 0.3, h * 0.4, h * 0.4); }
    }
  }

  // bandera de Brasil que flamea: el verde, el rombo amarillo y el círculo azul
  function banderaBrasil(px, py, fw, fh, t, anim, noche, kNb, fase = 0) {
    const ola = u => anim ? Math.sin(u * 2.4 - t / 260 + fase) * fh * 0.12 * u : fh * 0.05 * u, c = col => mezcla(mezcla(col, '#cfd6da', kNb * 0.4), NOCHE_HITO, noche * 0.4);
    ex.fillStyle = c('#1f9a48'); ex.beginPath();
    for (let i = 0; i <= 5; i++) ex.lineTo(px + fw * i / 5, py + ola(i / 5));
    for (let i = 5; i >= 0; i--) ex.lineTo(px + fw * i / 5, py + fh + ola(i / 5));
    ex.closePath(); ex.fill();
    ex.fillStyle = c('#f6d12b'); ex.beginPath(); ex.moveTo(px + fw * 0.1, py + fh * 0.5 + ola(0.1)); ex.lineTo(px + fw * 0.5, py + fh * 0.12 + ola(0.5)); ex.lineTo(px + fw * 0.9, py + fh * 0.5 + ola(0.9)); ex.lineTo(px + fw * 0.5, py + fh * 0.88 + ola(0.5)); ex.closePath(); ex.fill();
    ex.fillStyle = c('#1f3f8f'); ex.beginPath(); ex.arc(px + fw * 0.5, py + fh * 0.5 + ola(0.5), fh * 0.22, 0, 6.283); ex.fill();
  }
  // la orilla con su monte hasta el agua (para los paisajes que no van sobre una loma)
  function orillaHito(g, xi, xf, yO, h, yAgua, T) {
    g.fillStyle = oscuro(T[1], 0.06); g.beginPath(); g.moveTo(xi - h * 0.7, yAgua + 2); g.quadraticCurveTo(xi - h * 0.3, yO, xi, yO);
    g.lineTo(xf, yO); g.quadraticCurveTo(xf + h * 0.3, yO, xf + h * 0.7, yAgua + 2); g.closePath(); g.fill();
  }

  // --- Pedro Juan Caballero: la Línea Internacional, la gran avenida que se pierde a lo lejos con su cantero de palmeras y las columnas
  // de alumbrado dobles; a un lado, el mástil con la bandera del Brasil y su jardín; al otro, el de la bandera paraguaya ---
  const geoPjc = () => { const h = tamHito(), x = eW * 0.43; return { h, x, yL: eH * 0.635, yB: eH * 0.74 }; };
  function pjcEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoPjc(), { h, x, yB } = G, y0 = yB - h * 1.15;
    hitoPre('pjc', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarPjc(g, G, noche, kNb, T, yAgua));
    banderaBrasil(x - h * 0.95 + h * 0.008, yB - h * 1.08, h * 0.26, h * 0.18, t, anim, noche, kNb, 0);
    banderaHito(x + h * 0.62 + h * 0.008, yB - h * 1.0, h * 0.24, h * 0.16, t, anim, noche, kNb, 1.3);
  }
  function armarPjc(g, G, noche, kNb, T, yAgua) {
    const { h, x, yL, yB } = G, W = h * 1.6;
    const P = s => yL + (yB - yL) * s;                                // la profundidad: s = 1 delante, cerca de 0 en el horizonte
    // los edificios bajos del fondo, sobre el horizonte
    { const R = semilla(67), FACH = ['#ecebe6', '#d6dde0', '#f0e2c0', '#e0d6c4'];
      for (let px = eW * 0.04, i = 0; px < eW * 0.96; i++) { const bw = h * (0.08 + R() * 0.14), bh = h * (0.03 + R() * 0.07), col = lejosHito(FACH[i % 4], noche, kNb, T, 0.4);
        g.fillStyle = col; g.fillRect(px, yL - bh, bw, bh); if (noche > 0.3 && R() < 0.6) { g.fillStyle = luzHito(noche, 0.7); g.fillRect(px + bw * 0.3, yL - bh * 0.6, bw * 0.15, bh * 0.25); } px += bw + h * (0.02 + R() * 0.12); }
      copasPerfil(g, eW * 0.03, eW * 0.97, px => yL - h * (0.05 + 0.04 * Math.sin(px * 0.09) ** 2), h * 0.6, T, 69, yL + h * 0.01, 2); }
    // el pasto de los dos lados
    g.fillStyle = claro(T[1], 0.04); g.fillRect(eW * 0.02, yL, eW * 0.96, yAgua + 2 - yL);
    // la avenida: el asfalto que se angosta hacia el horizonte, el cantero del medio y la otra mano
    const asfalto = mezcla(mezcla('#5a5e63', T[1], 0.1), NOCHE_HITO, noche * 0.4), cordon = mezcla('#d8d4c8', NOCHE_HITO, noche * 0.4), cantero = oscuro(T[1], 0.02);
    const franja = (a, b, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + a * W * 0.02, yL); g.lineTo(x + b * W * 0.02, yL); g.lineTo(x + b * W, yB + (yAgua - yB)); g.lineTo(x + a * W, yB + (yAgua - yB)); g.closePath(); g.fill(); };
    franja(-0.55, 1.15, cordon); franja(-0.52, 0.42, asfalto); franja(0.42, 0.62, cordon); franja(0.45, 0.6, cantero); franja(0.62, 1.12, asfalto);
    g.fillStyle = mezcla('#f1f1ea', NOCHE_HITO, noche * 0.4);
    for (let k = 0; k < 9; k++) { const s1 = 0.08 + k * 0.12, s2 = s1 + 0.05, y1 = P(s1), y2 = P(Math.min(s2, 1.3)); g.beginPath(); g.moveTo(x - 0.05 * W * s1 - h * 0.003, y1); g.lineTo(x - 0.05 * W * s1 + h * 0.003, y1); g.lineTo(x - 0.05 * W * s2 + h * 0.008 * s2, y2); g.lineTo(x - 0.05 * W * s2 - h * 0.008 * s2, y2); g.closePath(); g.fill(); }
    // el jardín de la izquierda, con sus canteros de flores, y el de la derecha
    { const flor = ['#e74c3c', '#f1c40f', '#ff6fa8', '#ffffff'], arb = oscuro(T[1], 0.2);
      g.fillStyle = mezcla(arb, NOCHE_HITO, noche * 0.3);
      for (const [u, s2, r] of [[-1.05, 0.8, 0.13], [-0.85, 0.55, 0.09], [-0.78, 0.38, 0.06], [1.5, 0.6, 0.1], [1.35, 0.4, 0.06]]) {
        const bx = x + u * W * s2, by = P(s2), R2 = semilla(Math.round(s2 * 100));
        g.fillStyle = mezcla(arb, NOCHE_HITO, noche * 0.3); g.beginPath(); g.ellipse(bx, by, h * r * 1.8, h * r * 0.75, 0, Math.PI, 0); g.fill();
        g.fillStyle = mezcla(claro(arb, 0.12), NOCHE_HITO, noche * 0.3); g.beginPath(); g.ellipse(bx - h * r * 0.3, by - h * r * 0.2, h * r * 1.1, h * r * 0.4, 0, Math.PI, 0); g.fill();
        for (let k = 0; k < 9; k++) { g.fillStyle = mezcla(flor[k % 4], NOCHE_HITO, noche * 0.5); g.beginPath(); g.arc(bx + (R2() - 0.5) * h * r * 3, by - R2() * h * r * 0.55, Math.max(0.6, h * r * 0.12), 0, 6.283); g.fill(); }
      }
      const R = semilla(71); for (let i = 0; i < 26; i++) { const s = 0.5 + R() * 0.45, px = x - W * s * (0.8 + R() * 0.5); g.fillStyle = mezcla(flor[i % 4], NOCHE_HITO, noche * 0.5); g.beginPath(); g.arc(px, P(s) - h * 0.012, Math.max(0.6, h * 0.01 * s), 0, 6.283); g.fill(); } }
    // las palmeras del cantero, que se achican hacia el horizonte, y las columnas de alumbrado dobles
    const colP = mezcla(oscuro(T[1], 0.32), NOCHE_HITO, noche * 0.3), poste = mezcla('#c9cdd1', NOCHE_HITO, noche * 0.45);
    for (const s of [0.12, 0.17, 0.23, 0.31, 0.42, 0.57, 0.78, 1.0]) palmeraHito(g, x + 0.53 * W * s, P(s), h * 0.55 * s + h * 0.04, colP);
    for (const s of [0.1, 0.15, 0.22, 0.33, 0.5, 0.75]) for (const u of [-0.62, 1.2]) {
      const px = x + u * W * s, py = P(s), al = h * 0.75 * s + h * 0.04;
      g.strokeStyle = poste; g.lineWidth = Math.max(0.5, h * 0.012 * s); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - al);
      g.moveTo(px - al * 0.16, py - al * 0.94); g.quadraticCurveTo(px, py - al * 1.04, px + al * 0.16, py - al * 0.94); g.stroke();
      if (noche > 0.3) { halo(g, px - al * 0.16, py - al * 0.92, h * 0.14 * s + h * 0.02, 0.5 * noche); halo(g, px + al * 0.16, py - al * 0.92, h * 0.14 * s + h * 0.02, 0.5 * noche); }
    }
    // los dos mástiles (las banderas se pintan en cada cuadro)
    g.fillStyle = mezcla('#e8ebee', NOCHE_HITO, noche * 0.45);
    for (const [mx, al] of [[x - h * 0.95, 1.1], [x + h * 0.62, 1.02]]) { g.beginPath(); g.moveTo(mx - h * 0.012, yB); g.lineTo(mx, yB - h * al); g.lineTo(mx + h * 0.012, yB); g.closePath(); g.fill(); }
  }
  // --- Salto del Guairá: la costanera sobre el lago de Itaipú: la playa ancha de arena con sus quinchos blancos y el bosquecito, la
  // avenida curva con su cordón y los faroles, el monte de la orilla y, muy lejos sobre el agua, el puente largo y las torres de alta
  // tensión que cruzan el lago ---
  function saltoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, h = tamHito(), x = eW * 0.42, yC = eH * 0.71, y0 = yC - h * 0.9;
    hitoPre('salto', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarSalto(g, x, yC, h, noche, kNb, T, yAgua));
    traficoPuente(eW * 0.02, eW * 0.98, px => yC + h * 0.04 + Math.sin((px / eW) * 3.1) * h * 0.03, h, t, anim, noche, kNb, T, 5, 1.2);
  }
  function armarSalto(g, x, yC, h, noche, kNb, T, yAgua) {
    const yLago = yC - h * 0.62, yPlaya = yC - h * 0.3, curva = px => Math.sin((px / eW) * 3.1) * h * 0.03;
    // el lago, ancho y claro, con la orilla de enfrente apenas como una línea de monte
    const agua = mezcla(lejosHito('#78aac4', noche, kNb, T, 0.2), NOCHE_HITO, noche * 0.35);
    { const gr = g.createLinearGradient(0, yLago, 0, yPlaya); gr.addColorStop(0, claro(agua, 0.12)); gr.addColorStop(1, agua); g.fillStyle = gr; g.fillRect(eW * 0.02, yLago, eW * 0.96, yPlaya - yLago + h * 0.02); }
    g.fillStyle = lejosHito('#3f6a48', noche, kNb, T, 0.45); g.fillRect(eW * 0.02, yLago - h * 0.025, eW * 0.96, h * 0.03);
    copasPerfil(g, eW * 0.02, eW * 0.98, px => yLago - h * (0.05 + 0.025 * Math.sin(px * 0.05) ** 2), h * 0.5, T, 55, yLago + h * 0.005, 1);
    g.strokeStyle = claro(agua, 0.2); g.lineWidth = Math.max(0.4, h * 0.004); g.beginPath(); for (let k = 0; k < 9; k++) { const px = eW * (0.05 + k * 0.1), py = yLago + h * (0.06 + (k % 3) * 0.06); g.moveTo(px, py); g.lineTo(px + h * 0.12, py); } g.stroke();
    // el puente largo y bajo, a lo lejos, con sus pilas, y las torres de alta tensión paradas en el agua con sus cables
    { const yP = yLago + h * 0.04, col = lejosHito('#c9c6be', noche, kNb, T, 0.5);
      g.fillStyle = col; g.fillRect(eW * 0.04, yP, eW * 0.4, Math.max(0.6, h * 0.01)); for (let px = eW * 0.05; px < eW * 0.44; px += h * 0.06) g.fillRect(px, yP, Math.max(0.5, h * 0.005), h * 0.025);
      if (noche > 0.3) { g.fillStyle = `rgba(255,214,150,${0.7 * noche})`; for (let px = eW * 0.05; px < eW * 0.44; px += h * 0.12) g.fillRect(px, yP - h * 0.006, Math.max(0.6, h * 0.008), Math.max(0.6, h * 0.008)); }
      const torre = lejosHito('#8e959c', noche, kNb, T, 0.4), TT = [0.08, 0.27, 0.46, 0.65, 0.84].map(u => eW * u), al = h * 0.2, yT = yLago + h * 0.1;
      g.strokeStyle = torre; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();
      for (const px of TT) { g.moveTo(px - al * 0.18, yT); g.lineTo(px, yT - al); g.lineTo(px + al * 0.18, yT); g.moveTo(px - al * 0.13, yT - al * 0.3); g.lineTo(px + al * 0.13, yT - al * 0.3); g.moveTo(px - al * 0.2, yT - al * 0.78); g.lineTo(px + al * 0.2, yT - al * 0.78);
        g.moveTo(px - al * 0.15, yT); g.lineTo(px + al * 0.08, yT - al * 0.55); g.moveTo(px + al * 0.15, yT); g.lineTo(px - al * 0.08, yT - al * 0.55); }
      g.stroke(); g.lineWidth = Math.max(0.3, h * 0.003); g.beginPath();
      for (let i = 0; i + 1 < TT.length; i++) for (const k of [-0.2, 0.2]) { g.moveTo(TT[i] + al * k, yT - al * 0.78); g.quadraticCurveTo((TT[i] + TT[i + 1]) / 2, yT - al * 0.55, TT[i + 1] + al * k, yT - al * 0.78); }
      g.stroke(); }
    // la playa de arena, con su bosquecito en el medio y los quinchos blancos
    const arena = mezcla(mezcla(mezcla('#e9d3a6', T[1], 0.12), NOCHE_HITO, noche * 0.68), '#cfd6da', kNb * 0.35);
    g.fillStyle = arena; g.beginPath(); g.moveTo(eW * 0.02, yC - h * 0.03 + curva(eW * 0.02));
    const punta = px => yPlaya + Math.sin(px * 0.05) * h * 0.012 - h * 0.12 * Math.exp(-(((px - x - h * 0.5) / (h * 0.7)) ** 2));   // la puntita de arena con el bosquecito
    for (let px = eW * 0.02; px <= eW * 0.98; px += eW * 0.01) g.lineTo(px, punta(px));
    g.lineTo(eW * 0.98, yC - h * 0.03 + curva(eW * 0.98)); g.closePath(); g.fill();
    g.strokeStyle = claro(arena, 0.2); g.lineWidth = Math.max(0.6, h * 0.008); g.beginPath(); for (let px = eW * 0.02; px <= eW * 0.98; px += eW * 0.01) g.lineTo(px, punta(px)); g.stroke();   // la espuma de la orilla
    copasPerfil(g, x + h * 0.15, x + h * 0.85, px => punta(px) + h * 0.02 + Math.abs(px - x - h * 0.5) * 0.2, h * 0.8, T, 57, yC - h * 0.1, 3);
    { const techo = mezcla('#8f969c', NOCHE_HITO, noche * 0.4), pared = paredHito('#f4f3ef', noche, kNb, T);
      for (const [u, k] of [[-0.75, 1], [-0.35, 0.9], [-0.05, 1.1], [1.1, 0.95]]) {
        const qx = x + u * h, qb = yC - h * 0.075, qw = h * 0.2 * k, qh = h * 0.09 * k;
        g.fillStyle = pared; g.fillRect(qx - qw / 2, qb - qh, qw, qh); g.fillStyle = oscuro(pared, 0.15); g.fillRect(qx + qw * 0.3, qb - qh, qw * 0.2, qh);
        g.fillStyle = techo; g.beginPath(); g.moveTo(qx - qw * 0.65, qb - qh); g.lineTo(qx, qb - qh * 1.6); g.lineTo(qx + qw * 0.65, qb - qh); g.closePath(); g.fill();
        g.fillStyle = mezcla(oscuro(pared, 0.5), '#2e3446', 0.3); g.fillRect(qx - qw * 0.2, qb - qh * 0.75, qw * 0.25, qh * 0.75);   // la puerta
        g.fillStyle = oscuro(techo, 0.2); g.fillRect(qx - qw * 0.65, qb - qh - h * 0.004, qw * 1.3, Math.max(0.5, h * 0.006));
        if (noche > 0.3) halo(g, qx, qb - qh * 0.5, h * 0.1, 0.4 * noche);
      } }
    // el monte de la orilla, a la izquierda
    copasPerfil(g, eW * 0.02, eW * 0.24, px => yLago - h * 0.18 + (px / eW) * h * 0.9, h, T, 59, yC + h * 0.02, 7);
    // la avenida curva: el asfalto, el cordón blanco, la línea del medio y los faroles
    const asfalto = mezcla(mezcla('#5a5e63', T[1], 0.1), NOCHE_HITO, noche * 0.4), banda = (y1, y2, col) => { g.fillStyle = col; g.beginPath(); for (let px = eW * 0.02; px <= eW * 0.98 + 1; px += eW * 0.02) g.lineTo(px, yC + y1 + curva(px)); for (let px = eW * 0.98; px >= eW * 0.02 - 1; px -= eW * 0.02) g.lineTo(px, yC + y2 + curva(px)); g.closePath(); g.fill(); };
    banda(-h * 0.03, yAgua - yC + 2, oscuro(T[1], 0.04));
    banda(-h * 0.015, h * 0.075, mezcla('#e6e3da', NOCHE_HITO, noche * 0.4)); banda(0, h * 0.065, asfalto);
    g.fillStyle = mezcla('#f1f1ea', NOCHE_HITO, noche * 0.4); for (let px = eW * 0.03; px < eW * 0.97; px += h * 0.14) g.fillRect(px, yC + h * 0.03 + curva(px), h * 0.07, Math.max(0.5, h * 0.007));
    for (let px = eW * 0.07; px < eW * 0.96; px += h * 0.55) {
      const py = yC - h * 0.015 + curva(px);
      g.strokeStyle = mezcla('#c9cdd1', NOCHE_HITO, noche * 0.45); g.lineWidth = Math.max(0.5, h * 0.009); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - h * 0.32); g.quadraticCurveTo(px, py - h * 0.35, px + h * 0.06, py - h * 0.34); g.stroke();
      if (noche > 0.3) halo(g, px + h * 0.06, py - h * 0.33, h * 0.18, 0.5 * noche);
    }
  }
  // --- Villa Hayes, la puerta del Chaco: la plaza con los tres próceres de bronce sobre sus pedestales blancos (uno arenga con el brazo
  // en alto), la reja negra que los rodea, los dos cañones antiguos y, detrás, la casona y los árboles de la plaza ---
  function villaHayesEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, w = h * 1.5, base = altColina(x) + eH * 0.03, y0 = base - h * 1.85;
    hitoPre('villahayes', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarVillaHayes(g, x, base, h, w, noche, kNb, T, yAgua));
  }
  function armarVillaHayes(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = paredHito('#f4f2ec', noche, kNb, T), somb = oscuro(blanco, 0.15), bronce = mezcla(mezcla('#5c584e', T[1], 0.08), NOCHE_HITO, noche * 0.2), luzB = claro(bronce, 0.25);
    const hierro = mezcla('#22252a', NOCHE_HITO, noche * 0.25), placa = mezcla('#3a3a3c', NOCHE_HITO, noche * 0.2);
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.4, 0.28 * noche);
    lomaHito(g, x, base, w * 0.95, h, yAgua, oscuro(T[1], 0.06));
    // detrás: la casona baja de la esquina, color durazno con sus ventanas, y los árboles de la plaza
    {
      const a = x - w * 0.55, b = x + w * 0.6, yb = base - h * 0.02, yt = yb - h * 0.22, col = lejosHito('#e9c9a8', noche, kNb, T, 0.18);
      rect(a, yt, b - a, yb - yt, col); rect(a - h * 0.01, yt - h * 0.025, b - a + h * 0.02, h * 0.025, claro(col, 0.12));
      g.fillStyle = noche > 0.3 ? luzHito(noche, 0.8) : mezcla(oscuro(col, 0.45), '#3a4a5e', 0.3); for (let px = a + h * 0.06; px < b - h * 0.06; px += h * 0.15) g.fillRect(px, yt + h * 0.05, h * 0.06, h * 0.11);
      copasPerfil(g, x - w * 1.0, x - w * 0.4, px => base - h * (0.5 + 0.1 * Math.sin(px * 0.1)), h, T, 41, base, 7);
      copasPerfil(g, x + w * 0.45, x + w * 0.95, px => base - h * (0.45 + 0.1 * Math.sin(px * 0.13)), h, T, 43, base, 7);
    }
    rect(x - w * 0.8, base - h * 0.012, w * 1.6, h * 0.035, mezcla(blanco, '#c9b8a0', 0.4));        // las baldosas de la plaza
    // los tres próceres: pedestal blanco (zócalo, dado con la placa oscura, cornisa) y la figura de bronce
    const figura = (fx, fy, s, pose) => {
      g.fillStyle = bronce;
      g.fillRect(fx - s * 0.07, fy - s * 0.45, s * 0.06, s * 0.45); g.fillRect(fx + s * 0.01, fy - s * 0.45, s * 0.06, s * 0.45);   // las piernas
      g.beginPath(); g.moveTo(fx - s * 0.12, fy - s * 0.42); g.lineTo(fx - s * 0.1, fy - s * 0.8); g.lineTo(fx + s * 0.1, fy - s * 0.8); g.lineTo(fx + s * 0.12, fy - s * 0.42); g.closePath(); g.fill();   // el saco largo
      g.beginPath(); g.arc(fx, fy - s * 0.88, s * 0.07, 0, 6.283); g.fill();
      g.fillStyle = luzB; g.fillRect(fx - s * 0.1, fy - s * 0.78, s * 0.035, s * 0.34);
      g.strokeStyle = bronce; g.lineCap = 'round'; g.lineWidth = Math.max(0.8, s * 0.055); g.beginPath();
      if (pose === 1) { g.moveTo(fx + s * 0.09, fy - s * 0.76); g.lineTo(fx + s * 0.2, fy - s * 0.95); g.lineTo(fx + s * 0.22, fy - s * 1.02); }   // arenga con el brazo en alto
      else if (pose === 2) { g.moveTo(fx - s * 0.09, fy - s * 0.74); g.lineTo(fx, fy - s * 0.6); g.lineTo(fx + s * 0.09, fy - s * 0.74); }        // las manos juntas
      else { g.moveTo(fx + s * 0.1, fy - s * 0.76); g.lineTo(fx + s * 0.12, fy - s * 0.5); }
      g.stroke();
    };
    [[-0.38, 1, 1.0], [0, 2, 0.95], [0.38, 0, 1.05]].forEach(([u, pose, k]) => {
      const px = x + u * w, pT = base - h * 0.34 * k;
      rect(px - h * 0.11, base - h * 0.06, h * 0.22, h * 0.06, oscuro(blanco, 0.06));
      rect(px - h * 0.08, pT + h * 0.03, h * 0.16, base - h * 0.06 - pT - h * 0.03, blanco); rect(px + h * 0.045, pT + h * 0.03, h * 0.035, base - h * 0.06 - pT - h * 0.03, somb);
      rect(px - h * 0.04, pT + h * 0.08, h * 0.08, h * 0.07, placa);
      rect(px - h * 0.1, pT, h * 0.2, h * 0.032, claro(blanco, 0.1)); rect(px - h * 0.1, pT + h * 0.026, h * 0.2, h * 0.006, somb);
      g.fillStyle = mezcla(oscuro(T[1], 0.15), NOCHE_HITO, noche * 0.2); g.beginPath(); g.ellipse(px, base - h * 0.06, h * 0.13, h * 0.03, 0, Math.PI, 0); g.fill();   // las plantas al pie
      figura(px, pT, h * 0.46, pose);
      if (noche > 0.3) halo(g, px, pT - h * 0.15, h * 0.25, 0.3 * noche);
    });
    // la reja negra de barrotes con su pasamanos, delante de los pedestales
    { const a = x - w * 0.55, b = x + w * 0.55, yt = base - h * 0.12;
      g.strokeStyle = hierro; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(a, yt); g.lineTo(b, yt); g.moveTo(a, base - h * 0.02); g.lineTo(b, base - h * 0.02);
      for (let px = a; px <= b + 0.1; px += h * 0.025) { g.moveTo(px, base); g.lineTo(px, yt - h * 0.012); } g.stroke();
      g.fillStyle = hierro; for (let px = a; px <= b + 0.1; px += h * 0.2) g.fillRect(px - h * 0.008, yt - h * 0.02, h * 0.016, base - yt + h * 0.02); }
    // los dos cañones antiguos, en sus cureñas con ruedas, mirando hacia afuera
    for (const s of [-1, 1]) {
      const cx = x + s * w * 0.8, cy = base - h * 0.02;
      rect(cx - h * 0.07, cy, h * 0.14, h * 0.03, oscuro(blanco, 0.1));                               // la base de piedra
      g.fillStyle = hierro; g.beginPath(); g.moveTo(cx - s * h * 0.06, cy - h * 0.035); g.lineTo(cx + s * h * 0.11, cy - h * 0.07); g.lineTo(cx + s * h * 0.115, cy - h * 0.045); g.lineTo(cx - s * h * 0.06, cy - h * 0.005); g.closePath(); g.fill();   // el caño
      g.beginPath(); g.arc(cx - s * h * 0.06, cy - h * 0.02, h * 0.022, 0, 6.283); g.fill();
      g.strokeStyle = mezcla(hierro, '#6a5a48', 0.4); g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath(); g.arc(cx, cy - h * 0.03, h * 0.035, 0, 6.283); g.stroke();   // la rueda
    }
    monteHito(g, x, base, h, w, T, 53, 0.82);
  }
  // --- Filadelfia, el corazón de la colonia menonita del Chaco: la casa Unger, hoy museo (paredes blancas, el hastial de ladrillo con su
  // ventilación, la galería de chapa sobre postes blancos, las ventanas de muchos vidrios, la puerta con el cartel y el banco), sobre el
  // suelo arenoso; a un lado, el molino de viento que saca agua (gira) con su tanque; al otro, el palo borracho en flor, los cardones y
  // la rueda de carreta de los pioneros ---
  function filadelfiaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.2, w = h * 1.35, base = altColina(x) + eH * 0.03, y0 = base - h * 1.55;
    hitoPre('filadelfia', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarFiladelfia(g, x, base, h, w, noche, kNb, T, yAgua));
    // la rueda del molino, de muchas aspas, y su cola
    const mx = x + w * 0.85, my = base - h * 0.95, r = h * 0.16, giro = anim ? t / 700 : 0.4, met = mezcla(mezcla('#b9c0c6', T[1], 0.1), NOCHE_HITO, noche * 0.4);
    ex.fillStyle = met; ex.beginPath();
    for (let k = 0; k < 14; k++) { const a = giro + k * Math.PI / 7; ex.moveTo(mx + Math.cos(a) * r * 0.25, my + Math.sin(a) * r * 0.25); ex.lineTo(mx + Math.cos(a - 0.12) * r, my + Math.sin(a - 0.12) * r); ex.lineTo(mx + Math.cos(a + 0.1) * r, my + Math.sin(a + 0.1) * r); ex.closePath(); }
    ex.fill();
    ex.strokeStyle = oscuro(met, 0.35); ex.lineWidth = Math.max(0.5, h * 0.008); ex.beginPath(); ex.arc(mx, my, r, 0, 6.283); ex.moveTo(mx + r * 0.3, my); ex.arc(mx, my, r * 0.3, 0, 6.283); ex.stroke();
    ex.fillStyle = oscuro(met, 0.3); ex.beginPath(); ex.arc(mx, my, h * 0.02, 0, 6.283); ex.fill();
    ex.fillStyle = met; ex.beginPath(); ex.moveTo(mx + h * 0.02, my); ex.lineTo(mx + h * 0.24, my - h * 0.01); ex.lineTo(mx + h * 0.3, my - h * 0.07); ex.lineTo(mx + h * 0.3, my + h * 0.04); ex.lineTo(mx + h * 0.24, my + h * 0.01); ex.closePath(); ex.fill();
  }
  function armarFiladelfia(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const blanco = paredHito('#f5f2ea', noche, kNb, T), sombraG = mezcla(oscuro(blanco, 0.16), '#c9b9a0', 0.2), ladrillo = mezcla(mezcla(mezcla('#b4694a', T[1], 0.1), '#e0a070', noche * 0.15), NOCHE_HITO, noche * 0.4);
    const chapa = mezcla(mezcla('#9aa1a6', T[1], 0.1), NOCHE_HITO, noche * 0.4), madera = mezcla(mezcla('#7a4a2c', T[1], 0.08), NOCHE_HITO, noche * 0.35);
    const vidrio = noche > 0.3 ? luzHito(noche, 0.95) : mezcla('#3a4652', T[1], 0.12);
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.2, 0.28 * noche);
    lomaHito(g, x, base, w * 0.95, h, yAgua, mezcla(oscuro(T[1], 0.06), '#b8a272', 0.35 * (1 - noche * 0.6)));   // el suelo arenoso del Chaco
    rect(x - w * 0.7, base - h * 0.01, w * 1.4, h * 0.03, mezcla(mezcla('#d9c49a', T[1], 0.2), NOCHE_HITO, noche * 0.45));
    copasPerfil(g, x - w * 0.75, x - w * 0.38, px => base - h * (0.5 + 0.06 * Math.sin(px * 0.12)), h, T, 47, base, 7);   // los árboles del patio
    // el tanque de agua y la torre del molino, de hierro reticulado (la rueda gira: se pinta en cada cuadro)
    { const mx = x + w * 0.85, my = base - h * 0.95, met = mezcla(mezcla('#8d949a', T[1], 0.1), NOCHE_HITO, noche * 0.4);
      g.strokeStyle = met; g.lineCap = 'round'; g.lineWidth = Math.max(0.6, h * 0.012); g.beginPath();
      g.moveTo(mx - h * 0.14, base); g.lineTo(mx - h * 0.02, my + h * 0.04); g.moveTo(mx + h * 0.14, base); g.lineTo(mx + h * 0.02, my + h * 0.04);
      for (let k = 0; k < 4; k++) { const v1 = k / 4, v2 = (k + 1) / 4, y1 = base - (base - my - h * 0.04) * v1, y2 = base - (base - my - h * 0.04) * v2, a1 = h * (0.14 - 0.12 * v1), a2 = h * (0.14 - 0.12 * v2); g.moveTo(mx - a1, y1); g.lineTo(mx + a2, y2); g.moveTo(mx + a1, y1); g.lineTo(mx - a2, y2); }
      g.stroke();
      const tq = mezcla(mezcla('#c9ced2', T[1], 0.12), NOCHE_HITO, noche * 0.4), tx = mx + h * 0.2;
      rect(tx, base - h * 0.2, h * 0.17, h * 0.2, tq); g.fillStyle = oscuro(tq, 0.2); for (let k = 1; k < 4; k++) g.fillRect(tx, base - h * 0.2 + k * h * 0.05, h * 0.17, Math.max(0.4, h * 0.005));
      rect(tx - h * 0.015, base - h * 0.215, h * 0.2, h * 0.02, oscuro(tq, 0.15)); }
    // el palo borracho: tronco panzón verde y la copa salpicada de flores rosadas
    { const px = x - w * 0.95, verde = mezcla(mezcla('#7f9a5a', T[1], 0.2), NOCHE_HITO, noche * 0.35), flor = mezcla('#ec7fb4', NOCHE_HITO, noche * 0.45), R = semilla(29);
      g.fillStyle = verde; g.beginPath(); g.moveTo(px - h * 0.05, base + h * 0.02); g.quadraticCurveTo(px - h * 0.11, base - h * 0.2, px - h * 0.025, base - h * 0.42); g.lineTo(px + h * 0.025, base - h * 0.42); g.quadraticCurveTo(px + h * 0.11, base - h * 0.2, px + h * 0.05, base + h * 0.02); g.closePath(); g.fill();
      g.fillStyle = claro(verde, 0.15); g.beginPath(); g.moveTo(px - h * 0.035, base); g.quadraticCurveTo(px - h * 0.08, base - h * 0.2, px - h * 0.015, base - h * 0.4); g.lineTo(px - h * 0.005, base - h * 0.4); g.quadraticCurveTo(px - h * 0.04, base - h * 0.2, px - h * 0.012, base); g.closePath(); g.fill();   // la luz sobre la panza
      g.strokeStyle = verde; g.lineWidth = Math.max(0.6, h * 0.016); g.beginPath(); for (const a of [-2.5, -1.9, -1.3, -0.7]) { g.moveTo(px, base - h * 0.4); g.lineTo(px + Math.cos(a) * h * 0.2, base - h * 0.4 + Math.sin(a) * h * 0.14); } g.stroke();
      for (const [c, n, k] of [[oscuro(T[1], 0.15), 26, 1], [flor, 34, 0.8], [claro(flor, 0.3), 12, 0.6]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n; i++) { const a = Math.PI * (1.05 + R() * 0.9), d = Math.sqrt(R()), qx = px + Math.cos(a) * d * h * 0.26, qy = base - h * 0.5 + Math.sin(a) * d * h * 0.16, rr = h * 0.02 * k; g.moveTo(qx + rr, qy); g.arc(qx, qy, rr, 0, 6.283); } g.fill(); } }
    const cw = w * 0.82, cT = base - h * 0.34, gT = base - h * 0.66;
    // el hastial de ladrillo (el techo es a dos aguas con la punta hacia nosotros) con la ventilación blanca de tablillas
    rect(x - cw * 0.42, cT - h * 0.02, cw * 0.84, h * 0.04, ladrillo);
    g.fillStyle = ladrillo; g.beginPath(); g.moveTo(x - cw * 0.42, cT); g.lineTo(x, gT); g.lineTo(x + cw * 0.42, cT); g.closePath(); g.fill();
    g.strokeStyle = oscuro(ladrillo, 0.2); g.lineWidth = Math.max(0.3, h * 0.003); g.beginPath();
    for (let yy = cT - h * 0.025; yy > gT + h * 0.02; yy -= h * 0.025) { const a = (cT - yy) / (cT - gT), half = cw * 0.42 * (1 - a); g.moveTo(x - half, yy); g.lineTo(x + half, yy); } g.stroke();
    rect(x - h * 0.045, gT + h * 0.07, h * 0.09, h * 0.08, blanco);
    g.fillStyle = sombraG; for (let k = 0; k < 4; k++) g.fillRect(x - h * 0.035, gT + h * 0.082 + k * h * 0.017, h * 0.07, Math.max(0.4, h * 0.006));
    // los bordes del techo de chapa gris, por encima del hastial
    g.strokeStyle = chapa; g.lineWidth = Math.max(0.8, h * 0.022); g.lineCap = 'butt'; g.beginPath(); g.moveTo(x - cw * 0.5, cT + h * 0.01); g.lineTo(x, gT - h * 0.012); g.lineTo(x + cw * 0.5, cT + h * 0.01); g.stroke();
    g.strokeStyle = claro(chapa, 0.2); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(x - cw * 0.5, cT + h * 0.0); g.lineTo(x, gT - h * 0.024); g.lineTo(x + cw * 0.5, cT); g.stroke();
    // la pared blanca del frente, en la sombra de la galería
    rect(x - cw / 2, cT, cw, base - cT, mezcla(blanco, sombraG, 0.35)); rect(x + cw / 2 - cw * 0.05, cT, cw * 0.05, base - cT, oscuro(blanco, 0.22));
    rect(x - cw / 2, base - h * 0.035, cw, h * 0.035, oscuro(blanco, 0.12));
    // las dos ventanas de muchos vidrios, con su arco suave y el alféizar con la maceta
    for (const u of [-0.3, 0.27]) {
      const vx = x + u * cw, vw = h * 0.12, vt = base - h * 0.25, vh = h * 0.17;
      g.fillStyle = blanco; g.beginPath(); g.moveTo(vx - vw * 0.75, vt - h * 0.005); g.quadraticCurveTo(vx, vt - h * 0.05, vx + vw * 0.75, vt - h * 0.005); g.lineTo(vx + vw * 0.75, vt + h * 0.005); g.lineTo(vx - vw * 0.75, vt + h * 0.005); g.closePath(); g.fill();
      rect(vx - vw / 2, vt, vw, vh, madera); rect(vx - vw / 2 + h * 0.008, vt + h * 0.008, vw - h * 0.016, vh - h * 0.016, vidrio);
      g.fillStyle = madera; g.fillRect(vx - h * 0.004, vt, h * 0.008, vh); for (let k = 1; k < 3; k++) g.fillRect(vx - vw / 2, vt + vh * k / 3 - h * 0.003, vw, h * 0.006);
      rect(vx - vw * 0.65, vt + vh, vw * 1.3, h * 0.015, blanco); rect(vx - vw * 0.15, vt + vh - h * 0.02, vw * 0.3, h * 0.02, mezcla('#b04a3a', NOCHE_HITO, noche * 0.4));
    }
    // la puerta de madera de dos hojas con vidrios, el cartel marrón encima y la placa al costado
    { const dx = x - cw * 0.04, dw = h * 0.13, dt = base - h * 0.26;
      rect(dx - dw / 2 - h * 0.008, dt - h * 0.008, dw + h * 0.016, base - dt + h * 0.008, claro(madera, 0.1)); rect(dx - dw / 2, dt, dw, base - dt, madera);
      g.fillStyle = vidrio; for (const k of [-1, 1]) g.fillRect(dx + k * dw * 0.25 - dw * 0.15, dt + h * 0.02, dw * 0.3, h * 0.13);
      g.fillStyle = oscuro(madera, 0.3); g.fillRect(dx - h * 0.003, dt, h * 0.006, base - dt);
      rect(dx - h * 0.1, dt - h * 0.06, h * 0.2, h * 0.04, mezcla('#8a4e2c', NOCHE_HITO, noche * 0.3));
      g.fillStyle = mezcla('#f3e3c0', NOCHE_HITO, noche * 0.3); for (let k = 0; k < 6; k++) g.fillRect(dx - h * 0.075 + k * h * 0.026, dt - h * 0.047, h * 0.018, h * 0.014);
      rect(dx + dw * 0.75, dt + h * 0.05, h * 0.04, h * 0.05, mezcla('#cfcabe', NOCHE_HITO, noche * 0.3));
      rect(x + cw * 0.42, base - h * 0.16, h * 0.08, h * 0.03, mezcla('#8a4e2c', NOCHE_HITO, noche * 0.3)); }
    // el banco blanco del corredor
    { const bx = x + cw * 0.42, bc = mezcla('#ffffff', NOCHE_HITO, noche * 0.4);
      g.fillStyle = bc; g.fillRect(bx - h * 0.07, base - h * 0.06, h * 0.14, h * 0.012); g.fillRect(bx - h * 0.065, base - h * 0.06, h * 0.008, h * 0.06); g.fillRect(bx + h * 0.057, base - h * 0.06, h * 0.008, h * 0.06);
      for (let k = 0; k < 3; k++) g.fillRect(bx - h * 0.07, base - h * 0.12 + k * h * 0.02, h * 0.14, Math.max(0.5, h * 0.008)); }
    // el piso del corredor, de baldosas rojizas, y la galería: la chapa con su canaleta y los postes blancos
    rect(x - cw * 0.6, base - h * 0.005, cw * 1.2, h * 0.03, mezcla(mezcla('#b5644a', T[1], 0.1), NOCHE_HITO, noche * 0.4));
    { const yg = cT + h * 0.015, gw = cw * 1.18;
      g.fillStyle = mezcla(chapa, NOCHE_HITO, 0.15); g.beginPath(); g.moveTo(x - gw / 2, yg - h * 0.02); g.lineTo(x + gw / 2, yg - h * 0.02); g.lineTo(x + gw / 2 + h * 0.02, yg + h * 0.025); g.lineTo(x - gw / 2 - h * 0.02, yg + h * 0.025); g.closePath(); g.fill();
      rect(x - gw / 2 - h * 0.025, yg + h * 0.02, gw + h * 0.05, h * 0.018, claro(chapa, 0.2));            // la canaleta
      for (const u of [-0.48, -0.17, 0.15, 0.48]) { const px = x + u * gw; rect(px - h * 0.011, yg + h * 0.035, h * 0.022, base - yg - h * 0.035, blanco); rect(px + h * 0.003, yg + h * 0.035, h * 0.008, base - yg - h * 0.035, oscuro(blanco, 0.14)); } }
    // los cardones y la rueda de carreta pionera apoyada junto a la galería
    { const cact = mezcla(mezcla('#4f7a52', T[1], 0.2), NOCHE_HITO, noche * 0.35), lz = claro(cact, 0.18);
      for (const [dx, k] of [[-1.3, 1], [1.38, 0.85], [-0.72, 0.55]]) {
        const px = x + dx * w * 0.8, py = base + h * 0.05, a = h * 0.32 * k; g.lineCap = 'round';
        for (const [col, an, o] of [[cact, 0.035, 0], [lz, 0.012, -0.008]]) { g.strokeStyle = col; g.lineWidth = Math.max(0.5, h * an * k); g.beginPath(); const q = o * h * k;
          g.moveTo(px + q, py); g.lineTo(px + q, py - a); g.moveTo(px + q, py - a * 0.45); g.lineTo(px - a * 0.25 + q, py - a * 0.45); g.lineTo(px - a * 0.25 + q, py - a * 0.75); g.moveTo(px + q, py - a * 0.6); g.lineTo(px + a * 0.22 + q, py - a * 0.6); g.lineTo(px + a * 0.22 + q, py - a * 0.85); g.stroke(); }
      } }
    { const rx = x - w * 0.56, ry = base - h * 0.075, rr = h * 0.075, mad = mezcla(mezcla('#7a5a3c', T[1], 0.1), NOCHE_HITO, noche * 0.4);
      g.strokeStyle = mad; g.lineWidth = Math.max(0.7, h * 0.016); g.beginPath(); g.arc(rx, ry, rr, 0, 6.283); g.stroke();
      g.lineWidth = Math.max(0.5, h * 0.009); g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.2; g.moveTo(rx, ry); g.lineTo(rx + Math.cos(a) * rr, ry + Math.sin(a) * rr); } g.stroke();
      g.fillStyle = mad; g.beginPath(); g.arc(rx, ry, h * 0.015, 0, 6.283); g.fill(); }
    monteHito(g, x, base, h, w, T, 51, 0.8);
  }
  // --- Fuerte Olimpo: los cerros Tres Hermanos sobre el río Paraguay; en el del medio, la iglesia María Auxiliadora, ocre con
  // dentículos rojos, el rosetón, la espadaña de la campana, el portal con frontón y las naves de los costados, y aparte la torre del
  // reloj con sus almenas rojas; en el de la izquierda, las ruinas de los muros de piedra seca. La escalinata sube por la ladera ---
  const geoOlimpo = () => { const h = tamHito(), x = eW * 0.43; return { h, x, pie: eH * 0.72, cerros: [[-1.35, 0.95, 0.85, 0.33], [0, 1.3, 1.1, 0.4], [1.2, 0.85, 0.85, 0]] }; };   // cerros: [dónde, alto, ancho, la cima llana]
  function olimpoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoOlimpo(), y0 = G.pie - G.h * 3.0;
    hitoPre('olimpo', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarOlimpo(g, G, noche, kNb, T, yAgua));
  }
  function armarOlimpo(g, G, noche, kNb, T, yAgua) {
    const { h, x, pie, cerros } = G, { rect, arcoV, cruz } = herrHito(g, h);
    const cima = ([dx, alto]) => [x + dx * h, pie - alto * h * 1.1];
    const perfil = ([dx, alto, ancho, plano], px) => { const d = Math.abs(px - x - dx * h); if (d > ancho * h) return Infinity; const u = Math.max(0, d - plano * h) / ((ancho - plano) * h); return pie - alto * h * 1.1 * (1 - u * u) ** 0.8; };   // la cima es llana: la iglesia y las ruinas se apoyan en el cerro
    // los tres cerros, con su monte y algún lapacho rosado o amarillo asomando entre los árboles
    cerros.forEach((c, i) => {
      const [dx, alto, ancho] = c, cx = x + dx * h;
      g.fillStyle = i === 1 ? oscuro(T[1], 0.02) : oscuro(T[1], 0.08); g.beginPath(); g.moveTo(cx - ancho * h, yAgua + 2);
      for (let px = cx - ancho * h; px <= cx + ancho * h; px += 3) g.lineTo(px, Math.min(perfil(c, px), yAgua + 2));
      g.lineTo(cx + ancho * h, yAgua + 2); g.closePath(); g.fill();
      const R = semilla(11 + i * 7), copas = [];
      for (let px = cx - ancho * h; px <= cx + ancho * h; px += h * 0.045) { const top = perfil(c, px); if (!isFinite(top)) continue; for (let j = 0; j < 6; j++) { const py = top + h * (0.03 + j * 0.07 + R() * 0.03); if (py < yAgua && !(c[3] && Math.abs(px - cx) < (c[3] + 0.04) * h && py < top + h * 0.11) && R() > 0.15) copas.push([px, py, h * (0.03 + R() * 0.025)]); } }
      for (const [col, ddx, dy, k] of [[oscuro(T[1], 0.28), 0.15, 0.2, 1], [oscuro(T[1], 0.1), 0, 0, 0.9], [claro(T[1], 0.07), -0.3, -0.35, 0.45]]) { g.fillStyle = col; g.beginPath(); for (const [px, py, r] of copas) { g.moveTo(px + ddx * r + r * k, py + dy * r); g.arc(px + ddx * r, py + dy * r, r * k, 0, 6.283); } g.fill(); }
      for (let k = 0; k < 2; k++) {                                    // el lapacho: copa de flores en racimos, de dos tonos, sobre el monte
        const px = cx + (k ? 1 : -1) * ancho * h * (0.55 + R() * 0.2), py = perfil(c, px) + h * (0.1 + R() * 0.12); if (!isFinite(py) || py > yAgua - h * 0.08) continue;
        const flor = mezcla((i + k) % 2 ? '#e0569d' : '#f2c230', NOCHE_HITO, noche * 0.5), Rf = semilla(41 + i * 3 + k);
        for (const [col, n, kr] of [[oscuro(flor, 0.2), 9, 1], [flor, 9, 0.85], [claro(flor, 0.25), 5, 0.6]]) { g.fillStyle = col; g.beginPath(); for (let j = 0; j < n; j++) { const a = Rf() * 6.283, d = Math.sqrt(Rf()) * h * 0.045, rr = h * 0.018 * kr; g.moveTo(px + Math.cos(a) * d + rr, py + Math.sin(a) * d * 0.7); g.arc(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.7 - (kr < 1 ? h * 0.006 : 0), rr, 0, 6.283); } g.fill(); }
      }
    });
    // las ruinas de piedra seca, en el cerro de la izquierda: tramos de muro de piedras apiladas, con el borde roto y un vano
    {
      const [cx, cy] = cima(cerros[0]), yb = cy + h * 0.015, R = semilla(97);
      g.save(); g.translate(cx, yb); g.scale(0.95, 0.95); g.translate(-cx, -yb);
      const PIEDRAS = ['#9c9282', '#b3a894', '#8a8072', '#a89a84'].map(c => mezcla(mezcla(mezcla(c, T[1], 0.12), '#e7c890', noche * 0.25), NOCHE_HITO, noche * 0.35));
      if (noche > 0.05) halo(g, cx, yb - h * 0.1, h * 0.5, 0.18 * noche);
      for (const [a, b, alto, hueco] of [[-0.36, -0.04, 0.2, null], [0.02, 0.34, 0.15, [0.12, 0.2]]]) {
        for (let yy = yb; yy > yb - h * alto; yy -= h * 0.028) {
          const u = (yb - yy) / (h * alto);
          for (let px = cx + a * h + (R() * h * 0.02); px < cx + b * h;) {
            const sw = h * (0.03 + R() * 0.03); if (u > 0.55 && R() < u * 0.7) { px += sw; continue; }                // el borde de arriba, roto
            if (hueco && px > cx + hueco[0] * h && px < cx + hueco[1] * h && u < 0.75) { px += sw; continue; }
            g.fillStyle = PIEDRAS[(R() * 4) | 0]; g.beginPath(); g.ellipse(px + sw / 2, yy - h * 0.013, sw * 0.52, h * 0.016, 0, 0, 6.283); g.fill();
            px += sw * 0.92;
          }
        }
      }
      g.fillStyle = mezcla(oscuro(T[1], 0.1), NOCHE_HITO, noche * 0.2); for (let k = 0; k < 7; k++) { const px = cx + (R() - 0.5) * h * 0.8; g.beginPath(); g.ellipse(px, yb + h * 0.012, h * 0.02, h * 0.008, 0, 0, 6.283); g.fill(); }   // piedras caídas
      g.restore();
    }
    // la iglesia María Auxiliadora, en el cerro del medio, y la escalinata que sube por la ladera
    {
      const [cx, cy] = cima(cerros[1]), cb = cy + h * 0.05, cw = h * 0.3, fT = cb - h * 0.27;
      const ocre = paredHito('#d6a650', noche, kNb, T), lado = oscuro(ocre, 0.15), rojo = mezcla(mezcla('#b23a2a', T[1], 0.1), NOCHE_HITO, noche * 0.35), blanco = paredHito('#f6f0e2', noche, kNb, T);
      const vano = noche > 0.3 ? luzHito(noche) : mezcla(oscuro(ocre, 0.6), '#2e3446', 0.4), oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a';
      const dentic = (x1, x2, yy) => { g.fillStyle = rojo; for (let px = x1; px < x2 - h * 0.006; px += h * 0.018) g.fillRect(px, yy, h * 0.01, h * 0.012); };
      { const piedra = mezcla(mezcla('#b9ab92', T[1], 0.2), NOCHE_HITO, noche * 0.45), P = [[cx + h * 0.05, cb]];   // la escalinata de piedra que baja en zigzag entre el monte
        for (let k = 1; k <= 4; k++) { const v = k / 4; P.push([cx + h * 0.05 + (k % 2 ? 1 : -1) * h * (0.06 + v * 0.1), cb + (pie - cb) * v]); }
        g.lineJoin = 'round'; g.lineCap = 'round';
        for (const [col, an] of [[oscuro(piedra, 0.35), 0.018], [piedra, 0.011]]) { g.strokeStyle = col; g.lineWidth = Math.max(0.6, h * an); g.beginPath(); P.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke(); }
        g.strokeStyle = oscuro(piedra, 0.18); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath();      // los escalones
        for (let k = 0; k + 1 < P.length; k++) for (let j = 1; j < 6; j++) { const u = j / 6, px = P[k][0] + (P[k + 1][0] - P[k][0]) * u, py = P[k][1] + (P[k + 1][1] - P[k][1]) * u; g.moveTo(px - h * 0.006, py); g.lineTo(px + h * 0.006, py); }
        g.stroke();
        for (const [px, py] of P.slice(1, -1)) {                       // un farol en cada vuelta
          g.fillStyle = mezcla('#3a3d42', NOCHE_HITO, noche * 0.2); g.fillRect(px - h * 0.003, py - h * 0.06, Math.max(0.5, h * 0.006), h * 0.06);
          g.fillStyle = noche > 0.3 ? '#fff0c4' : mezcla('#e6e2d8', T[1], 0.1); g.beginPath(); g.arc(px, py - h * 0.064, Math.max(0.6, h * 0.008), 0, 6.283); g.fill();
          if (noche > 0.3) halo(g, px, py - h * 0.064, h * 0.08, 0.5 * noche);
        } }
      g.save(); g.translate(cx, cb); g.scale(1.2, 1.2); g.translate(-cx, -cb);   // agrandada, para que se lea en el celular
      if (noche > 0.05) halo(g, cx, cb - h * 0.3, h * 0.85, 0.3 * noche);
      // la torre del reloj, aparte, a la derecha, con las almenas rojas
      { const tx = cx + cw / 2 + h * 0.14, tw = h * 0.11, tt = cb - h * 0.56;
        rect(tx - tw / 2, tt, tw, cb - tt, ocre); rect(tx + tw / 2 - tw * 0.2, tt, tw * 0.2, cb - tt, lado);
        for (const v of [0.2, 0.42]) rect(tx - tw / 2 - h * 0.006, cb - h * v, tw + h * 0.012, h * 0.012, blanco);
        g.fillStyle = vano; arcoV(tx, cb - h * 0.05, tw * 0.36, h * 0.11); g.fillRect(tx - tw * 0.08, cb - h * 0.36, tw * 0.16, h * 0.06);
        relojHito(g, tx, tt + h * 0.07, tw * 0.3, noche);
        rect(tx - tw / 2 - h * 0.01, tt - h * 0.012, tw + h * 0.02, h * 0.016, rojo);
        g.fillStyle = rojo; for (let k = 0; k < 3; k++) g.fillRect(tx - tw / 2 - h * 0.01 + k * (tw + h * 0.02 - h * 0.025) / 2, tt - h * 0.04, h * 0.025, h * 0.03); }
      // las naves de los costados, más bajas, con techo a un agua
      for (const s of [-1, 1]) {
        const ax = cx + s * (cw / 2 + h * 0.06), aw = h * 0.12, at = cb - h * 0.17;
        g.fillStyle = rojo; g.beginPath(); g.moveTo(ax + s * (aw / 2 + h * 0.01), at); g.lineTo(ax - s * aw / 2, at - h * 0.05); g.lineTo(ax - s * aw / 2, at); g.closePath(); g.fill();
        rect(ax - aw / 2, at, aw, cb - at, ocre); if (s > 0) rect(ax + aw / 2 - aw * 0.18, at, aw * 0.18, cb - at, lado);
        dentic(ax - aw / 2, ax + aw / 2, at + h * 0.004);
        g.fillStyle = vano; arcoV(ax, cb - h * 0.04, aw * 0.3, h * 0.09);
      }
      // la fachada: el hastial con dentículos, el rosetón, el portal con frontón y la espadaña con la campana
      rect(cx - cw / 2, fT, cw, cb - fT, ocre); rect(cx + cw / 2 - cw * 0.08, fT, cw * 0.08, cb - fT, lado);
      const gT = fT - h * 0.13;
      g.fillStyle = ocre; g.beginPath(); g.moveTo(cx - cw / 2 - h * 0.012, fT); g.lineTo(cx, gT); g.lineTo(cx + cw / 2 + h * 0.012, fT); g.closePath(); g.fill();
      g.strokeStyle = rojo; g.lineWidth = Math.max(0.7, h * 0.014); g.setLineDash([Math.max(0.7, h * 0.01), Math.max(0.6, h * 0.008)]); g.beginPath(); g.moveTo(cx - cw / 2 - h * 0.01, fT + h * 0.006); g.lineTo(cx, gT + h * 0.012); g.lineTo(cx + cw / 2 + h * 0.01, fT + h * 0.006); g.stroke(); g.setLineDash([]);
      rect(cx - cw / 2 - h * 0.012, fT - h * 0.004, cw + h * 0.024, h * 0.012, blanco); dentic(cx - cw / 2, cx + cw / 2, fT + h * 0.01);
      const ew = h * 0.09, eT = gT - h * 0.12;                         // la espadaña
      g.fillStyle = ocre; g.beginPath(); g.moveTo(cx - ew / 2, gT + h * 0.04); g.lineTo(cx - ew / 2, eT + ew / 2); g.arc(cx, eT + ew / 2, ew / 2, Math.PI, 0); g.lineTo(cx + ew / 2, gT + h * 0.04); g.closePath(); g.fill();
      g.fillStyle = vano; arcoV(cx, gT - h * 0.005, ew * 0.5, h * 0.075);
      g.fillStyle = oro; g.beginPath(); g.moveTo(cx - ew * 0.16, gT - h * 0.025); g.quadraticCurveTo(cx - ew * 0.12, gT - h * 0.065, cx, gT - h * 0.068); g.quadraticCurveTo(cx + ew * 0.12, gT - h * 0.065, cx + ew * 0.16, gT - h * 0.025); g.closePath(); g.fill();
      cruz(cx, eT, eT - h * 0.08, h * 0.02, oro);
      g.fillStyle = blanco; g.beginPath(); g.arc(cx, fT + h * 0.07, h * 0.042, 0, 6.283); g.fill();          // el rosetón
      g.fillStyle = vano; g.beginPath(); g.arc(cx, fT + h * 0.07, h * 0.032, 0, 6.283); g.fill();
      g.strokeStyle = blanco; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.moveTo(cx, fT + h * 0.07); g.lineTo(cx + Math.cos(a) * h * 0.032, fT + h * 0.07 + Math.sin(a) * h * 0.032); } g.stroke();
      const pw = cw * 0.3;                                             // el portal con su frontón
      rect(cx - pw / 2 - h * 0.012, cb - h * 0.15, pw + h * 0.024, h * 0.15, blanco);
      g.fillStyle = blanco; g.beginPath(); g.moveTo(cx - pw / 2 - h * 0.022, cb - h * 0.15); g.lineTo(cx, cb - h * 0.2); g.lineTo(cx + pw / 2 + h * 0.022, cb - h * 0.15); g.closePath(); g.fill();
      g.fillStyle = vano; arcoV(cx, cb, pw, h * 0.13);
      g.restore();
    }
    // la orilla del río al pie de los cerros, con el pueblo bajito
    orillaHito(g, x - h * 2.3, x + h * 1.9, pie, h, yAgua, T);
    casasColoniales(g, x - h * 2.15, x + h * 1.75, pie + h * 0.07, h * 0.55, noche, kNb, T, 5, ['#efe6d2', '#f3d7a6', '#dfe8e6', '#f1c9b0'], [x - h * 0.3, x + h * 0.45]);
    const colP = mezcla(oscuro(T[1], 0.32), NOCHE_HITO, noche * 0.3);
    for (const dx of [-1.95, -1.3, -0.45, 0.6, 1.25]) palmeraHito(g, x + dx * h, pie + h * 0.075, h * 0.3, colP);
  }

  // ===== Ciudades más pobladas (no capitales), lote 1 =====
  // casas coloniales en fila: pared encalada, techo de tejas que cubre el corredor y sus horcones, puertas y ventanas
  function casasColoniales(g, xi, xf, yb, h, noche, kNb, T, n, PAREDES, saltar = null) {
    const R = semilla(n), teja = lejosHito('#b4583a', noche, kNb, T, 0.18), madera = mezcla(mezcla('#6e4a2e', T[1], 0.1), NOCHE_HITO, noche * 0.45);
    for (let px = xi, i = 0; px < xf; i++) {
      const cw = h * (0.34 + R() * 0.16), ch = h * (0.19 + R() * 0.05);
      if (saltar && px + cw > saltar[0] && px < saltar[1]) { px = saltar[1]; continue; }
      const col = lejosHito(PAREDES[i % PAREDES.length], noche, kNb, T, 0.15);
      g.fillStyle = col; g.fillRect(px, yb - ch, cw, ch);
      g.fillStyle = oscuro(col, 0.28); g.fillRect(px, yb - ch * 0.78, cw, ch * 0.78);           // la sombra del corredor
      for (let k = 0; k < 3; k++) { const vx = px + cw * (0.17 + k * 0.3); g.fillStyle = noche > 0.3 ? (R() < 0.6 ? luzHito(noche, 0.9) : oscuro(col, 0.5)) : (k === 1 ? madera : mezcla('#35465c', col, 0.2)); g.fillRect(vx, yb - ch * 0.62, cw * 0.12, ch * (k === 1 ? 0.62 : 0.34)); }
      g.fillStyle = teja; g.beginPath(); g.moveTo(px - h * 0.025, yb - ch * 0.76); g.lineTo(px + cw * 0.06, yb - ch * 1.32); g.lineTo(px + cw * 0.94, yb - ch * 1.32); g.lineTo(px + cw + h * 0.025, yb - ch * 0.76); g.closePath(); g.fill();
      g.strokeStyle = oscuro(teja, 0.22); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); for (let tx = px; tx < px + cw; tx += h * 0.03) { g.moveTo(tx, yb - ch * 0.77); g.lineTo(tx + (px + cw / 2 - tx) * 0.12, yb - ch * 1.31); } g.stroke();
      g.fillStyle = madera; for (let k = 0; k <= 3; k++) g.fillRect(px + cw * k / 3 - h * 0.006 + (k === 0 ? h * 0.01 : k === 3 ? -h * 0.01 : 0), yb - ch * 0.77, Math.max(0.6, h * 0.012), ch * 0.77);   // los horcones
      px += cw + h * (0.01 + R() * 0.03);
    }
  }
  const halo = (g, x, y, r, a, col = '255,214,150') => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };

  // --- San Lorenzo: la catedral neogótica, toda blanca y erizada de agujas: la torre del medio con sus cuatro pináculos y la aguja
  // alta, a la derecha el hastial con el ventanal en ojiva y su aguja, a la izquierda el ala con su aguja y las filas de pináculos,
  // y delante la escalinata dorada ---
  function sanLorenzoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.6, base = altColina(x) + eH * 0.03, y0 = base - h * 1.6;
    hitoPre('sanlorenzo', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSanLorenzo(g, x, base, h, w, noche, kNb, T, yAgua));
  }
  function armarSanLorenzo(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const pared = paredHito('#f7f6f2', noche, kNb, T), lado = oscuro(pared, 0.14), moldura = oscuro(pared, 0.08), filo = mezcla(oscuro(pared, 0.3), '#6a7486', 0.3);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#3c4a60', pared, 0.15), oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a', dorado = paredHito('#d8b25a', noche, kNb, T);
    const ojiva = (cx, y, ww, hh) => { g.beginPath(); g.moveTo(cx - ww / 2, y); g.lineTo(cx - ww / 2, y - hh * 0.6); g.quadraticCurveTo(cx - ww / 2, y - hh * 0.92, cx, y - hh); g.quadraticCurveTo(cx + ww / 2, y - hh * 0.92, cx + ww / 2, y - hh * 0.6); g.lineTo(cx + ww / 2, y); g.closePath(); g.fill(); };
    const aguja = (cx, y, ww, hh) => {                               // aguja o pináculo blanco, con su lado en sombra y los crochets
      g.fillStyle = pared; g.beginPath(); g.moveTo(cx - ww / 2, y); g.lineTo(cx, y - hh); g.lineTo(cx + ww / 2, y); g.closePath(); g.fill();
      g.fillStyle = lado; g.beginPath(); g.moveTo(cx, y - hh); g.lineTo(cx + ww / 2, y); g.lineTo(cx + ww * 0.06, y); g.closePath(); g.fill();
      if (hh > h * 0.15) { g.fillStyle = moldura; for (let v = 0.25; v < 0.9; v += 0.2) { const yy = y - hh * v, a = ww / 2 * (1 - v); g.fillRect(cx - a - h * 0.008, yy, h * 0.008, h * 0.008); g.fillRect(cx + a, yy, h * 0.008, h * 0.008); } }
    };
    const torrecilla = (cx, yb, ww, alto, hh) => { rect(cx - ww / 2, yb - alto, ww, alto, pared); rect(cx + ww * 0.15, yb - alto, ww * 0.35, alto, lado); rect(cx - ww / 2 - h * 0.004, yb - alto - h * 0.006, ww + h * 0.008, h * 0.01, moldura); aguja(cx, yb - alto - h * 0.006, ww * 1.05, hh); };
    if (noche > 0.05) halo(g, x, base - h * 0.55, h * 1.5, 0.3 * noche);
    lomaHito(g, x, base, w * 0.9, h, yAgua, oscuro(T[1], 0.06));
    rect(x - w * 0.64, base - h * 0.012, w * 1.28, h * 0.035, mezcla(pared, '#9aa3a8', 0.5));
    // la nave alta, detrás, con el techo gris
    rect(x - w * 0.2, base - h * 0.5, w * 0.5, h * 0.5, oscuro(pared, 0.04));
    g.fillStyle = filo; g.beginPath(); g.moveTo(x - w * 0.21, base - h * 0.5); g.lineTo(x - w * 0.12, base - h * 0.6); g.lineTo(x + w * 0.22, base - h * 0.6); g.lineTo(x + w * 0.31, base - h * 0.5); g.closePath(); g.fill();
    // el ala de la izquierda: baja, con la fila de ojivas, la crestería de pináculos y la torrecilla con su aguja en la punta
    {
      const a = x - w * 0.56, b = x - w * 0.1, at = base - h * 0.32;
      rect(a, at, b - a, base - at, pared);
      rect(a - h * 0.006, at - h * 0.008, b - a + h * 0.012, h * 0.014, moldura);
      g.fillStyle = vano; for (let k = 0; k < 5; k++) { const cx = a + (b - a) * (0.18 + k * 0.17); ojiva(cx, base - h * 0.04, h * 0.045, h * 0.17); }
      g.fillStyle = moldura; for (let k = 0; k <= 5; k++) g.fillRect(a + (b - a) * (0.095 + k * 0.17) - h * 0.008, at, h * 0.016, base - at);
      for (let k = 0; k <= 5; k++) aguja(a + (b - a) * (0.095 + k * 0.17), at - h * 0.006, h * 0.028, h * 0.085);
      torrecilla(a, base, h * 0.07, h * 0.48, h * 0.32);
    }
    // el hastial de la derecha: agudo, con el gran ventanal en ojiva, los pináculos de las esquinas y la aguja de su torrecilla
    {
      const cx = x + w * 0.3, gw = w * 0.28, gt = base - h * 0.48, ap = gt - h * 0.22;
      rect(cx - gw / 2, gt, gw, base - gt, pared); rect(cx + gw / 2 - gw * 0.1, gt, gw * 0.1, base - gt, lado);
      g.fillStyle = moldura; g.beginPath(); g.moveTo(cx - gw / 2 - h * 0.012, gt + h * 0.004); g.lineTo(cx, ap); g.lineTo(cx + gw / 2 + h * 0.012, gt + h * 0.004); g.closePath(); g.fill();
      g.fillStyle = pared; g.beginPath(); g.moveTo(cx - gw / 2 + h * 0.006, gt + h * 0.002); g.lineTo(cx, ap + h * 0.02); g.lineTo(cx + gw / 2 - h * 0.006, gt + h * 0.002); g.closePath(); g.fill();
      g.fillStyle = moldura; ojiva(cx, base - h * 0.1, gw * 0.46, h * 0.52); g.fillStyle = vano; ojiva(cx, base - h * 0.1, gw * 0.36, h * 0.48);
      g.fillStyle = moldura; g.fillRect(cx - h * 0.004, base - h * 0.55, Math.max(0.5, h * 0.008), h * 0.45); g.beginPath(); g.arc(cx, base - h * 0.46, h * 0.026, 0, 6.283); g.fill();
      g.fillStyle = vano; ojiva(cx, base, gw * 0.24, h * 0.09);
      aguja(cx, ap + h * 0.005, h * 0.04, h * 0.12);
      torrecilla(cx - gw / 2, base, h * 0.05, base - gt + h * 0.05, h * 0.13);
      torrecilla(cx + gw / 2, base, h * 0.075, base - gt + h * 0.12, h * 0.42);
    }
    // la torre del medio: el portal en ojiva, el rosetón, el reloj, el campanario, los cuatro pináculos y la aguja alta
    {
      const tw = h * 0.24, t1 = base - h * 0.8, t2 = base - h * 0.98;
      rect(x - tw / 2, t1, tw, base - t1, pared); rect(x + tw / 2 - tw * 0.16, t1, tw * 0.16, base - t1, lado);
      g.fillStyle = moldura; for (const k of [-1, 1]) g.fillRect(x + k * tw / 2 - h * 0.01 - (k > 0 ? h * 0.004 : -h * 0.004), t1, h * 0.02, base - t1);
      g.fillStyle = moldura; ojiva(x, base, tw * 0.62, h * 0.3); g.fillStyle = vano; ojiva(x, base, tw * 0.46, h * 0.26);
      g.fillStyle = moldura; g.beginPath(); g.moveTo(x - tw * 0.38, base - h * 0.3); g.lineTo(x, base - h * 0.42); g.lineTo(x + tw * 0.38, base - h * 0.3); g.closePath(); g.fill();   // el gablete del portal
      g.fillStyle = moldura; g.beginPath(); g.arc(x, base - h * 0.52, h * 0.055, 0, 6.283); g.fill();
      g.fillStyle = vano; g.beginPath(); g.arc(x, base - h * 0.52, h * 0.042, 0, 6.283); g.fill();
      g.strokeStyle = moldura; g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(x, base - h * 0.52); g.lineTo(x + Math.cos(a) * h * 0.042, base - h * 0.52 + Math.sin(a) * h * 0.042); } g.stroke();
      relojHito(g, x, base - h * 0.68, tw * 0.22, noche);
      rect(x - tw / 2 - h * 0.012, t1 - h * 0.008, tw + h * 0.024, h * 0.018, moldura);
      const tw2 = tw * 0.84; rect(x - tw2 / 2, t2, tw2, t1 - t2, pared); rect(x + tw2 / 2 - tw2 * 0.16, t2, tw2 * 0.16, t1 - t2, lado);
      g.fillStyle = vano; for (const k of [-1, 1]) ojiva(x + k * tw2 * 0.2, t1 - h * 0.015, tw2 * 0.24, (t1 - t2) * 0.75);
      rect(x - tw2 / 2 - h * 0.01, t2 - h * 0.008, tw2 + h * 0.02, h * 0.016, moldura);
      for (const [k, s] of [[-0.5, 1], [0.5, 1], [-0.22, 0.7], [0.22, 0.7]]) aguja(x + k * tw2, t2 - h * 0.006, h * 0.04 * s, h * 0.13 * s);   // los cuatro pináculos
      aguja(x, t2 - h * 0.006, tw2 * 0.62, h * 0.4);
      cruz(x, t2 - h * 0.4, t2 - h * 0.5, h * 0.03, oro);
    }
    for (let k = 0; k < 4; k++) { const ew = w * (0.3 + k * 0.07); rect(x - ew / 2, base + k * h * 0.013, ew, h * 0.013, k % 2 ? oscuro(dorado, 0.12) : dorado); }   // la escalinata dorada
    monteHito(g, x, base, h, w, T, 71, 0.66);
  }

  // --- Capiatá: el templo de la Virgen de la Candelaria, encalado, con su arcada de cinco arcos bordeados de gris, el remate con las
  // volutas de los costados, las cruces en rombo y, en el medio, la hornacina de la campana con la cruz; delante, la escalinata ancha.
  // La noche del 1 y el 2 de febrero, el paseo de luces: las velas de la procesión de la Candelaria bajando por la loma ---
  let eCandela = { t: 0, si: false };
  function capiataEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.25, w = h * 1.35, base = altColina(x) + eH * 0.03, y0 = base - h * 1.8;
    hitoPre('capiata', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCapiata(g, x, base, h, w, noche, kNb, T, yAgua));
    if (Date.now() - eCandela.t > 30000) { const f = fechaPY(); eCandela = { t: Date.now(), si: f.m === 2 && f.d <= 2 }; }
    if (eCandela.si && noche > 0.3) {
      for (let k = 0; k < 16; k++) {
        const v = (k >> 1) / 7, s = k % 2 ? 1 : -1, px = x + s * h * (0.09 + v * 0.42), py = base + h * (0.08 + v * 0.3);
        if (py > yAgua - h * 0.02) continue;
        const a = anim ? 0.75 + 0.25 * Math.sin(t / 110 + k * 1.7) : 0.9;
        halo(ex, px, py - h * 0.02, h * 0.05, 0.55 * a * noche);
        ex.fillStyle = '#f4ead2'; ex.fillRect(px - h * 0.004, py - h * 0.02, Math.max(0.6, h * 0.008), h * 0.02);
        ex.fillStyle = `rgba(255,214,120,${a})`; ex.beginPath(); ex.arc(px, py - h * 0.026, Math.max(0.6, h * 0.007), 0, 6.283); ex.fill();
      }
    }
  }
  function armarCapiata(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const cal = paredHito('#f8f7f3', noche, kNb, T), lado = oscuro(cal, 0.12), gris = mezcla(mezcla(mezcla('#8d949c', T[1], 0.1), NOCHE_HITO, noche * 0.35), '#cfd6da', kNb * 0.3);
    const hueco = noche > 0.3 ? luzHito(noche, 0.85) : mezcla(oscuro(cal, 0.6), '#2e3446', 0.45), madera = mezcla(mezcla('#3a2c24', T[1], 0.08), NOCHE_HITO, noche * 0.3);
    const piedra = paredHito('#b9b4aa', noche, kNb, T), oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a';
    if (noche > 0.05) halo(g, x, base - h * 0.35, h * 1.4, 0.3 * noche);
    lomaHito(g, x, base, w * 1.0, h, yAgua, oscuro(T[1], 0.06));
    // los árboles grandes de los costados
    copasPerfil(g, x - w * 0.95, x - w * 0.5, px => base - h * (0.42 + 0.08 * Math.sin((px - x) * 0.09)), h, T, 61, base, 6);
    copasPerfil(g, x + w * 0.5, x + w * 0.95, px => base - h * (0.4 + 0.08 * Math.sin((px - x) * 0.11)), h, T, 63, base, 6);
    const fw = w * 0.92, aT = base - h * 0.27, fT = base - h * 0.34;
    // el cuerpo: la arcada, la franja gris de arriba y el remate con volutas
    rect(x - fw / 2, fT, fw, base - fT, cal); rect(x + fw / 2 - fw * 0.04, fT, fw * 0.04, base - fT, lado);
    const nT = fT - h * 0.12, cw = fw * 0.2;
    g.fillStyle = cal; g.beginPath(); g.moveTo(x - fw * 0.44, fT);
    g.bezierCurveTo(x - fw * 0.44, fT - h * 0.07, x - fw * 0.36, fT - h * 0.09, x - fw * 0.3, fT - h * 0.07);           // la voluta de la izquierda
    g.lineTo(x - cw / 2 - h * 0.02, fT - h * 0.07); g.lineTo(x - cw / 2, nT); g.lineTo(x + cw / 2, nT); g.lineTo(x + cw / 2 + h * 0.02, fT - h * 0.07);
    g.lineTo(x + fw * 0.3, fT - h * 0.07); g.bezierCurveTo(x + fw * 0.36, fT - h * 0.09, x + fw * 0.44, fT - h * 0.07, x + fw * 0.44, fT); g.closePath(); g.fill();
    g.strokeStyle = gris; g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath();                    // el borde gris del remate
    g.moveTo(x - fw * 0.44, fT); g.bezierCurveTo(x - fw * 0.44, fT - h * 0.07, x - fw * 0.36, fT - h * 0.09, x - fw * 0.3, fT - h * 0.07); g.lineTo(x - cw / 2 - h * 0.02, fT - h * 0.07);
    g.moveTo(x + cw / 2 + h * 0.02, fT - h * 0.07); g.lineTo(x + fw * 0.3, fT - h * 0.07); g.bezierCurveTo(x + fw * 0.36, fT - h * 0.09, x + fw * 0.44, fT - h * 0.07, x + fw * 0.44, fT); g.stroke();
    g.fillStyle = gris; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * fw * 0.44, fT - h * 0.012, h * 0.012, 0, 6.283); g.fill(); }   // el rulo de cada voluta
    for (const s of [-1, 1]) {                                       // las cruces en rombo
      const cx = x + s * fw * 0.33, cy = fT - h * 0.035, r = h * 0.03;
      g.strokeStyle = gris; g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(cx, cy - r * 0.6); g.lineTo(cx, cy + r * 0.6); g.moveTo(cx - r * 0.6, cy); g.lineTo(cx + r * 0.6, cy); g.stroke();
    }
    // la hornacina del medio con la campana, su cornisa y la cruz
    rect(x - cw / 2, nT, cw, fT - nT, cal); rect(x + cw / 2 - cw * 0.1, nT, cw * 0.1, fT - nT, lado);
    const hT = nT - h * 0.1, hw = cw * 0.6;
    rect(x - hw / 2, hT, hw, nT - hT + h * 0.005, cal);
    rect(x - cw / 2 - h * 0.012, nT - h * 0.006, cw + h * 0.024, h * 0.016, gris);
    g.fillStyle = gris; arcoV(x, nT - h * 0.012, hw * 0.62, h * 0.075); g.fillStyle = hueco; arcoV(x, nT - h * 0.014, hw * 0.44, h * 0.065);
    g.fillStyle = oro; g.beginPath(); g.arc(x, nT - h * 0.05, hw * 0.12, Math.PI, 0); g.fill();
    rect(x - hw / 2 - h * 0.01, hT - h * 0.008, hw + h * 0.02, h * 0.014, gris);
    g.fillStyle = cal; g.beginPath(); g.moveTo(x - hw / 2 - h * 0.006, hT - h * 0.008); g.quadraticCurveTo(x, hT - h * 0.06, x + hw / 2 + h * 0.006, hT - h * 0.008); g.closePath(); g.fill();
    cruz(x, hT - h * 0.035, hT - h * 0.12, h * 0.025, gris);
    { const bw = cw * 0.9, by = fT - h * 0.05;                      // el pasacalle de colores bajo la hornacina
      rect(x - bw / 2, by, bw, h * 0.03, mezcla('#f4f1e6', NOCHE_HITO, noche * 0.3));
      ['#e74c3c', '#f1c40f', '#27ae60', '#2e86de'].forEach((c, k) => rect(x - bw * 0.42 + k * h * 0.016, by + h * 0.006, h * 0.012, h * 0.018, mezcla(c, NOCHE_HITO, noche * 0.3))); }
    // la arcada: cinco arcos bordeados de gris (el del medio, más alto), las pilastras grises y la franja de arriba
    rect(x - fw / 2, aT - h * 0.02, fw, h * 0.014, gris); rect(x - fw / 2, fT - h * 0.004, fw, h * 0.01, gris);
    const P = [-0.4, -0.2, 0, 0.2, 0.4];
    P.forEach((u, k) => {
      const cx = x + u * fw, aw = k === 2 ? fw * 0.13 : fw * 0.11, ah = k === 2 ? h * 0.22 : h * 0.18;
      g.fillStyle = gris; arcoV(cx, base, aw + h * 0.02, ah + h * 0.012); g.fillStyle = cal; arcoV(cx, base, aw + h * 0.008, ah + h * 0.004);
      g.fillStyle = hueco; arcoV(cx, base, aw, ah);
      if (k === 2) { g.fillStyle = madera; g.fillRect(cx - aw * 0.32, base - h * 0.13, aw * 0.64, h * 0.13); }
    });
    g.fillStyle = gris; for (const u of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) g.fillRect(x + u * fw - h * 0.008 + (u === -0.5 ? h * 0.008 : u === 0.5 ? -h * 0.008 : 0), aT - h * 0.006, h * 0.016, base - aT + h * 0.006);
    // la escalinata ancha de piedra
    for (let k = 0; k < 5; k++) { const ew = fw * (1.0 + k * 0.05); rect(x - ew / 2, base + k * h * 0.016, ew, h * 0.016, k % 2 ? oscuro(piedra, 0.12) : piedra); }
    monteHito(g, x, base, h, w, T, 71, 0.75);
  }
  // --- Luque: la catedral de la Virgen del Rosario, color arena, con el gran portal en arco, el rosetón, las naves bajas de los costados
  // y la torre del medio con el reloj, el campanario y la cupulita; a la izquierda, el monumento blanco a la Mujer Paraguaya, la madre
  // con la bandera en alto y el niño a su lado, y el mástil con la bandera ---
  function luqueEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.4, base = altColina(x) + eH * 0.03, y0 = base - h * 2.05;
    hitoPre('luque', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarLuque(g, x, base, h, w, noche, kNb, T, yAgua));
    banderaHito(x - w * 0.5 + h * 0.006, base - h * 0.95, h * 0.19, h * 0.12, t, anim, noche, kNb, 0.4);
  }
  function armarLuque(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const arena = paredHito('#e6d6b4', noche, kNb, T), lado = oscuro(arena, 0.14), moldura = claro(arena, 0.3), filo = oscuro(arena, 0.25);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla(oscuro(arena, 0.6), '#2e3446', 0.45), portal = noche > 0.3 ? mezcla('#e9a860', '#ffd99a', 0.4) : mezcla(mezcla('#c98a52', T[1], 0.1), NOCHE_HITO, noche * 0.3);
    const oro = noche > 0.3 ? '#ffe7a8' : '#cfa54a';
    if (noche > 0.05) { halo(g, x + w * 0.15, base - h * 0.5, h * 1.5, 0.3 * noche); halo(g, x - w * 0.75, base - h * 0.4, h * 0.7, 0.25 * noche); }
    lomaHito(g, x, base, w * 1.05, h, yAgua, oscuro(T[1], 0.06));
    rect(x - w * 1.15, base - h * 0.012, w * 2.0, h * 0.035, mezcla(moldura, '#9aa3a8', 0.4));
    copasPerfil(g, x + w * 0.5, x + w * 0.9, px => base - h * (0.45 + 0.07 * Math.sin(px * 0.13)), h, T, 81, base, 6);   // el árbol grande de la derecha
    const cx = x + w * 0.15, fw = w * 0.36, fT = base - h * 0.5;
    // las naves bajas de los costados, con su ventana alta en arco y el óculo
    for (const s of [-1, 1]) {
      const ax = cx + s * (fw / 2 + w * 0.11), aw = w * 0.22, at = base - h * 0.36;
      rect(ax - aw / 2, at, aw, base - at, arena); if (s > 0) rect(ax + aw / 2 - aw * 0.12, at, aw * 0.12, base - at, lado);
      rect(ax - aw / 2 - h * 0.006, at - h * 0.006, aw + h * 0.012, h * 0.016, moldura);
      g.fillStyle = moldura; for (const k of [-0.5, 0.5]) g.fillRect(ax + k * aw - h * 0.008 - k * h * 0.012, at, h * 0.016, base - at);
      g.fillStyle = moldura; arcoV(ax, base - h * 0.06, aw * 0.3, h * 0.2); g.fillStyle = vano; arcoV(ax, base - h * 0.065, aw * 0.2, h * 0.18);
      g.fillStyle = vano; g.beginPath(); g.arc(ax, at + h * 0.05, h * 0.02, 0, 6.283); g.fill();
    }
    // la torre (nace detrás del frontón): el reloj, el campanario, la cupulita con su linterna y la cruz
    {
      const tw = w * 0.16, t1 = base - h * 0.84, t2 = base - h * 0.98;
      rect(cx - tw / 2, t1, tw, fT - t1 + h * 0.02, arena); rect(cx + tw / 2 - tw * 0.18, t1, tw * 0.18, fT - t1, lado);
      g.fillStyle = moldura; g.fillRect(cx - tw / 2, t1, h * 0.012, fT - t1); g.fillRect(cx + tw / 2 - h * 0.012, t1, h * 0.012, fT - t1);
      g.fillStyle = vano; arcoV(cx, fT - h * 0.03, tw * 0.3, h * 0.11);
      relojHito(g, cx, t1 + h * 0.06, tw * 0.26, noche);
      rect(cx - tw / 2 - h * 0.012, t1 - h * 0.008, tw + h * 0.024, h * 0.018, moldura);
      const tw2 = tw * 0.86;
      rect(cx - tw2 / 2, t2, tw2, t1 - t2, arena); rect(cx + tw2 / 2 - tw2 * 0.18, t2, tw2 * 0.18, t1 - t2, lado);
      g.fillStyle = vano; arcoV(cx, t1 - h * 0.012, tw2 * 0.46, (t1 - t2) * 0.74);
      rect(cx - tw2 / 2 - h * 0.012, t2 - h * 0.008, tw2 + h * 0.024, h * 0.016, moldura);
      for (const k of [-1, 1]) { g.fillStyle = moldura; g.beginPath(); g.arc(cx + k * tw2 * 0.5, t2 - h * 0.018, h * 0.011, 0, 6.283); g.fill(); }
      const gr = g.createLinearGradient(cx - tw2 / 2, 0, cx + tw2 / 2, 0); gr.addColorStop(0, claro(arena, 0.2)); gr.addColorStop(1, oscuro(arena, 0.2));
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx - tw2 * 0.42, t2 - h * 0.008); g.quadraticCurveTo(cx - tw2 * 0.46, t2 - h * 0.1, cx, t2 - h * 0.12); g.quadraticCurveTo(cx + tw2 * 0.46, t2 - h * 0.1, cx + tw2 * 0.42, t2 - h * 0.008); g.closePath(); g.fill();   // la cupulita
      rect(cx - tw2 * 0.12, t2 - h * 0.17, tw2 * 0.24, h * 0.05, arena); g.fillStyle = gr; g.beginPath(); g.arc(cx, t2 - h * 0.17, tw2 * 0.13, Math.PI, 0); g.fill();   // la linterna
      g.fillStyle = oro; g.beginPath(); g.arc(cx, t2 - h * 0.205, h * 0.01, 0, 6.283); g.fill();
      cruz(cx, t2 - h * 0.21, t2 - h * 0.28, h * 0.02, oro);
    }
    // la fachada: las pilastras, el gran portal en arco (hondo, en sombra cálida), el rosetón y el frontón de hombros curvos
    rect(cx - fw / 2, fT, fw, base - fT, arena); rect(cx + fw / 2 - fw * 0.07, fT, fw * 0.07, base - fT, lado);
    g.fillStyle = moldura; for (const k of [-0.5, -0.36, 0.36, 0.5]) g.fillRect(cx + k * fw - h * 0.009 - (k === 0.5 ? h * 0.009 : k === -0.5 ? -h * 0.009 : 0), fT, h * 0.018, base - fT);
    rect(cx - fw / 2 - h * 0.01, base - h * 0.3, fw + h * 0.02, h * 0.014, moldura);
    g.fillStyle = moldura; arcoV(cx, base, fw * 0.5, h * 0.29); g.fillStyle = portal; arcoV(cx, base, fw * 0.4, h * 0.27);
    g.fillStyle = mezcla(portal, '#3a2618', 0.45); arcoV(cx, base, fw * 0.22, h * 0.17);          // la puerta, al fondo del portal
    g.fillStyle = moldura; g.beginPath(); g.arc(cx, base - h * 0.4, h * 0.058, 0, 6.283); g.fill();
    g.fillStyle = vano; g.beginPath(); g.arc(cx, base - h * 0.4, h * 0.045, 0, 6.283); g.fill();
    g.strokeStyle = moldura; g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(cx, base - h * 0.4); g.lineTo(cx + Math.cos(a) * h * 0.045, base - h * 0.4 + Math.sin(a) * h * 0.045); } g.stroke();
    rect(cx - fw / 2 - h * 0.012, fT - h * 0.006, fw + h * 0.024, h * 0.018, moldura);
    g.fillStyle = arena; g.beginPath(); g.moveTo(cx - fw / 2, fT); g.bezierCurveTo(cx - fw / 2, fT - h * 0.06, cx - fw * 0.2, fT - h * 0.04, cx - fw * 0.16, fT - h * 0.09);
    g.lineTo(cx + fw * 0.16, fT - h * 0.09); g.bezierCurveTo(cx + fw * 0.2, fT - h * 0.04, cx + fw / 2, fT - h * 0.06, cx + fw / 2, fT); g.closePath(); g.fill();
    g.strokeStyle = moldura; g.lineWidth = Math.max(0.6, h * 0.012); g.beginPath(); g.moveTo(cx - fw / 2, fT); g.bezierCurveTo(cx - fw / 2, fT - h * 0.06, cx - fw * 0.2, fT - h * 0.04, cx - fw * 0.16, fT - h * 0.09); g.lineTo(cx + fw * 0.16, fT - h * 0.09); g.bezierCurveTo(cx + fw * 0.2, fT - h * 0.04, cx + fw / 2, fT - h * 0.06, cx + fw / 2, fT); g.stroke();
    for (let k = 0; k < 2; k++) { const ew = fw * (0.8 + k * 0.12); rect(cx - ew / 2, base + k * h * 0.014, ew, h * 0.014, k % 2 ? oscuro(moldura, 0.12) : moldura); }
    // el monumento a la Mujer Paraguaya, todo blanco: el pedestal de bloque con las rocas arriba, la madre de vestido largo que alza la
    // bandera y lleva de la mano al niño, que levanta el brazo; y el mástil de la bandera, junto a la iglesia
    {
      const mx = x - w * 0.78, piedra = paredHito('#f4f1ea', noche, kNb, T), somb = oscuro(piedra, 0.17), filo = oscuro(piedra, 0.3), s = h * 0.6, pT = base - h * 0.17;
      rect(mx - h * 0.28, base - h * 0.03, h * 0.56, h * 0.03, somb);
      rect(mx - h * 0.25, pT, h * 0.5, base - pT - h * 0.03, piedra); rect(mx + h * 0.17, pT, h * 0.08, base - pT - h * 0.03, somb);
      rect(mx - h * 0.12, pT + h * 0.04, h * 0.2, h * 0.07, oscuro(piedra, 0.08));                       // la placa
      g.fillStyle = piedra; g.beginPath(); g.moveTo(mx - h * 0.24, pT + h * 0.005); g.quadraticCurveTo(mx - h * 0.18, pT - h * 0.05, mx - h * 0.05, pT - h * 0.04); g.quadraticCurveTo(mx + h * 0.1, pT - h * 0.06, mx + h * 0.24, pT + h * 0.005); g.closePath(); g.fill();
      g.strokeStyle = somb; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); g.moveTo(mx - h * 0.1, pT - h * 0.035); g.lineTo(mx - h * 0.06, pT); g.moveTo(mx + h * 0.08, pT - h * 0.045); g.lineTo(mx + h * 0.12, pT); g.stroke();
      const fx = mx - h * 0.05, fy = pT - h * 0.035, nx = fx + s * 0.24;
      g.lineCap = 'round'; g.lineJoin = 'round';
      // el asta y la bandera de piedra, que flamea hacia atrás
      g.strokeStyle = filo; g.lineWidth = Math.max(0.6, s * 0.018); g.beginPath(); g.moveTo(fx - s * 0.17, fy - s * 0.52); g.lineTo(fx - s * 0.11, fy - s * 1.32); g.stroke();
      g.fillStyle = piedra; g.beginPath(); g.moveTo(fx - s * 0.115, fy - s * 1.3); g.bezierCurveTo(fx - s * 0.22, fy - s * 1.38, fx - s * 0.32, fy - s * 1.22, fx - s * 0.46, fy - s * 1.28);
      g.bezierCurveTo(fx - s * 0.42, fy - s * 1.16, fx - s * 0.4, fy - s * 1.1, fx - s * 0.44, fy - s * 1.04); g.bezierCurveTo(fx - s * 0.3, fy - s * 0.99, fx - s * 0.22, fy - s * 1.12, fx - s * 0.13, fy - s * 1.06); g.closePath(); g.fill();
      g.strokeStyle = somb; g.lineWidth = Math.max(0.5, s * 0.012); g.stroke();
      g.beginPath(); g.moveTo(fx - s * 0.2, fy - s * 1.27); g.quadraticCurveTo(fx - s * 0.27, fy - s * 1.17, fx - s * 0.24, fy - s * 1.08); g.moveTo(fx - s * 0.34, fy - s * 1.24); g.quadraticCurveTo(fx - s * 0.36, fy - s * 1.14, fx - s * 0.36, fy - s * 1.04); g.stroke();   // los pliegues
      // la madre: el vestido largo con sus pliegues, el torso, la cabeza con el rodete y los brazos
      g.fillStyle = piedra; g.beginPath(); g.moveTo(fx - s * 0.15, fy); g.quadraticCurveTo(fx - s * 0.09, fy - s * 0.4, fx - s * 0.065, fy - s * 0.6);
      g.lineTo(fx - s * 0.08, fy - s * 0.78); g.quadraticCurveTo(fx, fy - s * 0.81, fx + s * 0.08, fy - s * 0.78); g.lineTo(fx + s * 0.065, fy - s * 0.6); g.quadraticCurveTo(fx + s * 0.1, fy - s * 0.4, fx + s * 0.17, fy); g.closePath(); g.fill();
      g.strokeStyle = somb; g.lineWidth = Math.max(0.5, s * 0.012); g.stroke();
      g.fillStyle = somb; g.beginPath(); g.moveTo(fx + s * 0.03, fy - s * 0.6); g.quadraticCurveTo(fx + s * 0.09, fy - s * 0.35, fx + s * 0.16, fy - s * 0.01); g.lineTo(fx + s * 0.07, fy - s * 0.01); g.quadraticCurveTo(fx + s * 0.05, fy - s * 0.3, fx + s * 0.03, fy - s * 0.6); g.closePath(); g.fill();
      g.strokeStyle = somb; g.beginPath(); for (const k of [-0.06, 0.0]) { g.moveTo(fx + k * s, fy - s * 0.58); g.quadraticCurveTo(fx + (k * 1.5) * s, fy - s * 0.3, fx + k * 1.8 * s, fy - s * 0.02); } g.moveTo(fx - s * 0.068, fy - s * 0.6); g.lineTo(fx + s * 0.066, fy - s * 0.6); g.stroke();   // pliegues y cintura
      g.fillStyle = piedra; g.beginPath(); g.arc(fx, fy - s * 0.86, s * 0.058, 0, 6.283); g.fill(); g.strokeStyle = somb; g.stroke();
      g.fillStyle = somb; g.beginPath(); g.arc(fx + s * 0.045, fy - s * 0.885, s * 0.026, 0, 6.283); g.fill();
      for (const [col, an] of [[somb, 0.058], [piedra, 0.038]]) { g.strokeStyle = col; g.lineWidth = Math.max(0.7, s * an); g.beginPath(); g.moveTo(fx - s * 0.06, fy - s * 0.76); g.lineTo(fx - s * 0.12, fy - s * 0.98); g.moveTo(fx + s * 0.07, fy - s * 0.76); g.quadraticCurveTo(fx + s * 0.12, fy - s * 0.66, nx - s * 0.07, fy - s * 0.36); g.stroke(); }
      // el niño: piernas, pantaloncito, camisa, cabeza y el brazo en alto
      g.strokeStyle = piedra; g.lineWidth = Math.max(0.6, s * 0.032); g.beginPath(); g.moveTo(nx - s * 0.03, fy); g.lineTo(nx - s * 0.025, fy - s * 0.2); g.moveTo(nx + s * 0.03, fy); g.lineTo(nx + s * 0.025, fy - s * 0.2); g.stroke();
      g.fillStyle = somb; g.fillRect(nx - s * 0.055, fy - s * 0.27, s * 0.11, s * 0.08);
      g.fillStyle = piedra; g.beginPath(); g.moveTo(nx - s * 0.055, fy - s * 0.26); g.lineTo(nx - s * 0.06, fy - s * 0.42); g.lineTo(nx + s * 0.06, fy - s * 0.42); g.lineTo(nx + s * 0.055, fy - s * 0.26); g.closePath(); g.fill(); g.strokeStyle = somb; g.lineWidth = Math.max(0.4, s * 0.01); g.stroke();
      g.fillStyle = piedra; g.beginPath(); g.arc(nx, fy - s * 0.475, s * 0.045, 0, 6.283); g.fill(); g.stroke();
      for (const [col, an] of [[somb, 0.045], [piedra, 0.028]]) { g.strokeStyle = col; g.lineWidth = Math.max(0.6, s * an); g.beginPath(); g.moveTo(nx + s * 0.05, fy - s * 0.4); g.lineTo(nx + s * 0.11, fy - s * 0.62); g.stroke(); }
      rect(x - w * 0.5 - h * 0.006, base - h * 0.96, Math.max(0.7, h * 0.012), h * 0.96, mezcla(mezcla('#e8e8e8', T[1], 0.15), NOCHE_HITO, noche * 0.45));   // el mástil
      g.fillStyle = mezcla(mezcla('#e8e8e8', T[1], 0.15), NOCHE_HITO, noche * 0.45); g.beginPath(); g.arc(x - w * 0.5, base - h * 0.965, h * 0.012, 0, 6.283); g.fill();
    }
    monteHito(g, x, base, h, w, T, 83, 0.62, x - w * 0.78);
  }
  // --- Lambaré: el cerro sobre el río Paraguay con el monumento de su cima: las dos losas blancas que se afinan hacia arriba, el
  // mástil del medio con la figura en la punta, la plataforma con las dos estatuas de bronce, las aletas que se abren abajo con sus
  // figuras de bronce y el pedestal de piedra; abajo, la costanera y a lo lejos los edificios de Asunción ---
  const geoLambare = () => { const h = tamHito(), x = eW * 0.44; return { h, x, cima: eH * 0.56, pie: eH * 0.712, ancho: h * 1.7 }; };
  function lambareEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoLambare(), y0 = G.cima - G.h * 1.35;
    hitoPre('lambare', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarLambare(g, G, noche, kNb, T, yAgua));
  }
  function armarLambare(g, G, noche, kNb, T, yAgua) {
    const { h, x, cima, pie, ancho } = G, { rect } = herrHito(g, h);
    const perfil = px => { const u = (px - x) / ancho; return Math.abs(u) > 1 ? Infinity : pie - (pie - cima) * (1 - u * u) ** 1.3; };
    // a lo lejos, a la izquierda, los edificios de Asunción sobre la bahía
    {
      const R = semilla(23);
      for (let px = eW * 0.03; px < x - ancho * 0.7; px += h * (0.07 + R() * 0.05)) {
        const bw = h * (0.05 + R() * 0.06), bh = h * (0.12 + R() * 0.4), col = lejosHito(['#dfe4e8', '#cfd8de', '#e8e2d6'][(R() * 3) | 0], noche, kNb, T, 0.45);
        g.fillStyle = col; g.fillRect(px, pie - bh, bw, bh + h * 0.05);
        if (noche > 0.3) { g.fillStyle = luzHito(noche, 0.75); for (let vy = pie - bh + h * 0.03; vy < pie - h * 0.02; vy += h * 0.045) if (R() < 0.55) g.fillRect(px + bw * 0.3, vy, bw * 0.4, h * 0.016); }
      }
    }
    // el cerro, con el monte tupido, y la escalera que sube
    g.fillStyle = oscuro(T[1], 0.06); g.beginPath(); g.moveTo(x - ancho, yAgua + 2); for (let px = x - ancho; px <= x + ancho; px += 3) g.lineTo(px, Math.min(perfil(px), yAgua + 2)); g.lineTo(x + ancho, yAgua + 2); g.closePath(); g.fill();
    {
      const R = semilla(31), copas = [];
      for (let px = x - ancho; px <= x + ancho; px += h * 0.045) { const top = perfil(px); if (!isFinite(top)) continue; for (let j = 0; j < 7; j++) { const py = top + h * (0.03 + j * 0.065 + R() * 0.03); if (py < yAgua && Math.abs(px - x) > h * 0.22 && R() > 0.12) copas.push([px, py, h * (0.03 + R() * 0.025)]); } }
      for (const [col, dx, dy, k] of [[oscuro(T[1], 0.28), 0.15, 0.2, 1], [oscuro(T[1], 0.1), 0, 0, 0.9], [claro(T[1], 0.07), -0.3, -0.35, 0.45]]) { g.fillStyle = col; g.beginPath(); for (const [px, py, r] of copas) { g.moveTo(px + dx * r + r * k, py + dy * r); g.arc(px + dx * r, py + dy * r, r * k, 0, 6.283); } g.fill(); }
    }
    g.strokeStyle = mezcla(mezcla('#cfc6b4', T[1], 0.2), NOCHE_HITO, noche * 0.45); g.lineWidth = Math.max(0.7, h * 0.02); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + h * 0.04, cima + h * 0.02);
    for (let k = 1; k <= 5; k++) { const v = k / 5, py = cima + (pie - cima) * v, px = x + h * 0.04 + (k % 2 ? 1 : -1) * h * (0.1 + v * 0.18); g.lineTo(px, py); } g.stroke();
    // el mirador de la cima con su baranda
    const mB = cima - h * 0.01, mirador = paredHito('#e6e2da', noche, kNb, T);
    g.fillStyle = oscuro(T[1], 0.03); g.beginPath(); g.ellipse(x, mB + h * 0.02, h * 0.34, h * 0.05, 0, 0, 6.283); g.fill();
    rect(x - h * 0.3, mB - h * 0.012, h * 0.6, h * 0.03, mezcla(mirador, '#9aa3a8', 0.35));
    g.strokeStyle = oscuro(mirador, 0.3); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(x - h * 0.3, mB - h * 0.045); g.lineTo(x + h * 0.3, mB - h * 0.045); for (let px = x - h * 0.3; px <= x + h * 0.3; px += h * 0.05) { g.moveTo(px, mB - h * 0.012); g.lineTo(px, mB - h * 0.045); } g.stroke();
    // el pedestal de piedra, escalonado, con sus juntas
    const hormigon = paredHito('#eeebe4', noche, kNb, T), piedra = paredHito('#a89c8a', noche, kNb, T), bronce = mezcla(mezcla('#6a4a2c', T[1], 0.06), NOCHE_HITO, noche * 0.2);
    const pB = mB - h * 0.012, pT = pB - h * 0.09;
    g.save(); g.translate(x, pB); g.scale(1.35, 1.35); g.translate(-x, -pB);   // agrandado, para que se lea en el celular
    if (noche > 0.05) halo(g, x, pT - h * 0.35, h * 0.85, 0.32 * noche);
    rect(x - h * 0.2, pB - h * 0.035, h * 0.4, h * 0.035, oscuro(piedra, 0.08)); rect(x - h * 0.15, pT, h * 0.3, pB - h * 0.035 - pT, piedra);
    g.fillStyle = oscuro(piedra, 0.22); for (let yy = pT + h * 0.018; yy < pB; yy += h * 0.018) g.fillRect(x - h * 0.15, yy, h * 0.3, Math.max(0.4, h * 0.004));
    for (let k = 0; k < 6; k++) g.fillRect(x - h * 0.15 + k * h * 0.06 + ((k % 2) * h * 0.02), pT, Math.max(0.4, h * 0.004), pB - h * 0.035 - pT);
    rect(x + h * 0.11, pT, h * 0.04, pB - h * 0.035 - pT, oscuro(piedra, 0.15));
    const fig = (fx, fy, s, col, brazo = 0) => {                  // figura de bronce de pie, con un brazo que se levanta
      g.fillStyle = col; g.beginPath(); g.moveTo(fx - s * 0.035, fy); g.lineTo(fx - s * 0.025, fy - s * 0.1); g.lineTo(fx + s * 0.025, fy - s * 0.1); g.lineTo(fx + s * 0.035, fy); g.closePath(); g.fill();
      g.beginPath(); g.arc(fx, fy - s * 0.122, s * 0.02, 0, 6.283); g.fill();
      if (brazo) { g.strokeStyle = col; g.lineWidth = Math.max(0.6, s * 0.014); g.lineCap = 'round'; g.beginPath(); g.moveTo(fx + brazo * s * 0.02, fy - s * 0.09); g.lineTo(fx + brazo * s * 0.06, fy - s * 0.15); g.stroke(); }
    };
    // las aletas que se abren hacia abajo, con las figuras de bronce
    for (const s of [-1, 1]) {
      g.fillStyle = s > 0 ? oscuro(hormigon, 0.14) : hormigon; g.beginPath();
      g.moveTo(x + s * h * 0.035, pT - h * 0.26); g.quadraticCurveTo(x + s * h * 0.06, pT - h * 0.05, x + s * h * 0.15, pT); g.lineTo(x + s * h * 0.035, pT); g.closePath(); g.fill();
      fig(x + s * h * 0.105, pT, h * 0.85, bronce, s);
    }
    // las dos losas que se afinan hacia arriba, el mástil del medio y la plataforma con sus dos estatuas
    const lT = pT - h * 0.62, plat = pT - h * 0.36;
    for (const s of [-1, 1]) {
      g.fillStyle = s > 0 ? oscuro(hormigon, 0.12) : hormigon; g.beginPath();
      g.moveTo(x + s * h * 0.018, pT); g.lineTo(x + s * h * 0.075, pT); g.lineTo(x + s * h * 0.04, lT); g.lineTo(x + s * h * 0.018, lT + h * 0.02); g.closePath(); g.fill();
    }
    rect(x - h * 0.006, lT - h * 0.2, Math.max(0.8, h * 0.012), plat - lT + h * 0.2, oscuro(hormigon, 0.2));
    rect(x - h * 0.1, plat, h * 0.2, h * 0.018, hormigon); rect(x - h * 0.1, plat + h * 0.012, h * 0.2, h * 0.006, oscuro(hormigon, 0.2));
    fig(x - h * 0.075, plat, h * 0.95, bronce, -1); fig(x + h * 0.075, plat, h * 0.95, bronce, 1);
    { const top = lT - h * 0.2, col = noche > 0.3 ? '#f2dca0' : mezcla('#7a5a34', T[1], 0.06);   // la figura de la punta, con los brazos abiertos
      fig(x, top, h * 0.85, col);
      g.strokeStyle = col; g.lineWidth = Math.max(0.6, h * 0.012); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - h * 0.05, top - h * 0.11); g.lineTo(x, top - h * 0.075); g.lineTo(x + h * 0.05, top - h * 0.11); g.stroke(); }
    g.restore();
    // la costanera al pie, con sus faroles
    const vereda = mezcla(mezcla('#d9d4ca', T[1], 0.15), NOCHE_HITO, noche * 0.5);
    rect(eW * 0.03, yAgua - h * 0.04, eW * 0.94, h * 0.04 + 2, vereda);
    for (let px = eW * 0.06; px < eW * 0.96; px += h * 0.4) { const yt = yAgua - h * 0.17; rect(px - h * 0.005, yt, Math.max(0.6, h * 0.01), h * 0.13, mezcla('#4d5560', NOCHE_HITO, noche * 0.4)); if (noche > 0.3) halo(g, px, yt, h * 0.12, 0.5 * noche, '255,220,150'); }
  }

  // --- Itauguá, la Capital del Ñandutí: la calle del centro con su techo de ñandutíes gigantes colgados en racimo, uno grande en el medio
  // y los de alrededor, la guirnalda de lamparitas, la fila de paraguas de colores más allá, el árbol grande y, a los costados, los
  // comercios de corredor; algún auto estacionado ---
  function nanduti(g, cx, cy, r, noche, giro = 0, fondo = 0.85) {    // la tela de araña bordada: fondo blanco, anillos de colores, rayos y la flor del centro
    const C = ['#e9437a', '#f2b632', '#3fae6a', '#2e7fd1', '#e5543a', '#9b59b6'].map(c => mezcla(c, NOCHE_HITO, noche * 0.35)), hilo = mezcla('#fbf6ea', NOCHE_HITO, noche * 0.3);
    g.fillStyle = hilo; g.globalAlpha = fondo; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill(); g.globalAlpha = 1;
    for (let k = 4; k >= 1; k--) {
      g.fillStyle = C[(k + Math.round(giro * 10)) % C.length]; g.beginPath();
      for (let j = 0; j < 16; j++) { const a = giro + j * Math.PI / 8, rr = r * k / 4.3, pa = r * 0.11 * k / 4; g.moveTo(cx + Math.cos(a) * (rr - pa * 2), cy + Math.sin(a) * (rr - pa * 2)); g.arc(cx + Math.cos(a) * rr * 0.92, cy + Math.sin(a) * rr * 0.92, pa, 0, 6.283); }
      g.fill();
    }
    g.strokeStyle = oscuro(hilo, 0.15); g.lineWidth = Math.max(0.4, r * 0.03); g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
    g.strokeStyle = hilo; g.lineWidth = Math.max(0.3, r * 0.02); g.beginPath();
    for (let j = 0; j < 16; j++) { const a = giro + j * Math.PI / 8; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    g.stroke();
    g.fillStyle = C[0]; g.beginPath(); g.arc(cx, cy, r * 0.12, 0, 6.283); g.fill();
  }
  function itauguaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, h = tamHito(), x = eW * 0.43, yS = eH * 0.72, y0 = yS - h * 1.95;
    hitoPre('itaugua', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarItaugua(g, x, yS, h, noche, kNb, T, yAgua));
  }
  function armarItaugua(g, x, yS, h, noche, kNb, T, yAgua) {
    // los comercios de los dos costados, con su corredor
    g.fillStyle = oscuro(T[1], 0.05); g.fillRect(eW * 0.02, yS - h * 0.03, eW * 0.96, yAgua + 2 - yS + h * 0.03);
    casasColoniales(g, eW * 0.03, eW * 0.97, yS, h * 1.15, noche, kNb, T, 23, ['#f2ece0', '#a8402e', '#e9d29a', '#dfe4e2', '#c96a4a'], [x - h * 0.55, x + h * 0.55]);
    // el árbol grande del medio de la calle: el tronco que se abre en ramas y la copa
    const tronco = mezcla(mezcla('#7a6650', T[1], 0.1), NOCHE_HITO, noche * 0.35);
    g.strokeStyle = tronco; g.lineCap = 'round'; g.lineWidth = Math.max(1, h * 0.05); g.beginPath(); g.moveTo(x + h * 0.12, yS); g.quadraticCurveTo(x + h * 0.02, yS - h * 0.25, x + h * 0.05, yS - h * 0.45); g.stroke();
    g.lineWidth = Math.max(0.7, h * 0.025); g.beginPath(); g.moveTo(x + h * 0.05, yS - h * 0.42); g.lineTo(x - h * 0.15, yS - h * 0.62); g.moveTo(x + h * 0.05, yS - h * 0.42); g.lineTo(x + h * 0.25, yS - h * 0.6); g.stroke();
    copasPerfil(g, x - h * 0.4, x + h * 0.5, px => yS - h * (0.85 - 0.5 * ((px - x - h * 0.05) / (h * 0.45)) ** 2), h, T, 79, yS - h * 0.42, 6);
    // la fila de paraguas de colores colgados, más allá, que se achican a lo lejos
    { const P = ['#2e86de', '#f1c40f', '#e84393', '#27ae60', '#e74c3c', '#ffffff', '#9b59b6', '#16a085'];
      for (let k = 9; k >= 0; k--) { const s = 1 - k * 0.055, px = x - h * 0.42 + k * h * 0.095, py = yS - h * (0.33 + (k % 2) * 0.025), r = h * 0.075 * s;
        g.fillStyle = mezcla(P[k % P.length], NOCHE_HITO, noche * 0.35); g.beginPath(); g.ellipse(px, py, r, r * 0.45, 0, Math.PI, 0); g.fill();
        g.strokeStyle = oscuro(P[k % P.length], 0.25); g.lineWidth = Math.max(0.3, h * 0.003); g.beginPath(); g.moveTo(px, py - r * 0.45); g.lineTo(px, py + r * 0.15); g.stroke(); } }
    // los postes y los cables que sostienen el racimo
    const poste = mezcla('#8f8a80', NOCHE_HITO, noche * 0.4), cy = yS - h * 1.0;
    g.fillStyle = poste; for (const px of [x - h * 1.25, x + h * 1.25]) g.fillRect(px - h * 0.012, cy - h * 0.15, h * 0.024, yS - cy + h * 0.15);
    g.strokeStyle = mezcla('#55524c', NOCHE_HITO, noche * 0.3); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath();
    g.moveTo(x - h * 1.25, cy - h * 0.14); g.quadraticCurveTo(x, cy - h * 0.02, x + h * 1.25, cy - h * 0.14);
    g.moveTo(x - h * 1.25, yS - h * 0.55); g.quadraticCurveTo(x, yS - h * 0.45, x + h * 1.25, yS - h * 0.55); g.stroke();
    // la guirnalda de lamparitas
    for (let k = 1; k < 16; k++) { const u = k / 16, px = x - h * 1.25 + u * h * 2.5, py = yS - h * 0.55 + Math.sin(u * Math.PI) * h * 0.07;
      g.fillStyle = noche > 0.3 ? '#fff0c0' : mezcla('#f4f1e6', T[1], 0.1); g.beginPath(); g.arc(px, py + h * 0.012, Math.max(0.6, h * 0.008), 0, 6.283); g.fill();
      if (noche > 0.3) halo(g, px, py + h * 0.012, h * 0.06, 0.55 * noche); }
    // el racimo de ñandutíes: el grande del medio y dos vueltas de chicos alrededor
    { const R = semilla(83);
      const anillo = (n, rx, ry, r, a0) => { for (let k = 0; k < n; k++) { const a = a0 + k * 6.283 / n; nanduti(g, x + Math.cos(a) * rx, cy + Math.sin(a) * ry, r * (0.9 + R() * 0.2), noche, R()); } };
      anillo(18, h * 0.82, h * 0.27, h * 0.085, 0.15); anillo(11, h * 0.5, h * 0.17, h * 0.09, 0.4);
      nanduti(g, x, cy, h * 0.18, noche, 0.2, 0.92);
      if (noche > 0.3) halo(g, x, cy, h * 0.9, 0.18 * noche); }
    // la calle y un par de autos estacionados
    g.fillStyle = mezcla(mezcla('#8a8378', T[1], 0.12), NOCHE_HITO, noche * 0.4); g.fillRect(x - h * 0.55, yS - h * 0.005, h * 1.1, h * 0.05);
    for (const [u, col] of [[-0.42, '#f3f3f0'], [0.4, '#c9ccd0']]) { const cx = x + u * h, c = lejosHito(col, noche, kNb, T, 0.12);
      g.fillStyle = c; g.fillRect(cx - h * 0.08, yS - h * 0.045, h * 0.16, h * 0.035); g.fillRect(cx - h * 0.05, yS - h * 0.07, h * 0.1, h * 0.03);
      g.fillStyle = mezcla('#3a4652', NOCHE_HITO, noche * 0.3); g.fillRect(cx - h * 0.04, yS - h * 0.065, h * 0.08, h * 0.018);
      g.fillStyle = '#222'; for (const k of [-1, 1]) { g.beginPath(); g.arc(cx + k * h * 0.05, yS - h * 0.008, h * 0.015, 0, 6.283); g.fill(); } }
  }
  // ===== Ciudades más pobladas, lote 2 =====
  // copas de monte sobre un perfil (cerros): tres tonos, como el resto del paisaje
  function copasPerfil(g, x1, x2, perfil, h, T, n, yMax, filas = 6, libre = () => false) {
    const R = semilla(n), copas = [];
    for (let px = x1; px <= x2; px += h * 0.045) { const top = perfil(px); if (!isFinite(top)) continue; for (let j = 0; j < filas; j++) { const py = top + h * (0.03 + j * 0.065 + R() * 0.03); if (py < yMax && !libre(px, py) && R() > 0.12) copas.push([px, py, h * (0.03 + R() * 0.025)]); } }
    for (const [col, dx, dy, k] of [[oscuro(T[1], 0.28), 0.15, 0.2, 1], [oscuro(T[1], 0.1), 0, 0, 0.9], [claro(T[1], 0.07), -0.3, -0.35, 0.45]]) { g.fillStyle = col; g.beginPath(); for (const [px, py, r] of copas) { g.moveTo(px + dx * r + r * k, py + dy * r); g.arc(px + dx * r, py + dy * r, r * k, 0, 6.283); } g.fill(); }
  }

  // --- Hernandarias: la represa de Itaipú vista desde el mirador central: el muro de contrafuertes, los tubos de presión que bajan a la
  // casa de máquinas y, a la izquierda, el vertedero con sus canales. Los viernes y sábados de noche, la Iluminación Monumental ---
  let eItaipu = { t: 0, si: false };
  function itaipuEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, h = tamHito(), yC = eH * 0.565, y0 = yC - h * 0.25;
    if (Date.now() - eItaipu.t > 30000) { let d = ''; try { d = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Asuncion', weekday: 'short' }).format(new Date()); } catch (_) {} eItaipu = { t: Date.now(), si: d === 'Fri' || d === 'Sat' }; }
    const luz = eItaipu.si && noche > 0.3;
    hitoPre(luz ? 'itaipu-luz' : 'itaipu', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarItaipu(g, yC, h, noche, kNb, T, yAgua, luz));
  }
  function armarItaipu(g, yC, h, noche, kNb, T, yAgua, luz) {
    const { rect } = herrHito(g, h), xa = eW * 0.04, xm = eW * 0.2, xb = eW * 0.74, yP = yAgua - h * 0.02;
    const hormigon = mezcla(mezcla(mezcla('#d3d0c8', T[1], 0.12), NOCHE_HITO, noche * (luz ? 0.12 : 0.55)), '#cfd6da', kNb * 0.4), somb = oscuro(hormigon, 0.26), tubo = mezcla(oscuro(hormigon, 0.42), '#56606c', 0.35);
    const H0 = yP - yC, alto = px => H0 * (1 - 0.4 * Math.max(0, px - xm) / (xb - xm)), cresta = px => yP - alto(px);   // se aleja hacia la derecha
    // la orilla y el monte a los costados
    g.fillStyle = oscuro(T[1], 0.08); g.beginPath(); g.moveTo(eW * 0.02, yAgua + 2); g.lineTo(eW * 0.02, yP - h * 0.1); g.lineTo(xb, cresta(xb) + h * 0.05); g.lineTo(eW * 0.98, cresta(xb) + h * 0.08); g.lineTo(eW * 0.98, yAgua + 2); g.closePath(); g.fill();
    copasPerfil(g, xb - h * 0.05, eW * 0.98, px => cresta(xb) + h * 0.02 + (px - xb) * 0.03, h, T, 13, yAgua, 5);
    // el muro: cada bloque de contrafuerte con su cara y su sombra, el tubo de presión y la toma arriba
    const nB = 10;
    for (let k = 0; k < nB; k++) {
      const p1 = xm + (xb - xm) * k / nB, p2 = xm + (xb - xm) * (k + 1) / nB, bw = p2 - p1;
      const gr = g.createLinearGradient(0, cresta(p1), 0, yP); gr.addColorStop(0, claro(hormigon, 0.08)); gr.addColorStop(1, oscuro(hormigon, 0.1));
      g.fillStyle = gr; g.beginPath(); g.moveTo(p1, cresta(p1)); g.lineTo(p2, cresta(p2)); g.lineTo(p2, yP); g.lineTo(p1, yP); g.closePath(); g.fill();
      g.fillStyle = somb; g.beginPath(); g.moveTo(p1, cresta(p1)); g.lineTo(p1 + bw * 0.2, cresta(p1 + bw * 0.2)); g.lineTo(p1 + bw * 0.3, yP); g.lineTo(p1, yP); g.closePath(); g.fill();
      g.fillStyle = oscuro(somb, 0.12); g.fillRect(p1, cresta(p1), Math.max(0.6, bw * 0.04), yP - cresta(p1));                     // la junta entre bloques
      g.fillStyle = claro(hormigon, 0.16); g.beginPath(); g.moveTo(p1 + bw * 0.2, cresta(p1 + bw * 0.2)); g.lineTo(p1 + bw * 0.25, cresta(p1 + bw * 0.25)); g.lineTo(p1 + bw * 0.35, yP); g.lineTo(p1 + bw * 0.3, yP); g.closePath(); g.fill();   // la arista con luz
      const tx = p1 + bw * 0.64, top = cresta(tx) + alto(tx) * 0.1, bot = yP - alto(tx) * 0.2, tw = bw * 0.34;
      // el tubo de presión: redondo (luz a la izquierda, sombra a la derecha) con sus anillos de refuerzo
      const gt = g.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0); gt.addColorStop(0, claro(tubo, 0.35)); gt.addColorStop(0.35, claro(tubo, 0.12)); gt.addColorStop(1, oscuro(tubo, 0.3));
      g.fillStyle = gt; g.beginPath(); g.moveTo(tx - tw / 2, top); g.lineTo(tx + tw / 2, top); g.lineTo(tx + tw / 2 + bw * 0.08, bot); g.lineTo(tx - tw / 2 + bw * 0.08, bot); g.closePath(); g.fill();
      g.strokeStyle = oscuro(tubo, 0.25); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();
      for (let v = 0.12; v < 1; v += 0.14) { const yy = top + (bot - top) * v, dx = bw * 0.08 * v; g.moveTo(tx - tw / 2 + dx, yy); g.quadraticCurveTo(tx + dx, yy + tw * 0.12, tx + tw / 2 + dx, yy); }
      g.stroke();
      rect(tx - tw * 0.7, top - alto(tx) * 0.04, tw * 1.4, alto(tx) * 0.05, oscuro(hormigon, 0.1));
      rect(tx - tw * 0.7, top - alto(tx) * 0.04, tw * 1.4, Math.max(0.5, alto(tx) * 0.012), claro(hormigon, 0.12));
    }
    g.fillStyle = claro(hormigon, 0.1); g.beginPath(); g.moveTo(xm - h * 0.02, cresta(xm) - h * 0.04); g.lineTo(xb + h * 0.02, cresta(xb) - h * 0.025); g.lineTo(xb + h * 0.02, cresta(xb)); g.lineTo(xm - h * 0.02, cresta(xm)); g.closePath(); g.fill();   // el coronamiento
    // la casa de máquinas al pie, con sus ventanales
    g.fillStyle = oscuro(hormigon, 0.06); g.beginPath(); g.moveTo(xm, yP - h * 0.14); g.lineTo(xb, yP - h * 0.09); g.lineTo(xb, yP); g.lineTo(xm, yP); g.closePath(); g.fill();
    g.fillStyle = claro(hormigon, 0.14); g.beginPath(); g.moveTo(xm, yP - h * 0.155); g.lineTo(xb, yP - h * 0.1); g.lineTo(xb, yP - h * 0.09); g.lineTo(xm, yP - h * 0.14); g.closePath(); g.fill();   // la cornisa del techo
    g.fillStyle = oscuro(hormigon, 0.2); g.beginPath(); g.moveTo(xm, yP - h * 0.03); g.lineTo(xb, yP - h * 0.025); g.lineTo(xb, yP); g.lineTo(xm, yP); g.closePath(); g.fill();   // el zócalo, mojado
    g.fillStyle = noche > 0.3 ? luzHito(noche, 0.9) : mezcla('#3c4a60', hormigon, 0.3);
    for (let px = xm + h * 0.03; px < xb - h * 0.04; px += h * 0.07) { const u = (px - xm) / (xb - xm); g.fillRect(px, yP - h * (0.105 - 0.035 * u), h * 0.04 * (1 - u * 0.3), h * 0.05 * (1 - u * 0.4)); }
    // el vertedero a la izquierda: la rampa con sus canales, que se curva al final en el salto de esquí
    g.fillStyle = oscuro(hormigon, 0.04); g.beginPath(); g.moveTo(xa, cresta(xm) + h * 0.04); g.lineTo(xm, cresta(xm)); g.lineTo(xm, yP - h * 0.02); g.quadraticCurveTo(xa + (xm - xa) * 0.4, yP + h * 0.01, xa + (xm - xa) * 0.12, yP - h * 0.1); g.lineTo(xa, yP - h * 0.06); g.closePath(); g.fill();
    {                                                               // los tres canales: el piso claro que baja y se curva, entre los muros
      const muroV = (u, v) => { const px = xa + (xm - xa) * (0.08 + u * 0.9), p0 = [px, cresta(xm) + h * 0.03], p1 = [px, yP - h * 0.06], p2 = [px - (xm - xa) * 0.18 * (1 - u), yP - h * 0.05]; return [0, 1].map(i => (1 - v) * (1 - v) * p0[i] + 2 * (1 - v) * v * p1[i] + v * v * p2[i]); };
      for (let k = 0; k < 3; k++) {
        const gr = g.createLinearGradient(0, cresta(xm), 0, yP); gr.addColorStop(0, claro(hormigon, 0.18)); gr.addColorStop(0.7, hormigon); gr.addColorStop(1, oscuro(hormigon, 0.15));
        g.fillStyle = gr; g.beginPath();
        for (let i = 0; i <= 12; i++) { const [px, py] = muroV(k / 3, i / 12); i ? g.lineTo(px, py) : g.moveTo(px, py); }
        for (let i = 12; i >= 0; i--) { const [px, py] = muroV((k + 1) / 3, i / 12); g.lineTo(px, py); }
        g.closePath(); g.fill();
        g.strokeStyle = oscuro(hormigon, 0.12); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();   // las juntas del piso
        for (let i = 1; i < 6; i++) { const v = i / 6, [a1, b1] = muroV(k / 3, v), [a2, b2] = muroV((k + 1) / 3, v); g.moveTo(a1, b1); g.lineTo(a2, b2); }
        g.stroke();
      }
      g.strokeStyle = somb; g.lineWidth = Math.max(0.7, h * 0.02); g.beginPath();
      for (let k = 0; k <= 3; k++) { for (let i = 0; i <= 12; i++) { const [px, py] = muroV(k / 3, i / 12); i ? g.lineTo(px, py) : g.moveTo(px, py); } }
      g.stroke();
    }
    rect(xa, cresta(xm) - h * 0.02, xm - xa, h * 0.05, claro(hormigon, 0.05));
    g.fillStyle = somb; for (let k = 0; k < 14; k++) g.fillRect(xa + h * 0.01 + k * (xm - xa) / 14, cresta(xm) - h * 0.005, (xm - xa) / 14 * 0.6, h * 0.025);   // las compuertas
    // las luces: faroles del coronamiento; viernes y sábado, la Iluminación Monumental
    if (noche > 0.3) for (let px = xa + h * 0.05; px < xb; px += h * 0.22) halo(g, px, cresta(Math.max(px, xm)) - h * 0.04, h * 0.07, 0.5 * noche, '255,230,170');
    if (luz) {
      for (let k = 0; k < nB; k += 2) { const px = xm + (xb - xm) * (k + 1) / nB; halo(g, px, yP - alto(px) * 0.45, alto(px) * 0.75, 0.22, '255,244,220'); }
      halo(g, xa + (xm - xa) * 0.5, yP - h * 0.15, (xm - xa) * 0.9, 0.22, '200,225,255');
    }
  }

  // --- Presidente Franco: los Saltos del Monday (dibujados a partir de fotos): el río color café con leche que llega entre la selva y
  // se tira en tres caídas por el cañón de basalto, con los islotes de roca y musgo entre ellas y en la olla de abajo, la bruma y,
  // pegada a la pared de la derecha, la torre de hierro del ascensor con su cartel y la escalera; arriba, el mirador ---
  const geoMonday = () => { const h = tamHito(); return { h, yT: eH * 0.55, xa: eW * 0.12, xb: eW * 0.54, caidas: [[0.2, 0.07], [0.325, 0.058], [0.445, 0.062]] }; };
  const bordeMonday = (G, px) => { const u = (px - (G.xa + G.xb) / 2) / ((G.xb - G.xa) / 2); return G.yT - G.h * 0.12 * Math.max(0, 1 - u * u) + Math.sin(px * 0.31) * G.h * 0.01; };   // la herradura: el fondo se ve más alto
  function mondayEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoMonday(), y0 = G.yT - G.h * 0.75;
    hitoPre('monday', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarMonday(g, G, noche, kNb, T, yAgua));
    const { h, caidas } = G;                                         // el agua que cae, y la bruma de abajo
    ex.fillStyle = `rgba(255,250,238,${0.6 - noche * 0.3})`;
    for (const [c, a] of caidas) {
      const x1 = eW * (c - a / 2), x2 = eW * (c + a / 2), y1 = bordeMonday(G, (x1 + x2) / 2);
      for (let k = 0; k < 10; k++) { const v0 = (k + 0.5) / 10, v = anim ? ((t / 600 + k * 0.29) % 1) : (k * 0.37) % 1, px = x1 + (x2 - x1) * v0 + (v0 - 0.5) * v * h * 0.08; ex.fillRect(px - h * 0.006, y1 + h * 0.02 + v * (yAgua - y1 - h * 0.05), Math.max(0.6, h * 0.012), h * 0.05); }
      const b = anim ? 0.85 + 0.15 * Math.sin(t / 800 + c * 9) : 1;
      halo(ex, (x1 + x2) / 2, yAgua - h * 0.04, (x2 - x1) * 0.9 * b, 0.5 - noche * 0.22, '255,255,255');
    }
  }
  function armarMonday(g, G, noche, kNb, T, yAgua) {
    const { h, yT, xa, xb, caidas } = G, { rect } = herrHito(g, h), borde = px => bordeMonday(G, px), blancoN = mezcla('#ffffff', NOCHE_HITO, noche * 0.45);
    const roca = mezcla(mezcla('#5e5048', T[1], 0.15), NOCHE_HITO, noche * 0.5), agua = mezcla(mezcla('#f1ebdf', T[1], 0.05), NOCHE_HITO, noche * 0.5), azul = mezcla(mezcla('#a88a66', T[1], 0.08), NOCHE_HITO, noche * 0.5);   // el agua viene barrosa: color café con leche
    // la selva de los dos lados y arriba del cañón
    const L1 = xa - h * 1.1, L2 = xb + h * 1.1, suelo = px => px < xa ? yT + (yAgua - yT) * ((xa - px) / (xa - L1)) ** 2 : px > xb ? yT + (yAgua - yT) * ((px - xb) / (L2 - xb)) ** 2 : borde(px);
    g.fillStyle = oscuro(T[1], 0.08); g.beginPath(); g.moveTo(L1, yAgua + 2); for (let px = L1; px <= L2; px += 3) g.lineTo(px, suelo(px) - h * 0.02); g.lineTo(L2, yAgua + 2); g.closePath(); g.fill();   // la meseta, que baja curva a los costados
    copasPerfil(g, L1 + h * 0.2, L2 - h * 0.2, px => suelo(px) - h * (0.07 + 0.05 * Math.sin(px / h * 2.3) ** 2), h, T, 19, yAgua - h * 0.02, 4);
    { const xm = (xa + xb) / 2, ancho = (xb - xa) * 0.42, sup = px => borde(px) - h * (0.02 + 0.06 * Math.max(0, 1 - ((px - xm) / ancho) ** 2));   // el río que llega, ancho y barroso
      g.fillStyle = azul; g.beginPath(); for (let px = xa + h * 0.05; px <= xb - h * 0.05; px += h * 0.03) g.lineTo(px, borde(px) + h * 0.004); for (let px = xb - h * 0.05; px >= xa + h * 0.05; px -= h * 0.03) g.lineTo(px, sup(px)); g.closePath(); g.fill();
      const R0 = semilla(11); g.fillStyle = mezcla(blancoN, azul, 0.2); for (let k = 0; k < 30; k++) { const px = xm + (R0() - 0.5) * ancho * 2, py = borde(px) - R0() * (borde(px) - sup(px)); if (py > sup(px)) g.fillRect(px, py, h * (0.02 + R0() * 0.04), Math.max(0.5, h * 0.006)); } }   // los rápidos
    // la pared de basalto: los costados bajan en salientes irregulares hasta el agua
    const lado = (x0, s) => { const pts = []; for (let k = 0; k <= 6; k++) { const v = k / 6; pts.push([x0 - s * (v * h * 0.3 + (k % 2) * h * 0.05), borde(x0) + (yAgua + 2 - borde(x0)) * v]); } return pts; };
    const izq = lado(xa, 1), der = lado(xb, -1);
    g.fillStyle = roca; g.beginPath(); izq.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py));
    for (let px = xa; px <= xb; px += h * 0.05) g.lineTo(px, borde(px)); der.forEach(([px, py]) => g.lineTo(px, py)); g.lineTo(der[6][0], yAgua + 2); g.lineTo(izq[6][0], yAgua + 2); g.closePath(); g.fill();
    const R = semilla(7);
    g.strokeStyle = oscuro(roca, 0.16); g.lineWidth = Math.max(0.5, h * 0.01); g.beginPath(); for (let px = xa + h * 0.04; px < xb; px += h * 0.07) { g.moveTo(px, borde(px) + h * 0.02); g.lineTo(px + h * 0.01, yAgua); } g.stroke();   // las columnas de basalto
    g.fillStyle = oscuro(roca, 0.28); for (let k = 0; k < 26; k++) { const px = xa - h * 0.1 + R() * (xb - xa + h * 0.2), py = borde(px) + h * 0.03 + R() * (yAgua - borde(px) - h * 0.05); g.fillRect(px, py, h * (0.05 + R() * 0.1), Math.max(0.6, h * 0.012)); }   // los estratos
    g.fillStyle = claro(roca, 0.14); for (let k = 0; k < 14; k++) { const px = xa + R() * (xb - xa), py = borde(px) + R() * (yAgua - borde(px)); g.fillRect(px, py - h * 0.01, h * (0.03 + R() * 0.05), Math.max(0.5, h * 0.008)); }
    { const tc = mezcla(mezcla('#a4472c', T[1], 0.15), NOCHE_HITO, noche * 0.5);       // la tierra colorada bajo la selva, en el borde del cañón
      g.fillStyle = tc; g.beginPath(); izq.slice(0, 2).forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py));
      for (let px = xa; px <= xb; px += h * 0.04) g.lineTo(px, borde(px) + h * (0.035 + 0.012 * Math.sin(px * 0.7)));
      der.slice(0, 2).reverse().forEach(([px, py]) => g.lineTo(px, py)); for (let px = xb; px >= xa; px -= h * 0.04) g.lineTo(px, borde(px) - h * 0.005); g.closePath(); g.fill();
      g.fillStyle = oscuro(tc, 0.25); for (let px = xa; px < xb; px += h * 0.09) g.fillRect(px, borde(px) + h * 0.03, h * 0.012, h * (0.02 + 0.02 * Math.abs(Math.sin(px)))); }   // chorreaduras de tierra
    // las tres caídas: cortinas que se abren al caer, con bordes irregulares y franjas de espuma
    for (const [c, a] of caidas) {
      const x1 = eW * (c - a / 2), x2 = eW * (c + a / 2), y1 = borde((x1 + x2) / 2), alto = yAgua + 2 - y1;
      const gr = g.createLinearGradient(0, y1, 0, yAgua); gr.addColorStop(0, azul); gr.addColorStop(0.25, agua); gr.addColorStop(1, mezcla(blancoN, agua, 0.3));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x1, y1);
      for (let k = 1; k <= 8; k++) { const v = k / 8; g.lineTo(x1 - v * h * 0.1 + Math.sin(k * 2.1 + c * 7) * h * 0.025, y1 + alto * v); }
      for (let k = 8; k >= 0; k--) { const v = k / 8; g.lineTo(x2 + v * h * 0.1 + Math.sin(k * 1.7 + c * 5) * h * 0.025, y1 + alto * v); }
      g.closePath(); g.fill();
      g.fillStyle = mezcla(blancoN, agua, 0.35); for (let px = x1 + h * 0.012; px < x2; px += h * 0.028) g.fillRect(px, y1 + h * 0.01, Math.max(0.5, h * 0.008), alto * (0.55 + 0.4 * Math.abs(Math.sin(px))));
      g.fillStyle = mezcla(azul, '#6b5a48', 0.25); g.globalAlpha = 0.45; for (let px = x1 + h * 0.026; px < x2 - h * 0.01; px += h * 0.05) g.fillRect(px, y1 + alto * 0.08, Math.max(0.5, h * 0.01), alto * (0.25 + 0.3 * Math.abs(Math.cos(px * 1.3)))); g.globalAlpha = 1;
      { const gc = g.createLinearGradient(x1, 0, x2, 0); gc.addColorStop(0, 'rgba(255,255,255,0)'); gc.addColorStop(0.5, `rgba(255,255,255,${0.45 - noche * 0.2})`); gc.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gc; g.fillRect(x1, y1 + alto * 0.2, x2 - x1, alto * 0.8); }
      { const R2 = semilla(Math.round(c * 100)), esp = mezcla(blancoN, agua, 0.15);                // la espuma que hierve al pie
        g.fillStyle = esp; g.beginPath(); for (let k = 0; k < 9; k++) { const px = x1 - h * 0.08 + R2() * (x2 - x1 + h * 0.16), py = yAgua - h * (0.01 + R2() * 0.04), r = h * (0.025 + R2() * 0.03); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); } g.fill(); }
      g.fillStyle = azul; g.beginPath(); g.ellipse((x1 + x2) / 2, y1, (x2 - x1) * 0.62, h * 0.018, 0, 0, 6.283); g.fill();   // el labio del río arriba
    }
    // los islotes de roca con musgo: en el borde entre las caídas, colgando por la pared, y los bloques de la olla de abajo
    { const musgo = mezcla(mezcla('#3f7a3a', T[1], 0.2), NOCHE_HITO, noche * 0.45), musgoC = claro(musgo, 0.15), C = caidas.map(([c, a]) => [eW * (c - a / 2), eW * (c + a / 2)]);
      for (let i = 0; i + 1 < C.length; i++) {
        const a = C[i][1], b = C[i + 1][0], m = (a + b) / 2, y1 = borde(m);
        const Rm = semilla(31 + i);                                                  // el musgo en manchas, más tupido arriba
        for (const [col, n] of [[oscuro(musgo, 0.15), 26], [musgo, 20], [musgoC, 10]]) { g.fillStyle = col; g.beginPath(); for (let k = 0; k < n; k++) { const v = Rm() ** 1.6, px = a + h * 0.01 + Rm() * (b - a - h * 0.02), py = y1 + h * 0.01 + v * (yAgua - y1) * 0.7, r = h * (0.012 + Rm() * 0.02) * (1 - v * 0.5); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); } g.fill(); }
        g.fillStyle = musgoC; g.beginPath(); g.ellipse(m, y1 - h * 0.012, (b - a) * 0.5, h * 0.03, 0, 0, 6.283); g.fill();
      }
      g.fillStyle = mezcla(azul, '#b8a080', 0.4); g.fillRect(xa - h * 0.2, yAgua - h * 0.035, xb - xa + h * 0.4, h * 0.035 + 2);   // la olla, barrosa
      for (const [u, bw, bh] of [[0.3, 0.12, 0.05], [0.62, 0.15, 0.06], [0.86, 0.08, 0.035]]) {
        const bx = xa + (xb - xa) * u, by = yAgua - h * 0.01;
        g.fillStyle = oscuro(roca, 0.1); g.fillRect(bx - bw * h / 2, by - bh * h * 0.6, bw * h, bh * h * 0.6 + 2);
        g.fillStyle = musgo; g.beginPath(); g.ellipse(bx, by - bh * h * 0.6, bw * h * 0.55, bh * h * 0.5, 0, Math.PI, 0); g.fill();
        g.fillStyle = musgoC; g.beginPath(); g.ellipse(bx - bw * h * 0.1, by - bh * h * 0.75, bw * h * 0.3, bh * h * 0.25, 0, 0, 6.283); g.fill();
      } }
    { const gr = g.createLinearGradient(0, yAgua - h * 0.2, 0, yAgua); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${0.5 - noche * 0.25})`); g.fillStyle = gr; g.fillRect(xa - h * 0.3, yAgua - h * 0.2, xb - xa + h * 0.6, h * 0.2 + 2); }   // la bruma al pie
    // matas que cuelgan de las salientes entre los saltos
    g.fillStyle = oscuro(T[1], 0.12); g.beginPath(); for (let k = 0; k < 14; k++) { const px = xa + R() * (xb - xa), py = borde(px) + h * (0.03 + R() * 0.25); if (caidas.some(([c, a]) => Math.abs(px - eW * c) < eW * a * 0.7)) continue; const r = h * (0.02 + R() * 0.02); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); } g.fill();
    // la torre del ascensor, de hierro color óxido, pegada a la pared de la derecha: el reticulado, la cabina de arriba con su cartel y
    // su techito, y la escalera de servicio en zigzag a su lado; arriba, en la selva, el mirador blanco
    { const mx = der[0][0] + h * 0.13, tw = h * 0.1, y1 = borde(xb) - h * 0.16, oxido = mezcla(mezcla('#8a6440', T[1], 0.08), NOCHE_HITO, noche * 0.4), osc = oscuro(oxido, 0.3);
      rect(mx - tw / 2, y1, tw, yAgua - y1, oscuro(roca, 0.15));
      rect(mx - tw / 2, y1, h * 0.014, yAgua - y1, oxido); rect(mx + tw / 2 - h * 0.014, y1, h * 0.014, yAgua - y1, oxido); rect(mx - h * 0.006, y1, h * 0.012, yAgua - y1, osc);
      g.strokeStyle = oxido; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath();
      for (let yy = y1 + h * 0.1; yy < yAgua - h * 0.02; yy += h * 0.06) { g.moveTo(mx - tw / 2, yy); g.lineTo(mx + tw / 2, yy); g.moveTo(mx - tw / 2, yy); g.lineTo(mx + tw / 2, yy + h * 0.06); } g.stroke();
      rect(mx - tw * 0.6, y1, tw * 1.2, h * 0.1, oxido); rect(mx - tw * 0.5, y1 + h * 0.025, tw, h * 0.03, mezcla('#e8dcc0', NOCHE_HITO, noche * 0.35));   // la cabina y el cartel
      g.fillStyle = osc; for (let k = 0; k < 5; k++) g.fillRect(mx - tw * 0.4 + k * tw * 0.17, y1 + h * 0.035, tw * 0.12, h * 0.01);
      g.fillStyle = mezcla(mezcla('#b59a70', T[1], 0.1), NOCHE_HITO, noche * 0.4); g.beginPath(); g.moveTo(mx - tw * 0.7, y1 - h * 0.012); g.lineTo(mx + tw * 1.3, y1 - h * 0.025); g.lineTo(mx + tw * 1.3, y1 - h * 0.005); g.lineTo(mx - tw * 0.7, y1 + h * 0.008); g.closePath(); g.fill();   // el techito
      g.strokeStyle = osc; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); g.moveTo(mx + tw / 2, y1 + h * 0.12);   // la escalera en zigzag
      for (let yy = y1 + h * 0.12, k = 0; yy < yAgua - h * 0.06; yy += h * 0.07, k++) g.lineTo(mx + tw / 2 + (k % 2 ? 0 : h * 0.06), yy + h * 0.07);
      g.stroke();
      const vx = mx + h * 0.42, vy = borde(xb) - h * 0.13, bl = mezcla('#f0f0ec', NOCHE_HITO, noche * 0.4);   // el mirador blanco entre los árboles
      g.fillStyle = bl; g.fillRect(vx - h * 0.16, vy - h * 0.09, h * 0.32, Math.max(0.6, h * 0.012)); for (let k = 0; k <= 4; k++) g.fillRect(vx - h * 0.16 + k * h * 0.08 - h * 0.004, vy - h * 0.09, Math.max(0.6, h * 0.008), h * 0.09);
      g.fillRect(vx - h * 0.16, vy - h * 0.045, h * 0.32, Math.max(0.5, h * 0.006));
      if (noche > 0.3) { halo(g, mx, y1 + h * 0.04, h * 0.25, 0.45 * noche); halo(g, vx, vy - h * 0.05, h * 0.25, 0.35 * noche); g.fillStyle = luzHito(noche); g.fillRect(mx - tw * 0.5, y1 + h * 0.06, tw, h * 0.025); }
    }
  }
  // --- Ñemby: el cerro, que fue cantera de basalto desde 1963: del lado que quedó entero, el monte; del otro, los bancos escalonados de
  // la cantera y la laguna que se formó en 2016, cuando se dejó de explotar. Hoy es lugar de paseo y naturaleza ---
  const geoNemby = () => { const h = tamHito(), x = eW * 0.38; return { h, x, cima: eH * 0.54, pie: eH * 0.712, ancho: h * 1.7 }; };
  function nembyEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoNemby(), y0 = G.cima - G.h * 0.3;
    hitoPre('nemby', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarNemby(g, G, noche, kNb, T, yAgua));
  }
  function armarNemby(g, G, noche, kNb, T, yAgua) {
    const { h, x, cima, pie, ancho } = G, corte = x + h * 0.05;
    const perfil = px => { const u = (px - x) / ancho; return Math.abs(u) > 1 ? Infinity : pie - (pie - cima) * (1 - u * u) ** 1.2; };
    const roca = mezcla(mezcla('#6e6862', T[1], 0.12), NOCHE_HITO, noche * 0.5), banco = claro(roca, 0.22), laguna = mezcla(mezcla('#3f9fae', T[1], 0.1), NOCHE_HITO, noche * 0.5);
    // los bancos de la cantera: escalones que bajan desde el corte hasta la laguna, y el borde del otro lado
    const yL = pie - h * 0.06, pasos = 4, xR = x + ancho * 1.15;
    g.fillStyle = roca; g.beginPath(); g.moveTo(corte, perfil(corte));
    for (let k = 1; k <= pasos; k++) { const yy = perfil(corte) + (yL - perfil(corte)) * k / pasos, xx = corte + h * 0.17 * k; g.lineTo(xx - h * 0.17, yy); g.lineTo(xx, yy); }
    g.lineTo(xR - h * 0.25, yL); g.lineTo(xR, pie - h * 0.18); g.lineTo(xR + h * 0.3, pie - h * 0.12); g.lineTo(xR + h * 0.45, yAgua + 2); g.lineTo(corte, yAgua + 2); g.closePath(); g.fill();
    g.fillStyle = banco; for (let k = 1; k <= pasos; k++) { const yy = perfil(corte) + (yL - perfil(corte)) * k / pasos, xx = corte + h * 0.17 * k; g.fillRect(xx - h * 0.17, yy, h * 0.17, Math.max(0.8, h * 0.02)); }
    g.strokeStyle = oscuro(roca, 0.25); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); const R = semilla(3); for (let k = 0; k < 16; k++) { const px = corte + R() * h * 0.6, py = perfil(corte) + R() * (yL - perfil(corte)); g.moveTo(px, py); g.lineTo(px + h * 0.01, py + h * 0.05); } g.stroke();
    // el lado entero del cerro, con su monte, que termina en el corte
    g.fillStyle = oscuro(T[1], 0.06); g.beginPath(); g.moveTo(x - ancho, yAgua + 2); for (let px = x - ancho; px <= corte; px += 3) g.lineTo(px, Math.min(perfil(px), yAgua + 2)); g.lineTo(corte, yAgua + 2); g.closePath(); g.fill();
    g.fillStyle = oscuro(roca, 0.1); g.beginPath(); g.moveTo(corte - h * 0.03, perfil(corte - h * 0.03)); g.lineTo(corte, perfil(corte)); g.lineTo(corte + h * 0.17, perfil(corte) + (yL - perfil(corte)) / pasos); g.lineTo(corte - h * 0.03, perfil(corte) + (yL - perfil(corte)) / pasos); g.closePath(); g.fill();
    copasPerfil(g, x - ancho, corte - h * 0.04, perfil, h, T, 37, yAgua, 7);
    // la orilla de abajo con monte nuevo y un sendero con caminantes
    g.fillStyle = oscuro(T[1], 0.04); g.fillRect(x - ancho, pie + h * 0.04, ancho * 2.4, yAgua - pie);
    g.fillStyle = mezcla(mezcla('#c9b48e', T[1], 0.25), NOCHE_HITO, noche * 0.45); g.fillRect(x - ancho * 0.7, pie + h * 0.02, ancho * 1.9, h * 0.018);
    // la laguna en el fondo de la cantera, con el reflejo del cielo
    g.fillStyle = laguna; g.beginPath(); g.moveTo(corte + h * 0.66, yL); g.lineTo(xR - h * 0.25, yL); g.quadraticCurveTo(xR - h * 0.25, yL + h * 0.1, xR - h * 0.55, yL + h * 0.11); g.lineTo(corte + h * 0.85, yL + h * 0.11); g.quadraticCurveTo(corte + h * 0.7, yL + h * 0.1, corte + h * 0.66, yL); g.closePath(); g.fill();
    g.fillStyle = claro(laguna, 0.25); g.fillRect(corte + h * 0.75, yL + h * 0.02, h * 0.3, Math.max(0.5, h * 0.008)); g.fillRect(corte + h * 0.95, yL + h * 0.045, h * 0.2, Math.max(0.5, h * 0.008));
    for (const [px, c] of [[x - h * 0.3, '#e85d75'], [x + h * 0.6, '#3a7bd5'], [x + h * 0.7, '#f2b632']]) { const col = mezcla(c, NOCHE_HITO, noche * 0.45); g.fillStyle = col; g.fillRect(px - h * 0.01, pie - h * 0.025, h * 0.02, h * 0.045); g.fillStyle = mezcla('#c58f6a', NOCHE_HITO, noche * 0.45); g.beginPath(); g.arc(px, pie - h * 0.035, h * 0.012, 0, 6.283); g.fill(); }
  }

  // --- Limpio: El Peñón, el castillito blanco levantado en 1932 sobre una roca en medio del río: la roca de bloques pardos con su
  // pilar de ladrillo, el cuerpo blanco con dos ventanas en arco y la balaustrada, la torre de la derecha, la escalinata de ladrillo con
  // barandas azules, la torrecita redonda sobre la peña de arriba y el mástil con las dos banderas (va en el agua: después del río) ---
  function limpioEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), w = h * 1.4, base = altColina(x) + eH * 0.03, y0 = base - h * 0.7;
    hitoPre('limpio', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => {
      lomaHito(g, x, base, w, h, yAgua, oscuro(T[1], 0.06));
      copasPerfil(g, x - w * 0.95, x + w * 0.95, px => base - h * (0.12 + 0.1 * Math.sin((px - x) / h * 1.7) ** 2), h, T, 59, yAgua, 4);
    });
  }
  function banderaRoja(px, py, fw, fh, t, anim, noche, kNb, fase) {   // la otra bandera del mástil: roja y blanca
    const ola = u => anim ? Math.sin(u * 2.4 - t / 260 + fase) * fh * 0.12 * u : fh * 0.05 * u;
    [['#d52b1e', 0, 0.5], ['#ffffff', 0.5, 1]].forEach(([col, a, b]) => {
      ex.fillStyle = mezcla(mezcla(col, '#cfd6da', kNb * 0.4), NOCHE_HITO, noche * 0.4); ex.beginPath();
      for (let i = 0; i <= 5; i++) ex.lineTo(px - fw * i / 5, py + fh * a + ola(i / 5));
      for (let i = 5; i >= 0; i--) ex.lineTo(px - fw * i / 5, py + fh * b + ola(i / 5));
      ex.closePath(); ex.fill();
    });
  }
  function limpioAgua(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.3, cx = x - h * 0.3, cy = yAgua + h * 0.15;
    const c = col => mezcla(mezcla(col, T[1], 0.1), NOCHE_HITO, noche * 0.4);
    const blanco = mezcla(mezcla(mezcla('#f6f5f0', T[1], 0.12), '#f3dfb4', noche * 0.4), NOCHE_HITO, noche * 0.25), bS = oscuro(blanco, 0.16);
    const roca = c('#7a5e48'), rocaO = c('#3e3028'), rocaC = c('#a08060'), ladr = c('#a5553a'), azul = c('#2f5fae');
    const vano = noche > 0.3 ? luzHito(noche) : c('#2a2622');
    for (const ref of [1, 0]) {
      ex.save(); ex.translate(cx, cy); if (ref) { ex.scale(1, -0.5); ex.globalAlpha = 0.25; }
      const R = (a, b, w, hh, col) => { ex.fillStyle = col; ex.fillRect(a * h, b * h, w * h, hh * h); };
      // la roca: el fondo oscuro, los bloques redondos de la izquierda, el hueco del medio con su pilar de ladrillo y la peña alta de la derecha
      ex.fillStyle = rocaO; ex.beginPath(); ex.moveTo(-0.5 * h, 0); ex.lineTo(-0.48 * h, -0.28 * h); ex.lineTo(0.3 * h, -0.28 * h); ex.lineTo(0.36 * h, -0.42 * h); ex.lineTo(0.44 * h, -0.36 * h); ex.lineTo(0.52 * h, -0.08 * h); ex.lineTo(0.55 * h, 0); ex.closePath(); ex.fill();
      ex.fillStyle = roca; ex.beginPath();
      for (const [a, b, r] of [[-0.43, -0.05, 0.07], [-0.32, -0.04, 0.06], [-0.4, -0.15, 0.06], [-0.28, -0.14, 0.055], [-0.42, -0.24, 0.045], [-0.3, -0.23, 0.05], [0.0, -0.05, 0.06], [0.13, -0.06, 0.07], [0.24, -0.05, 0.06], [0.42, -0.12, 0.07], [0.4, -0.28, 0.05]]) { ex.moveTo((a + r) * h, b * h); ex.arc(a * h, b * h, r * h, 0, 6.283); }
      ex.fill();
      ex.fillStyle = rocaC; ex.beginPath(); for (const [a, b, r] of [[-0.45, -0.08, 0.03], [-0.34, -0.18, 0.025], [0.1, -0.09, 0.03], [0.4, -0.16, 0.03]]) { ex.moveTo((a + r) * h, b * h); ex.arc(a * h, b * h, r * h, 0, 6.283); } ex.fill();
      R(-0.08, -0.28, 0.035, 0.26, ladr);                                                   // el pilar de ladrillo
      R(0.13, -0.3, 0.07, 0.1, ladr);
      // el cuerpo blanco: dos ventanas en arco y la balaustrada de arriba
      R(-0.42, -0.53, 0.54, 0.25, blanco); R(0.08, -0.53, 0.04, 0.25, bS); R(-0.43, -0.3, 0.56, 0.02, bS);
      for (const a of [-0.3, -0.14]) { ex.fillStyle = vano; ex.beginPath(); ex.moveTo((a - 0.04) * h, -0.36 * h); ex.lineTo((a - 0.04) * h, -0.44 * h); ex.arc(a * h, -0.44 * h, 0.04 * h, Math.PI, 0); ex.lineTo((a + 0.04) * h, -0.36 * h); ex.closePath(); ex.fill(); }
      R(-0.43, -0.535, 0.56, 0.015, bS); R(-0.43, -0.6, 0.56, 0.015, blanco);
      ex.fillStyle = blanco; for (let k = 0; k < 13; k++) ex.fillRect((-0.42 + k * 0.042) * h, -0.59 * h, 0.018 * h, 0.055 * h);
      // la torre de la derecha, con su ventana en arco y su balaustrada
      R(0.16, -0.62, 0.2, 0.32, blanco); R(0.31, -0.62, 0.05, 0.32, bS);
      ex.fillStyle = vano; ex.beginPath(); ex.moveTo(0.21 * h, -0.42 * h); ex.lineTo(0.21 * h, -0.5 * h); ex.arc(0.24 * h, -0.5 * h, 0.03 * h, Math.PI, 0); ex.lineTo(0.27 * h, -0.42 * h); ex.closePath(); ex.fill();
      R(0.155, -0.66, 0.21, 0.015, blanco); ex.fillStyle = blanco; for (let k = 0; k < 6; k++) ex.fillRect((0.16 + k * 0.035) * h, -0.66 * h, 0.014 * h, 0.04 * h);
      // la escalinata de ladrillo entre el cuerpo y la torre, con su baranda azul, y la escalerilla de hierro que baja al agua
      ex.fillStyle = ladr; for (let k = 0; k < 6; k++) ex.fillRect((0.12 + k * 0.006) * h, (-0.3 + k * 0.035) * h, (0.06 - k * 0.004) * h, 0.03 * h);
      ex.strokeStyle = azul; ex.lineWidth = Math.max(0.5, h * 0.007); ex.beginPath(); ex.moveTo(0.12 * h, -0.36 * h); ex.lineTo(0.17 * h, -0.14 * h); ex.moveTo(0.36 * h, -0.62 * h); ex.lineTo(0.42 * h, -0.62 * h); ex.moveTo(-0.46 * h, -0.28 * h); ex.lineTo(-0.42 * h, -0.45 * h); ex.stroke();
      ex.strokeStyle = c('#4a4e54'); ex.lineWidth = Math.max(0.4, h * 0.005); ex.beginPath(); ex.moveTo(0.2 * h, 0); ex.lineTo(0.2 * h, -0.14 * h); ex.moveTo(0.24 * h, 0); ex.lineTo(0.24 * h, -0.14 * h);
      for (let k = 1; k < 5; k++) { ex.moveTo(0.2 * h, -k * 0.028 * h); ex.lineTo(0.24 * h, -k * 0.028 * h); } ex.stroke();
      // la peña de arriba, con la torrecita redonda blanca y su balaustrada
      ex.fillStyle = roca; ex.beginPath(); ex.moveTo(-0.08 * h, -0.6 * h); ex.quadraticCurveTo(-0.06 * h, -0.7 * h, 0.02 * h, -0.72 * h); ex.quadraticCurveTo(0.12 * h, -0.7 * h, 0.14 * h, -0.6 * h); ex.closePath(); ex.fill();
      ex.fillStyle = rocaC; ex.beginPath(); ex.arc(-0.01 * h, -0.65 * h, 0.03 * h, 0, 6.283); ex.fill();
      R(-0.03, -0.82, 0.1, 0.11, blanco); R(0.04, -0.82, 0.03, 0.11, bS);
      R(-0.045, -0.845, 0.13, 0.012, blanco); ex.fillStyle = blanco; for (let k = 0; k < 5; k++) ex.fillRect((-0.04 + k * 0.028) * h, -0.845 * h, 0.012 * h, 0.03 * h);
      R(-0.045, -0.82, 0.13, 0.008, bS);
      ex.fillStyle = vano; ex.fillRect(0.0, -0.78 * h, 0.025 * h, 0.035 * h);
      // el mástil con su verga, que nace del cuerpo blanco
      ex.strokeStyle = c('#d9dadc'); ex.lineWidth = Math.max(0.6, h * 0.008); ex.beginPath(); ex.moveTo(-0.12 * h, -0.6 * h); ex.lineTo(-0.12 * h, -1.05 * h); ex.moveTo(-0.2 * h, -0.98 * h); ex.lineTo(-0.04 * h, -0.98 * h); ex.stroke();
      banderaRoja(-0.2 * h, -0.98 * h, 0.11 * h, 0.075 * h, t, anim, noche, kNb, 0.7);
      banderaHito(-0.05 * h, -1.04 * h, 0.13 * h, 0.085 * h, t, anim, noche, kNb, 0);
      ex.restore();
    }
    if (noche > 0.3) halo(ex, cx, cy - h * 0.45, h * 0.6, 0.25 * noche);
    if (anim) { ex.strokeStyle = `rgba(255,255,255,${0.35 - noche * 0.15})`; ex.lineWidth = Math.max(0.5, h * 0.008); ex.beginPath(); for (const s of [-1, 1]) { const o = Math.sin(t / 900) * h * 0.02; ex.moveTo(cx + s * h * 0.52, cy + h * 0.005); ex.lineTo(cx + s * (h * 0.64 + o), cy + h * 0.005); } ex.stroke(); }
  }
  // --- Santa Rita, en el corazón agrícola de Alto Paraná: los campos en mosaico hasta el horizonte sobre la tierra colorada (soja en
  // hileras, trigo dorado, girasoles y maíz), las cortinas de árboles que los separan, el camino de tierra y los tractores que trabajan ---
  const geoSantaRita = () => { const h = tamHito(), yH = eH * 0.5; return { h, yH, vx: eW * 0.46, vy: yH - h * 0.6 }; };
  function tractorHito(px, py, k, dir, col, t, anim, noche, kNb, T, fase) {   // tractor genérico de costado: capó, cabina, rueda grande atrás y chica adelante
    const c = cc => mezcla(mezcla(mezcla(cc, T[1], 0.08), '#cfd6da', kNb * 0.35), NOCHE_HITO, noche * 0.45), cuerpo = c(col), osc = oscuro(cuerpo, 0.3), goma = c('#24262a'), llanta = c('#d9c38a');
    const giro = anim ? -t / (90 * k) * dir : 0;
    ex.save(); ex.translate(px, py); ex.scale(dir, 1);
    // el humo del caño de escape
    if (anim) for (let j = 0; j < 4; j++) { const v = (t / 1800 + j / 4 + fase) % 1; ex.fillStyle = `rgba(${noche > 0.4 ? '90,96,110' : '150,150,150'},${0.35 * (1 - v)})`; ex.beginPath(); ex.arc(k * 0.24 - v * k * 0.35, -k * 0.72 - v * k * 0.4, k * (0.04 + v * 0.07), 0, 6.283); ex.fill(); }
    ex.fillStyle = osc; ex.fillRect(k * 0.225, -k * 0.74, k * 0.03, k * 0.3);                       // el caño
    // el capó con la parrilla adelante
    ex.fillStyle = cuerpo; ex.beginPath(); ex.moveTo(-k * 0.08, -k * 0.27); ex.lineTo(-k * 0.08, -k * 0.47); ex.lineTo(k * 0.4, -k * 0.45); ex.quadraticCurveTo(k * 0.47, -k * 0.44, k * 0.47, -k * 0.38); ex.lineTo(k * 0.47, -k * 0.24); ex.closePath(); ex.fill();
    ex.fillStyle = claro(cuerpo, 0.2); ex.fillRect(-k * 0.06, -k * 0.46, k * 0.44, k * 0.03);
    ex.fillStyle = osc; ex.fillRect(k * 0.43, -k * 0.4, k * 0.035, k * 0.13); for (let j = 0; j < 3; j++) ex.fillRect(k * (0.05 + j * 0.1), -k * 0.38, k * 0.06, k * 0.012);
    // la cabina: el techo, los parantes y los vidrios (de noche, encendida)
    ex.fillStyle = cuerpo; ex.fillRect(-k * 0.36, -k * 0.9, k * 0.4, k * 0.05);
    ex.fillStyle = noche > 0.3 ? `rgba(255,214,140,${0.55 + 0.35 * noche})` : c('#a9cbe0'); ex.fillRect(-k * 0.33, -k * 0.85, k * 0.34, k * 0.38);
    ex.fillStyle = claro(c('#a9cbe0'), 0.25); if (noche < 0.3) { ex.beginPath(); ex.moveTo(-k * 0.3, -k * 0.85); ex.lineTo(-k * 0.2, -k * 0.85); ex.lineTo(-k * 0.3, -k * 0.6); ex.closePath(); ex.fill(); }
    ex.fillStyle = osc; ex.fillRect(-k * 0.35, -k * 0.86, k * 0.03, k * 0.4); ex.fillRect(0, -k * 0.86, k * 0.03, k * 0.4); ex.fillRect(-k * 0.17, -k * 0.86, k * 0.02, k * 0.4);
    ex.fillStyle = cuerpo; ex.fillRect(-k * 0.38, -k * 0.48, k * 0.44, k * 0.06);
    // el guardabarros y la rueda grande de atrás, con su llanta, los rayos que giran y los tacos de la goma
    const rueda = (cx, cy, r, rl) => {
      ex.fillStyle = goma; ex.beginPath(); ex.arc(cx, cy, r, 0, 6.283); ex.fill();
      ex.fillStyle = oscuro(goma, 0.3); for (let j = 0; j < 12; j++) { const a = giro + j * Math.PI / 6; ex.beginPath(); ex.arc(cx + Math.cos(a) * r * 0.97, cy + Math.sin(a) * r * 0.97, r * 0.09, 0, 6.283); ex.fill(); }
      ex.fillStyle = llanta; ex.beginPath(); ex.arc(cx, cy, rl, 0, 6.283); ex.fill();
      ex.strokeStyle = oscuro(llanta, 0.35); ex.lineWidth = Math.max(0.5, r * 0.08); ex.beginPath(); for (let j = 0; j < 5; j++) { const a = giro + j * 1.2566; ex.moveTo(cx, cy); ex.lineTo(cx + Math.cos(a) * rl, cy + Math.sin(a) * rl); } ex.stroke();
      ex.fillStyle = oscuro(llanta, 0.3); ex.beginPath(); ex.arc(cx, cy, rl * 0.3, 0, 6.283); ex.fill();
    };
    rueda(-k * 0.18, -k * 0.24, k * 0.24, k * 0.13); rueda(k * 0.34, -k * 0.115, k * 0.115, k * 0.065);
    ex.strokeStyle = cuerpo; ex.lineWidth = Math.max(0.8, k * 0.05); ex.beginPath(); ex.arc(-k * 0.18, -k * 0.24, k * 0.28, Math.PI * 1.08, Math.PI * 1.92); ex.stroke();
    // los faros
    if (noche > 0.3) { halo(ex, k * 0.5, -k * 0.33, k * 0.45, 0.5 * noche, '255,240,200'); ex.fillStyle = '#fff6d8'; ex.beginPath(); ex.arc(k * 0.46, -k * 0.35, Math.max(0.6, k * 0.025), 0, 6.283); ex.fill(); }
    ex.restore();
  }
  function santaRitaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, G = geoSantaRita(), { h, yH, vx, vy } = G, y0 = yH - h * 0.35, yB = yAgua - eH * 0.058;   // yB: el borde de adelante de los campos (debajo, la orilla de pasto)
    hitoPre('santarita', -eW * 0.03, y0, eW * 1.06, yAgua + 4 - y0, noche, kNb, T, g => armarSantaRita(g, G, noche, kNb, T, yAgua));
    const yS = s => yH + (yB - yH) * s, esc = y => (y - vy) / (yB - vy);
    // el tractor del camino de tierra, que va y viene levantando polvo, y el que trabaja el campo de trigo
    { const y = yS(0.63), k = h * 0.55 * esc(y), u = anim ? (t / 80000 + 0.15) % 1 : 0.3, px = -k * 0.6 + u * (eW + k * 1.2);   // sale por un lado y enseguida entra por el otro
      if (anim) for (let j = 0; j < 5; j++) { const v = (t / 1300 + j / 5) % 1; ex.fillStyle = `rgba(196,120,80,${0.3 * (1 - v) * (1 - noche * 0.6)})`; ex.beginPath(); ex.arc(px - k * (0.4 + v * 0.6), y - k * (0.08 + v * 0.18), k * (0.06 + v * 0.12), 0, 6.283); ex.fill(); }
      tractorHito(px, y, k, 1, '#c0392b', t, anim, noche, kNb, T, 0); }
    { // el que ara la chacra de tierra colorada, más al fondo: va y vuelve, y queda siempre por encima del techo del tractor del camino
      const y = yS(0.21), k = h * 0.55 * esc(y), f = anim ? (t / 70000) % 2 : 0.5, ida = f < 1, pos = ida ? f : 2 - f, px = eW * (0.56 - pos * 0.15);
      tractorHito(px, y, k, ida ? -1 : 1, '#e07a2a', t, anim, noche, kNb, T, 0.5); }
  }
  function armarSantaRita(g, G, noche, kNb, T, yAgua) {
    const { h, yH, vx, vy } = G, yB = yAgua - eH * 0.058;
    const yS = s => yH + (yB - yH) * s, xAt = (u, y) => vx + u * (y - vy), uAt = (x, y) => (x - vx) / (y - vy), esc = y => (y - vy) / (yB - vy);
    const col = (c, s) => mezcla(mezcla(mezcla(mezcla(c, T[1], 0.1), T[0], 0.3 * (1 - s)), NOCHE_HITO, noche * 0.55), '#cfd6da', kNb * 0.35);
    const quad = (u1, u2, y1, y2) => { g.beginPath(); g.moveTo(xAt(u1, y1), y1); g.lineTo(xAt(u2, y1), y1); g.lineTo(xAt(u2, y2), y2); g.lineTo(xAt(u1, y2), y2); g.closePath(); };
    const hileras = (u1, u2, y1, y2, c, ancho, paso = 0.034) => { const du = h * paso / (y2 - vy); g.strokeStyle = c; g.lineWidth = Math.max(0.4, h * ancho * esc(y2)); g.beginPath(); for (let u = u1 + du / 2; u < u2; u += du) { g.moveTo(xAt(u, y1), y1); g.lineTo(xAt(u, y2), y2); } g.stroke(); };
    const R = semilla(77);
    // cada campo: el color de base, las hileras y, en el borde de adelante, las plantas que se ven de cerca
    const campo = (tipo, u1, u2, y1, y2, s) => {
      const k = esc(y2), xa = Math.max(-eW * 0.03, xAt(u1, y2)), xb = Math.min(eW * 1.03, xAt(u2, y2));
      if (tipo === 'soja') {
        g.fillStyle = col('#6a9e3c', s); quad(u1, u2, y1, y2); g.fill();
        hileras(u1, u2, y1, y2, col('#4d7f2c', s), 0.016);
        if (k > 0.55) { g.fillStyle = col('#7fb24a', s); g.beginPath(); for (let px = xa; px < xb; px += h * 0.022 * k) { const r = h * 0.012 * k; g.moveTo(px + r, y2 - r); g.arc(px, y2 - r, r, 0, 6.283); } g.fill(); }
      } else if (tipo === 'trigo') {
        const gr = g.createLinearGradient(0, y1, 0, y2); gr.addColorStop(0, col('#e2c06a', s)); gr.addColorStop(1, col('#cfa246', s)); g.fillStyle = gr; quad(u1, u2, y1, y2); g.fill();
        hileras(u1, u2, y1, y2, col('#f0d68c', s), 0.006, 0.02);
        g.strokeStyle = col('#b88a34', s); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let j = 1; j < 4; j++) { const y = y1 + (y2 - y1) * j / 4; g.moveTo(xAt(u1, y), y); g.quadraticCurveTo((xAt(u1, y) + xAt(u2, y)) / 2, y - h * 0.008 * k, xAt(u2, y), y); } g.stroke();   // el viento sobre las espigas
        if (k > 0.4) { g.strokeStyle = col('#d8b257', s); g.lineWidth = Math.max(0.4, h * 0.006 * k); g.beginPath(); for (let px = xa; px < xb; px += h * 0.012 * k) { const a = h * (0.035 + R() * 0.015) * k; g.moveTo(px, y2); g.lineTo(px + a * 0.15, y2 - a); } g.stroke(); }
      } else if (tipo === 'maiz') {
        g.fillStyle = col('#4f8634', s); quad(u1, u2, y1, y2); g.fill();
        hileras(u1, u2, y1, y2, col('#3a6a26', s), 0.02, 0.04);
        if (k > 0.25) {                                                // las cañas altas con sus hojas y la flor de arriba
          const alto = h * 0.19 * k;
          for (let px = xa + h * 0.015 * k; px < xb; px += h * 0.04 * k) {
            const a = alto * (0.85 + R() * 0.3);
            g.strokeStyle = col('#3f7a2c', s); g.lineWidth = Math.max(0.5, h * 0.008 * k); g.beginPath(); g.moveTo(px, y2); g.lineTo(px, y2 - a);
            for (const v of [0.35, 0.6]) { const sd = R() < 0.5 ? 1 : -1; g.moveTo(px, y2 - a * v); g.quadraticCurveTo(px + sd * a * 0.2, y2 - a * (v + 0.12), px + sd * a * 0.3, y2 - a * (v - 0.02)); }
            g.stroke(); g.strokeStyle = col('#d9c27a', s); g.lineWidth = Math.max(0.4, h * 0.005 * k); g.beginPath(); g.moveTo(px, y2 - a); g.lineTo(px - a * 0.08, y2 - a * 1.12); g.moveTo(px, y2 - a); g.lineTo(px + a * 0.08, y2 - a * 1.1); g.stroke();
          }
        }
      } else if (tipo === 'girasol') {
        g.fillStyle = col('#557f30', s); quad(u1, u2, y1, y2); g.fill();
        const du = h * 0.03 / (y2 - vy);                               // las cabezas amarillas en hileras, más grandes de cerca
        g.fillStyle = col('#f2c21b', s); g.beginPath();
        for (let u = u1 + du / 2; u < u2; u += du) for (let j = 0; j < 14; j++) { const v = (j + 0.5) / 14, y = y1 + (y2 - y1) * v, r = Math.max(0.5, h * 0.011 * esc(y)); const px = xAt(u, y); g.moveTo(px + r, y); g.arc(px, y, r, 0, 6.283); }
        g.fill();
        if (k > 0.4) {                                                 // los de adelante: tallo, hojas, pétalos y el centro marrón
          for (let px = xa + h * 0.03 * k; px < xb; px += h * 0.062 * k) {
            const a = h * (0.15 + R() * 0.04) * k, r = h * 0.04 * k, cy = y2 - a;
            g.strokeStyle = col('#4a7a2a', s); g.lineWidth = Math.max(0.5, h * 0.007 * k); g.beginPath(); g.moveTo(px, y2); g.lineTo(px, cy); g.moveTo(px, y2 - a * 0.45); g.quadraticCurveTo(px - a * 0.25, y2 - a * 0.6, px - a * 0.3, y2 - a * 0.45); g.stroke();
            g.fillStyle = col('#f5c518', s); g.beginPath(); for (let j = 0; j < 10; j++) { const an = j * 0.628, ex0 = px + Math.cos(an) * r * 0.75, ey0 = cy + Math.sin(an) * r * 0.75; g.moveTo(ex0 + Math.cos(an) * r * 0.45, ey0 + Math.sin(an) * r * 0.45); g.ellipse(px + Math.cos(an) * r * 0.75, cy + Math.sin(an) * r * 0.75, r * 0.45, r * 0.2, an, 0, 6.283); } g.fill();
            g.fillStyle = col('#6a4220', s); g.beginPath(); g.arc(px, cy, r * 0.5, 0, 6.283); g.fill();
          }
        }
      } else {                                                         // tierra colorada recién arada, con los surcos
        g.fillStyle = col('#a2482c', s); quad(u1, u2, y1, y2); g.fill();
        hileras(u1, u2, y1, y2, col('#7e3420', s), 0.012, 0.022);
      }
    };
    // la cortina de monte del horizonte
    g.fillStyle = col('#a2482c', 0); g.fillRect(-eW * 0.03, yH - h * 0.01, eW * 1.06, yB - yH + h * 0.01);
    copasPerfil(g, -eW * 0.03, eW * 1.03, px => yH - h * (0.07 + 0.03 * Math.sin(px * 0.05) ** 2), h * 0.55, T, 13, yH + h * 0.01, 2);
    // el mosaico de campos, de lo lejano a lo cercano: [hasta qué profundidad, [tipo, hasta qué fracción del ancho], ...]
    const FAJAS = [[0.12, [['trigo', 0.22], ['soja', 0.45], ['tierra', 0.58], ['maiz', 0.78], ['girasol', 1]]],
                   [0.3, [['soja', 0.34], ['tierra', 0.62], ['trigo', 1]]],   // en la tierra arada trabaja el tractor naranja
                   [0.56, [['maiz', 0.28], ['soja', 0.5], ['trigo', 1]]],
                   [0.66, null],                                       // el camino de tierra
                   [1.0, [['girasol', 0.45], ['soja', 1]]]];
    let s0 = 0;
    for (const [s1, campos] of FAJAS) {
      const y1 = yS(s0), y2 = yS(s1), uL = uAt(-eW * 0.03, y1), uR = uAt(eW * 1.03, y1);
      if (!campos) {
        g.fillStyle = col('#b55a36', s1); g.fillRect(-eW * 0.03, y1, eW * 1.06, y2 - y1);
        g.fillStyle = col('#c9774c', s1); for (const v of [0.3, 0.68]) g.fillRect(-eW * 0.03, y1 + (y2 - y1) * v, eW * 1.06, Math.max(0.6, (y2 - y1) * 0.12));   // las huellas
        g.fillStyle = col('#5e8a36', s1); g.fillRect(-eW * 0.03, y1, eW * 1.06, Math.max(0.6, h * 0.008)); g.fillRect(-eW * 0.03, y2 - Math.max(0.6, h * 0.01), eW * 1.06, Math.max(0.6, h * 0.01));
      } else {
        let a = 0; for (const [tipo, b] of campos) { campo(tipo, uL + (uR - uL) * a, uL + (uR - uL) * b, y1, y2, (s0 + s1) / 2); a = b; }
        g.strokeStyle = col('#8a3e26', s1); g.lineWidth = Math.max(0.4, h * 0.006 * esc(y2)); g.beginPath();       // los bordes entre campos
        for (const [, b] of campos.slice(0, -1)) { const u = uL + (uR - uL) * b; g.moveTo(xAt(u, y1), y1); g.lineTo(xAt(u, y2), y2); } g.stroke();
      }
      if (s0 === 0.12) copasPerfil(g, -eW * 0.03, eW * 0.42, px => y1 - h * (0.05 + 0.02 * Math.sin(px * 0.1) ** 2), h * 0.6, T, 17, y1 + h * 0.005, 2);   // una cortina de árboles entre campos
      s0 = s1;
    }
    // la orilla de pasto entre los girasoles y el agua, donde se apoyan las palmeras (antes parecían plantadas en medio del campo)
    { const y1 = yB, y2 = yAgua + 2, x0 = -eW * 0.03, an = eW * 1.06, R2 = semilla(41);
      g.fillStyle = col('#5f9a3c', 1); g.fillRect(x0, y1, an, y2 - y1);
      g.fillStyle = col('#477a2c', 1); g.fillRect(x0, y1, an, Math.max(0.6, h * 0.014));                       // la sombra al pie de los girasoles
      g.fillStyle = col('#3d6a2a', 1); g.fillRect(x0, y2 - (y2 - y1) * 0.25, an, (y2 - y1) * 0.25);           // el borde mojado
      g.strokeStyle = col('#7cb44c', 1); g.lineWidth = Math.max(0.5, h * 0.006); g.beginPath();               // matas de pasto
      for (let px = x0 + R2() * h * 0.03; px < x0 + an; px += h * (0.025 + R2() * 0.03)) { const py = y1 + (y2 - y1) * (0.3 + R2() * 0.4), a = h * (0.02 + R2() * 0.015); g.moveTo(px - a * 0.4, py); g.lineTo(px, py - a); g.lineTo(px + a * 0.4, py); }
      g.stroke(); }
  }
  // --- Juan León Mallorquín (dibujado a partir de fotos): la parroquia del Sagrado Corazón, color salmón con guardas amarillas, el frontón
  // grande casi hasta el piso con el medallón del Sagrado Corazón, el portal en arco y la torre de tres cuerpos con ventanas gemelas y la
  // aguja rosada; y a la derecha el Tajy Ka'arendy, el lapacho de 300 años: tronco altísimo, ramas finas y pocas flores rosadas arriba,
  // sobre su montículo de tierra colorada con el cartel ---
  function mallorquinEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), base = altColina(x) + eH * 0.03, y0 = base - h * 1.75;
    hitoPre('mallorquin', x - h * 1.6, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarMallorquin(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarMallorquin(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const salmon = paredHito('#f4a37c', noche, kNb, T), lado = oscuro(salmon, 0.15), amarillo = paredHito('#ecd060', noche, kNb, T), amaOsc = oscuro(amarillo, 0.18);
    const marcoP = mezcla(mezcla('#b5775c', T[1], 0.1), NOCHE_HITO, noche * 0.3), aguja = paredHito('#e8a385', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#2c2a31', salmon, 0.1), blanco = paredHito('#f6f3ec', noche, kNb, T);
    const cx = x - h * 0.05, fw = h * 0.95, x1 = cx - fw / 2, x2 = cx + fw / 2, yE = base - h * 0.13, yA = base - h * 0.6;
    if (noche > 0.05) { halo(g, cx - h * 0.1, base - h * 0.5, h * 1.3, 0.3 * noche); }
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    // el arbolado grande detrás, a la derecha
    copasPerfil(g, x2 - h * 0.05, x2 + h * 0.3, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.11)), h, T, 91, base, 7);
    // la nave que se ve de costado, más oscura, con sus pilastras amarillas
    { const xd = x2 + h * 0.26, yd = yE - h * 0.02;
      g.fillStyle = lado; g.beginPath(); g.moveTo(x2, base); g.lineTo(x2, yE); g.lineTo(xd, yd); g.lineTo(xd, base); g.closePath(); g.fill();
      g.fillStyle = mezcla(mezcla('#a65a40', T[1], 0.12), NOCHE_HITO, noche * 0.4); g.beginPath(); g.moveTo(x2, yE); g.lineTo(cx, yA); g.lineTo(cx + h * 0.09, yA + h * 0.025); g.lineTo(xd, yd); g.closePath(); g.fill();   // el techo de tejas que se aleja, apenas asomando
      g.fillStyle = amaOsc; for (const k of [0.45, 0.95]) g.fillRect(x2 + (xd - x2) * k - h * 0.012, yE + (yd - yE) * k, h * 0.024, base - yE);
      g.fillStyle = vano; arcoV(x2 + (xd - x2) * 0.7, base - h * 0.02, h * 0.05, h * 0.08); }
    // el frontón grande: la pared salmón, la guarda amarilla de afuera y la de adentro, y las pilastras de las esquinas
    g.fillStyle = salmon; g.beginPath(); g.moveTo(x1, base); g.lineTo(x1, yE); g.lineTo(cx, yA); g.lineTo(x2, yE); g.lineTo(x2, base); g.closePath(); g.fill();
    g.strokeStyle = amarillo; g.lineJoin = 'miter'; g.lineWidth = Math.max(1, h * 0.03); g.beginPath(); g.moveTo(x1 - h * 0.03, yE + h * 0.012); g.lineTo(cx, yA - h * 0.012); g.lineTo(x2 + h * 0.03, yE + h * 0.012); g.stroke();
    const yP = yA + h * 0.075, xi1 = x1 + fw * 0.13, xi2 = x2 - fw * 0.13, yPi = yE + h * 0.02 + (yA - yE) * 0.13;
    g.lineWidth = Math.max(0.8, h * 0.02); g.beginPath(); g.moveTo(xi1, yPi + (base - yE) * 0.0 + h * 0.06); g.lineTo(cx, yP); g.lineTo(xi2, yPi + h * 0.06); g.stroke();   // el frontón de adentro
    rect(x1 - h * 0.01, yE, h * 0.04, base - yE, amarillo); rect(x2 - h * 0.03, yE, h * 0.04, base - yE, amarillo);
    // el medallón del Sagrado Corazón: aro amarillo, fondo crema y la figura con los brazos abiertos y el corazón
    { const my = base - h * 0.37, mr = h * 0.068;
      g.fillStyle = amarillo; g.beginPath(); g.arc(cx, my, mr + h * 0.014, 0, 6.283); g.fill();
      g.fillStyle = noche > 0.3 ? '#fff0cf' : mezcla('#f3ead6', T[1], 0.1); g.beginPath(); g.arc(cx, my, mr, 0, 6.283); g.fill();
      const fig = mezcla('#9a7a62', NOCHE_HITO, noche * 0.2);
      g.fillStyle = fig; g.beginPath(); g.arc(cx, my - mr * 0.45, mr * 0.17, 0, 6.283); g.fill();
      g.beginPath(); g.moveTo(cx - mr * 0.18, my - mr * 0.25); g.lineTo(cx + mr * 0.18, my - mr * 0.25); g.lineTo(cx + mr * 0.32, my + mr * 0.75); g.lineTo(cx - mr * 0.32, my + mr * 0.75); g.closePath(); g.fill();
      g.strokeStyle = fig; g.lineWidth = Math.max(0.5, mr * 0.12); g.beginPath(); g.moveTo(cx - mr * 0.15, my - mr * 0.15); g.lineTo(cx - mr * 0.5, my + mr * 0.15); g.moveTo(cx + mr * 0.15, my - mr * 0.15); g.lineTo(cx + mr * 0.5, my + mr * 0.15); g.stroke();
      g.fillStyle = mezcla('#c8302c', NOCHE_HITO, noche * 0.2); g.beginPath(); g.arc(cx, my - mr * 0.02, mr * 0.11, 0, 6.283); g.fill(); }
    // el portal grande en arco: el marco más oscuro y el vano
    { const pw = fw * 0.4, ph = h * 0.26;
      g.fillStyle = marcoP; arcoV(cx, base, pw + h * 0.05, ph + h * 0.03);
      g.fillStyle = claro(salmon, 0.06); g.fillRect(cx - pw / 2 - h * 0.025, base - h * 0.012, pw + h * 0.05, h * 0.012);
      g.fillStyle = vano; arcoV(cx, base, pw, ph);
      if (noche < 0.3) { g.fillStyle = mezcla('#4a4650', salmon, 0.1); g.fillRect(cx - pw * 0.3, base - ph * 0.62, pw * 0.6, ph * 0.62); } }
    // la torre de la izquierda, desde el piso: la puertita en arco, tres cuerpos con ventanas gemelas, cornisas amarillas y la aguja rosada
    { const tx = x1 + fw * 0.2, tw = h * 0.25, tt = base - h * 1.0, cuerpo = (tt - (base - h * 0.5)) / 3;
      rect(tx - tw / 2, tt, tw, base - tt, salmon); rect(tx + tw / 2 - tw * 0.16, tt, tw * 0.16, base - tt, lado);
      rect(tx - tw / 2, tt, h * 0.018, base - tt, amarillo); rect(tx + tw / 2 - h * 0.018, tt, h * 0.018, base - tt, amaOsc);
      g.fillStyle = marcoP; arcoV(tx - tw * 0.05, base, tw * 0.5, h * 0.17); g.fillStyle = vano; arcoV(tx - tw * 0.05, base, tw * 0.38, h * 0.15);
      rect(tx - tw / 2 - h * 0.012, base - h * 0.5, tw + h * 0.024, h * 0.02, amarillo);
      for (let k = 0; k < 3; k++) {
        const yb = base - h * 0.5 + cuerpo * k, yt = yb + cuerpo;
        for (const s of [-1, 1]) { g.fillStyle = vano; arcoV(tx + s * tw * 0.19 - tw * 0.04, yb - (yb - yt) * 0.18, tw * 0.17, (yb - yt) * 0.6); }
        rect(tx - tw / 2 - h * 0.014, yt - h * 0.01, tw + h * 0.028, h * 0.022, amarillo);
      }
      const ya = tt - h * 0.3;
      g.fillStyle = aguja; g.beginPath(); g.moveTo(tx - tw * 0.45, tt - h * 0.01); g.lineTo(tx, ya); g.lineTo(tx + tw * 0.45, tt - h * 0.01); g.closePath(); g.fill();
      g.fillStyle = oscuro(aguja, 0.18); g.beginPath(); g.moveTo(tx + tw * 0.1, tt - h * 0.01); g.lineTo(tx, ya); g.lineTo(tx + tw * 0.45, tt - h * 0.01); g.closePath(); g.fill();
      rect(tx - tw * 0.5, tt - h * 0.025, tw, h * 0.02, amarillo);
      cruz(tx, ya, ya - h * 0.13, h * 0.035, mezcla('#e9e6df', NOCHE_HITO, noche * 0.3)); }
    // la plaza: el murito blanco bajo y los postes blancos de adelante
    rect(x1 - h * 0.2, base - h * 0.035, h * 0.16, h * 0.035, blanco); rect(x2 + h * 0.08, base - h * 0.035, h * 0.25, h * 0.035, blanco);
    g.fillStyle = blanco; for (let i = 0; i < 6; i++) { const px = x1 - h * 0.16 + i * h * 0.24 + (i > 2 ? fw * 0.4 : 0); if (Math.abs(px - cx) < fw * 0.28 || px > x2 + h * 0.32) continue; g.fillRect(px, base - h * 0.085, h * 0.022, h * 0.085); }
    // el Tajy Ka'arendy
    tajyKaarendy(g, x + h * 1.0, base + h * 0.01, h, noche, kNb, T);   // a la derecha, a cielo abierto, lejos de las palmeras
  }
  function tajyKaarendy(g, tx, yb, h, noche, kNb, T) {
    const tono = c => mezcla(mezcla(mezcla(c, T[1], 0.1), NOCHE_HITO, noche * 0.5), '#cfd6da', kNb * 0.35);
    const tierra = tono('#b5512f'), corteza = tono('#6e5b4b'), cortezaOsc = oscuro(corteza, 0.25), cortezaClara = claro(corteza, 0.18);
    const rosa = tono('#e98bb5'), rosaClaro = tono('#f6bfd6'), rosaOsc = tono('#c4628f'), R = semilla(300);
    // el montículo de tierra colorada, con pasto alrededor, los postecitos blancos y el cartel naranja con el sol
    g.fillStyle = tono('#5f8f3a'); g.beginPath(); g.ellipse(tx, yb - h * 0.005, h * 0.5, h * 0.035, 0, 0, 6.283); g.fill();
    g.fillStyle = tierra; g.beginPath(); g.moveTo(tx - h * 0.4, yb); g.quadraticCurveTo(tx - h * 0.28, yb - h * 0.08, tx - h * 0.1, yb - h * 0.09); g.lineTo(tx + h * 0.12, yb - h * 0.09); g.quadraticCurveTo(tx + h * 0.3, yb - h * 0.08, tx + h * 0.42, yb); g.closePath(); g.fill();
    g.fillStyle = oscuro(tierra, 0.15); g.beginPath(); g.moveTo(tx + h * 0.12, yb - h * 0.09); g.quadraticCurveTo(tx + h * 0.3, yb - h * 0.08, tx + h * 0.42, yb); g.lineTo(tx + h * 0.2, yb); g.closePath(); g.fill();
    const blanco = tono('#f4f1ea');
    g.fillStyle = blanco; for (const d of [-0.3, 0.32]) g.fillRect(tx + h * d - h * 0.012, yb - h * 0.1, h * 0.024, h * 0.065);
    { const sx = tx - h * 0.17, sw = h * 0.2, sh = h * 0.085, sy = yb - h * 0.085 - sh * 0.75;
      g.fillStyle = tono('#4e4036'); g.fillRect(sx - sw * 0.36, sy + sh, h * 0.012, h * 0.04); g.fillRect(sx + sw * 0.3, sy + sh, h * 0.012, h * 0.04);
      const gr = g.createLinearGradient(sx - sw / 2, 0, sx + sw / 2, 0); gr.addColorStop(0, tono('#d8442a')); gr.addColorStop(0.6, tono('#f39a2a')); gr.addColorStop(1, tono('#f6c94a'));
      g.fillStyle = gr; g.fillRect(sx - sw / 2, sy, sw, sh);
      g.fillStyle = tono('#fff1b0'); g.beginPath(); g.arc(sx + sw * 0.2, sy + sh, sh * 0.42, Math.PI, 0); g.fill();
      g.fillStyle = blanco; g.fillRect(sx - sw * 0.42, sy + sh * 0.2, sw * 0.45, Math.max(0.5, sh * 0.12)); g.fillRect(sx - sw * 0.42, sy + sh * 0.42, sw * 0.3, Math.max(0.5, sh * 0.1)); }
    // el tronco: altísimo, apenas en S, ensanchado al pie, con la corteza en vetas
    const yF = yb - h * 0.95, fx = tx + h * 0.03;                       // la horqueta, donde nacen las ramas grandes
    const borde = (s, a) => { g.moveTo(tx + s * h * 0.075, yb - h * 0.085); g.quadraticCurveTo(tx + s * h * 0.035, yb - h * 0.2, tx + s * h * 0.04 - h * 0.02, yb - h * 0.45); g.quadraticCurveTo(tx + s * h * 0.03 + h * 0.03, yb - h * 0.75, fx + s * h * a, yF); };
    g.fillStyle = corteza; g.beginPath(); borde(-1, 0.03); g.lineTo(fx + h * 0.03, yF); 
    g.quadraticCurveTo(tx + h * 0.06, yb - h * 0.75, tx + h * 0.02, yb - h * 0.45); g.quadraticCurveTo(tx + h * 0.035, yb - h * 0.2, tx + h * 0.075, yb - h * 0.085); g.closePath(); g.fill();
    g.strokeStyle = cortezaOsc; g.lineWidth = Math.max(0.6, h * 0.016); g.beginPath(); g.moveTo(tx + h * 0.045, yb - h * 0.09); g.quadraticCurveTo(tx + h * 0.012, yb - h * 0.25, tx + h * 0.008, yb - h * 0.45); g.quadraticCurveTo(tx + h * 0.045, yb - h * 0.75, fx + h * 0.018, yF); g.stroke();
    g.strokeStyle = cortezaClara; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(tx - h * 0.03, yb - h * 0.12); g.quadraticCurveTo(tx - h * 0.03, yb - h * 0.3, tx - h * 0.025, yb - h * 0.45); g.quadraticCurveTo(tx + h * 0.0, yb - h * 0.7, fx - h * 0.012, yF + h * 0.02); g.stroke();
    // la copa: ramas que suben en abanico, se abren y terminan en ramitas finas (copa ancha y chata, como la del árbol viejo)
    const puntas = [], nudos = [];
    const rama = (x0, y0, ang, L, w, n) => {
      const x1 = x0 + Math.cos(ang) * L, y1 = y0 + Math.sin(ang) * L, cxq = (x0 + x1) / 2 - Math.sin(ang) * L * 0.08 * (R() - 0.5) * 2, cyq = (y0 + y1) / 2 + Math.cos(ang) * L * 0.06;
      g.strokeStyle = n >= 2 ? corteza : oscuro(corteza, 0.08); g.lineCap = 'round'; g.lineWidth = Math.max(0.35, w); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cxq, cyq, x1, y1); g.stroke();
      if (n <= 0) { puntas.push([x1, y1]); return; }
      if (n <= 2) nudos.push([x1, y1]);
      const hijos = n >= 3 ? 2 : 2 + (R() < 0.45 ? 1 : 0), abre = 0.28 + n * 0.06;
      for (let i = 0; i < hijos; i++) {
        let a = ang + (hijos === 2 ? (i ? 1 : -1) * abre : (i - 1) * abre * 1.1) + (R() - 0.5) * 0.25;
        a = Math.max(-2.75, Math.min(-0.4, a * 0.85 + (-1.57) * 0.15 + (a - ang) * 0.15));   // siempre hacia arriba y hacia afuera
        rama(x1, y1, a, L * (0.62 + R() * 0.16), w * 0.64, n - 1);
      }
    };
    for (const [a, l, w] of [[-2.2, 0.27, 0.042], [-1.75, 0.24, 0.036], [-1.3, 0.25, 0.04], [-0.95, 0.24, 0.032]]) rama(fx, yF + h * 0.01, a, h * l, h * w, 4);
    // las flores: un velo rosado suave que arma la copa y, encima, los racimos en las puntas, con luces y sombras
    g.globalAlpha = 0.22 + 0.1 * (1 - noche); g.fillStyle = rosa; g.beginPath();
    puntas.forEach(([px, py], i) => { if (i % 2) return; const r = h * 0.05; g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); }); g.fill(); g.globalAlpha = 1;
    const racimos = (lista, cada, n, r0, r1, col) => { g.fillStyle = col; g.beginPath(); lista.forEach(([px, py], i) => { if (i % cada) return; for (let j = 0; j < n; j++) { const r = h * (r0 + R() * r1), qx = px + (R() - 0.5) * h * 0.055, qy = py + (R() - 0.6) * h * 0.04; g.moveTo(qx + r, qy); g.arc(qx, qy, r, 0, 6.283); } }); g.fill(); };
    racimos(puntas, 1, 3, 0.009, 0.008, rosaOsc);
    racimos(puntas, 1, 4, 0.01, 0.009, rosa);
    racimos(nudos, 2, 3, 0.009, 0.007, rosa);
    racimos(puntas, 2, 2, 0.007, 0.006, rosaClaro);
  }
  // ===== Lote de fotos del 8 de diciembre (cada uno dibujado a partir de la foto que mandó el usuario) =====
  const textoHito = (g, txt, cx, cy, ancho, alto, col, peso = 700, estilo = '') => {   // un letrero: el texto centrado y estirado para llenar el ancho
    g.save(); g.font = `${estilo} ${peso} ${Math.max(4, alto)}px system-ui, sans-serif`.trim(); g.textAlign = 'center'; g.textBaseline = 'middle';
    const m = g.measureText(txt).width || 1; g.translate(cx, cy); g.scale(Math.min(1.25, ancho / m), 1); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
  };
  const colHito = (c, noche, kNb, T, k = 0.1, kn = 0.4) => mezcla(mezcla(mezcla(c, T[1], k), NOCHE_HITO, noche * kn), '#cfd6da', kNb * 0.35);

  // --- San Estanislao (Santaní): el Museo Ex Cuartel del Mariscal López: la casona colonial blanca con el alero hondo de tejas sobre
  // horcones de madera oscura, las puertas y ventanas de madera, el cartel del museo junto a la primera puerta y la vereda de ladrillo ---
  function cuartelEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito(), base = altColina(x) + eH * 0.03, y0 = base - h * 1.0;
    hitoPre('cuartel', x - h * 2.2, y0, h * 4.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCuartel(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarCuartel(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = paredHito('#f1eee6', noche, kNb, T), madera = colHito('#3e2c22', noche, kNb, T, 0.08, 0.3), teja = colHito('#6e4c3c', noche, kNb, T, 0.12);
    const cielo = colHito('#4a3a30', noche, kNb, T), piso = colHito('#b39a7c', noche, kNb, T, 0.15, 0.45), vano = noche > 0.3 ? luzHito(noche, 0.9) : madera;
    const x1 = x - h * 1.0, x2 = x + h * 1.0, yS = base - h * 0.03, yT = base - h * 0.33, yE = base - h * 0.39, yR = base - h * 0.53;
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 1.3, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x2 - h * 0.3, x2 + h * 0.6, px => base - h * (0.74 + 0.06 * Math.sin(px * 0.2)), h, T, 61, base, 9);   // el árbol de la esquina
    copasPerfil(g, x1 - h * 0.55, x1 + h * 0.05, px => base - h * (0.55 + 0.05 * Math.sin(px * 0.17)), h, T, 62, base, 7);
    rect(x1 - h * 0.1, yS, x2 - x1 + h * 0.2, h * 0.03, piso);                                                   // la vereda
    g.fillStyle = oscuro(piso, 0.15); for (let px = x1 - h * 0.08; px < x2 + h * 0.1; px += h * 0.05) g.fillRect(px, yS, Math.max(0.4, h * 0.004), h * 0.03);
    // la pared blanca con la sombra del alero arriba
    rect(x1, yT, x2 - x1, yS - yT, blanco);
    const gs = g.createLinearGradient(0, yT, 0, yT + h * 0.12); gs.addColorStop(0, 'rgba(20,14,10,0.32)'); gs.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = gs; g.fillRect(x1, yT, x2 - x1, h * 0.12);
    // puertas de madera de dos hojas y ventanas con barrotes
    const tipos = ['p', 'v', 'p', 'p', 'v', 'p', 'v', 'p'], n = tipos.length, paso = (x2 - x1) / n;
    tipos.forEach((tp, i) => {
      const cx = x1 + paso * (i + 0.5);
      if (tp === 'p') { const w = h * 0.085, hp = h * 0.215; rect(cx - w / 2 - h * 0.008, yS - hp - h * 0.008, w + h * 0.016, hp + h * 0.008, oscuro(blanco, 0.12)); rect(cx - w / 2, yS - hp, w, hp, vano); if (noche < 0.3) { g.fillStyle = oscuro(madera, 0.3); g.fillRect(cx - h * 0.002, yS - hp, Math.max(0.4, h * 0.004), hp); } }
      else { const w = h * 0.09, hv = h * 0.12, vy = yS - h * 0.22; rect(cx - w / 2 - h * 0.008, vy - h * 0.008, w + h * 0.016, hv + h * 0.016, oscuro(blanco, 0.12)); rect(cx - w / 2, vy, w, hv, noche > 0.3 ? luzHito(noche, 0.7) : mezcla(madera, '#556070', 0.25)); g.fillStyle = oscuro(madera, 0.2); for (let k = 1; k < 4; k++) g.fillRect(cx - w / 2 + w * k / 4 - h * 0.002, vy, Math.max(0.4, h * 0.004), hv); }
    });
    // el cartel del museo, junto a la primera puerta
    { const sx = x1 + paso * 0.5, sy = yS - h * 0.27; rect(sx - h * 0.075, sy - h * 0.035, h * 0.15, h * 0.06, mezcla(blanco, '#e9e1c8', 0.6)); rect(sx - h * 0.075, sy - h * 0.035, h * 0.15, h * 0.06 - h * 0.052, oscuro(blanco, 0.3));
      textoHito(g, 'MUSEO', sx, sy - h * 0.012, h * 0.06, h * 0.022, oscuro(madera, 0.1)); textoHito(g, 'EX CUARTEL DEL MARISCAL LOPEZ', sx, sy + h * 0.011, h * 0.13, h * 0.016, oscuro(madera, 0.1)); }
    // el alero: el cielo raso de madera, las vigas, la cumbrera de tejas y los horcones
    rect(x1 - h * 0.06, yE, x2 - x1 + h * 0.12, yT - yE, cielo);
    g.fillStyle = oscuro(cielo, 0.25); for (let px = x1 - h * 0.04; px < x2 + h * 0.06; px += h * 0.06) g.fillRect(px, yE, Math.max(0.5, h * 0.01), yT - yE);
    g.fillStyle = teja; g.beginPath(); g.moveTo(x1 - h * 0.1, yE); g.lineTo(x1 + h * 0.05, yR); g.lineTo(x2 - h * 0.05, yR); g.lineTo(x2 + h * 0.1, yE); g.closePath(); g.fill();
    g.strokeStyle = oscuro(teja, 0.22); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 1; k < 5; k++) { const yy = yR + (yE - yR) * k / 5, d = h * 0.15 * (1 - k / 5); g.moveTo(x1 - h * 0.1 + d, yy); g.lineTo(x2 + h * 0.1 - d, yy); } g.stroke();
    rect(x1 - h * 0.1, yE - h * 0.004, x2 - x1 + h * 0.2, h * 0.026, madera);                                  // la viga del frente
    for (let i = 0; i <= n; i++) { const px = x1 + paso * i - (i === n ? h * 0.03 : 0); rect(px, yE + h * 0.02, h * 0.03, yS - yE - h * 0.02, madera); rect(px - h * 0.012, yE + h * 0.018, h * 0.054, h * 0.018, madera); }   // los horcones con su zapata
  }

  // --- Loma Plata: el Heimatmuseum de la colonia menonita: el edificio de ladrillo de dos plantas con techo a dos aguas y borde blanco, el
  // balcón corrido de baranda blanca con la puerta doble arriba, y la gran escalera gris del frente con las letras blancas en los escalones ---
  function heimatEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.05, base = altColina(x) + eH * 0.03, y0 = base - h * 1.0;
    hitoPre('heimat', x - h * 2, y0, h * 4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarHeimat(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarHeimat(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const ladrillo = paredHito('#a24a3a', noche, kNb, T), ladOsc = oscuro(ladrillo, 0.2), blanco = paredHito('#f5f3ef', noche, kNb, T);
    const escalera = colHito('#4b4e56', noche, kNb, T, 0.08, 0.35), vano = noche > 0.3 ? luzHito(noche) : mezcla('#2c2f36', ladrillo, 0.1);
    const cx = x + h * 0.05, bw = h * 1.25, x1 = cx - bw / 2, x2 = cx + bw / 2, yP = base - h * 0.3, yW = base - h * 0.58, yA = base - h * 0.76;
    if (noche > 0.05) halo(g, cx, base - h * 0.35, h * 1.3, 0.28 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x1 - h * 0.6, x1 + h * 0.05, px => base - h * (0.5 + 0.05 * Math.sin(px * 0.2)), h, T, 71, base, 7);
    copasPerfil(g, x2 - h * 0.05, x2 + h * 0.6, px => base - h * (0.55 + 0.05 * Math.sin(px * 0.15)), h, T, 72, base, 7);
    // las dos plantas de ladrillo, con las hiladas marcadas
    rect(x1, yW, bw, base - yW, ladrillo); rect(x2 - bw * 0.06, yW, bw * 0.06, base - yW, ladOsc);
    g.fillStyle = oscuro(ladrillo, 0.1); for (let yy = yW + h * 0.03; yy < base; yy += h * 0.03) g.fillRect(x1, yy, bw, Math.max(0.3, h * 0.003));
    // la planta baja: ventanas oscuras con los aires acondicionados y las columnitas blancas del balcón
    for (const k of [-0.4, -0.27, 0.27, 0.4]) { const wx = cx + bw * k; rect(wx - h * 0.045, base - h * 0.22, h * 0.09, h * 0.13, vano); rect(wx - h * 0.04, base - h * 0.27, h * 0.08, h * 0.035, blanco); }
    for (const k of [-0.5, -0.17, 0.17, 0.5]) rect(cx + bw * k - h * 0.01 - (k > 0.4 ? h * 0.01 : 0), yP, h * 0.02, base - yP, blanco);
    // la losa del balcón y la planta alta con su puerta doble blanca
    rect(x1 - h * 0.03, yP - h * 0.015, bw + h * 0.06, h * 0.03, blanco);
    rect(cx - h * 0.08, yP - h * 0.21, h * 0.16, h * 0.21, blanco); rect(cx - h * 0.002, yP - h * 0.2, Math.max(0.5, h * 0.005), h * 0.2, oscuro(blanco, 0.25));
    g.fillStyle = oscuro(blanco, 0.18); for (const s of [-1, 1]) { g.fillRect(cx + s * h * 0.04 - h * 0.022, yP - h * 0.18, h * 0.044, h * 0.07); g.fillRect(cx + s * h * 0.04 - h * 0.022, yP - h * 0.09, h * 0.044, h * 0.07); }
    // el frontón con el borde blanco y la ventanita arriba
    g.fillStyle = ladrillo; g.beginPath(); g.moveTo(x1 - h * 0.05, yW); g.lineTo(cx, yA); g.lineTo(x2 + h * 0.05, yW); g.closePath(); g.fill();
    g.strokeStyle = colHito('#6e2f25', noche, kNb, T); g.lineWidth = Math.max(1, h * 0.035); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x1 - h * 0.07, yW + h * 0.01); g.lineTo(cx, yA - h * 0.015); g.lineTo(x2 + h * 0.07, yW + h * 0.01); g.stroke();
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.8, h * 0.018); g.beginPath(); g.moveTo(x1 - h * 0.06, yW + h * 0.012); g.lineTo(cx, yA + h * 0.003); g.lineTo(x2 + h * 0.06, yW + h * 0.012); g.stroke();
    rect(x1 - h * 0.05, yW - h * 0.005, bw + h * 0.1, h * 0.02, blanco);
    rect(cx - h * 0.06, yW - h * 0.11, h * 0.12, h * 0.075, blanco); rect(cx - h * 0.05, yW - h * 0.1, h * 0.1, h * 0.055, noche > 0.3 ? luzHito(noche, 0.8) : mezcla(blanco, '#9aa7b4', 0.4)); rect(cx - h * 0.003, yW - h * 0.1, h * 0.006, h * 0.055, blanco);
    // la baranda blanca del balcón, de punta a punta
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath();
    g.moveTo(x1 - h * 0.02, yP - h * 0.085); g.lineTo(x2 + h * 0.02, yP - h * 0.085); g.moveTo(x1 - h * 0.02, yP - h * 0.045); g.lineTo(x2 + h * 0.02, yP - h * 0.045);
    for (let px = x1 - h * 0.02; px <= x2 + h * 0.03; px += h * 0.07) { g.moveTo(px, yP - h * 0.015); g.lineTo(px, yP - h * 0.09); } g.stroke();
    // la escalera grande del frente, con los escalones, las letras blancas y los pasamanos
    { const wb = h * 0.46, wt = h * 0.32;
      g.fillStyle = escalera; g.beginPath(); g.moveTo(cx - wb / 2, base); g.lineTo(cx - wt / 2, yP); g.lineTo(cx + wt / 2, yP); g.lineTo(cx + wb / 2, base); g.closePath(); g.fill();
      g.strokeStyle = claro(escalera, 0.18); g.lineWidth = Math.max(0.4, h * 0.004); g.beginPath(); for (let k = 1; k < 10; k++) { const yy = yP + (base - yP) * k / 10, ww = wt + (wb - wt) * k / 10; g.moveTo(cx - ww / 2, yy); g.lineTo(cx + ww / 2, yy); } g.stroke();
      const letras = mezcla('#ffffff', NOCHE_HITO, noche * 0.25);
      textoHito(g, 'heimat-', cx, yP + (base - yP) * 0.36, wt * 0.82, (base - yP) * 0.3, letras, 800); textoHito(g, 'museum', cx, yP + (base - yP) * 0.72, wb * 0.78, (base - yP) * 0.3, letras, 800);
      g.strokeStyle = blanco; g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath();
      for (const s of [-1, 1]) { g.moveTo(cx + s * (wb / 2 + h * 0.01), base - h * 0.08); g.lineTo(cx + s * (wt / 2 + h * 0.01), yP - h * 0.06); for (let k = 0; k <= 3; k++) { const v = k / 3, px = cx + s * (wb / 2 + (wt - wb) / 2 * v + h * 0.01), py = base - (base - yP) * v; g.moveTo(px, py); g.lineTo(px, py - h * 0.075); } }
      g.stroke(); }
  }

  // --- Hohenau: el gran tinglado de la plaza: el techo de chapa negra en arco rebajado sobre columnas de acero, con la cercha a la vista,
  // las letras doradas HOHENAU al frente, los muros de ladrillo de las puntas y el césped delante ---
  function hohenauEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.05, base = altColina(x) + eH * 0.03, y0 = base - h * 0.95;
    hitoPre('hohenau', x - h * 2.4, y0, h * 4.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarHohenau(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarHohenau(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const acero = colHito('#25272b', noche, kNb, T, 0.06, 0.2), cercha = colHito('#7b8088', noche, kNb, T, 0.08, 0.45), ladrillo = paredHito('#9c4a38', noche, kNb, T);
    const oro = noche > 0.3 ? '#ffd982' : mezcla('#dcae3e', T[1], 0.06), cesped = claro(T[1], 0.04);
    const cx = x + h * 0.05, half = h * 1.2, yTop = base - h * 0.66, yEnd = base - h * 0.44, th = h * 0.08;
    const yRoof = px => yTop + (yEnd - yTop) * ((px - cx) / half) ** 2;
    if (noche > 0.05) halo(g, cx, base - h * 0.3, h * 1.5, 0.3 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, cx - half * 1.1, cx + half * 1.15, px => base - h * (0.62 + 0.12 * Math.sin(px * 0.09) ** 2), h, T, 81, base - h * 0.06, 6);   // el monte de la plaza detrás
    // el césped de adelante y la sombra bajo el techo
    g.fillStyle = cesped; g.beginPath(); g.ellipse(cx, base + h * 0.01, half * 1.15, h * 0.05, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(10,14,18,0.18)'; g.fillRect(cx - half * 0.95, base - h * 0.02, half * 1.9, h * 0.03);
    // los muros de ladrillo de las puntas
    for (const s of [-1, 1]) { const mx = cx + s * half * 0.9; rect(mx - h * 0.1, base - h * 0.26, h * 0.2, h * 0.26, ladrillo); rect(mx - h * 0.1, base - h * 0.27, h * 0.2, h * 0.018, oscuro(ladrillo, 0.25)); if (noche > 0.3) rect(mx - h * 0.05, base - h * 0.17, h * 0.1, h * 0.05, luzHito(noche, 0.6)); }
    // las columnas de acero
    for (let i = 0; i <= 6; i++) { const px = cx + half * 0.92 * (i / 3 - 1); rect(px - h * 0.014, yRoof(px) + th * 0.6, h * 0.028, base - yRoof(px) - th * 0.6, acero); }
    // la cercha bajo el techo: cordón de abajo y diagonales en zigzag (de noche, la fila de luces)
    g.strokeStyle = cercha; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath();
    const cord = px => yRoof(px) + th + h * 0.05;
    for (let px = cx - half * 0.98; px <= cx + half * 0.98; px += h * 0.02) { if (px === cx - half * 0.98) g.moveTo(px, cord(px)); else g.lineTo(px, cord(px)); }
    for (let k = 0, px = cx - half * 0.96; px < cx + half * 0.96; px += h * 0.08, k++) { g.moveTo(px, k % 2 ? yRoof(px) + th : cord(px)); g.lineTo(px + h * 0.08, k % 2 ? cord(px + h * 0.08) : yRoof(px + h * 0.08) + th); }
    g.stroke();
    if (noche > 0.3) { g.fillStyle = '#ffe6b0'; for (let px = cx - half * 0.8; px <= cx + half * 0.81; px += half * 0.2) { g.beginPath(); g.arc(px, cord(px) + h * 0.01, Math.max(0.6, h * 0.012), 0, 6.283); g.fill(); halo(g, px, cord(px) + h * 0.03, h * 0.12, 0.35 * noche); } }
    // el techo en arco rebajado, con el brillo de la chapa arriba
    g.fillStyle = acero; g.beginPath();
    for (let i = 0; i <= 40; i++) { const px = cx - half + 2 * half * i / 40; i ? g.lineTo(px, yRoof(px)) : g.moveTo(px, yRoof(px)); }
    for (let i = 40; i >= 0; i--) { const px = cx - half + 2 * half * i / 40; g.lineTo(px, yRoof(px) + th); }
    g.closePath(); g.fill();
    g.strokeStyle = claro(acero, 0.3); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let i = 0; i <= 40; i++) { const px = cx - half + 2 * half * i / 40; i ? g.lineTo(px, yRoof(px) + h * 0.004) : g.moveTo(px, yRoof(px) + h * 0.004); } g.stroke();
    // el letrero negro con las letras doradas
    rect(cx - h * 0.52, yTop - h * 0.05, h * 1.04, h * 0.13, acero); rect(cx - h * 0.52, yTop - h * 0.05, h * 1.04, Math.max(0.5, h * 0.008), claro(acero, 0.3));
    textoHito(g, 'HOHENAU', cx, yTop + h * 0.017, h * 0.94, h * 0.11, oro, 800);
  }

  // --- Katueté: la Municipalidad: el edificio rojo de dos plantas con techo de tejas a cuatro aguas, el balcón con baranda, el letrero
  // blanco MUNICIPALIDAD DE KATUETE, los mástiles con las banderas, los cercos de ligustro recortados y el caminito de tierra colorada ---
  function katueteEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.05, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('katuete', x - h * 2.2, y0, h * 4.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarKatuete(g, x, base, h, noche, kNb, T, yAgua));
    const mx = x + h * 0.78;                                         // los mástiles: la bandera paraguaya flamea en el más alto
    banderaHito(mx + h * 0.006, base - h * 0.98, h * 0.2, h * 0.12, t, anim, noche, kNb, 0.3);
  }
  function armarKatuete(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const rojo = paredHito('#c23b2d', noche, kNb, T), rojoOsc = oscuro(rojo, 0.2), teja = colHito('#a3422c', noche, kNb, T), blanco = paredHito('#f6f3ec', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#3a2a26', rojo, 0.12), seto = colHito('#3f7d2e', noche, kNb, T, 0.12, 0.5), tierra = colHito('#b5532f', noche, kNb, T, 0.12, 0.5);
    const cx = x - h * 0.08, bw = h * 0.9, x1 = cx - bw / 2, x2 = cx + bw / 2, yF = base - h * 0.27, yT = base - h * 0.52, yR = base - h * 0.66;
    if (noche > 0.05) halo(g, cx, base - h * 0.3, h * 1.3, 0.28 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.55, x + h * 1.35, px => base - h * (0.78 + 0.08 * Math.sin(px * 0.13)), h, T, 91, base, 10);   // el árbol grande de la derecha
    const techo = (a, b, yb, yc, sale) => { g.fillStyle = teja; g.beginPath(); g.moveTo(a - sale, yb); g.lineTo(a + (yb - yc) * 0.9, yc); g.lineTo(b - (yb - yc) * 0.9, yc); g.lineTo(b + sale, yb); g.closePath(); g.fill();
      g.strokeStyle = oscuro(teja, 0.2); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); const la = a + (yb - yc) * 0.9, lb = b - (yb - yc) * 0.9; for (let k = 1; k < 4; k++) { const v = k / 4, yy = yc + (yb - yc) * v; g.moveTo(la + (a - sale - la) * v, yy); g.lineTo(lb + (b + sale - lb) * v, yy); } g.stroke();
      rect(a - sale, yb - h * 0.004, b - a + 2 * sale, h * 0.016, blanco); };
    // las alas bajas a los costados
    rect(x1 - h * 0.42, base - h * 0.25, h * 0.42, h * 0.25, rojo); techo(x1 - h * 0.42, x1 + h * 0.02, base - h * 0.25, base - h * 0.34, h * 0.03);
    rect(x2, base - h * 0.23, h * 0.25, h * 0.23, rojoOsc); techo(x2 - h * 0.02, x2 + h * 0.25, base - h * 0.23, base - h * 0.31, h * 0.03);
    for (const wx of [x1 - h * 0.3, x1 - h * 0.14, x2 + h * 0.12]) rect(wx - h * 0.04, base - h * 0.18, h * 0.08, h * 0.11, vano);
    // el cuerpo de dos plantas
    rect(x1, yT, bw, base - yT, rojo); rect(x2 - bw * 0.06, yT, bw * 0.06, base - yT, rojoOsc);
    rect(x1, yF - h * 0.006, bw, h * 0.012, oscuro(rojo, 0.1));
    // la planta alta: las tres ventanas con marco blanco y el balcón con su baranda
    for (const k of [-0.3, 0, 0.3]) { const wx = cx + bw * k; rect(wx - h * 0.065, yT + h * 0.05, h * 0.13, h * 0.14, blanco); rect(wx - h * 0.055, yT + h * 0.06, h * 0.11, h * 0.12, vano); rect(wx - h * 0.003, yT + h * 0.06, h * 0.006, h * 0.12, blanco); }
    rect(cx - bw * 0.42, yF - h * 0.075, bw * 0.84, Math.max(0.6, h * 0.01), blanco);
    g.fillStyle = blanco; for (let px = cx - bw * 0.42; px <= cx + bw * 0.42 + 0.1; px += h * 0.04) g.fillRect(px, yF - h * 0.075, Math.max(0.4, h * 0.006), h * 0.06);
    // el letrero blanco con el escudo y el nombre
    rect(cx - bw * 0.46, yF + h * 0.006, bw * 0.92, h * 0.066, oscuro(blanco, 0.25)); rect(cx - bw * 0.455, yF + h * 0.01, bw * 0.91, h * 0.058, blanco);
    { const ex = cx - bw * 0.39, ey = yF + h * 0.039, r = h * 0.022; g.fillStyle = colHito('#2c5aa0', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(ex, ey, r, 0, 6.283); g.fill();
      g.fillStyle = blanco; g.beginPath(); g.arc(ex, ey, r * 0.62, 0, 6.283); g.fill(); g.fillStyle = colHito('#d9a520', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(ex, ey, r * 0.3, 0, 6.283); g.fill(); }
    textoHito(g, 'MUNICIPALIDAD DE KATUETE', cx + bw * 0.04, yF + h * 0.04, bw * 0.76, h * 0.042, colHito('#1f1f1f', noche, kNb, T, 0.05, 0.2), 800);
    // la planta baja: la entrada y las ventanas
    rect(cx - h * 0.09, base - h * 0.19, h * 0.18, h * 0.19, vano); rect(cx - h * 0.003, base - h * 0.19, h * 0.006, h * 0.19, oscuro(rojo, 0.3));
    for (const k of [-0.33, 0.33]) rect(cx + bw * k - h * 0.05, base - h * 0.17, h * 0.1, h * 0.1, vano);
    // el techo de tejas a cuatro aguas
    techo(x1, x2, yT, yR, h * 0.05);
    // los mástiles (la bandera paraguaya se dibuja aparte, flameando) y una bandera blanca quieta en el otro
    const mx = x + h * 0.78, metal = colHito('#d8d8d4', noche, kNb, T);
    rect(mx - h * 0.006, base - h * 0.98, h * 0.012, h * 0.98, metal); rect(mx + h * 0.12 - h * 0.005, base - h * 0.9, h * 0.01, h * 0.9, metal);
    g.fillStyle = mezcla(blanco, '#dedad0', 0.3); g.beginPath(); g.moveTo(mx + h * 0.125, base - h * 0.9); g.quadraticCurveTo(mx + h * 0.2, base - h * 0.93, mx + h * 0.27, base - h * 0.9); g.lineTo(mx + h * 0.27, base - h * 0.79); g.quadraticCurveTo(mx + h * 0.2, base - h * 0.82, mx + h * 0.125, base - h * 0.79); g.closePath(); g.fill();
    // el caminito de tierra colorada, los cercos de ligustro recortados y las palmeritas de la entrada
    g.fillStyle = tierra; g.beginPath(); g.moveTo(cx - h * 0.07, base); g.lineTo(cx + h * 0.07, base); g.lineTo(cx + h * 0.14, base + h * 0.07); g.lineTo(cx - h * 0.14, base + h * 0.07); g.closePath(); g.fill();
    palmeraHito(g, cx - h * 0.15, base, h * 0.17, colHito('#3d6b30', noche, kNb, T)); palmeraHito(g, cx + h * 0.15, base, h * 0.17, colHito('#3d6b30', noche, kNb, T));   // bajitas, para no tapar el letrero
    for (const [a, b] of [[x1 - h * 0.5, cx - h * 0.1], [cx + h * 0.1, x + h * 0.95]]) { rect(a, base - h * 0.055, b - a, h * 0.07, seto); rect(a, base - h * 0.055, b - a, h * 0.014, claro(seto, 0.16)); g.fillStyle = oscuro(seto, 0.2); for (let px = a + h * 0.1; px < b; px += h * 0.16) g.fillRect(px, base - h * 0.05, Math.max(0.4, h * 0.006), h * 0.065); }
  }

  // --- Bahía Negra: el cartel de bienvenida a orillas del río Paraguay: la tabla blanca gastada con el logo del jabirú, «Bienvenidos a» y
  // BAHIA NEGRA en letras azules, sobre dos postes pintados de rojo, blanco y azul abajo; los postes viejos de la orilla y los caballos pastando ---
  function bahiaNegraEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 0.9;
    hitoPre('bahianegra', x - h * 2.2, y0, h * 4.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarBahiaNegra(g, x, base, h, noche, kNb, T, yAgua));
  }
  function caballoHito(g, px, py, s, dir, col, pastando) {          // un caballo de costado (dir 1 mira a la derecha); pastando: la cabeza baja
    const osc = oscuro(col, 0.3);
    g.save(); g.translate(px, py); g.scale(dir, 1);
    g.strokeStyle = osc; g.lineCap = 'round'; g.lineWidth = Math.max(0.6, s * 0.07); g.beginPath();
    for (const lx of [-0.3, -0.2, 0.22, 0.32]) { g.moveTo(lx * s, -s * 0.42); g.lineTo(lx * s + (lx > 0 ? 0.02 : -0.02) * s, 0); } g.stroke();
    g.fillStyle = col; g.beginPath(); g.ellipse(0, -s * 0.52, s * 0.42, s * 0.16, 0, 0, 6.283); g.fill();
    g.beginPath(); if (pastando) { g.moveTo(s * 0.3, -s * 0.62); g.quadraticCurveTo(s * 0.55, -s * 0.5, s * 0.62, -s * 0.12); g.lineTo(s * 0.5, -s * 0.1); g.quadraticCurveTo(s * 0.45, -s * 0.4, s * 0.25, -s * 0.45); }
    else { g.moveTo(s * 0.28, -s * 0.62); g.lineTo(s * 0.5, -s * 0.95); g.lineTo(s * 0.72, -s * 0.8); g.lineTo(s * 0.5, -s * 0.75); g.lineTo(s * 0.36, -s * 0.45); }
    g.closePath(); g.fill();
    g.strokeStyle = osc; g.lineWidth = Math.max(0.6, s * 0.06); g.beginPath(); g.moveTo(-s * 0.4, -s * 0.58); g.quadraticCurveTo(-s * 0.55, -s * 0.45, -s * 0.5, -s * 0.22); g.stroke();   // la cola
    g.restore();
  }
  function armarBahiaNegra(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const tabla = paredHito('#ebe8de', noche, kNb, T), borde = colHito('#55555a', noche, kNb, T), poste = colHito('#8b7a64', noche, kNb, T, 0.1, 0.45);
    const azul = colHito('#2445a6', noche, kNb, T, 0.05, 0.3), arena = mezcla(oscuro(T[1], 0.06), colHito('#c9b68e', noche, kNb, T, 0.12, 0.45), 0.6);
    lomaHito(g, x, base, h * 1.5, h, yAgua, arena);
    g.fillStyle = oscuro(arena, 0.08); g.beginPath(); g.ellipse(x + h * 0.3, base + (yAgua - base) * 0.45, h * 0.9, h * 0.03, 0, 0, 6.283); g.fill();
    // los postes viejos de la orilla y los dos caballos pastando
    for (const [dx, al] of [[0.95, 0.12], [1.12, 0.09], [-0.95, 0.1]]) { rect(x + h * dx - h * 0.018, base + h * 0.02 - h * al, h * 0.036, h * al, poste); rect(x + h * dx - h * 0.018, base + h * 0.02 - h * al, h * 0.036, h * 0.008, claro(poste, 0.2)); }
    const pelo = colHito('#7a4a2c', noche, kNb, T, 0.08, 0.5);
    caballoHito(g, x + h * 0.05, base + h * 0.06, h * 0.2, 1, oscuro(pelo, 0.15), true); caballoHito(g, x + h * 0.55, base + h * 0.05, h * 0.22, -1, pelo, true);
    // el cartel: la tabla, los dos postes tricolores a la misma distancia de las puntas
    const ax = x - h * 0.95, bx = x + h * 0.95, aT = base - h * 0.7, bT = aT, aH = h * 0.24, bH = aH;   // la tabla derecha, a nivel
    for (const [px, top] of [[ax + (bx - ax) * 0.17, aT + aH * 0.5], [bx - (bx - ax) * 0.17, bT + bH * 0.5]]) {
      rect(px - h * 0.024, top, h * 0.048, base - top, poste);
      [['#d52b1e', 0], ['#ffffff', 1], ['#0038a8', 2]].forEach(([c, k]) => rect(px - h * 0.025, base - h * 0.2 + k * h * 0.05, h * 0.05, h * 0.05, colHito(c, noche, kNb, T, 0.05, 0.4)));
    }
    g.fillStyle = borde; g.beginPath(); g.moveTo(ax - h * 0.012, aT - h * 0.012); g.lineTo(bx + h * 0.012, bT - h * 0.01); g.lineTo(bx + h * 0.012, bT + bH + h * 0.01); g.lineTo(ax - h * 0.012, aT + aH + h * 0.012); g.closePath(); g.fill();
    g.fillStyle = tabla; g.beginPath(); g.moveTo(ax, aT); g.lineTo(bx, bT); g.lineTo(bx, bT + bH); g.lineTo(ax, aT + aH); g.closePath(); g.fill();
    g.strokeStyle = oscuro(tabla, 0.1); g.lineWidth = Math.max(0.4, h * 0.004); g.beginPath(); for (const v of [0.33, 0.66]) { g.moveTo(ax, aT + aH * v); g.lineTo(bx, bT + bH * v); } g.stroke();   // las juntas de las tablas
    // lo escrito, siguiendo la inclinación de la tabla
    g.save(); g.transform(1, (bT - aT) / (bx - ax), 0, 1, ax, aT);
    const L = bx - ax, Hm = (aH + bH) / 2;
    { const lx = h * 0.17, ly = aH * 0.5, r = aH * 0.36;                                     // el logo: aro naranja y negro, y el jabirú
      g.fillStyle = colHito('#e2872a', noche, kNb, T, 0.05, 0.35); g.beginPath(); g.arc(lx, ly, r, 0, 6.283); g.fill();
      g.fillStyle = colHito('#1b1b1d', noche, kNb, T, 0.05, 0.2); g.beginPath(); g.arc(lx, ly, r * 0.8, 0, 6.283); g.fill();
      g.fillStyle = tabla; g.beginPath(); g.arc(lx, ly, r * 0.6, 0, 6.283); g.fill();
      g.strokeStyle = colHito('#1b1b1d', noche, kNb, T, 0.05, 0.2); g.lineWidth = Math.max(0.5, r * 0.09); g.lineCap = 'round'; g.beginPath();
      g.moveTo(lx - r * 0.25, ly + r * 0.05); g.quadraticCurveTo(lx, ly - r * 0.05, lx + r * 0.2, ly + r * 0.05); g.moveTo(lx + r * 0.15, ly + r * 0.02); g.quadraticCurveTo(lx + r * 0.2, ly - r * 0.35, lx + r * 0.05, ly - r * 0.4); g.lineTo(lx + r * 0.35, ly - r * 0.3);
      g.moveTo(lx - r * 0.05, ly + r * 0.08); g.lineTo(lx - r * 0.1, ly + r * 0.45); g.moveTo(lx + r * 0.05, ly + r * 0.08); g.lineTo(lx + r * 0.05, ly + r * 0.45); g.stroke(); }
    // «Bienvenidos a» arriba, a la izquierda; el nombre debajo, centrado entre el logo y la punta, sin pisarse
    textoHito(g, 'Bienvenidos a', h * 0.5, Hm * 0.22, h * 0.32, Hm * 0.22, colHito('#2a2a2e', noche, kNb, T, 0.05, 0.3), 600, 'italic');
    textoHito(g, 'BAHIA NEGRA', (h * 0.34 + L - h * 0.06) / 2, Hm * 0.64, L - h * 0.44, Hm * 0.48, azul, 800);
    g.restore();
  }

  // --- Mariscal Estigarribia: el monumento de la entrada, en el Chaco: el muro verde con el cuadro, los carteles negros, el mástil, el cañón
  // antiguo y el blindado a los costados, la fila de postes rojos, blancos y azules a cada lado del camino, los faroles y la tierra seca ---
  function mcalEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.0;
    hitoPre('mcal', x - h * 2.3, y0, h * 4.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarMcal(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarMcal(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const verde = colHito('#2f6b3c', noche, kNb, T, 0.08, 0.4), negro = colHito('#1d1f22', noche, kNb, T, 0.05, 0.2), oliva = colHito('#4f5b3a', noche, kNb, T, 0.08, 0.45);
    const tierra = mezcla(oscuro(T[1], 0.05), colHito('#c4ad82', noche, kNb, T, 0.12, 0.45), 0.6), ripio = colHito('#8f8a80', noche, kNb, T, 0.1, 0.45), metal = colHito('#9aa0a6', noche, kNb, T);
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.2, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, tierra);
    copasPerfil(g, x - h * 1.65, x - h * 1.05, px => base - h * (0.62 + 0.06 * Math.sin(px * 0.3)), h, T, 101, base - h * 0.2, 5);   // el algarrobo de la izquierda
    rect(x - h * 1.36, base - h * 0.32, h * 0.04, h * 0.32, colHito('#5a4636', noche, kNb, T));
    // el camino de ripio que llega al monumento
    g.fillStyle = ripio; g.beginPath(); g.moveTo(x - h * 0.12, base - h * 0.02); g.lineTo(x + h * 0.12, base - h * 0.02); g.lineTo(x + h * 0.3, base + h * 0.08); g.lineTo(x - h * 0.3, base + h * 0.08); g.closePath(); g.fill();
    // los faroles altos
    for (const s of [-1, 1]) { const fx = x + s * h * 0.95; rect(fx - h * 0.008, base - h * 0.8, h * 0.016, h * 0.8, metal); rect(fx - h * 0.05 * (s < 0 ? 0 : 1), base - h * 0.8, h * 0.05, h * 0.012, metal); const lx = fx + s * h * 0.045; rect(lx - h * 0.02, base - h * 0.79, h * 0.04, h * 0.02, noche > 0.3 ? '#fff0c8' : metal); if (noche > 0.3) halo(g, lx, base - h * 0.76, h * 0.25, 0.4 * noche); }
    // el mástil del medio y los carteles negros sobre sus postes
    rect(x - h * 0.008, base - h * 0.85, h * 0.016, h * 0.85, negro);
    for (const [dx, yy, w] of [[-0.32, 0.5, 0.14], [0, 0.56, 0.2], [0.32, 0.5, 0.14]]) { rect(x + h * dx - h * 0.006, base - h * yy, h * 0.012, h * yy, negro); rect(x + h * dx - h * w / 2, base - h * yy - h * 0.035, h * w, h * 0.055, negro); g.fillStyle = colHito('#e8e8e8', noche, kNb, T, 0.05, 0.35); g.fillRect(x + h * dx - h * w * 0.35, base - h * yy - h * 0.014, h * w * 0.7, Math.max(0.4, h * 0.008)); }
    // el muro verde con el cuadro y las dos placas
    rect(x - h * 0.38, base - h * 0.06, h * 0.76, h * 0.06, verde); rect(x - h * 0.38, base - h * 0.065, h * 0.76, h * 0.01, claro(verde, 0.2));
    rect(x - h * 0.22, base - h * 0.32, h * 0.44, h * 0.27, verde); rect(x - h * 0.22, base - h * 0.325, h * 0.44, h * 0.012, claro(verde, 0.2));
    rect(x - h * 0.16, base - h * 0.29, h * 0.32, h * 0.19, colHito('#7a5a3c', noche, kNb, T)); rect(x - h * 0.15, base - h * 0.28, h * 0.3, h * 0.17, paredHito('#e5d8b4', noche, kNb, T));
    g.fillStyle = colHito('#8a6a48', noche, kNb, T); g.beginPath(); g.arc(x - h * 0.07, base - h * 0.215, h * 0.035, 0, 6.283); g.fill(); g.fillRect(x - h * 0.11, base - h * 0.18, h * 0.08, h * 0.06);   // el retrato
    g.fillStyle = colHito('#9c8460', noche, kNb, T); for (let k = 0; k < 4; k++) g.fillRect(x + h * 0.02, base - h * 0.25 + k * h * 0.035, h * 0.1, Math.max(0.5, h * 0.012));        // el texto de la placa
    for (const s of [-1, 1]) rect(x + s * h * 0.3 - h * 0.05, base - h * 0.17, h * 0.1, h * 0.11, negro);
    // el cañón antiguo a la izquierda y el blindado a la derecha
    { const cxn = x - h * 0.62, cy = base - h * 0.01;
      g.strokeStyle = oliva; g.lineCap = 'round'; g.lineWidth = Math.max(1, h * 0.035); g.beginPath(); g.moveTo(cxn + h * 0.02, cy - h * 0.08); g.lineTo(cxn - h * 0.28, cy - h * 0.2); g.stroke();   // el caño
      g.lineWidth = Math.max(0.8, h * 0.02); g.beginPath(); g.moveTo(cxn, cy - h * 0.07); g.lineTo(cxn + h * 0.2, cy); g.stroke();                                                    // la cola de la cureña
      rect(cxn - h * 0.06, cy - h * 0.13, h * 0.12, h * 0.07, oliva);
      for (const dx of [-0.04, 0.05]) { g.fillStyle = oscuro(oliva, 0.35); g.beginPath(); g.arc(cxn + h * dx, cy - h * 0.055, h * 0.055, 0, 6.283); g.fill(); g.fillStyle = oliva; g.beginPath(); g.arc(cxn + h * dx, cy - h * 0.055, h * 0.022, 0, 6.283); g.fill(); } }
    { const bxn = x + h * 0.64, by = base - h * 0.01;
      rect(bxn - h * 0.22, by - h * 0.16, h * 0.44, h * 0.1, oliva); g.fillStyle = oliva; g.beginPath(); g.moveTo(bxn + h * 0.22, by - h * 0.16); g.lineTo(bxn + h * 0.3, by - h * 0.11); g.lineTo(bxn + h * 0.3, by - h * 0.06); g.lineTo(bxn + h * 0.22, by - h * 0.06); g.closePath(); g.fill();
      rect(bxn - h * 0.1, by - h * 0.24, h * 0.18, h * 0.08, claro(oliva, 0.06)); g.strokeStyle = oliva; g.lineWidth = Math.max(0.8, h * 0.018); g.beginPath(); g.moveTo(bxn + h * 0.08, by - h * 0.205); g.lineTo(bxn + h * 0.32, by - h * 0.215); g.stroke();
      rect(bxn - h * 0.06, by - h * 0.215, h * 0.05, h * 0.03, oscuro(oliva, 0.35));
      for (const dx of [-0.15, 0, 0.15]) { g.fillStyle = oscuro(oliva, 0.45); g.beginPath(); g.arc(bxn + h * dx, by - h * 0.05, h * 0.05, 0, 6.283); g.fill(); g.fillStyle = oscuro(oliva, 0.1); g.beginPath(); g.arc(bxn + h * dx, by - h * 0.05, h * 0.02, 0, 6.283); g.fill(); } }
    // los postes rojos, blancos y azules a los dos lados del camino
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const px = x + s * h * (0.2 + i * 0.13), py = base + h * (0.07 - i * 0.012), al = h * (0.12 - i * 0.012), w = h * 0.026;
      ['#d52b1e', '#ffffff', '#1d4fa8', '#d52b1e', '#ffffff'].forEach((c, k) => rect(px - w / 2, py - al + al * k / 5, w, al / 5 + 0.3, colHito(c, noche, kNb, T, 0.05, 0.4)));
    }
  }

  // --- Ayolas: la represa de Yacyretá sobre el río Paraná: la larga casa de máquinas clara que cruza el río, con la fila de ventanitas y las
  // bocas por donde sale el agua con espuma, el edificio de control en la punta y, a la derecha, el terraplén verde que sigue hasta perderse ---
  function yacyretaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, h = tamHito(), y0 = yAgua - h * 0.75;
    hitoPre('yacyreta', eW * 0.0, y0, eW, yAgua + 4 - y0, noche, kNb, T, g => armarYacyreta(g, h, noche, kNb, T, yAgua));
  }
  function armarYacyreta(g, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h), xa = eW * 0.24, xb = eW * 0.9, yP = yAgua - h * 0.01, H0 = h * 0.58;
    const alto = px => H0 * (1 - 0.45 * (px - xa) / (xb - xa)), cresta = px => yP - alto(px);
    const claroH = colHito('#dedcd5', noche, kNb, T, 0.12, 0.55), baseH = colHito('#9c9a94', noche, kNb, T, 0.12, 0.55), techoH = colHito('#5c6067', noche, kNb, T, 0.1, 0.5);
    const vent = noche > 0.3 ? luzHito(noche, 0.85) : colHito('#3c4350', noche, kNb, T), espuma = mezcla('#f4f7f8', NOCHE_HITO, noche * 0.55);
    // el terraplén verde que sigue a la derecha, con el camino arriba, y la orilla de la izquierda
    g.fillStyle = oscuro(T[1], 0.04); g.beginPath(); g.moveTo(xb - h * 0.05, yP); g.lineTo(xb, cresta(xb) + alto(xb) * 0.25); g.lineTo(eW, cresta(xb) + alto(xb) * 0.45); g.lineTo(eW, yP); g.closePath(); g.fill();
    g.strokeStyle = colHito('#c9c3b2', noche, kNb, T); g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(xb, cresta(xb) + alto(xb) * 0.27); g.lineTo(eW, cresta(xb) + alto(xb) * 0.47); g.stroke();
    g.fillStyle = oscuro(T[1], 0.1); g.beginPath(); g.moveTo(0, yP); g.lineTo(0, yP - h * 0.12); g.lineTo(xa - h * 0.15, yP - h * 0.08); g.lineTo(xa, yP); g.closePath(); g.fill();
    copasPerfil(g, 0, xa - h * 0.2, px => yP - h * (0.2 + 0.03 * Math.sin(px * 0.2)), h, T, 111, yP, 3);
    // la casa de máquinas: la base oscura con las bocas, el cuerpo claro con las ventanitas, el techo y las juntas de cada unidad
    const nU = 16;
    for (let k = 0; k < nU; k++) {
      const p1 = xa + (xb - xa) * k / nU, p2 = xa + (xb - xa) * (k + 1) / nU, bw = p2 - p1, a1 = alto(p1), a2 = alto(p2);
      const quad = (f1, f2, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(p1, yP - a1 * f1); g.lineTo(p2, yP - a2 * f1); g.lineTo(p2, yP - a2 * f2); g.lineTo(p1, yP - a1 * f2); g.closePath(); g.fill(); };
      quad(0, 0.42, baseH); quad(0.42, 0.9, claroH); quad(0.9, 1, techoH);
      g.fillStyle = oscuro(baseH, 0.45); g.beginPath(); g.moveTo(p1 + bw * 0.2, yP); g.lineTo(p1 + bw * 0.2, yP - a1 * 0.2); g.lineTo(p2 - bw * 0.2, yP - a2 * 0.2); g.lineTo(p2 - bw * 0.2, yP); g.closePath(); g.fill();   // la boca del agua
      g.fillStyle = vent; for (const v of [0.22, 0.44, 0.66]) for (const f of [0.58, 0.72, 0.84]) { const wx = p1 + bw * v, aw = alto(wx); g.fillRect(wx, yP - aw * f, Math.max(0.6, bw * 0.13), Math.max(0.6, aw * 0.06)); }
      g.fillStyle = oscuro(claroH, 0.12); g.fillRect(p1, yP - a1 * 0.9, Math.max(0.4, bw * 0.06), a1 * 0.48);                         // la junta entre unidades
    }
    g.strokeStyle = oscuro(techoH, 0.2); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(xa, cresta(xa) + alto(xa) * 0.42); g.lineTo(xb, cresta(xb) + alto(xb) * 0.42); g.stroke();   // la cornisa
    // el edificio de control, más alto, en la punta izquierda, con la torrecita naranja
    { const c1 = xa - h * 0.16, c2 = xa + h * 0.02, ct = yP - H0 * 1.3;
      rect(c1, ct, c2 - c1, yP - ct, claroH); rect(c1, ct, c2 - c1, h * 0.03, techoH); rect(c2 - h * 0.03, ct, h * 0.03, yP - ct, oscuro(claroH, 0.15));
      g.fillStyle = vent; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.fillRect(c1 + h * (0.02 + c * 0.045), ct + h * (0.06 + r * 0.09), h * 0.025, h * 0.04);
      rect(c1 - h * 0.08, yP - h * 0.14, h * 0.07, h * 0.14, colHito('#d9773a', noche, kNb, T, 0.1, 0.45)); rect(c1 - h * 0.085, yP - h * 0.15, h * 0.08, h * 0.015, colHito('#f2f0ea', noche, kNb, T)); }
    // la espuma del agua que sale por las bocas
    g.fillStyle = espuma; g.globalAlpha = 0.75; g.beginPath();
    for (let k = 0; k < nU; k++) { const p = xa + (xb - xa) * (k + 0.5) / nU, bw = (xb - xa) / nU, e = 1 - 0.45 * k / nU; g.moveTo(p + bw * 0.4, yP + h * 0.012); g.ellipse(p, yP + h * 0.012, bw * 0.42, h * 0.018 * e, 0, 0, 6.283); }
    g.fill(); g.globalAlpha = 1;
    if (noche > 0.3) for (let k = 0; k <= 4; k++) { const p = xa + (xb - xa) * k / 4; g.fillStyle = '#ffe8b8'; g.beginPath(); g.arc(p, cresta(p) - h * 0.01, Math.max(0.6, h * 0.01), 0, 6.283); g.fill(); halo(g, p, cresta(p), h * 0.12, 0.35 * noche); }
  }

  // --- San Ignacio (Misiones): la iglesia de San Ignacio de Loyola, color crema, simétrica: la torre del medio con el gran portal en
  // arco, el rosetón, las tres ventanitas, el campanario con la campana y la cupulita con linterna y cruz; las alas de los costados con
  // las ventanas en arco de a tres, las puertas en arco y la balaustrada con pináculos; delante, el camino de baldosas entre los cercos ---
  function sanIgnacioEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 1.4;
    hitoPre('sanignacio', x - h * 1.6, y0, h * 3.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSanIgnacio(g, x, base, h, noche, kNb, T, yAgua));
  }
  function balaustradaHito(g, x1, x2, y, hh, col, h) {                // pasamano, zócalo y balaustres
    g.fillStyle = col; g.fillRect(x1, y - hh, x2 - x1, hh * 0.22); g.fillRect(x1, y - hh * 0.2, x2 - x1, hh * 0.2);
    const n = Math.max(2, Math.round((x2 - x1) / (h * 0.03)));
    for (let i = 0; i < n; i++) { const px = x1 + (x2 - x1) * (i + 0.5) / n; g.fillRect(px - h * 0.006, y - hh * 0.8, h * 0.012, hh * 0.62); }
  }
  function pinaculoHito(g, px, y, hh, col) {                         // el pináculo: pedestal y punta
    g.fillStyle = col; g.fillRect(px - hh * 0.2, y - hh * 0.45, hh * 0.4, hh * 0.45);
    g.beginPath(); g.moveTo(px - hh * 0.15, y - hh * 0.45); g.lineTo(px, y - hh); g.lineTo(px + hh * 0.15, y - hh * 0.45); g.closePath(); g.fill();
  }
  function armarSanIgnacio(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const pared = paredHito('#e3c48c', noche, kNb, T), lado = oscuro(pared, 0.13), moldura = paredHito('#f4e7c8', noche, kNb, T), sombra = oscuro(pared, 0.3);
    const hueco = noche > 0.3 ? luzHito(noche, 0.9) : mezcla(oscuro(pared, 0.55), '#3a3a48', 0.35), madera = colHito('#6e4a2c', noche, kNb, T, 0.08, 0.3);
    const seto = colHito('#2f5d2a', noche, kNb, T, 0.1, 0.5), baldosa = colHito('#a0574a', noche, kNb, T, 0.12, 0.5), oro = noche > 0.3 ? '#ffe7a8' : '#b8933e';
    const fw = h * 1.7, cw = h * 0.44, tw = h * 0.26, yW = base - h * 0.42, yC = base - h * 0.64, yV = base - h * 0.9, yB = base - h * 1.1;
    if (noche > 0.05) halo(g, x, base - h * 0.45, h * 0.95, 0.3 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    // los pinos altos de atrás, a los dos lados
    copasPerfil(g, x - fw * 0.75, x - fw * 0.32, px => base - h * (0.68 + 0.1 * Math.sin(px * 0.12)), h, T, 101, base - h * 0.3, 8);
    copasPerfil(g, x + fw * 0.32, x + fw * 0.75, px => base - h * (0.72 + 0.1 * Math.sin(px * 0.1)), h, T, 102, base - h * 0.3, 8);
    // las alas: pared, pilastras, ventanas de a tres arriba, puertas en arco abajo, cornisa, balaustrada y pináculos
    rect(x - fw / 2, yW, fw, base - yW, pared); rect(x + fw / 2 - fw * 0.03, yW, fw * 0.03, base - yW, lado);
    rect(x - fw / 2, base - h * 0.22, fw, h * 0.014, moldura);
    for (const s of [-1, 1]) {
      for (const u of [0.18, 0.34, 0.5]) rect(x + s * fw * u - h * 0.012 - (u === 0.5 ? s * h * 0.012 : 0), yW, h * 0.024, base - yW, moldura);
      for (const u of [0.26, 0.42]) {
        const wx = x + s * fw * u;
        g.fillStyle = moldura; arcoV(wx, base - h * 0.27, h * 0.15, h * 0.11);                 // las tres ventanitas en arco con su marco
        for (const d of [-1, 0, 1]) { g.fillStyle = hueco; arcoV(wx + d * h * 0.042, base - h * 0.28, h * 0.026, h * 0.08); }
        g.fillStyle = moldura; arcoV(wx, base, h * 0.12, h * 0.17); g.fillStyle = noche > 0.3 ? luzHito(noche, 0.8) : sombra; arcoV(wx, base, h * 0.095, h * 0.155);   // la puerta
        if (noche < 0.3) { g.fillStyle = madera; g.fillRect(wx - h * 0.035, base - h * 0.1, h * 0.07, h * 0.1); }
      }
    }
    rect(x - fw / 2 - h * 0.01, yW - h * 0.012, fw + h * 0.02, h * 0.02, moldura);
    balaustradaHito(g, x - fw / 2, x - cw / 2, yW - h * 0.012, h * 0.055, moldura, h); balaustradaHito(g, x + cw / 2, x + fw / 2, yW - h * 0.012, h * 0.055, moldura, h);
    for (const s of [-1, 1]) for (const u of [0.18, 0.5]) pinaculoHito(g, x + s * (fw * u - (u === 0.5 ? h * 0.012 : 0)), yW - h * 0.06, h * 0.07, moldura);
    // el cuerpo del medio: el portal en arco hondo, el rosetón y el remate en curva
    rect(x - cw / 2, yC, cw, base - yC, pared); rect(x + cw / 2 - cw * 0.06, yC, cw * 0.06, base - yC, lado);
    for (const s of [-1, 1]) { rect(x + s * cw * 0.44 - h * 0.014, yC, h * 0.028, base - yC, moldura); rect(x + s * cw * 0.3 - h * 0.01, base - h * 0.3, h * 0.02, h * 0.3, moldura); }
    g.fillStyle = moldura; arcoV(x, base, cw * 0.5, h * 0.33); g.fillStyle = sombra; arcoV(x, base, cw * 0.42, h * 0.3);
    g.fillStyle = noche > 0.3 ? luzHito(noche) : madera; arcoV(x, base, cw * 0.3, h * 0.22);
    g.fillStyle = moldura; g.beginPath(); g.arc(x, base - h * 0.43, h * 0.065, 0, 6.283); g.fill();
    g.fillStyle = noche > 0.3 ? luzHito(noche, 0.9) : mezcla(sombra, '#7a5a3a', 0.3); g.beginPath(); g.arc(x, base - h * 0.43, h * 0.05, 0, 6.283); g.fill();
    g.strokeStyle = moldura; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(x, base - h * 0.43); g.lineTo(x + Math.cos(a) * h * 0.05, base - h * 0.43 + Math.sin(a) * h * 0.05); } g.stroke();
    rect(x - cw / 2 - h * 0.012, yC - h * 0.006, cw + h * 0.024, h * 0.02, moldura);
    g.fillStyle = pared; g.beginPath(); g.moveTo(x - cw * 0.38, yC); g.quadraticCurveTo(x, yC - h * 0.12, x + cw * 0.38, yC); g.closePath(); g.fill();
    for (const s of [-1, 1]) pinaculoHito(g, x + s * cw * 0.44, yC - h * 0.005, h * 0.07, moldura);
    // la torre: las tres ventanitas, la balaustrada, el campanario con la campana, la otra balaustrada y la cupulita con linterna y cruz
    rect(x - tw / 2, yV, tw, yC - yV, pared); rect(x + tw / 2 - tw * 0.08, yV, tw * 0.08, yC - yV, lado);
    for (const d of [-1, 0, 1]) { g.fillStyle = hueco; arcoV(x + d * tw * 0.27, yC - h * 0.08, tw * 0.15, h * 0.1); }
    rect(x - tw / 2 - h * 0.015, yV - h * 0.004, tw + h * 0.03, h * 0.018, moldura);
    balaustradaHito(g, x - tw / 2 - h * 0.01, x + tw / 2 + h * 0.01, yV - h * 0.004, h * 0.045, moldura, h);
    for (const s of [-1, 1]) pinaculoHito(g, x + s * (tw / 2 + h * 0.005), yV - h * 0.045, h * 0.06, moldura);
    const bw = tw * 0.78;
    rect(x - bw / 2, yB, bw, yV - yB - h * 0.045, pared); rect(x + bw / 2 - bw * 0.1, yB, bw * 0.1, yV - yB - h * 0.045, lado);
    for (const s of [-1, 1]) rect(x + s * bw * 0.4 - h * 0.01, yB, h * 0.02, yV - yB - h * 0.045, moldura);
    g.fillStyle = noche > 0.3 ? luzHito(noche, 0.8) : sombra; arcoV(x, yV - h * 0.06, bw * 0.45, h * 0.12);
    g.fillStyle = oro; g.beginPath(); g.moveTo(x - h * 0.025, yV - h * 0.085); g.quadraticCurveTo(x, yV - h * 0.15, x + h * 0.025, yV - h * 0.085); g.closePath(); g.fill();
    rect(x - bw / 2 - h * 0.012, yB - h * 0.004, bw + h * 0.024, h * 0.016, moldura);
    balaustradaHito(g, x - bw / 2 - h * 0.006, x + bw / 2 + h * 0.006, yB - h * 0.004, h * 0.035, moldura, h);
    for (const s of [-1, 1]) pinaculoHito(g, x + s * (bw / 2 + h * 0.004), yB - h * 0.035, h * 0.05, moldura);
    const rD = bw * 0.36, yD = yB - h * 0.06;
    rect(x - rD, yD, rD * 2, yB - yD - h * 0.02, pared);
    g.fillStyle = moldura; g.beginPath(); g.arc(x, yD, rD, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = claro(moldura, 0.25); g.beginPath(); g.arc(x - rD * 0.25, yD - rD * 0.1, rD * 0.45, Math.PI * 1.1, Math.PI * 1.6); g.lineTo(x - rD * 0.25, yD); g.closePath(); g.fill();
    rect(x - rD * 0.25, yD - rD - h * 0.04, rD * 0.5, h * 0.045, moldura);                               // la linterna
    cruz(x, yD - rD - h * 0.035, yD - rD - h * 0.13, h * 0.025, mezcla(mezcla('#5a5148', T[1], 0.1), NOCHE_HITO, noche * 0.3));
    // el camino de baldosas y los cercos recortados
    g.fillStyle = baldosa; g.beginPath(); g.moveTo(x - cw * 0.2, base); g.lineTo(x + cw * 0.2, base); g.lineTo(x + cw * 0.36, base + h * 0.09); g.lineTo(x - cw * 0.36, base + h * 0.09); g.closePath(); g.fill();
    for (const s of [-1, 1]) { const a = x + s * cw * 0.24, b = x + s * fw * 0.55; rect(Math.min(a, b), base - h * 0.04, Math.abs(b - a), h * 0.06, seto); rect(Math.min(a, b), base - h * 0.04, Math.abs(b - a), h * 0.012, claro(seto, 0.15)); }
  }

  // --- Caaguazú: la catedral de ladrillo con su frente de tres paños, cada uno con su gran mural (a la izquierda el santo, en el medio
  // la Virgen de manto azul, a la derecha la cruz), los remates curvos con las espadañas de las campanas, el alero bajo de la entrada, el ala
  // roja de la izquierda con las ventanas angostas, la torre de hormigón aparte, a la derecha, y la escalinata ancha delante ---
  function caaguazuEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.4;
    hitoPre('caaguazu', x - h * 2.1, y0, h * 4.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCaaguazu(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarCaaguazu(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const ladrillo = paredHito('#c07558', noche, kNb, T), ladOsc = oscuro(ladrillo, 0.18), rojo = paredHito('#b23a30', noche, kNb, T), bordo = colHito('#7e2a26', noche, kNb, T, 0.08, 0.35);
    const blanco = paredHito('#f2efe8', noche, kNb, T), hormigon = paredHito('#d6cfc0', noche, kNb, T), piedra = paredHito('#c9c3b8', noche, kNb, T);
    const vidrio = noche > 0.3 ? luzHito(noche) : mezcla('#2d3640', ladrillo, 0.1), oro = colHito('#c99a45', noche, kNb, T, 0.06, 0.35);
    const cx = x - h * 0.08, fw = h * 1.2, pw = fw / 3, yT = base - h * 0.6;
    if (noche > 0.05) halo(g, cx, base - h * 0.35, h * 1.0, 0.3 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, cx + fw * 0.45, cx + fw * 0.95, px => base - h * (0.62 + 0.08 * Math.sin(px * 0.11)), h, T, 111, base - h * 0.2, 7);   // los árboles de atrás, a la derecha
    // el ala roja de la izquierda, con las ventanas angostas blancas
    const xa = cx - fw / 2 - h * 0.62;
    rect(xa, base - h * 0.4, h * 0.62, h * 0.4, rojo); rect(xa, base - h * 0.42, h * 0.62, h * 0.025, oscuro(rojo, 0.25));
    for (let k = 0; k < 6; k++) { const px = xa + h * 0.06 + k * h * 0.095; rect(px, base - h * 0.36, h * 0.035, h * 0.3, noche > 0.3 ? luzHito(noche, 0.7) : blanco); rect(px, base - h * 0.22, h * 0.035, h * 0.012, oscuro(rojo, 0.1)); }
    // el edificio bajo de la derecha y la torre de hormigón aparte, con sus vanos y la cruz
    rect(cx + fw / 2, base - h * 0.2, h * 0.55, h * 0.2, piedra); rect(cx + fw / 2, base - h * 0.21, h * 0.55, h * 0.018, oscuro(piedra, 0.2));
    for (let k = 0; k < 4; k++) rect(cx + fw / 2 + h * 0.05 + k * h * 0.13, base - h * 0.15, h * 0.08, h * 0.09, vidrio);
    { const tx = cx + fw / 2 + h * 0.62, tw = h * 0.11, yt = base - h * 1.0;
      rect(tx - tw / 2, yt, tw, base - yt, hormigon); rect(tx + tw / 2 - tw * 0.25, yt, tw * 0.25, base - yt, oscuro(hormigon, 0.14));
      for (const k of [0, 1, 2]) rect(tx - tw * 0.28, yt + h * 0.06 + k * h * 0.13, tw * 0.56, h * 0.09, noche > 0.3 ? luzHito(noche, 0.6) : oscuro(hormigon, 0.45));
      rect(tx - tw / 2 - h * 0.008, yt - h * 0.012, tw + h * 0.016, h * 0.016, oscuro(hormigon, 0.08));
      cruz(tx, yt - h * 0.01, yt - h * 0.12, h * 0.03, oscuro(hormigon, 0.4)); }
    // los tres paños del frente con sus remates curvos y las espadañas
    rect(cx - fw / 2, yT, fw, base - yT, ladrillo);
    for (let i = 0; i < 3; i++) {
      const px = cx - fw / 2 + pw * i, mx = px + pw / 2, alto = i === 1 ? h * 0.2 : h * 0.12;
      g.fillStyle = ladrillo; g.beginPath(); g.moveTo(px, yT); g.lineTo(px, yT - h * 0.04); g.quadraticCurveTo(px + pw * 0.15, yT - h * 0.04, mx - pw * 0.18, yT - alto * 0.8);
      g.lineTo(mx - pw * 0.18, yT - alto); g.lineTo(mx + pw * 0.18, yT - alto); g.lineTo(mx + pw * 0.18, yT - alto * 0.8); g.quadraticCurveTo(px + pw * 0.85, yT - h * 0.04, px + pw, yT - h * 0.04); g.lineTo(px + pw, yT); g.closePath(); g.fill();
      g.strokeStyle = claro(ladrillo, 0.2); g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath(); g.moveTo(px, yT - h * 0.04); g.quadraticCurveTo(px + pw * 0.15, yT - h * 0.04, mx - pw * 0.18, yT - alto * 0.8); g.lineTo(mx - pw * 0.18, yT - alto); g.lineTo(mx + pw * 0.18, yT - alto); g.lineTo(mx + pw * 0.18, yT - alto * 0.8); g.quadraticCurveTo(px + pw * 0.85, yT - h * 0.04, px + pw, yT - h * 0.04); g.stroke();
      g.fillStyle = noche > 0.3 ? luzHito(noche, 0.8) : oscuro(ladrillo, 0.45); arcoV(mx, yT - alto * 0.25, pw * 0.16, alto * 0.55);   // la espadaña con su campana
      if (i !== 1) { g.fillStyle = oro; g.beginPath(); g.arc(mx, yT - alto * 0.45, pw * 0.04, Math.PI, 0); g.fill(); }
      rect(px + h * 0.005, yT, h * 0.012, base - yT, ladOsc);
    }
    cruz(cx, yT - h * 0.2, yT - h * 0.3, h * 0.03, colHito('#4a4440', noche, kNb, T, 0.1, 0.3));
    // los tres murales: el santo, la Virgen de manto azul y la cruz
    const yMb = base - h * 0.25, yMt = yT + h * 0.05;
    for (let i = 0; i < 3; i++) {
      const mx = cx - fw / 2 + pw * (i + 0.5), mw = pw * 0.8, r = mw / 2;
      g.fillStyle = claro(ladrillo, 0.15); g.beginPath(); g.moveTo(mx - r - h * 0.01, yMb); g.lineTo(mx - r - h * 0.01, yMt + r); g.arc(mx, yMt + r, r + h * 0.01, Math.PI, 0); g.lineTo(mx + r + h * 0.01, yMb); g.closePath(); g.fill();
      const fondo = i === 1 ? colHito('#c98d4a', noche, kNb, T, 0.06, 0.45) : colHito('#b78a52', noche, kNb, T, 0.06, 0.45);
      g.fillStyle = fondo; g.beginPath(); g.moveTo(mx - r, yMb); g.lineTo(mx - r, yMt + r); g.arc(mx, yMt + r, r, Math.PI, 0); g.lineTo(mx + r, yMb); g.closePath(); g.fill();
      g.save(); g.clip();
      const hm = yMb - yMt;
      if (i === 0) {                                                    // el santo de hábito pardo con los brazos abiertos
        g.fillStyle = colHito('#7a5a36', noche, kNb, T, 0.06, 0.45); g.beginPath(); g.moveTo(mx - r * 0.45, yMb); g.lineTo(mx - r * 0.25, yMt + hm * 0.35); g.lineTo(mx + r * 0.25, yMt + hm * 0.35); g.lineTo(mx + r * 0.45, yMb); g.closePath(); g.fill();
        g.lineWidth = Math.max(0.6, r * 0.14); g.strokeStyle = colHito('#7a5a36', noche, kNb, T, 0.06, 0.45); g.lineCap = 'round'; g.beginPath(); g.moveTo(mx - r * 0.7, yMt + hm * 0.38); g.lineTo(mx, yMt + hm * 0.42); g.lineTo(mx + r * 0.65, yMt + hm * 0.3); g.stroke();
        g.fillStyle = colHito('#e2b98e', noche, kNb, T, 0.06, 0.45); g.beginPath(); g.arc(mx, yMt + hm * 0.27, r * 0.15, 0, 6.283); g.fill();
        g.strokeStyle = colHito('#f1d68a', noche, kNb, T, 0.06, 0.35); g.lineWidth = Math.max(0.4, r * 0.05); g.beginPath(); g.arc(mx, yMt + hm * 0.27, r * 0.24, 0, 6.283); g.stroke();
        g.fillStyle = colHito('#5f7d4a', noche, kNb, T, 0.06, 0.45); g.fillRect(mx - r, yMb - hm * 0.12, r * 2, hm * 0.12);
      } else if (i === 1) {                                             // la Virgen: el manto azul, el vestido rojo, la cara y la corona de luz
        g.fillStyle = colHito('#f3d27a', noche, kNb, T, 0.06, 0.3); g.beginPath(); g.arc(mx, yMt + hm * 0.3, r * 0.55, 0, 6.283); g.fill();
        g.fillStyle = colHito('#c0392b', noche, kNb, T, 0.06, 0.45); g.beginPath(); g.moveTo(mx - r * 0.25, yMb); g.lineTo(mx - r * 0.12, yMt + hm * 0.38); g.lineTo(mx + r * 0.12, yMt + hm * 0.38); g.lineTo(mx + r * 0.25, yMb); g.closePath(); g.fill();
        g.fillStyle = colHito('#2f5fa8', noche, kNb, T, 0.06, 0.45); g.beginPath(); g.moveTo(mx - r * 0.65, yMb); g.quadraticCurveTo(mx - r * 0.4, yMt + hm * 0.4, mx - r * 0.12, yMt + hm * 0.22); g.lineTo(mx + r * 0.12, yMt + hm * 0.22); g.quadraticCurveTo(mx + r * 0.4, yMt + hm * 0.4, mx + r * 0.65, yMb); g.lineTo(mx + r * 0.25, yMb); g.lineTo(mx + r * 0.12, yMt + hm * 0.42); g.lineTo(mx - r * 0.12, yMt + hm * 0.42); g.lineTo(mx - r * 0.25, yMb); g.closePath(); g.fill();
        g.fillStyle = colHito('#e8c39a', noche, kNb, T, 0.06, 0.45); g.beginPath(); g.arc(mx, yMt + hm * 0.3, r * 0.13, 0, 6.283); g.fill();
        g.fillStyle = colHito('#d9cfb5', noche, kNb, T, 0.06, 0.45); g.beginPath(); g.arc(mx, yMb - hm * 0.04, r * 0.5, Math.PI, 0); g.fill();   // la nube a sus pies
      } else {                                                          // la cruz roja sobre el fondo dorado, con los rayos
        g.strokeStyle = colHito('#e8c26a', noche, kNb, T, 0.06, 0.35); g.lineWidth = Math.max(0.4, r * 0.05); g.beginPath(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.moveTo(mx, yMt + hm * 0.42); g.lineTo(mx + Math.cos(a) * r * 1.2, yMt + hm * 0.42 + Math.sin(a) * r * 1.2); } g.stroke();
        g.fillStyle = colHito('#9e2a24', noche, kNb, T, 0.06, 0.45); g.fillRect(mx - r * 0.09, yMt + hm * 0.12, r * 0.18, hm * 0.8); g.fillRect(mx - r * 0.5, yMt + hm * 0.34, r, r * 0.18);
      }
      g.restore();
    }
    // el alero bajo de la entrada, sus pilares y las puertas de vidrio
    const yE = base - h * 0.22;
    rect(cx - fw * 0.42, yE, fw * 0.84, base - yE, oscuro(ladrillo, 0.38));
    for (const k of [-0.15, 0, 0.15]) rect(cx + fw * k - h * 0.07, base - h * 0.17, h * 0.14, h * 0.17, vidrio);
    rect(cx - fw * 0.5, yE - h * 0.03, fw, h * 0.035, bordo); rect(cx - fw * 0.5, yE - h * 0.03, fw, Math.max(0.5, h * 0.006), claro(bordo, 0.25));
    for (const k of [-0.48, -0.26, 0.26, 0.48]) rect(cx + fw * k - h * 0.02, yE, h * 0.04, base - yE, bordo);
    // la escalinata ancha y el césped
    for (let k = 0; k < 3; k++) { const ew = fw * (1.15 + k * 0.08); rect(cx - ew / 2, base + k * h * 0.018, ew, h * 0.018, k % 2 ? oscuro(piedra, 0.1) : piedra); }
    g.fillStyle = claro(T[1], 0.05); g.beginPath(); g.ellipse(cx - fw * 0.75, base + h * 0.04, h * 0.45, h * 0.03, 0, 0, 6.283); g.fill();
  }

  // --- Horqueta: la iglesia baja de paredes amarillas con el gran techo marrón a dos aguas, el alero corrido de la galería y las aberturas
  // de madera oscura; a la izquierda, el campanario angosto de ladrillo, separado, con su ranura y la cruz; delante, el atrio de baldosas
  // con los escalones y los pasamanos; el árbol grande a la izquierda y el bananero a la derecha ---
  function horquetaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.05, base = altColina(x) + eH * 0.03, y0 = base - h * 1.2;
    hitoPre('horqueta', x - h * 2.1, y0, h * 4.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarHorqueta(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarHorqueta(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const amarillo = paredHito('#ddbd5c', noche, kNb, T), amaOsc = oscuro(amarillo, 0.16), techo = colHito('#4a3226', noche, kNb, T, 0.08, 0.3), madera = colHito('#3d2c24', noche, kNb, T, 0.06, 0.25);
    const ladrillo = paredHito('#a8492f', noche, kNb, T), teja = colHito('#a24a32', noche, kNb, T), baldosa = colHito('#9a6a58', noche, kNb, T, 0.1, 0.45), metal = colHito('#c8ccd0', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : madera, sombra = mezcla(oscuro(amarillo, 0.55), '#2a2420', 0.4);
    const cx = x + h * 0.12, bw = h * 1.15, x1 = cx - bw / 2, x2 = cx + bw / 2, yP = base - h * 0.27, yW = base - h * 0.36, yR = base - h * 0.62;
    if (noche > 0.05) halo(g, cx, base - h * 0.3, h * 0.85, 0.28 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x1 - h * 0.85, x1 - h * 0.15, px => base - h * (0.82 + 0.1 * Math.sin(px * 0.12)), h, T, 121, base, 10);   // el árbol grande de la izquierda
    // la casa de atrás, a la derecha, con su techo de tejas y la crucecita
    rect(x2 - h * 0.15, base - h * 0.42, h * 0.42, h * 0.42, amaOsc);
    g.fillStyle = teja; g.beginPath(); g.moveTo(x2 - h * 0.2, base - h * 0.42); g.lineTo(x2 - h * 0.08, base - h * 0.48); g.lineTo(x2 + h * 0.24, base - h * 0.48); g.lineTo(x2 + h * 0.32, base - h * 0.42); g.closePath(); g.fill();
    cruz(x2 + h * 0.08, base - h * 0.48, base - h * 0.56, h * 0.018, colHito('#5a5148', noche, kNb, T));
    // el cuerpo amarillo y el frontón bajo
    rect(x1, yW, bw, base - yW, amarillo); rect(x2 - bw * 0.05, yW, bw * 0.05, base - yW, amaOsc);
    g.fillStyle = amarillo; g.beginPath(); g.moveTo(x1 + bw * 0.08, yW); g.lineTo(cx - bw * 0.08, yR + h * 0.04); g.lineTo(x2 - bw * 0.22, yW); g.closePath(); g.fill();
    // la galería: la sombra del alero, las puertas y ventanas de madera
    rect(x1 + bw * 0.04, yP, bw * 0.62, base - yP, sombra);
    for (const k of [0.1, 0.22, 0.36, 0.5]) rect(x1 + bw * k, base - h * 0.2, bw * 0.08, h * 0.2, vano);
    for (const k of [0.74, 0.86]) { rect(x1 + bw * k, base - h * 0.26, bw * 0.07, h * 0.21, vano); if (noche < 0.3) { g.fillStyle = oscuro(madera, 0.3); for (let yy = base - h * 0.25; yy < base - h * 0.06; yy += h * 0.025) g.fillRect(x1 + bw * k, yy, bw * 0.07, Math.max(0.4, h * 0.004)); } }
    // el techo marrón a dos aguas con su borde, y el alero corrido de la galería
    g.strokeStyle = techo; g.lineWidth = Math.max(1, h * 0.05); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x1 - bw * 0.02, yW + h * 0.02); g.lineTo(cx - bw * 0.08, yR); g.lineTo(x2 - bw * 0.16, yW + h * 0.04); g.stroke();
    g.fillStyle = techo; g.beginPath(); g.moveTo(cx - bw * 0.08, yR); g.lineTo(x2 + bw * 0.04, yR + h * 0.12); g.lineTo(x2 + bw * 0.04, yR + h * 0.16); g.lineTo(x2 - bw * 0.16, yW + h * 0.04); g.closePath(); g.fill();
    g.fillStyle = techo; g.beginPath(); g.moveTo(x1 - bw * 0.03, yP - h * 0.005); g.lineTo(x1 + bw * 0.04, yP - h * 0.045); g.lineTo(x1 + bw * 0.68, yP - h * 0.045); g.lineTo(x1 + bw * 0.7, yP - h * 0.005); g.closePath(); g.fill();
    rect(x1 - bw * 0.03, yP - h * 0.008, bw * 0.73, h * 0.016, oscuro(techo, 0.25));
    // el campanario de ladrillo, separado, con su ranura, la campanita y la cruz
    { const tx = x1 - h * 0.32, tw = h * 0.13, yt = base - h * 0.85;
      rect(tx - tw / 2, yt, tw, base - yt, ladrillo); rect(tx + tw / 2 - tw * 0.22, yt, tw * 0.22, base - yt, oscuro(ladrillo, 0.2));
      g.fillStyle = oscuro(ladrillo, 0.14); for (let yy = yt + h * 0.022; yy < base; yy += h * 0.022) g.fillRect(tx - tw / 2, yy, tw, Math.max(0.3, h * 0.003));
      rect(tx - tw / 2 - h * 0.006, yt - h * 0.012, tw + h * 0.012, h * 0.014, oscuro(ladrillo, 0.25));
      rect(tx - tw * 0.18, yt + h * 0.12, tw * 0.36, h * 0.2, noche > 0.3 ? luzHito(noche, 0.6) : oscuro(ladrillo, 0.55));
      rect(tx - tw / 2 - h * 0.02, yt + h * 0.06, tw + h * 0.04, h * 0.05, madera);                           // la caja oscura de la campana
      cruz(tx, yt - h * 0.01, yt - h * 0.12, h * 0.03, madera); }
    // el atrio de baldosas, los escalones y los pasamanos
    for (let k = 0; k < 4; k++) { const ew = bw * (1.05 + k * 0.08); rect(cx - h * 0.1 - ew / 2, base + k * h * 0.016, ew, h * 0.016, k % 2 ? oscuro(baldosa, 0.12) : baldosa); }
    g.strokeStyle = metal; g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath();
    for (const px of [cx - h * 0.2, cx + h * 0.05]) { g.moveTo(px, base - h * 0.06); g.lineTo(px + h * 0.12, base + h * 0.03); for (const v of [0, 1]) { g.moveTo(px + v * h * 0.12, base + v * h * 0.09 - h * 0.06 + h * 0.0); g.lineTo(px + v * h * 0.12, base + v * h * 0.064 + h * 0.0); } }
    g.stroke();
    // el bananero de la derecha
    { const bx = x2 + h * 0.18, hoja = colHito('#4f8a3a', noche, kNb, T, 0.12, 0.5);
      g.strokeStyle = oscuro(hoja, 0.2); g.lineWidth = Math.max(0.8, h * 0.02); g.beginPath(); g.moveTo(bx, base); g.lineTo(bx, base - h * 0.2); g.stroke();
      g.fillStyle = hoja; for (const [a, l] of [[-2.6, 0.22], [-2.0, 0.26], [-1.3, 0.24], [-0.7, 0.26], [-0.2, 0.2]]) { g.save(); g.translate(bx, base - h * 0.2); g.rotate(a); g.beginPath(); g.ellipse(h * l * 0.5, 0, h * l * 0.5, h * 0.035, 0, 0, 6.283); g.fill(); g.restore(); } }
  }

  // --- Curuguaty: la iglesia blanca de frente a dos aguas con la gran cruz en relieve y los ventanales angostos, el campanario abierto de
  // hormigón a la derecha, y el largo camino de baldosas que baja hacia el río con las alfombras de aserrín de Corpus, los faroles de globo
  // y las palmeritas a los costados ---
  function curuguatyEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('curuguaty', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCuruguaty(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarCuruguaty(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const blanco = paredHito('#eeeadf', noche, kNb, T), lado = oscuro(blanco, 0.14), relieve = oscuro(blanco, 0.22), techo = colHito('#6b6a68', noche, kNb, T, 0.1, 0.3);
    const hueco = noche > 0.3 ? luzHito(noche) : mezcla('#4a3a30', blanco, 0.1), hormigon = paredHito('#d9d6cf', noche, kNb, T);
    const baldosa = colHito('#b4644e', noche, kNb, T, 0.12, 0.5), poste = colHito('#5d636b', noche, kNb, T, 0.1, 0.35), palma = colHito('#3e7034', noche, kNb, T, 0.12, 0.5);
    const cx = x, bw = h * 0.72, yW = base - h * 0.34, yA = base - h * 0.62, x1 = cx - bw / 2, x2 = cx + bw / 2;
    if (noche > 0.05) halo(g, cx, base - h * 0.3, h * 0.9, 0.28 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.25, x - h * 0.45, px => base - h * (0.62 + 0.08 * Math.sin(px * 0.13)), h, T, 131, base, 8);   // el monte de atrás
    copasPerfil(g, x + h * 0.7, x + h * 1.3, px => base - h * (0.55 + 0.08 * Math.sin(px * 0.15)), h, T, 132, base, 7);
    // el campanario abierto de hormigón: dos postes con travesaños y las campanas
    { const tx = cx + bw * 0.95, yt = base - h * 0.95, sep = h * 0.07;
      for (const s of [-1, 1]) rect(tx + s * sep - h * 0.012, yt, h * 0.024, base - yt, hormigon);
      for (const k of [0, 0.12, 0.42]) rect(tx - sep - h * 0.012, yt + h * k, sep * 2 + h * 0.024, h * 0.02, hormigon);
      g.fillStyle = colHito('#8a6a3a', noche, kNb, T, 0.08, 0.35); g.beginPath(); g.moveTo(tx - h * 0.02, yt + h * 0.1); g.quadraticCurveTo(tx, yt + h * 0.04, tx + h * 0.02, yt + h * 0.1); g.closePath(); g.fill();
      cruz(tx, yt, yt - h * 0.09, h * 0.022, hormigon); }
    // la nave: la pared, el frontón alto, el techo gris de los costados y la cruz en relieve
    g.fillStyle = techo; g.beginPath(); g.moveTo(x1 - h * 0.05, yW + h * 0.01); g.lineTo(cx, yA - h * 0.03); g.lineTo(x2 + h * 0.05, yW + h * 0.01); g.closePath(); g.fill();
    rect(x1, yW, bw, base - yW, blanco); rect(x2 - bw * 0.05, yW, bw * 0.05, base - yW, lado);
    g.fillStyle = blanco; g.beginPath(); g.moveTo(x1, yW + h * 0.002); g.lineTo(cx, yA); g.lineTo(x2, yW + h * 0.002); g.closePath(); g.fill();
    g.fillStyle = relieve; g.fillRect(cx - h * 0.012, yA + h * 0.07, h * 0.024, h * 0.24); g.fillRect(cx - h * 0.075, yA + h * 0.13, h * 0.15, h * 0.022);
    for (const k of [-0.36, -0.22, 0.22, 0.36]) rect(cx + bw * k - h * 0.022, base - h * 0.33, h * 0.044, h * 0.2, hueco);   // los ventanales angostos
    rect(cx - h * 0.1, base - h * 0.12, h * 0.2, h * 0.12, noche > 0.3 ? luzHito(noche) : oscuro(blanco, 0.5));                // la puerta abierta
    rect(x1 - h * 0.02, base - h * 0.012, bw + h * 0.04, h * 0.012, oscuro(blanco, 0.25));
    // el camino que baja, con las alfombras de colores
    const yF = Math.min(yAgua - h * 0.03, base + h * 0.42), anch = v => h * (0.11 + v * 0.17), yv = v => base + (yF - base) * v;
    g.fillStyle = baldosa; g.beginPath(); g.moveTo(cx - anch(0), base); g.lineTo(cx + anch(0), base); g.lineTo(cx + anch(1), yF); g.lineTo(cx - anch(1), yF); g.closePath(); g.fill();
    g.strokeStyle = oscuro(baldosa, 0.15); g.lineWidth = Math.max(0.3, h * 0.003); g.beginPath(); for (let k = 1; k < 9; k++) { const v = k / 9; g.moveTo(cx - anch(v), yv(v)); g.lineTo(cx + anch(v), yv(v)); } g.stroke();
    const ALF = [['#d8b77a', '#f2c230', '#f4f1e6'], ['#c9a46a', '#f4f1e6', '#d84a3a'], ['#d8b77a', '#2f6db3', '#f2c230'], ['#c9a46a', '#f2c230', '#3e8a3a']];
    ALF.forEach(([fondo, c1, c2], i) => {
      const va = 0.12 + i * 0.22, vb = va + 0.12, ya = yv(va), yb = yv(vb), wa = anch(va) * 0.72, wb = anch(vb) * 0.72;
      g.fillStyle = colHito(fondo, noche, kNb, T, 0.08, 0.5); g.beginPath(); g.moveTo(cx - wa, ya); g.lineTo(cx + wa, ya); g.lineTo(cx + wb, yb); g.lineTo(cx - wb, yb); g.closePath(); g.fill();
      g.fillStyle = colHito(c1, noche, kNb, T, 0.06, 0.5); g.beginPath(); g.ellipse(cx, (ya + yb) / 2, (wa + wb) * 0.22, (yb - ya) * 0.3, 0, 0, 6.283); g.fill();
      g.fillStyle = colHito(c2, noche, kNb, T, 0.06, 0.5); g.beginPath(); g.ellipse(cx, (ya + yb) / 2, (wa + wb) * 0.09, (yb - ya) * 0.16, 0, 0, 6.283); g.fill();
    });
    // las palmeritas y los faroles de globo a los dos lados del camino
    for (const v of [0.45, 0.95]) for (const s of [-1, 1]) palmeraHito(g, cx + s * (anch(v) + h * 0.16), yv(v) - h * 0.01, h * (0.22 + v * 0.1), palma);
    for (const v of [0.3, 0.65, 1]) for (const s of [-1, 1]) {
      const px = cx + s * (anch(v) + h * 0.03), py = yv(v), alto = h * (0.2 + v * 0.06);
      if (py > yAgua - h * 0.01) continue;
      rect(px - h * 0.012, py - h * 0.025, h * 0.024, h * 0.025, colHito('#c8a060', noche, kNb, T, 0.1, 0.45));
      rect(px - h * 0.004, py - alto, h * 0.008, alto, poste);
      g.fillStyle = noche > 0.3 ? '#fff1c8' : colHito('#eef0f2', noche, kNb, T); g.beginPath(); g.arc(px, py - alto - h * 0.012, h * 0.016, 0, 6.283); g.fill();
      if (noche > 0.3) halo(g, px, py - alto - h * 0.012, h * 0.1, 0.4 * noche);
    }
  }

  // --- Minga Guazú: el monumento a la Virgen en acero inoxidable: la figura alta hecha de chapas plegadas en ángulos, con el cetro en la
  // mano, la cara inclinada y la corona de doce estrellas en el halo; sobre su base redonda con baranda, entre los árboles. De noche, los
  // reflectores la hacen brillar ---
  function mingaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 1.45;
    hitoPre('minga', x - h * 1.6, y0, h * 3.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarMinga(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarMinga(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const acero = k => mezcla(mezcla(mezcla(k >= 0 ? mezcla('#bfc5cb', '#ffffff', k) : mezcla('#bfc5cb', '#4e565e', -k), T[1], 0.05), NOCHE_HITO, noche * 0.3), '#cfd6da', kNb * 0.3);   // k < 0: la chapa en sombra
    const borde = mezcla(mezcla('#3a4148', NOCHE_HITO, noche * 0.25), '#cfd6da', kNb * 0.3), piedra = paredHito('#bdb7ab', noche, kNb, T);
    const cx = x, yB = base - h * 0.12, H = h * 1.15, Y = v => yB - H * v, X = u => cx + H * u;
    if (noche > 0.05) { halo(g, cx, Y(0.5), h * 1.0, 0.35 * noche, '220,232,255'); halo(g, cx, Y(0.95), h * 0.35, 0.3 * noche, '255,236,190'); }
    lomaHito(g, x, base, h * 1.4, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.1, x - h * 0.3, px => base - h * (0.32 + 0.08 * Math.sin(px * 0.14)), h, T, 141, base, 7);   // los árboles de los costados
    copasPerfil(g, x + h * 0.3, x + h * 1.1, px => base - h * (0.3 + 0.08 * Math.sin(px * 0.12)), h, T, 142, base, 7);
    // la base redonda de piedra con su baranda de caños
    g.fillStyle = oscuro(piedra, 0.15); g.beginPath(); g.ellipse(cx, base - h * 0.02, h * 0.3, h * 0.05, 0, 0, 6.283); g.fill();
    rect(cx - h * 0.26, yB, h * 0.52, base - yB - h * 0.02, piedra); g.fillStyle = claro(piedra, 0.12); g.beginPath(); g.ellipse(cx, yB, h * 0.26, h * 0.035, 0, 0, 6.283); g.fill();
    g.strokeStyle = acero(0.2); g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath(); g.ellipse(cx, yB - h * 0.05, h * 0.25, h * 0.03, 0, 0, Math.PI); for (let k = 0; k <= 6; k++) { const a = Math.PI * k / 6, px = cx + Math.cos(a) * h * 0.25, py = yB - h * 0.05 + Math.sin(a) * h * 0.03; g.moveTo(px, py); g.lineTo(px, py + h * 0.05); } g.stroke();
    // la figura: chapas en ángulo, cada una con su tono de acero y el borde marcado
    const chapa = (pts, k) => { g.fillStyle = acero(k); g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))); g.closePath(); g.fill(); g.strokeStyle = borde; g.lineWidth = Math.max(0.6, h * 0.008); g.lineJoin = 'miter'; g.stroke(); };
    { g.save(); g.strokeStyle = mezcla(borde, '#20262c', 0.4); g.lineWidth = Math.max(1, h * 0.022); g.lineJoin = 'round'; g.beginPath();   // la silueta: un borde oscuro que la despega del cielo
      for (const [u, v] of [[-0.12, 0], [-0.17, 0.24], [-0.1, 0.46], [-0.15, 0.5], [-0.15, 0.55], [-0.08, 0.68], [-0.1, 0.84], [-0.04, 0.94], [0.04, 0.9], [0.03, 0.8], [0.05, 0.63], [0.13, 0.67], [0.21, 0.69], [0.19, 0.73], [0.07, 0.72], [0.07, 0.6], [0.1, 0.4], [0.14, 0.17], [0.11, 0]]) g.lineTo(X(u), Y(v));
      g.closePath(); g.stroke(); g.restore(); }
    chapa([[-0.12, 0], [-0.17, 0.24], [-0.1, 0.46], [-0.12, 0.58], [-0.07, 0.73], [-0.03, 0.8], [0.03, 0.8], [0.07, 0.72], [0.07, 0.6], [0.1, 0.4], [0.14, 0.17], [0.11, 0]], 0.1);   // el cuerpo con el manto
    chapa([[-0.11, 0], [-0.14, 0.22], [-0.07, 0.44], [-0.03, 0.43], [-0.08, 0.2], [-0.05, 0]], -0.45);         // los pliegues largos del manto
    chapa([[0.0, 0], [0.03, 0.22], [0.06, 0.42], [0.09, 0.39], [0.08, 0.18], [0.07, 0]], 0.75);
    chapa([[-0.04, 0], [-0.01, 0.3], [0.02, 0.32], [0.0, 0]], -0.15);
    chapa([[-0.1, 0.5], [0.07, 0.6], [0.07, 0.67], [-0.09, 0.57]], 0.65);                                        // la banda que cruza el pecho
    chapa([[0.03, 0.68], [0.12, 0.72], [0.19, 0.73], [0.21, 0.69], [0.13, 0.67], [0.05, 0.63]], 0.4);          // el brazo derecho, extendido
    chapa([[0.13, 0.67], [0.19, 0.73], [0.21, 0.69]], -0.3);
    chapa([[-0.08, 0.68], [-0.15, 0.55], [-0.15, 0.49], [-0.11, 0.5], [-0.06, 0.6]], -0.35);                      // el brazo izquierdo, abajo
    chapa([[-0.07, 0.8], [-0.04, 0.94], [-0.09, 0.9], [-0.1, 0.82]], -0.5);                                     // el velo
    chapa([[-0.05, 0.8], [0.03, 0.82], [0.04, 0.9], [-0.02, 0.93], [-0.06, 0.87]], 0.7);                       // la cabeza inclinada
    g.strokeStyle = mezcla('#ffffff', NOCHE_HITO, noche * 0.2); g.lineWidth = Math.max(0.5, h * 0.006); g.lineCap = 'round'; g.beginPath();   // los brillos del acero en los cantos
    for (const [[u1, v1], [u2, v2]] of [[[0.01, 0.02], [0.05, 0.38]], [[-0.02, 0.52], [0.05, 0.6]], [[0.0, 0.81], [0.03, 0.88]], [[0.07, 0.69], [0.17, 0.72]]]) { g.moveTo(X(u1), Y(v1)); g.lineTo(X(u2), Y(v2)); }
    g.stroke();
    // el cetro en la mano izquierda, con su disco
    g.strokeStyle = acero(0.35); g.lineWidth = Math.max(0.6, h * 0.009); g.lineCap = 'round'; g.beginPath(); g.moveTo(X(-0.21), Y(0.63)); g.lineTo(X(-0.1), Y(0.3)); g.stroke();
    g.fillStyle = acero(0.5); g.beginPath(); g.ellipse(X(-0.115), Y(0.35), H * 0.03, H * 0.012, -1.2, 0, 6.283); g.fill();
    // el halo con las doce estrellas
    const hx = X(-0.01), hy = Y(1.03), r = H * 0.075;
    g.strokeStyle = acero(0.4); g.lineWidth = Math.max(0.5, h * 0.006); g.beginPath(); g.arc(hx, hy, r, 0, 6.283); g.moveTo(hx, hy + r); g.lineTo(X(-0.01), Y(0.925)); g.stroke();
    g.fillStyle = noche > 0.3 ? '#fff2cc' : acero(0.7);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, sx = hx + Math.cos(a) * r, sy = hy + Math.sin(a) * r, sr = Math.max(0.8, H * 0.014); g.beginPath(); for (let j = 0; j < 10; j++) { const b = -Math.PI / 2 + j * Math.PI / 5, rr = j % 2 ? sr * 0.45 : sr; g.lineTo(sx + Math.cos(b) * rr, sy + Math.sin(b) * rr); } g.closePath(); g.fill(); }
  }

  // --- Puerto Casado: la iglesia rosada del pueblo: el frente con el gran arco de borde blanco y la puerta de madera, el remate curvo con
  // la ventana en cuadrifolio, la cruz y los jarrones blancos de las pilastras; las alas bajas con sus puertas en arco y, atrás a la
  // derecha, la torre de ladrillo con la cúpula blanca ---
  function puertoCasadoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre('puertocasado', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarPuertoCasado(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarPuertoCasado(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const rosa = paredHito('#df7f6c', noche, kNb, T), rosaOsc = oscuro(rosa, 0.15), blanco = paredHito('#f6f3ee', noche, kNb, T), ladrillo = paredHito('#a8573a', noche, kNb, T);
    const madera = colHito('#3e2c24', noche, kNb, T, 0.06, 0.25), vano = noche > 0.3 ? luzHito(noche, 0.85) : mezcla('#2e2a2c', rosa, 0.1), piedra = paredHito('#b9b2a6', noche, kNb, T);
    const cx = x, fw = h * 0.62, ww = h * 0.36, yF = base - h * 0.44, yWa = base - h * 0.3;
    if (noche > 0.05) halo(g, cx, base - h * 0.35, h * 0.9, 0.28 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.2, x - h * 0.55, px => base - h * (0.6 + 0.08 * Math.sin(px * 0.13)), h, T, 151, base, 8);   // los árboles de los costados
    copasPerfil(g, x + h * 0.75, x + h * 1.25, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.15)), h, T, 152, base, 7);
    // la torre de ladrillo de atrás con su cúpula blanca
    { const tx = cx + fw * 0.45, tw = h * 0.2, yt = base - h * 0.72;
      rect(tx - tw / 2, yt, tw, base - yt, ladrillo); rect(tx + tw / 2 - tw * 0.2, yt, tw * 0.2, base - yt, oscuro(ladrillo, 0.2));
      g.fillStyle = oscuro(ladrillo, 0.12); for (let yy = yt + h * 0.025; yy < base; yy += h * 0.025) g.fillRect(tx - tw / 2, yy, tw, Math.max(0.3, h * 0.003));
      g.fillStyle = noche > 0.3 ? luzHito(noche, 0.7) : oscuro(ladrillo, 0.5); arcoV(tx, yt + h * 0.15, tw * 0.4, h * 0.1);
      rect(tx - tw / 2 - h * 0.01, yt - h * 0.012, tw + h * 0.02, h * 0.016, blanco);
      g.fillStyle = blanco; g.beginPath(); g.arc(tx, yt - h * 0.012, tw * 0.42, Math.PI, 0); g.closePath(); g.fill();
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(tx + s * tw * 0.5, yt - h * 0.03, h * 0.014, h * 0.022, 0, 0, 6.283); g.fill(); } }
    // las alas bajas con sus puertas en arco de borde blanco
    for (const s of [-1, 1]) {
      const a = s < 0 ? cx - fw / 2 - ww : cx + fw / 2;
      rect(a, yWa, ww, base - yWa, rosa); if (s > 0) rect(a + ww - ww * 0.06, yWa, ww * 0.06, base - yWa, rosaOsc);
      rect(a - h * 0.005, yWa - h * 0.014, ww + h * 0.01, h * 0.018, blanco);
      const dx = a + ww * 0.5; g.fillStyle = blanco; arcoV(dx, base, h * 0.14, h * 0.22); g.fillStyle = rosa; arcoV(dx, base, h * 0.12, h * 0.21); g.fillStyle = vano; arcoV(dx, base, h * 0.095, h * 0.18);
      g.fillStyle = blanco; g.beginPath(); g.ellipse(a + (s < 0 ? h * 0.02 : ww - h * 0.02), yWa - h * 0.04, h * 0.018, h * 0.03, 0, 0, 6.283); g.fill();   // el jarrón de la punta
    }
    // el cuerpo del medio, sus pilastras blancas con los jarrones, el remate curvo y la ventana en cuadrifolio
    rect(cx - fw / 2, yF, fw, base - yF, rosa);
    const yTop = yF - h * 0.2;
    g.fillStyle = rosa; g.beginPath(); g.moveTo(cx - fw * 0.42, yF); g.quadraticCurveTo(cx - fw * 0.3, yF - h * 0.1, cx - fw * 0.12, yF - h * 0.14); g.lineTo(cx - fw * 0.1, yTop); g.lineTo(cx + fw * 0.1, yTop); g.lineTo(cx + fw * 0.12, yF - h * 0.14); g.quadraticCurveTo(cx + fw * 0.3, yF - h * 0.1, cx + fw * 0.42, yF); g.closePath(); g.fill();
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.6, h * 0.014); g.beginPath(); g.moveTo(cx - fw * 0.44, yF + h * 0.005); g.quadraticCurveTo(cx - fw * 0.3, yF - h * 0.1, cx - fw * 0.12, yF - h * 0.14); g.lineTo(cx - fw * 0.1, yTop); g.lineTo(cx + fw * 0.1, yTop); g.lineTo(cx + fw * 0.12, yF - h * 0.14); g.quadraticCurveTo(cx + fw * 0.3, yF - h * 0.1, cx + fw * 0.44, yF + h * 0.005); g.stroke();
    rect(cx - fw * 0.13, yTop - h * 0.035, fw * 0.26, h * 0.035, blanco); rect(cx - fw * 0.1, yTop - h * 0.06, fw * 0.2, h * 0.026, rosa); rect(cx - fw * 0.11, yTop - h * 0.065, fw * 0.22, h * 0.01, blanco);
    cruz(cx, yTop - h * 0.06, yTop - h * 0.16, h * 0.025, madera);
    { const qy = yF - h * 0.06, qr = h * 0.022;                       // el cuadrifolio
      g.fillStyle = blanco; for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { g.beginPath(); g.arc(cx + dx * qr, qy + dy * qr, qr * 1.25, 0, 6.283); g.fill(); }
      g.fillStyle = noche > 0.3 ? luzHito(noche, 0.8) : mezcla(oscuro(rosa, 0.5), '#5a6a80', 0.3); for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { g.beginPath(); g.arc(cx + dx * qr, qy + dy * qr, qr * 0.85, 0, 6.283); g.fill(); } }
    for (const s of [-1, 1]) {
      const px = cx + s * (fw / 2 - h * 0.03);
      rect(px - h * 0.03, yF - h * 0.02, h * 0.06, base - yF + h * 0.02, blanco); rect(px - h * 0.04, yF - h * 0.03, h * 0.08, h * 0.02, blanco);
      g.fillStyle = blanco; g.beginPath(); g.ellipse(px, yF - h * 0.06, h * 0.02, h * 0.032, 0, 0, 6.283); g.fill(); rect(px - h * 0.006, yF - h * 0.11, h * 0.012, h * 0.025, blanco);
    }
    rect(cx - fw / 2, yF - h * 0.008, fw, h * 0.016, blanco);
    // el gran arco del frente, el arco de adentro y la puerta de madera
    g.fillStyle = blanco; arcoV(cx, base, fw * 0.62, h * 0.4); g.fillStyle = rosa; arcoV(cx, base, fw * 0.52, h * 0.37);
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(cx - fw * 0.18, base - h * 0.2); g.lineTo(cx - fw * 0.18, base - h * 0.26); g.arc(cx, base - h * 0.26, fw * 0.18, Math.PI, 0); g.lineTo(cx + fw * 0.18, base - h * 0.2); g.stroke();
    rect(cx - fw * 0.15, base - h * 0.2, fw * 0.3, h * 0.2, noche > 0.3 ? luzHito(noche) : madera);
    if (noche < 0.3) rect(cx - h * 0.003, base - h * 0.2, h * 0.006, h * 0.2, oscuro(madera, 0.3));
    // el atrio de piedra
    for (let k = 0; k < 2; k++) { const ew = (fw + ww * 2) * (1.02 + k * 0.05); rect(cx - ew / 2, base + k * h * 0.016, ew, h * 0.016, k % 2 ? oscuro(piedra, 0.1) : piedra); }
  }

  // --- Ruinas de ladrillo (Trinidad, Jesús, Humaitá): un muro con el borde de arriba roto, las hiladas marcadas y las manchas del tiempo ---
  function muroRoto(g, x1, x2, yBase, alto, col, h, n, roto = 0.06) {   // alto(px): la altura del muro en cada punto; roto: cuánto se desmorona
    const R = semilla(n), paso = h * 0.025, pts = [];
    for (let px = x1; px <= x2 + 0.01; px += paso) pts.push([Math.min(px, x2), yBase - alto(Math.min(px, x2)) + (R() - 0.3) * h * roto]);
    g.fillStyle = col; g.beginPath(); g.moveTo(x1, yBase); for (const [px, py] of pts) g.lineTo(px, py); g.lineTo(x2, yBase); g.closePath(); g.fill();
    g.save(); g.clip();
    g.fillStyle = oscuro(col, 0.12); for (let yy = yBase - h * 0.02; yy > yBase - h * 1.2; yy -= h * 0.022) g.fillRect(x1, yy, x2 - x1, Math.max(0.3, h * 0.003));
    g.fillStyle = 'rgba(30,24,20,0.16)'; for (let k = 0; k < 7; k++) { const px = x1 + (x2 - x1) * R(); g.fillRect(px, yBase - h * (0.3 + R() * 0.6), h * (0.03 + R() * 0.05), h * (0.1 + R() * 0.3)); }
    g.restore();
  }
  const ladrilloRuina = (noche, kNb, T, luz) => luz ? mezcla('#d9853f', '#ffcf7a', 0.25) : colHito('#a85a40', noche, kNb, T, 0.08, 0.55);

  // --- Puerto Pinasco: la entrada al viejo puerto: el cartel rojo de punta redonda con PUERTO PINASCO en letras blancas sobre dos postes
  // pintados de rojo y blanco, las vías del tren que bajan hacia el río entre barandas grises, los faroles de globo y los árboles de la costanera ---
  function pinascoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre('pinasco', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarPinasco(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarPinasco(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const rojo = colHito('#c0262c', noche, kNb, T, 0.06, 0.3), blanco = colHito('#f6f4ef', noche, kNb, T, 0.06, 0.3), gris = colHito('#8a9096', noche, kNb, T, 0.1, 0.4);
    const hormigon = paredHito('#bdb9b0', noche, kNb, T), riel = colHito('#5a5450', noche, kNb, T, 0.08, 0.35), muro = paredHito('#b8473a', noche, kNb, T);
    const cx = x, yF = Math.min(yAgua - h * 0.02, base + h * 0.4), yv = v => base + (yF - base) * v, anch = v => h * (0.16 + v * 0.14);
    if (noche > 0.05) halo(g, cx, base - h * 0.5, h * 0.9, 0.25 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.3, x - h * 0.15, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.11)), h, T, 161, base, 9);   // los árboles de la costanera
    copasPerfil(g, x + h * 0.25, x + h * 1.3, px => base - h * (0.58 + 0.1 * Math.sin(px * 0.13)), h, T, 162, base, 9);
    // el murito colorado con rejas de la izquierda
    rect(x - h * 1.1, base - h * 0.12, h * 0.75, h * 0.12, muro); g.fillStyle = colHito('#3f6b3a', noche, kNb, T, 0.1, 0.45); for (let k = 0; k < 5; k++) g.fillRect(x - h * 1.06 + k * h * 0.15, base - h * 0.1, h * 0.11, h * 0.07);
    // las vías que bajan al río, sobre el hormigón, con las barandas grises
    g.fillStyle = hormigon; g.beginPath(); g.moveTo(cx - anch(0), base); g.lineTo(cx + anch(0), base); g.lineTo(cx + anch(1), yF); g.lineTo(cx - anch(1), yF); g.closePath(); g.fill();
    g.strokeStyle = oscuro(hormigon, 0.2); g.lineWidth = Math.max(0.3, h * 0.003); g.beginPath(); for (let k = 1; k < 8; k++) { const v = k / 8; g.moveTo(cx - anch(v), yv(v)); g.lineTo(cx + anch(v), yv(v)); } g.stroke();
    g.strokeStyle = riel; g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath(); for (const k of [-0.35, 0.35]) { g.moveTo(cx + anch(0) * k, base); g.lineTo(cx + anch(1) * k, yF); } g.stroke();
    g.strokeStyle = gris; g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(cx + s * anch(0.05) * 1.15, yv(0.05) - h * 0.07); g.lineTo(cx + s * anch(1) * 1.15, yF - h * 0.09); for (let k = 0; k <= 4; k++) { const v = 0.05 + 0.95 * k / 4, px = cx + s * anch(v) * 1.15; g.moveTo(px, yv(v)); g.lineTo(px, yv(v) - h * (0.07 + 0.02 * v)); } }
    g.stroke();
    // los faroles de globo
    for (const [px, py] of [[cx - h * 0.62, base], [cx + h * 0.62, base], [cx + h * 0.95, base + h * 0.05]]) {
      rect(px - h * 0.004, py - h * 0.32, h * 0.008, h * 0.32, gris);
      g.fillStyle = noche > 0.3 ? '#fff1c8' : blanco; g.beginPath(); g.arc(px, py - h * 0.33, h * 0.018, 0, 6.283); g.fill();
      if (noche > 0.3) halo(g, px, py - h * 0.33, h * 0.12, 0.4 * noche);
    }
    // los postes rojos y blancos y el cartel de punta redonda
    const pw = h * 0.035, xs = [cx - h * 0.36, cx + h * 0.36], yS = base - h * 0.62;
    for (const px of xs) { rect(px - pw / 2, yS, pw, base - yS, blanco); for (let yy = yS + h * 0.08; yy < base; yy += h * 0.16) rect(px - pw / 2, yy, pw, h * 0.08, rojo); }
    const sw = h * 0.95, sh = h * 0.15;
    g.fillStyle = rojo; g.beginPath(); g.moveTo(cx - sw / 2, yS + sh * 0.3); g.lineTo(cx - sw / 2, yS - sh * 0.7); g.lineTo(cx - h * 0.12, yS - sh * 0.7);
    g.arc(cx, yS - sh * 0.7, h * 0.12, Math.PI, 0); g.lineTo(cx + sw / 2, yS - sh * 0.7); g.lineTo(cx + sw / 2, yS + sh * 0.3); g.closePath(); g.fill();
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.4, h * 0.005); g.stroke();
    textoHito(g, 'PUERTO PINASCO', cx, yS - sh * 0.18, sw * 0.88, sh * 0.62, blanco, 700);
    if (noche > 0.3) halo(g, cx, yS - sh * 0.2, h * 0.5, 0.25 * noche, '255,120,110');
  }

  // --- Trinidad: las ruinas jesuíticas de la Santísima Trinidad: el gran macizo de ladrillo rojo de la izquierda con su vano alto y la
  // escalera que sube por el costado, los muros más bajos con los arcos y la ventana, el borde roto de arriba y la plataforma de piedra ---
  function trinidadEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 1.0;
    hitoPre('trinidad', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarTrinidad(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarTrinidad(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const lad = ladrilloRuina(noche, kNb, T), osc = oscuro(lad, 0.25), piedra = paredHito('#9d9488', noche, kNb, T), hueco = noche > 0.3 ? mezcla(NOCHE_HITO, '#2a2230', 0.3) : oscuro(lad, 0.5);
    const xa = x - h * 0.85, xb = x + h * 1.0, yP = base - h * 0.06;
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.2, 0.2 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, xa - h * 0.7, xa - h * 0.1, px => base - h * (0.32 + 0.06 * Math.sin(px * 0.2)), h, T, 171, base, 5);
    // los muros bajos de la derecha, con el borde roto
    muroRoto(g, x - h * 0.15, xb, yP, px => { const u = (px - x) / h; return u < 0.55 ? h * (0.5 + 0.12 * Math.sin(u * 4)) : u < 0.8 ? h * 0.62 : h * Math.max(0.25, 0.62 - (u - 0.8) * 1.5); }, lad, h, 11, 0.07);
    // el arco grande del medio con su borde y la ventana alta
    g.strokeStyle = osc; g.lineWidth = Math.max(0.6, h * 0.025); g.beginPath(); g.arc(x + h * 0.32, yP - h * 0.42, h * 0.2, Math.PI, 0); g.stroke();
    rect(x + h * 0.48, yP - h * 0.55, h * 0.04, h * 0.08, hueco);
    g.fillStyle = oscuro(lad, 0.35); for (const ax of [x + h * 0.05, x + h * 0.66]) arcoV(ax, yP, h * 0.12, h * 0.25);
    g.fillStyle = hueco; for (const ax of [x + h * 0.05, x + h * 0.66]) arcoV(ax, yP, h * 0.09, h * 0.22);
    g.strokeStyle = oscuro(lad, 0.18); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.ellipse(x + h * 0.32, yP - h * 0.17, h * 0.06, h * 0.1, 0, 0, 6.283); g.stroke();   // el medallón del muro
    // el macizo alto de la izquierda, con el vano y el costado que se desmorona
    muroRoto(g, xa, x - h * 0.1, yP, px => { const u = (px - xa) / h; return u < 0.55 ? h * 0.85 : h * Math.max(0.45, 0.85 - (u - 0.55) * 1.4); }, lad, h, 12, 0.05);
    rect(xa, yP - h * 0.86, h * 0.56, h * 0.02, oscuro(lad, 0.2));
    rect(xa + h * 0.1, yP - h * 0.75, h * 0.06, h * 0.17, hueco);
    g.fillStyle = oscuro(lad, 0.35); arcoV(xa + h * 0.5, yP, h * 0.16, h * 0.32); g.fillStyle = hueco; arcoV(xa + h * 0.5, yP, h * 0.12, h * 0.29);
    // la escalera de piedra que sube por el costado
    { const n = 6, dx = h * 0.22 / n, dy = h * 0.45 / n;       // seis peldaños grandes, cada uno con su huella clara y su sombra
      g.fillStyle = piedra; g.beginPath(); g.moveTo(xa - h * 0.22, yP); for (let k = 0; k < n; k++) { g.lineTo(xa - h * 0.22 + k * dx, yP - (k + 1) * dy); g.lineTo(xa - h * 0.22 + (k + 1) * dx, yP - (k + 1) * dy); } g.lineTo(xa, yP); g.closePath(); g.fill();
      for (let k = 0; k < n; k++) { const sx = xa - h * 0.22 + k * dx, sy = yP - (k + 1) * dy; rect(sx, sy, dx, Math.max(0.6, h * 0.008), claro(piedra, 0.2)); rect(sx, sy + h * 0.008, Math.max(0.5, h * 0.006), dy - h * 0.008, oscuro(piedra, 0.18)); } }
    // la plataforma de piedra
    rect(xa - h * 0.3, yP, xb - xa + h * 0.35, base - yP, piedra); rect(xa - h * 0.3, yP, xb - xa + h * 0.35, h * 0.01, claro(piedra, 0.15));
    g.fillStyle = oscuro(piedra, 0.2); for (let px = xa - h * 0.25; px < xb; px += h * 0.12) g.fillRect(px, yP, Math.max(0.4, h * 0.004), base - yP);
  }

  // --- Jesús de Tavarangüé: la gran nave sin techo de la iglesia jesuítica: el muro largo de ladrillo con la fila de arcos arriba, las
  // pilastras claras y las puertas en arco, el muro del fondo más alto con su arco, y la hilera de pilares de piedra sobre el césped ---
  function jesusEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 0.95;
    hitoPre('jesus', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarJesus(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarJesus(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const lad = ladrilloRuina(noche, kNb, T), claroL = claro(lad, 0.22), piedra = paredHito('#8a6a58', noche, kNb, T), hueco = noche > 0.3 ? mezcla(NOCHE_HITO, '#2a2230', 0.3) : mezcla(T[1], '#9cc0e8', 0.4);
    const x1 = x - h * 1.2, x2 = x + h * 0.75, yW = base - h * 0.48;
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.1, 0.2 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    // el muro del fondo, más alto, con su arco y el escalonado roto
    muroRoto(g, x2 - h * 0.05, x2 + h * 0.55, base, px => h * (0.68 - 0.1 * Math.abs((px - x2 - h * 0.25) / h)), lad, h, 21, 0.04);
    g.strokeStyle = oscuro(lad, 0.25); g.lineWidth = Math.max(0.6, h * 0.018); g.beginPath(); g.arc(x2 + h * 0.25, base - h * 0.48, h * 0.2, Math.PI, 0); g.stroke();
    // el muro largo con las puertas en arco y las pilastras claras
    rect(x1, yW, x2 - x1, base - yW, lad); g.fillStyle = oscuro(lad, 0.1); for (let yy = yW + h * 0.022; yy < base; yy += h * 0.022) g.fillRect(x1, yy, x2 - x1, Math.max(0.3, h * 0.003));
    for (let k = 0; k < 8; k++) { const px = x1 + h * 0.12 + k * (x2 - x1 - h * 0.2) / 7; rect(px - h * 0.012, yW + h * 0.06, h * 0.024, h * 0.2, claroL); }
    for (const u of [0.08, 0.32, 0.56]) { const px = x1 + (x2 - x1) * u; g.fillStyle = oscuro(lad, 0.3); arcoV(px, base, h * 0.13, h * 0.22); g.fillStyle = hueco; arcoV(px, base, h * 0.1, h * 0.2); }
    // la fila de arcos de arriba: arcos huecos sobre el muro, con su borde roto
    const n = 9, aw = (x2 - x1) / n;
    for (let k = 0; k < n; k++) {
      const px = x1 + aw * (k + 0.5);
      g.fillStyle = lad; g.beginPath(); g.moveTo(px - aw / 2, yW + h * 0.005); g.lineTo(px - aw / 2, yW - h * 0.05); g.arc(px, yW - h * 0.05, aw / 2, Math.PI, 0); g.lineTo(px + aw / 2, yW + h * 0.005); g.closePath(); g.fill();
      g.fillStyle = hueco; g.fillRect(px - aw * 0.14, yW - h * 0.07, aw * 0.28, h * 0.06);
      g.strokeStyle = oscuro(lad, 0.35); g.lineWidth = Math.max(0.4, h * 0.007); g.beginPath(); g.arc(px, yW - h * 0.05, aw / 2 - h * 0.006, Math.PI, 0); g.stroke();
    }
    rect(x1, yW - h * 0.005, x2 - x1, h * 0.012, oscuro(lad, 0.2));
    // los pilares de piedra sobre el césped, en fila delante del muro
    for (let k = 0; k < 6; k++) {
      const px = x1 + h * 0.2 + k * h * 0.3, ph = h * (0.24 + (k % 3) * 0.015), pw = h * 0.085, py = base + h * 0.07;
      rect(px - pw * 0.65, py - h * 0.03, pw * 1.3, h * 0.03, oscuro(piedra, 0.1)); rect(px - pw / 2, py - ph, pw, ph - h * 0.03, piedra); rect(px + pw * 0.2, py - ph, pw * 0.3, ph - h * 0.03, oscuro(piedra, 0.18));
      g.fillStyle = oscuro(piedra, 0.25); for (let yy = py - ph + h * 0.035; yy < py - h * 0.03; yy += h * 0.035) g.fillRect(px - pw / 2, yy, pw, Math.max(0.3, h * 0.004));
    }
  }

  // --- Yaguarón: el templo franciscano: la nave blanca bajo el gran techo de tejas a dos aguas con el alero hondo y el tímpano de madera
  // oscura, la puerta tallada y la ventana de rejas, las columnas blancas de las galerías; a la izquierda, el campanario de madera de dos
  // pisos con sus balcones y el techito de tejas; delante, el camino de lajas entre los cercos y las palmeras ---
  function yaguaronEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre('yaguaron', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarYaguaron(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarYaguaron(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const blanco = paredHito('#f4f2ec', noche, kNb, T), lado = oscuro(blanco, 0.12), teja = colHito('#9c4a32', noche, kNb, T), madera = colHito('#3a2a22', noche, kNb, T, 0.06, 0.25);
    const puerta = colHito('#7a6a5a', noche, kNb, T, 0.08, 0.35), seto = colHito('#5f8f2a', noche, kNb, T, 0.1, 0.5), laja = colHito('#b08a78', noche, kNb, T, 0.1, 0.45), palma = colHito('#3e6f30', noche, kNb, T, 0.12, 0.5);
    const cx = x + h * 0.15, bw = h * 0.95, x1 = cx - bw / 2, x2 = cx + bw / 2, yW = base - h * 0.42, yA = base - h * 0.72;
    if (noche > 0.05) halo(g, cx, base - h * 0.35, h * 0.9, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x2 + h * 0.15, x2 + h * 0.85, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.13)), h, T, 181, base, 9);
    // la nave: las galerías con columnas a los costados y el frente blanco
    rect(x1 - h * 0.18, base - h * 0.3, bw + h * 0.36, h * 0.3, oscuro(blanco, 0.45));
    g.fillStyle = teja; g.beginPath(); g.moveTo(x1 - h * 0.24, base - h * 0.3); g.lineTo(x1, yW - h * 0.02); g.lineTo(x2, yW - h * 0.02); g.lineTo(x2 + h * 0.24, base - h * 0.3); g.closePath(); g.fill();
    for (const px of [x1 - h * 0.15, x1 - h * 0.06, x2 + h * 0.06, x2 + h * 0.15]) rect(px - h * 0.015, base - h * 0.3, h * 0.03, h * 0.3, blanco);
    rect(x1 + bw * 0.12, yW, bw * 0.76, base - yW, blanco); rect(x2 - bw * 0.16, yW, bw * 0.04, base - yW, lado);
    // el techo a dos aguas con el alero hondo y el tímpano de madera con sus tirantes
    g.fillStyle = madera; g.beginPath(); g.moveTo(x1 + bw * 0.05, yW); g.lineTo(cx, yA + h * 0.03); g.lineTo(x2 - bw * 0.05, yW); g.closePath(); g.fill();
    g.strokeStyle = oscuro(madera, 0.4); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (const u of [-0.25, 0, 0.25]) { g.moveTo(cx + bw * u, yW); g.lineTo(cx + bw * u * 0.6, yW - h * 0.12 * (1 - Math.abs(u) * 2)); } g.moveTo(x1 + bw * 0.12, yW - h * 0.04); g.lineTo(x2 - bw * 0.12, yW - h * 0.04); g.stroke();
    rect(x1 + bw * 0.08, yW - h * 0.01, bw * 0.84, h * 0.02, madera);
    g.strokeStyle = teja; g.lineWidth = Math.max(1, h * 0.035); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x1 - h * 0.02, yW + h * 0.03); g.lineTo(cx, yA); g.lineTo(x2 + h * 0.02, yW + h * 0.03); g.stroke();
    cruz(cx, yA - h * 0.01, yA - h * 0.1, h * 0.022, madera);
    // la ventana de rejas, la placa y la puerta tallada de dos hojas
    rect(cx - h * 0.05, yW + h * 0.05, h * 0.1, h * 0.11, noche > 0.3 ? luzHito(noche, 0.7) : puerta);
    g.fillStyle = oscuro(puerta, 0.3); for (let k = 1; k < 4; k++) g.fillRect(cx - h * 0.05 + k * h * 0.025, yW + h * 0.05, Math.max(0.4, h * 0.004), h * 0.11);
    rect(cx - h * 0.08, base - h * 0.27, h * 0.16, h * 0.025, oscuro(blanco, 0.15));
    rect(cx - h * 0.065, base - h * 0.22, h * 0.13, h * 0.22, noche > 0.3 ? luzHito(noche) : puerta); rect(cx - h * 0.003, base - h * 0.22, h * 0.006, h * 0.22, oscuro(puerta, 0.35));
    // el campanario de madera, separado, de dos pisos con balcones y techito de tejas
    { const tx = x1 - h * 0.62, tw = h * 0.24, yt = base - h * 0.78;
      g.strokeStyle = madera; g.lineWidth = Math.max(0.8, h * 0.016); g.beginPath();
      for (const s of [-1, 1]) { g.moveTo(tx + s * tw / 2, base); g.lineTo(tx + s * tw / 2, yt); g.moveTo(tx + s * tw * 0.25, base); g.lineTo(tx + s * tw * 0.25, yt); }
      g.moveTo(tx - tw / 2, base - h * 0.2); g.lineTo(tx + tw / 2, base - h * 0.45); g.moveTo(tx + tw / 2, base - h * 0.2); g.lineTo(tx - tw / 2, base - h * 0.45); g.stroke();
      for (const yb of [base - h * 0.47, base - h * 0.72]) { rect(tx - tw / 2 - h * 0.02, yb, tw + h * 0.04, h * 0.016, madera); g.strokeStyle = madera; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.02, yb - h * 0.05); g.lineTo(tx + tw / 2 + h * 0.02, yb - h * 0.05); for (let k = 0; k <= 8; k++) { const px = tx - tw / 2 - h * 0.02 + k * (tw + h * 0.04) / 8; g.moveTo(px, yb); g.lineTo(px, yb - h * 0.05); } g.stroke(); }
      g.fillStyle = colHito('#8a6a3a', noche, kNb, T, 0.08, 0.35); g.beginPath(); g.arc(tx, yt + h * 0.06, h * 0.025, Math.PI, 0); g.fill();
      g.fillStyle = teja; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.05, yt); g.lineTo(tx, yt - h * 0.1); g.lineTo(tx + tw / 2 + h * 0.05, yt); g.closePath(); g.fill(); rect(tx - tw / 2 - h * 0.05, yt - h * 0.004, tw + h * 0.1, h * 0.012, madera); }
    // el camino de lajas, los cercos y las palmeras de los costados
    g.fillStyle = laja; g.beginPath(); g.moveTo(cx - h * 0.08, base); g.lineTo(cx + h * 0.08, base); g.lineTo(cx + h * 0.2, base + h * 0.1); g.lineTo(cx - h * 0.2, base + h * 0.1); g.closePath(); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = seto; g.beginPath(); g.moveTo(cx + s * h * 0.1, base); g.lineTo(cx + s * h * 0.22, base + h * 0.1); g.lineTo(cx + s * h * 0.28, base + h * 0.1); g.lineTo(cx + s * h * 0.14, base - h * 0.03); g.closePath(); g.fill(); }
    for (const [dx, k] of [[-0.66, 1], [0.7, 0.9]]) palmeraHito(g, cx + h * dx, base + h * 0.08, h * 0.5 * k, palma);
  }

  // --- Humaitá: las ruinas de la iglesia de San Carlos Borromeo: el frente de ladrillo con sus cuatro arcos, el piso de arriba con el borde
  // roto, el resto del campanario alto con su ventana a la derecha y la esquina alta de la izquierda. De noche, las luces de adentro
  // encienden los arcos de naranja ---
  function humaitaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre(noche > 0.3 ? 'humaita-luz' : 'humaita', x - h * 1.7, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarHumaita(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarHumaita(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const luz = noche > 0.3, lad = ladrilloRuina(noche, kNb, T, luz), osc = oscuro(lad, 0.3), cielo = luz ? '#ffcf7a' : mezcla(T[1], '#9cc0e8', 0.35);
    const cx = x, fw = h * 1.05, x1 = cx - fw / 2, x2 = cx + fw / 2, yM = base - h * 0.42;
    if (luz) halo(g, cx, base - h * 0.4, h * 1.1, 0.35 * noche, '255,170,80');
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.25, x - h * 0.65, px => base - h * (0.35 + 0.06 * Math.sin(px * 0.2)), h, T, 191, base, 5);
    copasPerfil(g, x + h * 0.7, x + h * 1.25, px => base - h * (0.32 + 0.06 * Math.sin(px * 0.2)), h, T, 192, base, 5);
    // el frente: el piso de abajo con los arcos, el de arriba roto, la esquina alta y el campanario
    muroRoto(g, x1, x2, base, px => { const u = (px - x1) / fw; return u < 0.12 ? h * 0.85 : u < 0.2 ? h * (0.85 - (u - 0.12) * 2.5) : u < 0.78 ? h * (0.62 + 0.03 * Math.sin(u * 20)) : h * 0.62; }, lad, h, 31, 0.05);
    { const tx = x2 - fw * 0.14, tw = fw * 0.22, yt = base - h * 1.0;                    // el resto del campanario
      muroRoto(g, tx - tw / 2, tx + tw / 2, yM - h * 0.18, px => h * (0.42 + 0.05 * Math.sin(px)), lad, h, 32, 0.08);
      g.fillStyle = cielo; arcoV(tx, base - h * 0.78, tw * 0.3, h * 0.14);
      rect(tx - tw / 2 - h * 0.01, base - h * 0.62, tw + h * 0.02, h * 0.025, osc); }
    rect(x1, yM, fw, h * 0.03, osc); rect(x1 + fw * 0.2, base - h * 0.58, fw * 0.55, h * 0.02, osc);
    g.fillStyle = luz ? '#ffd27a' : oscuro(lad, 0.4); g.fillRect(x1 + fw * 0.52, base - h * 0.56, fw * 0.08, h * 0.1);   // el hueco de arriba
    for (let k = 0; k < 4; k++) {
      const ax = x1 + fw * (0.14 + k * 0.24);
      g.fillStyle = osc; arcoV(ax, base, fw * 0.18, h * 0.34);
      if (luz) { const ga = g.createLinearGradient(0, base - h * 0.32, 0, base); ga.addColorStop(0, '#ffb24a'); ga.addColorStop(1, '#ffe2a0'); g.fillStyle = ga; } else g.fillStyle = mezcla(oscuro(lad, 0.55), '#2a2420', 0.3);
      arcoV(ax, base, fw * 0.15, h * 0.31);
    }
    for (let k = 0; k <= 4; k++) rect(x1 + fw * (0.02 + k * 0.24) - h * 0.025, base - h * 0.38, h * 0.05, h * 0.38, oscuro(lad, 0.08));
  }

  // --- San Cosme y Damián: el portal de piedra de la reducción jesuítica: el muro de sillares claros con el frontón en punta, el marco de
  // piedra roja tallada de la puerta, las volutas, el escudo y la venera de arriba; las dos columnas sueltas a los costados, y a través de la
  // puerta, la galería de columnas con el techo de tejas ---
  function sanCosmeEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 0.95;
    hitoPre('sancosme', x - h * 1.7, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSanCosme(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarSanCosme(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const sillar = paredHito('#ece4d6', noche, kNb, T), junta = oscuro(sillar, 0.18), roja = paredHito('#b8603e', noche, kNb, T), columna = paredHito('#8e5a44', noche, kNb, T);
    const teja = colHito('#a44a30', noche, kNb, T), galeria = paredHito('#9a5a40', noche, kNb, T), laja = colHito('#a8604a', noche, kNb, T, 0.12, 0.45);
    const cx = x, fw = h * 1.05, yL = base - h * 0.32, yG = base - h * 0.5, yP = base - h * 0.78, dw = h * 0.24, dh = h * 0.36;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 0.9, 0.22 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    // la galería de atrás, con su techo de tejas y las columnas (se ve por la puerta y a los costados)
    rect(cx - h * 1.0, base - h * 0.2, h * 2.0, h * 0.2, galeria);
    g.fillStyle = teja; g.beginPath(); g.moveTo(cx - h * 1.05, base - h * 0.2); g.lineTo(cx - h * 0.95, base - h * 0.3); g.lineTo(cx + h * 0.95, base - h * 0.3); g.lineTo(cx + h * 1.05, base - h * 0.2); g.closePath(); g.fill();
    rect(cx - h * 1.0, base - h * 0.2, h * 2.0, h * 0.025, oscuro(galeria, 0.3));
    for (let px = cx - h * 0.95; px < cx + h; px += h * 0.12) rect(px, base - h * 0.18, h * 0.016, h * 0.18, oscuro(galeria, 0.15));
    // el muro de sillares con el frontón en punta (la puerta queda hueca)
    g.fillStyle = sillar; g.beginPath(); g.moveTo(cx - fw / 2, base); g.lineTo(cx - fw / 2, yL); g.lineTo(cx - fw * 0.3, yL); g.lineTo(cx - fw * 0.3, yG); g.lineTo(cx - fw * 0.22, yG); g.lineTo(cx, yP); g.lineTo(cx + fw * 0.22, yG); g.lineTo(cx + fw * 0.3, yG); g.lineTo(cx + fw * 0.3, yL); g.lineTo(cx + fw / 2, yL); g.lineTo(cx + fw / 2, base);
    g.lineTo(cx + dw / 2, base); g.lineTo(cx + dw / 2, base - dh); g.lineTo(cx - dw / 2, base - dh); g.lineTo(cx - dw / 2, base); g.closePath(); g.fill();
    g.save(); g.clip();
    g.fillStyle = junta; for (let yy = base - h * 0.04, f = 0; yy > yP; yy -= h * 0.04, f++) { g.fillRect(cx - fw / 2, yy, fw, Math.max(0.3, h * 0.004)); for (let px = cx - fw / 2 + (f % 2) * h * 0.04; px < cx + fw / 2; px += h * 0.08) g.fillRect(px, yy - h * 0.04, Math.max(0.3, h * 0.004), h * 0.04); }
    g.fillStyle = 'rgba(40,40,40,0.13)'; const R = semilla(41); for (let k = 0; k < 9; k++) g.fillRect(cx - fw / 2 + fw * R(), yG + (base - yG) * R() * 0.8, h * 0.03, h * (0.05 + R() * 0.15));
    g.restore();
    // el marco de piedra roja tallada, el dintel, las volutas, el escudo y la venera
    rect(cx - dw / 2 - h * 0.05, base - dh - h * 0.05, h * 0.05, dh + h * 0.05, roja); rect(cx + dw / 2, base - dh - h * 0.05, h * 0.05, dh + h * 0.05, roja);
    rect(cx - dw / 2 - h * 0.05, base - dh - h * 0.06, dw + h * 0.1, h * 0.06, roja);
    g.fillStyle = oscuro(roja, 0.25); for (let yy = base - dh; yy < base; yy += h * 0.045) for (const s of [-1, 1]) { const px = cx + s * (dw / 2 + h * 0.025); g.beginPath(); g.moveTo(px, yy); g.lineTo(px + h * 0.012, yy + h * 0.02); g.lineTo(px, yy + h * 0.04); g.lineTo(px - h * 0.012, yy + h * 0.02); g.closePath(); g.fill(); }
    rect(cx - dw / 2 - h * 0.12, base - dh - h * 0.075, dw + h * 0.24, h * 0.016, oscuro(sillar, 0.3));
    g.strokeStyle = claro(sillar, 0.1); g.lineWidth = Math.max(0.6, h * 0.012); g.beginPath(); for (const s of [-1, 1]) { const vx = cx + s * h * 0.17, vy = base - dh - h * 0.12; g.arc(vx, vy, h * 0.035, s < 0 ? 0 : Math.PI, s < 0 ? Math.PI * 1.6 : Math.PI * 2.4, s > 0); g.moveTo(vx + s * h * 0.05, vy + h * 0.03); } g.stroke();
    rect(cx - h * 0.065, base - dh - h * 0.22, h * 0.13, h * 0.14, roja); g.fillStyle = oscuro(roja, 0.25); g.beginPath(); g.ellipse(cx, base - dh - h * 0.15, h * 0.035, h * 0.05, 0, 0, 6.283); g.fill();
    g.fillStyle = claro(sillar, 0.08); g.beginPath(); g.arc(cx, base - dh - h * 0.25, h * 0.04, Math.PI, 0); g.closePath(); g.fill();
    g.strokeStyle = junta; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 1; k < 6; k++) { const a = Math.PI + k * Math.PI / 6; g.moveTo(cx, base - dh - h * 0.25); g.lineTo(cx + Math.cos(a) * h * 0.04, base - dh - h * 0.25 + Math.sin(a) * h * 0.04); } g.stroke();
    // las dos columnas sueltas a los costados
    for (const s of [-1, 1]) { const px = cx + s * fw * 0.6, yc = base - h * 0.7; rect(px - h * 0.04, yc, h * 0.08, base - yc, columna); rect(px + h * 0.015, yc, h * 0.025, base - yc, oscuro(columna, 0.2)); rect(px - h * 0.06, yc - h * 0.03, h * 0.12, h * 0.035, columna); rect(px - h * 0.055, base - h * 0.04, h * 0.11, h * 0.04, oscuro(columna, 0.1)); }
    // el piso de lajas rojas
    rect(cx - fw * 0.75, base, fw * 1.5, h * 0.025, laja); g.fillStyle = oscuro(laja, 0.15); for (let px = cx - fw * 0.7; px < cx + fw * 0.75; px += h * 0.09) g.fillRect(px, base, Math.max(0.3, h * 0.004), h * 0.025);
  }

  // --- San Bernardino: la costa del lago Ypacaraí: la loma cubierta de árboles con el edificio alto de ladrillo arriba (el torreón, los
  // techos en punta y la ventana de medio punto), las casas de tejas entre los árboles, el muro de piedra, el gran quincho de techo oscuro
  // y el muelle de baranda blanca sobre el agua ---
  function sanBernardinoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('sanber', x - h * 2.0, y0, h * 4.0, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSanBernardino(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarSanBernardino(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const lad = paredHito('#b8603e', noche, kNb, T), ladOsc = oscuro(lad, 0.2), teja = colHito('#c0532f', noche, kNb, T), blanco = paredHito('#f2efe8', noche, kNb, T);
    const piedra = paredHito('#c8b48e', noche, kNb, T), quincho = colHito('#4a4640', noche, kNb, T, 0.08, 0.3), baranda = colHito('#f4f4f2', noche, kNb, T, 0.06, 0.4), vid = noche > 0.3 ? luzHito(noche) : mezcla('#3a4a5c', lad, 0.15);
    const cx = x + h * 0.15, yT = base - h * 0.98;
    if (noche > 0.05) halo(g, cx, base - h * 0.55, h * 0.9, 0.25 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el edificio de ladrillo: el torreón, el cuerpo con los techos en punta, la ventana de medio punto y los balcones
    rect(cx - h * 0.02, yT, h * 0.22, h * 0.5, lad); rect(cx + h * 0.2, yT + h * 0.02, h * 0.08, h * 0.48, ladOsc);
    rect(cx - h * 0.3, base - h * 0.62, h * 0.55, h * 0.62, lad);
    g.fillStyle = lad; g.beginPath(); g.moveTo(cx - h * 0.33, base - h * 0.6); g.lineTo(cx - h * 0.14, base - h * 0.82); g.lineTo(cx + h * 0.05, base - h * 0.6); g.closePath(); g.fill();
    g.fillStyle = colHito('#d9a33a', noche, kNb, T); for (const px of [cx + h * 0.1, cx + h * 0.24]) { g.beginPath(); g.moveTo(px - h * 0.08, base - h * 0.6); g.lineTo(px, base - h * 0.7); g.lineTo(px + h * 0.08, base - h * 0.6); g.closePath(); g.fill(); }
    rect(cx - h * 0.19, base - h * 0.84, h * 0.03, h * 0.08, lad);
    g.fillStyle = blanco; arcoV(cx - h * 0.14, base - h * 0.5, h * 0.13, h * 0.08); g.fillStyle = vid; arcoV(cx - h * 0.14, base - h * 0.505, h * 0.11, h * 0.065);
    for (const yy of [0.68, 0.74]) for (const px of [-0.2, -0.1]) rect(cx + h * px - h * 0.02, base - h * yy, h * 0.035, h * 0.04, vid);
    for (let k = 0; k < 3; k++) { const yy = base - h * (0.42 - k * 0.07); rect(cx - h * 0.27, yy, h * 0.5, h * 0.012, blanco); for (const px of [-0.22, -0.08, 0.06, 0.16]) rect(cx + h * px, yy - h * 0.04, h * 0.05, h * 0.035, vid); }
    for (const px of [0.0, 0.08]) for (const yy of [0.88, 0.8]) rect(cx + h * px, base - h * yy, h * 0.025, h * 0.04, vid);
    // el monte de la loma que tapa la parte de abajo del edificio (con lapachos amarillos)
    copasPerfil(g, x - h * 1.5, x + h * 1.5, px => base - h * (0.32 + 0.12 * Math.sin((px - x) / h * 2.3) ** 2), h, T, 201, base + h * 0.25, 7);
    { const R = semilla(203); g.fillStyle = colHito('#e2c43a', noche, kNb, T, 0.15, 0.6); g.beginPath(); for (let k = 0; k < 40; k++) { const px = x + h * (0.3 + R() * 1.0), py = base - h * (0.05 + R() * 0.25), r = h * (0.015 + R() * 0.02); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); } g.fill(); }
    // las casas de tejas entre los árboles
    for (const [px, w] of [[x - h * 0.9, 0.35], [x - h * 0.45, 0.3], [x + h * 0.05, 0.22]]) { const yy = base - h * 0.06; rect(px, yy - h * 0.1, h * w, h * 0.12, blanco); g.fillStyle = teja; g.beginPath(); g.moveTo(px - h * 0.03, yy - h * 0.1); g.lineTo(px + h * 0.04, yy - h * 0.16); g.lineTo(px + h * (w - 0.04), yy - h * 0.16); g.lineTo(px + h * (w + 0.03), yy - h * 0.1); g.closePath(); g.fill(); for (let k = 0; k < 3; k++) rect(px + h * (0.04 + k * w * 0.3), yy - h * 0.07, h * 0.04, h * 0.05, vid); }
    // el muro de piedra de la orilla, el quincho y el muelle de baranda blanca
    const yO = yAgua + 2;
    rect(x - h * 1.1, yO - h * 0.07, h * 1.0, h * 0.07, piedra);
    g.fillStyle = oscuro(piedra, 0.15); for (let px = x - h * 1.08; px < x - h * 0.1; px += h * 0.07) g.fillRect(px, yO - h * 0.07, Math.max(0.3, h * 0.004), h * 0.07);
    { const qx = x + h * 0.85, qw = h * 0.6, yq = yO - h * 0.07;
      rect(qx - qw / 2, yq, qw, yO - yq, mezcla(oscuro(quincho, 0.3), '#2a2420', 0.3)); for (let k = 0; k <= 5; k++) rect(qx - qw / 2 + k * qw / 5 - h * 0.006, yq, h * 0.012, yO - yq, baranda);
      g.fillStyle = quincho; g.beginPath(); g.moveTo(qx - qw / 2 - h * 0.05, yq); g.lineTo(qx - h * 0.06, yq - h * 0.15); g.lineTo(qx + h * 0.06, yq - h * 0.15); g.lineTo(qx + qw / 2 + h * 0.05, yq); g.closePath(); g.fill();
      if (noche > 0.3) { for (let k = 0; k < 4; k++) rect(qx - qw * 0.35 + k * qw * 0.22, yq + h * 0.01, h * 0.04, h * 0.03, luzHito(noche)); } }
    g.strokeStyle = baranda; g.lineWidth = Math.max(0.5, h * 0.007); g.beginPath();
    const xm1 = x - h * 0.15, xm2 = x + h * 0.5, ym = yAgua - h * 0.012;
    g.moveTo(xm1, ym - h * 0.04); g.lineTo(xm2, ym - h * 0.04); g.moveTo(xm1, ym - h * 0.02); g.lineTo(xm2, ym - h * 0.02); for (let px = xm1; px <= xm2; px += h * 0.04) { g.moveTo(px, ym); g.lineTo(px, ym - h * 0.045); } g.stroke();
    rect(xm1, ym, xm2 - xm1, h * 0.012, colHito('#6a5a48', noche, kNb, T, 0.08, 0.35));
  }

  // --- Emboscada: la iglesia blanca: la torre del medio con su campanario de arcos, el ojo de buey y el chapitel en punta con la cruz; el
  // pórtico de arcos, la balaustrada de las alas con los pináculos y sus banderitas, la bandera paraguaya que cuelga en el frente, la cruz de
  // madera delante y el cerco verde ---
  function emboscadaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('emboscada', x - h * 1.7, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarEmboscada(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarEmboscada(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const cal = paredHito('#efebe0', noche, kNb, T), lado = oscuro(cal, 0.12), sombra = noche > 0.3 ? luzHito(noche, 0.85) : mezcla(oscuro(cal, 0.5), '#3a3a44', 0.35);
    const madera = colHito('#3a2a22', noche, kNb, T, 0.06, 0.25), seto = colHito('#4f8a2a', noche, kNb, T, 0.1, 0.5);
    const cx = x, fw = h * 1.25, tw = h * 0.3, yW = base - h * 0.36, yT = base - h * 0.75;
    if (noche > 0.05) halo(g, cx, base - h * 0.35, h * 0.95, 0.27 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.3, x - h * 0.55, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.12)), h, T, 211, base, 8);
    copasPerfil(g, x + h * 0.75, x + h * 1.3, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.14)), h, T, 212, base, 7);
    // la galería lateral de la derecha, con su techo
    rect(cx + fw / 2, base - h * 0.26, h * 0.3, h * 0.26, oscuro(cal, 0.4)); rect(cx + fw / 2, base - h * 0.28, h * 0.32, h * 0.03, colHito('#5a4a40', noche, kNb, T));
    for (const k of [0.1, 0.2, 0.3]) rect(cx + fw / 2 + h * k - h * 0.01, base - h * 0.25, h * 0.02, h * 0.25, cal);
    // el frente: las alas con la balaustrada, los pináculos y las banderitas
    rect(cx - fw / 2, yW, fw, base - yW, cal); rect(cx + fw / 2 - fw * 0.03, yW, fw * 0.03, base - yW, lado);
    balaustradaHito(g, cx - fw / 2, cx - tw / 2, yW, h * 0.06, cal, h); balaustradaHito(g, cx + tw / 2, cx + fw / 2, yW, h * 0.06, cal, h);
    rect(cx - fw / 2 - h * 0.01, yW - h * 0.005, fw + h * 0.02, h * 0.016, lado);
    const banderitas = ['#d52b1e', '#2f6db3', '#d52b1e', '#2f6db3'];
    [-0.5, -0.24, 0.24, 0.5].forEach((u, i) => { const px = cx + fw * u - (u === 0.5 ? h * 0.02 : u === -0.5 ? -h * 0.02 : 0); pinaculoHito(g, px, yW - h * 0.055, h * 0.1, cal);
      g.strokeStyle = madera; g.lineWidth = Math.max(0.4, h * 0.004); g.beginPath(); g.moveTo(px, yW - h * 0.14); g.lineTo(px, yW - h * 0.2); g.stroke();
      g.fillStyle = colHito(banderitas[i], noche, kNb, T, 0.06, 0.4); g.beginPath(); g.moveTo(px, yW - h * 0.2); g.lineTo(px + h * 0.035, yW - h * 0.185); g.lineTo(px, yW - h * 0.17); g.closePath(); g.fill(); });
    // el pórtico de arcos
    for (const u of [-0.36, -0.12, 0.12, 0.36]) { const ax = cx + fw * u; g.fillStyle = lado; arcoV(ax, base, h * 0.17, h * 0.26); g.fillStyle = sombra; arcoV(ax, base, h * 0.14, h * 0.24); }
    rect(cx - fw * 0.2, base - h * 0.31, fw * 0.4, h * 0.025, oscuro(cal, 0.25));
    // la bandera paraguaya que cuelga en el frente
    ['#d52b1e', '#ffffff', '#0038a8'].forEach((c, j) => rect(cx + fw * 0.17 + j * h * 0.025, base - h * 0.33, h * 0.025, h * 0.27, colHito(c, noche, kNb, T, 0.05, 0.4)));
    // la torre: el cuerpo, el ojo de buey, el campanario de dos arcos y el chapitel con la cruz
    rect(cx - tw / 2, yT, tw, yW - yT + h * 0.01, cal); rect(cx + tw / 2 - tw * 0.1, yT, tw * 0.1, yW - yT, lado);
    g.fillStyle = sombra; g.beginPath(); g.arc(cx, yW - h * 0.06, h * 0.025, 0, 6.283); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = sombra; arcoV(cx + s * tw * 0.22, yT + h * 0.2, tw * 0.25, h * 0.14); }
    g.fillStyle = colHito('#8a6a3a', noche, kNb, T, 0.08, 0.35); g.beginPath(); g.arc(cx + tw * 0.22, yT + h * 0.12, h * 0.018, Math.PI, 0); g.fill();
    rect(cx - tw / 2 - h * 0.012, yT - h * 0.005, tw + h * 0.024, h * 0.018, lado);
    g.fillStyle = cal; g.beginPath(); g.moveTo(cx - tw / 2, yT); g.lineTo(cx, yT - h * 0.2); g.lineTo(cx + tw / 2, yT); g.closePath(); g.fill();
    g.fillStyle = lado; g.beginPath(); g.moveTo(cx, yT - h * 0.2); g.lineTo(cx + tw / 2, yT); g.lineTo(cx + tw * 0.15, yT); g.closePath(); g.fill();
    cruz(cx, yT - h * 0.19, yT - h * 0.27, h * 0.02, madera);
    // la cruz de madera delante y el cerco verde
    rect(cx - h * 0.008, base - h * 0.24, h * 0.016, h * 0.27, madera); rect(cx - h * 0.06, base - h * 0.19, h * 0.12, h * 0.016, madera);
    for (const s of [-1, 1]) { const a = cx + s * h * 0.1, b = cx + s * fw * 0.62; rect(Math.min(a, b), base + h * 0.02, Math.abs(b - a), h * 0.05, seto); rect(Math.min(a, b), base + h * 0.02, Math.abs(b - a), h * 0.01, claro(seto, 0.15)); }
  }

  // --- Piribebuy: la iglesia de paredes amarillas con las galerías bajo techos de tejas, y delante la torre crema del campanario con la
  // puerta en arco, la ventanita, las dos campanas a la vista y la cupulita con la cruz; el árbol grande de la izquierda y la plaza de tierra ---
  function piribebuyEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.2;
    hitoPre('piribebuy', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarPiribebuy(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarPiribebuy(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const amarillo = paredHito('#e9cf72', noche, kNb, T), crema = paredHito('#f4e6b0', noche, kNb, T), lado = oscuro(crema, 0.14), teja = colHito('#8e4a30', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#2e2a28', noche, kNb, T), tierra = colHito('#b5603a', noche, kNb, T, 0.12, 0.5), oro = noche > 0.3 ? '#ffe7a8' : '#c9962e';
    const cx = x + h * 0.1, bw = h * 1.2, tw = h * 0.2, yT = base - h * 0.88;
    if (noche > 0.05) halo(g, cx, base - h * 0.35, h * 0.95, 0.27 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.35, x - h * 0.3, px => base - h * (0.95 - 0.35 * ((px - x + h * 0.8) / (h * 0.6)) ** 2), h, T, 221, base - h * 0.15, 10);   // el árbol grande
    { const tr = colHito('#5a4636', noche, kNb, T); g.strokeStyle = tr; g.lineWidth = Math.max(1, h * 0.04); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - h * 0.8, base); g.lineTo(x - h * 0.78, base - h * 0.4); g.moveTo(x - h * 0.79, base - h * 0.3); g.lineTo(x - h * 0.6, base - h * 0.55); g.stroke(); }
    // el cuerpo amarillo con las galerías y los techos de tejas
    rect(cx - bw / 2, base - h * 0.3, bw, h * 0.3, amarillo);
    rect(cx - bw / 2, base - h * 0.18, bw, h * 0.18, mezcla(oscuro(amarillo, 0.45), '#3a3028', 0.3));
    for (let k = 0; k <= 8; k++) rect(cx - bw / 2 + k * bw / 8 - h * 0.012, base - h * 0.18, h * 0.024, h * 0.18, crema);
    g.fillStyle = teja; g.beginPath(); g.moveTo(cx - bw / 2 - h * 0.06, base - h * 0.17); g.lineTo(cx - bw / 2 + h * 0.08, base - h * 0.27); g.lineTo(cx + bw / 2 - h * 0.08, base - h * 0.27); g.lineTo(cx + bw / 2 + h * 0.06, base - h * 0.17); g.closePath(); g.fill();
    g.fillStyle = oscuro(teja, 0.12); g.beginPath(); g.moveTo(cx - bw * 0.32, base - h * 0.3); g.lineTo(cx - bw * 0.2, base - h * 0.44); g.lineTo(cx + bw * 0.2, base - h * 0.44); g.lineTo(cx + bw * 0.32, base - h * 0.3); g.closePath(); g.fill();
    g.strokeStyle = oscuro(teja, 0.3); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 1; k < 3; k++) { const yy = base - h * (0.17 + k * 0.035); g.moveTo(cx - bw / 2, yy); g.lineTo(cx + bw / 2, yy); } g.stroke();
    // la torre: la base con la puerta en arco, el cuerpo con la ventanita, el campanario con las campanas y la cupulita
    rect(cx - tw * 0.75, base - h * 0.34, tw * 1.5, h * 0.34, crema); rect(cx + tw * 0.75 - tw * 0.15, base - h * 0.34, tw * 0.15, h * 0.34, lado);
    g.fillStyle = lado; arcoV(cx, base, tw * 0.75, h * 0.26); g.fillStyle = vano; arcoV(cx, base, tw * 0.6, h * 0.24);
    rect(cx - tw * 0.8, base - h * 0.36, tw * 1.6, h * 0.025, lado);
    rect(cx - tw / 2, base - h * 0.62, tw, h * 0.27, crema); rect(cx + tw / 2 - tw * 0.15, base - h * 0.62, tw * 0.15, h * 0.27, lado);
    rect(cx - h * 0.02, base - h * 0.5, h * 0.04, h * 0.06, vano);
    rect(cx - tw / 2 - h * 0.01, base - h * 0.64, tw + h * 0.02, h * 0.02, lado);
    rect(cx - tw / 2, yT + h * 0.08, tw, base - h * 0.64 - yT - h * 0.08, crema);
    for (const s of [-1, 1]) { g.fillStyle = noche > 0.3 ? luzHito(noche, 0.6) : mezcla(oscuro(crema, 0.5), '#5a6a80', 0.3); arcoV(cx + s * tw * 0.22, base - h * 0.665, tw * 0.3, h * 0.13);
      g.fillStyle = s < 0 ? colHito('#c0392b', noche, kNb, T, 0.05, 0.4) : oro; g.beginPath(); g.moveTo(cx + s * tw * 0.22 - h * 0.022, base - h * 0.69); g.quadraticCurveTo(cx + s * tw * 0.22, base - h * 0.76, cx + s * tw * 0.22 + h * 0.022, base - h * 0.69); g.closePath(); g.fill(); }
    rect(cx - tw / 2 - h * 0.012, yT + h * 0.07, tw + h * 0.024, h * 0.02, lado);
    g.fillStyle = crema; g.beginPath(); g.moveTo(cx - tw * 0.42, yT + h * 0.08); g.quadraticCurveTo(cx - tw * 0.42, yT - h * 0.02, cx, yT - h * 0.04); g.quadraticCurveTo(cx + tw * 0.42, yT - h * 0.02, cx + tw * 0.42, yT + h * 0.08); g.closePath(); g.fill();
    cruz(cx, yT - h * 0.035, yT - h * 0.11, h * 0.018, colHito('#5a5148', noche, kNb, T));
    // la plaza de tierra colorada
    g.fillStyle = tierra; g.beginPath(); g.ellipse(cx, base + h * 0.03, bw * 0.55, h * 0.035, 0, 0, 6.283); g.fill();
  }

  // --- Atyrá: la iglesia blanca con molduras coloradas: el pórtico de cinco arcos con las puertas rojas, el frontón con el ojo de buey, la
  // torre de dos cuerpos con el balcón de balaustres y el remate con sus arquitos; los cercos recortados y el farol del jardín ---
  function atyraEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.25;
    hitoPre('atyra', x - h * 1.7, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarAtyra(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarAtyra(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const cal = paredHito('#f3f0ea', noche, kNb, T), lado = oscuro(cal, 0.12), rojo = colHito('#b8503a', noche, kNb, T, 0.06, 0.35);
    const vano = noche > 0.3 ? luzHito(noche, 0.85) : mezcla(oscuro(cal, 0.5), '#3a4050', 0.35), seto = colHito('#3f7a2a', noche, kNb, T, 0.1, 0.5), gris = colHito('#7a8088', noche, kNb, T);
    const cx = x, fw = h * 1.05, tw = h * 0.24, yW = base - h * 0.4, yF = base - h * 0.55, yT = base - h * 1.02;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 0.95, 0.27 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.55, x + h * 1.3, px => base - h * (0.55 + 0.1 * Math.sin(px * 0.12)), h, T, 231, base, 8);
    copasPerfil(g, x - h * 1.25, x - h * 0.65, px => base - h * (0.42 + 0.06 * Math.sin(px * 0.2)), h, T, 232, base, 6);
    // el cuerpo y el pórtico de cinco arcos
    rect(cx - fw / 2, yW, fw, base - yW, cal); rect(cx + fw / 2 - fw * 0.03, yW, fw * 0.03, base - yW, lado);
    rect(cx - fw / 2, base - h * 0.03, fw, h * 0.03, rojo);
    for (let k = 0; k < 5; k++) { const ax = cx + fw * (-0.4 + k * 0.2); g.fillStyle = rojo; arcoV(ax, base - h * 0.03, h * 0.15, h * 0.24); g.fillStyle = cal; arcoV(ax, base - h * 0.03, h * 0.13, h * 0.23); g.fillStyle = vano; arcoV(ax, base - h * 0.03, h * 0.11, h * 0.21); if (noche < 0.3) rect(ax - h * 0.035, base - h * 0.13, h * 0.07, h * 0.1, rojo); }
    rect(cx - fw / 2 - h * 0.01, yW - h * 0.01, fw + h * 0.02, h * 0.02, rojo); rect(cx - fw / 2, yW - h * 0.05, fw, h * 0.04, cal); rect(cx - fw / 2 - h * 0.01, yW - h * 0.06, fw + h * 0.02, h * 0.012, rojo);
    // el frontón con el ojo de buey
    g.fillStyle = cal; g.beginPath(); g.moveTo(cx - fw * 0.28, yW - h * 0.06); g.lineTo(cx, yF - h * 0.06); g.lineTo(cx + fw * 0.28, yW - h * 0.06); g.closePath(); g.fill();
    g.strokeStyle = rojo; g.lineWidth = Math.max(0.6, h * 0.012); g.stroke();
    // la torre: el primer cuerpo con el ojo de buey, el balcón, el segundo cuerpo con los arcos y el remate
    rect(cx - tw / 2, base - h * 0.78, tw, h * 0.2, cal); rect(cx + tw / 2 - tw * 0.12, base - h * 0.78, tw * 0.12, h * 0.2, lado);
    for (const s of [-1, 1]) rect(cx + s * tw * 0.4 - h * 0.012, base - h * 0.78, h * 0.024, h * 0.2, rojo);
    g.fillStyle = rojo; g.beginPath(); g.arc(cx, base - h * 0.66, h * 0.035, 0, 6.283); g.fill(); g.fillStyle = vano; g.beginPath(); g.arc(cx, base - h * 0.66, h * 0.024, 0, 6.283); g.fill();
    rect(cx - tw / 2 - h * 0.04, base - h * 0.8, tw + h * 0.08, h * 0.025, cal); balaustradaHito(g, cx - tw / 2 - h * 0.035, cx + tw / 2 + h * 0.035, base - h * 0.8, h * 0.045, cal, h);
    rect(cx - tw * 0.42, yT + h * 0.08, tw * 0.84, base - h * 0.85 - yT - h * 0.08, cal);
    for (const s of [-1, 1]) { rect(cx + s * tw * 0.32 - h * 0.01, yT + h * 0.08, h * 0.02, base - h * 0.85 - yT - h * 0.08, rojo); g.fillStyle = vano; arcoV(cx + s * tw * 0.1, base - h * 0.87, tw * 0.15, h * 0.06); }
    rect(cx - tw * 0.5, yT + h * 0.06, tw, h * 0.025, rojo);
    rect(cx - tw * 0.38, yT, tw * 0.76, h * 0.065, cal); for (let k = 0; k < 3; k++) { g.fillStyle = vano; arcoV(cx + (k - 1) * tw * 0.22, yT + h * 0.055, tw * 0.1, h * 0.035); }
    rect(cx - tw * 0.42, yT - h * 0.012, tw * 0.84, h * 0.016, rojo);
    // los cercos recortados y el farol
    for (const [a, b] of [[-0.75, -0.12], [0.12, 0.7]]) { rect(cx + fw * a, base + h * 0.02, fw * (b - a), h * 0.05, seto); rect(cx + fw * a, base + h * 0.02, fw * (b - a), h * 0.01, claro(seto, 0.15)); }
    for (const px of [cx - fw * 0.85, cx - fw * 0.65]) { rect(px - h * 0.04, base - h * 0.02, h * 0.08, h * 0.08, seto); }
    rect(cx + fw * 0.68, base - h * 0.28, h * 0.008, h * 0.3, gris); g.fillStyle = noche > 0.3 ? '#fff1c8' : cal; g.beginPath(); g.arc(cx + fw * 0.68, base - h * 0.29, h * 0.016, 0, 6.283); g.fill(); if (noche > 0.3) halo(g, cx + fw * 0.68, base - h * 0.29, h * 0.1, 0.4 * noche);
  }

  // --- Tobatí: el arco de piedra del cerro: la gran roca de arenisca gastada con el hueco del arco por donde se ve el cielo, las lajas
  // inclinadas de la derecha, las piedras sueltas, los arbustos y los árboles que crecen arriba ---
  function tobatiEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 1.0;
    hitoPre('tobati', x - h * 1.7, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarTobati(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarTobati(g, x, base, h, noche, kNb, T, yAgua) {
    const roca = colHito('#a8957a', noche, kNb, T, 0.12, 0.55), rocaOsc = oscuro(roca, 0.25), rocaCl = claro(roca, 0.18), cavidad = colHito('#c79a62', noche, kNb, T, 0.1, 0.55);
    const cx = x, R = semilla(241);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, cx - h * 0.7, cx + h * 0.2, px => base - h * (0.82 + 0.06 * Math.sin(px * 0.3)), h, T, 242, base - h * 0.62, 3);   // los arbustos de arriba
    copasPerfil(g, cx + h * 0.45, cx + h * 0.95, px => base - h * (0.85 + 0.1 * Math.sin(px * 0.2)), h, T, 243, base - h * 0.45, 5);
    // la roca grande con el hueco del arco (relleno par-impar: el hueco queda abierto)
    const borde = [[-1.05, 0], [-0.95, 0.35], [-0.85, 0.62], [-0.6, 0.78], [-0.25, 0.8], [0.05, 0.74], [0.25, 0.6], [0.35, 0.4], [0.42, 0.2], [0.5, 0]];
    g.fillStyle = roca; g.beginPath(); borde.forEach(([u, v], i) => { const px = cx + u * h + (R() - 0.5) * h * 0.03, py = base - v * h; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath();
    g.moveTo(cx - h * 0.6, base); g.lineTo(cx - h * 0.62, base - h * 0.2); g.quadraticCurveTo(cx - h * 0.5, base - h * 0.52, cx - h * 0.2, base - h * 0.5); g.quadraticCurveTo(cx + h * 0.05, base - h * 0.44, cx + h * 0.1, base - h * 0.2); g.lineTo(cx + h * 0.12, base); g.closePath();
    g.fill('evenodd');
    // el canto iluminado del arco y la sombra de adentro
    g.strokeStyle = cavidad; g.lineWidth = Math.max(0.8, h * 0.04); g.beginPath(); g.moveTo(cx - h * 0.6, base - h * 0.18); g.quadraticCurveTo(cx - h * 0.5, base - h * 0.5, cx - h * 0.2, base - h * 0.48); g.quadraticCurveTo(cx + h * 0.04, base - h * 0.42, cx + h * 0.09, base - h * 0.2); g.stroke();
    g.fillStyle = rocaOsc; g.beginPath(); g.moveTo(cx + h * 0.12, base); g.lineTo(cx + h * 0.1, base - h * 0.2); g.quadraticCurveTo(cx + h * 0.2, base - h * 0.35, cx + h * 0.35, base - h * 0.4); g.lineTo(cx + h * 0.42, base - h * 0.2); g.lineTo(cx + h * 0.5, base); g.closePath(); g.fill();
    g.strokeStyle = rocaCl; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 0; k < 6; k++) { const yy = base - h * (0.56 + k * 0.035); g.moveTo(cx - h * (0.85 - k * 0.04), yy); g.quadraticCurveTo(cx - h * 0.4, yy - h * 0.03, cx + h * (0.1 - k * 0.03), yy + h * 0.02); } g.stroke();
    // las lajas inclinadas de la derecha
    g.fillStyle = mezcla(roca, '#d8ccb8', 0.25); g.beginPath(); g.moveTo(cx + h * 0.5, base); g.lineTo(cx + h * 0.62, base - h * 0.62); g.quadraticCurveTo(cx + h * 0.78, base - h * 0.72, cx + h * 0.9, base - h * 0.55); g.lineTo(cx + h * 1.1, base); g.closePath(); g.fill();
    g.strokeStyle = rocaOsc; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); g.moveTo(cx + h * 0.66, base - h * 0.5); g.lineTo(cx + h * 0.95, base - h * 0.15); g.moveTo(cx + h * 0.7, base - h * 0.3); g.lineTo(cx + h * 0.82, base - h * 0.05); g.stroke();
    // las piedras sueltas del sendero y los arbustos de abajo
    for (let k = 0; k < 6; k++) { const px = cx - h * 0.4 + k * h * 0.15 + R() * h * 0.05, r = h * (0.03 + R() * 0.03); g.fillStyle = k % 2 ? rocaCl : roca; g.beginPath(); g.ellipse(px, base + h * 0.01, r * 1.3, r, 0, Math.PI, 0); g.fill(); }
    copasPerfil(g, cx - h * 1.3, cx - h * 0.95, px => base - h * (0.3 + 0.05 * Math.sin(px)), h, T, 244, base, 4);
  }

  // --- Ybycuí: la casona de La Rosada, en el parque nacional: el edificio largo y bajo de paredes claras con el techo de tejas a cuatro
  // aguas, las buhardillas, la galería de pilares oscuros y el zócalo de piedra; delante, el brocal de piedra, el mástil y los árboles del monte ---
  function ybycuiEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.05, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('ybycui', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarYbycui(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarYbycui(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const pared = paredHito('#f0e6cc', noche, kNb, T), teja = colHito('#b85a36', noche, kNb, T), madera = colHito('#3a2c26', noche, kNb, T, 0.06, 0.25);
    const piedra = colHito('#8a8478', noche, kNb, T, 0.1, 0.45), vano = noche > 0.3 ? luzHito(noche) : madera, metal = colHito('#d8d8d4', noche, kNb, T), palma = colHito('#3e6f30', noche, kNb, T, 0.12, 0.5);
    const cx = x, bw = h * 1.6, x1 = cx - bw / 2, x2 = cx + bw / 2, yW = base - h * 0.24, yR = base - h * 0.42;
    if (noche > 0.05) halo(g, cx, base - h * 0.25, h * 1.0, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.1, x + h * 1.2, px => base - h * (0.62 + 0.18 * Math.sin((px - x) / h * 2.1) ** 2), h, T, 251, base - h * 0.3, 7);   // el monte de atrás
    palmeraHito(g, x1 - h * 0.15, base, h * 0.6, palma);
    // la pared con el zócalo de piedra, las ventanas y la galería de pilares
    rect(x1, yW, bw, base - yW, pared); rect(x1, base - h * 0.05, bw, h * 0.05, piedra);
    for (let k = 0; k < 9; k++) rect(x1 + bw * (0.05 + k * 0.11), base - h * 0.18, h * 0.06, h * 0.13, vano);
    for (let k = 0; k <= 12; k++) rect(x1 + bw * (0.02 + k * 0.08) - h * 0.008, yW, h * 0.016, base - yW - h * 0.05, madera);
    // el techo de tejas a cuatro aguas con las buhardillas
    g.fillStyle = teja; g.beginPath(); g.moveTo(x1 - h * 0.06, yW + h * 0.01); g.lineTo(x1 + h * 0.18, yR); g.lineTo(x2 - h * 0.18, yR); g.lineTo(x2 + h * 0.06, yW + h * 0.01); g.closePath(); g.fill();
    g.strokeStyle = oscuro(teja, 0.2); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 1; k < 4; k++) { const v = k / 4, yy = yR + (yW - yR) * v; g.moveTo(x1 + h * 0.18 - h * 0.24 * v, yy); g.lineTo(x2 - h * 0.18 + h * 0.24 * v, yy); } g.stroke();
    for (const u of [-0.3, 0, 0.3]) { const px = cx + bw * u; rect(px - h * 0.035, yR - h * 0.03, h * 0.07, h * 0.06, pared); g.fillStyle = oscuro(teja, 0.15); g.beginPath(); g.moveTo(px - h * 0.05, yR - h * 0.03); g.lineTo(px, yR - h * 0.07); g.lineTo(px + h * 0.05, yR - h * 0.03); g.closePath(); g.fill(); }
    // el brocal de piedra y el mástil con la bandera
    rect(cx + h * 0.15, base - h * 0.02, h * 0.4, h * 0.09, piedra); rect(cx + h * 0.15, base - h * 0.02, h * 0.4, h * 0.012, claro(piedra, 0.15));
    g.fillStyle = oscuro(piedra, 0.2); for (let px = cx + h * 0.18; px < cx + h * 0.55; px += h * 0.06) g.fillRect(px, base - h * 0.01, Math.max(0.3, h * 0.004), h * 0.08);
    rect(cx + h * 0.62, base - h * 0.95, h * 0.01, h * 1.0, metal);
  }
  function ybycuiBandera(t, anim, kLuz, kNb, T, yAgua) {          // la bandera flamea en el mástil, encima del dibujo fijo
    ybycuiEsc(t, anim, kLuz, kNb, T, yAgua);
    const x = lomaAlta(), h = tamHito() * 1.05, base = altColina(x) + eH * 0.03;
    banderaHito(x + h * 0.625, base - h * 0.95, h * 0.2, h * 0.12, t, anim, 1 - kLuz, kNb, 0.6);
  }

  // --- Santa María (Misiones): la iglesia blanca de frontón dentado con la cruz, el alero de tejas sobre la puerta, el zócalo de piedra roja
  // y, a la izquierda, la torre cuadrada con las persianas de tres cuerpos, la franja colorada y la cúpula blanca con su cruz ---
  function santaMariaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.2;
    hitoPre('santamaria', x - h * 1.7, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSantaMaria(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarSantaMaria(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const cal = paredHito('#f4f3ee', noche, kNb, T), lado = oscuro(cal, 0.12), rojo = colHito('#a8342a', noche, kNb, T, 0.06, 0.35), teja = colHito('#9a4a30', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#3a2c26', noche, kNb, T, 0.06, 0.25), persiana = noche > 0.3 ? luzHito(noche, 0.6) : mezcla(oscuro(cal, 0.45), '#4a4a50', 0.3), losa = colHito('#9a5a48', noche, kNb, T, 0.12, 0.5);
    const tx = x - h * 0.35, tw = h * 0.3, yT = base - h * 0.85, bx1 = tx + tw / 2, bx2 = x + h * 0.65, bc = (bx1 + bx2) / 2, yW = base - h * 0.34, yA = base - h * 0.6;
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 0.95, 0.27 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, tx - h * 0.85, tx - h * 0.2, px => base - h * (0.72 + 0.08 * Math.sin(px * 0.13)), h, T, 261, base, 8);
    copasPerfil(g, bx2 + h * 0.05, bx2 + h * 0.6, px => base - h * (0.6 + 0.08 * Math.sin(px * 0.15)), h, T, 262, base, 7);
    // la nave con el frontón dentado y la cruz
    rect(bx1, yW, bx2 - bx1, base - yW, cal); rect(bx2 - h * 0.03, yW, h * 0.03, base - yW, lado);
    g.fillStyle = cal; g.beginPath(); g.moveTo(bx1, yW + h * 0.002); g.lineTo(bc, yA); g.lineTo(bx2, yW + h * 0.002); g.closePath(); g.fill();
    g.fillStyle = lado; for (let k = 0; k <= 12; k++) { const v = k / 12; for (const s of [-1, 1]) { const px = bc + s * (bx2 - bc) * v, py = yA + (yW - yA) * v; g.fillRect(px - h * 0.008, py - h * 0.018, h * 0.016, h * 0.016); } }
    cruz(bc, yA - h * 0.01, yA - h * 0.1, h * 0.022, colHito('#5a5148', noche, kNb, T));
    rect(bc - h * 0.03, yW - h * 0.1, h * 0.06, h * 0.06, persiana);
    // el zócalo de piedra roja con las juntas blancas
    rect(tx - tw / 2, base - h * 0.07, bx2 - tx + tw / 2, h * 0.07, rojo);
    g.strokeStyle = mezcla(cal, '#ffffff', 0.3); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let px = tx - tw / 2; px < bx2; px += h * 0.05) { g.moveTo(px, base - h * 0.07); g.lineTo(px + h * 0.025, base - h * 0.035); g.lineTo(px, base); } g.stroke();
    // el alero de tejas sobre la puerta, con sus dos pilares
    rect(bc - h * 0.08, base - h * 0.24, h * 0.16, h * 0.24, vano);
    for (const s of [-1, 1]) rect(bc + s * h * 0.15 - h * 0.012, base - h * 0.22, h * 0.024, h * 0.22, colHito('#5a4636', noche, kNb, T));
    g.fillStyle = teja; g.beginPath(); g.moveTo(bc - h * 0.22, base - h * 0.21); g.lineTo(bc, base - h * 0.32); g.lineTo(bc + h * 0.22, base - h * 0.21); g.closePath(); g.fill();
    // la torre con las persianas, la franja colorada y la cúpula
    rect(tx - tw / 2, yT, tw, base - yT, cal); rect(tx + tw / 2 - tw * 0.12, yT, tw * 0.12, base - yT, lado);
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const px = tx + s * tw * 0.22, py = yT + h * (0.09 + k * 0.14); rect(px - h * 0.03, py, h * 0.06, h * 0.11, persiana); g.fillStyle = lado; for (let j = 1; j < 5; j++) g.fillRect(px - h * 0.03, py + j * h * 0.022, h * 0.06, Math.max(0.3, h * 0.004)); }
    rect(tx - tw * 0.1, base - h * 0.28, tw * 0.2, h * 0.21, vano);
    rect(tx - tw / 2 - h * 0.015, base - h * 0.32, tw + h * 0.03, h * 0.015, lado);
    rect(tx - tw / 2 - h * 0.012, yT - h * 0.035, tw + h * 0.024, h * 0.04, rojo);
    g.fillStyle = cal; g.beginPath(); g.arc(tx, yT - h * 0.035, tw * 0.36, Math.PI, 0); g.closePath(); g.fill();
    cruz(tx, yT - h * 0.035 - tw * 0.36, yT - h * 0.035 - tw * 0.36 - h * 0.08, h * 0.02, colHito('#5a5148', noche, kNb, T));
    // el piso de lajas
    g.fillStyle = losa; g.beginPath(); g.ellipse(bc, base + h * 0.03, h * 0.75, h * 0.035, 0, 0, 6.283); g.fill();
  }

  // --- Santiago (Misiones): el museo Tesoros Jesuíticos: la casa de paredes blancas bajo el techo de tejas con el alero hondo, el
  // entramado de madera oscura del frontón, los pilares de la galería y el letrero; delante, el murito blanco con pilares y los portones de
  // rejas, la vereda de lajas y el barranco de tierra colorada a la derecha ---
  function santiagoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 0.95;
    hitoPre('santiago', x - h * 1.7, y0, h * 3.4, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSantiago(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarSantiago(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const cal = paredHito('#f4f2ea', noche, kNb, T), lado = oscuro(cal, 0.12), teja = colHito('#b0603a', noche, kNb, T), madera = colHito('#2f2420', noche, kNb, T, 0.06, 0.25);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#7a3a28', noche, kNb, T, 0.06, 0.3), reja = colHito('#1f1f22', noche, kNb, T, 0.04, 0.2), tierra = colHito('#b5523a', noche, kNb, T, 0.12, 0.5), laja = colHito('#a8604a', noche, kNb, T, 0.12, 0.5);
    const cx = x, bw = h * 1.1, x1 = cx - bw / 2, x2 = cx + bw / 2, yW = base - h * 0.34, yA = base - h * 0.62, gx1 = cx - h * 0.02, gx2 = x2 + h * 0.1;
    if (noche > 0.05) halo(g, cx, base - h * 0.3, h * 0.9, 0.25 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x1 - h * 0.55, x1 + h * 0.1, px => base - h * (0.7 + 0.1 * Math.sin(px * 0.2)), h, T, 271, base, 8);
    // el barranco de tierra colorada
    g.fillStyle = tierra; g.beginPath(); g.moveTo(x2 + h * 0.1, base); g.lineTo(x2 + h * 0.2, base - h * 0.35); g.quadraticCurveTo(x2 + h * 0.4, base - h * 0.45, x2 + h * 0.6, base - h * 0.3); g.lineTo(x2 + h * 0.7, base); g.closePath(); g.fill();
    // la casa: la pared, las aberturas, el letrero y el techo con el alero hondo
    rect(x1, yW, bw, base - yW, cal); rect(x1, yW, h * 0.05, base - yW, lado);
    rect(x1 + bw * 0.12, base - h * 0.24, h * 0.12, h * 0.24, vano); rect(x1 + bw * 0.34, base - h * 0.2, h * 0.06, h * 0.08, madera);
    rect(gx1 + h * 0.2, base - h * 0.2, h * 0.1, h * 0.14, vano);
    textoHito(g, 'TESOROS JESUITICOS', gx1 + h * 0.25, base - h * 0.27, h * 0.4, h * 0.045, madera, 700);
    g.fillStyle = teja; g.beginPath(); g.moveTo(x1 - h * 0.08, yW + h * 0.02); g.lineTo(gx1 - h * 0.03, yW - h * 0.1); g.lineTo(gx1 - h * 0.03, yW + h * 0.02); g.closePath(); g.fill();
    g.fillStyle = cal; g.beginPath(); g.moveTo(gx1, yW); g.lineTo((gx1 + gx2) / 2, yA + h * 0.04); g.lineTo(gx2, yW); g.closePath(); g.fill();
    g.strokeStyle = madera; g.lineWidth = Math.max(0.6, h * 0.014); g.beginPath();
    g.moveTo(gx1 + h * 0.02, yW - h * 0.005); g.lineTo(gx2 - h * 0.02, yW - h * 0.005); g.moveTo((gx1 + gx2) / 2, yA + h * 0.05); g.lineTo((gx1 + gx2) / 2, yW);
    for (const s of [-1, 1]) { const mx = (gx1 + gx2) / 2 + s * (gx2 - gx1) * 0.22; g.moveTo(mx - h * 0.06, yW); g.lineTo(mx + h * 0.06, yW - h * 0.1); g.moveTo(mx + h * 0.06, yW); g.lineTo(mx - h * 0.06, yW - h * 0.1); }
    g.stroke();
    g.strokeStyle = teja; g.lineWidth = Math.max(1, h * 0.04); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(gx1 - h * 0.06, yW + h * 0.03); g.lineTo((gx1 + gx2) / 2, yA); g.lineTo(gx2 + h * 0.06, yW + h * 0.03); g.stroke();
    for (const px of [x1 + h * 0.02, gx1 + h * 0.03, gx2 - h * 0.03]) rect(px - h * 0.015, yW, h * 0.03, base - yW, madera);
    // el murito blanco con pilares, los portones de rejas y la vereda de lajas
    const yM = base + h * 0.08;
    g.fillStyle = laja; g.fillRect(x1 - h * 0.2, base, bw + h * 0.6, yM - base);
    rect(x1 - h * 0.2, yM - h * 0.1, bw + h * 0.6, h * 0.1, cal);
    for (const u of [0, 0.3, 0.55, 0.8, 1]) rect(x1 - h * 0.22 + (bw + h * 0.6) * u - h * 0.03, yM - h * 0.15, h * 0.06, h * 0.15, cal);
    g.strokeStyle = reja; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); for (const [a, b] of [[0.3, 0.55], [0.55, 0.8]]) { const xa = x1 - h * 0.2 + (bw + h * 0.6) * a + h * 0.035, xb = x1 - h * 0.2 + (bw + h * 0.6) * b - h * 0.035; g.rect(xa, yM - h * 0.14, xb - xa, h * 0.12); for (let px = xa; px < xb; px += h * 0.025) { g.moveTo(px, yM - h * 0.14); g.lineTo(px, yM - h * 0.02); } } g.stroke();
  }

  // --- Quiindy: el monumento de la entrada: la pelota de fútbol gigante sobre las dos manos que se dan el apretón, el letrero QUIINDY en
  // arco arriba y la base blanca con LA PERLA DEL YPOA, sobre el pasto; de noche, el letrero iluminado ---
  function quiindyEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.15, base = altColina(x) + eH * 0.03, y0 = base - h * 1.05;
    hitoPre('quiindy', x - h * 1.6, y0, h * 3.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarQuiindy(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarQuiindy(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = colHito('#f6f6f4', noche, kNb, T, 0.04, noche > 0.3 ? 0.12 : 0.3), negro = colHito('#1f2226', noche, kNb, T, 0.04, 0.15), gris = colHito('#9aa0a6', noche, kNb, T, 0.08, 0.35), azul = colHito('#2a3e6a', noche, kNb, T, 0.05, 0.25);
    const cx = x, r = h * 0.3, cy = base - h * 0.58;
    if (noche > 0.05) halo(g, cx, cy, h * 0.85, 0.35 * noche, '230,238,255');
    lomaHito(g, x, base, h * 1.4, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.25, x - h * 0.5, px => base - h * (0.35 + 0.06 * Math.sin(px * 0.2)), h, T, 281, base, 6);
    copasPerfil(g, x + h * 0.5, x + h * 1.25, px => base - h * (0.38 + 0.06 * Math.sin(px * 0.2)), h, T, 282, base, 6);
    // la base con el letrero y el poste
    rect(cx - h * 0.05, base - h * 0.2, h * 0.1, h * 0.12, gris);
    rect(cx - h * 0.42, base - h * 0.1, h * 0.84, h * 0.1, blanco); rect(cx - h * 0.42, base - h * 0.012, h * 0.84, h * 0.012, gris);
    textoHito(g, 'LA PERLA DEL YPOA', cx, base - h * 0.05, h * 0.74, h * 0.06, negro, 800);
    // la pelota: blanca con el pentágono del medio y los de alrededor, recortados en el círculo
    g.fillStyle = blanco; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.clip();
    const pent = (px, py, rr, rot) => { g.beginPath(); for (let k = 0; k < 5; k++) { const a = rot + k * 2 * Math.PI / 5; g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    g.fillStyle = negro; pent(cx, cy, r * 0.32, -Math.PI / 2);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + Math.PI / 5 + k * 2 * Math.PI / 5; pent(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95, r * 0.3, a + Math.PI); }
    g.strokeStyle = gris; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath();
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5, b = a + Math.PI / 5; g.moveTo(cx + Math.cos(a) * r * 0.32, cy + Math.sin(a) * r * 0.32); g.lineTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62); g.lineTo(cx + Math.cos(b) * r * 0.66, cy + Math.sin(b) * r * 0.66); }
    g.stroke(); g.restore();
    g.strokeStyle = gris; g.lineWidth = Math.max(0.6, h * 0.012); g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
    // las manos que se dan el apretón (blancas, con el contorno oscuro)
    const mano = s => { g.beginPath(); g.moveTo(cx + s * h * 0.28, base - h * 0.22); g.lineTo(cx + s * h * 0.06, base - h * 0.22); g.quadraticCurveTo(cx - s * h * 0.06, base - h * 0.26, cx - s * h * 0.02, base - h * 0.33); g.lineTo(cx + s * h * 0.12, base - h * 0.35); g.lineTo(cx + s * h * 0.28, base - h * 0.32); g.closePath(); };
    g.lineWidth = Math.max(0.6, h * 0.01); g.strokeStyle = gris; g.fillStyle = blanco; mano(-1); g.fill(); g.stroke(); mano(1); g.fill(); g.stroke();
    g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(cx - h * 0.05 + k * h * 0.035, base - h * 0.34); g.lineTo(cx - h * 0.02 + k * h * 0.03, base - h * 0.25); } g.stroke();
    // el letrero QUIINDY en arco, arriba de la pelota
    g.fillStyle = azul; g.beginPath(); g.arc(cx, cy, r * 1.32, Math.PI * 1.22, Math.PI * 1.78); g.arc(cx, cy, r * 1.06, Math.PI * 1.78, Math.PI * 1.22, true); g.closePath(); g.fill();
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.5, h * 0.008); g.stroke();
    g.save(); g.fillStyle = noche > 0.3 ? '#ffffff' : blanco; g.font = `800 ${Math.max(4, r * 0.22)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const L = 'QUIINDY'; for (let k = 0; k < L.length; k++) { const a = Math.PI * 1.29 + k * (Math.PI * 0.42 / (L.length - 1)); g.save(); g.translate(cx + Math.cos(a) * r * 1.19, cy + Math.sin(a) * r * 1.19); g.rotate(a + Math.PI / 2); g.fillText(L[k], 0, 0); g.restore(); }
    g.restore();
  }

  // --- Ypacaraí: la iglesia de piedra gris gastada por el tiempo, con la torre octogonal del medio y su cupulita con la cruz, el ojo de
  // buey, la entrada en arco entre las plantas y las alas bajas con sus ventanas; a la derecha, la orilla del lago con los juncos, los
  // postes y las canoas blancas y verdes con la franja roja ---
  function ypacaraiEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.2;
    hitoPre('ypacarai', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarYpacarai(g, x, base, h, noche, kNb, T, yAgua));
  }
  function canoaHito(g, cx, y, L, casco, borda, franja, h) {          // la canoa de los pescadores, de costado: casco blanco, borda de color, franja roja
    g.fillStyle = casco; g.beginPath(); g.moveTo(cx - L * 0.5, y - L * 0.11); g.lineTo(cx + L * 0.5, y - L * 0.13); g.quadraticCurveTo(cx + L * 0.44, y, cx + L * 0.34, y); g.lineTo(cx - L * 0.36, y); g.quadraticCurveTo(cx - L * 0.46, y, cx - L * 0.5, y - L * 0.11); g.closePath(); g.fill();
    g.fillStyle = borda; g.beginPath(); g.moveTo(cx - L * 0.5, y - L * 0.11); g.lineTo(cx + L * 0.5, y - L * 0.13); g.lineTo(cx + L * 0.49, y - L * 0.09); g.lineTo(cx - L * 0.49, y - L * 0.075); g.closePath(); g.fill();
    g.strokeStyle = franja; g.lineWidth = Math.max(0.5, L * 0.025); g.beginPath(); g.moveTo(cx - L * 0.38, y - L * 0.035); g.quadraticCurveTo(cx, y - L * 0.06, cx + L * 0.42, y - L * 0.05); g.stroke();
  }
  function armarYpacarai(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const piedra = paredHito('#a39a8c', noche, kNb, T), lado = oscuro(piedra, 0.16), mancha = oscuro(piedra, 0.28), borde = claro(piedra, 0.12);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#2e2a2c', piedra, 0.1), vidrio = noche > 0.3 ? luzHito(noche, 0.9) : mezcla('#5a6470', piedra, 0.2);
    const cx = x - h * 0.25, yA = base - h * 0.36, yC = base - h * 0.6, yT = base - h * 0.84;
    if (noche > 0.05) halo(g, cx, base - h * 0.45, h * 1.1, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, cx + h * 0.55, cx + h * 1.05, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.15)), h, T, 301, base, 9);   // el árbol grande de la derecha
    // las alas bajas, con la cornisa y dos ventanas en arco a cada lado
    rect(cx - h * 0.55, yA, h * 1.1, base - yA, piedra); rect(cx + h * 0.47, yA, h * 0.08, base - yA, lado);
    rect(cx - h * 0.57, yA - h * 0.025, h * 1.14, h * 0.03, borde); rect(cx - h * 0.57, yA - h * 0.005, h * 1.14, h * 0.008, mancha);
    g.fillStyle = vano; for (const s of [-1, 1]) for (const d of [0.3, 0.42]) arcoV(cx + s * h * d, yA + h * 0.15, h * 0.05, h * 0.09);
    // el cuerpo del medio, más alto, con las pilastras, el ojo de buey y la entrada en arco
    rect(cx - h * 0.22, yC, h * 0.44, base - yC, piedra);
    for (const s of [-1, 1]) rect(cx + s * h * 0.22 - h * 0.025, yC - h * 0.02, h * 0.05, base - yC + h * 0.02, lado);
    rect(cx - h * 0.25, yC - h * 0.03, h * 0.5, h * 0.035, borde);
    g.fillStyle = mancha; g.beginPath(); g.moveTo(cx - h * 0.2, yC + h * 0.12); g.lineTo(cx, yC + h * 0.02); g.lineTo(cx + h * 0.2, yC + h * 0.12); g.lineTo(cx + h * 0.2, yC + h * 0.135); g.lineTo(cx, yC + h * 0.035); g.lineTo(cx - h * 0.2, yC + h * 0.135); g.closePath(); g.fill();
    g.fillStyle = borde; g.beginPath(); g.arc(cx, yC + h * 0.17, h * 0.05, 0, 6.283); g.fill(); g.fillStyle = vidrio; g.beginPath(); g.arc(cx, yC + h * 0.17, h * 0.037, 0, 6.283); g.fill();
    g.strokeStyle = borde; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(cx - h * 0.037, yC + h * 0.17); g.lineTo(cx + h * 0.037, yC + h * 0.17); g.moveTo(cx, yC + h * 0.133); g.lineTo(cx, yC + h * 0.207); g.stroke();
    g.fillStyle = borde; arcoV(cx, base, h * 0.19, h * 0.27); g.fillStyle = vano; arcoV(cx, base, h * 0.15, h * 0.24);
    // la torre: el cuerpo octogonal (de frente, con sus caras laterales en sombra), el campanario de arcos y la cupulita
    rect(cx - h * 0.1, yT, h * 0.2, yC - yT, piedra); rect(cx - h * 0.1, yT, h * 0.035, yC - yT, lado); rect(cx + h * 0.065, yT, h * 0.035, yC - yT, lado);
    g.fillStyle = vano; arcoV(cx, yC - h * 0.04, h * 0.05, h * 0.09); arcoV(cx, yT + h * 0.1, h * 0.055, h * 0.08);
    rect(cx - h * 0.115, yT - h * 0.015, h * 0.23, h * 0.022, borde);
    rect(cx - h * 0.075, yT - h * 0.09, h * 0.15, h * 0.08, piedra); rect(cx - h * 0.075, yT - h * 0.09, h * 0.025, h * 0.08, lado); rect(cx + h * 0.05, yT - h * 0.09, h * 0.025, h * 0.08, lado);
    g.fillStyle = vano; arcoV(cx, yT - h * 0.02, h * 0.04, h * 0.055);
    g.fillStyle = piedra; g.beginPath(); g.moveTo(cx - h * 0.08, yT - h * 0.09); g.quadraticCurveTo(cx - h * 0.07, yT - h * 0.17, cx, yT - h * 0.18); g.quadraticCurveTo(cx + h * 0.07, yT - h * 0.17, cx + h * 0.08, yT - h * 0.09); g.closePath(); g.fill();
    g.fillStyle = lado; g.beginPath(); g.moveTo(cx + h * 0.02, yT - h * 0.178); g.quadraticCurveTo(cx + h * 0.07, yT - h * 0.17, cx + h * 0.08, yT - h * 0.09); g.lineTo(cx + h * 0.04, yT - h * 0.09); g.closePath(); g.fill();
    cruz(cx, yT - h * 0.18, yT - h * 0.26, h * 0.025, colHito('#3a3632', noche, kNb, T, 0.05, 0.3));
    // las manchas oscuras de la piedra vieja, que bajan desde las cornisas
    { const R = semilla(303); g.fillStyle = mezcla(mancha, piedra, 0.35); for (let k = 0; k < 26; k++) { const px = cx + h * (R() * 1.06 - 0.53), y1 = R() < 0.5 ? yA : yC, top = (Math.abs(px - cx) < h * 0.22 ? yC : yA) + h * 0.01; if (y1 < top - h * 0.02) continue; g.fillRect(px, top, h * (0.006 + R() * 0.01), h * (0.04 + R() * 0.1)); } }
    // el camino de la entrada, las plantas a los lados de la puerta y la palmera
    g.fillStyle = colHito('#c9bfa8', noche, kNb, T, 0.12, 0.45); g.beginPath(); g.moveTo(cx - h * 0.07, base); g.lineTo(cx + h * 0.07, base); g.lineTo(cx + h * 0.16, base + h * 0.08); g.lineTo(cx - h * 0.16, base + h * 0.08); g.closePath(); g.fill();
    const hoja = colHito('#4f7d34', noche, kNb, T, 0.1, 0.5);
    for (const s of [-1, 1]) { palmeraHito(g, cx + s * h * 0.15, base, h * 0.16, hoja); palmeraHito(g, cx + s * h * 0.36, base, h * 0.13, hoja); }
    palmeraHito(g, cx - h * 0.75, base + h * 0.02, h * 0.5, colHito('#4a7a35', noche, kNb, T, 0.1, 0.5));
    // la orilla del lago: los juncos, los postes en el agua y las canoas
    const junco = colHito('#8fb54a', noche, kNb, T, 0.12, 0.55), poste = colHito('#4a3e34', noche, kNb, T, 0.06, 0.3);
    { const R = semilla(305); g.strokeStyle = junco; g.lineWidth = Math.max(0.5, h * 0.006); g.beginPath(); for (let k = 0; k < 70; k++) { const px = x + h * (0.45 + R() * 1.0), al = h * (0.04 + R() * 0.06); g.moveTo(px, yAgua); g.lineTo(px + h * (R() - 0.5) * 0.02, yAgua - al); } g.stroke(); }
    for (const [dx, al] of [[0.55, 0.09], [0.95, 0.07], [1.25, 0.1], [1.6, 0.08]]) rect(x + h * dx, yAgua - h * al, Math.max(0.6, h * 0.01), h * al + 2, poste);
    const blancoB = colHito('#f2f0ea', noche, kNb, T, 0.06, 0.4), verde = colHito('#2e8a4e', noche, kNb, T, 0.06, 0.35), rojo = colHito('#d0352a', noche, kNb, T, 0.06, 0.35);
    // la playita de barro de la orilla, donde descansan las canoas
    g.fillStyle = colHito('#7a6450', noche, kNb, T, 0.12, 0.5); g.beginPath(); g.moveTo(x + h * 0.45, yAgua + 2); g.quadraticCurveTo(x + h * 1.1, yAgua - h * 0.09, x + h * 1.85, yAgua - h * 0.02); g.lineTo(x + h * 1.85, yAgua + 2); g.closePath(); g.fill();
    canoaHito(g, x + h * 0.8, yAgua - h * 0.02, h * 0.5, blancoB, verde, rojo, h);
    canoaHito(g, x + h * 1.3, yAgua - h * 0.035, h * 0.58, blancoB, verde, rojo, h);
    canoaHito(g, x + h * 1.1, yAgua + 1, h * 0.4, verde, oscuro(verde, 0.2), blancoB, h);
  }

  // --- Itá: la iglesia blanca de la plaza: la torre del medio con el letrero, la imagen en su nicho, el reloj y la cupulita; el cuerpo
  // central con el ojo de buey y la puerta grande, las alas con los pórticos de arcos y las torrecitas de las esquinas, y la escalinata roja ---
  function itaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('ita', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarIta(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarIta(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const cal = paredHito('#f1efe8', noche, kNb, T), lado = oscuro(cal, 0.13), linea = oscuro(cal, 0.22);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#2f2c30', cal, 0.08), ladrillo = colHito('#b4483a', noche, kNb, T, 0.1, 0.45);
    const cx = x, yW = base - h * 0.34, yM = base - h * 0.42, yC = base - h * 0.56, yT = base - h * 0.84;
    if (noche > 0.05) halo(g, cx, base - h * 0.45, h * 1.1, 0.27 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.45, x - h * 0.75, px => base - h * (0.6 + 0.1 * Math.sin(px * 0.17)), h, T, 311, base, 9);
    copasPerfil(g, x + h * 0.8, x + h * 1.4, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 312, base, 8);
    // las alas: el pórtico de dos arcos a cada lado, el segundo cuerpo escalonado y las torrecitas con cupulita
    rect(cx - h * 0.66, yW, h * 1.32, base - yW, cal); rect(cx - h * 0.66, yW - h * 0.02, h * 1.32, h * 0.025, linea);
    rect(cx - h * 0.46, yM, h * 0.92, yW - yM, cal); rect(cx - h * 0.47, yM - h * 0.015, h * 0.94, h * 0.02, linea);
    for (const s of [-1, 1]) {
      g.fillStyle = vano; for (const d of [0.34, 0.54]) arcoV(cx + s * h * d, base, h * 0.13, h * 0.22);
      const tx = cx + s * h * 0.62; rect(tx - h * 0.04, yW - h * 0.1, h * 0.08, h * 0.1, cal); g.fillStyle = cal; g.beginPath(); g.arc(tx, yW - h * 0.1, h * 0.04, Math.PI, 0); g.fill();
      rect(tx - h * 0.003, yW - h * 0.17, h * 0.006, h * 0.03, linea);
      const ux = cx + s * h * 0.44; rect(ux - h * 0.03, yM - h * 0.07, h * 0.06, h * 0.07, cal); g.fillStyle = cal; g.beginPath(); g.arc(ux, yM - h * 0.07, h * 0.03, Math.PI, 0); g.fill();
      rect(cx + s * h * 0.36 - h * 0.015, yM + h * 0.025, h * 0.03, h * 0.04, vano);
    }
    // el cuerpo central con las cornisas, las tres ventanitas, el ojo de buey y la puerta grande
    rect(cx - h * 0.25, yC, h * 0.5, base - yC, cal); for (const s of [-1, 1]) rect(cx + s * h * 0.25 - h * 0.02, yC, h * 0.04, base - yC, lado);
    for (const yy of [yC, yC + h * 0.14, yW]) rect(cx - h * 0.27, yy - h * 0.012, h * 0.54, h * 0.02, linea);
    for (const d of [-0.035, 0, 0.035]) rect(cx + h * d - h * 0.01, yC + h * 0.17, h * 0.02, h * 0.06, vano);
    g.strokeStyle = linea; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.arc(cx, yC + h * 0.07, h * 0.03, 0, 6.283); g.stroke();
    g.fillStyle = vano; arcoV(cx, base, h * 0.17, h * 0.26);
    // la torre: el letrero oscuro, el nicho con la imagen, el reloj y la cupulita
    rect(cx - h * 0.1, yT, h * 0.2, yC - yT, cal); rect(cx + h * 0.07, yT, h * 0.03, yC - yT, lado);
    rect(cx - h * 0.13, yC - h * 0.05, h * 0.26, h * 0.05, colHito('#4a4440', noche, kNb, T, 0.05, 0.25));
    textoHito(g, 'LA FAMILIA UNIDA', cx, yC - h * 0.025, h * 0.22, h * 0.03, cal, 700);
    g.fillStyle = oscuro(cal, 0.3); arcoV(cx, yC - h * 0.07, h * 0.06, h * 0.1);
    g.fillStyle = colHito('#2f5fa8', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.moveTo(cx - h * 0.018, yC - h * 0.075); g.lineTo(cx - h * 0.008, yC - h * 0.145); g.lineTo(cx + h * 0.008, yC - h * 0.145); g.lineTo(cx + h * 0.018, yC - h * 0.075); g.closePath(); g.fill();
    g.fillStyle = colHito('#c0392b', noche, kNb, T, 0.05, 0.3); g.fillRect(cx - h * 0.006, yC - h * 0.13, h * 0.012, h * 0.04);
    g.fillStyle = colHito('#e8c8a8', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(cx, yC - h * 0.152, h * 0.009, 0, 6.283); g.fill();
    relojHito(g, cx, yT + h * 0.06, h * 0.032, noche);
    rect(cx - h * 0.115, yT - h * 0.012, h * 0.23, h * 0.02, linea);
    rect(cx - h * 0.075, yT - h * 0.09, h * 0.15, h * 0.08, cal); g.fillStyle = vano; arcoV(cx, yT - h * 0.015, h * 0.045, h * 0.06);
    for (const s of [-1, 1]) pinaculoHito(g, cx + s * h * 0.1, yT - h * 0.01, h * 0.06, cal);
    g.fillStyle = cal; g.beginPath(); g.arc(cx, yT - h * 0.09, h * 0.07, Math.PI, 0); g.fill(); g.fillStyle = lado; g.beginPath(); g.arc(cx, yT - h * 0.09, h * 0.07, Math.PI * 1.65, 0); g.lineTo(cx, yT - h * 0.09); g.closePath(); g.fill();
    cruz(cx, yT - h * 0.16, yT - h * 0.24, h * 0.022, colHito('#333034', noche, kNb, T, 0.05, 0.3));
    // la escalinata y la plaza de ladrillo rojo, con las palmeritas en sus maceteros
    rect(cx - h * 0.62, base - h * 0.012, h * 1.24, h * 0.03, ladrillo); rect(cx - h * 0.66, base + h * 0.018, h * 1.32, h * 0.025, oscuro(ladrillo, 0.12));
    g.fillStyle = mezcla(ladrillo, cal, 0.35); g.beginPath(); g.moveTo(cx - h * 0.1, base + h * 0.043); g.lineTo(cx + h * 0.1, base + h * 0.043); g.lineTo(cx + h * 0.3, base + h * 0.12); g.lineTo(cx - h * 0.3, base + h * 0.12); g.closePath(); g.fill();
    for (const s of [-1, 1]) for (const d of [0.22, 0.46]) { rect(cx + s * h * d - h * 0.025, base - h * 0.03, h * 0.05, h * 0.03, ladrillo); palmeraHito(g, cx + s * h * d, base - h * 0.03, h * 0.11, colHito('#3f6f2f', noche, kNb, T, 0.1, 0.5)); }
  }

  // --- Villeta: la iglesia de paredes crema con molduras color salmón: el campanario de arcos con su cupulita, la nave larga de tejas,
  // el frente con el medallón y el pórtico de columnas, la baranda de balaustres con los maceteros y los lapachos rosados; abajo, en el
  // río Paraguay, la barcaza y el remolcador blanco, azul y rojo amarrados a la playa de arena colorada ---
  function villetaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('villeta', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarVilleta(g, x, base, h, noche, kNb, T, yAgua));
    banderaHito(x + h * 1.33, yAgua - h * 0.43, h * 0.07, h * 0.045, t, anim, noche, kNb, 1.1);
  }
  function lapachoHito(g, px, base, alto, flor, tronco, h, n) {      // el lapacho: tronco que se abre en ramas y la copa redonda de flores
    g.strokeStyle = tronco; g.lineCap = 'round'; g.lineWidth = Math.max(0.7, alto * 0.05); g.beginPath();
    g.moveTo(px, base); g.lineTo(px, base - alto * 0.45); g.lineTo(px - alto * 0.18, base - alto * 0.72); g.moveTo(px, base - alto * 0.45); g.lineTo(px + alto * 0.2, base - alto * 0.75); g.moveTo(px, base - alto * 0.5); g.lineTo(px + alto * 0.02, base - alto * 0.8); g.stroke();
    const R = semilla(n); g.fillStyle = flor; g.beginPath(); for (let k = 0; k < 46; k++) { const a = R() * 6.283, d = Math.sqrt(R()), qx = px + Math.cos(a) * alto * 0.36 * d, qy = base - alto * 0.78 + Math.sin(a) * alto * 0.2 * d, r = h * (0.018 + R() * 0.02); g.moveTo(qx + r, qy); g.arc(qx, qy, r, 0, 6.283); } g.fill();
    g.fillStyle = claro(flor, 0.18); g.beginPath(); for (let k = 0; k < 18; k++) { const a = R() * 6.283, d = Math.sqrt(R()), qx = px + Math.cos(a) * alto * 0.3 * d - alto * 0.04, qy = base - alto * 0.83 + Math.sin(a) * alto * 0.14 * d, r = h * (0.012 + R() * 0.012); g.moveTo(qx + r, qy); g.arc(qx, qy, r, 0, 6.283); } g.fill();
  }
  function armarVilleta(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const cal = paredHito('#f3e9d6', noche, kNb, T), lado = oscuro(cal, 0.13), salmon = paredHito('#d98a6c', noche, kNb, T), teja = colHito('#b1593a', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#5a3a30', salmon, 0.2), flor = colHito('#e58cc4', noche, kNb, T, 0.1, 0.5), tronco = colHito('#4a3a30', noche, kNb, T, 0.06, 0.3);
    const cx = x - h * 0.25, yN = base - h * 0.32, yF = base - h * 0.4, yT = base - h * 0.74;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 1.0, 0.27 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, cx + h * 0.55, cx + h * 1.0, px => base - h * (0.55 + 0.08 * Math.sin(px * 0.2)), h, T, 321, base, 8);
    // la nave larga con el techo de tejas y las ventanas
    rect(cx - h * 0.6, yN, h * 0.85, base - yN, cal); rect(cx - h * 0.6, yN, h * 0.85, h * 0.02, salmon);
    g.fillStyle = teja; g.beginPath(); g.moveTo(cx - h * 0.63, yN); g.lineTo(cx - h * 0.56, yN - h * 0.09); g.lineTo(cx + h * 0.28, yN - h * 0.09); g.lineTo(cx + h * 0.28, yN); g.closePath(); g.fill();
    g.strokeStyle = oscuro(teja, 0.2); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 1; k < 3; k++) { const yy = yN - h * 0.03 * k; g.moveTo(cx - h * 0.62 + k * h * 0.023, yy); g.lineTo(cx + h * 0.28, yy); } g.stroke();
    for (const d of [-0.5, -0.36]) { rect(cx + h * d - h * 0.035, base - h * 0.22, h * 0.07, h * 0.16, salmon); rect(cx + h * d - h * 0.025, base - h * 0.21, h * 0.05, h * 0.15, vano); }
    // el frente de la derecha: el hastial con el medallón, las columnas del pórtico y la moldura salmón
    const fx1 = cx + h * 0.2, fx2 = cx + h * 0.66, fm = (fx1 + fx2) / 2;
    rect(fx1, yF, fx2 - fx1, base - yF, cal); rect(fx2 - h * 0.05, yF, h * 0.05, base - yF, lado);
    g.fillStyle = cal; g.beginPath(); g.moveTo(fx1 - h * 0.02, yF); g.lineTo(fm, yF - h * 0.16); g.lineTo(fx2 + h * 0.02, yF); g.closePath(); g.fill();
    g.strokeStyle = salmon; g.lineWidth = Math.max(0.8, h * 0.022); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(fx1 - h * 0.03, yF + h * 0.005); g.lineTo(fm, yF - h * 0.165); g.lineTo(fx2 + h * 0.03, yF + h * 0.005); g.stroke();
    rect(fx1 - h * 0.02, yF, fx2 - fx1 + h * 0.04, h * 0.02, salmon);
    g.fillStyle = salmon; g.beginPath(); g.arc(fm, yF - h * 0.055, h * 0.05, 0, 6.283); g.fill();
    g.fillStyle = colHito('#2f5d8a', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(fm, yF - h * 0.055, h * 0.035, 0, 6.283); g.fill();
    g.fillStyle = colHito('#e8c25a', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(fm, yF - h * 0.055, h * 0.016, 0, 6.283); g.fill();
    rect(fx1 + h * 0.04, base - h * 0.27, fx2 - fx1 - h * 0.08, h * 0.27, oscuro(cal, 0.3));
    rect(fx1 + h * 0.08, base - h * 0.2, fx2 - fx1 - h * 0.16, h * 0.2, vano);
    for (const u of [0.1, 0.37, 0.63, 0.9]) { const px = fx1 + (fx2 - fx1) * u; rect(px - h * 0.022, base - h * 0.28, h * 0.044, h * 0.28, cal); rect(px - h * 0.03, base - h * 0.3, h * 0.06, h * 0.025, salmon); }
    // el campanario: el cuerpo con las molduras salmón, los dos arcos con campanas, la balaustrada y la cupulita
    const tx = cx - h * 0.1;
    rect(tx - h * 0.09, yT, h * 0.18, base - yT, cal); rect(tx + h * 0.06, yT, h * 0.03, base - yT, lado);
    for (const yy of [yN, yT + h * 0.16, yT]) rect(tx - h * 0.1, yy - h * 0.012, h * 0.2, h * 0.022, salmon);
    rect(tx - h * 0.03, base - h * 0.22, h * 0.06, h * 0.1, vano);
    g.fillStyle = salmon; arcoV(tx, yT + h * 0.15, h * 0.11, h * 0.12); g.fillStyle = vano; arcoV(tx, yT + h * 0.15, h * 0.08, h * 0.1);
    g.fillStyle = colHito('#8a6a3a', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(tx, yT + h * 0.1, h * 0.02, Math.PI, 0); g.lineTo(tx + h * 0.024, yT + h * 0.12); g.lineTo(tx - h * 0.024, yT + h * 0.12); g.closePath(); g.fill();
    rect(tx - h * 0.07, yT - h * 0.08, h * 0.14, h * 0.08, cal); g.fillStyle = vano; arcoV(tx, yT - h * 0.005, h * 0.04, h * 0.06);
    rect(tx - h * 0.08, yT - h * 0.09, h * 0.16, h * 0.015, salmon);
    g.fillStyle = salmon; g.beginPath(); g.arc(tx, yT - h * 0.09, h * 0.06, Math.PI, 0); g.fill();
    cruz(tx, yT - h * 0.15, yT - h * 0.22, h * 0.02, colHito('#3a3430', noche, kNb, T, 0.05, 0.3));
    // los lapachos rosados de la izquierda
    lapachoHito(g, cx - h * 0.95, base + h * 0.02, h * 0.62, flor, tronco, h, 323); lapachoHito(g, cx - h * 0.72, base + h * 0.03, h * 0.5, oscuro(flor, 0.06), tronco, h, 324);
    // la baranda de balaustres salmón con los pilares y los maceteros
    const bx1 = cx - h * 0.62, bx2 = cx + h * 0.7, yB = base + h * 0.04;
    rect(bx1, yB - h * 0.02, bx2 - bx1, h * 0.03, salmon); balaustradaHito(g, bx1, bx2, yB, h * 0.07, salmon, h);
    for (const u of [0, 0.33, 0.66, 1]) { const px = bx1 + (bx2 - bx1) * u; rect(px - h * 0.02, yB - h * 0.09, h * 0.04, h * 0.09, salmon); g.fillStyle = colHito('#c87850', noche, kNb, T, 0.08, 0.4); g.beginPath(); g.moveTo(px - h * 0.022, yB - h * 0.13); g.lineTo(px + h * 0.022, yB - h * 0.13); g.lineTo(px + h * 0.012, yB - h * 0.09); g.lineTo(px - h * 0.012, yB - h * 0.09); g.closePath(); g.fill(); }
    // abajo, en el río: la playa colorada, la barcaza y el remolcador
    const arena = colHito('#d8a070', noche, kNb, T, 0.12, 0.5), casco = colHito('#4a3a32', noche, kNb, T, 0.06, 0.3), chapa = colHito('#d9ddd6', noche, kNb, T, 0.08, 0.4);
    const blanco = colHito('#f6f6f2', noche, kNb, T, 0.06, noche > 0.3 ? 0.25 : 0.4), azul = colHito('#2850a8', noche, kNb, T, 0.05, 0.3), rojo = colHito('#c8302a', noche, kNb, T, 0.05, 0.3);
    g.fillStyle = arena; g.beginPath(); g.moveTo(x + h * 0.4, yAgua + 2); g.quadraticCurveTo(x + h * 0.9, yAgua - h * 0.05, x + h * 1.8, yAgua - h * 0.03); g.lineTo(x + h * 1.8, yAgua + 2); g.closePath(); g.fill();
    const bx = x + h * 0.6, bw = h * 0.85, yL = yAgua + 1;
    g.fillStyle = casco; g.beginPath(); g.moveTo(bx, yL - h * 0.13); g.lineTo(bx + bw, yL - h * 0.13); g.lineTo(bx + bw - h * 0.05, yL); g.lineTo(bx + h * 0.02, yL); g.closePath(); g.fill();
    g.fillStyle = oscuro(casco, 0.2); g.fillRect(bx + h * 0.02, yL - h * 0.04, bw - h * 0.06, h * 0.04);
    rect(bx + h * 0.02, yL - h * 0.22, bw * 0.5, h * 0.09, chapa); rect(bx + h * 0.02, yL - h * 0.225, bw * 0.5, h * 0.012, colHito('#e0c030', noche, kNb, T, 0.06, 0.35));
    g.fillStyle = oscuro(chapa, 0.15); for (let k = 1; k < 8; k++) g.fillRect(bx + h * 0.02 + k * bw * 0.5 / 8, yL - h * 0.21, Math.max(0.4, h * 0.006), h * 0.08);
    g.fillStyle = chapa; g.beginPath(); g.ellipse(bx + h * 0.16, yL - h * 0.27, h * 0.1, h * 0.04, 0, 0, 6.283); g.fill();
    { const rx = bx + bw * 0.55; rect(rx, yL - h * 0.22, h * 0.34, h * 0.09, blanco); rect(rx, yL - h * 0.15, h * 0.34, h * 0.018, rojo); rect(rx, yL - h * 0.2, h * 0.34, h * 0.012, azul);
      rect(rx + h * 0.05, yL - h * 0.3, h * 0.24, h * 0.08, blanco); rect(rx + h * 0.05, yL - h * 0.25, h * 0.24, h * 0.012, azul);
      rect(rx + h * 0.08, yL - h * 0.37, h * 0.17, h * 0.07, blanco); rect(rx + h * 0.08, yL - h * 0.37, h * 0.17, h * 0.012, colHito('#7a3a8a', noche, kNb, T, 0.05, 0.3));
      const vid = noche > 0.3 ? luzHito(noche) : colHito('#3a4a5a', noche, kNb, T, 0.05, 0.3); for (let k = 0; k < 4; k++) rect(rx + h * (0.1 + k * 0.038), yL - h * 0.35, h * 0.025, h * 0.025, vid); for (let k = 0; k < 5; k++) rect(rx + h * (0.07 + k * 0.042), yL - h * 0.285, h * 0.02, h * 0.02, vid);
      rect(rx + h * 0.165, yL - h * 0.45, Math.max(0.6, h * 0.008), h * 0.08, colHito('#8a8a8a', noche, kNb, T, 0.05, 0.3)); rect(rx + h * 0.13, yL - h * 0.42, h * 0.07, Math.max(0.5, h * 0.006), colHito('#8a8a8a', noche, kNb, T, 0.05, 0.3)); }
    g.strokeStyle = colHito('#a08a6a', noche, kNb, T, 0.08, 0.4); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); g.moveTo(bx + bw - h * 0.03, yL - h * 0.1); g.quadraticCurveTo(bx + bw + h * 0.15, yL - h * 0.03, bx + bw + h * 0.3, yL - h * 0.04); g.stroke();
    canoaHito(g, x + h * 0.48, yAgua - h * 0.01, h * 0.2, colHito('#6a5a48', noche, kNb, T, 0.06, 0.35), oscuro(casco, 0.1), oscuro(casco, 0.1), h);
  }

  // --- Altos: la iglesia color arena: el frente con los tres arcos conopiales (la puerta abierta en el medio), el medallón, los pináculos
  // de las esquinas, el campanario con su balaustrada y la cúpula blanca; a la izquierda, la galería larga de columnas bajo el techo de
  // tejas, el ciprés y el césped ---
  function altosEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre('altos', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarAltos(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarAltos(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const arena = paredHito('#e9d9a8', noche, kNb, T), lado = oscuro(arena, 0.14), moldura = oscuro(arena, 0.2), teja = colHito('#b4613c', noche, kNb, T), blanco = paredHito('#f4f1e8', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#4a3a2c', arena, 0.15);
    const cx = x + h * 0.3, fw = h * 0.62, x1 = cx - fw / 2, x2 = cx + fw / 2, yF = base - h * 0.46, yT = base - h * 0.7;
    if (noche > 0.05) halo(g, cx - h * 0.2, base - h * 0.4, h * 1.1, 0.27 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x2 + h * 0.15, x2 + h * 0.7, px => base - h * (0.55 + 0.1 * Math.sin(px * 0.2)), h, T, 331, base, 8);
    // el ciprés
    g.fillStyle = colHito('#2f5a34', noche, kNb, T, 0.08, 0.45); g.beginPath(); g.ellipse(x - h * 1.25, base - h * 0.4, h * 0.09, h * 0.42, 0, 0, 6.283); g.fill();
    g.fillStyle = colHito('#3d6e40', noche, kNb, T, 0.08, 0.45); g.beginPath(); g.ellipse(x - h * 1.27, base - h * 0.45, h * 0.05, h * 0.33, 0, 0, 6.283); g.fill();
    // la galería: el muro, las columnas y el techo de tejas que baja hacia el frente
    const gx1 = x - h * 1.15, gx2 = x1;
    rect(gx1, base - h * 0.26, gx2 - gx1, h * 0.26, oscuro(arena, 0.35));
    for (let px = gx1 + h * 0.03; px < gx2; px += h * 0.085) { rect(px - h * 0.016, base - h * 0.25, h * 0.032, h * 0.25, arena); rect(px - h * 0.022, base - h * 0.26, h * 0.044, h * 0.015, blanco); }
    rect(gx1 - h * 0.02, base - h * 0.29, gx2 - gx1 + h * 0.02, h * 0.035, arena);
    g.fillStyle = teja; g.beginPath(); g.moveTo(gx1 - h * 0.05, base - h * 0.285); g.lineTo(gx1, base - h * 0.37); g.lineTo(gx2, base - h * 0.4); g.lineTo(gx2, base - h * 0.285); g.closePath(); g.fill();
    g.strokeStyle = oscuro(teja, 0.2); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let px = gx1 + h * 0.04; px < gx2; px += h * 0.035) { g.moveTo(px, base - h * 0.285); g.lineTo(px + h * 0.01, base - h * 0.37 - (px - gx1) / (gx2 - gx1) * h * 0.03); } g.stroke();
    // el frente con las molduras y los arcos conopiales
    rect(x1, yF, fw, base - yF, arena); rect(x2 - h * 0.05, yF, h * 0.05, base - yF, lado);
    rect(x1 - h * 0.02, yF - h * 0.03, fw + h * 0.04, h * 0.035, moldura); rect(x1 - h * 0.02, yF - h * 0.04, fw + h * 0.04, h * 0.012, blanco);
    const conopial = (px, ww, hh, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(px - ww / 2, base); g.lineTo(px - ww / 2, base - hh * 0.62); g.quadraticCurveTo(px - ww / 2, base - hh * 0.85, px - ww * 0.15, base - hh * 0.9); g.quadraticCurveTo(px, base - hh * 0.93, px, base - hh);
      g.quadraticCurveTo(px, base - hh * 0.93, px + ww * 0.15, base - hh * 0.9); g.quadraticCurveTo(px + ww / 2, base - hh * 0.85, px + ww / 2, base - hh * 0.62); g.lineTo(px + ww / 2, base); g.closePath(); g.fill(); };
    conopial(cx, h * 0.18, h * 0.34, moldura); conopial(cx, h * 0.14, h * 0.3, vano);
    for (const s of [-1, 1]) { conopial(cx + s * h * 0.19, h * 0.12, h * 0.27, moldura); conopial(cx + s * h * 0.19, h * 0.095, h * 0.24, oscuro(arena, 0.08)); }
    g.strokeStyle = moldura; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.arc(cx + h * 0.19, yF + h * 0.06, h * 0.025, 0, 6.283); g.arc(cx - h * 0.19 + h * 0.025, yF + h * 0.06, h * 0.025, 0, 6.283); g.stroke();
    for (const px of [x1, x2]) pinaculoHito(g, px, yF - h * 0.035, h * 0.09, arena);
    // el campanario: la balaustrada, el arco, los pináculos y la cúpula blanca
    rect(cx - h * 0.11, yT, h * 0.22, yF - yT, arena); rect(cx + h * 0.075, yT, h * 0.035, yF - yT, lado);
    balaustradaHito(g, cx - h * 0.16, cx + h * 0.16, yF - h * 0.035, h * 0.06, arena, h);
    g.fillStyle = moldura; g.beginPath(); g.moveTo(cx - h * 0.06, yT + h * 0.2); g.lineTo(cx - h * 0.06, yT + h * 0.09); g.arc(cx, yT + h * 0.09, h * 0.06, Math.PI, 0); g.lineTo(cx + h * 0.06, yT + h * 0.2); g.closePath(); g.fill();
    g.fillStyle = vano; g.beginPath(); g.moveTo(cx - h * 0.045, yT + h * 0.2); g.lineTo(cx - h * 0.045, yT + h * 0.09); g.arc(cx, yT + h * 0.09, h * 0.045, Math.PI, 0); g.lineTo(cx + h * 0.045, yT + h * 0.2); g.closePath(); g.fill();
    rect(cx - h * 0.125, yT - h * 0.02, h * 0.25, h * 0.025, moldura); for (const s of [-1, 1]) pinaculoHito(g, cx + s * h * 0.11, yT - h * 0.02, h * 0.08, arena);
    rect(cx - h * 0.07, yT - h * 0.06, h * 0.14, h * 0.045, arena);
    g.fillStyle = blanco; g.beginPath(); g.moveTo(cx - h * 0.075, yT - h * 0.06); g.quadraticCurveTo(cx - h * 0.075, yT - h * 0.17, cx, yT - h * 0.17); g.quadraticCurveTo(cx + h * 0.075, yT - h * 0.17, cx + h * 0.075, yT - h * 0.06); g.closePath(); g.fill();
    g.fillStyle = oscuro(blanco, 0.12); g.beginPath(); g.moveTo(cx + h * 0.03, yT - h * 0.166); g.quadraticCurveTo(cx + h * 0.075, yT - h * 0.15, cx + h * 0.075, yT - h * 0.06); g.lineTo(cx + h * 0.04, yT - h * 0.06); g.closePath(); g.fill();
    cruz(cx, yT - h * 0.17, yT - h * 0.23, h * 0.02, colHito('#3a3430', noche, kNb, T, 0.05, 0.3));
    // la escalinata de la derecha y el murete
    for (let k = 0; k < 3; k++) rect(x2 - h * 0.05 + k * h * 0.04, base - h * 0.04 + k * h * 0.015, h * 0.25, h * 0.015, k % 2 ? oscuro(arena, 0.08) : arena);
    rect(x1 - h * 0.25, base - h * 0.05, h * 0.25, h * 0.05, arena);
  }

  // --- Carapeguá: la iglesia blanca de dos torres con remates ondulados, el reloj en la de la derecha, el frente con el hastial curvo y
  // el pórtico de arcos, la nave lateral con su arcada y el techo de tejas, y la escalinata de ladrillo ---
  function carapeguaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre('carapegua', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCarapegua(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarCarapegua(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const cal = paredHito('#f6f4ee', noche, kNb, T), lado = oscuro(cal, 0.13), linea = oscuro(cal, 0.2), teja = colHito('#a85a3e', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#34363e', cal, 0.1), ladrillo = colHito('#b05a40', noche, kNb, T, 0.1, 0.45);
    const cx = x - h * 0.25, yF = base - h * 0.5, yT = base - h * 0.78;
    if (noche > 0.05) halo(g, cx + h * 0.2, base - h * 0.4, h * 1.1, 0.27 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.85, x + h * 1.4, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 341, base, 8);
    copasPerfil(g, cx - h * 0.95, cx - h * 0.45, px => base - h * (0.55 + 0.08 * Math.sin(px * 0.2)), h, T, 342, base, 8);
    // la nave lateral con la arcada y el techo de tejas
    const nx1 = cx + h * 0.3, nx2 = cx + h * 1.05, yN = base - h * 0.32;
    rect(nx1, yN, nx2 - nx1, base - yN, cal); rect(nx1, yN, nx2 - nx1, h * 0.02, linea);
    g.fillStyle = teja; g.beginPath(); g.moveTo(nx1, yN); g.lineTo(nx1, yN - h * 0.07); g.lineTo(nx2 - h * 0.05, yN - h * 0.07); g.lineTo(nx2 + h * 0.03, yN); g.closePath(); g.fill();
    g.fillStyle = vano; for (let k = 0; k < 5; k++) arcoV(nx1 + h * 0.1 + k * (nx2 - nx1 - h * 0.18) / 4, base, h * 0.1, h * 0.2);
    // el frente del medio con el hastial curvo y el pórtico de tres arcos
    rect(cx - h * 0.16, yF, h * 0.32, base - yF, cal);
    g.fillStyle = cal; g.beginPath(); g.moveTo(cx - h * 0.16, yF); g.quadraticCurveTo(cx - h * 0.12, yF - h * 0.03, cx - h * 0.08, yF - h * 0.05); g.quadraticCurveTo(cx - h * 0.06, yF - h * 0.11, cx, yF - h * 0.12); g.quadraticCurveTo(cx + h * 0.06, yF - h * 0.11, cx + h * 0.08, yF - h * 0.05); g.quadraticCurveTo(cx + h * 0.12, yF - h * 0.03, cx + h * 0.16, yF); g.closePath(); g.fill();
    g.strokeStyle = linea; g.lineWidth = Math.max(0.5, h * 0.008); g.stroke();
    rect(cx - h * 0.17, base - h * 0.3, h * 0.34, h * 0.02, linea);
    g.fillStyle = vano; arcoV(cx, yF + h * 0.1, h * 0.05, h * 0.08);
    rect(cx - h * 0.33, base - h * 0.24, h * 0.66, h * 0.24, cal); rect(cx - h * 0.33, base - h * 0.25, h * 0.66, h * 0.015, linea);
    g.fillStyle = vano; for (const d of [-0.19, 0, 0.19]) arcoV(cx + h * d, base, h * 0.12, h * 0.19);
    // las dos torres, con los vanos en arco, el reloj y el remate ondulado
    for (const s of [-1, 1]) {
      const tx = cx + s * h * 0.25, tw = h * 0.17;
      rect(tx - tw / 2, yT, tw, base - h * 0.24 - yT, cal); rect(tx + tw / 2 - h * 0.03, yT, h * 0.03, base - h * 0.24 - yT, lado);
      for (const yy of [yF, yT + h * 0.14]) rect(tx - tw / 2 - h * 0.01, yy - h * 0.01, tw + h * 0.02, h * 0.018, linea);
      g.fillStyle = vano; arcoV(tx, yF - h * 0.02, h * 0.045, h * 0.08); arcoV(tx, base - h * 0.3, h * 0.04, h * 0.07);
      if (s > 0) relojHito(g, tx, yT + h * 0.07, h * 0.032, noche); else { g.fillStyle = vano; arcoV(tx, yT + h * 0.11, h * 0.045, h * 0.07); }
      g.fillStyle = cal; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.01, yT); g.quadraticCurveTo(tx - tw / 2, yT - h * 0.06, tx - tw * 0.25, yT - h * 0.05); g.quadraticCurveTo(tx - tw * 0.2, yT - h * 0.1, tx, yT - h * 0.1); g.quadraticCurveTo(tx + tw * 0.2, yT - h * 0.1, tx + tw * 0.25, yT - h * 0.05); g.quadraticCurveTo(tx + tw / 2, yT - h * 0.06, tx + tw / 2 + h * 0.01, yT); g.closePath(); g.fill();
      g.strokeStyle = linea; g.lineWidth = Math.max(0.5, h * 0.008); g.stroke();
    }
    cruz(cx, yF - h * 0.12, yF - h * 0.19, h * 0.02, colHito('#3a3430', noche, kNb, T, 0.05, 0.3));
    // la escalinata de ladrillo y el arbolito
    for (let k = 0; k < 3; k++) rect(cx - h * 0.36 - k * h * 0.02, base + k * h * 0.014, h * 0.72 + k * h * 0.04, h * 0.015, k % 2 ? oscuro(ladrillo, 0.12) : ladrillo);
    copasPerfil(g, nx1 + h * 0.15, nx1 + h * 0.3, px => base - h * 0.2, h, T, 343, base, 3);
  }

  // --- Villa Florida: el puente largo y bajo sobre el río Tebicuary, con sus pilas de a pares, la baranda y los postes de luz, las
  // barrancas de arena blanca y el monte de las orillas ---
  function villaFloridaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const noche = 1 - kLuz, h = tamHito() * 1.05, x = eW * 0.5, yD = yAgua - h * 0.3, y0 = yD - h * 0.6;
    hitoPre('villaflorida', eW * 0.02, y0, eW * 0.96, yAgua + 4 - y0, noche, kNb, T, g => armarVillaFlorida(g, x, yD, h, noche, kNb, T, yAgua));
  }
  function armarVillaFlorida(g, x, yD, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const hor = lejosHito('#e4e2dc', noche, kNb, T, 0.15), sombra = oscuro(hor, 0.25), arena = colHito('#e6d6b0', noche, kNb, T, 0.12, 0.5), tierra = oscuro(T[1], 0.06);
    const xa = eW * 0.04, xb = eW * 0.96, rampa = h * 0.9;
    // las barrancas de las dos orillas, con la arena blanca al pie y el monte arriba
    for (const s of [-1, 1]) {
      const e = s < 0 ? xa : xb, d = s < 0 ? 1 : -1;
      g.fillStyle = tierra; g.beginPath(); g.moveTo(e - d * h * 0.2, yD - h * 0.02); g.lineTo(e + d * rampa * 0.8, yD + h * 0.02); g.quadraticCurveTo(e + d * rampa * 1.2, yAgua - h * 0.05, e + d * rampa * 1.6, yAgua + 2); g.lineTo(e - d * h * 0.2, yAgua + 2); g.closePath(); g.fill();
      g.fillStyle = arena; g.beginPath(); g.moveTo(e + d * rampa * 0.9, yAgua + 2); g.quadraticCurveTo(e + d * rampa * 1.3, yAgua - h * 0.06, e + d * rampa * 1.9, yAgua + 2); g.closePath(); g.fill();
      copasPerfil(g, Math.min(e, e + d * rampa * 0.9), Math.max(e, e + d * rampa * 0.9), px => yD - h * (0.12 + 0.05 * Math.sin(px * 0.3)), h, T, 351 + s, yD + h * 0.1, 3);
    }
    // el banco de arena blanca que asoma en el medio del río, bajo el puente
    g.fillStyle = arena; g.beginPath(); g.moveTo(x - h * 0.6, yAgua + 2); g.quadraticCurveTo(x + h * 0.6, yAgua - h * 0.06, x + h * 2.2, yAgua + 2); g.closePath(); g.fill();
    g.fillStyle = oscuro(T[1], 0.1); g.beginPath(); g.moveTo(x + h * 0.1, yAgua - h * 0.03); g.quadraticCurveTo(x + h * 0.6, yAgua - h * 0.1, x + h * 1.2, yAgua - h * 0.035); g.closePath(); g.fill();
    // las pilas de a pares, con sus cabezales
    const n = Math.max(6, Math.round((xb - xa - rampa * 2) / (h * 0.42)));
    for (let k = 0; k <= n; k++) {
      const px = xa + rampa + (xb - xa - rampa * 2) * k / n;
      for (const dx of [-0.035, 0.035]) { rect(px + h * dx - h * 0.018, yD + h * 0.05, h * 0.036, yAgua - yD - h * 0.05 + 2, hor); rect(px + h * dx + h * 0.006, yD + h * 0.05, h * 0.012, yAgua - yD - h * 0.05 + 2, sombra); }
      rect(px - h * 0.075, yD + h * 0.045, h * 0.15, h * 0.025, sombra);
    }
    // el tablero, con la baranda y los postes de luz
    rect(xa, yD, xb - xa, h * 0.05, hor); rect(xa, yD + h * 0.035, xb - xa, h * 0.015, sombra);
    rect(xa, yD - h * 0.035, xb - xa, Math.max(0.6, h * 0.008), hor);
    g.fillStyle = hor; for (let px = xa; px < xb; px += h * 0.06) g.fillRect(px, yD - h * 0.035, Math.max(0.4, h * 0.006), h * 0.035);
    for (let px = xa + h * 0.3; px < xb; px += h * 0.75) {
      rect(px, yD - h * 0.24, Math.max(0.6, h * 0.01), h * 0.24, hor); rect(px, yD - h * 0.24, h * 0.06, Math.max(0.5, h * 0.008), hor);
      if (noche > 0.3) { g.fillStyle = luzHito(noche); g.beginPath(); g.arc(px + h * 0.06, yD - h * 0.225, h * 0.015, 0, 6.283); g.fill(); halo(g, px + h * 0.06, yD - h * 0.2, h * 0.15, 0.25 * noche); }
    }
  }

  // --- Coronel Bogado: las letras gigantes de colores CNEL BOGADO, cada una pintada distinto, sobre la base oscura con CAPITAL NACIONAL
  // DEL CHIPA; al lado, la chipera con su canasto de chipas envuelto en el paño amarillo, la vereda de baldosas y los árboles ---
  function coronelBogadoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 0.9;
    hitoPre('cnelbogado', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCoronelBogado(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarCoronelBogado(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const losa = colHito('#3a3e44', noche, kNb, T, 0.05, 0.25), baldosa = colHito('#e8dcc0', noche, kNb, T, 0.12, 0.5);
    const cx = x + h * 0.15, L = h * 1.9, x1 = cx - L / 2, yL = base - h * 0.1, alto = h * 0.3;
    if (noche > 0.05) halo(g, cx, base - h * 0.2, h * 1.2, 0.3 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.6, x + h * 1.6, px => base - h * (0.62 + 0.12 * Math.sin(px * 0.11) + 0.05 * Math.sin(px * 0.37)), h, T, 361, base - h * 0.2, 6);
    // la vereda de baldosas
    rect(x1 - h * 0.5, base - h * 0.005, L + h * 0.6, h * 0.03, baldosa); rect(x1 - h * 0.5, base + h * 0.022, L + h * 0.6, h * 0.006, oscuro(baldosa, 0.15));
    // la base oscura con el texto, y las letras de colores encima
    rect(x1 - h * 0.03, yL, L + h * 0.06, base - yL, losa); rect(x1 - h * 0.03, yL, L + h * 0.06, h * 0.008, claro(losa, 0.2));
    const amarillo = colHito('#f0b62a', noche, kNb, T, 0.05, noche > 0.3 ? 0.1 : 0.25), naranja = colHito('#ec7a24', noche, kNb, T, 0.05, noche > 0.3 ? 0.1 : 0.25), rojo = colHito('#d8342a', noche, kNb, T, 0.05, noche > 0.3 ? 0.1 : 0.25);
    textoHito(g, 'CAPITAL NACIONAL', x1 + L * 0.27, yL + (base - yL) * 0.55, L * 0.5, (base - yL) * 0.62, amarillo, 800);
    textoHito(g, 'DEL CHIPA', x1 + L * 0.74, yL + (base - yL) * 0.55, L * 0.36, (base - yL) * 0.62, rojo, 800);
    const letras = 'CNEL BOGADO', cols = ['#5aa24a', '#3f8a3a', '#7ab84a', '#4e9a54', null, '#f2f0ea', '#f0b030', '#e8902a', '#d8642a', '#d84a30', '#c8302a'];
    const pasoL = L / letras.length;
    g.save(); g.font = `900 ${alto}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    for (let k = 0; k < letras.length; k++) {
      if (!cols[k]) continue;
      const lx = x1 + pasoL * (k + 0.5), m = g.measureText(letras[k]).width || 1, sx = Math.min(1.3, pasoL * 0.98 / m);
      g.save(); g.translate(lx, yL); g.scale(sx, 1);
      g.strokeStyle = colHito('#2a2a2e', noche, kNb, T, 0.05, 0.2); g.lineWidth = Math.max(0.8, alto * 0.06); g.strokeText(letras[k], 0, 0);
      g.fillStyle = colHito(cols[k], noche, kNb, T, 0.05, noche > 0.3 ? 0.12 : 0.28); g.fillText(letras[k], 0, 0);
      // lo pintado adentro de cada letra: una franja de otro color, como los dibujos de la ciudad
      g.save(); g.beginPath(); g.rect(-m, -alto * 0.45, m * 2, alto * 0.16); g.clip(); g.fillStyle = colHito(k < 4 ? '#e8d84a' : k === 5 ? '#d8342a' : '#2f5fa8', noche, kNb, T, 0.05, 0.28); g.fillText(letras[k], 0, 0); g.restore();
      g.restore();
    }
    g.restore();
    // la chipera con su canasto
    const px = x1 - h * 0.3, s = h * 0.36, ropa = colHito('#2a2e38', noche, kNb, T, 0.05, 0.3), jean = colHito('#4a6a9a', noche, kNb, T, 0.06, 0.35), piel = colHito('#c08a62', noche, kNb, T, 0.06, 0.35), pano = colHito('#f2c21a', noche, kNb, T, 0.05, 0.3), chipa = colHito('#d8a85a', noche, kNb, T, 0.06, 0.35);
    rect(px - s * 0.07, base - s * 0.45, s * 0.06, s * 0.45, jean); rect(px + s * 0.01, base - s * 0.45, s * 0.06, s * 0.45, jean);
    g.fillStyle = ropa; g.beginPath(); g.moveTo(px - s * 0.12, base - s * 0.42); g.lineTo(px - s * 0.1, base - s * 0.82); g.lineTo(px + s * 0.1, base - s * 0.82); g.lineTo(px + s * 0.12, base - s * 0.42); g.closePath(); g.fill();
    g.fillStyle = piel; g.beginPath(); g.arc(px, base - s * 0.9, s * 0.075, 0, 6.283); g.fill();
    g.fillStyle = ropa; g.beginPath(); g.arc(px, base - s * 0.93, s * 0.08, Math.PI, 0); g.fill();
    g.fillStyle = pano; g.beginPath(); g.moveTo(px + s * 0.06, base - s * 0.62); g.lineTo(px + s * 0.42, base - s * 0.62); g.lineTo(px + s * 0.38, base - s * 0.32); g.lineTo(px + s * 0.1, base - s * 0.34); g.closePath(); g.fill();
    g.fillStyle = colHito('#b08a4a', noche, kNb, T, 0.06, 0.35); g.fillRect(px + s * 0.08, base - s * 0.66, s * 0.32, s * 0.08);
    g.fillStyle = chipa; g.beginPath(); for (let k = 0; k < 5; k++) { const qx = px + s * (0.12 + k * 0.065), qy = base - s * 0.68; g.moveTo(qx + s * 0.04, qy); g.ellipse(qx, qy, s * 0.04, s * 0.025, 0, 0, 6.283); } g.fill();
    g.strokeStyle = piel; g.lineWidth = Math.max(0.6, s * 0.04); g.lineCap = 'round'; g.beginPath(); g.moveTo(px + s * 0.08, base - s * 0.78); g.lineTo(px + s * 0.14, base - s * 0.62); g.stroke();
  }

  // --- Mariano Roque Alonso: la entrada principal de la Expo: el portal con su frente de color, las tres bocas de entrada y el letrero
  // EXPO, los edificios de ladrillo con techo de tejas a los lados, las palmeras, el cartel rojo de la Asociación Rural y los mástiles ---
  function marianoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.05;
    hitoPre('mariano', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarMariano(g, x, base, h, noche, kNb, T, yAgua));
    banderaHito(x + h * 0.005, base - h * 0.95, h * 0.24, h * 0.15, t, anim, noche, kNb, 0.4);
  }
  function armarMariano(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const frente = paredHito('#1f5aa8', noche, kNb, T), frenteOsc = oscuro(frente, 0.2), blanco = paredHito('#f6f6f2', noche, kNb, T), lad = paredHito('#c0703e', noche, kNb, T), teja = colHito('#a34a2c', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#2a2c34', frente, 0.1), metal = colHito('#d8d8d4', noche, kNb, T), rojo = colHito('#e04a2a', noche, kNb, T, 0.05, 0.3);
    const cx = x, pw = h * 0.95, p1 = cx - pw / 2, p2 = cx + pw / 2, yP = base - h * 0.48, yB = base - h * 0.24;
    if (noche > 0.05) halo(g, cx, base - h * 0.35, h * 1.2, 0.3 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // los edificios de ladrillo a los lados, con el techo de tejas y las ventanas
    for (const s of [-1, 1]) {
      const a = s < 0 ? p1 - h * 0.85 : p2 + h * 0.05, b = a + h * 0.8, yE = base - h * 0.34;
      rect(a, yE, b - a, base - yE, lad); rect(s < 0 ? a : b - h * 0.05, yE, h * 0.05, base - yE, oscuro(lad, 0.15));
      g.fillStyle = teja; g.beginPath(); g.moveTo(a - h * 0.04, yE); g.lineTo(a + h * 0.1, yE - h * 0.12); g.lineTo(b - h * 0.1, yE - h * 0.12); g.lineTo(b + h * 0.04, yE); g.closePath(); g.fill();
      for (let k = 0; k < 4; k++) for (const yy of [0.27, 0.15]) rect(a + h * (0.08 + k * 0.18), base - h * yy, h * 0.07, h * 0.07, vano);
    }
    // el portal: el frente de color, el letrero EXPO con los aros, las tres bocas y el alero
    rect(p1, yP, pw, base - yP, frente); rect(p2 - h * 0.05, yP, h * 0.05, base - yP, frenteOsc);
    rect(p1 - h * 0.02, yP - h * 0.02, pw + h * 0.04, h * 0.025, blanco);
    rect(p1, yB - h * 0.012, pw, h * 0.024, frenteOsc);
    textoHito(g, 'EXPO', cx, yP + h * 0.12, pw * 0.42, h * 0.11, blanco, 800);
    for (const s of [-1, 1]) { g.strokeStyle = blanco; g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath(); g.arc(cx + s * pw * 0.36, yP + h * 0.12, h * 0.045, 0, 6.283); g.stroke(); g.fillStyle = s < 0 ? rojo : colHito('#f0c030', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(cx + s * pw * 0.36, yP + h * 0.12, h * 0.025, 0, 6.283); g.fill(); }
    rect(cx - h * 0.14, yB + h * 0.02, h * 0.28, base - yB - h * 0.02, vano);
    for (const s of [-1, 1]) rect(cx + s * pw * 0.32 - h * 0.08, yB + h * 0.05, h * 0.16, base - yB - h * 0.05, vano);
    // las palmeras delante de los edificios
    const palma = colHito('#4a7a35', noche, kNb, T, 0.1, 0.5);
    for (const [dx, al] of [[-0.75, 0.48], [-0.55, 0.38], [0.6, 0.45], [0.82, 0.36]]) palmeraHito(g, cx + h * dx, base, h * al, palma);
    // el cartel rojo de la Asociación Rural, la verja negra y los mástiles (la bandera paraguaya flamea en el del medio)
    rect(cx - h * 0.42, base - h * 0.1, h * 0.55, h * 0.065, rojo); rect(cx - h * 0.42, base - h * 0.035, h * 0.55, h * 0.035, colHito('#3a3632', noche, kNb, T, 0.05, 0.25));
    textoHito(g, 'ASOCIACION RURAL DEL PARAGUAY', cx - h * 0.145, base - h * 0.018, h * 0.5, h * 0.022, blanco, 700);
    g.strokeStyle = colHito('#26282c', noche, kNb, T, 0.04, 0.2); g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); g.moveTo(cx + h * 0.15, base - h * 0.06); g.lineTo(cx + h * 0.9, base - h * 0.06); for (let px = cx + h * 0.15; px <= cx + h * 0.9; px += h * 0.03) { g.moveTo(px, base); g.lineTo(px, base - h * 0.065); } g.stroke();
    for (const dx of [-0.55, 0, 0.55]) rect(cx + h * dx - h * 0.006, base - h * (dx ? 0.85 : 0.95), h * 0.012, h * (dx ? 0.85 : 0.95), metal);
    g.fillStyle = mezcla(blanco, '#dedad0', 0.3);
    for (const dx of [-0.55, 0.55]) { const fx = cx + h * dx + h * 0.006, fy = base - h * 0.85; g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + h * 0.07, fy + h * 0.03, fx + h * 0.05, fy + h * 0.13); g.lineTo(fx, fy + h * 0.12); g.closePath(); g.fill(); }
  }

  // --- José Domingo Ocampos: la iglesia amarilla de las dos torres cuadradas con su remate de tejas y la ventana en arco arriba, el
  // frente crema del medio con el portal de piedra, los banderines de colores de la fiesta y las palmeras ---
  function jdOcamposEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre('jdocampos', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarJdOcampos(g, x, base, h, noche, kNb, T, yAgua));
  }
  function banderinesHito(g, x1, y1, x2, y2, caida, h, noche, kNb, T, n) {   // la guirnalda de banderines de colores, colgando en curva
    const cols = ['#d52b1e', '#f4f4f4', '#2a5bd0', '#f2c21a', '#3aa55a', '#e66aa8'], N = Math.max(6, Math.round(Math.abs(x2 - x1) / (h * 0.035)));
    const pt = u => [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + caida * 4 * u * (1 - u)];
    g.strokeStyle = colHito('#5a5a5a', noche, kNb, T, 0.05, 0.3); g.lineWidth = Math.max(0.3, h * 0.003); g.beginPath(); for (let k = 0; k <= 20; k++) { const [px, py] = pt(k / 20); k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    for (let k = 0; k < N; k++) { const [ax, ay] = pt(k / N), [bx, by] = pt((k + 0.8) / N); g.fillStyle = colHito(cols[(k + n) % cols.length], noche, kNb, T, 0.06, 0.4); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo((ax + bx) / 2, (ay + by) / 2 + h * 0.035); g.closePath(); g.fill(); }
  }
  function armarJdOcampos(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const ama = paredHito('#f0c43a', noche, kNb, T), lado = oscuro(ama, 0.15), crema = paredHito('#efe2c0', noche, kNb, T), teja = colHito('#b5532f', noche, kNb, T), piedra = paredHito('#a8998a', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#3a3440', ama, 0.1), vidrio = noche > 0.3 ? luzHito(noche, 0.9) : colHito('#5a4a6a', noche, kNb, T, 0.05, 0.3);
    const cx = x, yF = base - h * 0.5, yT = base - h * 0.88;
    if (noche > 0.05) halo(g, cx, base - h * 0.45, h * 1.1, 0.27 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.35, x - h * 0.55, px => base - h * (0.45 + 0.08 * Math.sin(px * 0.2)), h, T, 401, base, 7);
    copasPerfil(g, x + h * 0.6, x + h * 1.35, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 402, base, 7);
    // el frente crema del medio, con el hastial y el portal de piedra
    rect(cx - h * 0.17, yF, h * 0.34, base - yF, crema);
    g.fillStyle = crema; g.beginPath(); g.moveTo(cx - h * 0.18, yF); g.lineTo(cx, yF - h * 0.08); g.lineTo(cx + h * 0.18, yF); g.closePath(); g.fill();
    g.fillStyle = piedra; arcoV(cx, base, h * 0.17, h * 0.27); g.fillStyle = vano; arcoV(cx, base, h * 0.12, h * 0.23);
    g.strokeStyle = oscuro(piedra, 0.2); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 0; k <= 6; k++) { const a = Math.PI + k * Math.PI / 6, r1 = h * 0.06, r2 = h * 0.085, cy = base - h * 0.27 + h * 0.085; g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); } g.stroke();
    // las dos torres cuadradas: la cornisa, el nicho en arco abajo, la ventana arriba y el remate de tejas
    for (const s of [-1, 1]) {
      const tx = cx + s * h * 0.27, tw = h * 0.2;
      rect(tx - tw / 2, yT, tw, base - yT, ama); rect(tx + tw / 2 - h * 0.035, yT, h * 0.035, base - yT, lado);
      rect(tx - tw / 2 - h * 0.012, yT + h * 0.2, tw + h * 0.024, h * 0.02, claro(ama, 0.12)); rect(tx - tw / 2 - h * 0.012, yT + h * 0.22, tw + h * 0.024, h * 0.006, lado);
      g.fillStyle = claro(ama, 0.15); arcoV(tx, yT + h * 0.15, h * 0.1, h * 0.12); g.fillStyle = vidrio; arcoV(tx, yT + h * 0.145, h * 0.075, h * 0.1);
      g.strokeStyle = claro(ama, 0.15); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); g.moveTo(tx, yT + h * 0.06); g.lineTo(tx, yT + h * 0.145); g.stroke();
      g.fillStyle = crema; arcoV(tx, base - h * 0.15, h * 0.08, h * 0.15); g.fillStyle = vano; arcoV(tx, base - h * 0.16, h * 0.05, h * 0.11);
      rect(tx - tw / 2 - h * 0.02, yT - h * 0.012, tw + h * 0.04, h * 0.02, claro(ama, 0.2));
      g.fillStyle = teja; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.025, yT - h * 0.01); g.lineTo(tx - tw * 0.32, yT - h * 0.06); g.lineTo(tx + tw * 0.32, yT - h * 0.06); g.lineTo(tx + tw / 2 + h * 0.025, yT - h * 0.01); g.closePath(); g.fill();
      if (s > 0) cruz(tx, yT - h * 0.06, yT - h * 0.13, h * 0.02, colHito('#d8d0c0', noche, kNb, T, 0.05, 0.3));
    }
    // los banderines de la fiesta, la estatua blanca y las palmeras
    banderinesHito(g, cx - h * 0.62, base - h * 0.3, cx + h * 0.05, base - h * 0.36, h * 0.06, h, noche, kNb, T, 0);
    banderinesHito(g, cx - h * 0.05, base - h * 0.38, cx + h * 0.7, base - h * 0.3, h * 0.07, h, noche, kNb, T, 3);
    g.fillStyle = paredHito('#f4f4f0', noche, kNb, T); g.beginPath(); g.ellipse(cx + h * 0.52, base - h * 0.08, h * 0.022, h * 0.06, 0, 0, 6.283); g.fill(); g.beginPath(); g.arc(cx + h * 0.52, base - h * 0.15, h * 0.016, 0, 6.283); g.fill();
    const palma = colHito('#3f7a33', noche, kNb, T, 0.1, 0.5);
    palmeraHito(g, cx - h * 0.5, base + h * 0.02, h * 0.36, palma); palmeraHito(g, cx + h * 0.62, base + h * 0.02, h * 0.4, palma);
    g.strokeStyle = colHito('#6a6a6a', noche, kNb, T, 0.05, 0.3); g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(cx - h * 0.75, base); g.lineTo(cx - h * 0.75, base - h * 0.5); g.quadraticCurveTo(cx - h * 0.75, base - h * 0.55, cx - h * 0.68, base - h * 0.54); g.stroke();
    if (noche > 0.3) { g.fillStyle = luzHito(noche); g.beginPath(); g.arc(cx - h * 0.67, base - h * 0.53, h * 0.015, 0, 6.283); g.fill(); }
  }

  // --- Dr. Juan Eulogio Estigarribia (Campo 9): la planta del agro: los dos silos grandes con techo cónico, las torres de los elevadores
  // con los caños que bajan, el edificio alto del molino con sus ventanas, los galpones rojos y los camiones en el patio ---
  function campo9Esc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.0;
    hitoPre('campo9', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCampo9(g, x, base, h, noche, kNb, T, yAgua));
  }
  function camionHito(g, px, py, L, cabina, carga, rueda, h, cisterna) {   // un camión de costado, mirando a la derecha
    const R = L * 0.06;
    if (cisterna) { g.fillStyle = carga; g.beginPath(); g.moveTo(px + R, py - L * 0.08); g.lineTo(px + L * 0.72, py - L * 0.08); g.arc(px + L * 0.72, py - L * 0.17, L * 0.09, Math.PI / 2, -Math.PI / 2, true); g.lineTo(px + R, py - L * 0.26); g.arc(px + R, py - L * 0.17, L * 0.09, -Math.PI / 2, Math.PI / 2, true); g.closePath(); g.fill(); }
    else { g.fillStyle = carga; g.fillRect(px, py - L * 0.3, L * 0.76, L * 0.22); g.fillStyle = oscuro(carga, 0.2); for (let k = 1; k < 5; k++) g.fillRect(px + k * L * 0.76 / 5, py - L * 0.3, Math.max(0.3, L * 0.006), L * 0.22); }
    g.fillStyle = claro(rueda, 0.4); g.fillRect(px, py - L * 0.09, L * 0.95, L * 0.03);
    g.fillStyle = cabina; g.beginPath(); g.moveTo(px + L * 0.78, py - L * 0.06); g.lineTo(px + L * 0.78, py - L * 0.28); g.lineTo(px + L * 0.92, py - L * 0.28); g.lineTo(px + L * 0.98, py - L * 0.16); g.lineTo(px + L * 0.98, py - L * 0.06); g.closePath(); g.fill();
    g.fillStyle = mezcla('#3a4a5a', cabina, 0.2); g.beginPath(); g.moveTo(px + L * 0.86, py - L * 0.25); g.lineTo(px + L * 0.91, py - L * 0.25); g.lineTo(px + L * 0.95, py - L * 0.17); g.lineTo(px + L * 0.86, py - L * 0.17); g.closePath(); g.fill();
    g.fillStyle = rueda; for (const u of [0.1, 0.2, 0.62, 0.72, 0.88]) { g.beginPath(); g.arc(px + L * u, py - R * 0.8, R, 0, 6.283); g.fill(); }
  }
  function armarCampo9(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const zinc = colHito('#a9adb0', noche, kNb, T, 0.08, 0.4), zincOsc = oscuro(zinc, 0.22), blanco = paredHito('#f2f0ea', noche, kNb, T), ladrillo = paredHito('#a8443a', noche, kNb, T);
    const rojo = colHito('#b83a30', noche, kNb, T, 0.08, 0.4), metal = colHito('#7d8388', noche, kNb, T, 0.06, 0.35), patio = colHito('#b8a890', noche, kNb, T, 0.12, 0.5), vano = noche > 0.3 ? luzHito(noche) : colHito('#3a4048', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.3, 0.25 * noche);
    lomaHito(g, x, base, h * 1.8, h, yAgua, oscuro(T[1], 0.06));
    rect(x - h * 1.5, base - h * 0.01, h * 3.0, h * 0.06, patio);
    // los dos silos: el cilindro con los anillos y el techo cónico
    for (const [sx, r, al] of [[x - h * 0.85, h * 0.24, 0.48], [x - h * 0.35, h * 0.24, 0.48]]) {
      const yS = base - h * al;
      rect(sx - r, yS, r * 2, base - yS, zinc); rect(sx + r * 0.4, yS, r * 0.6, base - yS, zincOsc); rect(sx - r, yS, r * 0.25, base - yS, claro(zinc, 0.1));
      g.fillStyle = zincOsc; for (let yy = yS + h * 0.04; yy < base; yy += h * 0.04) g.fillRect(sx - r, yy, r * 2, Math.max(0.3, h * 0.004));
      g.fillStyle = zinc; g.beginPath(); g.moveTo(sx - r - h * 0.01, yS); g.lineTo(sx, yS - h * 0.13); g.lineTo(sx + r + h * 0.01, yS); g.closePath(); g.fill();
      g.fillStyle = zincOsc; g.beginPath(); g.moveTo(sx, yS - h * 0.13); g.lineTo(sx + r + h * 0.01, yS); g.lineTo(sx + r * 0.3, yS); g.closePath(); g.fill();
      rect(sx - h * 0.02, yS - h * 0.16, h * 0.04, h * 0.04, metal);
    }
    // las torres de los elevadores (reticuladas) y los caños inclinados que bajan a los silos
    g.strokeStyle = metal; g.lineWidth = Math.max(0.5, h * 0.008);
    for (const [tx, al] of [[x - h * 0.6, 0.85], [x - h * 0.08, 0.7]]) {
      const yT = base - h * al, w = h * 0.035; g.beginPath(); g.moveTo(tx - w, base); g.lineTo(tx - w, yT); g.moveTo(tx + w, base); g.lineTo(tx + w, yT);
      for (let yy = base; yy > yT; yy -= h * 0.05) { g.moveTo(tx - w, yy); g.lineTo(tx + w, yy - h * 0.05); g.moveTo(tx - w, yy); g.lineTo(tx + w, yy); } g.stroke();
      rect(tx - w * 1.6, yT - h * 0.05, w * 3.2, h * 0.05, zincOsc);
    }
    g.lineWidth = Math.max(0.6, h * 0.01); g.beginPath(); g.moveTo(x - h * 0.6, base - h * 0.82); g.lineTo(x - h * 0.85, base - h * 0.62); g.moveTo(x - h * 0.6, base - h * 0.82); g.lineTo(x - h * 0.35, base - h * 0.62); g.moveTo(x - h * 0.08, base - h * 0.67); g.lineTo(x - h * 0.3, base - h * 0.62); g.moveTo(x - h * 0.6, base - h * 0.8); g.lineTo(x - h * 0.08, base - h * 0.66); g.stroke();
    // el edificio del molino: ladrillo con el frente blanco, filas de ventanas y los dos medallones
    const mx1 = x + h * 0.3, mx2 = x + h * 0.95, yM = base - h * 0.62;
    rect(mx1, yM, mx2 - mx1, base - yM, ladrillo); rect(mx1 + h * 0.06, yM, mx2 - mx1 - h * 0.12, base - yM, blanco); rect(mx1, yM - h * 0.08, mx2 - mx1, h * 0.09, blanco);
    for (const px of [mx1 + h * 0.03, mx2 - h * 0.03]) { g.fillStyle = colHito('#c8a050', noche, kNb, T, 0.06, 0.35); g.beginPath(); g.arc(px, yM - h * 0.035, h * 0.03, 0, 6.283); g.fill(); }
    rect(mx1 + h * 0.1, yM - h * 0.06, mx2 - mx1 - h * 0.2, h * 0.04, ladrillo);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) rect(mx1 + h * (0.1 + k * 0.12), yM + h * (0.06 + r * 0.12), h * 0.06, h * 0.07, vano);
    // los galpones rojos, bajos, a todo lo ancho
    for (const [a, b] of [[x - h * 1.2, x - h * 0.1], [x + h * 0.95, x + h * 1.4]]) { rect(a, base - h * 0.16, b - a, h * 0.16, rojo); rect(a, base - h * 0.18, b - a, h * 0.03, oscuro(rojo, 0.15)); g.fillStyle = oscuro(rojo, 0.12); for (let px = a + h * 0.04; px < b; px += h * 0.05) g.fillRect(px, base - h * 0.15, Math.max(0.3, h * 0.004), h * 0.15); }
    // los camiones en el patio
    const rueda = colHito('#202226', noche, kNb, T, 0.03, 0.15), cab = colHito('#f4f4f2', noche, kNb, T, 0.06, 0.35);
    camionHito(g, x - h * 1.25, base + h * 0.045, h * 0.62, cab, colHito('#e8e8e4', noche, kNb, T, 0.06, 0.35), rueda, h, true);
    camionHito(g, x - h * 0.55, base + h * 0.045, h * 0.6, cab, colHito('#2f6e4a', noche, kNb, T, 0.06, 0.35), rueda, h, false);
    camionHito(g, x + h * 0.15, base + h * 0.045, h * 0.62, colHito('#3a9a4a', noche, kNb, T, 0.06, 0.35), colHito('#2f8a5a', noche, kNb, T, 0.06, 0.35), rueda, h, false);
  }

  // --- Villa Elisa: la parroquia Virgen del Carmen: la nave baja color crema con las pilastras terracota, los portones de madera, los
  // dos medallones, el alero de chapa con el letrero de letras blancas y el campanario blanco con sus franjas y el techo oscuro ---
  function villaElisaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.05;
    hitoPre('villaelisa', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarVillaElisa(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarVillaElisa(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const crema = paredHito('#efe4c8', noche, kNb, T), terra = paredHito('#b8603e', noche, kNb, T), blanco = paredHito('#f6f4ee', noche, kNb, T), teja = colHito('#9a4a30', noche, kNb, T), techoT = colHito('#4a3a34', noche, kNb, T, 0.06, 0.3);
    const madera = noche > 0.3 ? luzHito(noche, 0.85) : colHito('#7a4a2a', noche, kNb, T, 0.06, 0.3), chapa = colHito('#5a6066', noche, kNb, T, 0.06, 0.3), vano = noche > 0.3 ? luzHito(noche) : colHito('#3a3436', noche, kNb, T, 0.05, 0.3);
    const x1 = x - h * 0.85, x2 = x + h * 0.4, yN = base - h * 0.38;
    if (noche > 0.05) halo(g, x, base - h * 0.35, h * 1.2, 0.27 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.75, x + h * 1.35, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 411, base, 7);
    // la nave: la pared crema, el techo de tejas, las pilastras terracota y el zócalo
    rect(x1, yN, x2 - x1, base - yN, crema);
    g.fillStyle = teja; g.beginPath(); g.moveTo(x1 - h * 0.04, yN + h * 0.01); g.lineTo(x1 + h * 0.1, yN - h * 0.09); g.lineTo(x2, yN - h * 0.09); g.lineTo(x2, yN + h * 0.01); g.closePath(); g.fill();
    g.strokeStyle = oscuro(teja, 0.2); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (const v of [0.35, 0.7]) { const yy = yN + h * 0.01 - h * 0.1 * v; g.moveTo(x1 - h * 0.04 + h * 0.14 * v, yy); g.lineTo(x2, yy); } g.stroke();
    for (const u of [0, 0.22, 0.36, 0.64, 0.78, 1]) rect(x1 + (x2 - x1) * u - h * 0.025, yN, h * 0.05, base - yN, terra);
    rect(x1, base - h * 0.03, x2 - x1, h * 0.03, terra);
    // los portones de madera (el del medio con el cartelito) y los medallones
    for (const [u, w] of [[0.11, 0.14], [0.5, 0.18], [0.89, 0.14]]) { const px = x1 + (x2 - x1) * u; rect(px - h * w / 2, base - h * 0.24, h * w, h * 0.24, madera); g.fillStyle = oscuro(madera, 0.25); g.fillRect(px - h * 0.003, base - h * 0.24, h * 0.006, h * 0.24); for (const yy of [0.18, 0.1]) g.fillRect(px - h * w / 2 + h * 0.015, base - h * yy, h * w - h * 0.03, Math.max(0.3, h * 0.004)); }
    rect(x1 + (x2 - x1) * 0.5 - h * 0.08, base - h * 0.3, h * 0.16, h * 0.045, colHito('#e8e0c0', noche, kNb, T, 0.06, 0.3));
    for (const u of [0.29, 0.71]) { const px = x1 + (x2 - x1) * u; g.fillStyle = blanco; g.beginPath(); g.arc(px, base - h * 0.19, h * 0.04, 0, 6.283); g.fill(); g.strokeStyle = colHito('#3a7a3a', noche, kNb, T, 0.06, 0.3); g.lineWidth = Math.max(0.4, h * 0.006); g.stroke(); g.fillStyle = colHito('#c0392b', noche, kNb, T, 0.06, 0.3); g.beginPath(); g.arc(px, base - h * 0.19, h * 0.015, 0, 6.283); g.fill(); }
    // el alero de chapa con el letrero
    g.fillStyle = chapa; g.beginPath(); g.moveTo(x1 + h * 0.04, yN + h * 0.025); g.lineTo(x2 - h * 0.04, yN + h * 0.025); g.lineTo(x2, yN + h * 0.115); g.lineTo(x1, yN + h * 0.115); g.closePath(); g.fill();
    rect(x1, yN + h * 0.11, x2 - x1, h * 0.008, oscuro(chapa, 0.3));
    textoHito(g, 'PARROQUIA VIRGEN DEL CARMEN', (x1 + x2) / 2, yN + h * 0.072, (x2 - x1) * 0.88, h * 0.06, blanco, 800);
    // el campanario blanco: las franjas terracota, los vanos de arriba, el techo oscuro y la cruz
    const tx = x2 + h * 0.15, tw = h * 0.22, yT = base - h * 0.78;
    rect(tx - tw / 2, yT, tw, base - yT, blanco); rect(tx + tw / 2 - h * 0.035, yT, h * 0.035, base - yT, oscuro(blanco, 0.12));
    for (const yy of [base - h * 0.32, yT + h * 0.12]) rect(tx - tw / 2, yy, tw, h * 0.025, terra);
    rect(tx - tw / 2, yT, h * 0.025, base - yT, terra); rect(tx + tw / 2 - h * 0.025, yT, h * 0.025, base - yT, terra);
    for (const d of [-0.045, 0.045]) rect(tx + h * d - h * 0.022, yT + h * 0.02, h * 0.044, h * 0.08, vano);
    rect(tx - h * 0.04, base - h * 0.22, h * 0.08, h * 0.22, vano);
    g.fillStyle = techoT; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.035, yT); g.lineTo(tx - tw * 0.1, yT - h * 0.07); g.lineTo(tx + tw * 0.1, yT - h * 0.07); g.lineTo(tx + tw / 2 + h * 0.035, yT); g.closePath(); g.fill();
    cruz(tx, yT - h * 0.07, yT - h * 0.17, h * 0.025, blanco);
    // las macetas de la vereda
    for (const px of [x1 + h * 0.15, x2 - h * 0.15]) { rect(px - h * 0.025, base - h * 0.05, h * 0.05, h * 0.05, terra); palmeraHito(g, px, base - h * 0.05, h * 0.08, colHito('#4a7a35', noche, kNb, T, 0.1, 0.5)); }
  }

  // --- San Antonio: la costanera sobre el río Paraguay: el parque con los senderos blancos que serpentean, las canchas azules, la plaza
  // de juegos, las gradas en curva, los mástiles con sus banderas, los kioscos y la fila de faroles que de noche se encienden ---
  function sanAntonioEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 0.8;
    hitoPre('sanantonio', x - h * 2.0, y0, h * 4.0, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarSanAntonio(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarSanAntonio(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const cesped = colHito('#5a9a48', noche, kNb, T, 0.15, 0.55), sendero = colHito('#e8e6de', noche, kNb, T, 0.1, noche > 0.3 ? 0.3 : 0.45), cancha = colHito('#2f6fc0', noche, kNb, T, 0.06, 0.35), lineaC = colHito('#f4f4f4', noche, kNb, T, 0.06, 0.4);
    const poste = colHito('#9aa0a6', noche, kNb, T, 0.06, 0.35), grada = colHito('#b8b8b0', noche, kNb, T, 0.1, 0.45), naranja = colHito('#e2702a', noche, kNb, T, 0.06, 0.35);
    lomaHito(g, x, base, h * 1.9, h, yAgua, cesped);
    copasPerfil(g, x + h * 1.2, x + h * 1.8, px => base - h * (0.4 + 0.08 * Math.sin(px * 0.2)), h, T, 421, base + h * 0.1, 6);
    // los senderos: la costanera recta de adelante y el camino curvo que sube
    g.fillStyle = sendero; g.beginPath(); g.moveTo(x - h * 2.0, base + h * 0.12); g.quadraticCurveTo(x, base + h * 0.06, x + h * 2.0, base + h * 0.14); g.lineTo(x + h * 2.0, base + h * 0.18); g.quadraticCurveTo(x, base + h * 0.1, x - h * 2.0, base + h * 0.16); g.closePath(); g.fill();
    g.strokeStyle = sendero; g.lineWidth = Math.max(1, h * 0.035); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - h * 1.3, base + h * 0.12); g.bezierCurveTo(x - h * 0.6, base + h * 0.02, x - h * 0.2, base + h * 0.08, x + h * 0.4, base - h * 0.01); g.quadraticCurveTo(x + h * 0.9, base - h * 0.06, x + h * 1.5, base - h * 0.03); g.stroke();
    // las canchas azules con sus líneas, en perspectiva
    for (const [cx, w] of [[x + h * 0.05, 0.45], [x + h * 0.75, 0.4]]) { const y1 = base - h * 0.07, y2 = base - h * 0.015; g.fillStyle = cancha; g.beginPath(); g.moveTo(cx - h * w / 2 + h * 0.04, y1); g.lineTo(cx + h * w / 2 + h * 0.04, y1); g.lineTo(cx + h * w / 2, y2); g.lineTo(cx - h * w / 2, y2); g.closePath(); g.fill();
      g.strokeStyle = lineaC; g.lineWidth = Math.max(0.3, h * 0.004); g.stroke(); g.beginPath(); g.moveTo(cx + h * 0.02, y1); g.lineTo(cx, y2); g.stroke(); }
    // las gradas en curva y la plaza de juegos
    g.fillStyle = grada; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x - h * 0.65, base + h * 0.02, h * (0.32 - k * 0.06), h * (0.1 - k * 0.018), 0, Math.PI, 0); g.lineTo(x - h * 0.65 + h * (0.32 - k * 0.06) - h * 0.02, base + h * 0.02); g.ellipse(x - h * 0.65, base + h * 0.02, h * (0.3 - k * 0.06), h * (0.09 - k * 0.018), 0, 0, Math.PI, true); g.closePath(); g.fill(); }
    g.fillStyle = cesped; g.beginPath(); g.ellipse(x - h * 0.65, base + h * 0.02, h * 0.1, h * 0.03, 0, 0, 6.283); g.fill();
    { const px = x - h * 1.25, yy = base - h * 0.02; g.strokeStyle = colHito('#d84a3a', noche, kNb, T, 0.06, 0.35); g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(px, yy); g.lineTo(px + h * 0.06, yy - h * 0.12); g.lineTo(px + h * 0.12, yy); g.moveTo(px + h * 0.03, yy - h * 0.06); g.lineTo(px + h * 0.09, yy - h * 0.06); g.stroke(); rect(px + h * 0.12, yy - h * 0.09, h * 0.1, h * 0.012, colHito('#f2c21a', noche, kNb, T, 0.06, 0.35)); rect(px + h * 0.14, yy - h * 0.09, h * 0.01, h * 0.09, poste); rect(px + h * 0.21, yy - h * 0.09, h * 0.01, h * 0.09, poste); }
    // los kioscos azules y el cartel naranja
    for (const px of [x + h * 1.25, x - h * 1.55]) { rect(px - h * 0.07, base - h * 0.13, h * 0.14, h * 0.13, colHito('#2a5aa8', noche, kNb, T, 0.06, 0.35)); rect(px - h * 0.08, base - h * 0.15, h * 0.16, h * 0.025, sendero); rect(px - h * 0.05, base - h * 0.1, h * 0.1, h * 0.05, noche > 0.3 ? luzHito(noche) : sendero); }
    rect(x - h * 0.3, base - h * 0.12, h * 0.16, h * 0.09, naranja); rect(x - h * 0.27, base - h * 0.03, h * 0.01, h * 0.03, poste); rect(x - h * 0.18, base - h * 0.03, h * 0.01, h * 0.03, poste);
    textoHito(g, 'COSTANERA', x - h * 0.22, base - h * 0.075, h * 0.13, h * 0.035, colHito('#ffffff', noche, kNb, T, 0.04, 0.2), 800);
    // los mástiles con banderas blancas
    for (const dx of [-1.0, -0.94, -0.88]) { const px = x + h * dx, top = base - h * 0.45; rect(px, top, Math.max(0.5, h * 0.007), base - top, poste); g.fillStyle = colHito('#eef0f2', noche, kNb, T, 0.06, 0.4); g.beginPath(); g.moveTo(px, top); g.quadraticCurveTo(px - h * 0.02, top + h * 0.06, px - h * 0.005, top + h * 0.11); g.lineTo(px, top + h * 0.1); g.closePath(); g.fill(); }
    // la fila de faroles
    for (let k = 0; k < 10; k++) { const px = x - h * 1.7 + k * h * 0.37, yb = base + h * (0.1 - 0.06 * Math.sin(k * 0.6)) , top = yb - h * 0.3; rect(px, top, Math.max(0.5, h * 0.007), yb - top, poste); rect(px - h * 0.02, top, h * 0.045, Math.max(0.5, h * 0.008), poste);
      if (noche > 0.3) { halo(g, px + h * 0.003, top + h * 0.01, h * 0.16, 0.35 * noche, '255,236,200'); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(px + h * 0.003, top + h * 0.008, h * 0.014, 0, 6.283); g.fill(); } }
  }

  // --- Ypané: la iglesia amarilla clara: el campanario alto con sus cuerpos escalonados, los vanos en arco y el techo de tejas en punta,
  // la nave con el techo de tejas y la galería de arcos blancos a lo largo, y la galería baja de la izquierda ---
  function ypaneEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('ypane', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarYpane(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarYpane(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const ama = paredHito('#f2dd8a', noche, kNb, T), lado = oscuro(ama, 0.14), blanco = paredHito('#f6f4ee', noche, kNb, T), teja = colHito('#b05a3a', noche, kNb, T), vano = noche > 0.3 ? luzHito(noche) : mezcla('#4a3a30', ama, 0.15);
    const tx = x - h * 0.4, tw = h * 0.22, yT = base - h * 0.85, nx1 = tx + tw / 2, nx2 = x + h * 0.95, yN = base - h * 0.42;
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.2, 0.26 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.45, x - h * 0.95, px => base - h * (0.5 + 0.1 * Math.sin(px * 0.2)), h, T, 431, base, 7);
    copasPerfil(g, x + h * 1.0, x + h * 1.45, px => base - h * (0.55 + 0.1 * Math.sin(px * 0.2)), h, T, 432, base, 7);
    // la nave y su techo de tejas
    rect(nx1, yN, nx2 - nx1, base - yN, ama);
    g.fillStyle = teja; g.beginPath(); g.moveTo(nx1, yN + h * 0.01); g.lineTo(nx1, yN - h * 0.1); g.lineTo(nx2 - h * 0.06, yN - h * 0.1); g.lineTo(nx2 + h * 0.03, yN + h * 0.01); g.closePath(); g.fill();
    // la galería de la nave: el alero de tejas y la fila de arcos blancos
    const yG = base - h * 0.24;
    rect(nx1, yG, nx2 - nx1, base - yG, blanco);
    g.fillStyle = vano; const nA = 9; for (let k = 0; k < nA; k++) arcoV(nx1 + h * 0.06 + k * (nx2 - nx1 - h * 0.1) / (nA - 1), base, h * 0.06, h * 0.17);
    g.fillStyle = teja; g.beginPath(); g.moveTo(nx1, yG); g.lineTo(nx1, yG - h * 0.05); g.lineTo(nx2, yG - h * 0.05); g.lineTo(nx2 + h * 0.04, yG); g.closePath(); g.fill();
    // la galería baja de la izquierda
    const lx1 = tx - h * 0.65, lx2 = tx - tw / 2;
    rect(lx1, base - h * 0.18, lx2 - lx1, h * 0.18, blanco); g.fillStyle = vano; for (let k = 0; k < 4; k++) arcoV(lx1 + h * 0.08 + k * (lx2 - lx1 - h * 0.16) / 3, base, h * 0.07, h * 0.14);
    g.fillStyle = teja; g.beginPath(); g.moveTo(lx1 - h * 0.03, base - h * 0.18); g.lineTo(lx1 + h * 0.03, base - h * 0.24); g.lineTo(lx2, base - h * 0.25); g.lineTo(lx2, base - h * 0.18); g.closePath(); g.fill();
    // el campanario: los cuerpos con cornisas blancas, los vanos en arco y el techo en punta
    rect(tx - tw / 2, yT, tw, base - yT, ama); rect(tx + tw / 2 - h * 0.035, yT, h * 0.035, base - yT, lado);
    for (const yy of [base - h * 0.3, base - h * 0.55, yT + h * 0.02]) rect(tx - tw / 2 - h * 0.012, yy - h * 0.012, tw + h * 0.024, h * 0.022, blanco);
    g.fillStyle = vano; for (const d of [-0.045, 0.045]) { arcoV(tx + h * d, base - h * 0.6, h * 0.045, h * 0.12); arcoV(tx + h * d, base - h * 0.35, h * 0.04, h * 0.09); }
    arcoV(tx, base, h * 0.08, h * 0.18);
    g.fillStyle = teja; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.03, yT); g.lineTo(tx, yT - h * 0.15); g.lineTo(tx + tw / 2 + h * 0.03, yT); g.closePath(); g.fill();
    g.fillStyle = oscuro(teja, 0.2); g.beginPath(); g.moveTo(tx, yT - h * 0.15); g.lineTo(tx + tw / 2 + h * 0.03, yT); g.lineTo(tx + h * 0.02, yT); g.closePath(); g.fill();
    cruz(tx, yT - h * 0.15, yT - h * 0.22, h * 0.02, colHito('#3a3430', noche, kNb, T, 0.05, 0.3));
    // los árboles del frente
    copasPerfil(g, x - h * 1.05, x - h * 0.85, px => base - h * 0.3, h, T, 433, base, 4);
  }

  // --- Eusebio Ayala: la iglesia de frente claro con molduras rosadas: el pórtico de tres arcos rojizos, las pilastras, el campanario con
  // la balaustrada y la cúpula naranja con su linterna, la escalinata; a la izquierda la nave de ladrillo con techo de tejas, y los árboles ---
  function eusebioAyalaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.1;
    hitoPre('eusebio', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarEusebioAyala(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarEusebioAyala(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const cal = paredHito('#f2ece0', noche, kNb, T), rosa = paredHito('#d8aa98', noche, kNb, T), lado = oscuro(cal, 0.13), lad = paredHito('#a85a40', noche, kNb, T), teja = colHito('#9a4a30', noche, kNb, T);
    const puerta = noche > 0.3 ? luzHito(noche) : colHito('#8a3a2a', noche, kNb, T, 0.06, 0.3), cupula = colHito('#e08a4a', noche, kNb, T, 0.06, 0.35);
    const cx = x + h * 0.25, fw = h * 0.52, x1 = cx - fw / 2, x2 = cx + fw / 2, yF = base - h * 0.48, yT = base - h * 0.72;
    if (noche > 0.05) halo(g, cx, base - h * 0.45, h * 1.0, 0.27 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    // la nave de ladrillo de la izquierda
    rect(x - h * 0.85, base - h * 0.3, x1 - x + h * 0.85, h * 0.3, lad);
    g.fillStyle = oscuro(lad, 0.1); for (let yy = base - h * 0.28; yy < base; yy += h * 0.03) g.fillRect(x - h * 0.85, yy, x1 - x + h * 0.85, Math.max(0.3, h * 0.003));
    g.fillStyle = teja; g.beginPath(); g.moveTo(x - h * 0.9, base - h * 0.3); g.lineTo(x - h * 0.8, base - h * 0.4); g.lineTo(x1, base - h * 0.4); g.lineTo(x1, base - h * 0.3); g.closePath(); g.fill();
    for (const px of [x - h * 0.6, x - h * 0.3, x - h * 0.02]) { g.fillStyle = cal; arcoV(px, base - h * 0.06, h * 0.07, h * 0.16); g.fillStyle = puerta; arcoV(px, base - h * 0.07, h * 0.05, h * 0.13); }
    // el frente: las pilastras rosadas, las cornisas, los tres arcos y los pináculos
    rect(x1, yF, fw, base - yF, cal); rect(x2 - h * 0.04, yF, h * 0.04, base - yF, lado);
    for (const u of [0, 0.3, 0.7, 1]) rect(x1 + fw * u - h * 0.02, yF, h * 0.04, base - yF, rosa);
    rect(x1 - h * 0.02, yF - h * 0.03, fw + h * 0.04, h * 0.035, rosa); rect(x1 - h * 0.02, base - h * 0.3, fw + h * 0.04, h * 0.02, rosa);
    for (const [u, w, al] of [[0.15, 0.09, 0.22], [0.5, 0.12, 0.26], [0.85, 0.09, 0.22]]) { const px = x1 + fw * u; g.fillStyle = rosa; arcoV(px, base, h * (w + 0.025), h * (al + 0.02)); g.fillStyle = puerta; arcoV(px, base, h * w, h * al); }
    for (const u of [0.15, 0.85]) { g.fillStyle = rosa; arcoV(x1 + fw * u, base - h * 0.34, h * 0.05, h * 0.08); }
    for (const px of [x1, x2]) pinaculoHito(g, px, yF - h * 0.03, h * 0.08, cal);
    // el campanario con la balaustrada, el arco y la cúpula con su linterna
    rect(cx - h * 0.1, yT, h * 0.2, yF - yT, cal); rect(cx + h * 0.065, yT, h * 0.035, yF - yT, lado);
    balaustradaHito(g, cx - h * 0.2, cx + h * 0.2, yF - h * 0.03, h * 0.05, cal, h);
    g.fillStyle = rosa; arcoV(cx, yT + h * 0.2, h * 0.11, h * 0.15); g.fillStyle = puerta; arcoV(cx, yT + h * 0.2, h * 0.08, h * 0.13);
    rect(cx - h * 0.115, yT - h * 0.02, h * 0.23, h * 0.025, rosa); for (const s of [-1, 1]) pinaculoHito(g, cx + s * h * 0.1, yT - h * 0.02, h * 0.06, cal);
    g.fillStyle = cupula; g.beginPath(); g.arc(cx, yT - h * 0.02, h * 0.085, Math.PI, 0); g.fill();
    g.fillStyle = oscuro(cupula, 0.18); g.beginPath(); g.arc(cx, yT - h * 0.02, h * 0.085, Math.PI * 1.7, 0); g.lineTo(cx, yT - h * 0.02); g.closePath(); g.fill();
    rect(cx - h * 0.02, yT - h * 0.14, h * 0.04, h * 0.04, cal); g.fillStyle = cupula; g.beginPath(); g.arc(cx, yT - h * 0.14, h * 0.022, Math.PI, 0); g.fill();
    cruz(cx, yT - h * 0.16, yT - h * 0.22, h * 0.018, colHito('#3a3430', noche, kNb, T, 0.05, 0.3));
    // la escalinata, los canteros y los árboles grandes de los costados
    for (let k = 0; k < 3; k++) rect(x1 - h * 0.04 - k * h * 0.03, base + k * h * 0.014, fw + h * 0.08 + k * h * 0.06, h * 0.015, k % 2 ? oscuro(cal, 0.12) : cal);
    copasPerfil(g, x - h * 1.45, x - h * 0.85, px => base - h * (0.75 + 0.1 * Math.sin(px * 0.2)), h, T, 441, base, 11);
    copasPerfil(g, x2 + h * 0.15, x2 + h * 0.7, px => base - h * (0.7 + 0.1 * Math.sin(px * 0.2)), h, T, 442, base, 11);
  }

  // --- Caraguatay: la capillita amarilla con molduras naranjas: el campanario angosto con los tres arcos y el techo en punta, la cruz y
  // el ojo de buey del frente y la escalinata de ladrillo entre los árboles; a la derecha, el viejo barco de casco negro y rojo varado en
  // tierra, con sus dos mástiles y la chimenea, detrás del cerco de postes blancos ---
  function caraguatayEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 1.05;
    hitoPre('caraguatay', x - h * 1.9, y0, h * 3.8, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCaraguatay(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarCaraguatay(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const ama = paredHito('#f2d27a', noche, kNb, T), naranja = paredHito('#e0782a', noche, kNb, T), lado = oscuro(ama, 0.14), teja = colHito('#8a3a2a', noche, kNb, T), lad = colHito('#b05a3a', noche, kNb, T, 0.1, 0.45);
    const vano = noche > 0.3 ? luzHito(noche) : mezcla('#4a3a30', ama, 0.15), casco = colHito('#2a2c30', noche, kNb, T, 0.04, 0.2), fondo = colHito('#b8402e', noche, kNb, T, 0.06, 0.3), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35);
    const cx = x - h * 0.55, yF = base - h * 0.42, yT = base - h * 0.82;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 0.9, 0.27 * noche);
    lomaHito(g, x, base, h * 1.8, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, cx - h * 0.9, cx - h * 0.3, px => base - h * (0.7 + 0.1 * Math.sin(px * 0.2)), h, T, 451, base, 10);
    copasPerfil(g, x + h * 0.2, x + h * 1.6, px => base - h * (0.55 + 0.12 * Math.sin(px * 0.15)), h, T, 452, base - h * 0.15, 5);
    // la capilla: el frente con la moldura naranja, la cruz, el ojo de buey y la puerta
    rect(cx - h * 0.2, yF, h * 0.4, base - yF, ama); rect(cx + h * 0.15, yF, h * 0.05, base - yF, lado);
    for (const s of [-1, 1]) rect(cx + s * h * 0.2 - h * 0.02, yF, h * 0.04, base - yF, naranja);
    g.fillStyle = naranja; g.beginPath(); g.moveTo(cx - h * 0.24, yF + h * 0.01); g.lineTo(cx, yF - h * 0.1); g.lineTo(cx + h * 0.24, yF + h * 0.01); g.lineTo(cx + h * 0.24, yF + h * 0.03); g.lineTo(cx, yF - h * 0.075); g.lineTo(cx - h * 0.24, yF + h * 0.03); g.closePath(); g.fill();
    g.fillStyle = naranja; g.beginPath(); g.arc(cx, base - h * 0.27, h * 0.06, 0, 6.283); g.fill(); g.fillStyle = noche > 0.3 ? luzHito(noche) : colHito('#4a6a8a', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(cx, base - h * 0.27, h * 0.045, 0, 6.283); g.fill();
    rect(cx - h * 0.006, yF + h * 0.02, h * 0.012, h * 0.08, colHito('#2a2a2a', noche, kNb, T, 0.05, 0.25)); rect(cx - h * 0.03, yF + h * 0.04, h * 0.06, h * 0.012, colHito('#2a2a2a', noche, kNb, T, 0.05, 0.25));
    rect(cx - h * 0.07, base - h * 0.19, h * 0.14, h * 0.19, colHito('#7a4a2a', noche, kNb, T, 0.06, 0.3)); rect(cx - h * 0.055, base - h * 0.17, h * 0.11, h * 0.17, vano);
    // el campanario angosto de atrás, con los tres arcos y el techo en punta
    rect(cx - h * 0.09, yT, h * 0.18, yF - yT - h * 0.06, ama); rect(cx + h * 0.06, yT, h * 0.03, yF - yT - h * 0.06, lado);
    rect(cx - h * 0.1, yT + h * 0.12, h * 0.2, h * 0.018, naranja);
    g.fillStyle = vano; for (const d of [-0.05, 0, 0.05]) arcoV(cx + h * d, yT + h * 0.1, h * 0.032, h * 0.07);
    g.fillStyle = teja; g.beginPath(); g.moveTo(cx - h * 0.12, yT); g.lineTo(cx, yT - h * 0.09); g.lineTo(cx + h * 0.12, yT); g.closePath(); g.fill();
    // la escalinata de ladrillo
    for (let k = 0; k < 3; k++) rect(cx - h * 0.12 - k * h * 0.025, base + k * h * 0.014, h * 0.24 + k * h * 0.05, h * 0.015, k % 2 ? oscuro(lad, 0.12) : lad);
    // el barco varado: el casco rojo abajo y negro arriba, la cubierta, los mástiles con sus jarcias y la chimenea
    const bx1 = x + h * 0.05, bx2 = x + h * 1.45, yQ = base - h * 0.05, yC = base - h * 0.3;
    g.fillStyle = fondo; g.beginPath(); g.moveTo(bx1, yC + h * 0.12); g.quadraticCurveTo(bx1 + h * 0.05, yQ, bx1 + h * 0.25, yQ); g.lineTo(bx2 - h * 0.2, yQ); g.quadraticCurveTo(bx2 - h * 0.02, yQ - h * 0.02, bx2, yC + h * 0.12); g.closePath(); g.fill();
    g.fillStyle = casco; g.beginPath(); g.moveTo(bx1 - h * 0.08, yC); g.lineTo(bx2 + h * 0.06, yC - h * 0.03); g.lineTo(bx2, yC + h * 0.12); g.lineTo(bx1, yC + h * 0.12); g.closePath(); g.fill();
    rect(bx1 + h * 0.2, yC - h * 0.04, bx2 - bx1 - h * 0.35, h * 0.04, claro(casco, 0.15));
    rect(bx1 + h * 0.55, yC - h * 0.28, h * 0.05, h * 0.26, metal); rect(bx1 + h * 0.55, yC - h * 0.29, h * 0.05, h * 0.02, casco);
    for (const [mx, al] of [[bx1 + h * 0.3, 0.62], [bx1 + h * 0.95, 0.65]]) { rect(mx - h * 0.008, yC - h * al, h * 0.016, h * al, metal); rect(mx - h * 0.06, yC - h * al * 0.75, h * 0.12, Math.max(0.5, h * 0.008), metal); }
    g.strokeStyle = colHito('#6a6e72', noche, kNb, T, 0.05, 0.3); g.lineWidth = Math.max(0.3, h * 0.003); g.beginPath();
    g.moveTo(bx1 - h * 0.08, yC); g.lineTo(bx1 + h * 0.3, yC - h * 0.62); g.lineTo(bx1 + h * 0.95, yC - h * 0.65); g.lineTo(bx2 + h * 0.06, yC - h * 0.03); g.moveTo(bx1 + h * 0.3, yC - h * 0.62); g.lineTo(bx1 + h * 0.15, yC - h * 0.02); g.moveTo(bx1 + h * 0.95, yC - h * 0.65); g.lineTo(bx1 + h * 1.15, yC - h * 0.03); g.stroke();
    rect(bx2 - h * 0.2, yC - h * 0.08, h * 0.12, h * 0.06, metal);
    // el cerco de postes blancos y el camino de tierra
    g.fillStyle = colHito('#c8a878', noche, kNb, T, 0.12, 0.5); g.beginPath(); g.moveTo(x - h * 0.2, base + h * 0.08); g.lineTo(x + h * 1.7, base + h * 0.04); g.lineTo(x + h * 1.7, base + h * 0.1); g.lineTo(x - h * 0.2, base + h * 0.12); g.closePath(); g.fill();
    const blanco = paredHito('#f2f0ea', noche, kNb, T);
    for (let px = x - h * 0.05; px < x + h * 1.6; px += h * 0.12) rect(px, base - h * 0.06, h * 0.05, h * 0.09, blanco);
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); g.moveTo(x - h * 0.05, base - h * 0.03); g.lineTo(x + h * 1.6, base - h * 0.03); g.stroke();
  }

  // --- Capitán Bado: la capilla colonial: el gran techo de paja a cuatro aguas que baja hasta la galería, los horcones de madera oscura,
  // las paredes blancas con la puerta y las ventanas, la cruz de madera delante, los troncos de los árboles y el caminito de ladrillo ---
  function capitanBadoEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.1, base = altColina(x) + eH * 0.03, y0 = base - h * 0.95;
    hitoPre('capbado', x - h * 1.8, y0, h * 3.6, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarCapitanBado(g, x, base, h, noche, kNb, T, yAgua));
  }
  function armarCapitanBado(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const cal = paredHito('#f4f2ec', noche, kNb, T), sombra = oscuro(cal, 0.25), paja = colHito('#8a6a44', noche, kNb, T, 0.08, 0.4), pajaC = claro(paja, 0.12), pajaO = oscuro(paja, 0.25);
    const madera = colHito('#3a2c24', noche, kNb, T, 0.05, 0.25), vano = noche > 0.3 ? luzHito(noche) : colHito('#2e2a28', noche, kNb, T, 0.05, 0.25), ladrillo = colHito('#a85a40', noche, kNb, T, 0.1, 0.45);
    const cx = x, yE = base - h * 0.34, yR = base - h * 0.66, eA = h * 0.8, rA = h * 0.38;
    if (noche > 0.05) halo(g, cx, base - h * 0.3, h * 1.0, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.45, x - h * 0.75, px => base - h * (0.75 + 0.08 * Math.sin(px * 0.2)), h, T, 461, base - h * 0.3, 7);
    copasPerfil(g, x + h * 0.75, x + h * 1.45, px => base - h * (0.7 + 0.08 * Math.sin(px * 0.2)), h, T, 462, base - h * 0.3, 7);
    // las paredes blancas bajo la sombra del alero, la puerta y las ventanas
    rect(cx - h * 0.5, yE, h * 1.0, base - yE, cal); rect(cx - h * 0.5, yE, h * 1.0, h * 0.06, sombra);
    rect(cx - h * 0.08, base - h * 0.22, h * 0.16, h * 0.22, vano); rect(cx - h * 0.1, base - h * 0.235, h * 0.2, h * 0.018, madera);
    for (const s of [-1, 1]) { rect(cx + s * h * 0.3 - h * 0.05, base - h * 0.2, h * 0.1, h * 0.17, vano); rect(cx + s * h * 0.3 - h * 0.06, base - h * 0.215, h * 0.12, h * 0.015, madera); }
    rect(cx + h * 0.12, base - h * 0.2, h * 0.08, h * 0.04, colHito('#e8e4d8', noche, kNb, T, 0.05, 0.3));
    // el techo de paja: el faldón del frente, los dos costados y las hebras
    g.fillStyle = paja; g.beginPath(); g.moveTo(cx - eA, yE); g.lineTo(cx - rA, yR); g.lineTo(cx + rA, yR); g.lineTo(cx + eA, yE); g.lineTo(cx + eA, yE + h * 0.03); g.lineTo(cx - eA, yE + h * 0.03); g.closePath(); g.fill();
    g.fillStyle = pajaO; g.beginPath(); g.moveTo(cx + rA, yR); g.lineTo(cx + eA, yE); g.lineTo(cx + eA, yE + h * 0.03); g.lineTo(cx + rA + h * 0.1, yR + h * 0.05); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx - rA, yR); g.lineTo(cx - eA, yE); g.lineTo(cx - eA, yE + h * 0.03); g.lineTo(cx - rA - h * 0.1, yR + h * 0.05); g.closePath(); g.fill();
    { const R = semilla(463); g.strokeStyle = pajaC; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 0; k < 120; k++) { const u = R(), v = R(), xa = cx - rA + (2 * rA) * u, xb = cx - eA + (2 * eA) * u, px = xa + (xb - xa) * v, py = yR + (yE - yR) * v; g.moveTo(px, py); g.lineTo(px + (xb - xa) * 0.08, py + (yE - yR) * 0.08); } g.stroke();
      g.strokeStyle = pajaO; g.beginPath(); for (let k = 0; k < 60; k++) { const u = R(), v = R(), xa = cx - rA + (2 * rA) * u, xb = cx - eA + (2 * eA) * u, px = xa + (xb - xa) * v, py = yR + (yE - yR) * v; g.moveTo(px, py); g.lineTo(px + (xb - xa) * 0.06, py + (yE - yR) * 0.06); } g.stroke();
      g.strokeStyle = pajaC; g.beginPath(); for (let px = cx - eA; px < cx + eA; px += h * 0.012) { g.moveTo(px, yE + h * 0.03); g.lineTo(px + h * 0.003, yE + h * 0.05 + R() * h * 0.015); } g.stroke(); }
    rect(cx - rA - h * 0.02, yR - h * 0.015, 2 * rA + h * 0.04, h * 0.02, pajaO);
    // los horcones de madera de la galería y la cruz de madera del frente
    for (const d of [-0.76, -0.5, 0.5, 0.76]) { rect(cx + h * d - h * 0.022, yE + h * 0.02, h * 0.044, base - yE - h * 0.02, madera); rect(cx + h * d - h * 0.03, yE + h * 0.02, h * 0.06, h * 0.02, claro(madera, 0.2)); }
    rect(cx + h * 0.2 - h * 0.012, base - h * 0.3, h * 0.024, h * 0.3, madera); rect(cx + h * 0.2 - h * 0.07, base - h * 0.24, h * 0.14, h * 0.022, madera);
    // la vereda de ladrillo, el camino y los troncos de adelante
    rect(cx - h * 0.8, base - h * 0.005, h * 1.6, h * 0.02, ladrillo);
    g.fillStyle = mezcla(ladrillo, cal, 0.3); g.beginPath(); g.moveTo(cx - h * 0.08, base + h * 0.015); g.lineTo(cx + h * 0.08, base + h * 0.015); g.lineTo(cx + h * 0.18, base + h * 0.1); g.lineTo(cx - h * 0.18, base + h * 0.1); g.closePath(); g.fill();
    for (const [px, al] of [[cx - h * 1.05, 0.55], [cx + h * 1.0, 0.55]]) { rect(px - h * 0.022, base - h * al, h * 0.044, h * al + h * 0.04, colHito('#7a6a58', noche, kNb, T, 0.08, 0.4)); rect(px - h * 0.022, base - h * 0.25, h * 0.044, h * 0.29, colHito('#eeeae4', noche, kNb, T, 0.08, 0.4)); }   // troncos con la cal al pie
  }

  // ============ Tanda de 20 ciudades (fotos de Douglas, 10 dic) ============
  // escena común: el hito en la loma alta, pre-pintado; «extra» dibuja encima lo que se mueve (banderas)
  function hitoSimple(nombre, k, alto, ancho, t, anim, kLuz, kNb, T, yAgua, armar, extra) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * k, base = altColina(x) + eH * 0.03, y0 = base - h * alto;
    hitoPre(nombre, x - h * ancho, y0, h * ancho * 2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armar(g, x, base, h, noche, kNb, T, yAgua));
    if (extra) extra(x, base, h, t, anim, noche, kNb);
  }
  function locomotoraHito(g, px, py, L, negro, rojo, gris, h) {      // la locomotora a vapor de costado, mirando a la izquierda
    const R = L * 0.13;
    g.fillStyle = negro; g.fillRect(px, py - L * 0.2, L, L * 0.05);                                 // el bastidor
    g.fillStyle = negro; g.beginPath(); g.ellipse(px + L * 0.33, py - L * 0.34, L * 0.3, L * 0.11, 0, 0, 6.283); g.fill();   // la caldera
    g.fillStyle = gris; g.beginPath(); g.ellipse(px + L * 0.06, py - L * 0.34, L * 0.07, L * 0.12, 0, 0, 6.283); g.fill();   // la caja de humo
    g.fillStyle = negro; g.fillRect(px + L * 0.06, py - L * 0.58, L * 0.07, L * 0.14); g.fillRect(px + L * 0.04, py - L * 0.6, L * 0.11, L * 0.03);   // la chimenea
    g.beginPath(); g.arc(px + L * 0.38, py - L * 0.45, L * 0.05, Math.PI, 0); g.fill();                // el domo
    g.fillRect(px + L * 0.66, py - L * 0.58, L * 0.32, L * 0.4); g.fillStyle = negro; g.fillRect(px + L * 0.64, py - L * 0.6, L * 0.36, L * 0.03);   // la cabina
    g.fillStyle = mezcla(gris, '#000', 0.5); g.fillRect(px + L * 0.72, py - L * 0.52, L * 0.1, L * 0.1); g.fillRect(px + L * 0.86, py - L * 0.52, L * 0.08, L * 0.1);
    g.strokeStyle = rojo; g.lineWidth = Math.max(0.6, L * 0.02);
    for (const [u, r] of [[0.14, 0.6], [0.36, 1], [0.6, 1], [0.86, 0.6]]) { const cx = px + L * u, cy = py - R * r; g.fillStyle = negro; g.beginPath(); g.arc(cx, cy, R * r, 0, 6.283); g.fill(); g.beginPath(); g.arc(cx, cy, R * r * 0.85, 0, 6.283); g.stroke(); g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.moveTo(cx + Math.cos(a) * R * r * 0.8, cy + Math.sin(a) * R * r * 0.8); g.lineTo(cx - Math.cos(a) * R * r * 0.8, cy - Math.sin(a) * R * r * 0.8); } g.stroke(); }
    g.beginPath(); g.moveTo(px + L * 0.36, py - R); g.lineTo(px + L * 0.6, py - R); g.stroke();       // la biela
  }

  // --- Sapucaí: los talleres del ferrocarril: el galpón largo de chapa con la claraboya, el frente abierto con las columnas de hierro y
  // las máquinas viejas adentro, y una locomotora a vapor delante, sobre las vías ---
  function sapucaiEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('sapucai', 1.1, 0.9, 1.9, t, anim, kLuz, kNb, T, yAgua, armarSapucai); }
  function armarSapucai(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const chapa = colHito('#7d858c', noche, kNb, T, 0.08, 0.4), chapaO = oscuro(chapa, 0.25), lad = paredHito('#a65a3e', noche, kNb, T), hueco = noche > 0.3 ? luzHito(noche, 0.7) : colHito('#2a2c30', noche, kNb, T, 0.04, 0.2);
    const hierro = colHito('#3a3e44', noche, kNb, T, 0.04, 0.25), maq = colHito('#4a5a50', noche, kNb, T, 0.05, 0.3), vidrio = colHito('#d8e4ea', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.2, 0.25 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.9, x + h * 1.6, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 501, base, 7);
    const a = x - h * 1.25, b = x + h * 0.85, yW = base - h * 0.4, fx = a + h * 0.55;
    // el costado largo de ladrillo con ventanales, y el techo de chapa con la claraboya
    rect(fx, yW, b - fx, base - yW, lad); for (let px = fx + h * 0.06; px < b - h * 0.08; px += h * 0.16) { rect(px, yW + h * 0.06, h * 0.1, h * 0.16, vidrio); rect(px + h * 0.048, yW + h * 0.06, h * 0.004, h * 0.16, hierro); }
    g.fillStyle = chapa; g.beginPath(); g.moveTo(fx - h * 0.02, yW); g.lineTo(fx + h * 0.08, yW - h * 0.22); g.lineTo(b - h * 0.02, yW - h * 0.22); g.lineTo(b + h * 0.04, yW); g.closePath(); g.fill();
    rect(fx + h * 0.08, yW - h * 0.24, b - fx - h * 0.1, h * 0.035, vidrio);
    g.strokeStyle = chapaO; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let px = fx + h * 0.05; px < b; px += h * 0.03) { g.moveTo(px, yW); g.lineTo(px + h * 0.07, yW - h * 0.2); } g.stroke();
    // el frente del galpón: el hastial de chapa, la boca abierta, las columnas y las máquinas adentro
    rect(a, yW, fx - a, base - yW, hueco);
    g.fillStyle = chapaO; g.beginPath(); g.moveTo(a - h * 0.03, yW + h * 0.01); g.lineTo((a + fx) / 2, yW - h * 0.24); g.lineTo(fx + h * 0.03, yW + h * 0.01); g.lineTo(fx, yW + h * 0.04); g.lineTo((a + fx) / 2, yW - h * 0.2); g.lineTo(a, yW + h * 0.04); g.closePath(); g.fill();
    g.fillStyle = vidrio; g.beginPath(); g.moveTo((a + fx) / 2 - h * 0.05, yW - h * 0.12); g.lineTo((a + fx) / 2, yW - h * 0.18); g.lineTo((a + fx) / 2 + h * 0.05, yW - h * 0.12); g.closePath(); g.fill();
    for (const u of [0, 0.33, 0.66, 1]) rect(a + (fx - a) * u - h * 0.015, yW, h * 0.03, base - yW, hierro);
    g.fillStyle = maq; for (const [u, r] of [[0.2, 0.07], [0.5, 0.05], [0.8, 0.08]]) { g.beginPath(); g.arc(a + (fx - a) * u, base - r * h - h * 0.03, r * h, 0, 6.283); g.fill(); g.fillRect(a + (fx - a) * u - h * 0.06, base - h * 0.06, h * 0.12, h * 0.06); }
    // las vías y la locomotora
    rect(x - h * 1.6, base + h * 0.05, h * 3.2, h * 0.008, colHito('#6a6a6a', noche, kNb, T, 0.05, 0.3)); rect(x - h * 1.6, base + h * 0.075, h * 3.2, h * 0.008, colHito('#6a6a6a', noche, kNb, T, 0.05, 0.3));
    locomotoraHito(g, x + h * 0.2, base + h * 0.05, h * 0.62, colHito('#1f2124', noche, kNb, T, 0.03, 0.15), colHito('#b83a2a', noche, kNb, T, 0.05, 0.3), colHito('#9aa0a6', noche, kNb, T, 0.06, 0.35), h);
  }

  // --- Pirayú: la vieja estación del ferrocarril: las dos torres cuadradas con su cornisa de canecillos, la galería de columnas blancas
  // bajo el alero de tejas, las puertas y ventanas en arco color salmón, y la locomotora negra de ruedas rojas sobre las vías ---
  function pirayuEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('pirayu', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarPirayu); }
  function armarPirayu(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const rosa = paredHito('#f2ddd2', noche, kNb, T), salmon = paredHito('#e8a888', noche, kNb, T), blanco = paredHito('#f6f4ee', noche, kNb, T), teja = colHito('#a85a3a', noche, kNb, T), lado = oscuro(rosa, 0.12);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#5a3a30', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.2, 0.26 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.6, x - h * 1.0, px => base - h * (0.6 + 0.08 * Math.sin(px * 0.2)), h, T, 511, base, 8);
    const torre = (tx, tw, top) => { rect(tx - tw / 2, top, tw, base - top, rosa); rect(tx + tw / 2 - h * 0.035, top, h * 0.035, base - top, lado);
      rect(tx - tw / 2 - h * 0.025, top - h * 0.03, tw + h * 0.05, h * 0.03, blanco); g.fillStyle = salmon; for (let px = tx - tw / 2 - h * 0.02; px < tx + tw / 2 + h * 0.02; px += h * 0.03) g.fillRect(px, top - h * 0.005, h * 0.015, h * 0.025);
      g.fillStyle = teja; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.03, top - h * 0.03); g.lineTo(tx - tw * 0.3, top - h * 0.07); g.lineTo(tx + tw * 0.3, top - h * 0.07); g.lineTo(tx + tw / 2 + h * 0.03, top - h * 0.03); g.closePath(); g.fill(); };
    // el cuerpo bajo con la galería
    const a = x - h * 0.85, b = x + h * 0.45, yG = base - h * 0.3;
    rect(a, yG, b - a, base - yG, rosa);
    for (let k = 0; k < 6; k++) { const px = a + h * 0.12 + k * (b - a - h * 0.24) / 5; g.fillStyle = salmon; arcoV(px, base, h * 0.1, h * 0.2); g.fillStyle = vano; arcoV(px, base, h * 0.075, h * 0.18); }
    g.fillStyle = teja; g.beginPath(); g.moveTo(a - h * 0.05, yG + h * 0.04); g.lineTo(a + h * 0.05, yG - h * 0.06); g.lineTo(b, yG - h * 0.06); g.lineTo(b, yG + h * 0.04); g.closePath(); g.fill();
    for (let k = 0; k < 6; k++) { const px = a - h * 0.02 + k * (b - a) / 5.3; rect(px - h * 0.018, yG + h * 0.04, h * 0.036, base - yG - h * 0.04, blanco); rect(px - h * 0.03, yG + h * 0.035, h * 0.06, h * 0.02, blanco); }
    torre(a - h * 0.02, h * 0.26, base - h * 0.55); torre(b + h * 0.12, h * 0.36, base - h * 0.78);
    for (const [tx, top, n] of [[a - h * 0.02, base - h * 0.55, 2], [b + h * 0.12, base - h * 0.78, 3]]) for (let k = 0; k < n; k++) { const px = tx + (k - (n - 1) / 2) * h * 0.1; g.fillStyle = salmon; arcoV(px, top + h * 0.2, h * 0.07, h * 0.14); g.fillStyle = k === 1 || n === 2 ? vano : salmon; arcoV(px, top + h * 0.19, h * 0.045, h * 0.11); }
    // las vías y la locomotora
    rect(x - h * 1.6, base + h * 0.05, h * 3.2, h * 0.008, colHito('#6a6a6a', noche, kNb, T, 0.05, 0.3));
    locomotoraHito(g, x + h * 0.2, base + h * 0.06, h * 0.75, colHito('#1f2124', noche, kNb, T, 0.03, 0.15), colHito('#b83a2a', noche, kNb, T, 0.05, 0.3), colHito('#9aa0a6', noche, kNb, T, 0.06, 0.35), h);
  }

  // --- Acahay: la cumbre del cerro: el banco de madera con ACAHAY en el respaldo, sobre las piedras de la cima, la rama que asoma a la
  // izquierda y, a lo lejos, el cerrito azulado en el llano ---
  function acahayEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('acahay', 1.1, 0.85, 1.8, t, anim, kLuz, kNb, T, yAgua, armarAcahay); }
  function armarAcahay(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const piedra = colHito('#c8b89a', noche, kNb, T, 0.1, 0.45), piedraO = oscuro(piedra, 0.2), madera = colHito('#4a3a2c', noche, kNb, T, 0.05, 0.25), lejos = lejosHito('#6a8aa0', noche, kNb, T, 0.4);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    g.fillStyle = lejos; g.beginPath(); g.moveTo(x - h * 1.6, base - h * 0.02); g.quadraticCurveTo(x - h * 1.25, base - h * 0.16, x - h * 0.9, base - h * 0.02); g.closePath(); g.fill();
    // el montón de piedras de la cima
    const R = semilla(521), rocas = []; for (let k = 0; k < 34; k++) { const u = R() * 2 - 1, px = x + h * 0.85 * u, top = base - h * (0.38 * (1 - u * u) + 0.02); rocas.push([px, top + R() * (base - top), h * (0.05 + R() * 0.06)]); }
    rocas.sort((p, q) => p[1] - q[1]);
    for (const [px, py, r] of rocas) { g.fillStyle = piedraO; g.beginPath(); g.ellipse(px + r * 0.1, py + r * 0.1, r, r * 0.7, 0, 0, 6.283); g.fill(); g.fillStyle = piedra; g.beginPath(); g.ellipse(px, py, r * 0.92, r * 0.62, 0, 0, 6.283); g.fill(); }
    // el banco con el letrero
    const bx = x + h * 0.05, yb = base - h * 0.36, bw = h * 0.85;
    rect(bx - bw / 2, yb - h * 0.05, bw, h * 0.03, madera);
    for (const s of [-1, 1]) { g.strokeStyle = madera; g.lineWidth = Math.max(0.7, h * 0.022); g.lineCap = 'butt'; g.beginPath(); g.moveTo(bx + s * bw * 0.42, yb + h * 0.06); g.lineTo(bx + s * bw * 0.4, yb - h * 0.05); g.lineTo(bx + s * bw * 0.44, yb - h * 0.34); g.moveTo(bx + s * bw * 0.4, yb - h * 0.04); g.lineTo(bx + s * bw * 0.36, yb + h * 0.06); g.stroke(); }
    rect(bx - bw * 0.48, yb - h * 0.36, bw * 0.96, h * 0.04, madera); rect(bx - bw * 0.45, yb - h * 0.33, bw * 0.9, h * 0.15, mezcla(madera, T[1], 0.05));
    textoHito(g, 'ACAHAY', bx, yb - h * 0.255, bw * 0.78, h * 0.12, colHito('#eeeae0', noche, kNb, T, 0.05, 0.3), 700);
    rect(bx - bw * 0.45, yb - h * 0.19, bw * 0.9, h * 0.02, madera);
    // la rama que asoma
    g.strokeStyle = colHito('#3a3028', noche, kNb, T, 0.05, 0.25); g.lineWidth = Math.max(0.7, h * 0.02); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - h * 1.6, base - h * 0.75); g.quadraticCurveTo(x - h * 1.2, base - h * 0.72, x - h * 0.95, base - h * 0.62); g.stroke();
    copasPerfil(g, x - h * 1.6, x - h * 0.95, px => base - h * (0.82 - 0.2 * (px - x + h * 1.6) / h), h, T, 522, base - h * 0.5, 3);
  }

  // --- Ybytymí: los dos cerros de cima chata, cubiertos de monte con lapachos rosados y los paredones de piedra arriba, y la ruta que
  // pasa entre los dos ---
  function ybytymiEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('ybytymi', 1.1, 0.8, 2.0, t, anim, kLuz, kNb, T, yAgua, armarYbytymi); }
  function armarYbytymi(g, x, base, h, noche, kNb, T, yAgua) {
    const monte = oscuro(T[1], 0.18), monteC = oscuro(T[1], 0.06), roca = colHito('#b8a088', noche, kNb, T, 0.12, 0.5), ruta = colHito('#6a6a6a', noche, kNb, T, 0.06, 0.35), flor = colHito('#e58cc4', noche, kNb, T, 0.12, 0.55);
    lomaHito(g, x, base, h * 1.8, h, yAgua, oscuro(T[1], 0.04));
    const cerro = (a, b, top, n) => {
      const w = b - a; g.fillStyle = monte; g.beginPath(); g.moveTo(a - w * 0.25, base + h * 0.02); g.quadraticCurveTo(a + w * 0.05, base - h * 0.3, a + w * 0.2, top + h * 0.06); g.lineTo(a + w * 0.28, top); g.lineTo(b - w * 0.25, top + h * 0.01); g.lineTo(b - w * 0.14, top + h * 0.08); g.quadraticCurveTo(b + w * 0.05, base - h * 0.3, b + w * 0.25, base + h * 0.02); g.closePath(); g.fill();
      g.fillStyle = roca; g.beginPath(); g.moveTo(b - w * 0.42, top + h * 0.01); g.lineTo(b - w * 0.25, top + h * 0.01); g.lineTo(b - w * 0.14, top + h * 0.08); g.lineTo(b - w * 0.2, top + h * 0.16); g.lineTo(b - w * 0.36, top + h * 0.1); g.closePath(); g.fill();
      const R = semilla(n); g.fillStyle = monteC; g.beginPath(); for (let k = 0; k < 60; k++) { const u = R(), px = a - w * 0.15 + (w * 1.3) * u, lim = top + h * 0.05 + Math.abs(u - 0.5) * 2 * (base - top) * 0.85, py = lim + R() * (base - lim), r = h * (0.02 + R() * 0.02); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); } g.fill();
      g.fillStyle = flor; g.beginPath(); for (let k = 0; k < 12; k++) { const u = R(), px = a + w * u, lim = top + h * 0.12 + Math.abs(u - 0.5) * 2 * (base - top) * 0.7, py = lim + R() * (base - lim) * 0.6, r = h * 0.015; g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); } g.fill(); };
    cerro(x - h * 1.15, x - h * 0.15, base - h * 0.62, 531); cerro(x + h * 0.25, x + h * 1.3, base - h * 0.7, 532);
    // la ruta que viene derecho y dobla entre los cerros
    g.fillStyle = ruta; g.beginPath(); g.moveTo(x - h * 0.06, base + h * 0.12); g.lineTo(x + h * 0.06, base + h * 0.12); g.quadraticCurveTo(x + h * 0.04, base - h * 0.02, x + h * 0.25, base - h * 0.06); g.lineTo(x + h * 0.22, base - h * 0.075); g.quadraticCurveTo(x, base - h * 0.03, x - h * 0.06, base + h * 0.12); g.closePath(); g.fill();
    g.strokeStyle = colHito('#f0f0e8', noche, kNb, T, 0.05, 0.3); g.lineWidth = Math.max(0.3, h * 0.004); g.setLineDash([h * 0.015, h * 0.015]); g.beginPath(); g.moveTo(x, base + h * 0.12); g.quadraticCurveTo(x + h * 0.02, base - h * 0.02, x + h * 0.235, base - h * 0.068); g.stroke(); g.setLineDash([]);
  }

  // --- La Colmena: el letrero de la entrada: las letras blancas LA COLMENA sobre el panal de celdas amarillas y oscuras, «Cuna de la
  // Inmigración Japonesa» y «Capital de la Fruta y la Miel», las linternas japonesas de piedra y los mástiles con sus banderas ---
  function laColmenaEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('lacolmena', 1.1, 1.0, 1.8, t, anim, kLuz, kNb, T, yAgua, armarLaColmena, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x + h * 0.82, base - h * 0.88, h * 0.22, h * 0.14, t2, anim2, noche, kNb2, 0.7));
  }
  function armarLaColmena(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = colHito('#fafaf6', noche, kNb, T, 0.04, noche > 0.3 ? 0.1 : 0.25), miel = colHito('#e8b84a', noche, kNb, T, 0.06, 0.35), cera = colHito('#c89a40', noche, kNb, T, 0.06, 0.35), oscura = colHito('#3a3430', noche, kNb, T, 0.04, 0.2), piedra = colHito('#9a9a96', noche, kNb, T, 0.08, 0.4), metal = colHito('#d0d0cc', noche, kNb, T);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 1.2, 0.3 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.5, x + h * 1.5, px => base - h * (0.75 + 0.1 * Math.sin(px * 0.13)), h, T, 541, base - h * 0.1, 8);
    // el panal
    const r = h * 0.045, hx = r * Math.sqrt(3);
    for (let fila = 0; fila < 6; fila++) for (let k = 0; k < 9; k++) { const px = x - h * 0.75 + k * hx + (fila % 2) * hx / 2, py = base - h * 0.15 - fila * r * 1.5; if (px > x + h * 0.05 - fila * h * 0.05) continue; g.fillStyle = ((k * 7 + fila * 3) % 5 < 2) ? oscura : (k + fila) % 2 ? miel : cera; g.beginPath(); for (let j = 0; j < 6; j++) { const a = Math.PI / 6 + j * Math.PI / 3; g.lineTo(px + Math.cos(a) * r * 0.92, py + Math.sin(a) * r * 0.92); } g.closePath(); g.fill(); }
    // la base blanca, el letrero de abajo y las letras grandes
    rect(x - h * 0.95, base - h * 0.08, h * 1.9, h * 0.08, blanco); rect(x - h * 0.95, base - h * 0.01, h * 1.9, h * 0.01, piedra);
    textoHito(g, 'Capital de la Fruta y la Miel', x - h * 0.15, base - h * 0.13, h * 1.3, h * 0.07, blanco, 700);
    textoHito(g, 'La Colmena', x, base - h * 0.36, h * 1.7, h * 0.26, blanco, 800);
    textoHito(g, 'Cuna de la Inmigración Japonesa', x + h * 0.25, base - h * 0.2, h * 0.95, h * 0.05, blanco, 600);
    // las linternas japonesas de piedra
    for (const px of [x - h * 1.1, x + h * 1.1]) { rect(px - h * 0.02, base - h * 0.18, h * 0.04, h * 0.18, piedra); rect(px - h * 0.05, base - h * 0.23, h * 0.1, h * 0.06, piedra); g.fillStyle = noche > 0.3 ? luzHito(noche) : oscuro(piedra, 0.3); g.fillRect(px - h * 0.025, base - h * 0.215, h * 0.05, h * 0.035);
      g.fillStyle = piedra; g.beginPath(); g.moveTo(px - h * 0.08, base - h * 0.23); g.lineTo(px, base - h * 0.29); g.lineTo(px + h * 0.08, base - h * 0.23); g.closePath(); g.fill(); }
    // los mástiles: la bandera violeta y blanca quieta, la paraguaya flamea aparte
    for (const px of [x + h * 0.55, x + h * 0.82]) rect(px - h * 0.006, base - h * 0.9, h * 0.012, h * 0.82, metal);
    for (const [c, k] of [['#7a5ac8', 0], ['#f4f4f4', 1]]) { g.fillStyle = colHito(c, noche, kNb, T, 0.06, 0.35); g.beginPath(); g.moveTo(x + h * 0.556, base - h * (0.86 - k * 0.07)); g.lineTo(x + h * 0.74, base - h * (0.84 - k * 0.07)); g.lineTo(x + h * 0.74, base - h * (0.77 - k * 0.07)); g.lineTo(x + h * 0.556, base - h * (0.79 - k * 0.07)); g.closePath(); g.fill(); }
  }

  // --- Yataity: la entrada de la ciudad: las letras grandes CHE ♥ YATAITY sobre la base verde y amarilla, y el portal de pilares de
  // ladrillo con el letrero verde YATAITY CUNA DEL AO PO'I ---
  function yataityEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('yataity', 1.1, 0.85, 1.8, t, anim, kLuz, kNb, T, yAgua, armarYataity); }
  function armarYataity(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = colHito('#fafaf6', noche, kNb, T, 0.04, noche > 0.3 ? 0.1 : 0.25), verde = colHito('#2f8a3a', noche, kNb, T, 0.06, 0.35), amarillo = colHito('#f0c020', noche, kNb, T, 0.06, 0.35), lad = paredHito('#b8583a', noche, kNb, T), rojo = colHito('#e0302a', noche, kNb, T, 0.05, 0.25);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 1.2, 0.3 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.5, x + h * 1.5, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.15)), h, T, 551, base - h * 0.1, 7);
    // la base de colores y las letras
    const a = x - h * 1.2, b = x + h * 0.4;
    rect(a, base - h * 0.06, (b - a) * 0.6, h * 0.025, verde); rect(a + (b - a) * 0.6, base - h * 0.06, (b - a) * 0.4, h * 0.025, amarillo);
    for (const u of [0, 0.3, 0.6, 0.8, 1]) rect(a + (b - a) * u - h * 0.01, base - h * 0.06, h * 0.02, h * 0.06, u < 0.6 ? verde : amarillo);
    textoHito(g, 'CHE', a + h * 0.22, base - h * 0.17, h * 0.4, h * 0.2, blanco, 800);
    { const cx = a + h * 0.58, cy = base - h * 0.2, s = h * 0.09; g.fillStyle = rojo; g.beginPath(); g.moveTo(cx, cy + s); g.bezierCurveTo(cx - s * 1.6, cy - s * 0.2, cx - s * 0.6, cy - s * 1.4, cx, cy - s * 0.5); g.bezierCurveTo(cx + s * 0.6, cy - s * 1.4, cx + s * 1.6, cy - s * 0.2, cx, cy + s); g.fill(); }
    textoHito(g, 'YATAITY', a + h * 1.15, base - h * 0.17, h * 0.85, h * 0.2, blanco, 800);
    // el portal: los dos pilares de ladrillo y el letrero verde
    const p1 = x + h * 0.6, p2 = x + h * 1.25, yP = base - h * 0.55;
    for (const px of [p1, p2]) { rect(px - h * 0.05, yP, h * 0.1, base - yP, lad); g.fillStyle = oscuro(lad, 0.15); for (let yy = yP + h * 0.03; yy < base; yy += h * 0.03) g.fillRect(px - h * 0.05, yy, h * 0.1, Math.max(0.3, h * 0.003)); }
    rect(p1 - h * 0.08, yP - h * 0.12, p2 - p1 + h * 0.16, h * 0.12, verde); rect(p1 - h * 0.08, yP - h * 0.12, p2 - p1 + h * 0.16, h * 0.01, blanco);
    textoHito(g, 'YATAITY', (p1 + p2) / 2, yP - h * 0.085, (p2 - p1) * 0.85, h * 0.045, amarillo, 800);
    textoHito(g, "CUNA DEL AO PO'I", (p1 + p2) / 2, yP - h * 0.035, (p2 - p1) * 0.9, h * 0.035, amarillo, 700);
    rect(p1 + h * 0.05, base - h * 0.01, p2 - p1 - h * 0.1, h * 0.02, colHito('#7a7a76', noche, kNb, T, 0.06, 0.35));
  }

  // --- Itapé: la capillita azul sobre el pedestal de piedra, a orillas del río: el techo gris a dos aguas, el frente con la reja blanca
  // en arco, la escalinata naranja con la baranda y la cruz arriba; el río a la izquierda y los árboles ---
  function itapeEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('itape', 1.1, 1.0, 1.8, t, anim, kLuz, kNb, T, yAgua, armarItape); }
  function armarItape(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const azul = paredHito('#2a4a9a', noche, kNb, T), techo = colHito('#8a9098', noche, kNb, T, 0.08, 0.4), blanco = paredHito('#f6f4ee', noche, kNb, T), piedra = paredHito('#a8906a', noche, kNb, T), naranja = colHito('#d8783a', noche, kNb, T, 0.08, 0.4);
    const cx = x + h * 0.15, yB = base - h * 0.3, yC = yB - h * 0.32;
    if (noche > 0.05) halo(g, cx, yB - h * 0.15, h * 0.9, 0.3 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.7, x + h * 1.5, px => base - h * (0.6 + 0.1 * Math.sin(px * 0.2)), h, T, 561, base, 8);
    copasPerfil(g, x - h * 1.5, x - h * 0.9, px => base - h * (0.4 + 0.06 * Math.sin(px * 0.2)), h, T, 562, base, 6);
    // el pedestal de piedra con la puerta de abajo
    rect(cx - h * 0.2, yB, h * 0.4, base - yB, piedra); g.fillStyle = oscuro(piedra, 0.15); const R = semilla(563); for (let k = 0; k < 30; k++) g.fillRect(cx - h * 0.2 + R() * h * 0.38, yB + R() * (base - yB - h * 0.02), h * 0.04, Math.max(0.3, h * 0.004));
    g.fillStyle = noche > 0.3 ? luzHito(noche) : colHito('#2a2420', noche, kNb, T, 0.04, 0.2); arcoV(cx + h * 0.08, base, h * 0.08, h * 0.15);
    // la capilla azul con la reja en arco y el techo gris
    rect(cx - h * 0.17, yC, h * 0.34, yB - yC, azul);
    g.fillStyle = blanco; arcoV(cx, yB, h * 0.2, h * 0.27); g.fillStyle = noche > 0.3 ? luzHito(noche) : colHito('#3a3440', noche, kNb, T, 0.04, 0.25); arcoV(cx, yB, h * 0.16, h * 0.24);
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let px = cx - h * 0.07; px <= cx + h * 0.07; px += h * 0.03) { g.moveTo(px, yB); g.lineTo(px, yB - h * 0.2); } g.stroke();
    g.fillStyle = blanco; g.beginPath(); g.moveTo(cx - h * 0.2, yC + h * 0.02); g.lineTo(cx, yC - h * 0.16); g.lineTo(cx + h * 0.2, yC + h * 0.02); g.lineTo(cx + h * 0.2, yC + h * 0.04); g.lineTo(cx, yC - h * 0.13); g.lineTo(cx - h * 0.2, yC + h * 0.04); g.closePath(); g.fill();
    g.fillStyle = techo; g.beginPath(); g.moveTo(cx + h * 0.02, yC - h * 0.16); g.lineTo(cx + h * 0.32, yC - h * 0.13); g.lineTo(cx + h * 0.36, yC + h * 0.04); g.lineTo(cx + h * 0.2, yC + h * 0.03); g.closePath(); g.fill();
    g.fillStyle = oscuro(azul, 0.2); g.fillRect(cx + h * 0.17, yC + h * 0.03, h * 0.18, yB - yC - h * 0.03);
    cruz(cx, yC - h * 0.16, yC - h * 0.23, h * 0.02, colHito('#d8d8d8', noche, kNb, T, 0.05, 0.3));
    // la escalinata naranja con su baranda
    g.fillStyle = naranja; g.beginPath(); g.moveTo(cx - h * 0.18, yB); g.lineTo(cx - h * 0.55, base); g.lineTo(cx - h * 0.35, base); g.lineTo(cx - h * 0.05, yB); g.closePath(); g.fill();
    g.strokeStyle = oscuro(naranja, 0.2); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 1; k < 9; k++) { const u = k / 9; g.moveTo(cx - h * 0.18 - h * 0.37 * u, yB + (base - yB) * u); g.lineTo(cx - h * 0.05 - h * 0.3 * u, yB + (base - yB) * u); } g.stroke();
    g.strokeStyle = colHito('#c8ccd0', noche, kNb, T, 0.05, 0.3); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(cx - h * 0.18, yB - h * 0.08); g.lineTo(cx - h * 0.55, base - h * 0.08); g.moveTo(cx - h * 0.05, yB - h * 0.08); g.lineTo(cx - h * 0.35, base - h * 0.08); for (let k = 0; k <= 4; k++) { const u = k / 4; g.moveTo(cx - h * 0.18 - h * 0.37 * u, yB + (base - yB) * u); g.lineTo(cx - h * 0.18 - h * 0.37 * u, yB + (base - yB) * u - h * 0.08); } g.stroke();
  }

  // --- Colonia Independencia: la iglesia de piedra: la torre de piedra con el campanario abierto de pilares de madera y el techo de chapa
  // en punta, la nave de piedra con techo de tejas, el ala roja y blanca de la derecha y los banderines de la fiesta ---
  function independenciaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('independencia', 1.1, 1.05, 1.8, t, anim, kLuz, kNb, T, yAgua, armarIndependencia); }
  function armarIndependencia(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const piedra = paredHito('#8a7a68', noche, kNb, T), piedraC = claro(piedra, 0.12), teja = colHito('#b05a3a', noche, kNb, T), madera = colHito('#6a5038', noche, kNb, T, 0.06, 0.3), chapa = colHito('#c8ccd0', noche, kNb, T, 0.08, 0.4);
    const rojo = paredHito('#c84a3a', noche, kNb, T), blanco = paredHito('#f4f2ec', noche, kNb, T), vano = noche > 0.3 ? luzHito(noche) : colHito('#2a2420', noche, kNb, T, 0.04, 0.2);
    const cx = x - h * 0.05, tw = h * 0.24, yT = base - h * 0.62;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 1.1, 0.26 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.9, x + h * 1.5, px => base - h * (0.55 + 0.08 * Math.sin(px * 0.2)), h, T, 571, base, 7);
    const piedras = (a, y1, w, hh, n) => { const R = semilla(n); g.fillStyle = piedraC; for (let k = 0; k < w * hh / (h * h) * 300; k++) g.fillRect(a + R() * w, y1 + R() * hh, h * (0.03 + R() * 0.03), h * 0.018); };
    // la nave de la izquierda y el ala roja de la derecha
    rect(cx - h * 0.8, base - h * 0.3, h * 0.68, h * 0.3, piedra); piedras(cx - h * 0.8, base - h * 0.3, h * 0.66, h * 0.28, 572);
    g.fillStyle = teja; g.beginPath(); g.moveTo(cx - h * 0.85, base - h * 0.3); g.lineTo(cx - h * 0.7, base - h * 0.42); g.lineTo(cx - h * 0.12, base - h * 0.42); g.lineTo(cx - h * 0.12, base - h * 0.3); g.closePath(); g.fill();
    rect(cx - h * 0.62, base - h * 0.22, h * 0.08, h * 0.1, blanco); rect(cx - h * 0.6, base - h * 0.2, h * 0.04, h * 0.06, vano); rect(cx - h * 0.35, base - h * 0.24, h * 0.1, h * 0.24, blanco); rect(cx - h * 0.33, base - h * 0.22, h * 0.06, h * 0.22, vano);
    rect(cx + h * 0.12, base - h * 0.28, h * 0.75, h * 0.28, blanco); rect(cx + h * 0.12, base - h * 0.28, h * 0.75, h * 0.12, rojo);
    g.fillStyle = teja; g.beginPath(); g.moveTo(cx + h * 0.12, base - h * 0.28); g.lineTo(cx + h * 0.12, base - h * 0.38); g.lineTo(cx + h * 0.8, base - h * 0.38); g.lineTo(cx + h * 0.92, base - h * 0.28); g.closePath(); g.fill();
    for (const px of [cx + h * 0.3, cx + h * 0.5, cx + h * 0.7]) rect(px - h * 0.04, base - h * 0.2, h * 0.08, h * 0.2, vano);
    // la torre de piedra, la entrada en arco, el campanario de madera y el techo de chapa
    rect(cx - tw / 2, yT, tw, base - yT, piedra); piedras(cx - tw / 2, yT, tw - h * 0.03, base - yT, 573); rect(cx + tw / 2 - h * 0.035, yT, h * 0.035, base - yT, oscuro(piedra, 0.15));
    g.fillStyle = vano; arcoV(cx, base, h * 0.1, h * 0.18);
    rect(cx - tw / 2 - h * 0.02, yT - h * 0.02, tw + h * 0.04, h * 0.025, madera);
    for (const u of [0, 0.5, 1]) rect(cx - tw / 2 + tw * u - h * 0.012 - (u - 0.5) * h * 0.02, yT - h * 0.17, h * 0.024, h * 0.16, madera);
    rect(cx - tw / 2, yT - h * 0.06, tw, h * 0.012, madera);
    g.fillStyle = chapa; g.beginPath(); g.moveTo(cx - tw / 2 - h * 0.04, yT - h * 0.16); g.lineTo(cx, yT - h * 0.34); g.lineTo(cx + tw / 2 + h * 0.04, yT - h * 0.16); g.closePath(); g.fill();
    g.fillStyle = oscuro(chapa, 0.2); g.beginPath(); g.moveTo(cx, yT - h * 0.34); g.lineTo(cx + tw / 2 + h * 0.04, yT - h * 0.16); g.lineTo(cx + h * 0.02, yT - h * 0.16); g.closePath(); g.fill();
    rect(cx - h * 0.003, yT - h * 0.4, h * 0.006, h * 0.06, madera);
    // los banderines
    banderinesHito(g, cx - h * 0.9, base - h * 0.55, cx, yT - h * 0.12, h * 0.05, h, noche, kNb, T, 1);
    banderinesHito(g, cx, yT - h * 0.12, cx + h * 0.95, base - h * 0.5, h * 0.06, h, noche, kNb, T, 4);
  }

  // --- Iturbe: la vieja estación del ferrocarril: la casa larga de paredes amarillas y zócalo morado, el gran techo de tejas con el
  // alero de chapa sobre los horcones con ménsulas, las ventanas y la puerta oscuras, el andén y el cerco blanco ---
  function iturbeEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('iturbe', 1.1, 0.8, 1.9, t, anim, kLuz, kNb, T, yAgua, armarIturbe); }
  function armarIturbe(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const ama = paredHito('#ecd27a', noche, kNb, T), morado = paredHito('#9a6a7a', noche, kNb, T), teja = colHito('#8a4a30', noche, kNb, T), chapa = colHito('#b8704a', noche, kNb, T, 0.08, 0.4), madera = colHito('#5a4030', noche, kNb, T, 0.06, 0.3);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#2a2228', noche, kNb, T, 0.04, 0.2), blanco = paredHito('#f4f2ec', noche, kNb, T), anden = colHito('#c8a888', noche, kNb, T, 0.1, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.2, 0.26 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.6, x - h * 1.05, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 581, base, 6);
    copasPerfil(g, x + h * 1.0, x + h * 1.6, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 582, base, 6);
    const a = x - h * 0.85, b = x + h * 0.85, yW = base - h * 0.3;
    rect(a - h * 0.1, base - h * 0.02, b - a + h * 0.2, h * 0.04, anden);
    rect(a, yW, b - a, base - yW, ama); rect(a, base - h * 0.11, b - a, h * 0.09, morado);
    for (const u of [0.1, 0.22, 0.34, 0.66, 0.78]) rect(a + (b - a) * u - h * 0.04, base - h * 0.24, h * 0.08, h * 0.15, vano);
    rect(a + (b - a) * 0.5 - h * 0.09, base - h * 0.24, h * 0.18, h * 0.22, vano); rect(a + (b - a) * 0.9 - h * 0.04, base - h * 0.22, h * 0.08, h * 0.2, vano);
    // el techo de tejas y el alero de chapa sobre los horcones
    g.fillStyle = teja; g.beginPath(); g.moveTo(a - h * 0.05, yW - h * 0.02); g.lineTo(a + h * 0.12, yW - h * 0.2); g.lineTo(b - h * 0.12, yW - h * 0.2); g.lineTo(b + h * 0.05, yW - h * 0.02); g.closePath(); g.fill();
    g.strokeStyle = oscuro(teja, 0.2); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let px = a + h * 0.02; px < b; px += h * 0.025) { g.moveTo(px, yW - h * 0.02); g.lineTo(px + (x - px) * 0.08, yW - h * 0.19); } g.stroke();
    rect(a - h * 0.1, yW - h * 0.03, b - a + h * 0.2, h * 0.04, chapa); g.fillStyle = oscuro(chapa, 0.2); for (let px = a - h * 0.1; px < b + h * 0.1; px += h * 0.02) g.fillRect(px, yW - h * 0.03, Math.max(0.3, h * 0.004), h * 0.04);
    for (let k = 0; k <= 7; k++) { const px = a - h * 0.06 + k * (b - a + h * 0.12) / 7; rect(px - h * 0.014, yW + h * 0.01, h * 0.028, base - yW - h * 0.01, madera); g.strokeStyle = madera; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); g.moveTo(px - h * 0.05, yW + h * 0.01); g.lineTo(px, yW + h * 0.06); g.lineTo(px + h * 0.05, yW + h * 0.01); g.stroke(); }
    // el cerco blanco y los troncos de la vereda
    for (const [c1, c2] of [[x - h * 1.5, a - h * 0.12], [b + h * 0.12, x + h * 1.5]]) { g.strokeStyle = blanco; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(c1, base - h * 0.08); g.lineTo(c2, base - h * 0.08); g.moveTo(c1, base - h * 0.04); g.lineTo(c2, base - h * 0.04); for (let px = c1; px <= c2; px += h * 0.08) { g.moveTo(px, base); g.lineTo(px, base - h * 0.1); } g.stroke(); }
    for (let k = 0; k < 5; k++) rect(a + h * 0.3 + k * h * 0.06, base + h * 0.03, h * 0.035, h * 0.04, colHito('#c8b8a0', noche, kNb, T, 0.08, 0.4));
  }

  // --- Arroyos y Esteros: el estero quieto que espeja el cielo: la orilla de pajonales y el monte bajo, los camalotes flotando y una
  // canoa de pescador ---
  function arroyosEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('arroyos', 1.1, 0.6, 2.0, t, anim, kLuz, kNb, T, yAgua, armarArroyos); }
  function armarArroyos(g, x, base, h, noche, kNb, T, yAgua) {
    const pasto = colHito('#7ab04a', noche, kNb, T, 0.12, 0.55), pastoO = oscuro(pasto, 0.2), camalote = colHito('#4a8a3a', noche, kNb, T, 0.1, 0.5), flor = colHito('#b89ae0', noche, kNb, T, 0.1, 0.5);
    const agua = colHito('#5a8aa8', noche, kNb, T, 0.1, 0.45), brillo = claro(agua, 0.25);
    lomaHito(g, x, base, h * 1.9, h, yAgua, oscuro(T[1], 0.04));
    copasPerfil(g, x - h * 2.0, x + h * 2.0, px => base - h * (0.38 + 0.1 * Math.sin(px * 0.11) + 0.05 * Math.sin(px * 0.31)), h, T, 591, base, 6);
    const R = semilla(592); g.lineWidth = Math.max(0.4, h * 0.006);
    // el pajonal del fondo, alto y despeinado
    for (const [col, n, al] of [[pastoO, 120, 0.22], [pasto, 140, 0.16]]) { g.strokeStyle = col; g.beginPath(); for (let k = 0; k < n; k++) { const px = x + h * (R() * 3.6 - 1.8), py = base - h * 0.02 + R() * h * 0.05, a = h * al * (0.6 + R()); g.moveTo(px, py); g.lineTo(px + (R() - 0.5) * h * 0.05, py - a); } g.stroke(); }
    // el espejo del estero, con sus reflejos
    g.fillStyle = agua; g.beginPath(); g.ellipse(x, base + h * 0.1, h * 1.75, h * 0.1, 0, 0, 6.283); g.fill();
    g.strokeStyle = brillo; g.lineWidth = Math.max(0.4, h * 0.005); g.beginPath(); for (let k = 0; k < 10; k++) { const px = x + h * (R() * 2.6 - 1.3), py = base + h * (0.06 + R() * 0.08); g.moveTo(px, py); g.lineTo(px + h * (0.06 + R() * 0.08), py); } g.stroke();
    // los camalotes flotando y sus flores lilas
    for (let k = 0; k < 16; k++) { const u = R() * 2 - 1, px = x + h * 1.55 * u, py = base + h * (0.05 + R() * 0.1) * (1 - u * u * 0.5), r = h * (0.03 + R() * 0.03); g.fillStyle = camalote; g.beginPath(); g.ellipse(px, py, r * 1.6, r * 0.5, 0, 0, 6.283); g.fill(); if (R() > 0.45) { g.fillStyle = flor; g.beginPath(); g.arc(px + r * 0.3, py - r * 0.45, r * 0.28, 0, 6.283); g.fill(); } }
    // matas de pasto en la orilla de adelante
    g.strokeStyle = pasto; g.beginPath(); for (let k = 0; k < 70; k++) { const u = R() * 2 - 1, px = x + h * 1.8 * u, py = base + h * 0.2 - h * 0.02 * R(), a = h * 0.08 * (0.6 + R()); g.moveTo(px, py); g.lineTo(px + (R() - 0.5) * h * 0.04, py - a); } g.stroke();
    canoaHito(g, x + h * 0.35, base + h * 0.12, h * 0.5, colHito('#8a6a48', noche, kNb, T, 0.08, 0.4), colHito('#5a4430', noche, kNb, T, 0.06, 0.3), colHito('#5a4430', noche, kNb, T, 0.06, 0.3), h);
  }

  // --- Isla Pucú: la parroquia Virgen del Rosario: el frente gris con el remate de tres lomos, el portal en arco con las puertas de madera,
  // las ventanas, el letrero y el campanario con sus vanos y el techo de tejas con la cruz; la palmera a la derecha ---
  function islaPucuEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('islapucu', 1.1, 1.0, 1.8, t, anim, kLuz, kNb, T, yAgua, armarIslaPucu); }
  function armarIslaPucu(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const gris = paredHito('#c8ccd0', noche, kNb, T), grisO = oscuro(gris, 0.15), teja = colHito('#9a4a30', noche, kNb, T), madera = noche > 0.3 ? luzHito(noche, 0.85) : colHito('#7a5038', noche, kNb, T, 0.06, 0.3), vano = noche > 0.3 ? luzHito(noche) : colHito('#3a3a40', noche, kNb, T, 0.04, 0.25);
    const cx = x - h * 0.1, fw = h * 0.8, x1 = cx - fw / 2, x2 = cx + fw / 2, yF = base - h * 0.45;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 1.1, 0.26 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.5, x - h * 0.75, px => base - h * (0.4 + 0.06 * Math.sin(px * 0.2)), h, T, 601, base, 6);
    rect(x1, yF, fw, base - yF, gris);
    for (const [u, r] of [[0.17, 0.09], [0.5, 0.13], [0.83, 0.09]]) { g.fillStyle = gris; g.beginPath(); g.arc(x1 + fw * u, yF, h * r, Math.PI, 0); g.fill(); }
    for (const u of [0, 0.33, 0.67, 1]) rect(x1 + fw * u - h * 0.02, yF, h * 0.04, base - yF, grisO);
    rect(x1 - h * 0.01, base - h * 0.3, fw + h * 0.02, h * 0.02, grisO);
    g.fillStyle = grisO; arcoV(cx, base, h * 0.2, h * 0.3); g.fillStyle = madera; arcoV(cx, base, h * 0.16, h * 0.26);
    for (const u of [0.17, 0.83]) { g.fillStyle = vano; arcoV(x1 + fw * u, base - h * 0.08, h * 0.08, h * 0.14); g.fillStyle = grisO; arcoV(x1 + fw * u, yF + h * 0.08, h * 0.05, h * 0.06); }
    textoHito(g, 'PARROQUIA', cx, yF - h * 0.06, h * 0.18, h * 0.03, colHito('#3a3a3e', noche, kNb, T, 0.04, 0.2), 700);
    textoHito(g, 'VIRGEN DEL ROSARIO', cx, yF - h * 0.025, h * 0.22, h * 0.025, colHito('#3a3a3e', noche, kNb, T, 0.04, 0.2), 700);
    // el campanario
    const tx = x2 + h * 0.08, tw = h * 0.2, yT = base - h * 0.85;
    rect(tx - tw / 2, yT, tw, base - yT, gris); rect(tx + tw / 2 - h * 0.035, yT, h * 0.035, base - yT, grisO);
    for (const yy of [base - h * 0.45, yT + h * 0.14]) rect(tx - tw / 2 - h * 0.01, yy, tw + h * 0.02, h * 0.02, grisO);
    g.fillStyle = vano; arcoV(tx, yT + h * 0.12, h * 0.08, h * 0.1); arcoV(tx, base - h * 0.5, h * 0.05, h * 0.08); arcoV(tx, base - h * 0.25, h * 0.05, h * 0.08);
    g.fillStyle = teja; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.03, yT); g.lineTo(tx - tw * 0.2, yT - h * 0.06); g.lineTo(tx + tw * 0.2, yT - h * 0.06); g.lineTo(tx + tw / 2 + h * 0.03, yT); g.closePath(); g.fill();
    cruz(tx, yT - h * 0.06, yT - h * 0.16, h * 0.025, colHito('#f0f0ec', noche, kNb, T, 0.05, 0.3));
    palmeraHito(g, x2 + h * 0.45, base + h * 0.02, h * 0.45, colHito('#3f7a33', noche, kNb, T, 0.1, 0.5));
  }

  // --- Caapucú: la iglesia con el gran retablo: el templo de tejas sobre horcones, abierto al frente, y adentro, contra la pared verde, el
  // retablo blanco y dorado con sus columnas, los nichos de los santos y la Virgen en el centro ---
  function caapucuEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('caapucu', 1.1, 1.0, 1.8, t, anim, kLuz, kNb, T, yAgua, armarCaapucu); }
  function armarCaapucu(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const pared = paredHito('#7aa88a', noche, kNb, T), retablo = paredHito('#f2ecd8', noche, kNb, T), oro = noche > 0.3 ? '#ffe0a0' : colHito('#d8a83a', noche, kNb, T, 0.04, 0.2), teja = colHito('#a85a3a', noche, kNb, T), madera = colHito('#4a3428', noche, kNb, T, 0.05, 0.25);
    const blanco = paredHito('#f4f2ec', noche, kNb, T), santo = colHito('#8a5a4a', noche, kNb, T, 0.05, 0.3), manto = colHito('#3a5aa0', noche, kNb, T, 0.05, 0.3);
    const cx = x, a = cx - h * 0.75, b = cx + h * 0.75, yE = base - h * 0.55, yR = base - h * 0.85;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 1.0, 0.35 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.6, x - h * 0.95, px => base - h * (0.55 + 0.08 * Math.sin(px * 0.2)), h, T, 611, base, 7);
    copasPerfil(g, x + h * 0.95, x + h * 1.6, px => base - h * (0.55 + 0.08 * Math.sin(px * 0.2)), h, T, 612, base, 7);
    // la pared del fondo y el retablo
    rect(a + h * 0.1, yE, b - a - h * 0.2, base - yE, pared);
    const rw = h * 0.85, r1 = cx - rw / 2, top = yE + h * 0.02;
    rect(r1, top + h * 0.06, rw, base - top - h * 0.06, retablo); g.fillStyle = retablo; g.beginPath(); g.arc(cx, top + h * 0.08, rw * 0.28, Math.PI, 0); g.fill();
    for (const yy of [top + h * 0.2, top + h * 0.36]) rect(r1, yy, rw, h * 0.02, oro);
    for (let k = 0; k <= 6; k++) { const px = r1 + h * 0.03 + k * (rw - h * 0.06) / 6; rect(px - h * 0.012, top + h * 0.08, h * 0.024, base - top - h * 0.12, oro); }
    for (let k = 0; k < 6; k++) { if (k === 2 || k === 3) continue; const px = r1 + h * 0.03 + (k + 0.5) * (rw - h * 0.06) / 6; for (const yy of [top + h * 0.19, top + h * 0.35]) { g.fillStyle = oscuro(retablo, 0.15); arcoV(px, yy, h * 0.05, h * 0.09); g.fillStyle = santo; g.fillRect(px - h * 0.012, yy - h * 0.07, h * 0.024, h * 0.065); } }
    g.fillStyle = oro; arcoV(cx, top + h * 0.33, h * 0.13, h * 0.2); g.fillStyle = noche > 0.3 ? '#fff2cc' : colHito('#f6e8c0', noche, kNb, T, 0.04, 0.2); arcoV(cx, top + h * 0.32, h * 0.1, h * 0.17);
    g.fillStyle = manto; g.beginPath(); g.moveTo(cx - h * 0.035, top + h * 0.31); g.lineTo(cx - h * 0.015, top + h * 0.2); g.lineTo(cx + h * 0.015, top + h * 0.2); g.lineTo(cx + h * 0.035, top + h * 0.31); g.closePath(); g.fill();
    g.fillStyle = colHito('#e8c8a8', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(cx, top + h * 0.185, h * 0.014, 0, 6.283); g.fill();
    g.strokeStyle = oro; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.arc(cx, top + h * 0.08, rw * 0.2, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(cx, top + h * 0.02, h * 0.03, 0, 6.283); g.stroke();
    rect(r1 - h * 0.02, base - h * 0.05, rw + h * 0.04, h * 0.05, blanco);
    // el techo de tejas a dos aguas sobre los horcones
    g.fillStyle = teja; g.beginPath(); g.moveTo(a - h * 0.08, yE + h * 0.02); g.lineTo(cx, yR); g.lineTo(b + h * 0.08, yE + h * 0.02); g.lineTo(b + h * 0.08, yE + h * 0.05); g.lineTo(cx, yR + h * 0.04); g.lineTo(a - h * 0.08, yE + h * 0.05); g.closePath(); g.fill();
    g.fillStyle = madera; g.beginPath(); g.moveTo(a + h * 0.02, yE + h * 0.05); g.lineTo(cx, yR + h * 0.04); g.lineTo(b - h * 0.02, yE + h * 0.05); g.lineTo(b - h * 0.06, yE + h * 0.05); g.lineTo(cx, yR + h * 0.08); g.lineTo(a + h * 0.06, yE + h * 0.05); g.closePath(); g.fill();
    for (const px of [a, a + h * 0.35, b - h * 0.35, b]) rect(px - h * 0.025, yE + h * 0.04, h * 0.05, base - yE - h * 0.04, madera);
    rect(a - h * 0.05, base - h * 0.01, b - a + h * 0.1, h * 0.03, colHito('#a85a40', noche, kNb, T, 0.1, 0.45));
  }

  // --- Santa Rosa (Misiones): la torre jesuítica de piedra roja: el macizo con las pilastras, el nicho en arco, las cornisas y el
  // campanario de arriba con sus dos campanas; la palmera y la casa blanca a la izquierda ---
  function santaRosaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('santarosa', 1.1, 1.0, 1.7, t, anim, kLuz, kNb, T, yAgua, armarSantaRosa); }
  function armarSantaRosa(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const piedra = paredHito('#b0543a', noche, kNb, T), pilar = oscuro(piedra, 0.12), luz = claro(piedra, 0.1), junta = oscuro(piedra, 0.25), bronce = colHito('#4a4038', noche, kNb, T, 0.05, 0.25), blanco = paredHito('#f2f0ea', noche, kNb, T);
    const cx = x + h * 0.1, w = h * 0.58, x1 = cx - w / 2, x2 = cx + w / 2, yT = base - h * 0.72;
    if (noche > 0.05) halo(g, cx, base - h * 0.4, h * 1.0, 0.28 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x + h * 0.6, x + h * 1.4, px => base - h * (0.4 + 0.06 * Math.sin(px * 0.2)), h, T, 621, base, 6);
    rect(x - h * 1.2, base - h * 0.26, h * 0.65, h * 0.26, blanco); g.fillStyle = colHito('#a85a3a', noche, kNb, T); g.fillRect(x - h * 1.22, base - h * 0.3, h * 0.69, h * 0.04);
    // el macizo de piedra con las hiladas
    rect(x1, yT, w, base - yT, piedra);
    g.fillStyle = junta; for (let yy = yT + h * 0.03; yy < base; yy += h * 0.03) g.fillRect(x1, yy, w, Math.max(0.3, h * 0.003));
    { const R = semilla(622); for (let k = 0; k < 60; k++) { g.fillStyle = R() > 0.5 ? luz : pilar; g.fillRect(x1 + R() * (w - h * 0.05), yT + R() * (base - yT - h * 0.03), h * (0.03 + R() * 0.04), h * 0.026); } }
    for (const u of [0, 0.22, 0.78, 1]) rect(x1 + w * u - h * 0.025, yT, h * 0.05, base - yT, pilar);
    for (const yy of [yT, yT + h * 0.12, base - h * 0.08]) rect(x1 - h * 0.025, yy - h * 0.015, w + h * 0.05, h * 0.03, luz);
    g.fillStyle = pilar; arcoV(cx, base - h * 0.08, h * 0.22, h * 0.34); g.fillStyle = noche > 0.3 ? luzHito(noche, 0.6) : oscuro(piedra, 0.45); arcoV(cx, base - h * 0.1, h * 0.16, h * 0.28);
    // el campanario de arriba con las dos campanas
    rect(cx - h * 0.16, yT - h * 0.06, h * 0.32, h * 0.06, piedra); rect(cx - h * 0.18, yT - h * 0.08, h * 0.36, h * 0.025, luz);
    rect(cx - h * 0.15, yT - h * 0.22, h * 0.04, h * 0.14, piedra); rect(cx + h * 0.11, yT - h * 0.22, h * 0.04, h * 0.14, piedra); rect(cx - h * 0.17, yT - h * 0.24, h * 0.34, h * 0.035, piedra);
    rect(cx - h * 0.003, yT - h * 0.2, h * 0.006, h * 0.12, piedra);
    for (const d of [-0.055, 0.055]) { g.fillStyle = bronce; g.beginPath(); g.moveTo(cx + h * d - h * 0.03, yT - h * 0.12); g.quadraticCurveTo(cx + h * d - h * 0.025, yT - h * 0.2, cx + h * d, yT - h * 0.2); g.quadraticCurveTo(cx + h * d + h * 0.025, yT - h * 0.2, cx + h * d + h * 0.03, yT - h * 0.12); g.closePath(); g.fill(); }
    palmeraHito(g, x - h * 0.45, base + h * 0.02, h * 0.6, colHito('#3f7a33', noche, kNb, T, 0.1, 0.5));
  }

  // --- San Miguel (Misiones): la entrada de la Capital de la Lana: el muro blanco con SAN MIGUEL DE LA LANA, la imagen del arcángel con la
  // capa roja, la espada y las alas sobre su pedestal pintado, y la pérgola blanca con las banderas amarillas y rojas ---
  function sanMiguelEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('sanmiguel', 1.1, 0.9, 1.8, t, anim, kLuz, kNb, T, yAgua, armarSanMiguel); }
  function armarSanMiguel(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = paredHito('#f6f4ee', noche, kNb, T), lado = oscuro(blanco, 0.12), oscura = colHito('#2a2a2e', noche, kNb, T, 0.04, 0.2), rojo = colHito('#c8302a', noche, kNb, T, 0.05, 0.3), ama = colHito('#f0b020', noche, kNb, T, 0.05, 0.3);
    const piel = colHito('#e0b890', noche, kNb, T, 0.05, 0.3), ala = colHito('#3a3a3a', noche, kNb, T, 0.04, 0.2), pedestal = colHito('#3a8a8a', noche, kNb, T, 0.06, 0.35), baldosa = colHito('#d8b898', noche, kNb, T, 0.1, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.35, h * 1.1, 0.3 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    rect(x - h * 1.4, base - h * 0.005, h * 2.8, h * 0.03, baldosa);
    // la pérgola de pilares blancos con las banderas
    const pa = x - h * 1.2, pb = x - h * 0.2, yP = base - h * 0.45;
    for (let k = 0; k <= 3; k++) { const px = pa + k * (pb - pa) / 3; rect(px - h * 0.035, yP, h * 0.07, base - yP, blanco); rect(px + h * 0.01, yP, h * 0.025, base - yP, lado);
      rect(px - h * 0.004, yP - h * 0.2, h * 0.008, h * 0.2, colHito('#c8ccd0', noche, kNb, T)); g.fillStyle = ama; g.beginPath(); g.moveTo(px + h * 0.004, yP - h * 0.2); g.lineTo(px + h * 0.1, yP - h * 0.18); g.lineTo(px + h * 0.004, yP - h * 0.13); g.closePath(); g.fill(); g.fillStyle = rojo; g.beginPath(); g.moveTo(px + h * 0.004, yP - h * 0.165); g.lineTo(px + h * 0.07, yP - h * 0.152); g.lineTo(px + h * 0.004, yP - h * 0.13); g.closePath(); g.fill(); }
    rect(pa - h * 0.05, yP - h * 0.04, pb - pa + h * 0.1, h * 0.05, blanco);
    // el muro blanco con el nombre
    const ma = x + h * 0.2, mb = x + h * 1.2, yM = base - h * 0.55;
    rect(ma, yM, mb - ma, base - yM, blanco); rect(mb - h * 0.04, yM, h * 0.04, base - yM, lado);
    textoHito(g, 'SAN MIGUEL', ma + (mb - ma) * 0.55, yM + h * 0.08, (mb - ma) * 0.75, h * 0.09, oscura, 800);
    textoHito(g, 'DE LA LANA', ma + (mb - ma) * 0.62, yM + h * 0.16, (mb - ma) * 0.55, h * 0.06, oscura, 800);
    rect(ma + (mb - ma) * 0.55, yM + h * 0.22, (mb - ma) * 0.35, h * 0.2, colHito('#c8b898', noche, kNb, T, 0.06, 0.35));
    // el arcángel sobre el pedestal pintado
    const sx = x + h * 0.25, yS = base - h * 0.2;
    rect(sx - h * 0.12, yS, h * 0.24, h * 0.2, pedestal); g.fillStyle = colHito('#e0702a', noche, kNb, T, 0.06, 0.35); g.fillRect(sx - h * 0.1, yS + h * 0.04, h * 0.2, h * 0.04); g.fillStyle = colHito('#f4f0e0', noche, kNb, T, 0.06, 0.35); g.fillRect(sx - h * 0.08, yS + h * 0.1, h * 0.16, h * 0.06);
    g.fillStyle = ala; g.beginPath(); g.moveTo(sx + h * 0.02, yS - h * 0.4); g.quadraticCurveTo(sx + h * 0.2, yS - h * 0.42, sx + h * 0.16, yS - h * 0.15); g.quadraticCurveTo(sx + h * 0.08, yS - h * 0.25, sx + h * 0.02, yS - h * 0.3); g.closePath(); g.fill();
    g.fillStyle = rojo; g.beginPath(); g.moveTo(sx - h * 0.07, yS); g.lineTo(sx - h * 0.05, yS - h * 0.34); g.lineTo(sx + h * 0.05, yS - h * 0.34); g.lineTo(sx + h * 0.08, yS); g.closePath(); g.fill();
    g.fillStyle = colHito('#d8c8a0', noche, kNb, T, 0.05, 0.3); g.fillRect(sx - h * 0.035, yS - h * 0.32, h * 0.07, h * 0.12);
    g.fillStyle = piel; g.beginPath(); g.arc(sx, yS - h * 0.38, h * 0.035, 0, 6.283); g.fill(); g.fillStyle = colHito('#8a6a3a', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(sx, yS - h * 0.39, h * 0.036, Math.PI, 0); g.fill();
    g.strokeStyle = colHito('#d8d8d8', noche, kNb, T, 0.05, 0.3); g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(sx - h * 0.05, yS - h * 0.26); g.lineTo(sx - h * 0.16, yS - h * 0.5); g.stroke();
    g.fillStyle = colHito('#e04a6a', noche, kNb, T, 0.06, 0.35); g.beginPath(); for (let k = 0; k < 6; k++) { const px = sx - h * 0.1 + k * h * 0.035, py = yS - h * 0.02 - (k % 2) * h * 0.02; g.moveTo(px + h * 0.02, py); g.arc(px, py, h * 0.02, 0, 6.283); } g.fill();
  }

  // --- Villa Oliva: el atardecer sobre el río Paraguay: la orilla baja de monte que se recorta oscura, los juncos y el pescador parado en
  // su canoa ---
  function villaOlivaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('villaoliva', 1.1, 0.6, 2.0, t, anim, kLuz, kNb, T, yAgua, armarVillaOliva); }
  function armarVillaOliva(g, x, base, h, noche, kNb, T, yAgua) {
    const silueta = mezcla(oscuro(T[1], 0.35), '#2a2a34', 0.3), junco = oscuro(T[1], 0.25), canoa = colHito('#3a2c24', noche, kNb, T, 0.04, 0.25);
    lomaHito(g, x, base + (yAgua - base) * 0.5, h * 1.9, h, yAgua, oscuro(T[1], 0.1));
    copasPerfil(g, x - h * 2.0, x + h * 2.0, px => base + (yAgua - base) * 0.5 - h * (0.25 + 0.12 * Math.sin(px * 0.09) ** 2 + 0.05 * Math.sin(px * 0.33)), h, T, 631, yAgua, 4);
    g.fillStyle = silueta; g.beginPath(); for (let px = x - h * 2.0; px <= x + h * 2.0; px += h * 0.04) { const py = base + (yAgua - base) * 0.5 - h * (0.18 + 0.1 * Math.sin(px * 0.09) ** 2); g.lineTo(px, py); } g.lineTo(x + h * 2.0, yAgua + 2); g.lineTo(x - h * 2.0, yAgua + 2); g.closePath(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
    const R = semilla(632); g.strokeStyle = junco; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 0; k < 50; k++) { const px = x + h * (R() * 1.2 - 1.6), al = h * (0.05 + R() * 0.1); g.moveTo(px, yAgua + 1); g.lineTo(px + (R() - 0.5) * h * 0.04, yAgua - al); } g.stroke();
    // la canoa y el pescador parado con la vara
    g.save(); g.translate(x + h * 0.9, yAgua + 2); g.scale(1.7, 1.7); g.translate(-x - h * 0.9, -yAgua - 2);
    canoaHito(g, x + h * 0.9, yAgua + 2, h * 0.5, canoa, oscuro(canoa, 0.2), oscuro(canoa, 0.2), h);
    const px = x + h * 0.95, py = yAgua - h * 0.05; g.fillStyle = canoa; g.fillRect(px - h * 0.015, py - h * 0.16, h * 0.03, h * 0.16); g.beginPath(); g.arc(px, py - h * 0.19, h * 0.025, 0, 6.283); g.fill();
    g.strokeStyle = canoa; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); g.moveTo(px + h * 0.12, py - h * 0.3); g.lineTo(px - h * 0.05, yAgua + 2); g.stroke();
    g.restore();
  }

  // --- Alberdi: la ciudad isla, rodeada por el río: el terraplén de la defensa que la abraza, las calles y las manzanas de casitas de
  // techo rojo, la iglesia en el centro, y un barco en el río ---
  function alberdiEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('alberdi', 1.1, 0.6, 2.0, t, anim, kLuz, kNb, T, yAgua, armarAlberdi); }
  function armarAlberdi(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const isla = oscuro(T[1], 0.05), defensa = colHito('#a89070', noche, kNb, T, 0.12, 0.5), calle = colHito('#c8b8a0', noche, kNb, T, 0.12, 0.5), techo = colHito('#b8503a', noche, kNb, T, 0.1, 0.45), pared = paredHito('#f2f0e8', noche, kNb, T);
    const yI = base + (yAgua - base) * 0.35, a = x - h * 1.7, b = x + h * 1.5;
    // la isla y el terraplén que la rodea
    g.fillStyle = isla; g.beginPath(); g.moveTo(a, yAgua + 2); g.quadraticCurveTo(a + h * 0.1, yI, a + h * 0.6, yI - h * 0.04); g.lineTo(b - h * 0.5, yI - h * 0.04); g.quadraticCurveTo(b, yI, b + h * 0.1, yAgua + 2); g.closePath(); g.fill();
    g.strokeStyle = defensa; g.lineWidth = Math.max(1, h * 0.025); g.beginPath(); g.moveTo(a, yAgua + 1); g.quadraticCurveTo(a + h * 0.1, yI, a + h * 0.6, yI - h * 0.04); g.lineTo(b - h * 0.5, yI - h * 0.04); g.quadraticCurveTo(b, yI, b + h * 0.1, yAgua + 1); g.stroke();
    // las calles y las casitas
    g.strokeStyle = calle; g.lineWidth = Math.max(0.5, h * 0.01); g.beginPath(); for (let px = a + h * 0.5; px < b - h * 0.3; px += h * 0.45) { g.moveTo(px, yI); g.lineTo(px - h * 0.05, yAgua); } g.stroke();
    const R = semilla(641);
    for (let fila = 0; fila < 3; fila++) for (let px = a + h * 0.35 + fila * h * 0.05; px < b - h * 0.3; px += h * (0.09 + R() * 0.04)) { const py = yI + h * 0.02 + fila * (yAgua - yI - h * 0.04) / 3, w = h * (0.05 + R() * 0.03); if (Math.abs(px - x) < h * 0.12 && fila === 0) continue; rect(px, py, w, h * 0.035, pared); rect(px - h * 0.005, py - h * 0.015, w + h * 0.01, h * 0.018, techo); if (R() > 0.6) { g.fillStyle = oscuro(T[1], 0.15); g.beginPath(); g.arc(px + w + h * 0.02, py + h * 0.01, h * 0.025, 0, 6.283); g.fill(); } }
    // la iglesia
    rect(x - h * 0.06, yI - h * 0.12, h * 0.12, h * 0.14, pared); g.fillStyle = techo; g.beginPath(); g.moveTo(x - h * 0.08, yI - h * 0.12); g.lineTo(x, yI - h * 0.18); g.lineTo(x + h * 0.08, yI - h * 0.12); g.closePath(); g.fill();
    rect(x + h * 0.07, yI - h * 0.24, h * 0.06, h * 0.26, pared); g.fillStyle = techo; g.beginPath(); g.moveTo(x + h * 0.065, yI - h * 0.24); g.lineTo(x + h * 0.1, yI - h * 0.3); g.lineTo(x + h * 0.135, yI - h * 0.24); g.closePath(); g.fill();
    // el barco en el río
    { const bx = x - h * 1.3, by = yAgua + 2; rect(bx, by - h * 0.06, h * 0.4, h * 0.06, colHito('#c8302a', noche, kNb, T, 0.06, 0.35)); rect(bx + h * 0.25, by - h * 0.12, h * 0.12, h * 0.06, colHito('#2a5ab0', noche, kNb, T, 0.06, 0.35)); rect(bx + h * 0.27, by - h * 0.1, h * 0.08, h * 0.02, noche > 0.3 ? luzHito(noche) : pared); }
  }

  // --- Cerrito: la playa de arena de la Isla Pombero sobre el Paraná: el letrero de madera rústica con su nombre, las banderitas rojas que
  // marcan el agua y el monte de la otra orilla ---
  function cerritoEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('cerrito', 1.1, 0.7, 1.9, t, anim, kLuz, kNb, T, yAgua, armarCerrito); }
  function armarCerrito(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const arena = colHito('#ead2a0', noche, kNb, T, 0.12, 0.5), madera = colHito('#7a4a2a', noche, kNb, T, 0.06, 0.3), maderaC = claro(madera, 0.15), letra = colHito('#f4ead8', noche, kNb, T, 0.05, 0.3), rojo = colHito('#e03a30', noche, kNb, T, 0.05, 0.3);
    lomaHito(g, x, base, h * 1.8, h, yAgua, arena);
    g.fillStyle = oscuro(arena, 0.06); const R = semilla(651); for (let k = 0; k < 30; k++) { g.beginPath(); g.ellipse(x + h * (R() * 3 - 1.5), base + R() * (yAgua - base), h * 0.03, h * 0.008, 0, 0, 6.283); g.fill(); }
    // las banderitas rojas
    for (let k = 0; k < 5; k++) { const px = x - h * 1.6 + k * h * 0.3, py = yAgua - h * 0.01 - k * h * 0.005; rect(px, py - h * 0.12, Math.max(0.5, h * 0.006), h * 0.12, colHito('#3a3a3a', noche, kNb, T)); g.fillStyle = rojo; g.beginPath(); g.moveTo(px, py - h * 0.12); g.lineTo(px + h * 0.05, py - h * 0.1); g.lineTo(px, py - h * 0.08); g.closePath(); g.fill(); }
    // el letrero de madera
    const cx = x + h * 0.2, yL = base - h * 0.38;
    for (const d of [-0.28, 0.3]) rect(cx + h * d - h * 0.02, yL, h * 0.04, base - yL + h * 0.02, madera);
    g.fillStyle = madera; g.beginPath(); g.moveTo(cx - h * 0.5, yL - h * 0.12); g.quadraticCurveTo(cx - h * 0.55, yL - h * 0.2, cx - h * 0.45, yL - h * 0.23); g.lineTo(cx + h * 0.45, yL - h * 0.2); g.quadraticCurveTo(cx + h * 0.55, yL - h * 0.14, cx + h * 0.47, yL - h * 0.06); g.lineTo(cx - h * 0.44, yL - h * 0.02); g.closePath(); g.fill();
    g.strokeStyle = maderaC; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 1; k < 4; k++) { g.moveTo(cx - h * 0.45, yL - h * (0.2 - k * 0.04)); g.lineTo(cx + h * 0.45, yL - h * (0.18 - k * 0.04)); } g.stroke();
    textoHito(g, 'Isla Pombero', cx - h * 0.02, yL - h * 0.12, h * 0.68, h * 0.11, letra, 700, 'italic');
    g.fillStyle = colHito('#f0b030', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(cx + h * 0.42, yL - h * 0.13, h * 0.035, 0, 6.283); g.fill();
    g.fillStyle = colHito('#2a3a3a', noche, kNb, T, 0.05, 0.3); g.beginPath(); g.arc(cx - h * 0.42, yL - h * 0.13, h * 0.03, 0, 6.283); g.fill();
  }

  // --- Paso de Patria: la confluencia de los ríos: el mástil alto con la bandera paraguaya, el mirador blanco de dos pisos con su
  // escalera y el letrero de colores, el monte de la isla y la lancha azul amarrada ---
  function pasoPatriaEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('pasopatria', 1.1, 1.1, 1.9, t, anim, kLuz, kNb, T, yAgua, armarPasoPatria, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x + h * 0.006, base - h * 1.0, h * 0.42, h * 0.26, t2, anim2, noche, kNb2, 0.3));
  }
  function armarPasoPatria(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = paredHito('#f4f4f0', noche, kNb, T), metal = colHito('#d8d8d4', noche, kNb, T), rojo = colHito('#d52b1e', noche, kNb, T, 0.05, 0.3), azul = colHito('#2a5ab0', noche, kNb, T, 0.05, 0.3), tierra = colHito('#c8b890', noche, kNb, T, 0.12, 0.5);
    if (noche > 0.05) halo(g, x + h * 0.3, base - h * 0.2, h * 0.9, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.6, x - h * 0.2, px => base - h * (0.35 + 0.1 * Math.sin(px * 0.2)), h, T, 661, base, 6);
    copasPerfil(g, x + h * 0.9, x + h * 1.6, px => base - h * (0.38 + 0.1 * Math.sin(px * 0.2)), h, T, 662, base, 6);
    g.fillStyle = tierra; g.beginPath(); g.ellipse(x + h * 0.35, base + h * 0.04, h * 0.5, h * 0.06, 0, 0, 6.283); g.fill();
    rect(x - h * 0.006, base - h * 1.0, h * 0.012, h * 1.0, metal);
    // el mirador de dos pisos con la escalera y el letrero
    const mx = x + h * 0.4, mw = h * 0.36, y1 = base - h * 0.2, y2 = base - h * 0.4;
    for (const d of [-1, 1]) rect(mx + d * mw / 2 - h * 0.02, y1, h * 0.04, base - y1, blanco);
    rect(mx - mw / 2 - h * 0.02, y1 - h * 0.025, mw + h * 0.04, h * 0.03, blanco);
    rect(mx - mw / 2, y2, mw, y1 - y2 - h * 0.02, mezcla(blanco, T[1], 0.15)); for (let k = 0; k < 3; k++) rect(mx - mw / 2 + k * mw / 3, y2 + h * 0.03, mw / 3, h * 0.04, [rojo, blanco, azul][k]);
    rect(mx - mw / 2 - h * 0.02, y2 - h * 0.05, mw + h * 0.04, h * 0.05, rojo); textoHito(g, 'PASO DE PATRIA', mx, y2 - h * 0.025, mw * 0.95, h * 0.03, blanco, 800);
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(mx + mw / 2, y1 - h * 0.02); g.lineTo(mx + mw / 2 + h * 0.25, base); g.moveTo(mx + mw / 2, y1 - h * 0.08); g.lineTo(mx + mw / 2 + h * 0.25, base - h * 0.06); g.stroke();
    // la lancha azul amarrada
    { const bx = x - h * 1.1, by = yAgua + 2; g.fillStyle = colHito('#3a8ad0', noche, kNb, T, 0.06, 0.35); g.beginPath(); g.moveTo(bx, by - h * 0.07); g.lineTo(bx + h * 0.55, by - h * 0.08); g.lineTo(bx + h * 0.5, by); g.lineTo(bx + h * 0.04, by); g.closePath(); g.fill();
      rect(bx + h * 0.05, by - h * 0.14, h * 0.42, h * 0.06, blanco); rect(bx + h * 0.03, by - h * 0.16, h * 0.46, h * 0.02, colHito('#2a5ab0', noche, kNb, T, 0.06, 0.35)); for (let k = 0; k < 6; k++) rect(bx + h * (0.07 + k * 0.065), by - h * 0.13, h * 0.04, h * 0.03, noche > 0.3 ? luzHito(noche) : colHito('#3a4a5a', noche, kNb, T, 0.05, 0.3)); }
  }

  // --- Isla Umbú: la casona colonial del museo: la galería larga bajo el alero de tejas musleras, los horcones de madera labrada con sus
  // zapatas, las paredes blancas, las puertas y ventanas oscuras, el piso de ladrillo y las macetas con flores rojas ---
  function islaUmbuEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('islaumbu', 1.1, 0.75, 1.8, t, anim, kLuz, kNb, T, yAgua, armarIslaUmbu); }
  function armarIslaUmbu(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const cal = paredHito('#f6f4ec', noche, kNb, T), sombra = oscuro(cal, 0.22), teja = colHito('#a8603a', noche, kNb, T), madera = colHito('#5a4434', noche, kNb, T, 0.06, 0.3), vano = noche > 0.3 ? luzHito(noche) : colHito('#2a2828', noche, kNb, T, 0.04, 0.2);
    const ladrillo = colHito('#b06a4a', noche, kNb, T, 0.1, 0.45), maceta = colHito('#a8583a', noche, kNb, T, 0.08, 0.4), flor = colHito('#d8302a', noche, kNb, T, 0.06, 0.35);
    const a = x - h * 1.0, b = x + h * 0.95, yE = base - h * 0.32, yR = base - h * 0.48;
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.2, 0.25 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.0, x + h * 0.6, px => base - h * (0.62 + 0.08 * Math.sin(px * 0.2)), h, T, 671, base - h * 0.4, 5);
    rect(a + h * 0.08, yR + h * 0.04, b - a - h * 0.08, base - yR - h * 0.04, cal); rect(a + h * 0.08, yR + h * 0.04, b - a - h * 0.08, h * 0.08, sombra);
    for (let k = 0; k < 6; k++) { const px = a + h * 0.22 + k * (b - a - h * 0.35) / 5; rect(px - h * 0.05, base - h * 0.24, h * 0.1, h * 0.22, vano); if (k % 2) for (let j = 0; j < 4; j++) rect(px - h * 0.04 + j * h * 0.027, base - h * 0.22, Math.max(0.4, h * 0.006), h * 0.12, cal); }
    // el alero de tejas musleras
    g.fillStyle = teja; g.beginPath(); g.moveTo(a - h * 0.04, yE); g.lineTo(a + h * 0.1, yR); g.lineTo(b + h * 0.05, yR); g.lineTo(b + h * 0.05, yE); g.closePath(); g.fill();
    g.fillStyle = oscuro(teja, 0.2); for (let px = a; px < b + h * 0.05; px += h * 0.035) { g.beginPath(); g.ellipse(px + h * 0.015, yE - h * 0.005, h * 0.015, h * 0.012, 0, 0, Math.PI); g.fill(); g.fillRect(px, yR + h * 0.01, Math.max(0.3, h * 0.004), yE - yR - h * 0.01); }
    rect(a - h * 0.04, yE, b - a + h * 0.09, h * 0.02, madera);
    // los horcones con las zapatas
    for (let k = 0; k <= 7; k++) { const px = a + k * (b - a) / 7; rect(px - h * 0.018, yE + h * 0.02, h * 0.036, base - yE - h * 0.02, madera); rect(px - h * 0.055, yE + h * 0.015, h * 0.11, h * 0.025, madera); }
    rect(a - h * 0.06, base - h * 0.005, b - a + h * 0.12, h * 0.03, ladrillo);
    // las macetas con flores rojas
    for (const px of [a + h * 0.1, x + h * 0.15, b - h * 0.1]) { g.fillStyle = maceta; g.beginPath(); g.moveTo(px - h * 0.05, base - h * 0.1); g.lineTo(px + h * 0.05, base - h * 0.1); g.lineTo(px + h * 0.03, base); g.lineTo(px - h * 0.03, base); g.closePath(); g.fill(); copasPerfil(g, px - h * 0.04, px + h * 0.04, () => base - h * 0.17, h, T, 672 + Math.round(px), base - h * 0.1, 2); g.fillStyle = flor; g.beginPath(); for (let j = 0; j < 4; j++) { const fx = px - h * 0.03 + j * h * 0.02, fy = base - h * (0.15 + (j % 2) * 0.02); g.moveTo(fx + h * 0.012, fy); g.arc(fx, fy, h * 0.012, 0, 6.283); } g.fill(); }
  }

  // --- Bella Vista (Itapúa): el monumento a la yerba mate: la columna amarilla que se abre en horqueta y sostiene la guampa gigante con su
  // bombilla, sobre el cantero redondo de la plaza de ladrillo, entre los árboles ---
  function bellaVistaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('bellavista', 1.1, 1.05, 1.7, t, anim, kLuz, kNb, T, yAgua, armarBellaVista); }
  function armarBellaVista(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const ama = paredHito('#f0c040', noche, kNb, T), amaO = oscuro(ama, 0.18), guampa = colHito('#a8552a', noche, kNb, T, 0.06, 0.3), guampaO = oscuro(guampa, 0.25), plata = colHito('#d8dcdf', noche, kNb, T, 0.05, 0.25), ladrillo = colHito('#c0583a', noche, kNb, T, 0.1, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.6, h * 1.0, 0.3 * noche);
    lomaHito(g, x, base, h * 1.5, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.4, x - h * 0.5, px => base - h * (0.5 + 0.1 * Math.sin(px * 0.2)), h, T, 681, base, 8);
    copasPerfil(g, x + h * 0.5, x + h * 1.4, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.2)), h, T, 682, base, 8);
    rect(x - h * 0.9, base - h * 0.01, h * 1.8, h * 0.04, ladrillo);
    // el cantero redondo y la columna con la horqueta
    g.fillStyle = ama; g.beginPath(); g.ellipse(x, base - h * 0.02, h * 0.2, h * 0.04, 0, 0, 6.283); g.fill(); rect(x - h * 0.2, base - h * 0.08, h * 0.4, h * 0.06, ama); g.fillStyle = oscuro(T[1], 0.15); g.beginPath(); g.ellipse(x, base - h * 0.08, h * 0.18, h * 0.03, 0, 0, 6.283); g.fill();
    const yH = base - h * 0.52;
    rect(x - h * 0.04, yH, h * 0.08, base - h * 0.08 - yH, ama); rect(x + h * 0.015, yH, h * 0.025, base - h * 0.08 - yH, amaO);
    g.strokeStyle = ama; g.lineWidth = Math.max(1, h * 0.07); g.lineCap = 'butt'; g.beginPath(); g.moveTo(x, yH + h * 0.03); g.lineTo(x - h * 0.2, yH - h * 0.3); g.moveTo(x, yH + h * 0.03); g.lineTo(x + h * 0.22, yH - h * 0.34); g.stroke();
    // la guampa entre las ramas, con la boca de plata y la bombilla
    const gx = x - h * 0.02, gy = yH - h * 0.22;
    g.fillStyle = guampa; g.beginPath(); g.moveTo(gx - h * 0.1, gy - h * 0.16); g.quadraticCurveTo(gx - h * 0.13, gy + h * 0.02, gx - h * 0.02, gy + h * 0.14); g.quadraticCurveTo(gx + h * 0.08, gy + h * 0.06, gx + h * 0.1, gy - h * 0.16); g.closePath(); g.fill();
    g.fillStyle = guampaO; g.beginPath(); g.moveTo(gx + h * 0.03, gy - h * 0.16); g.quadraticCurveTo(gx + h * 0.06, gy + h * 0.02, gx - h * 0.02, gy + h * 0.14); g.quadraticCurveTo(gx + h * 0.08, gy + h * 0.06, gx + h * 0.1, gy - h * 0.16); g.closePath(); g.fill();
    rect(gx - h * 0.11, gy - h * 0.19, h * 0.22, h * 0.035, plata);
    g.strokeStyle = plata; g.lineWidth = Math.max(0.6, h * 0.012); g.beginPath(); g.moveTo(gx + h * 0.02, gy - h * 0.12); g.lineTo(gx + h * 0.1, gy - h * 0.42); g.stroke(); g.beginPath(); g.ellipse(gx + h * 0.1, gy - h * 0.43, h * 0.012, h * 0.008, -0.3, 0, 6.283); g.stroke();
    g.strokeStyle = oscuro(guampa, 0.35); g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (const v of [0.3, 0.55]) { g.moveTo(gx - h * 0.11, gy - h * 0.16 + h * 0.3 * v); g.quadraticCurveTo(gx, gy - h * 0.13 + h * 0.3 * v, gx + h * 0.09, gy - h * 0.16 + h * 0.3 * v); } g.stroke();
  }


  // ============ Tanda de 10 ciudades (fotos 21 a 30 de Douglas, 10 dic) ============

  // --- Pirapó: el letrero de la entrada: el tablón rojo inclinado con «CAPITAL NACIONAL DE LA ORQUÍDEA», las letras blancas grandes
  // PIRAPÓ encima, el pez dorado sobre las olas azules a la izquierda y la orquídea blanca en el círculo rosa a la derecha; el banco
  // amarillo y blanco delante, sobre el piso de ladrillo ---
  function pirapoEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('pirapo', 1.1, 0.8, 1.8, t, anim, kLuz, kNb, T, yAgua, armarPirapo); }
  function armarPirapo(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const rojo = colHito('#d8302a', noche, kNb, T, 0.05, 0.3), rojoO = oscuro(rojo, 0.18), blanco = colHito('#f4f2ee', noche, kNb, T, 0.04, 0.3), negro = colHito('#2a2a2e', noche, kNb, T, 0.03, 0.2);
    const ladrillo = colHito('#c0785a', noche, kNb, T, 0.12, 0.45), amarillo = colHito('#f0c830', noche, kNb, T, 0.06, 0.35), azul = colHito('#2a5ab8', noche, kNb, T, 0.06, 0.35), rosa = colHito('#e0508c', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.35, h * 1.1, 0.24 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.7, x - h * 0.9, px => base - h * (0.6 + 0.08 * Math.sin(px * 0.2)), h, T, 701, base, 7);
    copasPerfil(g, x + h * 0.95, x + h * 1.7, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.23)), h, T, 702, base, 6);
    // el piso de ladrillo
    g.fillStyle = ladrillo; g.beginPath(); g.moveTo(x - h * 1.3, base + h * 0.02); g.lineTo(x + h * 1.3, base + h * 0.02); g.lineTo(x + h * 1.5, base + h * 0.12); g.lineTo(x - h * 1.5, base + h * 0.12); g.closePath(); g.fill();
    // los postes negros
    for (const u of [-0.5, 0.45]) rect(x + h * u - h * 0.05, base - h * 0.3, h * 0.1, h * 0.32, negro);
    // el tablón inclinado de arriba (trapecio) y la banda de abajo con su leyenda
    const yT = base - h * 0.42;
    g.fillStyle = rojo; g.beginPath(); g.moveTo(x - h * 1.1, yT - h * 0.06); g.lineTo(x + h * 1.1, yT - h * 0.06); g.lineTo(x + h * 0.98, yT + h * 0.05); g.lineTo(x - h * 0.98, yT + h * 0.05); g.closePath(); g.fill();
    rect(x - h * 0.98, yT + h * 0.03, h * 1.96, h * 0.015, rojoO);
    g.fillStyle = rojo; g.beginPath(); g.moveTo(x - h * 1.0, yT + h * 0.07); g.lineTo(x + h * 1.0, yT + h * 0.07); g.lineTo(x + h * 0.95, yT + h * 0.19); g.lineTo(x - h * 0.95, yT + h * 0.19); g.closePath(); g.fill();
    textoHito(g, 'CAPITAL NACIONAL DE LA ORQUIDEA', x, yT + h * 0.13, h * 1.75, h * 0.075, blanco, 700);
    // las letras grandes
    textoHito(g, 'PIRAPO', x + h * 0.02, yT - h * 0.2, h * 1.15, h * 0.3, blanco, 800);
    // el pez sobre las olas
    const fx = x - h * 0.85, fy = yT - h * 0.2;
    g.strokeStyle = azul; g.lineWidth = Math.max(0.6, h * 0.025); g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(fx - h * 0.2, fy + h * 0.06 + k * h * 0.035); g.quadraticCurveTo(fx - h * 0.05, fy + h * 0.01 + k * h * 0.035, fx + h * 0.18, fy + h * 0.07 + k * h * 0.035); g.stroke(); }
    g.fillStyle = amarillo; g.beginPath(); g.ellipse(fx, fy - h * 0.04, h * 0.14, h * 0.07, -0.5, 0, 6.283); g.fill();
    g.beginPath(); g.moveTo(fx - h * 0.1, fy + h * 0.02); g.lineTo(fx - h * 0.2, fy + h * 0.06); g.lineTo(fx - h * 0.16, fy - h * 0.02); g.closePath(); g.fill();
    g.fillStyle = negro; g.beginPath(); g.arc(fx + h * 0.08, fy - h * 0.09, h * 0.012, 0, 6.283); g.fill();
    // la orquídea en el círculo rosa
    const ox = x + h * 0.88, oy = yT - h * 0.2;
    g.fillStyle = rosa; g.beginPath(); g.arc(ox, oy, h * 0.15, 0, 6.283); g.fill();
    g.fillStyle = blanco; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 6.283 / 5; g.beginPath(); g.ellipse(ox + Math.cos(a) * h * 0.06, oy + Math.sin(a) * h * 0.06, h * 0.055, h * 0.03, a, 0, 6.283); g.fill(); }
    g.fillStyle = rosa; g.beginPath(); g.arc(ox, oy, h * 0.022, 0, 6.283); g.fill();
    // el banco amarillo y blanco
    rect(x - h * 1.15, base - h * 0.04, h * 0.85, h * 0.045, amarillo); rect(x - h * 1.18, base - h * 0.04, h * 0.06, h * 0.12, blanco); rect(x - h * 0.36, base - h * 0.04, h * 0.05, h * 0.1, amarillo);
  }

  // --- Yguazú: el torii rojo de la entrada con el cartel «Bienvenidos a la Colonia Yguazú», la pérgola roja al costado, los mástiles con
  // las banderas de Paraguay y de Japón, y la santa rita fucsia que asoma ---
  function yguazuEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('yguazu', 1.1, 1.05, 1.8, t, anim, kLuz, kNb, T, yAgua, armarYguazu, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x + h * 0.53, base - h * 0.98, h * 0.2, h * 0.13, t2, anim2, noche, kNb2, 0.4));
  }
  function armarYguazu(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const rojo = colHito('#c8302a', noche, kNb, T, 0.05, 0.3), rojoO = oscuro(rojo, 0.2), gris = colHito('#5a5e66', noche, kNb, T, 0.05, 0.3), blanco = colHito('#f6f4f0', noche, kNb, T, 0.04, 0.3), texto = colHito('#3a2a6a', noche, kNb, T, 0.04, 0.2);
    const metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35), fucsia = colHito('#e8487c', noche, kNb, T, 0.08, 0.4), sol = colHito('#c8202a', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x - h * 0.6, base - h * 0.4, h * 1.0, 0.22 * noche);
    lomaHito(g, x, base, h * 1.6, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 0.3, x + h * 1.6, px => base - h * (0.55 + 0.1 * Math.sin(px * 0.17)), h, T, 711, base, 7);
    // la pérgola roja a la derecha
    const pa = x + h * 0.2, pb = x + h * 1.4, yP = base - h * 0.32;
    for (let k = 0; k <= 4; k++) rect(pa + (pb - pa) * k / 4 - h * 0.025, yP, h * 0.05, base - yP, rojo);
    rect(pa - h * 0.06, yP - h * 0.03, pb - pa + h * 0.12, h * 0.035, gris); rect(pa - h * 0.04, yP, pb - pa + h * 0.08, h * 0.02, rojoO);
    // los mástiles y la bandera de Japón (la paraguaya se mueve aparte)
    for (const u of [0.52, 0.82]) rect(x + h * u - h * 0.006, base - h * 1.0, h * 0.012, h * 1.0, metal);
    rect(x + h * 0.83, base - h * 0.95, h * 0.2, h * 0.13, blanco); g.fillStyle = sol; g.beginPath(); g.arc(x + h * 0.93, base - h * 0.885, h * 0.035, 0, 6.283); g.fill();
    // el torii
    const ta = x - h * 1.15, tb = x - h * 0.05, yK = base - h * 0.85;
    for (const px of [ta + h * 0.12, tb - h * 0.12]) { rect(px - h * 0.05, yK, h * 0.1, base - yK, rojo); rect(px - h * 0.065, base - h * 0.05, h * 0.13, h * 0.05, gris); }
    rect(ta, yK + h * 0.12, tb - ta, h * 0.06, rojo);
    g.fillStyle = gris; g.beginPath(); g.moveTo(ta - h * 0.12, yK - h * 0.06); g.quadraticCurveTo((ta + tb) / 2, yK - h * 0.01, tb + h * 0.12, yK - h * 0.06); g.lineTo(tb + h * 0.08, yK + h * 0.01); g.lineTo(ta - h * 0.08, yK + h * 0.01); g.closePath(); g.fill();
    rect(ta - h * 0.06, yK + h * 0.01, tb - ta + h * 0.12, h * 0.05, rojo);
    rect((ta + tb) / 2 - h * 0.04, yK + h * 0.06, h * 0.08, h * 0.06, rojo);
    // el cartel colgado
    rect(ta + h * 0.18, yK + h * 0.2, tb - ta - h * 0.36, h * 0.15, blanco);
    textoHito(g, 'BIENVENIDOS A LA', (ta + tb) / 2, yK + h * 0.235, h * 0.45, h * 0.035, texto, 700);
    textoHito(g, 'COLONIA YGUAZÚ', (ta + tb) / 2, yK + h * 0.29, h * 0.6, h * 0.07, texto, 800);
    // la cerca roja baja y la santa rita
    rect(ta - h * 0.4, base - h * 0.12, h * 0.4, h * 0.02, rojo); rect(ta - h * 0.4, base - h * 0.2, h * 0.04, h * 0.2, rojo); rect(ta - h * 0.2, base - h * 0.2, h * 0.04, h * 0.2, rojo);
    const R = semilla(712); g.fillStyle = fucsia; g.beginPath(); for (let k = 0; k < 40; k++) { const px = x + h * (1.35 + R() * 0.35), py = base - h * (0.1 + R() * 0.45), r = h * (0.02 + R() * 0.02); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.283); } g.fill();
  }

  // --- Obligado: la ciudad de la cooperativa vista de lo alto: los silos plateados y los galpones blancos de la planta industrial, los
  // techos de las casas entre los árboles, y la avenida que la cruza ---
  function obligadoEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('obligado', 1.1, 0.75, 2.0, t, anim, kLuz, kNb, T, yAgua, armarObligado); }
  function armarObligado(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const plata = colHito('#c8ccd2', noche, kNb, T, 0.08, 0.4), plataO = oscuro(plata, 0.18), blanco = paredHito('#f0f0ec', noche, kNb, T), blancoO = oscuro(blanco, 0.14), techo = colHito('#9aa0a8', noche, kNb, T, 0.08, 0.4);
    const ladrillo = colHito('#b8704a', noche, kNb, T, 0.1, 0.45), ruta = colHito('#7a7a7a', noche, kNb, T, 0.08, 0.4), ventana = noche > 0.3 ? luzHito(noche) : colHito('#5a6a78', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.4, 0.3 * noche);
    lomaHito(g, x, base, h * 1.9, h, yAgua, oscuro(T[1], 0.05));
    copasPerfil(g, x - h * 2.0, x + h * 2.0, px => base - h * (0.18 + 0.05 * Math.sin(px * 0.21)), h, T, 721, base, 4);
    // los silos: dos grupos, con su torre de elevación
    const silos = (sx, n, r, alto) => { for (let k = 0; k < n; k++) { const px = sx + k * r * 2.1; rect(px - r, base - h * alto, r * 2, h * alto, plata); rect(px + r * 0.4, base - h * alto, r * 0.6, h * alto, plataO); g.fillStyle = plataO; g.beginPath(); g.moveTo(px - r, base - h * alto); g.lineTo(px, base - h * alto - r * 0.7); g.lineTo(px + r, base - h * alto); g.closePath(); g.fill(); } };
    silos(x - h * 0.15, 4, h * 0.07, 0.42); silos(x + h * 0.55, 3, h * 0.09, 0.32);
    rect(x - h * 0.27, base - h * 0.62, h * 0.08, h * 0.62, blancoO); rect(x - h * 0.29, base - h * 0.66, h * 0.12, h * 0.05, techo);
    g.strokeStyle = blancoO; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); g.moveTo(x - h * 0.2, base - h * 0.6); g.lineTo(x + h * 0.5, base - h * 0.46); g.stroke();
    // los galpones blancos y largos
    const galpon = (a, b, top) => { rect(a, top, b - a, base - top, blanco); g.fillStyle = techo; g.beginPath(); g.moveTo(a - h * 0.02, top); g.lineTo(a + h * 0.04, top - h * 0.06); g.lineTo(b - h * 0.04, top - h * 0.06); g.lineTo(b + h * 0.02, top); g.closePath(); g.fill(); rect(a, base - h * 0.06, b - a, h * 0.012, blancoO); };
    galpon(x - h * 1.25, x - h * 0.35, base - h * 0.2); galpon(x + h * 0.95, x + h * 1.65, base - h * 0.16);
    for (let px = x - h * 1.2; px < x - h * 0.4; px += h * 0.12) rect(px, base - h * 0.15, h * 0.06, h * 0.04, ventana);
    // las casas y la avenida
    const R = semilla(722); for (let k = 0; k < 16; k++) { const px = x + h * (R() * 3.6 - 1.8), py = base + h * (0.02 + R() * 0.1), w = h * (0.06 + R() * 0.05); rect(px, py - h * 0.03, w, h * 0.03, blanco); rect(px - h * 0.005, py - h * 0.045, w + h * 0.01, h * 0.018, R() > 0.5 ? ladrillo : techo); }
    g.fillStyle = ruta; g.beginPath(); g.moveTo(x - h * 1.9, base + h * 0.14); g.lineTo(x + h * 1.9, base + h * 0.1); g.lineTo(x + h * 1.9, base + h * 0.13); g.lineTo(x - h * 1.9, base + h * 0.18); g.closePath(); g.fill();
  }

  // --- San Lázaro (Vallemí): la fábrica de cemento del Estado: la torre de silos de hormigón con la estructura de hierro y la antena
  // arriba, el edificio con la franja roja, blanca y azul y su nombre, el galpón de embolsado y el tinglado largo de la expedición;
  // detrás, los cerros de piedra caliza del norte ---
  function vallemiEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('vallemi', 1.1, 1.15, 1.9, t, anim, kLuz, kNb, T, yAgua, armarVallemi, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x - h * 0.08, base - h * 1.08, h * 0.12, h * 0.08, t2, anim2, noche, kNb2, 0.2));
  }
  function armarVallemi(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const horm = paredHito('#c8c0ae', noche, kNb, T), hormO = oscuro(horm, 0.14), hormC = claro(horm, 0.08), hierro = colHito('#6a6e72', noche, kNb, T, 0.05, 0.3), texto = colHito('#3a3a3a', noche, kNb, T, 0.04, 0.2);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#4a4a48', noche, kNb, T, 0.04, 0.25), cerro = lejosHito('#8a9a84', noche, kNb, T, 0.35), piso = colHito('#d8d4cc', noche, kNb, T, 0.1, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.3, 0.26 * noche);
    g.fillStyle = cerro; g.beginPath(); g.moveTo(x - h * 1.9, base); g.lineTo(x - h * 1.5, base - h * 0.42); g.lineTo(x - h * 1.1, base - h * 0.48); g.lineTo(x - h * 0.7, base - h * 0.2); g.lineTo(x + h * 0.9, base - h * 0.25); g.lineTo(x + h * 1.3, base - h * 0.55); g.lineTo(x + h * 1.6, base - h * 0.5); g.lineTo(x + h * 1.9, base); g.closePath(); g.fill();
    lomaHito(g, x, base, h * 1.8, h, yAgua, oscuro(T[1], 0.06));
    rect(x - h * 1.6, base - h * 0.01, h * 3.2, h * 0.08, piso);
    // la torre de silos (cilindros) y la estructura de hierro encima
    const sa = x - h * 0.05, sb = x + h * 0.5, yS = base - h * 0.88;
    rect(sa, yS, sb - sa, base - yS, horm);
    for (let k = 0; k < 3; k++) { const px = sa + (sb - sa) * (k + 0.5) / 3; rect(px + h * 0.03, yS, h * 0.04, base - yS, hormO); rect(px - h * 0.07, yS, h * 0.03, base - yS, hormC); }
    rect(sa - h * 0.04, yS + h * 0.3, h * 0.1, base - yS - h * 0.3, hormO);
    const ta = x - h * 0.02, tb = x + h * 0.14, yT = yS - h * 0.22;
    g.strokeStyle = hierro; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); g.moveTo(ta, yS); g.lineTo(ta, yT); g.moveTo(tb, yS); g.lineTo(tb, yT); for (let py = yS; py > yT; py -= h * 0.05) { g.moveTo(ta, py); g.lineTo(tb, py - h * 0.05); g.moveTo(ta, py); g.lineTo(tb, py); } g.moveTo((ta + tb) / 2, yT); g.lineTo((ta + tb) / 2, yT - h * 0.12); g.stroke();
    rect(ta - h * 0.02, yT - h * 0.01, tb - ta + h * 0.04, h * 0.03, hierro);
    // el edificio de la franja y el nombre
    const ea = x - h * 0.5, eb = sa, yE = base - h * 0.62;
    rect(ea, yE, eb - ea, base - yE, hormC);
    rect(ea, yE, eb - ea, h * 0.025, colHito('#d52b1e', noche, kNb, T, 0.05, 0.3)); rect(ea, yE + h * 0.025, eb - ea, h * 0.02, colHito('#f4f4f4', noche, kNb, T, 0.05, 0.3)); rect(ea, yE + h * 0.045, eb - ea, h * 0.025, colHito('#0038a8', noche, kNb, T, 0.05, 0.3));
    textoHito(g, 'INDUSTRIA NACIONAL DEL CEMENTO', (ea + eb) / 2, yE + h * 0.11, eb - ea - h * 0.04, h * 0.035, texto, 700);
    for (let f = 0; f < 3; f++) for (let k = 0; k < 4; k++) rect(ea + h * 0.06 + k * h * 0.1, yE + h * 0.17 + f * h * 0.12, h * 0.04, h * 0.025, vano);
    // el embolsado a la izquierda
    const ba = x - h * 1.35, yB = base - h * 0.34;
    rect(ba, yB, ea - ba, base - yB, horm); rect(ba, yB - h * 0.02, ea - ba + h * 0.02, h * 0.025, hormO);
    textoHito(g, 'EMBOLSADORA', ba + (ea - ba) * 0.4, yB + h * 0.06, (ea - ba) * 0.55, h * 0.035, texto, 700);
    for (let k = 0; k < 4; k++) rect(ba + h * 0.08 + k * h * 0.18, yB + h * 0.13, h * 0.05, h * 0.025, vano);
    rect(ba + h * 0.55, base - h * 0.16, h * 0.14, h * 0.16, vano);
    // el tinglado de la expedición a la derecha
    const xa = sb, xb = x + h * 1.6, yX = base - h * 0.38;
    rect(xa, yX, xb - xa, h * 0.1, horm); rect(xa, yX + h * 0.1, xb - xa, h * 0.015, hormO);
    textoHito(g, 'EXPEDICION DE CEMENTO', (xa + xb) / 2, yX + h * 0.05, (xb - xa) * 0.85, h * 0.05, texto, 700);
    for (const u of [0.05, 0.5, 0.97]) rect(xa + (xb - xa) * u - h * 0.015, yX + h * 0.1, h * 0.03, base - yX - h * 0.1, horm);
    rect(xa, yX + h * 0.115, xb - xa, base - yX - h * 0.115, mezcla(vano, T[1], 0.2)); for (const u of [0.05, 0.5, 0.97]) rect(xa + (xb - xa) * u - h * 0.015, yX + h * 0.1, h * 0.03, base - yX - h * 0.1, horm);
    // un camión saliendo
    camionHito(g, xa + h * 0.25, base, h * 0.42, colHito('#2a8a4a', noche, kNb, T, 0.05, 0.3), colHito('#c83a2a', noche, kNb, T, 0.05, 0.3), colHito('#1a1a1a', noche, kNb, T, 0.03, 0.2), h);
  }

  // --- Cerro Corá: la gran cruz blanca hueca en el claro del monte, donde murió el Mariscal López: el macetero celeste a sus pies con
  // la piedra, el camino de tierra roja, los faroles y los árboles altos alrededor ---
  function cerroCoraEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('cerrocora', 1.1, 1.05, 1.8, t, anim, kLuz, kNb, T, yAgua, armarCerroCora); }
  function armarCerroCora(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = paredHito('#f6f6f4', noche, kNb, T), blancoO = oscuro(blanco, 0.1), celeste = colHito('#3a8ad0', noche, kNb, T, 0.06, 0.35), tierra = colHito('#b87a5a', noche, kNb, T, 0.12, 0.45), piedra = colHito('#7a746a', noche, kNb, T, 0.08, 0.35);
    const poste = colHito('#5a5e66', noche, kNb, T, 0.05, 0.3), tronco = colHito('#a8a090', noche, kNb, T, 0.08, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.5, h * 1.0, 0.3 * noche, '230,236,255');
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el monte alto alrededor del claro
    copasPerfil(g, x - h * 1.8, x - h * 0.4, px => base - h * (0.95 + 0.12 * Math.sin(px * 0.13)), h, T, 731, base, 9);
    copasPerfil(g, x + h * 0.4, x + h * 1.8, px => base - h * (0.9 + 0.12 * Math.sin(px * 0.15)), h, T, 732, base, 9);
    g.strokeStyle = tronco; g.lineCap = 'round'; for (const [u, al] of [[-1.3, 0.7], [-0.7, 0.55], [0.75, 0.6], [1.35, 0.75]]) { g.lineWidth = Math.max(0.6, h * 0.02); g.beginPath(); g.moveTo(x + h * u, base); g.lineTo(x + h * (u + 0.03), base - h * al); g.stroke(); }
    // el camino y el macetero
    g.fillStyle = tierra; g.beginPath(); g.moveTo(x - h * 0.3, base - h * 0.01); g.lineTo(x + h * 0.3, base - h * 0.01); g.lineTo(x + h * 0.6, base + h * 0.12); g.lineTo(x - h * 0.6, base + h * 0.12); g.closePath(); g.fill();
    rect(x - h * 0.2, base - h * 0.06, h * 0.4, h * 0.06, celeste); g.fillStyle = piedra; g.beginPath(); g.ellipse(x, base - h * 0.065, h * 0.06, h * 0.035, 0, 0, 6.283); g.fill();
    // la cruz hueca
    const cw = h * 0.22, brazo = h * 0.36, yC = base - h * 0.95, yB = base - h * 0.62, bh = h * 0.13, gr = h * 0.055;
    g.fillStyle = blanco; g.beginPath();
    g.rect(x - cw / 2, yC, cw, base - h * 0.06 - yC); g.rect(x - brazo, yB, brazo * 2, bh); g.fill();
    g.fillStyle = blancoO; g.fillRect(x + cw / 2 - h * 0.03, yC, h * 0.03, base - h * 0.06 - yC);
    const hueco = mezcla(oscuro(T[1], 0.25), '#1a2a1a', 0.2); g.fillStyle = hueco;
    g.fillRect(x - gr / 2, yC + gr, gr, base - h * 0.22 - yC - gr); g.fillRect(x - brazo + gr, yB + (bh - gr) / 2, brazo * 2 - gr * 2, gr);
    // los faroles
    for (const u of [-0.75, 0.75]) { rect(x + h * u - h * 0.008, base - h * 0.55, h * 0.016, h * 0.55, poste); rect(x + h * u - h * 0.018, base - h * 0.57, h * 0.036, h * 0.03, noche > 0.3 ? luzHito(noche) : poste); }
  }

  // --- Nueva Germania: el edificio de la justicia: el bloque de ladrillo visto arriba con sus ventanitas, el frente de vidrio oscuro con
  // los pilares claros, la estatua dorada de la justicia en su pedestal, los mástiles y las pérgolas a los costados ---
  function nuevaGermaniaEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('nuevagermania', 1.1, 0.95, 1.8, t, anim, kLuz, kNb, T, yAgua, armarNuevaGermania, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x + h * 0.5, base - h * 0.88, h * 0.18, h * 0.12, t2, anim2, noche, kNb2, 0.9));
  }
  function armarNuevaGermania(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const ladrillo = paredHito('#c8a890', noche, kNb, T), ladO = oscuro(ladrillo, 0.12), crema = paredHito('#ece4d4', noche, kNb, T), vidrio = noche > 0.3 ? luzHito(noche, 0.8) : colHito('#2a2e34', noche, kNb, T, 0.04, 0.25);
    const oro = colHito('#c8a050', noche, kNb, T, 0.06, 0.35), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35), rojo = colHito('#b85a3a', noche, kNb, T, 0.08, 0.4), piso = colHito('#c88a64', noche, kNb, T, 0.12, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.3, h * 1.2, 0.28 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    const a = x - h * 1.1, b = x + h * 0.85, yA = base - h * 0.72, yV = base - h * 0.38;
    // la torre de la escalera a la derecha y el bloque principal
    rect(b - h * 0.05, yA - h * 0.08, h * 0.35, base - yA + h * 0.08, crema); rect(b + h * 0.22, yA - h * 0.08, h * 0.08, base - yA + h * 0.08, oscuro(crema, 0.1));
    for (let k = 0; k < 3; k++) rect(b + h * 0.04, yA + k * h * 0.14, h * 0.05, h * 0.04, vidrio);
    rect(a, yA, b - a, yV - yA, ladrillo); rect(a, yA, b - a, h * 0.02, ladO);
    for (let f = 0; f < 2; f++) for (let px = a + h * 0.12; px < b - h * 0.1; px += h * 0.15) rect(px, yA + h * 0.08 + f * h * 0.12, h * 0.05, h * 0.04, vidrio);
    // el frente de vidrio y sus pilares
    rect(a, yV, b - a, base - yV, crema);
    rect(a + h * 0.1, yV + h * 0.04, b - a - h * 0.2, base - yV - h * 0.04, vidrio);
    for (let k = 0; k <= 4; k++) rect(a + h * 0.1 + k * (b - a - h * 0.2) / 4 - h * 0.025, yV + h * 0.04, h * 0.05, base - yV - h * 0.04, crema);
    // el piso, la escalinata y las pérgolas de los costados
    g.fillStyle = piso; g.fillRect(x - h * 1.7, base, h * 3.4, h * 0.12);
    for (let k = 0; k < 3; k++) rect(a + h * 0.05 - k * h * 0.02, base - h * 0.02 + k * h * 0.012, b - a - h * 0.1 + k * h * 0.04, h * 0.012, oscuro(piso, 0.06 + k * 0.04));
    for (const [pa, pb] of [[x - h * 1.6, x - h * 1.15], [x + h * 1.2, x + h * 1.65]]) { for (const u of [0, 1]) rect(pa + (pb - pa) * u - h * 0.02, base - h * 0.22, h * 0.04, h * 0.22, rojo); rect(pa - h * 0.05, base - h * 0.25, pb - pa + h * 0.1, h * 0.03, metal); }
    // la estatua sobre el pedestal
    const sx = x - h * 0.4; rect(sx - h * 0.07, base - h * 0.14, h * 0.14, h * 0.14, crema);
    g.fillStyle = oro; g.beginPath(); g.moveTo(sx - h * 0.04, base - h * 0.14); g.lineTo(sx - h * 0.025, base - h * 0.3); g.lineTo(sx + h * 0.025, base - h * 0.3); g.lineTo(sx + h * 0.04, base - h * 0.14); g.closePath(); g.fill();
    g.beginPath(); g.arc(sx, base - h * 0.32, h * 0.022, 0, 6.283); g.fill();
    g.strokeStyle = oro; g.lineWidth = Math.max(0.5, h * 0.01); g.beginPath(); g.moveTo(sx + h * 0.02, base - h * 0.28); g.lineTo(sx + h * 0.07, base - h * 0.36); g.moveTo(sx + h * 0.04, base - h * 0.36); g.lineTo(sx + h * 0.1, base - h * 0.36); g.stroke();
    // los mástiles
    for (const u of [0.48, 0.68]) rect(x + h * u - h * 0.006, base - h * 0.9, h * 0.012, h * 0.9, metal);
  }

  // --- Antequera: la costanera sobre el río Paraguay: el árbol grande, la pérgola de madera, el tobogán de la plaza, los bancos, la baranda
  // negra y el río ancho con la otra orilla verde ---
  function antequeraEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('antequera', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarAntequera); }
  function armarAntequera(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const madera = colHito('#7a5038', noche, kNb, T, 0.06, 0.3), maderaC = claro(madera, 0.15), baranda = colHito('#2a2a2e', noche, kNb, T, 0.03, 0.2), vereda = colHito('#c87a5a', noche, kNb, T, 0.12, 0.45), veredaC = colHito('#d8d0c4', noche, kNb, T, 0.12, 0.45);
    const tobogan = colHito('#e8e8ea', noche, kNb, T, 0.06, 0.35), rojo = colHito('#c83a2a', noche, kNb, T, 0.06, 0.35), tronco = colHito('#5a4a3a', noche, kNb, T, 0.05, 0.25), farol = colHito('#5a5e66', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x + h * 0.3, base - h * 0.4, h * 1.1, 0.24 * noche);
    lomaHito(g, x, base, h * 1.8, h, yAgua, oscuro(T[1], 0.06));
    // la vereda roja y la de baldosas junto a la baranda
    rect(x - h * 1.7, base - h * 0.02, h * 3.4, h * 0.06, vereda); rect(x - h * 1.7, base + h * 0.04, h * 3.4, h * 0.04, veredaC);
    // el árbol grande (timbó) en el centro
    g.strokeStyle = tronco; g.lineCap = 'round'; g.lineWidth = Math.max(1, h * 0.06); g.beginPath(); g.moveTo(x + h * 0.25, base); g.lineTo(x + h * 0.22, base - h * 0.4); g.stroke();
    g.lineWidth = Math.max(0.7, h * 0.03); g.beginPath(); g.moveTo(x + h * 0.22, base - h * 0.38); g.lineTo(x - h * 0.05, base - h * 0.62); g.moveTo(x + h * 0.22, base - h * 0.38); g.lineTo(x + h * 0.5, base - h * 0.65); g.stroke();
    copasPerfil(g, x - h * 0.35, x + h * 0.85, px => base - h * (0.95 - 0.9 * ((px - x - h * 0.25) / (h * 0.6)) ** 2), h, T, 751, base - h * 0.5, 7);
    // el árbol de la izquierda, más bajo
    copasPerfil(g, x - h * 1.6, x - h * 0.85, px => base - h * (0.65 - 0.5 * ((px - x + h * 1.22) / (h * 0.38)) ** 2), h, T, 752, base - h * 0.3, 6);
    rect(x - h * 1.24, base - h * 0.35, h * 0.04, h * 0.35, tronco);
    // la pérgola de madera
    const pa = x - h * 0.35, pb = x + h * 0.15, yP = base - h * 0.32;
    for (const u of [0, 1]) rect(pa + (pb - pa) * u - h * 0.02, yP, h * 0.04, base - yP, madera);
    rect(pa - h * 0.05, yP - h * 0.025, pb - pa + h * 0.1, h * 0.03, madera); for (let px = pa - h * 0.03; px < pb + h * 0.05; px += h * 0.06) rect(px, yP - h * 0.045, h * 0.02, h * 0.02, maderaC);
    // el tobogán y la hamaca roja
    g.fillStyle = tobogan; g.beginPath(); g.moveTo(x - h * 0.85, base - h * 0.2); g.lineTo(x - h * 0.8, base - h * 0.2); g.lineTo(x - h * 0.55, base - h * 0.01); g.lineTo(x - h * 0.6, base - h * 0.01); g.closePath(); g.fill();
    g.strokeStyle = rojo; g.lineWidth = Math.max(0.5, h * 0.01); g.beginPath(); g.moveTo(x - h * 0.85, base); g.lineTo(x - h * 0.85, base - h * 0.24); g.lineTo(x - h * 0.95, base); g.moveTo(x - h * 0.85, base - h * 0.12); g.lineTo(x - h * 0.92, base - h * 0.12); g.stroke();
    // los bancos y el farol
    for (const u of [0.55, 1.0]) { rect(x + h * u, base - h * 0.06, h * 0.16, h * 0.02, madera); rect(x + h * u, base - h * 0.1, h * 0.16, h * 0.015, madera); rect(x + h * u + h * 0.01, base - h * 0.04, h * 0.015, h * 0.04, baranda); rect(x + h * u + h * 0.135, base - h * 0.04, h * 0.015, h * 0.04, baranda); }
    rect(x + h * 0.85, base - h * 0.55, h * 0.015, h * 0.55, farol); rect(x + h * 0.83, base - h * 0.57, h * 0.055, h * 0.03, noche > 0.3 ? luzHito(noche) : farol);
    // la baranda negra de la costanera
    rect(x - h * 1.7, base + h * 0.02, h * 3.4, h * 0.012, baranda); rect(x - h * 1.7, base + h * 0.075, h * 3.4, h * 0.008, baranda);
    for (let px = x - h * 1.7; px < x + h * 1.7; px += h * 0.04) rect(px, base + h * 0.02, h * 0.006, h * 0.06, baranda);
  }

  // --- Carmelo Peralta: el puente de la Ruta Bioceánica sobre el río Paraguay: los dos pilones blancos altos con sus abanicos de tensores,
  // el tablero largo sobre la hilera de pilas, el monte verde de las dos orillas y una barcaza que pasa debajo ---
  function carmeloPeraltaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('carmeloperalta', 1.1, 1.1, 2.1, t, anim, kLuz, kNb, T, yAgua, armarCarmeloPeralta); }
  function armarCarmeloPeralta(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = paredHito('#f2f2f0', noche, kNb, T), blancoO = oscuro(blanco, 0.15), cable = colHito('#d8dce0', noche, kNb, T, 0.08, 0.4), agua = colHito('#6a8aa0', noche, kNb, T, 0.12, 0.45), barcaza = colHito('#8a3a2a', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.5, h * 1.5, 0.22 * noche);
    lomaHito(g, x, base, h * 2.0, h, yAgua, oscuro(T[1], 0.06));
    // el río que cruza por delante del monte
    g.fillStyle = agua; g.beginPath(); g.moveTo(x - h * 2.1, base - h * 0.02); g.quadraticCurveTo(x - h * 0.5, base - h * 0.12, x + h * 0.6, base - h * 0.04); g.quadraticCurveTo(x + h * 1.4, base + h * 0.02, x + h * 2.1, base - h * 0.06); g.lineTo(x + h * 2.1, base + h * 0.1); g.lineTo(x - h * 2.1, base + h * 0.1); g.closePath(); g.fill();
    copasPerfil(g, x - h * 2.1, x + h * 2.1, px => base - h * (0.12 + 0.04 * Math.sin(px * 0.19)), h, T, 761, base - h * 0.1, 4);
    // la barcaza
    rect(x - h * 0.9, base - h * 0.03, h * 0.6, h * 0.04, barcaza); rect(x - h * 0.88, base - h * 0.045, h * 0.56, h * 0.015, oscuro(barcaza, 0.2));
    // el tablero, con pendiente hacia la izquierda, y sus pilas
    const yDeck = px => base - h * 0.32 - h * 0.08 * Math.max(0, 1 - Math.abs(px - x) / (h * 1.4)) + h * 0.06 * Math.max(0, (x - h * 0.9 - px) / (h * 1.2));
    for (let px = x - h * 2.0; px <= x + h * 2.05; px += h * 0.16) { if (Math.abs(px - x) < h * 0.5) continue; rect(px - h * 0.012, yDeck(px), h * 0.024, base + h * 0.05 - yDeck(px), blancoO); }
    g.fillStyle = blanco; g.beginPath(); for (let px = x - h * 2.1; px <= x + h * 2.1; px += h * 0.05) g.lineTo(px, yDeck(px)); for (let px = x + h * 2.1; px >= x - h * 2.1; px -= h * 0.05) g.lineTo(px, yDeck(px) + h * 0.035); g.closePath(); g.fill();
    // los pilones y los tensores en abanico
    for (const px of [x - h * 0.45, x + h * 0.45]) {
      const top = base - h * 1.05, yd = yDeck(px);
      g.strokeStyle = cable; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath();
      for (let k = 1; k <= 8; k++) { const d = h * 0.1 * k, ya = top + h * 0.03 * k; g.moveTo(px, ya); g.lineTo(px - d, yDeck(px - d)); g.moveTo(px, ya); g.lineTo(px + d, yDeck(px + d)); } g.stroke();
      rect(px - h * 0.03, top, h * 0.06, base + h * 0.05 - top, blanco); rect(px + h * 0.01, top, h * 0.02, base + h * 0.05 - top, blancoO);
      rect(px - h * 0.05, yd + h * 0.03, h * 0.1, h * 0.03, blancoO);
    }
  }

  // --- Boquerón (Neuland): el monumento al soldado de la Guerra del Chaco: la figura plateada con su casco y el fusil al hombro, de pie
  // sobre la empalizada de troncos, en el montículo de tierra roja, con las lanzas y banderines clavados alrededor ---
  function neulandEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('neuland', 1.1, 1.05, 1.8, t, anim, kLuz, kNb, T, yAgua, armarNeuland); }
  function armarNeuland(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const tierra = colHito('#c0805a', noche, kNb, T, 0.1, 0.45), tierraO = oscuro(tierra, 0.15), plata = colHito('#c8c4b8', noche, kNb, T, 0.06, 0.35), plataO = oscuro(plata, 0.25), tronco = colHito('#7a6a58', noche, kNb, T, 0.06, 0.3), troncoO = oscuro(tronco, 0.2);
    const lanza = colHito('#5a5048', noche, kNb, T, 0.05, 0.3), trapo = colHito('#d8d0c0', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.6, h * 1.0, 0.26 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.05));
    copasPerfil(g, x + h * 1.0, x + h * 1.7, px => base - h * (0.28 + 0.05 * Math.sin(px * 0.3)), h, T, 771, base, 4);
    // el montículo de tierra roja
    g.fillStyle = tierra; g.beginPath(); g.moveTo(x - h * 1.7, base + h * 0.04); g.quadraticCurveTo(x - h * 1.2, base - h * 0.22, x - h * 0.3, base - h * 0.24); g.lineTo(x + h * 0.6, base - h * 0.22); g.quadraticCurveTo(x + h * 1.3, base - h * 0.18, x + h * 1.7, base + h * 0.04); g.closePath(); g.fill();
    const R = semilla(772); g.fillStyle = tierraO; for (let k = 0; k < 40; k++) g.fillRect(x + h * (R() * 3 - 1.5), base - h * R() * 0.18, h * 0.02, h * 0.008);
    // las lanzas y banderines alrededor
    g.strokeStyle = lanza; g.lineWidth = Math.max(0.4, h * 0.008);
    for (const [u, al, tilt] of [[-1.25, 0.75, -0.06], [-0.85, 0.55, 0.03], [0.7, 0.85, 0.05], [1.2, 0.65, -0.03]]) { const px = x + h * u, top = base - h * (0.2 + al); g.beginPath(); g.moveTo(px, base - h * 0.18); g.lineTo(px + h * tilt, top); g.stroke(); g.fillStyle = trapo; g.fillRect(px + h * tilt, top + h * 0.01, h * 0.06, h * 0.05); }
    // la empalizada de troncos
    const ea = x - h * 0.15, eb = x + h * 0.15, yE = base - h * 0.55;
    for (let px = ea; px < eb; px += h * 0.035) { const top = yE + R() * h * 0.05; rect(px, top, h * 0.03, base - h * 0.2 - top, tronco); rect(px + h * 0.022, top, h * 0.008, base - h * 0.2 - top, troncoO); }
    // el soldado
    const sx = x, sp = yE; g.fillStyle = plata;
    g.beginPath(); g.moveTo(sx - h * 0.06, sp); g.lineTo(sx - h * 0.05, sp - h * 0.2); g.lineTo(sx + h * 0.05, sp - h * 0.2); g.lineTo(sx + h * 0.065, sp); g.lineTo(sx + h * 0.02, sp); g.lineTo(sx, sp - h * 0.12); g.lineTo(sx - h * 0.02, sp); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(sx - h * 0.075, sp - h * 0.2); g.lineTo(sx - h * 0.065, sp - h * 0.4); g.lineTo(sx + h * 0.065, sp - h * 0.4); g.lineTo(sx + h * 0.075, sp - h * 0.2); g.closePath(); g.fill();
    g.fillStyle = plataO; g.fillRect(sx + h * 0.03, sp - h * 0.4, h * 0.035, h * 0.4);
    g.fillStyle = plata; g.beginPath(); g.arc(sx, sp - h * 0.45, h * 0.04, 0, 6.283); g.fill();
    g.beginPath(); g.ellipse(sx, sp - h * 0.475, h * 0.05, h * 0.025, 0, Math.PI, 0); g.fill();
    g.strokeStyle = plataO; g.lineWidth = Math.max(0.6, h * 0.014); g.lineCap = 'round'; g.beginPath(); g.moveTo(sx - h * 0.16, sp - h * 0.18); g.lineTo(sx + h * 0.2, sp - h * 0.52); g.stroke();
    g.strokeStyle = plata; g.lineWidth = Math.max(0.6, h * 0.022); g.beginPath(); g.moveTo(sx - h * 0.06, sp - h * 0.36); g.lineTo(sx - h * 0.08, sp - h * 0.26); g.lineTo(sx + h * 0.02, sp - h * 0.33); g.moveTo(sx + h * 0.06, sp - h * 0.36); g.lineTo(sx + h * 0.08, sp - h * 0.42); g.stroke();
  }

  // --- Nanawa: la pasarela peatonal de la frontera: el piso rojo que sube entre las barandas verdes, los arcos de caño verde, los globos
  // rojos, las dos banderas paraguayas en sus mástiles, y las casillas de madera y chapa de los costados ---
  function nanawaEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('nanawa', 1.1, 1.05, 1.8, t, anim, kLuz, kNb, T, yAgua, armarNanawa, (x, base, h, t2, anim2, noche, kNb2) => { banderaHito(x - h * 0.24, base - h * 1.0, h * 0.22, h * 0.14, t2, anim2, noche, kNb2, 0.3); banderaHito(x + h * 0.26, base - h * 0.95, h * 0.22, h * 0.14, t2, anim2, noche, kNb2, 1.1); });
  }
  function armarNanawa(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const verde = colHito('#2a6a4a', noche, kNb, T, 0.05, 0.3), piso = colHito('#c84a3a', noche, kNb, T, 0.06, 0.35), pisoC = claro(piso, 0.12), globo = colHito('#e0302a', noche, kNb, T, 0.05, 0.3), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35);
    const madera = colHito('#6a5a48', noche, kNb, T, 0.08, 0.35), chapa = colHito('#8a9098', noche, kNb, T, 0.08, 0.4), lona = colHito('#d86a3a', noche, kNb, T, 0.08, 0.4), chapaV = colHito('#4a8a5a', noche, kNb, T, 0.08, 0.4);
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.1, 0.26 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // las casillas de los costados
    rect(x - h * 1.6, base - h * 0.5, h * 0.75, h * 0.5, madera); g.fillStyle = lona; g.beginPath(); g.moveTo(x - h * 1.65, base - h * 0.5); g.lineTo(x - h * 1.0, base - h * 0.6); g.lineTo(x - h * 0.8, base - h * 0.3); g.lineTo(x - h * 1.4, base - h * 0.25); g.closePath(); g.fill();
    rect(x - h * 1.65, base - h * 0.55, h * 0.85, h * 0.04, chapa);
    for (let px = x - h * 1.55; px < x - h * 0.9; px += h * 0.1) rect(px, base - h * 0.2, h * 0.012, h * 0.2, oscuro(madera, 0.2));
    rect(x + h * 0.85, base - h * 0.42, h * 0.8, h * 0.42, chapaV); rect(x + h * 0.8, base - h * 0.47, h * 0.9, h * 0.05, chapa);
    for (let px = x + h * 0.9; px < x + h * 1.6; px += h * 0.05) rect(px, base - h * 0.42, h * 0.008, h * 0.42, oscuro(chapaV, 0.15));
    // los mástiles
    rect(x - h * 0.25, base - h * 1.0, h * 0.012, h * 0.75, metal); rect(x + h * 0.25, base - h * 0.95, h * 0.012, h * 0.7, metal);
    // el piso de la pasarela, que se angosta hacia atrás
    g.fillStyle = piso; g.beginPath(); g.moveTo(x - h * 0.7, base + h * 0.08); g.lineTo(x + h * 0.7, base + h * 0.08); g.lineTo(x + h * 0.14, base - h * 0.3); g.lineTo(x - h * 0.14, base - h * 0.3); g.closePath(); g.fill();
    g.fillStyle = pisoC; g.beginPath(); g.moveTo(x - h * 0.2, base + h * 0.08); g.lineTo(x + h * 0.2, base + h * 0.08); g.lineTo(x + h * 0.04, base - h * 0.3); g.lineTo(x - h * 0.04, base - h * 0.3); g.closePath(); g.fill();
    // los arcos verdes, cada uno más chico, y los globos
    for (let k = 3; k >= 0; k--) { const s = 1 - k * 0.2, yb = base + h * 0.08 - (h * 0.38) * (1 - s) / 0.8, w = h * 0.7 * s, al = h * 0.62 * s;
      g.strokeStyle = verde; g.lineWidth = Math.max(0.5, h * 0.022 * s); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x - w, yb); g.lineTo(x - w, yb - al * 0.8); g.lineTo(x, yb - al); g.lineTo(x + w, yb - al * 0.8); g.lineTo(x + w, yb); g.stroke();
      g.fillStyle = globo; for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + sd * w * (0.55 - j * 0.12), yb - al * (0.72 - j * 0.12), h * 0.028 * s, 0, 6.283); g.fill(); } }
    // las barandas de adelante
    for (const sd of [-1, 1]) { g.strokeStyle = verde; g.lineWidth = Math.max(0.5, h * 0.016); g.beginPath(); g.moveTo(x + sd * h * 0.7, base - h * 0.12); g.lineTo(x + sd * h * 0.16, base - h * 0.42); g.moveTo(x + sd * h * 0.7, base - h * 0.02); g.lineTo(x + sd * h * 0.15, base - h * 0.35); g.stroke();
      g.lineWidth = Math.max(0.4, h * 0.01); g.beginPath(); for (let k = 0; k <= 6; k++) { const u = k / 6, px = x + sd * (h * 0.7 - h * 0.54 * u), y1 = base + h * 0.08 - h * 0.38 * u; g.moveTo(px, y1); g.lineTo(px, y1 - h * 0.2 * (1 - u * 0.5)); } g.stroke(); }
  }

  // ============ Tanda O'Leary – Capitán Meza (Alto Paraná e Itapúa) ============
  // ayudas del agro: la ruta en perspectiva, los silos, los sembrados y la bandera de Rio Grande do Sul (colonos gaúchos)
  function rutaHito(g, x, base, h, abajo, ancho, asf, linea, borde, doble) {   // ancha adelante, se pierde en el horizonte (base)
    const yB = base + h * abajo, yF = base - h * 0.005, P = (u, s) => [x + s * (ancho + (h * 0.02 - ancho) * u), yB + (yF - yB) * u];
    if (borde) { g.fillStyle = borde; g.beginPath(); g.moveTo(x - ancho * 1.9, yB); g.lineTo(x - h * 0.05, yF); g.lineTo(x + h * 0.05, yF); g.lineTo(x + ancho * 1.9, yB); g.closePath(); g.fill(); }
    g.fillStyle = asf; g.beginPath(); g.moveTo(...P(0, -1)); g.lineTo(...P(1, -1)); g.lineTo(...P(1, 1)); g.lineTo(...P(0, 1)); g.closePath(); g.fill();
    g.strokeStyle = '#e8e6de'; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath();
    for (const s of [-0.93, 0.93]) { g.moveTo(...P(0, s)); g.lineTo(...P(1, s)); } g.stroke();
    if (!linea) return;
    g.strokeStyle = linea; g.lineWidth = Math.max(0.4, h * 0.01); g.beginPath();
    if (doble) for (const s of [-0.03, 0.03]) { g.moveTo(...P(0, s)); g.lineTo(...P(0.97, s)); }
    else for (let k = 0; k < 9; k++) { const u0 = 1 - Math.pow(0.72, k), u1 = 1 - Math.pow(0.72, k + 0.5); g.moveTo(...P(u0, 0)); g.lineTo(...P(u1, 0)); }
    g.stroke();
  }
  function siloHito(g, px, base, r, alto, col, colO) {               // el silo de chapa: el cilindro con sus anillos y el techo cónico
    g.fillStyle = col; g.fillRect(px - r, base - alto, r * 2, alto); g.fillStyle = colO; g.fillRect(px + r * 0.35, base - alto, r * 0.65, alto);
    g.beginPath(); g.moveTo(px - r * 1.04, base - alto); g.lineTo(px, base - alto - r * 0.75); g.lineTo(px + r * 1.04, base - alto); g.closePath(); g.fill();
    g.strokeStyle = colO; g.lineWidth = Math.max(0.3, r * 0.04); g.beginPath(); for (let k = 1; k < 6; k++) { const yy = base - alto * k / 6; g.moveTo(px - r, yy); g.lineTo(px + r, yy); } g.stroke();
  }
  function sembradoHito(g, x1, x2, y1, y2, col, colO) {               // el sembrado: los surcos se juntan hacia el fondo
    g.fillStyle = col; g.fillRect(x1, y1, x2 - x1, y2 - y1); g.strokeStyle = colO; g.lineWidth = Math.max(0.4, (y2 - y1) * 0.04); g.beginPath();
    for (let k = 0; k < 9; k++) { const yy = y1 + (y2 - y1) * Math.pow(k / 8, 1.6); g.moveTo(x1, yy); g.lineTo(x2, yy); } g.stroke();
  }
  function banderaRS(g, px, py, fw, fh, noche, kNb, T) {              // quieta: verde arriba, la franja roja en diagonal, amarillo abajo
    const c = col => colHito(col, noche, kNb, T, 0.04, 0.4), ola = u => fh * 0.1 * Math.sin(u * 4) * u, pto = (u, v) => [px + fw * u, py + fh * v + ola(u)];
    const tri = (pts, col) => { g.fillStyle = c(col); g.beginPath(); pts.forEach(p => g.lineTo(...pto(...p))); g.closePath(); g.fill(); };
    tri([[0, 0], [1, 0], [1, 1], [0, 1]], '#f2c230'); tri([[0, 0], [0.75, 0], [0, 0.75]], '#2a8a3a'); tri([[0.75, 0], [1, 0], [1, 0.25], [0.25, 1], [0, 1], [0, 0.75]], '#c8202a');
    g.fillStyle = c('#f4f2ea'); g.beginPath(); g.arc(...pto(0.5, 0.5), fh * 0.12, 0, 6.283); g.fill();
  }

  // --- Juan E. O'Leary: la iglesia del centro, crema con guardas verdes, la torre cuadrada coronada por la imagen blanca de Cristo con
  // los brazos abiertos, que de noche se ilumina; al costado, el ala baja con su alero verde. Alrededor, los sojales y los silos del agro ---
  function olearyEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('oleary', 1.1, 1.45, 1.9, t, anim, kLuz, kNb, T, yAgua, armarOleary); }
  function armarOleary(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const crema = paredHito('#ecd9a8', noche, kNb, T), cremaO = oscuro(crema, 0.14), verde = colHito('#2f7a4a', noche, kNb, T, 0.05, 0.3), blanco = paredHito('#f4f2ea', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#4a5058', noche, kNb, T, 0.05, 0.3), plata = colHito('#c8ccd0', noche, kNb, T, 0.08, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.37 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el sojal y los silos a la derecha; el monte a la izquierda
    sembradoHito(g, x + h * 0.85, x + h * 1.9, base - h * 0.06, base + h * 0.04, colHito('#6aa04a', noche, kNb, T, 0.1, 0.45), colHito('#4a7a34', noche, kNb, T, 0.1, 0.45));
    for (const [u, r, a] of [[1.25, 0.08, 0.42], [1.45, 0.08, 0.42], [1.65, 0.06, 0.32]]) siloHito(g, x + h * u, base - h * 0.04, h * r, h * a, plata, oscuro(plata, 0.18));
    rect(x + h * 1.34, base - h * 0.62, h * 0.025, h * 0.58, oscuro(plata, 0.25));
    copasPerfil(g, x - h * 1.9, x - h * 1.25, px => base - h * (0.5 + 0.1 * Math.sin(px * 0.13)), h, T, 611, base, 8);
    // el ala baja de la izquierda con el alero verde
    rect(x - h * 1.2, base - h * 0.26, h * 0.62, h * 0.26, blanco); rect(x - h * 1.26, base - h * 0.3, h * 0.72, h * 0.045, verde);
    for (const u of [0.12, 0.32, 0.5]) rect(x - h * 1.2 + h * 0.62 * u, base - h * 0.2, h * 0.07, h * 0.13, vano);
    // la nave: el frente con el hastial de guardas verdes, las ventanas en arco y la puerta
    const n1 = x - h * 0.36, n2 = x + h * 0.8, yA = base - h * 0.46, yC = base - h * 0.7;
    rect(n1, yA, n2 - n1, base - yA, crema); rect(n2 - h * 0.08, yA, h * 0.08, base - yA, cremaO);
    g.fillStyle = crema; g.beginPath(); g.moveTo(n1 - h * 0.03, yA); g.lineTo((n1 + n2) / 2, yC); g.lineTo(n2 + h * 0.03, yA); g.closePath(); g.fill();
    g.strokeStyle = verde; g.lineWidth = Math.max(0.6, h * 0.025); g.beginPath(); g.moveTo(n1 - h * 0.05, yA + h * 0.01); g.lineTo((n1 + n2) / 2, yC - h * 0.01); g.lineTo(n2 + h * 0.05, yA + h * 0.01); g.stroke();
    rect(n1, yA - h * 0.005, n2 - n1, h * 0.025, verde);
    g.fillStyle = vano; arcoV((n1 + n2) / 2, yA - h * 0.04, h * 0.06, h * 0.12);
    for (const u of [0.18, 0.42, 0.66, 0.88]) { g.fillStyle = vano; arcoV(n1 + (n2 - n1) * u, base - h * 0.12, h * 0.09, h * 0.24); }
    rect(n1 + (n2 - n1) * 0.3, base - h * 0.02, (n2 - n1) * 0.5, h * 0.02, verde);
    // la torre cuadrada, con la guarda verde y las aberturas del campanario
    const tx = x - h * 0.5, tw = h * 0.3, yT = base - h * 1.0;
    rect(tx - tw / 2, yT, tw, base - yT, crema); rect(tx + tw / 2 - h * 0.05, yT, h * 0.05, base - yT, cremaO);
    rect(tx - tw / 2 - h * 0.02, yT - h * 0.03, tw + h * 0.04, h * 0.035, verde); rect(tx - tw / 2 - h * 0.015, yT + h * 0.22, tw + h * 0.03, h * 0.025, verde);
    for (const dx of [-0.06, 0.06]) { g.fillStyle = vano; arcoV(tx + dx * h, yT + h * 0.18, h * 0.07, h * 0.13); }
    g.fillStyle = vano; arcoV(tx, base - h * 0.02, h * 0.12, h * 0.24); g.fillStyle = vano; arcoV(tx, yT + h * 0.5, h * 0.06, h * 0.12);
    // el Cristo sobre la torre: la túnica, los brazos abiertos y la cabeza
    const cy = yT - h * 0.03, ch = h * 0.26, cBl = noche > 0.3 ? '#f2f6ff' : colHito('#f6f4ee', noche, kNb, T, 0.03, 0.25);
    if (noche > 0.3) { halo(g, tx, cy - ch * 0.6, h * 0.2, 0.75 * noche, '220,235,255'); halo(g, tx, cy - ch * 0.6, h * 0.1, 0.9 * noche, '245,250,255'); }
    g.fillStyle = cBl; g.beginPath(); g.moveTo(tx - ch * 0.17, cy); g.lineTo(tx - ch * 0.09, cy - ch * 0.78); g.lineTo(tx + ch * 0.09, cy - ch * 0.78); g.lineTo(tx + ch * 0.17, cy); g.closePath(); g.fill();
    g.strokeStyle = cBl; g.lineCap = 'round'; g.lineWidth = Math.max(0.7, ch * 0.09); g.beginPath(); g.moveTo(tx - ch * 0.42, cy - ch * 0.82); g.quadraticCurveTo(tx, cy - ch * 0.66, tx + ch * 0.42, cy - ch * 0.82); g.stroke();
    g.beginPath(); g.arc(tx, cy - ch * 0.9, ch * 0.09, 0, 6.283); g.fill();
  }

  // --- Ñacunday: el Salto Ñacunday, en el parque nacional: la cortina ancha de agua que cae del paredón de basalto oscuro a la olla,
  // el río de agua marrón entre las piedras, el monte arriba y, con sol, el arcoíris que se forma en la bruma ---
  function nacundayEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('nacunday', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarNacunday); }
  function armarNacunday(g, x, base, h, noche, kNb, T, yAgua) {
    const roca = colHito('#3e3a36', noche, kNb, T, 0.06, 0.3), rocaC = claro(roca, 0.14), agua = colHito('#f2f4f2', noche, kNb, T, 0.05, 0.5), aguaS = colHito('#b8c6ca', noche, kNb, T, 0.05, 0.5);
    const rio = colHito('#8a6c46', noche, kNb, T, 0.06, 0.45), rioC = claro(rio, 0.16), musgo = colHito('#5a8a3a', noche, kNb, T, 0.1, 0.45);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    const xa = x - h * 1.75, xb = x + h * 1.6, yTop = base - h * 0.6, yPie = base - h * 0.12;
    copasPerfil(g, xa - h * 0.2, xb + h * 0.2, px => yTop - h * (0.2 + 0.07 * Math.sin(px * 0.11) + 0.04 * Math.sin(px * 0.37)), h, T, 621, yTop + h * 0.06, 4);
    // el paredón y la cortina de agua, cortada por dos columnas de roca
    g.fillStyle = roca; g.beginPath(); g.moveTo(xa, yTop + h * 0.04); g.lineTo(xb, yTop); g.lineTo(xb, yPie + h * 0.05); g.lineTo(xa, yPie + h * 0.05); g.closePath(); g.fill();
    for (const [a, b] of [[-1.3, -0.62], [-0.55, 0.55], [0.62, 1.25]]) {
      const x1 = x + h * a, x2 = x + h * b; g.fillStyle = agua; g.beginPath(); g.moveTo(x1, yTop - h * 0.01); g.lineTo(x2, yTop - h * 0.01); g.lineTo(x2 + h * 0.03, yPie); g.lineTo(x1 - h * 0.03, yPie); g.closePath(); g.fill();
      g.strokeStyle = aguaS; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); for (let px = x1 + h * 0.03; px < x2; px += h * 0.045) { g.moveTo(px, yTop + h * 0.03); g.lineTo(px + h * 0.004, yPie - h * 0.04); } g.stroke();
    }
    copasPerfil(g, xa - h * 0.25, xa + h * 0.3, px => yTop - h * 0.1 + (px - xa) * 0.15, h, T, 622, base + h * 0.3, 9);
    copasPerfil(g, xb - h * 0.25, xb + h * 0.3, px => yTop - h * 0.1 - (px - xb) * 0.15, h, T, 623, base + h * 0.3, 9);
    // la bruma al pie
    g.fillStyle = `rgba(240,244,244,${0.75 - noche * 0.45})`; g.beginPath(); g.ellipse(x - h * 0.1, yPie, h * 1.6, h * 0.08, 0, 0, 6.283); g.fill();
    // el arcoíris en la bruma, de día
    if (noche < 0.35 && kNb < 0.5) { const a = 0.28 * (1 - noche / 0.35) * (1 - kNb * 2); ['255,80,80', '255,170,60', '255,240,90', '90,200,110', '80,140,255', '150,90,220'].forEach((c, i) => { g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = Math.max(0.6, h * 0.018); g.beginPath(); g.arc(x + h * 0.55, yPie + h * 0.12, h * (0.5 - i * 0.018), Math.PI * 1.05, Math.PI * 1.6); g.stroke(); }); }
    // el río marrón con sus remolinos, y las piedras
    g.fillStyle = rio; g.beginPath(); g.moveTo(xa - h * 0.2, yPie); g.lineTo(xb + h * 0.2, yPie); g.quadraticCurveTo(xb + h * 0.1, base + h * 0.3, xb - h * 0.6, base + h * 0.36); g.lineTo(xa + h * 0.6, base + h * 0.36); g.quadraticCurveTo(xa - h * 0.1, base + h * 0.3, xa - h * 0.2, yPie); g.closePath(); g.fill();
    g.strokeStyle = rioC; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); for (let k = 0; k < 9; k++) { const yy = yPie + h * (0.06 + k * 0.035), px = x - h * 1.5 + ((k * 0.37) % 1) * h * 2.4; g.moveTo(px, yy); g.lineTo(px + h * 0.28, yy); } g.stroke();
    for (const [u, v, r, m] of [[-1.05, 0.02, 0.22, 1], [-0.7, 0.06, 0.12, 0], [0.25, 0.04, 0.13, 0], [0.75, 0.0, 0.2, 1], [1.2, 0.08, 0.16, 0], [-0.2, 0.14, 0.09, 0], [0.5, 0.18, 0.11, 0]]) {
      const px = x + h * u, py = yPie + h * v + h * 0.06; g.fillStyle = roca; g.beginPath(); g.ellipse(px, py, h * r, h * r * 0.45, 0, Math.PI, 0); g.fill();
      g.fillStyle = m ? musgo : rocaC; g.beginPath(); g.ellipse(px - h * r * 0.15, py - h * r * 0.3, h * r * 0.6, h * r * 0.16, 0, Math.PI, 0); g.fill();
      g.fillStyle = `rgba(240,240,232,${0.7 - noche * 0.4})`; g.fillRect(px - h * r * 1.1, py - h * 0.004, h * r * 2.2, h * 0.008);
    }
  }

  // --- Naranjal: la Municipalidad nueva, naranja con los marcos negros y el letrero, la bandera en su mástil y los árboles; atrás, los
  // silos de los granos (la colonia de agricultores brasileños) y adelante el fogón de la Fiesta de la Costilla, con los costillares
  // clavados en estacas junto al fuego, como se asan durante doce horas ---
  function naranjalEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('naranjal', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarNaranjal, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x - h * 1.03, base - h * 0.84, h * 0.22, h * 0.14, t2, anim2, noche, kNb2, 0.4));
  }
  function armarNaranjal(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const naranja = paredHito('#f08a1c', noche, kNb, T), naranjaO = oscuro(naranja, 0.14), negro = colHito('#1e2226', noche, kNb, T, 0.03, 0.15), vidrio = noche > 0.3 ? luzHito(noche, 0.9) : colHito('#3a4652', noche, kNb, T, 0.05, 0.3);
    const metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35), plata = lejosHito('#d0d4d6', noche, kNb, T, 0.3), letra = noche > 0.3 ? '#ffe9a8' : colHito('#ffd23a', noche, kNb, T, 0.04, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.37 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    for (const [u, a] of [[1.15, 0.5], [1.36, 0.5], [1.57, 0.42]]) siloHito(g, x + h * u, base - h * 0.02, h * 0.09, h * a, plata, oscuro(plata, 0.15));
    copasPerfil(g, x - h * 1.85, x - h * 0.75, px => base - h * (0.62 + 0.12 * Math.sin(px * 0.09)), h, T, 631, base, 9);
    copasPerfil(g, x + h * 0.7, x + h * 1.0, px => base - h * (0.55 + 0.08 * Math.sin(px * 0.2)), h, T, 632, base, 8);
    // el cuerpo bajo de la izquierda, con el pórtico negro
    rect(x - h * 0.85, base - h * 0.3, h * 0.72, h * 0.3, naranja); rect(x - h * 0.62, base - h * 0.24, h * 0.3, h * 0.24, vidrio);
    rect(x - h * 0.9, base - h * 0.38, h * 0.62, h * 0.06, negro); for (const u of [-0.88, -0.66, -0.34]) rect(x + h * u, base - h * 0.38, h * 0.04, h * 0.38, negro);
    // el cuerpo alto con el marco negro y el letrero
    const a = x - h * 0.15, b = x + h * 0.72, yT = base - h * 0.48;
    rect(a, yT, b - a, base - yT, naranja); rect(b - h * 0.06, yT, h * 0.06, base - yT, naranjaO);
    rect(a - h * 0.04, yT - h * 0.05, b - a + h * 0.1, h * 0.06, negro); rect(b, yT - h * 0.05, h * 0.06, base - yT + h * 0.05, negro);
    textoHito(g, 'MUNICIPALIDAD', (a + b) / 2, yT + h * 0.07, (b - a) * 0.8, h * 0.07, letra, 800);
    rect(a + h * 0.1, base - h * 0.27, (b - a) * 0.7, h * 0.13, vidrio); for (let k = 1; k < 4; k++) rect(a + h * 0.1 + (b - a) * 0.7 * k / 4, base - h * 0.27, h * 0.008, h * 0.13, negro);
    rect(x - h * 1.04, base - h * 0.84, h * 0.012, h * 0.84, metal);
    // el fogón de la costilla
    const fx = x - h * 1.45, fy = base + h * 0.16, lena = colHito('#5a3a22', noche, kNb, T, 0.05, 0.3), carne = colHito('#8a3a22', noche, kNb, T, 0.04, 0.25), hueso = colHito('#e8d8b8', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, fx, fy - h * 0.05, h * 0.35, 0.5 * noche, '255,150,60');
    g.fillStyle = '#e8641e'; g.beginPath(); g.moveTo(fx - h * 0.12, fy); g.quadraticCurveTo(fx - h * 0.06, fy - h * 0.1, fx - h * 0.02, fy - h * 0.16); g.quadraticCurveTo(fx + h * 0.02, fy - h * 0.06, fx + h * 0.06, fy - h * 0.12); g.quadraticCurveTo(fx + h * 0.09, fy - h * 0.05, fx + h * 0.12, fy); g.closePath(); g.fill();
    g.fillStyle = '#ffc83a'; g.beginPath(); g.moveTo(fx - h * 0.06, fy); g.quadraticCurveTo(fx - h * 0.02, fy - h * 0.06, fx, fy - h * 0.1); g.quadraticCurveTo(fx + h * 0.03, fy - h * 0.04, fx + h * 0.06, fy); g.closePath(); g.fill();
    rect(fx - h * 0.14, fy - h * 0.01, h * 0.28, h * 0.02, lena);
    for (const dx of [-0.28, 0.26, 0.4]) { const sx = fx + dx * h; rect(sx - h * 0.006, fy - h * 0.32, h * 0.012, h * 0.34, lena); rect(sx - h * 0.05, fy - h * 0.29, h * 0.1, h * 0.18, carne);
      g.strokeStyle = hueso; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); for (let k = 0; k < 4; k++) { const yy = fy - h * (0.27 - k * 0.045); g.moveTo(sx - h * 0.045, yy); g.lineTo(sx + h * 0.045, yy); } g.stroke(); }
  }

  // --- Santa Rosa del Monday: la entrada sobre la ruta: el arco blanco de caños con los carteles verdes de bienvenida y de distancias,
  // la banquina de tierra colorada, el tanque de agua y, como los colonos gaúchos la hicieron «capital de la soja», sojales y silos ---
  function mondayEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('monday', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarMonday); }
  function armarMonday(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = colHito('#f2f2ee', noche, kNb, T, 0.05, 0.35), verdeC = colHito('#1f6a44', noche, kNb, T, 0.03, 0.2), tierra = colHito('#b8542a', noche, kNb, T, 0.08, 0.4), asf = colHito('#55585c', noche, kNb, T, 0.05, 0.3);
    const soja = colHito('#7aa84a', noche, kNb, T, 0.1, 0.45), sojaO = colHito('#56803a', noche, kNb, T, 0.1, 0.45), plata = lejosHito('#d0d4d6', noche, kNb, T, 0.3), poste = colHito('#6a6a66', noche, kNb, T, 0.08, 0.4), letra = noche > 0.3 ? '#fff6d8' : '#f4f6f2';
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    sembradoHito(g, x - h * 1.9, x - h * 0.3, base - h * 0.04, base + h * 0.3, soja, sojaO); sembradoHito(g, x + h * 0.3, x + h * 1.9, base - h * 0.04, base + h * 0.3, soja, sojaO);
    for (const [u, a] of [[-1.62, 0.4], [-1.44, 0.4], [-1.27, 0.33]]) siloHito(g, x + h * u, base - h * 0.03, h * 0.075, h * a, plata, oscuro(plata, 0.15));
    copasPerfil(g, x - h * 1.0, x - h * 0.45, px => base - h * (0.2 + 0.05 * Math.sin(px * 0.3)), h, T, 641, base - h * 0.02, 3);
    copasPerfil(g, x + h * 0.5, x + h * 1.1, px => base - h * (0.18 + 0.05 * Math.sin(px * 0.3)), h, T, 642, base - h * 0.02, 3);
    // el tanque de agua, a lo lejos
    const tq = lejosHito('#b8bcc0', noche, kNb, T, 0.3); g.strokeStyle = tq; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); g.moveTo(x + h * 1.3, base - h * 0.02); g.lineTo(x + h * 1.36, base - h * 0.4); g.moveTo(x + h * 1.48, base - h * 0.02); g.lineTo(x + h * 1.42, base - h * 0.4); g.stroke(); rect(x + h * 1.31, base - h * 0.52, h * 0.16, h * 0.13, tq);
    rutaHito(g, x, base, h, 0.32, h * 0.42, asf, colHito('#f2c21e', noche, kNb, T, 0.04, 0.3), tierra);
    // los postes de luz a lo largo de la ruta
    for (const [u, s] of [[-0.62, 1], [-0.4, 0.6], [0.66, 0.9]]) { rect(x + h * u, base - h * 0.42 * s, h * 0.012 * s, h * 0.42 * s + h * 0.04, poste); rect(x + h * u - h * 0.04 * s, base - h * 0.4 * s, h * 0.09 * s, h * 0.008, poste); }
    // el arco de caños
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.8, h * 0.032); g.lineCap = 'round'; g.beginPath();
    g.moveTo(x - h * 1.0, base + h * 0.2); g.quadraticCurveTo(x - h * 0.9, base - h * 0.78, x - h * 0.55, base - h * 0.78); g.lineTo(x + h * 0.55, base - h * 0.78); g.quadraticCurveTo(x + h * 0.9, base - h * 0.78, x + h * 1.0, base + h * 0.2); g.stroke();
    g.lineWidth = Math.max(0.5, h * 0.016); g.beginPath(); g.moveTo(x - h * 0.92, base + h * 0.2); g.lineTo(x - h * 0.85, base - h * 0.4); g.moveTo(x + h * 0.92, base + h * 0.2); g.lineTo(x + h * 0.85, base - h * 0.4); g.stroke();
    // los carteles verdes
    const cartel = (cx, w, lineas) => { rect(cx - w / 2 - h * 0.01, base - h * 0.76, w + h * 0.02, h * 0.22, blanco); rect(cx - w / 2, base - h * 0.75, w, h * 0.2, verdeC);
      lineas.forEach((l, i) => textoHito(g, l, cx, base - h * (0.71 - i * 0.06), w * 0.86, h * 0.045, letra, 700)); };
    cartel(x - h * 0.34, h * 0.48, ['BIENVENIDO A', 'SANTA ROSA', 'DEL MONDAY']); cartel(x + h * 0.32, h * 0.5, ['SANTA RITA 22 KM', 'NARANJAL 48 KM', 'MINGA GUAZÚ 60 KM']);
  }

  // --- San Alberto, «capital del agro»: el arco rojo de bienvenida sobre la avenida, con la cosechadora naranja montada arriba del
  // pilar del medio, el cantero verde, los cañaverales a los costados y, más allá, el campo sembrado ---
  function sanAlbertoEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('sanalberto', 1.1, 1.15, 1.9, t, anim, kLuz, kNb, T, yAgua, armarSanAlberto); }
  function armarSanAlberto(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const rojo = colHito('#d42a26', noche, kNb, T, 0.04, 0.3), rojoO = oscuro(rojo, 0.2), naranja = colHito('#ee8a1a', noche, kNb, T, 0.04, 0.3), negro = colHito('#222426', noche, kNb, T, 0.03, 0.15);
    const vidrio = colHito('#9ab4c4', noche, kNb, T, 0.05, 0.35), asf = colHito('#6a5a52', noche, kNb, T, 0.05, 0.3), cana = colHito('#7aa04a', noche, kNb, T, 0.1, 0.45), canaO = colHito('#55783a', noche, kNb, T, 0.1, 0.45), letra = noche > 0.3 ? '#fff4d8' : '#ffffff';
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.36 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    sembradoHito(g, x - h * 1.9, x + h * 1.9, base - h * 0.05, base + h * 0.02, colHito('#8ab05a', noche, kNb, T, 0.1, 0.45), colHito('#6a8a44', noche, kNb, T, 0.1, 0.45));
    // la avenida: dos manos y el cantero
    rutaHito(g, x, base, h, 0.34, h * 0.55, asf, null, null);
    g.fillStyle = colHito('#6a9a3a', noche, kNb, T, 0.1, 0.4); g.beginPath(); g.moveTo(x - h * 0.09, base + h * 0.34); g.lineTo(x - h * 0.006, base); g.lineTo(x + h * 0.006, base); g.lineTo(x + h * 0.09, base + h * 0.34); g.closePath(); g.fill();
    // los cañaverales
    const R = semilla(651); for (const [a, b] of [[-1.9, -0.62], [0.62, 1.9]]) for (let px = x + h * a; px < x + h * b; px += h * 0.022) { const top = base - h * (0.22 + R() * 0.1);
      g.strokeStyle = R() < 0.5 ? cana : canaO; g.lineWidth = Math.max(0.4, h * 0.01); g.beginPath(); g.moveTo(px, base + h * 0.06); g.lineTo(px + h * 0.01, top); g.stroke();
      g.beginPath(); g.moveTo(px + h * 0.01, top + h * 0.03); g.quadraticCurveTo(px + h * 0.05, top - h * 0.02, px + h * 0.07, top + h * 0.04); g.moveTo(px + h * 0.01, top + h * 0.05); g.quadraticCurveTo(px - h * 0.03, top, px - h * 0.06, top + h * 0.06); g.stroke(); }
    // el arco: los pilares de los costados, la viga con las letras y el pilar redondo del medio
    const yV = base - h * 0.62, yV2 = base - h * 0.52;
    for (const s of [-1, 1]) { rect(x + s * h * 1.12 - h * 0.05, yV, h * 0.1, base - yV + h * 0.06, rojo); rect(x + s * h * 1.12 + h * 0.02, yV, h * 0.03, base - yV + h * 0.06, rojoO); }
    rect(x - h * 1.2, yV, h * 2.4, yV2 - yV, rojo); rect(x - h * 1.2, yV2 - h * 0.012, h * 2.4, h * 0.012, rojoO);
    textoHito(g, 'BIENVENIDOS A SAN ALBERTO', x - h * 0.6, (yV + yV2) / 2, h * 0.95, h * 0.07, letra, 800); textoHito(g, 'CAPITAL DEL AGRO', x + h * 0.62, (yV + yV2) / 2, h * 0.85, h * 0.075, letra, 800);
    rect(x - h * 0.07, yV - h * 0.12, h * 0.14, base - yV + h * 0.16, rojo); rect(x + h * 0.02, yV - h * 0.12, h * 0.05, base - yV + h * 0.16, rojoO);
    rect(x - h * 0.05, base - h * 0.4, h * 0.1, h * 0.14, colHito('#f4f2ea', noche, kNb, T, 0.05, 0.35));
    // la cosechadora, de frente: la cabina vidriada, el cuerpo naranja, las ruedas grandes y el cabezal
    const cy = yV - h * 0.12;
    rect(x - h * 0.22, cy - h * 0.22, h * 0.44, h * 0.16, naranja); rect(x - h * 0.12, cy - h * 0.38, h * 0.24, h * 0.17, naranja); rect(x - h * 0.1, cy - h * 0.36, h * 0.2, h * 0.11, vidrio);
    rect(x - h * 0.14, cy - h * 0.4, h * 0.28, h * 0.03, negro);
    for (const s of [-1, 1]) rect(x + s * h * 0.19 - h * 0.05, cy - h * 0.14, h * 0.1, h * 0.17, negro);
    rect(x - h * 0.3, cy - h * 0.05, h * 0.6, h * 0.045, naranja); rect(x - h * 0.3, cy - h * 0.012, h * 0.6, h * 0.012, oscuro(naranja, 0.25));
  }

  // --- Itakyry: las letras blancas «ROHAYHU ITAKYRY» con el corazón rojo, en la plaza bajo los árboles; al costado, la guampa gigante
  // de la plazoleta del Tereré, y las piedras que le dan nombre (ita kyry) ---
  function itakyryEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('itakyry', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarItakyry); }
  function armarItakyry(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = noche > 0.3 ? '#fff6e0' : colHito('#f6f6f2', noche, kNb, T, 0.04, 0.3), sombra = colHito('#a8aaa8', noche, kNb, T, 0.05, 0.4), rojo = colHito('#e01e2a', noche, kNb, T, 0.03, 0.25);
    const losa = colHito('#8a8c8a', noche, kNb, T, 0.06, 0.4), piso = colHito('#b0a89a', noche, kNb, T, 0.08, 0.45), bronce = colHito('#6a4a2a', noche, kNb, T, 0.04, 0.3), yerba = colHito('#7a7a3a', noche, kNb, T, 0.05, 0.3), piedra = colHito('#8a847a', noche, kNb, T, 0.06, 0.4);
    if (noche > 0.05) halo(g, x - h * 0.1, base - h * 0.25, h * 0.55, 0.42 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    copasPerfil(g, x - h * 1.9, x + h * 1.9, px => base - h * (0.62 + 0.14 * Math.sin(px * 0.07) + 0.05 * Math.sin(px * 0.31)), h, T, 661, base - h * 0.18, 7);
    rect(x - h * 1.6, base - h * 0.4, h * 0.03, h * 0.4, colHito('#5a4636', noche, kNb, T, 0.05, 0.3)); rect(x + h * 1.45, base - h * 0.36, h * 0.03, h * 0.36, colHito('#5a4636', noche, kNb, T, 0.05, 0.3));
    g.fillStyle = piso; g.beginPath(); g.moveTo(x - h * 1.2, base + h * 0.12); g.lineTo(x - h * 0.8, base - h * 0.04); g.lineTo(x + h * 0.8, base - h * 0.04); g.lineTo(x + h * 1.2, base + h * 0.12); g.closePath(); g.fill();
    // la losa y las letras con su espesor
    rect(x - h * 0.72, base - h * 0.06, h * 1.3, h * 0.07, losa);
    const letras = (txt, cx, cy, w, al) => { textoHito(g, txt, cx + h * 0.012, cy + h * 0.01, w, al, sombra, 900); textoHito(g, txt, cx, cy, w, al, blanco, 900); };
    letras('ITAKYRY', x - h * 0.08, base - h * 0.15, h * 1.0, h * 0.17);
    const y1 = base - h * 0.37; letras('R', x - h * 0.5, y1, h * 0.12, h * 0.2); letras('HAYHU', x + h * 0.1, y1, h * 0.72, h * 0.2);
    g.fillStyle = rojo; const hx = x - h * 0.33, hy = y1 - h * 0.03, r = h * 0.05; g.beginPath(); g.moveTo(hx, hy + r * 2.1); g.bezierCurveTo(hx - r * 2.4, hy + r * 0.6, hx - r * 1.4, hy - r * 1.5, hx, hy - r * 0.2); g.bezierCurveTo(hx + r * 1.4, hy - r * 1.5, hx + r * 2.4, hy + r * 0.6, hx, hy + r * 2.1); g.fill();
    // la guampa gigante con la bombilla, de la plazoleta del Tereré (Itakyry hace el Festival Internacional del Tereré)
    const gx = x + h * 0.98, gy = base + h * 0.02, cuero = colHito('#8a5a32', noche, kNb, T, 0.05, 0.3), plata = colHito('#d0d4d8', noche, kNb, T, 0.06, 0.35);
    rect(gx - h * 0.16, gy - h * 0.05, h * 0.32, h * 0.06, piedra);
    g.fillStyle = cuero; g.beginPath(); g.moveTo(gx - h * 0.12, gy - h * 0.05); g.lineTo(gx - h * 0.15, gy - h * 0.5); g.lineTo(gx + h * 0.15, gy - h * 0.5); g.lineTo(gx + h * 0.12, gy - h * 0.05); g.closePath(); g.fill();
    rect(gx + h * 0.05, gy - h * 0.5, h * 0.1, h * 0.45, oscuro(cuero, 0.2)); for (const v of [0.12, 0.43]) rect(gx - h * 0.155, gy - h * v - h * 0.02, h * 0.31, h * 0.03, plata);
    g.fillStyle = yerba; g.beginPath(); g.ellipse(gx, gy - h * 0.5, h * 0.15, h * 0.03, 0, 0, 6.283); g.fill();
    g.strokeStyle = plata; g.lineWidth = Math.max(0.6, h * 0.02); g.lineCap = 'round'; g.beginPath(); g.moveTo(gx - h * 0.03, gy - h * 0.48); g.lineTo(gx + h * 0.08, gy - h * 0.8); g.lineTo(gx + h * 0.13, gy - h * 0.82); g.stroke();
    // las piedras
    for (const [u, rr] of [[-1.05, 0.09], [-0.92, 0.06], [1.25, 0.08], [0.7, 0.05]]) { g.fillStyle = piedra; g.beginPath(); g.ellipse(x + h * u, base + h * 0.06, h * rr, h * rr * 0.6, 0, Math.PI, 0); g.fill(); }
  }

  // --- Cambyretá: la costanera nueva sobre el Paraná (el lago de Yacyretá): la vereda de baldosas coloradas que se va en curva por la
  // orilla, los canteros de pasto, la fila de faroles, los bancos y la baranda de vidrio del mirador, con la ciudad al fondo ---
  function cambyretaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('cambyreta', 1.35, 0.75, 1.9, t, anim, kLuz, kNb, T, yAgua, armarCambyreta); }
  function armarCambyreta(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const baldosa = colHito('#c0583e', noche, kNb, T, 0.06, 0.4), baldosaC = colHito('#e0a888', noche, kNb, T, 0.06, 0.4), pasto = colHito('#6aa04a', noche, kNb, T, 0.1, 0.45), poste = colHito('#5a5e62', noche, kNb, T, 0.05, 0.3);
    const marco = colHito('#2a3a5a', noche, kNb, T, 0.04, 0.25), banco = colHito('#8a6a48', noche, kNb, T, 0.05, 0.3), agua = colHito('#5a8ab0', noche, kNb, T, 0.08, 0.5);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el agua a la derecha, detrás de la orilla
    g.fillStyle = agua; g.beginPath(); g.moveTo(x + h * 0.3, base - h * 0.02); g.lineTo(x + h * 1.9, base - h * 0.02); g.lineTo(x + h * 1.9, base + h * 0.3); g.lineTo(x + h * 1.3, base + h * 0.3); g.closePath(); g.fill();
    g.strokeStyle = claro(agua, 0.25); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 0; k < 5; k++) { const yy = base + h * (0.03 + k * 0.055); g.moveTo(x + h * (0.8 + k * 0.12), yy); g.lineTo(x + h * (1.1 + k * 0.12), yy); } g.stroke();
    // el pasto y la vereda colorada en curva
    g.fillStyle = pasto; g.beginPath(); g.moveTo(x - h * 1.9, base + h * 0.35); g.lineTo(x - h * 1.9, base - h * 0.03); g.lineTo(x + h * 0.4, base - h * 0.03); g.quadraticCurveTo(x + h * 0.8, base + h * 0.1, x + h * 1.3, base + h * 0.35); g.closePath(); g.fill();
    g.fillStyle = baldosa; g.beginPath(); g.moveTo(x - h * 1.5, base + h * 0.35); g.quadraticCurveTo(x - h * 0.4, base + h * 0.05, x + h * 0.25, base - h * 0.03); g.lineTo(x + h * 0.36, base - h * 0.03); g.quadraticCurveTo(x + h * 0.6, base + h * 0.12, x + h * 1.05, base + h * 0.35); g.closePath(); g.fill();
    g.strokeStyle = baldosaC; g.lineWidth = Math.max(0.5, h * 0.012); g.beginPath(); g.moveTo(x - h * 0.6, base + h * 0.35); g.quadraticCurveTo(x - h * 0.0, base + h * 0.08, x + h * 0.3, base - h * 0.03); g.stroke();
    // los faroles a lo largo de la orilla
    for (const [u, v, s] of [[0.98, 0.3, 1], [0.7, 0.16, 0.75], [0.52, 0.07, 0.55], [0.42, 0.01, 0.4]]) { const px = x + h * u, py = base + h * v, al = h * 0.5 * s;
      rect(px - h * 0.006 * s, py - al, Math.max(0.6, h * 0.012 * s), al, poste); rect(px - h * 0.03 * s, py - al - h * 0.01, h * 0.06 * s, h * 0.012 * s, poste);
      if (noche > 0.3) halo(g, px, py - al, h * 0.12 * s + 2, 0.7 * noche, '255,225,160'); }
    // los bancos sobre el pasto
    for (const [u, v, s] of [[-1.2, 0.1, 1], [-0.55, 0.0, 0.7]]) { rect(x + h * u, base + h * v - h * 0.05 * s, h * 0.18 * s, h * 0.02 * s, banco); rect(x + h * u, base + h * v - h * 0.1 * s, h * 0.18 * s, h * 0.015 * s, banco); }
    copasPerfil(g, x - h * 1.85, x - h * 0.9, px => base - h * (0.4 + 0.08 * Math.sin(px * 0.2)), h, T, 671, base - h * 0.04, 6);
    // la baranda de vidrio del mirador, adelante a la izquierda
    const v1 = x - h * 1.85, v2 = x - h * 0.95, vy = base + h * 0.36; g.fillStyle = 'rgba(170,200,215,0.35)'; g.fillRect(v1, vy - h * 0.16, v2 - v1, h * 0.16);
    rect(v1, vy - h * 0.17, v2 - v1, h * 0.022, marco); for (let px = v1; px <= v2; px += h * 0.3) rect(px, vy - h * 0.17, h * 0.022, h * 0.17, marco);
  }

  // --- Capitán Miranda: el monumento de la entrada, el panel alto de marco dorado con el relieve de los héroes, la bandera, el sol, el
  // campo y el escudo, sobre la plazoleta con su baranda; al costado, los invernaderos y las huertas de la «capital hortícola» ---
  function mirandaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('miranda', 1.1, 1.25, 1.9, t, anim, kLuz, kNb, T, yAgua, armarMiranda); }
  function armarMiranda(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const oro = colHito('#c8962a', noche, kNb, T, 0.04, 0.35), oroO = oscuro(oro, 0.25), cielo = colHito('#b8d4e8', noche, kNb, T, 0.05, 0.4), bronce = colHito('#9a6a3a', noche, kNb, T, 0.04, 0.35), bronceC = claro(bronce, 0.2);
    const muro = paredHito('#d8b070', noche, kNb, T), negro = colHito('#2a2c2e', noche, kNb, T, 0.03, 0.2), azul = colHito('#1e3a7a', noche, kNb, T, 0.03, 0.25), plastico = colHito('#eef0ee', noche, kNb, T, 0.06, 0.45), huerta = colHito('#5a9a3a', noche, kNb, T, 0.1, 0.45), surco = colHito('#8a5a3a', noche, kNb, T, 0.08, 0.4);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.42 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // las huertas y los invernaderos (túneles de plástico)
    sembradoHito(g, x - h * 1.9, x - h * 0.75, base - h * 0.02, base + h * 0.25, huerta, surco);
    for (const [u, w, a] of [[-1.7, 0.28, 0.2], [-1.38, 0.28, 0.2], [-1.06, 0.24, 0.17]]) { const px = x + h * u; g.fillStyle = plastico; g.beginPath(); g.moveTo(px - h * w / 2, base); g.lineTo(px - h * w / 2, base - h * a * 0.6); g.quadraticCurveTo(px, base - h * a * 1.35, px + h * w / 2, base - h * a * 0.6); g.lineTo(px + h * w / 2, base); g.closePath(); g.fill();
      g.strokeStyle = oscuro(plastico, 0.12); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 1; k < 4; k++) { const xx = px - h * w / 2 + h * w * k / 4; g.moveTo(xx, base); g.lineTo(xx, base - h * a * 0.95); } g.stroke(); }
    copasPerfil(g, x + h * 0.85, x + h * 1.9, px => base - h * (0.32 + 0.06 * Math.sin(px * 0.25)), h, T, 681, base, 5);
    // la plazoleta: el muro con la baranda
    rect(x - h * 0.75, base - h * 0.16, h * 1.5, h * 0.16, muro); rect(x - h * 0.78, base - h * 0.18, h * 1.56, h * 0.025, oscuro(muro, 0.15));
    g.strokeStyle = negro; g.lineWidth = Math.max(0.4, h * 0.007); g.beginPath(); g.moveTo(x - h * 0.75, base - h * 0.28); g.lineTo(x + h * 0.75, base - h * 0.28); for (let px = x - h * 0.75; px <= x + h * 0.76; px += h * 0.05) { g.moveTo(px, base - h * 0.28); g.lineTo(px, base - h * 0.18); } g.stroke();
    // el panel con su marco dorado, un poco más angosto arriba
    const a = x - h * 0.24, b = x + h * 0.22, yT = base - h * 1.2, yB = base - h * 0.17;
    g.fillStyle = oro; g.beginPath(); g.moveTo(a, yB); g.lineTo(a + h * 0.03, yT); g.lineTo(b - h * 0.01, yT - h * 0.04); g.lineTo(b, yB); g.closePath(); g.fill();
    rect(b - h * 0.04, yT, h * 0.04, yB - yT, oroO);
    const i1 = a + h * 0.05, i2 = b - h * 0.06; rect(i1, yT + h * 0.12, i2 - i1, yB - yT - h * 0.16, cielo);
    rect(i1 - h * 0.005, yT + h * 0.02, i2 - i1 + h * 0.01, h * 0.085, azul); textoHito(g, 'CAPITÁN MIRANDA', (i1 + i2) / 2, yT + h * 0.065, (i2 - i1) * 0.92, h * 0.05, '#f4f0e0', 800);
    // el relieve: la bandera, el sol, los héroes, el edificio y el campo
    const fy = yT + h * 0.18; [['#d52b1e', 0], ['#ffffff', 1], ['#0038a8', 2]].forEach(([c, j]) => rect(i1 + h * 0.02, fy + j * h * 0.03, h * 0.17, h * 0.03, colHito(c, noche, kNb, T, 0.06, 0.4)));
    g.fillStyle = colHito('#f2c230', noche, kNb, T, 0.04, 0.35); g.beginPath(); g.arc(i2 - h * 0.08, fy + h * 0.04, h * 0.05, 0, 6.283); g.fill();
    for (const [u, v] of [[0.2, 0.42], [0.45, 0.38], [0.72, 0.44], [0.32, 0.56], [0.6, 0.55]]) { const px = i1 + (i2 - i1) * u, py = yT + h * v; g.fillStyle = bronce; g.beginPath(); g.arc(px, py, h * 0.035, 0, 6.283); g.fill(); g.fillRect(px - h * 0.05, py + h * 0.03, h * 0.1, h * 0.08); g.fillStyle = bronceC; g.fillRect(px - h * 0.05, py + h * 0.03, h * 0.02, h * 0.08); }
    rect(i1 + h * 0.18, yB - h * 0.3, h * 0.16, h * 0.1, colHito('#e8e2d0', noche, kNb, T, 0.05, 0.4)); rect(i1, yB - h * 0.2, i2 - i1, h * 0.17, colHito('#6a9a3a', noche, kNb, T, 0.06, 0.4));
    g.strokeStyle = colHito('#4a7a2a', noche, kNb, T, 0.06, 0.4); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 0; k < 4; k++) { const yy = yB - h * (0.17 - k * 0.04); g.moveTo(i1, yy); g.lineTo(i2, yy); } g.stroke();
    // el escudo al pie
    g.fillStyle = colHito('#f4f2ea', noche, kNb, T, 0.05, 0.35); g.beginPath(); g.moveTo(x - h * 0.06, yB - h * 0.02); g.lineTo(x + h * 0.06, yB - h * 0.02); g.lineTo(x + h * 0.06, yB + h * 0.04); g.quadraticCurveTo(x, yB + h * 0.1, x - h * 0.06, yB + h * 0.04); g.closePath(); g.fill();
    g.fillStyle = colHito('#2a8a3a', noche, kNb, T, 0.04, 0.3); g.beginPath(); g.arc(x, yB + h * 0.02, h * 0.03, 0, 6.283); g.fill();
  }

  // --- Carmen del Paraná: la costanera sobre el Paraná: la vereda que sigue la orilla con la baranda blanca de hormigón, el quincho de
  // paja con su banco y, como es la capital del arroz, a lo lejos los arrozales y los silos de una arrocera ---
  function carmenEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('carmen', 1.1, 0.85, 1.9, t, anim, kLuz, kNb, T, yAgua, armarCarmen); }
  function armarCarmen(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = colHito('#f2f0ea', noche, kNb, T, 0.06, 0.4), blancoO = oscuro(blanco, 0.14), arena = colHito('#e2c89a', noche, kNb, T, 0.08, 0.45), pasto = colHito('#6aa04a', noche, kNb, T, 0.1, 0.45), agua = colHito('#4a8ab8', noche, kNb, T, 0.08, 0.5);
    const paja = colHito('#c8a060', noche, kNb, T, 0.05, 0.35), pajaO = oscuro(paja, 0.25), madera = colHito('#6a4a2a', noche, kNb, T, 0.05, 0.3), plata = lejosHito('#d4d6d6', noche, kNb, T, 0.3), arroz = colHito('#8ac05a', noche, kNb, T, 0.1, 0.45);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el río a la izquierda, ancho como un mar
    g.fillStyle = agua; g.beginPath(); g.moveTo(x - h * 1.9, base - h * 0.06); g.lineTo(x - h * 0.2, base - h * 0.06); g.lineTo(x - h * 1.1, base + h * 0.36); g.lineTo(x - h * 1.9, base + h * 0.36); g.closePath(); g.fill();
    g.strokeStyle = claro(agua, 0.25); g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = 0; k < 6; k++) { const yy = base + h * (-0.02 + k * 0.06), px = x - h * (1.75 - (k % 3) * 0.2); g.moveTo(px, yy); g.lineTo(px + h * 0.25, yy); } g.stroke();
    // los arrozales y la arrocera, lejos a la derecha
    sembradoHito(g, x + h * 0.4, x + h * 1.9, base - h * 0.06, base + h * 0.02, arroz, colHito('#9ac8c8', noche, kNb, T, 0.1, 0.45));
    for (const [u, a] of [[1.3, 0.36], [1.47, 0.36], [1.64, 0.3]]) siloHito(g, x + h * u, base - h * 0.04, h * 0.075, h * a, plata, oscuro(plata, 0.15));
    rect(x + h * 0.95, base - h * 0.24, h * 0.24, h * 0.2, plata); rect(x + h * 0.93, base - h * 0.26, h * 0.28, h * 0.03, oscuro(plata, 0.2));
    // el pasto, la vereda y la baranda que acompaña la curva de la orilla
    g.fillStyle = pasto; g.beginPath(); g.moveTo(x - h * 0.2, base - h * 0.06); g.lineTo(x + h * 1.9, base - h * 0.06); g.lineTo(x + h * 1.9, base + h * 0.36); g.lineTo(x - h * 1.1, base + h * 0.36); g.closePath(); g.fill();
    g.fillStyle = arena; g.beginPath(); g.moveTo(x - h * 0.85, base + h * 0.36); g.quadraticCurveTo(x - h * 0.4, base + h * 0.05, x - h * 0.12, base - h * 0.06); g.lineTo(x + h * 0.0, base - h * 0.06); g.quadraticCurveTo(x + h * 0.0, base + h * 0.12, x + h * 0.45, base + h * 0.36); g.closePath(); g.fill();
    const P = u => [x - h * (1.05 - 0.9 * u) + h * 0.12 * u * u, base + h * (0.34 - 0.4 * u)], alto = u => h * 0.14 * (1 - u * 0.75);
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.6, h * 0.018); g.beginPath(); for (let k = 0; k <= 14; k++) { const [px, py] = P(k / 14); k ? g.lineTo(px, py - alto(k / 14)) : g.moveTo(px, py - alto(0)); } g.stroke();
    g.lineWidth = Math.max(0.4, h * 0.009); g.beginPath(); for (let k = 0; k <= 14; k++) { const [px, py] = P(k / 14); k ? g.lineTo(px, py - alto(k / 14) * 0.5) : g.moveTo(px, py - alto(0) * 0.5); } g.stroke();
    for (let k = 0; k <= 14; k++) { const u = k / 14, [px, py] = P(u); rect(px - h * 0.012 * (1 - u * 0.6), py - alto(u), h * 0.024 * (1 - u * 0.6), alto(u), k % 2 ? blancoO : blanco); }
    // el quincho de paja con su banco
    const qx = x + h * 0.85, qy = base + h * 0.22; rect(qx - h * 0.015, qy - h * 0.5, h * 0.03, h * 0.5, madera);
    g.fillStyle = paja; g.beginPath(); g.moveTo(qx - h * 0.34, qy - h * 0.4); g.lineTo(qx, qy - h * 0.66); g.lineTo(qx + h * 0.34, qy - h * 0.4); g.closePath(); g.fill();
    g.strokeStyle = pajaO; g.lineWidth = Math.max(0.4, h * 0.006); g.beginPath(); for (let k = -6; k <= 6; k++) { g.moveTo(qx, qy - h * 0.66); g.lineTo(qx + k * h * 0.055, qy - h * 0.39); } g.stroke();
    g.beginPath(); g.moveTo(qx - h * 0.35, qy - h * 0.4); for (let k = -7; k <= 7; k++) g.lineTo(qx + k * h * 0.048, qy - h * (k % 2 ? 0.37 : 0.4)); g.stroke();
    rect(qx - h * 0.18, qy - h * 0.1, h * 0.36, h * 0.025, madera); rect(qx - h * 0.18, qy - h * 0.18, h * 0.36, h * 0.02, madera); rect(qx - h * 0.16, qy - h * 0.1, h * 0.02, h * 0.1, madera); rect(qx + h * 0.14, qy - h * 0.1, h * 0.02, h * 0.1, madera);
  }

  // --- Fram, «capital del trigo»: el letrero de colores «Fram.» con «capital del desarrollo» y los rombos, sobre su base de mármol y el
  // cantero de piedra, entre las banderas de Paraguay y de Rio Grande do Sul; atrás, la iglesia ortodoxa de los colonos ucranianos con
  // sus cúpulas de cebolla, y el trigal dorado ---
  function framEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('fram', 1.1, 1.0, 1.9, t, anim, kLuz, kNb, T, yAgua, armarFram, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x - h * 0.968, base - h * 0.88, h * 0.22, h * 0.14, t2, anim2, noche, kNb2, 0.2));
  }
  function armarFram(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV } = herrHito(g, h);
    const blanco = colHito('#f6f6f2', noche, kNb, T, 0.04, 0.3), marmol = colHito('#e8e6e0', noche, kNb, T, 0.05, 0.35), piedra = colHito('#8a6a52', noche, kNb, T, 0.06, 0.4), tierra = colHito('#3a2e26', noche, kNb, T, 0.05, 0.3), gris = colHito('#4a4e56', noche, kNb, T, 0.04, 0.3);
    const metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35), trigo = colHito('#d8b04a', noche, kNb, T, 0.08, 0.45), trigoO = oscuro(trigo, 0.18), pared = lejosHito('#f2efe6', noche, kNb, T, 0.25), cupula = lejosHito('#3a7a9a', noche, kNb, T, 0.25), oroC = lejosHito('#e0b030', noche, kNb, T, 0.2);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.42 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    sembradoHito(g, x - h * 1.9, x - h * 0.9, base - h * 0.05, base + h * 0.2, trigo, trigoO);
    // la iglesia ortodoxa, atrás a la derecha
    const ix = x + h * 1.4, iy = base - h * 0.02; rect(ix - h * 0.25, iy - h * 0.3, h * 0.5, h * 0.3, pared); rect(ix - h * 0.07, iy - h * 0.48, h * 0.14, h * 0.18, pared);
    const cebolla = (cx, cy, r) => { g.fillStyle = cupula; g.beginPath(); g.moveTo(cx - r, cy); g.bezierCurveTo(cx - r * 1.3, cy - r * 1.2, cx - r * 0.2, cy - r * 1.4, cx, cy - r * 2.1); g.bezierCurveTo(cx + r * 0.2, cy - r * 1.4, cx + r * 1.3, cy - r * 1.2, cx + r, cy); g.closePath(); g.fill();
      g.strokeStyle = oroC; g.lineWidth = Math.max(0.4, r * 0.15); g.beginPath(); g.moveTo(cx, cy - r * 2.1); g.lineTo(cx, cy - r * 2.7); g.moveTo(cx - r * 0.3, cy - r * 2.45); g.lineTo(cx + r * 0.3, cy - r * 2.45); g.stroke(); };
    cebolla(ix, iy - h * 0.48, h * 0.07); cebolla(ix - h * 0.18, iy - h * 0.3, h * 0.045); cebolla(ix + h * 0.18, iy - h * 0.3, h * 0.045);
    g.fillStyle = noche > 0.3 ? luzHito(noche) : lejosHito('#5a6470', noche, kNb, T, 0.25); arcoV(ix, iy, h * 0.08, h * 0.16);
    copasPerfil(g, x - h * 0.85, x - h * 0.35, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.2)), h, T, 691, base - h * 0.08, 8);
    copasPerfil(g, x + h * 0.45, x + h * 0.95, px => base - h * (0.5 + 0.08 * Math.sin(px * 0.2)), h, T, 692, base - h * 0.08, 7);
    // el cantero de piedra, la base de mármol y el marco blanco
    g.fillStyle = piedra; g.beginPath(); g.moveTo(x - h * 0.95, base + h * 0.18); g.lineTo(x - h * 0.7, base - h * 0.02); g.lineTo(x + h * 0.7, base - h * 0.02); g.lineTo(x + h * 0.95, base + h * 0.18); g.closePath(); g.fill();
    g.fillStyle = tierra; g.beginPath(); g.moveTo(x - h * 0.82, base + h * 0.16); g.lineTo(x - h * 0.64, base + h * 0.01); g.lineTo(x + h * 0.64, base + h * 0.01); g.lineTo(x + h * 0.82, base + h * 0.16); g.closePath(); g.fill();
    rect(x - h * 0.52, base - h * 0.07, h * 1.04, h * 0.09, marmol); rect(x - h * 0.52, base - h * 0.01, h * 1.04, h * 0.03, oscuro(marmol, 0.15));
    for (const s of [-1, 1]) rect(x + s * h * 0.44 - h * 0.015, base - h * 0.42, h * 0.03, h * 0.36, blanco);
    rect(x - h * 0.47, base - h * 0.43, h * 0.94, h * 0.08, gris); textoHito(g, 'capital del desarrollo', x, base - h * 0.39, h * 0.86, h * 0.06, '#f4f4f0', 700);
    ['#f2c230', '#e86a2a', '#3a6ad0', '#d8262a', '#5aaa3a'].forEach((c, i) => { const px = x + h * (-0.28 + i * 0.14), py = base - h * 0.23, r = h * 0.05; g.fillStyle = blanco; g.beginPath(); g.moveTo(px, py - r * 1.25); g.lineTo(px + r * 1.25, py); g.lineTo(px, py + r * 1.25); g.lineTo(px - r * 1.25, py); g.closePath(); g.fill();
      g.fillStyle = colHito(c, noche, kNb, T, 0.04, 0.3); g.beginPath(); g.moveTo(px, py - r); g.lineTo(px + r, py); g.lineTo(px, py + r); g.lineTo(px - r, py); g.closePath(); g.fill(); });
    // las letras de colores
    [['F', '#d8262a', -0.36, 0.17], ['r', '#e86a2a', -0.19, 0.12], ['a', '#5aaa3a', -0.04, 0.13], ['m', '#3a6ad0', 0.16, 0.2], ['.', '#f2c230', 0.32, 0.05]].forEach(([l, c, u, w]) => {
      textoHito(g, l, x + h * u, base - h * 0.55, h * w + h * 0.03, h * 0.24, blanco, 900); textoHito(g, l, x + h * u, base - h * 0.55, h * w, h * 0.21, colHito(c, noche, kNb, T, 0.03, 0.25), 900); });
    // los mástiles; la bandera de Rio Grande do Sul
    rect(x - h * 0.98, base - h * 0.88, h * 0.012, h * 0.9, metal); rect(x + h * 0.98, base - h * 0.84, h * 0.012, h * 0.86, metal);
    banderaRS(g, x + h * 0.992, base - h * 0.84, h * 0.22, h * 0.15, noche, kNb, T);
  }

  // --- Natalio, «capital de la soja»: el arco de la entrada sobre la ruta, el cartel verde con letras amarillas de bienvenida y los años
  // del distrito, la ruta de doble línea amarilla entre el monte, dos motos y, a un costado, el sojal y el silo ---
  function natalioEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('natalio', 1.1, 1.0, 1.9, t, anim, kLuz, kNb, T, yAgua, armarNatalio); }
  function armarNatalio(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const cano = colHito('#c89a3a', noche, kNb, T, 0.05, 0.35), verdeC = colHito('#2a5a3a', noche, kNb, T, 0.03, 0.2), amar = noche > 0.3 ? '#ffe9a0' : colHito('#f2d23a', noche, kNb, T, 0.03, 0.2), asf = colHito('#5a5c60', noche, kNb, T, 0.05, 0.3);
    const banq = colHito('#6aa04a', noche, kNb, T, 0.1, 0.45), soja = colHito('#7aa84a', noche, kNb, T, 0.1, 0.45), plata = lejosHito('#d0d4d6', noche, kNb, T, 0.3), moto = colHito('#2a2c30', noche, kNb, T, 0.03, 0.2);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    sembradoHito(g, x - h * 1.9, x - h * 1.1, base - h * 0.05, base + h * 0.2, soja, oscuro(soja, 0.2)); siloHito(g, x - h * 1.5, base - h * 0.03, h * 0.08, h * 0.38, plata, oscuro(plata, 0.15));
    copasPerfil(g, x - h * 1.1, x - h * 0.12, px => base - h * (0.5 + 0.12 * Math.sin(px * 0.15) - 0.3 * Math.max(0, 1 - Math.abs(px - x) / (h * 0.3))), h, T, 701, base, 8);
    copasPerfil(g, x + h * 0.12, x + h * 1.9, px => base - h * (0.55 + 0.12 * Math.sin(px * 0.12) - 0.3 * Math.max(0, 1 - Math.abs(px - x) / (h * 0.3))), h, T, 702, base, 8);
    rutaHito(g, x, base, h, 0.34, h * 0.4, asf, amar, banq, true);
    // las motos
    for (const [u, v, s] of [[0.04, 0.05, 0.5], [0.1, 0.0, 0.35]]) { const px = x + h * u, py = base + h * v; rect(px - h * 0.02 * s, py - h * 0.14 * s, h * 0.04 * s, h * 0.14 * s, moto); g.fillStyle = moto; g.beginPath(); g.arc(px, py - h * 0.18 * s, h * 0.025 * s, 0, 6.283); g.fill(); if (noche > 0.3) halo(g, px, py - h * 0.1 * s, h * 0.06 * s + 1, 0.8 * noche, '255,80,60'); }
    // el arco de caño
    g.strokeStyle = cano; g.lineWidth = Math.max(0.7, h * 0.022); g.lineCap = 'round'; g.beginPath();
    g.moveTo(x - h * 0.78, base + h * 0.12); g.lineTo(x - h * 0.78, base - h * 0.66); g.quadraticCurveTo(x - h * 0.78, base - h * 0.74, x - h * 0.68, base - h * 0.74); g.lineTo(x + h * 0.68, base - h * 0.74); g.quadraticCurveTo(x + h * 0.78, base - h * 0.74, x + h * 0.78, base - h * 0.66); g.lineTo(x + h * 0.78, base + h * 0.12); g.stroke();
    // el cartel
    const c1 = x - h * 0.4, c2 = x + h * 0.22, cy = base - h * 0.95; rect(c1, cy, c2 - c1, h * 0.17, verdeC); rect(c1, cy + h * 0.16, c2 - c1, h * 0.012, amar);
    textoHito(g, 'BIENVENIDOS AL DISTRITO DE', (c1 + c2) / 2, cy + h * 0.025, (c2 - c1) * 0.85, h * 0.03, '#f4f4ee', 700);
    textoHito(g, 'NATALIO', (c1 + c2) / 2, cy + h * 0.085, (c2 - c1) * 0.8, h * 0.085, amar, 900); textoHito(g, 'CAPITAL DE LA SOJA', (c1 + c2) / 2, cy + h * 0.14, (c2 - c1) * 0.6, h * 0.025, '#f4f4ee', 700);
    rect(c2 + h * 0.01, cy, h * 0.16, h * 0.17, verdeC); textoHito(g, '42', c2 + h * 0.09, cy + h * 0.065, h * 0.1, h * 0.08, '#f4f4ee', 900); textoHito(g, 'años', c2 + h * 0.09, cy + h * 0.13, h * 0.1, h * 0.035, '#f4f4ee', 700);
    g.strokeStyle = cano; g.lineWidth = Math.max(0.5, h * 0.01); g.beginPath(); g.moveTo(c1 + h * 0.05, base - h * 0.74); g.lineTo(c1 + h * 0.05, cy + h * 0.17); g.moveTo(c2 + h * 0.1, base - h * 0.74); g.lineTo(c2 + h * 0.1, cy + h * 0.17); g.stroke();
  }

  // --- Capitán Meza: la Municipalidad de ladrillo con su torre cilíndrica roja, el alero de madera, el busto en su pedestal, las banderas
  // y las palmeras; a la izquierda, el Salto Nimman: la caída ancha y baja sobre las piedras, la olla de agua marrón y la baranda de
  // madera del mirador, entre el monte ---
  function mezaEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('meza', 1.1, 1.0, 1.9, t, anim, kLuz, kNb, T, yAgua, armarMeza, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x - h * 0.03, base - h * 0.86, h * 0.2, h * 0.13, t2, anim2, noche, kNb2, 0.7));
  }
  function armarMeza(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const ladrillo = paredHito('#d88a6a', noche, kNb, T), ladrilloO = oscuro(ladrillo, 0.14), torre = colHito('#c8442e', noche, kNb, T, 0.05, 0.35), madera = colHito('#7a4a2a', noche, kNb, T, 0.05, 0.3), cartel = colHito('#e8d8b8', noche, kNb, T, 0.05, 0.35);
    const vidrio = noche > 0.3 ? luzHito(noche, 0.9) : colHito('#3a4048', noche, kNb, T, 0.05, 0.3), blanco = colHito('#f2f0ea', noche, kNb, T, 0.05, 0.35), bronce = colHito('#8a7a6a', noche, kNb, T, 0.05, 0.35), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35);
    const agua = colHito('#f0f2ee', noche, kNb, T, 0.05, 0.5), olla = colHito('#9a8048', noche, kNb, T, 0.06, 0.45), roca = colHito('#5a5248', noche, kNb, T, 0.06, 0.35), palma = colHito('#3a7a3a', noche, kNb, T, 0.08, 0.4), tronco = colHito('#a8a49a', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x + h * 0.4, base - h * 0.25, h * 0.55, 0.37 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el Salto Nimman, a la izquierda, entre el monte
    copasPerfil(g, x - h * 1.95, x - h * 0.45, px => base - h * (0.62 + 0.1 * Math.sin(px * 0.14)), h, T, 711, base - h * 0.2, 6);
    const s1 = x - h * 1.75, s2 = x - h * 0.75, sy = base - h * 0.26; rect(s1 - h * 0.1, sy - h * 0.06, s2 - s1 + h * 0.2, h * 0.1, roca);
    g.fillStyle = agua; g.beginPath(); g.moveTo(s1, sy - h * 0.05); g.lineTo(s1 + h * 0.5, sy - h * 0.08); g.lineTo(s2, sy - h * 0.03); g.lineTo(s2 + h * 0.03, sy + h * 0.08); g.lineTo(s1 - h * 0.03, sy + h * 0.08); g.closePath(); g.fill();
    g.fillStyle = olla; g.beginPath(); g.moveTo(s1 - h * 0.2, sy + h * 0.08); g.lineTo(s2 + h * 0.2, sy + h * 0.08); g.lineTo(s2 + h * 0.35, base + h * 0.12); g.lineTo(s1 - h * 0.2, base + h * 0.12); g.closePath(); g.fill();
    g.strokeStyle = colHito('#c8d2d0', noche, kNb, T, 0.05, 0.5); g.lineWidth = Math.max(0.4, h * 0.007); g.beginPath(); for (let px = s1 + h * 0.03; px < s2; px += h * 0.04) { g.moveTo(px, sy - h * 0.04); g.lineTo(px, sy + h * 0.07); } g.stroke();
    g.strokeStyle = claro(olla, 0.2); g.beginPath(); for (let k = 0; k < 5; k++) { const yy = sy + h * (0.14 + k * 0.05), px = s1 + h * ((k * 0.31) % 1) * 0.7; g.moveTo(px, yy); g.lineTo(px + h * 0.3, yy); } g.stroke();
    g.fillStyle = `rgba(240,240,232,${0.6 - noche * 0.35})`; g.beginPath(); g.ellipse((s1 + s2) / 2, sy + h * 0.09, (s2 - s1) * 0.55, h * 0.025, 0, 0, 6.283); g.fill();
    g.strokeStyle = madera; g.lineWidth = Math.max(0.5, h * 0.014); g.beginPath(); g.moveTo(x - h * 1.9, base + h * 0.1); g.lineTo(x - h * 0.7, base + h * 0.14); g.moveTo(x - h * 1.9, base + h * 0.16); g.lineTo(x - h * 0.7, base + h * 0.2); for (let k = 0; k <= 4; k++) { const px = x - h * (1.85 - k * 0.28); g.moveTo(px, base + h * (0.1 + k * 0.01)); g.lineTo(px, base + h * (0.25 + k * 0.01)); } g.stroke();
    // la municipalidad: el cuerpo de ladrillo, los ventanales, el alero y el cartel
    const a = x - h * 0.05, b = x + h * 1.0, yT = base - h * 0.55;
    rect(a, yT, b - a, base - yT, ladrillo); rect(b - h * 0.07, yT, h * 0.07, base - yT, ladrilloO);
    g.fillStyle = madera; g.beginPath(); g.moveTo(a - h * 0.08, yT); g.lineTo(a + h * 0.05, yT - h * 0.08); g.lineTo(b - h * 0.05, yT - h * 0.08); g.lineTo(b + h * 0.08, yT); g.closePath(); g.fill();
    rect(x + h * 0.5, yT + h * 0.06, h * 0.42, h * 0.17, vidrio); for (let k = 1; k < 4; k++) rect(x + h * 0.5 + h * 0.42 * k / 4, yT + h * 0.06, h * 0.008, h * 0.17, madera);
    rect(a + h * 0.04, yT + h * 0.1, h * 0.08, h * 0.1, vidrio);
    const tinta = colHito('#5a3a2a', noche, kNb, T, 0.04, 0.3);
    rect(x + h * 0.46, base - h * 0.27, h * 0.48, h * 0.1, cartel); textoHito(g, 'MUNICIPALIDAD', x + h * 0.7, base - h * 0.245, h * 0.42, h * 0.035, tinta, 800); textoHito(g, 'CAPITÁN MEZA', x + h * 0.7, base - h * 0.2, h * 0.42, h * 0.035, tinta, 800);
    rect(x + h * 0.6, base - h * 0.15, h * 0.12, h * 0.15, vidrio);
    // la torre cilíndrica
    const tx = x + h * 0.28, tr = h * 0.15, tT = base - h * 0.72; rect(tx - tr, tT, tr * 2, base - tT, torre); rect(tx + tr * 0.3, tT, tr * 0.7, base - tT, oscuro(torre, 0.14)); rect(tx - tr * 0.75, tT, tr * 0.25, base - tT, claro(torre, 0.1));
    g.fillStyle = torre; g.beginPath(); g.ellipse(tx, tT, tr, tr * 0.25, 0, Math.PI, 0); g.fill();
    // el busto en su pedestal, las banderas y las palmeras
    rect(x - h * 0.3, base - h * 0.2, h * 0.14, h * 0.2, blanco); g.fillStyle = bronce; g.beginPath(); g.arc(x - h * 0.23, base - h * 0.28, h * 0.035, 0, 6.283); g.fill(); g.fillRect(x - h * 0.28, base - h * 0.25, h * 0.1, h * 0.05);
    rect(x - h * 0.04, base - h * 0.86, h * 0.01, h * 0.86, metal); rect(x + h * 0.45, base - h * 0.84, h * 0.01, h * 0.84, metal);
    banderaRS(g, x + h * 0.46, base - h * 0.84, h * 0.2, h * 0.13, noche, kNb, T);
    for (const [u, al] of [[-0.42, 1.0], [1.3, 0.95], [1.05, 0.5]]) { const px = x + h * u; g.strokeStyle = tronco; g.lineWidth = Math.max(0.8, h * 0.03); g.beginPath(); g.moveTo(px, base + h * 0.02); g.lineTo(px + h * 0.01, base - h * al); g.stroke(); palmaLlena(g, px + h * 0.01, base - h * al, h * al * 0.32, palma); }
  }

  // ============ Tanda Edelira – Benjamín Aceval ============
  function palmaLlena(g, px, py, r, col) {                          // el penacho de la palmera: hojas llenas que se abren y caen desde la punta del tronco
    const hoja = (a, l, c) => { const ex = px + Math.cos(a) * r * l, ey = py + Math.sin(a) * r * l * 0.55 + r * 0.32 * Math.abs(Math.cos(a)) * l;
      g.fillStyle = c; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * r * l * 0.55, py + Math.sin(a) * r * l * 0.6 - r * 0.22, ex, ey);
      g.quadraticCurveTo(px + Math.cos(a) * r * l * 0.5, py + Math.sin(a) * r * l * 0.5 - r * 0.02, px, py + r * 0.06); g.closePath(); g.fill(); };
    for (let k = 0; k < 9; k++) hoja(Math.PI + k * Math.PI / 8 + (k % 2 ? 0.08 : -0.05), k % 2 ? 0.85 : 1, k % 2 ? oscuro(col, 0.18) : col);
    for (const a of [2.6, 0.55]) hoja(a, 0.7, oscuro(col, 0.28));
  }
  const letrasHito = (g, h, txt, cx, cy, w, al, col, sombra) => { if (sombra) textoHito(g, txt, cx + h * 0.012, cy + h * 0.01, w, al, sombra, 900); textoHito(g, txt, cx, cy, w, al, col, 900); };
  function corazonHito(g, hx, hy, r, col, hueco) {                   // el corazón: relleno, o solo el contorno
    g.beginPath(); g.moveTo(hx, hy + r * 2.1); g.bezierCurveTo(hx - r * 2.4, hy + r * 0.6, hx - r * 1.4, hy - r * 1.5, hx, hy - r * 0.2); g.bezierCurveTo(hx + r * 1.4, hy - r * 1.5, hx + r * 2.4, hy + r * 0.6, hx, hy + r * 2.1);
    if (hueco) { g.strokeStyle = col; g.lineWidth = Math.max(0.6, r * 0.35); g.stroke(); } else { g.fillStyle = col; g.fill(); }
  }
  function arbolesHito(g, x1, x2, base, h, T, n, alto = 0.5, filas = 7) { copasPerfil(g, x1, x2, px => base - h * (alto + 0.1 * Math.sin(px * 0.13) + 0.04 * Math.sin(px * 0.41)), h, T, n, base, filas); }

  // --- Edelira: la plaza Pioneros de Edelira, en el km 65 de la ruta: las letras de colores «EDELIRA 65» sobre la base de ladrillo con su
  // leyenda, el corazón rojo, los faroles y la bandera; alrededor, los sojales de la colonia ---
  function edeliraEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('edelira', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarEdelira, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x + h * 1.12, base - h * 0.78, h * 0.2, h * 0.13, t2, anim2, noche, kNb2, 0.5));
  }
  function armarEdelira(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const lad = colHito('#a8483a', noche, kNb, T, 0.05, 0.35), ladO = oscuro(lad, 0.25), blanco = noche > 0.3 ? '#fff8e8' : colHito('#f6f6f2', noche, kNb, T, 0.04, 0.3), poste = colHito('#5a5e62', noche, kNb, T, 0.05, 0.3), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35);
    const c = col => noche > 0.3 ? mezcla(col, '#ffffff', 0.15) : colHito(col, noche, kNb, T, 0.03, 0.2);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.47 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    sembradoHito(g, x - h * 1.9, x + h * 1.9, base - h * 0.06, base + h * 0.02, colHito('#7aa84a', noche, kNb, T, 0.1, 0.45), colHito('#56803a', noche, kNb, T, 0.1, 0.45));
    arbolesHito(g, x - h * 1.9, x - h * 1.0, base - h * 0.05, h, T, 721, 0.42, 4); arbolesHito(g, x + h * 1.2, x + h * 1.9, base - h * 0.05, h, T, 722, 0.42, 4);
    for (const u of [-1.4, 1.5]) { rect(x + h * u, base - h * 0.55, h * 0.012, h * 0.55, poste); if (noche > 0.3) halo(g, x + h * u, base - h * 0.56, h * 0.15, 0.8 * noche, '255,200,120'); else rect(x + h * u - h * 0.02, base - h * 0.57, h * 0.05, h * 0.02, poste); }
    rect(x + h * 1.12, base - h * 0.78, h * 0.01, h * 0.78, metal);
    // la base de ladrillo con la leyenda
    rect(x - h * 0.95, base - h * 0.16, h * 1.9, h * 0.16, lad); g.strokeStyle = ladO; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let k = 1; k < 4; k++) { g.moveTo(x - h * 0.95, base - h * 0.16 + h * 0.04 * k); g.lineTo(x + h * 0.95, base - h * 0.16 + h * 0.04 * k); } g.stroke();
    rect(x - h * 0.97, base - h * 0.18, h * 1.94, h * 0.025, blanco); textoHito(g, 'PLAZA PIONEROS DE EDELIRA KM 65', x, base - h * 0.085, h * 1.75, h * 0.075, blanco, 800);
    // las letras de colores y el corazón
    [['E', '#e0342a'], ['D', '#e0342a'], ['E', '#f2c230'], ['L', '#f2c230'], ['I', '#f2c230'], ['R', '#3a9a4a'], ['A', '#3a9a4a']].forEach(([l, col], i) => textoHito(g, l, x - h * 0.45 + i * h * 0.14 + h * 0.012, base - h * 0.32 + h * 0.01, h * (l === 'I' ? 0.05 : 0.12), h * 0.27, colHito('#f0ece0', noche, kNb, T, 0.05, 0.5), 900));
    [['E', '#e0342a'], ['D', '#e0342a'], ['E', '#f2c230'], ['L', '#f2c230'], ['I', '#f2c230'], ['R', '#2f8a3e'], ['A', '#2f8a3e']].forEach(([l, col], i) => textoHito(g, l, x - h * 0.45 + i * h * 0.14, base - h * 0.32, h * (l === 'I' ? 0.05 : 0.12), h * 0.27, c(col), 900));
    textoHito(g, '65', x + h * 0.7, base - h * 0.32, h * 0.26, h * 0.27, blanco, 900);
    corazonHito(g, x - h * 0.78, base - h * 0.44, h * 0.08, c('#e8505a'), true); rect(x - h * 0.79, base - h * 0.26, h * 0.01, h * 0.08, poste);
  }

  // --- San Pedro del Paraná: la iglesia amarilla de molduras blancas, con la torre del medio y su cúpula, el óculo y las puertas en arco
  // con rejas, las banderas, y a la derecha la pérgola roja con banderines de colores ---
  function sanPedroParanaEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('sanpedroparana', 1.1, 1.25, 1.9, t, anim, kLuz, kNb, T, yAgua, armarSanPedroParana, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x - h * 0.52, base - h * 0.62, h * 0.16, h * 0.1, t2, anim2, noche, kNb2, 0.3));
  }
  function armarSanPedroParana(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const amar = paredHito('#e8c02a', noche, kNb, T), amarO = oscuro(amar, 0.14), blanco = paredHito('#f6f4ee', noche, kNb, T), rojo = colHito('#c8302a', noche, kNb, T, 0.05, 0.3), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#5a4030', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x - h * 1.9, x - h * 0.9, base, h, T, 731, 0.6, 8); arbolesHito(g, x + h * 0.9, x + h * 1.9, base, h, T, 732, 0.65, 8);
    // el cuerpo con las curvas del frente
    const a = x - h * 0.7, b = x + h * 0.7, yA = base - h * 0.42;
    rect(a, yA, b - a, base - yA, amar); rect(b - h * 0.06, yA, h * 0.06, base - yA, amarO);
    g.fillStyle = amar; g.beginPath(); g.moveTo(a, yA); g.quadraticCurveTo(a + h * 0.15, yA - h * 0.16, x - h * 0.2, yA - h * 0.14); g.lineTo(x + h * 0.2, yA - h * 0.14); g.quadraticCurveTo(b - h * 0.15, yA - h * 0.16, b, yA); g.closePath(); g.fill();
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.6, h * 0.02); g.beginPath(); g.moveTo(a, yA); g.quadraticCurveTo(a + h * 0.15, yA - h * 0.16, x - h * 0.2, yA - h * 0.14); g.moveTo(x + h * 0.2, yA - h * 0.14); g.quadraticCurveTo(b - h * 0.15, yA - h * 0.16, b, yA); g.stroke();
    for (const u of [-0.62, -0.22, 0.18, 0.58]) rect(x + h * u, yA - h * 0.02, h * 0.05, base - yA + h * 0.02, blanco);
    for (const u of [-0.42, 0.4]) { g.fillStyle = vano; arcoV(x + h * u, base, h * 0.18, h * 0.28); }
    // la torre del medio con la cúpula
    const tw = h * 0.32, yT = base - h * 0.95; rect(x - tw / 2, yT, tw, base - yT, amar); rect(x + tw / 2 - h * 0.04, yT, h * 0.04, base - yT, amarO);
    for (const s of [-1, 1]) rect(x + s * tw / 2 - h * 0.025, yT, h * 0.05, base - yT, blanco);
    rect(x - tw / 2 - h * 0.02, yT - h * 0.02, tw + h * 0.04, h * 0.03, blanco); rect(x - tw / 2 - h * 0.02, base - h * 0.55, tw + h * 0.04, h * 0.025, blanco);
    g.fillStyle = vano; arcoV(x, base, h * 0.15, h * 0.3);
    g.fillStyle = blanco; g.beginPath(); g.arc(x, base - h * 0.66, h * 0.045, 0, 6.283); g.fill(); g.fillStyle = vano; g.beginPath(); g.arc(x, base - h * 0.66, h * 0.03, 0, 6.283); g.fill();
    g.fillStyle = vano; arcoV(x, yT + h * 0.2, h * 0.08, h * 0.14);
    g.fillStyle = amar; g.beginPath(); g.ellipse(x, yT - h * 0.02, tw * 0.42, h * 0.16, 0, Math.PI, 0); g.fill(); rect(x - h * 0.02, yT - h * 0.22, h * 0.04, h * 0.04, blanco);
    cruz(x, yT - h * 0.18, yT - h * 0.32, h * 0.04, metal);
    // los mástiles y la pérgola roja con los banderines
    rect(x - h * 0.52, base - h * 0.62, h * 0.01, h * 0.62, metal); rect(x - h * 0.85, base - h * 0.5, h * 0.01, h * 0.5, metal); rect(x - h * 0.85, base - h * 0.5, h * 0.14, h * 0.09, colHito('#f2f2f2', noche, kNb, T, 0.05, 0.35)); rect(x - h * 0.85, base - h * 0.47, h * 0.14, h * 0.03, colHito('#f2c230', noche, kNb, T, 0.05, 0.35));
    const p1 = x + h * 1.0, p2 = x + h * 1.8; rect(p1, base - h * 0.42, h * 0.035, h * 0.42, rojo); rect(p2, base - h * 0.42, h * 0.035, h * 0.42, rojo); rect(p1 - h * 0.05, base - h * 0.46, p2 - p1 + h * 0.14, h * 0.04, rojo);
    for (let px = p1; px < p2; px += h * 0.1) rect(px, base - h * 0.5, h * 0.02, h * 0.06, rojo);
    banderinesHito(g, p1, base - h * 0.42, p2, base - h * 0.42, h * 0.05, h, noche, kNb, T, 2);
  }

  // --- Guarambaré: la parroquia San Miguel, de estilo franciscano, iluminada de noche en dorado: la torre alta de la izquierda con el
  // reloj y los pináculos, la torre baja de la derecha, el balcón con su baranda y las arcadas; las palmeras y los cañaverales ---
  function guarambareEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('guarambare', 1.1, 1.3, 1.9, t, anim, kLuz, kNb, T, yAgua, armarGuarambare); }
  function armarGuarambare(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const ocre = noche > 0.3 ? mezcla(paredHito('#f0c070', noche, kNb, T), '#ffc860', noche * 0.55) : paredHito('#f0c878', noche, kNb, T), ocreO = oscuro(ocre, 0.15), blanco = paredHito('#f6f0e0', noche, kNb, T);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#4a3a30', noche, kNb, T, 0.05, 0.3), metal = colHito('#3a3a3a', noche, kNb, T, 0.05, 0.3), palma = colHito('#3a6a3a', noche, kNb, T, 0.08, 0.4), cana = colHito('#7aa04a', noche, kNb, T, 0.1, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.50 * noche, '255,200,120');
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // los cañaverales a la derecha
    const R = semilla(741); for (let px = x + h * 1.1; px < x + h * 1.9; px += h * 0.022) { g.strokeStyle = R() < 0.5 ? cana : oscuro(cana, 0.2); g.lineWidth = Math.max(0.4, h * 0.01); const top = base - h * (0.2 + R() * 0.08); g.beginPath(); g.moveTo(px, base + h * 0.04); g.lineTo(px, top); g.quadraticCurveTo(px + h * 0.04, top - h * 0.03, px + h * 0.06, top + h * 0.03); g.stroke(); }
    // la nave con las arcadas y el balcón
    const a = x - h * 0.45, b = x + h * 0.85, yA = base - h * 0.4;
    rect(a, yA, b - a, base - yA, ocre); rect(b - h * 0.05, yA, h * 0.05, base - yA, ocreO);
    g.fillStyle = ocre; g.beginPath(); g.moveTo(a + h * 0.3, yA); g.lineTo(x + h * 0.42, yA - h * 0.2); g.lineTo(b - h * 0.2, yA); g.closePath(); g.fill(); cruz(x + h * 0.42, yA - h * 0.2, yA - h * 0.3, h * 0.03, metal);
    for (const u of [0.15, 0.4, 0.65]) { g.fillStyle = vano; arcoV(a + (b - a) * u, base, h * 0.14, h * 0.24); }
    rect(a + h * 0.1, yA + h * 0.04, (b - a) * 0.7, h * 0.015, blanco); g.strokeStyle = blanco; g.lineWidth = Math.max(0.3, h * 0.005); g.beginPath(); for (let px = a + h * 0.1; px < a + h * 0.1 + (b - a) * 0.7; px += h * 0.025) { g.moveTo(px, yA + h * 0.055); g.lineTo(px, yA + h * 0.1); } g.stroke();
    for (const u of [0.25, 0.55]) { g.fillStyle = vano; arcoV(a + (b - a) * u, yA + h * 0.03, h * 0.06, h * 0.1); }
    // la torre baja de la derecha
    const t2 = x + h * 0.78; rect(t2 - h * 0.12, base - h * 0.62, h * 0.24, h * 0.62, ocre); rect(t2 - h * 0.14, base - h * 0.64, h * 0.28, h * 0.03, blanco); g.fillStyle = vano; arcoV(t2, base - h * 0.48, h * 0.08, h * 0.12);
    g.fillStyle = ocre; g.beginPath(); g.moveTo(t2 - h * 0.13, base - h * 0.64); g.lineTo(t2, base - h * 0.74); g.lineTo(t2 + h * 0.13, base - h * 0.64); g.closePath(); g.fill(); cruz(t2, base - h * 0.74, base - h * 0.82, h * 0.025, metal);
    // la torre alta con el reloj
    const tx = x - h * 0.45, tw = h * 0.34, yT = base - h * 1.15;
    rect(tx - tw / 2, yT, tw, base - yT, ocre); rect(tx + tw / 2 - h * 0.05, yT, h * 0.05, base - yT, ocreO);
    for (const yy of [base - h * 0.42, base - h * 0.78, yT]) rect(tx - tw / 2 - h * 0.02, yy - h * 0.02, tw + h * 0.04, h * 0.03, blanco);
    g.fillStyle = vano; arcoV(tx, base, h * 0.14, h * 0.26); g.fillStyle = vano; arcoV(tx, base - h * 0.5, h * 0.07, h * 0.14);
    relojHito(g, tx, base - h * 0.66, h * 0.06, noche); g.fillStyle = vano; arcoV(tx, base - h * 0.84, h * 0.1, h * 0.2);
    for (const s of [-1, 1]) { rect(tx + s * (tw / 2 - h * 0.02) - h * 0.02, yT - h * 0.08, h * 0.04, h * 0.08, ocre); } rect(tx - h * 0.04, yT - h * 0.1, h * 0.08, h * 0.1, ocre);
    // la palmera de la izquierda
    g.strokeStyle = colHito('#8a8070', noche, kNb, T, 0.05, 0.3); g.lineWidth = Math.max(0.8, h * 0.03); g.beginPath(); g.moveTo(x - h * 1.1, base + h * 0.04); g.quadraticCurveTo(x - h * 1.05, base - h * 0.4, x - h * 1.0, base - h * 0.75); g.stroke();
    palmaLlena(g, x - h * 1.0, base - h * 0.75, h * 0.26, palma);
  }

  // --- Nueva Italia: el arco de la entrada con su nombre, los pilares amarillos de capitel oscuro y el montículo de piedras del medio,
  // la plaza con las baldosas y, detrás, las casas de tejas; y la bandera italiana de los inmigrantes que fundaron la colonia en 1906 ---
  function nuevaItaliaEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('nuevaitalia', 1.1, 0.9, 1.9, t, anim, kLuz, kNb, T, yAgua, armarNuevaItalia); }
  function armarNuevaItalia(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const crema = paredHito('#ece2c0', noche, kNb, T), cremaO = oscuro(crema, 0.15), amar = paredHito('#ecc860', noche, kNb, T), capitel = colHito('#7a4a3a', noche, kNb, T, 0.05, 0.3), piedra = colHito('#b0a490', noche, kNb, T, 0.06, 0.4), teja = colHito('#b8603a', noche, kNb, T, 0.05, 0.35);
    const letra = colHito('#2a2a2e', noche, kNb, T, 0.03, 0.2), casa = paredHito('#e8a050', noche, kNb, T), piso = colHito('#c88a70', noche, kNb, T, 0.08, 0.4), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x - h * 1.9, x - h * 0.4, base, h, T, 751, 0.6, 8); arbolesHito(g, x + h * 0.5, x + h * 1.5, base - h * 0.15, h, T, 752, 0.5, 5);
    rect(x + h * 0.9, base - h * 0.26, h * 0.9, h * 0.26, casa); techoTejas(g, x + h * 0.9, x + h * 1.8, base - h * 0.26, base - h * 0.38, h * 0.04, teja, h);
    g.fillStyle = piso; g.beginPath(); g.moveTo(x - h * 1.3, base + h * 0.12); g.lineTo(x - h * 0.9, base - h * 0.02); g.lineTo(x + h * 1.2, base - h * 0.02); g.lineTo(x + h * 1.6, base + h * 0.12); g.closePath(); g.fill();
    // el arco con el nombre
    const a = x - h * 0.6, b = x + h * 0.5, yC = base - h * 0.82;
    for (const px of [a + h * 0.1, b - h * 0.1]) { rect(px - h * 0.06, base - h * 0.5, h * 0.12, h * 0.5, amar); rect(px - h * 0.08, base - h * 0.54, h * 0.16, h * 0.04, capitel); }
    g.fillStyle = crema; g.beginPath(); g.moveTo(a, yC); g.lineTo(b, yC); g.lineTo(b, base - h * 0.54); g.lineTo(b - h * 0.18, base - h * 0.54); g.quadraticCurveTo((a + b) / 2, base - h * 0.78, a + h * 0.18, base - h * 0.54); g.lineTo(a, base - h * 0.54); g.closePath(); g.fill();
    rect(b - h * 0.05, yC, h * 0.05, h * 0.28, cremaO); rect(a - h * 0.02, yC - h * 0.025, b - a + h * 0.04, h * 0.03, capitel);
    textoHito(g, 'NUEVA ITALIA', (a + b) / 2, yC + h * 0.075, (b - a) * 0.78, h * 0.09, letra, 800);
    // los pilares sueltos de los costados y el montículo de piedras
    for (const px of [x - h * 1.05, x + h * 0.95]) { rect(px - h * 0.09, base - h * 0.36, h * 0.18, h * 0.36, amar); rect(px - h * 0.11, base - h * 0.4, h * 0.22, h * 0.04, capitel); }
    g.fillStyle = piedra; g.beginPath(); g.moveTo(x - h * 0.3, base + h * 0.02); g.quadraticCurveTo(x - h * 0.05, base - h * 0.32, x + h * 0.2, base + h * 0.02); g.closePath(); g.fill();
    g.strokeStyle = oscuro(piedra, 0.25); g.lineWidth = Math.max(0.3, h * 0.005); g.beginPath(); for (let k = 0; k < 6; k++) { const yy = base - h * (0.02 + k * 0.035); g.moveTo(x - h * (0.25 - k * 0.03), yy); g.lineTo(x + h * (0.15 - k * 0.03), yy); } g.stroke();
    // la bandera italiana de los inmigrantes
    rect(x - h * 1.45, base - h * 0.7, h * 0.01, h * 0.7, metal); ['#1a8a3a', '#f4f4f0', '#d0282a'].forEach((cc, i) => rect(x - h * 1.44 + i * h * 0.07, base - h * 0.7, h * 0.07, h * 0.14, colHito(cc, noche, kNb, T, 0.05, 0.35)));
  }

  // --- J. Augusto Saldívar: la parroquia blanca de techo de tejas: el frente con la pintura del santo y la cruz alta en el vitral, la torre
  // de la derecha con su campana, las galerías bajas, los banderines celestes y blancos, los faroles y la fuente; y las quintas de
  // mandarinas que rodean la ciudad ---
  function saldivarEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('saldivar', 1.1, 1.1, 1.9, t, anim, kLuz, kNb, T, yAgua, armarSaldivar); }
  function armarSaldivar(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const blanco = paredHito('#eeeaf2', noche, kNb, T), blancoO = oscuro(blanco, 0.12), teja = colHito('#b05a36', noche, kNb, T, 0.05, 0.35), vano = noche > 0.3 ? luzHito(noche) : colHito('#3a3a40', noche, kNb, T, 0.05, 0.3);
    const metal = colHito('#3a3a3a', noche, kNb, T, 0.05, 0.3), pintura = colHito('#5a8a4a', noche, kNb, T, 0.05, 0.35), naranja = colHito('#f08a1a', noche, kNb, T, 0.05, 0.35), oro = colHito('#e0b040', noche, kNb, T, 0.05, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // las quintas de mandarina
    const R = semilla(761); for (let k = 0; k < 9; k++) { const px = x + h * (k < 4 ? -1.85 + k * 0.2 : 1.05 + (k - 4) * 0.18), py = base + h * (0.02 + (k % 2) * 0.05), r = h * 0.07;
      g.fillStyle = oscuro(T[1], 0.15); g.beginPath(); g.arc(px, py - r, r, 0, 6.283); g.fill(); g.fillStyle = naranja; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(px + (R() - 0.5) * r * 1.4, py - r + (R() - 0.5) * r * 1.2, h * 0.011, 0, 6.283); g.fill(); } }
    // las galerías bajas con su techo de tejas
    for (const [a, b] of [[-1.15, -0.32], [0.32, 1.0]]) { rect(x + h * a, base - h * 0.22, h * (b - a), h * 0.22, blanco); techoTejas(g, x + h * a, x + h * b, base - h * 0.22, base - h * 0.33, h * 0.04, teja, h);
      for (let px = x + h * a + h * 0.08; px < x + h * b - h * 0.05; px += h * 0.18) rect(px, base - h * 0.16, h * 0.08, h * 0.16, vano); }
    // el frente con el hastial
    const a = x - h * 0.34, b = x + h * 0.34, yA = base - h * 0.52; rect(a, yA, b - a, base - yA, blanco);
    g.fillStyle = teja; g.beginPath(); g.moveTo(a - h * 0.06, yA + h * 0.01); g.lineTo(x, yA - h * 0.24); g.lineTo(b + h * 0.06, yA + h * 0.01); g.closePath(); g.fill();
    g.fillStyle = blanco; g.beginPath(); g.moveTo(a, yA + h * 0.01); g.lineTo(x, yA - h * 0.2); g.lineTo(b, yA + h * 0.01); g.closePath(); g.fill();
    rect(a + h * 0.04, yA + h * 0.02, h * 0.16, h * 0.16, pintura); rect(a + h * 0.04, yA + h * 0.02, h * 0.16, h * 0.04, colHito('#9ac0d8', noche, kNb, T, 0.05, 0.35));
    rect(x + h * 0.08, yA - h * 0.08, h * 0.1, h * 0.28, vano); rect(x + h * 0.125, yA - h * 0.06, h * 0.01, h * 0.24, blanco); rect(x + h * 0.09, yA + h * 0.0, h * 0.08, h * 0.012, blanco);
    rect(x - h * 0.16, base - h * 0.22, h * 0.32, h * 0.22, vano);
    // la torre de la derecha con la campana
    const tx = x + h * 0.48, tw = h * 0.2, yT = base - h * 1.0; rect(tx - tw / 2, yT, tw, base - yT, blanco); rect(tx + tw / 2 - h * 0.04, yT, h * 0.04, base - yT, blancoO);
    for (let k = 0; k < 3; k++) rect(tx - h * 0.03, base - h * (0.62 - k * 0.12), h * 0.06, h * 0.08, vano);
    rect(tx - h * 0.05, yT + h * 0.04, h * 0.1, h * 0.08, vano); g.fillStyle = oro; g.beginPath(); g.arc(tx, yT + h * 0.09, h * 0.025, Math.PI, 0); g.fill();
    g.fillStyle = teja; g.beginPath(); g.moveTo(tx - tw / 2 - h * 0.03, yT); g.lineTo(tx, yT - h * 0.12); g.lineTo(tx + tw / 2 + h * 0.03, yT); g.closePath(); g.fill(); cruz(tx, yT - h * 0.12, yT - h * 0.26, h * 0.05, metal);
    banderinesHito(g, tx, yT + h * 0.05, x + h * 1.6, base - h * 0.75, h * 0.06, h, noche, kNb, T, 2); banderinesHito(g, tx, yT + h * 0.15, x + h * 1.5, base - h * 0.55, h * 0.06, h, noche, kNb, T, 1);
    // los faroles y la fuente
    for (const u of [-0.75, 1.15]) { rect(x + h * u, base - h * 0.4, h * 0.012, h * 0.4, metal); rect(x + h * u - h * 0.04, base - h * 0.44, h * 0.09, h * 0.05, noche > 0.3 ? luzHito(noche) : colHito('#e8e4d8', noche, kNb, T, 0.05, 0.35)); }
    rect(x + h * 0.82, base - h * 0.18, h * 0.04, h * 0.18, oro); rect(x + h * 0.74, base - h * 0.22, h * 0.2, h * 0.04, oro); rect(x + h * 0.7, base - h * 0.06, h * 0.28, h * 0.06, oro);
  }

  // --- Coronel Martínez: la vieja estación del ferrocarril: el galpón largo encalado con las paredes gastadas, el techo de chapa sobre
  // las ménsulas de madera, las puertas y ventanas marrones, y las vías del tren que pasaban hacia Villarrica ---
  function coronelMartinezEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('cnelmartinez', 1.1, 0.85, 1.9, t, anim, kLuz, kNb, T, yAgua, armarCoronelMartinez); }
  function armarCoronelMartinez(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const cal = paredHito('#ecebe4', noche, kNb, T), mancha = oscuro(cal, 0.1), chapa = colHito('#8a7a6a', noche, kNb, T, 0.06, 0.35), madera = colHito('#6a3a2a', noche, kNb, T, 0.05, 0.3), vidrio = noche > 0.3 ? luzHito(noche, 0.8) : colHito('#4a4040', noche, kNb, T, 0.05, 0.3), riel = colHito('#6a6460', noche, kNb, T, 0.05, 0.3), durm = colHito('#5a4030', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.34 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x - h * 1.9, x - h * 0.9, base, h, T, 771, 0.62, 8); arbolesHito(g, x + h * 1.0, x + h * 1.9, base, h, T, 772, 0.45, 6);
    // el galpón
    const a = x - h * 0.95, b = x + h * 0.95, yA = base - h * 0.38;
    rect(a, yA, b - a, base - yA, cal); rect(b - h * 0.08, yA, h * 0.08, base - yA, oscuro(cal, 0.12));
    g.fillStyle = mancha; for (const [u, v, w] of [[0.1, 0.6, 0.12], [0.35, 0.3, 0.1], [0.62, 0.7, 0.14], [0.85, 0.4, 0.08]]) { g.beginPath(); g.ellipse(a + (b - a) * u, yA + (base - yA) * v, h * w, h * 0.05, 0, 0, 6.283); g.fill(); }
    g.fillStyle = chapa; g.beginPath(); g.moveTo(a - h * 0.1, yA + h * 0.02); g.lineTo(a + h * 0.02, yA - h * 0.1); g.lineTo(b + h * 0.02, yA - h * 0.1); g.lineTo(b + h * 0.12, yA + h * 0.02); g.closePath(); g.fill();
    g.strokeStyle = madera; g.lineWidth = Math.max(0.4, h * 0.012); g.beginPath(); for (let px = a + h * 0.1; px < b; px += h * 0.3) { g.moveTo(px, yA + h * 0.08); g.lineTo(px - h * 0.08, yA + h * 0.02); } g.stroke();
    for (const [u, w, puerta] of [[0.08, 0.1, 1], [0.24, 0.1, 0], [0.42, 0.1, 1], [0.6, 0.1, 0], [0.82, 0.14, 1]]) { const px = a + (b - a) * u; if (puerta) { rect(px, base - h * 0.27, h * w, h * 0.27, madera); } else { rect(px, base - h * 0.25, h * w, h * 0.13, vidrio); rect(px - h * 0.005, base - h * 0.255, h * w + h * 0.01, h * 0.01, madera); } }
    rect(a, base - h * 0.025, b - a, h * 0.025, oscuro(T[1], 0.2));
    textoHito(g, 'CORONEL MARTÍNEZ', x, yA + h * 0.05, h * 0.6, h * 0.04, madera, 700);
    // las vías
    g.fillStyle = durm; for (let px = x - h * 1.9; px < x + h * 1.9; px += h * 0.06) g.fillRect(px, base + h * 0.06, h * 0.025, h * 0.03);
    rect(x - h * 1.9, base + h * 0.062, h * 3.8, h * 0.008, riel); rect(x - h * 1.9, base + h * 0.082, h * 3.8, h * 0.008, riel);
  }

  // --- Mbocayaty del Guairá: la iglesia de frente crema con la torre del medio, las aberturas en arco del campanario y la cupulita con la
  // cruz, el frontón y las galerías de arcos a los costados; y los mbokaja, los cocoteros que le dan nombre al pueblo ---
  function mbocayatyEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('mbocayaty', 1.1, 1.25, 1.9, t, anim, kLuz, kNb, T, yAgua, armarMbocayaty); }
  function armarMbocayaty(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const crema = paredHito('#f0e2b8', noche, kNb, T), cremaO = oscuro(crema, 0.14), blanco = paredHito('#f8f4e8', noche, kNb, T), vano = noche > 0.3 ? luzHito(noche) : colHito('#4a4038', noche, kNb, T, 0.05, 0.3), metal = colHito('#3a3a3a', noche, kNb, T, 0.05, 0.3);
    const palma = colHito('#4a7a3a', noche, kNb, T, 0.08, 0.4), tronco = colHito('#8a7a62', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x + h * 0.9, x + h * 1.9, base, h, T, 781, 0.55, 8);
    // las galerías de arcos a los costados
    for (const [a, b] of [[-0.95, -0.3], [0.3, 0.95]]) { rect(x + h * a, base - h * 0.32, h * (b - a), h * 0.32, crema); rect(x + h * a - h * 0.02, base - h * 0.34, h * (b - a) + h * 0.04, h * 0.03, blanco);
      for (let k = 0; k < 3; k++) { g.fillStyle = vano; arcoV(x + h * (a + (b - a) * (k + 0.5) / 3), base, h * 0.13, h * 0.24); } }
    // el frente con el frontón
    rect(x - h * 0.3, base - h * 0.55, h * 0.6, h * 0.55, crema); for (const s of [-1, 1]) rect(x + s * h * 0.28 - h * 0.025, base - h * 0.55, h * 0.05, h * 0.55, blanco);
    g.fillStyle = crema; g.beginPath(); g.moveTo(x - h * 0.33, base - h * 0.55); g.lineTo(x, base - h * 0.72); g.lineTo(x + h * 0.33, base - h * 0.55); g.closePath(); g.fill();
    g.strokeStyle = blanco; g.lineWidth = Math.max(0.5, h * 0.018); g.beginPath(); g.moveTo(x - h * 0.34, base - h * 0.55); g.lineTo(x, base - h * 0.73); g.lineTo(x + h * 0.34, base - h * 0.55); g.stroke();
    g.fillStyle = vano; arcoV(x, base, h * 0.16, h * 0.3); g.fillStyle = vano; arcoV(x, base - h * 0.4, h * 0.07, h * 0.12);
    // la torre con el campanario
    const tw = h * 0.22, yT = base - h * 1.08; rect(x - tw / 2, yT, tw, base - h * 0.62 - yT, crema); rect(x + tw / 2 - h * 0.035, yT, h * 0.035, base - h * 0.62 - yT, cremaO);
    rect(x - tw / 2 - h * 0.02, base - h * 0.86, tw + h * 0.04, h * 0.025, blanco); rect(x - tw / 2 - h * 0.02, yT - h * 0.02, tw + h * 0.04, h * 0.025, blanco);
    g.fillStyle = vano; arcoV(x, base - h * 0.88, h * 0.08, h * 0.15); g.fillStyle = vano; arcoV(x, yT + h * 0.17, h * 0.09, h * 0.14);
    g.fillStyle = blanco; g.beginPath(); g.ellipse(x, yT - h * 0.02, tw * 0.45, h * 0.1, 0, Math.PI, 0); g.fill(); cruz(x, yT - h * 0.1, yT - h * 0.22, h * 0.035, metal);
    // los mbokaja (cocoteros)
    for (const [u, al] of [[-1.25, 0.8], [-1.6, 0.65], [1.25, 0.7]]) { const px = x + h * u; g.strokeStyle = tronco; g.lineWidth = Math.max(0.7, h * 0.025); g.beginPath(); g.moveTo(px, base + h * 0.04); g.lineTo(px + h * 0.02, base - h * al); g.stroke();
      palmaLlena(g, px + h * 0.02, base - h * al, h * al * 0.32, palma); }
  }

  // --- Yuty: la iglesia Nuestra Señora de la Natividad: el frente blanco de molduras amarillas, la torre del medio con la campana y la
  // cúpula, el óculo, los pináculos y los frontones curvos de los costados con sus puertas en arco; y la locomotora del museo
  // ferroviario, que recuerda el ramal del tren a Abaí ---
  function yutyEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('yuty', 1.1, 1.3, 1.9, t, anim, kLuz, kNb, T, yAgua, armarYuty); }
  function armarYuty(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const blanco = paredHito('#f6f4ee', noche, kNb, T), blancoO = oscuro(blanco, 0.1), amar = colHito('#e8c030', noche, kNb, T, 0.05, 0.35), vano = noche > 0.3 ? luzHito(noche) : colHito('#4a3a30', noche, kNb, T, 0.05, 0.3), metal = colHito('#3a3a3a', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x + h * 1.0, x + h * 1.9, base - h * 0.1, h, T, 791, 0.55, 6);
    // los cuerpos de los costados con los frontones curvos
    for (const s of [-1, 1]) { const cx = x + s * h * 0.6; rect(cx - h * 0.3, base - h * 0.38, h * 0.6, h * 0.38, blanco); rect(cx - h * 0.32, base - h * 0.05, h * 0.64, h * 0.05, amar);
      g.strokeStyle = amar; g.lineWidth = Math.max(0.6, h * 0.022); g.fillStyle = blanco; g.beginPath(); g.moveTo(cx - h * 0.3, base - h * 0.38); g.quadraticCurveTo(cx, base - h * 0.62, cx + h * 0.3, base - h * 0.38); g.fill(); g.stroke();
      g.fillStyle = vano; arcoV(cx, base - h * 0.05, h * 0.14, h * 0.24); rect(cx - h * 0.3, base - h * 0.39, h * 0.6, h * 0.02, amar); }
    // el cuerpo del medio con las pilastras amarillas
    rect(x - h * 0.3, base - h * 0.62, h * 0.6, h * 0.62, blanco); for (const u of [-0.27, -0.12, 0.09, 0.24]) rect(x + h * u, base - h * 0.62, h * 0.035, h * 0.6, amar);
    rect(x - h * 0.32, base - h * 0.64, h * 0.64, h * 0.03, amar); g.fillStyle = vano; arcoV(x, base - h * 0.05, h * 0.14, h * 0.3);
    rect(x - h * 0.1, base - h * 0.42, h * 0.2, h * 0.04, colHito('#3a9a5a', noche, kNb, T, 0.05, 0.35));
    g.fillStyle = blanco; g.beginPath(); g.moveTo(x - h * 0.32, base - h * 0.64); g.lineTo(x, base - h * 0.8); g.lineTo(x + h * 0.32, base - h * 0.64); g.closePath(); g.fill(); g.strokeStyle = amar; g.beginPath(); g.moveTo(x - h * 0.32, base - h * 0.64); g.lineTo(x, base - h * 0.8); g.lineTo(x + h * 0.32, base - h * 0.64); g.stroke();
    g.fillStyle = metal; g.beginPath(); g.arc(x, base - h * 0.53, h * 0.04, 0, 6.283); g.fill();
    for (const s of [-1, 1]) { rect(x + s * h * 0.3 - h * 0.03, base - h * 0.78, h * 0.06, h * 0.14, blanco); rect(x + s * h * 0.3 - h * 0.035, base - h * 0.79, h * 0.07, h * 0.02, amar); }
    // la torre, la campana y la cúpula
    const tw = h * 0.2, yT = base - h * 1.05; rect(x - tw / 2, yT, tw, h * 0.27, blanco); rect(x + tw / 2 - h * 0.03, yT, h * 0.03, h * 0.27, blancoO); rect(x - tw / 2 - h * 0.02, yT + h * 0.25, tw + h * 0.04, h * 0.025, amar);
    g.fillStyle = vano; arcoV(x, yT + h * 0.2, h * 0.08, h * 0.13); g.fillStyle = amar; g.beginPath(); g.arc(x, yT + h * 0.11, h * 0.025, Math.PI, 0); g.fill();
    g.fillStyle = blanco; g.beginPath(); g.ellipse(x, yT, tw * 0.5, h * 0.13, 0, Math.PI, 0); g.fill(); rect(x - h * 0.012, yT - h * 0.16, h * 0.024, h * 0.03, amar); cruz(x, yT - h * 0.14, yT - h * 0.26, h * 0.035, metal);
    // la locomotora del museo ferroviario, a la izquierda
    rect(x - h * 1.85, base + h * 0.05, h * 0.9, h * 0.008, colHito('#6a6a6a', noche, kNb, T, 0.05, 0.3));
    locomotoraHito(g, x - h * 1.8, base + h * 0.05, h * 0.5, colHito('#1f2124', noche, kNb, T, 0.03, 0.15), colHito('#b83a2a', noche, kNb, T, 0.05, 0.3), colHito('#9aa0a6', noche, kNb, T, 0.06, 0.35), h);
  }

  // --- San Juan Nepomuceno: la imagen grande del santo patrono, con su birrete y el crucifijo en las manos, delante de la cúpula blanca
  // de la iglesia y su campanario abierto; y el manantial Ykua Kurusu, con su cruz, donde se fundó el pueblo ---
  function nepomucenoEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('nepomuceno', 1.1, 1.15, 1.9, t, anim, kLuz, kNb, T, yAgua, armarNepomuceno); }
  function armarNepomuceno(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const blanco = paredHito('#f4f2ee', noche, kNb, T), blancoO = oscuro(blanco, 0.12), teja = colHito('#a85a3a', noche, kNb, T, 0.05, 0.35), pared = paredHito('#e8c8a0', noche, kNb, T), vano = noche > 0.3 ? luzHito(noche) : colHito('#4a4a50', noche, kNb, T, 0.05, 0.3);
    const bronce = colHito('#5a4a3a', noche, kNb, T, 0.04, 0.3), bronceC = claro(bronce, 0.18), negro = colHito('#22242a', noche, kNb, T, 0.03, 0.2), metal = colHito('#3a3a3a', noche, kNb, T, 0.05, 0.3), oro = colHito('#c8a040', noche, kNb, T, 0.05, 0.35), agua = colHito('#6aa0c0', noche, kNb, T, 0.08, 0.45), piedra = colHito('#9a9080', noche, kNb, T, 0.06, 0.4);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x - h * 1.9, x - h * 1.0, base, h, T, 801, 0.6, 8);
    // la iglesia: la galería de tejas, la cúpula y el campanario abierto
    rect(x - h * 0.7, base - h * 0.3, h * 1.5, h * 0.3, pared); techoTejas(g, x - h * 0.7, x + h * 0.8, base - h * 0.3, base - h * 0.42, h * 0.05, teja, h);
    for (let px = x - h * 0.6; px < x + h * 0.7; px += h * 0.22) rect(px, base - h * 0.28, h * 0.04, h * 0.28, blanco);
    const dx = x + h * 0.15, dy = base - h * 0.42; rect(dx - h * 0.3, dy - h * 0.14, h * 0.6, h * 0.14, blanco); for (let k = 0; k < 4; k++) { g.fillStyle = vano; arcoV(dx - h * 0.21 + k * h * 0.14, dy - h * 0.02, h * 0.06, h * 0.09); }
    g.fillStyle = blanco; g.beginPath(); g.ellipse(dx, dy - h * 0.14, h * 0.3, h * 0.3, 0, Math.PI, 0); g.fill(); g.fillStyle = blancoO; g.beginPath(); g.ellipse(dx + h * 0.12, dy - h * 0.14, h * 0.18, h * 0.28, 0, Math.PI * 1.5, 0); g.fill();
    rect(dx - h * 0.04, dy - h * 0.5, h * 0.08, h * 0.08, blanco); cruz(dx, dy - h * 0.5, dy - h * 0.72, h * 0.07, metal);
    const bx = x - h * 0.5; g.strokeStyle = blanco; g.lineWidth = Math.max(0.6, h * 0.025); g.beginPath(); g.moveTo(bx - h * 0.12, base - h * 0.3); g.lineTo(bx - h * 0.12, base - h * 0.95); g.moveTo(bx + h * 0.12, base - h * 0.3); g.lineTo(bx + h * 0.12, base - h * 0.95); g.moveTo(bx - h * 0.14, base - h * 0.6); g.lineTo(bx + h * 0.14, base - h * 0.6); g.stroke();
    rect(bx - h * 0.16, base - h * 0.98, h * 0.32, h * 0.04, blanco); g.fillStyle = oro; g.beginPath(); g.arc(bx, base - h * 0.84, h * 0.05, Math.PI, 0); g.fill(); rect(bx - h * 0.05, base - h * 0.84, h * 0.1, h * 0.015, oro);
    // la imagen del santo, en primer plano a la derecha
    const sx = x + h * 0.95, sy = base + h * 0.1;
    g.fillStyle = negro; g.beginPath(); g.moveTo(sx - h * 0.22, sy); g.lineTo(sx - h * 0.16, sy - h * 0.6); g.lineTo(sx + h * 0.14, sy - h * 0.6); g.lineTo(sx + h * 0.2, sy); g.closePath(); g.fill();
    g.fillStyle = bronce; g.beginPath(); g.moveTo(sx - h * 0.2, sy - h * 0.55); g.lineTo(sx + h * 0.18, sy - h * 0.55); g.lineTo(sx + h * 0.13, sy - h * 0.4); g.lineTo(sx - h * 0.15, sy - h * 0.4); g.closePath(); g.fill();
    g.fillStyle = bronceC; g.beginPath(); g.arc(sx - h * 0.01, sy - h * 0.66, h * 0.07, 0, 6.283); g.fill(); g.fillStyle = bronce; g.beginPath(); g.arc(sx - h * 0.01, sy - h * 0.62, h * 0.06, 0, Math.PI); g.fill();
    g.fillStyle = negro; g.beginPath(); g.moveTo(sx - h * 0.08, sy - h * 0.71); g.lineTo(sx - h * 0.06, sy - h * 0.84); g.lineTo(sx + h * 0.04, sy - h * 0.84); g.lineTo(sx + h * 0.06, sy - h * 0.71); g.closePath(); g.fill();
    g.strokeStyle = oro; g.lineWidth = Math.max(0.5, h * 0.012); g.beginPath(); g.moveTo(sx - h * 0.2, sy - h * 0.38); g.lineTo(sx + h * 0.12, sy - h * 0.5); g.moveTo(sx - h * 0.1, sy - h * 0.48); g.lineTo(sx - h * 0.06, sy - h * 0.38); g.stroke();
    // el manantial Ykua Kurusu
    const mx = x - h * 1.35; g.fillStyle = piedra; g.beginPath(); g.ellipse(mx, base + h * 0.1, h * 0.28, h * 0.07, 0, 0, 6.283); g.fill(); g.fillStyle = agua; g.beginPath(); g.ellipse(mx, base + h * 0.1, h * 0.22, h * 0.045, 0, 0, 6.283); g.fill();
    cruz(mx, base + h * 0.05, base - h * 0.25, h * 0.06, colHito('#f4f2ee', noche, kNb, T, 0.05, 0.35));
  }

  // --- Carayaó: la entrada de la parroquia San Blas, con su portón de madera y el cartel «Cleto Romero», las gradas de ladrillo y el
  // parque de árboles; al fondo, el templo ---
  function carayaoEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('carayao', 1.1, 1.0, 1.9, t, anim, kLuz, kNb, T, yAgua, armarCarayao); }
  function armarCarayao(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const madera = colHito('#8a6a48', noche, kNb, T, 0.05, 0.35), maderaO = oscuro(madera, 0.25), azul = colHito('#22306a', noche, kNb, T, 0.03, 0.2), lad = colHito('#b8503a', noche, kNb, T, 0.05, 0.35), ladC = claro(lad, 0.12);
    const pared = lejosHito('#f2ece0', noche, kNb, T, 0.25), teja = lejosHito('#a85a3a', noche, kNb, T, 0.25), vano = noche > 0.3 ? luzHito(noche, 0.8) : lejosHito('#4a4a4a', noche, kNb, T, 0.25), metal = colHito('#3a3a3a', noche, kNb, T, 0.05, 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.36 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el templo al fondo
    const ix = x + h * 0.95, iy = base - h * 0.05; rect(ix - h * 0.3, iy - h * 0.3, h * 0.6, h * 0.3, pared); g.fillStyle = teja; g.beginPath(); g.moveTo(ix - h * 0.34, iy - h * 0.3); g.lineTo(ix, iy - h * 0.45); g.lineTo(ix + h * 0.34, iy - h * 0.3); g.closePath(); g.fill();
    rect(ix - h * 0.4, iy - h * 0.62, h * 0.14, h * 0.62, pared); g.fillStyle = vano; arcoV(ix - h * 0.33, iy - h * 0.45, h * 0.06, h * 0.1); g.fillStyle = vano; arcoV(ix, iy, h * 0.1, h * 0.18); cruz(ix - h * 0.33, iy - h * 0.62, iy - h * 0.72, h * 0.025, metal);
    arbolesHito(g, x - h * 1.9, x - h * 0.55, base - h * 0.04, h, T, 811, 0.62, 7); arbolesHito(g, x + h * 1.35, x + h * 1.9, base - h * 0.04, h, T, 812, 0.55, 6);
    // los arbolitos sueltos del parque
    for (const [u, r] of [[-1.5, 0.12], [-0.85, 0.1], [0.55, 0.09], [1.55, 0.11]]) { rect(x + h * u - h * 0.008, base - h * 0.22, h * 0.016, h * 0.22, colHito('#6a5040', noche, kNb, T, 0.05, 0.3)); g.fillStyle = oscuro(T[1], 0.1); g.beginPath(); g.arc(x + h * u, base - h * 0.28, h * r, 0, 6.283); g.fill(); }
    // las gradas de ladrillo
    for (let k = 0; k < 3; k++) { const w = h * (0.75 - k * 0.1), yy = base + h * (0.12 - k * 0.05); rect(x - w, yy - h * 0.05, w * 2, h * 0.05, k % 2 ? ladC : lad); }
    // el portón: los postes, el travesaño con el cartel y las dos hojas de madera
    const p1 = x - h * 0.48, p2 = x + h * 0.48, yP = base - h * 0.75, yS = base + h * 0.02;
    rect(p1 - h * 0.03, yP, h * 0.06, yS - yP, madera); rect(p2 - h * 0.03, yP, h * 0.06, yS - yP, madera); rect(p1 - h * 0.06, yP - h * 0.03, p2 - p1 + h * 0.12, h * 0.05, maderaO);
    rect(x - h * 0.42, yP + h * 0.04, h * 0.84, h * 0.11, azul); textoHito(g, 'PARROQUIA SAN BLAS', x, yP + h * 0.095, h * 0.76, h * 0.07, '#f4f4ee', 800);
    rect(x - h * 0.3, yP + h * 0.16, h * 0.6, h * 0.08, azul); textoHito(g, 'CLETO ROMERO', x, yP + h * 0.2, h * 0.52, h * 0.055, '#f4f4ee', 800);
    g.strokeStyle = madera; g.lineWidth = Math.max(0.5, h * 0.018); g.beginPath();
    for (const [a, b] of [[p1 + h * 0.03, x - h * 0.01], [x + h * 0.01, p2 - h * 0.03]]) { const yA = base - h * 0.32, yB = yS - h * 0.02; g.moveTo(a, yA); g.lineTo(b, yA); g.moveTo(a, yB); g.lineTo(b, yB); g.moveTo(a, (yA + yB) / 2); g.lineTo(b, (yA + yB) / 2); g.moveTo(a, yA); g.lineTo(b, yB); g.moveTo(a, yB); g.lineTo(b, yA); g.moveTo(a, yA); g.lineTo(a, yB); g.moveTo(b, yA); g.lineTo(b, yB); }
    g.stroke();
  }

  // --- Repatriación: la Municipalidad, de ladrillo visto abajo con las columnas rojas, el friso blanco con el nombre y los ventanales
  // azules del piso alto; alrededor, los cultivos de la colonia ---
  function repatriacionEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('repatriacion', 1.1, 0.85, 1.9, t, anim, kLuz, kNb, T, yAgua, armarRepatriacion, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x - h * 1.18, base - h * 0.78, h * 0.2, h * 0.13, t2, anim2, noche, kNb2, 0.4));
  }
  function armarRepatriacion(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const lad = colHito('#b0503a', noche, kNb, T, 0.05, 0.35), ladO = oscuro(lad, 0.2), rojo = colHito('#d42a26', noche, kNb, T, 0.04, 0.3), blanco = paredHito('#f6f4ee', noche, kNb, T), azul = noche > 0.3 ? luzHito(noche, 0.85) : colHito('#3a6ab0', noche, kNb, T, 0.05, 0.35);
    const vidrio = noche > 0.3 ? luzHito(noche, 0.9) : colHito('#3a4048', noche, kNb, T, 0.05, 0.3), negro = colHito('#2a2c30', noche, kNb, T, 0.03, 0.2), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35), grada = colHito('#c8b8a8', noche, kNb, T, 0.06, 0.4);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    sembradoHito(g, x + h * 1.05, x + h * 1.9, base - h * 0.06, base + h * 0.1, colHito('#7aa84a', noche, kNb, T, 0.1, 0.45), colHito('#56803a', noche, kNb, T, 0.1, 0.45));
    arbolesHito(g, x - h * 1.9, x - h * 1.0, base, h, T, 821, 0.55, 7); arbolesHito(g, x + h * 0.95, x + h * 1.3, base - h * 0.05, h, T, 822, 0.5, 6);
    const a = x - h * 0.9, b = x + h * 0.9, y1 = base - h * 0.32, y2 = base - h * 0.42, y3 = base - h * 0.66;
    // la planta baja de ladrillo
    rect(a, y1, b - a, base - y1, lad); g.strokeStyle = ladO; g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (let yy = y1 + h * 0.03; yy < base; yy += h * 0.03) { g.moveTo(a, yy); g.lineTo(b, yy); } g.stroke();
    rect(x - h * 0.15, base - h * 0.24, h * 0.3, h * 0.24, vidrio); rect(x - h * 0.75, base - h * 0.24, h * 0.35, h * 0.24, vidrio); rect(x + h * 0.4, base - h * 0.2, h * 0.3, h * 0.13, vidrio);
    rect(a - h * 0.05, base - h * 0.04, h * 0.5, h * 0.04, grada);
    // el piso alto con los ventanales azules y el alero
    rect(a, y3, b - a, y2 - y3, blanco); for (let k = 0; k < 6; k++) rect(a + h * 0.06 + k * (b - a - h * 0.1) / 6, y3 + h * 0.03, (b - a - h * 0.1) / 6 - h * 0.03, y2 - y3 - h * 0.05, azul);
    rect(a - h * 0.05, y3 - h * 0.04, b - a + h * 0.1, h * 0.04, negro); rect(a - h * 0.06, y3 - h * 0.055, b - a + h * 0.12, h * 0.018, blanco);
    // el friso con el nombre y las columnas rojas
    rect(a - h * 0.04, y2, b - a + h * 0.08, y1 - y2, blanco); textoHito(g, 'MUNICIPALIDAD DE REPATRIACIÓN', x + h * 0.12, (y1 + y2) / 2, h * 1.35, h * 0.065, rojo, 900);
    for (const u of [-0.88, -0.42, 0.18, 0.88]) rect(x + h * u - h * 0.025, y3, h * 0.05, base - y3, rojo);
    rect(x - h * 1.18, base - h * 0.78, h * 0.01, h * 0.78, metal);
  }

  // --- Yhú: el arco de la entrada sobre la ruta: los dos pilares de piedra con las torrecitas de hierro, la viga reticulada con el cartel
  // verde de bienvenida, la ruta con su línea amarilla, las barandas blancas y, detrás, las hileras de eucaliptos ---
  function yhuEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('yhu', 1.1, 1.0, 1.9, t, anim, kLuz, kNb, T, yAgua, armarYhu); }
  function armarYhu(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const piedra = colHito('#7a7068', noche, kNb, T, 0.06, 0.35), piedraO = oscuro(piedra, 0.25), hierro = colHito('#2a2c30', noche, kNb, T, 0.03, 0.2), verde = colHito('#2a7a3a', noche, kNb, T, 0.03, 0.2), asf = colHito('#5a5c60', noche, kNb, T, 0.05, 0.3);
    const blanco = colHito('#f0f0ec', noche, kNb, T, 0.05, 0.35), banq = colHito('#7aa04a', noche, kNb, T, 0.1, 0.45), euca = colHito('#4a6a48', noche, kNb, T, 0.08, 0.4), tronco = colHito('#c8c4b8', noche, kNb, T, 0.06, 0.4), letra = noche > 0.3 ? '#fff6d8' : '#f6f6f0';
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // las hileras de eucaliptos, altos y finos
    for (let px = x - h * 1.9; px < x - h * 0.25; px += h * 0.07) { const al = h * (0.5 + 0.1 * Math.sin(px * 0.7)); g.strokeStyle = tronco; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); g.moveTo(px, base); g.lineTo(px, base - al); g.stroke(); g.fillStyle = euca; g.beginPath(); g.ellipse(px, base - al * 0.78, h * 0.035, al * 0.28, 0, 0, 6.283); g.fill(); }
    arbolesHito(g, x + h * 0.6, x + h * 1.9, base, h, T, 831, 0.35, 5);
    rutaHito(g, x, base, h, 0.34, h * 0.42, asf, colHito('#f2c21e', noche, kNb, T, 0.04, 0.3), banq);
    // las barandas blancas
    for (const s of [-1, 1]) { g.strokeStyle = blanco; g.lineWidth = Math.max(0.5, h * 0.014); g.beginPath(); g.moveTo(x + s * h * 0.6, base + h * 0.3); g.lineTo(x + s * h * 0.12, base + h * 0.0); g.stroke(); }
    // los pilares de piedra con las torrecitas de hierro
    const viga = base - h * 0.82;
    for (const s of [-1, 1]) { const px = x + s * h * 0.75; rect(px - h * 0.08, viga, h * 0.16, base + h * 0.15 - viga, piedra); rect(px + h * 0.02, viga, h * 0.06, base + h * 0.15 - viga, piedraO);
      g.strokeStyle = piedraO; g.lineWidth = Math.max(0.3, h * 0.005); g.beginPath(); for (let yy = viga + h * 0.06; yy < base + h * 0.15; yy += h * 0.06) { g.moveTo(px - h * 0.08, yy); g.lineTo(px + h * 0.08, yy); } g.stroke();
      for (const yy of [viga + h * 0.2, base - h * 0.15]) rect(px - h * 0.085, yy, h * 0.17, h * 0.03, hierro);
      g.strokeStyle = hierro; g.lineWidth = Math.max(0.4, h * 0.008); g.strokeRect(px - h * 0.07, viga - h * 0.14, h * 0.14, h * 0.14); g.beginPath(); g.moveTo(px - h * 0.07, viga - h * 0.14); g.lineTo(px + h * 0.07, viga); g.moveTo(px + h * 0.07, viga - h * 0.14); g.lineTo(px - h * 0.07, viga); g.stroke(); }
    // la viga reticulada y el cartel
    g.strokeStyle = hierro; g.lineWidth = Math.max(0.4, h * 0.01); g.beginPath(); g.moveTo(x - h * 0.85, viga - h * 0.1); g.lineTo(x + h * 0.85, viga - h * 0.1); g.moveTo(x - h * 0.85, viga - h * 0.02); g.lineTo(x + h * 0.85, viga - h * 0.02);
    for (let px = x - h * 0.85; px < x + h * 0.85; px += h * 0.08) { g.moveTo(px, viga - h * 0.02); g.lineTo(px + h * 0.04, viga - h * 0.1); g.lineTo(px + h * 0.08, viga - h * 0.02); } g.stroke();
    rect(x - h * 0.45, viga - h * 0.13, h * 0.9, h * 0.18, verde); rect(x - h * 0.44, viga - h * 0.12, h * 0.88, h * 0.006, letra); rect(x - h * 0.44, viga + h * 0.034, h * 0.88, h * 0.006, letra);
    textoHito(g, 'BIENVENIDO A LA', x, viga - h * 0.075, h * 0.6, h * 0.055, letra, 800); textoHito(g, 'CIUDAD DE YHU', x, viga - h * 0.005, h * 0.62, h * 0.055, letra, 800);
  }

  // --- Santa Rosa del Aguaray: las letras «YO ♥ Santa Rosa del Aguaray» de la plaza de la terminal, con el corazón rojo, la paloma
  // blanca, el piso de damero naranja y blanco y los mástiles; a un costado, la Laguna Blanca, de arena blanca y agua transparente ---
  function aguarayEsc(t, anim, kLuz, kNb, T, yAgua) {
    hitoSimple('aguaray', 1.1, 1.05, 1.9, t, anim, kLuz, kNb, T, yAgua, armarAguaray, (x, base, h, t2, anim2, noche, kNb2) => banderaHito(x + h * 0.26, base - h * 0.95, h * 0.2, h * 0.13, t2, anim2, noche, kNb2, 0.6));
  }
  function armarAguaray(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = noche > 0.3 ? '#fff8e8' : colHito('#f6f6f2', noche, kNb, T, 0.04, 0.3), sombra = colHito('#9a9a9a', noche, kNb, T, 0.05, 0.4), rojo = colHito('#d82a2a', noche, kNb, T, 0.03, 0.25), verde = colHito('#3aa04a', noche, kNb, T, 0.03, 0.25), oscuroB = colHito('#3a4a3a', noche, kNb, T, 0.04, 0.3);
    const nar = colHito('#f06a1a', noche, kNb, T, 0.05, 0.35), baldo = colHito('#f4f2ee', noche, kNb, T, 0.05, 0.4), metal = colHito('#c8ccd0', noche, kNb, T, 0.06, 0.35), arena = colHito('#f2eee0', noche, kNb, T, 0.06, 0.45), laguna = colHito('#4ab0c8', noche, kNb, T, 0.06, 0.45);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.42 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // la Laguna Blanca, a la izquierda, entre el monte
    arbolesHito(g, x - h * 1.9, x - h * 0.9, base - h * 0.15, h, T, 841, 0.45, 4);
    g.fillStyle = arena; g.beginPath(); g.ellipse(x - h * 1.4, base - h * 0.02, h * 0.55, h * 0.13, 0, 0, 6.283); g.fill(); g.fillStyle = laguna; g.beginPath(); g.ellipse(x - h * 1.45, base - h * 0.06, h * 0.45, h * 0.07, 0, 0, 6.283); g.fill();
    arbolesHito(g, x + h * 0.9, x + h * 1.9, base - h * 0.05, h, T, 842, 0.5, 6);
    // el damero naranja y blanco
    const yB = base + h * 0.3, yF = base - h * 0.02, P = (u, v) => [x + (u - 0.5) * h * 2.4 * (1 - 0.35 * (1 - v)), yF + (yB - yF) * v];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { const v0 = i / 6, v1 = (i + 1) / 6, u0 = j / 12, u1 = (j + 1) / 12; g.fillStyle = (i + j) % 2 ? nar : baldo; g.beginPath(); g.moveTo(...P(u0, v0)); g.lineTo(...P(u1, v0)); g.lineTo(...P(u1, v1)); g.lineTo(...P(u0, v1)); g.closePath(); g.fill(); }
    // los mástiles
    for (const u of [-0.12, 0.26, 0.6]) rect(x + h * u, base - h * 0.95, h * 0.012, h * 0.95, metal);
    rect(x - h * 0.11, base - h * 0.95, h * 0.18, h * 0.12, nar); rect(x + h * 0.61, base - h * 0.95, h * 0.18, h * 0.12, colHito('#f4f4f4', noche, kNb, T, 0.05, 0.35));
    // las letras
    rect(x - h * 0.05, base - h * 0.13, h * 0.95, h * 0.11, oscuroB); textoHito(g, 'del Aguaray', x + h * 0.45, base - h * 0.075, h * 0.8, h * 0.08, blanco, 700);
    textoHito(g, 'YO', x - h * 0.72 + h * 0.012, base - h * 0.17 + h * 0.01, h * 0.3, h * 0.28, sombra, 900); textoHito(g, 'YO', x - h * 0.72, base - h * 0.17, h * 0.3, h * 0.28, blanco, 900);
    corazonHito(g, x - h * 0.33, base - h * 0.3, h * 0.1, rojo); textoHito(g, 'amo', x - h * 0.33, base - h * 0.2, h * 0.14, h * 0.06, blanco, 700, 'italic');
    textoHito(g, 'Santa Rosa', x + h * 0.43, base - h * 0.24, h * 0.9, h * 0.18, verde, 800);
    // la paloma blanca sobre el corazón
    g.fillStyle = blanco; g.beginPath(); g.ellipse(x - h * 0.33, base - h * 0.5, h * 0.05, h * 0.025, 0, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(x - h * 0.35, base - h * 0.5); g.lineTo(x - h * 0.48, base - h * 0.6); g.lineTo(x - h * 0.3, base - h * 0.52); g.moveTo(x - h * 0.31, base - h * 0.5); g.lineTo(x - h * 0.18, base - h * 0.6); g.lineTo(x - h * 0.34, base - h * 0.52); g.fill();
  }

  // --- Choré: las letras grandes «CHORE», verdes con la base amarilla, el corazón rojo y «ROHAYHU», sobre la tierra colorada y entre los
  // árboles; alrededor, las chacras de sésamo y de tabaco del distrito ---
  function choreEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('chore', 1.1, 0.8, 1.9, t, anim, kLuz, kNb, T, yAgua, armarChore); }
  function armarChore(g, x, base, h, noche, kNb, T, yAgua) {
    const verde = colHito('#4aa83a', noche, kNb, T, 0.04, 0.3), verdeO = oscuro(verde, 0.3), amar = colHito('#f2c21e', noche, kNb, T, 0.04, 0.3), rojo = colHito('#d82a2a', noche, kNb, T, 0.03, 0.25), tierra = colHito('#c86a3a', noche, kNb, T, 0.08, 0.4);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    sembradoHito(g, x - h * 1.9, x - h * 1.0, base - h * 0.05, base + h * 0.12, colHito('#8ab05a', noche, kNb, T, 0.1, 0.45), colHito('#6a8a44', noche, kNb, T, 0.1, 0.45));
    arbolesHito(g, x - h * 1.1, x + h * 1.9, base - h * 0.12, h, T, 851, 0.5, 4);
    g.fillStyle = tierra; g.beginPath(); g.moveTo(x - h * 1.4, base + h * 0.2); g.quadraticCurveTo(x - h * 1.1, base - h * 0.04, x - h * 0.6, base - h * 0.06); g.lineTo(x + h * 1.2, base - h * 0.06); g.quadraticCurveTo(x + h * 1.6, base + h * 0.05, x + h * 1.8, base + h * 0.2); g.closePath(); g.fill();
    // CHORE: verde arriba, amarillo abajo
    ['C', 'H', 'O', 'R', 'E'].forEach((l, i) => { const cx = x - h * 1.0 + i * h * 0.24, cy = base - h * 0.24;
      textoHito(g, l, cx + h * 0.015, cy + h * 0.012, h * 0.22, h * 0.4, verdeO, 900); textoHito(g, l, cx, cy, h * 0.22, h * 0.4, verde, 900);
      g.save(); g.beginPath(); g.rect(cx - h * 0.15, cy + h * 0.06, h * 0.3, h * 0.2); g.clip(); textoHito(g, l, cx, cy, h * 0.22, h * 0.4, amar, 900); g.restore(); });
    corazonHito(g, x + h * 0.32, base - h * 0.4, h * 0.08, rojo);
    ['R', 'O', 'H', 'A', 'Y', 'H', 'U'].forEach((l, i) => { const cx = x + h * 0.32 + i * h * 0.15, cy = base - h * 0.1; textoHito(g, l, cx + h * 0.01, cy + h * 0.008, h * 0.12, h * 0.2, oscuro(amar, 0.3), 900); textoHito(g, l, cx, cy, h * 0.12, h * 0.2, amar, 900); });
  }

  // --- Belén: el monumento del Trópico de Capricornio, que pasa por el pueblo: el pilar ocre con la placa de bronce de la latitud y la
  // esfera armilar de hierro arriba, en el potrero con su alambrado; atrás, el monte que acompaña al río Ypané ---
  function belenEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('belen', 1.1, 1.1, 1.9, t, anim, kLuz, kNb, T, yAgua, armarBelen); }
  function armarBelen(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const ocre = paredHito('#d8b060', noche, kNb, T), ocreO = oscuro(ocre, 0.18), bronce = colHito('#6a4028', noche, kNb, T, 0.04, 0.3), letra = colHito('#e8d0a0', noche, kNb, T, 0.04, 0.3), hierro = colHito('#4a4a4e', noche, kNb, T, 0.04, 0.3), poste = colHito('#6a5a48', noche, kNb, T, 0.05, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.36 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x - h * 1.9, x - h * 0.8, base - h * 0.05, h, T, 861, 0.45, 6); arbolesHito(g, x + h * 0.9, x + h * 1.9, base - h * 0.05, h, T, 862, 0.55, 6);
    rect(x - h * 1.5, base - h * 0.4, h * 0.015, h * 0.4, poste); g.fillStyle = oscuro(T[1], 0.12); g.beginPath(); g.arc(x - h * 1.5, base - h * 0.45, h * 0.14, 0, 6.283); g.fill();
    // el alambrado
    g.strokeStyle = poste; g.lineWidth = Math.max(0.4, h * 0.01); g.beginPath(); for (let px = x - h * 1.9; px < x + h * 1.9; px += h * 0.25) { g.moveTo(px, base + h * 0.02); g.lineTo(px, base - h * 0.12); } g.stroke();
    g.lineWidth = Math.max(0.3, h * 0.004); g.beginPath(); for (const yy of [-0.1, -0.06, -0.02]) { g.moveTo(x - h * 1.9, base + h * yy); g.lineTo(x + h * 1.9, base + h * yy); } g.stroke();
    // el pilar con la placa
    g.fillStyle = ocre; g.beginPath(); g.moveTo(x - h * 0.3, base + h * 0.06); g.lineTo(x - h * 0.2, base - h * 0.62); g.lineTo(x + h * 0.2, base - h * 0.62); g.lineTo(x + h * 0.3, base + h * 0.06); g.closePath(); g.fill();
    g.fillStyle = ocreO; g.beginPath(); g.moveTo(x + h * 0.12, base + h * 0.06); g.lineTo(x + h * 0.12, base - h * 0.62); g.lineTo(x + h * 0.2, base - h * 0.62); g.lineTo(x + h * 0.3, base + h * 0.06); g.closePath(); g.fill();
    rect(x - h * 0.17, base - h * 0.45, h * 0.27, h * 0.3, bronce);
    ['TRÓPICO DE CAPRICORNIO', 'MUNICIPALIDAD BELÉN', 'LATITUD -23°26′21″'].forEach((l, i) => textoHito(g, l, x - h * 0.035, base - h * (0.41 - i * 0.05), h * 0.23, h * 0.03, letra, 700));
    for (let k = 0; k < 3; k++) rect(x - h * 0.14, base - h * (0.26 - k * 0.03), h * 0.21, h * 0.006, letra);
    // la esfera armilar
    const cx = x, cy = base - h * 0.95, r = h * 0.26; rect(x - h * 0.01, base - h * 0.69, h * 0.02, h * 0.07, hierro);
    g.strokeStyle = hierro; g.lineWidth = Math.max(0.5, h * 0.01); g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
    for (const k of [0.35, 0.7]) { g.beginPath(); g.ellipse(cx, cy, r * k, r, 0, 0, 6.283); g.stroke(); }
    for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.ellipse(cx, cy + r * k, r * Math.sqrt(1 - k * k), r * 0.15 * Math.sqrt(1 - k * k), 0, 0, 6.283); g.stroke(); }
    g.lineWidth = Math.max(0.6, h * 0.014); g.beginPath(); g.ellipse(cx, cy, r * 1.15, r * 0.35, -0.42, 0, 6.283); g.stroke();
    g.beginPath(); g.moveTo(cx - r * 0.2, cy + r * 1.05); g.lineTo(cx + r * 0.2, cy - r * 1.05); g.stroke();
  }

  // --- Yby Yaú: el mural de bienvenida pintado con el monte y el cielo, el pedrón tallado delante, los pilares anaranjados y los
  // bancos de madera de la plazoleta; atrás, el cerro Memby y las lomas del norte ---
  function ybyYauEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('ybyyau', 1.1, 0.9, 1.9, t, anim, kLuz, kNb, T, yAgua, armarYbyYau); }
  function armarYbyYau(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const nar = colHito('#d8782a', noche, kNb, T, 0.05, 0.35), cielo = colHito('#8ac4e0', noche, kNb, T, 0.06, 0.45), monteM = colHito('#4a8a3a', noche, kNb, T, 0.06, 0.45), monteC = claro(monteM, 0.15), piedra = colHito('#4a4a3e', noche, kNb, T, 0.05, 0.35), piedraC = claro(piedra, 0.2);
    const madera = colHito('#c8603a', noche, kNb, T, 0.05, 0.35), cerro = lejosHito('#5a8a5a', noche, kNb, T, 0.4), letra = colHito('#c8402a', noche, kNb, T, 0.04, 0.3), letra2 = colHito('#2a2a6a', noche, kNb, T, 0.04, 0.3), vereda = colHito('#b8b0a0', noche, kNb, T, 0.06, 0.4);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.36 * noche);
    // el cerro Memby atrás
    g.fillStyle = cerro; g.beginPath(); g.moveTo(x + h * 0.4, base); g.quadraticCurveTo(x + h * 1.0, base - h * 0.75, x + h * 1.35, base - h * 0.72); g.quadraticCurveTo(x + h * 1.7, base - h * 0.6, x + h * 1.95, base); g.closePath(); g.fill();
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x - h * 1.9, x - h * 0.95, base, h, T, 871, 0.5, 7);
    rect(x - h * 1.3, base - h * 0.02, h * 2.8, h * 0.06, vereda);
    // el mural con su marco
    const a = x - h * 0.85, b = x + h * 0.85, yT = base - h * 0.62, yB = base - h * 0.06;
    rect(a, yT, b - a, yB - yT, cielo); g.fillStyle = monteM; g.beginPath(); g.moveTo(a, yB); for (let k = 0; k <= 12; k++) g.lineTo(a + (b - a) * k / 12, yT + h * (0.22 + 0.06 * Math.sin(k * 1.3))); g.lineTo(b, yB); g.closePath(); g.fill();
    g.fillStyle = monteC; for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(a + (b - a) * (k + 0.5) / 10, yT + h * (0.3 + 0.05 * Math.sin(k * 2.1)), h * 0.05, 0, 6.283); g.fill(); }
    textoHito(g, 'Bienvenidos a', x - h * 0.25, yT + h * 0.07, h * 0.5, h * 0.06, letra, 700, 'italic'); textoHito(g, 'YBY YAU', x + h * 0.3, yT + h * 0.08, h * 0.45, h * 0.1, letra2, 900);
    for (const s of [-1, 1]) rect(x + s * h * 0.85 - h * 0.05, yT - h * 0.05, h * 0.1, base - yT + h * 0.05, nar);
    // el pedrón tallado
    g.fillStyle = piedra; g.beginPath(); g.moveTo(x - h * 0.3, base); g.quadraticCurveTo(x - h * 0.34, base - h * 0.4, x - h * 0.05, base - h * 0.48); g.quadraticCurveTo(x + h * 0.25, base - h * 0.42, x + h * 0.26, base); g.closePath(); g.fill();
    g.strokeStyle = piedraC; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); g.moveTo(x - h * 0.2, base - h * 0.1); g.quadraticCurveTo(x - h * 0.15, base - h * 0.35, x - h * 0.02, base - h * 0.42); g.moveTo(x + h * 0.08, base - h * 0.05); g.quadraticCurveTo(x + h * 0.15, base - h * 0.25, x + h * 0.08, base - h * 0.4); g.stroke();
    // los bancos
    for (const s of [-1, 1]) { const bx = x + s * h * 1.2; rect(bx - h * 0.25, base - h * 0.13, h * 0.5, h * 0.04, madera); rect(bx - h * 0.25, base - h * 0.2, h * 0.5, h * 0.03, madera); rect(bx - h * 0.22, base - h * 0.09, h * 0.05, h * 0.09, oscuro(madera, 0.25)); rect(bx + h * 0.17, base - h * 0.09, h * 0.05, h * 0.09, oscuro(madera, 0.25)); }
  }

  // --- Bella Vista Norte: las letras blancas «BELLA VISTA» sobre la mesa de madera de patas rojas, la figura del poblador parado arriba y el
  // yacaré blanco al pie, entre el monte; y a la derecha, el río Apa con el puente que la une a Bela Vista, en Brasil ---
  function bellaVistaNorteEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('bvnorte', 1.1, 0.95, 1.9, t, anim, kLuz, kNb, T, yAgua, armarBellaVistaNorte); }
  function armarBellaVistaNorte(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect } = herrHito(g, h);
    const blanco = noche > 0.3 ? '#fff8e8' : colHito('#f6f6f2', noche, kNb, T, 0.04, 0.3), sombra = colHito('#a0a0a0', noche, kNb, T, 0.05, 0.4), tabla = colHito('#d8c49a', noche, kNb, T, 0.05, 0.35), tablaO = oscuro(tabla, 0.2), pata = colHito('#9a3a2a', noche, kNb, T, 0.05, 0.3);
    const piedra = colHito('#8a6a50', noche, kNb, T, 0.06, 0.4), yac = colHito('#eeeeea', noche, kNb, T, 0.05, 0.4), camisa = colHito('#f2c21e', noche, kNb, T, 0.04, 0.3), pant = colHito('#3a5a9a', noche, kNb, T, 0.04, 0.3), piel = colHito('#b88060', noche, kNb, T, 0.04, 0.3);
    const agua = colHito('#5a8aa0', noche, kNb, T, 0.08, 0.45), hormigon = colHito('#c8c4bc', noche, kNb, T, 0.06, 0.4);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    // el río Apa y el puente, a la derecha
    g.fillStyle = agua; g.beginPath(); g.moveTo(x + h * 1.2, base - h * 0.04); g.lineTo(x + h * 1.9, base - h * 0.04); g.lineTo(x + h * 1.9, base + h * 0.1); g.lineTo(x + h * 1.1, base + h * 0.1); g.closePath(); g.fill();
    rect(x + h * 1.05, base - h * 0.14, h * 0.85, h * 0.04, hormigon); for (const u of [1.3, 1.6]) rect(x + h * u, base - h * 0.1, h * 0.04, h * 0.14, hormigon);
    g.strokeStyle = hormigon; g.lineWidth = Math.max(0.3, h * 0.006); g.beginPath(); g.moveTo(x + h * 1.05, base - h * 0.19); g.lineTo(x + h * 1.9, base - h * 0.19); g.stroke();
    arbolesHito(g, x - h * 1.9, x + h * 1.05, base - h * 0.1, h, T, 881, 0.75, 6); arbolesHito(g, x + h * 1.4, x + h * 1.9, base - h * 0.2, h, T, 882, 0.4, 3);
    // la mesa de madera y sus patas
    const a = x - h * 1.05, b = x + h * 1.05, yM = base - h * 0.42;
    for (const u of [-0.95, -0.45, 0.05, 0.5, 0.95]) { rect(x + h * u - h * 0.025, yM, h * 0.05, base - yM, pata); g.strokeStyle = pata; g.lineWidth = Math.max(0.4, h * 0.02); g.beginPath(); g.moveTo(x + h * u, yM + h * 0.1); g.lineTo(x + h * u + h * 0.12, yM + h * 0.02); g.stroke(); }
    g.fillStyle = tabla; g.beginPath(); g.moveTo(a, yM); g.lineTo(a + h * 0.1, yM - h * 0.06); g.lineTo(b + h * 0.05, yM - h * 0.06); g.lineTo(b, yM); g.closePath(); g.fill(); rect(a, yM, b - a, h * 0.04, tablaO);
    for (const u of [-0.95, 0.05, 0.95]) rect(x + h * u - h * 0.08, base - h * 0.08, h * 0.16, h * 0.08, piedra);
    // las letras
    const L = 'BELLA VISTA'.split(''); L.forEach((l, i) => { if (l === ' ') return; const cx = a + h * 0.15 + i * (b - a - h * 0.25) / (L.length - 1), cy = yM - h * 0.2;
      textoHito(g, l, cx + h * 0.012, cy + h * 0.01, h * 0.14, h * 0.32, sombra, 900); textoHito(g, l, cx, cy, h * 0.14, h * 0.32, blanco, 900); });
    // el poblador sobre la mesa
    const px = x + h * 0.025, py = yM - h * 0.06; rect(px - h * 0.025, py - h * 0.18, h * 0.05, h * 0.18, pant); rect(px - h * 0.035, py - h * 0.32, h * 0.07, h * 0.14, camisa);
    g.fillStyle = piel; g.beginPath(); g.arc(px, py - h * 0.36, h * 0.03, 0, 6.283); g.fill(); rect(px - h * 0.05, py - h * 0.395, h * 0.1, h * 0.012, colHito('#d8c49a', noche, kNb, T, 0.05, 0.35));
    // el yacaré blanco al pie
    const yx = x + h * 0.55, yy = base + h * 0.06; g.fillStyle = yac; g.beginPath(); g.moveTo(yx - h * 0.3, yy); g.quadraticCurveTo(yx - h * 0.1, yy - h * 0.07, yx + h * 0.12, yy - h * 0.05); g.lineTo(yx + h * 0.32, yy - h * 0.02); g.lineTo(yx + h * 0.12, yy + h * 0.01); g.closePath(); g.fill();
    for (const u of [-0.1, 0.06]) rect(yx + h * u, yy - h * 0.01, h * 0.03, h * 0.03, yac);
  }

  // --- Benjamín Aceval: la iglesia del pueblo: el frente crema de la torre del medio con su chapitel blanco, los balcones y las ventanas
  // en arco, y la nave de ladrillo visto con sus pilastras; y la chimenea del viejo ingenio azucarero, entre los palmares del Bajo Chaco ---
  function acevalEsc(t, anim, kLuz, kNb, T, yAgua) { hitoSimple('aceval', 1.1, 1.25, 1.9, t, anim, kLuz, kNb, T, yAgua, armarAceval); }
  function armarAceval(g, x, base, h, noche, kNb, T, yAgua) {
    const { rect, arcoV, cruz } = herrHito(g, h);
    const crema = paredHito('#ecdcb0', noche, kNb, T), cremaO = oscuro(crema, 0.14), lad = colHito('#a85a3a', noche, kNb, T, 0.05, 0.35), ladO = oscuro(lad, 0.2), blanco = paredHito('#f6f4ee', noche, kNb, T), ocre = colHito('#c89a50', noche, kNb, T, 0.05, 0.35);
    const vano = noche > 0.3 ? luzHito(noche) : colHito('#4a4a50', noche, kNb, T, 0.05, 0.3), puerta = colHito('#b89a70', noche, kNb, T, 0.05, 0.35), metal = colHito('#3a3a3a', noche, kNb, T, 0.05, 0.3), chim = lejosHito('#9a4a32', noche, kNb, T, 0.3), palma = colHito('#5a7a4a', noche, kNb, T, 0.08, 0.4), tronco = colHito('#7a6a58', noche, kNb, T, 0.06, 0.35);
    if (noche > 0.05) halo(g, x, base - h * 0.25, h * 0.55, 0.38 * noche);
    // la chimenea del ingenio, lejos a la derecha
    g.fillStyle = chim; g.beginPath(); g.moveTo(x + h * 1.42, base); g.lineTo(x + h * 1.46, base - h * 0.95); g.lineTo(x + h * 1.54, base - h * 0.95); g.lineTo(x + h * 1.58, base); g.closePath(); g.fill(); rect(x + h * 1.44, base - h * 0.98, h * 0.12, h * 0.04, chim);
    rect(x + h * 1.2, base - h * 0.22, h * 0.6, h * 0.22, lejosHito('#b8a890', noche, kNb, T, 0.3));
    lomaHito(g, x, base, h * 1.7, h, yAgua, oscuro(T[1], 0.06));
    arbolesHito(g, x - h * 1.9, x - h * 1.1, base, h, T, 891, 0.55, 7);
    // la nave de ladrillo con pilastras
    const a = x + h * 0.15, b = x + h * 1.05, yA = base - h * 0.5; rect(a, yA, b - a, base - yA, lad); rect(a, yA - h * 0.03, b - a, h * 0.03, ladO);
    for (let k = 0; k < 4; k++) { const px = a + h * 0.05 + k * (b - a - h * 0.1) / 3; rect(px - h * 0.02, yA, h * 0.04, base - yA, ladO); }
    for (let k = 0; k < 3; k++) { g.fillStyle = vano; arcoV(a + h * 0.2 + k * h * 0.28, base - h * 0.2, h * 0.08, h * 0.16); }
    // el frente crema con la torre
    const f1 = x - h * 0.6, f2 = x + h * 0.15; rect(f1, base - h * 0.55, f2 - f1, h * 0.55, crema); rect(f2 - h * 0.05, base - h * 0.55, h * 0.05, h * 0.55, cremaO);
    for (const u of [0, 1]) rect(f1 + (f2 - f1) * u - h * 0.025, base - h * 0.62, h * 0.05, h * 0.62, ocre);
    rect(f1, base - h * 0.6, f2 - f1, h * 0.05, crema); g.strokeStyle = ocre; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); for (let px = f1; px < f2; px += h * 0.03) { g.moveTo(px, base - h * 0.6); g.lineTo(px, base - h * 0.55); } g.stroke();
    const cx = (f1 + f2) / 2; rect(cx - h * 0.12, base - h * 0.28, h * 0.24, h * 0.28, puerta); for (const u of [-0.25, 0.25]) { g.fillStyle = vano; arcoV(cx + h * u, base - h * 0.32, h * 0.08, h * 0.14); }
    const tw = h * 0.3, yT = base - h * 0.95; rect(cx - tw / 2, yT, tw, base - h * 0.6 - yT, crema); rect(cx + tw / 2 - h * 0.04, yT, h * 0.04, base - h * 0.6 - yT, cremaO);
    g.fillStyle = vano; arcoV(cx, base - h * 0.66, h * 0.09, h * 0.16); rect(cx - tw / 2 - h * 0.02, yT, tw + h * 0.04, h * 0.03, ocre);
    g.strokeStyle = ocre; g.lineWidth = Math.max(0.4, h * 0.008); g.beginPath(); for (let px = cx - tw / 2; px <= cx + tw / 2; px += h * 0.03) { g.moveTo(px, yT); g.lineTo(px, yT - h * 0.05); } g.moveTo(cx - tw / 2, yT - h * 0.05); g.lineTo(cx + tw / 2, yT - h * 0.05); g.stroke();
    rect(cx - h * 0.08, yT - h * 0.17, h * 0.16, h * 0.12, crema); g.fillStyle = vano; arcoV(cx, yT - h * 0.06, h * 0.05, h * 0.09);
    g.fillStyle = blanco; g.beginPath(); g.moveTo(cx - h * 0.1, yT - h * 0.17); g.quadraticCurveTo(cx - h * 0.08, yT - h * 0.28, cx, yT - h * 0.36); g.quadraticCurveTo(cx + h * 0.08, yT - h * 0.28, cx + h * 0.1, yT - h * 0.17); g.closePath(); g.fill();
    cruz(cx, yT - h * 0.36, yT - h * 0.44, h * 0.025, metal);
    // los karanday del Bajo Chaco
    for (const [u, al] of [[-0.95, 0.7], [1.2, 0.55]]) { const px = x + h * u; g.strokeStyle = tronco; g.lineWidth = Math.max(0.6, h * 0.02); g.beginPath(); g.moveTo(px, base + h * 0.03); g.lineTo(px, base - h * al); g.stroke(); palmaLlena(g, px, base - h * al, h * al * 0.3, palma); }
  }

  // --- Fernando de la Mora: la parroquia Medalla Milagrosa, en el centro de la ciudad (dibujada a partir de fotos): paredes crema con
  // guardas bordó, el frontón bajo, el gran ventanal en abanico, el pórtico de tres arcos sobre columnas rayadas, el mural azul de la
  // Virgen Milagrosa en el ala izquierda, la torre con su marco bordó y las almenas, y el cáliz blanco dibujado en el piso de la plaza ---
  function medallaEsc(t, anim, kLuz, kNb, T, yAgua) {
    const x = lomaAlta(), noche = 1 - kLuz, h = tamHito() * 1.2, w = h * 1.5, base = altColina(x) + eH * 0.03, y0 = base - h * 1.15;
    hitoPre('medalla', x - h * 2.6, y0, h * 5.2, Math.max(yAgua + 4, base + h * 1.1) - y0, noche, kNb, T, g => armarMedalla(g, x, base, h, w, noche, kNb, T, yAgua));
  }
  function armarMedalla(g, x, base, h, w, noche, kNb, T, yAgua) {
    const { rect, cruz } = herrHito(g, h);
    const crema = paredHito('#f1e6cc', noche, kNb, T), lado = oscuro(crema, 0.14), bordo = mezcla(mezcla('#8e1f2c', T[1], 0.08), NOCHE_HITO, noche * 0.3);
    const vano = noche > 0.3 ? luzHito(noche, 0.85) : mezcla('#2b2f38', crema, 0.12), vidrio = noche > 0.3 ? '#ffe2a6' : mezcla('#4f86b8', T[1], 0.1), marco = mezcla('#f7f6f2', NOCHE_HITO, noche * 0.3);
    if (noche > 0.05) halo(g, x, base - h * 0.4, h * 1.4, 0.28 * noche);
    lomaHito(g, x, base, w * 0.95, h, yAgua, oscuro(T[1], 0.06));
    const cx = x - h * 0.08, cw = w * 0.46, x1 = cx - cw / 2, x2 = cx + cw / 2, yE = base - h * 0.5, yA = base - h * 0.64;
    // las alas laterales, más bajas, con su cornisa bordó
    rect(x1 - w * 0.3, base - h * 0.36, w * 0.3, h * 0.36, crema); rect(x1 - w * 0.3 - h * 0.01, base - h * 0.375, w * 0.3 + h * 0.01, h * 0.022, bordo);
    rect(x2, base - h * 0.34, w * 0.36, h * 0.34, crema); rect(x2, base - h * 0.355, w * 0.36 + h * 0.01, h * 0.022, bordo); rect(x2 + w * 0.33, base - h * 0.34, w * 0.03, h * 0.34, lado);
    // el mural de la Virgen Milagrosa: arco bordó, fondo azul, la Virgen de manto azul con los brazos abiertos
    {
      const mx = x1 - w * 0.15, mw = h * 0.17, mb = base - h * 0.06, mt = base - h * 0.3;
      g.fillStyle = bordo; g.beginPath(); g.moveTo(mx - mw / 2 - h * 0.015, mb); g.lineTo(mx - mw / 2 - h * 0.015, mt + mw / 2); g.arc(mx, mt + mw / 2, mw / 2 + h * 0.015, Math.PI, 0); g.lineTo(mx + mw / 2 + h * 0.015, mb); g.closePath(); g.fill();
      g.fillStyle = mezcla(mezcla('#58a8d8', T[1], 0.08), NOCHE_HITO, noche * 0.3); g.beginPath(); g.moveTo(mx - mw / 2, mb); g.lineTo(mx - mw / 2, mt + mw / 2); g.arc(mx, mt + mw / 2, mw / 2, Math.PI, 0); g.lineTo(mx + mw / 2, mb); g.closePath(); g.fill();
      const blanco = mezcla('#fbfbf8', NOCHE_HITO, noche * 0.25), manto = mezcla('#1f5e9c', NOCHE_HITO, noche * 0.25), vy = mt + h * 0.05;
      g.fillStyle = blanco; g.beginPath(); g.moveTo(mx - h * 0.035, mb - h * 0.005); g.lineTo(mx - h * 0.012, vy + h * 0.04); g.lineTo(mx + h * 0.012, vy + h * 0.04); g.lineTo(mx + h * 0.035, mb - h * 0.005); g.closePath(); g.fill();
      g.fillStyle = manto; g.beginPath(); g.moveTo(mx - h * 0.05, mb - h * 0.01); g.lineTo(mx - h * 0.018, vy + h * 0.02); g.lineTo(mx - h * 0.006, vy + h * 0.06); g.lineTo(mx - h * 0.03, mb - h * 0.01); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(mx + h * 0.05, mb - h * 0.01); g.lineTo(mx + h * 0.018, vy + h * 0.02); g.lineTo(mx + h * 0.006, vy + h * 0.06); g.lineTo(mx + h * 0.03, mb - h * 0.01); g.closePath(); g.fill();
      g.fillStyle = blanco; g.beginPath(); g.arc(mx, vy + h * 0.012, h * 0.016, 0, 6.283); g.fill();
      g.strokeStyle = blanco; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath(); g.moveTo(mx - h * 0.012, vy + h * 0.05); g.lineTo(mx - h * 0.045, vy + h * 0.09); g.moveTo(mx + h * 0.012, vy + h * 0.05); g.lineTo(mx + h * 0.045, vy + h * 0.09); g.stroke();   // los brazos abiertos
    }
    // el cuerpo central: pared crema, el frontón bajo con la banda bordó y las pilastras bordó que lo enmarcan
    rect(x1, yE, cw, base - yE, crema);
    g.fillStyle = crema; g.beginPath(); g.moveTo(x1, yE + h * 0.002); g.lineTo(cx, yA); g.lineTo(x2, yE + h * 0.002); g.closePath(); g.fill();
    g.strokeStyle = bordo; g.lineWidth = Math.max(1, h * 0.03); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x1 - h * 0.03, yE + h * 0.03); g.lineTo(cx, yA - h * 0.012); g.lineTo(x2 + h * 0.03, yE + h * 0.03); g.stroke();
    rect(x1 - h * 0.035, yE - h * 0.06, h * 0.035, base - yE + h * 0.06, bordo); rect(x2, yE - h * 0.02, h * 0.035, base - yE + h * 0.02, bordo);
    rect(x1 - h * 0.035, yE - h * 0.17, h * 0.035, h * 0.12, bordo);                                // la pilastra izquierda sube y lleva la cruz
    cruz(x1 - h * 0.018, yE - h * 0.17, yE - h * 0.27, h * 0.03, mezcla('#e8e4dc', NOCHE_HITO, noche * 0.3));
    // el gran ventanal en abanico: medio círculo con marco blanco, vidrios azules y los rayos
    {
      const fy = base - h * 0.3, fr = cw * 0.3;
      g.fillStyle = marco; g.beginPath(); g.moveTo(cx - fr - h * 0.012, fy); g.arc(cx, fy, fr + h * 0.012, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = vidrio; g.beginPath(); g.moveTo(cx - fr, fy); g.arc(cx, fy, fr, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = marco; g.lineWidth = Math.max(0.5, h * 0.008); g.beginPath();
      for (let k = 1; k < 8; k++) { const a = Math.PI + k * Math.PI / 8; g.moveTo(cx + Math.cos(a) * fr * 0.3, fy + Math.sin(a) * fr * 0.3); g.lineTo(cx + Math.cos(a) * fr, fy + Math.sin(a) * fr); }
      g.moveTo(cx + fr * 0.3, fy); g.arc(cx, fy, fr * 0.3, 0, Math.PI, true); g.moveTo(cx + fr * 0.65, fy); g.arc(cx, fy, fr * 0.65, 0, Math.PI, true); g.stroke();
    }
    // el pórtico: tres arcos bordó sobre columnas crema con franjas
    {
      const pw = cw * 0.84, p1 = cx - pw / 2, span = pw / 3, yS = base - h * 0.15, r = span / 2;
      rect(p1 - h * 0.01, base - h * 0.27, pw + h * 0.02, h * 0.27, crema);
      for (let k = 0; k < 3; k++) {
        const ax = p1 + span * (k + 0.5), ri = r - h * 0.028;
        g.fillStyle = bordo; g.beginPath(); g.moveTo(ax - r, yS); g.arc(ax, yS, r, Math.PI, 0); g.lineTo(ax + ri, yS); g.arc(ax, yS, ri, 0, Math.PI, true); g.closePath(); g.fill();
        g.fillStyle = vano; g.beginPath(); g.moveTo(ax - ri, base); g.lineTo(ax - ri, yS); g.arc(ax, yS, ri, Math.PI, 0); g.lineTo(ax + ri, base); g.closePath(); g.fill();
      }
      for (let k = 0; k <= 3; k++) { const px = p1 + span * k; rect(px - h * 0.022, yS, h * 0.044, base - yS, crema); g.fillStyle = mezcla(oscuro(crema, 0.22), '#b9894f', 0.3); for (let j = 1; j < 5; j++) g.fillRect(px - h * 0.022, yS + (base - yS) * j / 5, h * 0.044, Math.max(0.5, h * 0.008)); }
      rect(p1 - h * 0.012, base - h * 0.275, pw + h * 0.024, h * 0.014, bordo);
    }
    // la torre, a la derecha: el marco bordó alto con remate en arco y las ventanitas con persianas, el campanario y las almenas
    {
      const tx = x2 + h * 0.12, tw = h * 0.2, tt = base - h * 0.88;
      rect(tx - tw / 2, tt, tw, base - tt, crema); rect(tx + tw / 2 - tw * 0.15, tt, tw * 0.15, base - tt, lado);
      const fw = tw * 0.46, fb = base - h * 0.12, ft = tt + h * 0.2;
      g.fillStyle = bordo; g.beginPath(); g.moveTo(tx - fw / 2, fb); g.lineTo(tx - fw / 2, ft + fw / 2); g.arc(tx, ft + fw / 2, fw / 2, Math.PI, 0); g.lineTo(tx + fw / 2, fb); g.closePath(); g.fill();
      const iw = fw - h * 0.024; g.fillStyle = crema; g.beginPath(); g.moveTo(tx - iw / 2, fb - h * 0.012); g.lineTo(tx - iw / 2, ft + fw / 2); g.arc(tx, ft + fw / 2, iw / 2, Math.PI, 0); g.lineTo(tx + iw / 2, fb - h * 0.012); g.closePath(); g.fill();
      for (let k = 0; k < 3; k++) {
        const vy = ft + h * 0.06 + k * (fb - ft - h * 0.1) / 2.6, vw = iw * 0.5, vh = h * 0.06, col = noche > 0.3 ? luzHito(noche, 0.7) : mezcla('#4d5560', crema, 0.15);
        g.fillStyle = col; g.beginPath(); g.moveTo(tx - vw / 2, vy + vh); g.lineTo(tx - vw / 2, vy + vw / 2); g.arc(tx, vy + vw / 2, vw / 2, Math.PI, 0); g.lineTo(tx + vw / 2, vy + vh); g.closePath(); g.fill();
        g.fillStyle = oscuro(col, 0.3); for (let j = 1; j < 4; j++) g.fillRect(tx - vw / 2, vy + vw / 2 + j * (vh - vw / 2) / 4, vw, Math.max(0.4, h * 0.004));
      }
      rect(tx - tw / 2 - h * 0.012, tt - h * 0.01, tw + h * 0.024, h * 0.02, bordo);                  // la cornisa
      const bt = tt - h * 0.11; rect(tx - tw / 2, bt, tw, tt - bt, crema);                            // el campanario
      g.fillStyle = vano; for (const k of [-1, 1]) { const ox = tx + k * tw * 0.22, ow = tw * 0.26; g.beginPath(); g.moveTo(ox - ow / 2, tt - h * 0.012); g.lineTo(ox - ow / 2, bt + h * 0.02 + ow / 2); g.arc(ox, bt + h * 0.02 + ow / 2, ow / 2, Math.PI, 0); g.lineTo(ox + ow / 2, tt - h * 0.012); g.closePath(); g.fill(); }
      rect(tx - tw / 2 - h * 0.01, bt - h * 0.012, tw + h * 0.02, h * 0.016, bordo);
      g.fillStyle = bordo; for (let k = 0; k < 5; k++) g.fillRect(tx - tw / 2 - h * 0.01 + k * (tw + h * 0.02 - h * 0.03) / 4, bt - h * 0.045, h * 0.03, h * 0.035);   // las almenas
    }
    // la plaza: el piso con guardas rojizas y el cáliz blanco dibujado delante de la puerta
    {
      const py = base + h * 0.012, piso = mezcla(mezcla('#a9a49c', T[1], 0.2), NOCHE_HITO, noche * 0.45), blanco = mezcla('#f4f2ec', NOCHE_HITO, noche * 0.4);
      g.fillStyle = piso; g.beginPath(); g.moveTo(x1 - w * 0.32, base); g.lineTo(x2 + w * 0.4, base); g.lineTo(x2 + w * 0.46, py + h * 0.045); g.lineTo(x1 - w * 0.38, py + h * 0.045); g.closePath(); g.fill();
      g.fillStyle = mezcla(mezcla('#a85a4a', T[1], 0.15), NOCHE_HITO, noche * 0.45); g.fillRect(x1 - w * 0.3, py + h * 0.004, w * 1.2, Math.max(0.6, h * 0.008));
      g.fillStyle = blanco; g.beginPath(); g.ellipse(cx, py + h * 0.014, h * 0.09, h * 0.012, 0, 0, Math.PI); g.fill();   // la copa del cáliz, vista en el piso
      g.fillRect(cx - h * 0.008, py + h * 0.02, h * 0.016, h * 0.012); g.beginPath(); g.ellipse(cx, py + h * 0.035, h * 0.05, h * 0.006, 0, 0, 6.283); g.fill();
    }
    monteHito(g, x, base, h, w, T, 91, 0.72);
  }
  // ¿Hay fuegos artificiales? En Paraguay se tiran en Nochebuena y en Año Nuevo, y en Caacupé el 8 de diciembre: el 7, el 24 y el 31 desde las 23:30
  // hasta la 1:00 del día siguiente (hora de Asunción). Devuelve 0 (no), 1 (sí) o 2 (gran final: de las 0:00 a las 0:03).
  // Se consulta cada 15 s.
  function hayFuegos() {
    const ahora = Date.now();
    if (eNuevo.prueba > ahora) { eNuevo.caacupe = document.documentElement.classList.contains('caacupe'); return 1; }   // fuegos de prueba (panel)
    if (Math.abs(ahora - eNuevo.t) < 15000) return eNuevo.si;
    const p = {}; eNuevo.t = ahora;
    try { new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(ahora)).forEach(x => { p[x.type] = +x.value; }); } catch (e) { return eNuevo.si = 0; }
    // también la medianoche del 8 de diciembre, día de la Virgen de Caacupé (desde las 23:30 del 7)
    const vispera = p.month === 12 && (p.day === 7 || p.day === 24 || p.day === 31) && p.hour * 60 + p.minute >= 23 * 60 + 30;
    const despues = ((p.month === 12 && (p.day === 8 || p.day === 25)) || (p.month === 1 && p.day === 1)) && p.hour < 1;
    eNuevo.caacupe = p.month === 12 && (p.day === 7 || p.day === 8);
    return eNuevo.si = !(vispera || despues) ? 0 : despues && p.minute < 3 ? 2 : 1;
  }

  function pintarEscena(t, dt, quieto) {
    if (lienzosRehacer) rehacerLienzos();
    const w = ec.clientWidth, h = ec.clientHeight;
    if (!w || !h) return;
    if (!quieto) latidoRayo(t, dt || 0);
    const simple = !prefsAnim.paisaje || !fx, d = Math.min(window.devicePixelRatio || 1, nivelR() < 0.75 ? 1 : 1.5);   // como el cielo: hasta 1,5 píxeles por punto (2 cuadruplica el trabajo en celulares); con calidad baja, 1
    if (w !== eW || h !== eH || d !== eD) { eW = w; eH = h; eD = d; ec.width = Math.round(w * d); ec.height = Math.round(h * d); ex.setTransform(d, 0, 0, d, 0, 0); eClave = ''; eEtqSucio = true; vAst.ok = false; eFundido = 0; }
    const clave = [ambClave, eW, eH, claveFx(), simple ? 1 : 0, amb.granizo ? 1 : 0, Math.round(vientoVis() / 8), Math.round(vientoHojas() / 8), mesLapacho() ? 1 : 0].join('|');
    if (eClave !== clave) {
      if (eClave && !quieto && !simple && vEsc.Ph) fotoFundido();      // cambió el clima, la ciudad o las preferencias (no el tamaño): fundido
      eClave = clave; eFirma = ''; armarEscena();
    }
    if (!vEsc.Ph) avanzarVisual(0, true);
    if (simple && !quieto) {                                      // paisaje apagado: un cuadro quieto que se repinta solo si cambian los colores (o cada minuto, por el sol)
      const firma = vEsc.Ph.join() + vEsc.Th[0] + Math.floor(Date.now() / 60000);
      if (firma === eFirma) return;
      eFirma = firma;
    }
    if (quieto || simple) dt = 0;
    const anim = !quieto && !simple;
    const A = amb, P = vEsc.Ph, zona = zonaEscena(), T = zona ? tonoZona(vEsc.Th, zona) : vEsc.Th, yAgua = eH * 0.74, vis = A.tipo === 'despejado' || A.tipo === 'parcial';
    const [kCca, kEstr, kAves, kLuci, kLuna, kNb, kLuz, kArco = 0, kCalor = 0] = vEsc.esc, ast = arcoAstros(), esp = efectoActivo('especiales');
    eAmp = zona ? ampZona(zona) : 1;
    if (anim) { const k = 1 - Math.exp(-dt / 380); par.x += (par.tx - par.x) * k; par.y += (par.ty - par.y) * k; } else par.x = par.y = 0;
    const pA = Math.min(10, eW * 0.008), pX = z => par.x * pA * z, pY = z => par.y * pA * 0.4 * z;   // desplazamiento de una capa a la distancia z (0 lejos … 1 cerca)
    // cielo
    const g = ex.createLinearGradient(0, 0, 0, yAgua); g.addColorStop(0, P[0]); g.addColorStop(0.55, P[1]); g.addColorStop(1, P[2]);
    ex.fillStyle = g; ex.fillRect(0, 0, eW, eH);
    if (eEstr.length && kEstr > 0.01) {                            // estrellas: en 4 grupos que titilan a destiempo (4 trazos en vez de uno por estrella)
      ex.fillStyle = '#fff';
      for (let k = 0; k < 4; k++) { ex.globalAlpha = kEstr * (0.3 + 0.55 * Math.sin(t / 900 + k * 1.7) ** 2); ex.beginPath(); for (let i = k; i < eEstr.length; i += 4) { const s = eEstr[i]; ex.moveTo(s.x + s.r, s.y); ex.arc(s.x, s.y, s.r, 0, 6.283); } ex.fill(); }
      ex.globalAlpha = 1;
    }
    if (eViaL && kEstr > 0.4) {                                     // Vía Láctea: noche despejada y sin luna (la luna llena la borra)
      const il = (1 - Math.cos(2 * Math.PI * edadLuna())) / 2, luna = A.tipo === 'nublado' ? 0 : vAst.mf * kLuna * (0.15 + 0.85 * il);
      const a = ((kEstr - 0.4) / 0.6) ** 2 * (A.tipo === 'despejado' ? 0.75 : 0.4) * limitar(1 - luna * 1.6, 0, 1);
      if (a > 0.02) { ex.globalAlpha = a; ex.drawImage(eViaL, 0, 0, eW, eH * 0.62); ex.globalAlpha = 1; }
    }
    // estrella fugaz de vez en cuando, en noche despejada
    if (esp && anim && eEstr.length && kEstr > 0.6) {
      if (!eFugaz && Math.random() < dt / 9000 * prefsAnim.intensidad) { const dir = Math.random() < 0.5 ? -1 : 1; eFugaz = { x: eW * (0.25 + Math.random() * 0.6), y: eH * (0.05 + Math.random() * 0.2), vx: dir * (0.3 + Math.random() * 0.2), vy: 0.1 + Math.random() * 0.07, vida: 0, dur: 650 + Math.random() * 350 }; }
      if (eFugaz) {
        const f = eFugaz; f.vida += dt; f.x += f.vx * dt; f.y += f.vy * dt;
        const u = f.vida / f.dur, n = Math.hypot(f.vx, f.vy), L = eH * 0.22;
        if (u >= 1) eFugaz = null;
        else { const a = Math.sin(Math.PI * u) * kEstr, x2 = f.x - f.vx / n * L, y2 = f.y - f.vy / n * L, gf = ex.createLinearGradient(f.x, f.y, x2, y2); gf.addColorStop(0, `rgba(255,255,255,${a})`); gf.addColorStop(1, 'rgba(255,255,255,0)'); ex.strokeStyle = gf; ex.lineWidth = 1.4; ex.lineCap = 'round'; ex.beginPath(); ex.moveTo(f.x, f.y); ex.lineTo(x2, y2); ex.stroke(); }
      }
    }
    // sol y luna: recorren un arco según la hora (el sol sale, sube, baja y se pone; la luna sale al caer la noche)
    const R = eH * 0.075, yHor = eH * 0.62, aMax = eH * 0.44, S = ast && ast.sol, L = ast && ast.luna;
    {                                                               // posición objetivo de sol y luna; se acercan a ella en ~1,5 s (al cambiar de hora en la vista previa no saltan)
      const k = anim && vAst.ok ? 1 - Math.exp(-dt / 500) : 1, ir = (c, v) => { vAst[c] += (v - vAst[c]) * k; };
      ir('sx', S ? S.x : 0.72); ir('sy', S ? (yHor - S.alt * aMax) / eH : 0.22); ir('so', S ? S.f : A.fase === 'noche' ? 0 : 1);
      ir('mx', L ? L.x : 0.5); ir('my', L ? (yHor - L.alt * aMax) / eH : yHor / eH); ir('mf', L ? L.f : 0);
      vAst.ok = true;
    }
    const sx = eW * vAst.sx, sy = libreDeEtq(sx, eH * vAst.sy, R), altSol = limitar((yHor - eH * vAst.sy) / aMax, 0, 1), sobre = vAst.so;
    let refSol = null, refLuna = null, kDor = 0;                   // reflejos en el río y brillo de la hora dorada (se dibujan más abajo)
    if (sobre > 0.01 && (vis || A.tipo === 'nublado' || A.tipo === 'niebla')) {
      const k = limitar(altSol / 0.45, 0, 1);                     // sol bajo = naranja; sol alto = amarillo claro
      const al = (vis ? 1 : A.tipo === 'nublado' ? 0.45 : 0.3) * sobre, col = `255,${Math.round(150 + 86 * k)},${Math.round(80 + 90 * k)}`;
      refSol = { x: sx, col, a: 0.5 * al, w: R * (1.3 + 1.4 * (1 - k)) };
      // rayos de sol entre las nubes con el sol bajo (se dibujan antes que las nubes, que los tapan): abanico que gira muy despacio
      const kr = esp && vis ? sobre * limitar((0.55 - altSol) / 0.3, 0, 1) * (A.tipo === 'parcial' ? 1 : 0.45) * Math.min(1.2, prefsAnim.intensidad) : 0;
      kDor = esp && vis && A.dorado ? sobre * (1 - k * 0.6) : 0;
      if (kr > 0.02) {
        const Lr = Math.hypot(eW, eH) * 0.75, gr = ex.createRadialGradient(sx, sy, R, sx, sy, Lr);
        gr.addColorStop(0, `rgba(255,${Math.round(190 + 40 * k)},140,${0.06 * kr})`); gr.addColorStop(0.5, `rgba(255,200,140,${0.02 * kr})`); gr.addColorStop(1, 'rgba(255,200,140,0)');
        ex.save(); ex.globalCompositeOperation = 'lighter'; ex.fillStyle = gr;
        for (const m of nivelR() < 1 ? [0.75] : [1, 0.45]) {        // dos pasadas (ancha y angosta): el borde de cada rayo queda difuso; con calidad baja, una
          ex.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = i / 10 * 6.283 + 0.18 * Math.sin(t / 9000 + i * 1.3), w = (0.05 + 0.03 * Math.sin(t / 3700 + i * 2.3)) * m;
            ex.moveTo(sx, sy); ex.lineTo(sx + Math.cos(a - w) * Lr, sy + Math.sin(a - w) * Lr); ex.lineTo(sx + Math.cos(a + w) * Lr, sy + Math.sin(a + w) * Lr); ex.closePath();
          }
          ex.fill();
        }
        ex.restore();
      }
      const gl = ex.createRadialGradient(sx, sy, 0, sx, sy, R * 5); gl.addColorStop(0, `rgba(${col},${0.55 * al})`); gl.addColorStop(1, `rgba(${col},0)`);
      ex.fillStyle = gl; ex.fillRect(sx - R * 5, sy - R * 5, R * 10, R * 10);
      if (vis && k > 0.7) { ex.save(); ex.globalAlpha = (k - 0.7) / 0.3 * sobre; ex.translate(sx, sy); ex.rotate(t / 9000); ex.fillStyle = 'rgba(255,240,190,0.07)'; for (let i = 0; i < 12; i++) { ex.rotate(0.5236); ex.beginPath(); ex.moveTo(0, 0); ex.lineTo(-R * 0.5, -R * 6.5); ex.lineTo(R * 0.5, -R * 6.5); ex.fill(); } ex.restore(); }
      ex.fillStyle = mezcla('#ffb982', '#fff6cf', k); ex.globalAlpha = al; ex.beginPath(); ex.arc(sx, sy, R, 0, 6.283); ex.fill(); ex.globalAlpha = 1;
    }
    if (efectoActivo('estrellas') && L && vAst.mf > 0.01 && kLuna > 0.01 && A.tipo !== 'lluvia' && A.tipo !== 'tormenta') {
      const mx = eW * vAst.mx, my = Math.min(yHor, libreDeEtq(mx, eH * vAst.my, R));
      const il = (1 - Math.cos(2 * Math.PI * edadLuna())) / 2, al = (A.tipo === 'niebla' ? 0.4 : A.tipo === 'nublado' ? 0.6 : 1) * kLuna * vAst.mf;
      const gl = ex.createRadialGradient(mx, my, 0, mx, my, R * 4.5); gl.addColorStop(0, `rgba(190,208,255,${0.34 * al * il})`); gl.addColorStop(1, 'rgba(190,208,255,0)');
      ex.fillStyle = gl; ex.fillRect(mx - R * 4.5, my - R * 4.5, R * 9, R * 9);
      dibujarLuna(ex, mx, my, R * 0.85, al);
      refLuna = { x: mx, col: '222,230,255', a: 0.42 * al * (0.3 + 0.7 * il), w: R * 1.1 };
    }
    // nubes y aves
    if (eNubes.length) {                                          // por capas: las lejanas se tiñen del cielo; medias y cercanas llevan la panza en sombra
      const cc = aRgb(vEsc.cc), cielo = hexA(P[2]), lejos = mezA(cc, cielo, 0.4).map(Math.round).join(','), panza = mezA(cc, [20, 28, 45], A.tipo === 'tormenta' ? 0.35 : 0.2).map(Math.round).join(',');
      for (let z = 0; z < 3; z++) {
        const dx = pX([0.2, 0.45, 0.8][z]), dy = pY([0.2, 0.45, 0.8][z]);
        let hay = false;
        for (const n of eNubes) if (n.z === z) { hay = true; n.x += n.v * dt * (1 + A.viento / 20); if (n.x - n.r * 3 > eW) n.x = -n.r * 3; }
        if (!hay) continue;
        ex.globalAlpha = z ? kCca : kCca * 0.8;
        for (const n of eNubes) if (n.z === z) { const r = n.r, c = nubeSuave(r, z, z ? vEsc.cc : lejos, panza, !anim); ex.drawImage(c, n.x + dx - r * 2.3, n.y + dy - r * 1.35, r * 4.6, r * 2.7); }
        ex.globalAlpha = 1;
      }
    }
    // arcoíris: lluvia débil con sol de día, del lado opuesto al sol
    if (esp && kArco > 0.01) {
      const ax = eW * limitar(1 - (S ? S.x : 0.72), 0.3, 0.7), ar = Math.min(eW * 0.42, eH * 0.62), ay = yHor + eH * 0.1, a = 0.26 * kArco * Math.min(1.2, prefsAnim.intensidad);
      const ga = ex.createRadialGradient(ax, ay, ar * 0.84, ax, ay, ar);
      [[0, '150,80,200', 0], [0.14, '150,80,200', 0.55], [0.3, '70,110,235', 1], [0.47, '80,200,110', 1], [0.63, '250,232,80', 1], [0.8, '255,150,60', 1], [0.92, '240,70,60', 0.9], [1, '240,70,60', 0]].forEach(([o, c, m]) => ga.addColorStop(o, `rgba(${c},${a * m})`));
      ex.fillStyle = ga; ex.beginPath(); ex.arc(ax, ay, ar, Math.PI, 0); ex.arc(ax, ay, ar * 0.84, 0, Math.PI, true); ex.fill();
    }
    ex.strokeStyle = `rgba(25,35,50,${0.75 * kAves})`; ex.lineWidth = 1.6; ex.lineCap = 'round';
    if (kAves > 0.02) eAves.forEach(b => {
      b.x += b.v * dt; if (b.x > eW + 20) b.x = -20;
      const f = Math.sin(t / 140 + b.f) * b.s * 0.45, y = b.y + Math.sin(t / 1500 + b.f) * 4;
      ex.beginPath(); ex.moveTo(b.x - b.s, y - f); ex.quadraticCurveTo(b.x - b.s * 0.4, y - b.s * 0.3 - f * 0.4, b.x, y); ex.quadraticCurveTo(b.x + b.s * 0.4, y - b.s * 0.3 - f * 0.4, b.x + b.s, y - f); ex.stroke();
    });
    // los fuegos artificiales del 24 y del 31 se dibujan en el cielo de toda la pantalla (fuegosCielo): en la franja del paisaje
    // quedaban chicos y tapados por la portada   // la clase sin-fuegos los apaga (panel)
    // colinas lejanas y cercanas
    ex.translate(pX(0.25), 0); colinaEsc(eH * 0.56, eH * 0.07 * (zona ? Math.max(0.3, eAmp) : 1), 2, 5, 0.6, T[0], false, !anim); ex.translate(-pX(0.25), 0);
    // bruma atmosférica: lo lejano se funde con el color del horizonte (más de día, menos de noche)
    const hz = hexA(P[2]).join(','), aBr = 0.22 + 0.16 * kLuz;
    const gb = ex.createLinearGradient(0, eH * 0.46, 0, eH * 0.64); gb.addColorStop(0, `rgba(${hz},0)`); gb.addColorStop(1, `rgba(${hz},${aBr})`);
    ex.fillStyle = gb; ex.fillRect(0, eH * 0.46, eW, eH * 0.18);
    ex.translate(pX(0.45), 0); const colCerca = colinaEsc(eH * 0.65, eH * 0.07 * eAmp, 3, 7, 2.1, T[1], true, !anim); if (zona) capaZona(zona, T, P, kLuz, kNb, !anim); ex.translate(-pX(0.45), 0);
    const gb2 = ex.createLinearGradient(0, eH * 0.6, 0, yAgua); gb2.addColorStop(0, `rgba(${hz},0)`); gb2.addColorStop(1, `rgba(${hz},${aBr * 0.45})`);
    ex.fillStyle = gb2; ex.fillRect(0, eH * 0.6, eW, yAgua - eH * 0.6);
    const kCiu = eLuces.length ? (1 - kLuz) ** 1.5 * (A.tipo === 'niebla' ? 0.35 : A.lluvia ? 0.6 : 1) : 0;
    if (kCiu > 0.02) {                                              // luces de la ciudad lejana: titilan muy despacio y tiñen apenas el cielo encima
      const dxC = pX(0.45);
      ex.save(); ex.translate(eW * 0.5 + dxC, yAgua); ex.scale(1, 0.22);
      const gc = ex.createRadialGradient(0, 0, 0, 0, 0, eW * 0.22); gc.addColorStop(0, `rgba(255,190,120,${0.1 * kCiu})`); gc.addColorStop(1, 'rgba(255,190,120,0)');
      ex.fillStyle = gc; ex.fillRect(-eW * 0.22, -eW * 0.22, eW * 0.44, eW * 0.22); ex.restore();
      for (let c = 0; c < 2; c++) for (let k = 0; k < 3; k++) {
        ex.fillStyle = c ? '#eaf0ff' : '#ffd08c'; ex.globalAlpha = kCiu * (0.7 + 0.3 * Math.sin(t / 1400 + k * 2.1)); ex.beginPath();
        for (const l of eLuces) if (l.c === c && l.k === k) { ex.moveTo(l.x + dxC + l.r, l.y); ex.arc(l.x + dxC, l.y, l.r, 0, 6.283); }
        ex.fill();
      }
      ex.globalAlpha = 1;
    }
    {                                                             // la loma del centro: el 8 de diciembre la Basílica, en Navidad el pesebre y si no, lo propio de la ciudad
      const raiz = document.documentElement.classList, hito = HITOS[ciudadPaisaje()];
      const dibujo = esp && raiz.contains('caacupe') ? () => basilicaEsc(t, anim, kLuz, kNb, T, yAgua, true)
        : esp && raiz.contains('navidad') ? () => pesebreEsc(t, anim, kLuz, kNb, T, yAgua)
        : hito ? () => hito(t, anim, kLuz, kNb, T, yAgua) : null;
      if (dibujo && zona && esp && raiz.contains('navidad') && !raiz.contains('caacupe')) {   // con zona: el hito queda, y el pesebre y el pino van a los costados
        ex.translate(pX(0.45), 0); hito(t, anim, kLuz, kNb, T, yAgua);
        if (!eSprGuir) eSprGuir = spritesGuirnalda();
        caminoAlHito(zona, yAgua, kLuz, kNb, T);
        const ang = eW < 700;                                       // en el celular no hay lugar: más chicos y bien a los costados
        pesebreEsc(t, anim, kLuz, kNb, T, yAgua, eW * (ang ? 0.1 : 0.17), ang ? 0.42 : 0.72);
        const kP = Math.min(eH / 215, eW / 385) * (ang ? 0.42 : 0.62), xP = eW * (ang ? 0.92 : 0.8), yP = altColina(xP) + eH * 0.04;
        lomaHito(ex, xP, yP, kP * 60, kP * 60, yAgua, oscuro(T[1], 0.06));   // el pino sobre su propia loma, como el hito: no queda flotando
        ex.fillStyle = 'rgba(0,0,0,0.16)'; ex.beginPath(); ex.ellipse(xP, yP + kP * 2, kP * 48, kP * 6, 0, 0, 6.283); ex.fill();
        pinoNavidad(xP, yP, kP, t, !anim || raiz.contains('navidad-quieta'), kLuz, 1 - kLuz);
        ex.translate(-pX(0.45), 0);
      } else if (dibujo) { ex.translate(pX(0.45), 0); dibujo(); if (hito && dibujo !== null && !(esp && (raiz.contains('navidad') || raiz.contains('caacupe')))) caminoAlHito(zona, yAgua, kLuz, kNb, T); ex.translate(-pX(0.45), 0); }
    }
    // ondas de calor: el aire sobre las colinas tiembla (se corre en franjas finas, como un espejismo)
    if (esp && anim && kCalor > 0.02) {
      const y0 = Math.round(eH * 0.47), y1 = Math.round(yAgua), paso = 3;
      for (let y = y0; y < y1; y += paso) ex.drawImage(ec, 0, y * eD, ec.width, paso * eD, Math.sin(y * 0.55 + t / 170) * 2 * kCalor, y, eW, paso);
      const gc = ex.createLinearGradient(0, y0, 0, y1); gc.addColorStop(0, 'rgba(255,214,160,0)'); gc.addColorStop(1, `rgba(255,214,160,${0.1 * kCalor})`); ex.fillStyle = gc; ex.fillRect(0, y0, eW, y1 - y0);
    }
    if (zona && !zona.rio) { sueloZona(zona, ciudadPaisaje(), T, kLuz, kNb, yAgua, !anim);
    { const rz = document.documentElement.classList; if (esp && rz.contains('navidad') && !rz.contains('caacupe')) { if (!eSprGuir) eSprGuir = spritesGuirnalda(); (zona.fondo === 'ciudad' ? veredaNavidad : farolesNavidad)(zona, yAgua, t, !anim || rz.contains('navidad-quieta'), kLuz); } } }
    else {                                                          // el río (con zona sin agua, el suelo de la zona)
    // río: toma el color del cielo, con destellos que se mueven
    const ga = ex.createLinearGradient(0, yAgua, 0, eH); ga.addColorStop(0, mezcla(P[2], '#0b1c2c', 0.18)); ga.addColorStop(1, mezcla(P[1], '#06101c', 0.55));
    ex.fillStyle = ga; ex.fillRect(0, yAgua, eW, eH - yAgua);
    {                                                               // la colina con su monte se refleja en el río (la lluvia y la niebla lo borran)
      const a = 0.28 * (1 - (A.lluvia || 0) * 0.7) * (A.tipo === 'niebla' ? 0.4 : 1);
      if (a > 0.02) {
        ex.save(); ex.beginPath(); ex.rect(0, yAgua, eW, eH - yAgua); ex.clip(); ex.globalAlpha = a;
        ex.translate(pX(0.45), yAgua); ex.scale(1, -0.6); ex.translate(0, -yAgua); ex.drawImage(colCerca.c, -16, colCerca.top, eW + 32, eH - colCerca.top);
        ex.restore();
        const gv = ex.createLinearGradient(0, yAgua, 0, yAgua + eH * 0.12); gv.addColorStop(0, `rgba(${hexA(P[2]).join(',')},0)`); gv.addColorStop(1, `rgba(${hexA(P[2]).join(',')},0.25)`);
        ex.fillStyle = gv; ex.fillRect(0, yAgua, eW, eH * 0.12);
      }
    }
    {                                                               // lo propio de la ciudad que va sobre el agua (si la loma no es del pesebre ni de la Basílica)
      const raiz = document.documentElement.classList, agua = HITOS_AGUA[ciudadPaisaje()];
      if (agua && !(esp && (raiz.contains('caacupe') || raiz.contains('navidad')))) { ex.translate(pX(0.45), 0); agua(t, anim, kLuz, kNb, T, yAgua); ex.translate(-pX(0.45), 0); }
    }
    const brillo = vEsc.br, hAg = eH - yAgua;
    for (let i = 0; i < 26; i++) {
      const x = (i * 97 + t * 0.012 * (i % 3 + 1)) % eW, y = yAgua + ((i * 37) % 100) / 100 * hAg;
      ex.fillStyle = `rgba(${brillo},${0.06 + 0.06 * Math.sin(t / 700 + i)})`; ex.fillRect(x, y, 10 + (i * 13) % 26, 1.6);
    }
    // reflejo del sol y de la luna: una columna de destellos que ondula y se ensancha hacia la orilla (la lluvia lo rompe)
    const reflejo = o => {
      const a0 = o.a * (1 - A.lluvia * 0.75); if (a0 < 0.01) return;
      ex.fillStyle = `rgb(${o.col})`;
      for (let y = yAgua + 1.5, i = 0; y < eH; y += 2.6, i++) {
        const u = (y - yAgua) / hAg, w = o.w * (0.5 + u * 1.3) * (0.55 + 0.45 * Math.sin(i * 1.9 + t / 520)), dx = Math.sin(i * 0.8 + t / 700) * (1.5 + u * 4);
        ex.globalAlpha = a0 * (1 - u * 0.55) * (0.5 + 0.5 * Math.sin(i * 2.7 - t / 380)); ex.fillRect(o.x + dx - w / 2, y, w, 1.5);
      }
      ex.globalAlpha = 1;
    };
    if (kCiu > 0.02) {                                              // las luces de la ciudad se estiran en el agua
      ex.fillStyle = '#ffcf8a'; ex.globalAlpha = kCiu * 0.32 * (1 - A.lluvia * 0.6); const dxC = pX(0.45);
      for (const l of eLuces) { const L = 3 + l.r * 4 + Math.sin(t / 600 + l.x) * 1.5; ex.fillRect(l.x + dxC - 0.5 + Math.sin(t / 500 + l.y) * 0.6, yAgua + 1.5, 1, L); }
      ex.globalAlpha = 1;
    }
    for (const f of cFuegos) if (f.chispas && f.vida < f.dur * 0.6) {   // los estallidos del cielo se reflejan apenas en el río
      const k = 1 - f.vida / (f.dur * 0.6), r = eH * 0.2;
      ex.save(); ex.translate(f.cx * eW / (cvW || 1), yAgua + hAg * 0.35); ex.scale(1, 0.3);
      const gw = ex.createRadialGradient(0, 0, 0, 0, 0, r); gw.addColorStop(0, `rgba(${f.c},${0.16 * k * k})`); gw.addColorStop(1, `rgba(${f.c},0)`);
      ex.fillStyle = gw; ex.fillRect(-r, -r, r * 2, r * 2); ex.restore();
    }
    if (refSol) reflejo(refSol);
    if (refLuna) reflejo(refLuna);
    if (eGotas.length || eOndas.length) {                         // anillos y salpicaduras de la lluvia sobre el río
      if (anim && eGotas.length && Math.random() < A.lluvia * 0.55 * multFx() * dt / 16) eOndas.push({ x: Math.random() * eW, y: yAgua + 6 + Math.random() * (hAg - 10), r: 0, a: 0.5 });
      ex.lineWidth = 1; eOndas = eOndas.filter(o => o.a > 0.02);
      eOndas.forEach(o => {
        o.r += dt * 0.012; o.a -= dt * 0.0007; ex.strokeStyle = `rgba(220,235,255,${o.a})`; ex.beginPath(); ex.ellipse(o.x, o.y, o.r, o.r * 0.35, 0, 0, 6.283);
        if (o.r < 2) { const s = (2 - o.r) * 0.7; ex.moveTo(o.x - 0.8, o.y - 0.5); ex.lineTo(o.x - 0.8 - s, o.y - 0.5 - s * 1.5); ex.moveTo(o.x + 0.8, o.y - 0.5); ex.lineTo(o.x + 0.8 + s, o.y - 0.5 - s * 1.5); }   // la gota que salta
        ex.stroke();
      });
    }
    }
    // orillas y palmeras (con zona no van: ni las islitas de adelante ni sus palmeras y el lapacho)
    const dxO = pX(1); ex.translate(dxO, 0);
    if (!zona) orillasEsc(T[2], kLuz, kNb, !anim);                   // pasto, borde mojado y camino de tierra colorada
    if (!zona) {                                                               // charcos: reflejan el cielo; con lluvia, anillos que se abren; después se secan
      const obj = efectoActivo('lluvia') ? Math.max(A.lluvia ? 0.6 + 0.4 * A.lluvia : 0, A.mojado || 0) : 0;
      eMoj = eMoj < 0 || !anim ? obj : eMoj + (obj - eMoj) * (1 - Math.exp(-dt / 2500));
      if (eMoj > 0.02 && eCharcos.length) {
        ex.fillStyle = 'rgba(10,20,15,0.22)'; ex.globalAlpha = eMoj; ex.beginPath();   // tierra mojada alrededor
        for (const c of eCharcos) { ex.moveTo(c.x + c.rx * 1.35, c.y + c.ry * 0.2); ex.ellipse(c.x, c.y + c.ry * 0.2, c.rx * 1.35, c.ry * 1.6, 0, 0, 6.283); }
        ex.fill();
        ex.fillStyle = mezcla(P[2], '#ffffff', 0.12 * kLuz); ex.globalAlpha = 0.55 * eMoj; ex.beginPath();
        for (const c of eCharcos) { ex.moveTo(c.x + c.rx, c.y); ex.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, 6.283); }
        ex.fill();
        ex.strokeStyle = `rgba(${vEsc.br},0.5)`; ex.lineWidth = 1; ex.beginPath();   // brillo en el borde de cada charco
        for (const c of eCharcos) { ex.moveTo(c.x - c.rx * 0.7, c.y - c.ry * 0.55); ex.ellipse(c.x, c.y, c.rx, c.ry, 0, 3.6, 5.8); }
        ex.stroke();
        if (anim && A.lluvia) {
          ex.strokeStyle = 'rgba(220,235,255,0.6)'; ex.beginPath();
          eCharcos.forEach((c, j) => { for (let m = 0; m < 2; m++) { const ph = t / 650 + j * 0.37 + m * 0.5, u = ph % 1, n = Math.floor(ph), ox = ((n * 37 + j * 11) % 10 / 10 - 0.5) * c.rx * 1.1, rr = u * c.rx * 0.45; ex.moveTo(c.x + ox + rr, c.y); ex.ellipse(c.x + ox, c.y, rr, rr * 0.35, 0, 0, 6.283); } });
          ex.globalAlpha = 0.5 * eMoj * A.lluvia; ex.stroke();
        }
        ex.globalAlpha = 1;
      }
    }
    const vp = efectoActivo('viento') && !simple ? vientoVis() : 0;
    const navidad = esp && document.documentElement.classList.contains('navidad');
    const caacupe = esp && document.documentElement.classList.contains('caacupe');
    { const pal = caacupe ? COL_MARIA : COL_NAV; if (COL_GUIR !== pal) { COL_GUIR = pal; eSprGuir = null; } }   // luces celeste y blanco el día de Caacupé
    const cab = mezcla(T[3], '#000000', 0.3), fija = !anim || document.documentElement.classList.contains('navidad-quieta'), noche = 1 - kLuz;
    if (navidad && !eSprGuir) eSprGuir = spritesGuirnalda();
    const kPino = Math.min(eH / 215, eW / 385), xPino = Math.min(eW - 46 * kPino - 4, eW * 0.9), yEstrella = eH * 0.95 - 120 * kPino;
    // las dos palmeras de la derecha van DETRÁS del lapacho (antes sus troncos atravesaban la copa), con sus luces y su guirnalda de Navidad
    if (!zona) {
    const pc = palmaEsc(eW * 0.92, yAgua - eH * 0.035, eH * 0.62, t + 400, T[3], vp, !anim, T[1]), pd = palmaEsc(eW * 0.84, yAgua - eH * 0.005, eH * 0.4, t + 1600, T[3], vp, !anim, T[1]);
    if (navidad) {
      lucesEspiral(pc, t + 500, fija, noche, eH * 0.018, yEstrella);                                // las dos palmeras de la derecha, arriba del pino
      lucesEspiral(pd, t + 900, fija, noche, eH * 0.016, yEstrella);
      guirnalda(pd, pc, 0.82, 0.66, t + 1300, noche, cab, 7, fija, kLuz, false);                   // y una guirnalda entre ellas
    }
    {                                                               // el lapacho rosado de la orilla derecha, con sus flores caídas
      const os = 1 - kLuz, sL = Math.min(eH * 0.5, eW * 0.34), xL = eW * 0.79, yL = eH * 0.965;
      const flor = mezcla(mezcla(mezcla('#e8559f', '#5a1838', os * 0.62), T[2], 0.08 + os * 0.22), '#dfe6ea', kNb * 0.5);   // de noche: rosa oscuro, apenas azulado por la luna
      ex.fillStyle = mezcla(flor, "#ffffff", 0.15); ex.globalAlpha = 0.7; ex.beginPath();   // flores caídas sobre el pasto, alrededor del tronco
      for (let k = 0; k < 9; k++) { const px = xL + (k - 4) * sL * 0.06 + Math.sin(k * 2.3) * sL * 0.03, py = yL + eH * (0.005 + ((k * 7) % 5) * 0.006); ex.moveTo(px + sL * 0.03, py); ex.ellipse(px, py, sL * 0.03, eH * 0.006, 0, 0, 6.283); }
      ex.fill(); ex.globalAlpha = 1;
      const L = lapachoEsc(xL, yL, sL, t, vp, T[3], flor, !anim, os);
      if (ePetalos.length) {
        const vv = vientoVis(); ex.fillStyle = mezcla(flor, '#ffffff', 0.18); ex.beginPath();
        ePetalos.forEach(p => {
          if (dt) { p.x += (0.004 + vv / 3000) * p.v * dt; p.y += 0.008 * p.v * dt; p.f += dt / 500; }
          if (p.y < 0 || p.y > L.suelo || p.x > eW + 5) { p.x = L.cx + (Math.random() * 2 - 1) * L.ancho * 0.9; p.y = L.cy + Math.random() * sL * 0.12; }
          const px = p.x + Math.sin(p.f) * 3; ex.moveTo(px + 1.6, p.y); ex.ellipse(px, p.y, 1.6, 1.1, p.f, 0, 6.283);
        });
        ex.fill();
      }
    }
    const pa = palmaEsc(eW * 0.08, yAgua - eH * 0.04, eH * 0.7, t, T[3], vp, !anim, T[1]), pb = palmaEsc(eW * 0.17, yAgua - eH * 0.01, eH * 0.44, t + 900, T[3], vp, !anim, T[1]);
    if (navidad) {                                                // Navidad: pino decorado, luces en espiral, guirnaldas (todo bajo «especiales»)
      guirnalda(pa, pb, 0.55, 0.8, t + 700, noche, cab, 2, fija, kLuz, true);                        // entre las palmeras de la izquierda: guirnalda con ñandutí
      lucesEspiral(pa, t, fija, noche, eH * 0.02);                                                   // palmera alta de la izquierda: luces en espiral
      pinoNavidad(xPino, eH * 0.95, kPino, t, fija, kLuz, noche);   // el pino, en la orilla derecha sobre el pasto (delante de las palmeras y del lapacho)
    }
    }
    if (zona && !(navidad && eW < 700)) {                           // (en el celular, en Navidad, el lugar es del pino y el pesebre) el árbol de la zona enmarca la escena desde un costado de adelante (no tapa el hito)
      const os = 1 - kLuz, nom = ciudadPaisaje(); let hs = 7; for (const ch of nom) hs = (hs * 31 + ch.charCodeAt(0)) % 9973;
      const der = hs % 2 === 1, cel = eW < 700, sL = Math.min(eH * 0.46, eW * (cel ? 0.36 : 0.3)), xL = der ? eW * (cel ? 1.0 : 0.96) : eW * (cel ? 0.0 : 0.04), yL = eH * 0.975;
      if (zona.fondo === 'esteros') {                               // en los esteros, los karanday
        const pb = palmaEsc(xL + (der ? -1 : 1) * eW * 0.05, yL - eH * 0.02, eH * 0.42, t + 600, T[3], vp, !anim, T[1]), pa = palmaEsc(xL, yL, eH * 0.62, t, T[3], vp, !anim, T[1]);
        if (navidad) { lucesEspiral(pa, t, fija, noche, eH * 0.02); lucesEspiral(pb, t + 900, fija, noche, eH * 0.016); guirnalda(pa, pb, 0.55, 0.8, t + 700, noche, cab, 2, fija, kLuz, true); }
      } else {                                                      // en el campo y la ciudad, el lapacho rosado; en el Chaco, el amarillo (tajy hu)
        const base = zona.fondo === 'chaco' ? '#f0c430' : '#e8559f', oscN = zona.fondo === 'chaco' ? '#5a4a18' : '#5a1838';
        const flor = mezcla(mezcla(mezcla(base, oscN, os * 0.62), T[2], 0.08 + os * 0.22), '#dfe6ea', kNb * 0.5);
        ex.fillStyle = mezcla(flor, '#ffffff', 0.15); ex.globalAlpha = 0.7; ex.beginPath();
        for (let k = 0; k < 9; k++) { const px = xL + (k - 4) * sL * 0.06 + Math.sin(k * 2.3) * sL * 0.03, py = yL + eH * (0.005 + ((k * 7) % 5) * 0.006); ex.moveTo(px + sL * 0.03, py); ex.ellipse(px, py, sL * 0.03, sL * 0.01, 0, 0, 6.283); }
        ex.fill(); ex.globalAlpha = 1;
        ex.save(); if (!der) { ex.translate(xL * 2, 0); ex.scale(-1, 1); }
        const L = lapachoEsc(xL, yL, sL, t, der ? vp : -vp, T[3], flor, !anim, os); ex.restore();
        if (navidad) {                                              // Navidad: luces en espiral por el tronco y foquitos entre las flores de la copa
          const cxL = der ? L.cx : xL * 2 - L.cx, tr = u => [xL + (cxL - xL) * u * 0.3, yL - (yL - L.cy) * u * 0.75];
          lucesEspiral(tr, t, fija, noche, sL * 0.035);
          const Rl = semilla(hs + 11); for (let k = 0; k < 22; k++) { const a = Rl() * 6.283, r = Math.sqrt(Rl()); const fx = cxL + Math.cos(a) * L.ancho * 0.95 * r, fy = L.cy + Math.sin(a) * sL * 0.24 * r;
            if (fx < -4 || fx > eW + 4) continue; foco(fx, fy, Math.max(1.3, sL * 0.012), Math.max(1.3, sL * 0.012), k, brilloFoco(k, t, fija), noche); }
          ex.globalAlpha = 1;
          guirnalda(tr, () => [cxL + (der ? -1 : 1) * L.ancho * 0.85, L.cy + sL * 0.12], 0.62, 0, t + 1300, noche, cab, 5, fija, kLuz, true);   // una guirnalda con ñandutí de la rama al tronco
        }
        if (ePetalos.length) {
          const cx = der ? L.cx : xL * 2 - L.cx, vv = vientoVis(); ex.fillStyle = mezcla(flor, '#ffffff', 0.18); ex.beginPath();
          ePetalos.forEach(pt => {
            if (dt) { pt.x += (0.004 + vv / 3000) * pt.v * dt; pt.y += 0.008 * pt.v * dt; pt.f += dt / 500; }
            if (pt.y < 0 || pt.y > L.suelo || pt.x > eW + 5) { pt.x = cx + (Math.random() * 2 - 1) * L.ancho * 0.9; pt.y = L.cy + Math.random() * sL * 0.12; }
            const px = pt.x + Math.sin(pt.f) * 3; ex.moveTo(px + 1.6, pt.y); ex.ellipse(px, pt.y, 1.6, 1.1, pt.f, 0, 6.283);
          });
          ex.fill();
        }
      }
    }
    ex.translate(-dxO, 0);
    // luciérnagas
    if (kLuci > 0.02 && eLuci.length) {                            // luciérnagas: con viento derivan hacia un lado y, si es fuerte, casi no se ven
      const vl = efectoActivo('viento') ? limitar((A.viento || 0) / 30, 0, 1) : 0, ocultas = 1 - limitar(((A.viento || 0) - 25) / 20, 0, 0.8);
      eLuci.forEach(l => {
        l.x += (Math.sin(t * l.v + l.f) * 0.35 + vl * (0.5 + (l.f % 1)) * 0.9) * (dt / 16); l.y += Math.cos(t * l.v * 1.3 + l.f) * 0.25 * (dt / 16);
        if (l.x > eW + 10) l.x = -10;
        ex.globalAlpha = kLuci * ocultas * (0.25 + 0.75 * Math.max(0, Math.sin(t / 700 + l.f * 3))); ex.drawImage(eSprLuci, l.x - 9, l.y - 9, 18, 18);
      });
    }
    ex.globalAlpha = 1;
    // hojas y polvo que arrastra el viento
    if (eHojas.length) {
      const vv = vientoHojas(), vel = 0.03 + vv / 450;
      ex.strokeStyle = mezcla(T[2], '#a07c3c', 0.45); ex.lineWidth = 2.2; ex.lineCap = 'round'; ex.beginPath();
      eHojas.forEach(l => {
        if (dt) {
          l.x += vel * l.v * dt; l.y += (Math.sin(t / 380 + l.f) * 0.025 + l.g) * dt; l.a += (0.004 + vv / 6000) * l.v * dt;
          if (l.x > eW + 10 || l.y > eH || l.y < eH * 0.2) { l.x = -10 - Math.random() * eW * 0.3; l.y = eH * (0.35 + Math.random() * 0.6); }
        }
        const c = Math.cos(l.a) * l.l, s = Math.sin(l.a) * l.l * 0.6; ex.moveTo(l.x - c, l.y - s); ex.lineTo(l.x + c, l.y + s);
      });
      ex.stroke();
    }
    // niebla: capas que se desplazan despacio, cada una a su velocidad
    const nb = efectoActivo('niebla') ? kNb : 0;
    if (nb > 0.005) {
      const cn = mezA([225, 232, 238], [120, 134, 156], (1 - kLuz) * 0.6).map(Math.round).join(',');   // de noche la niebla es gris azulada
      const gf = ex.createLinearGradient(0, eH * 0.35, 0, eH); gf.addColorStop(0, `rgba(${cn},0)`); gf.addColorStop(0.55, `rgba(${cn},${nb * 0.55})`); gf.addColorStop(1, `rgba(${cn},${nb * 0.3})`);
      ex.fillStyle = gf; ex.fillRect(0, eH * 0.35, eW, eH * 0.65);
      eNiebla.forEach(f => {
        const tw = f.tw; f.x = (f.x + f.v * dt) % tw;
        ex.globalAlpha = Math.min(1, nb * f.a * (1 + 0.6 * kLuz));
        for (let x = Math.round((f.x - tw) * eD) / eD; x < eW; x += tw) ex.drawImage(f.c, x, Math.round((f.y - f.h / 2) * eD) / eD, tw, f.h);
      });
      ex.globalAlpha = 1;
    }
    // lluvia: la inclinación sigue al viento y va y viene en rachas; con lluvia fuerte pasan cortinas de agua más densas
    if (eGotas.length) {
      const rach = 0.5 + 0.5 * Math.sin(t / 2600) * Math.sin(t / 1700 + 1.3), r = limitar(vientoVis() / 60, 0, 0.5) * (0.7 + 0.6 * rach);
      if (A.lluvia > 0.45) {
        const ac = 0.07 * (A.lluvia - 0.3) * Math.min(1.3, prefsAnim.intensidad);
        ex.save(); ex.transform(1, 0, -r, 1, 0, 0);
        for (let i = 0; i < 2; i++) {
          const w = eW * (0.16 + i * 0.08), x = ((t * (0.018 + i * 0.01) * (0.5 + r * 2) + i * eW * 0.7) % (eW * 1.5)) - eW * 0.25 + r * eH * 0.5;
          const gc = ex.createLinearGradient(x, 0, x + w, 0); gc.addColorStop(0, 'rgba(200,214,235,0)'); gc.addColorStop(0.5, `rgba(200,214,235,${ac})`); gc.addColorStop(1, 'rgba(200,214,235,0)');
          ex.fillStyle = gc; ex.fillRect(x, 0, w, eH);
        }
        ex.restore();
      }
      ex.lineWidth = 1;
      for (let z = 0; z < 2; z++) {
        ex.strokeStyle = z ? 'rgba(210,228,255,0.45)' : 'rgba(195,212,240,0.24)'; ex.beginPath();
        for (const d of eGotas) if (d.z === z) { d.y += d.v * dt * 0.7; d.x += d.v * dt * 0.7 * r; if (d.y > eH) { d.y = -d.l; d.x = Math.random() * eW; } if (d.x > eW) d.x -= eW; ex.moveTo(d.x, d.y); ex.lineTo(d.x - d.l * r, d.y - d.l); }
        ex.stroke();
      }
    }
    // granizo (tormenta con granizo): cae rápido, rebota en las orillas y salpica en el río
    if (eGranizo.length) {
      ex.strokeStyle = 'rgba(225,235,255,0.35)'; ex.lineWidth = 1.2; ex.beginPath();   // estela corta: así el granizo se lee cayendo y no como estrellas
      eGranizo.forEach(g => { if (g.vy > 0.25) { ex.moveTo(g.x, g.y - g.r); ex.lineTo(g.x - g.vx * 14, g.y - g.vy * 14); } });
      ex.stroke();
      ex.fillStyle = 'rgba(236,243,255,0.92)'; ex.beginPath();
      eGranizo.forEach(g => {
        if (dt) {
          g.vy += 0.0016 * dt; g.y += g.vy * dt; g.x += g.vx * dt;
          if (g.y >= g.suelo && g.vy > 0) {
            const agua = g.x > eW * 0.3 && g.x < eW * 0.72;
            if (!agua && g.reb < 2) { g.y = g.suelo; g.vy *= -0.32; g.vx = (Math.random() - 0.5) * 0.12; g.reb++; }
            else { if (agua && eOndas.length < 40) eOndas.push({ x: g.x, y: g.suelo, r: 0, a: 0.45 }); g.nuevo(g); }
          }
          if (g.x > eW) g.x -= eW;
        }
        ex.moveTo(g.x + g.r, g.y); ex.arc(g.x, g.y, g.r, 0, 6.283);
      });
      ex.fill();
    }
    // relámpago: se ilumina todo y cae un rayo ramificado (a veces el destello queda dentro de las nubes)
    if (A.tipo === 'tormenta' && efectoActivo('rayos') && !simple) {
      if (destello > 0.8 && !eRayo) eRayo = Math.random() < 0.7 ? armarRayo(yAgua - 2) : [];
      if (destello > 0.05) {
        ex.fillStyle = `rgba(215,225,255,${destello * 0.3})`; ex.fillRect(0, 0, eW, eH);
        if (eRayo && eRayo.length) {
          ex.lineCap = 'round'; ex.lineJoin = 'round';
          for (const [ancho, col] of [[5, `rgba(160,190,255,${0.22 * destello})`], [1, `rgba(248,250,255,${Math.min(1, destello * 1.3)})`]]) {
            ex.strokeStyle = col;
            eRayo.forEach(r => { ex.lineWidth = r.w * ancho; ex.beginPath(); r.pts.forEach((p, i) => i ? ex.lineTo(p[0], p[1]) : ex.moveTo(p[0], p[1])); ex.stroke(); });
          }
        }
      } else eRayo = null;
    }
    if (kDor > 0.02 && nivelR() >= 0.75) {                                            // hora dorada: un resplandor cálido y suave que baña el cuadro desde el sol
      const rg = Math.max(eW, eH) * 0.55, gd = ex.createRadialGradient(sx, sy, 0, sx, sy, rg);
      gd.addColorStop(0, `rgba(255,178,105,${0.2 * kDor})`); gd.addColorStop(0.4, `rgba(255,150,90,${0.07 * kDor})`); gd.addColorStop(1, 'rgba(255,150,90,0)');
      ex.save(); ex.globalCompositeOperation = 'lighter'; ex.fillStyle = gd; ex.fillRect(Math.max(0, sx - rg), 0, Math.min(eW, sx + rg) - Math.max(0, sx - rg), eH); ex.restore();
    }
    ex.fillStyle = eSombra; ex.fillRect(0, 0, eW, eH * 0.4);   // sombra arriba para que se lean las etiquetas
    if (eFundido > 0) {                                           // la escena anterior se desvanece encima de la nueva
      eFundido = anim ? eFundido - dt / 1400 : 0;
      if (eFundido > 0) { ex.save(); ex.setTransform(1, 0, 0, 1, 0, 0); ex.globalAlpha = eFundido * eFundido * (3 - 2 * eFundido); ex.drawImage(eFoto, 0, 0); ex.restore(); }
    }
  }
  function etiquetaEscena(a) {                                     // las etiquetas sobre el cuadro: ciudad, clima y momento del día
    // en una vista previa se muestra el clima elegido (con el mismo texto que la app usa para un código típico de ese clima), no el real
    // Sin emojis: cada etiqueta lleva data-icono (minúsculas, sin tildes) para que la interfaz dibuje su propio ícono.
    const tipoDe = c => [95, 96, 99].includes(c) ? 'tormenta' : c >= 51 && c <= 86 ? 'lluvia' : c === 45 || c === 48 ? 'niebla' : c === 3 ? 'nublado' : c === 2 ? 'parcial' : 'despejado';
    const c0 = a.weather_code, real = tipoDe(c0);
    const cod = amb.previa && real !== amb.tipo ? { despejado: 0, parcial: 2, nublado: 3, lluvia: 63, tormenta: 95, niebla: 45 }[amb.tipo] : c0;   // si coincide con el real, se deja el texto real (p. ej. «Tormenta con granizo»)
    const deNoche = amb.previa ? amb.fase === 'noche' : a.is_day === 0, w = clima(cod, deNoche ? 0 : 1), tc = tipoDe(cod), caja = $('escenaEtq');
    const fase = { amanecer: 'Amanecer', dia: 'Día', atardecer: 'Atardecer', noche: 'Noche' }[amb.fase] ? amb.fase : 'dia';
    const tx = [['ubicacion', seleccionada], [(tc === 'despejado' || tc === 'parcial') && deNoche ? tc + '-noche' : tc, w.texto], [fase, { amanecer: 'Amanecer', dia: 'Día', atardecer: 'Atardecer', noche: 'Noche' }[fase]]];
    if (vigiaEtq) vigiaEtq.disconnect();
    caja.textContent = ''; tx.forEach(([ic, s]) => { const e = document.createElement('span'); e.dataset.icono = ic; e.innerHTML = icono(ic); e.append(s); caja.appendChild(e); if (vigiaEtq) vigiaEtq.observe(e); });
    eEtqSucio = true;
  }
  // Barra de navegación del celular
  document.querySelectorAll('.barra-nav [data-ir]').forEach(b => b.addEventListener('click', () => { const s = $(b.dataset.ir); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  // «Comparar»: si ya está abierto, solo lleva hasta ahí (antes el mismo toque lo cerraba)
  $('navComparar').addEventListener('click', () => { if ($('comparar').hidden) $('btnComparar').click(); else $('comparar').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  if ('IntersectionObserver' in window) {
    // la sección que cruza la franja del medio de la pantalla marca su botón; «Comparar» también (antes, mirando la comparación, quedaba marcado «Mapa»)
    const destino = b => b.dataset.ir || (b.id === 'navComparar' ? 'comparar' : '');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) document.querySelectorAll('.barra-nav button').forEach(b => b.classList.toggle('on', destino(b) === e.target.id)); }), { rootMargin: '-40% 0px -50% 0px' });
    ['detalle', 'comparar', 'seccionMapa', 'seccionLista'].forEach(id => { if ($(id)) io.observe($(id)); });
  }

  function ajustarCielo() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cvW = innerWidth; cvH = innerHeight;
    cv.width = Math.round(cvW * dpr); cv.height = Math.round(cvH * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cieloLimpio = false;
    armarParticulas();
  }
  let cClave = '', cieloLimpio = false, cAcum = 0, cDestello = 0, cViejo = null;   // cViejo: nubes y estrellas del clima anterior, que se desvanecen
  const claveCielo = () => [amb.tipo, cvW, cvH, claveFx()].join('|');
  function armarParticulas() {
    const ant = cClave.split('|');                                 // si cambió el clima (no el tamaño), lo anterior se desvanece en ~1,5 s
    cViejo = fx && cClave && ant[0] !== amb.tipo && +ant[1] === cvW && +ant[2] === cvH && (nubes.length || estrellas.length) ? { nubes, estrellas, k: 1, kE: vEsc.esc[1] } : null;
    cClave = claveCielo();
    const area = cvW * cvH, abierto = amb.tipo === 'despejado' || amb.tipo === 'parcial';
    gotas = [];                                                    // la lluvia se dibuja solo en el paisaje de arriba (no sobre los datos)
    estrellas = abierto && efectoActivo('estrellas')
      ? Array.from({ length: cant(area / 9000) }, () => ({ x: Math.random() * cvW, y: Math.random() * cvH * 0.7, r: 0.3 + Math.random() * 1.1 })) : [];
    const n = { despejado: 0, parcial: 3, nublado: 5, niebla: 5, lluvia: 5, tormenta: 5 }[amb.tipo];
    nubes = efectoActivo('nubes') ? Array.from({ length: Math.round(n * limitar(multFx(), 0.7, 1.3)) }, () => ({ x: Math.random() * cvW, y: cvH * (0.05 + Math.random() * 0.45), r: cvW * (0.18 + Math.random() * 0.18), v: 0.01 + Math.random() * 0.02 })) : [];
  }
  // ---- Fuegos artificiales del 24 y del 31, en el cielo de toda la pantalla ----
  // Cohetes que suben desde abajo y estallan alrededor de la portada (se ven también a través de las tarjetas de vidrio).
  // Cuatro estallidos: esfera, anillo, doble color y «sauce» dorado que cae lento; colores de la bandera y de fiesta.
  // Gran final en los primeros 3 minutos después de la medianoche. Nunca con movimiento reducido, con los efectos apagados,
  // sin «Efectos especiales» o con el interruptor «Fuegos artificiales» apagado (<html class="sin-fuegos">).
  const COL_FUEGOS = ['255,82,70', '255,255,255', '90,140,255', '255,214,102', '120,230,140', '255,140,200', '150,220,255'];
  const COL_FUEGOS_MARIA = ['150,205,255', '255,255,255', '255,214,102', '200,232,255', '110,165,255'];   // Caacupé: celeste, blanco y dorado
  let cFuegos = [], cProxCohete = 0;
  const fuegosPermitidos = () => fx && !REDUCIDO && efectoActivo('especiales') && !document.documentElement.classList.contains('sin-fuegos') && hayFuegos() > 0;
  function fuegosCielo(t, dt) {
    const modo = fuegosPermitidos() ? hayFuegos() : 0;
    document.documentElement.classList.toggle('fuegos-vivos', modo > 0 || cFuegos.length > 0);
    if (!modo && !cFuegos.length) return;
    const escala = Math.min(cvW, cvH * 0.8), subiendo = cFuegos.filter(f => !f.chispas).length;
    if (modo && t >= cProxCohete && subiendo < (modo === 2 ? 6 : 3)) {
      cProxCohete = t + (modo === 2 ? 250 + Math.random() * 350 : 700 + Math.random() * 900) / Math.max(0.4, prefsAnim.intensidad || 1);
      const meta = cvH * (0.08 + Math.random() * 0.34);
      cFuegos.push({ x: cvW * (0.12 + Math.random() * 0.76), y: cvH + 10, meta, v: (cvH + 10 - meta) / (900 + Math.random() * 400),
        tipo: ['esfera', 'esfera', 'anillo', 'doble', 'sauce'][Math.floor(Math.random() * 5)],
        ...(() => { const L = eNuevo.caacupe ? COL_FUEGOS_MARIA : COL_FUEGOS; return { c: L[Math.floor(Math.random() * L.length)], c2: L[Math.floor(Math.random() * L.length)] }; })(), estela: [] });
      const ult = cFuegos[cFuegos.length - 1];                       // uno de cada tres cohetes silba al subir (sube en ~1–1,3 s)
      if (Math.random() < 0.35 && window.climaSonido && climaSonido.cohete) climaSonido.cohete((ult.y - ult.meta) / ult.v / 1000 * 0.9);
    }
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
    cFuegos = cFuegos.filter(f => {
      if (!f.chispas) {                                             // subiendo: una chispa con su estela
        f.y -= f.v * dt; f.v = Math.max(f.v * Math.exp(-dt / 1800), 0.05);
        f.estela.push([f.x + Math.sin(f.y * 0.05) * 0.6, f.y]); if (f.estela.length > 10) f.estela.shift();
        cx.strokeStyle = 'rgba(255,220,170,0.5)'; cx.lineWidth = 1.6; cx.beginPath(); f.estela.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
        cx.fillStyle = 'rgba(255,240,210,0.95)'; cx.beginPath(); cx.arc(f.x, f.y, 1.8, 0, 6.283); cx.fill();
        if (f.y <= f.meta) estallar(f, escala);
        return true;
      }
      f.vida += dt; const u = f.vida / f.dur; if (u >= 1) return false;
      if (u < 0.25) {                                               // el resplandor del estallido
        const r = escala * 0.34, gl = cx.createRadialGradient(f.cx, f.cy, 0, f.cx, f.cy, r);
        gl.addColorStop(0, `rgba(${f.c},${0.3 * (1 - u * 4)})`); gl.addColorStop(1, `rgba(${f.c},0)`); cx.fillStyle = gl; cx.fillRect(f.cx - r, f.cy - r, 2 * r, 2 * r);
      }
      const sauce = f.tipo === 'sauce', ar = Math.exp(-dt / (sauce ? 1400 : 700)), g = (sauce ? 9e-5 : 5e-5) * dt, largo = sauce ? 130 : 70;
      for (const c of f.chispas) {
        c.vx *= ar; c.vy = c.vy * ar + g; c.x += c.vx * dt; c.y += c.vy * dt;
        const a = (1 - u) ** 1.4 * (c.titila ? 0.55 + 0.45 * Math.sin(t / 60 + c.titila) : 1);
        cx.strokeStyle = `rgba(${c.col},${0.9 * a})`; cx.lineWidth = c.ancho;
        cx.beginPath(); cx.moveTo(c.x, c.y); cx.lineTo(c.x - c.vx * largo, c.y - c.vy * largo); cx.stroke();
      }
      return true;
    });
    cx.restore();
  }
  function estallar(f, escala) {
    const sauce = f.tipo === 'sauce', n = Math.round((f.tipo === 'anillo' ? 56 : sauce ? 70 : 84) * Math.max(0.5, nivelR())), vel = escala * (0.0005 + Math.random() * 0.00016);
    f.chispas = []; f.cx = f.x; f.cy = f.y; f.vida = 0; f.dur = sauce ? 2600 : 1700 + Math.random() * 500;
    if (sauce) f.c = '255,200,110';
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + Math.random() * 0.08, s = vel * (f.tipo === 'anillo' ? 1 : sauce ? 0.55 + Math.random() * 0.5 : 0.35 + Math.random() * 0.75);
      f.chispas.push({ x: f.x, y: f.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col: f.tipo === 'doble' && i % 2 ? f.c2 : f.c, ancho: sauce ? 1.5 : 2.1, titila: Math.random() < 0.3 ? Math.random() * 6 : 0 });
    }
    if (window.climaSonido && climaSonido.estallido) climaSonido.estallido(0.55 + Math.random() * 0.45, f.tipo);   // suena solo si el sonido del clima está encendido
  }
  function pintarCielo(t, dt, quieto) {
    if (lienzosRehacer) rehacerLienzos();                          // antes de pintar el cielo: rehacerlo lo deja en blanco
    if (!quieto) latidoRayo(t, dt || 0);
    if (!prefsAnim.fondo) { if (!cieloLimpio) { cx.clearRect(0, 0, cvW, cvH); cieloLimpio = true; } return; }   // fondo apagado: el lienzo queda limpio
    // El fondo cambia muy despacio (nubes de menos de 1 px por cuadro) y repintarlo obliga al navegador a recomponer toda la página
    // (los paneles translúcidos se apoyan en él): basta con repintarlo ~15 veces por segundo, salvo durante un relámpago.
    if (!quieto) {
      cAcum += dt || 0;
      if (cAcum < 62 && !cieloLimpio && cClave === claveCielo() && destello <= 0.02 && cDestello <= 0.02 && !cFuegos.length && !fuegosPermitidos()) return;   // con fuegos: a ritmo completo
      dt = cAcum; cAcum = 0;
    }
    cDestello = destello;
    cieloLimpio = false;
    if (cClave !== claveCielo()) armarParticulas();
    if (!vEsc.Ph) avanzarVisual(0, true);
    const A = amb, kEstr = vEsc.esc[1], kLuna = vEsc.esc[4], luz = vEsc.esc[6], ast = arcoAstros();
    cx.clearRect(0, 0, cvW, cvH);
    if (!quieto) fuegosCielo(t, dt || 0);
    if (A.tipo === 'despejado' || A.tipo === 'parcial' || A.tipo === 'nublado') {      // sol o luna: un resplandor suave que sigue su arco
      const r = Math.max(cvW, cvH) * 0.34, brillar = (x, y, col, a) => {
        const g = cx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
        cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);   // solo el cuadrado del resplandor: fuera de él no hay nada que pintar
      };
      const S = ast && ast.sol, L = ast && ast.luna, pulso = 1 + 0.05 * Math.sin(t / 2600), cub = A.tipo === 'nublado' ? 0.45 : 1;
      if (!ast && A.fase !== 'noche') brillar(cvW * 0.8, cvH * 0.13, '255,228,150', 0.36 * cub * pulso);
      if (S && S.f > 0.02) { const k = limitar(S.alt / 0.45, 0, 1); brillar(cvW * S.x, cvH * (0.5 - 0.4 * S.alt), `255,${Math.round(150 + 78 * k)},${Math.round(80 + 70 * k)}`, 0.36 * cub * S.f * pulso); }
      if (efectoActivo('estrellas') && L && L.f > 0.02 && kLuna > 0.01) {
        const il = (1 - Math.cos(2 * Math.PI * edadLuna())) / 2;   // con luna llena el resplandor es mayor que con luna nueva
        brillar(cvW * L.x, cvH * (0.5 - 0.4 * L.alt), '190,205,255', 0.16 * cub * kLuna * L.f * pulso * (0.3 + 0.7 * il));
      }
    }
    const V = cViejo;
    if (V) { V.k = quieto ? 0 : V.k - dt / 1500; if (V.k <= 0) cViejo = null; }
    const fv = cViejo ? V.k * V.k * (3 - 2 * V.k) : 0;             // cuánto queda de lo anterior (suavizado)
    const pintarEstrellas = (lista, a) => {                         // estrellas en 4 grupos que titilan a destiempo
      cx.fillStyle = '#fff';
      for (let k = 0; k < 4; k++) { cx.globalAlpha = a * (0.35 + 0.45 * Math.sin(t / 900 + k * 1.7) ** 2); cx.beginPath(); for (let i = k; i < lista.length; i += 4) { const s = lista[i]; cx.moveTo(s.x + s.r, s.y); cx.arc(s.x, s.y, s.r, 0, 6.283); } cx.fill(); }
      cx.globalAlpha = 1;
    };
    if (estrellas.length && kEstr > 0.01) pintarEstrellas(estrellas, kEstr);
    if (fv && V.estrellas.length && V.kE > 0.01) pintarEstrellas(V.estrellas, V.kE * fv);
    const oscuras = A.tipo === 'lluvia' || A.tipo === 'tormenta';
    const ca = A.tipo === 'tormenta' ? 0.34 : A.tipo === 'niebla' ? 0.24 : 0.12 + 0.05 * luz;
    const cc = oscuras ? '40,50,70' : `${Math.round(150 + 105 * luz)},${Math.round(165 + 90 * luz)},${Math.round(200 + 55 * luz)}`;
    const pintarNube = (n, a) => {
      if (!quieto) { n.x += n.v * dt * (1 + A.viento / 25); if (n.x - n.r * 1.8 > cvW) n.x = -n.r * 1.8; }
      const g = cx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, `rgba(${cc},${a})`); g.addColorStop(1, `rgba(${cc},0)`);
      cx.save(); cx.translate(n.x, n.y); cx.scale(1.8, 0.55); cx.translate(-n.x, -n.y);
      cx.fillStyle = g; cx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2); cx.restore();   // el recuadro de la nube, no un círculo trazado
    };
    if (fv) V.nubes.forEach(n => pintarNube(n, ca * fv));
    nubes.forEach(n => pintarNube(n, ca * (1 - fv)));
    if (quieto) return;
    if (A.tipo === 'tormenta' && destello > 0.02 && efectoActivo('rayos')) { cx.fillStyle = `rgba(220,230,255,${destello * 0.16})`; cx.fillRect(0, 0, cvW, cvH); }   // relámpago: se aclara todo el cielo
  }
  // ---- Bucle de animación y calidad ----
  // Un solo requestAnimationFrame pinta el cielo de fondo y el paisaje. prefsAnim.calidad decide cuántos cuadros por segundo y cuántas partículas:
  //   'alta' → ~30 cuadros/s y nivelCalidad 1 · 'ahorro' → ~20 cuadros/s y nivelCalidad 0.5
  //   'auto' → empieza en el escalón 0 y mide, en ventanas de ~2 s, (a) cada cuánto llama el navegador a requestAnimationFrame
  //            comparado con lo mejor que logró antes en este equipo (si el hilo principal no da abasto, los rAF se espacian) y
  //            (b) cuánto tarda de verdad pintar un cuadro. Si va lento ~4 s seguidos baja un escalón; si va holgado un buen rato sube uno.
  //            Cada vez que vuelve a caer poco después de subir, espera el doble antes de reintentar (15 s, 30 s… hasta 4 min): no oscila.
  // `ms` es el intervalo objetivo entre cuadros (con rAF cada ~16,7 ms, a 60 Hz: 33 → 30/s, 40 → ~25/s, 50 → 20/s, 66 → 15/s).
  const ESCALONES_CAL = [{ nivel: 1, ms: 33 }, { nivel: 0.7, ms: 40 }, { nivel: 0.45, ms: 50 }, { nivel: 0.45, ms: 66 }];
  const CAL_FIJA = { alta: { nivel: 1, ms: 33 }, ahorro: { nivel: 0.5, ms: 50 } };
  const VENTANA_CAL = 2000;                                        // se juzga cada ~2 s de animación, no cuadro a cuadro
  // En celulares (pantalla táctil) 'auto' arranca un escalón más liviano: la carga es el momento más pesado y un celular rápido sube solo al rato
  const ESC_INICIAL = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 1 : 0;
  const autoCal = { escalon: ESC_INICIAL, ini: 0, nRaf: 0, sumaRaf: 0, n: 0, costo: 0, base: 0, calentar: 0, lentas: 0, rapidas: 0, espera: 15000, desde: 0, subidaEn: -1e9, pref: prefsAnim.calidad };
  let msCuadro = 33, ultRaf = 0;
  function aplicarCalidad() {                                      // fija msCuadro y nivelCalidad según la preferencia; rearma el fondo si cambió el nivel
    if (autoCal.pref !== prefsAnim.calidad) {                      // se eligió otra calidad: 'auto' vuelve a empezar desde arriba
      autoCal.pref = prefsAnim.calidad;
      Object.assign(autoCal, { escalon: ESC_INICIAL, lentas: 0, rapidas: 0, espera: 15000, desde: performance.now(), subidaEn: -1e9 });
    }
    const c = CAL_FIJA[prefsAnim.calidad] || ESCALONES_CAL[autoCal.escalon];
    msCuadro = c.ms;
    if (c.nivel !== nivelCalidad) { nivelCalidad = c.nivel; armarParticulas(); }
  }
  function reiniciarMedicion(t) { Object.assign(autoCal, { ini: t, nRaf: 0, sumaRaf: 0, n: 0, costo: 0 }); }
  function pausarMedicion() { autoCal.ini = 0; autoCal.calentar = 4; }   // tras una pausa o un rearmado se descartan los primeros rAF
  function medirCalidad(t, raf, costo) {                           // se llama en CADA rAF; costo = ms de pintado, o null si este rAF no pintó
    if (prefsAnim.calidad !== 'auto') return;
    if (autoCal.calentar > 0) { autoCal.calentar--; return; }
    if (!autoCal.ini) { reiniciarMedicion(t); return; }
    autoCal.nRaf++; autoCal.sumaRaf += raf;
    if (costo !== null) { autoCal.n++; autoCal.costo += costo; }
    if (t - autoCal.ini < VENTANA_CAL || autoCal.n < 10) return;
    const medio = autoCal.costo / autoCal.n, rafMedio = autoCal.sumaRaf / autoCal.nRaf;
    // referencia: el mejor ritmo de rAF visto en este equipo; se relaja un 1 % por ventana por si cambia la pantalla (p. ej. de 120 a 60 Hz)
    autoCal.base = autoCal.base ? Math.min(rafMedio, autoCal.base * 1.01) : rafMedio;
    const ritmo = rafMedio / autoCal.base;                         // 1 = el navegador va tan fluido como en su mejor momento
    // lento: los rAF llegan un 30 % más espaciados que lo normal en este equipo, o pintar se come el 40 % del presupuesto del cuadro
    // o, en cualquier equipo, el navegador no llega a ~38 rAF/s: así se nota también un celular que es lento desde el primer cuadro
    // (comparado solo consigo mismo parecería «normal» y nunca bajaría). Pintar el canvas en pantalla cuesta fuera de JS, por eso se mira el ritmo.
    const lenta = ritmo > 1.3 || medio > msCuadro * 0.4 || rafMedio > 26;
    // holgado: los rAF van a su ritmo normal (y de verdad fluidos) y pintar usa poco del presupuesto
    const rapida = ritmo < 1.12 && rafMedio < 21 && medio < msCuadro * 0.15;
    autoCal.lentas = lenta ? autoCal.lentas + (rafMedio > 32 ? 2 : 1) : 0;   // muy trabado (menos de ~30 rAF/s): baja ya en la primera ventana
    autoCal.rapidas = rapida ? autoCal.rapidas + 1 : 0;
    if (autoCal.lentas >= 2 && autoCal.escalon < ESCALONES_CAL.length - 1) {   // ~4 s seguidos lento → un escalón más liviano
      if (t - autoCal.subidaEn < 30000) autoCal.espera = Math.min(autoCal.espera * 2, 240000);   // volvió a caer poco después de subir: esperar más antes de reintentar
      autoCal.escalon++; autoCal.lentas = autoCal.rapidas = 0; autoCal.desde = t; aplicarCalidad(); pausarMedicion(); return;
    }
    if (autoCal.escalon > 0 && autoCal.rapidas * VENTANA_CAL >= autoCal.espera && t - autoCal.desde >= autoCal.espera) {   // mucho rato holgado → subir uno, despacio
      autoCal.escalon--; autoCal.lentas = autoCal.rapidas = 0; autoCal.desde = autoCal.subidaEn = t; aplicarCalidad(); pausarMedicion(); return;
    }
    reiniciarMedicion(t);
  }
  function bucleCielo(t) {
    rafCielo = requestAnimationFrame(bucleCielo);
    const raf = t - ultRaf, intervalo = t - ultCielo; ultRaf = t;
    if (intervalo < msCuadro - 4) { medirCalidad(t, raf, null); return; }   // margen de 4 ms por el temblor de los rAF
    const dt = Math.min(64, intervalo); ultCielo = t;
    const t0 = performance.now();
    avanzarVisual(dt, false);
    if (prefsAnim.fondo) pintarCielo(t, dt);
    if (prefsAnim.paisaje) pintarEscena(t, dt, false);
    medirCalidad(t, raf, performance.now() - t0);
  }
  function reanudarCielo() {
    cancelAnimationFrame(rafCielo);
    aplicarCalidad();
    const ahora = performance.now();
    if (!fx) { cx.clearRect(0, 0, cvW, cvH); avanzarVisual(0, true); pintarEscena(ahora, 0, true); return; }
    // Partes que no se animan: un solo dibujo fijo (el cielo de fondo apagado queda transparente: se ve el degradado de la página)
    const animar = !REDUCIDO && !document.hidden, fondoVivo = animar && prefsAnim.fondo, paisajeVivo = animar && prefsAnim.paisaje;
    if (!fondoVivo || !paisajeVivo) avanzarVisual(0, true);
    if (!fondoVivo) { if (prefsAnim.fondo) pintarCielo(ahora, 0, true); else cx.clearRect(0, 0, cvW, cvH); }
    if (!paisajeVivo) pintarEscena(ahora, 0, true);
    if (!fondoVivo && !paisajeVivo) return;                        // nada que animar: el bucle queda detenido (cero CPU)
    ultCielo = ahora - msCuadro; ultRaf = ahora; pausarMedicion();                // tras una pausa, la medición empieza de cero
    rafCielo = requestAnimationFrame(bucleCielo);
  }

  // ---- Sol y hora reales (no dependen de que la API se haya actualizado hace poco) ----
  // Amanecer/atardecer calculados con la posición del sol (fórmula NOAA) para las coordenadas de la ciudad.
  function solHoy(lat, lon, ahora) {
    const rad = Math.PI / 180, f = new Date(ahora || Date.now());
    const dia0 = Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate());
    const N = Math.floor((dia0 - Date.UTC(f.getUTCFullYear(), 0, 0)) / 86400000);
    const g = 2 * Math.PI / 365 * (N - 1);
    const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec);
    if (!isFinite(cosH) || cosH < -1 || cosH > 1) return null;
    const ha = Math.acos(cosH) / rad;
    return { sale: dia0 + (720 - 4 * (lon + ha) - eqt) * 60000, pone: dia0 + (720 - 4 * (lon - ha) - eqt) * 60000 };
  }
  // Momento del día en una ciudad AHORA: { fase, dia, dorado, sol }.
  // fase: amanecer (de 30 min antes a 45 min después de salir el sol), día, atardecer (de 45 min antes a 30 min después de la puesta) o noche.
  function momentoDia(c, ahora) {
    const t = ahora || Date.now(), sol = c && solHoy(c.lat, c.lon, t);
    if (!sol) return null;
    const M = 60000;
    const amanecer = t >= sol.sale - 30 * M && t <= sol.sale + 45 * M, atardecer = t >= sol.pone - 45 * M && t <= sol.pone + 30 * M;
    const arriba = t >= sol.sale && t < sol.pone;
    return { fase: amanecer ? 'amanecer' : atardecer ? 'atardecer' : arriba ? 'dia' : 'noche', dia: arriba, dorado: amanecer || atardecer, sol };
  }
  // Pone is_day al valor real en cada ciudad. Devuelve true si cambió alguna (para volver a pintar).
  function sincronizarDia() {
    let cambio = false;
    CIUDADES.forEach(c => {
      const a = datos[c.n], m = momentoDia(c);
      if (!a || !m) return;
      const v = m.dia ? 1 : 0;
      if (a.is_day !== v) { a.is_day = v; cambio = true; }
    });
    if (detalleActual && detalleActual.d.current) {
      const m = momentoDia(detalleActual.c);
      if (m) detalleActual.d.current.is_day = m.dia ? 1 : 0;
    }
    return cambio;
  }
  // Hora actual de Asunción como "AAAA-MM-DDTHH" (para ubicar la hora actual dentro del pronóstico por horas)
  function horaAsuncion() {
    const p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return `${p.year}-${p.month}-${p.day}T${p.hour}`;
  }

  // Traduce el clima actual a un "tipo de cielo" y lo aplica (colores, partículas y sonido)
  function ambiente(a, d) {
    if (!a || a.weather_code === undefined) return;
    ultimoAmbiente = [a, d];
    const cod = a.weather_code, p = a.precipitation || 0;
    const m = momentoDia(porNombre.get(seleccionada));                // momento del día calculado con el sol y la hora real
    let tipo = [95, 96, 99].includes(cod) ? 'tormenta' : cod >= 51 && cod <= 86 ? 'lluvia' : cod === 45 || cod === 48 ? 'niebla'
      : cod === 3 ? 'nublado' : cod === 2 ? 'parcial' : 'despejado';
    let fase = m ? m.fase : (a.is_day !== 0 ? 'dia' : 'noche');
    const vp = prefsAnim.vistaPrevia;                                 // vista previa elegida en los ajustes: reemplaza el clima y/o la hora reales
    if (vp && TIPOS_CIELO.includes(vp.tipo)) tipo = vp.tipo;
    if (vp && FASES_DIA.includes(vp.fase)) fase = vp.fase;
    const dia = fase !== 'noche';
    const dorado = (fase === 'amanecer' || fase === 'atardecer') && (tipo === 'despejado' || tipo === 'parcial');   // colores de amanecer/atardecer (solo con cielo abierto)
    document.body.classList.toggle('noche', fase === 'noche');
    const lluvia = tipo === 'tormenta' ? 1 : tipo === 'lluvia' ? limitar(0.3 + p / 3, 0.3, 1) : 0;
    const clave = [tipo, Math.round(lluvia * 4)].join(), claveFase = [tipo, fase].join();
    Object.assign(amb, { tipo, fase, dia, dorado, lluvia, sol: m ? m.sol : null, viento: a.wind_speed_10m || 0, temp: a.temperature_2m, previa: !!vp, granizo: tipo === 'tormenta' && (cod === 96 || cod === 99), mojado: vp ? 0 : d ? charcosRecientes(d) : (amb.mojado || 0) });
    const nuevaEstructura = clave !== ambClave, nuevaFase = claveFase !== faseClave;
    if (nuevaEstructura) { ambClave = clave; armarParticulas(); proxRayo = performance.now() + 3000; }   // las nubes y aves solo se vuelven a sortear si cambia el clima, no por el paso del día
    if (nuevaFase) {
      faseClave = claveFase;
      const c = paletaObjetivo();
      ['--c1', '--c2', '--c3'].forEach((k, i) => document.body.style.setProperty(k, c[i]));
      document.body.dataset.cielo = tipo;
      const meta = document.querySelector('meta[name=theme-color]');
      if (meta && document.documentElement.dataset.tema !== 'claro') meta.content = c[0];
    }
    if (nuevaEstructura || nuevaFase) reanudarCielo();
    mezclar(); etiquetaEscena(a);
  }
