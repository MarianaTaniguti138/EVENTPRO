require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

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

    console.log(`Migration concluída no banco "${dbName}".`);
  } finally {
    await connection.end();
  }
}

migrate().catch((error) => {
  console.error('Erro na migration:', error.message);
  process.exit(1);
});
