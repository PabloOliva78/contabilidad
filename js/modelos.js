// Cálculo de casillas de cada modelo a partir de las líneas ya procesadas (reglas aplicadas).
import { paisDeNif } from './reglas.js';

const r2 = (x) => Math.round(x * 100) / 100;
const suma = (ls, f) => r2(ls.reduce((a, l) => a + f(l), 0));
const por = (ls, cods) => ls.filter((l) => cods.includes(l.cod));

// ---------------- 303 ----------------
// Asignación código -> casilla (base, tipo, cuota). null = casilla por confirmar con el usuario.
export const MAP303 = {
  devengado: [
    { id: '01', tipo: 4, cods: ['R.NC.SR'], c: ['01', '02', '03'] },
    { id: '04', tipo: 10, cods: ['R.NC.RD'], c: ['04', '05', '06'] },
    { id: '07', tipo: 21, cods: ['R.NC.NR'], c: ['07', '08', '09'] },
    { id: '10', cods: ['R.UE.NR', 'R.UE.RD', 'R.UE.SR', 'R.UE.NR.SR', 'R.UE.RD.SR'], c: ['10', null, '11'] },
    { id: '12', cods: ['R.ISP.NR', 'R.ISP.RD', 'S.NC.ISP.A'], c: ['12', null, '13'] },
    { id: '19', tipo: 1.4, cods: ['R.RC.RD'], c: ['19', '20', '21'] },
    { id: '22', tipo: 5.2, cods: ['R.RC.NR'], c: ['22', '23', '24'] },
    { id: '168', tipo: 0.5, cods: ['R.RC.SR'], c: ['168', '169', '170'] },
  ],
  deducible: [
    { id: '28', cods: ['S.NC.NR', 'S.NC.RD', 'S.NC.SR', 'S.NC.ISP', 'S.ISP.NR', 'S.ISP.RD'], c: ['28', '29'] },
    { id: '30', cods: ['IN.NR', 'IN.RD', 'IN.SR'], c: ['30', '31'] },
    { id: '32', cods: ['DUA', 'DUARED', 'DUALCNR', 'DUALCRED'], c: ['32', '33'] },
    { id: '36', cods: ['S.UE.NR', 'S.UE.RD', 'S.UE.SR', 'S.UE.NR.SR', 'S.UE.RD.SR'], c: ['36', '37'] },
  ],
  info: [
    { id: '59', cods: ['R.UE', 'R.UE.S'] },
    { id: '60', cods: ['R.EX'] },
    { id: '122', cods: ['R.ISP'] },
  ],
  // Sin casilla confirmada: se muestran aparte para no perderlos
  pendientes: ['R.NC.RDN', 'R.NC.SRN', 'S.NC.RDN', 'S.NC.SRN', 'R.NAC.NS', 'S.NAC.NS', 'S.EX.NR', 'S.EX.RD', 'S.EX.SR', 'S.EX.NR.SR', 'S.EX.RD.SR'],
};

export function calcular303(lineas) {
  const c = {}; // casilla -> valor
  const put = (k, v) => { if (k) c[k] = r2((c[k] || 0) + v); };
  for (const g of MAP303.devengado) {
    const ls = por(lineas, g.cods);
    put(g.c[0], suma(ls, (l) => l.base));
    if (g.c[1]) c[g.c[1]] = g.tipo;
    put(g.c[2], suma(ls, (l) => l.cuota));
  }
  for (const g of MAP303.deducible) {
    const ls = por(lineas, g.cods);
    put(g.c[0], suma(ls, (l) => l.base));
    put(g.c[1], suma(ls, (l) => l.cuota));
  }
  for (const g of MAP303.info) put(g.id, suma(por(lineas, g.cods), (l) => l.base));
  c['27'] = r2(['03', '06', '09', '11', '13', '21', '24', '170'].reduce((a, k) => a + (c[k] || 0), 0));
  c['45'] = r2(['29', '31', '33', '37'].reduce((a, k) => a + (c[k] || 0), 0));
  c['46'] = r2(c['27'] - c['45']);
  c['77'] = c['33'] || 0; // IVA importación diferido (DUA)
  const pend = {};
  for (const l of lineas) if (MAP303.pendientes.includes(l.cod)) {
    const p = pend[l.cod] || (pend[l.cod] = { cod: l.cod, n: 0, base: 0, cuota: 0 });
    p.n++; p.base = r2(p.base + l.base); p.cuota = r2(p.cuota + l.cuota);
  }
  return { c, pendientes: Object.values(pend) };
}

// ---------------- 349 ----------------
export const CLAVE349 = (cod) => {
  if (cod === 'R.UE') return 'E';
  if (cod === 'R.UE.S') return 'S';
  if (/^S\.UE\.(NR|RD|SR)\.SR$/.test(cod)) return 'I';
  if (/^S\.UE\.(NR|RD|SR)$/.test(cod)) return 'A';
  return null;
};

export function calcular349(lineas, terceros) {
  const ops = new Map(), avisos = [];
  for (const l of lineas) {
    const k = CLAVE349(l.cod);
    if (!k) continue;
    const nif = l.nif.toUpperCase();
    const pais = (terceros[nif] && terceros[nif].pais) || paisDeNif(nif);
    const clave = (pais || '??') + '|' + nif + '|' + k;
    const corto = /^[A-Z]{2}/.test(nif) && pais && ['EL', 'GR'].includes(nif.slice(0, 2)) === false && nif.startsWith(pais) ? nif.slice(2) : nif;
    const o = ops.get(clave) || { pais, nif, corto, nombre: l.nombre, clave: k, base: 0, n: 0 };
    o.base = r2(o.base + l.base); o.n++;
    ops.set(clave, o);
  }
  const lista = [...ops.values()].sort((a, b) => a.clave.localeCompare(b.clave) || a.nif.localeCompare(b.nif));
  for (const o of lista) if (!o.pais) avisos.push(o);
  return {
    ops: lista, avisos,
    operadores: new Set(lista.map((o) => o.nif)).size,
    importe: r2(lista.reduce((a, o) => a + o.base, 0)),
  };
}

// ---------------- 111 / 115 / 123 ----------------
function porPerceptor(ls) {
  const m = new Map();
  for (const l of ls) {
    const p = m.get(l.nif) || { nif: l.nif, nombre: l.nombre, base: 0, ret: 0 };
    p.base = r2(p.base + l.base); p.ret = r2(p.ret + Math.abs(l.cuota));
    m.set(l.nif, p);
  }
  return [...m.values()];
}
export function calcular111(lineas) {
  const ls = por(lineas, ['I.PR.GN', 'I.PR.PRA']), p = porPerceptor(ls);
  return { perceptores: p, n: p.length, base: suma(p, (x) => x.base), ret: suma(p, (x) => x.ret) };
}
export function calcular115(lineas) {
  const p = porPerceptor(por(lineas, ['I.ALQ']));
  return { perceptores: p, n: p.length, base: suma(p, (x) => x.base), ret: suma(p, (x) => x.ret) };
}
export function calcular123(lineas) {
  const p = porPerceptor(por(lineas, ['I.DV', 'I.DV.E', 'I.INT']));
  return { perceptores: p, n: p.length, base: suma(p, (x) => x.base), ret: suma(p, (x) => x.ret) };
}
