// Clima PY en Cloudflare: sirve la app (archivos estáticos) y hace de robot del clima.
// · Cada 30 min baja el clima actual de todas las ciudades de Open-Meteo y lo guarda en KV (datos.json).
// · Cada 3 h baja el pronóstico por horas de 48 h (horas.json).
// · /datos/datos.json y /datos/horas.json salen de KV. Si el robot de Cloudflare se atrasó o falló, redirige al
//   archivo del robot de GitHub, que sigue funcionando como respaldo.
// Es el mismo trabajo que scripts/actualizar_clima.py, que queda para GitHub Actions.
import CIUDADES from './ciudades.js';

const BASE = 'https://api.open-meteo.com/v1/forecast';
const LOTE = 40;                                   // ciudades por consulta, como en la app y en el robot de GitHub
const ACTUAL = 'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code,is_day';
const HORAS = 'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation';
const GITHUB = 'https://raw.githubusercontent.com/d7lopez-cpu/Clima-do-paraguay/datos';
const CRON_HORAS = '7 */3 * * *';
// Edad máxima antes de usar el respaldo de GitHub
const VIEJO = { 'datos.json': 75 * 60000, 'horas.json': 7 * 3600000 };

const espera = ms => new Promise(ok => setTimeout(ok, ms));

async function pedir(url) {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'clima-py-cloudflare' } });
      if (r.ok) return await r.json();
      if (r.status !== 429 && r.status < 500) return null;        // error que no se arregla reintentando
    } catch (e) { /* red caída o tiempo agotado: se reintenta */ }
    await espera(3000 * (k + 1));
  }
  return null;
}

async function porLotes(ciudades, campo, extra) {
  const salida = {};
  for (let i = 0; i < ciudades.length; i += LOTE) {
    const lote = ciudades.slice(i, i + LOTE);
    const j = await pedir(`${BASE}?latitude=${lote.map(c => c[1]).join(',')}&longitude=${lote.map(c => c[2]).join(',')}&${extra}&timezone=America%2FAsuncion`);
    if (j) (Array.isArray(j) ? j : [j]).forEach((d, k) => { if (d && d[campo]) salida[lote[k][0]] = d[campo]; });
    await espera(800);                                             // sin apuro, para no saturar a Open-Meteo
  }
  return salida;
}

// Localidades extra (las que la app ubica con el geocodificador): se toman una vez del robot de GitHub
async function lugares(env) {
  let L = await env.DATOS.get('lugares', 'json');
  if (!L) {
    const g = await pedir(`${GITHUB}/datos.json`);
    L = g && g.lugares && typeof g.lugares === 'object' ? g.lugares : {};
    if (Object.keys(L).length) await env.DATOS.put('lugares', JSON.stringify(L));
  }
  return L;
}

async function guardar(env, nombre, cuerpo) {
  const t = Date.now();
  await env.DATOS.put(nombre, JSON.stringify(Object.assign({ t }, cuerpo)), { metadata: { t } });
}

async function actualizar(env, cron) {
  const L = await lugares(env);
  const ciudades = CIUDADES.concat(Object.entries(L).filter(([, v]) => v && Number.isFinite(v.lat) && Number.isFinite(v.lon)).map(([n, v]) => [n, v.lat, v.lon]));
  const minimo = ciudades.length * 0.6;                            // si llega menos, se conserva lo anterior
  const horasGuardadas = await env.DATOS.getWithMetadata('horas.json');
  const tocaHoras = cron === CRON_HORAS || !horasGuardadas.value || Date.now() - ((horasGuardadas.metadata || {}).t || 0) > VIEJO['horas.json'];
  if (cron !== CRON_HORAS) {
    const datos = await porLotes(ciudades, 'current', `current=${ACTUAL}`);
    if (Object.keys(datos).length >= minimo) await guardar(env, 'datos.json', { datos, lugares: L });
    else console.warn(`Clima actual: solo ${Object.keys(datos).length} de ${ciudades.length} ciudades; se conserva lo anterior`);
  }
  if (tocaHoras) {
    const horas = await porLotes(ciudades, 'hourly', `hourly=${HORAS}&forecast_days=2`);
    if (Object.keys(horas).length >= minimo) await guardar(env, 'horas.json', { horas });
    else console.warn(`Pronóstico por horas: solo ${Object.keys(horas).length} de ${ciudades.length} ciudades`);
  }
}

async function servirDatos(req, env, ctx, nombre) {
  const cache = caches.default, clave = new Request(new URL(`/datos/${nombre}`, req.url).toString());
  const enCache = await cache.match(clave);
  if (enCache) return enCache;
  const { value, metadata } = await env.DATOS.getWithMetadata(nombre);
  const t = (metadata && metadata.t) || 0;
  if (!value || Date.now() - t > VIEJO[nombre]) {
    return new Response(null, { status: 302, headers: { Location: `${GITHUB}/${nombre}`, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });
  }
  const r = new Response(value, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'Access-Control-Allow-Origin': '*' } });
  ctx.waitUntil(cache.put(clave, r.clone()));
  return r;
}

export default {
  async fetch(req, env, ctx) {
    const m = new URL(req.url).pathname.match(/^\/datos\/(datos|horas)\.json$/);
    if (m) return servirDatos(req, env, ctx, `${m[1]}.json`);
    return env.ASSETS.fetch(req);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(actualizar(env, event.cron));
  },
};
