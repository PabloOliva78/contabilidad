// Lector mínimo de .xlsx (zip + XML) sin dependencias. Devuelve la primera hoja como matriz de filas.
async function inflar(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const w = ds.writable.getWriter();
  w.write(bytes); w.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}

async function leerZip(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('No es un archivo .xlsx válido');
  const n = dv.getUint16(e + 10, true);
  let p = dv.getUint32(e + 16, true);
  const dec = new TextDecoder();
  const files = {};
  for (let i = 0; i < n; i++) {
    const metodo = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const nombre = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    const lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true);
    const ini = off + 30 + lnl + lxl;
    files[nombre] = { metodo, datos: u8.subarray(ini, ini + csize) };
  }
  return {
    nombres: Object.keys(files),
    async texto(nombre) {
      const f = files[nombre];
      if (!f) return null;
      const d = f.metodo === 0 ? f.datos : await inflar(f.datos);
      return dec.decode(d).replace(/^﻿/, '');
    },
  };
}

const colNum = (ref) => {
  let n = 0;
  for (const ch of ref.replace(/[^A-Z]/g, '')) n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
};

// Todas las hojas: [{ nombre, filas }] con la matriz respetando el nº de fila real (filas[0] = fila 1)
export async function leerXlsxHojas(buf) {
  const z = await leerZip(buf);
  const parse = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const ss = [];
  const tss = await z.texto('xl/sharedStrings.xml');
  if (tss) for (const si of parse(tss).getElementsByTagNameNS('*', 'si')) ss.push([...si.getElementsByTagNameNS('*', 't')].map((t) => t.textContent).join(''));
  const wb = parse(await z.texto('xl/workbook.xml'));
  const rels = parse(await z.texto('xl/_rels/workbook.xml.rels'));
  const dest = {};
  for (const r of rels.getElementsByTagNameNS('*', 'Relationship')) dest[r.getAttribute('Id')] = r.getAttribute('Target');
  const hojas = [];
  for (const s of wb.getElementsByTagNameNS('*', 'sheet')) {
    const id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    let t = dest[id] || ''; t = t.replace(/^\/?(xl\/)?/, 'xl/');
    const txt = await z.texto(t); if (!txt) continue;
    const doc = parse(txt), filas = [];
    for (const r of doc.getElementsByTagNameNS('*', 'row')) {
      const fila = [], rn = +r.getAttribute('r') || filas.length + 1;
      let pos = 0;
      for (const c of r.getElementsByTagNameNS('*', 'c')) {
        const ref = c.getAttribute('r'), idx = ref ? colNum(ref) : pos; pos = idx + 1;
        const v = c.getElementsByTagNameNS('*', 'v')[0], tp = c.getAttribute('t');
        let val = null;
        if (tp === 's' && v) val = ss[+v.textContent];
        else if (tp === 'inlineStr') val = [...c.getElementsByTagNameNS('*', 't')].map((x) => x.textContent).join('');
        else if (tp === 'str' && v) val = v.textContent;
        else if (v) { const n = parseFloat(v.textContent); val = isNaN(n) ? v.textContent : n; }
        fila[idx] = val;
      }
      filas[rn - 1] = fila;
    }
    hojas.push({ nombre: s.getAttribute('name'), filas });
  }
  return hojas;
}

export async function leerXlsx(buf) {
  const z = await leerZip(buf);
  const parse = (t) => new DOMParser().parseFromString(t, 'application/xml');
  const ss = [];
  const tss = await z.texto('xl/sharedStrings.xml');
  if (tss) for (const si of parse(tss).getElementsByTagNameNS('*', 'si')) {
    ss.push([...si.getElementsByTagNameNS('*', 't')].map((t) => t.textContent).join(''));
  }
  let hoja = z.nombres.find((n) => /^xl\/worksheets\/sheet\d*\.xml$/.test(n));
  if (!hoja) throw new Error('El archivo no tiene hojas');
  const doc = parse(await z.texto(hoja));
  const filas = [];
  for (const r of doc.getElementsByTagNameNS('*', 'row')) {
    const fila = [];
    let pos = 0;
    for (const c of r.getElementsByTagNameNS('*', 'c')) {
      const ref = c.getAttribute('r');
      const idx = ref ? colNum(ref) : pos;
      pos = idx + 1;
      const v = c.getElementsByTagNameNS('*', 'v')[0];
      const t = c.getAttribute('t');
      let val = null;
      if (t === 's' && v) val = ss[+v.textContent];
      else if (t === 'inlineStr') val = [...c.getElementsByTagNameNS('*', 't')].map((x) => x.textContent).join('');
      else if (v) val = v.textContent;
      fila[idx] = val;
    }
    filas.push(fila);
  }
  return filas;
}

// Compatibilidad con la parte de JSZip que usa el Organigrama portado: loadAsync(buf).file(ruta).async('string')
export async function zipLite(buf) { const z = await leerZip(buf); return { file: (p) => (z.nombres.includes(p) ? { async: async () => z.texto(p) } : null) }; }
