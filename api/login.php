<?php
/**
 * DPKT-TRANSITARIO — API: Autenticação
 *
 * POST /api/login
 * Body: { "username": "...", "senha": "..." }
 *
 * Verifica credenciais contra a tabela utilizadores.
 * Retorna o objecto utilizador (sem hash) em caso de sucesso.
 * 401 — credenciais inválidas
 * 403 — conta bloqueada
 */

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';

Response::setCorsHeaders();

if (Response::method() !== 'POST') {
    Response::badRequest('Apenas POST é suportado neste endpoint.');
}

$body = Response::getBody();

$username = trim($body['username'] ?? '');
$senha    = $body['senha'] ?? '';

if (empty($username) || empty($senha)) {
    Response::badRequest('Os campos "username" e "senha" são obrigatórios.');
}

$db = Database::getInstance()->getConnection();

// Buscar utilizador por username OU email
$stmt = $db->prepare(
    'SELECT id, nome, username, email, senha_hash, role, avatar, bloqueado, created_at
     FROM utilizadores
     WHERE username = ? OR email = ?
     LIMIT 1'
);
$stmt->execute([$username, $username]);
$user = $stmt->fetch();

// Utilizador não encontrado ou senha incorrecta
if (!$user || !password_verify($senha, $user['senha_hash'])) {
    Response::unauthorized('Utilizador ou senha incorrectos. Verifique os seus dados e tente novamente.');
}

// Conta bloqueada
if ((bool)$user['bloqueado']) {
    Response::forbidden('Esta conta está bloqueada. Contacte o administrador do sistema.');
}

// Remover hash antes de retornar
unset($user['senha_hash']);

// Formatar para camelCase esperado pelo cliente
Response::ok([
    'id'        => $user['id'],
    'nome'      => $user['nome'],
    'username'  => $user['username'],
    'email'     => $user['email'],
    'role'      => $user['role'],
    'avatar'    => $user['avatar'],
    'bloqueado' => (bool)$user['bloqueado'],
    'createdAt' => $user['created_at'],
], 'Login efectuado com sucesso.');
