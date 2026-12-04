// Servidor de la aplicación de contabilidad: guarda y lee los datos y documentos en una carpeta (por ejemplo
// OneDrive\CLAUDE\CONTAGESTION) y, si hay usuarios creados, exige usuario y contraseña con roles.
//
//  Uso:   node servidor.js                         arranca el servidor (carpeta en ruta.txt o variable CARPETA)
//         node servidor.js usuario <nombre> <rol>  crea o cambia un usuario (pide la contraseña)  ·  roles: admin, contable, consulta
//         node servidor.js usuarios                lista los usuarios
//  Variables opcionales (servidor de la empresa):  HOST=0.0.0.0  PUERTO=8787  ORIGEN=https://web.empresa  TOKEN=clave (solo sin usuarios)
//
//  Roles:  admin = todo, incluida la gestión de usuarios · contable = leer y escribir datos y documentos · consulta = solo leer.
//  Sin ningún usuario creado el servidor funciona como antes (con TOKEN opcional). En cuanto existe uno, hace falta iniciar sesión.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Roles: los tres básicos no se pueden borrar; se pueden crear más (roles.json) con estos permisos:
//   escribir = puede modificar datos y documentos · usuarios = puede gestionar usuarios, roles y almacenamiento (administrador)
const ROLES_BASE = {
  admin: { escribir: true, usuarios: true, descripcion: 'Todo, incluidos usuarios y almacenamiento', base: true },
  contable: { escribir: true, usuarios: false, descripcion: 'Ve y modifica datos y documentos', base: true },
  consulta: { escribir: false, usuarios: false, descripcion: 'Solo ve y consulta, no modifica nada', base: true },
};
const ROLES = Object.keys(ROLES_BASE);
function leerRoles(f) { let extra = {}; try { extra = JSON.parse(fs.readFileSync(f, 'utf8')).roles || {}; } catch { /* sin roles propios */ } return { ...extra, ...ROLES_BASE }; }
function guardarRoles(f, roles) { const o = {}; for (const [k, v] of Object.entries(roles)) if (!v.base) o[k] = v; fs.writeFileSync(f, JSON.stringify({ roles: o }, null, 2)); }
const ORIGENES = [/^https:\/\/pablooliva78\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
for (const o of String(process.env.ORIGEN || '').split(',').map((x) => x.trim()).filter(Boolean)) ORIGENES.push(new RegExp('^' + o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
const TOKEN = process.env.TOKEN || '';
const MAX = 800 * 1024 * 1024; // tamaño máximo de un documento
const SESION_HORAS = 12;

function carpetaConfigurada() {
  if (process.env.CARPETA) return process.env.CARPETA.trim();
  const f = path.join(__dirname, 'ruta.txt');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8').replace(/^﻿/, '').split(/\r?\n/)[0].trim();
  return '';
}

// ruta relativa recibida -> ruta absoluta dentro de la carpeta (nunca fuera de ella)
function resolver(raiz, ruta) {
  const partes = String(ruta || '').replace(/\\/g, '/').split('/').filter(Boolean);
  if (!partes.length || partes.some((p) => p === '..' || p === '.' || /[<>:"|?*\u0000-\u001f]/.test(p))) return null;
  const abs = path.resolve(raiz, ...partes);
  return abs.startsWith(path.resolve(raiz) + path.sep) ? abs : null;
}

// ---- usuarios (contraseñas con scrypt; nunca se guardan en claro) ----
const hashClave = (clave, salt) => crypto.scryptSync(String(clave), salt, 32).toString('hex');
const iguales = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
function leerUsuarios(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')).usuarios || {}; } catch { return {}; } }
function guardarUsuarios(f, u) { fs.writeFileSync(f, JSON.stringify({ usuarios: u }, null, 2)); }
// opc.roles = mapa de roles (por defecto los básicos) · opc.activo = true/false para activar o desactivar
function ponerUsuario(f, nombre, rol, clave, opc = {}) {
  const R = opc.roles || ROLES_BASE, esAdmin = (x) => x.activo !== false && (R[x.rol] || {}).usuarios;
  if (!/^[\w.@-]{2,40}$/.test(nombre)) throw new Error('El usuario debe tener entre 2 y 40 caracteres (letras, números, . _ - @)');
  if (!R[rol]) throw new Error('Rol no válido: ' + Object.keys(R).join(', '));
  const us = leerUsuarios(f), previo = us[nombre];
  if (!previo && !clave) throw new Error('Falta la contraseña');
  if (clave !== undefined && clave !== '' && String(clave).length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres');
  const activo = opc.activo === undefined ? (previo ? previo.activo !== false : true) : !!opc.activo;
  const r = { ...(previo || {}), rol, activo, creado: previo ? previo.creado : new Date().toISOString() };
  if (clave) { r.salt = crypto.randomBytes(16).toString('hex'); r.hash = hashClave(clave, r.salt); }
  // tiene que quedar siempre alguien que pueda administrar
  const quedan = Object.entries(us).filter(([n, x]) => n !== nombre && esAdmin(x)).length + (esAdmin(r) ? 1 : 0);
  if (previo && quedan < 1) throw new Error('Tiene que quedar al menos un administrador activo');
  us[nombre] = r; guardarUsuarios(f, us);
}

function crearServidor(raiz, opc = {}) {
  const fUsuarios = opc.usuarios || process.env.USUARIOS || path.join(__dirname, 'usuarios.json');
  const fAudit = opc.auditoria || process.env.AUDITORIA || path.join(__dirname, 'auditoria.log');
  const fRoles = opc.roles || process.env.ROLES || path.join(__dirname, 'roles.json');
  const sesiones = new Map(); // token -> { usuario, rol, exp }
  const intentos = new Map(); // usuario -> { n, hasta }
  const audit = (quien, accion, detalle = '') => { try { fs.appendFileSync(fAudit, `${new Date().toISOString()}\t${quien}\t${accion}\t${detalle}\n`); } catch { /* sin log */ } };

  return http.createServer((req, res) => {
    const origen = req.headers.origin;
    const permitido = !origen || ORIGENES.some((re) => re.test(origen));
    if (origen && permitido) {
      res.setHeader('Access-Control-Allow-Origin', origen);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Private-Network', 'true'); // la web pública llama a este equipo
    }
    const fin = (c, t, tipo = 'text/plain; charset=utf-8') => { res.writeHead(c, { 'Content-Type': tipo }); res.end(typeof t === 'string' || Buffer.isBuffer(t) ? t : JSON.stringify(t)); };
    const json = (c, o) => fin(c, JSON.stringify(o), 'application/json');
    if (!permitido) return fin(403, 'Origen no permitido');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

    const u = new URL(req.url, 'http://127.0.0.1');
    const usuarios = leerUsuarios(fUsuarios), hayUsuarios = Object.keys(usuarios).length > 0, roles = leerRoles(fRoles);
    const leerCuerpo = (cb) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > 20000) req.destroy(); }); req.on('end', () => { try { cb(JSON.parse(b || '{}')); } catch { json(400, { error: 'JSON no válido' }); } }); };

    // el ping dice si hay que iniciar sesión (no revela nada más)
    if (u.pathname === '/api/ping') {
      if (!hayUsuarios && TOKEN && req.headers.authorization !== 'Bearer ' + TOKEN) return fin(401, 'Falta la clave de acceso');
      return json(200, { ok: true, carpeta: path.basename(raiz), login: hayUsuarios, version: 2 });
    }
    if (u.pathname === '/api/login' && req.method === 'POST') {
      if (!hayUsuarios) return json(400, { error: 'No hay usuarios creados' });
      return leerCuerpo((b) => {
        const nombre = String(b.usuario || ''), x = intentos.get(nombre) || { n: 0, hasta: 0 };
        if (x.hasta > Date.now()) { audit(nombre, 'LOGIN_BLOQUEADO'); return json(429, { error: 'Demasiados intentos: espera 5 minutos' }); }
        const us = usuarios[nombre], ok = us && us.activo !== false && us.hash && iguales(hashClave(b.clave || '', us.salt), us.hash);
        if (!ok) { x.n++; if (x.n >= 5) { x.hasta = Date.now() + 5 * 60 * 1000; x.n = 0; } intentos.set(nombre, x); audit(nombre, 'LOGIN_ERROR'); return json(401, { error: 'Usuario o contraseña incorrectos' }); }
        intentos.delete(nombre);
        const token = crypto.randomBytes(32).toString('hex');
        sesiones.set(token, { usuario: nombre, exp: Date.now() + SESION_HORAS * 3600 * 1000 });
        audit(nombre, 'LOGIN_OK', us.rol);
        const p = roles[us.rol] || {};
        json(200, { token, usuario: nombre, rol: us.rol, escribir: !!p.escribir, administrar: !!p.usuarios });
      });
    }
    // Primer administrador desde la aplicación: solo si todavía no hay usuarios y la petición viene de este mismo equipo
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    if (u.pathname === '/api/primer-admin' && req.method === 'POST') {
      if (hayUsuarios) return json(403, { error: 'Ya hay usuarios creados' });
      if (!local && !(TOKEN && req.headers.authorization === 'Bearer ' + TOKEN)) return json(403, { error: 'El primer administrador solo se crea desde el propio equipo del servidor' });
      return leerCuerpo((b) => { try { ponerUsuario(fUsuarios, String(b.usuario || ''), 'admin', b.clave, { roles }); audit(String(b.usuario), 'PRIMER_ADMIN'); json(200, { ok: true }); } catch (e) { json(400, { error: e.message }); } });
    }

    // a partir de aquí hace falta autenticación
    let sesion = null;
    if (hayUsuarios) {
      const t = (req.headers.authorization || '').replace(/^Bearer /, '');
      sesion = sesiones.get(t);
      if (!sesion || sesion.exp < Date.now()) { sesiones.delete(t); return json(401, { error: 'Sesión no válida: inicia sesión' }); }
    } else if (TOKEN && req.headers.authorization !== 'Bearer ' + TOKEN) return fin(401, 'Falta la clave de acceso');
    // el rol se consulta en cada petición: si cambia el rol de un usuario o se desactiva, vale al instante
    const quien = sesion ? sesion.usuario : '-';
    const ficha = sesion ? usuarios[sesion.usuario] : null;
    if (sesion && (!ficha || ficha.activo === false)) { sesiones.delete((req.headers.authorization || '').replace(/^Bearer /, '')); return json(401, { error: 'Sesión no válida: inicia sesión' }); }
    const rol = sesion ? ficha.rol : 'admin', perm = sesion ? (roles[rol] || {}) : { escribir: true, usuarios: true };
    const puedeEscribir = !!perm.escribir;

    if (u.pathname === '/api/yo') return json(200, { usuario: quien, rol, escribir: puedeEscribir, administrar: !!perm.usuarios });
    if (u.pathname === '/api/logout' && req.method === 'POST') { sesiones.delete((req.headers.authorization || '').replace(/^Bearer /, '')); audit(quien, 'LOGOUT'); return json(200, { ok: true }); }

    // roles: todos los ven (la aplicación los necesita); solo el administrador los crea o borra
    if (u.pathname === '/api/roles') {
      if (req.method === 'GET') return json(200, Object.entries(roles).map(([n, x]) => ({ rol: n, escribir: !!x.escribir, usuarios: !!x.usuarios, descripcion: x.descripcion || '', base: !!x.base })));
      if (!perm.usuarios) { audit(quien, 'DENEGADO', 'roles'); return json(403, { error: 'Solo el administrador gestiona los roles' }); }
      if (req.method === 'POST') return leerCuerpo((b) => {
        const n = String(b.rol || '').trim();
        if (!/^[\p{L}\p{N} _.-]{2,30}$/u.test(n)) return json(400, { error: 'El nombre del rol debe tener entre 2 y 30 caracteres' });
        if (ROLES_BASE[n]) return json(400, { error: 'Los roles admin, contable y consulta no se pueden cambiar' });
        roles[n] = { escribir: !!b.escribir, usuarios: !!b.usuarios, descripcion: String(b.descripcion || '').slice(0, 120) };
        guardarRoles(fRoles, roles); audit(quien, 'ROL_GUARDADO', `${n} escribir=${!!b.escribir} usuarios=${!!b.usuarios}`); json(200, { ok: true });
      });
      if (req.method === 'DELETE') {
        const n = u.searchParams.get('rol');
        if (!roles[n]) return json(404, { error: 'No existe' });
        if (roles[n].base) return json(400, { error: 'Los roles básicos no se pueden borrar' });
        const usado = Object.entries(usuarios).filter(([, x]) => x.rol === n).map(([k]) => k);
        if (usado.length) return json(400, { error: 'Lo usan: ' + usado.join(', ') + '. Cámbiales el rol antes de borrarlo' });
        delete roles[n]; guardarRoles(fRoles, roles); audit(quien, 'ROL_BORRADO', n); return json(200, { ok: true });
      }
      return fin(405, 'Método no permitido');
    }

    // gestión de usuarios (solo quien tenga permiso de administrar)
    if (u.pathname === '/api/usuarios') {
      if (!perm.usuarios) { audit(quien, 'DENEGADO', 'usuarios'); return json(403, { error: 'Solo el administrador gestiona usuarios' }); }
      if (req.method === 'GET') return json(200, Object.entries(usuarios).map(([n, x]) => ({ usuario: n, rol: x.rol, activo: x.activo !== false, creado: x.creado })));
      if (req.method === 'POST') return leerCuerpo((b) => { try { ponerUsuario(fUsuarios, String(b.usuario || ''), String(b.rol || ''), b.clave, { roles, activo: b.activo }); audit(quien, 'USUARIO_GUARDADO', `${b.usuario} ${b.rol}${b.clave ? ' (contraseña nueva)' : ''}${b.activo === false ? ' (desactivado)' : ''}`); json(200, { ok: true }); } catch (e) { json(400, { error: e.message }); } });
      if (req.method === 'DELETE') {
        const n = u.searchParams.get('usuario'), us = leerUsuarios(fUsuarios);
        if (!us[n]) return json(404, { error: 'No existe' });
        if (Object.entries(us).filter(([k, x]) => k !== n && x.activo !== false && (roles[x.rol] || {}).usuarios).length < 1) return json(400, { error: 'Tiene que quedar al menos un administrador activo' });
        delete us[n]; guardarUsuarios(fUsuarios, us); for (const [t, s] of sesiones) if (s.usuario === n) sesiones.delete(t);
        audit(quien, 'USUARIO_BORRADO', n); return json(200, { ok: true });
      }
      return fin(405, 'Método no permitido');
    }

    // nombres de los archivos de una carpeta (la aplicación lo usa para coger sola los listados de FUNDAE)
    if (u.pathname === '/api/lista') {
      const d = resolver(raiz, u.searchParams.get('ruta'));
      if (!d) return fin(400, 'Ruta no válida');
      return fs.readdir(d, { withFileTypes: true }, (e, l) => json(200, e ? [] : l.filter((x) => x.isFile() && !/\.subiendo$/.test(x.name)).map((x) => x.name)));
    }
    if (u.pathname !== '/api/doc') return fin(404, 'No existe');
    const ruta = u.searchParams.get('ruta'), abs = resolver(raiz, ruta);
    if (!abs) return fin(400, 'Ruta no válida');

    if (req.method === 'GET') {
      fs.stat(abs, (e, st) => {
        if (e || !st.isFile()) return fin(404, 'No existe');
        if (!/^_datos\//.test(ruta)) audit(quien, 'LEE', ruta); // la lectura de los datos generales no se anota cada vez
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': st.size });
        fs.createReadStream(abs).pipe(res);
      });
      return;
    }
    if (!puedeEscribir) { audit(quien, 'DENEGADO', `${req.method} ${ruta}`); return json(403, { error: 'Tu rol (' + rol + ') solo permite consultar' }); }
    if (req.method === 'PUT') {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      const tmp = abs + '.' + Date.now() + '.' + Math.random().toString(36).slice(2) + '.subiendo'; // un nombre distinto por subida: dos guardados seguidos no se pisan y no dejan restos de uno en otro
      const out = fs.createWriteStream(tmp);
      let n = 0, roto = false;
      req.on('data', (c) => { n += c.length; if (n > MAX && !roto) { roto = true; out.destroy(); req.destroy(); fs.rm(tmp, { force: true }, () => {}); } });
      req.pipe(out);
      out.on('finish', () => { if (roto) return; fs.rename(tmp, abs, (e) => { if (!e && !/^_datos\//.test(ruta)) audit(quien, 'ESCRIBE', ruta); e ? fin(500, 'No se pudo guardar') : fin(200, 'ok'); }); });
      out.on('error', () => fin(500, 'No se pudo guardar'));
      return;
    }
    if (req.method === 'DELETE') return fs.rm(abs, { force: true }, (e) => { if (!e) audit(quien, 'BORRA', ruta); e ? fin(500, 'No se pudo borrar') : fin(200, 'ok'); });
    fin(405, 'Método no permitido');
  });
}

module.exports = { crearServidor, resolver, ponerUsuario, leerUsuarios, ROLES };

if (require.main === module) {
  const fUsuarios = process.env.USUARIOS || path.join(__dirname, 'usuarios.json');
  const [, , orden, nombre, rol] = process.argv;
  if (orden === 'usuarios') {
    const us = leerUsuarios(fUsuarios);
    console.log(Object.keys(us).length ? Object.entries(us).map(([n, x]) => `${n}\t${x.rol}\t${x.activo === false ? 'desactivado' : 'activo'}`).join('\n') : 'No hay usuarios: el servidor no pide inicio de sesión.');
    process.exit(0);
  }
  if (orden === 'usuario') {
    const RR = leerRoles(process.env.ROLES || path.join(__dirname, 'roles.json'));
    if (!nombre || !RR[rol]) { console.error('Uso: node servidor.js usuario <nombre> <' + Object.keys(RR).join('|') + '>'); process.exit(1); }
    const readline = require('readline');
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes('\n') || s.includes('Contraseña')) process.stdout.write(s); }; // no se muestra lo que se escribe
    const existe = !!leerUsuarios(fUsuarios)[nombre];
    rl.question(existe ? 'Contraseña nueva (vacío = no cambiarla): ' : 'Contraseña (mínimo 8 caracteres): ', (c1) => {
      if (!c1) { try { ponerUsuario(fUsuarios, nombre, rol, '', { roles: RR }); console.log('\nUsuario actualizado.'); } catch (e) { console.error('\n' + e.message); } return rl.close(); }
      rl.question('\nRepite la contraseña: ', (c2) => {
        if (c1 !== c2) console.error('\nNo coinciden.');
        else { try { ponerUsuario(fUsuarios, nombre, rol, c1, { roles: RR }); console.log(`\nUsuario «${nombre}» guardado con rol ${rol}.`); } catch (e) { console.error('\n' + e.message); } }
        rl.close();
      });
    });
  } else {
    const raiz = carpetaConfigurada();
    if (!raiz) { console.error('Falta la carpeta de destino: escribe su ruta en ruta.txt (junto a servidor.js).'); process.exit(1); }
    fs.mkdirSync(raiz, { recursive: true });
    const puerto = Number(process.env.PUERTO) || 8787;
    crearServidor(raiz).listen(puerto, process.env.HOST || '127.0.0.1', () => {
      console.log('Servidor de la aplicación de contabilidad en marcha.');
      console.log('  Carpeta de destino:', raiz);
      console.log('  Dirección:         http://127.0.0.1:' + puerto);
      console.log('  Usuarios:          ' + (Object.keys(leerUsuarios(fUsuarios)).length ? 'se exige usuario y contraseña' : 'ninguno creado (acceso sin inicio de sesión)'));
      console.log('Deja esta ventana abierta (o minimizada) mientras uses la aplicación.');
    }).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'El servidor ya está en marcha (puerto ' + puerto + ').' : e.message); process.exit(1); });
  }
}
