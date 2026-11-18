const pool = require('./config/db');

async function testarConexao() {
  try {
    const [resultado] = await pool.query(
      'SELECT DATABASE() AS banco'
    );

    console.log('Conexão com MySQL realizada!');
    console.log('Banco conectado:', resultado[0].banco);
  } catch (erro) {
    console.error('Erro ao conectar ao MySQL:', erro.message);
  } finally {
    await pool.end();
  }
}

testarConexao();