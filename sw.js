/* Clima PY — Service Worker
 * - Guarda la app (HTML, manifest e iconos) para que abra sin internet.
 * - La página y su código (css/estilos.css, js/*.js) se piden primero a la red (así siempre ves la última versión) y, si no hay internet, usa la copia guardada.
 *   Con señal mala la app no se queda esperando: si la página no llega en ESPERA_RED ms, abre con la copia guardada, y el código
 *   de esa pantalla también sale de la copia (así página y código son siempre de la misma versión). La próxima vez que haya buena señal, lo último.
 * - js/geo.js (los mapas, ~90 KB y casi nunca cambia) sale primero de la copia guardada y se renueva en segundo plano: la próxima visita ya trae la nueva.
 *   Al subir VERSION, el caché nuevo se arma con geo.js recién bajado de la red, así que página y datos geográficos siempre quedan alineados.
 * - Los datos del clima (Open-Meteo, METAR, RainViewer) NO se guardan aquí: la app ya conserva los últimos datos por su cuenta
 *   y así nunca se muestra un pronóstico viejo como si fuera nuevo.
 * Para publicar una versión nueva de la app, cambia el número de VERSION.
 */
const VERSION = 'v124';
// La versión que ve la gente en «Acerca de» (VERSION de arriba es solo el número interno del caché, sube con cada corrección):
// es la misma versión que la app de Google Play: cuando cambia allá, se cambia acá.
const VERSION_APP = '1.0';
const CACHE = 'clima-py-' + VERSION;
const APP = ['./', 'index.html', 'css/estilos.css', 'js/geo.js', 'js/01-base.js', 'js/02-datos.js', 'js/03-mapa.js', 
  'js/04-ambiente.js', 'js/05-paisaje.js', 'js/06-sonido.js', 'js/07-ajustes.js', 'js/08-navidad.js', 'js/09-detalle.js', 
  'js/10-acciones.js', 'js/11-idioma.js', 'js/12-arranque.js', 'manifest.webmanifest', 'img/icono-192.png', 
  'img/apple-touch-icon.png', 'fonts/inter-latin-wght-normal.woff2', 'fonts/inter-vietnamese-wght-normal.woff2', 
  'fonts/fraunces-latin-wght-normal.woff2', 'fonts/fraunces-vietnamese-wght-normal.woff2', 'img/icono.svg', 
  'img/icono-navidad.svg', 'img/nanduti-carga.svg', 'img/logo-navidad.svg', 'img/nanduti-navidad-hilos.svg',
  'img/virgen-caacupe.svg', 'img/logo-nanduti-hilos.svg', 'privacidad.html', 'img/logo-nanduti.svg'];
// Código de la app: igual que la página, se pide primero a la red para que HTML, CSS y JS siempre sean de la misma versión
const CODIGO = /\.(css|js)$/;
// Datos geográficos: pesados y casi inmutables -> caché primero, revalidando en segundo plano
const GEOGRAFIA = /\/geo\.js$/;
// Cloudflare redirige /index.html a «/». Una respuesta que llegó por redirección no se puede usar para abrir una página
// (Chrome da ERR_FAILED), y la app de Google Play abre justo /index.html: sin internet no abría. Por eso se guarda «limpia».
// Si la red no entrega la página en este tiempo, se abre la copia guardada (antes, con señal mala, abrir la app tardaba 15 s o más
// aunque tuviera todo guardado: esperaba a internet hasta que respondiera o fallara).
const ESPERA_RED = 2500;
// Pantallas (clientes) que abrieron con la copia guardada: su CSS y JS salen también de la copia, sin esperar a la red
const desdeCopia = new Set();
const dormir = ms => new Promise(r => setTimeout(r, ms));
const limpia = async r => (r && r.redirected) ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Uno por uno: si falta un archivo (por ejemplo un icono) no se cae toda la instalación
    await Promise.allSettled(APP.map(async u => { const r = await fetch(new Request(u, { cache: 'reload' })); if (r.ok) await cache.put(u, await limpia(r)); }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(k => k.startsWith('clima-py-') && k !== CACHE).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            // APIs externas: directo a la red
  if (url.pathname.startsWith('/datos/')) return;             // datos del robot de Cloudflare: siempre a la red (la app guarda su copia)

  // Páginas: red primero, copia guardada si no hay internet
  if (req.mode === 'navigate') {
    // solo la portada de la app (la raíz del sitio) se guarda como index.html: antes, abrir privacidad.html o la
    // presentación (conoce/, que también termina en «/») la guardaba en su lugar y, sin internet, la app abría esa página
    const raiz = new URL('./', self.registration.scope).pathname;
    const esApp = url.pathname === raiz || url.pathname === raiz + 'index.html';
    let tarde = false;                                             // true: ya se abrió la copia guardada (la red no llegó a tiempo)
    const red = (async () => {
      const r = (await e.preloadResponse) || (await fetch(req));
      // la página que llega tarde no reemplaza a la copia: esta pantalla corre con el código guardado, y la copia de la página
      // tiene que seguir siendo de la misma versión que ese código (la versión nueva se guarda entera al subir VERSION)
      if (r && r.ok && !tarde) { const c = await caches.open(CACHE), copia = r.clone(); e.waitUntil(limpia(copia).then(l => c.put(esApp ? 'index.html' : req, l))); }
      return r;
    })();
    e.waitUntil(red.catch(() => {}));
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const guardada = esApp ? await c.match('index.html') : null;
      if (guardada) {                                              // la app: la red tiene ESPERA_RED ms; si no, la copia guardada
        const r = await Promise.race([red.catch(() => null), dormir(ESPERA_RED).then(() => null)]);
        if (r && r.ok) return r;
        tarde = true;
        if (e.resultingClientId) { desdeCopia.add(e.resultingClientId); if (desdeCopia.size > 20) desdeCopia.delete(desdeCopia.values().next().value); }
        return limpia(guardada);
      }
      try { return await red; } catch (_) {
        return (await limpia(await c.match(req, { ignoreSearch: true }))) || (await limpia(await c.match('index.html'))) || (await limpia(await c.match('./'))) ||
          new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // geo.js: caché primero y revalida en segundo plano (si no hay copia, va a la red)
  if (GEOGRAFIA.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const guardado = await c.match(req, { ignoreSearch: true });
      const red = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      if (guardado) { e.waitUntil(red); return guardado; }
      return (await red) || new Response('', { status: 504 });
    })());
    return;
  }

  // Código (CSS y JS): red primero (revalidando la caché HTTP), copia guardada si no hay internet
  if (CODIGO.test(url.pathname) && !url.pathname.endsWith('/sw.js')) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      if (desdeCopia.has(e.clientId)) {                            // la página salió de la copia: el código también (misma versión, sin esperar)
        const guardado = await c.match(req, { ignoreSearch: true });
        if (guardado) return guardado;
      }
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r && r.ok) c.put(req, r.clone());
        return r;
      } catch (_) {
        return (await c.match(req, { ignoreSearch: true })) || new Response('', { status: 504 });
      }
    })());
    return;
  }

  // Archivos propios (iconos, manifest): salen de la copia guardada y se renuevan en segundo plano
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const guardado = await c.match(req);
    const red = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    return guardado || (await red) || new Response('', { status: 504 });
  })());
});

// Al tocar un aviso de tormenta se abre (o se enfoca) la app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (abiertas.length) return abiertas[0].focus();
    return self.clients.openWindow('./');
  })());
});
