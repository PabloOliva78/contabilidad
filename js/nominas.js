// Lectura del Excel "CONTABILIDAD COSTES SALARIALES GRUPO HEROGRA <MES> <AÑO>": una hoja por empresa (el nombre de la hoja
// son las siglas de la empresa) con el resumen contable de la nómina por centros y una columna de totales.
export const MESES_N = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
export const MES_TXT = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// concepto de la fila -> clave canónica (para los resúmenes)
const CLAVES = [
  [/T\.? ?DEVENGADO/i, 'dev'], [/DTO\.? ?S\.? ?S/i, 'ss'], [/^I\.? ?R\.? ?P\.? ?F\.?$/i, 'irpf'], [/LIQUIDO/i, 'liq'],
  [/BASE ?IRPF/i, 'base'], [/TOTAL ?S\.? ?S/i, 'totss'],
];
export const COLS_RESUMEN = [['dev', 'T. devengado'], ['ss', 'Dto. S.S.'], ['irpf', 'I.R.P.F.'], ['liq', 'Líquido'], ['base', 'Base IRPF'], ['totss', 'Total S.S.']];
const txt = (x) => (x === null || x === undefined ? '' : String(x).trim());
const num = (x) => (typeof x === 'number' ? x : parseFloat(String(x ?? '').replace(',', '.')) || 0);
const r2 = (x) => Math.round(x * 100) / 100;

export function mesDeNombre(nombre) {
  const up = nombre.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const i = MESES_N.findIndex((m) => up.includes(m));
  const y = (/\b(20\d{2})\b/.exec(nombre) || [])[1];
  return { mes: i >= 0 ? i + 1 : 0, ej: y ? +y : 0 };
}

export function leerNominas(hojas, archivo) {
  const fn = mesDeNombre(archivo), out = [];
  for (const h of hojas) {
    const R = (n) => h.filas[n - 1] || [];
    const empresa = txt(R(1)[0]);
    if (!empresa) continue;
    // mes y ejercicio: del nombre del archivo; si no, de la fila 3 de la hoja
    const f3 = R(3), mesHoja = MESES_N.findIndex((m) => txt(f3[0]).toUpperCase() === m) + 1;
    const mes = fn.mes || mesHoja, ej = fn.ej || num(f3[1]);
    // fila de cabecera de centros: la primera (filas 4-8) cuya columna B empieza por CENTRO
    let L = 0; for (let n = 4; n <= 8; n++) if (R(n).some((c, j) => j > 0 && /^CENTRO/i.test(txt(c)))) { L = n; break; }
    if (!L || !mes || !ej) continue;
    const cab = [R(L), R(L + 1), R(L + 2)];
    // columna de totales: la que diga TOTALES en la cabecera
    let colT = -1; R(L).forEach((c, j) => { if (j > 0 && /^TOTALES$/i.test(txt(c)) && colT < 0) colT = j; });
    const centros = [];
    R(L).forEach((c, j) => { if (j > 0 && txt(c) && j !== colT) centros.push({ j, c: txt(c), n: txt(R(L + 1)[j]).replace(/^TOTALES$/i, ''), cod: txt(R(L + 2)[j]) }); });
    // filas de datos: desde la primera con concepto hasta TOTAL S.S.
    const filas = [];
    let ini = L + 1; while (ini <= h.filas.length && !(txt(R(ini)[0]))) ini++;
    for (let n = ini; n <= h.filas.length; n++) {
      const etq = txt(R(n)[0]); if (!etq) continue;
      const v = centros.map((c) => num(R(n)[c.j]));
      const t = colT >= 0 && R(n)[colT] !== null && R(n)[colT] !== undefined ? num(R(n)[colT]) : r2(v.reduce((a, x) => a + x, 0));
      const clave = (CLAVES.find(([re]) => re.test(etq)) || [])[1] || '';
      filas.push({ k: etq, id: clave, v: v.map(r2), t: r2(t) });
      if (clave === 'totss') break;
    }
    if (!filas.some((f) => f.id === 'base')) continue;
    out.push({ siglas: txt(h.nombre), empresa: empresa.replace(/\s+/g, ' '), ej, mes, archivo, centros: centros.map(({ c, n, cod }) => ({ c, n, cod })), filas });
  }
  return out;
}

export const clave = (r) => `${r.siglas}|${r.ej}-${String(r.mes).padStart(2, '0')}`;
export const tot = (r, id) => { const f = r.filas.find((x) => x.id === id); return f ? f.t : null; };
