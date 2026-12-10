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
FRONTEND_URL=http://localhost:5173

Substitua sua_senha_do_mysql pela senha configurada no MySQL.
Na tela de gerenciamento de usuários, administradores podem gerar um link
temporário de redefinição de senha. O link é exibido na tela, não é enviado
por e-mail, expira em uma hora e pode ser usado uma única vez. Configure
`FRONTEND_URL` com a URL pública do frontend quando o sistema não estiver
rodando localmente.

4. Instalação e preparação do backend

Abra o terminal na pasta backend e execute:

npm install

Para criar as tabelas e inserir os dados iniciais:

npm run db:setup

Esse comando executa as migrations e o seed do projeto.

O seed inclui exemplos de locação com duas parcelas (uma já paga) e de
manutenção com conta própria, para demonstrar os pagamentos separados.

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

* Modelos guardam os dados compartilhados dos equipamentos, pertencem a uma categoria e a um fornecedor, e possuem preço unitário de locação e taxa de manutenção. No cadastro e na edição, é possível pesquisar fornecedores pelo nome ou CNPJ.
* Cada equipamento representa uma unidade física, com modelo, número de série e observação próprios.
* Entradas registram unidades individualmente; o número de série não pode ser repetido.
* Retiradas são registradas como locações vinculadas a um cliente e identificam cada unidade pelo número de série.
* Devoluções são registradas individualmente por equipamento, com observação opcional e opção de encaminhamento para manutenção; a locação é concluída quando todos os itens são devolvidos.
* Cada encaminhamento para manutenção registra uma ocorrência com a taxa do modelo no momento do envio; o valor histórico permanece após a conclusão.
* O sistema gera uma conta a pagar junto com cada locação e uma conta separada para cada ocorrência de manutenção.
* Após uma devolução parcial, a locação não pode ser editada nem cancelada.
* O sistema valida a disponibilidade em uma transação e registra cada movimentação no histórico.
* Ao migrar um banco legado, unidades adicionais de um estoque agregado recebem séries temporárias `LEG-<id>-<unidade>` para revisão e substituição pelos números de série reais.
* Modelos existentes antes do vínculo com fornecedores podem aparecer como "Não vinculado"; edite-os para selecionar o fornecedor correspondente. Novos modelos exigem um fornecedor.
* As requisições para as operações estão na coleção Bruno em `backend/requests/eventpro/Equipamentos`.

11. Contas a pagar

* Administradores acessam a opção em Clientes > Contas a pagar.
* Não há cadastro, edição ou exclusão manual de contas. A conta da locação é criada ao registrar a locação; contas de manutenção são criadas quando uma manutenção é registrada, inclusive na devolução de equipamento.
* Locação e manutenção geram contas distintas, permitindo configurar e quitar cada uma separadamente.
* Na tela, configure o pagamento em 1 a 60 parcelas mensais; a primeira data de vencimento é informada pelo usuário. O parcelamento pode ser alterado até que um pagamento seja registrado.
* Pagamentos podem ser registrados por parcela e em partes, sem ultrapassar o saldo. A situação da parcela e da conta é atualizada automaticamente.
* Uma locação com pagamentos registrados não pode ser editada nem cancelada. O cancelamento de uma locação sem pagamentos preserva a conta com situação `Cancelada`.
* As tabelas `contas_pagar`, `parcelas_pagar` e `pagamentos_pagar` são criadas/atualizadas pela migration existente (`npm run migrate`).
* A API protegida usa `GET /api/contas-pagar`, `POST /api/contas-pagar/:id/parcelas` e `POST /api/contas-pagar/:id/parcelas/:idParcela/pagamentos`. A criação de contas é interna aos fluxos de locação/manutenção.

12. Estrutura do projeto

* backend/: API, autenticação, rotas, serviços e acesso ao banco de dados.
* frontend/: aplicação React.
* backend/eventpro.sql: estrutura SQL do banco de dados.

13. Observações

* Não é necessário enviar as pastas node_modules no pacote do projeto.
* O arquivo .env contém configurações locais e não deve ser compartilhado.
* As dependências podem ser instaladas novamente utilizando npm install.
* O banco de dados deve estar ativo para que o sistema funcione corretamente.