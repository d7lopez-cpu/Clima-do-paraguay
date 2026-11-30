#!/usr/bin/env python3
"""Clima PY: baja el clima actual y el pronóstico por horas de todas las ciudades de la app
y los guarda en datos.json y horas.json. Lo ejecuta GitHub Actions cada hora (lo «despierta» un servicio externo, porque los
horarios programados de GitHub se atrasan), así cada persona que abre la app lee estos archivos en vez de consultar a
Open-Meteo por su cuenta.

Para quedar dentro del límite gratuito de Open-Meteo (10 000 consultas por día; cada ciudad de un pedido cuenta como una):
  · si ya corrió hace menos de 40 min, no consulta nada (así el horario de GitHub queda de respaldo sin gastar de más);
  · el pronóstico por horas se baja cada 3 h; en el medio se reusa el anterior.
  Unas 263 consultas por hora más 263 cada 3 h: ~8 400 por día.

Las ciudades se leen de js/geo.js (la lista GEO), así que no hay que mantener otra copia.
Solo usa la biblioteca estándar de Python (no hay que instalar nada).
"""
import json, math, os, re, sys, time, unicodedata, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone

BASE = "https://api.open-meteo.com/v1/forecast"
LOTE = 40                      # ciudades por consulta (como en la app)
PAUSA = 2.0                    # segundos entre consultas, para no saturar
MIN_ENTRE = 40 * 60 * 1000     # si los datos publicados tienen menos de esto, no se consulta nada (ms)
HORAS_CADA = 170 * 60 * 1000   # el pronóstico por horas se renueva cada ~3 h (ms)
CAMPOS_ACTUAL = "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code,is_day"
CAMPOS_HORAS = "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation"


def leer_geo(ruta_geo="js/geo.js", carpeta_js="js"):
    texto = open(ruta_geo, encoding="utf-8").read()
    i = texto.index("const GEO = ") + len("const GEO = ")
    j = texto.index("\n", i)
    geo = json.loads(texto[i:j].rstrip().rstrip(";"))
    # el código de la app está dividido en js/01…12: se lee todo junto para encontrar PENDIENTES
    app = "\n".join(open(os.path.join(carpeta_js, f), encoding="utf-8").read() for f in sorted(os.listdir(carpeta_js)) if re.match(r"\d\d-.*\.js$", f))
    m = re.search(r"const PENDIENTES = \{(.*?)\n  \};", app, re.S)      # localidades cuyas coordenadas se buscan con el geocodificador
    pendientes = json.loads("{" + m.group(1).replace("'", '"') + "}") if m else {}
    return geo, pendientes


def normalizar(t):
    t = unicodedata.normalize("NFD", t.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in t if unicodedata.category(c) != "Mn"))


def en_anillo(lon, lat, anillo):
    dentro = False
    for i in range(len(anillo)):
        x1, y1 = anillo[i]
        x2, y2 = anillo[i - 1]
        if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
            dentro = not dentro
    return dentro


def en_departamento(lat, lon, dep, geo):
    d = next((x for x in geo["deps"] if x["n"] == dep), None)
    return bool(d) and any(en_anillo(lon, lat, r) for r in d["r"])


def km(a, b, c, d):
    p = math.pi / 180
    h = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def resolver_lugares(geo, pendientes, ciudades, previos):
    """Busca las coordenadas de los distritos que faltan. Un resultado solo se acepta si cae dentro del departamento
    correcto y no repite una ciudad que ya existe. Lo ya resuelto (en la corrida anterior) no se vuelve a pedir."""
    vigentes = {n for nombres in pendientes.values() for n in nombres}
    res = {n: v for n, v in previos.items() if n in vigentes}   # se olvidan las que ya no están en PENDIENTES
    conocidas = {c[0] for c in ciudades}
    for dep, nombres in pendientes.items():
        for n in nombres:
            if n in res or n in conocidas:
                continue
            j = pedir("https://geocoding-api.open-meteo.com/v1/search?name=" + urllib.parse.quote(n) + "&count=10&language=es&countryCode=PY", intentos=2)
            time.sleep(0.6)
            if j is None:
                continue                                   # sin respuesta: se reintenta en la próxima corrida
            buenos = []
            for x in j.get("results") or []:
                a, b = normalizar(x.get("name", "")), normalizar(n)
                if not (a == b or (len(b) >= 5 and (b in a or a in b))):
                    continue
                if not en_departamento(x["latitude"], x["longitude"], dep, geo):
                    continue
                if any(km(c[1], c[2], x["latitude"], x["longitude"]) < 5 for c in ciudades):
                    continue
                buenos.append(x)
            buenos.sort(key=lambda x: x.get("population") or 0, reverse=True)
            res[n] = ({"dep": dep, "lat": round(buenos[0]["latitude"], 4), "lon": round(buenos[0]["longitude"], 4)} if buenos else 0)
    return res


def pedir(url, intentos=4):
    """GET con reintentos. Si Open-Meteo responde 429 o hay un error de red, espera y vuelve a probar."""
    for k in range(intentos):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "clima-py-actualizador (GitHub Actions)"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            espera = 30 * (k + 1) if e.code == 429 or e.code >= 500 else None
            print(f"  HTTP {e.code} (intento {k + 1}/{intentos})", flush=True)
            if espera is None:
                return None
        except Exception as e:  # red caída, tiempo agotado, JSON roto…
            espera = 15 * (k + 1)
            print(f"  error: {e} (intento {k + 1}/{intentos})", flush=True)
        if k < intentos - 1:
            time.sleep(espera)
    return None


def por_lotes(ciudades, campo, extra):
    """Pide cada lote y devuelve {nombre_de_ciudad: datos}. Lo que falle se omite (la app lo pide directo)."""
    salida = {}
    for i in range(0, len(ciudades), LOTE):
        lote = ciudades[i:i + LOTE]
        url = (f"{BASE}?latitude={','.join(str(c[1]) for c in lote)}&longitude={','.join(str(c[2]) for c in lote)}"
               f"&{extra}&timezone=America%2FAsuncion")
        j = pedir(url)
        if j is None:
            print(f"  lote {i // LOTE + 1}: sin datos", flush=True)
        else:
            for c, d in zip(lote, j if isinstance(j, list) else [j]):
                if d and d.get(campo):
                    salida[c[0]] = d[campo]
        time.sleep(PAUSA)
    return salida


def leer_json(ruta):
    try:
        with open(ruta, encoding="utf-8") as f:
            j = json.load(f)
        return j if isinstance(j, dict) else {}
    except Exception:
        return {}


def main():
    ahora = int(datetime.now(timezone.utc).timestamp() * 1000)
    prev_d, prev_h = leer_json("datos_previos.json"), leer_json("horas_previos.json")
    if os.environ.get("FORZAR") != "1" and isinstance(prev_d.get("t"), int) and ahora - prev_d["t"] < MIN_ENTRE:
        print(f"Los datos publicados tienen {(ahora - prev_d['t']) // 60000} min: no se consulta nada.", flush=True)
        return                                                      # sin archivos nuevos: el flujo no publica
    geo, pendientes = leer_geo()
    ciudades = [(c["n"], c["lat"], c["lon"]) for c in geo["ciudades"]]
    try:
        previos = json.load(open("lugares_previos.json", encoding="utf-8"))
    except Exception:
        previos = {}
    print("Localidades extra…", flush=True)
    lugares = resolver_lugares(geo, pendientes, ciudades, previos)
    validos = {n: v for n, v in lugares.items() if v}
    ciudades += [(n, v["lat"], v["lon"]) for n, v in validos.items()]
    print(f"{len(ciudades)} ciudades ({len(validos)} localidades extra)", flush=True)

    print("Clima actual…", flush=True)
    datos = por_lotes(ciudades, "current", f"current={CAMPOS_ACTUAL}")
    t_horas, horas = prev_h.get("t"), prev_h.get("horas")
    if os.environ.get("FORZAR") == "1" or not isinstance(t_horas, int) or not isinstance(horas, dict) or ahora - t_horas >= HORAS_CADA \
            or len(horas) < len(ciudades) * 0.6:
        print("Pronóstico por horas…", flush=True)
        t_horas, horas = ahora, por_lotes(ciudades, "hourly", f"hourly={CAMPOS_HORAS}&forecast_days=2")
    else:
        print(f"Pronóstico por horas: se reusa el de hace {(ahora - t_horas) // 60000} min.", flush=True)

    # Si casi no llegó nada, no se publica: se conservan los datos anteriores
    if len(datos) < len(ciudades) * 0.6:
        print(f"Solo llegaron {len(datos)} de {len(ciudades)} ciudades: no se publica.", file=sys.stderr)
        sys.exit(1)

    cod = dict(ensure_ascii=False, separators=(",", ":"))
    with open("datos.json", "w", encoding="utf-8") as f:
        json.dump({"t": ahora, "datos": datos, "lugares": validos}, f, **cod)
    with open("lugares.json", "w", encoding="utf-8") as f:
        json.dump(lugares, f, **cod)
    with open("horas.json", "w", encoding="utf-8") as f:
        json.dump({"t": t_horas, "horas": horas}, f, **cod)
    print(f"Listo: datos de {len(datos)} ciudades y horas de {len(horas)}.", flush=True)


if __name__ == "__main__":
    main()
