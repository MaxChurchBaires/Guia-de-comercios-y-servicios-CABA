import json, random, re, hashlib
D = json.load(open('data_real.json'))
DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
tm = lambda s: int(s[:2]) * 60 + int(s[3:5])

def parse_osm(s):
    """Interpreta los formatos simples de opening_hours de OpenStreetMap. Devuelve 7 listas de [abre, cierra] en minutos."""
    s = s.strip()
    if s == '24/7': return [[[0, 1440]] for _ in range(7)]
    wk = [[] for _ in range(7)]
    for part in s.split(';'):
        part = part.strip()
        if not part: continue
        m = re.match(r'^((?:[A-Z][a-z](?:-[A-Z][a-z])?)(?:\s*,\s*[A-Z][a-z](?:-[A-Z][a-z])?)*)?\s*(.*)$', part)
        dspec, times = m.group(1), m.group(2)
        days = set(range(7)) if not dspec else set()
        if dspec:
            for d in re.split(r'\s*,\s*', dspec):
                if '-' in d:
                    a, b = DAYS.index(d[:2]), DAYS.index(d[3:5]); i = a
                    while True:
                        days.add(i)
                        if i == b: break
                        i = (i + 1) % 7
                else: days.add(DAYS.index(d))
        if times.lower() == 'off': continue
        iv = []
        for t in re.split(r'\s*,\s*', times):
            mm = re.match(r'^(\d\d:\d\d)-(\d\d:\d\d)$', t)
            if not mm: return None
            a, b = tm(mm.group(1)), tm(mm.group(2)); b = 1440 if b == 0 else b
            iv.append([a, b])
        for d in days: wk[d] = iv
    return wk if any(wk) else None

def W(lv=None, sa=None, do=None, dias=range(5)):
    wk = [[] for _ in range(7)]
    for d in dias: wk[d] = lv or []
    if sa is not None: wk[5] = sa
    if do is not None: wk[6] = do
    return wk
H = lambda a, b: [int(a * 60), int(b * 60)]
def ejemplo(rub, rnd):
    j = lambda x: x + rnd.choice([-0.5, 0, 0, 0.5])
    if rub in ('indumentaria', 'telas-venta', 'calzado', 'lenceria', 'accesorios-de-vestir', 'galeria-comercial', 'merceria', 'blanco'):
        a = j(8); return W([H(a, a + 9)], [H(a, 13.5)])                     # horario mayorista de Avellaneda
    if rub in ('kiosco', 'maxikiosco'): return W([H(7, 23)], [H(8, 23)], [H(9, 22)])
    if rub in ('supermercado', 'minimercado', 'autoservicio'): return W([H(8, 21.5)], [H(8, 21.5)], [H(9, 20)])
    if rub in ('pizzeria', 'empanadas', 'comidas-para-llevar', 'rotiseria', 'parrilla', 'restaurante'):
        wk = W([H(11.5, 15), H(19.5, 23.5)], [H(11.5, 15.5), H(19.5, 24)], [H(11.5, 16), H(19.5, 23.5)], dias=range(1, 5)); return wk
    if rub in ('cafe', 'bar', 'confiteria', 'cafe-vta-al-paso'): return W([H(7, 20)], [H(8, 14)], [], dias=range(5))
    if rub == 'farmacia-y-perfumeria': return W([H(8.5, 21)], [H(9, 21)], [H(10, 14)]) if rnd.random() > .15 else [[[0, 1440]] for _ in range(7)]
    if rub in ('panaderia', 'confiteria'): return W([H(7, 13), H(16, 20.5)], [H(7, 13.5), H(16, 20.5)], [H(7, 13.5)])
    if rub in ('verduleria', 'carniceria', 'granja', 'fiambreria-y-queseria', 'almacen', 'dietetica'): return W([H(8, 13.5), H(17, 20.5)], [H(8, 14)], [])
    if rub in ('peluqueria', 'barberia', 'manicuria-y-pedicuria', 'centro-de-estetica-corporal'): return W([H(10, 20)], [H(10, 20)], [], dias=range(1, 5))
    if rub == 'banco': return W([H(10, 15)])
    if rub == 'heladeria': return W([H(12, 23.5)], [H(12, 24)], [H(12, 24)], dias=range(7))
    return W([H(j(9), 19)], [H(9, 13)])

uniq, idx = [], {}
n_osm = 0
for c in D['com']:
    try: wk = parse_osm(c['hor']) if c.get('hor') else None
    except (ValueError, AttributeError): wk = None
    src = 'osm' if wk else 'ej'
    if wk: n_osm += 1
    else: wk = ejemplo(c['rub'], random.Random(int(hashlib.md5(c['id'].encode()).hexdigest()[:8], 16)))
    k = json.dumps(wk)
    if k not in idx: idx[k] = len(uniq); uniq.append(wk)
    c['h'] = idx[k]
    if src == 'osm': c['ho'] = 1
D['hs'] = uniq
json.dump(D, open('data_real.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('horarios de OSM', n_osm, 'de', sum(1 for c in D['com'] if c.get('hor')), '· esquemas distintos', len(uniq))
