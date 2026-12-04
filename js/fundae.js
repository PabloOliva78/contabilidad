// Cursos bonificados de FUNDAE: se enlazan el «Listado de grupos formativos» (fechas) y el «Listado de costes» (importe bonificado)
// por el código AAFF/Grupo (p. ej. 40/1) y se reparten por meses (el mes en que acaba el grupo).
import { leerXls } from './xls.js';
const txt = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const num = (v) => (typeof v === 'number' ? v : parseFloat(txt(v).replace(/\./g, '').replace(',', '.')) || 0);
const fecha = (v) => {
  if (typeof v === 'number' && v > 20000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
  const m = txt(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
};
// Lee un .xls de FUNDAE y dice de qué listado es: { tipo: 'grupos' | 'costes', nif, razon, filas }
export function leerListadoFundae(buf) {
  const f = leerXls(buf), cab = {};
  for (const r of f.slice(0, 8)) { const k = txt(r[0]).toLowerCase(); const v = r.slice(1).map(txt).find(Boolean) || ''; if (/^nif/.test(k)) cab.nif = v; else if (/^raz[oó]n/.test(k)) cab.razon = v; else if (/^expediente/.test(k)) cab.exp = v; }
  const iG = f.findIndex((r) => /^id grupo$/i.test(txt(r[0]))), iC = f.findIndex((r) => /^tipo$/i.test(txt(r[0])) && /^c[oó]digo$/i.test(txt(r[1])));
  if (iG >= 0) {
    const h = f[iG].map((x) => txt(x).toLowerCase()), ci = (n) => h.findIndex((x) => x === n);
    return { ...cab, tipo: 'grupos', filas: f.slice(iG + 1).filter((r) => txt(r[0])).map((r) => ({ id: txt(r[ci('id grupo')]), cod: `${txt(r[ci('aaff')])}/${txt(r[ci('grupo')])}`, nombre: txt(r[ci('denominación aaff')]), inicio: fecha(r[ci('inicio')]), fin: fecha(r[ci('fin')]), estado: txt(r[ci('estado')]) })) };
  }
  if (iC >= 0) return { ...cab, tipo: 'costes', filas: f.slice(iC + 1).filter((r) => txt(r[0]) && txt(r[1])).map((r) => ({ tipoFila: txt(r[0]), cod: txt(r[1]), nombre: txt(r[3]), coste: num(r[4]) })) };
  throw new Error('No es un listado de grupos formativos ni de costes de FUNDAE');
}
// Enlaza los dos listados: un curso por grupo con su fecha de fin y su coste bonificado
export function cursosBonificados(grupos, costes) {
  const mapa = new Map(); for (const c of costes) mapa.set(c.cod, (mapa.get(c.cod) || 0) + c.coste);
  return grupos.filter((g) => mapa.has(g.cod)).map((g) => ({ ...g, coste: Math.round(mapa.get(g.cod) * 100) / 100, mes: (g.fin || g.inicio).slice(0, 7) })).sort((a, b) => a.fin.localeCompare(b.fin));
}
