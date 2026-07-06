<?php
/**
 * DPKT-TRANSITARIO — API: Documentos de Desembaraço Aduaneiro
 *
 * GET    /api/desembaraco?processo_id=xxx  Lista checklist de um processo
 * POST   /api/desembaraco                  Inicializar checklist (template) num processo
 * PATCH  /api/desembaraco/{processo_id}/{doc_id}  Toggle recebido (true/false)
 * PUT    /api/desembaraco/{processo_id}/{doc_id}  Actualizar doc específico
 * DELETE /api/desembaraco/{processo_id}/{doc_id}  Remover doc da checklist
 */

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';

Response::setCorsHeaders();

$db     = Database::getInstance()->getConnection();
$method = Response::method();

// Extrair segmentos: /api/desembaraco/{processoId}/{docId}
$uriParts  = array_values(array_filter(explode('/', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))));
$processoId = null;
$docId      = null;
foreach ($uriParts as $i => $part) {
    if ($part === 'desembaraco') {
        $processoId = $uriParts[$i + 1] ?? null;
        $docId      = $uriParts[$i + 2] ?? null;
        break;
    }
}

// Template padrão dos documentos de desembaraço
$TEMPLATE = [
    ['id' => 'nota_remocao',          'nome' => 'Nota de Remoção'],
    ['id' => 't1',                     'nome' => 'T1'],
    ['id' => 'fatura_porto',           'nome' => 'Fatura do Porto'],
    ['id' => 'acompanhamento_fiscal',  'nome' => 'Acompanhamento Fiscal'],
    ['id' => 'fatura_terminal',        'nome' => 'Fatura do Terminal'],
];

// ─────────────────────────────────────────────
// GET — Listar checklist de um processo
// ─────────────────────────────────────────────
if ($method === 'GET') {
    $pid = $_GET['processo_id'] ?? $processoId;
    if (empty($pid)) Response::badRequest('Parâmetro "processo_id" obrigatório.');

    $stmt = $db->prepare(
        'SELECT dd.*, p.status AS processo_status
         FROM documentos_desembaraco dd
         INNER JOIN processos p ON p.id = dd.processo_id
         WHERE dd.processo_id = ?
         ORDER BY dd.id'
    );
    $stmt->execute([$pid]);
    $docs = $stmt->fetchAll();

    // Calcular progresso
    $total    = count($docs);
    $recebidos = array_sum(array_column($docs, 'recebido'));

    Response::ok([
        'processo_id'  => $pid,
        'total'        => $total,
        'recebidos'    => $recebidos,
        'pendentes'    => $total - $recebidos,
        'pct_completo' => $total > 0 ? round(($recebidos / $total) * 100) : 0,
        'todos_prontos'=> $total > 0 && $recebidos === $total,
        'documentos'   => $docs,
    ]);
}

// ─────────────────────────────────────────────
// POST — Inicializar checklist (template padrão)
// ─────────────────────────────────────────────
if ($method === 'POST') {
    $body = Response::getBody();
    $pid  = $body['processo_id'] ?? null;
    if (empty($pid)) Response::badRequest('Campo "processo_id" obrigatório.');

    // Verificar que o processo existe e está em desembaraço
    $checkP = $db->prepare('SELECT id, status FROM processos WHERE id = ?');
    $checkP->execute([$pid]);
    $proc = $checkP->fetch();
    if (!$proc) Response::notFound('Processo não encontrado.');

    // Verificar se já tem checklist
    $checkC = $db->prepare('SELECT COUNT(*) FROM documentos_desembaraco WHERE processo_id = ?');
    $checkC->execute([$pid]);
    if ((int)$checkC->fetchColumn() > 0) {
        Response::conflict('Este processo já tem uma checklist de desembaraço inicializada.');
    }

    // Usar template ou lista personalizada
    $docs = !empty($body['documentos']) ? $body['documentos'] : $TEMPLATE;

    $db->beginTransaction();
    try {
        $stmt = $db->prepare(
            'INSERT INTO documentos_desembaraco (id, processo_id, nome, recebido, data_recebimento, observacao)
             VALUES (?,?,?,0,NULL,?)'
        );
        foreach ($docs as $doc) {
            if (empty($doc['id']) || empty($doc['nome'])) continue;
            $stmt->execute([$doc['id'], $pid, $doc['nome'], $doc['observacao'] ?? null]);
        }

        // Actualizar status do processo para em_desembaraco, se ainda não estiver
        if ($proc['status'] !== 'em_desembaraco') {
            $db->prepare("UPDATE processos SET status = 'em_desembaraco' WHERE id = ?")
               ->execute([$pid]);
        }

        $db->commit();
        Response::created(['processo_id' => $pid, 'docs_criados' => count($docs)], 'Checklist inicializada.');

    } catch (PDOException $e) {
        $db->rollback();
        Response::serverError('Erro ao inicializar checklist: ' . $e->getMessage());
    }
}

// ─────────────────────────────────────────────
// PATCH — Toggle: marcar / desmarcar recebido
// ─────────────────────────────────────────────
if ($method === 'PATCH') {
    if (!$processoId || !$docId) Response::badRequest('processo_id e doc_id obrigatórios na URL.');

    $body = Response::getBody();

    // Buscar estado actual
    $cur = $db->prepare('SELECT recebido FROM documentos_desembaraco WHERE id = ? AND processo_id = ?');
    $cur->execute([$docId, $processoId]);
    $row = $cur->fetch();
    if (!$row) Response::notFound('Documento de desembaraço não encontrado.');

    // Se body trouxer valor explícito, usar; senão, fazer toggle
    $novoEstado = array_key_exists('recebido', $body)
        ? (int)(bool)$body['recebido']
        : (int)!$row['recebido'];

    $dataRecebimento = null;
    if ($novoEstado === 1) {
        $dataRecebimento = $body['data_recebimento'] ?? date('Y-m-d');
    }

    $observacao = $body['observacao'] ?? null;

    $stmt = $db->prepare(
        'UPDATE documentos_desembaraco
         SET recebido = ?, data_recebimento = ?, observacao = COALESCE(?, observacao)
         WHERE id = ? AND processo_id = ?'
    );
    $stmt->execute([$novoEstado, $dataRecebimento, $observacao, $docId, $processoId]);

    // Verificar se todos estão agora recebidos
    $check = $db->prepare(
        'SELECT COUNT(*) AS total, SUM(recebido) AS recebidos
         FROM documentos_desembaraco WHERE processo_id = ?'
    );
    $check->execute([$processoId]);
    $prog = $check->fetch();

    Response::ok([
        'id'              => $docId,
        'processo_id'     => $processoId,
        'recebido'        => (bool)$novoEstado,
        'data_recebimento'=> $dataRecebimento,
        'todos_prontos'   => (int)$prog['total'] > 0 && (int)$prog['total'] === (int)$prog['recebidos'],
        'progresso'       => ['total' => (int)$prog['total'], 'recebidos' => (int)$prog['recebidos']],
    ], $novoEstado ? 'Documento marcado como recebido.' : 'Documento desmarcado.');
}

// ─────────────────────────────────────────────
// PUT — Actualizar documento da checklist
// ─────────────────────────────────────────────
if ($method === 'PUT') {
    if (!$processoId || !$docId) Response::badRequest('processo_id e doc_id obrigatórios na URL.');

    $body   = Response::getBody();
    $sets   = [];
    $params = [];

    if (array_key_exists('nome', $body))             { $sets[] = 'nome = ?';              $params[] = $body['nome']; }
    if (array_key_exists('recebido', $body))         { $sets[] = 'recebido = ?';           $params[] = (int)$body['recebido']; }
    if (array_key_exists('data_recebimento', $body)) { $sets[] = 'data_recebimento = ?';   $params[] = $body['data_recebimento']; }
    if (array_key_exists('observacao', $body))       { $sets[] = 'observacao = ?';         $params[] = $body['observacao']; }

    if (empty($sets)) Response::badRequest('Nenhum campo para actualizar.');

    $params[] = $docId;
    $params[] = $processoId;
    $stmt = $db->prepare('UPDATE documentos_desembaraco SET ' . implode(', ', $sets) . ' WHERE id = ? AND processo_id = ?');
    $stmt->execute($params);

    if ($stmt->rowCount() === 0) Response::notFound('Documento de desembaraço não encontrado.');
    Response::ok(['id' => $docId, 'processo_id' => $processoId], 'Documento actualizado.');
}

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
if ($method === 'DELETE') {
    if (!$processoId || !$docId) Response::badRequest('processo_id e doc_id obrigatórios na URL.');

    $stmt = $db->prepare('DELETE FROM documentos_desembaraco WHERE id = ? AND processo_id = ?');
    $stmt->execute([$docId, $processoId]);
    if ($stmt->rowCount() === 0) Response::notFound('Documento de desembaraço não encontrado.');
    Response::noContent();
}

Response::badRequest('Método não suportado.');
