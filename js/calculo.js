// Resumen contable de una cuenta: para cada mes, el valor de cada una de sus 12 columnas según lo configurado
// (siglas de los asientos, tipo de operación, fórmula, nómina o impuesto de origen y mes del importe).
//   · «Saldo cuenta» y «Acumulado» van sumando: parten del saldo real de los ejercicios anteriores (todos los movimientos
//     del mayor anteriores al 1 de enero) y suman cada mes, así que el saldo de la cuenta refleja la realidad.
import { prefijoAsiento } from './mayor.js';

const r2 = (x) => Math.round(x * 100) / 100;
const partes = (s) => String(s || '').split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
export const FORMULA_OK = /^[+-]?C(?:[1-9]|1[0-2])(?:[+-]C(?:[1-9]|1[0-2]))*$/;
const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const FLUJO = ['Debe', 'Haber', 'Suma', 'Resta', 'Importe de nómina', 'Importe de impuesto', 'Fórmula del mes'];
// columnas «Fórmula del mes»: se calculan con los valores de las demás columnas del mismo mes (sin acumular); dos pasadas por si unas dependen de otras
function aplicarFormulas(cols, vals, ovMes) {
  for (let pasada = 0; pasada < 2; pasada++) cols.forEach((c, i) => { if (c.tipo === 'Fórmula del mes' && c.form) { const v = evaluar(c.form, vals); if (v !== null) vals[i] = ovMes && ovMes[i] !== undefined ? ovMes[i] : v; } else if (c.tipo === 'Fórmula del mes' && ovMes && ovMes[i] !== undefined) vals[i] = ovMes[i]; });
}

// valor de una fórmula del tipo C1+C2-C3 con los valores de la fila (los vacíos cuentan como 0)
export function evaluar(form, vals) {
  const f = String(form || '').toUpperCase().replace(/\s+/g, '');
  if (!FORMULA_OK.test(f)) return null;
  let t = 0;
  for (const m of f.matchAll(/([+-]?)C(\d+)/g)) t += (m[1] === '-' ? -1 : 1) * (vals[+m[2] - 1] || 0);
  return r2(t);
}

const mesDe = (fecha, ej) => (String(fecha).slice(0, 4) === String(ej) ? +String(fecha).slice(5, 7) : 0);

// valores de las columnas de movimientos (Debe, Haber, Suma, Resta) para un conjunto de asientos
function valoresAsientos(cols, pool) {
  return cols.map((c) => {
    const t = c.tipo || '';
    if (!['Debe', 'Haber', 'Suma', 'Resta'].includes(t)) return null;
    const sg = partes(c.sig);
    const sel = sg.length ? pool.filter((x) => sg.some((s) => x.pref.startsWith(s))) : pool;
    const debe = sel.reduce((a, x) => a + x.m.debe, 0), haber = sel.reduce((a, x) => a + x.m.haber, 0);
    return r2(t === 'Debe' ? debe : t === 'Haber' ? haber : t === 'Suma' ? debe + haber : -(debe + haber));
  });
}

// movs: movimientos de la cuenta (ya filtrados por cuenta y empresa); cols: las 12 columnas configuradas
// origen: { nomina(mes, concepto), impuesto(nombre, mes) } con mes 1..12 del ejercicio (el llamador resuelve el año si se sale de 1..12)
export function calcularCuenta({ movs, cols, sigla, ej, desfase = 0, origen, origenAnt, ov }) {
  const conPref = movs.map((m) => ({ m, pref: prefijoAsiento(m, sigla).toUpperCase() }));
  const esAcum = (c) => c.tipo === 'Saldo cuenta' || c.tipo === 'Acumulado';
  // recorre los 12 meses de un ejercicio partiendo de los acumulados con que empieza (saldo y acumulado van sumando mes a mes)
  const correr = (y, acum0, org) => {
    const acum = acum0.slice(), filas = [];
    for (let mes = 1; mes <= 12; mes++) {
      const delMes = conPref.filter((x) => mesDe(x.m.fecha, y) === mes);
      const vals = valoresAsientos(cols, delMes);
      // columnas con «mes de los movimientos = mes siguiente»: los pagos de diciembre, por ejemplo, son los contabilizados en enero
      if (cols.some((c) => c.mov === 'sig')) {
        const delSig = conPref.filter((x) => (mes === 12 ? mesDe(x.m.fecha, y + 1) === 1 : mesDe(x.m.fecha, y) === mes + 1));
        const vSig = valoresAsientos(cols, delSig);
        cols.forEach((c, i) => { if (c.mov === 'sig' && ['Debe', 'Haber', 'Suma', 'Resta'].includes(c.tipo)) vals[i] = vSig[i]; });
      }
      const saldoMes = r2(delMes.reduce((p, x) => p + x.m.debe - x.m.haber, 0));
      cols.forEach((c, i) => {
        const t = c.tipo || '';
        if (t === 'Importe de nómina' && c.nomi && org && org.nomina) vals[i] = org.nomina(mes + desfase, c.nomi);
        else if (t === 'Importe de impuesto' && c.imp && org && org.impuesto) vals[i] = org.impuesto(c.imp, mes + desfase);
      });
      const ovMes = (ov && ov[`${y}-${String(mes).padStart(2, '0')}`]) || {}; // importes escritos a mano en el resumen
      cols.forEach((c, i) => { if (ovMes[i] !== undefined && (c.tipo === 'Importe de nómina' || c.tipo === 'Importe de impuesto')) vals[i] = ovMes[i]; });
      aplicarFormulas(cols, vals, ovMes);
      cols.forEach((c, i) => {
        if (esAcum(c)) { const mov = c.form ? evaluar(c.form, vals) : saldoMes; acum[i] = ovMes[i] !== undefined ? ovMes[i] : r2(acum[i] + (mov || 0)); vals[i] = acum[i]; }
      });
      filas.push({ mes, vals, hay: delMes.length });
    }
    return { filas, acum };
  };
  // apertura: se recorren, año a año, los ejercicios anteriores con las mismas columnas y fórmulas (nóminas e impuestos incluidos),
  // así el acumulado de una columna de diferencias arrastra las diferencias reales de cada año y no un cálculo global sin nóminas
  const años = [...new Set(conPref.map((x) => +String(x.m.fecha).slice(0, 4)).filter((y) => y && y < +ej))].sort((p, q) => p - q);
  let acum = cols.map(() => 0);
  for (const y of años) acum = correr(y, acum, origenAnt ? origenAnt(y) : origen).acum;
  const apertura = acum.slice();
  const { filas, acum: fin } = correr(+ej, acum, origen);
  const total = cols.map((c, i) => (FLUJO.includes(c.tipo) ? r2(filas.reduce((p, f) => p + (f.vals[i] || 0), 0)) : esAcum(c) ? fin[i] : null));
  return { filas, total, apertura };
}

// Agrupa los 12 meses en meses, trimestres, el año o los periodos del 202. Las columnas de movimientos suman; el saldo y el acumulado toman el valor del último mes del periodo.
export const GRUPOS = {
  Meses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => [MES[m - 1], [m]]),
  Trimestres: [['1T', [1, 2, 3]], ['2T', [4, 5, 6]], ['3T', [7, 8, 9]], ['4T', [10, 11, 12]]],
  Años: [['Ejercicio', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]],
  'Periodos del 202': [['1P · abril', [1, 2, 3]], ['2P · octubre', [1, 2, 3, 4, 5, 6, 7, 8, 9]], ['3P · diciembre', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]],
};
export function agrupar(filas, cols, tipoPeriodo) {
  const grupos = GRUPOS[tipoPeriodo] || GRUPOS.Meses;
  return grupos.map(([etiqueta, meses]) => ({
    etiqueta,
    vals: cols.map((c, i) => {
      const vs = meses.map((m) => filas[m - 1].vals[i]);
      if (c.tipo === 'Saldo cuenta' || c.tipo === 'Acumulado') return vs[vs.length - 1];
      if (!FLUJO.includes(c.tipo)) return null;
      const hay = vs.filter((v) => v !== null && v !== undefined);
      return hay.length ? r2(hay.reduce((a, v) => a + v, 0)) : null;
    }),
  }));
}
