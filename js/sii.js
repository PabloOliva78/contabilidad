// Libros registro del SII (consulta de facturas de la Sede de la AEAT): lector del Excel/CSV de emitidas y recibidas.
// Basado en el lector de ContaGestión: el total de base y de cuota es la suma de los desgloses de la propia descarga.
const r2 = (x) => Math.round(x * 100) / 100 + 0;
export const numero = (v) => {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim();
  return (s.includes(',') ? parseFloat(s.replace(/\./g, '').replace(',', '.')) : parseFloat(s)) || 0;
};
export function fechaIso(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? m[0] : '';
}
const txt = (v) => String(v ?? '').trim();

// CSV de la sede (separador «;» o «,», comillas dobles) → matriz de filas
export function leerCsv(texto) {
  const sep = (texto.split('\n', 1)[0].match(/;/g) || []).length >= (texto.split('\n', 1)[0].match(/,/g) || []).length ? ';' : ',';
  const filas = []; let fila = [], cel = '', q = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (q) { if (ch === '"') { if (texto[i + 1] === '"') { cel += '"'; i++; } else q = false; } else cel += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) { fila.push(cel); cel = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && texto[i + 1] === '\n') i++; fila.push(cel); cel = ''; filas.push(fila); fila = []; }
    else cel += ch;
  }
  if (cel !== '' || fila.length) { fila.push(cel); filas.push(fila); }
  return filas;
}

// filas de la hoja → registros del libro. sentido: 'E' (emitidas) o 'R' (recibidas)
export function leerSII(filas) {
  const h = filas.findIndex((f) => f && f.some((c) => /^N[ºo°] Serie\s+\+\s+N[ºo°] Factura$/i.test(txt(c)))
    && f.some((c) => /^Ejercicio$/i.test(txt(c))) && f.some((c) => /^Periodo$/i.test(txt(c))));
  if (h < 0) return null;
  const cab = Array.from(filas[h], txt);
  const ix = (re) => cab.findIndex((c) => re.test(c));
  const emitidas = cab.some((c) => /^NIF Destinatario/i.test(c)) || (cab.some((c) => /Destinatario/i.test(c)) && !cab.some((c) => /Emisor/i.test(c)));
  const bases = [], cuotas = [];
  cab.forEach((c, i) => {
    if (emitidas) {
      if (/^\((Factura|Servicio|Bienes)\) (Base Imponible \d+|Base Imponible Sujeta \/ Exenta|Importe no sujeto por reglas de localización)/.test(c)) bases.push(i);
      else if (/^\((Factura|Servicio|Bienes)\) Cuota Repercutida \d+/.test(c)) cuotas.push(i);
    } else if (/^\((NO ISP|ISP)\) Base Imponible ?\d+/.test(c)) bases.push(i);
    else if (/^\((NO ISP|ISP)\) Cuota Soportada ?\d+/.test(c)) cuotas.push(i);
  });
  const c = { fa: ix(/^N[ºo°] Serie/i), ej: ix(/^Ejercicio$/i), pe: ix(/^Periodo$/i), fe: ix(/^Fecha (de )?Expedici[oó]n/i),
    nif: ix(emitidas ? /^NIF Destinatario/i : /^NIF Emisor/i), nom: ix(emitidas ? /^Nombre o Raz[oó]n Social Destinatario/i : /^Nombre o Raz[oó]n Social Factura Emisor/i),
    tipo: ix(/^Tipo de factura/i), est: ix(/^Estado( del registro)?$/i), ded: ix(/^Cuota Deducible$/i),
    nif2: ix(emitidas ? /^Identificador Destinatario/i : /^Identificador Emisor/i) };
  const suma = (f, cols) => cols.reduce((a, i) => a + numero(f[i]), 0);
  // nombre único de cada columna de la descarga (si se repite, se numera)
  const vistos = {}, nombres = cab.map((n, i) => { const b = n || `Columna ${i + 1}`; vistos[b] = (vistos[b] || 0) + 1; return vistos[b] > 1 ? `${b} (${vistos[b]})` : b; });
  const out = [];
  for (const f of filas.slice(h + 1)) {
    const factura = txt(f?.[c.fa]);
    if (!factura) continue;
    const ej = Number(f[c.ej]) || null, per = txt(f[c.pe]);
    const raw = {}; // todas las celdas con dato, por nombre de columna
    f.forEach((v, i) => { if (v === null || v === undefined) return; const s = typeof v === 'number' ? v : txt(v); if (s !== '') raw[nombres[i] || `Columna ${i + 1}`] = s; });
    out.push({
      raw,
      factura, ej, per,
      fecha: fechaIso(f[c.fe]) || (ej && /^\d\d$/.test(per) ? `${ej}-${per}-01` : ''),
      nif: txt(f[c.nif]).toUpperCase() || (c.nif2 >= 0 ? txt(f[c.nif2]).toUpperCase() : ''),
      nombre: txt(f[c.nom]), tipo: txt(f[c.tipo]), estado: txt(f[c.est]),
      base: r2(suma(f, bases)), cuota: r2(suma(f, cuotas)), deducible: c.ded >= 0 ? r2(numero(f[c.ded])) : 0,
    });
  }
  return out.length ? { sentido: emitidas ? 'E' : 'R', registros: out, cols: nombres.filter((n) => out.some((r) => n in r.raw)) } : null;
}

// tras editar una celda: vuelve a calcular los campos que usan los totales (base, cuota, deducible, estado, periodo…) a partir de las columnas
export function recalcular(r, sentido) {
  const raw = r.raw || {}, ent = sentido === 'E';
  const num = (n) => numero(raw[n]);
  const esBase = ent ? /^\((Factura|Servicio|Bienes)\) (Base Imponible \d+|Base Imponible Sujeta \/ Exenta|Importe no sujeto por reglas de localización)/ : /^\((NO ISP|ISP)\) Base Imponible ?\d+/;
  const esCuota = ent ? /^\((Factura|Servicio|Bienes)\) Cuota Repercutida \d+/ : /^\((NO ISP|ISP)\) Cuota Soportada ?\d+/;
  const k = Object.keys(raw);
  r.base = r2(k.filter((n) => esBase.test(n)).reduce((a, n) => a + num(n), 0));
  r.cuota = r2(k.filter((n) => esCuota.test(n)).reduce((a, n) => a + num(n), 0));
  const kd = k.find((n) => /^Cuota Deducible$/i.test(n)); if (kd) r.deducible = r2(num(kd));
  const ke = k.find((n) => /^Estado( del registro)?$/i.test(n)); r.estado = ke ? txt(raw[ke]) : '';
  const kj = k.find((n) => /^Ejercicio$/i.test(n)); if (kj) r.ej = Number(raw[kj]) || null;
  const kp = k.find((n) => /^Periodo$/i.test(n)); if (kp) r.per = txt(raw[kp]);
  const kf = k.find((n) => /^N[ºo°] Serie/i.test(n)); if (kf) r.factura = txt(raw[kf]);
  const kn = k.find((n) => /^(NIF|Identificador) (Destinatario|Emisor)/i.test(n)); if (kn) r.nif = txt(raw[kn]).toUpperCase();
  const km = k.find((n) => /^Nombre o Raz/i.test(n)); if (km) r.nombre = txt(raw[km]);
  const kt = k.find((n) => /^Tipo de factura/i.test(n)); if (kt) r.tipo = txt(raw[kt]);
}

// un registro dado de baja («Anulada») no cuenta en ninguna suma
export const vigente = (r) => !/anulad/i.test(r.estado || '');
