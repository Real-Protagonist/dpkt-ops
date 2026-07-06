-- ============================================================
-- DPKT-OPS — Migração v1.2
-- Novo fluxo de Trânsito: aguardando_legalizacao → aguardando_navio
--   → submissao_agt → em_desembaraco → em_transito → entregue → concluido
--
-- Executar no painel MySQL do Hostinger APÓS migrate_v1_1.sql
-- SEGURO: usa MODIFY COLUMN sem perder dados existentes
-- ============================================================

-- ------------------------------------------------------------
-- 1. Adicionar novos valores ao ENUM status da tabela processos
-- ------------------------------------------------------------
ALTER TABLE processos
  MODIFY COLUMN status ENUM(
    'aguardando_embarque',
    'em_transito',
    'aguardando_chegada',
    'em_desembaraco',
    'aguardando_entrega',
    'entregue',
    'concluido',
    'cancelado',
    'problema',
    'aguardando_legalizacao',
    'aguardando_navio',
    'submissao_agt',
    'legalizacao',
    'atracacao_navio',
    'descarga_navio'
  ) NOT NULL DEFAULT 'aguardando_embarque';


-- ------------------------------------------------------------
-- 2. Actualizar ENUM em log_alteracoes_status
-- ------------------------------------------------------------
ALTER TABLE log_alteracoes_status
  MODIFY COLUMN status_anterior ENUM(
    'aguardando_embarque','em_transito','aguardando_chegada','em_desembaraco',
    'aguardando_entrega','entregue','concluido','cancelado','problema',
    'aguardando_legalizacao','aguardando_navio','submissao_agt',
    'legalizacao','atracacao_navio','descarga_navio'
  ) NULL,
  MODIFY COLUMN status_novo ENUM(
    'aguardando_embarque','em_transito','aguardando_chegada','em_desembaraco',
    'aguardando_entrega','concluido','cancelado','problema',
    'aguardando_legalizacao','aguardando_navio','submissao_agt',
    'aguardando_entrega','entregue',
    'legalizacao','atracacao_navio','descarga_navio'
  ) NOT NULL;


-- ------------------------------------------------------------
-- 3. Actualizar ENUM em eventos_tracking (se existir a coluna status)
-- ------------------------------------------------------------
ALTER TABLE eventos_tracking
  MODIFY COLUMN status ENUM(
    'aguardando_embarque','em_transito','aguardando_chegada','em_desembaraco',
    'aguardando_entrega','entregue','concluido','cancelado','problema',
    'aguardando_legalizacao','aguardando_navio','submissao_agt',
    'legalizacao','atracacao_navio','descarga_navio'
  ) NOT NULL;


-- ------------------------------------------------------------
-- 4. Migrar processos de trânsito com fluxo legado para o novo
--    (opcional — apenas se quiser migrar dados existentes)
--    DESCOMENTA as linhas abaixo se necessário:
-- ------------------------------------------------------------
-- UPDATE processos SET status = 'aguardando_legalizacao'
--   WHERE status = 'legalizacao' AND tipo = 'transito';
--
-- UPDATE processos SET status = 'aguardando_navio'
--   WHERE status IN ('atracacao_navio','descarga_navio') AND tipo = 'transito';


-- ------------------------------------------------------------
-- 5. Verificação final
-- ------------------------------------------------------------
SELECT
  status,
  COUNT(*) AS total
FROM processos
GROUP BY status
ORDER BY total DESC;
