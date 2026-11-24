EVENTPRO — Sistema de Gerenciamento de Eventos

1. Sobre o projeto

O EVENTPRO é um sistema web para gerenciamento de eventos, desenvolvido com React, Node.js, Express e MySQL.

O sistema possui autenticação por login e controle de acesso conforme o nível do usuário.

2. Requisitos para execução

* Node.js e npm
* MySQL Server
* MySQL Workbench (opcional, para visualizar o banco)
* Navegador web

3. Configuração do banco de dados

1. Abra o MySQL Server e confirme que está em execução.
2. Entre na pasta backend.
3. Configure o arquivo .env com os dados de conexão do seu MySQL:

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=sua_senha_do_mysql
DB_NAME=eventpro
DB_PORT=3306
PORT=3000
JWT_SECRET=defina_uma_chave_secreta

Substitua sua_senha_do_mysql pela senha configurada no MySQL.

4. Instalação e preparação do backend

Abra o terminal na pasta backend e execute:

npm install

Para criar as tabelas e inserir os dados iniciais:

npm run db:setup

Esse comando executa as migrations e o seed do projeto.

5. Instalação e execução do backend

Ainda na pasta backend, execute:

npm start

O servidor será iniciado na porta 3000.

6. Instalação e execução do frontend

Abra outro terminal, na pasta principal do projeto, e execute:

cd frontend
npm install
npm run dev

Acesse o sistema pelo navegador:

http://localhost:5173/

7. Credenciais para testes

Todos os usuários de teste possuem a senha:

123456

Perfil	E-mail
Administrador	admin@eventpro.com
Atendimento	atendimento@eventpro.com
Logística	logistica@eventpro.com

8. Controle de acesso

* Administrador: possui acesso às funcionalidades administrativas, cadastro de equipamentos, registro de entradas e retiradas.
* Atendimento: pode consultar equipamentos e registrar retiradas para locação.
* Logística: pode consultar equipamentos e registrar entradas no estoque.

As permissões também são verificadas pela API.

9. Movimentações de equipamentos

* Entradas podem cadastrar uma descrição nova ou somar quantidades a um equipamento existente, atualizando o estoque disponível.
* Retiradas são registradas como locações vinculadas a um cliente, com itens, quantidades, data de retirada e data prevista de devolução.
* O sistema valida o estoque em uma transação e registra cada movimentação no histórico.
* As requisições para as operações estão na coleção Bruno em `backend/requests/eventpro/Equipamentos`.

10. Estrutura do projeto

* backend/: API, autenticação, rotas, serviços e acesso ao banco de dados.
* frontend/: aplicação React.
* backend/eventpro.sql: estrutura SQL do banco de dados.

11. Observações

* Não é necessário enviar as pastas node_modules no pacote do projeto.
* O arquivo .env contém configurações locais e não deve ser compartilhado.
* As dependências podem ser instaladas novamente utilizando npm install.
* O banco de dados deve estar ativo para que o sistema funcione corretamente.