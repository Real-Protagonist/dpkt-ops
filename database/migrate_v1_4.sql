-- ============================================================
-- DPKT-OPS — Migração v1.4
-- Novidades:
--   1. Tabela `recuperacao_senha` para o fluxo de recuperação
--      de senha por código enviado por e-mail (OTP 6 dígitos,
--      validade 15 min, máximo 3 tentativas)
--
-- Compatível com MySQL 5.7+ e MariaDB 10.2+
-- Executar no painel phpMyAdmin do Hostinger APÓS migrate_v1_3.sql
--
-- INSTRUÇÕES:
--   Se "Table 'recuperacao_senha' already exists" → tabela já
--   existe, ignore.
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- PASSO 1: Criar tabela de recuperação de senha
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS recuperacao_senha (
  id           VARCHAR(40)  NOT NULL,
  email        VARCHAR(254) NOT NULL,
  codigo       VARCHAR(6)   NOT NULL,
  tentativas   TINYINT(1)   NOT NULL DEFAULT 0,
  usado        TINYINT(1)   NOT NULL DEFAULT 0,
  expira_em    DATETIME     NOT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_recup_email   (email),
  INDEX idx_recup_expiry  (expira_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────
-- PASSO 2: Verificação
-- ─────────────────────────────────────────────────────────────
SELECT 'OK - recuperacao_senha' AS resultado, COUNT(*) AS linhas
  FROM recuperacao_senha;
