// Genera worker/ciudades.js (la lista de ciudades del robot de Cloudflare) desde js/geo.js.
// Uso, desde la raíz del proyecto, cada vez que cambien las ciudades:  node scripts/ciudades-worker.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const GEO = vm.runInNewContext(fs.readFileSync('js/geo.js', 'utf8') + ';GEO');
const lista = GEO.ciudades.map(c => [c.n, c.lat, c.lon]);
fs.writeFileSync('worker/ciudades.js', '// Ciudades de Clima PY [nombre, latitud, longitud]: se genera desde js/geo.js con scripts/ciudades-worker.mjs (no editar a mano)\nexport default ' + JSON.stringify(lista) + ';\n');
console.log(`worker/ciudades.js: ${lista.length} ciudades`);
