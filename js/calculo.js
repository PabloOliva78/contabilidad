// Resumen contable de una cuenta: para cada mes, el valor de cada una de sus 12 columnas según lo configurado
// (siglas de los asientos, tipo de operación, fórmula, nómina o impuesto de origen y mes del importe).
import { prefijoAsiento } from './mayor.js';

const r2 = (x) => Math.round(x * 100) / 100;
const partes = (s) => String(s || '').split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
export const FORMULA_OK = /^[+-]?C(?:[1-9]|1[0-2])(?:[+-]C(?:[1-9]|1[0-2]))*$/;

// valor de una fórmula del tipo C1+C2-C3 con los valores de la fila (los vacíos cuentan como 0)
export function evaluar(form, vals) {
  const f = String(form || '').toUpperCase().replace(/\s+/g, '');
  if (!FORMULA_OK.test(f)) return null;
  let t = 0;
  for (const m of f.matchAll(/([+-]?)C(\d+)/g)) t += (m[1] === '-' ? -1 : 1) * (vals[+m[2] - 1] || 0);
  return r2(t);
}

// mes (1-12) de una fecha «YYYY-MM-DD» si cae en el ejercicio
const mesDe = (fecha, ej) => (String(fecha).slice(0, 4) === String(ej) ? +String(fecha).slice(5, 7) : 0);

// movs: movimientos de la cuenta (ya filtrados por cuenta y empresa); cols: las 12 columnas configuradas
// origen: { nomina(mes, concepto), impuesto(nombre, mes) } con mes 1..12 del ejercicio (puede salir de 1..12: el llamador resuelve el año)
export function calcularCuenta({ movs, cols, sigla, ej, desfase = 0, origen }) {
  const filas = [];
  const acum = cols.map(() => 0);
  const conPref = movs.map((m) => ({ m, pref: prefijoAsiento(m, sigla).toUpperCase() }));
  for (let mes = 1; mes <= 12; mes++) {
    const delMes = conPref.filter((x) => mesDe(x.m.fecha, ej) === mes);
    const vals = cols.map(() => null);
    const saldoMes = r2(delMes.reduce((a, x) => a + x.m.debe - x.m.haber, 0));
    // 1) columnas que salen de los asientos, de la nómina o de los impuestos
    cols.forEach((c, i) => {
      const t = c.tipo || '';
      if (t === 'Debe' || t === 'Haber' || t === 'Suma' || t === 'Resta') {
        const sg = partes(c.sig);
        const sel = sg.length ? delMes.filter((x) => sg.some((s) => x.pref.startsWith(s))) : delMes;
        const debe = sel.reduce((a, x) => a + x.m.debe, 0), haber = sel.reduce((a, x) => a + x.m.haber, 0);
        vals[i] = r2(t === 'Debe' ? debe : t === 'Haber' ? haber : t === 'Suma' ? debe + haber : -(debe + haber));
      } else if (t === 'Importe de nómina' && c.nomi && origen && origen.nomina) {
        vals[i] = origen.nomina(mes + desfase, c.nomi);
      } else if (t === 'Importe de impuesto' && c.imp && origen && origen.impuesto) {
        vals[i] = origen.impuesto(c.imp, mes + desfase);
      }
    });
    // 2) saldo del mes y acumulado (con su fórmula; sin fórmula, el saldo de los asientos del mes)
    cols.forEach((c, i) => {
      if (c.tipo === 'Saldo cuenta') vals[i] = c.form ? evaluar(c.form, vals) : saldoMes;
    });
    cols.forEach((c, i) => {
      if (c.tipo === 'Acumulado') { const v = c.form ? evaluar(c.form, vals) : saldoMes; acum[i] = r2(acum[i] + (v || 0)); vals[i] = acum[i]; }
    });
    filas.push({ mes, vals, hay: delMes.length });
  }
  const total = cols.map((c, i) => (['Debe', 'Haber', 'Suma', 'Resta', 'Importe de nómina', 'Importe de impuesto'].includes(c.tipo) ? r2(filas.reduce((a, f) => a + (f.vals[i] || 0), 0)) : c.tipo === 'Saldo cuenta' ? r2(filas.reduce((a, f) => a + (f.vals[i] || 0), 0)) : c.tipo === 'Acumulado' ? acum[i] : null));
  return { filas, total };
}
