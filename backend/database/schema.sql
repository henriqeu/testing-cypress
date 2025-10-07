-- Script para criação do banco de dados do Sistema de Ingressos
-- Execute este script no phpMyAdmin ou MySQL Workbench

-- Criar banco de dados
CREATE DATABASE IF NOT EXISTS sistema_ingressos 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE sistema_ingressos;

-- Tabela de usuários
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    telefone VARCHAR(20),
    data_nascimento DATE,
    endereco TEXT,
    cidade VARCHAR(100),
    estado VARCHAR(2),
    cep VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabela de eventos
CREATE TABLE eventos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    data_evento DATETIME NOT NULL,
    local VARCHAR(255) NOT NULL,
    capacidade INT NOT NULL DEFAULT 0,
    valor DECIMAL(10,2) NOT NULL,
    categoria VARCHAR(100),
    imagem VARCHAR(255),
    status ENUM('ativo', 'inativo', 'esgotado', 'cancelado') DEFAULT 'ativo',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabela de ingressos
CREATE TABLE ingressos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo_ingresso VARCHAR(50) NOT NULL UNIQUE,
    usuario_id INT NOT NULL,
    evento_id INT NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    status ENUM('pendente', 'pago', 'cancelado', 'usado') DEFAULT 'pendente',
    qr_code TEXT,
    codigo_validacao VARCHAR(20),
    data_compra TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        data_vencimento TIMESTAMP NULL,
    data_pagamento TIMESTAMP NULL,
    data_uso TIMESTAMP NULL,
    metodo_pagamento ENUM('pix', 'cartao', 'boleto') DEFAULT 'pix',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (evento_id) REFERENCES eventos(id) ON DELETE CASCADE
);

-- Tabela de pagamentos
CREATE TABLE pagamentos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ingresso_id INT NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    metodo_pagamento ENUM('pix', 'cartao', 'boleto') NOT NULL,
    status ENUM('pendente', 'aprovado', 'recusado', 'cancelado') DEFAULT 'pendente',
    transaction_id VARCHAR(255),
    gateway_response TEXT,
    data_pagamento TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (ingresso_id) REFERENCES ingressos(id) ON DELETE CASCADE
);

-- Tabela de validações de ingresso
CREATE TABLE validacoes_ingresso (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ingresso_id INT NOT NULL,
    data_validacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    local_validacao VARCHAR(255),
    validado_por VARCHAR(100),
    dispositivo_validacao VARCHAR(255),
    
    FOREIGN KEY (ingresso_id) REFERENCES ingressos(id) ON DELETE CASCADE
);

-- Inserir eventos iniciais
INSERT INTO eventos (nome, descricao, data_evento, local, capacidade, valor, categoria, status) VALUES
('Festival de Música Rock', 'O maior festival de rock da região com bandas nacionais e internacionais', '2024-12-15 20:00:00', 'Arena Central - São Paulo', 10000, 150.00, 'Música', 'ativo'),
('Workshop de Programação', 'Aprenda as tecnologias mais modernas do mercado', '2024-11-20 09:00:00', 'Centro de Convenções - Rio de Janeiro', 500, 80.00, 'Educação', 'ativo'),
('Peça Teatral: O Fantasma da Ópera', 'O clássico musical em cartaz com elenco nacional', '2024-11-10 19:30:00', 'Teatro Municipal - Belo Horizonte', 800, 120.00, 'Teatro', 'ativo'),
('Conferência de Tecnologia 2024', 'As últimas tendências em tecnologia e inovação', '2024-10-25 08:00:00', 'Centro de Convenções - São Paulo', 2000, 200.00, 'Tecnologia', 'ativo'),
('Show de Stand-Up Comedy', 'Uma noite de muito humor com os melhores comediantes', '2024-11-05 21:00:00', 'Teatro Rival - Rio de Janeiro', 300, 60.00, 'Humor', 'ativo');

-- Índices para melhor performance
CREATE INDEX idx_usuarios_email ON usuarios(email);
CREATE INDEX idx_usuarios_cpf ON usuarios(cpf);
CREATE INDEX idx_ingressos_codigo ON ingressos(codigo_ingresso);
CREATE INDEX idx_ingressos_status ON ingressos(status);
CREATE INDEX idx_eventos_data ON eventos(data_evento);
CREATE INDEX idx_eventos_status ON eventos(status);
CREATE INDEX idx_pagamentos_status ON pagamentos(status);

-- Views úteis
CREATE VIEW vw_ingressos_completos AS
SELECT 
    i.id,
    i.codigo_ingresso,
    i.status,
    i.valor,
    i.qr_code,
    i.codigo_validacao,
    i.data_compra,
    i.data_pagamento,
    i.data_uso,
    u.nome as comprador_nome,
    u.email as comprador_email,
    u.cpf as comprador_cpf,
    e.nome as evento_nome,
    e.data_evento,
    e.local as evento_local,
    e.categoria as evento_categoria
FROM ingressos i
JOIN usuarios u ON i.usuario_id = u.id
JOIN eventos e ON i.evento_id = e.id;

CREATE VIEW vw_estatisticas_eventos AS
SELECT 
    e.id,
    e.nome,
    e.data_evento,
    e.capacidade,
    COUNT(i.id) as ingressos_vendidos,
    SUM(CASE WHEN i.status = 'pago' THEN i.valor ELSE 0 END) as receita_total,
    (COUNT(i.id) / e.capacidade * 100) as percentual_ocupacao
FROM eventos e
LEFT JOIN ingressos i ON e.id = i.evento_id AND i.status IN ('pago', 'usado')
GROUP BY e.id, e.nome, e.data_evento, e.capacidade;
