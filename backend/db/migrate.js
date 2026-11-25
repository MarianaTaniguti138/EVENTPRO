const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Uso: node db/migrate.js [--fresh]  (--fresh recria o banco do zero)
async function migrate() {
  const fresh = process.argv.includes('--fresh');
  const dbName = process.env.DB_NAME;

  if (!/^\w+$/.test(dbName || '')) {
    throw new Error('DB_NAME inválido ou não definido no .env.');
  }

  const sql = fs
    .readFileSync(path.join(__dirname, '..', 'eventpro.sql'), 'utf8')
    .replace(/^\s*CREATE DATABASE[^;]*;/im, '')
    .replace(/^\s*USE\s+[^;]*;/im, '');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    multipleStatements: true
  });

  try {
    if (fresh) {
      await connection.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
    }

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${dbName}\``);
    await connection.query(sql);

    const [colunasQuantidade] = await connection.query(
      `SELECT COUNT(*) AS quantidade
       FROM information_schema.columns
       WHERE table_schema = DATABASE()
         AND table_name = 'equipamentos'
         AND column_name = 'quantidade_total'`
    );

    if (colunasQuantidade[0].quantidade === 0) {
      await connection.query(
        `ALTER TABLE equipamentos
         ADD COLUMN quantidade_total INT UNSIGNED NOT NULL DEFAULT 1`
      );
    }

    const [colunasDisponibilidade] = await connection.query(
      `SELECT COUNT(*) AS quantidade
       FROM information_schema.columns
       WHERE table_schema = DATABASE()
         AND table_name = 'equipamentos'
         AND column_name = 'quantidade_disponivel'`
    );

    if (colunasDisponibilidade[0].quantidade === 0) {
      await connection.query(
        `ALTER TABLE equipamentos
         ADD COLUMN quantidade_disponivel INT UNSIGNED NOT NULL DEFAULT 0`
      );
      await connection.query(
        `UPDATE equipamentos
         SET quantidade_disponivel = CASE
           WHEN situacao = 'Disponível' THEN quantidade_total
           ELSE 0
         END`
      );
    }

    const [colunaAtivo] = await connection.query(
      `SELECT COUNT(*) AS quantidade
       FROM information_schema.columns
       WHERE table_schema = DATABASE()
         AND table_name = 'equipamentos'
         AND column_name = 'ativo'`
    );

    if (colunaAtivo[0].quantidade === 0) {
      await connection.query(
        `ALTER TABLE equipamentos
         ADD COLUMN ativo TINYINT(1) NOT NULL DEFAULT 1`
      );
    }

    console.log(`Migration concluída no banco "${dbName}".`);
  } finally {
    await connection.end();
  }
}

migrate().catch((error) => {
  console.error('Erro na migration:', error.message);
  process.exit(1);
});
