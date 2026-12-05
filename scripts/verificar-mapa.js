// Clima PY: verifica js/geo.js contra el mapa oficial (INE/DGEEC vía HDX) sin simplificar.
// Uso: node scripts/verificar-mapa.js . <carpeta-con-pry_admin1/2/admincapitals.geojson>
// Comprueba: 263 ciudades sin repetir, cada una en un distrito oficial distinto y de su departamento, a menos de 50 m
// de la cabecera oficial; cada polígono de la app con una sola ciudad y parecido (>= 95 %) al oficial; sin huecos ni
// solapes en una grilla de 0,01°; y que worker/ciudades.js coincida con js/geo.js.
const fs = require('fs'), vm = require('vm'), path = require('path');
const [repo, hdx] = process.argv.slice(2);
if (!hdx) { console.log("Uso: node scripts/verificar-mapa.js . <carpeta-con-los-geojson-de-HDX>"); process.exit(1); }
const G = vm.runInNewContext(fs.readFileSync(path.join(repo, 'js/geo.js'), 'utf8') + ';GEO');
const A2 = JSON.parse(fs.readFileSync(path.join(hdx, 'pry_admin2.geojson')));
const A1 = JSON.parse(fs.readFileSync(path.join(hdx, 'pry_admin1.geojson')));
const CAP = JSON.parse(fs.readFileSync(path.join(hdx, 'pry_admincapitals.geojson')));
const COS = Math.cos(24.5 * Math.PI / 180);
const km = (a, b, c, d) => Math.hypot((a - c) * COS, b - d) * 111.2;   // lon,lat,lon,lat
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// polígono = lista de anillos; regla par-impar sobre todos los anillos
function pipRing(x, y, r) { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d; }
const caja = rs => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; rs.forEach(r => r.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); })); return [a, b, c, d]; };
const mk = rs => ({ rs, bb: caja(rs) });
const dentro = (P, x, y) => x >= P.bb[0] && x <= P.bb[2] && y >= P.bb[1] && y <= P.bb[3] && P.rs.reduce((d, r) => pipRing(x, y, r) ? !d : d, false);
const geomRings = g => g.type === 'Polygon' ? g.coordinates : g.coordinates.flat();

const crudo2 = A2.features.map(f => Object.assign(mk(geomRings(f.geometry)), { n: f.properties.adm2_name, dep: f.properties.adm1_name, pc: f.properties.adm2_pcode }));
const crudo1 = A1.features.map(f => Object.assign(mk(geomRings(f.geometry)), { n: f.properties.adm1_name }));
const appDist = G.dist.map(mk), appDep = G.deps.map(d => Object.assign(mk(d.r), { n: d.n }));
const C = G.ciudades;
let fallas = 0; const falla = m => { fallas++; console.log('  FALLA:', m); };

console.log(`Ciudades: ${C.length}, distritos app: ${G.dist.length}, departamentos app: ${G.deps.length}`);
console.log(`HDX: distritos ${crudo2.length}, departamentos ${crudo1.length}, cabeceras ${CAP.features.length}`);
if (C.length !== 263 || G.dist.length !== 263 || crudo2.length !== 263) falla('los totales no son 263');

// 1. nombres repetidos / coordenadas repetidas
console.log('\n1. Nombres y coordenadas repetidas');
const vistos = new Map();
C.forEach(c => { const k = norm(c.n) + '|' + c.dep; if (vistos.has(k)) falla('ciudad repetida ' + c.n); vistos.set(k, 1); });
for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const d = km(C[i].lon, C[i].lat, C[j].lon, C[j].lat); if (d < 1) falla(`${C[i].n} y ${C[j].n} a ${d.toFixed(2)} km`); }
C.forEach(c => { if (!(c.lat < -19 && c.lat > -28 && c.lon < -54 && c.lon > -63)) falla('fuera de Paraguay ' + c.n); });

// 2. Contra el mapa oficial SIN simplificar
console.log('\n2. Cada ciudad dentro de un distrito oficial distinto (mapa HDX sin simplificar)');
const usados = new Map(), asignado = [];
C.forEach((c, i) => {
  const ds = crudo2.filter(P => dentro(P, c.lon, c.lat));
  if (ds.length !== 1) { falla(`${c.n}: en ${ds.length} distritos oficiales`); return; }
  const D = ds[0]; asignado[i] = D;
  if (D.dep !== c.dep) falla(`${c.n}: dice ${c.dep} pero está en ${D.dep}`);
  if (usados.has(D.pc)) falla(`${c.n} y ${usados.get(D.pc)} en el mismo distrito ${D.n}`);
  usados.set(D.pc, c.n);
  const d1 = crudo1.filter(P => dentro(P, c.lon, c.lat));
  if (d1.length !== 1 || d1[0].n !== c.dep) falla(`${c.n}: departamento oficial ${d1.map(p => p.n)}`);
});
const vacios = crudo2.filter(P => !usados.has(P.pc));
console.log(`  distritos oficiales con ciudad: ${usados.size}, vacíos: ${vacios.length} ${vacios.map(p => p.n).join(', ')}`);
if (vacios.length) falla('hay distritos oficiales sin ciudad');
const distintos = C.map((c, i) => asignado[i] && norm(asignado[i].n) !== norm(c.n) ? `${c.n} -> ${asignado[i].n}` : null).filter(Boolean);
console.log(`  nombres que difieren del oficial (${distintos.length}):\n    ` + distintos.join('\n    '));

// 3. Contra las cabeceras oficiales
console.log('\n3. Distancia a la cabecera oficial del mismo distrito');
const capPorPc = new Map();
CAP.features.forEach(f => {
  const [x, y] = f.geometry.coordinates;
  const P = crudo2.find(P => dentro(P, x, y));   // los 10 de nivel 1 no traen adm2: se ubican por el polígono
  if (!P) { falla('cabecera fuera de todo distrito: ' + f.properties.name); return; }
  if (capPorPc.has(P.pc)) falla('dos cabeceras en ' + P.n);
  capPorPc.set(P.pc, { x, y, n: f.properties.name });
});
let maxd = 0, peor = '';
C.forEach((c, i) => { const D = asignado[i]; if (!D) return; const k = capPorPc.get(D.pc); if (!k) { falla('sin cabecera ' + D.n); return; } const d = km(c.lon, c.lat, k.x, k.y); if (d > maxd) { maxd = d; peor = c.n; } if (d > 0.05) falla(`${c.n}: a ${d.toFixed(2)} km de la cabecera oficial ${k.n}`); });
console.log(`  distancia máxima: ${(maxd * 1000).toFixed(0)} m (${peor})`);

// 4. Contra el mapa simplificado que usa la app
console.log('\n4. Mapa de la app: cada distrito con exactamente una ciudad y del mismo distrito oficial');
const cuenta = new Array(appDist.length).fill(0);
C.forEach((c, i) => {
  const ds = appDist.map((P, k) => dentro(P, c.lon, c.lat) ? k : -1).filter(k => k >= 0);
  if (ds.length !== 1) { falla(`${c.n}: en ${ds.length} polígonos de la app`); return; }
  cuenta[ds[0]]++;
  const dp = appDep.filter(P => dentro(P, c.lon, c.lat));
  if (dp.length !== 1 || dp[0].n !== c.dep) falla(`${c.n}: departamento en la app ${dp.map(p => p.n)}`);
  // el polígono de la app debe ser el oficial: comparar con muestras internas
  const P = appDist[ds[0]], O = asignado[i]; if (!O) return;
  let tot = 0, ok = 0; const [a, b, cc, d] = P.bb, st = Math.max((cc - a), (d - b)) / 40;
  for (let x = a; x <= cc; x += st) for (let y = b; y <= d; y += st) if (dentro(P, x, y)) { tot++; if (dentro(O, x, y)) ok++; }
  if (tot && ok / tot < 0.95) falla(`${c.n}: el polígono de la app coincide solo ${(100 * ok / tot).toFixed(1)} % con el oficial`);
});
const v0 = cuenta.filter(n => n === 0).length, v2 = cuenta.filter(n => n > 1).length;
console.log(`  polígonos sin ciudad: ${v0}, con 2 o más: ${v2}`);
if (v0 || v2) falla('polígonos de la app sin ciudad o con varias');

// 5. Huecos y solapes: grilla de ~1,1 km sobre todo el país
console.log('\n5. Huecos y solapes (grilla cada 0,01°)');
const pais = caja(appDep.flatMap(p => p.rs));
let enPais = 0, hueco = 0, solape = 0, huecoDep = 0, solapeDep = 0, distFuera = 0, depMal = 0; const ejemplosH = [], ejemplosS = [];
for (let x = pais[0]; x <= pais[2]; x += 0.01) for (let y = pais[1]; y <= pais[3]; y += 0.01) {
  const deps = appDep.filter(P => dentro(P, x, y));
  const ds = appDist.map((P, k) => dentro(P, x, y) ? k : -1).filter(k => k >= 0);
  if (deps.length > 1) solapeDep++;
  if (!deps.length) { if (ds.length) distFuera++; continue; }
  enPais++;
  if (!ds.length) { hueco++; if (ejemplosH.length < 5) ejemplosH.push([x.toFixed(3), y.toFixed(3)]); }
  if (ds.length > 1) { solape++; if (ejemplosS.length < 5) ejemplosS.push([x.toFixed(3), y.toFixed(3)]); }
  if (ds.length === 1) { const ciu = C.find((c, i) => dentro(appDist[ds[0]], c.lon, c.lat)); if (ciu && ciu.dep !== deps[0].n) depMal++; }
}
console.log(`  puntos dentro del país: ${enPais}`);
console.log(`  sin distrito (hueco): ${hueco} ${JSON.stringify(ejemplosH)}`);
console.log(`  en 2 distritos (solape): ${solape} ${JSON.stringify(ejemplosS)}`);
console.log(`  distrito fuera de los departamentos: ${distFuera}; solape de departamentos: ${solapeDep}; distrito en otro departamento: ${depMal}`);
if (hueco + solape + solapeDep > enPais * 0.0005) falla('demasiados huecos o solapes');

// 6. Lista del worker igual a geo.js
console.log('\n6. Lista del worker');
const W = fs.readFileSync(path.join(repo, 'worker/ciudades.js'), 'utf8').replace(/^\/\/.*\n/, '').replace('export default', 'module.exports =');
const lista = vm.runInNewContext('const module={};' + W + ';module.exports');
if (lista.length !== C.length) falla('worker con ' + lista.length);
lista.forEach((w, i) => { const c = C[i]; if (!c || w[0] !== c.n || w[1] !== c.lat || w[2] !== c.lon) falla('worker distinto en ' + w[0]); });
console.log(`  ${lista.length} ciudades, iguales a geo.js`);

console.log(`\nRESULTADO: ${fallas ? fallas + ' fallas' : 'todo correcto'}`);
process.exitCode = fallas ? 1 : 0;
