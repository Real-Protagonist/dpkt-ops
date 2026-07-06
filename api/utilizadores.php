<?php
/**
 * DPKT-TRANSITARIO — API: Utilizadores
 *
 * GET    /api/utilizadores          Lista todos (sem password)
 * GET    /api/utilizadores/{id}     Detalhe de um utilizador
 * POST   /api/utilizadores          Criar utilizador
 * PUT    /api/utilizadores/{id}     Actualizar utilizador
 * PATCH  /api/utilizadores/{id}     Bloquear / desbloquear
 * DELETE /api/utilizadores/{id}     Eliminar utilizador
 */

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';

Response::setCorsHeaders();

$db     = Database::getInstance()->getConnection();
$method = Response::method();

// Detectar ID da URL: /api/utilizadores/{id}
$uriParts = array_values(array_filter(explode('/', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))));
$id       = null;
foreach ($uriParts as $i => $part) {
    if ($part === 'utilizadores' && isset($uriParts[$i + 1])) {
        $id = $uriParts[$i + 1];
        break;
    }
}

// ─────────────────────────────────────────────
// GET — Listar / Detalhar
// ─────────────────────────────────────────────
if ($method === 'GET') {

    if ($id) {
        // Detalhe de um utilizador
        $stmt = $db->prepare(
            'SELECT id, nome, username, email, role, avatar, bloqueado, created_at, updated_at
             FROM utilizadores WHERE id = ?'
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();

        if (!$row) Response::notFound('Utilizador não encontrado.');
        Response::ok($row);

    } else {
        // Lista completa (com filtros opcionais)
        $where  = [];
        $params = [];

        if (!empty($_GET['role'])) {
            $where[]  = 'role = ?';
            $params[] = $_GET['role'];
        }
        if (isset($_GET['bloqueado'])) {
            $where[]  = 'bloqueado = ?';
            $params[] = (int)$_GET['bloqueado'];
        }
        if (!empty($_GET['q'])) {
            $where[]  = '(nome LIKE ? OR username LIKE ? OR email LIKE ?)';
            $like     = '%' . $_GET['q'] . '%';
            $params   = array_merge($params, [$like, $like, $like]);
        }

        $sql  = 'SELECT id, nome, username, email, role, avatar, bloqueado, created_at, updated_at FROM utilizadores';
        if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
        $sql .= ' ORDER BY created_at DESC';

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        Response::ok($stmt->fetchAll());
    }
}

// ─────────────────────────────────────────────
// POST — Criar utilizador
// ─────────────────────────────────────────────
if ($method === 'POST') {
    $body = Response::getBody();

    // Validação
    $erros = [];
    if (empty($body['nome']))     $erros['nome']     = 'Campo obrigatório.';
    if (empty($body['username'])) $erros['username'] = 'Campo obrigatório.';
    if (empty($body['email']))    $erros['email']    = 'Campo obrigatório.';
    if (empty($body['senha']))    $erros['senha']    = 'Campo obrigatório.';
    if (empty($body['role']))     $erros['role']     = 'Campo obrigatório.';

    if (!empty($body['email']) && !filter_var($body['email'], FILTER_VALIDATE_EMAIL)) {
        $erros['email'] = 'Email inválido.';
    }

    $rolesValidos = ['admin', 'operador', 'supervisor', 'terminal', 'fronteira'];
    if (!empty($body['role']) && !in_array($body['role'], $rolesValidos)) {
        $erros['role'] = 'Role inválido. Use: ' . implode(', ', $rolesValidos);
    }

    if ($erros) Response::unprocessable($erros);

    // Verificar duplicados
    $check = $db->prepare('SELECT id FROM utilizadores WHERE username = ? OR email = ?');
    $check->execute([$body['username'], $body['email']]);
    if ($check->fetch()) Response::conflict('Username ou email já existe.');

    $newId      = 'u' . uniqid();
    $senhaHash  = password_hash($body['senha'], PASSWORD_BCRYPT, ['cost' => 12]);
    $createdAt  = date('Y-m-d');
    $avatar     = $body['avatar'] ?? strtoupper(substr($body['nome'], 0, 2));

    $stmt = $db->prepare(
        'INSERT INTO utilizadores (id, nome, username, email, senha_hash, role, avatar, bloqueado, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)'
    );
    $stmt->execute([$newId, $body['nome'], $body['username'], $body['email'], $senhaHash, $body['role'], $avatar, $createdAt]);

    Response::created(['id' => $newId], 'Utilizador criado com sucesso.');
}

// ─────────────────────────────────────────────
// PUT — Actualizar utilizador
// ─────────────────────────────────────────────
if ($method === 'PUT') {
    if (!$id) Response::badRequest('ID obrigatório.');

    $body  = Response::getBody();
    $sets  = [];
    $params = [];

    if (!empty($body['nome']))     { $sets[] = 'nome = ?';     $params[] = $body['nome']; }
    if (!empty($body['email']))    { $sets[] = 'email = ?';    $params[] = $body['email']; }
    if (!empty($body['role']))     { $sets[] = 'role = ?';     $params[] = $body['role']; }
    if (!empty($body['avatar']))   { $sets[] = 'avatar = ?';   $params[] = $body['avatar']; }

    // Actualizar senha (opcional)
    if (!empty($body['senha'])) {
        $sets[]   = 'senha_hash = ?';
        $params[] = password_hash($body['senha'], PASSWORD_BCRYPT, ['cost' => 12]);
    }

    if (empty($sets)) Response::badRequest('Nenhum campo para actualizar.');

    $params[] = $id;
    $stmt = $db->prepare('UPDATE utilizadores SET ' . implode(', ', $sets) . ' WHERE id = ?');
    $stmt->execute($params);

    if ($stmt->rowCount() === 0) Response::notFound('Utilizador não encontrado.');
    Response::ok(['id' => $id], 'Utilizador actualizado.');
}

// ─────────────────────────────────────────────
// PATCH — Bloquear / Desbloquear   OU   Guardar push token
// ─────────────────────────────────────────────
if ($method === 'PATCH') {
    if (!$id) Response::badRequest('ID obrigatório.');

    $body = Response::getBody();

    // Sub-rota: PATCH /api/utilizadores/{id}/push-token
    $uriLast = end($uriParts);
    if ($uriLast === 'push-token' || isset($body['push_token'])) {
        $token = trim($body['push_token'] ?? '');
        if (empty($token)) Response::badRequest('push_token obrigatório.');

        $stmt = $db->prepare('UPDATE utilizadores SET push_token = ? WHERE id = ?');
        $stmt->execute([$token, $id]);

        if ($stmt->rowCount() === 0) Response::notFound('Utilizador não encontrado.');
        Response::ok(['id' => $id], 'Push token registado.');
    }

    // Caso padrão: alternar bloqueado
    $stmt = $db->prepare('UPDATE utilizadores SET bloqueado = NOT bloqueado WHERE id = ?');
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) Response::notFound('Utilizador não encontrado.');

    $row = $db->prepare('SELECT bloqueado FROM utilizadores WHERE id = ?');
    $row->execute([$id]);
    $estado = $row->fetchColumn();

    Response::ok(['id' => $id, 'bloqueado' => (bool)$estado], 'Estado actualizado.');
}

// ─────────────────────────────────────────────
// DELETE — Eliminar utilizador
// ─────────────────────────────────────────────
if ($method === 'DELETE') {
    if (!$id) Response::badRequest('ID obrigatório.');

    $stmt = $db->prepare('DELETE FROM utilizadores WHERE id = ?');
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) Response::notFound('Utilizador não encontrado.');
    Response::noContent();
}

Response::badRequest('Método não suportado.');
