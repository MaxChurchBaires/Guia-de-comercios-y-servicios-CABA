import json, random, math
random.seed(41)
D = json.load(open('data_real.json'))
Z = json.load(open('real/zona.json')); dc = Z['dict']
# Habilidades por puesto (las mismas opciones para el comercio que busca y para la persona que se anota)
HAB = {
 'Vendedora / vendedor': ['Atención al público', 'Manejo de caja', 'Venta por redes', 'Secundario completo'],
 'Vendedor mayorista': ['Venta mayorista', 'Excel', 'WhatsApp Business', 'Atención al público'],
 'Cajera / cajero': ['Manejo de caja', 'Posnet y QR', 'Atención al público'],
 'Repositor': ['Reposición', 'Control de stock', 'Secundario completo'],
 'Atención de kiosco': ['Manejo de caja', 'Atención al público'],
 'Administrativo de ventas': ['Facturación electrónica', 'Excel', 'Secundario completo'],
 'Costurera / overlockista': ['Overlock', 'Máquina recta', 'Collareta', 'Tejido de punto'],
 'Cortador textil': ['Tizada', 'Corte con cortadora vertical', 'Moldería'],
 'Empaque y depósito': ['Empaque', 'Control de stock', 'Carga y descarga'],
 'Chofer de reparto': ['Licencia profesional', 'Conocimiento de CABA', 'Vehículo propio'],
 'Moza / mozo': ['Atención de salón', 'Libreta sanitaria', 'Manejo de bandeja'],
 'Cocinera / cocinero': ['Cocina de minutas', 'Parrilla', 'Libreta sanitaria'],
 'Ayudante de cocina': ['Preparación', 'Libreta sanitaria', 'Limpieza de cocina'],
 'Pizzero': ['Horno pizzero', 'Masas', 'Libreta sanitaria'],
 'Panadero / facturero': ['Facturas', 'Pan', 'Turno madrugada'],
 'Carnicero': ['Despostada', 'Atención al público'],
 'Farmacéutica / farmacéutico': ['Título y matrícula', 'Dirección técnica', 'Atención al público'],
 'Auxiliar de farmacia': ['Curso de auxiliar de farmacia', 'Atención al público', 'Manejo de caja'],
 'Peluquera / peluquero': ['Corte', 'Color', 'Peinados'],
 'Community manager': ['Instagram', 'TikTok', 'Fotografía de producto'],
}
JOR = ['Jornada completa', 'Media jornada', 'Fines de semana']
NOM_F = ['Lucía','Natalia','Camila','Florencia','Agustina','Romina','Micaela','Brenda','Paola','Gisela','Yanina','Rocío','Daiana','Milagros','Valeria','Sofía','Andrea','Mariana','Belén','Jazmín']
NOM_M = ['Ramiro','Diego','Matías','Lucas','Brian','Nahuel','Ezequiel','Gonzalo','Leandro','Franco','Kevin','Walter','Sergio','Pablo','Javier','Tomás','Facundo','Hernán','Cristian','Joaquín']
INI = 'ABCDFGHLMNOPQRSTVZ'
# Zonas: puntos de la zona relevada (con su barrio) y centros aproximados de barrios cercanos
pts = [(dc[r[1]].title().replace('Gral.', 'General'), r[8], r[9]) for r in Z['R']]
LEJOS = [('Caballito', -34.618, -58.442), ('Parque Chacabuco', -34.636, -58.441), ('Villa Luro', -34.637, -58.503), ('Mataderos', -34.659, -58.502),
         ('Villa del Parque', -34.605, -58.490), ('Vélez Sarsfield', -34.633, -58.492), ('Liniers', -34.643, -58.520)]
q = lambda v: round(round(v / .002) * .002, 3)     # se guarda redondeado a ~200 m: zona aproximada, nunca la dirección
per = []
for n in range(160):
    fem = random.random() < .55
    if random.random() < .72: bar, la, ln = random.choice(pts)
    else: bar, la, ln = random.choice(LEJOS)
    la += random.uniform(-.003, .003); ln += random.uniform(-.003, .003)
    pu = random.sample(list(HAB), random.choice([1, 1, 2, 2, 3]))
    hab = sorted(set(h for p in pu for h in random.sample(HAB[p], random.randint(1, len(HAB[p])))))
    nom = random.choice(NOM_F if fem else NOM_M)
    per.append(dict(id=f'p{n}', nom=f'{nom} {random.choice(INI)}.', bar=bar, lat=q(la), lng=q(ln), pu=pu, hab=hab,
                    exp=random.choice([0, 1, 1, 2, 3, 4, 5, 6, 8, 10, 12]), jor=random.sample(JOR, random.choice([1, 1, 2, 3])),
                    wa=f'+54 9 11 0000-{n+500:04d}', mail=f'{nom.lower().translate(str.maketrans("áéíóú", "aeiou"))}{n}@example.com',
                    alta=random.choice([1, 3, 7, 12, 20, 35, 60, 90])))
D['per'] = per; D['hab'] = HAB
json.dump(D, open('data_real.json', 'w'), ensure_ascii=False, separators=(',', ':'))
import collections as co
print(len(per), co.Counter(p['bar'] for p in per).most_common(5))
