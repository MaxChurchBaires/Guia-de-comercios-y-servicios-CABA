{
const D = __DATA__;
const FAM = {'Moda':'#6176c4','Gastronomía':'#f08c00','Alimentos':'#2b8a3e','Barrio':'#9c36b5','Salud':'#1c7ed6','Hogar':'#8d6e63','Servicios':'#495057','Otros':'#adb5bd'};
const BARRIAL = Object.keys(D.rub).filter(k => D.rub[k].r > 0).sort((a, b) => D.rub[a].n.localeCompare(D.rub[b].n, 'es'));
const CNT = {}; D.com.forEach(c => { if (c.z) CNT[c.rub] = (CNT[c.rub] || 0) + 1; });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('es-AR');
const money = n => '$' + fmt(n);
const dist = (a, b) => { const dy = (a.lat - b.lat) * 111000, dx = (a.lng - b.lng) * 91600; return Math.hypot(dx, dy); };
const col = c => FAM[D.rub[c.rub].f];
const gmaps = (dir, nom) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((nom ? nom + ', ' : '') + dir + ', CABA');
const titulo = c => c.nom || D.rub[c.rub].n;
// ---- Horarios: hora actual de Buenos Aires, estado abierto/cerrado y semana resumida ----
const DN = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'], DL = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
function ahoraBA() {
  const p = {}; new Intl.DateTimeFormat('en-US', {timeZone: 'America/Argentina/Buenos_Aires', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date()).forEach(x => p[x.type] = x.value);
  return {d: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + +p.minute};
}
const hm = m => m >= 1440 ? '24:00' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
function estado(c, now) {
  const wk = D.hs[c.h]; if (!wk) return null;
  now = now || ahoraBA();
  const iv = wk[now.d].find(([a, b]) => a <= now.m && now.m < b);
  if (iv) {
    if (wk.every(d => d.length === 1 && d[0][0] === 0 && d[0][1] === 1440)) return {ab: true, t: 'Abierto las 24 horas'};
    return {ab: true, t: `Abierto · cierra ${hm(iv[1])}`};
  }
  for (let k = 0; k < 8; k++) {
    const d = (now.d + k) % 7, nx = wk[d].filter(([a]) => k > 0 || a > now.m).sort((x, y) => x[0] - y[0])[0];
    if (nx) return {ab: false, t: `Cerrado · abre ${k === 0 ? 'hoy' : k === 1 ? 'mañana' : DN[d]} ${hm(nx[0])}`};
  }
  return {ab: false, t: 'Cerrado'};
}
function semana(c) {
  const wk = D.hs[c.h]; if (!wk) return '';
  const f = d => wk[d].length ? wk[d].map(([a, b]) => `${hm(a)} a ${hm(b)}`).join(' y ') : 'cerrado';
  const out = []; let i = 0;
  while (i < 7) { let k = i; while (k + 1 < 7 && f(k + 1) === f(i)) k++; out.push(`${DL[i]}${k > i ? (k === i + 1 ? ' y ' : ' a ') + DL[k].toLowerCase() : ''}: ${f(i)}`); i = k + 1; }
  return out.join(' · ');
}
const chipEst = c => { const e = estado(c); return e ? `<span class="est ${e.ab ? 'ab' : 'ce'}">${esc(e.t)}</span>` : ''; };
const abiertoOk = c => !S.abierto || (estado(c) || {}).ab;
// Plus Code corto respecto del centro de la Ciudad (los 4 primeros caracteres son 48Q3 en toda la zona)
const pcCorto = pc => pc && pc.startsWith('48Q3') ? pc.slice(4) + ' Buenos Aires' : pc;
const gPc = pc => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(pc);
const pcHtml = x => x.pc ? `<div style="margin-top:4px">Plus Code: <b>${esc(pcCorto(x.pc))}</b> <span style="color:#55607a;font-size:12px">(${esc(x.pc)})</span></div>` : '';
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const stem = w => w.length > 3 ? w.replace(/(es|s)$/, '') : w;
const mDist = d => d >= 1000 ? (Math.round(d / 100) / 10).toString().replace('.', ',') + ' km' : Math.round(d) + ' m';

const map = L.map('map', {preferCanvas: true}).setView(D.C, 16);
// Argenmap (IGN): gratuito, sin clave y funciona también desde un archivo local
L.tileLayer('https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/capabaseargenmap@EPSG%3A3857@png/{z}/{x}/{y}.png', {tms: true, maxZoom: 19, attribution: 'Argenmap · IGN'}).addTo(map);
// Calles trazadas con las direcciones ubicadas por USIG
const grid = L.layerGroup().addTo(map);
const AVS = /^Av\. (Avellaneda|Nazca|Gaona|Rivadavia|Directorio|Juan Bautista Alberdi|San Pedrito|Carabobo|Boyaca|Alvarez Jonte|Juan B\. Justo)/;
const done = new Set();
D.calles.forEach(([n, pts]) => {
  const av = /^Av\./.test(n);
  L.polyline(pts, {color: av ? '#0b1f4b' : '#8a94ad', weight: av ? 3 : 1.2, opacity: av ? .3 : .3, interactive: false}).addTo(grid);
  if (AVS.test(n) && !done.has(n) && pts.length > 3) { done.add(n); const p = pts.at(Math.floor(pts.length / 2)); L.marker(p, {icon: L.divIcon({className: 'lbl', html: esc(n), iconSize: null}), interactive: false}).addTo(grid); }
});
L.circle(D.C, {radius: D.zona, color: '#0b1f4b', weight: 1, dashArray: '2 6', fill: false, interactive: false}).addTo(grid);

const legend = L.control({position: 'bottomright'});
legend.onAdd = () => { const d = L.DomUtil.create('div', 'legend'); d.innerHTML = Object.entries(FAM).map(([k, v]) => `<div><span class="dot" style="background:${v}"></span> ${esc(k)}</div>`).join('') + '<div><span class="dot" style="background:#0d7c66"></span> Servicio personal</div><div><span class="dot" style="background:#c2410c"></span> Búsqueda laboral</div><div><span class="dot" style="background:#fff;border:2px solid #0b1f4b"></span> Local vacío</div><div><span class="dot" style="background:#e0115f"></span> Oportunidad</div>'; return d; };
legend.addTo(map);
$('mleg').innerHTML = 'Colores: ' + Object.entries(FAM).map(([k, v]) => `<span class="dot" style="background:${v}"></span> ${esc(k)}`).join(' · ') + ' · <span class="dot" style="background:#fff;border:2px solid #0b1f4b"></span> local vacío · <span class="dot" style="background:#e0115f"></span> oportunidad';

const PO = () => ({maxWidth: Math.min(340, map.getSize().x - 60), minWidth: Math.min(240, map.getSize().x - 80), maxHeight: Math.max(200, map.getSize().y - 70), autoPanPadding: [14, 14], keepInView: true});
const layer = L.layerGroup().addTo(map), pointLayer = L.layerGroup().addTo(map);
const S = {abierto: false, tab: 'com', pt: null, ptTxt: '', radio: 500, rub: '', cont: false, q: '', prod: '', talle: '', sq: '', sof: '', smod: '', smin: 0, sord: 'cal', eq: '', ear: '', ejor: '', esal: 0, eord: 'rec', esub: 'av', pord: 'dist', soloReal: false, m2: 0, op: '', orub: 'fiambreria-y-queseria', oradio: 500};
try { Object.assign(S, JSON.parse(localStorage.getItem('mcba3') || '{}')); } catch (e) {}
let MIS = {}; try { MIS = JSON.parse(localStorage.getItem('mcba-cal') || '{}'); } catch (e) {}
const saveMis = () => { try { localStorage.setItem('mcba-cal', JSON.stringify(MIS)); } catch (e) {} };
// promedio con la calificación propia sumada como una opinión más
const calOf = s => { const m = MIS[s.id]; return m ? {p: Math.round((s.cal.p * s.cal.n + m) / (s.cal.n + 1) * 10) / 10, n: s.cal.n + 1, mia: m} : {p: s.cal.p, n: s.cal.n, mia: 0}; };
const estrellas = (p, sz) => `<span class="stars" style="font-size:${sz || 16}px" aria-label="${String(p).replace('.', ',')} de 5 estrellas"><span class="st-off">★★★★★</span><span class="st-on" style="width:${p / 5 * 100}%">★★★★★</span></span>`;
const save = () => { try { localStorage.setItem('mcba3', JSON.stringify(S)); } catch (e) {} };
const inRad = x => !S.pt || !S.radio || dist(S.pt, x) <= S.radio;

// ---- Punto central ----
function drawPoint() {
  pointLayer.clearLayers();
  if (!S.pt) return;
  const ll = [S.pt.lat, S.pt.lng];
  if (S.radio) L.circle(ll, {radius: S.radio, color: '#e0115f', weight: 2, fillOpacity: .05, dashArray: '6 6', interactive: false}).addTo(pointLayer);
  L.circleMarker(ll, {radius: 7, color: '#fff', weight: 2, fillColor: '#e0115f', fillOpacity: 1}).bindTooltip(S.ptTxt || 'Punto central').addTo(pointLayer);
}
function frame() {
  if (!S.pt) return;
  // con radio: el círculo más un 25% de margen; sin límite: unas 20 cuadras a la redonda (≈ 2.600 m)
  const size = S.radio ? S.radio * 2 * 1.25 : 2600;
  map.fitBounds(L.latLng(S.pt.lat, S.pt.lng).toBounds(size), {padding: [8, 8]});
}
function setPoint(ll, txt, center) {
  S.pt = {lat: ll[0], lng: ll[1]}; S.ptTxt = txt; save();
  drawPoint(); if (center) frame(); render();
}
const CN = {}; D.calles.forEach(([n, pts]) => { (CN[norm(n)] = CN[norm(n)] || []).push(pts); });
const NUMS = {}; D.com.concat(D.vac).forEach(x => { const m = /^(.*?) (\d+)$/.exec(x.dir); if (m) (NUMS[norm(m[1])] = NUMS[norm(m[1])] || []).push([+m[2], x.lat, x.lng]); });
function localGeo(txt) {
  // Sin servicios externos: ubica la altura con las direcciones del relevamiento de la zona
  const m = /^(.*?)[\s,]+(\d{1,5})\b/.exec(norm(txt).replace(/^(avenida|av\.?)\s+/, ''));
  if (!m) return null;
  const q = m[1].replace(/\./g, '').trim(), n = +m[2];
  const k = Object.keys(NUMS).filter(s => s.replace(/\./g, '').includes(q)).sort((a, b) => NUMS[b].length - NUMS[a].length)[0];
  if (!k) return null;
  const ps = NUMS[k].slice().sort((a, b) => Math.abs(a[0] - n) - Math.abs(b[0] - n));
  if (Math.abs(ps[0][0] - n) > 300) return null;
  const a = ps[0], b = ps.find(p => Math.sign(p[0] - n) !== Math.sign(a[0] - n) && p[0] !== a[0]);
  let ll = [a[1], a[2]];
  if (b && Math.abs(b[0] - a[0]) < 400) { const t = (n - a[0]) / (b[0] - a[0]); ll = [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  const nombre = k.replace(/\b\w/g, c => c.toUpperCase());
  return {ll, txt: `${nombre} ${n}`};
}
async function usigGeo(txt) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch('https://servicios.usig.buenosaires.gob.ar/normalizar/?direccion=' + encodeURIComponent(txt + ', caba') + '&geocodificar=TRUE&srid=4326&maxOptions=1', {signal: ctl.signal});
    const j = await r.json(); const d = (j.direccionesNormalizadas || [])[0];
    if (!d || !d.coordenadas) return null;
    const x = +d.coordenadas.x, y = +d.coordenadas.y;
    return isFinite(x) && isFinite(y) ? {ll: [y, x], txt: d.direccion} : null;
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
async function geocode() {
  const txt = $('pDir').value.trim(); if (!txt) return;
  $('pMsg').textContent = 'Buscando la dirección…';
  // primero el normalizador de la Ciudad (funciona abriendo el archivo en un navegador); si no responde, el esquema del piloto
  const g = await usigGeo(txt) || localGeo(txt);
  if (!g) { $('pMsg').textContent = 'No encontré esa dirección. En esta versión se ubican calles con comercios a menos de 1 km de Avellaneda y Nazca; abriendo el archivo en un navegador se usa el normalizador de la Ciudad (USIG) para cualquier dirección.'; return; }
  const lejos = dist({lat: g.ll[0], lng: g.ll[1]}, {lat: D.C[0], lng: D.C[1]}) > D.zona + 200;
  $('pMsg').textContent = `Punto central: ${g.txt}.` + (lejos ? ' Está fuera de la zona del piloto: todavía no hay datos ahí.' : '');
  setPoint(g.ll, g.txt, true);
}

// ---- Fichas ----
function popCom(c, hit) {
  const r = D.rub[c.rub];
  const web = c.web ? `<a href="${esc(/^http/.test(c.web) ? c.web : 'https://' + c.web)}" target="_blank" rel="noopener">Sitio web</a>` : '';
  const ig = c.ig ? `<a href="${esc(/^http/.test(c.ig) ? c.ig : 'https://instagram.com/' + c.ig.replace('@', ''))}" target="_blank" rel="noopener">Instagram</a>` : '';
  return `<div class="pp"><h3>${esc(titulo(c))}</h3>${c.nom || c.gal ? `<div style="color:${col(c)};font-weight:600">${c.nom ? esc(r.n) : ''}${c.nom && c.gal ? ' · ' : ''}${c.gal ? 'en galería' : ''}</div>` : ''}
  <div>${esc(c.dir)}</div>
  <div>${chipEst(c)}</div><div style="font-size:12.5px">${esc(semana(c))} <span style="color:#55607a">(${c.ho ? 'horario de OpenStreetMap' : 'horario de ejemplo'})</span></div>
  ${c.tl ? `<div>Talles: <b>${esc(tTxt(c.tl))}</b> <span style="color:#55607a;font-size:12px">(de ejemplo)</span></div>` : ''}
  ${c.tel ? `<div>Tel.: ${esc(c.tel)}</div>` : ''}${c.mail ? `<div>${esc(c.mail)}</div>` : ''}
  ${hit && hit.length ? `<div style="margin-top:6px">${hit.map(o => `${esc(o[0])}: <b>${money(o[1])} a ${money(o[2])}</b>`).join('<br>')}<div style="color:#55607a;font-size:12px">Rango de referencia estimado para el rubro, no del local</div></div>` : ''}
  <div style="margin-top:4px;color:#55607a;font-size:12px">Fuente: Relevamiento de Usos del Suelo 2022-2024${c.nom ? ' y OpenStreetMap' : ''}</div>
  ${pcHtml(c)}
  ${web}${ig}<a href="${gPc(c.pc)}" target="_blank" rel="noopener">Abrir el punto en Google Maps</a><a href="${gmaps(c.dir, c.nom)}" target="_blank" rel="noopener">Buscar la dirección</a></div>`;
}
function popVac(v, extra = '') {
  return `<div class="pp"><h3>Local vacío · ${esc(v.dir)}</h3>
  <div>${v.m2 ? esc(v.m2) + ' m² · ' : ''}${v.real ? esc(v.op) : ''}${v.precio ? ' · ' + esc(v.precio) : ''}</div><div>${esc(v.carac)}</div>${extra}
  ${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">Ver aviso en ${esc(v.portal)}</a>` : '<div style="color:#55607a;font-size:12px;margin-top:4px">Inactivo en el Relevamiento de Usos del Suelo 2022-2024; sin aviso publicado</div>'}
  ${pcHtml(v)}<a href="${v.pc ? gPc(v.pc) : gmaps(v.dir)}" target="_blank" rel="noopener">Abrir el punto en Google Maps</a></div>`;
}
const mCom = (c, hit, big) => L.circleMarker([c.lat, c.lng], {radius: big ? 6 : 4, color: '#fff', weight: 1, fillColor: col(c), fillOpacity: .95}).bindPopup(popCom(c, hit), PO());
const mVac = (v, hot, extra) => L.circleMarker([v.lat, v.lng], {radius: hot ? 8 : (v.real ? 8 : 5), color: hot ? '#fff' : (v.real ? '#e0115f' : '#0b1f4b'), weight: 2, fillColor: hot ? '#e0115f' : '#fff', fillOpacity: 1}).bindPopup(popVac(v, extra), PO());
const dTxt = x => S.pt ? `<span class="d">${mDist(dist(S.pt, x))}</span>` : '';

function nearest(v, rub) { let d = Infinity, best = null; for (const c of D.com) if (c.rub === rub) { const x = dist(v, c); if (x < d) { d = x; best = c; } } return {d, best}; }
function opps(rub, radio, vacs) {
  const CC = {lat: D.C[0], lng: D.C[1]};
  return vacs.filter(v => dist(v, CC) <= D.zona + 150 - radio).map(v => {
    const {d, best} = nearest(v, rub);
    const comp = D.com.filter(c => c.rub === rub && dist(v, c) <= radio * 2).length;
    const score = Math.max(0, Math.min(100, Math.round(Math.min(d, radio * 2) / (radio * 2) * 60 + (/^Av\./.test(v.dir) ? 20 : 10) - comp * 6 + 20)));
    return {v, d, best, comp, score, ok: d > radio};
  }).sort((a, b) => b.score - a.score);
}

// Productos típicos por rubro (catálogo de referencia)
// Talles argentinos: letras, pantalón/jean (numeración argentina) y calzado (numeración argentina)
const LET = ['XS','S','M','L','XL','XXL','3XL','4XL','5XL','6XL'];
const tTxt = tl => !tl ? '' : [tl.l ? `${LET.at(tl.l[0])} a ${LET.at(tl.l[1])}` : '', tl.j ? `jean ${tl.j[0]} a ${tl.j[1]}` : '', tl.c ? `calzado ${tl.c[0]} a ${tl.c[1]}` : ''].filter(Boolean).join(' · ');
function tOk(c) {
  if (!S.talle) return true;
  const [k, v] = S.talle.split(':'); const n = +v, r = c.tl && c.tl[k];
  return !!r && r[0] <= n && n <= r[1];
}
const talleNom = t => { const [k, v] = t.split(':'); return k === 'l' ? `talle ${LET.at(+v)}` : k === 'j' ? `jean talle ${v}` : `número ${v}`; };
const PRODS = [...new Set(Object.values(D.rub).flatMap(r => r.p.map(o => o[0])))].sort((a, b) => a.localeCompare(b, 'es'));
function matchProd(q) {
  const ws = norm(q).split(/\s+/).filter(Boolean).map(stem);
  if (!ws.length) return [];
  const hitRub = {};
  for (const [k, r] of Object.entries(D.rub)) { const h = r.p.filter(o => { const t = norm(o[0]) + ' ' + norm(r.n); return ws.every(w => t.includes(w)); }); if (h.length) hitRub[k] = h; }
  return D.com.filter(c => hitRub[c.rub]).map(c => ({c, hit: hitRub[c.rub]}));
}
const famOpts = sel => Object.keys(FAM).map(f => { const ks = Object.keys(D.rub).filter(k => D.rub[k].f === f && CNT[k]).sort((a, b) => CNT[b] - CNT[a]); return ks.length ? `<optgroup label="${esc(f)}">${ks.map(k => `<option value="${k}">${esc(D.rub[k].n)} (${CNT[k]})</option>`).join('')}</optgroup>` : ''; }).join('');

// ---------- Empleos: datos guardados solo en este navegador (demostración) ----------
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
const JORS = ['Jornada completa', 'Media jornada', 'Fines de semana'];
let MIP = LS('mcba-mi-perfil');                       // perfil de la persona que se anotó en este navegador
let MISEMP = LS('mcba-mis-busquedas') || [];          // búsquedas publicadas por el comercio en este navegador
let LOGC = LS('mcba-registro-consultas') || [];       // registro de consultas a la base de personas
let SES = null, PEND = null, VER = null;              // sesión del comercio, código pendiente, búsqueda abierta
const FP = {pu: '', hab: [], exp: 0, jor: 'Jornada completa', dias: 'Lunes a sábado', hor: '9 a 17', lo: 1400000, hi: 1500000, dir: '', km: 3};
const FR = {nom: '', ape: '', wa: '', mail: '', dir: '', pu: [], hab: [], exp: 0, jor: [], ok: false};
const personas = () => D.per.concat(MIP && !MIP.pausa ? [MIP] : []);
const kmTxt = d => '~' + (d < 1000 ? Math.max(100, Math.round(d / 100) * 100) + ' m' : (Math.round(d / 100) / 10).toString().replace('.', ',') + ' km');
const waLink = (num, txt) => 'https://wa.me/' + num.replace(/\D/g, '') + (txt ? '?text=' + encodeURIComponent(txt) : '');
const opts = (arr, sel) => arr.map(v => `<option${v === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');
const subnav = () => `<div class="subnav" role="tablist">${[['av', 'Avisos'], ['pub', 'Soy comercio: publicar'], ['reg', 'Busco trabajo: anotarme']].map(([k, t]) => `<button type="button" data-sub="${k}" class="${S.esub === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;

function candidatos(b) {
  const req = b.hab || [];
  return personas().filter(p => p.pu.includes(b.pu) && p.jor.includes(b.jor) && p.exp >= b.exp)
    .map(p => ({p, d: dist(b, p), ok: req.filter(h => p.hab.includes(h))}))
    .filter(x => x.d <= b.km * 1000)
    .sort((a, b2) => b2.ok.length - a.ok.length || a.d - b2.d);
}

function renderPub(list, info) {
  if (!SES) {
    info.textContent = 'Solo los comercios registrados pueden publicar búsquedas y ver a las personas que se anotaron. Demostración: no uses una contraseña real.';
    list.innerHTML = PEND ? `<form class="frm" id="f2fa"><h3>Verificación en dos pasos</h3>
      <p class="m">Enviamos un código de 6 dígitos por SMS al teléfono del comercio terminado en 0123.</p>
      <p class="demo">Demostración: el código es <b>${PEND.code}</b></p>
      <label>Código<input id="c2fa" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>
      <p class="err" id="e2fa" role="alert"></p><button class="btn">Verificar e ingresar</button> <button type="button" class="btn alt" id="back2fa">Volver</button></form>`
      : `<form class="frm" id="flog"><h3>Ingreso de comercios</h3>
      <label>Usuario (email del comercio)<input id="lu" type="email" autocomplete="username" required></label>
      <label>Contraseña<input id="lp" type="password" autocomplete="current-password" required></label>
      <p class="demo">Cuenta de demostración: <b>demo@comercio.example.com</b> · contraseña <b>demo1234</b></p>
      <p class="err" id="elog" role="alert"></p><button class="btn">Continuar</button>
      <p class="m">¿No tenés cuenta? El alta se hace con CUIT y validación de la habilitación del local (fase 1).</p></form>`;
    if ($('flog')) $('flog').onsubmit = e => { e.preventDefault(); if ($('lu').value.trim().toLowerCase() === 'demo@comercio.example.com' && $('lp').value === 'demo1234') { PEND = {code: String(Math.floor(100000 + Math.random() * 900000))}; render(); } else $('elog').textContent = 'Usuario o contraseña incorrectos.'; };
    if ($('f2fa')) { $('f2fa').onsubmit = e => { e.preventDefault(); if ($('c2fa').value.trim() === PEND.code) { SES = {com: 'Showroom Demo', user: 'demo@comercio.example.com'}; PEND = null; render(); } else $('e2fa').textContent = 'El código no coincide.'; }; $('back2fa').onclick = () => { PEND = null; render(); }; }
    return;
  }
  const head = `<div class="sesion"><span>Sesión iniciada: <b>${esc(SES.com)}</b> · verificada en dos pasos</span><button type="button" class="btn alt" id="logout">Cerrar sesión</button></div>`;
  if (VER) {
    const b = VER, cs = candidatos(b);
    L.circleMarker([b.lat, b.lng], {radius: 10, color: '#fff', weight: 3, fillColor: '#c2410c', fillOpacity: 1}).bindTooltip('Tu comercio').addTo(layer);
    L.circle([b.lat, b.lng], {radius: b.km * 1000, color: '#c2410c', weight: 1.5, dashArray: '6 6', fillOpacity: .03, interactive: false}).addTo(layer);
    cs.forEach(x => L.circle([x.p.lat, x.p.lng], {radius: 180, color: '#0b1f4b', weight: 1, fillColor: '#3e5287', fillOpacity: .25}).bindTooltip(`${x.p.nom} · zona aproximada`).addTo(layer));
    map.fitBounds(L.latLng(b.lat, b.lng).toBounds(b.km * 2000 * 1.15));
    info.textContent = `${cs.length} ${cs.length === 1 ? 'persona cumple' : 'personas cumplen'} con el puesto, la jornada y la experiencia, y ${cs.length === 1 ? 'vive' : 'viven'} a menos de ${b.km} km. Ordenadas por requisitos cumplidos y cercanía. Personas de ejemplo.`;
    list.innerHTML = head + `<div class="frm"><h3>${esc(b.pu)} · ${esc(b.jor)}</h3><p class="m">${esc(b.dias)}, ${esc(b.hor)} · ${money(b.lo)} a ${money(b.hi)} · ${esc(b.dir)}</p>
      <p class="m">Requisitos: ${b.hab.length ? esc(b.hab.join(', ')) : 'ninguno marcado'} · experiencia mínima ${b.exp} ${b.exp === 1 ? 'año' : 'años'}</p>
      <p class="demo">Esta consulta quedó registrada (${esc(new Date().toLocaleString('es-AR'))}). Solo ves nombre, inicial del apellido, zona aproximada y contacto.</p>
      <button type="button" class="btn alt" id="volverPub">Volver a mis búsquedas</button></div>` +
      cs.map(x => `<div class="it" data-ll="${x.p.lat},${x.p.lng}"><h3><span><span class="dot" style="background:#3e5287"></span> ${esc(x.p.nom)}${x.p === MIP ? ' <span class="tag">tu perfil</span>' : ''}</span><span class="d">${kmTxt(x.d)}</span></h3>
        <div class="m">${esc(x.p.bar)} (zona aproximada) · ${x.p.exp ? x.p.exp + (x.p.exp === 1 ? ' año' : ' años') + ' de experiencia' : 'sin experiencia'}</div>
        <div class="pr">Cumple ${x.ok.length} de ${b.hab.length} requisitos${x.ok.length ? ': <b>' + esc(x.ok.join(', ')) + '</b>' : ''}</div>
        <div class="m">Busca: ${esc(x.p.pu.join(', '))} · Disponible: ${esc(x.p.jor.join(', ').toLowerCase())}</div>
        <div style="margin-top:6px"><a class="tag" style="text-decoration:none;background:#0d7c66;border-color:#0d7c66;color:#fff" href="${waLink(x.p.wa, `Hola ${x.p.nom.split(' ')[0]}, te escribimos de ${SES.com} por una búsqueda de ${b.pu} (${b.jor}, ${b.hor}).`)}" target="_blank" rel="noopener">WhatsApp</a> <a class="tag" style="text-decoration:none" href="mailto:${esc(x.p.mail)}?subject=${encodeURIComponent('Búsqueda laboral: ' + b.pu)}">${esc(x.p.mail)}</a></div></div>`).join('') +
      (cs.length ? '' : '<p class="note">Nadie cumple todos los filtros. Probá con más distancia, menos experiencia u otra jornada.</p>');
    $('volverPub').onclick = () => { VER = null; render(); };
  } else {
    const hab = FP.pu ? D.hab[FP.pu] : [];
    MISEMP.forEach(b => L.circleMarker([b.lat, b.lng], {radius: 8, color: '#fff', weight: 2, fillColor: '#c2410c', fillOpacity: 1}).bindTooltip(b.pu).addTo(layer));
    info.textContent = 'Publicá una búsqueda: el aviso aparece en Empleos y ves a las personas anotadas que cumplen los requisitos y viven cerca.';
    list.innerHTML = head + `<form class="frm" id="fpub"><h3>Nueva búsqueda laboral</h3>
      <label>Puesto<select id="bPu" required><option value="">Elegí un puesto</option>${opts(Object.keys(D.hab), FP.pu)}</select></label>
      ${hab.length ? `<fieldset><legend>Requisitos</legend>${hab.map(h => `<label class="chk"><input type="checkbox" name="bHab" value="${esc(h)}"${FP.hab.includes(h) ? ' checked' : ''}> ${esc(h)}</label>`).join('')}</fieldset>` : ''}
      <div class="row"><label>Experiencia mínima<select id="bExp">${[0, 1, 2, 3, 5].map(v => `<option value="${v}"${v === FP.exp ? ' selected' : ''}>${v ? v + (v === 1 ? ' año' : ' años') : 'Sin experiencia'}</option>`).join('')}</select></label>
      <label>Jornada<select id="bJor">${opts(JORS, FP.jor)}</select></label></div>
      <div class="row"><label>Días<input id="bDias" value="${esc(FP.dias)}"></label><label>Horario<input id="bHor" value="${esc(FP.hor)}"></label></div>
      <div class="row"><label>Salario desde ($)<input id="bLo" type="number" min="0" step="10000" value="${FP.lo}"></label><label>hasta ($)<input id="bHi" type="number" min="0" step="10000" value="${FP.hi}"></label></div>
      <label>Dirección del comercio<input id="bDir" value="${esc(FP.dir)}" placeholder="Ej.: Av. Avellaneda 2900" required></label>
      <label>Candidatos a menos de<select id="bKm">${[1, 2, 3, 5, 8].map(v => `<option value="${v}"${v === FP.km ? ' selected' : ''}>${v} km</option>`).join('')}</select></label>
      <p class="err" id="epub" role="alert"></p><button class="btn">Publicar y ver candidatos</button></form>` +
      (MISEMP.length ? `<h3 style="padding:14px 16px 0;font-size:17px">Mis búsquedas</h3>` + MISEMP.map((b, i) => `<div class="it"><h3><span>${esc(b.pu)}</span><span class="m" style="font-size:13px;font-weight:400">${esc(b.jor)}</span></h3><div class="m">${esc(b.dir)} · ${candidatos(b).length} candidatos a menos de ${b.km} km</div><div style="margin-top:6px"><button type="button" class="tag" data-ver="${i}" style="cursor:pointer">Ver candidatos</button> <button type="button" class="tag" data-del="${i}" style="cursor:pointer">Cerrar búsqueda</button></div></div>`).join('') : '');
    const keep = () => { FP.pu = $('bPu').value; FP.hab = [...document.querySelectorAll('[name=bHab]:checked')].map(x => x.value); FP.exp = +$('bExp').value; FP.jor = $('bJor').value; FP.dias = $('bDias').value; FP.hor = $('bHor').value; FP.lo = +$('bLo').value; FP.hi = +$('bHi').value; FP.dir = $('bDir').value; FP.km = +$('bKm').value; };
    $('bPu').onchange = () => { keep(); FP.hab = []; render(); };
    $('fpub').oninput = keep;
    $('fpub').onsubmit = async e => {
      e.preventDefault(); keep();
      if (!FP.pu) { $('epub').textContent = 'Elegí un puesto.'; return; }
      if (FP.hi && FP.lo > FP.hi) { $('epub').textContent = 'El salario "desde" es mayor que el "hasta".'; return; }
      $('epub').textContent = 'Ubicando la dirección…';
      const g = await usigGeo(FP.dir) || localGeo(FP.dir);
      if (!g) { $('epub').textContent = 'No encontré la dirección. Probá con calle y altura, por ejemplo Av. Nazca 600.'; return; }
      const b = {id: 'm' + Date.now(), pu: FP.pu, hab: FP.hab.slice(), exp: FP.exp, jor: FP.jor, dias: FP.dias, hor: FP.hor, lo: FP.lo, hi: FP.hi || FP.lo, dir: g.txt, lat: g.ll[0], lng: g.ll[1], km: FP.km, com: SES.com, t: Date.now()};
      MISEMP.unshift(b); LS('mcba-mis-busquedas', MISEMP);
      LOGC.unshift({t: Date.now(), com: SES.com, busqueda: b.pu, resultados: candidatos(b).length}); LS('mcba-registro-consultas', LOGC.slice(0, 200));
      VER = b; render();
    };
    list.querySelectorAll('[data-ver]').forEach(x => x.onclick = () => { VER = MISEMP[+x.dataset.ver]; LOGC.unshift({t: Date.now(), com: SES.com, busqueda: VER.pu}); LS('mcba-registro-consultas', LOGC.slice(0, 200)); render(); });
    list.querySelectorAll('[data-del]').forEach(x => x.onclick = () => { MISEMP.splice(+x.dataset.del, 1); LS('mcba-mis-busquedas', MISEMP); render(); });
  }
  $('logout').onclick = () => { SES = null; VER = null; render(); };
}

function renderReg(list, info) {
  if (MIP) {
    const avs = D.emp.concat(MISEMP.map(b => ({...b, emp: b.com, area: ''}))).filter(e => MIP.pu.includes(e.pu) && MIP.jor.includes(e.jor)).map(e => ({e, d: dist(MIP, e)})).sort((a, b) => a.d - b.d);
    L.circle([MIP.lat, MIP.lng], {radius: 180, color: '#0b1f4b', weight: 1, fillColor: '#3e5287', fillOpacity: .3}).bindTooltip('Tu zona aproximada').addTo(layer);
    avs.slice(0, 30).forEach(x => L.circleMarker([x.e.lat, x.e.lng], {radius: 8, color: '#fff', weight: 2, fillColor: '#c2410c', fillOpacity: 1}).bindTooltip(x.e.pu).addTo(layer));
    info.textContent = `Tu perfil está ${MIP.pausa ? 'pausado: los comercios no lo ven' : 'activo: los comercios verificados lo ven cuando buscan tu puesto'}. Demostración: los datos se guardan solo en este navegador.`;
    list.innerHTML = `<div class="frm"><h3>Así te ven los comercios</h3>
      <div class="it" style="border:1px solid var(--line);border-radius:10px"><h3><span><span class="dot" style="background:#3e5287"></span> ${esc(MIP.nom)}</span><span class="d">~distancia al comercio</span></h3>
      <div class="m">${esc(MIP.bar)} (zona aproximada) · ${MIP.exp ? MIP.exp + (MIP.exp === 1 ? ' año' : ' años') + ' de experiencia' : 'sin experiencia'}</div>
      <div class="m">Busca: ${esc(MIP.pu.join(', '))} · Disponible: ${esc(MIP.jor.join(', ').toLowerCase())}</div><div class="m">Sabe: ${esc(MIP.hab.join(', ') || '—')}</div>
      <div class="m">WhatsApp ${esc(MIP.wa)} · ${esc(MIP.mail)}</div></div>
      <p class="m">No se muestran tu apellido completo ni tu dirección: solo una zona de unos 200 m.</p>
      <div class="row"><button type="button" class="btn alt" id="pausa">${MIP.pausa ? 'Reactivar perfil' : 'Pausar perfil'}</button><button type="button" class="btn alt" id="borrar">Borrar mi perfil</button></div>
      <p class="err" id="eborrar" role="alert"></p></div>
      <h3 style="padding:14px 16px 0;font-size:17px">Búsquedas que coinciden con tu perfil</h3>` +
      (avs.slice(0, 30).map(x => `<div class="it" data-ll="${x.e.lat},${x.e.lng}"><h3><span>${esc(x.e.pu)}</span><span class="d">${kmTxt(x.d)}</span></h3><div class="m">${esc(x.e.emp)} · ${esc(x.e.dir)}</div><div class="pr">${esc(x.e.jor)} · ${esc(x.e.dias)}, ${esc(x.e.hor)} · <b>${money(x.e.lo)} a ${money(x.e.hi)}</b></div></div>`).join('') || '<p class="note">Todavía no hay búsquedas para tus puestos y jornadas.</p>');
    $('pausa').onclick = () => { MIP.pausa = !MIP.pausa; LS('mcba-mi-perfil', MIP); render(); };
    let conf = false;
    $('borrar').onclick = () => { if (!conf) { conf = true; $('eborrar').textContent = 'Tocá de nuevo "Borrar mi perfil" para confirmar. Se borra de forma definitiva.'; return; } MIP = null; try { localStorage.removeItem('mcba-mi-perfil'); } catch (e) {} render(); };
    return;
  }
  const hab = [...new Set(FR.pu.flatMap(p => D.hab[p] || []))];
  info.textContent = 'Anotate gratis para que los comercios de tu zona te encuentren cuando buscan personal. Demostración: los datos se guardan solo en este navegador.';
  list.innerHTML = `<form class="frm" id="freg" novalidate><h3>Busco trabajo</h3>
    <div class="row"><label>Nombre<input id="rNom" autocomplete="given-name" value="${esc(FR.nom)}" required></label><label>Apellido<input id="rApe" autocomplete="family-name" value="${esc(FR.ape)}" required></label></div>
    <p class="m" style="margin-top:-4px">Los comercios solo ven tu nombre y la inicial del apellido.</p>
    <div class="row"><label>WhatsApp<input id="rWa" type="tel" inputmode="tel" autocomplete="tel" placeholder="11 1234-5678" value="${esc(FR.wa)}" required></label><label>Email<input id="rMail" type="email" autocomplete="email" value="${esc(FR.mail)}" required></label></div>
    <label>Tu dirección o una esquina cercana<input id="rDir" placeholder="Ej.: Bacacay y Argerich" value="${esc(FR.dir)}" required></label>
    <p class="m" style="margin-top:-4px">No guardamos la dirección: solo una zona aproximada de unos 200 m para calcular distancias.</p>
    <fieldset><legend>¿Qué trabajo buscás?</legend><div class="grid2">${Object.keys(D.hab).map(p => `<label class="chk"><input type="checkbox" name="rPu" value="${esc(p)}"${FR.pu.includes(p) ? ' checked' : ''}> ${esc(p)}</label>`).join('')}</div></fieldset>
    ${hab.length ? `<fieldset><legend>¿Qué sabés hacer?</legend><div class="grid2">${hab.map(h => `<label class="chk"><input type="checkbox" name="rHab" value="${esc(h)}"${FR.hab.includes(h) ? ' checked' : ''}> ${esc(h)}</label>`).join('')}</div></fieldset>` : ''}
    <div class="row"><label>Años de experiencia<select id="rExp">${[0, 1, 2, 3, 4, 5, 8, 10].map(v => `<option value="${v}"${v === FR.exp ? ' selected' : ''}>${v ? v : 'Sin experiencia'}</option>`).join('')}</select></label></div>
    <fieldset><legend>Disponibilidad</legend>${JORS.map(j => `<label class="chk"><input type="checkbox" name="rJor" value="${j}"${FR.jor.includes(j) ? ' checked' : ''}> ${j}</label>`).join('')}</fieldset>
    <label class="chk consent"><input type="checkbox" id="rOk"${FR.ok ? ' checked' : ''}> Acepto que los comercios registrados y verificados vean mi nombre con la inicial del apellido, mi zona aproximada, mi WhatsApp y mi email para ofrecerme trabajo. Puedo pausar o borrar mi perfil cuando quiera (Ley 25.326 de Protección de Datos Personales).</label>
    <p class="err" id="ereg" role="alert"></p><button class="btn">Crear mi perfil</button></form>`;
  const keep = () => { FR.nom = $('rNom').value; FR.ape = $('rApe').value; FR.wa = $('rWa').value; FR.mail = $('rMail').value; FR.dir = $('rDir').value; FR.pu = [...document.querySelectorAll('[name=rPu]:checked')].map(x => x.value); FR.hab = [...document.querySelectorAll('[name=rHab]:checked')].map(x => x.value); FR.exp = +$('rExp').value; FR.jor = [...document.querySelectorAll('[name=rJor]:checked')].map(x => x.value); FR.ok = $('rOk').checked; };
  $('freg').oninput = keep;
  document.querySelectorAll('[name=rPu]').forEach(x => x.onchange = () => { keep(); render(); });
  $('freg').onsubmit = async e => {
    e.preventDefault(); keep();
    const err = !FR.nom.trim() || !FR.ape.trim() ? 'Completá nombre y apellido.' : FR.wa.replace(/\D/g, '').length < 8 ? 'Revisá el número de WhatsApp.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(FR.mail) ? 'Revisá el email.' : !FR.pu.length ? 'Elegí al menos un trabajo.' : !FR.jor.length ? 'Elegí tu disponibilidad.' : !FR.ok ? 'Para anotarte tenés que aceptar cómo se usan tus datos.' : '';
    if (err) { $('ereg').textContent = err; return; }
    $('ereg').textContent = 'Ubicando tu zona…';
    const g = await usigGeo(FR.dir) || localGeo(FR.dir);
    if (!g) { $('ereg').textContent = 'No encontré la dirección. Probá con calle y altura o con dos calles que se cruzan.'; return; }
    const q = v => Math.round(Math.round(v / .002) * .002 * 1000) / 1000;   // zona aproximada: se descarta la dirección
    const bar = (D.com.concat(D.per).map(x => ({x, d: dist({lat: g.ll[0], lng: g.ll[1]}, x)})).sort((a, b) => a.d - b.d)[0] || {}).x;
    MIP = {id: 'yo', nom: `${FR.nom.trim().split(/\s+/)[0]} ${FR.ape.trim().charAt(0).toUpperCase()}.`, bar: (bar && bar.bar) || 'Flores', lat: q(g.ll[0]), lng: q(g.ll[1]), pu: FR.pu, hab: FR.hab, exp: FR.exp, jor: FR.jor, wa: FR.wa.trim(), mail: FR.mail.trim(), alta: 0, pausa: false};
    LS('mcba-mi-perfil', MIP);
    Object.assign(FR, {nom: '', ape: '', wa: '', mail: '', dir: '', pu: [], hab: [], jor: [], ok: false});
    render();
  };
}

const btnAb = () => { const n = ahoraBA(); return `<button type="button" id="bAb" class="toggle" aria-pressed="${S.abierto}"><span class="dotab"></span> Abiertos ahora <span class="m">(${DN[n.d]} ${hm(n.m)})</span></button>`; };
const CTL = {
  com: () => `<label>Rubro<select id="fRub"><option value="">Todos los rubros (${fmt(D.st.act)})</option>${famOpts()}</select></label>
    <label>Nombre o dirección<input type="text" id="fQ" placeholder="Ej.: Nazca 600"></label>
    <label class="chk"><input type="checkbox" id="fCont"> Solo con nombre o contacto (OpenStreetMap)</label>
    ${btnAb()}`,
  pro: () => `<label>¿Qué buscás?<input type="text" id="fProd" list="prods" placeholder="Ej.: jeans, pizza, remera, empanadas"></label><datalist id="prods">${PRODS.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
    <div class="row"><label>Ordenar por<select id="fOrd"><option value="dist">Distancia al punto</option><option value="lo">Precio más bajo</option><option value="hi">Precio más alto</option></select></label>
    <label>Talle<select id="fTal"><option value="">Cualquier talle</option>
      <optgroup label="Ropa (letras)">${LET.map((t, i) => `<option value="l:${i}">${t}</option>`).join('')}</optgroup>
      <optgroup label="Jeans y pantalones">${Array.from({length: 14}, (_, i) => 34 + i * 2).map(n => `<option value="j:${n}">${n}</option>`).join('')}</optgroup>
      <optgroup label="Calzado">${Array.from({length: 15}, (_, i) => 34 + i).map(n => `<option value="c:${n}">${n}</option>`).join('')}</optgroup>
    </select></label>
    </div>
    ${btnAb()}
    <div style="font-size:13px;color:var(--soft)">Talles: <button class="tag" data-t="l:7" style="cursor:pointer">grandes (4XL)</button> <button class="tag" data-t="j:56" style="cursor:pointer">jean 56</button> <button class="tag" data-t="c:46" style="cursor:pointer">calzado 46</button> <button class="tag" data-t="l:0" style="cursor:pointer">XS</button></div>
    <div style="font-size:13px;color:var(--soft)">Probá: ${['jeans','pizza','remera','empanadas','zapatillas','facturas','fiambres'].map(w => `<button class="tag" data-q="${w}" style="cursor:pointer">${w}</button>`).join(' ')}</div>`,
  ser: () => `<label>¿Qué necesitás?<input type="text" id="sQ" placeholder="Ej.: pérdida de gas, uñas, ruedo, electricista"></label>
    <div class="row"><label>Oficio<select id="sOf"><option value="">Todos (${D.ser.length})</option>${[...new Set(D.ser.map(s => s.of))].sort((a, b) => a.localeCompare(b, 'es')).map(o => `<option>${esc(o)}</option>`).join('')}</select></label>
    <label>Modalidad<select id="sMod"><option value="">Local o a domicilio</option><option value="local">Con local a la calle</option><option value="dom">A domicilio</option></select></label></div>
    <div class="row"><label>Calificación mínima<select id="sMin"><option value="0">Cualquiera</option><option value="3">3 estrellas o más</option><option value="4">4 estrellas o más</option><option value="4.5">4,5 estrellas o más</option></select></label>
    <label>Ordenar por<select id="sOrd"><option value="cal">Mejor calificados</option><option value="n">Más opiniones</option><option value="dist">Más cerca</option></select></label></div>
    <div style="font-size:13px;color:var(--soft)">Probá: ${['gasista','pérdida de agua','uñas','ruedo','cerradura','split'].map(w => `<button class="tag" data-s="${w}" style="cursor:pointer">${w}</button>`).join(' ')}</div>`,
  emp: () => subnav() + (S.esub !== 'av' ? '' : `<label>Puesto o palabra<input type="text" id="eQ" placeholder="Ej.: vendedora, cocinero, farmacia, overlock"></label>
    <div class="row"><label>Área<select id="eAr"><option value="">Todas (${D.emp.length})</option>${[...new Set(D.emp.map(e => e.area))].sort((a, b) => a.localeCompare(b, 'es')).map(a => `<option>${esc(a)}</option>`).join('')}</select></label>
    <label>Jornada<select id="eJor"><option value="">Cualquiera</option><option>Jornada completa</option><option>Media jornada</option><option>Fines de semana</option></select></label></div>
    <div class="row"><label>Salario mínimo<select id="eSal"><option value="0">Cualquiera</option>${[700000, 1000000, 1400000, 1600000, 2000000].map(v => `<option value="${v}">Desde ${money(v)}</option>`).join('')}</select></label>
    <label>Ordenar por<select id="eOrd"><option value="rec">Más recientes</option><option value="sal">Mayor salario</option><option value="dist">Más cerca</option></select></label></div>
    <div style="font-size:13px;color:var(--soft)">Probá: ${['vendedora','costurera','moza','farmacia','repositor','chofer'].map(w => `<button class="tag" data-e="${w}" style="cursor:pointer">${w}</button>`).join(' ')}</div>`),
  vac: () => `<div class="row"><label>Operación<select id="fOp"><option value="">Alquiler o venta</option><option>Alquiler</option><option>Venta</option></select></label>
    <label>Superficie mínima<select id="fM2"><option value="0">Cualquiera</option>${[25,50,100,200].map(m => `<option value="${m}">${m} m²</option>`).join('')}</select></label></div>
    <label class="chk"><input type="checkbox" id="fReal"> Solo con aviso publicado</label>`,
  opo: () => `<div class="row"><label>Rubro que falta<select id="oRub">${BARRIAL.map(k => `<option value="${k}">${esc(D.rub[k].n)}</option>`).join('')}</select></label>
    <label>Sin competencia a menos de<select id="oRad">${[150,200,250,300,400,500,600,800].map(r => `<option value="${r}">${r} m</option>`).join('')}</select></label></div>`,
  bus: () => `<div style="font-size:14px;color:var(--soft)">Resumen de lo que hay y lo que falta dentro del radio del punto central. Elegí una dirección arriba o tocá el mapa.</div>`
};

function renderCtl() {
  $('ctl').innerHTML = CTL[S.tab]();
  const bind = (id, k, num) => { const e = $(id); if (!e) return; if (e.type === 'checkbox') e.checked = S[k]; else e.value = S[k]; e.addEventListener(e.type === 'text' ? 'input' : 'change', () => { S[k] = e.type === 'checkbox' ? e.checked : (num ? +e.value : e.value); if (k === 'orub') { S.oradio = D.rub[S.orub].r; $('oRad').value = S.oradio; } save(); render(); }); };
  bind('fRub', 'rub'); bind('fCont', 'cont'); bind('fQ', 'q'); bind('fProd', 'prod'); bind('fOrd', 'pord'); bind('fTal', 'talle');
  bind('eQ', 'eq'); bind('eAr', 'ear'); bind('eJor', 'ejor'); bind('eSal', 'esal', 1); bind('eOrd', 'eord');
  if ($('bAb')) $('bAb').onclick = () => { S.abierto = !S.abierto; save(); renderCtl(); render(); };
  $('ctl').querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { S.esub = b.dataset.sub; VER = null; save(); renderCtl(); render(); });
  $('ctl').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { S.eq = b.dataset.e; $('eQ').value = S.eq; save(); render(); });
  bind('sQ', 'sq'); bind('sOf', 'sof'); bind('sMod', 'smod'); bind('sMin', 'smin', 1); bind('sOrd', 'sord');
  $('ctl').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { S.sq = b.dataset.s; $('sQ').value = S.sq; save(); render(); });
  bind('fOp', 'op'); bind('fM2', 'm2', 1); bind('fReal', 'soloReal'); bind('oRub', 'orub'); bind('oRad', 'oradio', 1);
  $('ctl').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { S.prod = b.dataset.q; $('fProd').value = S.prod; save(); render(); });
  $('ctl').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.talle = b.dataset.t; $('fTal').value = S.talle; save(); render(); });
}

const radTxt = () => S.pt ? (S.radio ? ` a menos de ${mDist(S.radio)} del punto` : ' (sin límite de distancia)') : '';

function render() {
  layer.clearLayers();
  const list = $('list'), info = $('info');
  if (S.tab === 'com') {
    let xs = D.com.filter(c => (S.pt ? true : c.z) && (!S.rub || c.rub === S.rub) && (!S.cont || c.nom || c.tel || c.web) && abiertoOk(c) && (!S.q || norm(titulo(c) + ' ' + c.dir).includes(norm(S.q))) && inRad(c));
    const ref = S.pt || {lat: D.C[0], lng: D.C[1]};
    xs.sort((a, b) => dist(ref, a) - dist(ref, b));
    D.vac.filter(v => inRad(v) && !v.real).forEach(v => L.circleMarker([v.lat, v.lng], {radius: 3.5, color: '#0b1f4b', weight: 1.5, fillColor: '#fff', fillOpacity: 1}).bindPopup(popVac(v), PO()).addTo(layer));
    xs.forEach(c => mCom(c).addTo(layer));
    D.vac.filter(v => v.real && inRad(v)).forEach(v => mVac(v, false).addTo(layer));
    info.textContent = `${fmt(xs.length)} comercios${S.abierto ? ' abiertos ahora' : ''}${radTxt()}. Tocá uno para ver el detalle y el horario.`;
    list.innerHTML = xs.slice(0, 200).map(c => `<div class="it" data-ll="${c.lat},${c.lng}"><h3><span><span class="dot" style="background:${col(c)}"></span> ${esc(titulo(c))}</span>${dTxt(c)}</h3><div class="m">${c.nom ? esc(D.rub[c.rub].n) + ' · ' : ''}${esc(c.dir)}</div><div>${chipEst(c)}</div>${c.tel ? `<div class="m">Tel.: ${esc(c.tel)}</div>` : ''}</div>`).join('') + (xs.length > 200 ? '<p class="note">Se muestran los primeros 200. Filtrá por rubro o marcá un punto.</p>' : '');
  }
  if (S.tab === 'pro') {
    if (!S.prod.trim() && !S.talle) { info.textContent = 'Escribí un producto o elegí un talle para ver qué locales lo tienen.'; list.innerHTML = ''; D.com.filter(c => c.z && inRad(c)).forEach(c => L.circleMarker([c.lat, c.lng], {radius: 2.5, stroke: false, fillColor: '#8a94ad', fillOpacity: .5, interactive: false}).addTo(layer)); }
    else {
      let xs = (S.prod.trim() ? matchProd(S.prod) : D.com.filter(c => c.tl).map(c => ({c, hit: D.rub[c.rub].p.slice(0, 2)}))).filter(x => (S.pt ? true : x.c.z) && inRad(x.c) && tOk(x.c) && abiertoOk(x.c));
      const lo = x => Math.min(...x.hit.map(o => o[1])), hi = x => Math.max(...x.hit.map(o => o[2]));
      const ord = S.pord === 'dist' && !S.pt ? 'lo' : S.pord;
      xs.sort(ord === 'dist' ? (a, b) => dist(S.pt, a.c) - dist(S.pt, b.c) : ord === 'lo' ? (a, b) => lo(a) - lo(b) : (a, b) => hi(b) - hi(a));
      D.com.filter(c => c.z && inRad(c)).forEach(c => L.circleMarker([c.lat, c.lng], {radius: 2.5, stroke: false, fillColor: '#8a94ad', fillOpacity: .4, interactive: false}).addTo(layer));
      xs.forEach(x => mCom(x.c, x.hit, true).addTo(layer));
      if (!xs.length) { info.textContent = `Ningún local ${S.abierto ? 'abierto ahora ' : ''}tiene ${S.prod.trim() ? '"' + S.prod + '"' : ''}${S.prod.trim() && S.talle ? ' en ' : ''}${S.talle ? talleNom(S.talle) : ''}${radTxt()}.`; list.innerHTML = '<p class="note">Probá con otra palabra o ampliá el radio.</p>'; }
      else {
        const los = xs.map(lo), his = xs.map(hi), mids = xs.map(x => (lo(x) + hi(x)) / 2).sort((a, b) => a - b);
        const med = Math.round(mids[Math.floor(mids.length / 2)] / 500) * 500;
        const prods = [...new Set(xs.flatMap(x => x.hit.map(o => o[0])))];
        const rubs = [...new Set(xs.map(x => D.rub[x.c.rub].n))];
        info.textContent = (S.prod.trim() ? `${fmt(xs.length)} ${xs.length === 1 ? 'local' : 'locales'}${S.abierto ? (xs.length === 1 ? ' abierto ahora' : ' abiertos ahora') : ''} de ${rubs.join(', ').toLowerCase()}${S.talle ? ' con ' + talleNom(S.talle) : ''}${radTxt()}: ${rubs.length === 1 ? 'un rubro que suele vender' : 'rubros que suelen vender'} ${prods.join(', ').toLowerCase()}.` : `${fmt(xs.length)} ${xs.length === 1 ? 'local' : 'locales'}${S.abierto ? (xs.length === 1 ? ' abierto ahora' : ' abiertos ahora') : ''} ${xs.length === 1 ? 'tiene' : 'tienen'} ${talleNom(S.talle)}${radTxt()}.`) + ' El relevamiento registra el rubro, no los productos: precios y talles son de ejemplo hasta que los cargue cada comercio.';
        list.innerHTML = `<div class="sum"><div><b>${money(Math.min(...los))}</b><span>desde (referencia)</span></div><div><b>${money(med)}</b><span>precio típico</span></div><div><b>${money(Math.max(...his))}</b><span>hasta (referencia)</span></div></div>` +
          xs.slice(0, 200).map(x => `<div class="it" data-ll="${x.c.lat},${x.c.lng}"><h3><span><span class="dot" style="background:${col(x.c)}"></span> ${esc(titulo(x.c))}</span>${dTxt(x.c)}</h3><div class="m">${x.c.nom ? esc(D.rub[x.c.rub].n) + ' · ' : ''}${esc(x.c.dir)}</div><div>${chipEst(x.c)}</div>${x.hit.map(o => `<div class="pr">${esc(o[0])}: <b>${money(o[1])} a ${money(o[2])}</b> <span class="m">(referencia)</span></div>`).join('')}${x.c.tl ? `<div class="pr">Talles: <b>${esc(tTxt(x.c.tl))}</b> <span class="m">(ejemplo)</span></div>` : ''}</div>`).join('') + (xs.length > 200 ? '<p class="note">Se muestran los 200 primeros. Marcá un punto o achicá el radio.</p>' : '');
      }
    }
  }
  // ---------- Empleos: comercios (publicar y ver candidatos) y personas (registro) ----------
  if (S.tab === 'emp' && S.esub !== 'av') {
    D.com.filter(c => c.z).forEach(c => L.circleMarker([c.lat, c.lng], {radius: 2.5, stroke: false, fillColor: '#8a94ad', fillOpacity: .3, interactive: false}).addTo(layer));
    if (S.esub === 'pub') renderPub(list, info); else renderReg(list, info);
    return;
  }
  if (S.tab === 'emp') {
    const ws = norm(S.eq).split(/\s+/).filter(Boolean).map(stem);
    const xs = D.emp.concat(MISEMP.map(b => ({id: b.id, pu: b.pu, area: 'Tu comercio', emp: b.com, dir: b.dir, lat: b.lat, lng: b.lng, jor: b.jor, dias: b.dias, hor: b.hor, lo: b.lo, hi: b.hi, conv: null, req: b.hab.length ? b.hab : ['Sin requisitos especiales'], ben: ['—'], dias_pub: 0, vac: 1, wa: '+54 9 11 0000-0999', mail: 'demo@comercio.example.com'}))).filter(e => (!S.ear || e.area === S.ear) && (!S.ejor || e.jor === S.ejor) && e.hi >= S.esal && inRad(e)
      && (!ws.length || ws.every(w => norm([e.pu, e.emp, e.area, e.req.join(' ')].join(' ')).includes(w))));
    const ord = {rec: (a, b) => a.dias_pub - b.dias_pub, sal: (a, b) => b.hi - a.hi, dist: (a, b) => S.pt ? dist(S.pt, a) - dist(S.pt, b) : a.dias_pub - b.dias_pub};
    xs.sort(ord[S.eord] || ord.rec);
    D.com.filter(c => c.z && inRad(c)).forEach(c => L.circleMarker([c.lat, c.lng], {radius: 2.5, stroke: false, fillColor: '#8a94ad', fillOpacity: .35, interactive: false}).addTo(layer));
    const pub = d => d === 0 ? 'Publicado hoy' : d === 1 ? 'Publicado ayer' : `Publicado hace ${d} días`;
    const wa = e => 'https://wa.me/' + e.wa.replace(/\D/g, '') + '?text=' + encodeURIComponent(`Hola, quiero postularme para ${e.pu} en ${e.emp}.`);
    const sal = e => `${money(e.lo)} a ${money(e.hi)}`;
    const pop = e => `<div class="pp"><h3>${esc(e.pu)}</h3><div style="font-weight:600;color:#c2410c">${esc(e.emp)} · ${esc(e.area)}</div><div>${esc(e.dir)}</div><div><b>${esc(e.jor)}</b> · ${esc(e.dias)}, ${esc(e.hor)}</div><div>Salario: <b>${sal(e)}</b> brutos por mes</div><div>${esc(e.req.join(' · '))}</div><a href="${wa(e)}" target="_blank" rel="noopener">Postularme por WhatsApp</a><a href="mailto:${esc(e.mail)}">Email</a><div style="color:#55607a;font-size:12px;margin-top:4px">Aviso de ejemplo · ubicación por cuadra</div></div>`;
    xs.forEach(e => L.circleMarker([e.lat, e.lng], {radius: 8, color: '#fff', weight: 2, fillColor: '#c2410c', fillOpacity: 1}).bindPopup(pop(e), PO()).addTo(layer));
    const tot = xs.reduce((s, e) => s + e.vac, 0);
    info.textContent = `${xs.length} ${xs.length === 1 ? 'aviso' : 'avisos'} con ${tot} ${tot === 1 ? 'puesto' : 'puestos'}${radTxt()}. Avisos de ejemplo; salarios brutos de referencia según la escala de Empleados de Comercio de noviembre de 2026.`;
    list.innerHTML = xs.map(e => `<div class="it" data-ll="${e.lat},${e.lng}"><h3><span><span class="dot" style="background:#c2410c"></span> ${esc(e.pu)}</span>${S.pt ? `<span class="d">${mDist(dist(S.pt, e))}</span>` : `<span class="m" style="font-size:13px;font-weight:400">${pub(e.dias_pub)}</span>`}</h3>
      <div class="m"><b style="color:#c2410c">${esc(e.emp)}</b> · ${esc(e.area)} · ${esc(e.dir)}</div>
      <div class="pr"><b style="color:var(--ink)">${esc(e.jor)}</b> · ${esc(e.dias)}, ${esc(e.hor)}${e.vac > 1 ? ` · ${e.vac} puestos` : ''}</div>
      <div class="pr">Salario: <b>${sal(e)}</b> <span class="m">brutos por mes${e.conv ? ' · ' + esc(e.conv) : ''}</span></div>
      <div class="m">Requisitos: ${esc(e.req.join(' · '))}</div><div class="m">Beneficios: ${esc(e.ben.join(' · '))}</div>
      <div style="margin-top:6px"><a class="tag" style="text-decoration:none;background:#c2410c;border-color:#c2410c;color:#fff" href="${wa(e)}" target="_blank" rel="noopener">Postularme por WhatsApp</a> <a class="tag" style="text-decoration:none" href="mailto:${esc(e.mail)}?subject=${encodeURIComponent('Postulación: ' + e.pu)}">${esc(e.mail)}</a></div></div>`).join('') || '<p class="note">No hay avisos con esos filtros. Probá con otra palabra, otra jornada o sin punto central.</p>';
  }
  if (S.tab === 'ser') {
    const ws = norm(S.sq).split(/\s+/).filter(Boolean).map(stem);
    const cubre = s => s.cob && S.pt && dist(S.pt, s.cob) <= s.cob.r;
    let xs = D.ser.filter(s => (!S.sof || s.of === S.sof) && (!S.smod || (S.smod === 'local' ? !!s.dir : s.dom))
      && (!ws.length || ws.every(w => norm([s.of, s.nom, s.local || '', s.sv.join(' ')].join(' ')).includes(w))) && calOf(s).p >= S.smin);
    // con punto: los locales en el radio y los que van a domicilio y cubren el punto
    if (S.pt) xs = xs.filter(s => (s.dir && inRad(s)) || cubre(s));
    const dd = s => s.dir && S.pt ? dist(S.pt, s) : (cubre(s) ? 0 : 1e9);
    // mejor calificados: promedio ajustado por cantidad de opiniones (pocas opiniones pesan menos)
    const aj = s => { const c = calOf(s); return (c.p * c.n + 4 * 5) / (c.n + 5); };
    const ord = {cal: (a, b) => aj(b) - aj(a), n: (a, b) => calOf(b).n - calOf(a).n, dist: (a, b) => (S.pt ? dd(a) - dd(b) : 0) || calOf(b).p - calOf(a).p};
    xs.sort(ord[S.sord] || ord.cal);
    D.com.filter(c => c.z && inRad(c)).forEach(c => L.circleMarker([c.lat, c.lng], {radius: 2.5, stroke: false, fillColor: '#8a94ad', fillOpacity: .35, interactive: false}).addTo(layer));
    const wa = s => 'https://wa.me/' + s.wa.replace(/\D/g, '');
    const pop = s => `<div class="pp"><h3>${esc(s.local || s.nom)}</h3><div style="font-weight:600;color:#0d7c66">${esc(s.of)}${s.local ? ' · ' + esc(s.nom) : ''}</div>${s.dir ? `<div>${esc(s.dir)}</div>` : ''}<div>${esc(s.sv.join(' · '))}</div><div>${estrellas(calOf(s).p, 15)} <b>${String(calOf(s).p).replace('.', ',')}</b> (${calOf(s).n} opiniones)</div><div style="font-size:12.5px;color:#55607a">Calidad ${String(s.cal.q).replace('.', ',')} · Puntualidad ${String(s.cal.t).replace('.', ',')} · Precio ${String(s.cal.c).replace('.', ',')}</div><div>${esc(s.pr)} · ${esc(s.hor)}</div>${s.mat ? `<div>${esc(s.mat)}</div>` : ''}<div>WhatsApp: ${esc(s.wa)}<br>${esc(s.mail)}</div><a href="${wa(s)}" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:${esc(s.mail)}">Email</a><div style="color:#55607a;font-size:12px;margin-top:4px">Prestador inventado para la muestra</div></div>`;
    xs.filter(s => s.dir).forEach(s => L.circleMarker([s.lat, s.lng], {radius: 8, color: '#fff', weight: 2, fillColor: '#0d7c66', fillOpacity: 1}).bindPopup(pop(s), PO()).addTo(layer));
    info.textContent = `${xs.length} ${xs.length === 1 ? 'prestador' : 'prestadores'}${S.pt ? ' con local en el radio o que trabajan a domicilio en este punto' : ''} · ${xs.filter(s => s.dir).length} con local, ${xs.filter(s => !s.dir).length} solo con contacto. Calificaciones de ejemplo; la tuya se guarda solo en este navegador.`;
    list.innerHTML = xs.map(s => `<div class="it"${s.dir ? ` data-ll="${s.lat},${s.lng}"` : ''}><h3><span><span class="dot" style="background:${s.dir ? '#0d7c66' : '#fff'};border:2px solid #0d7c66"></span> ${esc(s.local || s.nom)}</span>${s.dir && S.pt && inRad(s) ? `<span class="d">${mDist(dist(S.pt, s))}</span>` : (cubre(s) ? '<span class="tag acc">Va a domicilio</span>' : '')}</h3>
      <div class="m"><b style="color:#0d7c66">${esc(s.of)}</b>${s.local ? ' · ' + esc(s.nom) : ''} · ${s.exp} años de experiencia</div>
      <div class="cal">${estrellas(calOf(s).p)} <b>${String(calOf(s).p).replace('.', ',')}</b> <span class="m">(${calOf(s).n} opiniones) · calidad ${String(s.cal.q).replace('.', ',')}, puntualidad ${String(s.cal.t).replace('.', ',')}, precio ${String(s.cal.c).replace('.', ',')}</span></div>
      <div class="m">${s.dir ? esc(s.dir) + (s.dom ? ' · también a domicilio' : '') : 'Sin local · a domicilio en ' + esc((s.bar || []).join(', '))}</div>
      <div class="pr">${esc(s.sv.join(' · '))}</div><div class="m">${esc(s.pr)} · ${esc(s.hor)}${s.mat ? ' · ' + esc(s.mat) : ''}</div>
      <div style="margin-top:6px"><a class="tag" style="text-decoration:none;background:#0d7c66;border-color:#0d7c66;color:#fff" href="${wa(s)}" target="_blank" rel="noopener">WhatsApp ${esc(s.wa.replace('+54 9 ', ''))}</a> <a class="tag" style="text-decoration:none" href="mailto:${esc(s.mail)}">${esc(s.mail)}</a></div>
      <div class="rate" data-id="${s.id}"><span class="m">${calOf(s).mia ? 'Tu calificación:' : 'Calificar:'}</span> ${[1, 2, 3, 4, 5].map(k => `<button type="button" data-k="${k}" aria-label="${k} estrella${k > 1 ? 's' : ''}" class="${k <= calOf(s).mia ? 'on' : ''}">★</button>`).join('')}${calOf(s).mia ? ' <button type="button" class="undo" data-k="0">Quitar</button>' : ''}</div></div>`).join('') || '<p class="note">No hay prestadores con esos filtros. Probá sin punto central, con otra palabra o con menos estrellas.</p>';
    list.querySelectorAll('.rate button').forEach(b => b.onclick = ev => { ev.stopPropagation(); const id = b.parentElement.dataset.id, k = +b.dataset.k; if (k) MIS[id] = k; else delete MIS[id]; saveMis(); render(); });
  }
  if (S.tab === 'vac') {
    const xs = D.vac.filter(v => (!S.op || v.op === S.op) && (!S.m2 || (v.m2 || 0) >= S.m2) && (!S.soloReal || v.real) && inRad(v));
    if (S.pt) xs.sort((a, b) => dist(S.pt, a) - dist(S.pt, b)); else xs.sort((a, b) => b.real - a.real);
    xs.slice().reverse().forEach(v => mVac(v, false).addTo(layer));
    D.com.filter(c => c.z).forEach(c => L.circleMarker([c.lat, c.lng], {radius: 2.5, stroke: false, fillColor: '#8a94ad', fillOpacity: .5, interactive: false}).addTo(layer));
    info.textContent = `${fmt(xs.length)} locales vacíos${radTxt()} · ${xs.filter(v => v.real).length} con aviso publicado y ${fmt(xs.filter(v => !v.real).length)} inactivos según el relevamiento de la Ciudad.`;
    list.innerHTML = xs.slice(0, 200).map(v => `<div class="it" data-ll="${v.lat},${v.lng}"><h3><span>${esc(v.dir)}</span>${S.pt ? dTxt(v) : (v.real ? `<span class="tag acc">Aviso en ${esc(v.portal)}</span>` : '<span class="tag">RUS 2022-2024</span>')}</h3><div class="m">${v.m2 ? esc(v.m2) + ' m² · ' : ''}${v.real ? esc(v.op) : ''}${v.precio ? ' · ' + esc(v.precio) : ''}</div><div class="m">${esc(v.carac)}</div>${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener" style="font-weight:600;font-size:14px">Ver aviso en ${esc(v.portal)}</a>` : ''}</div>`).join('') || '<p class="note">Ninguno con esos filtros.</p>';
  }
  if (S.tab === 'opo') {
    if (!D.rub[S.orub]) S.orub = BARRIAL[0];
    const os = opps(S.orub, S.oradio, D.vac.filter(inRad)), ok = os.filter(o => o.ok), rn = D.rub[S.orub].n;
    D.com.filter(c => c.rub === S.orub).forEach(c => { mCom(c).addTo(layer); L.circle([c.lat, c.lng], {radius: S.oradio, color: col(c), weight: 1, fillOpacity: .08, interactive: false}).addTo(layer); });
    os.filter(o => o.ok || o.v.real).forEach(o => mVac(o.v, o.ok, `<div style="margin-top:6px"><b style="color:#e0115f">${o.ok ? 'Oportunidad' : 'Con competencia'} · puntaje ${o.score}</b><br>${esc(rn)} más cercano: ${mDist(o.d)}${o.best ? ' (' + esc(o.best.nom) + ')' : ''}<br>Competidores a menos de ${S.oradio * 2} m: ${o.comp}</div>`).addTo(layer));
    info.textContent = `${fmt(ok.length)} de ${fmt(os.length)} locales vacíos${radTxt()} no tienen ${rn.toLowerCase()} a menos de ${S.oradio} m. En el mapa se ven solo los que son oportunidad.`;
    if (!window._fal) window._fal = BARRIAL.map(k => { const os = opps(k, D.rub[k].r, D.vac); return {k, p: os.filter(o => o.ok).length / os.length}; }).sort((a, b) => b.p - a.p);
    const fal = window._fal;
    list.innerHTML = ok.slice(0, 150).map(o => `<div class="it" data-ll="${o.v.lat},${o.v.lng}"><h3><span>${esc(o.v.dir)}</span><span class="tag acc">Puntaje ${o.score}</span></h3><div class="m">${esc(rn)} más cercano a ${mDist(o.d)} · ${o.comp} competidores a menos de ${S.oradio * 2} m</div><div class="m">${o.v.m2 ? esc(o.v.m2) + ' m² · ' : ''}${o.v.real ? esc(o.v.op) + ' · aviso en ' + esc(o.v.portal) : esc(o.v.carac)}</div></div>`).join('') +
      `<h3 style="padding:16px 16px 0;font-size:17px">Rubros que más faltan en la zona</h3><p class="note" style="padding-top:4px">Porcentaje de locales vacíos sin ese rubro dentro de su radio sugerido. Tocá un rubro para verlo en el mapa.</p><div class="bars">${fal.map(f => `<div class="bar" data-rub="${f.k}"><span>${esc(D.rub[f.k].n)}</span><s><i style="width:${Math.round(f.p * 100)}%"></i></s><b>${Math.round(f.p * 100)}%</b></div>`).join('')}</div>`;
    list.querySelectorAll('.bar').forEach(b => b.onclick = () => { S.orub = b.dataset.rub; S.oradio = D.rub[S.orub].r; save(); renderCtl(); render(); });
  }
  if (S.tab === 'bus') {
    if (!S.pt) { info.textContent = 'Elegí una dirección arriba o tocá el mapa para ver todo lo que hay alrededor.'; list.innerHTML = ''; D.com.filter(c => c.z).forEach(c => mCom(c).addTo(layer)); D.vac.forEach(v => mVac(v, false).addTo(layer)); }
    else {
      const R = S.radio || 500;
      const cs = D.com.filter(c => dist(S.pt, c) <= R), vs = D.vac.filter(v => dist(S.pt, v) <= R);
      const vsl = vs.slice().sort((a, b) => b.real - a.real || dist(S.pt, a) - dist(S.pt, b));
      cs.forEach(c => mCom(c).addTo(layer)); vs.forEach(v => mVac(v, false).addTo(layer));
      const by = {}; cs.forEach(c => by[c.rub] = (by[c.rub] || 0) + 1);
      const falt = BARRIAL.filter(k => !D.com.some(c => c.rub === k && dist(S.pt, c) <= D.rub[k].r));
      info.textContent = `En ${mDist(R)} alrededor de ${S.ptTxt || 'el punto'}: ${cs.length} comercios (${cs.filter(c => (estado(c) || {}).ab).length} abiertos ahora) y ${vs.length} locales vacíos.` + (S.radio ? '' : ' Sin radio elegido se resume a 500 m.');
      const max = Math.max(1, ...Object.values(by));
      list.innerHTML = `<h3 style="padding:14px 16px 0;font-size:17px">Faltan cerca de este punto</h3><div style="padding:6px 16px 4px">${falt.length ? falt.map(k => `<span class="tag acc">${esc(D.rub[k].n)} (${D.rub[k].r} m)</span>`).join('') : '<span class="m">Están todos los rubros barriales dentro de su radio.</span>'}</div>
        <h3 style="padding:14px 16px 0;font-size:17px">Comercios por rubro</h3><div class="bars">${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, n]) => `<div class="bar"><span>${esc(D.rub[k].n)}</span><s><i style="width:${n / max * 100}%;background:${FAM[D.rub[k].f]}"></i></s><b>${n}</b></div>`).join('') || '<p class="m">Ninguno en el radio.</p>'}</div>
        <h3 style="padding:14px 16px 0;font-size:17px">Locales vacíos</h3>${vsl.slice(0, 60).map(v => `<div class="it" data-ll="${v.lat},${v.lng}"><h3><span>${esc(v.dir)}</span>${dTxt(v)}</h3><div class="m">${v.real ? (v.m2 ? esc(v.m2) + ' m² · ' : '') + 'aviso en ' + esc(v.portal) : esc(v.carac)}</div></div>`).join('') || '<p class="note">Ninguno en el radio.</p>'}`;
    }
  }
  list.querySelectorAll('.it').forEach(e => e.onclick = ev => {
    if (ev.target.tagName === 'A' || ev.target.tagName === 'BUTTON' || !e.dataset.ll) return;
    const [la, ln] = e.dataset.ll.split(',').map(Number);
    map.once('moveend', () => layer.eachLayer(l => { if (l.getPopup && l.getPopup() && l.getLatLng().lat === la && l.getLatLng().lng === ln) l.openPopup(); }));
    map.setView([la, ln], Math.max(map.getZoom(), 17));
    if (innerWidth < 820) $('map').scrollIntoView({behavior: 'smooth'});
  });
}

// ---- Eventos ----
map.on('click', e => { if (S.tab === 'opo' || (S.tab === 'emp' && S.esub !== 'av')) return; $('pDir').value = ''; $('pMsg').textContent = 'Punto marcado en el mapa.'; setPoint([e.latlng.lat, e.latlng.lng], 'el punto marcado', false); });
$('pGo').onclick = geocode;
$('pDir').addEventListener('keydown', e => { if (e.key === 'Enter') geocode(); });
$('pRad').value = String(S.radio);
$('pRad').onchange = () => { S.radio = +$('pRad').value; save(); drawPoint(); frame(); render(); };
$('pClr').onclick = () => { S.pt = null; S.ptTxt = ''; $('pDir').value = ''; $('pMsg').textContent = 'También podés tocar el mapa para marcar el punto.'; save(); drawPoint(); render(); };
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-selected', x === b));
  S.tab = b.dataset.t; save(); renderCtl(); render();
setInterval(() => { if (S.abierto && (S.tab === 'com' || S.tab === 'pro')) { renderCtl(); render(); } else if ($('bAb')) { renderCtl(); } }, 60000);
});

$('kCom').textContent = fmt(D.st.act);
$('kVac').textContent = fmt(D.st.vac);
$('kTasa').textContent = String(D.st.tasa).replace('.', ',') + '%';
$('kOpo').textContent = fmt(D.st.ind);
document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-selected', x.dataset.t === S.tab));
if (S.pt) { $('pDir').value = S.ptTxt && S.ptTxt !== 'el punto marcado' ? S.ptTxt : ''; drawPoint(); frame(); }
renderCtl(); render();
setInterval(() => { if (S.abierto && (S.tab === 'com' || S.tab === 'pro')) { renderCtl(); render(); } else if ($('bAb')) { renderCtl(); } }, 60000);
}
