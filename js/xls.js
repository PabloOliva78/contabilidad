// Lector mínimo de .xls antiguos (Excel 97-2003, formato BIFF8 dentro de un contenedor OLE) sin dependencias.
// Devuelve la primera hoja como matriz de filas (texto o número). Basta para los listados que baja FUNDAE.
export function leerXls(buf) {
  const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 512 || dv.getUint32(0, true) !== 0xe011cfd0) throw new Error('No es un archivo .xls válido');
  const ss = 1 << dv.getUint16(30, true), ms = 1 << dv.getUint16(32, true), cutoff = dv.getUint32(56, true);
  const sec = (n) => b.subarray(512 + n * ss, 512 + (n + 1) * ss);
  // FAT
  const difat = []; for (let i = 0; i < 109; i++) { const v = dv.getUint32(76 + i * 4, true); if (v < 0xfffffffa) difat.push(v); }
  let dn = dv.getUint32(68, true), nd = dv.getUint32(72, true);
  while (nd-- > 0 && dn < 0xfffffffa) { const s = sec(dn), d2 = new DataView(s.buffer, s.byteOffset, s.byteLength); for (let i = 0; i < ss / 4 - 1; i++) { const v = d2.getUint32(i * 4, true); if (v < 0xfffffffa) difat.push(v); } dn = d2.getUint32(ss - 4, true); }
  const fat = []; for (const s of difat) { const x = sec(s), d2 = new DataView(x.buffer, x.byteOffset, x.byteLength); for (let i = 0; i < ss / 4; i++) fat.push(d2.getUint32(i * 4, true)); }
  const cadena = (ini, tabla) => { const r = []; let n = ini, g = 0; while (n < 0xfffffffa && g++ < 1e6) { r.push(n); n = tabla[n]; } return r; };
  const leer = (ini, tam) => { const out = new Uint8Array(cadena(ini, fat).length * ss); cadena(ini, fat).forEach((n, i) => out.set(sec(n), i * ss)); return out.subarray(0, tam); };
  // directorio
  const dir = leer(dv.getUint32(48, true), 1 << 30 > 0 ? cadena(dv.getUint32(48, true), fat).length * ss : 0);
  const ents = []; for (let o = 0; o + 128 <= dir.length; o += 128) {
    const d2 = new DataView(dir.buffer, dir.byteOffset + o, 128), len = d2.getUint16(64, true);
    let nom = ''; for (let i = 0; i < Math.max(0, len / 2 - 1); i++) nom += String.fromCharCode(d2.getUint16(i * 2, true));
    ents.push({ nom, tipo: dir[o + 66], ini: d2.getUint32(116, true), tam: d2.getUint32(120, true) });
  }
  const raizE = ents.find((e) => e.tipo === 5), libro = ents.find((e) => e.tipo === 2 && /^(Workbook|Book)$/i.test(e.nom));
  if (!libro) throw new Error('El .xls no tiene hoja de cálculo');
  let wb;
  if (libro.tam >= cutoff) wb = leer(libro.ini, libro.tam);
  else {
    const mini = leer(raizE.ini, raizE.tam), mf = leer(dv.getUint32(60, true), cadena(dv.getUint32(60, true), fat).length * ss), mdv = new DataView(mf.buffer, mf.byteOffset, mf.byteLength);
    const mfat = []; for (let i = 0; i < mf.length / 4; i++) mfat.push(mdv.getUint32(i * 4, true));
    const ch = cadena(libro.ini, mfat), out = new Uint8Array(ch.length * ms); ch.forEach((n, i) => out.set(mini.subarray(n * ms, (n + 1) * ms), i * ms)); wb = out.subarray(0, libro.tam);
  }
  return hojaBiff(wb);
}

function hojaBiff(w) {
  const dv = new DataView(w.buffer, w.byteOffset, w.byteLength);
  const recs = []; for (let o = 0; o + 4 <= w.length;) { const id = dv.getUint16(o, true), len = dv.getUint16(o + 2, true); recs.push({ id, o: o + 4, len }); o += 4 + len; }
  // cadenas compartidas (SST) con sus CONTINUE
  const sst = []; let k = recs.findIndex((r) => r.id === 0x00fc);
  if (k >= 0) {
    const trozos = [recs[k]]; for (let j = k + 1; j < recs.length && recs[j].id === 0x003c; j++) trozos.push(recs[j]);
    const total = dv.getUint32(recs[k].o + 4, true);
    let t = 0, p = recs[k].o + 8; const fin = (i) => trozos[i].o + trozos[i].len;
    const sig = () => { t++; p = trozos[t].o; };
    const u8 = () => { if (p >= fin(t)) sig(); return w[p++]; };
    const u16 = () => u8() | (u8() << 8);
    for (let n = 0; n < total && t < trozos.length; n++) {
      if (p >= fin(t) && t + 1 >= trozos.length) break;
      let cch = u16(), fl = u8(), runs = 0, ext = 0;
      if (fl & 8) runs = u16(); if (fl & 4) { ext = u8() | (u8() << 8) | (u8() << 16) | (u8() << 24); }
      let s = '', ancho = fl & 1;
      while (cch > 0) {
        if (p >= fin(t)) { sig(); ancho = w[p++] & 1; }
        const disp = fin(t) - p, nCar = Math.min(cch, ancho ? disp >> 1 : disp);
        for (let i = 0; i < nCar; i++) s += String.fromCharCode(ancho ? w[p + i * 2] | (w[p + i * 2 + 1] << 8) : w[p + i]);
        p += nCar * (ancho ? 2 : 1); cch -= nCar;
        if (nCar === 0 && p < fin(t)) p++; // carácter ancho partido: no debería ocurrir
      }
      let salto = runs * 4 + ext; while (salto > 0) { if (p >= fin(t)) { if (t + 1 >= trozos.length) break; sig(); } const d = Math.min(salto, fin(t) - p); p += d; salto -= d; }
      sst.push(s);
    }
  }
  // primera hoja: tras el EOF de los datos globales
  let i = recs.findIndex((r) => r.id === 0x000a); i = i < 0 ? 0 : i + 1;
  const filas = []; const poner = (r, c, v) => { (filas[r] ||= [])[c] = v; };
  const rk = (x) => { let v = x & 2 ? x >> 2 : (() => { const d = new DataView(new ArrayBuffer(8)); d.setUint32(4, x & 0xfffffffc, true); return d.getFloat64(0, true); })(); return x & 1 ? v / 100 : v; };
  for (; i < recs.length; i++) {
    const r = recs[i];
    if (r.id === 0x000a) break;
    if (r.id === 0x00fd) poner(dv.getUint16(r.o, true), dv.getUint16(r.o + 2, true), sst[dv.getUint32(r.o + 6, true)] ?? '');
    else if (r.id === 0x0203) poner(dv.getUint16(r.o, true), dv.getUint16(r.o + 2, true), dv.getFloat64(r.o + 6, true));
    else if (r.id === 0x027e) poner(dv.getUint16(r.o, true), dv.getUint16(r.o + 2, true), rk(dv.getUint32(r.o + 6, true)));
    else if (r.id === 0x00bd) { const f = dv.getUint16(r.o, true), c0 = dv.getUint16(r.o + 2, true), n = (r.len - 6) / 6; for (let j = 0; j < n; j++) poner(f, c0 + j, rk(dv.getUint32(r.o + 4 + j * 6 + 2, true))); }
    else if (r.id === 0x0204) { const cch = dv.getUint16(r.o + 6, true), fl = w[r.o + 8]; let s = ''; for (let j = 0; j < cch; j++) s += String.fromCharCode(fl & 1 ? dv.getUint16(r.o + 9 + j * 2, true) : w[r.o + 9 + j]); poner(dv.getUint16(r.o, true), dv.getUint16(r.o + 2, true), s); }
  }
  const out = []; for (let f = 0; f < filas.length; f++) out.push(Array.from(filas[f] || [], (v) => (v === undefined ? '' : v)));
  return out;
}
