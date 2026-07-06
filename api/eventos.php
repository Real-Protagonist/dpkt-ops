<?php
/**
 * DPKT-TRANSITARIO — API: Eventos de Tracking
 *
 * GET    /api/eventos?processo_id=xxx   Lista eventos de um processo
 * GET    /api/eventos/{id}              Detalhe de um evento
 * POST   /api/eventos                   Criar evento
 * PATCH  /api/eventos/{id}              Marcar como concluído / actualizar
 * DELETE /api/eventos/{id}              Eliminar evento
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
    if ($part === 'eventos' && isset($uriParts[$i + 1])) {
        $id = $uriParts[$i + 1];
        break;
    }
}

$statusValidos = [
    'aguardando_embarque','em_transito','aguardando_chegada','em_desembaraco',
    'aguardando_entrega','entregue','cancelado','problema',
    'legalizacao','atracacao_navio','descarga_navio',
];

// ─────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────
if ($method === 'GET') {

    if ($id) {
        $stmt = $db->prepare('SELECT * FROM eventos_tracking WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) Response::notFound('Evento não encontrado.');
        Response::ok($row);

    } else {
        if (empty($_GET['processo_id'])) Response::badRequest('Parâmetro "processo_id" obrigatório.');

        $stmt = $db->prepare(
            'SELECT * FROM eventos_tracking
             WHERE processo_id = ?
             ORDER BY data ASC, created_at ASC'
        );
        $stmt->execute([$_GET['processo_id']]);
        Response::ok($stmt->fetchAll());
    }
}

// ─────────────────────────────────────────────
// POST — Criar evento
// ─────────────────────────────────────────────
if ($method === 'POST') {
    $body  = Response::getBody();
    $erros = [];

    if (empty($body['processo_id'])) $erros['processo_id'] = 'Campo obrigatório.';
    if (empty($body['data']))        $erros['data']        = 'Campo obrigatório.';
    if (empty($body['local']))       $erros['local']       = 'Campo obrigatório.';
    if (empty($body['descricao']))   $erros['descricao']   = 'Campo obrigatório.';
    if (empty($body['status']))      $erros['status']      = 'Campo obrigatório.';

    if (!empty($body['status']) && !in_array($body['status'], $statusValidos)) {
        $erros['status'] = 'Status inválido.';
    }
    if ($erros) Response::unprocessable($erros);

    // Verificar que o processo existe
    $checkP = $db->prepare('SELECT id FROM processos WHERE id = ?');
    $checkP->execute([$body['processo_id']]);
    if (!$checkP->fetch()) Response::notFound('Processo não encontrado.');

    $newId = 'e' . uniqid();
    $stmt  = $db->prepare(
        'INSERT INTO eventos_tracking (id, processo_id, data, local, descricao, status, concluido)
         VALUES (?,?,?,?,?,?,?)'
    );
    $stmt->execute([
        $newId,
        $body['processo_id'],
        $body['data'],
        $body['local'],
        $body['descricao'],
        $body['status'],
        !empty($body['concluido']) ? 1 : 0,
    ]);

    Response::created(['id' => $newId], 'Evento criado com sucesso.');
}

// ─────────────────────────────────────────────
// PATCH — Marcar como concluído / actualizar campos
// ─────────────────────────────────────────────
if ($method === 'PATCH') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $body   = Response::getBody();
    $sets   = [];
    $params = [];

    $campos = ['data','local','descricao','status'];
    foreach ($campos as $campo) {
        if (array_key_exists($campo, $body)) {
            $sets[]   = "$campo = ?";
            $params[] = $body[$campo];
        }
    }
    if (array_key_exists('concluido', $body)) {
        $sets[]   = 'concluido = ?';
        $params[] = (int)$body['concluido'];
    }

    if (empty($sets)) Response::badRequest('Nenhum campo para actualizar.');

    $params[] = $id;
    $stmt = $db->prepare('UPDATE eventos_tracking SET ' . implode(', ', $sets) . ' WHERE id = ?');
    $stmt->execute($params);

    if ($stmt->rowCount() === 0) Response::notFound('Evento não encontrado.');
    Response::ok(['id' => $id], 'Evento actualizado.');
}

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
if ($method === 'DELETE') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $stmt = $db->prepare('DELETE FROM eventos_tracking WHERE id = ?');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) Response::notFound('Evento não encontrado.');
    Response::noContent();
}

Response::badRequest('Método não suportado.');
