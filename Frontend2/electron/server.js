const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.eot': 'application/vnd.ms-fontobject',
    '.txt': 'text/plain; charset=utf-8'
};

/**
 * Servidor estático loopback para la SPA de Angular.
 *
 * Mantiene las rutas reales (/sgvti2/...) sirviendo index.html como fallback,
 * de modo que los deep links y F5 funcionen igual que en el navegador.
 */
function crearServidor(raiz, puerto) {
    const root = path.resolve(raiz);
    const index = path.join(root, 'index.html');

    const server = http.createServer(async (req, res) => {
        try {
            const metodo = req.method || 'GET';
            if (metodo !== 'GET' && metodo !== 'HEAD') {
                res.writeHead(405, { Allow: 'GET, HEAD' }).end();
                return;
            }

            const rutaUrl = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
            const relativa = rutaUrl.replace(/^\/+/, '');
            let archivo = path.resolve(root, relativa);

            // Evita salir del directorio raíz (path traversal).
            if (archivo !== root && !archivo.startsWith(root + path.sep)) {
                res.writeHead(403).end();
                return;
            }

            let stats = null;
            try {
                stats = await fsp.stat(archivo);
            } catch {
                stats = null;
            }

            if (!stats || stats.isDirectory()) {
                // Un asset inexistente se responde 404; una ruta de navegación cae en index.html.
                if (path.extname(archivo) !== '') {
                    res.writeHead(404).end();
                    return;
                }
                archivo = index;
            }

            const info = await fsp.stat(archivo);
            const esIndex = archivo === index;

            res.writeHead(200, {
                'Content-Type': MIME[path.extname(archivo).toLowerCase()] || 'application/octet-stream',
                'Content-Length': info.size,
                'Cache-Control': esIndex ? 'no-store' : 'public, max-age=3600'
            });

            if (metodo === 'HEAD') {
                res.end();
                return;
            }

            fs.createReadStream(archivo).pipe(res);
        } catch {
            if (!res.headersSent) res.writeHead(500);
            res.end();
        }
    });

    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(puerto, '127.0.0.1', () => resolve(server));
    });
}

module.exports = { crearServidor, MIME };
