<?php
/**
 * DPKT-TRANSITARIO — Utilitário de Respostas JSON + CORS
 */

class Response
{
    // ── Headers CORS e Content-Type ───────────────
    public static function setCorsHeaders(): void
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';

        header('Content-Type: application/json; charset=utf-8');
        header("Access-Control-Allow-Origin: $origin");
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
        header('Access-Control-Max-Age: 86400');

        // Preflight OPTIONS — responder imediatamente
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }

    // ── 200 OK ────────────────────────────────────
    public static function ok($dados, string $mensagem = 'OK'): void
    {
        http_response_code(200);
        echo json_encode([
            'sucesso'  => true,
            'mensagem' => $mensagem,
            'dados'    => $dados,
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // ── 201 Created ───────────────────────────────
    public static function created($dados, string $mensagem = 'Criado com sucesso.'): void
    {
        http_response_code(201);
        echo json_encode([
            'sucesso'  => true,
            'mensagem' => $mensagem,
            'dados'    => $dados,
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // ── 204 No Content ────────────────────────────
    public static function noContent(): void
    {
        http_response_code(204);
        exit;
    }

    // ── 400 Bad Request ───────────────────────────
    public static function badRequest(string $erro = 'Pedido inválido.'): void
    {
        http_response_code(400);
        echo json_encode([
            'sucesso' => false,
            'erro'    => $erro,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ── 401 Unauthorized ──────────────────────────
    public static function unauthorized(string $erro = 'Não autenticado.'): void
    {
        http_response_code(401);
        echo json_encode([
            'sucesso' => false,
            'erro'    => $erro,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ── 403 Forbidden ─────────────────────────────
    public static function forbidden(string $erro = 'Sem permissão.'): void
    {
        http_response_code(403);
        echo json_encode([
            'sucesso' => false,
            'erro'    => $erro,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ── 404 Not Found ─────────────────────────────
    public static function notFound(string $erro = 'Recurso não encontrado.'): void
    {
        http_response_code(404);
        echo json_encode([
            'sucesso' => false,
            'erro'    => $erro,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ── 409 Conflict ──────────────────────────────
    public static function conflict(string $erro = 'Conflito de dados.'): void
    {
        http_response_code(409);
        echo json_encode([
            'sucesso' => false,
            'erro'    => $erro,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ── 422 Unprocessable Entity ──────────────────
    public static function unprocessable(array $erros): void
    {
        http_response_code(422);
        echo json_encode([
            'sucesso' => false,
            'erro'    => 'Validação falhou.',
            'campos'  => $erros,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ── 500 Internal Server Error ─────────────────
    public static function serverError(string $erro = 'Erro interno do servidor.'): void
    {
        http_response_code(500);
        echo json_encode([
            'sucesso' => false,
            'erro'    => $erro,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ── Helper: ler JSON do body do pedido ────────
    public static function getBody(): array
    {
        $raw = file_get_contents('php://input');
        if (empty($raw)) return [];

        $data = json_decode($raw, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            self::badRequest('JSON inválido no corpo do pedido.');
        }

        return $data ?? [];
    }

    // ── Helper: obter método HTTP ─────────────────
    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    // ── Helper: obter segmento da URL ────────────
    // Ex: /api/processos/p001  → segmento(2) = 'p001'
    public static function segment(int $index): ?string
    {
        $path  = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
        $parts = array_values(array_filter(explode('/', $path)));
        return $parts[$index] ?? null;
    }
}
