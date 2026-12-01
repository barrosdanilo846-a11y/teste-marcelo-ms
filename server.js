const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || '';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

async function supabaseFetch(endpoint, options = {}) {
  const url = `${SUPABASE_URL}/rest/v1${endpoint}`;
  const headers = {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation',
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase error (${response.status}): ${errorText}`);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, 'http://localhost:' + PORT);
  const pathname = parsedUrl.pathname;

  // Captura se o formulário enviou pela URL (?classType=...&name=...)
  if (pathname === '/' && parsedUrl.searchParams.has('name')) {
    try {
      const p = parsedUrl.searchParams;
      await supabaseFetch('/agendamentos', {
        method: 'POST',
        body: JSON.stringify({
          tipo_aula: p.get('classType') || p.get('tipo_aula') || 'grupo',
          nome: p.get('name') || p.get('nome') || '',
          whatsapp: p.get('whatsapp') || p.get('phone') || '',
          modalidade: p.get('modality') || p.get('modalidade') || '',
          dia_preferido: p.get('preferredDay') || p.get('dia_preferido') || '',
          horario_preferido: p.get('preferredTime') || p.get('horario_preferido') || '',
          mensagem: p.get('message') || p.get('mensagem') || ''
        })
      });
    } catch (err) {
      console.error('Erro ao salvar agendamento via GET:', err.message);
    }
    res.writeHead(302, { Location: '/?agendado=ok#agendar' });
    return res.end();
  }

  if (pathname === '/api/agendamentos' && req.method === 'GET') {
    try {
      const rows = await supabaseFetch('/agendamentos?select=*&order=id.desc');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(rows || []));
    } catch (err) {
      console.error('Erro ao buscar agendamentos:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: err.message }));
    }
  }

  if (pathname === '/api/agendamentos' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const record = {
          tipo_aula: data.tipo_aula || data.classType || 'grupo',
          nome: data.nome || data.name || '',
          whatsapp: data.whatsapp || data.phone || '',
          modalidade: data.modalidade || data.modality || '',
          dia_preferido: data.dia_preferido || data.preferredDay || '',
          horario_preferido: data.horario_preferido || data.preferredTime || '',
          mensagem: data.mensagem || data.message || ''
        };
        const result = await supabaseFetch('/agendamentos', {
          method: 'POST',
          body: JSON.stringify(record)
        });
        res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ success: true, data: result }));
      } catch (err) {
        console.error('Erro ao inserir agendamento:', err.message);
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  let targetFile = pathname;
  if (targetFile === '/admin' || targetFile === '/admin.html') {
    targetFile = '/admin.html';
  } else if (targetFile === '/') {
    targetFile = process.env.MODO_ADMIN === 'true' ? '/admin.html' : '/index.html';
  }

  let filePath = path.join(__dirname, targetFile);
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

server.listen(PORT, '0.0.0.0', () => {
  console.log('Servidor rodando na porta ' + PORT);
});
