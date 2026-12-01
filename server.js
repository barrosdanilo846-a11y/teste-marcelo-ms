const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://ftwgxoinfpkvpuuctnedg.supabase.co').trim().replace(/\/+$/, '');
const SUPABASE_KEY = (process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0d2d4b2lmcGt2cHV1Y3RuZWRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNDc0NjEsImV4cCI6MjExMTcyMzQ2MX0.Axzzm7NwlnP8LiIFUIv36-MGp_biUfjj8mYHn_kkm6o').trim();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, 'http://localhost:' + PORT);
  const pathname = parsedUrl.pathname;

  // Primeiro: trate as rotas da API (GET /api/agendamentos e POST /api/agendamentos) conectadas ao Supabase, sempre retornando Content-Type: application/json.
  if (pathname === '/api/agendamentos') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'GET') {
      try {
        const supaRes = await fetch(`${SUPABASE_URL}/rest/v1/agendamentos?select=*&order=id.desc`, {
          method: 'GET',
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json'
          }
        });
        const texto = await supaRes.text();
        if (!supaRes.ok) {
          res.writeHead(supaRes.status, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ error: 'Supabase erro ' + supaRes.status + ': ' + texto.slice(0, 200) }));
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(texto || '[]');
      } catch (err) {
        console.error('Erro ao buscar agendamentos:', err.message, err.cause);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: err.message, detalhe: err.cause ? err.cause.message : '' }));
      }
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk.toString(); });
      req.on('end', async () => {
        try {
          const data = JSON.parse(body || '{}');
          const record = {
            tipo_aula: data.tipo_aula || data.classType || data.classTypeSelect || 'grupo',
            nome: data.nome || data.name || '',
            whatsapp: data.whatsapp || data.phone || '',
            modalidade: data.modalidade || data.modality || '',
            dia_preferido: data.dia_preferido || data.preferredDay || '',
            horario_preferido: data.horario_preferido || data.preferredTime || '',
            mensagem: data.mensagem || data.message || '',
            criado_em: data.criado_em || new Date().toISOString()
          };
          const supaRes = await fetch(`${SUPABASE_URL}/rest/v1/agendamentos`, {
            method: 'POST',
            headers: {
              'apikey': SUPABASE_KEY,
              'Authorization': `Bearer ${SUPABASE_KEY}`,
              'Content-Type': 'application/json',
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify(record)
          });
          const texto = await supaRes.text();
          if (!supaRes.ok) {
            res.writeHead(supaRes.status, { 'Content-Type': 'application/json; charset=utf-8' });
            return res.end(JSON.stringify({ error: 'Supabase erro ' + supaRes.status + ': ' + texto.slice(0, 200) }));
          }
          res.writeHead(201, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ success: true }));
        } catch (err) {
          console.error('Erro ao inserir agendamento:', err.message, err.cause);
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ error: err.message, detalhe: err.cause ? err.cause.message : '' }));
        }
      });
      return;
    }

    // Caso algum outro método seja chamado em /api/agendamentos
    res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }

  // Segundo: trate as rotas /admin e /admin.html entregando o arquivo admin.html.
  if (pathname === '/admin' || pathname === '/admin.html') {
    const filePath = path.join(__dirname, 'admin.html');
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: 'Arquivo não encontrado' }));
      }
      res.writeHead(200, { 'Content-Type': mimeTypes['.html'] });
      res.end(content);
    });
    return;
  }

  // Terceiro: se process.env.MODO_ADMIN === 'true', a rota / entrega o admin.html; caso contrário, entrega o index.html.
  if (pathname === '/') {
    const targetFile = process.env.MODO_ADMIN === 'true' ? 'admin.html' : 'index.html';
    const filePath = path.join(__dirname, targetFile);
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: 'Arquivo não encontrado' }));
      }
      res.writeHead(200, { 'Content-Type': mimeTypes['.html'] });
      res.end(content);
    });
    return;
  }

  // Por último: sirva os arquivos estáticos (styles.css, script.js, imagens).
  let filePath = path.join(__dirname, pathname);
  const ext = path.extname(filePath);
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Arquivo não encontrado' }));
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Servidor rodando na porta ' + PORT);
});




