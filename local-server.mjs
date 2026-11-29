import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_FILE = path.join(__dirname, '.edudesk-local-db.json');
const PORT = Number(process.env.PORT || 8085);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function loadDb() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch {}
  return { users: {}, rooms: {} };
}

function saveDb(db) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db), 'utf8');
  } catch {}
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 20 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const jsonHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, jsonHeaders);
    return res.end();
  }

  if (url.pathname === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }

  if (url.pathname === '/api/sync' && req.method === 'POST') {
    try {
      const { action, login, passHash, data } = await readJsonBody(req);
      const cleanLogin = String(login || '').trim().toLowerCase();
      if (!cleanLogin || !passHash) {
        res.writeHead(400, jsonHeaders);
        return res.end(JSON.stringify({ ok: false, error: 'Укажите логин и пароль' }));
      }
      const db = loadDb();
      const existing = db.users[cleanLogin] || null;
      if (existing && existing.passHash !== passHash) {
        res.writeHead(403, jsonHeaders);
        return res.end(JSON.stringify({ ok: false, error: 'Неверный пароль для этого логина' }));
      }
      if (action === 'load') {
        res.writeHead(200, jsonHeaders);
        return res.end(JSON.stringify({ ok: true, data: existing ? existing.data : null }));
      }
      if (action === 'save') {
        db.users[cleanLogin] = { passHash, data, updatedAt: Date.now() };
        saveDb(db);
        res.writeHead(200, jsonHeaders);
        return res.end(JSON.stringify({ ok: true }));
      }
      res.writeHead(400, jsonHeaders);
      return res.end(JSON.stringify({ ok: false, error: 'Неизвестное действие' }));
    } catch (err) {
      res.writeHead(500, jsonHeaders);
      return res.end(JSON.stringify({ ok: false, error: err.message }));
    }
  }

  if (url.pathname === '/api/room') {
    const db = loadDb();
    const now = Date.now();
    try {
      if (req.method === 'GET') {
        const roomId = String(url.searchParams.get('id') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
        if (!roomId) {
          res.writeHead(400, jsonHeaders);
          return res.end(JSON.stringify({ ok: false, error: 'Нет id комнаты' }));
        }
        const roomObj = db.rooms[roomId] || null;
        if (!roomObj) {
          res.writeHead(200, jsonHeaders);
          return res.end(JSON.stringify({ ok: true, room: null }));
        }
        const { editKey, ...safe } = roomObj;
        safe.members = Object.values(roomObj.members || {});
        safe.myRole = 'admin';
        res.writeHead(200, jsonHeaders);
        return res.end(JSON.stringify({ ok: true, room: safe }));
      }
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const roomId = String(body.id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
        if (!roomId) {
          res.writeHead(400, jsonHeaders);
          return res.end(JSON.stringify({ ok: false, error: 'Нет id комнаты' }));
        }
        const prev = db.rooms[roomId] || null;
        const payload = {
          rev: (prev?.rev || 0) + 1,
          sender: String(body.sender || ''),
          ownerId: prev?.ownerId || String(body.sender || ''),
          editKey: prev?.editKey || String(body.key || ''),
          members: prev?.members || {},
          state: body.state || null,
          updatedAt: now,
        };
        db.rooms[roomId] = payload;
        saveDb(db);
        res.writeHead(200, jsonHeaders);
        return res.end(JSON.stringify({ ok: true, rev: payload.rev, members: Object.values(payload.members) }));
      }
    } catch (err) {
      res.writeHead(500, jsonHeaders);
      return res.end(JSON.stringify({ ok: false, error: err.message }));
    }
  }

  let reqPath = decodeURIComponent(url.pathname);
  if (reqPath === '/') reqPath = '/index.html';
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Edu-Desk запущена: http://localhost:${PORT}`);
});
