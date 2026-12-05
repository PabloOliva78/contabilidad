// Calendario del contribuyente de la Agencia Tributaria (PDF): saca de cada plazo («Hasta el 20 de abril») su fecha límite y, de cada apartado con viñeta,
// el texto y los modelos que se presentan («• Primer trimestre 2026. Autoliquidación: 303»). Recibe el texto con un renglón por línea del PDF.
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const RX_MES = MESES.join('|') + '|setiembre';
const f2 = (n) => String(n).padStart(2, '0');
const mesNum = (m) => { const i = MESES.indexOf(String(m).toLowerCase()); return (i < 0 ? 8 : i) + 1; };
// un modelo es un número de 2 o 3 cifras con letra opcional (303, 349, 210A) o una letra y dos cifras (A22, A24)
const RX_SEG = /^\s*((?:(?:[A-Z]\d{2}|\d{2,3}[A-Z]?)(?:\s*\([^)]*\))?(?:\s*(?:,|y|e|\/)\s*)?)+)/;

export function leerCalendarioAeat(texto, ejDef) {
  let lineas = String(texto).split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const ej = +((lineas.map((l) => /Calendario del contribuyente (20\d\d)/i.exec(l)).find(Boolean) || [])[1]) || ejDef;
  // fuera pies y cabeceras de página; el contenido por meses acaba donde empiezan las notas generales (segunda aparición de «Obligatoriedad de presentar…»)
  lineas = lineas.filter((l) => !/Calendario del contribuyente \d{4}/i.test(l) && !/^(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)$/i.test(l));
  const nota = lineas.map((l, i) => (/^Obligatoriedad de presentar autoliquidaciones/i.test(l) ? i : -1)).filter((i) => i >= 0);
  const corte = nota.find((i) => i > 100); if (corte !== undefined) lineas = lineas.slice(0, corte);
  const rxFecha = new RegExp(`^(?:Hasta el(?: de)?|Antes del|Desde el|Del)\\s+(\\d{1,2})\\s+de\\s+(${RX_MES})(?:\\s+(?:hasta el|al|a)\\s+(?:el\\s+)?(\\d{1,2})\\s+de\\s+(${RX_MES}))?`, 'i');
  const bloques = []; let cur = null;
  for (const l of lineas) {
    const m = rxFecha.exec(l);
    if (m) {
      const desde = /^(Desde|Del)/i.test(l) && m[3];
      const fin = desde ? { d: +m[3], m: mesNum(m[4]) } : { d: +m[1], m: mesNum(m[2]) }, ini = desde ? { d: +m[1], m: mesNum(m[2]) } : null;
      cur = { f: `${ej}-${f2(fin.m)}-${f2(fin.d)}`, ini: ini ? `${ej}-${f2(ini.m)}-${f2(ini.d)}` : null, lineas: [] }; bloques.push(cur); continue;
    }
    if (cur) cur.lineas.push(l);
  }
  const eventos = [], vistos = new Set();
  for (const b of bloques) {
    // entradas: cada viñeta con sus líneas de continuación
    const entradas = []; let e = null;
    for (const l of b.lineas) { if (/^[•○▪●·-]\s*/.test(l) && /^[•○▪●·]/.test(l)) { e = l.replace(/^[•○▪●·]\s*/, ''); entradas.push(e); } else if (e !== null) { entradas[entradas.length - 1] += ' ' + l; } }
    const intrastat = b.lineas.some((l) => /INTRASTAT/i.test(l));
    for (const txt of entradas) {
      const modelos = new Set();
      for (const seg of txt.split(':').slice(1)) { const m = RX_SEG.exec(seg); if (m) for (const n of m[1].matchAll(/[A-Z]\d{2}|\d{2,3}[A-Z]?/g)) modelos.add(n[0].toUpperCase()); }
      if (!modelos.size && !txt.includes(':')) { const t = /\b(\d{3})\s*$/.exec(txt); if (t) modelos.add(t[1]); }
      if (!modelos.size && intrastat && /estad[ií]stica|suministrar/i.test(txt)) modelos.add('INTRASTAT');
      if (!modelos.size) continue;
      const clave = b.f + '|' + txt.slice(0, 60) + '|' + [...modelos].sort().join(','); if (vistos.has(clave)) continue; vistos.add(clave);
      eventos.push({ f: b.f, ini: b.ini, modelos: [...modelos].sort(), texto: txt.split(':')[0].trim().slice(0, 160) });
    }
  }
  eventos.sort((a, b) => a.f.localeCompare(b.f));
  return { ej, eventos };
}
