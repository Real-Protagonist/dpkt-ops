-- ============================================================
--  DPKT-TRANSITARIO — Script de Base de Dados MySQL
--  Sistema de Gestão de Operações de Transitário
-- ============================================================
--  Versão  : 1.0.0
--  Data    : 2026-06-20
--  Charset : utf8mb4 (suporte completo a Unicode / emojis)
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO';

-- ------------------------------------------------------------
-- Base de dados
-- ------------------------------------------------------------

DROP DATABASE IF EXISTS dpkt_transitario;
CREATE DATABASE dpkt_transitario
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dpkt_transitario;

-- ============================================================
-- 1. UTILIZADORES
-- ============================================================

CREATE TABLE utilizadores (
  id            VARCHAR(36)   NOT NULL,
  nome          VARCHAR(120)  NOT NULL,
  username      VARCHAR(60)   NOT NULL,
  email         VARCHAR(120)  NOT NULL,
  senha_hash    VARCHAR(255)  NOT NULL COMMENT 'Bcrypt hash da senha',
  role          ENUM('admin','operador','supervisor','terminal','fronteira') NOT NULL DEFAULT 'operador',
  avatar        VARCHAR(10)   NULL     COMMENT 'Iniciais para avatar UI',
  bloqueado     TINYINT(1)    NOT NULL DEFAULT 0,
  created_at    DATE          NOT NULL,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_username (username),
  UNIQUE KEY uq_email    (email),
  INDEX idx_role (role),
  INDEX idx_bloqueado (bloqueado)
) ENGINE=InnoDB COMMENT='Utilizadores do sistema DPKT';

-- ============================================================
-- 2. CLIENTES
-- ============================================================

CREATE TABLE clientes (
  id              VARCHAR(36)   NOT NULL,
  razao_social    VARCHAR(200)  NOT NULL,
  nome_fantasia   VARCHAR(150)  NULL,
  nif             VARCHAR(50)   NULL  COMMENT 'NIF (PT/MZ) ou CNPJ (BR)',
  tipo_cliente    ENUM('importador','exportador','ambos','agente') NOT NULL,
  pais            VARCHAR(80)   NOT NULL,
  cidade          VARCHAR(100)  NULL,
  rua             VARCHAR(200)  NULL,
  estado          VARCHAR(100)  NULL,
  codigo_postal   VARCHAR(20)   NULL,
  ativo           TINYINT(1)    NOT NULL DEFAULT 1,
  created_at      DATE          NOT NULL,
  updated_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_tipo_cliente (tipo_cliente),
  INDEX idx_pais (pais),
  INDEX idx_ativo (ativo),
  FULLTEXT KEY ft_cliente (razao_social, nome_fantasia, nif)
) ENGINE=InnoDB COMMENT='Clientes / empresas parceiras';

-- ------------------------------------------------------------
-- 2.1 Contactos dos clientes (1:N)
-- ------------------------------------------------------------

CREATE TABLE cliente_contatos (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  cliente_id  VARCHAR(36)   NOT NULL,
  nome        VARCHAR(120)  NOT NULL,
  cargo       VARCHAR(100)  NULL,
  email       VARCHAR(120)  NULL,
  telefone    VARCHAR(50)   NULL,
  whatsapp    VARCHAR(50)   NULL,

  PRIMARY KEY (id),
  CONSTRAINT fk_contato_cliente
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Contactos dos clientes';

-- ============================================================
-- 3. PROCESSOS
-- ============================================================

CREATE TABLE processos (
  id                  VARCHAR(36)   NOT NULL,
  numero              VARCHAR(40)   NOT NULL  COMMENT 'Ex: DPKT-IMP-2025-0141',
  tipo                ENUM('importacao','exportacao','transito','cabotagem') NOT NULL,
  modo                ENUM('maritimo','aereo','rodoviario','multimodal')     NOT NULL,
  status              ENUM(
                        'aguardando_embarque',
                        'em_transito',
                        'aguardando_chegada',
                        'em_desembaraco',
                        'aguardando_entrega',
                        'entregue',
                        'cancelado',
                        'problema',
                        'legalizacao',
                        'atracacao_navio',
                        'descarga_navio'
                      ) NOT NULL DEFAULT 'aguardando_embarque',
  cliente_id          VARCHAR(36)   NOT NULL,
  incoterm            ENUM('EXW','FCA','FAS','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP') NULL,

  -- Origem
  origem_pais         VARCHAR(80)   NOT NULL,
  origem_porto        VARCHAR(150)  NULL,
  origem_cidade       VARCHAR(100)  NULL,

  -- Destino
  destino_pais        VARCHAR(80)   NOT NULL,
  destino_porto       VARCHAR(150)  NULL,
  destino_cidade      VARCHAR(100)  NULL,

  -- Operadora / Navio
  armador             VARCHAR(150)  NULL  COMMENT 'Companhia marítima, aérea ou transportadora',
  navio               VARCHAR(150)  NULL  COMMENT 'Nome do navio / aeronave',
  voyage              VARCHAR(60)   NULL  COMMENT 'Referência da viagem / voo',
  bl                  VARCHAR(60)   NULL  COMMENT 'Bill of Lading / AWB / CMR',
  agencia             VARCHAR(150)  NULL  COMMENT 'Agência marítima ou transitária',

  -- Datas
  etd                 DATE          NULL  COMMENT 'Estimated Time of Departure',
  eta                 DATE          NULL  COMMENT 'Estimated Time of Arrival',
  atd                 DATE          NULL  COMMENT 'Actual Time of Departure',
  ata                 DATE          NULL  COMMENT 'Actual Time of Arrival',

  -- Dados específicos do fluxo Trânsito
  atracacao_data      DATE          NULL,
  descarga_data       DATE          NULL,
  terminal_descarga   VARCHAR(150)  NULL,

  -- Operação
  responsavel         VARCHAR(120)  NULL  COMMENT 'Operador DPKT responsável',
  observacoes         TEXT          NULL,
  urgente             TINYINT(1)    NOT NULL DEFAULT 0,

  -- Fluxo de aprovação
  aprovacao_status    ENUM('rascunho','pendente_aprovacao','aprovado','rejeitado') NULL,
  aprovacao_nota      TEXT          NULL,
  submitted_by        VARCHAR(36)   NULL  COMMENT 'ID do utilizador que submeteu',

  created_at          DATE          NOT NULL,
  updated_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_numero (numero),
  CONSTRAINT fk_processo_cliente
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_status (status),
  INDEX idx_tipo (tipo),
  INDEX idx_modo (modo),
  INDEX idx_urgente (urgente),
  INDEX idx_cliente (cliente_id),
  INDEX idx_aprovacao (aprovacao_status),
  INDEX idx_eta (eta),
  INDEX idx_etd (etd),
  FULLTEXT KEY ft_processo (numero, bl, armador, navio)
) ENGINE=InnoDB COMMENT='Processos de transitário (importação, exportação, trânsito)';

-- ============================================================
-- 4. CARGA (dados da mercadoria — 1:1 com processo)
-- ============================================================

CREATE TABLE carga (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  processo_id     VARCHAR(36)   NOT NULL,
  descricao       VARCHAR(300)  NOT NULL,
  ncm             VARCHAR(20)   NULL  COMMENT 'Nomenclatura Comum do Mercosul',
  hs              VARCHAR(20)   NULL  COMMENT 'HS Code internacional',
  quantidade      DECIMAL(12,3) NOT NULL DEFAULT 1,
  unidade         VARCHAR(30)   NOT NULL COMMENT 'KG, CBM, UNID, FCL, etc.',
  peso_bruto_kg   DECIMAL(12,3) NULL,
  peso_liquido_kg DECIMAL(12,3) NULL,
  volume_cbm      DECIMAL(10,3) NULL,
  valor           DECIMAL(15,2) NULL,
  moeda           CHAR(3)       NULL  DEFAULT 'USD',
  tipo_carga      ENUM('carga_geral','contentor') NULL,
  tipo_contentor  ENUM('20','40hc') NULL,

  PRIMARY KEY (id),
  UNIQUE KEY uq_processo_carga (processo_id),
  CONSTRAINT fk_carga_processo
    FOREIGN KEY (processo_id) REFERENCES processos(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Dados da mercadoria associada ao processo';

-- ------------------------------------------------------------
-- 4.1 Números de contentores da carga (1:N)
-- ------------------------------------------------------------

CREATE TABLE carga_containers (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  processo_id VARCHAR(36)   NOT NULL,
  numero      VARCHAR(50)   NOT NULL  COMMENT 'Ex: MSCU7654321',

  PRIMARY KEY (id),
  CONSTRAINT fk_container_processo
    FOREIGN KEY (processo_id) REFERENCES processos(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_container_numero (numero)
) ENGINE=InnoDB COMMENT='Números de contentores por processo';

-- ============================================================
-- 5. DOCUMENTOS DO PROCESSO
-- ============================================================

CREATE TABLE documentos (
  id                VARCHAR(36)   NOT NULL,
  processo_id       VARCHAR(36)   NOT NULL,
  tipo              ENUM(
                      'bl','awb','invoice','packing_list','certificado_origem',
                      'di','due','licenca','certificado_sanidade','outros'
                    ) NOT NULL,
  numero            VARCHAR(100)  NOT NULL,
  descricao         VARCHAR(300)  NULL,
  status            ENUM('pendente','recebido','em_analise','aprovado','rejeitado') NOT NULL DEFAULT 'pendente',
  data_emissao      DATE          NULL,
  data_validade     DATE          NULL,
  data_recebimento  DATE          NULL,
  emitido_por       VARCHAR(150)  NULL,
  observacoes       TEXT          NULL,
  arquivo_url       VARCHAR(500)  NULL  COMMENT 'URL / path do ficheiro digitalizado',
  created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_documento_processo
    FOREIGN KEY (processo_id) REFERENCES processos(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_doc_status (status),
  INDEX idx_doc_tipo (tipo),
  INDEX idx_doc_processo (processo_id)
) ENGINE=InnoDB COMMENT='Documentos associados ao processo';

-- ============================================================
-- 6. DOCUMENTOS DE DESEMBARAÇO ADUANEIRO
-- Checklist de sub-documentos do estado "em_desembaraco"
-- ============================================================

CREATE TABLE documentos_desembaraco (
  id                VARCHAR(80)   NOT NULL  COMMENT 'Chave semântica: nota_desalfandegamento, t1, etc.',
  processo_id       VARCHAR(36)   NOT NULL,
  nome              VARCHAR(150)  NOT NULL,
  recebido          TINYINT(1)    NOT NULL DEFAULT 0,
  data_recebimento  DATE          NULL,
  observacao        TEXT          NULL,

  PRIMARY KEY (id, processo_id),
  CONSTRAINT fk_desembaraco_processo
    FOREIGN KEY (processo_id) REFERENCES processos(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_desembaraco_processo (processo_id),
  INDEX idx_desembaraco_recebido (recebido)
) ENGINE=InnoDB COMMENT='Checklist de documentos para desembaraço aduaneiro';

-- ============================================================
-- 7. EVENTOS DE TRACKING
-- ============================================================

CREATE TABLE eventos_tracking (
  id          VARCHAR(36)   NOT NULL,
  processo_id VARCHAR(36)   NOT NULL,
  data        DATE          NOT NULL,
  local       VARCHAR(200)  NOT NULL,
  descricao   TEXT          NOT NULL,
  status      ENUM(
                'aguardando_embarque','em_transito','aguardando_chegada',
                'em_desembaraco','aguardando_entrega','entregue','cancelado',
                'problema','legalizacao','atracacao_navio','descarga_navio'
              ) NOT NULL,
  concluido   TINYINT(1)    NOT NULL DEFAULT 0,
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_evento_processo
    FOREIGN KEY (processo_id) REFERENCES processos(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_evento_processo (processo_id),
  INDEX idx_evento_data (data),
  INDEX idx_evento_concluido (concluido)
) ENGINE=InnoDB COMMENT='Histórico de eventos / tracking dos processos';

-- ============================================================
-- 8. LOG DE ALTERAÇÕES DE ESTADO (auditoria)
-- ============================================================

CREATE TABLE log_alteracoes_status (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  processo_id     VARCHAR(36)   NOT NULL,
  utilizador_id   VARCHAR(36)   NULL,
  status_anterior ENUM(
                    'aguardando_embarque','em_transito','aguardando_chegada',
                    'em_desembaraco','aguardando_entrega','entregue','cancelado',
                    'problema','legalizacao','atracacao_navio','descarga_navio'
                  ) NULL,
  status_novo     ENUM(
                    'aguardando_embarque','em_transito','aguardando_chegada',
                    'em_desembaraco','aguardando_entrega','entregue','cancelado',
                    'problema','legalizacao','atracacao_navio','descarga_navio'
                  ) NOT NULL,
  observacao      TEXT          NULL,
  created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_log_processo (processo_id),
  INDEX idx_log_user (utilizador_id),
  INDEX idx_log_data (created_at)
) ENGINE=InnoDB COMMENT='Log de auditoria de alterações de estado dos processos';

-- ============================================================
-- VIEWS ÚTEIS
-- ============================================================

-- Vista: processos activos com nome do cliente
CREATE OR REPLACE VIEW v_processos_ativos AS
SELECT
  p.id,
  p.numero,
  p.tipo,
  p.modo,
  p.status,
  p.urgente,
  p.eta,
  p.ata,
  p.origem_pais,
  p.origem_porto,
  p.destino_pais,
  p.destino_porto,
  p.armador,
  p.responsavel,
  p.updated_at,
  c.razao_social,
  c.nome_fantasia,
  c.pais AS cliente_pais,
  ca.descricao AS carga_descricao,
  ca.quantidade,
  ca.unidade
FROM processos p
INNER JOIN clientes c ON c.id = p.cliente_id
LEFT  JOIN carga    ca ON ca.processo_id = p.id
WHERE p.status NOT IN ('entregue','cancelado');

-- Vista: dashboard — estatísticas rápidas
CREATE OR REPLACE VIEW v_dashboard_stats AS
SELECT
  COUNT(*)                                                        AS total_ativos,
  SUM(status = 'em_transito')                                     AS em_transito,
  SUM(status = 'em_desembaraco')                                  AS em_desembaraco,
  SUM(status = 'problema')                                        AS problemas_ativos,
  SUM(urgente = 1)                                                AS urgentes,
  SUM(DATE(updated_at) = CURDATE() AND status = 'entregue')       AS entregues_hoje
FROM processos
WHERE status NOT IN ('cancelado');

-- Vista: documentos pendentes por processo
CREATE OR REPLACE VIEW v_documentos_pendentes AS
SELECT
  d.id,
  d.processo_id,
  p.numero AS processo_numero,
  d.tipo,
  d.numero AS documento_numero,
  d.status,
  d.data_emissao,
  c.nome_fantasia,
  c.razao_social
FROM documentos d
INNER JOIN processos p ON p.id = d.processo_id
INNER JOIN clientes  c ON c.id = p.cliente_id
WHERE d.status IN ('pendente','em_analise')
ORDER BY d.data_emissao;

-- Vista: checklist de desembaraço com progresso por processo
CREATE OR REPLACE VIEW v_desembaraco_progresso AS
SELECT
  dd.processo_id,
  p.numero,
  COUNT(*)                        AS total_docs,
  SUM(dd.recebido)                AS docs_recebidos,
  COUNT(*) - SUM(dd.recebido)     AS docs_pendentes,
  ROUND(SUM(dd.recebido) / COUNT(*) * 100, 0) AS pct_completo
FROM documentos_desembaraco dd
INNER JOIN processos p ON p.id = dd.processo_id
GROUP BY dd.processo_id, p.numero;

-- ============================================================
-- DADOS INICIAIS — SEED
-- ============================================================

-- ------------------------------------------------------------
-- Utilizadores
-- Nota: as senhas abaixo são apenas para demonstração.
--       Em produção use bcrypt ($2y$12$...) com cost factor ≥ 12.
-- ------------------------------------------------------------

INSERT INTO utilizadores (id, nome, username, email, senha_hash, role, avatar, bloqueado, created_at) VALUES
('u001', 'Administrador DPKT',  'admin',       'admin@dpkt.ao',        '$2y$12$PLACEHOLDER_admin',       'admin',      'AD', 0, '2024-01-01'),
('u002', 'Carlos Mendes',       'operador.a',  'cmendes@dpkt.ao',      '$2y$12$PLACEHOLDER_operadorA',   'operador',   'CM', 0, '2024-02-10'),
('u003', 'Fátima Nhantumbo',    'operador.b',  'fnhantumbo@dpkt.ao',   '$2y$12$PLACEHOLDER_operadorB',   'operador',   'FN', 0, '2024-03-15'),
('u004', 'José Macamo',         'supervisor',  'jmacamo@dpkt.ao',      '$2y$12$PLACEHOLDER_supervisor',  'supervisor', 'JM', 0, '2024-01-20'),
('u005', 'OP Terminal',         'op.terminal', 'terminal@dpkt.ao',     '$2y$12$PLACEHOLDER_terminal',    'terminal',   'OT', 0, '2024-06-01');

-- ------------------------------------------------------------
-- Clientes
-- ------------------------------------------------------------

INSERT INTO clientes (id, razao_social, nome_fantasia, nif, tipo_cliente, pais, cidade, ativo, created_at) VALUES
('c001', 'Moçambique Agro Industries, Lda.',                                              'MAI Agro',     '400123456',          'importador', 'Moçambique', 'Maputo',   1, '2024-01-15'),
('c002', 'Construções Zambeze, SA',                                                       'CZ Construções','400234567',          'importador', 'Moçambique', 'Beira',    1, '2024-02-01'),
('c003', 'Technolab Solutions, Lda.',                                                     'Technolab',    '400345678',          'ambos',      'Portugal',   'Lisboa',   1, '2024-03-10'),
('c004', 'Farmácias Saúde Total, Lda.',                                                   'Saúde Total',  '400456789',          'importador', 'Moçambique', 'Nampula',  1, '2024-04-05'),
('c005', 'Exportadora Tropical, SA',                                                      'Tropical Export','400567890',         'exportador', 'Moçambique', 'Maputo',   1, '2024-05-20'),
('c006', 'SOGIMAVE — Soc. de Importação e Exportação de Materiais e Viaturas, Lda.',     'SOGIMAVE',     '5417036789',         'exportador', 'Angola',     'Luanda',   1, '2024-06-01'),
('c007', 'CONGOMAT SARL',                                                                 'CONGOMAT',     'CD-KIN-2023-004521', 'importador', 'Congo RDC',  'Kinshasa', 1, '2024-07-15'),
('c008', 'Logimport Angola, Lda.',                                                        'Logimport',    '5417098123',         'ambos',      'Angola',     'Luanda',   1, '2024-08-10');

-- Contactos dos clientes
INSERT INTO cliente_contatos (cliente_id, nome, cargo, email, telefone, whatsapp) VALUES
('c001', 'Ana Machava',            'Diretora Comercial',         'ana@mai-agro.mz',        '+258 84 000 0001', NULL),
('c002', 'Carlos Nhamussua',       'Gestor de Compras',          'carlos@czambeze.co.mz',  '+258 82 000 0002', NULL),
('c003', 'Filipe Cardoso',         'CEO',                        'filipe@technolab.pt',    '+351 21 000 0003', NULL),
('c004', 'Beatriz Sitoe',          'Gerente de Logística',       'bsitoe@saudetotal.mz',   NULL,               '+258 84 000 0004'),
('c005', 'João Tembe',             'Diretor de Exportações',     'jtembe@tropicalexport.co.mz', NULL,          NULL),
('c006', 'Manuel Lopes da Silva',  'Director Geral',             'mlopes@sogimave.ao',     NULL,               '+244 923 456 789'),
('c006', 'Carla Neto',             'Gestora de Logística',       NULL,                     '+244 912 345 678', NULL),
('c007', 'Patrick Mbala Nzinga',   'Directeur des Achats',       'pmbala@congomat.cd',     NULL,               '+243 812 345 678'),
('c008', 'Ana Cristina Ferreira',  'Responsável de Importações', 'acferreira@logimport.ao','+244 934 567 890', NULL);

-- ------------------------------------------------------------
-- Processos
-- ------------------------------------------------------------

INSERT INTO processos (
  id, numero, tipo, modo, status, cliente_id, incoterm,
  origem_pais, origem_porto, origem_cidade,
  destino_pais, destino_porto, destino_cidade,
  armador, navio, voyage, bl, etd, eta, atd, ata,
  responsavel, urgente, created_at, updated_at
) VALUES
-- p001 — Importação marítima, em desembaraço
('p001','DPKT-IMP-2025-0141','importacao','maritimo','em_desembaraco','c001','CIF',
  'Brasil','Porto de Santos','Santos',
  'Moçambique','Porto de Maputo','Maputo',
  'MSC','MSC ADRIANA','MS2406E','MSCUMZ0123456',
  '2025-05-20','2025-06-12','2025-05-22','2025-06-14',
  'Operador A', 0, '2025-05-15','2025-06-14'),

-- p002 — Importação marítima, em trânsito
('p002','DPKT-IMP-2025-0138','importacao','maritimo','em_transito','c002','FOB',
  'China','Porto de Xangai','Xangai',
  'Moçambique','Porto da Beira','Beira',
  'COSCO','COSCO SHIPPING UNIVERSE','CS025W','COSUMZB0234567',
  '2025-06-01','2025-07-05','2025-06-03', NULL,
  'Operador B', 0, '2025-05-20','2025-06-18'),

-- p003 — Exportação aérea, aguardando embarque
('p003','DPKT-EXP-2025-0056','exportacao','aereo','aguardando_embarque','c003','DAP',
  'Moçambique','Aeroporto Internacional de Maputo','Maputo',
  'Portugal','Aeroporto de Lisboa','Lisboa',
  'LAM Moçambique', NULL,'TM102', NULL,
  '2025-06-25','2025-06-26', NULL, NULL,
  'Operador A', 0, '2025-06-18','2025-06-19'),

-- p004 — Importação marítima, problema/urgente
('p004','DPKT-IMP-2025-0133','importacao','maritimo','problema','c001','CIF',
  'Índia','Porto de Mundra','Mundra',
  'Moçambique','Porto de Maputo','Maputo',
  'Evergreen','EVER GIVEN','EG2025W','EVGUMZ0112233',
  '2025-05-10','2025-06-08','2025-05-12','2025-06-10',
  'Operador B', 1, '2025-05-01','2025-06-12'),

-- p005 — Importação aérea, aguardando entrega, urgente
('p005','DPKT-IMP-2025-0145','importacao','aereo','aguardando_entrega','c004','CIP',
  'África do Sul','Aeroporto O.R. Tambo','Joanesburgo',
  'Moçambique','Aeroporto de Nampula','Nampula',
  'South African Airways', NULL,'SA122', NULL,
  '2025-06-15','2025-06-15','2025-06-15','2025-06-15',
  'Operador C', 1, '2025-06-10','2025-06-15'),

-- p006 — Exportação marítima, entregue
('p006','DPKT-EXP-2025-0049','exportacao','maritimo','entregue','c005','FOB',
  'Moçambique','Porto de Maputo','Maputo',
  'China','Porto de Tianjin','Tianjin',
  'MSC','MSC ELEANOR','MS2405W','MSCUMZ0098765',
  '2025-05-05','2025-06-02','2025-05-07','2025-06-04',
  'Operador A', 0, '2025-04-20','2025-06-06'),

-- p007 — Trânsito rodoviário, em trânsito (Angola→RDC)
('p007','DPKT-TRN-2025-0062','transito','rodoviario','em_transito','c006','DAP',
  'Angola','Terminal de Carga de Luanda','Luanda',
  'Congo RDC','Posto Fronteiriço de Luvo','Luvo',
  'Transportes Lusaka, Lda.', NULL,'TL-2025-062','CMR-TL-2025-062',
  '2025-06-14','2025-06-17','2025-06-14', NULL,
  'Operador A', 0, '2025-06-10','2025-06-16'),

-- p008 — Trânsito rodoviário, em desembaraço
('p008','DPKT-TRN-2025-0059','transito','rodoviario','em_desembaraco','c007','DDP',
  'Angola','Porto de Luanda','Luanda',
  'Congo RDC','Posto Fronteiriço de Luvo','Luvo',
  'Trans-Kongo SARL', NULL,'TK-2025-059','CMR-TK-2025-059',
  '2025-06-08','2025-06-11','2025-06-08','2025-06-11',
  'Operador B', 0, '2025-06-05','2025-06-13'),

-- p009 — Trânsito rodoviário, aguardando embarque
('p009','DPKT-TRN-2025-0067','transito','rodoviario','aguardando_embarque','c006','DAP',
  'Angola','Terminal de Carga de Luanda','Luanda',
  'Congo RDC','Posto Fronteiriço de Luvo','Luvo',
  'Transportes Lusaka, Lda.', NULL,'TL-2025-067','CMR-TL-2025-067',
  '2025-06-21','2025-06-24', NULL, NULL,
  'Operador A', 0, '2025-06-17','2025-06-18'),

-- p010 — Trânsito rodoviário, entregue
('p010','DPKT-TRN-2025-0051','transito','rodoviario','entregue','c007','DDP',
  'Angola','Porto de Luanda','Luanda',
  'Congo RDC','Posto Fronteiriço de Luvo','Luvo',
  'Trans-Kongo SARL', NULL,'TK-2025-051','CMR-TK-2025-051',
  '2025-05-20','2025-05-23','2025-05-20','2025-05-23',
  'Operador B', 0, '2025-05-15','2025-05-26'),

-- p011 — Trânsito rodoviário, problema/urgente
('p011','DPKT-TRN-2025-0055','transito','rodoviario','problema','c007','DAP',
  'Angola','Terminal de Carga de Luanda','Luanda',
  'Congo RDC','Posto Fronteiriço de Luvo','Luvo',
  'Transportes Lusaka, Lda.', NULL,'TL-2025-055','CMR-TL-2025-055',
  '2025-05-28','2025-05-31','2025-05-28','2025-05-31',
  'Operador A', 1, '2025-05-25','2025-06-01'),

-- p012 — Trânsito rodoviário, aguardando entrega
('p012','DPKT-TRN-2025-0071','transito','rodoviario','aguardando_entrega','c008','DAP',
  'Angola','Terminal de Carga de Luanda','Luanda',
  'Congo RDC','Posto Fronteiriço de Luvo','Luvo',
  'Trans-Kongo SARL', NULL,'TK-2025-071','CMR-TK-2025-071',
  '2025-06-16','2025-06-19','2025-06-16','2025-06-19',
  'Operador C', 0, '2025-06-14','2025-06-19');

-- Observações nos processos com problema
UPDATE processos SET observacoes =
  'URGENTE: Licença de importação em falta. Cliente notificado. A aguardar providências do IPEME.'
WHERE id = 'p004';

UPDATE processos SET observacoes =
  'URGENTE: Licença de importação caducada na fronteira de Luvo. Carga retida pela DGD-Congo. Cliente notificado. A aguardar nova licença emitida em Kinshasa.'
WHERE id = 'p011';

-- ------------------------------------------------------------
-- Carga
-- ------------------------------------------------------------

INSERT INTO carga (processo_id, descricao, ncm, quantidade, unidade, peso_bruto_kg, volume_cbm, valor, moeda) VALUES
('p001','Fertilizantes NPK a granel',                          '3105.20.00', 1,   'FCL 40''',    26500, 67.6,  42000,  'USD'),
('p002','Materiais de construção — cimento e varão',           '2523.29.10', 3,   'FCL 40'' HC', 78000, 204,   125000, 'USD'),
('p003','Peças electrónicas — componentes de reparação',       '8473.30.00', 4,   'CX',          85,    0.4,   8500,   'EUR'),
('p004','Equipamento agrícola — tratores e peças',             '8701.91.00', 2,   'FCL 40'' HC', 48000, 136,   210000, 'USD'),
('p005','Medicamentos e vacinas refrigeradas',                 '3002.20.00', 6,   'CX',          142,   0.8,   35000,  'USD'),
('p006','Madeira em bruto — mogno e pau-preto',                '4403.49.00', 2,   'FCL 40'' OT', 52000, 138,   88000,  'USD'),
('p007','Materiais de construção e ferragens — FCL 40''',      '7308.90.00', 1,   'FCL 40''',    22500, 67,    68000,  'USD'),
('p008','Viaturas 4x4 — 5 unidades Toyota Land Cruiser',       '8703.32.90', 5,   'VTR',         11250, 65,    185000, 'USD'),
('p009','Geradores e Equipamento Eléctrico — FCL 20''',        '8502.13.00', 1,   'FCL 20''',    11800, 33,    54000,  'USD'),
('p010','Pick-ups e Utilitários — 8 unidades',                 '8703.32.90', 8,   'VTR',         16400, 88,    224000, 'USD'),
('p011','Materiais de construção — FCL 40'' (cimento/varão)',  '7214.20.00', 1,   'FCL 40''',    24000, 67,    38000,  'USD'),
('p012','Carga geral — Electrodomésticos e Bens de Consumo',   '8516.60.00', 1,   'FCL 40'' HC', 19500, 76,    92000,  'USD');

-- Números de contentores
INSERT INTO carga_containers (processo_id, numero) VALUES
('p001','MSCU7654321'),
('p002','COSU8765432'),('p002','COSU8765433'),('p002','COSU8765434'),
('p006','MSCU9876541'),('p006','MSCU9876542'),
('p007','LUA-C40-2025-062'),
('p009','LUA-C20-2025-067'),
('p011','LUA-C40-2025-055'),
('p012','LUA-C40H-2025-071');

-- ------------------------------------------------------------
-- Documentos
-- ------------------------------------------------------------

INSERT INTO documentos (id, processo_id, tipo, numero, descricao, status, data_emissao, data_recebimento, emitido_por) VALUES
-- p001
('d001','p001','bl',           'MSCUMZ0123456',       'Bill of Lading original',                  'aprovado',   '2025-05-23','2025-05-28','MSC'),
('d002','p001','invoice',      'INV-BR-2025-0987',    NULL,                                       'aprovado',   '2025-05-20','2025-05-22', NULL),
('d003','p001','packing_list', 'PL-BR-2025-0987',     NULL,                                       'aprovado',   '2025-05-20', NULL,        NULL),
('d004','p001','di',           'DI-2025-MZQ-041',     'DI em análise pela Alfândega',             'em_analise', NULL,        NULL,        NULL),
-- p002
('d005','p002','bl',           'COSUMZB0234567',      NULL,                                       'recebido',   NULL,        NULL,       'COSCO'),
('d006','p002','invoice',      'INV-CN-2025-2341',    NULL,                                       'recebido',   NULL,        NULL,        NULL),
('d007','p002','packing_list', 'PL-CN-2025-2341',     NULL,                                       'recebido',   NULL,        NULL,        NULL),
-- p003
('d008','p003','awb',          'TM-2025-0341',        NULL,                                       'pendente',   NULL,        NULL,       'LAM'),
('d009','p003','invoice',      'INV-TL-2025-0120',    NULL,                                       'recebido',   NULL,        NULL,        NULL),
('d010','p003','due',          'DUE-2025-MZQ-022',    NULL,                                       'em_analise', NULL,        NULL,        NULL),
-- p004
('d011','p004','bl',           'EVGUMZ0112233',       NULL,                                       'recebido',   NULL,        NULL,        NULL),
('d012','p004','invoice',      'INV-IN-2025-0445',    NULL,                                       'recebido',   NULL,        NULL,        NULL),
('d013','p004','licenca',      'LI-2025-MZQ-007',     'Licença de importação em falta — processo retido','pendente',NULL,   NULL,        NULL),
-- p005
('d014','p005','awb',          'SA-2025-NMP-088',     NULL,                                       'aprovado',   NULL,        NULL,        NULL),
('d015','p005','certificado_sanidade','CS-ZA-2025-0567',NULL,                                     'aprovado',   NULL,        NULL,        NULL),
('d016','p005','invoice',      'INV-ZA-2025-0321',    NULL,                                       'aprovado',   NULL,        NULL,        NULL),
-- p006
('d017','p006','bl',           'MSCUMZ0098765',       NULL,                                       'aprovado',   NULL,        NULL,        NULL),
('d018','p006','due',          'DUE-2025-MZQ-015',    NULL,                                       'aprovado',   NULL,        NULL,        NULL),
('d019','p006','certificado_origem','CO-MZ-2025-0234',NULL,                                       'aprovado',   NULL,        NULL,        NULL),
-- p007
('d020','p007','bl',           'CMR-TL-2025-062',     'Carta de Porte Rodoviária (CMR)',          'recebido',   '2025-06-13','2025-06-13','Transportes Lusaka, Lda.'),
('d021','p007','invoice',      'INV-SG-2025-0301',    NULL,                                       'recebido',   '2025-06-10', NULL,        NULL),
('d022','p007','packing_list', 'PL-SG-2025-0301',     NULL,                                       'recebido',   '2025-06-10', NULL,        NULL),
('d023','p007','certificado_origem','CO-AO-2025-0198','Cert. Origem — em validação pela fronteira','em_analise',NULL,        NULL,        NULL),
-- p008
('d024','p008','invoice',      'INV-CM-2025-0278',    NULL,                                       'aprovado',   '2025-06-05','2025-06-06', NULL),
('d025','p008','bl',           'CMR-TK-2025-059',     'Carta de Porte Rodoviária',                'aprovado',   '2025-06-07','2025-06-07','Trans-Kongo SARL'),
('d026','p008','certificado_origem','CO-AO-2025-0184',NULL,                                       'aprovado',   NULL,        NULL,        NULL),
('d027','p008','di',           'DI-CD-2025-LUV-014',  'Declaração de importação submetida à DGD-Congo','em_analise',NULL,   NULL,        NULL),
-- p009
('d028','p009','bl',           'CMR-TL-2025-067',     'CMR em elaboração',                        'pendente',   NULL,        NULL,       'Transportes Lusaka, Lda.'),
('d029','p009','invoice',      'INV-SG-2025-0318',    NULL,                                       'recebido',   '2025-06-17', NULL,        NULL),
('d030','p009','packing_list', 'PL-SG-2025-0318',     NULL,                                       'recebido',   NULL,        NULL,        NULL),
-- p010
('d031','p010','invoice',      'INV-CM-2025-0241',    NULL,                                       'aprovado',   NULL,        NULL,        NULL),
('d032','p010','bl',           'CMR-TK-2025-051',     NULL,                                       'aprovado',   NULL,        NULL,       'Trans-Kongo SARL'),
('d033','p010','certificado_origem','CO-AO-2025-0163',NULL,                                       'aprovado',   NULL,        NULL,        NULL),
-- p011
('d034','p011','bl',           'CMR-TL-2025-055',     NULL,                                       'recebido',   NULL,        NULL,       'Transportes Lusaka, Lda.'),
('d035','p011','invoice',      'INV-LG-2025-0259',    NULL,                                       'recebido',   NULL,        NULL,        NULL),
('d036','p011','licenca',      'LIC-CD-2025-014',     'Licença de importação caducada — requer renovação','pendente',NULL,  NULL,        NULL),
-- p012
('d037','p012','bl',           'CMR-TK-2025-071',     NULL,                                       'aprovado',   '2025-06-15','2025-06-15','Trans-Kongo SARL'),
('d038','p012','invoice',      'INV-LI-2025-0334',    NULL,                                       'aprovado',   NULL,        NULL,        NULL),
('d039','p012','packing_list', 'PL-LI-2025-0334',     NULL,                                       'aprovado',   NULL,        NULL,        NULL),
('d040','p012','di',           'DI-CD-2025-LUV-019',  'Declaração de importação aprovada pela DGD','aprovado',  NULL,        NULL,        NULL);

-- ------------------------------------------------------------
-- Documentos de Desembaraço
-- ------------------------------------------------------------

-- p001 — em desembaraço (2 de 5 recebidos)
INSERT INTO documentos_desembaraco (id, processo_id, nome, recebido, data_recebimento) VALUES
('nota_desalfandegamento','p001','Nota de Desalfandegamento',1,'2025-06-15'),
('t1',                   'p001','T1',                        1,'2025-06-16'),
('fatura_porto',         'p001','Fatura do Porto',           0, NULL),
('acompanhamento_fiscal','p001','Acompanhamento Fiscal',      0, NULL),
('fatura_terminal',      'p001','Fatura do Terminal',        0, NULL);

-- p008 — em desembaraço (3 de 5 recebidos)
INSERT INTO documentos_desembaraco (id, processo_id, nome, recebido, data_recebimento) VALUES
('nota_desalfandegamento','p008','Nota de Desalfandegamento',1,'2025-06-12'),
('t1',                   'p008','T1',                        1,'2025-06-12'),
('fatura_porto',         'p008','Fatura do Porto',           1,'2025-06-13'),
('acompanhamento_fiscal','p008','Acompanhamento Fiscal',      0, NULL),
('fatura_terminal',      'p008','Fatura do Terminal',        0, NULL);

-- ------------------------------------------------------------
-- Eventos de Tracking
-- ------------------------------------------------------------

INSERT INTO eventos_tracking (id, processo_id, data, local, descricao, status, concluido) VALUES
-- p001
('e001','p001','2025-05-22','Porto de Santos, Brasil',         'Embarque confirmado no navio MSC ADRIANA',              'aguardando_chegada',  1),
('e002','p001','2025-06-05','Oceano Índico',                   'Navio em trânsito',                                     'em_transito',         1),
('e003','p001','2025-06-14','Porto de Maputo, Moçambique',     'Navio atracou no Porto de Maputo — ATA confirmada',     'em_desembaraco',      1),
('e004','p001','2025-06-16','Alfândega de Maputo',             'DI submetida — aguardando parametrização',              'em_desembaraco',      0),
('e005','p001','2025-06-20','Porto de Maputo',                 'Liberação e entrega prevista',                          'aguardando_entrega',  0),
-- p002
('e006','p002','2025-06-03','Porto de Xangai, China',         'Embarque confirmado — 3 containers carregados',          'em_transito',         1),
('e007','p002','2025-06-20','Estreito de Malaca',             'Navio em trânsito — posição actualizada',                'em_transito',         0),
-- p003
('e008','p003','2025-06-20','DPKT Maputo',                    'Processo aberto — documentação em preparação',           'aguardando_embarque', 1),
-- p004
('e009','p004','2025-05-12','Porto de Mundra, Índia',         'Embarque confirmado',                                    'em_transito',         1),
('e010','p004','2025-06-10','Porto de Maputo',                'Carga chegou ao porto',                                  'aguardando_chegada',  1),
('e011','p004','2025-06-12','Alfândega de Maputo',            'PROBLEMA: Licença de importação em falta — processo retido pela Alfândega','problema',0),
-- p005
('e012','p005','2025-06-15','Joanesburgo, África do Sul',     'Carga embarcada no voo SA122',                           'em_transito',         1),
('e013','p005','2025-06-15','Aeroporto de Nampula',           'Carga chegou — Desembaraço concluído',                   'aguardando_entrega',  1),
('e014','p005','2025-06-19','Nampula',                        'Entrega ao cliente prevista para hoje',                  'aguardando_entrega',  0),
-- p006
('e015','p006','2025-05-07','Porto de Maputo',                'Embarque concluído',                                     'em_transito',         1),
('e016','p006','2025-06-04','Porto de Tianjin, China',        'Carga chegou ao destino',                                'entregue',            1),
('e017','p006','2025-06-06','Tianjin, China',                 'Desembaraço concluído — entrega ao consignatário confirmada','entregue',         1),
-- p007
('e018','p007','2025-06-13','Terminal de Carga de Luanda, Angola','Contentor carregado e selado — camião pronto para partida','aguardando_embarque',1),
('e019','p007','2025-06-14','Luanda, Angola',                 'Camião partiu de Luanda em direcção a Luvo',             'em_transito',         1),
('e020','p007','2025-06-16','Malanje, Angola',                'Camião em trânsito — posição actualizada em Malanje',    'em_transito',         0),
('e021','p007','2025-06-17','Posto Fronteiriço de Luvo, Congo RDC','Chegada e início do desembaraço aduaneiro previsto','aguardando_chegada',  0),
-- p008
('e022','p008','2025-06-08','Porto de Luanda, Angola',        '5 viaturas carregadas em rolo-rolo — partida confirmada','aguardando_embarque', 1),
('e023','p008','2025-06-09','Estrada Nacional EN230, Angola', 'Comboio de camiões em trânsito para a fronteira',        'em_transito',         1),
('e024','p008','2025-06-11','Posto Fronteiriço de Luvo, Congo RDC','Viaturas chegaram à fronteira — início do desembaraço','em_desembaraco',    1),
('e025','p008','2025-06-13','DGD — Direcção Geral das Alfândegas, Luvo','Declaração de importação submetida — aguardar liquidação','em_desembaraco',0),
('e026','p008','2025-06-18','Luvo, Congo RDC',                'Liquidação e entrega ao consignatário prevista',         'aguardando_entrega',  0),
-- p009
('e027','p009','2025-06-18','DPKT — Luanda',                 'Processo aberto — documentação em preparação para carga de geradores','aguardando_embarque',1),
('e028','p009','2025-06-21','Terminal de Carga de Luanda',   'Carregamento do contentor FCL 20'' previsto',             'aguardando_embarque', 0),
-- p010
('e029','p010','2025-05-20','Porto de Luanda, Angola',        '8 viaturas carregadas — caravana partiu de Luanda',     'em_transito',         1),
('e030','p010','2025-05-23','Posto Fronteiriço de Luvo, Congo RDC','Chegada à fronteira — desembaraço iniciado',        'em_desembaraco',      1),
('e031','p010','2025-05-25','Luvo, Congo RDC',                'Desembaraço concluído — todas as taxas liquidadas',      'aguardando_entrega',  1),
('e032','p010','2025-05-26','Kinshasa, Congo RDC',            '8 viaturas entregues ao cliente CONGOMAT — processo concluído','entregue',        1),
-- p011
('e033','p011','2025-05-28','Terminal de Carga de Luanda',   'Contentor carregado e camião partiu de Luanda',           'em_transito',         1),
('e034','p011','2025-05-31','Posto Fronteiriço de Luvo, Congo RDC','Camião chegou à fronteira — início da inspecção aduaneira','aguardando_chegada',1),
('e035','p011','2025-06-01','DGD — Luvo, Congo RDC',         'PROBLEMA: Licença de importação caducada — carga retida pela alfândega congolesa','problema',0),
-- p012
('e036','p012','2025-06-16','Terminal de Carga de Luanda',   'Contentor carregado — camião partiu de Luanda com escolta','em_transito',         1),
('e037','p012','2025-06-19','Posto Fronteiriço de Luvo, Congo RDC','Chegada à fronteira — desembaraço concluído com sucesso','em_desembaraco',   1),
('e038','p012','2025-06-19','Luvo, Congo RDC',               'Carga liberada — a aguardar camião do consignatário para colecta','aguardando_entrega',0);

-- ============================================================
-- REACTIVAR VERIFICAÇÃO DE CHAVES ESTRANGEIRAS
-- ============================================================

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- VERIFICAÇÃO RÁPIDA (opcional — pode remover em produção)
-- ============================================================

SELECT 'utilizadores'            AS tabela, COUNT(*) AS registos FROM utilizadores
UNION ALL
SELECT 'clientes',               COUNT(*) FROM clientes
UNION ALL
SELECT 'cliente_contatos',       COUNT(*) FROM cliente_contatos
UNION ALL
SELECT 'processos',              COUNT(*) FROM processos
UNION ALL
SELECT 'carga',                  COUNT(*) FROM carga
UNION ALL
SELECT 'carga_containers',       COUNT(*) FROM carga_containers
UNION ALL
SELECT 'documentos',             COUNT(*) FROM documentos
UNION ALL
SELECT 'documentos_desembaraco', COUNT(*) FROM documentos_desembaraco
UNION ALL
SELECT 'eventos_tracking',       COUNT(*) FROM eventos_tracking;

-- ============================================================
-- FIM DO SCRIPT
-- ============================================================
