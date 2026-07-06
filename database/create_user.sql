-- ============================================================
--  DPKT-TRANSITARIO — Criação do Utilizador MySQL
-- ============================================================

-- Criar utilizador ghost_recon (se não existir)
CREATE USER IF NOT EXISTS 'ghost_recon'@'localhost'
  IDENTIFIED BY 'dpkt-ops-112233!';

-- Conceder todos os privilégios sobre a base de dados dpkt_transitario
GRANT ALL PRIVILEGES ON dpkt_transitario.* TO 'ghost_recon'@'localhost';

-- Aplicar alterações de privilégios
FLUSH PRIVILEGES;

-- Confirmação
SELECT
  user           AS utilizador,
  host           AS host,
  account_locked AS bloqueado
FROM mysql.user
WHERE user = 'ghost_recon';
