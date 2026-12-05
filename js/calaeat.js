// Calendario del contribuyente de la Agencia Tributaria (PDF): saca de cada plazo su fecha límite y los modelos que se presentan.
// El texto del PDF cambia de un año a otro, así que se busca por frases («hasta el 20 de abril», «del 1 al 30 de junio», «modelos 111, 115 y 303») y no por posiciones.
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const RX_MES = MESES.join('|') + '|setiembre';
const norm = (s) => String(s).normalize('NFC').replace(/\s+/g, ' ').trim();
const mesNum = (m) => { const i = MESES.indexOf(String(m).toLowerCase()); return (i < 0 ? 8 : i) + 1; };
const f2 = (n) => String(n).padStart(2, '0');

export function leerCalendarioAeat(texto, ejDef) {
  const t = norm(texto), ej = +((/\b(20\d\d)\b/.exec(t) || [])[1]) || ejDef;
  // fechas límite: «hasta el 20 de abril», «del 1 al 20 de abril», «el 30 de junio», «20 de abril»
  const rx = new RegExp(`(?:del\\s+(\\d{1,2})\\s+(?:de\\s+(${RX_MES})\\s+)?al\\s+(\\d{1,2})\\s+de\\s+(${RX_MES})|(?:hasta\\s+el|hasta|antes\\s+del|el)\\s+(\\d{1,2})\\s+de\\s+(${RX_MES})|(\\d{1,2})\\s+de\\s+(${RX_MES}))(?:\\s+de\\s+(20\\d\\d))?`, 'gi');
  const hitos = []; let m;
  while ((m = rx.exec(t))) {
    const dia = +(m[3] || m[5] || m[7]), mes = mesNum(m[4] || m[6] || m[8]), ini = m[1] ? +m[1] : null, anio = +(m[9] || ej);
    hitos.push({ pos: m.index, fin: m.index + m[0].length, f: `${anio}-${f2(mes)}-${f2(dia)}`, ini: ini ? `${anio}-${f2(m[2] ? mesNum(m[2]) : mes)}-${f2(ini)}` : null });
  }
  const eventos = [], vistos = new Set();
  hitos.forEach((h, i) => {
    const bloque = t.slice(h.fin, i + 1 < hitos.length ? hitos[i + 1].pos : Math.min(t.length, h.fin + 600));
    const modelos = new Set();
    for (const g of bloque.matchAll(/\b(?:modelos?|mod\.?)\s*((?:[0-9]{2,3}[A-Za-z]?(?:\s*(?:,|y|e|o|\/|-)\s*)?)+)/gi)) for (const n of g[1].matchAll(/[0-9]{2,3}[A-Za-z]?/g)) modelos.add(n[0].toUpperCase());
    if (!modelos.size) return;
    const clave = h.f + '|' + [...modelos].sort().join(','); if (vistos.has(clave)) return; vistos.add(clave);
    eventos.push({ f: h.f, ini: h.ini, modelos: [...modelos].sort(), texto: bloque.replace(/\s*(?:modelos?|mod\.?)\s*[0-9][^.]*$/i, '').slice(0, 160).trim() });
  });
  eventos.sort((a, b) => a.f.localeCompare(b.f));
  return { ej, eventos };
}
