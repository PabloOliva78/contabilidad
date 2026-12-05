// Impuesto sobre Sociedades: lectura del balance de sumas y saldos (Dynamics 365) y cálculo de los modelos 200 y 202.
// Funciones puras: reciben las cuentas ya leídas y los parámetros, y devuelven los importes con su origen.
const r2 = (x) => Math.round((Number(x) || 0) * 100 + (x < 0 ? -1e-9 : 1e-9)) / 100 + 0;
const nu = (v) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')) || 0);

// Balance de sumas y saldos (MainAccount, Nombre, Saldo de apertura, Débito, Crédito, Ajustes, Saldo de cierre); deudor +, acreedor −
export function leerSYS(filas) {
  const h = filas.findIndex((f) => (f ?? []).some((c) => /^(MainAccount|cuenta)$/i.test(String(c))) && f.some((c) => /saldo de apertura/i.test(String(c))));
  if (h < 0) return null;
  const cab = Array.from(filas[h], (c) => String(c ?? '').toLowerCase());
  const col = (re) => cab.findIndex((c) => re.test(c));
  const ix = { cta: col(/mainaccount|^cuenta/), nom: col(/nombre/), ape: col(/saldo de apertura/), deb: col(/d[eé]bito/), cre: col(/cr[eé]dito/), aju: col(/ajustes/), cie: col(/saldo de cierre/) };
  const cuentas = filas.slice(h + 1).filter((f) => f && /^\d{3,}$/.test(String(f[ix.cta] ?? ''))).map((f) => {
    const apertura = nu(f[ix.ape]), debe = nu(f[ix.deb]), haber = nu(f[ix.cre]), ajustes = ix.aju >= 0 ? nu(f[ix.aju]) : 0;
    return { cuenta: String(f[ix.cta]), nombre: String(f[ix.nom] ?? ''), apertura, debe, haber, ajustes, cierre: ix.cie >= 0 ? nu(f[ix.cie]) : 0, previo: r2(apertura + debe - haber + ajustes) };
  });
  return cuentas.length ? cuentas : null;
}

// Saldo antes de las transacciones de cierre de las cuentas que empiezan por alguno de los prefijos (menos las que empiezan por los excluidos)
export const saldo = (cuentas, pref, campo = 'previo', excl = []) => r2((cuentas || []).filter((c) => pref.some((p) => c.cuenta.startsWith(p)) && !excl.some((p) => c.cuenta.startsWith(p))).reduce((a, c) => a + c[campo], 0));
const variacion = (cuentas, pref, excl = []) => r2(saldo(cuentas, pref, 'previo', excl) - saldo(cuentas, pref, 'apertura', excl));

// Límite de la compensación de bases imponibles negativas (art. 26 LIS): 70 % / 50 % / 25 % de la base previa según la cifra de negocios, y siempre hasta 1.000.000 €
export function limiteBin(basePrevia, cifra) {
  if (basePrevia <= 0) return 0;
  const pct = cifra >= 60e6 ? 0.25 : cifra >= 20e6 ? 0.5 : 0.7;
  return r2(Math.max(1e6, basePrevia * pct));
}

// Resultado contable (beneficio +) de las cuentas de los grupos 6 y 7, el gasto por impuesto (63) y la cifra de negocios (70)
export function resultadoContable(cuentas) {
  const res = r2(-saldo(cuentas, ['6', '7'])), imp = saldo(cuentas, ['630', '633', '638']), cifra = r2(-saldo(cuentas, ['70']));
  return { resultado: res, impuesto: imp, antesImp: r2(res + imp), cifra, corriente: saldo(cuentas, ['6300']), diferido: saldo(cuentas, ['6301']) };
}

// Ajustes por diferencias temporarias que se deducen del balance: variación del año de 4740 (activos) y 479 (pasivos) dividida por el tipo
export function temporarias(cuentas, tipo) {
  const act = variacion(cuentas, ['4740']), pas = variacion(cuentas, ['479']), neto = r2((act + pas) / tipo);
  return { activo: act, pasivo: pas, aumento: neto > 0 ? neto : 0, disminucion: neto < 0 ? -neto : 0 };
}

// Bases imponibles negativas pendientes al inicio: crédito por pérdidas a compensar (4745) de apertura dividido por el tipo
export const binPendientes = (cuentas, tipo) => Math.max(0, r2(saldo(cuentas, ['4745'], 'apertura') / tipo));

// Modelo 200: de la cuenta de pérdidas y ganancias a la cuota diferencial. P trae lo que el usuario escribe; lo que no escribe se saca del balance.
export function calcular200(cuentas, P = {}) {
  const tipo = P.tipo > 0 ? P.tipo : 0.25, rc = resultadoContable(cuentas), t = temporarias(cuentas, tipo);
  const v = (k, def) => (P[k] === undefined || P[k] === null || P[k] === '' ? def : nu(P[k]));
  const aumPerm = v('aumPerm', 0), disPerm = v('disPerm', 0), aumTemp = v('aumTemp', t.aumento), disTemp = v('disTemp', t.disminucion);
  const basePrevia = r2(rc.antesImp + aumPerm - disPerm + aumTemp - disTemp);
  const binIni = v('binIni', binPendientes(cuentas, tipo)), limite = limiteBin(basePrevia, rc.cifra);
  const binComp = v('binComp', Math.min(binIni, limite)), base = r2(basePrevia - binComp), binGenerada = base < 0 ? -base : 0;
  const cuotaInt = r2(Math.max(0, base) * tipo), ded = v('deducciones', 0), cuotaLiq = r2(Math.max(0, cuotaInt - ded));
  const rp = retPagos(cuentas), total473 = saldo(cuentas, ['473']), pagos = v('pagosFracc', rp.pagos), ret = v('retenciones', rp.ret);
  const dif = r2(cuotaLiq - ret - pagos), cta4752 = r2(-saldo(cuentas, ['4752']));
  return { tipo, ...rc, temp: t, aumPerm, disPerm, aumTemp, disTemp, basePrevia, binIni, limite, binComp, base, binGenerada, cuotaInt, ded, cuotaLiq, total473, pagos, ret, dif,
    cta4752, difCorriente: r2(cuotaLiq - rc.corriente), difSaldo: r2(dif - cta4752), binFin: r2(binIni - binComp + binGenerada) };
}

// Porcentaje del art. 40.3: 5/7 del tipo de gravamen redondeado por defecto (17 % con el 25 %); 24 % para las entidades de cifra de negocios de 10 millones o más
export const porcentaje403 = (tipo, grande) => (grande ? 24 : Math.floor((5 / 7) * tipo * 100));

// Modelo 202 del periodo 1P, 2P o 3P. metodo: 'base' (art. 40.3) o 'cuota' (art. 40.2).
export function calcular202(cuentas, P = {}) {
  const tipo = P.tipo > 0 ? P.tipo : 0.25, v = (k, def = 0) => (P[k] === undefined || P[k] === null || P[k] === '' ? def : nu(P[k]));
  if (P.metodo === 'cuota') {
    const ci = v('ciUlt'), ded = v('dedUlt'), ret = v('retUlt'), baseC = r2(Math.max(0, ci - ded - ret)), pago = r2(baseC * 0.18);
    return { metodo: 'cuota', baseC, pct: 18, pago, ci, ded, ret };
  }
  const rc = resultadoContable(cuentas), aum = v('aum'), dis = v('dis'), basePrevia = r2(rc.antesImp + aum - dis);
  const binIni = v('binIni', binPendientes(cuentas, tipo)), limite = limiteBin(basePrevia, rc.cifra), binComp = v('binComp', Math.min(binIni, limite));
  const base = r2(Math.max(0, basePrevia - binComp)), grande = !!P.grande || rc.cifra >= 10e6, pct = porcentaje403(tipo, grande);
  const bruto = r2(base * pct / 100), minimo = grande ? r2(Math.max(0, rc.antesImp) * 0.23) : 0, tope = Math.max(bruto, minimo);
  const total473 = saldo(cuentas, ['473']), ant = v('pagosAnt'), ret = v('retenciones', Math.max(0, r2(total473 - ant)));
  const pago = r2(Math.max(0, tope - ret - ant));
  return { metodo: 'base', tipo, ...rc, aum, dis, basePrevia, binIni, limite, binComp, base, grande, pct, bruto, minimo, ret, ant, pago, total473 };
}

// Retenciones e ingresos a cuenta y pagos fraccionados: movimientos del año (debe) de la 473; la subcuenta cuyo nombre habla del 202 o de pagos fraccionados son los pagos
export function retPagos(cuentas) {
  const c473 = (cuentas || []).filter((c) => c.cuenta.startsWith('473')), esPago = (c) => /202|fraccion|pago a cuenta/i.test(c.nombre);
  const sum = (arr) => r2(arr.reduce((a, c) => a + c.debe, 0));
  return { ret: sum(c473.filter((c) => !esPago(c))), pagos: sum(c473.filter(esPago)) };
}

// Cuadre del balance con un modelo 200 presentado (cas = casillas de la liquidación: { '500': importe, ... })
export function cuadre200(cuentas, cas) {
  const rc = resultadoContable(cuentas), rp = retPagos(cuentas), c = (k) => (cas[k] === undefined ? null : cas[k]);
  const pagosM = ['601', '603', '605'].reduce((a, k) => a + (c(k) || 0), 0), is = c('301') === null ? null : r2(c('301') - (c('302') || 0));
  const f = (concepto, balance, modelo, casilla) => ({ concepto, casilla, balance: r2(balance), modelo: modelo === null ? null : r2(modelo), dif: modelo === null ? null : r2(balance - modelo) });
  return [f('Resultado de la cuenta de pérdidas y ganancias', rc.resultado, c('500'), '00500'), f('Impuesto sobre Sociedades contabilizado (63)', rc.impuesto, is, '00301 − 00302'),
    f('Resultado antes de impuestos', rc.antesImp, c('501'), '00501'), f('Retenciones e ingresos a cuenta (473)', rp.ret, c('1766'), '01766'), f('Pagos fraccionados (473 del 202)', rp.pagos, c('601') === null ? null : pagosM, '00601 + 00603 + 00605'),
    f('Impuesto sobre Sociedades contabilizado frente a la cuota líquida', rc.corriente, c('592'), '00592')];
}
// Reparto de las retenciones de la 473 por su nombre: capital mobiliario (dividendos, intereses, bancarias), arrendamientos y otras
export function retDetalle(cuentas) {
  const c473 = (cuentas || []).filter((c) => c.cuenta.startsWith('473') && !/202|fraccion|pago a cuenta/i.test(c.nombre)), s = (a) => r2(a.reduce((x, c) => x + c.debe, 0));
  const alq = c473.filter((c) => /alquil|arrend/i.test(c.nombre)), cm = c473.filter((c) => !/alquil|arrend/i.test(c.nombre) && /dividend|bancari|inter[eé]s|capital|banco|cuenta/i.test(c.nombre));
  const resto = c473.filter((c) => !alq.includes(c) && !cm.includes(c));
  return { cm: s(cm), alq: s(alq), otros: s(resto) };
}