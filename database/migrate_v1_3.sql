-- ============================================================
-- DPKT-OPS — Migração v1.3
-- Novidades:
--   1. Coluna `fronteira` na tabela processos
--   2. Tabela `notificacoes` para alertas em tempo real (polling 30s)
--
-- Compatível com MySQL 5.7+ e MariaDB 10.2+
-- Executar no painel phpMyAdmin do Hostinger APÓS migrate_v1_2.sql
--
-- INSTRUÇÕES:
--   Execute o PASSO 1 e o PASSO 2 separadamente se um deles falhar.
--   Se "Duplicate column name 'fronteira'" aparecer → coluna já existe, ignore.
--   Se "Table 'notificacoes' already exists"       → tabela já existe, ignore.
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- PASSO 1: Adicionar coluna fronteira à tabela processos
-- (Se der erro "Duplicate column name" é porque já existe — pode ignorar)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE processos
  ADD COLUMN fronteira VARCHAR(100) NULL
  AFTER destino_cidade;


-- ─────────────────────────────────────────────────────────────
-- PASSO 2: Adicionar push_token à tabela utilizadores
-- (Guarda o Expo Push Token de cada dispositivo)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE utilizadores
  ADD COLUMN push_token VARCHAR(255) NULL
  AFTER avatar;


-- ─────────────────────────────────────────────────────────────
-- PASSO 3: Criar tabela de notificações
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notificacoes (
  id              VARCHAR(40)  NOT NULL,
  utilizador_id   VARCHAR(36)  NOT NULL,
  processo_id     VARCHAR(36)  NULL,
  processo_numero VARCHAR(60)  NULL,
  tipo            VARCHAR(30)  NOT NULL DEFAULT 'status_change',
  mensagem        TEXT         NOT NULL,
  lida            TINYINT(1)   NOT NULL DEFAULT 0,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_notif_user      (utilizador_id),
  INDEX idx_notif_nao_lidas (utilizador_id, lida),

  CONSTRAINT fk_notif_utilizador
    FOREIGN KEY (utilizador_id) REFERENCES utilizadores(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_processo
    FOREIGN KEY (processo_id)   REFERENCES processos(id)    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────
-- PASSO 4: Verificação
-- ─────────────────────────────────────────────────────────────
SELECT 'OK - processos.fronteira' AS resultado, COLUMN_NAME, COLUMN_TYPE
  FROM INFORMATION_SCHEMA.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE()
   AND TABLE_NAME   = 'processos'
   AND COLUMN_NAME  = 'fronteira';

SELECT 'OK - utilizadores.push_token' AS resultado, COLUMN_NAME, COLUMN_TYPE
  FROM INFORMATION_SCHEMA.COLUMNS
 WHERE TABLE_SCHEMA = DATABASE()
   AND TABLE_NAME   = 'utilizadores'
   AND COLUMN_NAME  = 'push_token';

SELECT 'OK - notificacoes' AS resultado, COUNT(*) AS linhas
  FROM notificacoes;
