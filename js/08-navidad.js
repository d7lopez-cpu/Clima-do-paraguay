/* Clima PY — Decoración navideña: modo automático (1-dic al 6-ene), logo festivo, guirnalda, saludo con cuenta regresiva y preferencias.
 * Parte del código de la app, dividido por temas en js/01…12 (se cargan en orden desde index.html y comparten
 * las mismas variables). Usa GEO, definido en js/geo.js. */
'use strict';

  // ============ 6g) DECORACIÓN NAVIDEÑA ============
  // Del 1 de diciembre al 6 de enero (Reyes), con la fecha de Paraguay. En Paraguay la Navidad es en verano: luces y estrella, sin nieve.
  // Se elige en el panel de ajustes («Automática / Siempre / Nunca») y se guarda aparte de prefsAnim, en 'clima-py-navidad'.
  const MODOS_NAVIDAD = ['auto', 'si', 'no'];
  let modoNavidad = MODOS_NAVIDAD.includes(leer('clima-py-navidad', 'auto')) ? leer('clima-py-navidad', 'auto') : 'auto';
  function fechaPY() {                                             // { a, m, d } de hoy en Paraguay, sin importar la zona horaria del equipo
    try {
      const pt = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion', year: 'numeric', month: 'numeric', day: 'numeric' })
        .formatToParts(new Date()).forEach(x => { pt[x.type] = Number(x.value); });
      if (pt.year && pt.month && pt.day) return { a: pt.year, m: pt.month, d: pt.day };
    } catch (_) {}
    const f = new Date(); return { a: f.getFullYear(), m: f.getMonth() + 1, d: f.getDate() };
  }
  const enNavidad = ({ m, d } = fechaPY()) => m === 12 || (m === 1 && d <= 6);
  // 8 de diciembre: día de la Virgen de Caacupé (todo el día, con la fecha de Paraguay). Se elige en el panel, pestaña Navidad:
  // «Automática / Siempre / Nunca» ('clima-py-caacupe'); «Siempre» sirve para ver la decoración antes de tiempo.
  const MODOS_CAACUPE = ['auto', 'si', 'no'];
  const modoCaacupe = () => { const v = leer('clima-py-caacupe', 'auto'); return MODOS_CAACUPE.includes(v) ? v : 'auto'; };
  const esCaacupe = ({ m, d } = fechaPY()) => modoCaacupe() === 'si' || (modoCaacupe() === 'auto' && m === 12 && d === 8);
  const LOGO_NORMAL = 'img/icono.svg', LOGO_NAVIDAD = 'img/icono-navidad.svg';
  // Preferencias de la temporada (panel ⚙️, pestaña Navidad), cada una en su clave: 'si' | 'no'
  const prefNv = (clave, base) => leer('clima-py-navidad-' + clave, base) === 'si';
  const fijarPrefNv = (clave, si) => guardar('clima-py-navidad-' + clave, si ? 'si' : 'no');
  // Cuenta regresiva del saludo: hasta Navidad (25-dic), luego hasta Año Nuevo; el 1-ene, «¡Feliz Año Nuevo!»
  function textoCuenta({ a, m, d }) {
    const dias = (y, mm, dd) => Math.round((Date.UTC(y, mm - 1, dd) - Date.UTC(a, m - 1, d)) / 864e5);
    const falta = (n, que) => n === 1 ? `Falta 1 día para ${que}` : `Faltan ${n} días para ${que}`;
    if (m === 1 && d === 1) return '¡Feliz Año Nuevo!';
    if (m === 1) return '';
    if (m === 12 && d === 24 && hayFuegos()) return '¡Feliz Navidad!';          // desde las 23:30 del 24, con los fuegos artificiales
    if (m === 12 && d === 31 && hayFuegos()) return '¡Feliz Año Nuevo!';
    if (m === 12 && d === 25) return '¡Feliz Navidad!';
    if (m === 12 && d > 25) return falta(dias(a + 1, 1, 1), 'Año Nuevo');
    return falta(dias(a, 12, 25), 'Navidad');
  }
  // Guirnalda del borde superior: cable trenzado en festones (4 en celular, más en pantallas anchas) con bombillas de vidrio de
  // 4 colores (con su brillo y portalámparas) en tres grupos que se encienden por turnos (estilos.css; quietas con
  // html.navidad-quieta o «reducir movimiento»), estrellitas doradas entre los festones y tres ñandutí navideños colgando de hilos.
  const COLORES_LUZ = ['#ef4444', '#fbbf24', '#22c55e', '#60a5fa'], COLORES_MARIA = ['#7cc4ff', '#ffffff', '#fbbf24', '#bfe3ff'];   // el 8: celeste y blanco
  let anchoGuirnalda = '';
  function armarGuirnalda() {
    const caja = $('guirnalda'), W = document.documentElement.clientWidth;
    if (!document.documentElement.classList.contains('navidad')) { caja.textContent = ''; anchoGuirnalda = ''; return; }
    const maria = document.documentElement.classList.contains('caacupe'), clave = W + (maria ? 'm' : '');
    if (clave === anchoGuirnalda) return;
    anchoGuirnalda = clave;
    const colores = maria ? COLORES_MARIA : COLORES_LUZ;
    const F = W < 600 ? 4 : W < 1000 ? 6 : 8, an = W / F, f = n => n.toFixed(1);
    let cable = '', focos = ['', '', ''];
    const forma = (x, Y) => `M${f(x - 3)} ${f(Y)}C${f(x - 4.8)} ${f(Y + 4.5)} ${f(x - 3.4)} ${f(Y + 10.5)} ${f(x)} ${f(Y + 11)}C${f(x + 3.4)} ${f(Y + 10.5)} ${f(x + 4.8)} ${f(Y + 4.5)} ${f(x + 3)} ${f(Y)}Z`;   // bombilla de vidrio
    for (let k = 0; k < F; k++) {
      const x0 = k * an, x1 = x0 + an, cx = (x0 + x1) / 2;
      cable += `M${f(x0)} 6Q${f(cx)} 44 ${f(x1)} 6`;
      for (let j = 1; j <= 5; j++) {
        const t = j / 6, x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) ** 2 * 6 + 2 * (1 - t) * t * 44 + t * t * 6;
        const i = k * 5 + j, c = colores[i % 4], X = f(x), Y = y + 1.5;
        focos[i % 3] += `<circle cx="${X}" cy="${f(y + 7.5)}" r="7.5" fill="${c}" opacity=".28"/>` +
          `<path d="${forma(x, Y)}" fill="${c}"/><path d="${forma(x, Y)}" fill="url(#gvb)"/>` +
          `<ellipse cx="${f(x - 1.4)}" cy="${f(Y + 4.2)}" rx=".9" ry="2.2" fill="#fff" opacity=".6"/>` +
          `<rect x="${f(x - 2.2)}" y="${f(y - 1)}" width="4.4" height="3.4" rx="1" fill="#2a4630"/><path d="M${f(x - 2.2)} ${f(y + 0.8)}h4.4" stroke="#5f7f52" stroke-width=".6"/>`;
      }
    }
    // estrellitas doradas colgando entre los festones (salvo donde cuelga un ñandutí)
    const estrella = (x, y, r) => Array.from({ length: 10 }, (_, n) => { const a = -Math.PI / 2 + n * Math.PI / 5, rr = n % 2 ? r * 0.45 : r; return `${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`; }).join(' ');
    let estrellas = '';
    for (let k = 1; k < F; k++) {
      const x = k * an; if ([0.12, 0.5, 0.88].some(p => Math.abs(x - W * p) < 24)) continue;
      estrellas += `<line x1="${f(x)}" y1="6" x2="${f(x)}" y2="12" stroke="rgba(253,230,138,.6)" stroke-width="1"/><polygon points="${estrella(x, 17, 5.5)}" fill="#fbbf24" stroke="#fff3c4" stroke-width=".7" stroke-linejoin="round"/>`;
    }
    const grad = '<linearGradient id="gvb" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>';   // volumen del vidrio
    const adornos = [0.12, 0.5, 0.88].map((p, k) => { const x = W * p, largo = [22, 30, 24][k], tam = [22, 26, 22][k];   // hilo + adorno ≤ 80 px: la guirnalda mide 80 px y lo que pasa se corta
      return `<line x1="${f(x)}" y1="20" x2="${f(x)}" y2="${20 + largo}" stroke="rgba(253,230,138,.6)" stroke-width="1"/><image href="img/nanduti-navidad-hilos.svg" x="${f(x - tam / 2)}" y="${20 + largo}" width="${tam}" height="${tam}"/>`; }).join('');
    caja.innerHTML = `<svg width="${W}" height="80" viewBox="0 0 ${W} 80"><defs>${grad}</defs><path d="${cable}" fill="none" stroke="#3f5a3a" stroke-width="1.8"/>` +
      `<path d="${cable}" fill="none" stroke="#7aa36a" stroke-width=".8" stroke-dasharray="3 3"/>${estrellas}${adornos}` +
      focos.map((g, n) => `<g class="focos f${n}">${g}</g>`).join('') + '</svg>';
  }
  window.addEventListener('resize', () => { clearTimeout(armarGuirnalda.t); armarGuirnalda.t = setTimeout(armarGuirnalda, 200); });
  function aplicarNavidad() {
    const hoy = fechaPY(), activa = modoNavidad === 'si' || (modoNavidad === 'auto' && enNavidad(hoy)), raiz = document.documentElement;
    raiz.classList.toggle('navidad', activa);
    const caacupe = esCaacupe(hoy); raiz.classList.toggle('caacupe', caacupe);
    raiz.classList.toggle('navidad-quieta', !prefNv('parpadeo', 'si'));
    raiz.classList.toggle('sin-fuegos', !prefNv('fuegos', 'si'));
    const logo = document.querySelector('header .logo'), ico = document.querySelector('link[rel="icon"]');
    if (logo && !logo.getAttribute('src').endsWith(activa ? LOGO_NAVIDAD : LOGO_NORMAL)) logo.src = activa ? LOGO_NAVIDAD : LOGO_NORMAL;
    if (ico && !ico.getAttribute('href').endsWith(activa ? LOGO_NAVIDAD : LOGO_NORMAL)) ico.href = activa ? LOGO_NAVIDAD : LOGO_NORMAL;
    const clave = `${hoy.a}-${hoy.m}-${hoy.d}`, cuenta = caacupe ? 'Tupãsy Caacupe · 8 de diciembre' : prefNv('cuenta', 'si') ? textoCuenta(hoy) : '';
    // el 8 de diciembre el saludo es el de la Virgen de Caacupé (aunque la decoración navideña esté apagada)
    const sal = $('saludoNavidad'), tit = sal.querySelector('.saludo-titulo'), img = sal.querySelector('img');
    if (tit) tit.textContent = caacupe ? 'Día de la Virgen de Caacupé' : 'Felices fiestas';
    if (img) { const src = caacupe ? 'img/virgen-caacupe.svg' : 'img/logo-navidad.svg'; if (!img.getAttribute('src').endsWith(src)) img.src = src; }
    sal.hidden = !(activa || caacupe) || leer('clima-py-navidad-saludo', '') === clave;
    $('saludoCuenta').textContent = cuenta; $('saludoCuenta').hidden = !cuenta;
    armarGuirnalda();
    marcarRadio('daNavidad', modoNavidad); marcarRadio('daCaacupe', modoCaacupe());
    $('daNvParpadeo').checked = prefNv('parpadeo', 'si'); $('daNvCuenta').checked = prefNv('cuenta', 'si');
    $('daNvFuegos').checked = prefNv('fuegos', 'si'); $('daNvMusica').checked = prefNv('musica', 'no');
  }
  $('saludoCerrar').addEventListener('click', () => {
    const h = fechaPY(); guardar('clima-py-navidad-saludo', `${h.a}-${h.m}-${h.d}`);   // no vuelve a aparecer hasta mañana
    $('saludoNavidad').hidden = true;
  });
  $$a('input[name="daNavidad"]').forEach(r => r.addEventListener('change', () => {
    if (!r.checked || !MODOS_NAVIDAD.includes(r.value)) return;
    modoNavidad = r.value; guardar('clima-py-navidad', modoNavidad); aplicarNavidad();
  }));
  $$a('input[name="daCaacupe"]').forEach(r => r.addEventListener('change', () => {
    if (!r.checked || !MODOS_CAACUPE.includes(r.value)) return;
    guardar('clima-py-caacupe', r.value); aplicarNavidad();
  }));
  // Ver los fuegos artificiales 30 s (en cualquier fecha): se cierra el panel para mirar el cielo
  $('daProbarFuegos').addEventListener('click', () => {
    if (!probarFuegos(30)) { aviso('Los fuegos no se pueden ver con los efectos apagados, sin «Efectos especiales», con «Fuegos artificiales» apagado o con «reducir movimiento».'); return; }
    if (dlgAnim.open) dlgAnim.close();
    aviso('Mirá el cielo: fuegos artificiales por 30 segundos');
  });
  [['daNvParpadeo', 'parpadeo'], ['daNvCuenta', 'cuenta'], ['daNvFuegos', 'fuegos']].forEach(([id, clave]) =>
    $(id).addEventListener('change', e => { fijarPrefNv(clave, e.target.checked); aplicarNavidad(); }));
  // Música navideña: la toca la sección de sonido (climaSonido.musicaNavidad); el clic es el gesto que el navegador pide
  $('daNvMusica').addEventListener('change', async e => {
    const si = e.target.checked;
    if (window.climaSonido && window.climaSonido.musicaNavidad) {
      const suena = await window.climaSonido.musicaNavidad(si);
      if (si && !suena && !document.documentElement.classList.contains('navidad')) aviso('La música suena cuando la decoración navideña está activa.');
    } else fijarPrefNv('musica', si);
  });
  $('btnAjustesAnim').addEventListener('click', () => aplicarNavidad());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aplicarNavidad(); });   // por si la página quedó abierta de un día para otro
  setInterval(aplicarNavidad, 5 * 60e3);   // cada 5 min: el saludo cambia a tiempo a las 23:30 del 24 y del 31 (y el 8 de diciembre)
  aplicarNavidad();
