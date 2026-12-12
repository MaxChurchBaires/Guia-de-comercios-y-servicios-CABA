import json, math, re, collections as co, unicodedata
D = json.load(open('real/zona.json')); dc = D['dict']
CALLES = json.load(open('real/calles.json'))
C = (-34.626357, -58.471267)            # Av. Avellaneda y Av. Nazca (USIG)
ZONA = 1000                             # radio mostrado en el prototipo (m)
dist = lambda a, b: math.hypot((a[0]-b[0])*111000, (a[1]-b[1])*91600)

def slug(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:30]

# Familia y radio sugerido (m) por rubro del RUS; 0 = no se analiza como faltante
FAM = {
 'Moda': ['INDUMENTARIA','TELAS (VENTA)','CALZADO','LENCERIA','ACCESORIOS DE VESTIR','MERCERIA','BLANCO','MARROQUINERIA','BIJOUTERIE','CARTERAS','FABRICACION ARTICULOS TEXTILES','MAQUINAS DE COSER','ESTAMPADOS','LANAS E HILADOS','MANIQUIES','FABRICACION INDUMENTARIA','PASEO DE COMPRAS','GALERÍA BARRIAL','COMPOSTURA DE CALZADO','SASTRERIA','ROPA DE TRABAJO','UNIFORMES','PAÑALERA'],
 'Gastronomía': ['RESTAURANTE','CAFÉ','BAR','COMIDAS PARA LLEVAR','PIZZERIA','EMPANADAS','COMIDA RAPIDA','PARRILLA','HELADERIA','ROTISERIA','CONFITERIA','CAFÉ (VTA AL PASO)','FABRICA DE PASTAS'],
 'Alimentos': ['SUPERMERCADO','MINIMERCADO','ALMACEN','VERDULERIA','PANADERIA','CARNICERIA','FIAMBRERIA Y QUESERIA','DIETETICA','GRANJA','PESCADERIA','BEBIDAS','VINOTECA','GOLOSINAS','AUTOSERVICIO'],
 'Barrio': ['KIOSCO','MAXIKIOSCO','LOTERIA','PAPELERIA','LIBRERÍA','LAVADERO DE ROPA','PELUQUERIA','BARBERIA','CERRAJERIA','COTILLON','ACCESORIOS PARA CELULARES','COBRO DE FACTURAS','MANICURIA Y PEDICURIA','CENTRO DE ESTETICA CORPORAL','GIMNASIO','REPARACION DE ART. ELECTRONICOS','SERVICIOS DE COMPUTACION','JUGUETERIA','ALIMENTOS PARA MASCOTAS','PRODUCTOS VETERINARIOS'],
 'Salud': ['FARMACIA Y PERFUMERIA','OPTICA','ODONTOLOGIA','VETERINARIA (ATENCION)','CONSULTORIO MEDICO','PERFUMERIA','ORTOPEDIA'],
 'Hogar': ['FERRETERIA','BAZAR','PINTURERIA','MUEBLES (VENTA)','COLCHONES','ARTICULOS DE LIMPIEZA','VIDRIERIA','MATERIALES PARA LA CONSTRUCCION','ARTICULOS ELECTRONICOS','ELECTRODOMESTICOS','ANTIGUEDADES','HERRERIA'],
 'Servicios': ['INMOBILIARIA','BANCO','AGENCIA DE VIAJES Y TURISMO','ESTUDIO JURIDICO','LOGISTICA Y DISTRIBUCION','TALLER MECANICO DE AUTOMOTORES','CONCESIONARIA AUTOMOTORES','LAVADERO DE AUTOS','LOCAL PARTIDARIO'],
}
F_OF = {t: f for f, ts in FAM.items() for t in ts}
RADIO = {'SUPERMERCADO':500,'MINIMERCADO':300,'ALMACEN':300,'VERDULERIA':300,'PANADERIA':400,'CARNICERIA':400,'FIAMBRERIA Y QUESERIA':500,
         'DIETETICA':600,'KIOSCO':200,'FARMACIA Y PERFUMERIA':400,'FERRETERIA':600,'LAVADERO DE ROPA':500,'PIZZERIA':400,'COMIDAS PARA LLEVAR':400,
         'CAFÉ':300,'HELADERIA':600,'LIBRERÍA':500,'VETERINARIA (ATENCION)':600,'BANCO':800,'RESTAURANTE':400,'GRANJA':500,'PELUQUERIA':300,'OPTICA':600}
NOMBRE = {'FARMACIA Y PERFUMERIA':'Farmacia','FIAMBRERIA Y QUESERIA':'Fiambrería y quesería','TELAS (VENTA)':'Telas','MUEBLES (VENTA)':'Muebles',
          'VETERINARIA (ATENCION)':'Veterinaria','COMIDAS PARA LLEVAR':'Comidas para llevar','SIN IDENTIFICAR':'Rubro sin identificar',
          'PASEO DE COMPRAS':'Galería comercial','GALERÍA BARRIAL':'Galería barrial','CAFÉ (VTA AL PASO)':'Café al paso','REPARACION DE ART. ELECTRONICOS':'Reparación de electrónicos'}
ACC = {'lenceria':'lencería','peluqueria':'peluquería','verduleria':'verdulería','panaderia':'panadería','merceria':'mercería','ferreteria':'ferretería','loteria':'lotería',
 'pizzeria':'pizzería','carniceria':'carnicería','heladeria':'heladería','rotiseria':'rotisería','dietetica':'dietética','barberia':'barbería','cerrajeria':'cerrajería',
 'optica':'óptica','odontologia':'odontología','pintureria':'pinturería','jugueteria':'juguetería','almacen':'almacén','papeleria':'papelería','cotillon':'cotillón',
 'marroquineria':'marroquinería','mecanico':'mecánico','articulos':'artículos','fabricacion':'fabricación','maquinas':'máquinas','rapida':'rápida','cafeteria':'cafetería',
 'confiteria':'confitería','pescaderia':'pescadería','reparacion':'reparación','computacion':'computación','estetica':'estética','logistica':'logística','distribucion':'distribución',
 'juridico':'jurídico','medico':'médico','construccion':'construcción','vidrieria':'vidriería','herreria':'herrería','electronicos':'electrónicos','tapiceria':'tapicería',
 'carpinteria':'carpintería','fotografia':'fotografía','libreria':'librería','galeria':'galería','gomeria':'gomería','perfumeria':'perfumería','drogueria':'droguería',
 'electricidad':'electricidad','informatica':'informática','ensenanza':'enseñanza','camiseria':'camisería','sastreria':'sastrería','tintoreria':'tintorería','santeria':'santería',
 'polleria':'pollería','fiambreria':'fiambrería','queseria':'quesería','bicicleteria':'bicicletería','relojeria':'relojería','joyeria':'joyería','ortopedia':'ortopedia'}
def nombre(t):
    if t in NOMBRE: return NOMBRE[t]
    w = t.lower().split(' ')
    s = ' '.join(ACC.get(x, x) for x in w)
    return s[:1].upper() + s[1:]

# Productos típicos por rubro, con rango de referencia estimado (no relevado)
PROD = {
 'INDUMENTARIA': [('Jeans',18000,38000),('Remeras',7000,16000),('Buzos',18000,38000),('Camperas',35000,90000),('Vestidos',20000,45000),('Calzas',8000,18000),('Camisas',15000,32000),('Ropa de bebé',6000,18000)],
 'LENCERIA': [('Ropa interior',3000,9000),('Corpiños',6000,18000),('Pijamas',15000,35000)],
 'CALZADO': [('Zapatillas',35000,90000),('Sandalias',15000,40000),('Botas',45000,110000)],
 'TELAS (VENTA)': [('Telas por metro',4000,15000)], 'MERCERIA': [('Avíos y botones',500,6000),('Cierres',300,2500)],
 'ACCESORIOS DE VESTIR': [('Cinturones',6000,18000),('Medias',1500,5000)], 'MARROQUINERIA': [('Carteras',15000,45000),('Mochilas',20000,50000)],
 'BLANCO': [('Sábanas',20000,55000),('Toallas',8000,20000)],
 'PIZZERIA': [('Pizza',12000,21000),('Empanadas (docena)',16000,26000),('Fainá',2500,4500)],
 'EMPANADAS': [('Empanadas (docena)',15000,24000)], 'COMIDAS PARA LLEVAR': [('Pollo con papas',14000,22000),('Milanesas',9000,14000),('Empanadas (docena)',15000,24000)],
 'ROTISERIA': [('Pollo con papas',14000,22000),('Milanesas',9000,14000)],
 'CAFÉ': [('Café con medialunas',4500,7500),('Tostado',5000,9000)], 'BAR': [('Café con medialunas',4500,7500),('Cerveza',4000,8000)],
 'RESTAURANTE': [('Menú del día',9000,15000)], 'PARRILLA': [('Parrillada',25000,45000)], 'COMIDA RAPIDA': [('Hamburguesa',8000,15000),('Pancho',3000,5000)],
 'HELADERIA': [('Helado (1 kg)',16000,26000)],
 'PANADERIA': [('Pan x kg',3000,5000),('Facturas (docena)',7000,11000)], 'CARNICERIA': [('Carne vacuna x kg',9000,22000)],
 'VERDULERIA': [('Frutas y verduras x kg',800,5000)], 'FIAMBRERIA Y QUESERIA': [('Fiambres x kg',12000,30000),('Quesos x kg',9000,26000)],
 'SUPERMERCADO': [('Almacén',1000,15000),('Lácteos',1500,8000),('Limpieza',1500,12000)], 'MINIMERCADO': [('Almacén',1000,12000),('Bebidas',1200,9000)],
 'ALMACEN': [('Almacén',800,9000)], 'KIOSCO': [('Golosinas',800,4000),('Bebidas',1500,4500),('Cigarrillos',3500,6000)],
 'MAXIKIOSCO': [('Golosinas',800,4000),('Bebidas',1500,4500),('Cigarrillos',3500,6000)],
 'FARMACIA Y PERFUMERIA': [('Medicamentos',2000,40000),('Perfumería',1500,25000)], 'FERRETERIA': [('Herramientas',3000,50000)],
 'LIBRERÍA': [('Útiles escolares',500,15000)], 'DIETETICA': [('Frutos secos x kg',8000,25000)],
}

R = [dict(smp=r[0], barrio=dc[r[1]], t1=dc[r[2]], t2=dc[r[3]] or 'SIN IDENTIFICAR', est=dc[r[4]], pisos=r[5], calle=dc[r[6]], num=r[7], lat=r[8], lng=r[9]) for r in D['R']]
for r in R: r['d'] = dist((r['lat'], r['lng']), C)
R = [r for r in R if r['d'] <= ZONA + 150]      # margen para medir competencia en el borde
COMT = ('UNICOMERCIAL', 'MULTICOMERCIAL')
act = [r for r in R if r['t1'] in COMT and r['est'] == 'ACTIVO']
ina = [r for r in R if r['t1'] in COMT and r['est'] == 'INACTIVO']

def calle_fmt(c):
    c = c.title().replace('Av. ', 'Av. ').replace('Cnel.', 'Cnel.').replace('Dr.', 'Dr.')
    return c
# Plus Codes (Open Location Code) con la coordenada de la dirección, antes de separar los puntos de una galería
from openlocationcode import openlocationcode as olc
for r in act + ina: r['pc'] = olc.encode(r['lat'], r['lng']); r['lat0'], r['lng0'] = r['lat'], r['lng']
# jitter para direcciones con varios locales (galerías)
grp = co.defaultdict(list)
for r in act + ina: grp[(r['lat'], r['lng'])].append(r)
for (la, ln), rs in grp.items():
    for i, r in enumerate(rs):
        if i == 0: continue
        a = i * 2.4; rr = 4 + 1.6 * math.sqrt(i)
        r['lat'] = round(la + rr * math.sin(a) / 111000, 6); r['lng'] = round(ln + rr * math.cos(a) / 91600, 6)

# OpenStreetMap: nombre y contacto
OSMF = {'clothes':'Moda','shoes':'Moda','fabric':'Moda','boutique':'Moda','bag':'Moda','fashion_accessories':'Moda','sewing':'Moda','jewelry':'Moda','mall':'Moda',
        'restaurant':'Gastronomía','cafe':'Gastronomía','fast_food':'Gastronomía','bar':'Gastronomía','ice_cream':'Gastronomía','pastry':'Alimentos',
        'supermarket':'Alimentos','convenience':'Alimentos','bakery':'Alimentos','butcher':'Alimentos','greengrocer':'Alimentos','deli':'Alimentos','cheese':'Alimentos',
        'kiosk':'Barrio','hairdresser':'Barrio','beauty':'Barrio','laundry':'Barrio','stationery':'Barrio','books':'Barrio','mobile_phone':'Barrio','pet':'Barrio',
        'pharmacy':'Salud','chemist':'Salud','optician':'Salud','hardware':'Hogar','houseware':'Hogar','furniture':'Hogar','electronics':'Hogar','paint':'Hogar',
        'bank':'Servicios','estate_agent':'Servicios','travel_agency':'Servicios','car_repair':'Servicios'}
osm = [dict(nom=o[0], cat=o[1], lat=o[2], lng=o[3], tel=o[4], web=o[5], ig=o[6], mail=o[7], hor=o[8]) for o in D['O'] if o[0] and o[2]]
pairs = []
for i, o in enumerate(osm):
    f = OSMF.get(o['cat'])
    for j, r in enumerate(act):
        dd = dist((o['lat'], o['lng']), (r['lat'], r['lng']))
        if dd <= 35 and (f is None or F_OF.get(r['t2'], 'Otros') == f or r['t2'] == 'SIN IDENTIFICAR'):
            pairs.append((dd, i, j))
pairs.sort(); uo, ur = set(), set(); nm = 0
for dd, i, j in pairs:
    if i in uo or j in ur: continue
    uo.add(i); ur.add(j); o = osm[i]; r = act[j]; nm += 1
    r.update(nom=o['nom'], tel=o['tel'], web=o['web'], ig=o['ig'], mail=o['mail'], hor=o['hor'])
    if r['t2'] == 'SIN IDENTIFICAR' and OSMF.get(o['cat']): r['t2_osm'] = o['cat']

rub = {}
def key(t2):
    k = slug(t2)
    if k not in rub:
        rub[k] = dict(n=nombre(t2), f=F_OF.get(t2, 'Otros'), r=RADIO.get(t2, 0), p=[list(x) for x in PROD.get(t2, [])])
    return k
import random, hashlib
LET = ['XS','S','M','L','XL','XXL','3XL','4XL','5XL','6XL']
def talles(t2, smp, i):
    rnd = random.Random(int(hashlib.md5(f'{smp}{i}'.encode()).hexdigest()[:8], 16))
    if t2 in ('INDUMENTARIA', 'LENCERIA', 'FABRICACION INDUMENTARIA'):
        u = rnd.random()
        if u < .12:   l = [rnd.choice([3, 4]), rnd.choice([8, 9])]; j = [46, rnd.choice([56, 58, 60])]   # talles grandes
        elif u < .37: l = [1, 6]; j = [36, rnd.choice([50, 52])]                                        # curva amplia
        elif u < .40: l = [0, 3]; j = [34, 42]                                                          # talles chicos
        else:         l = [rnd.choice([0, 1]), rnd.choice([4, 5])]; j = [36, rnd.choice([46, 48])]      # curva estándar
        d = {'l': l}
        if t2 == 'INDUMENTARIA': d['j'] = j
        return d
    if t2 == 'CALZADO':
        u = rnd.random()
        c = [35, 40] if u < .35 else [39, 45] if u < .65 else [35, 44] if u < .95 else [38, 48]
        return {'c': c}
    return None

com = []
for i, r in enumerate(act):
    c = dict(id=f'c{i}', rub=key(r['t2']), dir=f"{calle_fmt(r['calle'])} {r['num']}", lat=r['lat'], lng=r['lng'], z=1 if r['d'] <= ZONA else 0)
    for k in ('nom', 'tel', 'web', 'ig', 'mail', 'hor'):
        if r.get(k): c[k] = r[k]
    if r['t1'] == 'MULTICOMERCIAL': c['gal'] = 1
    c['pc'] = r['pc']
    tl = talles(r['t2'], r['smp'], i)
    if tl: c['tl'] = tl
    com.append(c)
vac = []
for i, r in enumerate(ina):
    if r['d'] > ZONA: continue
    vac.append(dict(id=f'r{i}', dir=f"{calle_fmt(r['calle'])} {r['num']}", lat=r['lat'], lng=r['lng'], m2=None, op='Sin dato',
                    precio=None, carac=('Galería o paseo de compras' if r['t1'] == 'MULTICOMERCIAL' else 'Local comercial') + (f" · último rubro: {nombre(r['t2']).lower()}" if r['t2'] not in ('SIN IDENTIFICAR', '') else '') + (f" · {r['pisos']} plantas" if r['pisos'] > 1 else ''),
                    url=None, portal=None, real=False, src='RUS', pc=r['pc']))
AV = [('Av. Avellaneda 2741', -34.625647, -58.469545, 130, 'Alquiler', 'ARS 2.500.000 a 3.000.000 + expensas ARS 300.000', 'PB con patio, 2 baños, sin llave', 'https://www.zonaprop.com.ar/propiedades/clasificado/alcllcin-alquiler-de-local-comercial-de-130-m-sup2--en-flores-59215972.html', 'Zonaprop'),
 ('Av. Avellaneda 2700', -34.625537, -58.469195, 25, 'Alquiler', 'Consultar', 'Local de 3 x 8 m con baño, a estrenar', 'https://www.zonaprop.com.ar/propiedades/clasificado/alcllcin-local-en-alquiler-flores-59088088.html', 'Zonaprop'),
 ('Av. Avellaneda 2400', -34.624337, -58.464776, 42, 'Alquiler', 'ARS 950.000 + expensas ARS 200.000', 'PB a la calle, 1 baño, en edificio', 'https://www.argenprop.com/local-en-alquiler-en-flores--20073053', 'Argenprop'),
 ('Av. Nazca 900', -34.622317, -58.473507, 27, 'Alquiler', 'ARS 1.000.000', 'Zona de alto tránsito peatonal', 'https://www.argenprop.com/local-en-alquiler-en-flores--20706910', 'Argenprop'),
 ('Av. Nazca 824', -34.622884, -58.473252, 26, 'Alquiler', 'Consultar', 'Su última actividad fue kiosco', 'https://www.zonaprop.com.ar/propiedades/clasificado/alcllcin-av-nazca-824-58544154.html', 'Zonaprop'),
 ('Felipe Vallese 2996 y Argerich', -34.623616, -58.474511, 338, 'Alquiler', 'Consultar', '2 ambientes, luminoso', 'https://www.zonaprop.com.ar/propiedades/clasificado/alcllcin-alquiler-local-comercial-de-338-m-sup2--en-en-flores-59526463.html', 'Zonaprop'),
 ('Argerich 800', -34.623719, -58.474672, 100, 'Alquiler', 'Consultar', '3 plantas, cortina con motor', 'https://www.zonaprop.com.ar/propiedades/clasificado/alcllcin-local-en-alquiler-zona-comercial-argerich-al-800-57259968.html', 'Zonaprop'),
 ('Morón y Argerich', -34.624617, -58.474208, None, 'Alquiler', 'Consultar', '2 plantas, PB de 3 x 8 m, sin llave', 'https://roomix.ai/propiedad/local-comercial-flores-db197d7b', 'Roomix'),
 ('Helguera 700', -34.624057, -58.475798, 250, 'Alquiler', 'Consultar', 'Local más 3 plantas, zona mayorista', 'https://www.zonaprop.com.ar/propiedades/clasificado/alcllcin-flores:-alquiler-local-zona-mayorista-textil-local-53420554.html', 'Zonaprop'),
 ('Helguera y Felipe Vallese', -34.623919, -58.475813, None, 'Alquiler', 'Consultar', 'Esquina de mucho movimiento', 'https://www.zonaprop.com.ar/propiedades/clasificado/alcllcin-local-en-flores-59457998.html', 'Zonaprop')]
for i, a in enumerate(AV):
    vac.insert(i, dict(id=f'v{i}', pc=olc.encode(a[1], a[2]), dir=a[0], lat=a[1], lng=a[2], m2=a[3], op=a[4], precio=a[5], carac=a[6], url=a[7], portal=a[8], real=True, src='Aviso'))

# Calles: polilíneas por tramos continuos de numeración
lines = []
for c, pts in CALLES.items():
    seg = []
    for n, la, ln in pts:
        if seg and n - seg[-1][0] > 250:
            if len(seg) > 1: lines.append([c, [[p[1], p[2]] for p in seg]])
            seg = []
        seg.append((n, la, ln))
    if len(seg) > 1: lines.append([c, [[p[1], p[2]] for p in seg]])
lines = [[calle_fmt(c), pts] for c, pts in lines]

zc = [c for c in com if c['z']]
st = dict(act=len(zc), vac=len([v for v in vac if not v['real']]), avisos=len(AV), osm=nm, ind=sum(1 for c in zc if c['rub'] == 'indumentaria'))
st['tasa'] = round(st['vac'] / (st['vac'] + st['act']) * 100, 1)
json.dump(dict(rub=rub, com=com, vac=vac, calles=lines, C=C, zona=ZONA, st=st), open('data_real.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(st, len(rub), 'rubros', len(com), 'com total', len(lines), 'tramos', 'osm con nombre', len(osm))
print(sorted(((sum(1 for c in zc if c['rub']==k), v['n']) for k, v in rub.items()), reverse=True)[:25])

# Exportación CSV de la zona
import csv
gm = lambda q: 'https://www.google.com/maps/search/?api=1&query=' + __import__('urllib.parse').parse.quote(q)
corto = lambda pc: olc.shorten(pc, -34.6037, -58.3816) + ' Buenos Aires'
with open('Locales zona Avellaneda.csv', 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f)
    w.writerow(['estado', 'rubro', 'familia', 'direccion', 'barrio', 'parcela_smp', 'lat', 'lng', 'plus_code', 'plus_code_corto', 'nombre_osm', 'telefono_osm', 'web_osm', 'google_maps_plus_code', 'google_maps_direccion', 'distancia_m'])
    for r in sorted(act + ina, key=lambda r: r['d']):
        if r['d'] > ZONA: continue
        d = f"{calle_fmt(r['calle'])} {r['num']}"
        w.writerow(['Activo' if r['est'] == 'ACTIVO' else 'Inactivo', nombre(r['t2']), F_OF.get(r['t2'], 'Otros'), d, r['barrio'].title(), r['smp'],
                    r['lat0'], r['lng0'], r['pc'], corto(r['pc']), r.get('nom', ''), r.get('tel', ''), r.get('web', ''), gm(r['pc']), gm(d + ', CABA'), round(r['d'])])
print('csv ok')
