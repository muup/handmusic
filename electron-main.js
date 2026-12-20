const { app, BrowserWindow } = require('electron');
const path = require('path');
const http = require('http');
const fs   = require('fs');
const net  = require('net');

// ── MIME types (application/wasm is critical for MediaPipe) ───────────
const MIME = {
  '.html':     'text/html; charset=utf-8',
  '.css':      'text/css',
  '.js':       'application/javascript',
  '.wasm':     'application/wasm',
  '.data':     'application/octet-stream',
  '.binarypb': 'application/octet-stream',
  '.woff2':    'font/woff2',
  '.woff':     'font/woff',
  '.ttf':      'font/ttf',
  '.png':      'image/png',
  '.jpg':      'image/jpeg',
  '.svg':      'image/svg+xml',
  '.json':     'application/json',
  '.ico':      'image/x-icon',
};

// ── Find a free TCP port ──────────────────────────────────────────────
function findFreePort() {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

// ── Lightweight static file server ───────────────────────────────────
function startServer(rootDir, port) {
  const server = http.createServer((req, res) => {
    let urlPath = req.url.split('?')[0].split('#')[0];
    if (urlPath === '/') urlPath = '/index.html';

    const filePath = path.join(rootDir, urlPath);

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('404 Not Found: ' + urlPath);
        return;
      }
      const ext  = path.extname(filePath).toLowerCase();
      const mime = MIME[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type':  mime,
        'Cache-Control': 'no-cache',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(data);
    });
  });

  server.listen(port, '127.0.0.1');
  return server;
}

// ── Electron window ───────────────────────────────────────────────────
async function createWindow() {
  const port    = await findFreePort();
  const rootDir = __dirname;
  startServer(rootDir, port);

  const win = new BrowserWindow({
    width:    1400,
    height:   860,
    minWidth: 900,
    minHeight: 600,
    title: 'HandMusic',
    webPreferences: {
      nodeIntegration:  false,
      contextIsolation: true,
    },
  });

  // Auto-grant camera/mic permissions
  win.webContents.session.setPermissionRequestHandler((_wc, permission, cb) => {
    cb(permission === 'media');
  });

  win.setMenuBarVisibility(false);
  win.loadURL('http://127.0.0.1:' + port);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
