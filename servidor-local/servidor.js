// Servidor local de la aplicación de contabilidad: guarda y lee los datos y documentos en una carpeta de este equipo
// (por ejemplo OneDrive\CLAUDE\CONTAGESTION) sin que el navegador tenga que pedir permiso cada vez.
// Solo escucha en este equipo (127.0.0.1) y solo acepta peticiones de la web de la aplicación.
// Uso:  node servidor.js            (la carpeta se lee de ruta.txt, junto a este archivo, o de la variable CARPETA)
const http = require('http');
const fs = require('fs');
const path = require('path');

const ORIGENES = [/^https:\/\/pablooliva78\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
// Variables opcionales para ponerlo en un servidor de la empresa:  ORIGEN=https://intranet.empresa.local (varios, separados por comas)  TOKEN=clave  HOST=0.0.0.0
for (const o of String(process.env.ORIGEN || '').split(',').map((x) => x.trim()).filter(Boolean)) ORIGENES.push(new RegExp('^' + o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
const TOKEN = process.env.TOKEN || '';
const MAX = 800 * 1024 * 1024; // tamaño máximo de un documento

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

function crearServidor(raiz) {
  return http.createServer((req, res) => {
    const origen = req.headers.origin;
    const permitido = !origen || ORIGENES.some((re) => re.test(origen));
    if (origen && permitido) {
      res.setHeader('Access-Control-Allow-Origin', origen);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Private-Network', 'true'); // la web pública llama a este equipo
    }
    const fin = (c, t, tipo = 'text/plain; charset=utf-8') => { res.writeHead(c, { 'Content-Type': tipo }); res.end(t); };
    if (!permitido) return fin(403, 'Origen no permitido');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

    if (TOKEN && req.headers.authorization !== 'Bearer ' + TOKEN) return fin(401, 'Falta la clave de acceso');
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/api/ping') return fin(200, JSON.stringify({ ok: true, carpeta: path.basename(raiz) }), 'application/json');
    if (u.pathname !== '/api/doc') return fin(404, 'No existe');
    const abs = resolver(raiz, u.searchParams.get('ruta'));
    if (!abs) return fin(400, 'Ruta no válida');

    if (req.method === 'GET') {
      fs.stat(abs, (e, st) => {
        if (e || !st.isFile()) return fin(404, 'No existe');
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': st.size });
        fs.createReadStream(abs).pipe(res);
      });
      return;
    }
    if (req.method === 'PUT') {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      const tmp = abs + '.subiendo';
      const out = fs.createWriteStream(tmp);
      let n = 0, roto = false;
      req.on('data', (c) => { n += c.length; if (n > MAX && !roto) { roto = true; out.destroy(); req.destroy(); fs.rm(tmp, { force: true }, () => {}); } });
      req.pipe(out);
      out.on('finish', () => { if (roto) return; fs.rename(tmp, abs, (e) => (e ? fin(500, 'No se pudo guardar') : fin(200, 'ok'))); });
      out.on('error', () => fin(500, 'No se pudo guardar'));
      return;
    }
    if (req.method === 'DELETE') return fs.rm(abs, { force: true }, (e) => (e ? fin(500, 'No se pudo borrar') : fin(200, 'ok')));
    fin(405, 'Método no permitido');
  });
}

module.exports = { crearServidor, resolver };

if (require.main === module) {
  const raiz = carpetaConfigurada();
  if (!raiz) { console.error('Falta la carpeta de destino: escribe su ruta en ruta.txt (junto a servidor.js).'); process.exit(1); }
  fs.mkdirSync(raiz, { recursive: true });
  const puerto = Number(process.env.PUERTO) || 8787;
  crearServidor(raiz).listen(puerto, process.env.HOST || '127.0.0.1', () => {
    console.log('Servidor de la aplicación de contabilidad en marcha.');
    console.log('  Carpeta de destino:', raiz);
    console.log('  Dirección:         http://127.0.0.1:' + puerto);
    console.log('Deja esta ventana abierta (o minimizada) mientras uses la aplicación.');
  }).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? 'El servidor ya está en marcha (puerto ' + puerto + ').' : e.message); process.exit(1); });
}
