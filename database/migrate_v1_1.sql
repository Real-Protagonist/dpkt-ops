-- ============================================================
-- DPKT-OPS — Migração v1.1
-- Executar no painel MySQL do Hostinger para corrigir a BD
-- de produção que foi criada antes da versão actual.
-- SEGURO: todos os comandos usam IF NOT EXISTS / IF EXISTS
-- ============================================================

-- ------------------------------------------------------------
-- 1. Criar tabela de log de alterações de status (se não existir)
--    Esta tabela é necessária para o PATCH /api/processos/{id}
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS log_alteracoes_status (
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
  INDEX idx_log_processo   (processo_id),
  INDEX idx_log_user       (utilizador_id),
  INDEX idx_log_data       (created_at)
) ENGINE=InnoDB COMMENT='Log de auditoria de alterações de estado dos processos';


-- ------------------------------------------------------------
-- 2. Criar tabela de documentos de desembaraço (se não existir)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documentos_desembaraco (
  id                VARCHAR(80)   NOT NULL  COMMENT 'Chave semântica: nota_remocao, t1, etc.',
  processo_id       VARCHAR(36)   NOT NULL,
  nome              VARCHAR(150)  NOT NULL,
  recebido          TINYINT(1)    NOT NULL DEFAULT 0,
  data_recebimento  DATE          NULL,
  observacao        TEXT          NULL,
  PRIMARY KEY (id, processo_id),
  CONSTRAINT fk_desembaraco_processo
    FOREIGN KEY (processo_id) REFERENCES processos(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_desembaraco_processo (processo_id)
) ENGINE=InnoDB COMMENT='Checklist de documentos para desembaraço aduaneiro';


-- ------------------------------------------------------------
-- 3. Inicializar checklist para processos JÁ em em_desembaraco
--    que não têm registos em documentos_desembaraco
-- ------------------------------------------------------------
INSERT IGNORE INTO documentos_desembaraco (processo_id, id, nome, recebido)
SELECT p.id, 'nota_remocao', 'Nota de Remoção', 0
FROM processos p
WHERE p.status = 'em_desembaraco'
  AND NOT EXISTS (
    SELECT 1 FROM documentos_desembaraco dd WHERE dd.processo_id = p.id
  );

INSERT IGNORE INTO documentos_desembaraco (processo_id, id, nome, recebido)
SELECT p.id, 't1', 'T1', 0
FROM processos p
WHERE p.status = 'em_desembaraco'
  AND NOT EXISTS (
    SELECT 1 FROM documentos_desembaraco dd WHERE dd.processo_id = p.id AND dd.id = 't1'
  );

INSERT IGNORE INTO documentos_desembaraco (processo_id, id, nome, recebido)
SELECT p.id, 'fatura_porto', 'Fatura do Porto', 0
FROM processos p
WHERE p.status = 'em_desembaraco'
  AND NOT EXISTS (
    SELECT 1 FROM documentos_desembaraco dd WHERE dd.processo_id = p.id AND dd.id = 'fatura_porto'
  );

INSERT IGNORE INTO documentos_desembaraco (processo_id, id, nome, recebido)
SELECT p.id, 'acompanhamento_fiscal', 'Acompanhamento Fiscal', 0
FROM processos p
WHERE p.status = 'em_desembaraco'
  AND NOT EXISTS (
    SELECT 1 FROM documentos_desembaraco dd WHERE dd.processo_id = p.id AND dd.id = 'acompanhamento_fiscal'
  );

INSERT IGNORE INTO documentos_desembaraco (processo_id, id, nome, recebido)
SELECT p.id, 'fatura_terminal', 'Fatura do Terminal', 0
FROM processos p
WHERE p.status = 'em_desembaraco'
  AND NOT EXISTS (
    SELECT 1 FROM documentos_desembaraco dd WHERE dd.processo_id = p.id AND dd.id = 'fatura_terminal'
  );


-- ------------------------------------------------------------
-- 4. Garantir que a coluna 'role' da tabela utilizadores
--    inclui o valor 'fronteira' (adicionado na v1.1)
-- ------------------------------------------------------------
ALTER TABLE utilizadores
  MODIFY COLUMN role ENUM('admin','operador','supervisor','terminal','fronteira')
  NOT NULL DEFAULT 'operador';


-- ------------------------------------------------------------
-- 5. Verificação final — contar registos criados
-- ------------------------------------------------------------
SELECT
  (SELECT COUNT(*) FROM log_alteracoes_status)   AS log_alteracoes,
  (SELECT COUNT(*) FROM documentos_desembaraco)  AS docs_desembaraco,
  (SELECT COUNT(DISTINCT processo_id) FROM documentos_desembaraco) AS processos_com_checklist;
