import json, random, math
random.seed(11)
D = json.load(open('data_real.json'))
C = D['C']
dist = lambda a, b: math.hypot((a[0]-b[0])*111000, (a[1]-b[1])*91600)
# puntos reales de calles de la zona para ubicar los que tienen local
import re
pts = [c for c in D['com'] if c['z'] and dist((c['lat'], c['lng']), C) < 900 and not c['dir'].startswith('Av.') and re.match(r'^.* \d+$', c['dir'])]

OF = {  # oficio: (servicios, precio de referencia, % con local, nombre de local)
 'Electricista': (['Instalaciones eléctricas', 'Cambio de tablero', 'Cortocircuitos', 'Colocación de luminarias'], 'Visita desde $25.000', .1, 'Electricidad'),
 'Gasista matriculado': (['Pérdidas de gas', 'Instalación de cocinas y calefones', 'Planos y habilitación Metrogas', 'Prueba de hermeticidad'], 'Visita desde $30.000', .1, 'Gas'),
 'Plomero': (['Destapaciones', 'Pérdidas de agua', 'Cambio de cueritos y canillas', 'Instalación de termotanques'], 'Visita desde $22.000', .1, 'Sanitarios'),
 'Pintor': (['Pintura de interiores', 'Frentes y fachadas', 'Impermeabilización', 'Empapelado'], 'Presupuesto sin cargo', 0, ''),
 'Albañil': (['Reformas', 'Revoques', 'Colocación de cerámicos', 'Arreglos de humedad'], 'Presupuesto sin cargo', 0, ''),
 'Cerrajero': (['Apertura de puertas', 'Cambio de cerraduras', 'Copias de llaves', 'Cerraduras de seguridad'], 'Apertura desde $35.000', .5, 'Cerrajería'),
 'Técnico de aire acondicionado': (['Instalación de split', 'Carga de gas', 'Mantenimiento y limpieza'], 'Instalación desde $120.000', .15, 'Climatización'),
 'Mecánico': (['Service y cambio de aceite', 'Frenos', 'Tren delantero', 'Diagnóstico computarizado'], 'Service desde $60.000', .9, 'Taller'),
 'Peluquera': (['Corte', 'Color y mechas', 'Alisado', 'Peinados para eventos'], 'Corte desde $12.000', .6, 'Peluquería'),
 'Barbero': (['Corte', 'Barba', 'Diseños'], 'Corte desde $10.000', .7, 'Barbería'),
 'Manicura': (['Esmaltado semipermanente', 'Uñas esculpidas', 'Kapping', 'Pedicuría'], 'Semipermanente desde $14.000', .4, 'Nails'),
 'Costurera y modista': (['Arreglos de ropa', 'Ruedos y dobladillos', 'Confección a medida', 'Cambio de cierres'], 'Ruedo desde $6.000', .5, 'Arreglos'),
 'Técnico en celulares y PC': (['Cambio de pantalla', 'Cambio de batería', 'Formateo e instalación', 'Recuperación de datos'], 'Diagnóstico sin cargo', .6, 'Servicio técnico'),
 'Fletes y mudanzas': (['Fletes', 'Mudanzas', 'Retiro de mercadería mayorista'], 'Flete desde $35.000', 0, ''),
}
NOM_F = ['María','Laura','Carla','Sofía','Valeria','Romina','Natalia','Gisela','Paola','Lucía','Mariela','Silvia','Daniela','Andrea','Florencia']
NOM_M = ['Jorge','Martín','Diego','Sergio','Pablo','Walter','Hernán','Gustavo','Claudio','Matías','Rubén','Luis','Fernando','Ezequiel','Ramiro','Néstor']
APE = ['Gómez','Fernández','Rodríguez','López','Martínez','Pérez','Sosa','Romero','Álvarez','Torres','Acosta','Benítez','Medina','Herrera','Ruiz','Ríos','Molina','Castro','Ortiz','Vera','Núñez','Cabrera','Quiroga','Ledesma','Paz']
FEM = {'Peluquera', 'Manicura', 'Costurera y modista'}
BARRIOS = ['Flores', 'Floresta', 'Caballito', 'Parque Chacabuco', 'Villa Santa Rita', 'Vélez Sarsfield', 'Villa Luro', 'Monte Castro', 'Villa General Mitre', 'Villa del Parque']
HOR = ['Lun a vie 8 a 18', 'Lun a sáb 9 a 20', 'Todos los días, urgencias 24 h', 'Lun a sáb 10 a 19, con turno', 'Mar a sáb 10 a 20']
CANT = {'Electricista': 6, 'Gasista matriculado': 5, 'Plomero': 5, 'Pintor': 5, 'Albañil': 3, 'Cerrajero': 4, 'Técnico de aire acondicionado': 3,
        'Mecánico': 5, 'Peluquera': 6, 'Barbero': 4, 'Manicura': 5, 'Costurera y modista': 5, 'Técnico en celulares y PC': 4, 'Fletes y mudanzas': 3}
ser = []; n = 0
for of, k in CANT.items():
    servs, precio, plocal, pref = OF[of]
    for _ in range(k):
        fem = of in FEM or random.random() < .15
        nom, ape = random.choice(NOM_F if fem else NOM_M), random.choice(APE)
        user = f"{nom}.{ape}".lower().translate(str.maketrans('áéíóúñ', 'aeiouñ')).replace('ñ', 'n')
        s = dict(id=f's{n}', nom=f'{nom} {ape}', of=of, sv=random.sample(servs, min(len(servs), random.randint(2, 4))), pr=precio,
                 wa=f'+54 9 11 0000-{n+100:04d}', mail=f'{user}@example.com', hor=random.choice(HOR if of in ('Electricista','Gasista matriculado','Plomero','Cerrajero') else HOR[:2] + HOR[3:]),
                 exp=random.choice([3, 5, 8, 10, 12, 15, 20, 25]), dom=True, muestra=1)
        cal = round(min(5, max(2.6, random.triangular(2.8, 5.0, 4.7))), 1)
        sub = lambda: round(min(5, max(1, cal + random.uniform(-.5, .4))), 1)
        s['cal'] = dict(p=cal, n=random.choice([3, 5, 8, 12, 17, 24, 31, 46, 63, 88, 120]), q=sub(), t=sub(), c=sub())
        if of == 'Gasista matriculado': s['mat'] = f'Matrícula de ejemplo N.º {random.randint(10000, 99999)}'
        if of == 'Electricista' and random.random() < .5: s['mat'] = f'Matrícula de ejemplo N.º {random.randint(1000, 9999)}'
        if random.random() < plocal:
            c = random.choice(pts); calle, num = c['dir'].rsplit(' ', 1)
            num = max(2, int(num) + random.choice([-8, -6, -4, 4, 6, 8]))
            s.update(local=f'{pref} {ape}', dir=f'{calle} {num}', lat=round(c['lat'] + random.uniform(-.00005, .00005), 6), lng=round(c['lng'] + random.uniform(-.00005, .00005), 6))
            s['dom'] = of in ('Cerrajero', 'Técnico en celulares y PC', 'Peluquera', 'Manicura') and random.random() < .5
        # zona que cubre a domicilio: centro y radio (para los que no tienen local, o además del local)
        if s['dom']:
            b = (C[0] + random.uniform(-.012, .012), C[1] + random.uniform(-.014, .014))
            s['cob'] = dict(lat=round(b[0], 5), lng=round(b[1], 5), r=random.choice([2000, 3000, 4000, 6000]))
            s['bar'] = random.sample(BARRIOS[:6], random.randint(2, 4))
            if 'Flores' not in s['bar']: s['bar'][0] = 'Flores'
        ser.append(s); n += 1
D['ser'] = ser
json.dump(D, open('data_real.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(ser), sum('dir' in s for s in ser), 'con local', sum(s['dom'] for s in ser), 'a domicilio')
