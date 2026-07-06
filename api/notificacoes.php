<?php
/**
 * DPKT-TRANSITARIO — API: Notificações
 *
 * GET   /api/notificacoes?utilizador_id={id}           Notificações não lidas
 * GET   /api/notificacoes?utilizador_id={id}&todas=1   Últimas 50 (lidas + não lidas)
 * PATCH /api/notificacoes/marcar-lidas                 Marcar todas como lidas (body: {utilizador_id})
 * PATCH /api/notificacoes/{id}                         Marcar uma como lida   (body: {utilizador_id})
 */

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';

Response::setCorsHeaders();

$db     = Database::getInstance()->getConnection();
$method = Response::method();

// Extrair segmento após "notificacoes"
$uriParts  = array_values(array_filter(explode('/', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))));
$id        = null;
$acaoExtra = null;
foreach ($uriParts as $i => $part) {
    if ($part === 'notificacoes' && isset($uriParts[$i + 1])) {
        $seg = $uriParts[$i + 1];
        if ($seg === 'marcar-lidas') {
            $acaoExtra = 'marcar-lidas';
        } else {
            $id = $seg;
        }
        break;
    }
}

// ─────────────────────────────────────────────
// GET — Listar notificações do utilizador
// ─────────────────────────────────────────────
if ($method === 'GET') {
    $utilizadorId = $_GET['utilizador_id'] ?? '';
    if (empty($utilizadorId)) {
        Response::badRequest('Parâmetro "utilizador_id" obrigatório.');
    }

    $todasFlag = !empty($_GET['todas']) && $_GET['todas'] === '1';

    if ($todasFlag) {
        $stmt = $db->prepare(
            'SELECT id, processo_id, processo_numero, tipo, mensagem, lida, created_at
             FROM notificacoes
             WHERE utilizador_id = ?
             ORDER BY created_at DESC
             LIMIT 50'
        );
    } else {
        $stmt = $db->prepare(
            'SELECT id, processo_id, processo_numero, tipo, mensagem, lida, created_at
             FROM notificacoes
             WHERE utilizador_id = ? AND lida = 0
             ORDER BY created_at DESC
             LIMIT 50'
        );
    }
    $stmt->execute([$utilizadorId]);
    $rows = $stmt->fetchAll();

    // Contagem de não lidas
    $cStmt = $db->prepare('SELECT COUNT(*) FROM notificacoes WHERE utilizador_id = ? AND lida = 0');
    $cStmt->execute([$utilizadorId]);
    $naoLidas = (int)$cStmt->fetchColumn();

    Response::ok([
        'notificacoes' => $rows,
        'nao_lidas'    => $naoLidas,
    ]);
}

// ─────────────────────────────────────────────
// PATCH — Marcar como lida(s)
// ─────────────────────────────────────────────
if ($method === 'PATCH') {
    $body = Response::getBody();
    $utilizadorId = $body['utilizador_id'] ?? '';
    if (empty($utilizadorId)) Response::badRequest('Campo "utilizador_id" obrigatório.');

    if ($acaoExtra === 'marcar-lidas') {
        // Marcar TODAS como lidas
        $stmt = $db->prepare('UPDATE notificacoes SET lida = 1 WHERE utilizador_id = ? AND lida = 0');
        $stmt->execute([$utilizadorId]);
        Response::ok(['actualizadas' => $stmt->rowCount()], 'Todas as notificações marcadas como lidas.');

    } elseif ($id) {
        // Marcar uma específica como lida
        $stmt = $db->prepare('UPDATE notificacoes SET lida = 1 WHERE id = ? AND utilizador_id = ?');
        $stmt->execute([$id, $utilizadorId]);
        if ($stmt->rowCount() === 0) Response::notFound('Notificação não encontrada.');
        Response::ok(['id' => $id], 'Notificação marcada como lida.');

    } else {
        Response::badRequest('ID da notificação ou acção obrigatório.');
    }
}

Response::badRequest('Método não suportado.');
