
-- Selecione o banco de dados antes de executar este script:
-- USE eventpro;

-- Funcionários
CREATE TABLE IF NOT EXISTS funcionarios (
    id_funcionario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cargo VARCHAR(50) NOT NULL,
    telefone VARCHAR(20)
);

-- Usuários
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    nivel_acesso VARCHAR(30) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    id_funcionario INT UNIQUE,
    CONSTRAINT fk_usuario_funcionario
        FOREIGN KEY (id_funcionario)
        REFERENCES funcionarios(id_funcionario)
);

-- Fornecedores
CREATE TABLE IF NOT EXISTS fornecedores (
    id_fornecedor INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cnpj VARCHAR(18) NOT NULL UNIQUE,
    telefone VARCHAR(20),
    email VARCHAR(150)
);

-- Categorias
CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL UNIQUE,
    descricao VARCHAR(255)
);

-- Modelos de equipamentos
CREATE TABLE IF NOT EXISTS modelos (
    id_modelo INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao VARCHAR(255),
    preco DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    taxa_manutencao DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    id_categoria INT NOT NULL,
    id_fornecedor INT NULL,
    CONSTRAINT uq_modelo_categoria UNIQUE (id_categoria, nome),
    CONSTRAINT fk_modelo_categoria
        FOREIGN KEY (id_categoria)
        REFERENCES categorias(id_categoria),
    CONSTRAINT fk_modelo_fornecedor
        FOREIGN KEY (id_fornecedor)
        REFERENCES fornecedores(id_fornecedor)
);

-- Clientes
CREATE TABLE IF NOT EXISTS clientes (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cpf_cnpj VARCHAR(20) NOT NULL UNIQUE,
    telefone VARCHAR(20),
    email VARCHAR(150),
    endereco VARCHAR(255)
);

-- Equipamentos
CREATE TABLE IF NOT EXISTS equipamentos (
    id_equipamento INT AUTO_INCREMENT PRIMARY KEY,
    numero_serie VARCHAR(100) NOT NULL UNIQUE,
    observacao TEXT,
    situacao VARCHAR(30) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    id_modelo INT NOT NULL,
    CONSTRAINT fk_equipamento_modelo
        FOREIGN KEY (id_modelo)
        REFERENCES modelos(id_modelo)
);

-- Locacoes e respectivos equipamentos
CREATE TABLE IF NOT EXISTS locacoes (
    id_locacao INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    id_usuario INT NOT NULL,
    data_retirada DATE NOT NULL,
    data_prevista_devolucao DATE NOT NULL,
    situacao VARCHAR(20) NOT NULL DEFAULT 'Ativa',
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_locacao_cliente
        FOREIGN KEY (id_cliente)
        REFERENCES clientes(id_cliente),
    CONSTRAINT fk_locacao_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario)
);

CREATE TABLE IF NOT EXISTS locacao_equipamentos (
    id_locacao INT NOT NULL,
    id_equipamento INT NOT NULL,
    quantidade INT NOT NULL,
    data_devolucao TIMESTAMP NULL,
    observacao_devolucao TEXT,
    situacao_devolucao VARCHAR(30),
    PRIMARY KEY (id_locacao, id_equipamento),
    CONSTRAINT ck_locacao_quantidade CHECK (quantidade > 0),
    CONSTRAINT fk_locacao_equipamento_locacao
        FOREIGN KEY (id_locacao)
        REFERENCES locacoes(id_locacao),
    CONSTRAINT fk_locacao_equipamento_equipamento
        FOREIGN KEY (id_equipamento)
        REFERENCES equipamentos(id_equipamento)
);

CREATE TABLE IF NOT EXISTS manutencoes (
    id_manutencao INT AUTO_INCREMENT PRIMARY KEY,
    id_equipamento INT NOT NULL,
    id_locacao INT,
    id_usuario INT,
    taxa_manutencao DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    observacao TEXT,
    data_inicio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_conclusao TIMESTAMP NULL,
    CONSTRAINT fk_manutencao_equipamento
        FOREIGN KEY (id_equipamento)
        REFERENCES equipamentos(id_equipamento),
    CONSTRAINT fk_manutencao_locacao
        FOREIGN KEY (id_locacao)
        REFERENCES locacoes(id_locacao),
    CONSTRAINT fk_manutencao_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario)
);

CREATE INDEX idx_manutencoes_equipamento_conclusao
    ON manutencoes (id_equipamento, data_conclusao);

-- Historico imutavel de entradas de estoque e retiradas para locacao
CREATE TABLE IF NOT EXISTS movimentacoes_equipamentos (
    id_movimentacao INT AUTO_INCREMENT PRIMARY KEY,
    id_equipamento INT NOT NULL,
    id_usuario INT NOT NULL,
    id_locacao INT,
    tipo VARCHAR(20) NOT NULL,
    quantidade INT NOT NULL,
    data_movimentacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_movimentacao_quantidade CHECK (quantidade > 0),
    CONSTRAINT fk_movimentacao_equipamento
        FOREIGN KEY (id_equipamento)
        REFERENCES equipamentos(id_equipamento),
    CONSTRAINT fk_movimentacao_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario),
    CONSTRAINT fk_movimentacao_locacao
        FOREIGN KEY (id_locacao)
        REFERENCES locacoes(id_locacao)
);

-- Contas a pagar vinculadas a uma locação ou ocorrência de manutenção
CREATE TABLE IF NOT EXISTS contas_pagar (
    id_conta INT AUTO_INCREMENT PRIMARY KEY,
    origem VARCHAR(20) NOT NULL,
    descricao VARCHAR(255) NOT NULL,
    valor_total DECIMAL(10, 2) NOT NULL,
    situacao VARCHAR(20) NOT NULL DEFAULT 'Pendente',
    id_locacao INT NULL UNIQUE,
    id_manutencao INT NULL UNIQUE,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_conta_origem CHECK (origem IN ('Locação', 'Manutenção')),
    CONSTRAINT ck_conta_situacao CHECK (
        situacao IN ('Pendente', 'Parcial', 'Paga', 'Cancelada')
    ),
    CONSTRAINT fk_conta_pagar_locacao
        FOREIGN KEY (id_locacao)
        REFERENCES locacoes(id_locacao),
    CONSTRAINT fk_conta_pagar_manutencao
        FOREIGN KEY (id_manutencao)
        REFERENCES manutencoes(id_manutencao)
);

CREATE TABLE IF NOT EXISTS parcelas_pagar (
    id_parcela INT AUTO_INCREMENT PRIMARY KEY,
    id_conta INT NOT NULL,
    numero_parcela INT NOT NULL,
    valor DECIMAL(10, 2) NOT NULL,
    data_vencimento DATE NOT NULL,
    situacao VARCHAR(20) NOT NULL DEFAULT 'Pendente',
    CONSTRAINT ck_parcela_numero CHECK (numero_parcela > 0),
    CONSTRAINT ck_parcela_situacao CHECK (
        situacao IN ('Pendente', 'Parcial', 'Paga', 'Cancelada')
    ),
    CONSTRAINT uq_parcela_conta_numero UNIQUE (id_conta, numero_parcela),
    CONSTRAINT fk_parcela_conta_pagar
        FOREIGN KEY (id_conta)
        REFERENCES contas_pagar(id_conta)
);

CREATE TABLE IF NOT EXISTS pagamentos_pagar (
    id_pagamento INT AUTO_INCREMENT PRIMARY KEY,
    id_parcela INT NOT NULL,
    data_pagamento DATE NOT NULL,
    valor_pago DECIMAL(10, 2) NOT NULL,
    forma_pagamento VARCHAR(20) NOT NULL,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_pagamento_forma CHECK (
        forma_pagamento IN ('Dinheiro', 'Pix', 'Cartão', 'Transferência', 'Boleto')
    ),
    CONSTRAINT fk_pagamento_parcela_pagar
        FOREIGN KEY (id_parcela)
        REFERENCES parcelas_pagar(id_parcela)
);
