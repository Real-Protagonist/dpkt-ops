<?php
/**
 * DPKT-TRANSITARIO — API: Documentos
 *
 * GET    /api/documentos?processo_id=xxx  Lista documentos de um processo
 * GET    /api/documentos/{id}             Detalhe de um documento
 * POST   /api/documentos                  Criar documento
 * PUT    /api/documentos/{id}             Actualizar documento
 * PATCH  /api/documentos/{id}             Actualizar apenas o status
 * DELETE /api/documentos/{id}             Eliminar documento
 */

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';

Response::setCorsHeaders();

$db     = Database::getInstance()->getConnection();
$method = Response::method();

// Extrair ID da URI
$uriParts = array_values(array_filter(explode('/', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))));
$id       = null;
foreach ($uriParts as $i => $part) {
    if ($part === 'documentos' && isset($uriParts[$i + 1])) {
        $id = $uriParts[$i + 1];
        break;
    }
}

$tiposDocValidos   = ['bl','awb','invoice','packing_list','certificado_origem','di','due','licenca','certificado_sanidade','outros'];
$statusDocValidos  = ['pendente','recebido','em_analise','aprovado','rejeitado'];

// ─────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────
if ($method === 'GET') {

    if ($id) {
        $stmt = $db->prepare('SELECT * FROM documentos WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) Response::notFound('Documento não encontrado.');
        Response::ok($row);

    } else {
        $where  = [];
        $params = [];

        if (!empty($_GET['processo_id'])) {
            $where[]  = 'processo_id = ?';
            $params[] = $_GET['processo_id'];
        }
        if (!empty($_GET['tipo'])) {
            $where[]  = 'tipo = ?';
            $params[] = $_GET['tipo'];
        }
        if (!empty($_GET['status'])) {
            $where[]  = 'status = ?';
            $params[] = $_GET['status'];
        }

        $sql = 'SELECT d.*, p.numero AS processo_numero
                FROM documentos d
                INNER JOIN processos p ON p.id = d.processo_id';

        if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
        $sql .= ' ORDER BY d.data_emissao DESC, d.created_at DESC';

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        Response::ok($stmt->fetchAll());
    }
}

// ─────────────────────────────────────────────
// POST — Criar documento
// ─────────────────────────────────────────────
if ($method === 'POST') {
    $body  = Response::getBody();
    $erros = [];

    if (empty($body['processo_id'])) $erros['processo_id'] = 'Campo obrigatório.';
    if (empty($body['tipo']))        $erros['tipo']        = 'Campo obrigatório.';
    if (empty($body['numero']))      $erros['numero']      = 'Campo obrigatório.';

    if (!empty($body['tipo']) && !in_array($body['tipo'], $tiposDocValidos)) {
        $erros['tipo'] = 'Tipo inválido.';
    }
    if ($erros) Response::unprocessable($erros);

    // Verificar que o processo existe
    $checkP = $db->prepare('SELECT id FROM processos WHERE id = ?');
    $checkP->execute([$body['processo_id']]);
    if (!$checkP->fetch()) Response::notFound('Processo não encontrado.');

    $newId = 'd' . uniqid();
    $stmt  = $db->prepare(
        'INSERT INTO documentos (id, processo_id, tipo, numero, descricao, status, data_emissao, data_validade, data_recebimento, emitido_por, observacoes, arquivo_url)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
    );
    $stmt->execute([
        $newId,
        $body['processo_id'],
        $body['tipo'],
        $body['numero'],
        $body['descricao']       ?? null,
        $body['status']          ?? 'pendente',
        $body['data_emissao']    ?? null,
        $body['data_validade']   ?? null,
        $body['data_recebimento']?? null,
        $body['emitido_por']     ?? null,
        $body['observacoes']     ?? null,
        $body['arquivo_url']     ?? null,
    ]);

    Response::created(['id' => $newId], 'Documento criado com sucesso.');
}

// ─────────────────────────────────────────────
// PUT — Actualizar documento
// ─────────────────────────────────────────────
if ($method === 'PUT') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $body   = Response::getBody();
    $sets   = [];
    $params = [];

    $campos = ['tipo','numero','descricao','status','data_emissao','data_validade','data_recebimento','emitido_por','observacoes','arquivo_url'];
    foreach ($campos as $campo) {
        if (array_key_exists($campo, $body)) {
            $sets[]   = "$campo = ?";
            $params[] = $body[$campo];
        }
    }
    if (empty($sets)) Response::badRequest('Nenhum campo para actualizar.');

    $params[] = $id;
    $stmt = $db->prepare('UPDATE documentos SET ' . implode(', ', $sets) . ' WHERE id = ?');
    $stmt->execute($params);

    if ($stmt->rowCount() === 0) Response::notFound('Documento não encontrado.');
    Response::ok(['id' => $id], 'Documento actualizado.');
}

// ─────────────────────────────────────────────
// PATCH — Actualizar só o status
// ─────────────────────────────────────────────
if ($method === 'PATCH') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $body = Response::getBody();

    if (empty($body['status'])) Response::badRequest('Campo "status" obrigatório.');
    if (!in_array($body['status'], $statusDocValidos)) {
        Response::badRequest('Status inválido: ' . $body['status']);
    }

    $sets   = ['status = ?'];
    $params = [$body['status']];

    // Registar data de recebimento automaticamente
    if ($body['status'] === 'recebido' && empty($body['data_recebimento'])) {
        $sets[]   = 'data_recebimento = ?';
        $params[] = date('Y-m-d');
    } elseif (!empty($body['data_recebimento'])) {
        $sets[]   = 'data_recebimento = ?';
        $params[] = $body['data_recebimento'];
    }

    $params[] = $id;
    $stmt = $db->prepare('UPDATE documentos SET ' . implode(', ', $sets) . ' WHERE id = ?');
    $stmt->execute($params);

    if ($stmt->rowCount() === 0) Response::notFound('Documento não encontrado.');
    Response::ok(['id' => $id, 'status' => $body['status']], 'Status do documento actualizado.');
}

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
if ($method === 'DELETE') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $stmt = $db->prepare('DELETE FROM documentos WHERE id = ?');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) Response::notFound('Documento não encontrado.');
    Response::noContent();
}

Response::badRequest('Método não suportado.');
