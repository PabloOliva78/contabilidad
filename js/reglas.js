// Reglas de códigos de impuestos D365 por libro (definidas por el usuario). Cualquier otro código = AVISO.
const L = (s) => new Set(s.trim().split(/\s+/));

export const AUTOREPERCUTIDOS = L('S.NC.ISP.A R.ISP.NR R.ISP.RD R.UE.NR R.UE.NR.SR R.UE.RD R.UE.RD.SR R.UE.SR');
export const OK_REPERCUTIDOS = new Set([
  ...L('R.UE R.UE.S R.EX R.ISP R.NC.EX R.NAC.NS R.NC.NR R.NC.RD R.NC.SR R.NC.RDN R.NC.SRN R.RC.NR R.RC.RD R.RC.SR R.I.ALQ R.I.INT'),
  ...AUTOREPERCUTIDOS,
]);
export const OK_SOPORTADOS = L(`S.NC.NR S.NC.RD S.NC.RDN S.NC.SR S.NC.SRN S.NC.EX S.NC.ISP S.ISP.NR S.ISP.RD IN.NR IN.RD
  DUA DUARED DUALCNR DUALCRED S.UE.NR S.UE.NR.SR S.UE.RD S.UE.RD.SR S.UE.SR S.EX.NR S.EX.NR.SR S.EX.RD S.EX.RD.SR S.EX.SR
  S.NAC.NS I.PR.GN I.PR.PRA I.PR.SR I.ALQ I.INT I.DV I.DV.E`);

// Erratas habituales al escribir los códigos
const ALIAS = { 'I.DVE': 'I.DV.E', 'S.N.ISCP': 'S.NC.ISP', 'R.I.IALQ': 'R.I.ALQ' };

export const DESCRIPCION = {
  'R.NC.NR': 'Nacional 21 %', 'R.NC.RD': 'Nacional 10 %', 'R.NC.RDN': 'Nacional 5 %', 'R.NC.SR': 'Nacional 4 %', 'R.NC.SRN': 'Nacional 2 %',
  'R.RC.NR': 'Recargo equivalencia 5,2 %', 'R.RC.RD': 'Recargo equivalencia 1,4 %', 'R.RC.SR': 'Recargo equivalencia 0,5 %',
  'R.NC.EX': 'Exenta art. 20', 'R.EX': 'Exportación art. 21', 'R.UE': 'Entrega intracomunitaria de bienes', 'R.UE.S': 'Entrega intracomunitaria de servicios',
  'R.ISP': 'Inversión sujeto pasivo (emitida)', 'R.NAC.NS': 'No sujeta arts. 7-14',
  'R.UE.NR': 'Autorrepercutido adq. UE bienes 21 %', 'R.UE.RD': 'Autorrepercutido adq. UE bienes 10 %', 'R.UE.SR': 'Autorrepercutido adq. UE bienes 4 %',
  'R.UE.NR.SR': 'Autorrepercutido adq. UE servicios 21 %', 'R.UE.RD.SR': 'Autorrepercutido adq. UE servicios 10 %',
  'R.ISP.NR': 'Autorrepercutido ISP 21 %', 'R.ISP.RD': 'Autorrepercutido ISP 10 %', 'S.NC.ISP.A': 'Autorrepercutido ISP',
  'R.I.ALQ': 'Retención alquiler sufrida', 'R.I.INT': 'Retención intereses sufrida',
  'S.NC.NR': 'Nacional 21 %', 'S.NC.RD': 'Nacional 10 %', 'S.NC.RDN': 'Nacional 5 %', 'S.NC.SR': 'Nacional 4 %', 'S.NC.SRN': 'Nacional 2 %',
  'S.NC.EX': 'Nacional exento', 'S.NC.ISP': 'ISP soportada', 'S.ISP.NR': 'ISP 21 %', 'S.ISP.RD': 'ISP 10 %',
  'IN.NR': 'Bienes inversión 21 %', 'IN.RD': 'Bienes inversión 10 %', 'IN.SR': 'Bienes inversión 4 %',
  'DUA': 'IVA importación diferido 21 %', 'DUARED': 'IVA importación diferido 10 %', 'DUALCNR': 'DUA complementaria 21 %', 'DUALCRED': 'DUA complementaria 10 %',
  'S.UE.NR': 'Adq. UE bienes 21 %', 'S.UE.RD': 'Adq. UE bienes 10 %', 'S.UE.SR': 'Adq. UE bienes 4 %',
  'S.UE.NR.SR': 'Adq. UE servicios 21 %', 'S.UE.RD.SR': 'Adq. UE servicios 10 %',
  'S.EX.NR': 'Importación 21 %', 'S.EX.RD': 'Importación 10 %', 'S.EX.SR': 'Importación 4 %',
  'S.EX.NR.SR': 'Servicios importación no sujetos (localización)', 'S.EX.RD.SR': 'Servicios importación no sujetos (localización)',
  'S.NAC.NS': 'No sujeto', 'I.PR.GN': 'Retención profesionales 15 %', 'I.PR.PRA': 'Retención profesionales 7 %', 'I.PR.SR': 'Retención profesionales (I.PR.SR)',
  'I.ALQ': 'Retención alquiler 19 %', 'I.INT': 'Retención intereses 19 %', 'I.DV': 'Retención dividendos 19 %', 'I.DV.E': 'Dividendos exentos',
};

// Causas de exención del SII (art. de la Ley del IVA)
export const CAUSAS_EXENCION = {
  'E1': 'Exenta por el art. 20 (operaciones interiores exentas: sanitarias, educativas, sociales…)',
  'E2': 'Exenta por el art. 21 (exportaciones de bienes fuera de la UE)',
  'E3': 'Exenta por el art. 22 (operaciones asimiladas a la exportación: buques, aeronaves, tráfico internacional)',
  'E4': 'Exenta por los arts. 23 y 24 (zonas francas, depósitos temporales y regímenes aduaneros)',
  'E5': 'Exenta por el art. 25 (entregas intracomunitarias de bienes)',
  'E6': 'Exenta por otras causas / exenciones diversas',
  'Art. 84.1.2º.c': 'Inversión del sujeto pasivo (art. 84.Uno.2º.c LIVA): casilla 122 del 303',
  'N.S.R.L.': 'No sujeta por reglas de localización',
  'Art. 7-14': 'No sujeta (arts. 7 y 14 de la Ley del IVA): no se declara en el 303',
};
// exención que se espera según el código (la línea puede sobrescribirla a mano) — misma regla que ContaGestión
export function causaExencion(cod) {
  const c = String(cod || '').toUpperCase();
  if (/^R\.(NC|RC)\.EX/.test(c)) return 'E1';
  if (c === 'R.EX' || c.startsWith('R.EX.')) return 'E2';
  if (c === 'R.ISP') return 'Art. 84.1.2º.c';
  if (c === 'R.UE') return 'E5';
  if (c === 'R.UE.S' || c === 'S.EX.NR.SR' || c === 'S.EX.RD.SR') return 'N.S.R.L.';
  if (/^R\.NAC\.NS/.test(c)) return 'Art. 7-14';
  return '';
}// cómo se declara la operación según su código (criterio de ContaGestión)
export function tratamiento(libro, cod) {
  const c = String(cod || '').toUpperCase(), tp = c.match(/\.(NR|RD|SR|RDN|SRN)(\.SR)?$/), iva = tp ? { NR: 21, RD: 10, SR: 4, RDN: 5, SRN: 2 }[tp[1]] : null;
  if (libro === 'R') {
    if (c === 'R.EX' || c.startsWith('R.EX.')) return 'Exenta (exportación)';
    if (c === 'R.UE') return 'Entrega intracomunitaria exenta';
    if (c === 'R.UE.S') return 'No sujeta por localización';
    if (/^R\.UE\./.test(c) || /^R\.ISP\./.test(c) || c === 'S.NC.ISP.A') return 'Autorrepercutida (ISP / adq. UE)';
    if (c === 'R.ISP') return 'Inversión del sujeto pasivo (S2)';
    if (/^R\.(NC|RC)\.EX/.test(c)) return 'Exenta';
    if (c === 'R.NAC.NS') return 'No sujeta';
    if (/^R\.(NC|RC)\./.test(c) && iva) return `Sujeta no exenta ${iva} %`;
    if (/^R\.I\./.test(c)) return 'Retención sufrida';
    return '';
  }
  if (/^S\.UE\./.test(c)) return `Adq. intracomunitaria${iva ? ' ' + iva + ' %' : ''}`;
  if (/^S\.ISP\./.test(c) || c === 'S.NC.ISP') return 'Inversión del sujeto pasivo';
  if (/^IN\./.test(c) && iva) return `Bien de inversión ${iva} %`;
  if (/^DUA/.test(c)) return 'Importación (IVA diferido)';
  if (/^S\.EX\./.test(c)) return 'Importación / no sujeta localización';
  if (c === 'S.NC.EX') return 'Exenta';
  if (c === 'S.NAC.NS') return 'No sujeta';
  if (/^S\.NC\./.test(c) && iva) return `Sin ISP ${iva} %`;
  if (/^I\./.test(c)) return 'Retención';
  return '';
}

export const PAISES_UE =L('AT BE BG CY CZ DE DK EE EL ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK XI');

export function paisDeNif(nif) {
  const m = /^([A-Z]{2})/.exec((nif || '').toUpperCase());
  if (!m || m[1] === 'ES') return null;
  return PAISES_UE.has(m[1]) ? (m[1] === 'GR' ? 'EL' : m[1]) : null;
}

export function fechaExcel(n) {
  if (n == null || n === '') return '';
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(+n) * 86400000);
  return d.toISOString().slice(0, 10);
}

// Convierte las filas del xlsx de D365 en líneas. Cabeceras (desplazadas en D365): Origen=Base, Valor=%.
export function filasALineas(filas, origen) {
  const out = [];
  for (const r of filas.slice(1)) {
    if (!r || r[10] == null) continue;
    const cod = String(r[10]).trim();
    out.push({
      reg: +r[0], asiento: r[1] || '', doc: r[2] || '', fecha: fechaExcel(r[3]), fechaFac: fechaExcel(r[4]),
      nif: (r[5] || '').trim(), nombre: (r[6] || '').trim(),
      base: +r[7] || 0, pct: +r[8] || 0, cuota: +r[9] || 0,
      cod: ALIAS[cod] || cod, libro: /repercut/i.test(r[11] || '') ? 'R' : 'S', origen,
    });
  }
  return out;
}

const sg = (x) => (x < 0 ? -1 : 1);
const igual = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) < 0.015;

// Aplica las reglas. No modifica los datos originales: devuelve copias con "cambios" y la lista de avisos.
export function procesar(lineas) {
  const gemelos = new Map();
  for (const l of lineas) {
    if (l.libro === 'S' && l.cod.startsWith('S.') && !AUTOREPERCUTIDOS.has(l.cod)) {
      const k = l.asiento + '|' + l.doc;
      (gemelos.get(k) || gemelos.set(k, []).get(k)).push(l);
    }
  }
  const res = [], avisos = [];
  for (const o of lineas) {
    const l = { ...o, cambios: [] };
    if (AUTOREPERCUTIDOS.has(l.cod)) {
      if (l.libro !== 'R') { l.libro = 'R'; l.cambios.push('Pasado a libro repercutidos'); }
      const g = (gemelos.get(l.asiento + '|' + l.doc) || []).find((x) => igual(x.base, l.base));
      if (g) {
        const sb = sg(g.base), sc = g.cuota !== 0 ? sg(g.cuota) : sg(l.cuota);
        const nb = sb * Math.abs(l.base), nc = sc * Math.abs(l.cuota), np = sc * Math.abs(l.pct);
        if (nb !== l.base || nc !== l.cuota) l.cambios.push('Signo igualado al soportado (' + g.cod + ')');
        l.base = nb; l.cuota = nc; l.pct = np;
      } else {
        avisos.push({ tipo: 'Autorrepercutido sin línea gemela en soportado', l });
      }
    } else if ((l.cod === 'I.ALQ' || l.cod === 'I.INT') && l.libro === 'R') {
      l.cambios.push('Renombrado ' + l.cod + ' → R.' + l.cod);
      l.cod = 'R.' + l.cod;
    }
    const ok = l.libro === 'R' ? OK_REPERCUTIDOS : OK_SOPORTADOS;
    if (!ok.has(l.cod)) {
      avisos.push({ tipo: 'Código fuera de la lista del libro de ' + (l.libro === 'R' ? 'repercutidos' : 'soportados'), l });
    }
    res.push(l);
  }
  return { lineas: res, avisos };
}
