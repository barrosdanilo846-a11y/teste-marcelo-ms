const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./database');

const PORT = process.env.PORT || 3000;

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, 'http://localhost:' + PORT);
  const pathname = parsedUrl.pathname;

  // Captura se o formulário enviou pela URL (?classType=...&name=...)
  if (pathname === '/' && parsedUrl.searchParams.has('name')) {
    const p = parsedUrl.searchParams;
    const stmt = db.prepare(`
      INSERT INTO agendamentos (tipo_aula, nome, whatsapp, modalidade, dia_preferido, mensagem)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      p.get('classType') || '',
      p.get('name') || '',
      p.get('whatsapp') || '',
      p.get('modality') || '',
      p.get('preferredDay') || '',
      p.get('message') || ''
    );
    res.writeHead(302, { Location: '/?agendado=ok#agendar' });
    return res.end();
  }

  if (pathname === '/api/agendamentos' && req.method === 'GET') {
    const rows = db.prepare('SELECT * FROM agendamentos ORDER BY id DESC').all();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify(rows));
  }

  if (pathname === '/api/agendamentos' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const stmt = db.prepare(`
          INSERT INTO agendamentos (tipo_aula, nome, whatsapp, modalidade, dia_preferido, mensagem)
          VALUES (?, ?, ?, ?, ?, ?)
        `);
        const info = stmt.run(
          data.tipo_aula || data.classType || '',
          data.nome || data.name || '',
          data.whatsapp || '',
          data.modalidade || data.modality || '',
          data.dia_preferido || data.preferredDay || '',
          data.mensagem || data.message || ''
        );
        res.writeHead(201, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ success: true, id: info.lastInsertRowid }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
  const ext = path.extname(filePath);
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Arquivo não encontrado');
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
});

server.listen(PORT, '0.0.0.0' ,() => {
  console.log('Servidor rodando na porta ' + PORT);
} );