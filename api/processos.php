<?php
/**
 * DPKT-TRANSITARIO — API: Processos
 *
 * GET    /api/processos                   Lista (c/ filtros: status, tipo, modo, urgente, q)
 * GET    /api/processos/{id}              Detalhe completo (carga, docs, eventos, desembaraço)
 * POST   /api/processos                   Criar processo
 * PUT    /api/processos/{id}              Actualizar processo
 * PATCH  /api/processos/{id}              Actualizar apenas o status + log de auditoria
 * DELETE /api/processos/{id}              Cancelar processo (status → cancelado)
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
    if ($part === 'processos' && isset($uriParts[$i + 1])) {
        $id = $uriParts[$i + 1];
        break;
    }
}

// ─────────────────────────────────────────────
// GET — Listar / Detalhar
// ─────────────────────────────────────────────
if ($method === 'GET') {

    if ($id) {
        // Detalhe completo de um processo
        $stmt = $db->prepare(
            'SELECT p.*,
                    c.razao_social, c.nome_fantasia, c.nif, c.pais AS cliente_pais
             FROM processos p
             INNER JOIN clientes c ON c.id = p.cliente_id
             WHERE p.id = ?'
        );
        $stmt->execute([$id]);
        $processo = $stmt->fetch();
        if (!$processo) Response::notFound('Processo não encontrado.');

        // Carga + containers
        $cStmt = $db->prepare('SELECT * FROM carga WHERE processo_id = ?');
        $cStmt->execute([$id]);
        $carga = $cStmt->fetch() ?: null;

        if ($carga) {
            $contStmt = $db->prepare('SELECT numero FROM carga_containers WHERE processo_id = ?');
            $contStmt->execute([$id]);
            $carga['containers'] = array_column($contStmt->fetchAll(), 'numero');
        }
        $processo['carga'] = $carga;

        // Documentos
        $dStmt = $db->prepare('SELECT * FROM documentos WHERE processo_id = ? ORDER BY data_emissao');
        $dStmt->execute([$id]);
        $processo['documentos'] = $dStmt->fetchAll();

        // Documentos de desembaraço
        $ddStmt = $db->prepare('SELECT * FROM documentos_desembaraco WHERE processo_id = ? ORDER BY id');
        $ddStmt->execute([$id]);
        $processo['documentos_desembaraco'] = $ddStmt->fetchAll();

        // Eventos de tracking (ordenados cronologicamente)
        $eStmt = $db->prepare('SELECT * FROM eventos_tracking WHERE processo_id = ? ORDER BY data, created_at');
        $eStmt->execute([$id]);
        $processo['eventos'] = $eStmt->fetchAll();

        Response::ok($processo);

    } else {
        // Lista com filtros
        $where  = ['1=1'];
        $params = [];

        if (!empty($_GET['status'])) {
            $where[]  = 'p.status = ?';
            $params[] = $_GET['status'];
        }
        if (!empty($_GET['tipo'])) {
            $where[]  = 'p.tipo = ?';
            $params[] = $_GET['tipo'];
        }
        if (!empty($_GET['modo'])) {
            $where[]  = 'p.modo = ?';
            $params[] = $_GET['modo'];
        }
        if (!empty($_GET['cliente_id'])) {
            $where[]  = 'p.cliente_id = ?';
            $params[] = $_GET['cliente_id'];
        }
        if (isset($_GET['urgente'])) {
            $where[]  = 'p.urgente = ?';
            $params[] = (int)$_GET['urgente'];
        }
        if (!empty($_GET['aprovacao'])) {
            $where[]  = 'p.aprovacao_status = ?';
            $params[] = $_GET['aprovacao'];
        }
        // Apenas activos (não entregues nem cancelados)
        if (isset($_GET['ativos']) && $_GET['ativos'] === '1') {
            $where[] = "p.status NOT IN ('entregue','cancelado')";
        }
        // Pesquisa de texto (número, BL, armador)
        if (!empty($_GET['q'])) {
            $where[]  = 'MATCH(p.numero, p.bl, p.armador, p.navio) AGAINST(? IN BOOLEAN MODE)';
            $params[] = $_GET['q'] . '*';
        }
        // Intervalo de datas ETA
        if (!empty($_GET['eta_de'])) {
            $where[]  = 'p.eta >= ?';
            $params[] = $_GET['eta_de'];
        }
        if (!empty($_GET['eta_ate'])) {
            $where[]  = 'p.eta <= ?';
            $params[] = $_GET['eta_ate'];
        }

        $sql = 'SELECT p.id, p.numero, p.tipo, p.modo, p.status, p.urgente,
                       p.cliente_id, c.razao_social, c.nome_fantasia,
                       p.origem_pais, p.origem_porto,
                       p.destino_pais, p.destino_porto,
                       p.armador, p.eta, p.ata, p.bl,
                       p.responsavel, p.aprovacao_status, p.created_at, p.updated_at,
                       ca.descricao AS carga_descricao, ca.quantidade, ca.unidade, ca.valor, ca.moeda
                FROM processos p
                INNER JOIN clientes c  ON c.id = p.cliente_id
                LEFT  JOIN carga    ca ON ca.processo_id = p.id
                WHERE ' . implode(' AND ', $where) . '
                ORDER BY
                  CASE WHEN p.status = "problema" OR p.urgente = 1 THEN 0 ELSE 1 END,
                  p.updated_at DESC';

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $processosList = $stmt->fetchAll();

        // Anexar documentos_desembaraco a todos os processos retornados
        if (!empty($processosList)) {
            $ids          = array_column($processosList, 'id');
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $ddStmt = $db->prepare(
                "SELECT processo_id, id, nome, recebido, data_recebimento, observacao
                 FROM documentos_desembaraco
                 WHERE processo_id IN ($placeholders)
                 ORDER BY processo_id, id"
            );
            $ddStmt->execute($ids);
            $docsByProcesso = [];
            foreach ($ddStmt->fetchAll() as $doc) {
                $docsByProcesso[$doc['processo_id']][] = $doc;
            }
            foreach ($processosList as &$p) {
                $p['documentos_desembaraco'] = $docsByProcesso[$p['id']] ?? [];
            }
            unset($p);
        }

        Response::ok($processosList);
    }
}

// ─────────────────────────────────────────────
// POST — Criar processo
// ─────────────────────────────────────────────
if ($method === 'POST') {
    $body  = Response::getBody();
    $erros = [];

    if (empty($body['numero']))      $erros['numero']      = 'Campo obrigatório.';
    if (empty($body['tipo']))        $erros['tipo']        = 'Campo obrigatório.';
    if (empty($body['modo']))        $erros['modo']        = 'Campo obrigatório.';
    if (empty($body['cliente_id'])) $erros['cliente_id'] = 'Campo obrigatório.';
    if (empty($body['origem_pais'])) $erros['origem_pais'] = 'Campo obrigatório.';
    if (empty($body['destino_pais']))$erros['destino_pais']= 'Campo obrigatório.';
    if (empty($body['carga']))       $erros['carga']       = 'Dados da carga obrigatórios.';

    if ($erros) Response::unprocessable($erros);

    // Verificar número único
    $check = $db->prepare('SELECT id FROM processos WHERE numero = ?');
    $check->execute([$body['numero']]);
    if ($check->fetch()) Response::conflict('Número de processo já existe: ' . $body['numero']);

    $newId     = 'p' . uniqid();
    $now       = date('Y-m-d');

    $db->beginTransaction();
    try {
        // Inserir processo
        $stmt = $db->prepare(
            'INSERT INTO processos (
               id, numero, tipo, modo, status, cliente_id, incoterm,
               origem_pais, origem_porto, origem_cidade,
               destino_pais, destino_porto, destino_cidade, fronteira,
               armador, navio, voyage, bl, agencia,
               etd, eta, atd, ata,
               atracacao_data, descarga_data, terminal_descarga,
               responsavel, observacoes, urgente,
               aprovacao_status, submitted_by,
               created_at, updated_at
             ) VALUES (
               ?,?,?,?,?,?,?,
               ?,?,?,
               ?,?,?,?,
               ?,?,?,?,?,
               ?,?,?,?,
               ?,?,?,
               ?,?,?,
               ?,?,
               ?,?
             )'
        );

        $status = $body['status'] ?? 'aguardando_embarque';
        $stmt->execute([
            $newId,
            $body['numero'],
            $body['tipo'],
            $body['modo'],
            $status,
            $body['cliente_id'],
            $body['incoterm']           ?? null,
            $body['origem_pais'],
            $body['origem_porto']       ?? null,
            $body['origem_cidade']      ?? null,
            $body['destino_pais'],
            $body['destino_porto']      ?? null,
            $body['destino_cidade']     ?? null,
            $body['fronteira']          ?? null,
            $body['armador']            ?? null,
            $body['navio']              ?? null,
            $body['voyage']             ?? null,
            $body['bl']                 ?? null,
            $body['agencia']            ?? null,
            $body['etd']                ?? null,
            $body['eta']                ?? null,
            $body['atd']                ?? null,
            $body['ata']                ?? null,
            $body['atracacao_data']     ?? null,
            $body['descarga_data']      ?? null,
            $body['terminal_descarga']  ?? null,
            $body['responsavel']        ?? null,
            $body['observacoes']        ?? null,
            !empty($body['urgente']) ? 1 : 0,
            $body['aprovacao_status']   ?? 'rascunho',
            $body['submitted_by']       ?? null,
            $now, $now,
        ]);

        // Inserir carga
        $carga = $body['carga'];
        $cStmt = $db->prepare(
            'INSERT INTO carga (processo_id, descricao, ncm, hs, quantidade, unidade,
                                peso_bruto_kg, peso_liquido_kg, volume_cbm, valor, moeda, tipo_carga, tipo_contentor)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
        );
        $cStmt->execute([
            $newId,
            $carga['descricao'],
            $carga['ncm']            ?? null,
            $carga['hs']             ?? null,
            $carga['quantidade']     ?? 1,
            $carga['unidade']        ?? 'UN',
            $carga['peso_bruto_kg']  ?? null,
            $carga['peso_liquido_kg']?? null,
            $carga['volume_cbm']     ?? null,
            $carga['valor']          ?? null,
            $carga['moeda']          ?? 'USD',
            $carga['tipo_carga']     ?? null,
            $carga['tipo_contentor'] ?? null,
        ]);

        // Contentores
        if (!empty($carga['containers']) && is_array($carga['containers'])) {
            $ctStmt = $db->prepare('INSERT INTO carga_containers (processo_id, numero) VALUES (?,?)');
            foreach ($carga['containers'] as $num) {
                if (!empty($num)) $ctStmt->execute([$newId, $num]);
            }
        }

        // Evento inicial
        $evStmt = $db->prepare(
            'INSERT INTO eventos_tracking (id, processo_id, data, local, descricao, status, concluido)
             VALUES (?,?,?,?,?,?,0)'
        );
        $evStmt->execute([
            'e' . uniqid(), $newId, $now,
            'DPKT — ' . ($body['origem_cidade'] ?? $body['origem_pais']),
            'Processo criado — documentação em preparação.',
            $status,
        ]);

        // Log de auditoria
        $db->prepare(
            'INSERT INTO log_alteracoes_status (processo_id, utilizador_id, status_novo, observacao)
             VALUES (?, ?, ?, ?)'
        )->execute([$newId, $body['utilizador_id'] ?? null, $status, 'Processo criado.']);

        $db->commit();
        Response::created(['id' => $newId], 'Processo criado com sucesso.');

    } catch (PDOException $e) {
        $db->rollback();
        Response::serverError('Erro ao criar processo: ' . $e->getMessage());
    }
}

// ─────────────────────────────────────────────
// PUT — Actualizar dados gerais do processo
// ─────────────────────────────────────────────
if ($method === 'PUT') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $body   = Response::getBody();
    $sets   = [];
    $params = [];

    $camposProcesso = [
        'tipo','modo','cliente_id','incoterm',
        'origem_pais','origem_porto','origem_cidade',
        'destino_pais','destino_porto','destino_cidade','fronteira',
        'armador','navio','voyage','bl','agencia',
        'etd','eta','atd','ata',
        'atracacao_data','descarga_data','terminal_descarga',
        'responsavel','observacoes','aprovacao_status','aprovacao_nota','submitted_by',
    ];
    foreach ($camposProcesso as $campo) {
        if (array_key_exists($campo, $body)) {
            $sets[]   = "$campo = ?";
            $params[] = $body[$campo];
        }
    }
    if (array_key_exists('urgente', $body)) {
        $sets[]   = 'urgente = ?';
        $params[] = (int)$body['urgente'];
    }

    $db->beginTransaction();
    try {
        if (!empty($sets)) {
            $params[] = $id;
            $upStmt = $db->prepare('UPDATE processos SET ' . implode(', ', $sets) . ' WHERE id = ?');
            $upStmt->execute($params);
            if ($upStmt->rowCount() === 0) {
                $db->rollback();
                Response::notFound('Processo não encontrado.');
            }
        }

        // Actualizar carga se fornecida
        if (!empty($body['carga'])) {
            $carga  = $body['carga'];
            $cSets  = [];
            $cParams= [];
            $cargaCampos = ['descricao','ncm','hs','quantidade','unidade','peso_bruto_kg','peso_liquido_kg','volume_cbm','valor','moeda','tipo_carga','tipo_contentor'];
            foreach ($cargaCampos as $cc) {
                if (array_key_exists($cc, $carga)) { $cSets[] = "$cc = ?"; $cParams[] = $carga[$cc]; }
            }
            if ($cSets) {
                $cParams[] = $id;
                $db->prepare('UPDATE carga SET ' . implode(', ', $cSets) . ' WHERE processo_id = ?')->execute($cParams);
            }

            // Substituir contentores
            if (isset($carga['containers']) && is_array($carga['containers'])) {
                $db->prepare('DELETE FROM carga_containers WHERE processo_id = ?')->execute([$id]);
                $ctStmt = $db->prepare('INSERT INTO carga_containers (processo_id, numero) VALUES (?,?)');
                foreach ($carga['containers'] as $num) {
                    if (!empty($num)) $ctStmt->execute([$id, $num]);
                }
            }
        }

        $db->commit();
        Response::ok(['id' => $id], 'Processo actualizado.');

    } catch (PDOException $e) {
        $db->rollback();
        Response::serverError('Erro ao actualizar processo: ' . $e->getMessage());
    }
}

// ─────────────────────────────────────────────
// PATCH — Actualizar APENAS o status
// ─────────────────────────────────────────────
if ($method === 'PATCH') {
    if (!$id) Response::badRequest('ID obrigatório.');
    $body = Response::getBody();

    if (empty($body['status'])) Response::badRequest('Campo "status" obrigatório.');

    $statusValidos = [
        'aguardando_embarque','em_transito','aguardando_chegada','em_desembaraco',
        'aguardando_entrega','entregue','concluido','cancelado','problema',
        'aguardando_legalizacao','aguardando_navio','submissao_agt',
        'legalizacao','atracacao_navio','descarga_navio',
    ];
    if (!in_array($body['status'], $statusValidos)) {
        Response::badRequest('Status inválido: ' . $body['status']);
    }

    // Ler status actual
    $cur = $db->prepare('SELECT status FROM processos WHERE id = ?');
    $cur->execute([$id]);
    $row = $cur->fetch();
    if (!$row) Response::notFound('Processo não encontrado.');

    $statusAnterior = $row['status'];
    $novoStatus     = $body['status'];
    $observacao     = $body['observacao'] ?? null;
    $utilizadorId   = $body['utilizador_id'] ?? null;

    $db->beginTransaction();
    try {
        $upSets   = ['status = ?'];
        $upParams = [$novoStatus];

        // Campos adicionais do fluxo Trânsito
        if (!empty($body['atracacao_data']))    { $upSets[] = 'atracacao_data = ?';   $upParams[] = $body['atracacao_data']; }
        if (!empty($body['descarga_data']))     { $upSets[] = 'descarga_data = ?';    $upParams[] = $body['descarga_data']; }
        if (!empty($body['terminal_descarga'])) { $upSets[] = 'terminal_descarga = ?';$upParams[] = $body['terminal_descarga']; }
        if (!empty($body['atd']))               { $upSets[] = 'atd = ?';              $upParams[] = $body['atd']; }
        if (!empty($body['ata']))               { $upSets[] = 'ata = ?';              $upParams[] = $body['ata']; }
        if (array_key_exists('observacoes', $body)) { $upSets[] = 'observacoes = ?';  $upParams[] = $body['observacoes']; }
        if (array_key_exists('urgente', $body)) { $upSets[] = 'urgente = ?';          $upParams[] = (int)$body['urgente']; }

        $upParams[] = $id;
        $db->prepare('UPDATE processos SET ' . implode(', ', $upSets) . ' WHERE id = ?')->execute($upParams);

        // Inserir evento de tracking automático
        $evDesc = $observacao ?? ('Estado alterado para: ' . $novoStatus);
        $local  = $body['local'] ?? 'DPKT — Sistema';
        $db->prepare(
            'INSERT INTO eventos_tracking (id, processo_id, data, local, descricao, status, concluido)
             VALUES (?,?,?,?,?,?,0)'
        )->execute(['e' . uniqid(), $id, date('Y-m-d'), $local, $evDesc, $novoStatus]);

        // Log de auditoria
        $db->prepare(
            'INSERT INTO log_alteracoes_status (processo_id, utilizador_id, status_anterior, status_novo, observacao)
             VALUES (?,?,?,?,?)'
        )->execute([$id, $utilizadorId, $statusAnterior, $novoStatus, $observacao]);

        // Inicializar checklist de desemba raco automaticamente ao entrar no estado
        $docsDesembaraco = [];
        if ($novoStatus === 'em_desembaraco') {
            $checkDD = $db->prepare('SELECT COUNT(*) FROM documentos_desembaraco WHERE processo_id = ?');
            $checkDD->execute([$id]);
            if ((int)$checkDD->fetchColumn() === 0) {
                $templateDocs = [
                    ['nota_remocao',           'Nota de Remoção'],
                    ['t1',                     'T1'],
                    ['fatura_porto',           'Fatura do Porto'],
                    ['acompanhamento_fiscal',  'Acompanhamento Fiscal'],
                    ['fatura_terminal',        'Fatura do Terminal'],
                ];
                $insDD = $db->prepare(
                    'INSERT IGNORE INTO documentos_desembaraco (processo_id, id, nome, recebido)
                     VALUES (?, ?, ?, 0)'
                );
                foreach ($templateDocs as [$docId, $docNome]) {
                    $insDD->execute([$id, $docId, $docNome]);
                }
            }
            $ddFetch = $db->prepare(
                'SELECT id, nome, recebido, data_recebimento, observacao
                 FROM documentos_desembaraco WHERE processo_id = ? ORDER BY id'
            );
            $ddFetch->execute([$id]);
            $docsDesembaraco = $ddFetch->fetchAll();
        }

        $db->commit();

        // ── Notificar todos os utilizadores activos ──
        $numStmt = $db->prepare('SELECT numero FROM processos WHERE id = ?');
        $numStmt->execute([$id]);
        $numRow  = $numStmt->fetch();
        $processoNumero = $numRow ? $numRow['numero'] : $id;

        $usersStmt = $db->prepare('SELECT id, push_token FROM utilizadores WHERE bloqueado = 0');
        $usersStmt->execute();
        $todosUsers = $usersStmt->fetchAll();

        $labelStatus = str_replace('_', ' ', $novoStatus);
        $msgText = 'Processo ' . $processoNumero . ' — estado: ' . $labelStatus;

        $notifStmt = $db->prepare(
            'INSERT INTO notificacoes (id, utilizador_id, processo_id, processo_numero, tipo, mensagem)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $pushTokens = [];
        foreach ($todosUsers as $u) {
            if ($u['id'] === $utilizadorId) continue;
            try {
                $notifStmt->execute(['n' . uniqid(), $u['id'], $id, $processoNumero, 'status_change', $msgText]);
            } catch (PDOException $ignored) { /* tabela ainda não migrada */ }
            if (!empty($u['push_token'])) {
                $pushTokens[] = $u['push_token'];
            }
        }

        // ── Enviar push notifications via Expo Push API ──
        if (!empty($pushTokens)) {
            $messages = [];
            foreach ($pushTokens as $tkn) {
                $messages[] = [
                    'to'    => $tkn,
                    'title' => 'DPKT-OPS',
                    'body'  => $msgText,
                    'sound' => 'default',
                    'data'  => ['processoId' => $id, 'type' => 'status_change'],
                    'channelId' => 'dpkt-ops',
                ];
            }
            // Enviar em lotes de 100 (limite da Expo Push API)
            foreach (array_chunk($messages, 100) as $batch) {
                $ctx = stream_context_create([
                    'http' => [
                        'method'        => 'POST',
                        'header'        => "Content-Type: application/json\r\nAccept: application/json\r\n",
                        'content'       => json_encode($batch),
                        'timeout'       => 5,
                        'ignore_errors' => true,
                    ],
                ]);
                @file_get_contents('https://exp.host/--/api/v2/push/send', false, $ctx);
            }
        }

        Response::ok([
            'id'                     => $id,
            'status_anterior'        => $statusAnterior,
            'status_novo'            => $novoStatus,
            'documentos_desembaraco' => $docsDesembaraco,
        ], 'Status actualizado com sucesso.');

    } catch (PDOException $e) {
        $db->rollback();
        Response::serverError('Erro ao actualizar status: ' . $e->getMessage());
    }
}

// ─────────────────────────────────────────────
// DELETE — Cancelar processo
// ─────────────────────────────────────────────
if ($method === 'DELETE') {
    if (!$id) Response::badRequest('ID obrigatório.');

    $stmt = $db->prepare("UPDATE processos SET status = 'cancelado' WHERE id = ?");
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) Response::notFound('Processo não encontrado.');

    $db->prepare(
        'INSERT INTO log_alteracoes_status (processo_id, utilizador_id, status_novo, observacao)
         VALUES (?,?,?,?)'
    )->execute([$id, null, 'cancelado', 'Processo cancelado pelo utilizador.']);

    Response::ok(['id' => $id, 'status' => 'cancelado'], 'Processo cancelado.');
}

Response::badRequest('Método não suportado.');
