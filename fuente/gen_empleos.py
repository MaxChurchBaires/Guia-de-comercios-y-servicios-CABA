import json, random, math, re, collections as co
random.seed(23)
D = json.load(open('data_real.json'))
C = D['C']
dist = lambda a, b: math.hypot((a[0]-b[0])*111000, (a[1]-b[1])*91600)
# Ubicación por cuadra (calle y centena), no por local: el centro de los locales de esa cuadra
cuadras = co.defaultdict(list)
for c in D['com']:
    m = re.match(r'^(.*) (\d+)$', c['dir'])
    if m and c['z']: cuadras[(m.group(1), int(m.group(2)) // 100 * 100)].append((c['lat'], c['lng'], c['rub']))
def cuadra_para(rubs):
    op = [(k, v) for k, v in cuadras.items() if any(r in rubs for _, _, r in v)] or list(cuadras.items())
    (calle, h), v = random.choice(op)
    return f'{calle} al {h}', round(sum(p[0] for p in v) / len(v), 6), round(sum(p[1] for p in v) / len(v), 6)

VA = 1396067  # Vendedor A, CCT 130/75, liquidación de noviembre 2026 (bruto)
# puesto: (área, rubros donde suele estar, factor sobre Vendedor A jornada completa, requisitos, empresas)
P = {
 'Vendedora / vendedor': ('Comercio', ['indumentaria', 'calzado', 'lenceria'], 1.0, ['Experiencia en atención al público', 'Manejo de caja', 'Secundario completo'], ['Showroom', 'Moda', 'Tienda']),
 'Vendedor mayorista': ('Comercio', ['indumentaria', 'telas-venta'], 1.05, ['Experiencia en venta mayorista', 'Manejo de Excel y WhatsApp Business'], ['Mayorista', 'Textil']),
 'Cajera / cajero': ('Comercio', ['supermercado', 'minimercado', 'indumentaria'], 0.99, ['Experiencia en caja', 'Disponibilidad horaria'], ['Autoservicio', 'Supermercado', 'Outlet']),
 'Repositor': ('Comercio', ['supermercado', 'minimercado', 'almacen'], 0.97, ['Buena predisposición', 'Secundario completo'], ['Autoservicio', 'Supermercado']),
 'Atención de kiosco': ('Comercio', ['kiosco', 'maxikiosco'], 0.97, ['Responsabilidad', 'Manejo de caja'], ['Maxikiosco', 'Kiosco']),
 'Administrativo de ventas': ('Administración', ['indumentaria', 'telas-venta'], 1.07, ['Facturación electrónica', 'Excel intermedio'], ['Textil', 'Distribuidora']),
 'Costurera / overlockista': ('Taller textil', ['indumentaria'], 0.95, ['Manejo de overlock y recta', 'Experiencia en tejido de punto'], ['Confecciones', 'Taller']),
 'Cortador textil': ('Taller textil', ['indumentaria', 'telas-venta'], 1.05, ['Experiencia en tizada y corte', 'Manejo de cortadora vertical'], ['Confecciones', 'Taller']),
 'Empaque y depósito': ('Logística', ['indumentaria', 'telas-venta'], 0.96, ['Buena condición física', 'Orden'], ['Mayorista', 'Distribuidora']),
 'Chofer de reparto': ('Logística', ['indumentaria', 'supermercado'], 1.08, ['Licencia profesional', 'Conocimiento de CABA'], ['Distribuidora', 'Logística']),
 'Moza / mozo': ('Gastronomía', ['restaurante', 'cafe', 'bar'], 0.92, ['Experiencia en salón', 'Libreta sanitaria'], ['Café', 'Bar', 'Resto']),
 'Cocinera / cocinero': ('Gastronomía', ['restaurante', 'comidas-para-llevar', 'parrilla'], 1.08, ['Experiencia comprobable', 'Libreta sanitaria'], ['Resto', 'Cocina', 'Parrilla']),
 'Ayudante de cocina': ('Gastronomía', ['restaurante', 'comidas-para-llevar', 'pizzeria'], 0.9, ['Libreta sanitaria', 'Ganas de aprender'], ['Rotisería', 'Pizzería', 'Cocina']),
 'Pizzero': ('Gastronomía', ['pizzeria'], 1.0, ['Experiencia en horno a leña o pizzera'], ['Pizzería']),
 'Panadero / facturero': ('Alimentos', ['panaderia'], 1.02, ['Experiencia en facturas y pan', 'Disponibilidad de madrugada'], ['Panadería']),
 'Carnicero': ('Alimentos', ['carniceria'], 1.1, ['Experiencia en despostada', 'Atención al público'], ['Carnicería']),
 'Farmacéutica / farmacéutico': ('Salud', ['farmacia-y-perfumeria'], 1.9, ['Título de farmacéutico y matrícula', 'Experiencia en dirección técnica'], ['Farmacia']),
 'Auxiliar de farmacia': ('Salud', ['farmacia-y-perfumeria'], 1.0, ['Curso de auxiliar de farmacia', 'Atención al público'], ['Farmacia']),
 'Peluquera / peluquero': ('Belleza', ['peluqueria'], 0.95, ['Experiencia en corte y color'], ['Peluquería', 'Estudio']),
 'Community manager': ('Administración', ['indumentaria'], 0.8, ['Manejo de Instagram y TikTok', 'Fotografía de producto'], ['Moda', 'Showroom']),
}
CANT = {'Vendedora / vendedor': 7, 'Vendedor mayorista': 3, 'Cajera / cajero': 3, 'Repositor': 2, 'Atención de kiosco': 2, 'Administrativo de ventas': 2,
        'Costurera / overlockista': 3, 'Cortador textil': 1, 'Empaque y depósito': 3, 'Chofer de reparto': 1, 'Moza / mozo': 3, 'Cocinera / cocinero': 2,
        'Ayudante de cocina': 2, 'Pizzero': 1, 'Panadero / facturero': 1, 'Carnicero': 1, 'Farmacéutica / farmacéutico': 1, 'Auxiliar de farmacia': 2,
        'Peluquera / peluquero': 2, 'Community manager': 1}
JORN = [  # (nombre, días, horario, factor)
 ('Jornada completa', 'Lunes a viernes', '9 a 17', 1.0), ('Jornada completa', 'Lunes a sábado', '8 a 16, sábados 8 a 13', 1.0),
 ('Jornada completa', 'Lunes a sábado', '10 a 18', 1.0), ('Media jornada', 'Lunes a viernes', '9 a 13', .5), ('Media jornada', 'Lunes a viernes', '14 a 18', .5),
 ('Media jornada', 'Lunes a sábado', '16 a 20', .5), ('Fines de semana', 'Sábados y domingos', '10 a 20', .45), ('Jornada completa', 'Martes a domingo', '18 a 2', 1.0),
]
JG = {'Gastronomía': [7, 6, 5], 'Alimentos': [1, 2], 'Taller textil': [0, 1], 'Salud': [2, 0, 5]}
SUF = ['Aurora', 'del Sur', 'Nazca', 'Flores', 'Lía', 'Central', 'Norte', 'Luna', 'Vera', 'Plaza', 'Martina', 'Kiara', 'Alba', 'Nova', 'Delta', 'Miel', 'Brisa', 'Avenida']
BEN = ['Descuento en compras', 'Comida en el lugar', 'Bono por presentismo', 'Capacitación paga', 'Obra social', 'Cerca del Sarmiento y del subte A']
emp = []; n = 0
for p, k in CANT.items():
    area, rubs, f, req, pre = P[p]
    for _ in range(k):
        jo = JORN[random.choice(JG.get(area, [0, 1, 2, 3, 4, 6]))]
        bruto = VA * f * jo[3]
        lo = int(round(bruto * random.uniform(.98, 1.03) / 10000) * 10000); hi = int(round(lo * random.uniform(1.04, 1.15) / 10000) * 10000)
        dirb, la, ln = cuadra_para(rubs)
        e = dict(id=f'e{n}', pu=p, area=area, emp=f'{random.choice(pre)} {random.choice(SUF)}', dir=dirb, lat=la, lng=ln,
                 jor=jo[0], dias=jo[1], hor=jo[2], lo=lo, hi=hi, conv='CCT 130/75 Comercio' if area in ('Comercio', 'Administración', 'Logística') else None,
                 req=random.sample(req, min(len(req), 2)), ben=random.sample(BEN, random.randint(1, 2)),
                 dias_pub=random.choice([0, 1, 1, 2, 3, 4, 6, 8, 12, 15, 21]), vac=random.choice([1, 1, 1, 2, 3]),
                 wa=f'+54 9 11 0000-{n+300:04d}', mail=f'empleos{n+1}@example.com')
        emp.append(e); n += 1
D['emp'] = emp
json.dump(D, open('data_real.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(emp), 'avisos', min(e['lo'] for e in emp), max(e['hi'] for e in emp), co.Counter(e['jor'] for e in emp))
