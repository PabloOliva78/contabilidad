// Centros de coste (dimensión) de cada centro de trabajo de cada empresa, para las nóminas.
// Origen: «CENTRO COSTES POR EMPRESA.xlsx», tal como ya los tiene la aplicación ContaGestión.
const CENTROS_COSTE = {
  HER: { 'PRACTICAS FORMATIVAS': 'ES016', 'SOCIEDAD': 'ES012HER', 'COMERCIAL OFICINA SEVILLA': 'ES014HER', 'COMERCIAL OFICINA GRANADA': 'ES015HER', 'DIRECCION FABRICA': 'EF200' },
  ESP: { 'PRACTICAS FORMATIVAS': 'ES016', 'COMERCIAL OFICINA GRANADA': 'ES014', 'FABRICACION GENERAL': 'CP430', 'FABRICACION COBRE': 'CP400', 'ENVASADORA SOLIDOS': 'CP420', 'ENVASADORA LIQUIDOS': 'CP410', 'COORDINADORES CALIDAD': 'ES016' },
  HIS: { 'COMERCIAL OFICINA SEVILLA': 'ES012HIS', 'ADMINISTRACION Y FINANZAS': 'ES016', 'FABRICA': 'CP400HIS' },
  MAX: { 'ADMINISTRACION Y FINANZAS': 'ES016' },
  LYS: { 'DIRECCION Y ADMINISTRACION': 'ES016', 'PLANTA ENVASADO TUBULAR': 'CP420LYS', 'PLANTA ENVASADO BOCA ABIERTA': 'CP400LYS', 'PLANTA BLENDING': 'CP410LYS', 'CARRETILLAS': 'SA510LYS', 'PALAS': 'SA500LYS', 'PLANTA ENVASADO BIG-BAG': 'CP430LYS', 'ALMACEN MOTRIL': 'CP450LYS' },
  GRU: { 'PRACTICAS FORMATIVAS': 'ES016', 'SOCIEDAD': 'ES012', 'ADMINISTRACION Y FINANZAS': 'ES016', 'FABRICA FORMACION': 'ES019' },
  FER: { 'ALMACEN Y MAQUINARIA': 'CP400' },
  PDF: { 'FABRICA': 'CP400' },
  FTC: { 'ENVASADORA LIQUIDOS': 'CP410', 'PLANTA COBRE': 'CP400', 'FABRICACION Y ENVASADOS SOLIDOS': 'CP420', 'FABRICACION LIQUIDOS': 'CP430' },
  TCP: { 'PLANTA COBRE': 'CP400' },
  BSR: { 'ADMINISTRACION Y FINANZAS': 'ES016' },
};
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set(['de', 's', 'l', 'a', 'sl', 'sa', 'slu', 'sau', 'y']);
const toks = (s) => norm(s).split(' ').filter((t) => t && !STOP.has(t));

// lista por defecto de una empresa (por sus siglas): [{ n: centro de trabajo, cod: centro de coste }]
export const centrosPorDefecto = (siglas) => Object.entries(CENTROS_COSTE[String(siglas || '').toUpperCase()] || {}).map(([n, cod]) => ({ n, cod }));

// código del centro de coste de un centro de trabajo, buscando por nombre en la lista dada
export function codigoCentro(lista, nombre) {
  const t = new Set(toks(nombre));
  if (!t.size) return '';
  const k = (lista || []).find((x) => { const w = toks(x.n); return w.length && (w.every((q) => t.has(q)) || [...t].every((q) => w.includes(q))); });
  return k ? k.cod : (lista || []).length === 1 ? lista[0].cod : '';
}
