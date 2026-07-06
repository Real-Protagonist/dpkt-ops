<?php
/**
 * DPKT-TRANSITARIO — API: Clientes
 *
 * GET    /api/clientes              Lista todos os clientes
 * GET    /api/clientes/{id}         Detalhe + contactos
 * POST   /api/clientes              Criar cliente
 * PUT    /api/clientes/{id}         Actualizar cliente
 * DELETE /api/clientes/{id}         Desactivar cliente (soft-delete)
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
    if ($part === 'clientes' && isset($uriParts[$i + 1])) {
        $id = $uriParts[$i + 1];
        break;
    }
}

// ─────────────────────────────────────────────
// GET — Listar / Detalhar
// ─────────────────────────────────────────────
if ($method === 'GET') {

    if ($id) {
        // Detalhe com contactos
        $stmt = $db->prepare('SELECT * FROM clientes WHERE id = ?');
        $stmt->execute([$id]);
        $cliente = $stmt->fetch();
        if (!$cliente) Response::notFound('Cliente não encontrado.');

        // Contactos
        $ctStmt = $db->prepare('SELECT * FROM cliente_contatos WHERE cliente_id = ?');
        $ctStmt->execute([$id]);
        $cliente['contatos'] = $ctStmt->fetchAll();

        // Processos associados
        $prStmt = $db->prepare('SELECT id, numero, tipo, status, updated_at FROM processos WHERE cliente_id = ? ORDER BY updated_at DESC');
        $prStmt->execute([$id]);
        $cliente['processos'] = $prStmt->fetchAll();

        Response::ok($cliente);

    } else {
        // Lista com filtros
        $where  = [];
        $params = [];

        if (!empty($_GET['tipo'])) {
            $where[]  = 'tipo_cliente = ?';
            $params[] = $_GET['tipo'];
        }
        if (!empty($_GET['pais'])) {
            $where[]  = 'pais = ?';
            $params[] = $_GET['pais'];
        }
        if (isset($_GET['ativo'])) {
            $where[]  = 'ativo = ?';
            $params[] = (int)$_GET['ativo'];
        }
        if (!empty($_GET['q'])) {
            $where[]  = 'MATCH(razao_social, nome_fantasia, nif) AGAINST(? IN BOOLEAN MODE)';
            $params[] = $_GET['q'] . '*';
        }

        $sql = 'SELECT c.id, c.razao_social, c.nome_fantasia, c.nif, c.tipo_cliente,
                       c.pais, c.cidade, c.ativo, c.created_at,
                       COUNT(p.id) AS total_processos
                FROM clientes c
                LEFT JOIN processos p ON p.cliente_id = c.id';

        if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
        $sql .= ' GROUP BY c.id ORDER BY c.razao_social';

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        Response::ok($stmt->fetchAll());
    }
}

// ─────────────────────────────────────────────
// POST — Criar cliente
// ─────────────────────────────────────────────
if ($method === 'POST') {
    $body  = Response::getBody();
    $erros = [];

    if (empty($body['razao_social'])) $erros['razao_social'] = 'Campo obrigatório.';
    if (empty($body['tipo_cliente'])) $erros['tipo_cliente'] = 'Campo obrigatório.';
    if (empty($body['pais']))         $erros['pais']         = 'Campo obrigatório.';

    $tiposValidos = ['importador', 'exportador', 'ambos', 'agente'];
    if (!empty($body['tipo_cliente']) && !in_array($body['tipo_cliente'], $tiposValidos)) {
        $erros['tipo_cliente'] = 'Tipo inválido.';
    }
    if ($erros) Response::unprocessable($erros);

    $newId     = 'c' . uniqid();
    $createdAt = date('Y-m-d');

    $db->beginTransaction();
    try {
        $stmt = $db->prepare(
            'INSERT INTO clientes (id, razao_social, nome_fantasia, nif, tipo_cliente, pais, cidade, rua, estado, codigo_postal, ativo, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)'
        );
        $stmt->execute([
            $newId,
            $body['razao_social'],
            $body['nome_fantasia'] ?? null,
            $body['nif']           ?? null,
            $body['tipo_cliente'],
            $body['pais'],
            $body['cidade']        ?? null,
            $body['rua']           ?? null,
            $body['estado']        ?? null,
            $body['codigo_postal'] ?? null,
            $createdAt,
        ]);

        // Inserir contactos (array opcional)
        if (!empty($body['contatos']) && is_array($body['contatos'])) {
            $ctStmt = $db->prepare(
                'INSERT INTO cliente_contatos (cliente_id, nome, cargo, email, telefone, whatsapp)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            foreach ($body['contatos'] as $ct) {
                if (empty($ct['nome'])) continue;
                $ctStmt->execute([
                    $newId,
                    $ct['nome'],
                    $ct['cargo']    ?? null,
                    $ct['email']    ?? null,
                    $ct['telefone'] ?? null,
                    $ct['whatsapp'] ?? null,
                ]);
            }
        }

        $db->commit();
        Response::created(['id' => $newId], 'Cliente criado com sucesso.');

    } catch (PDOException $e) {
        $db->rollback();
        Response::serverError('Erro ao criar cliente: ' . $e->getMessage());
    }
}

// ─────────────────────────────────────────────
// PUT — Actualizar cliente
// ─────────────────────────────────────────────
if ($method === 'PUT') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $body   = Response::getBody();
    $sets   = [];
    $params = [];

    $campos = ['razao_social', 'nome_fantasia', 'nif', 'tipo_cliente', 'pais', 'cidade', 'rua', 'estado', 'codigo_postal'];
    foreach ($campos as $campo) {
        if (array_key_exists($campo, $body)) {
            $sets[]   = "$campo = ?";
            $params[] = $body[$campo];
        }
    }
    if (array_key_exists('ativo', $body)) {
        $sets[]   = 'ativo = ?';
        $params[] = (int)$body['ativo'];
    }
    if (empty($sets)) Response::badRequest('Nenhum campo para actualizar.');

    $db->beginTransaction();
    try {
        $params[] = $id;
        $stmt = $db->prepare('UPDATE clientes SET ' . implode(', ', $sets) . ' WHERE id = ?');
        $stmt->execute($params);

        if ($stmt->rowCount() === 0) {
            $db->rollback();
            Response::notFound('Cliente não encontrado.');
        }

        // Substituir contactos se fornecidos
        if (!empty($body['contatos']) && is_array($body['contatos'])) {
            $db->prepare('DELETE FROM cliente_contatos WHERE cliente_id = ?')->execute([$id]);
            $ctStmt = $db->prepare(
                'INSERT INTO cliente_contatos (cliente_id, nome, cargo, email, telefone, whatsapp)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            foreach ($body['contatos'] as $ct) {
                if (empty($ct['nome'])) continue;
                $ctStmt->execute([
                    $id,
                    $ct['nome'],
                    $ct['cargo']    ?? null,
                    $ct['email']    ?? null,
                    $ct['telefone'] ?? null,
                    $ct['whatsapp'] ?? null,
                ]);
            }
        }

        $db->commit();
        Response::ok(['id' => $id], 'Cliente actualizado.');

    } catch (PDOException $e) {
        $db->rollback();
        Response::serverError('Erro ao actualizar cliente: ' . $e->getMessage());
    }
}

// ─────────────────────────────────────────────
// DELETE — Desactivar cliente (soft)
// ─────────────────────────────────────────────
if ($method === 'DELETE') {
    if (!$id) Response::badRequest('ID obrigatório.');

    // Verificar se tem processos activos
    $check = $db->prepare(
        "SELECT COUNT(*) FROM processos WHERE cliente_id = ? AND status NOT IN ('entregue','cancelado')"
    );
    $check->execute([$id]);
    if ((int)$check->fetchColumn() > 0) {
        Response::conflict('Não é possível desactivar um cliente com processos activos.');
    }

    $stmt = $db->prepare('UPDATE clientes SET ativo = 0 WHERE id = ?');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) Response::notFound('Cliente não encontrado.');

    Response::ok(['id' => $id, 'ativo' => false], 'Cliente desactivado.');
}

Response::badRequest('Método não suportado.');
