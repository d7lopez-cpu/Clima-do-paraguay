# Clima PY: arma js/geo.js con el mapa oficial de departamentos y distritos (INE Paraguay/DGEEC, publicado en HDX).
# Uso (desde la carpeta del proyecto), con los GeoJSON de https://data.humdata.org/dataset/cod-ab-pry descomprimidos:
#   python3 scripts/armar-geo-hdx.py <carpeta-con-pry_admin1/2/admincapitals.geojson> [salida]
# - Conserva los nombres, el orden y los datos de las ciudades de js/geo.js; las coordenadas pasan a ser las de la
#   cabecera oficial de cada distrito.
# - El resultado NO está simplificado (unos 28 MB): después hay que correr scripts/simplificar-geo.mjs (ver README).
import json, re, unicodedata, math, sys, os
S = sys.argv[1].rstrip('/') + '/'
SALIDA = sys.argv[2] if len(sys.argv) > 2 else 'js/geo.js'
src=open('js/geo.js',encoding='utf-8').read(); cab=src[:src.index('{')]; GEO=json.loads(src[src.index('{'):src.rindex('}')+1])
a1=json.load(open(S+'pry_admin1.geojson'))['features']; a2=json.load(open(S+'pry_admin2.geojson'))['features']
caps=json.load(open(S+'pry_admincapitals.geojson'))['features']
def nz(t):
    t=unicodedata.normalize('NFD',t); t=''.join(c for c in t if unicodedata.category(c)!='Mn').lower()
    t=re.sub(r'\(.*?\)','',t); t=re.sub(r'[^a-z0-9 ]',' ',t); return ' '.join(t.split())
# nombres de la app que se escriben distinto en el mapa oficial
MANUAL={'General Díaz':'Gral. José Eduvigis Díaz','General Higinio Morínigo':'Gral. Higinio Morinigo','Dr. Juan Eulogio Estigarribia':'Dr. J. Eulogio Estigarribia',
 'San Pedro del Ycuamandiyú':'San Pedro del Ycuamandyyú','General Aquino':'General Elizardo Aquino','Mariscal Estigarribia':'Mariscal José Félix Estigarribia',
 'Teniente Irala Fernández':'Tte. 1° Manuel Irala Fernández','Tres de Mayo':'3 de Mayo','Veinticinco de Diciembre':'25 de Diciembre',
 'Doctor Moisés Santiago Bertoni':'Dr. Moisés S. Bertoni','Azotey':"Azote'y",'General Isidoro Resquín':'General Francisco Isidoro Resquín',
 'General Eugenio A. Garay':'Gral. Eugenio A. Garay','Tres de Febrero':'3 de Febrero','Mayor Otaño':'Mayor Julio Dionisio Otaño','Doctor Raúl Peña':'Dr. Raúl Peña'}
capD={(c['properties']['adm1_name'],c['properties']['adm2_name']):c['properties'] for c in caps if c['properties']['adm2_name']}
# las 10 cabeceras de nivel 1 no traen adm2_name: son la cabecera del distrito sin punto propio de ese departamento
_a2=set((f['properties']['adm1_name'],f['properties']['adm2_name']) for f in a2)
for c in caps:
    q=c['properties']
    if q['adm2_name'] is None:
        falta=[k for k in _a2 if k[0]==q['adm1_name'] and k not in capD]
        assert len(falta)==1,(q['name'],falta); capD[falta[0]]=q
por={}
for f in a2: por.setdefault(f['properties']['adm1_name'],[]).append(f['properties']['adm2_name'])
usado={}
def km(a,b,c,d):
    r=math.pi/180; h=math.sin((c-a)*r/2)**2+math.cos(a*r)*math.cos(c*r)*math.sin((d-b)*r/2)**2; return 12742*math.asin(math.sqrt(h))
cambios=[]
for c in GEO['ciudades']:
    nombres=por[c['dep']]
    if c['n'] in MANUAL: of=MANUAL[c['n']]
    else:
        m=[x for x in nombres if nz(x)==nz(c['n'])] or [x for x in nombres if nz(c['n']) in nz(x) or nz(x) in nz(c['n'])]
        assert len(m)==1,(c['n'],m); of=m[0]
    assert of in nombres,(c['n'],of)
    assert (c['dep'],of) not in usado,(c['n'],of,usado.get((c['dep'],of))); usado[(c['dep'],of)]=c['n']
    p=capD[(c['dep'],of)]; lat,lon=round(p['y_coord'],4),round(p['x_coord'],4)
    d=km(c['lat'],c['lon'],lat,lon); cambios.append((d,c['n'],c['dep']))
    c['lat'],c['lon']=lat,lon
assert len(usado)==263
R=lambda ring:[[round(x,5),round(y,5)] for x,y,*_ in ring]
orden=[d['n'] for d in GEO['deps']]
deps={f['properties']['adm1_name']:f for f in a1}
GEO['deps']=[{'n':n,'r':[R(r) for r in (deps[n]['geometry']['coordinates'] if deps[n]['geometry']['type']=='Polygon' else [p[0] for p in deps[n]['geometry']['coordinates']])]} for n in orden]
assert all(f['geometry']['type']=='Polygon' and len(f['geometry']['coordinates'])==1 for f in a2+a1), 'hay distritos con huecos o varias partes: revisar'
GEO['dist']=[[R(r) for r in f['geometry']['coordinates'][:1]] for f in a2]
open(SALIDA,'w',encoding='utf-8').write(cab+json.dumps(GEO,ensure_ascii=False,separators=(',',':'))+';\n')
cambios.sort(reverse=True)
print('ciudades movidas > 3 km:',sum(1 for d,_,_ in cambios if d>3),'| > 10 km:',sum(1 for d,_,_ in cambios if d>10))
for d,n,dep in cambios[:15]: print(f'  {d:6.1f} km  {n} ({dep})')
