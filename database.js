 const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const db = new DatabaseSync(path.join(__dirname, 'database.sqlite'));

db.exec(`
  CREATE TABLE IF NOT EXISTS agendamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo_aula TEXT,
    nome TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    modalidade TEXT NOT NULL,
    dia_preferido TEXT,
    mensagem TEXT,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

module.exports = db;